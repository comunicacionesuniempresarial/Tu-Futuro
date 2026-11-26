"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import dynamic from "next/dynamic";
import TestWizard from "@/components/test/TestWizard";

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
  const searchParams = useSearchParams();
  const step = searchParams.get("step");
  const esPrueba = searchParams.get("prueba") === "1";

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
