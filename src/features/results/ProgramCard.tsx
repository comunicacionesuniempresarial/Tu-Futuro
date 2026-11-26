"use client";

import type { Program } from "@/lib/programs";
import { getProgramUrl } from "@/lib/programs";
import type { ModalityResult, ScoringResult } from "@/lib/scoring/types";

export interface ProgramCardProps {
  program: Program;
  result: ScoringResult;
  rank: number;
  isExpanded?: boolean;
  isSelected?: boolean;
  modalityRecommendation?: ModalityResult["recommendation"];
  /** When provided the card becomes selectable (radar overlay target). */
  onClick?: (program: Program) => void;
  /** Short, personalized explanation shown on the focused card. */
  matchReason?: string;
}

export function ProgramCard({
  program,
  result,
  rank,
  isExpanded = false,
  isSelected = false,
  modalityRecommendation,
  onClick,
  matchReason,
}: ProgramCardProps) {
  const inner = (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-neon-primary)]/40 bg-[var(--color-neon-primary)]/15 text-sm font-extrabold text-[var(--color-neon-primary)]">
        {rank}
      </span>
      <span className="min-w-0 flex-1 break-words font-bold text-[var(--color-text-primary)]">{program.name}</span>
      <span
        data-accent="neon"
        className="rounded-lg bg-[var(--color-neon-primary)]/10 border border-[var(--color-neon-primary)]/30 px-3 py-1 text-lg font-extrabold text-[var(--color-neon-primary)]"
      >
        {Math.round(result.overallScore)}%
      </span>
    </>
  );

  const innerExpanded = (
    <>
      {program.image && (
        <div className="relative -mx-5 -mt-5 mb-0 h-32 sm:h-40 overflow-hidden rounded-t-2xl">
          <a
            href={getProgramUrl(program.id)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Conoce ${program.name}`}
            className="relative z-20 block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-neon-primary)]"
          >
            <img
              src={program.image}
              alt={program.name}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
              loading="lazy"
              decoding="async"
            />
          </a>
        </div>
      )}
      {onClick ? (
        <button
          type="button"
          onClick={() => onClick(program)}
          aria-label={`${program.name} — ranking ${rank}, ${Math.round(result.overallScore)}% de afinidad. Comparar en el radar`}
          aria-pressed={isSelected}
          className="flex min-h-11 w-full items-center gap-2 rounded-lg text-left after:absolute after:inset-0 after:z-10 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[var(--color-neon-primary)] sm:gap-3"
        >
          {inner}
        </button>
      ) : (
        <div className="flex items-center gap-2 sm:gap-3">{inner}</div>
      )}
      {modalityRecommendation && (
        <span className="inline-block rounded-full border border-[var(--color-neon-secondary)]/40 bg-[var(--color-neon-secondary)]/10 px-3 py-1 text-xs font-bold text-[var(--color-neon-secondary)]">
          Recomendado: {modalityRecommendation}
        </span>
      )}
      {isExpanded && (
        <div className="space-y-2">
        {matchReason && (
          <div className="rounded-xl border border-[var(--color-neon-primary)]/25 bg-[var(--color-neon-primary)]/5 px-3 py-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            <span className="font-bold text-[var(--color-neon-primary)]">Por qué encaja contigo</span>
            <p className="mt-1">{matchReason}</p>
          </div>
        )}
        <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
          result.overallScore >= 85
            ? "border border-[var(--color-neon-primary)]/40 bg-[var(--color-neon-primary)]/10 text-[var(--color-neon-primary)]"
            : "border border-[var(--color-neon-secondary)]/40 bg-[var(--color-neon-secondary)]/10 text-[var(--color-neon-secondary)]"
        }`}>
          {result.overallScore >= 85 ? "Legendaria" : result.overallScore >= 70 ? "Épica" : "Rara"}
        </span>
        </div>
      )}
    </>
  );

  return (
    <article
      data-theme="dark"
      className="program-card relative w-full space-y-3 rounded-2xl border border-[var(--color-border)]/70 bg-[var(--color-surface)]/90 p-5 text-left transition-colors hover:border-[var(--color-neon-primary)]/50"
    >
      {innerExpanded}
    </article>
  );
}
