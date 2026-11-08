import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PreferencesProvider,
  usePreferences,
} from "../contexts/PreferencesContext";
import { PHISHING_AWARENESS_SCENARIOS } from "../lib/phishingAwareness/scenarios";
import { PHISHING_AWARENESS_STORAGE_KEY } from "../lib/phishingAwareness/storage";
import { PhishingAwarenessPage } from "./PhishingAwarenessPage";

const TOTAL = PHISHING_AWARENESS_SCENARIOS.length;

function renderPage(entry = "/phishing-awareness") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <PreferencesProvider>
        <PhishingAwarenessPage />
      </PreferencesProvider>
    </MemoryRouter>,
  );
}

function LanguageHarness() {
  const { setLanguage } = usePreferences();
  return (
    <>
      <button type="button" onClick={() => setLanguage("ro")}>
        Switch to Romanian
      </button>
      <PhishingAwarenessPage />
    </>
  );
}

function renderWithLanguageSwitch() {
  return render(
    <MemoryRouter initialEntries={["/phishing-awareness"]}>
      <PreferencesProvider>
        <LanguageHarness />
      </PreferencesProvider>
    </MemoryRouter>,
  );
}

function currentScenario() {
  return PHISHING_AWARENESS_SCENARIOS.find((scenario) =>
    screen.queryByText(scenario.message.en),
  );
}

async function answerCurrent(
  user: ReturnType<typeof userEvent.setup>,
  correct: boolean,
) {
  const scenario = currentScenario();
  expect(scenario).toBeDefined();
  if (!scenario) {
    return;
  }
  const option = correct
    ? scenario.options.find((item) => item.id === scenario.correctOptionId)
    : scenario.options.find((item) => item.id !== scenario.correctOptionId);
  expect(option).toBeDefined();
  const button = screen
    .getByText(option?.text.en ?? "")
    .closest("button");
  expect(button).not.toBeNull();
  await user.click(button as HTMLButtonElement);
  await screen.findByText(
    correct ? "Good catch." : "That is how a phishing trap works.",
  );
}

async function nextScenario(
  user: ReturnType<typeof userEvent.setup>,
  last: boolean,
) {
  await user.click(
    screen.getByRole("button", {
      name: last ? /See my awareness score/ : /Next scenario/,
    }),
  );
}

async function runSession(
  user: ReturnType<typeof userEvent.setup>,
  correctFor: (index: number) => boolean,
) {
  renderPage();
  await user.click(
    screen.getByRole("button", { name: /Start assessment/ }),
  );
  for (let index = 0; index < TOTAL; index += 1) {
    await answerCurrent(user, correctFor(index));
    await nextScenario(user, index === TOTAL - 1);
  }
}

function expectScore(score: number) {
  expect(
    screen.getByRole("img", {
      name: `Phishing awareness: ${score}%`,
    }),
  ).toBeInTheDocument();
}

describe("PhishingAwarenessPage", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("cyberquest.language", "en");
    localStorage.setItem("cyberquest.mode", "family");
    localStorage.setItem("cyberquest.theme", "light");
  });

  it("completes an all-correct session and shows a 100% awareness score", async () => {
    const user = userEvent.setup();
    await runSession(user, () => true);

    expect(
      screen.getByRole("heading", {
        name: "Your Phishing Awareness Score",
      }),
    ).toHaveFocus();
    expectScore(100);
    expect(
      screen.getByText("4 correct ÷ 4 scenarios × 100 = 100%"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/never changes your Network Security Score or Kids Academy XP/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/A 100% score does not guarantee protection/),
    ).toBeInTheDocument();

    const stored = JSON.parse(
      localStorage.getItem(PHISHING_AWARENESS_STORAGE_KEY) ?? "{}",
    ) as Record<string, unknown>;
    expect(stored).toMatchObject({ correct: 4, total: 4, score: 100 });
    expect(localStorage.getItem("cyberquest.missions.v1")).toBeNull();
  });

  it("completes an all-incorrect session without blocking progression", async () => {
    const user = userEvent.setup();
    await runSession(user, () => false);

    expectScore(0);
    expect(
      screen.getByText("0 correct ÷ 4 scenarios × 100 = 0%"),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Unsafe response chosen/).length,
    ).toBeGreaterThanOrEqual(TOTAL);
  });

  it("calculates a mixed result", async () => {
    const user = userEvent.setup();
    await runSession(user, (index) => index < 2);
    expectScore(50);
    expect(
      screen.getByText("2 correct ÷ 4 scenarios × 100 = 50%"),
    ).toBeInTheDocument();
  });

  it("disables every answer after a single choice", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(
      screen.getByRole("button", { name: /Start assessment/ }),
    );
    await answerCurrent(user, true);
    const optionButtons = screen
      .getAllByRole("button")
      .filter((button) => button.textContent?.match(/^[ABC]/));
    expect(optionButtons.length).toBeGreaterThan(0);
    for (const button of optionButtons) {
      expect(button).toBeDisabled();
    }
  });

  it("restarts the assessment from the results screen", async () => {
    const user = userEvent.setup();
    await runSession(user, () => true);
    await user.click(
      screen.getByRole("button", { name: /Restart assessment/ }),
    );
    expect(
      await screen.findByText("Scenario 1 of 4"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Start assessment/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps the current attempt when switching language", async () => {
    const user = userEvent.setup();
    renderWithLanguageSwitch();
    await user.click(
      screen.getByRole("button", { name: /Start assessment/ }),
    );
    await answerCurrent(user, true);
    await user.click(
      screen.getByRole("button", { name: "Switch to Romanian" }),
    );
    expect(
      await screen.findByText("Bună observație."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Scenariul 1 din 4"),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("ro");
  });

  it("uses the enterprise presentation and back destination", async () => {
    localStorage.setItem("cyberquest.mode", "enterprise");
    renderPage();
    expect(
      screen.getByText(
        /independent of network security scoring/,
      ),
    ).toBeInTheDocument();
    const backLinks = screen.getAllByRole("link", {
      name: /Back to dashboard/,
    });
    expect(
      backLinks.every(
        (link) => link.getAttribute("href") === "/dashboard",
      ),
    ).toBe(true);
  });

  it("does not call the network during the assessment", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    try {
      const user = userEvent.setup();
      await runSession(user, () => true);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
