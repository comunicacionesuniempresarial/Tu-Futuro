import type { ModalityResult, ScoringResult } from "./types";

/**
 * Keep the admissions modality in sync with the top program. The current
 * questionnaire measures vocational fit and has no direct modality question.
 */
export function recommendRankedModality(
  rankedResults: readonly ScoringResult[]
): ModalityResult {
  const [best] = rankedResults;
  if (!best || best.overallScore === 0) {
    return {
      recommendation: "presencial",
      confidence: "low",
      explanation: "Explora ambas modalidades con admisiones para elegir la que más te convenga.",
    };
  }

  const virtual = best.programId.endsWith("-virtual");
  const recommendation = virtual ? "virtual" : "presencial";
  const alternativeId = virtual
    ? best.programId.slice(0, -"-virtual".length)
    : best.programId + "-virtual";
  const alternative = rankedResults.find(({ programId }) => programId === alternativeId);

  if (!alternative) {
    return {
      recommendation,
      confidence: "low",
      explanation: `La carrera que encabeza tus resultados se ofrece en modalidad ${recommendation}. Consulta con admisiones qué formato se ajusta a tu situación.`,
    };
  }

  // Results show compatibility in whole points. Treat smaller gaps as uncertain.
  if (best.overallScore - alternative.overallScore < 1) {
    return {
      recommendation,
      confidence: "low",
      explanation: "Las dos modalidades de la primera carrera tienen afinidades muy cercanas. Explora ambas con admisiones.",
    };
  }

  return {
    recommendation,
    confidence: "medium",
    explanation: `La variante ${recommendation} de la primera carrera obtuvo mayor afinidad con tu perfil. Considera tus horarios y cómo prefieres estudiar al elegir la modalidad.`,
  };
}
