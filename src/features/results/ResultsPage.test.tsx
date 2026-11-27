import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResultsPage, type ResultsData } from "./ResultsPage";
import { archetype, profile, results } from "./fixtures";

const { confettiMock } = vi.hoisted(() => ({
  confettiMock: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("canvas-confetti", () => ({ default: confettiMock }));
vi.mock("@/lib/share-card/generate", async (importOriginal) => {
  return importOriginal();
});

const resultsData: ResultsData = {
  riasecProfile: profile,
  archetype,
  modalityResult: {
    recommendation: "virtual",
    confidence: "medium",
    explanation: "La modalidad virtual encaja con las preferencias indicadas.",
  },
  aptitudeVec: [0.7, 0.6, 0.5, 0.8],
  valuesVec: [0.6, 0.7, 0.5, 0.4],
  rankedResults: results,
  answers: { Q1: 4, Q2: 3, Q3: 5 },
};

/** Loads the fixture the same way the resultados page does. */
const renderWithStoredResults = () => {
  sessionStorage.setItem("tufuturo-results", JSON.stringify(resultsData));
  const stored = JSON.parse(
    sessionStorage.getItem("tufuturo-results") ?? "null"
  ) as ResultsData;
  return render(<ResultsPage data={stored} />);
};

const stubMatchMedia = (matches: boolean) => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })
  );
};

const defineGlobal = (target: object, key: string, value: unknown) => {
  Object.defineProperty(target, key, {
    value,
    configurable: true,
    writable: true,
  });
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  confettiMock.mockClear();
  sessionStorage.clear();
  defineGlobal(URL, "createObjectURL", undefined);
  defineGlobal(URL, "revokeObjectURL", undefined);
  defineGlobal(HTMLAnchorElement.prototype, "click", undefined);
});

describe("ResultsPage", () => {
  it("reveals the result with confetti exactly once and a share card", async () => {
    stubMatchMedia(false);
    renderWithStoredResults();

    expect(screen.getAllByText(archetype.emoji).length).toBeGreaterThan(0);
    expect(screen.getByText("Tu Destino Revelado")).toBeInTheDocument();
    await waitFor(() => expect(confettiMock).toHaveBeenCalledTimes(1));
    expect(screen.getByText("Tu carta para compartir")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Modalidad recomendada" })).toBeInTheDocument();
    expect(screen.getByText("Virtual")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /compartir/i })).toBeInTheDocument();
    expect(screen.queryByText("Descargar resultados")).not.toBeInTheDocument();
    expect(screen.queryByText("Compartir con un amigo")).not.toBeInTheDocument();
  });

  it("suppresses confetti under prefers-reduced-motion", () => {
    stubMatchMedia(true);
    renderWithStoredResults();

    expect(confettiMock).not.toHaveBeenCalled();
  });

  it("surfaces the top recommendation and links to each result section", () => {
    stubMatchMedia(true);
    renderWithStoredResults();

    const recommendation = screen.getByRole("link", { name: "Ingeniería de Software" });
    expect(recommendation).toHaveAttribute("href", "#carreras-recomendadas");
    expect(screen.getByText("Tu carrera con mayor afinidad")).toBeInTheDocument();
    expect(document.getElementById("carreras-recomendadas")).toContainElement(
      screen.getByRole("heading", { name: "Tus carreras recomendadas" })
    );

    expect(screen.getByRole("link", { name: "Ver mi radar" })).toHaveAttribute("href", "#radar-de-afinidad");
    expect(document.getElementById("radar-de-afinidad")).toContainElement(
      screen.getByRole("heading", { name: "Tu Sello de Poder" })
    );
    expect(screen.getByRole("link", { name: "Ver mi carta" })).toHaveAttribute("href", "#carta-para-compartir");
    expect(document.getElementById("carta-para-compartir")).toContainElement(
      screen.getByRole("heading", { name: "Tu carta para compartir" })
    );
  });

  it("keeps the share card in the publication format", () => {
    stubMatchMedia(false);
    renderWithStoredResults();

    expect(document.querySelector("[data-layout]")).toHaveAttribute(
      "data-layout",
      "feed"
    );

    expect(screen.getByRole("button", { name: "Compartir" })).toBeInTheDocument();
  });

  it("shows the program requirement overlay on the radar when a top program is selected", () => {
    stubMatchMedia(false);
    renderWithStoredResults();

    const radar = document.querySelector("[data-radar='true']");
    expect(radar?.querySelectorAll("polygon")).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", { name: /ingeniería de software/i })
    );

    const polygons = radar?.querySelectorAll("polygon");
    expect(polygons).toHaveLength(2);
    expect(polygons?.[1]).toHaveAttribute("stroke-dasharray");
    expect(polygons?.[1]).toHaveAttribute("stroke", "#E879F9");
  });

});
