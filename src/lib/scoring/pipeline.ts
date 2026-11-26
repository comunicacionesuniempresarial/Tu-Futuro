/**
 * Scoring Pipeline — pure function that orchestrates the full scoring flow.
 *
 * Given an answers record (from the Zustand test store), produces:
 *   - RIASEC profile (normalized)
 *   - Aptitude vector (4 elements, normalized to [0, 1])
 *   - Values vector (4 elements, normalized to [0, 1])
 *   - Modality of the best-ranked program, with a confidence level and explanation
 *   - Archetype (Jung-inspired, from RIASEC profile)
 *   - Ranked programs (sorted by overall score)
 *
 * Vector slot semantics (must match programs-matrix.ts):
 *   aptitude: [logical, planning, creative, social]
 *   values:   [autonomy, risk-tolerance, flexibility, helping]
 *
 * Layer 2 normalization: each option carries its own per-slot aptitude
 * weights (aptitudeWeights[answer][slot]); the answer's weights are added
 * element-wise to the aptitude vector, so a question signals the traits
 * its scenario actually describes instead of an ordinal intensity scale.
 *
 * After per-question contributions are accumulated, each vector is
 * divided by its own max (max(vec, 1)) — this rescales the highest slot
 * to 1.0 while keeping the relative shape. This makes cosine similarity
 * well-behaved and compares only the *direction* of the student's vector
 * vs the program's requirement vector, which is what we want.
 */

import type {
  RIASECDimension,
  RIASECProfile,
  Archetype,
  ModalityResult,
  ScoringResult,
  Question,
} from "./types";
import { RIASEC_DIMENSIONS } from "./types";
import { QUESTION_BANK } from "../questions/question-bank";
import { PROGRAM_PROFILES } from "./programs-matrix";
import { normalizeProfile, rankPrograms } from "./riasec";
import { recommendRankedModality } from "./modality";
import { determineArchetype } from "./archetypes";

const interestQuestions = QUESTION_BANK.filter(({ layer }) => layer === 1);
const aptitudeQuestions = QUESTION_BANK.filter(({ layer }) => layer === 2);
const valuesQuestions = QUESTION_BANK.filter(({ layer }) => layer === 3);

// ── Final output type ──

export interface ScoringPipelineResult {
  riasecProfile: RIASECProfile;
  aptitudeVec: number[];
  valuesVec: number[];
  modalityResult: ModalityResult;
  archetype: Archetype;
  rankedResults: ScoringResult[];
}

// ═══════════════════════════════════════════════════════════
// RIASEC Profile (Layer 1)
// ═══════════════════════════════════════════════════════════

function computeRiasecProfile(
  answers: Record<string, number>
): RIASECProfile {
  const rawScores: Record<RIASECDimension, number> = {
    R: 0, I: 0, A: 0, S: 0, E: 0, C: 0,
  };
  const maxPossible: Record<RIASECDimension, number> = {
    R: 0, I: 0, A: 0, S: 0, E: 0, C: 0,
  };

  for (const q of interestQuestions) {
    const answer = answers[q.id];
    if (answer === undefined || !q.riasecWeights) continue;

    const weights = q.riasecWeights[answer];
    if (weights) {
      for (const dim of RIASEC_DIMENSIONS) {
        rawScores[dim] += weights[dim] ?? 0;
      }
    }

    // Track max possible per dimension (max weight across all options for this question)
    for (const dim of RIASEC_DIMENSIONS) {
      let maxW = 0;
      for (const optWeights of q.riasecWeights) {
        maxW = Math.max(maxW, optWeights[dim] ?? 0);
      }
      maxPossible[dim] += maxW;
    }
  }

  return normalizeProfile(rawScores as RIASECProfile, maxPossible);
}

// ═══════════════════════════════════════════════════════════
// Aptitude and values vectors
// ═══════════════════════════════════════════════════════════

function sumOptionWeights(
  questions: Question[],
  answers: Record<string, number>,
  weightsKey: "aptitudeWeights" | "valuesWeights"
): number[] {
  const vector = [0, 0, 0, 0];
  for (const question of questions) {
    const weights = question[weightsKey]?.[answers[question.id]];
    if (!weights) continue;

    for (let index = 0; index < vector.length; index++) {
      vector[index] += weights[index] ?? 0;
    }
  }
  return vector;
}

function normalizeVector(vector: number[]): number[] {
  const max = Math.max(...vector, 1);
  return vector.map((weight) => weight / max);
}

// ═══════════════════════════════════════════════════════════
// Main pipeline function
// ═══════════════════════════════════════════════════════════

/**
 * Run the complete scoring pipeline from answers to results.
 *
 * Pure — no side effects. Caller is responsible for persisting results.
 *
 * @param answers - Record of question ID → selected option index
 * @returns Complete scoring results ready to be rendered or persisted
 */
export function runScoringPipeline(
  answers: Record<string, number>
): ScoringPipelineResult {
  const riasecProfile = computeRiasecProfile(answers);
  const archetype = determineArchetype(riasecProfile);
  const aptitudeVec = normalizeVector(
    sumOptionWeights(aptitudeQuestions, answers, "aptitudeWeights")
  );
  const values = sumOptionWeights(valuesQuestions, answers, "valuesWeights");
  if (riasecProfile.A >= 0.7) {
    values[0] += 0.2; // Artistic interests contribute to the autonomy slot.
  }
  const valuesVec = normalizeVector(values);

  const rankedResults = rankPrograms(
    riasecProfile,
    aptitudeVec,
    valuesVec,
    PROGRAM_PROFILES
  );
  const modalityResult = recommendRankedModality(rankedResults);

  return {
    riasecProfile,
    aptitudeVec,
    valuesVec,
    modalityResult,
    archetype,
    rankedResults,
  };
}
