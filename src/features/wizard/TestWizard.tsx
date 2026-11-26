"use client";

import {
  useTestStore,
  TOTAL_STEPS,
} from "@/stores/test-store";
import { QUESTION_BANK } from "@/lib/questions/question-bank";
import { runScoringPipeline } from "@/lib/scoring/pipeline";
import { reportJourneyEvent } from "@/lib/journey";
import QuestionCard from "./QuestionCard";
import LayerTransition from "./LayerTransition";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "@/features/shared/hooks/useReducedMotion";
import { useRef, useCallback, useEffect, useState } from "react";

const ENCOURAGEMENTS = [
  "Vas desbloqueando tu perfil.",
  "Buena jugada. Sigue con lo primero que pienses.",
  "Tu resultado empieza a tomar forma.",
  "Ufff, vas muy bien. Rómpela en el siguiente nivel.",
  "El modelo dual te espera!!!!",
  "Vamos vamoss!!!",
  "No la pienses!",
  "Esa es la actitud, confia en tu instinto",
  "Rompela, este es tu momento",
];

export default function TestWizard({ esPrueba = false }: { esPrueba?: boolean }) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const {
    step,
    answers,
    disclaimerAccepted,
    currentLayer,
    setStep,
    nextStep,
    prevStep,
    setAnswer,
    setRiasecProfile,
    setModalityResult,
    setArchetypeId,
    completeTest,
    acceptDisclaimer,
  } = useTestStore();

  const currentQuestion = QUESTION_BANK[step - 1];
  const isDisclaimer = !disclaimerAccepted && step === 1 && Object.keys(answers).length === 0;
  const phase = step === 1 ? 1 : step === 6 ? 2 : step === 11 ? 3 : null;

  const questionRef = useRef<HTMLDivElement>(null);
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [slideDirection, setSlideDirection] = useState<"next" | "prev">("next");
  const [isAdvancing, setIsAdvancing] = useState(false);

  useEffect(() => {
    if (!currentQuestion || isDisclaimer) return;
    questionRef.current?.querySelector<HTMLElement>("[data-question-heading]")?.focus({ preventScroll: true });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
  }, [currentQuestion, isDisclaimer]);

  // Abandon confirmation dialog + focus restoration
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);
  const abandonTriggerRef = useRef<HTMLButtonElement>(null);
  const abandonDialogRef = useRef<HTMLDivElement>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  // Focus trap for Abandon Dialog: focus the first button when dialog opens,
  // restore focus to the trigger button when it closes.
  useEffect(() => {
    if (showAbandonConfirm && abandonDialogRef.current) {
      // Focus the first focusable element inside the dialog (the "Seguir" button)
      const firstButton = abandonDialogRef.current.querySelector("button") as HTMLButtonElement | null;
      firstButton?.focus();
    }
  }, [showAbandonConfirm]);

  const stopAudio = () => {
    audioRef.current?.pause();
    setAudioPlaying(false);
  };

  const toggleAudio = async () => {
    if (!audioRef.current) {
      const audio = new Audio("/audio/route-66-web.m4a");
      audio.loop = true;
      audio.volume = 0.15;
      audioRef.current = audio;
    }
    const audio = audioRef.current;
    if (!audio.paused) {
      stopAudio();
      return;
    }
    try {
      await audio.play();
      if (audioRef.current === audio) setAudioPlaying(!audio.paused);
    } catch {
      if (audioRef.current === audio) setAudioPlaying(false);
    }
  };

  const clearAdvance = () => {
    if (autoAdvanceTimer.current !== null) {
      clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = null;
    }
    setIsAdvancing(false);
  };

  const abandonDuel = () => {
    clearAdvance();
    stopAudio();
    useTestStore.getState().resetTest();
    sessionStorage.removeItem("tufuturo-results");
    router.push("/");
  };

  const requestAbandon = () => {
    clearAdvance();
    if (Object.keys(answers).length > 0) {
      setShowAbandonConfirm(true);
    } else {
      abandonDuel();
    }
  };

  const dismissAbandon = () => {
    setShowAbandonConfirm(false);
    abandonTriggerRef.current?.focus();
  };

  useEffect(() => {
    return () => {
      if (autoAdvanceTimer.current !== null) clearTimeout(autoAdvanceTimer.current);
    };
  }, []);

  /** Run all scoring engines and store results */
  const runScoring = useCallback(() => {
    const state = useTestStore.getState();
    const { answers } = state;
    const firstUnanswered = QUESTION_BANK.findIndex((question) => {
      const answer = answers[question.id];
      const offset = question.type === "likert-5" ? 1 : 0;
      return !Number.isInteger(answer) || answer < offset || answer >= offset + (question.options?.length ?? 0);
    });
    if (firstUnanswered !== -1) {
      setSlideDirection("prev");
      setStep(firstUnanswered + 1);
      return;
    }

    // Run the pure scoring pipeline
    const result = runScoringPipeline(answers);

    // Persist to Zustand store for cross-component access
    setRiasecProfile(result.riasecProfile);
    setModalityResult(result.modalityResult);
    setArchetypeId(result.archetype.id);

    // Store results in sessionStorage for results page
    sessionStorage.setItem(
      "tufuturo-results",
      JSON.stringify({
        riasecProfile: result.riasecProfile,
        modalityResult: result.modalityResult,
        archetype: result.archetype,
        aptitudeVec: result.aptitudeVec,
        valuesVec: result.valuesVec,
        rankedResults: result.rankedResults,
        answers,
      })
    );

    completeTest();
    // Preserva el modo prueba (?prueba=1) al pasar al formulario
    router.push(esPrueba ? "/test?step=form&prueba=1" : "/test?step=form");
  }, [
    setRiasecProfile,
    setModalityResult,
    setArchetypeId,
    setStep,
    completeTest,
    router,
    esPrueba,
  ]);

  const startTest = () => {
    reportJourneyEvent("test_started");
    acceptDisclaimer();
    setStep(1);
  };

  const advance = () => {
    clearAdvance();
    if (step < TOTAL_STEPS) {
      setSlideDirection("next");
      nextStep();
      return;
    }
    stopAudio();
    runScoring();
  };

  const handleAnswerSelect = (value: number) => {
    if (!currentQuestion) return;
    setAnswer(currentQuestion.id, value);
    clearAdvance();
    setIsAdvancing(true);
    autoAdvanceTimer.current = setTimeout(advance, 300);
  };

  const handlePrev = () => {
    clearAdvance();
    setSlideDirection("prev");
    prevStep();
  };

  const currentAnswered = currentQuestion && answers[currentQuestion.id] !== undefined;

  // Determine display step for progress bar
  const displayStep = isDisclaimer ? 0 : step;

  return (
    <div className="min-h-[100dvh] bg-[var(--color-bg)] flex flex-col relative overflow-x-clip">
      {/* Ambient duel background — rayos de luz, estrellas, partículas y orbes */}
      <div aria-hidden="true" className="ambient-bg" />
      {!prefersReduced && (
        <>
          {/* Rayos de luz giratorios */}
          <div aria-hidden="true" className="ambient-rays" />
          {/* Estrellas titilantes */}
          <div aria-hidden="true" className="ambient-stars">
            {[
              { top: "8%", left: "6%", size: 3, delay: "0s", duration: "3.2s" },
              { top: "14%", left: "92%", size: 2, delay: "0.6s", duration: "4.1s" },
              { top: "24%", left: "78%", size: 3, delay: "1.2s", duration: "3.6s" },
              { top: "32%", left: "14%", size: 2, delay: "0.9s", duration: "4.4s" },
              { top: "42%", left: "88%", size: 2, delay: "1.8s", duration: "3.9s" },
              { top: "52%", left: "34%", size: 3, delay: "0.3s", duration: "4.7s" },
            ].map((s, i) => (
              <span
                key={i}
                className="star"
                style={{
                  top: s.top,
                  left: s.left,
                  width: s.size,
                  height: s.size,
                  animationDelay: s.delay,
                  animationDuration: s.duration,
                }}
              />
            ))}
            {/* Destellos de estrella (cruz de 4 puntas) */}
            {[
              { top: "18%", left: "22%", delay: "0.8s", duration: "5.2s" },
              { top: "48%", left: "12%", delay: "0.2s", duration: "5.8s" },
              { top: "82%", left: "46%", delay: "1.1s", duration: "6.4s" },
            ].map((s, i) => (
              <span
                key={`spark-${i}`}
                className="star-spark"
                style={{
                  top: s.top,
                  left: s.left,
                  animationDelay: s.delay,
                  animationDuration: s.duration,
                }}
              />
            ))}
          </div>
          <div aria-hidden="true" className="ambient-constellations" />
        </>
      )}
      {!prefersReduced && (
        <div aria-hidden="true" className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          {[0, 2].map((i) => (
            <span
              key={i}
              className="particle"
              style={{
                left: `${10 + i * 19}%`,
                width: 3 + (i % 3) * 2,
                height: 3 + (i % 3) * 2,
                animationDuration: `${9 + (i % 4) * 3}s`,
                animationDelay: `${i * 1.7}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* Header with progress */}
      <div className="sticky top-0 z-40 glass">
        <div className="w-full overflow-x-clip px-3 py-3 sm:px-6 sm:py-4 relative">
          <div className="space-y-2 sm:space-y-3">
            {/* Mana bar — energía mística del duelo */}
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-2 sm:flex sm:gap-3">
              <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-neon-secondary)] shrink-0">
                ✦ Energía Mística
              </span>
              <div
                role="progressbar"
                aria-label="Energía mística"
                aria-valuemin={0}
                aria-valuemax={TOTAL_STEPS}
                aria-valuenow={displayStep}
                data-motion={prefersReduced ? "static" : "animated"}
                className="h-2 flex-1 min-w-0 rounded-full bg-[var(--color-surface-elevated)] overflow-hidden relative"
              >
                <div
                  className="mana-bar-fill h-full rounded-full"
                  style={{ transform: `scaleX(${Math.min(100, (displayStep / TOTAL_STEPS) * 100)}%)` }}
                />
                {/* Deterministic sparkle positions to avoid hydration mismatch */}
                {[
                  { left: "12%", bottom: "8%", delay: "0.3s", duration: "1.8s" },
                  { left: "28%", bottom: "14%", delay: "1.1s", duration: "2.4s" },
                  { left: "45%", bottom: "5%", delay: "0.7s", duration: "1.5s" },
                  { left: "58%", bottom: "18%", delay: "1.8s", duration: "2.1s" },
                ].map((s, i) => (
                  <div
                    key={i}
                    className="absolute w-1 h-1 bg-[var(--color-neon-secondary)] rounded-full animate-pulse"
                    style={{
                      left: s.left,
                      bottom: s.bottom,
                      animationDelay: s.delay,
                      animationDuration: s.duration,
                    }}
                  />
                ))}
              </div>
              <span className="text-xs font-bold text-[var(--color-text-secondary)] shrink-0 tabular-nums">
                {isDisclaimer ? "Intro" : (
                  <><span className="hidden sm:inline">Pregunta </span>{displayStep}/{TOTAL_STEPS}</>
                )}
              </span>
              {/* Audio toggle */}
              <button
                onClick={toggleAudio}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-neon-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-neon-primary)] shrink-0"
                aria-label={audioPlaying ? "Pausar música" : "Reproducir música"}
              >
                {audioPlaying ? (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                  </svg>
                )}
              </button>
              {/* Abandonar el duelo — texto completo en sm+, solo X en mobile */}
              <button
                ref={abandonTriggerRef}
                onClick={requestAbandon}
                className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-error)] hover:text-[var(--color-error)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-neon-primary)] shrink-0"
                aria-label="Abandonar duelo"
              >
                <svg className="w-4 h-4 sm:hidden" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span className="hidden sm:inline">Abandonar Duelo</span>
              </button>
            </div>

            <div className="space-y-2 min-w-0">
              {!isDisclaimer && (
                <div className="flex items-center justify-center gap-x-2 gap-y-1 sm:flex-col rounded-xl border border-[var(--color-neon-secondary)]/25 bg-[var(--color-neon-secondary)]/10 px-2 py-1.5 text-center sm:px-4 sm:py-2 shadow-[0_0_22px_color-mix(in_srgb,var(--color-neon-secondary)_12%,transparent)]">
                  <p className="text-sm sm:text-base font-bold text-[var(--color-neon-primary)] drop-shadow-[0_0_10px_color-mix(in_srgb,var(--color-neon-primary)_35%,transparent)]" aria-live="polite">
                    {ENCOURAGEMENTS[Math.min(ENCOURAGEMENTS.length - 1, Math.floor(displayStep / 4))]}
                  </p>
                  <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--color-text-secondary)]/80">
                    {currentLayer}/3 fases
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 pb-6 pt-3 sm:px-6 sm:pt-6 lg:flex lg:items-center lg:justify-center lg:py-6 relative z-10 overflow-x-clip">
        <div className="w-full max-w-6xl mx-auto">
          {/* Disclaimer */}
          {isDisclaimer && (
            <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6">
              <div className="rounded-2xl p-4 sm:p-6 md:p-8 border border-[var(--color-border)] space-y-5 bg-[var(--color-surface)]/95">
                <h2 className="flex min-w-0 items-start gap-3 text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl md:text-3xl">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl text-[var(--color-text-secondary)] sm:h-12 sm:w-12">
                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
                      <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
                      <path d="M7 21h10" />
                      <path d="M12 3v18" />
                      <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
                    </svg>
                  </span>
                  <span className="min-w-0 break-words">Descargo de Responsabilidad</span>
                </h2>
                <div className="space-y-3 text-[var(--color-text-secondary)] text-base sm:text-lg md:text-xl leading-relaxed">
                  <p>
                    El test vocacional es una herramienta de orientación{" "}
                    <strong className="text-[var(--color-text-primary)]">
                      informativa y complementaria
                    </strong>
                    . Los resultados NO constituyen:
                  </p>
                  <ul className="list-disc list-inside space-y-1.5 ml-2">
                    <li>Diagnóstico psicológico o psicométrico certificado</li>
                    <li>Garantía de admisión a Uniempresarial</li>
                    <li>Promesa de empleabilidad o resultado profesional</li>
                    <li>Sustitución de orientación vocacional profesional</li>
                  </ul>
                  <p>
                    Los resultados son una guía basada en auto-percepción. La
                    decisión de carrera es responsabilidad del estudiante y su
                    familia.
                  </p>
                </div>
              </div>

              <button
                onClick={startTest}
                className="w-full font-bold py-4 rounded-2xl text-[var(--color-deep)] bg-[linear-gradient(135deg,var(--color-neon-primary),var(--color-neon-secondary))] transition-transform duration-150 will-change-transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_24px_color-mix(in_srgb,var(--color-neon-primary)_35%,transparent)]"
              >
                Entendido, empezar
              </button>
            </div>
          )}

          {!isDisclaimer && currentQuestion && (
            <div className="space-y-3 sm:space-y-5">
              {phase && <LayerTransition layer={phase} />}
              <div
                key={currentQuestion.id}
                ref={questionRef}
                data-question-transition
                data-direction={slideDirection}
                className={prefersReduced ? undefined : slideDirection === "next" ? "animate-slide-in-right" : "animate-slide-in-left"}
              >
                <QuestionCard
                  question={currentQuestion}
                  value={answers[currentQuestion.id]}
                  onChange={handleAnswerSelect}
                />
              </div>

              <div className="mx-auto flex min-h-11 max-w-4xl items-center gap-3">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="flex min-h-11 items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/60 px-4 py-2 font-semibold text-[var(--color-text-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--color-neon-primary)]"
                  >
                    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 17l-5-5m0 0l5-5m-5 5h12" />
                    </svg>
                    Anterior
                  </button>
                )}
                {isAdvancing ? (
                  <p className="flex-1 text-right text-sm text-[var(--color-text-secondary)]" role="status">
                    Avanzando…
                  </p>
                ) : currentAnswered && (
                  <button
                    type="button"
                    onClick={advance}
                    className="ml-auto min-h-11 rounded-2xl border border-[var(--color-neon-secondary)]/50 bg-[var(--color-surface)]/70 px-4 py-2 font-semibold text-[var(--color-neon-secondary)] focus-visible:ring-2 focus-visible:ring-[var(--color-neon-primary)]"
                  >
                    {step === TOTAL_STEPS ? "Ir al formulario" : "Siguiente"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Abandon Confirmation Dialog — WCAG compliant */}
          {showAbandonConfirm && (
            <div
              ref={abandonDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="abandon-dialog-title"
              aria-describedby="abandon-dialog-desc"
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
              onKeyDown={(e) => {
                if (e.key === "Escape") dismissAbandon();
              }}
            >
              <div className="w-full max-w-sm rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xl space-y-4">
                <h3
                  id="abandon-dialog-title"
                  className="text-lg font-bold text-[var(--color-text-primary)] text-center"
                >
                  ¿Abandonar el duelo?
                </h3>
                <p
                  id="abandon-dialog-desc"
                  className="text-sm text-[var(--color-text-secondary)] text-center"
                >
                  Perderás todo el progreso del test. Esta acción no se puede deshacer.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={dismissAbandon}
                    className="flex-1 py-3 rounded-xl font-semibold border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-elevated)] transition-colors"
                  >
                    Seguir
                  </button>
                  <button
                    type="button"
                    onClick={abandonDuel}
                    className="flex-1 py-3 rounded-xl font-semibold bg-[var(--color-error)]/20 text-[var(--color-error)] border border-[var(--color-error)]/40 hover:bg-[var(--color-error)]/30 transition-colors"
                  >
                    Abandonar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
