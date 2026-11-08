import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import App from "../App";

vi.mock("../auth/AuthContext", () => {
  const user = { id: 1, username: "Learner", email: "learner@test.example", account_type: "family" };
  return {
    AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
    useAuth: () => ({ user, loading: false }),
  };
});
vi.mock("../contexts/NotificationsContext", () => ({
  NotificationsProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("../components/layout/AppLayout", async () => {
  const { Outlet } = await import("react-router-dom");
  return { AppLayout: () => <Outlet /> };
});
vi.mock("../pages/DashboardPage", () => ({ DashboardPage: () => <p>Workspace dashboard</p> }));

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem("cyberquest.language", "en");
  window.history.replaceState(null, "", "/dashboard");
});

it("mounts the global tutor in the authenticated application workspace", async () => {
  const user = userEvent.setup(); render(<App />);
  expect(screen.getByText("Workspace dashboard")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Ask CyberQuest AI" }));
  expect(screen.getByRole("dialog")).toBeVisible();
  expect(screen.getByRole("heading", { name: "CyberQuest AI" })).toBeVisible();
  expect(screen.getByText("Workspace dashboard")).toBeVisible();
});
