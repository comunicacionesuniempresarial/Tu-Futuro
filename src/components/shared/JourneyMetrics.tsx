"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { reportJourneyEvent } from "@/lib/journey";

function reportVitals(metric: { name: string; value: number }) {
  if (metric.name === "LCP" || metric.name === "INP" || metric.name === "CLS") {
    reportJourneyEvent(metric.name, metric.value);
  }
}

export function JourneyMetrics() {
  const pathname = usePathname();
  useReportWebVitals(reportVitals);

  useEffect(() => {
    if (pathname === "/") reportJourneyEvent("landing");
    if (pathname === "/resultados") reportJourneyEvent("results_view");
  }, [pathname]);

  return null;
}
