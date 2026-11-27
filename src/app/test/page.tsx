"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import dynamic from "next/dynamic";
import TestWizard from "@/components/test/TestWizard";
import { useTestEntry } from "@/features/shared/hooks/useTestEntry";
import { useTestStore } from "@/stores/test-store";

const LeadFormStep = dynamic(() => import("@/components/lead/LeadFormStep"), {
  loading: () => <TestLoadingStatus message="Cargando el formulario…" />,
});

function TestLoadingStatus({ message }: { message: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-[var(--color-bg)] px-4 text-[var(--color-text-secondary)]">
      <p role="status">{message}</p>
    </div>
  );
}

function TestPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const entry = useTestEntry();
  const esPruebaStored = useTestStore((state) => state.esPrueba);
  const step = searchParams.get("step");
  const esPrueba = searchParams.get("prueba") === "1" || esPruebaStored;
  const resumeHref = entry.kind === "result"
    ? entry.href
    : step !== "form" && entry.kind === "registration"
      ? esPrueba ? "/test?step=form&prueba=1" : entry.href
      : null;

  useEffect(() => {
    if (resumeHref) router.replace(resumeHref);
  }, [resumeHref, router]);

  if (resumeHref) return <TestLoadingStatus message="Retomando tu avance…" />;
  if (step === "form") {
    return <LeadFormStep esPrueba={esPrueba} />;
  }

  return <TestWizard esPrueba={esPrueba} />;
}

export default function TestPage() {
  return (
    <Suspense fallback={<TestLoadingStatus message="Preparando el test…" />}>
      <TestPageContent />
    </Suspense>
  );
}
