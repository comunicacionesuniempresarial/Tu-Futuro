import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const origin = "http://localhost";

function report(payload: object, source = origin) {
  const body = JSON.stringify(payload);
  return POST(new NextRequest(`${origin}/api/telemetry`, {
    method: "POST", headers: { origin: source, "content-length": String(body.length) }, body,
  }));
}

describe("journey telemetry", () => {
  it("logs a bounded performance measurement", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    try {
      expect((await report({ event: "LCP", page: "landing", mobile: true, value: 650 })).status).toBe(204);
      expect(log).toHaveBeenCalledOnce();
    } finally {
      log.mockRestore();
    }
  });

  it("rejects extra fields and cross-origin submissions", async () => {
    const event = { event: "form_view", page: "test", mobile: true };
    expect((await report({ ...event, email: "fixture@example.test" })).status).toBe(400);
    expect((await report(event, "https://elsewhere.example")).status).toBe(403);
  });
});
