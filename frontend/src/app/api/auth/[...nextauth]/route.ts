/**
 * NextAuth.js v5 catch-all route.
 *
 * Re-exports the `GET` and `POST` handlers produced by `NextAuth()`
 * in `src/auth.ts`. Hitting any path under `/api/auth/*`
 * (e.g. `/api/auth/signin`, `/api/auth/session`,
 * `/api/auth/callback/credentials`) is routed here by Next.js and
 * answered by NextAuth.
 */
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
