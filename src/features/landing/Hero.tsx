"use client";

import NeonButton from "@/features/shared/ui/NeonButton";
import { useReducedMotion } from "@/features/shared/hooks/useReducedMotion";
import { useRef, type PointerEvent } from "react";
import { useRouter } from "next/navigation";

interface HeroProps {
  onStart?: () => void;
}

export default function Hero({ onStart }: HeroProps) {
  const reducedMotion = useReducedMotion();
  const router = useRouter();
  const prefetched = useRef(false);
  const cardStageRef = useRef<HTMLDivElement>(null);

  const prefetchTest = () => {
    if (prefetched.current) return;
    prefetched.current = true;
    router.prefetch("/test");
  };

  const handleCardPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === "touch") return;
    const stage = cardStageRef.current;
    if (!stage) return;
    const bounds = stage.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    stage.style.setProperty("--hero-card-rotate-x", `${-y * 12}deg`);
    stage.style.setProperty("--hero-card-rotate-y", `${x * 16}deg`);
    stage.style.setProperty("--hero-card-glow-x", `${(x + 0.5) * 100}%`);
    stage.style.setProperty("--hero-card-glow-y", `${(y + 0.5) * 100}%`);
  };

  const resetCardTilt = () => {
    const stage = cardStageRef.current;
    if (!stage) return;
    stage.style.removeProperty("--hero-card-rotate-x");
    stage.style.removeProperty("--hero-card-rotate-y");
    stage.style.removeProperty("--hero-card-glow-x");
    stage.style.removeProperty("--hero-card-glow-y");
  };

  return (
    <section
      aria-labelledby="hero-heading"
      data-entrance={reducedMotion ? "static" : "animated"}
      className="relative overflow-hidden border-b border-[var(--color-border)]"
    >
      {/* Tinte dorado sutil — acento deliberado, no decoración */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, var(--color-neon-primary) 0%, var(--color-neon-secondary) 100%)",
          opacity: reducedMotion ? 0.03 : 0.05,
          transition: "opacity 0.2s ease",
        }}
      />

      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-6 px-4 pb-10 pt-4 sm:px-6 sm:pb-16 sm:pt-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-x-12 lg:gap-y-8 lg:pt-20">
        <div className="min-w-0 space-y-4 sm:space-y-6">
          {/* Titular serif — la marquesina del Duelo */}
          <h1
            id="hero-heading"
            className="font-display text-3xl sm:text-5xl font-extrabold leading-[0.95] tracking-tight lg:text-7xl xl:text-8xl"
          >
            <span className="block">Descubre tu</span>
            <span className="block text-[var(--color-neon-primary)] drop-shadow-[0_0_24px_color-mix(in_srgb,var(--color-neon-primary)_40%,transparent)]">
              Futuro Dual
            </span>
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-[var(--color-text-secondary)] sm:text-lg lg:text-xl">
            Descubre qué carreras encajan con tus intereses y cómo podrías aprender con el Modelo Dual.
          </p>

          {/* CTA impecable del duelo */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:pt-2">
            <NeonButton
              href="/test"
              prefetch={false}
              onIntent={prefetchTest}
              onClick={onStart}
              className="card-glow card-foil border border-[var(--color-neon-secondary)] relative flex min-h-12 items-center justify-center rounded-xl px-6 py-3 sm:px-10 sm:py-4 font-display font-bold text-[var(--color-deep)] text-lg transition-all"
            >
              Inicia el test
            </NeonButton>

            <div className="flex items-center gap-3 text-sm font-medium text-[var(--color-text-secondary)]">
              <span className="flex items-center gap-2">~5 min</span>
              <span className="flex items-center gap-2">Gratis</span>
            </div>
          </div>
        </div>

        {/* Carta legendaria flotante — promesa del arquetipo que se revelará */}
        <div className="flex min-w-0 justify-center py-2 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-hidden="true">
          <div
            ref={cardStageRef}
            className="hero-card-stage relative flex items-center justify-center"
            onPointerMove={handleCardPointerMove}
            onPointerLeave={resetCardTilt}
          >
            {/* Background card 1 */}
            <div
              className="absolute -left-10 top-0 w-[clamp(6rem,33vw,11rem)] lg:-left-14 lg:-top-4 lg:w-60 aspect-[2/3] rounded-2xl border border-[var(--color-neon-primary)]/30 bg-[var(--color-surface)]/40 opacity-40 -rotate-6 magical-float overflow-hidden shadow-xl"
              style={{ animationDelay: "1s" }}
            >
              <img
                src="/archetypes/creador.webp"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover opacity-50"
              />
            </div>
            {/* Background card 2 */}
            <div
              className="absolute -right-10 top-0 w-[clamp(6rem,33vw,11rem)] lg:-right-14 lg:-top-2 lg:w-60 aspect-[2/3] rounded-2xl border border-[var(--color-neon-primary)]/30 bg-[var(--color-surface)]/40 opacity-40 rotate-6 magical-float overflow-hidden shadow-xl"
              style={{ animationDelay: "2s" }}
            >
              <img
                src="/archetypes/estratega.webp"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover opacity-50"
              />
            </div>
            {/* Foreground main card */}
            <div className="hero-card-tilt relative z-10">
              <div className="card-foil magical-float relative aspect-[2/3] w-[clamp(9.5rem,46vw,14rem)] lg:w-72 rounded-2xl border border-[var(--color-neon-primary)]/60 bg-[var(--color-deep)] overflow-hidden shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)]">
                <div className="absolute inset-0">
                  <img
                    src="/archetypes/visionario-portada-320.webp"
                    srcSet="/archetypes/visionario-portada-320.webp 320w, /archetypes/visionario-portada-576.webp 576w, /archetypes/visionario-portada-864.webp 864w"
                    sizes="(min-width: 1024px) 288px, (min-width: 487px) 224px, (min-width: 331px) 46vw, 152px"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-deep)] via-transparent to-transparent" />
                </div>
                <div className="absolute top-3 left-3 rounded-full border border-[var(--color-neon-primary)]/40 bg-[var(--color-deep)]/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-neon-primary)] z-10">
                  Arquetipo Mítico
                </div>
                <div className="absolute top-3 right-3 text-[var(--color-neon-primary)] z-10">
                  ✦
                </div>
                <div className="absolute bottom-4 inset-x-3 sm:bottom-6 sm:inset-x-6 flex flex-col items-center gap-2 text-center z-10">
                  <div className="font-display text-lg font-bold sm:text-2xl text-[var(--color-text-primary)] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                    ¡Tu destino te espera!
                  </div>
                  <div className="text-xs text-[var(--color-text-secondary)] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                    ¿Qué carta invocarás?
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-lg space-y-2 border-l-2 border-[var(--color-neon-primary)]/70 pl-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          <p><strong className="text-[var(--color-text-primary)]">Sin respuestas correctas</strong>. Elige lo que más se parece a ti.</p>
          <p>Tus respuestas revelan un arquetipo y las carreras más afines. El Modelo Dual combina estudio y experiencia en empresas.</p>
        </div>
      </div>
    </section>
  );
}
