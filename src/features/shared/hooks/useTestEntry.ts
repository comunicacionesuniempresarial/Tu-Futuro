"use client";

import { useSyncExternalStore } from "react";
import { getRegisteredResult, subscribeToRegisteredResult } from "@/lib/registered-result";
import { isTestHydrated, subscribeToTestHydration, useTestStore } from "@/stores/test-store";

export function useTestEntry() {
  const ready = useSyncExternalStore(subscribeToTestHydration, isTestHydrated, () => false);
  const answered = useTestStore((state) => Object.keys(state.answers).length);
  const completed = useTestStore((state) => state.isCompleted);
  const esPrueba = useTestStore((state) => state.esPrueba);
  const hasResult = Boolean(useSyncExternalStore(subscribeToRegisteredResult, getRegisteredResult, () => null));
  const testHref = ready && esPrueba ? "/test?prueba=1" : "/test";
  const resultHref = ready && esPrueba ? "/resultados?prueba=1" : "/resultados";

  if (ready && hasResult) {
    return { kind: "result", href: resultHref, testHref, label: "Ver mi resultado", answered } as const;
  }
  if (ready && completed) {
    const href = esPrueba ? "/test?step=form&prueba=1" : "/test?step=form";
    return { kind: "registration", href, testHref, label: "Continuar registro", answered } as const;
  }
  if (ready && answered > 0) {
    return { kind: "draft", href: testHref, testHref, label: "Continuar test", answered } as const;
  }
  return { kind: "new", href: testHref, testHref, label: "Inicia el test", answered: 0 } as const;
}
