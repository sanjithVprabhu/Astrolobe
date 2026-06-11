import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";

/**
 * Shape of a single user record as stored on disk.
 *
 * `passwordHash` is bcrypt(`$2a$` / `$2b$` / `$2y$`) — never store plaintext.
 */
export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: "admin" | "member" | string;
}

interface UserStoreFile {
  users: StoredUser[];
}

const BCRYPT_ROUNDS = 10;

/** Resolve the absolute path to the users.json file once at module load. */
const USERS_FILE = path.join(process.cwd(), "data", "users.json");

/** Tail-of-promise write serialization. JSON file writes are not atomic;
 *  queueing them in a single chain avoids a torn write under concurrent
 *  sign-ups. Reads run inline — they tolerate the (impossible under Node
 *  single-thread) partial state and are cheap. */
let writeChain: Promise<unknown> = Promise.resolve();

async function readStore(): Promise<UserStoreFile> {
  try {
    const raw = await fs.readFile(USERS_FILE, "utf-8");
    const parsed = JSON.parse(raw) as UserStoreFile;
    if (!parsed || !Array.isArray(parsed.users)) {
      return { users: [] };
    }
    return parsed;
  } catch (err) {
    if (isNodeError(err) && err.code === "ENOENT") {
      // First run / no seed file yet — start empty.
      return { users: [] };
    }
    throw err;
  }
}

async function writeStore(store: UserStoreFile): Promise<void> {
  // Ensure the parent directory exists (it should, but be safe — e.g. fresh clone).
  await fs.mkdir(path.dirname(USERS_FILE), { recursive: true });
  const tmp = `${USERS_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), "utf-8");
  await fs.rename(tmp, USERS_FILE);
}

function isNodeError(err: unknown): err is NodeJS.ErrnoException {
  return err instanceof Error && "code" in err;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

/** Strip the password hash before returning to callers. */
function toPublic(u: StoredUser): PublicUser {
  return { id: u.id, email: u.email, name: u.name, role: u.role };
}

/**
 * Find a user by email (case-insensitive). Returns the public projection
 * (no password hash) or null if not found.
 */
export async function getUserByEmail(email: string): Promise<PublicUser | null> {
  if (!email) return null;
  const target = email.trim().toLowerCase();
  const store = await readStore();
  const match = store.users.find((u) => u.email.toLowerCase() === target);
  return match ? toPublic(match) : null;
}

/**
 * Internal: find a user including the password hash. Server-only.
 */
async function getStoredUserByEmail(email: string): Promise<StoredUser | null> {
  if (!email) return null;
  const target = email.trim().toLowerCase();
  const store = await readStore();
  return store.users.find((u) => u.email.toLowerCase() === target) ?? null;
}

/**
 * Verify a (plaintext) password against the stored bcrypt hash for a user.
 * Returns true iff the user exists and the password matches.
 */
export async function verifyPassword(
  email: string,
  password: string,
): Promise<boolean> {
  if (!email || !password) return false;
  const stored = await getStoredUserByEmail(email);
  if (!stored) {
    // Still run bcrypt against a dummy hash to keep timing roughly constant
    // and avoid leaking user-existence via response time.
    await bcrypt.compare(password, "$2b$10$abcdefghijklmnopqrstuv");
    return false;
  }
  return bcrypt.compare(password, stored.passwordHash);
}

export interface CreateUserInput {
  email: string;
  password: string;
  name: string;
  role?: string;
}

/**
 * Create a new user. Throws on duplicate email or empty fields. The
 * password is bcrypt-hashed (10 rounds) before being written.
 *
 * Returns the public projection of the new user.
 */
export async function createUser(input: CreateUserInput): Promise<PublicUser> {
  const email = input.email?.trim().toLowerCase();
  const name = input.name?.trim();
  const password = input.password;
  const role = input.role?.trim() || "member";

  if (!email) throw new Error("Email is required");
  if (!name) throw new Error("Name is required");
  if (!password || password.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }

  // Serialize all writes through a single promise chain to avoid
  // read-modify-write races between concurrent sign-ups.
  const created = (await (writeChain = writeChain.then(async () => {
    const store = await readStore();
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error("A user with that email already exists");
    }
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const newUser: StoredUser = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      email,
      passwordHash,
      name,
      role,
    };
    const next: UserStoreFile = { users: [...store.users, newUser] };
    await writeStore(next);
    return toPublic(newUser);
  }))) as PublicUser;

  return created;
}
