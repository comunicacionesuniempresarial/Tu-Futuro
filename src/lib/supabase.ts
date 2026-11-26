import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ScoringPipelineResult } from "./scoring/pipeline";

/**
 * Cliente Supabase con service_role (solo server, nunca exponer al cliente).
 *
 * Inicialización diferida (lazy): el módulo se puede importar sin que las env
 * vars estén presentes — necesario para que `next build` no reviente en el
 * paso "Collecting page data" en Vercel, donde las env vars se inyectan solo
 * en runtime. El error solo se lanza cuando una función realmente intenta
 * usar el cliente (en runtime), no al importar el módulo (en build time).
 */
let _supabase: SupabaseClient | null = null;

function getSupabase(): SupabaseClient {
  if (_supabase) return _supabase;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Supabase no configurado: agrega SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY " +
        "en las env vars (Vercel → Settings → Environment Variables)"
    );
  }
  _supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _supabase;
}

/**
 * Lead as read from Postgres (snake_case columns → propiedades de la app).
 * Los campos JSONB se devuelven como strings JSON serializadas para
 * compatibilidad con el render actual.
 */
export interface LeadRow {
  id: number;
  timestamp: string;
  nombre: string;
  email: string;
  celular: string;
  consentimiento: boolean;
  puntaje_intereses: number;
  puntaje_personalidad: number;
  puntaje_habilidades: number;
  puntaje_motivacion: number;
  arquetipo: string;
  modality: string | null;
  confidence: string | null;
  esPrueba: boolean;
  carrera_1: string;
  compatibilidad_1: number;
  carrera_2: string;
  compatibilidad_2: number;
  carrera_3: string;
  compatibilidad_3: number;
  respuestas_raw: string;
  aptitude_vec: string | null;
  values_vec: string | null;
  ranking: string | null;
  riasec_r: number;
  riasec_i: number;
  riasec_a: number;
  riasec_s: number;
  riasec_e: number;
  riasec_c: number;
  estado: string;
  notas: string;
  actualizado_en: string;
  requestId?: string;
}

export type LeadSummary = Pick<LeadRow,
  "id" | "timestamp" | "nombre" | "email" | "celular" | "consentimiento" |
  "arquetipo" | "modality" | "confidence" | "esPrueba" | "estado" |
  "carrera_1" | "carrera_2" | "carrera_3" |
  "compatibilidad_1" | "compatibilidad_2" | "compatibilidad_3"
>;

export type AdminLeadDetail = Omit<LeadRow, "aptitude_vec" | "values_vec" | "ranking" | "requestId">;

/**
 * Lead listo para insertar/actualizar: SIN id, timestamp, estado, notas y
 * actualizado_en — la BD aplica sus defaults (estado 'nuevo', timestamp now()).
 * El upsert por email solo actualiza los campos presentes, preservando
 * estado/notas puestos por el admin.
 */
export type LeadRowInsert = Omit<
  LeadRow,
  | "id"
  | "timestamp"
  | "estado"
  | "notas"
  | "actualizado_en"
  | "modality"
  | "confidence"
  | "respuestas_raw"
  | "aptitude_vec"
  | "values_vec"
  | "ranking"
> & {
  modality?: string | null;
  confidence?: string | null;
  respuestas_raw: Record<string, number>;
  aptitude_vec: number[];
  values_vec: number[];
  ranking: { programId: string; compatibility: number }[];
};

/**
 * Escapa comodines de LIKE (% _ \) para que el search no actúe como wildcard.
 */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Normaliza un valor jsonb (objeto/array/null) a string JSON, o null si no hay.
 */
