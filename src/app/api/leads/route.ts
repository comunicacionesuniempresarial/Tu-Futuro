import { NextRequest, NextResponse } from "next/server";
import { LeadPayloadSchema } from "@/lib/schemas";
import { recordLeadAttempt } from "@/lib/supabase";
import { bestProgramVariants, getProgramById } from "@/lib/programs";
import { runScoringPipeline } from "@/lib/scoring/pipeline";
import { clientIp, MAX_JSON_BODY_BYTES } from "@/lib/request-security";

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const configuredLimit = Number(process.env.LEADS_RATE_LIMIT_PER_MINUTE);
const rateLimitMax = Number.isSafeInteger(configuredLimit) && configuredLimit > 0 ? configuredLimit : 300;
const rateLimitWindow = 60_000;
let nextCleanup = 0;

function retryAfter(ip: string): number {
  const now = Date.now();
  if (now >= nextCleanup) {
    for (const [key, entry] of rateLimitMap) {
      if (entry.resetAt <= now) rateLimitMap.delete(key);
    }
    nextCleanup = now + rateLimitWindow;
  }

  const record = rateLimitMap.get(ip);
  if (!record || record.resetAt <= now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + rateLimitWindow });
    return 0;
  }

  if (record.count >= rateLimitMax) return Math.ceil((record.resetAt - now) / 1000);
  record.count++;
  return 0;
}

export async function POST(request: NextRequest) {
  // Rate limiting por IP real. En Vercel, x-vercel-forwarded-for ya viene
  // saneado por la plataforma (x-forwarded-for es spoofeable por el cliente).
  // El Map es por-instancia: en serverless multi-instancia es un límite blando.
  const ip = clientIp(request);

  const waitSeconds = retryAfter(ip);
  if (waitSeconds) {
    return NextResponse.json(
      { error: "Demasiadas solicitudes. Intenta de nuevo en un minuto." },
      { status: 429, headers: { "Retry-After": String(waitSeconds) } }
    );
  }

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_JSON_BODY_BYTES) {
      return NextResponse.json({ error: "Solicitud demasiado grande" }, { status: 413 });
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      // Body malformado → 400, no 500
      return NextResponse.json(
        { error: "JSON inválido" },
        { status: 400 }
      );
    }

    // Validate with Zod
    const result = LeadPayloadSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { errors: result.error.issues },
        { status: 400 }
      );
    }

    const data = result.data;

    const scoring = runScoringPipeline(data.respuestas);
    const { riasecProfile } = scoring;
    const toPercent = (score: number) => Math.round(score * 100);
    const ranking = scoring.rankedResults.map(({ programId, overallScore }) => ({
      programId,
      compatibility: Math.round(overallScore),
    }));
    const top3 = bestProgramVariants(scoring.rankedResults).slice(0, 3).map((entry) => ({
      carrera: getProgramById(entry.programId)?.name ?? "",
      compatibilidad: Math.round(entry.overallScore),
    }));

    const saved = await recordLeadAttempt({
      nombre: data.nombre.trim(),
      email: data.email,
      celular: data.celular,
      consentimiento: data.consentimiento,
      puntaje_intereses: toPercent(riasecProfile.R),
      puntaje_personalidad: toPercent(riasecProfile.I),
      puntaje_habilidades: toPercent(riasecProfile.A),
      puntaje_motivacion: toPercent(riasecProfile.S),
      arquetipo: scoring.archetype.id,
      modality: scoring.modalityResult.recommendation,
      confidence: scoring.modalityResult.confidence,
      aptitude_vec: scoring.aptitudeVec,
      values_vec: scoring.valuesVec,
      ranking,
      carrera_1: top3[0]?.carrera ?? "",
      compatibilidad_1: top3[0]?.compatibilidad ?? 0,
      carrera_2: top3[1]?.carrera ?? "",
      compatibilidad_2: top3[1]?.compatibilidad ?? 0,
      carrera_3: top3[2]?.carrera ?? "",
      compatibilidad_3: top3[2]?.compatibilidad ?? 0,
      respuestas_raw: data.respuestas,
      riasec_r: toPercent(riasecProfile.R),
      riasec_i: toPercent(riasecProfile.I),
      riasec_a: toPercent(riasecProfile.A),
      riasec_s: toPercent(riasecProfile.S),
      riasec_e: toPercent(riasecProfile.E),
      riasec_c: toPercent(riasecProfile.C),
      requestId: data.requestId,
      esPrueba: data.esPrueba,
    }, scoring);

    if (!saved) {
      return NextResponse.json(
        { error: "Error al guardar el lead. Intenta de nuevo." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, result: { ...scoring, answers: data.respuestas } });
  } catch (err) {
    console.error("[api/leads] POST falló", {
      error: err instanceof Error ? err.message : String(err),
      email: undefined, // no loguear el cuerpo: puede contener datos personales
    });
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
