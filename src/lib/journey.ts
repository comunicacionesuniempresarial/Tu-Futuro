export const JOURNEY_EVENTS = [
  "landing", "test_started", "form_view", "results_view", "lead_response",
  "lead_connection_error", "LCP", "INP", "CLS",
] as const;

type JourneyEvent = (typeof JOURNEY_EVENTS)[number];
let sampled: boolean | undefined;

export function reportJourneyEvent(event: JourneyEvent, value?: number, status?: number) {
  try {
    if (new URLSearchParams(location.search).get("prueba") === "1") return;
    if (sampled === undefined) {
      const stored = sessionStorage.getItem("tufuturo-telemetry");
      sampled = stored === null ? Math.random() < 0.1 : stored === "1";
      if (stored === null) sessionStorage.setItem("tufuturo-telemetry", sampled ? "1" : "0");
    }
    if (!sampled) return;

    const path = location.pathname;
    const page = path === "/" ? "landing" : path === "/test" ? "test"
      : path === "/resultados" ? "results" : null;
    if (!page) return;
    navigator.sendBeacon("/api/telemetry", JSON.stringify({
      event, page, value, status, mobile: matchMedia("(max-width: 639px)").matches,
    }));
  } catch {
    // Measurement must never interrupt the questionnaire.
  }
}
