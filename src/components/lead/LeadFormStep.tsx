"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { isTestHydrated, subscribeToTestHydration, useTestStore } from "@/stores/test-store";
import LeadForm from "./LeadForm";
import BrandHeader from "@/features/landing/BrandHeader";
import { Footer } from "@/components/shared/Footer";
import { reportJourneyEvent } from "@/lib/journey";

export default function LeadFormStep({ esPrueba = false }: { esPrueba?: boolean }) {
  const router = useRouter();
  const isCompleted = useTestStore((state) => state.isCompleted);
  const answers = useTestStore((state) => state.answers);
  const storedTestMode = useTestStore((state) => state.esPrueba);
  const testMode = esPrueba || storedTestMode;
  const hasHydrated = useSyncExternalStore(subscribeToTestHydration, isTestHydrated, () => false);

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isCompleted) {
      router.replace(testMode ? "/test?prueba=1" : "/test");
    } else {
      reportJourneyEvent("form_view");
    }
  }, [hasHydrated, isCompleted, router, testMode]);

  if (!hasHydrated || !isCompleted) {
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--color-bg)] px-4 text-[var(--color-text-secondary)]">
        <p role="status">Preparando el formulario…</p>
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
                Regístrate para ver tus resultados
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
                Completa tus datos para descubrir tu perfil y recibir orientación de admisiones.
              </p>
            </div>

            <div className="glass-panel neon-border rounded-3xl p-4 sm:p-6 md:p-8 shadow-[0_8px_40px_rgba(0,0,0,0.45)]">
              <LeadForm respuestas={answers} esPrueba={testMode} />
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </>
  );
}
