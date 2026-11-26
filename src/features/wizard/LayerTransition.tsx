"use client";

import { useReducedMotion } from "@/features/shared/hooks/useReducedMotion";

const STUTTGART_MESSAGES = {
  1: {
    title: "¡Eso es, vamos con toda!",
    message: "No hay respuestas correctas. Elige lo que más se parece a ti.",
    image: { src: "/images/studgard/studgard-open-256.webp", width: 270, height: 256 },
  },
  2: {
    title: "¡Te estás luciendo!",
    message: "Sigamos avanzando.",
    image: { src: "/images/studgard/studgard-thumbs-up-256.webp", width: 165, height: 256 },
  },
  3: {
    title: "¡Ya casi!",
    message: "Estás a unas preguntas de descubrir tu perfil.",
    image: { src: "/images/studgard/studgard-pointing-256.webp", width: 213, height: 256 },
  },
} as const;

/** Stuttgart introduces each phase alongside its first question. */
export default function LayerTransition({ layer }: { layer: 1 | 2 | 3 }) {
  const prefersReduced = useReducedMotion();
  const { title, message, image } = STUTTGART_MESSAGES[layer];

  return (
    <aside
      data-layer-transition
      data-motion={prefersReduced ? "static" : "animated"}
      className="mx-auto flex w-full max-w-3xl items-center gap-3 rounded-2xl border border-[var(--color-neon-secondary)]/35 bg-[var(--color-surface)]/85 px-3 py-2 sm:gap-4 sm:px-5"
    >
      <div className="grid h-16 w-16 shrink-0 place-items-center sm:h-20 sm:w-20">
        {/* The source is already sized for this illustration at high pixel density. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          {...image}
          alt="Stuttgart, tu guía del duelo"
          decoding="async"
          className={`h-full w-full object-contain ${prefersReduced ? "" : "animate-float"}`}
        />
      </div>
      <div className="min-w-0">
        <h2 className="font-display text-lg font-black leading-tight text-[var(--color-neon-primary)] sm:text-2xl">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-snug text-[var(--color-text-secondary)] sm:text-base">
          {message}
        </p>
      </div>
    </aside>
  );
}
