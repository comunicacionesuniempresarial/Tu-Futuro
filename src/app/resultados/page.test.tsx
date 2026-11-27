import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clearRegisteredResult, saveRegisteredResult } from "@/lib/registered-result";
import { QUESTION_BANK } from "@/lib/questions/question-bank";
import { runScoringPipeline } from "@/lib/scoring/pipeline";
import { useTestStore } from "@/stores/test-store";
import ResultadosPage from "./page";

vi.mock("@/features/results/ResultsPage", () => ({
  ResultsPage: () => <h1>Perfil vocacional registrado</h1>,
}));

const answers = Object.fromEntries(QUESTION_BANK.map((question) => [question.id, 0]));
const result = runScoringPipeline(answers);

describe("results registration requirement", () => {
  afterEach(() => {
    useTestStore.getState().resetTest();
    clearRegisteredResult();
    sessionStorage.clear();
  });

  it("offers the test on a direct visit before answering", () => {
    render(<ResultadosPage />);

    expect(screen.getByRole("link", { name: "Ir al test" })).toHaveAttribute("href", "/test");
  });

  it("routes a completed questionnaire to the form even with a legacy cached result", () => {
    useTestStore.setState({ answers, isCompleted: true, esPrueba: true });
    sessionStorage.setItem("tufuturo-results", JSON.stringify(result));
    render(<ResultadosPage />);

    expect(screen.queryByText("Perfil vocacional registrado")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir al formulario" })).toHaveAttribute("href", "/test?step=form&prueba=1");
  });

  it("renders the result after a saved registration", async () => {
    useTestStore.setState({ answers, isCompleted: true });
    saveRegisteredResult(result);
    render(<ResultadosPage />);

    expect(await screen.findByRole("heading", { name: "Perfil vocacional registrado" })).toBeInTheDocument();
  });
});
