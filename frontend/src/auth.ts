import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { JWT as _JWT } from "next-auth/jwt";

import { getUserByEmail, verifyPassword } from "@/lib/auth/userStore";

// Side-effect-free reference to the JWT type forces TypeScript to
// load the `next-auth/jwt` module so the `declare module` below is
// recognised as augmentation rather than a fresh declaration.
type _EnsureJwt = _JWT;

/**
 * Module augmentation: shape the Session and JWT types so callers get
 * type-safe access to our custom fields (`id`, `role`).
 */
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
    } & DefaultSession["user"];
  }
  interface User {
    role?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
  }
}

/**
 * Public (pre-auth) routes. Anyone — including signed-out visitors —
 * may visit these. The proxy redirects signed-in users AWAY from them
 * toward the dashboard.
 */
const PUBLIC_PATHS = new Set<string>([
  "/",
  "/login",
  "/signup",
  "/invite",
  "/onboarding",
]);

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  // Invite links can be deep: `/invite/<token>`. Treat any sub-path of
  // a public root as public too.
  for (const p of PUBLIC_PATHS) {
    if (pathname === p || pathname.startsWith(`${p}/`)) return true;
  }
  return false;
}

/**
 * NextAuth v5 (Auth.js) configuration for the Astrolobe Console.
 *
 * - Provider: Credentials (email + password) backed by `data/users.json`.
 * - Session: JWT (no DB session table).
 * - Server-side secret via `AUTH_SECRET` env var (required in production).
 */
export const { handlers, signIn, signOut, auth } = NextAuth({
  // Trust the host in dev. NextAuth reads AUTH_SECRET from env automatically.
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === "string" ? credentials.email : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password) return null;

        const ok = await verifyPassword(email, password);
        if (!ok) return null;

        const user = await getUserByEmail(email);
        if (!user) return null;

        // The object returned here becomes the `user` arg of the `jwt` callback
        // on first sign-in. NextAuth only forwards known-safe fields
        // (`id`, `name`, `email`, `image`, plus anything we add here) into the
        // token — `password` is never set on the return value, so nothing
        // sensitive ends up in the JWT.
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // `user` is only present on initial sign-in.
      if (user) {
        token.id = user.id;
        token.role = user.role;
        // Keep name/email in sync with what the provider returned.
        token.name = user.name ?? token.name;
        token.email = user.email ?? token.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.id) session.user.id = token.id;
      if (token.role) session.user.role = token.role;
      return session;
    },
    /**
     * The proxy invokes this for every matched request.
     *
     * - Public pages (login, signup, etc.) are always allowed. Signed-in
     *   users are redirected to `/dashboard` so they don't see the login
     *   page twice.
     * - All other pages require a session; without one, NextAuth sends
     *   them to `pages.signIn` (`/login`).
     */
    authorized({ auth, request }) {
      const pathname = request.nextUrl.pathname;

      if (isPublicPath(pathname)) {
        // Already signed in? Bounce away from auth pages.
        if (auth?.user) {
          const url = request.nextUrl.clone();
          url.pathname = "/dashboard";
          url.search = "";
          return Response.redirect(url);
        }
        return true;
      }

      return !!auth?.user;
    },
  },
});
