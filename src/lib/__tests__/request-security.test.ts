import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { isSameOrigin } from "@/lib/request-security";

describe("admin mutation origin", () => {
  it.each([
    ["http://127.0.0.1:3433", true],
    ["http://localhost:3433", false],
    ["https://127.0.0.1:3433", false],
    ["https://other.example", false],
    ["null", false],
  ])("checks %s against the requested host and protocol", (origin, expected) => {
    const request = new NextRequest("http://localhost:3433/api/admin/leads", {
      headers: { host: "127.0.0.1:3433", origin },
    });
    expect(isSameOrigin(request)).toBe(expected);
  });
});
