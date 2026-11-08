import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "../contexts/PreferencesContext";
import { SCAM_SCENARIOS } from "../lib/antiScam/scenarios";
import { SeniorLearnPage } from "./SeniorLearnPage";

const TOTAL = SCAM_SCENARIOS.length;
vi.setConfig({ testTimeout: 15_000 });

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/senior/learn"]}>
      <PreferencesProvider>
        <SeniorLearnPage />
      </PreferencesProvider>
    </MemoryRouter>,
  );
}

async function answerCurrent(
  user: ReturnType<typeof userEvent.setup>,
  correct: boolean,
) {
  const scenario = SCAM_SCENARIOS.find((item) =>
    screen.queryByText(item.situation.en),
  );
  expect(scenario).toBeDefined();
  if (!scenario) {
    return;
  }
  const option = correct
    ? scenario.options.find((item) => item.id === scenario.correctOptionId)
    : scenario.options.find((item) => item.id !== scenario.correctOptionId);
  expect(option).toBeDefined();
  const button = screen.getByText(option?.text.en ?? "").closest("button");
  expect(button).not.toBeNull();
  await user.click(button as HTMLButtonElement);
  await screen.findByText(
    correct ? "That is the safest response." : "That choice could be risky.",
  );
}

async function next(user: ReturnType<typeof userEvent.setup>, last: boolean) {
  await user.click(
    screen.getByRole("button", {
      name: last ? /See recap/ : /Next scenario/,
    }),
  );
}

async function runSession(
  user: ReturnType<typeof userEvent.setup>,
  correctFor: (index: number) => boolean,
) {
  renderPage();
  await user.click(screen.getByRole("button", { name: /Start learning/ }));
  for (let index = 0; index < TOTAL; index += 1) {
    await answerCurrent(user, correctFor(index));
    await next(user, index === TOTAL - 1);
  }
}

describe("SeniorLearnPage", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("cyberquest.language", "en");
    localStorage.setItem("cyberquest.mode", "family");
    localStorage.setItem("cyberquest.theme", "light");
  });

  it("completes an all-correct session and shows the recap", async () => {
    const user = userEvent.setup();
    await runSession(user, () => true);
    expect(
      screen.getByRole("heading", { name: "Practice complete" }),
    ).toHaveFocus();
    expect(
      screen.getByText(
        `${TOTAL} of ${TOTAL} answers chose the safest response.`,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Do not rush when someone demands immediate action."),
    ).toBeInTheDocument();
    const homeLinks = screen.getAllByRole("link", {
      name: "Back to Senior Home",
    });
    expect(homeLinks.length).toBeGreaterThan(0);
    expect(
      homeLinks.every((link) => link.getAttribute("href") === "/senior"),
    ).toBe(true);
  });

  it("completes an all-incorrect session without blocking progression", async () => {
    const user = userEvent.setup();
    await runSession(user, () => false);
    expect(
      screen.getByText(`0 of ${TOTAL} answers chose the safest response.`),
    ).toBeInTheDocument();
  });

  it("supports a mixed-answer session", async () => {
    const user = userEvent.setup();
    const half = Math.floor(TOTAL / 2);
    await runSession(user, (index) => index < half);
    expect(
      screen.getByText(
        `${half} of ${TOTAL} answers chose the safest response.`,
      ),
    ).toBeInTheDocument();
  });

  it("restarts from the recap with Practice again", async () => {
    const user = userEvent.setup();
    await runSession(user, () => true);
    await user.click(screen.getByRole("button", { name: /Practice again/ }));
    expect(
      await screen.findByText(`Scenario 1 of ${TOTAL}`),
    ).toBeInTheDocument();
  });

  it("keeps the current session when switching language", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("button", { name: /Start learning/ }));
    await answerCurrent(user, true);
    await user.click(screen.getByRole("button", { name: "Romanian" }));
    expect(
      await screen.findByText("Acesta este răspunsul cel mai sigur."),
    ).toBeInTheDocument();
    expect(screen.getByText(`Scenariul 1 din ${TOTAL}`)).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("ro");
  });

  it("does not call the network while learning", async () => {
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
