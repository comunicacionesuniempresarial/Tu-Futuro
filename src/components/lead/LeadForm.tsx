"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { reportJourneyEvent } from "@/lib/journey";
import { saveRegisteredResult } from "@/lib/registered-result";

interface LeadFormProps {
  respuestas: Record<string, number>;
  esPrueba?: boolean;
}

const requestTimeout = 15_000;
const inputClassName = "min-h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 px-3 py-2.5 text-base text-[var(--color-text-primary)] outline-none transition-colors placeholder:text-[var(--color-text-secondary)]/70 focus:border-[var(--color-neon-primary)] focus:ring-2 focus:ring-[var(--color-neon-primary)]/20 aria-invalid:border-red-400 sm:px-4";

function retryDelay(value: string | null): number {
  if (!value) return 60;
  const seconds = /^\d+$/.test(value) ? Number(value) : Math.ceil((Date.parse(value) - Date.now()) / 1_000);
  return Number.isFinite(seconds) ? Math.min(3_600, Math.max(1, seconds)) : 60;
}

export default function LeadForm({ respuestas, esPrueba = false }: LeadFormProps) {
  const router = useRouter();
  const pendingSubmit = useRef(false);
  const requestId = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const pendingErrorFocus = useRef(false);
  const [formData, setFormData] = useState({
    nombre: "",
    email: "",
    celular: "",
    consentimiento: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [retryUntil, setRetryUntil] = useState<number | null>(null);
  const [retryReady, setRetryReady] = useState(false);

  useEffect(() => {
    if (!pendingErrorFocus.current) return;
    pendingErrorFocus.current = false;
    const firstInvalid = formRef.current?.querySelector<HTMLInputElement>("input[aria-invalid='true']");
    (firstInvalid ?? errorRef.current)?.focus();
  }, [errors, submitError]);

  useEffect(() => {
    if (retryUntil === null) return;
    const timer = window.setTimeout(() => {
      setRetryUntil(null);
      setSubmitError("");
      setRetryReady(true);
    }, Math.max(0, retryUntil - Date.now()));
    return () => window.clearTimeout(timer);
  }, [retryUntil]);

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingSubmit.current || retryUntil !== null) return;
    pendingSubmit.current = true;
    setSubmitError("");
    setErrors({});
    setRetryReady(false);
    setIsSubmitting(true);

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), requestTimeout);

    try {
      requestId.current ??= crypto.randomUUID?.() ?? String(Date.now());
      const startedAt = performance.now();
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, respuestas, esPrueba, requestId: requestId.current }),
        signal: controller.signal,
      });
      if (!esPrueba) {
        reportJourneyEvent("lead_response", Math.round(performance.now() - startedAt), response.status);
      }

      if (response.status === 429) {
        const seconds = retryDelay(response.headers.get("Retry-After"));
        pendingErrorFocus.current = true;
        setRetryUntil(Date.now() + seconds * 1_000);
        setSubmitError(`Hay muchos envíos en este momento. Espera ${seconds} ${seconds === 1 ? "segundo" : "segundos"} para volver a intentarlo. Tus datos siguen aquí.`);
        return;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        pendingErrorFocus.current = true;
        if (Array.isArray(data?.errors) && data.errors.length > 0) {
          const fieldErrors: Record<string, string> = {};
          data.errors.forEach((err: { path?: string[]; message: string }) => {
            const field = err.path?.[0];
            if (field) fieldErrors[field] = err.message;
          });
          setErrors(fieldErrors);
          if (fieldErrors.respuestas) setSubmitError(fieldErrors.respuestas);
        } else {
          setSubmitError(typeof data?.error === "string" ? data.error : "No pudimos guardar tus datos. Vuelve a intentarlo.");
        }
        return;
      }

      const { ok, result } = await response.json();
      if (ok !== true || !result) throw new Error("Resultado no disponible");
      saveRegisteredResult(result);
      setSubmitted(true);
      router.replace(esPrueba ? "/resultados?prueba=1" : "/resultados");
    } catch {
      if (!esPrueba) reportJourneyEvent("lead_connection_error");
      pendingErrorFocus.current = true;
      setSubmitError(controller.signal.aborted
        ? "La solicitud tardó demasiado. Tus datos siguen aquí. Vuelve a intentarlo."
        : "No pudimos confirmar el guardado. Revisa tu conexión y vuelve a intentarlo.");
    } finally {
      window.clearTimeout(timeout);
      pendingSubmit.current = false;
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="text-center space-y-6 py-8">
        <div className="w-20 h-20 mx-auto rounded-3xl brand-gradient flex items-center justify-center shadow-[0_0_30px_color-mix(in_srgb,var(--color-neon-primary)_35%,transparent)] animate-pop-in">
          <svg className="w-10 h-10 text-[var(--color-deep)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
            <path d="M5 3v4" />
            <path d="M19 17v4" />
            <path d="M3 5h4" />
            <path d="M17 19h4" />
          </svg>
        </div>
        <h2 className="text-2xl md:text-3xl font-black text-[var(--color-text-primary)]">
          ¡Gracias, {formData.nombre}!
        </h2>
        <p role="status" className="text-[var(--color-text-secondary)] text-lg leading-relaxed">
          Recibimos tus datos. Abriendo tus resultados…
        </p>
        <Link
          href={esPrueba ? "/resultados?prueba=1" : "/resultados"}
          className="inline-flex items-center gap-2 brand-gradient text-[var(--color-deep)] font-bold px-8 py-3.5 rounded-2xl transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-[0_0_30px_color-mix(in_srgb,var(--color-neon-primary)_30%,transparent)]"
        >
          Ver mis resultados
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Link>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} aria-busy={isSubmitting} className="space-y-3 sm:space-y-5">
      {/* Nombre */}
      <div className="space-y-1 sm:space-y-2">
        <label htmlFor="lead-nombre" className="block text-sm font-semibold text-[var(--color-text-primary)] sm:text-base">
          Tu nombre
        </label>
        <input
            id="lead-nombre"
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={100}
            required
            value={formData.nombre}
            aria-invalid={Boolean(errors.nombre)}
            aria-describedby={errors.nombre ? "lead-nombre-error" : undefined}
            onChange={(e) => handleChange("nombre", e.target.value)}
            className={inputClassName}
        />
        {errors.nombre && (
          <p id="lead-nombre-error" role="alert" className="text-sm text-red-500">{errors.nombre}</p>
        )}
      </div>

      {/* Email */}
      <div className="space-y-1 sm:space-y-2">
        <label htmlFor="lead-email" className="block text-sm font-semibold text-[var(--color-text-primary)] sm:text-base">
          Tu correo
        </label>
        <input
            id="lead-email"
            type="email"
            autoComplete="email"
            maxLength={200}
            required
            value={formData.email}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "lead-email-error" : undefined}
            onChange={(e) => handleChange("email", e.target.value)}
            className={inputClassName}
        />
        {errors.email && (
          <p id="lead-email-error" role="alert" className="text-sm text-red-500">{errors.email}</p>
        )}
      </div>

      {/* Celular */}
      <div className="space-y-1 sm:space-y-2">
        <label htmlFor="lead-celular" className="block text-sm font-semibold text-[var(--color-text-primary)] sm:text-base">
          Tu celular
        </label>
        <input
            id="lead-celular"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={30}
            required
            value={formData.celular}
            aria-invalid={Boolean(errors.celular)}
            aria-describedby={errors.celular ? "lead-celular-error" : undefined}
            onChange={(e) => handleChange("celular", e.target.value)}
            className={inputClassName}
        />
        {errors.celular && (
          <p id="lead-celular-error" role="alert" className="text-sm text-red-500">{errors.celular}</p>
        )}
      </div>

      {/* Consent checkbox */}
      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/35 px-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-sm font-semibold text-[var(--color-text-primary)]">
          <input
            id="lead-consentimiento"
            type="checkbox"
            required
            checked={formData.consentimiento}
            aria-invalid={Boolean(errors.consentimiento)}
            aria-describedby={errors.consentimiento ? "lead-consentimiento-error" : undefined}
            onChange={(e) => handleChange("consentimiento", e.target.checked)}
            className="size-5 shrink-0 rounded border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-neon-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-neon-primary)]"
          />
          Acepto el tratamiento de mis datos personales
        </label>
        {errors.consentimiento && (
          <p id="lead-consentimiento-error" role="alert" className="text-sm text-red-400">{errors.consentimiento}</p>
        )}
        <details className="border-t border-[var(--color-border)]">
          <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-[var(--color-neon-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-neon-primary)]">
            Leer la autorización completa
          </summary>
          <p className="pb-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            Acepto el tratamiento de mis datos personales{" "}
            por parte de la Fundación Universitaria Empresarial de la CCB
            (Uniempresarial), con NIT 830.084.876-6, para las siguientes
            finalidades: contacto por parte del equipo de admisiones sobre
            programas académicos, envío de información sobre eventos,
            convocatorias y procesos de admisión, y seguimiento del proceso de
            orientación vocacional. Mis datos serán tratados conforme a la{" "}
            <strong className="text-[var(--color-text-primary)]">Ley 1581 de 2012</strong> y su
            decreto reglamentario 1377 de 2013. Tengo derecho a acceder,
            rectificar, suprimir y/o portar mis datos personales en cualquier
            momento, escribiendo a{" "}
            <a
              href="mailto:admisiones@uniempresarial.edu.co"
              className="text-[var(--color-neon-primary)] hover:underline"
            >
              admisiones@uniempresarial.edu.co
            </a>
            .
          </p>
        </details>
      </div>

      {/* Submit error */}
      {submitError && (
        <div ref={errorRef} tabIndex={-1} role="alert" className="scroll-mt-24 rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-sm text-red-300 focus-visible:outline-2 focus-visible:outline-red-300">
          {submitError}
        </div>
      )}
      {retryReady && <p role="status" className="text-sm text-[var(--color-text-secondary)]">Ya puedes volver a intentarlo.</p>}

      {/* Submit button */}
      <button
        type="submit"
        disabled={isSubmitting || retryUntil !== null}
        className="card-glow brand-gradient min-h-12 w-full rounded-xl px-3 py-3 text-base font-bold text-[var(--color-deep)] transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:text-lg"
      >
        {isSubmitting ? "Guardando tus datos…" : "Registrarme y ver mis resultados"}
      </button>
    </form>
  );
}
