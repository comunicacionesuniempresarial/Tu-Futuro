import { render, screen } from "@testing-library/react";
import LayerTransition from "./LayerTransition";

describe("LayerTransition", () => {
  const originalMatchMedia = window.matchMedia;

  afterAll(() => {
    window.matchMedia = originalMatchMedia;
  });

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

  it("renders Stuttgart's motivational dialogue inline", () => {
    mockMatchMedia(false);
    render(<LayerTransition layer={2} />);

    expect(screen.getByRole("img", { name: /Stuttgart/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Te estás luciendo/ })).toBeInTheDocument();
    expect(screen.getByText(/Sigamos avanzando/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("marks the introduction animated when motion is allowed", () => {
    mockMatchMedia(false);
    const { container } = render(<LayerTransition layer={1} />);
    expect(container.querySelector("[data-layer-transition]")).toHaveAttribute("data-motion", "animated");
  });

  it("updates Stuttgart's dialogue when the layer changes", async () => {
    mockMatchMedia(false);
    const { rerender } = render(<LayerTransition layer={2} />);
    rerender(<LayerTransition layer={3} />);

    expect(await screen.findByRole("heading", { name: "¡Ya casi!" })).toBeInTheDocument();
  });
});
