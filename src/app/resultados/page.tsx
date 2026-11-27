"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { ResultsData } from "@/features/results/ResultsPage";
import { getRegisteredResult, subscribeToRegisteredResult } from "@/lib/registered-result";
import { isTestHydrated, subscribeToTestHydration, useTestStore } from "@/stores/test-store";
import { reportJourneyEvent } from "@/lib/journey";

const ResultsPage = dynamic(() => import("@/features/results/ResultsPage").then((mod) => mod.ResultsPage), {
  loading: () => <LoadingResults />,
});

function parseResults(stored: string): ResultsData | null {
  try {
    const data = JSON.parse(stored);
    return data?.archetype && data.riasecProfile && Array.isArray(data.rankedResults) ? data : null;
  } catch {
    return null;
  }
}

function DuelCanvas({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center px-4 relative overflow-hidden">
      {/* Lienzo del duelo — orbes dorados y turquesas */}
      <div aria-hidden="true" className="ambient-bg" />
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-[var(--color-neon-primary)]/5 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-[520px] h-[520px] rounded-full bg-[var(--color-neon-secondary)]/8 blur-[130px]" />
        <div className="absolute bottom-0 left-1/4 w-[440px] h-[440px] rounded-full bg-[var(--color-primary-container)]/8 blur-[110px]" />
      </div>
      {children}
    </div>
  );
}

function MissingResults({ isCompleted, esPrueba }: { isCompleted: boolean; esPrueba: boolean }) {
  const testUrl = isCompleted ? "/test?step=form" : "/test";
  const nextUrl = esPrueba ? `${testUrl}${isCompleted ? "&" : "?"}prueba=1` : testUrl;
  return (
    <DuelCanvas>
      <div className="text-center space-y-6 max-w-md relative z-10">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-[linear-gradient(135deg,var(--color-neon-primary),var(--color-neon-secondary))] flex items-center justify-center text-[var(--color-deep)] shadow-[0_0_30px_color-mix(in_srgb,var(--color-neon-primary)_35%,transparent)]">
          <svg
            className="w-10 h-10"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </div>
        <h1 className="font-display text-3xl font-bold text-[var(--color-text-primary)]">
          {isCompleted ? "Completa tu registro" : "Descubre tu perfil vocacional"}
        </h1>
        <p className="text-[var(--color-text-secondary)] leading-relaxed">
          {isCompleted
            ? "Envía tus datos para acceder a tus resultados."
            : "Responde las preguntas y regístrate para ver tus resultados."}
        </p>
        <div className="flex flex-col items-center gap-4">
          <Link
            href={nextUrl}
            className="card-glow inline-flex items-center gap-3 bg-[linear-gradient(135deg,var(--color-neon-primary),var(--color-neon-secondary))] text-[var(--color-deep)] font-bold text-lg px-8 py-4 rounded-2xl transition-all duration-300 hover:scale-105"
          >
            {isCompleted ? "Ir al formulario" : "Ir al test"}
          </Link>
          <Link
            href="/"
            className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-neon-primary)] transition-colors"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </DuelCanvas>
  );
}

function LoadingResults() {
  return (
    <DuelCanvas>
      <p role="status" className="text-[var(--color-text-secondary)]">Preparando tus resultados…</p>
    </DuelCanvas>
  );
}

export default function ResultadosPage() {
  const registeredResult = useSyncExternalStore(subscribeToRegisteredResult, getRegisteredResult, () => null);
  const hasHydrated = useSyncExternalStore(subscribeToTestHydration, isTestHydrated, () => false);
  const isCompleted = useTestStore((state) => state.isCompleted);
  const esPrueba = useTestStore((state) => state.esPrueba);
  const data = registeredResult ? parseResults(registeredResult) : null;
  const hasResult = Boolean(data);
  useEffect(() => {
    if (hasResult && !esPrueba) reportJourneyEvent("results_view");
  }, [hasResult, esPrueba]);

  if (!hasHydrated) return <LoadingResults />;
  return data ? <ResultsPage data={data} /> : <MissingResults isCompleted={isCompleted} esPrueba={esPrueba} />;
}
