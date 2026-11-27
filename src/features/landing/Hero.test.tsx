import { render, screen, fireEvent } from "@testing-library/react";
import Hero from "./Hero";
import { useTestStore } from "@/stores/test-store";

describe("Hero", () => {
  const originalMatchMedia = window.matchMedia;

  afterAll(() => {
    window.matchMedia = originalMatchMedia;
  });

  afterEach(() => useTestStore.getState().resetTest());

  function mockMatchMedia(matches: boolean) {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }

  it("renders the bold headline", () => {
    mockMatchMedia(false);

    render(<Hero />);

    expect(
      screen.getByRole("heading", { level: 1, name: /futuro dual/i })
    ).toBeInTheDocument();
  });

  it("shows one clear value proposition without spoiling the result", () => {
    mockMatchMedia(false);

    render(<Hero />);

    expect(screen.getByText("Sin respuestas correctas")).toBeInTheDocument();
    expect(screen.queryByText("Radar RIASEC")).not.toBeInTheDocument();
  });

  it("renders the CTA linking to the test", () => {
    mockMatchMedia(false);

    render(<Hero />);

    const cta = screen.getByRole("link", { name: /Inicia/ });
    expect(cta).toHaveAttribute("href", "/test");
  });

  it("fires onStart when the CTA is activated", () => {
    mockMatchMedia(false);

    const onStart = vi.fn();
    render(<Hero onStart={onStart} />);

    fireEvent.click(screen.getByRole("link", { name: /Inicia/ }));

    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("lets a visitor resume saved responses and exposes a separate restart action", () => {
    mockMatchMedia(false);
    useTestStore.setState({ answers: { Q1: 0, Q2: 1 }, step: 3, esPrueba: true });
    const onStart = vi.fn();
    render(<Hero onStart={onStart} />);

    const cta = screen.getByRole("link", { name: "Continuar test" });
    expect(cta).toHaveAttribute("href", "/test?prueba=1");
    expect(screen.getByText("2 de 15 respondidas")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Empezar de nuevo" })).toBeInTheDocument();
    fireEvent.click(cta);
    expect(onStart).not.toHaveBeenCalled();
    expect(useTestStore.getState().answers).toEqual({ Q1: 0, Q2: 1 });
  });

  it("returns students who have finished answering to registration", () => {
    mockMatchMedia(false);
    useTestStore.setState({ isCompleted: true, step: 15 });
    render(<Hero />);

    expect(screen.getByRole("link", { name: "Continuar registro" })).toHaveAttribute("href", "/test?step=form");
  });

  it("animates the entrance when motion is allowed", () => {
    mockMatchMedia(false);

    const { container } = render(<Hero />);

    expect(container.querySelector("[data-entrance]")).toHaveAttribute("data-entrance", "animated");
  });

  it("renders the entrance static when the user prefers reduced motion", () => {
    mockMatchMedia(true);

    const { container } = render(<Hero />);

    expect(container.querySelector("[data-entrance]")).toHaveAttribute("data-entrance", "static");
  });
});
