/**
 * POST /api/auth/signup
 * ----------------------------------------------------------------------------
 * Creates a new console user. The client (`/signup`) collects the form,
 * validates locally, then POSTs here. We:
 *
 *   1. Read + shape the JSON body.
 *   2. Validate the inputs (length / match / email format).
 *   3. Call `createUser` from `@/lib/auth/userStore` (which bcrypts the
 *      password and serializes writes against the JSON file).
 *   4. Return the public user projection. The client then calls
 *      NextAuth's `signIn("credentials", ...)` to mint a session.
 *
 * Status codes:
 *   201 — created
 *   400 — invalid input
 *   409 — email already exists
 *   500 — unexpected error
 *
 * Security notes:
 *   - We do NOT echo the password hash.
 *   - We do NOT log the password.
 *   - bcrypt rounds are inherited from `userStore` (10).
 */
import { NextResponse } from "next/server";

import { createUser } from "@/lib/auth/userStore";

interface SignupBody {
  email?: unknown;
  password?: unknown;
  name?: unknown;
  confirmPassword?: unknown;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: SignupBody;
  try {
    body = (await request.json()) as SignupBody;
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  // --- Validation -----------------------------------------------------------
  if (!email) {
    return NextResponse.json(
      { error: "Email is required." },
      { status: 400 },
    );
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }
  if (!name) {
    return NextResponse.json(
      { error: "Organization name is required." },
      { status: 400 },
    );
  }
  if (!password || password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 },
    );
  }
  if (password !== confirmPassword) {
    return NextResponse.json(
      { error: "Passwords do not match." },
      { status: 400 },
    );
  }

  // --- Create ----------------------------------------------------------------
  try {
    const user = await createUser({ email, password, name });
    return NextResponse.json(
      { id: user.id, email: user.email, name: user.name },
      { status: 201 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error.";

    // Duplicate email — the store throws a specific message; surface 409.
    if (/already exists/i.test(message)) {
      return NextResponse.json(
        { error: "An account with that email already exists." },
        { status: 409 },
      );
    }
    // Don't echo internal messages to the client; log for ops.
    console.error("[api/auth/signup] createUser failed:", message);
    return NextResponse.json(
      { error: "Could not create the account. Try again." },
      { status: 500 },
    );
  }
}
