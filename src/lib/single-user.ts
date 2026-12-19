import "server-only";

import type { NextRequest } from "next/server";

/**
 * Authentication is intentionally deferred while this project is used locally
 * by one person. Refuse non-loopback hosts so this mode cannot accidentally be
 * exposed as a public, unauthenticated financial dashboard.
 */
export function assertLocalSingleUserMode(request: NextRequest): void {
  const hostname = request.nextUrl.hostname.toLowerCase();
  const isLoopback = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";

  if (!isLoopback || process.env.NODE_ENV === "production") {
    throw new Error("Single-user mode is available only on a local development server.");
  }
}
