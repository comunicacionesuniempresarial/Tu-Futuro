"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTestStore } from "@/stores/test-store";
import LeadForm from "./LeadForm";
import BrandHeader from "@/features/landing/BrandHeader";
import { Footer } from "@/components/shared/Footer";
import { reportJourneyEvent } from "@/lib/journey";

function loadAnswers(): Record<string, number> | null {
  try {
    const stored = sessionStorage.getItem("tufuturo-results");
    return stored ? JSON.parse(stored)?.answers ?? null : null;
  } catch {
    return null;
  }
}

export default function LeadFormStep({ esPrueba = false }: { esPrueba?: boolean }) {
  const router = useRouter();
  const isCompleted = useTestStore((state) => state.isCompleted);
  const resetTest = useTestStore((state) => state.resetTest);
  const [answers, setAnswers] = useState<Record<string, number> | null | undefined>(undefined);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    const unsub = useTestStore.persist.onFinishHydration(() => setHasHydrated(true));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratación del store Zustand persist
    if (useTestStore.persist.hasHydrated()) setHasHydrated(true);
    return () => unsub();
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lectura post-hidratación para evitar hydration mismatch
    const storedAnswers = loadAnswers();
    setAnswers(storedAnswers);
    if (storedAnswers) reportJourneyEvent("form_view");
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    if (answers === null && !isCompleted) {
      router.replace(esPrueba ? "/test?prueba=1" : "/test");
    }
  }, [answers, esPrueba, isCompleted, router, hasHydrated]);

  if (!hasHydrated || !answers) {
    if (hasHydrated && answers === null && isCompleted) {
      return (
        <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center px-4">
          <div className="text-center space-y-6 max-w-md">
            <div className="w-16 h-16 mx-auto rounded-2xl brand-gradient flex items-center justify-center shadow-[0_0_30px_color-mix(in_srgb,var(--color-neon-primary)_35%,transparent)]">
              <svg className="w-8 h-8 text-[var(--color-deep)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
                <path d="M11 8v4" />
                <path d="M11 15.5h.01" />
              </svg>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-[var(--color-text-primary)]">
              No encontramos tus resultados
            </h1>
            <p className="text-[var(--color-text-secondary)] text-lg leading-relaxed">
              Cerraste la pestaña y perdimos el resultado de tu duelo.
            </p>
            <div className="flex flex-col items-center gap-4">
              <button
                onClick={() => {
                  resetTest();
                  router.replace(esPrueba ? "/test?prueba=1" : "/test");
                }}
                className="inline-flex items-center gap-3 bg-[linear-gradient(135deg,var(--color-neon-primary),var(--color-neon-secondary))] text-[var(--color-deep)] font-bold text-lg px-8 py-4 rounded-2xl shadow-[0_0_24px_color-mix(in_srgb,var(--color-neon-primary)_35%,transparent)] transition-all duration-300 hover:scale-105"
              >
                Hacer el test de nuevo
              </button>
              <Link
                href="/"
                className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-neon-secondary)] transition-colors font-medium"
              >
                Volver al inicio
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[var(--color-bg)] flex items-center justify-center">
        <div className="text-[var(--color-text-secondary)] font-medium" role="status" aria-label="Cargando resultados">Cargando...</div>
      </div>
    );
  }

  return (
    <>
    <div data-theme="dark" className="min-h-screen bg-[var(--color-bg)] flex flex-col relative overflow-hidden">
      {/* Lienzo del duelo — orbes dorados y turquesas */}
      <div aria-hidden="true" className="ambient-bg" />
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full bg-[var(--color-neon-primary)]/6 blur-[130px]" />
        <div className="absolute top-1/3 -right-40 w-[520px] h-[520px] rounded-full bg-[var(--color-neon-secondary)]/8 blur-[140px]" />
        <div className="absolute bottom-0 left-1/4 w-[440px] h-[440px] rounded-full bg-[var(--color-primary-container)]/8 blur-[120px]" />
      </div>

      <BrandHeader />

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 pt-20 pb-12 sm:pt-24 sm:pb-16">
        <div className="w-full max-w-lg animate-fade-in">
          <div className="mb-4 text-center sm:mb-6">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-neon-primary)]">
              Recibe orientación de admisiones
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
              Deja tus datos si quieres que te contactemos. Tu resultado está disponible en esta pestaña.
            </p>
            <Link
              href="/resultados"
              prefetch={false}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-neon-primary)] underline underline-offset-4"
            >
              Ver mis resultados sin registrarme
            </Link>
          </div>

          <div className="glass-panel neon-border rounded-3xl p-4 sm:p-6 md:p-8 shadow-[0_8px_40px_rgba(0,0,0,0.45)]">
            <LeadForm respuestas={answers} esPrueba={esPrueba} />
          </div>
        </div>
      </main>
    </div>
    <Footer />
    </>
  );
}
