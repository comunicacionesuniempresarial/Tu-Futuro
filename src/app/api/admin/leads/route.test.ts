import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { getAdminRole } from "@/lib/admin-rbac";
import { deleteLead, updateLead } from "@/lib/supabase";
import { DELETE, PATCH } from "./route";

vi.mock("@/lib/admin-rbac", () => ({ getAdminRole: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ deleteLead: vi.fn(), updateLead: vi.fn() }));

function request(method: string, data: object) {
  return new NextRequest("http://localhost/api/admin/leads", {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
}

describe("permissions for modifying contacts", () => {
  it("lets an advisor edit notes while blocking deletion", async () => {
    vi.mocked(getAdminRole).mockResolvedValue("advisor");
    vi.mocked(updateLead).mockResolvedValue({ ok: true, updated: true });
    expect((await PATCH(request("PATCH", { id: 1, notas: "Seguimiento" }))).status).toBe(200);
    expect((await DELETE(request("DELETE", { id: 1 }))).status).toBe(403);
    expect(deleteLead).not.toHaveBeenCalled();
  });

  it("lets a super admin delete", async () => {
    vi.mocked(getAdminRole).mockResolvedValue("super_admin");
    vi.mocked(deleteLead).mockResolvedValue({ ok: true, deleted: true });
    expect((await DELETE(request("DELETE", { id: 1 }))).status).toBe(200);
  });
});
