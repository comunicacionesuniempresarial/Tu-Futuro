import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import TestWizard from "./TestWizard";
import { useTestStore } from "@/stores/test-store";
import { QUESTION_BANK } from "@/lib/questions/question-bank";

import { getRegisteredResult } from "@/lib/registered-result";

describe("TestWizard (features/wizard)", () => {
  const originalMatchMedia = window.matchMedia;

  beforeAll(() => {
    vi.stubGlobal(
      "Audio",
      class {
        loop = false;
        volume = 1;
        play = vi.fn().mockResolvedValue(undefined);
        pause = vi.fn();
      }
    );
    vi.stubGlobal("alert", vi.fn());
    vi.stubGlobal("confirm", vi.fn(() => false));
  });

  beforeEach(() => {
    window.matchMedia = originalMatchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    useTestStore.getState().resetTest();
    sessionStorage.clear();
  });

  afterAll(() => {
    window.matchMedia = originalMatchMedia;
    vi.unstubAllGlobals();
  });

  function progressBar() {
    return screen.getByRole("progressbar");
  }

  /** Click the first option of the current question. */
  function answerCurrent() {
    const firstOption = document.querySelector("[data-option]") as HTMLElement;
    fireEvent.click(firstOption);
  }

  /**
   * Answer the current question and wait for auto-advance (~300ms real time).
   * Captures the step BEFORE clicking, then waits for the store step to increment.
   */
  async function answerAndAdvance() {
    const stepBefore = useTestStore.getState().step;
    answerCurrent();
    // Wait for the store and visible question to advance.
    await waitFor(() => {
      expect(useTestStore.getState().step).toBe(stepBefore + 1);
    }, { timeout: 3000 });

    const nextQuestion = QUESTION_BANK[stepBefore];
    if (nextQuestion) {
      await screen.findByText(nextQuestion.text);
    }
  }

  function startTest() {
    fireEvent.click(screen.getByRole("button", { name: /Entendido, empezar/ }));
  }

  it("shows the disclaimer first with the gamified progress at zero", () => {
    render(<TestWizard />);

    expect(
      screen.getByRole("heading", { name: /Descargo de Responsabilidad/ })
    ).toBeInTheDocument();
    expect(progressBar()).toHaveAttribute("aria-valuenow", "0");
  });

  it("starts the test and shows Q1 with progress updated", () => {
    render(<TestWizard />);

    startTest();

    expect(
      screen.getByText(QUESTION_BANK[0].text)
    ).toBeInTheDocument();
    expect(progressBar()).toHaveAttribute("aria-valuenow", "1");
  });

  it("transitions Q1 → Q2 and updates progress", async () => {
    render(<TestWizard />);
    startTest();

    await answerAndAdvance();

    expect(
      screen.getByText(QUESTION_BANK[1].text)
    ).toBeInTheDocument();
    expect(progressBar()).toHaveAttribute("aria-valuenow", "2");
  });

  it("does not advance when the current question is unanswered", () => {
    render(<TestWizard />);
    startTest();

    // No auto-advance indicator shown when unanswered
    expect(screen.queryByText("Avanzando…")).not.toBeInTheDocument();
    expect(
      screen.getByText(QUESTION_BANK[0].text)
    ).toBeInTheDocument();
  });

  it("goes back to Q1 with a reverse transition", async () => {
    render(<TestWizard />);
    startTest();

    await answerAndAdvance();
    expect(
      screen.getByText(QUESTION_BANK[1].text)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Anterior" }));

    await waitFor(() => {
      expect(
        screen.getByText(QUESTION_BANK[0].text)
      ).toBeInTheDocument();
    });
    expect(progressBar()).toHaveAttribute("aria-valuenow", "1");
  });

  it("introduces layer 2 beside its first question without an extra click", async () => {
    render(<TestWizard />);
    startTest();

    // Answer Q1..Q5 to complete layer 1.
    for (let i = 0; i < 5; i += 1) {
      await screen.findByText(QUESTION_BANK[i].text);
      await answerAndAdvance();
    }

    // Step 6 introduces layer 2 without blocking its question.
    expect(
      await screen.findByRole("heading", { name: "¡Te estás luciendo!" })
    ).toBeInTheDocument();


    expect(
      await screen.findByText(QUESTION_BANK[5].text)
    ).toBeInTheDocument();
    expect(progressBar()).toHaveAttribute("aria-valuenow", "6");
  }, 30000);

  it("preserves all the answers for registration without local results", async () => {
    render(<TestWizard />);
    startTest();

    // Answer Q1..Q14 with auto-advance across phase boundaries.
    for (let i = 0; i < 14; i += 1) {
      await screen.findByText(QUESTION_BANK[i].text);
      await answerAndAdvance();

    }

    // Land on Q15 → answer and advance automatically after the feedback.
    expect(
      await screen.findByText(QUESTION_BANK[14].text)
    ).toBeInTheDocument();
    answerCurrent();

    await waitFor(() => expect(useTestStore.getState().isCompleted).toBe(true));
    expect(Object.keys(useTestStore.getState().answers)).toHaveLength(15);
    expect(getRegisteredResult()).toBeNull();
    expect(sessionStorage.getItem("tufuturo-results")).toBeNull();
  }, 30000);

  it("keeps progress and question flow under reduced motion", () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { container } = render(<TestWizard />);
    startTest();

    expect(
      screen.getByText(QUESTION_BANK[0].text)
    ).toBeInTheDocument();
    expect(progressBar()).toHaveAttribute("aria-valuenow", "1");

    const progress = container.querySelector('[role="progressbar"]');
    expect(progress).toHaveAttribute("data-motion", "static");
  });

  // ── Auto-advance behavior (uses fake timers for precise timing control) ──

  it("auto-advances to the next question ~300ms after selecting an answer", async () => {
    render(<TestWizard />);
    startTest();

    const stepBefore = useTestStore.getState().step;

    // Select an answer — should NOT advance immediately
    answerCurrent();
    expect(
      screen.getByText(QUESTION_BANK[0].text)
    ).toBeInTheDocument();
    expect(useTestStore.getState().step).toBe(stepBefore);

    // Wait for auto-advance to fire
    await waitFor(() => {
      expect(useTestStore.getState().step).toBe(stepBefore + 1);
    }, { timeout: 2000 });

    expect(
      screen.getByText(QUESTION_BANK[1].text)
    ).toBeInTheDocument();
    expect(progressBar()).toHaveAttribute("aria-valuenow", "2");
  });

  it("cancels auto-advance when user selects a different answer", async () => {
    render(<TestWizard />);
    startTest();

    const stepBefore = useTestStore.getState().step;

    // Select option 0
    const options = document.querySelectorAll("[data-option]");
    fireEvent.click(options[0]);

    // Wait 150ms (partway through the auto-advance timer) then switch to option 1
    await act(async () => {
      await new Promise((r) => setTimeout(r, 150));
    });
    fireEvent.click(options[1]);

    // Wait enough time that the first timer would have fired (450ms total from first click)
    // but the second timer hasn't yet (only 300ms from second click)
    await act(async () => {
      await new Promise((r) => setTimeout(r, 200));
    });

    // Still on Q1 — the first timer was cancelled by the second selection
    expect(useTestStore.getState().step).toBe(stepBefore);
    expect(
      screen.getByText(QUESTION_BANK[0].text)
    ).toBeInTheDocument();

    // Wait for the second timer (300ms from second selection) to fire
    await waitFor(() => {
      expect(useTestStore.getState().step).toBe(stepBefore + 1);
    }, { timeout: 2000 });

    expect(
      screen.getByText(QUESTION_BANK[1].text)
    ).toBeInTheDocument();
  });
});
