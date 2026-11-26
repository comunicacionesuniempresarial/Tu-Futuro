"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useReducedMotion } from "@/features/shared/hooks/useReducedMotion";
import type { Question } from "@/lib/scoring/types";

interface QuestionCardProps {
  question: Question;
  value: number | undefined;
  onChange: (value: number) => void;
}

/**
 * AnswerStamp — brief spring/glow feedback shown on the selected option.
 * Transform-only pop-in plus a golden glow and a tiny sparkle burst;
 * rendered static under reduced motion. Visual only — never changes the value.
 */
export function AnswerStamp({ prefersReduced }: { prefersReduced: boolean }) {
  const sparks = Array.from({ length: 4 }, (_, index) => {
    const angle = (index / 4) * Math.PI * 2;
    return {
      tx: `${(Math.cos(angle) * 26).toFixed(1)}px`,
      ty: `${(Math.sin(angle) * 26).toFixed(1)}px`,
      delay: `${index * 14}ms`,
    };
  });
  return (
    <span
      data-stamp={prefersReduced ? "static" : "animated"}
      className={`relative w-8 h-8 rounded-full shrink-0 flex items-center justify-center bg-[linear-gradient(135deg,var(--color-neon-primary),var(--color-neon-secondary))] shadow-[0_0_16px_color-mix(in_srgb,var(--color-neon-primary)_45%,transparent)] will-change-transform ${
        prefersReduced ? "" : "animate-pop-in"
      }`}
    >
      <svg
        className="w-5 h-5 text-[var(--color-deep)]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
      {!prefersReduced && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0">
          {sparks.map((spark, index) => (
            <span
              key={index}
              className="spark"
              style={
                {
                  "--tx": spark.tx,
                  "--ty": spark.ty,
                  "--delay": spark.delay,
                } as CSSProperties
              }
            />
          ))}
        </span>
      )}
    </span>
  );
}

/**
 * Panel del título con panel de vidrio y brillo holográfico
 */
function QuestionTitle({ text }: { text: string }) {
  return (
    <div className="glass-panel holographic-glow w-full max-w-3xl mx-auto rounded-2xl px-3 py-2.5 sm:p-4 md:p-5 flex flex-col items-center text-center relative">
      <svg
        aria-hidden="true"
        className="mb-1 h-5 w-5 sm:h-7 sm:w-7 text-[var(--color-neon-secondary)] opacity-80"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
        <path d="M4 5.5v16M8 7h8M8 11h8" />
      </svg>
      <h2 tabIndex={-1} data-question-heading className="font-display text-xl sm:text-2xl md:text-4xl font-black text-[var(--color-neon-primary)] drop-shadow-[0_0_22px_color-mix(in_srgb,var(--color-neon-primary)_48%,transparent)] leading-tight">
        {text}
      </h2>
      <div className="mt-2 h-1 w-20 mx-auto bg-[linear-gradient(135deg,var(--color-neon-primary),var(--color-neon-secondary))] rounded-full" />
    </div>
  );
}

/**
 * Card de opción — Duelo de Destinos:
 * Fondo completo de la ilustración (full-bleed) detrás del texto con scrim oscuro
 * para legibilidad perfecta, badge de letra en la esquina y feedback de selección.
 */
