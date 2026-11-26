import { NextResponse } from "next/server";
import { getAdminRole } from "@/lib/admin-rbac";
import { getMetrics } from "@/lib/supabase";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  if (!await getAdminRole()) {
    return NextResponse.json(
      { error: "No autenticado" },
      { status: 401, headers: NO_STORE }
    );
  }

  try {
    const metrics = await getMetrics();
    return NextResponse.json(metrics, { headers: NO_STORE });
  } catch (err) {
    console.error("[api/admin/metrics] GET falló", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Error al obtener métricas" },
      { status: 500, headers: NO_STORE }
    );
  }
}
