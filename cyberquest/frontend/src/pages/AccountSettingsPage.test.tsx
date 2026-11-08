import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../auth/AuthContext";
import { PreferencesProvider } from "../contexts/PreferencesContext";
import { AccountSettingsPage } from "./AccountSettingsPage";

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("cyberquest.language", "en");
  localStorage.setItem("cyberquest.mode", "enterprise");
  localStorage.setItem("cyberquest.theme", "dark");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        user: {
          id: 7,
          username: "demo-user",
          email: "demo@cyberquest.test",
          account_type: "enterprise",
        },
        csrf_token: "test-token",
      }),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderPage() {
  return render(
    <PreferencesProvider>
      <AuthProvider>
        <MemoryRouter>
          <AccountSettingsPage />
        </MemoryRouter>
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("AccountSettingsPage", () => {
  it("shows the authenticated account and account type", async () => {
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "demo-user" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("demo@cyberquest.test").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: "Account settings" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Enterprise").length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /Profile editing is not available without a backend profile endpoint/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Passwords are stored as salted PBKDF2 hashes/),
    ).toBeInTheDocument();
  });

  it("switches theme through the existing preference control", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("heading", { name: "demo-user" });
    await user.click(
      screen.getByRole("button", { name: "Switch to light theme" }),
    );
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
