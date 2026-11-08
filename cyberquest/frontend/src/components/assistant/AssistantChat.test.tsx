import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "../../contexts/PreferencesContext";
import { AssistantChat } from "./AssistantChat";
import { deleteHistory } from "../../services/scanService";

const SCANS = [
  { scan_id: 3, status: "done", file: "b.xml", network_score: 85, created_at: "2026-11-08T10:00:00Z", source: "import" },
  { scan_id: 2, status: "running", file: null, network_score: null, created_at: "2026-11-08T11:00:00Z", source: "live" },
  { scan_id: 1, status: "done", file: "a.xml", network_score: 70, created_at: "2026-11-07T10:00:00Z", source: "import" },
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

type Handler = (body: Record<string, unknown>) => Response | Promise<Response>;

function stubFetch(scans: unknown, ask: Handler) {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes("/api/assistant/ask")) {
        return ask(JSON.parse(String(init?.body ?? "{}")));
      }
      if (url.includes("/api/scans")) {
        return json(scans);
      }
      if (url.includes("/api/history") && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      return json({}, 404);
    }),
  );
  return calls;
}

function mount() {
  return render(
    <PreferencesProvider>
      <AssistantChat />
    </PreferencesProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("AssistantChat (FR-12)", () => {
  it("says clearly when there is no finished scan yet", async () => {
    stubFetch([], () => json({}));
    mount();
    expect(await screen.findByText(/Nu există încă o scanare terminată/)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("sends the question for the latest finished scan and shows the AI answer with its source", async () => {
    let release: (r: Response) => void = () => {};
    const calls = stubFetch(SCANS, () => new Promise<Response>((resolve) => (release = resolve)));
    const user = userEvent.setup();
    mount();

    const box = await screen.findByRole("textbox", { name: "Întrebarea ta" });
    await user.type(box, "E sigur portul 9100?");
    await user.click(screen.getByRole("button", { name: "Întreabă" }));

    expect(screen.getByText("E sigur portul 9100?")).toBeInTheDocument();
    expect(screen.getByText("Mă uit în scanare…")).toBeInTheDocument();
    const ask = calls.find((c) => c.url.includes("/api/assistant/ask"))!;
    expect(JSON.parse(String(ask.init?.body))).toEqual({ scan_id: 3, question: "E sigur portul 9100?", language: "ro" });
    expect(new Headers(ask.init?.headers).get("X-CyberQuest-Confirm")).toBe("1");

    release(json({ answer: "Nu este sigur: portul 9100 e deschis.", source: "llm", grounded: true, scan_id: 3 }));
    expect(await screen.findByText("Nu este sigur: portul 9100 e deschis.")).toBeInTheDocument();
    expect(screen.getByText("Răspuns generat cu AI")).toBeInTheDocument();
    expect(screen.queryByText("Mă uit în scanare…")).not.toBeInTheDocument();
  });

  it("labels rule-based answers and sends suggested questions", async () => {
    stubFetch(SCANS, (body) =>
      json({ answer: `Răspuns la: ${String(body.question)}`, source: "fallback", grounded: true, scan_id: 3 }),
    );
    const user = userEvent.setup();
    mount();

    await user.click(await screen.findByRole("button", { name: "Care e cel mai periculos dispozitiv?" }));

    expect(await screen.findByText("Răspuns la: Care e cel mai periculos dispozitiv?")).toBeInTheDocument();
    expect(screen.getByText("Răspuns din reguli interne")).toBeInTheDocument();
  });

  it("shows the backend error in the selected language", async () => {
    stubFetch(SCANS, () =>
      json({ error_code: "ASSISTANT_RATE_LIMIT", message_ro: "Prea multe întrebări într-un minut.", message_en: "Too many." }, 429),
    );
    const user = userEvent.setup();
    mount();

    await user.type(await screen.findByRole("textbox", { name: "Întrebarea ta" }), "scor?");
    await user.click(screen.getByRole("button", { name: "Întreabă" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Prea multe întrebări într-un minut.");
  });

  it("renders answers as plain text, never as HTML", async () => {
    stubFetch(SCANS, () => json({ answer: "<b>bold</b><img src=x onerror=alert(1)>", source: "llm", grounded: true, scan_id: 3 }));
    const user = userEvent.setup();
    const { container } = mount();

    await user.type(await screen.findByRole("textbox", { name: "Întrebarea ta" }), "test");
    await user.click(screen.getByRole("button", { name: "Întreabă" }));

    expect(await screen.findByText("<b>bold</b><img src=x onerror=alert(1)>")).toBeInTheDocument();
    await waitFor(() => expect(container.querySelector("b, img")).toBeNull());
  });

  it("shows a clear scan-loading error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    mount();

    expect(await screen.findByRole("alert")).toHaveTextContent("Scanările nu au putut fi încărcate");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("submits with the keyboard and uses English when selected", async () => {
    window.localStorage.setItem("cyberquest.language", "en");
    const calls = stubFetch(SCANS, () => json({ answer: "The score is 85.", source: "fallback", grounded: true, scan_id: 3 }));
    const user = userEvent.setup();
    mount();

    await user.type(await screen.findByRole("textbox", { name: "Your question" }), "What is my score?{Enter}");

    expect(await screen.findByText("The score is 85.")).toBeInTheDocument();
    expect(screen.getByText("Answer from built-in rules")).toBeInTheDocument();
    const ask = calls.find((call) => call.url.includes("/api/assistant/ask"))!;
    expect(JSON.parse(String(ask.init?.body))).toEqual({ scan_id: 3, question: "What is my score?", language: "en" });
  });

  it("clears the previous conversation when switching scans and sends the selected scan", async () => {
    const calls = stubFetch(SCANS, () => json({ answer: "Răspuns pentru scanarea selectată.", source: "fallback", grounded: true, scan_id: 3 }));
    const user = userEvent.setup();
    mount();
    await user.type(await screen.findByRole("textbox", { name: "Întrebarea ta" }), "scor?");
    await user.click(screen.getByRole("button", { name: "Întreabă" }));
    expect(await screen.findByText("Răspuns pentru scanarea selectată.")).toBeInTheDocument();

    await user.selectOptions(screen.getByRole("combobox"), "1");
    expect(screen.queryByText("Răspuns pentru scanarea selectată.")).not.toBeInTheDocument();
    expect(screen.queryByText("scor?")).not.toBeInTheDocument();
    await user.type(screen.getByRole("textbox"), "primul pas?{Enter}");
    const asks = calls.filter((call) => call.url.includes("/api/assistant/ask"));
    expect(JSON.parse(String(asks[1].init?.body)).scan_id).toBe(1);
  });

  it("aborts pending answers and ignores late responses after a scan change", async () => {
    let release: (response: Response) => void = () => {};
    const calls = stubFetch(SCANS, () => new Promise<Response>((resolve) => (release = resolve)));
    const user = userEvent.setup();
    mount();
    await user.type(await screen.findByRole("textbox"), "scor?{Enter}");
    const ask = calls.find((call) => call.url.includes("/api/assistant/ask"))!;

    await user.selectOptions(screen.getByRole("combobox"), "1");
    expect(ask.init?.signal?.aborted).toBe(true);
    await act(async () => {
      release(json({ answer: "Răspuns vechi.", source: "llm", grounded: true, scan_id: 3 }));
    });

    expect(screen.queryByText("Răspuns vechi.")).not.toBeInTheDocument();
    expect(screen.queryByText("scor?")).not.toBeInTheDocument();
    expect(screen.queryByText("Mă uit în scanare…")).not.toBeInTheDocument();
  });

  it("clears messages and ignores an in-flight reply when the history is deleted", async () => {
    let release: (response: Response) => void = () => {};
    let callCount = 0;
    const calls = stubFetch(SCANS, () => {
      if (++callCount === 1) return json({ answer: "Răspuns inițial.", source: "fallback", grounded: true, scan_id: 3 });
      return new Promise<Response>((resolve) => (release = resolve));
    });
    const user = userEvent.setup();
    mount();
    await user.type(await screen.findByRole("textbox"), "scor?{Enter}");
    expect(await screen.findByText("Răspuns inițial.")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox"), "primul pas?{Enter}");
    const asks = calls.filter((call) => call.url.includes("/api/assistant/ask"));

    await act(async () => {
      await deleteHistory();
      release(json({ answer: "Răspuns după ștergere.", source: "llm", grounded: true, scan_id: 3 }));
    });

    expect(asks[1].init?.signal?.aborted).toBe(true);
    expect(screen.queryByText("Răspuns inițial.")).not.toBeInTheDocument();
    expect(screen.queryByText("Răspuns după ștergere.")).not.toBeInTheDocument();
    expect(screen.getByText(/Nu există încă o scanare terminată/)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("never persists the conversation across remounts", async () => {
    stubFetch(SCANS, () => json({ answer: "Răspuns privat.", source: "fallback", grounded: true, scan_id: 3 }));
    const user = userEvent.setup();
    const first = mount();
    await user.type(await screen.findByRole("textbox"), "întrebare privată{Enter}");
    expect(await screen.findByText("Răspuns privat.")).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);

    first.unmount();
    mount();
    await screen.findByRole("textbox");
    expect(screen.queryByText("Răspuns privat.")).not.toBeInTheDocument();
    expect(screen.queryByText("întrebare privată")).not.toBeInTheDocument();
  });
});
