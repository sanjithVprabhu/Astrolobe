/**
 * Next.js 16 calls this `proxy.ts` (formerly `middleware.ts` — the file
 * convention was renamed in v16 to better reflect that it runs as a
 * request proxy in front of the app).
 *
 * We re-export the NextAuth v5 `auth` function as the proxy. NextAuth
 * will then call the `authorized` callback in `auth.ts` for every
 * matched request to decide whether to allow, redirect, or return
 * a custom response.
 *
 * The matcher below excludes:
 *   - /api/*        — API routes handle their own auth (they should
 *                     return 401 JSON, not redirect to /login)
 *   - /_next/static — built static assets
 *   - /_next/image  — image-optimization endpoint
 *   - /favicon.ico  — favicon
 *
 * Everything else (every page route) goes through `authorized`.
 */
export { auth as proxy } from "@/auth";

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