function stringifyJsonb(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

/**
 * Normaliza timestamps de Postgres (Date) a ISO string.
 */
function toIso(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function toNumber(value: unknown): number {
  return Number(value) || 0;
}

function mapLeadSummary(row: Record<string, unknown>): LeadSummary {
  return {
    id: Number(row.id),
    timestamp: toIso(row.timestamp),
    nombre: String(row.nombre ?? ""),
    email: String(row.email ?? ""),
    celular: String(row.celular ?? ""),
    consentimiento: Boolean(row.consentimiento),
    arquetipo: String(row.arquetipo ?? ""),
    modality: row.modality ? String(row.modality) : null,
    confidence: row.confidence ? String(row.confidence) : null,
    esPrueba: Boolean(row.es_prueba),
    carrera_1: String(row.carrera_1 ?? ""),
    compatibilidad_1: toNumber(row.compatibilidad_1),
    carrera_2: String(row.carrera_2 ?? ""),
    compatibilidad_2: toNumber(row.compatibilidad_2),
    carrera_3: String(row.carrera_3 ?? ""),
    compatibilidad_3: toNumber(row.compatibilidad_3),
    estado: String(row.estado ?? "") || "nuevo",
  };
}

function mapLeadDetail(row: Record<string, unknown>): AdminLeadDetail {
  return {
    ...mapLeadSummary(row),
    puntaje_intereses: toNumber(row.puntaje_intereses),
    puntaje_personalidad: toNumber(row.puntaje_personalidad),
    puntaje_habilidades: toNumber(row.puntaje_habilidades),
    puntaje_motivacion: toNumber(row.puntaje_motivacion),
    respuestas_raw: stringifyJsonb(row.respuestas_raw) ?? "{}",
    riasec_r: toNumber(row.riasec_r),
    riasec_i: toNumber(row.riasec_i),
    riasec_a: toNumber(row.riasec_a),
    riasec_s: toNumber(row.riasec_s),
    riasec_e: toNumber(row.riasec_e),
    riasec_c: toNumber(row.riasec_c),
    notas: String(row.notas ?? ""),
    actualizado_en: toIso(row.actualizado_en),
  };
}

const LEAD_SUMMARY_COLUMNS = [
  "id",
  "timestamp",
  "nombre",
  "email",
  "celular",
  "consentimiento",
  "arquetipo",
  "modality",
  "confidence",
  "es_prueba",
  "carrera_1",
  "compatibilidad_1",
  "carrera_2",
  "compatibilidad_2",
  "carrera_3",
  "compatibilidad_3",
  "estado",
].join(",");

const LEAD_DETAIL_COLUMNS = [
  LEAD_SUMMARY_COLUMNS,
  "puntaje_intereses",
  "puntaje_personalidad",
  "puntaje_habilidades",
  "puntaje_motivacion",
  "respuestas_raw",
  "riasec_r",
  "riasec_i",
  "riasec_a",
  "riasec_s",
  "riasec_e",
  "riasec_c",
  "notas",
  "actualizado_en",
].join(",");

export interface LeadFilters {
  search?: string;
  archetype?: string;
  estado?: string;
  dateFrom?: string;
  dateTo?: string;
  modality?: string;
  esPrueba?: boolean;
  page?: number;
  pageSize?: number;
  includeTotal?: boolean;
  before?: Pick<LeadRow, "timestamp" | "id">;
}

export async function recordLeadAttempt(lead: LeadRowInsert, result: ScoringPipelineResult): Promise<boolean> {
  const supabase = getSupabase();
  const row: Record<string, unknown> = {
    nombre: lead.nombre,
    email: lead.email,
    celular: lead.celular,
    consentimiento: lead.consentimiento,
    puntaje_intereses: lead.puntaje_intereses,
    puntaje_personalidad: lead.puntaje_personalidad,
    puntaje_habilidades: lead.puntaje_habilidades,
    puntaje_motivacion: lead.puntaje_motivacion,
    arquetipo: lead.arquetipo,
    carrera_1: lead.carrera_1,
    compatibilidad_1: lead.compatibilidad_1,
    carrera_2: lead.carrera_2,
    compatibilidad_2: lead.compatibilidad_2,
    carrera_3: lead.carrera_3,
    compatibilidad_3: lead.compatibilidad_3,
    respuestas_raw: lead.respuestas_raw,
    riasec_r: lead.riasec_r,
    riasec_i: lead.riasec_i,
    riasec_a: lead.riasec_a,
    riasec_s: lead.riasec_s,
    riasec_e: lead.riasec_e,
    riasec_c: lead.riasec_c,
  };
  if (lead.requestId) row.request_id = lead.requestId;
  if (lead.esPrueba !== undefined) row.es_prueba = lead.esPrueba;
  if (lead.modality !== undefined) row.modality = lead.modality;
  if (lead.confidence !== undefined) row.confidence = lead.confidence;
  if (lead.aptitude_vec !== undefined) row.aptitude_vec = lead.aptitude_vec;
  if (lead.values_vec !== undefined) row.values_vec = lead.values_vec;
  if (lead.ranking !== undefined) row.ranking = lead.ranking;

  const { error } = await supabase.rpc("record_lead_attempt", {
    contact: row,
    result_data: result,
  });
  if (error) console.error("[record_lead_attempt] database error", { code: error.code });
  return !error;
}

/**
 * Filtros server-side reales sobre Postgres (ILIIKE, eq, rangos de fecha sobre
 * `timestamp`, paginación con range + count exacto).
 */
export async function getLeads(
  filters: LeadFilters = {}
): Promise<{ leads: LeadSummary[]; total: number }> {
  const supabase = getSupabase();
  const {
    search,
    archetype,
    estado,
    dateFrom,
    dateTo,
    modality,
    esPrueba,
    page = 1,
    pageSize = 20,
    includeTotal = true,
    before,
  } = filters;

  // Nota: postgrest-js v1 (bundled con supabase-js 2.112+) ya no acepta
  // select(columns, { count, head }): el count se pide vía Prefer: count=exact
  // y llega en Content-Range (cuenta TODOS los filtrados, antes del range).
  let query = supabase.from("leads").select(LEAD_SUMMARY_COLUMNS);
  if (includeTotal) query = query.setHeader("Prefer", "count=exact");

  if (search?.trim()) {
    const term = escapeLike(search.trim()).replace(/[\\"]/g, "\\$&");
    query = query.or(`nombre.ilike."%${term}%",email.ilike."%${term}%"`);
  }
  if (archetype) query = query.eq("arquetipo", archetype);
  if (estado) query = query.eq("estado", estado);
  if (modality) query = query.eq("modality", modality);
  if (typeof esPrueba === "boolean") query = query.eq("es_prueba", esPrueba);
  if (dateFrom) query = query.gte("timestamp", `${dateFrom}T00:00:00-05:00`);
  if (dateTo) query = query.lte("timestamp", `${dateTo}T23:59:59.999999-05:00`);
  if (before) {
    query = query.or(`timestamp.lt."${before.timestamp}",and(timestamp.eq."${before.timestamp}",id.lt.${before.id})`);
  }

  const start = (page - 1) * pageSize;
  const { data, count, error } = await query
    .order("timestamp", { ascending: false })
    .order("id", { ascending: false })
    .range(start, start + pageSize - 1);
  if (error) throw error;

  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  return {
    leads: rows.map(mapLeadSummary),
    total: count ?? 0,
  };
}

export async function getLeadDetail(id: number): Promise<AdminLeadDetail | null> {
  const { data, error } = await getSupabase()
    .from("leads")
    .select(LEAD_DETAIL_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapLeadDetail(data as unknown as Record<string, unknown>) : null;
}

/**
 * Actualiza estado/notas de un lead existente (toque actualizado_en).
 */
export async function updateLead(
  id: number,
  patch: { estado?: string; notas?: string }
): Promise<{ ok: boolean; updated: boolean }> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("leads")
    .update({ ...patch, actualizado_en: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, updated: false };
  return { ok: true, updated: (data ?? []).length > 0 };
}

/**
 * Elimina un lead por id. `deleted=false` si el id no existía.
 */
export async function deleteLead(
  id: number
): Promise<{ ok: boolean; deleted: boolean }> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("leads")
    .delete()
    .eq("id", id)
    .select("id");
  if (error) return { ok: false, deleted: false };
  return { ok: true, deleted: (data ?? []).length > 0 };
}

export interface AdminMetrics {
  total: number;
  thisWeek: number;
  thisMonth: number;
  daily: { date: string; count: number }[];
}

export type AdminRole = "super_admin" | "advisor";

export async function getActiveAdminRole(id: string): Promise<AdminRole | null> {
  const { data, error } = await getSupabase()
    .from("admin_users")
    .select("role")
    .eq("id", id)
    .eq("activo", true)
    .maybeSingle();
  if (error) throw error;
  return data?.role === "super_admin" || data?.role === "advisor" ? data.role : null;
}

export interface AdminUserRow {
  id: string;
  email: string;
  nombre: string;
  password_hash: string;
  password_salt: string;
  role: AdminRole;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

const ADMIN_USER_COLUMNS = "id, email, nombre, password_hash, password_salt, role, activo, created_at, updated_at";

export async function getAdminUserByEmail(email: string): Promise<AdminUserRow | null> {
  const { data, error } = await getSupabase()
    .from("admin_users")
    .select(ADMIN_USER_COLUMNS)
    .eq("email", email.toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return (data as AdminUserRow | null) ?? null;
}

export async function listAdminUsers(): Promise<Omit<AdminUserRow, "password_hash" | "password_salt">[]> {
  const { data, error } = await getSupabase()
    .from("admin_users")
    .select("id, email, nombre, role, activo, created_at, updated_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Omit<AdminUserRow, "password_hash" | "password_salt">[];
}

export async function createAdminUser(input: Pick<AdminUserRow, "email" | "nombre" | "password_hash" | "password_salt" | "role">) {
  const { data, error } = await getSupabase()
    .from("admin_users")
    .insert({ ...input, email: input.email.toLowerCase() })
    .select("id, email, nombre, role, activo, created_at, updated_at")
    .single();
  if (error) throw error;
  return data;
}

export async function updateAdminUser(id: string, patch: Partial<Pick<AdminUserRow, "nombre" | "role" | "activo" | "password_hash" | "password_salt">>) {
  const { data, error } = await getSupabase()
    .from("admin_users")
    .update(patch)
    .eq("id", id)
    .select("id, email, nombre, role, activo, created_at, updated_at")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAdminUser(id: string) {
  const { error } = await getSupabase().from("admin_users").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Métricas de contactos reales. Los registros de prueba quedan fuera.
 */
export async function getMetrics(): Promise<AdminMetrics> {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc("admin_lead_metrics");
  if (!error) return data as AdminMetrics;
  if (error.code !== "PGRST202" && error.code !== "42883") throw error;

  // Compatibilidad mientras el proyecto aplica la migración de métricas.
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const monthAgo = new Date(
    now.getTime() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  // OJO: cada builder DEBE ser independiente — postgrest-js muta el mismo objeto
  // si se reutiliza uno solo para los 3 counts (los filtros .gte() se acumulan
  // en la misma URL y total/thisWeek/thisMonth terminan siendo idénticos).
  const totalQuery = supabase
    .from("leads")
    .select("id")
    .setHeader("Prefer", "count=exact")
    .eq("es_prueba", false)
    .limit(0);
  const weekQuery = supabase
    .from("leads")
    .select("id")
    .setHeader("Prefer", "count=exact")
    .eq("es_prueba", false)
    .limit(0)
    .gte("timestamp", weekAgo);
  const monthQuery = supabase
    .from("leads")
    .select("id")
    .setHeader("Prefer", "count=exact")
    .eq("es_prueba", false)
    .limit(0)
    .gte("timestamp", monthAgo);

  const [totalRes, weekRes, monthRes] = await Promise.all([
    totalQuery,
    weekQuery,
    monthQuery,
  ]);
  if (totalRes.error || weekRes.error || monthRes.error) {
    throw totalRes.error ?? weekRes.error ?? monthRes.error;
  }

  const formatDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" });
  const dailyMap: Record<string, number> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    dailyMap[formatDay.format(d)] = 0;
  }

  const batchSize = 1000;
  const [firstDay] = Object.keys(dailyMap);
  let remaining = Infinity;
  for (let offset = 0; offset < remaining;) {
    let query = supabase
      .from("leads")
      .select("timestamp")
      .eq("es_prueba", false)
      .gte("timestamp", `${firstDay}T00:00:00-05:00`)
      .lte("timestamp", now.toISOString())
      .order("timestamp")
      .order("id");
    if (offset === 0) query = query.setHeader("Prefer", "count=exact");
    const { data: rows, count: rowCount, error: rowsError } = await query.range(offset, offset + batchSize - 1);
    if (rowsError) throw rowsError;
    if (!rows?.length) break;
    if (rowCount !== null) remaining = rowCount;
    for (const row of rows) {
      const day = formatDay.format(new Date(row.timestamp));
      if (dailyMap[day] !== undefined) dailyMap[day]++;
    }
    offset += rows.length;
  }

  return {
    total: totalRes.count ?? 0,
    thisWeek: weekRes.count ?? 0,
    thisMonth: monthRes.count ?? 0,
    daily: Object.entries(dailyMap).map(([date, count]) => ({ date, count })),
  };
}
