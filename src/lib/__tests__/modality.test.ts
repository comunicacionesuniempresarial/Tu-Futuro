import { describe, expect, it } from "vitest";
import { recommendRankedModality } from "../scoring/modality";
import type { ScoringResult } from "../scoring/types";

function ranked(programId: string, overallScore: number): ScoringResult {
  return {
    programId,
    overallScore,
    fitBreakdown: { personality: 0, technical: 0, lifestyle: 0 },
  };
}

describe("recommendRankedModality", () => {
  it.each([
    ["ing-software-virtual", "ing-software", "virtual"],
    ["ing-software", "ing-software-virtual", "presencial"],
  ])("follows the best-fit variant for %s", (best, alternative, recommendation) => {
    const result = recommendRankedModality([ranked(best, 91), ranked(alternative, 87)]);
    expect(result.recommendation).toBe(recommendation);
    expect(result.confidence).toBe("medium");
    expect(result.explanation).toContain(recommendation);
  });

  it("treats a gap of less than one point between variants as uncertain", () => {
    const result = recommendRankedModality([
      ranked("ing-software-virtual", 91.51),
      ranked("ing-software", 91.49),
    ]);
    expect(result.recommendation).toBe("virtual");
    expect(result.confidence).toBe("low");
    expect(result.explanation).toContain("ambas");
  });

  it("does not infer a personal preference when the best-fit career has one variant", () => {
    const result = recommendRankedModality([
      ranked("finanzas", 92),
      ranked("ing-software-virtual", 86),
    ]);
    expect(result.recommendation).toBe("presencial");
    expect(result.confidence).toBe("low");
    expect(result.explanation).toContain("se ofrece");
  });

  it("keeps the historical fallback when there is no scored fit", () => {
    const result = recommendRankedModality([ranked("ing-software", 0)]);
    expect(result.recommendation).toBe("presencial");
    expect(result.confidence).toBe("low");
  });
});
