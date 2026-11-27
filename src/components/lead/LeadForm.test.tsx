import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clearRegisteredResult, getRegisteredResult } from "@/lib/registered-result";
import { runScoringPipeline } from "@/lib/scoring/pipeline";
import LeadForm from "./LeadForm";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

describe("registration form", () => {
  afterEach(() => {
    clearRegisteredResult();
    replace.mockClear();
    vi.unstubAllGlobals();
  });

  it("unlocks results only when the server confirms a save", async () => {
    const answers = { Q1: 0 };
    const result = runScoringPipeline(answers);
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: "Intenta de nuevo" }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ ok: true, result }));
    vi.stubGlobal("fetch", fetch);
    render(<LeadForm respuestas={answers} />);
    fireEvent.change(screen.getByLabelText("Tu nombre"), { target: { value: "Caso Sintético" } });
    fireEvent.change(screen.getByLabelText("Tu correo"), { target: { value: "test@example.test" } });
    fireEvent.change(screen.getByLabelText("Tu celular"), { target: { value: "3005550100" } });
    fireEvent.click(screen.getByRole("checkbox"));
    const submit = screen.getByRole("button", { name: "Registrarme y ver mis resultados" });
    fireEvent.click(submit);

    expect(await screen.findByText("Intenta de nuevo")).toBeInTheDocument();
    expect(getRegisteredResult()).toBeNull();
    expect(replace).not.toHaveBeenCalled();

    fireEvent.click(submit);
    expect(await screen.findByText(/Recibimos tus datos/)).toBeInTheDocument();
    expect(JSON.parse(getRegisteredResult()!)).toEqual(result);
    expect(replace).toHaveBeenCalledWith("/resultados");
    expect(JSON.parse(fetch.mock.calls[0][1].body).requestId).toBe(JSON.parse(fetch.mock.calls[1][1].body).requestId);
  });
});
