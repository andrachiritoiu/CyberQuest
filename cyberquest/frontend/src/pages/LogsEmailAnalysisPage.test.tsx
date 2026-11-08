import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { PreferencesProvider } from "../contexts/PreferencesContext";
import { LogsEmailAnalysisPage } from "./LogsEmailAnalysisPage";

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/logs-email"]}>
      <PreferencesProvider>
        <LogsEmailAnalysisPage />
      </PreferencesProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("cyberquest.language", "en");
  localStorage.setItem("cyberquest.mode", "enterprise");
  localStorage.setItem("cyberquest.theme", "dark");
});

describe("LogsEmailAnalysisPage", () => {
  it("keeps email analysis available alongside system logs", async () => {
    const user = userEvent.setup();
    renderPage();

    expect(
      screen.getByRole("tab", { name: "Email Analysis" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByRole("tab", { name: "System Logs" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Suspicious email analysis" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "System Logs" }));
    expect(
      screen.getByRole("heading", { name: "Review system logs in OpenSearch" }),
    ).toBeInTheDocument();
  });

  it("opens OpenSearch from the system logs tab", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole("tab", { name: "System Logs" }));

    expect(
      screen.getByRole("heading", { name: "Review system logs in OpenSearch" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open OpenSearch" })).toHaveAttribute(
      "href",
      "http://localhost:5601/app/discover",
    );
  });
});
