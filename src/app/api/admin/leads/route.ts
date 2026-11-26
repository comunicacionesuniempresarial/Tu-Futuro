import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminRole } from "@/lib/admin-rbac";
import { deleteLead, getLeadDetail, getLeads, updateLead } from "@/lib/supabase";
import { LeadUpdateSchema } from "@/lib/schemas";
import { isSameOrigin } from "@/lib/request-security";

const NO_STORE = { "Cache-Control": "no-store" };
const dateSchema = z.iso.date();

function unauthenticated() {
  return NextResponse.json({ error: "No autenticado" }, { status: 401, headers: NO_STORE });
}

/** Acepta id numérico o string numérica (compat con clientes viejos). */
const LeadIdSchema = z.union([
  z.int().positive(),
  z.string().regex(/^\d+$/).transform(Number).pipe(z.int().positive()),
]);

const CursorSchema = z.object({
  timestamp: z.iso.datetime({ offset: true }),
  id: LeadIdSchema,
});

function parseEsPrueba(raw: string | null): boolean | undefined {
  if (raw === "true") return true;
  if (raw === "false") return false;
  return undefined;
}

export async function GET(request: NextRequest) {
  const role = await getAdminRole();
  if (!role) return unauthenticated();

  try {
    const { searchParams } = new URL(request.url);
    const detailId = searchParams.get("id");
    if (detailId !== null) {
      const id = LeadIdSchema.safeParse(detailId);
      if (!id.success) {
        return NextResponse.json({ error: "ID de contacto inválido" }, { status: 400, headers: NO_STORE });
      }
      const lead = await getLeadDetail(id.data);
      if (!lead) {
        return NextResponse.json({ error: "Lead no encontrado" }, { status: 404, headers: NO_STORE });
      }
      return NextResponse.json({ lead, canDelete: role === "super_admin" }, { headers: NO_STORE });
    }

    const search = searchParams.get("search") || "";
    const archetype = searchParams.get("archetype") || "";
    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";
    // Fechas en formato YYYY-MM-DD; inválidas → 400 (evita 500 de PostgREST)
    if ((dateFrom && !dateSchema.safeParse(dateFrom).success) ||
        (dateTo && !dateSchema.safeParse(dateTo).success) ||
        (dateFrom && dateTo && dateFrom > dateTo)) {
      return NextResponse.json(
        { error: "Selecciona un rango de fechas válido." },
        { status: 400, headers: NO_STORE }
      );
    }

    const modality = searchParams.get("modality") || "";
    const estado = searchParams.get("estado") || "";
    const esPrueba = parseEsPrueba(searchParams.get("esPrueba"));
    const parsedPage = Number(searchParams.get("page") ?? 1);
    const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    // pageSize: default 20, clamped to [1, 1000] (exports fetch pageSize=1000)
    const rawPageSize = searchParams.get("pageSize");
    const parsedPageSize = rawPageSize
      ? parseInt(rawPageSize, 10)
      : 20;
    const pageSize = Number.isFinite(parsedPageSize)
      ? Math.min(1000, Math.max(1, parsedPageSize))
      : 20;
    const beforeTimestamp = searchParams.get("beforeTimestamp");
    const beforeId = searchParams.get("beforeId");
    let before: { timestamp: string; id: number } | undefined;
    if (beforeTimestamp !== null || beforeId !== null) {
      const cursor = CursorSchema.safeParse({ timestamp: beforeTimestamp, id: beforeId });
      if (!cursor.success) {
        return NextResponse.json({ error: "Posición inválida" }, { status: 400, headers: NO_STORE });
      }
      before = cursor.data;
    }

    // Filtros reales server-side en Postgres
    const { leads, total } = await getLeads({
      search,
      archetype,
      estado,
      dateFrom,
      dateTo,
      modality,
      esPrueba,
      page,
      pageSize,
      before,
      includeTotal: searchParams.get("includeTotal") !== "false",
    });

    return NextResponse.json({ leads, total, page }, { headers: NO_STORE });
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "PGRST103") {
      return NextResponse.json({ error: "Página fuera de rango" }, { status: 416, headers: NO_STORE });
    }
    console.error("[api/admin/leads] GET falló", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Error al obtener leads" },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Origen no permitido" }, { status: 403, headers: NO_STORE });
  if (!await getAdminRole()) return unauthenticated();

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "JSON inválido" },
        { status: 400, headers: NO_STORE }
      );
    }
    const result = LeadUpdateSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { errors: result.error.issues },
        { status: 400, headers: NO_STORE }
      );
    }

    const { id, estado, notas } = result.data;
    const { ok, updated } = await updateLead(id, { estado, notas });
    if (!ok) {
      return NextResponse.json(
        { error: "Error al actualizar el lead" },
        { status: 500, headers: NO_STORE }
      );
    }
    if (!updated) {
      return NextResponse.json({ error: "Lead no encontrado" }, { status: 404, headers: NO_STORE });
    }

    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    console.error("[api/admin/leads] PATCH falló", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Origen no permitido" }, { status: 403, headers: NO_STORE });
  const role = await getAdminRole();
  if (!role) return unauthenticated();
  if (role !== "super_admin") {
    return NextResponse.json({ error: "Solo super administradores pueden eliminar contactos" }, { status: 403, headers: NO_STORE });
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "JSON inválido" },
        { status: 400, headers: NO_STORE }
      );
    }
    const result = z.object({ id: LeadIdSchema }).safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { errors: result.error.issues },
        { status: 400, headers: NO_STORE }
      );
    }

    const { ok, deleted } = await deleteLead(result.data.id);
    if (!ok) {
      return NextResponse.json(
        { error: "Error al eliminar el lead" },
        { status: 500, headers: NO_STORE }
      );
    }
    if (!deleted) {
      return NextResponse.json(
        { error: "Lead no encontrado" },
        { status: 404, headers: NO_STORE }
      );
    }

    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    console.error("[api/admin/leads] DELETE falló", {
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500, headers: NO_STORE }
    );
  }
}
