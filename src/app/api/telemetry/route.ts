import type { NextRequest } from "next/server";
import { z } from "zod";
import { isSameOrigin } from "@/lib/request-security";
import { JOURNEY_EVENTS } from "@/lib/journey";

const schema = z.strictObject({
  event: z.enum(JOURNEY_EVENTS),
  page: z.enum(["landing", "test", "results"]),
  mobile: z.boolean(),
  value: z.number().min(0).max(3_600_000).optional(),
  status: z.int().min(100).max(599).optional(),
});

export async function POST(request: NextRequest) {
  if (!request.headers.has("origin") || !isSameOrigin(request)) {
    return new Response(null, { status: 403 });
  }
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length < 1 || length > 512) {
    return new Response(null, { status: 413 });
  }
  const payload = schema.safeParse(await request.json().catch(() => null));
  if (!payload.success) return new Response(null, { status: 400 });
  console.info("[journey]", JSON.stringify(payload.data));
  return new Response(null, { status: 204 });
}