function OptionCard({
  option,
  index,
  selected,
  image,
  onChange,
  prefersReduced,
}: {
  option: string;
  index: number;
  selected: boolean;
  image: string | undefined;
  onChange: (value: number) => void;
  prefersReduced: boolean;
}) {
  return (
    <button
      type="button"
      data-option={index}
      data-selected={selected}
      onClick={(event) => {
        if ("pointerType" in event.nativeEvent && event.nativeEvent.pointerType === "touch") {
          navigator.vibrate?.(10);
        }
        onChange(index);
      }}
      aria-label={`${option} — opción ${String.fromCharCode(65 + index)}`}
      aria-pressed={selected}
      className={`question-card mystic-card group relative flex min-h-20 w-full min-w-0 items-center text-left sm:aspect-[4/5] sm:min-h-[280px] sm:flex-col sm:justify-between sm:text-center md:min-h-[310px] rounded-2xl overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-neon-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] cursor-pointer ${
        selected
          ? "neon-border mystic-card-glow ring-2 ring-[var(--color-neon-primary)] scale-[1.02]"
          : "border border-[var(--color-border)] hover:border-[var(--color-neon-primary)]/70 hover:shadow-[0_0_28px_color-mix(in_srgb,var(--color-neon-primary)_30%,transparent)]"
      } bg-[var(--color-surface)]`}
    >
      {/* Fondo completo detrás de las letras (Full-bleed card art) */}
      <div
        data-card-image={image ?? undefined}
        className="absolute inset-0 z-0 overflow-hidden"
      >
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) 50vw, 300px"
            loading={index === 0 ? "eager" : "lazy"}
            decoding="async"
            className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="absolute inset-0 bg-[linear-gradient(145deg,var(--color-surface-elevated),var(--color-deep))]" />
        )}
      </div>

      {/* Scrim / Degradado oscuro sobre la imagen para legibilidad cristalina del texto */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 z-10 transition-opacity duration-300 ${
          selected
            ? "bg-gradient-to-t from-[var(--color-deep)]/88 via-[var(--color-deep)]/68 to-[var(--color-deep)]/25"
            : "bg-gradient-to-t from-[var(--color-deep)]/82 via-[var(--color-deep)]/58 to-[var(--color-deep)]/15 group-hover:from-[var(--color-deep)]/76 group-hover:via-[var(--color-deep)]/48"
        }`}
      />

      {/* Sutil brillo foil dorado si está seleccionado */}
      {selected && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-neon-primary)_18%,transparent),transparent_60%)] pointer-events-none"
        />
      )}

      {/* Letra de la opción (A, B, C, D, E) en la esquina superior derecha */}
      <div className="relative z-20 flex shrink-0 p-2 sm:w-full sm:justify-end sm:p-4">
        <span
          className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center text-sm font-black transition-all duration-300 shadow-lg ${
            selected
              ? "bg-[linear-gradient(135deg,var(--color-neon-primary),var(--color-neon-secondary))] text-[var(--color-deep)] shadow-[0_0_16px_color-mix(in_srgb,var(--color-neon-primary)_70%,transparent)]"
              : "bg-[var(--color-deep)]/80 text-[var(--color-text-primary)] border border-white/25 group-hover:border-[var(--color-neon-primary)]/75 group-hover:bg-[var(--color-deep)]/95"
          }`}
        >
          {String.fromCharCode(65 + index)}
        </span>
      </div>

      {/* Contenido de texto: caja de texto con fondo translúcido y tipografía grande y clara */}
      <div className="relative z-20 flex min-w-0 flex-1 flex-col items-center justify-center py-2 sm:px-4 sm:py-3">
        <div className="w-full rounded-xl bg-[var(--color-deep)]/95 border border-white/25 px-2.5 py-2 sm:p-5 group-hover:border-[var(--color-neon-primary)]/65 transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
            <p className="font-bold text-sm min-[375px]:text-base sm:text-xl md:text-[21px] leading-snug tracking-tight text-[var(--color-text-primary)] text-balance drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              {option}
            </p>
        </div>
      </div>

      {/* Zona inferior para el sello de confirmación */}
      <div className="relative z-20 grid w-10 shrink-0 place-items-center sm:min-h-10 sm:w-full sm:pb-4">
        {selected && <AnswerStamp prefersReduced={prefersReduced} />}
      </div>
    </button>
  );
}

const GRID_COLUMNS: Record<number, string> = {
  2: "sm:grid-cols-2 max-w-2xl",
  3: "sm:grid-cols-3 max-w-4xl",
  4: "sm:grid-cols-2 lg:grid-cols-4 max-w-5xl",
  5: "sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 max-w-6xl",
};

export default function QuestionCard({ question, value, onChange }: QuestionCardProps) {
  const prefersReduced = useReducedMotion();
  const options = question.options;
  if (!options?.length) return null;

  const valueOffset = question.type === "likert-5" ? 1 : 0;

  return (
    <div className="space-y-3 sm:space-y-4">
      <QuestionTitle text={question.text} />
      <div className={`mx-auto grid w-full auto-rows-fr gap-2.5 sm:gap-4 ${GRID_COLUMNS[options.length] ?? "max-w-4xl sm:grid-cols-2 lg:grid-cols-3"}`}>
        {options.map((option, index) => (
          <OptionCard
            key={index}
            option={option}
            index={index}
            selected={value === index + valueOffset}
            image={question.images?.[index]}
            onChange={(index) => onChange(index + valueOffset)}
            prefersReduced={prefersReduced}
          />
        ))}
      </div>
    </div>
  );
}
