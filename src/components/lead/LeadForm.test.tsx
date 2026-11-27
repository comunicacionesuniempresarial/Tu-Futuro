import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clearRegisteredResult, getRegisteredResult } from "@/lib/registered-result";
import { runScoringPipeline } from "@/lib/scoring/pipeline";
import LeadForm from "./LeadForm";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

function fillForm() {
  fireEvent.change(screen.getByLabelText("Tu nombre"), { target: { value: "Caso Sintético" } });
  fireEvent.change(screen.getByLabelText("Tu correo"), { target: { value: "test@example.test" } });
  fireEvent.change(screen.getByLabelText("Tu celular"), { target: { value: "3005550100" } });
  fireEvent.click(screen.getByRole("checkbox"));
  return screen.getByRole("button", { name: "Registrarme y ver mis resultados" });
}

describe("registration form", () => {
  afterEach(() => {
    clearRegisteredResult();
    replace.mockClear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("unlocks results only when the server confirms a save", async () => {
    const answers = { Q1: 0 };
    const result = runScoringPipeline(answers);
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: "Intenta de nuevo" }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ ok: true, result }));
    vi.stubGlobal("fetch", fetch);
    render(<LeadForm respuestas={answers} />);
    const submit = fillForm();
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

  it("focuses the first invalid input in the form and keeps entered data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      errors: [
        { path: ["celular"], message: "Revisa tu celular" },
        { path: ["email"], message: "Revisa tu correo" },
      ],
    }, { status: 400 })));
    render(<LeadForm respuestas={{ Q1: 0 }} />);
    fireEvent.click(fillForm());

    expect(await screen.findByText("Revisa tu correo")).toBeInTheDocument();
    const email = screen.getByLabelText("Tu correo");
    expect(email).toHaveFocus();
    expect(email).toHaveAccessibleDescription("Revisa tu correo");
    expect(screen.getByLabelText("Tu celular")).toHaveValue("3005550100");
    expect(replace).not.toHaveBeenCalled();
  });

  it("uses Retry-After even if the response does not contain JSON", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn().mockResolvedValue(new Response("Rate limited", {
      status: 429,
      headers: { "Retry-After": "2" },
    }));
    vi.stubGlobal("fetch", fetch);
    render(<LeadForm respuestas={{ Q1: 0 }} />);
    const submit = fillForm();
    await act(async () => { fireEvent.click(submit); });

    expect(screen.getByRole("alert")).toHaveTextContent("Espera 2 segundos");
    expect(submit).toBeDisabled();
    fireEvent.click(submit);
    expect(fetch).toHaveBeenCalledTimes(1);

    await act(async () => { await vi.advanceTimersByTimeAsync(2_000); });
    expect(submit).toBeEnabled();
    expect(screen.getByRole("status")).toHaveTextContent("Ya puedes volver a intentarlo");
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("allows retrying a timed-out request without losing answers or contact details", async () => {
    vi.useFakeTimers();
    const fetch = vi.fn((_url: string, { signal }: RequestInit) => new Promise((_resolve, reject) => {
      signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
    }));
    vi.stubGlobal("fetch", fetch);
    render(<LeadForm respuestas={{ Q1: 0 }} />);
    const submit = fillForm();
    fireEvent.click(submit);

    await act(async () => { await vi.advanceTimersByTimeAsync(15_000); });
    expect(screen.getByRole("alert")).toHaveTextContent("La solicitud tardó demasiado");
    expect(screen.getByRole("alert")).toHaveFocus();
    expect(submit).toBeEnabled();
    expect(screen.getByLabelText("Tu correo")).toHaveValue("test@example.test");
    expect(replace).not.toHaveBeenCalled();
  });
});
