import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "../../contexts/PreferencesContext";
import { DeleteHistoryButton } from "./DeleteHistoryButton";

const fetchMock = vi.fn();

function mount(onDeleted = vi.fn()) {
  render(
    <PreferencesProvider>
      <DeleteHistoryButton onDeleted={onDeleted} />
    </PreferencesProvider>,
  );
  return onDeleted;
}

beforeEach(() => {
  window.localStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DeleteHistoryButton (NFR-02)", () => {
  it("asks for confirmation and does nothing on cancel", async () => {
    const user = userEvent.setup();
    const onDeleted = mount();

    await user.click(screen.getByRole("button", { name: "Șterge-mi istoricul" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Renunță" }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("deletes the whole history with the confirmed DELETE request", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const user = userEvent.setup();
    const onDeleted = mount();

    await user.click(screen.getByRole("button", { name: "Șterge-mi istoricul" }));
    await user.click(screen.getByRole("button", { name: "Șterge" }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toContain("/api/history?confirm=true");
    expect(init.method).toBe("DELETE");
    expect(new Headers(init.headers).get("X-CyberQuest-Confirm")).toBe("1");
    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows an error and keeps the dialog open when the server refuses", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ error_code: "INTERNAL_ERROR", message_ro: "x", message_en: "x" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      ),
    );
    const user = userEvent.setup();
    const onDeleted = mount();

    await user.click(screen.getByRole("button", { name: "Șterge-mi istoricul" }));
    await user.click(screen.getByRole("button", { name: "Șterge" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Istoricul nu a putut fi șters");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onDeleted).not.toHaveBeenCalled();
  });
});
