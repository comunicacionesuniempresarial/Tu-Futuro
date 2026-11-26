import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QUESTION_BANK } from "@/lib/questions/question-bank";
import { getProgramById } from "@/lib/programs";
import { recordLeadAttempt } from "@/lib/supabase";
import { POST } from "./route";

vi.mock("@/lib/supabase", () => ({ recordLeadAttempt: vi.fn() }));

const answers = Object.fromEntries(QUESTION_BANK.map((question) => [
  question.id, question.type === "likert-5" ? 1 : 0,
]));

function submit(body: object) {
  return POST(new NextRequest("http://localhost/api/leads", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      nombre: "Caso Sintético",
      email: "case@example.test",
      celular: "3005550100",
      consentimiento: true,
      respuestas: answers,
      ...body,
    }),
  }));
}

describe("POST /api/leads", () => {
  beforeEach(() => {
    vi.mocked(recordLeadAttempt).mockReset().mockResolvedValue(true);
  });

  it.each([{}, { ...answers, Q1: -1 }, { ...answers, Q1: 0.5 }, { ...answers, extra: 0 }])(
    "rejects an invalid answer record before writing",
    async (respuestas) => {
      expect((await submit({ respuestas })).status).toBe(400);
      expect(recordLeadAttempt).not.toHaveBeenCalled();
    },
  );

  it("stores the server result and returns the same result to the student", async () => {
    const response = await submit({ arquetipo: "unrelated", top3: [], esPrueba: true });
    expect(response.status).toBe(200);
    const { result } = await response.json();
    const saved = vi.mocked(recordLeadAttempt).mock.calls[0][0];
    expect(saved.respuestas_raw).toEqual(answers);
    expect(saved.arquetipo).toBe(result.archetype.id);
    expect(saved.arquetipo).not.toBe("unrelated");
    expect(saved.modality).toBe(result.modalityResult.recommendation);
    expect(saved.esPrueba).toBe(true);

    const bestByCareer = new Map<string, string>();
    for (const entry of result.rankedResults) {
      const baseId = entry.programId.replace(/-virtual$/, "");
      if (!bestByCareer.has(baseId)) bestByCareer.set(baseId, entry.programId);
    }
    expect([saved.carrera_1, saved.carrera_2, saved.carrera_3]).toEqual(
      [...bestByCareer.values()].slice(0, 3).map((id) => getProgramById(id)?.name),
    );
  });
});
