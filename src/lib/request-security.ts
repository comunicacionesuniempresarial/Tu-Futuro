import type { NextRequest } from "next/server";

export const MAX_JSON_BODY_BYTES = 128 * 1024;

export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // native same-origin navigations may omit Origin
  const url = new URL(request.url);
  // Next may normalize the internal hostname (for example, 127.0.0.1 to localhost).
  const host = request.headers.get("host") ?? url.host;
  return origin === `${url.protocol}//${host}`;
}

export function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
