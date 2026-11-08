import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PreferencesProvider } from "../contexts/PreferencesContext";
import { ApiError } from "../services/api";
import { AiTutorProvider, AskAiHint } from "./AiTutorProvider";
import { clearTutor, tutorReply } from "./aiService";

vi.mock("../auth/AuthContext", () => ({ useAuth: () => ({ user: { id: 42 } }) }));
vi.mock("./aiService", async original => ({ ...await original<typeof import("./aiService")>(), tutorReply: vi.fn(), clearTutor: vi.fn() }));

function app() {
  return render(<PreferencesProvider><AiTutorProvider>
    <AskAiHint challenge={{ kind: "phishing", id: "a", title: "Challenge A" }} />
    <AskAiHint challenge={{ kind: "password", id: "b", title: "Challenge B" }} />
    <button>Submit challenge normally</button>
  </AiTutorProvider></PreferencesProvider>);
}
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); localStorage.setItem("cyberquest.language", "en");
  vi.mocked(tutorReply).mockReset(); vi.mocked(clearTutor).mockReset();
  vi.mocked(tutorReply).mockResolvedValue({ reply: "Look carefully at the sender.", context_id: "test", turn: 1 });
  vi.mocked(clearTutor).mockResolvedValue(undefined);
});
describe("CyberQuest AI panel", () => {
  it("keeps general chat separate and starter questions really send", async () => {
    const user = userEvent.setup(); app();
    await user.click(screen.getByRole("button", { name: "Ask CyberQuest AI" }));
    expect(tutorReply).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Explain this concept" }));
    await screen.findByText("Look carefully at the sender.");
    expect(tutorReply).toHaveBeenCalledWith("Explain this concept", "en", undefined, expect.any(AbortSignal));
    expect(screen.getByRole("button", { name: "Submit challenge normally" })).toBeEnabled();
  });
  it("automatically requests one hint and isolates challenge histories and clear", async () => {
    const user = userEvent.setup(); app();
    const buttons = screen.getAllByRole("button", { name: "Ask AI for a Hint" });
    await user.click(buttons[0]); await screen.findByText("Look carefully at the sender.");
    expect(tutorReply).toHaveBeenLastCalledWith(expect.stringContaining("one small hint"), "en",
      { kind: "phishing", id: "a", title: "Challenge A" }, expect.any(AbortSignal));
    vi.mocked(tutorReply).mockResolvedValueOnce({ reply: "A different hint.", context_id: "b", turn: 1 });
    await user.click(buttons[1]); await screen.findByText("A different hint.");
    expect(screen.queryByText("Look carefully at the sender.")).toBeNull();
    await user.click(buttons[0]); await screen.findByText("Look carefully at the sender.");
    expect(tutorReply).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button", { name: "Clear conversation" }));
    await waitFor(() => expect(screen.queryByText("Look carefully at the sender.")).toBeNull());
    expect(clearTutor).toHaveBeenCalledWith("en", expect.objectContaining({ id: "a" }), expect.any(AbortSignal));
    await user.click(buttons[1]); await screen.findByText("A different hint.");
    expect(tutorReply).toHaveBeenCalledTimes(2);
  });
  it("shows loading, prevents duplicate requests and displays configuration errors", async () => {
    let reject!: (error: Error) => void;
    vi.mocked(tutorReply).mockReturnValueOnce(new Promise((_resolve, no) => { reject = no; }));
    const user = userEvent.setup(); app();
    await user.click(screen.getAllByRole("button", { name: "Ask AI for a Hint" })[0]);
    expect(screen.getByRole("status")).toHaveTextContent("thinking");
    expect(screen.getByRole("button", { name: "Give me a hint" })).toBeDisabled();
    await user.click(screen.getAllByRole("button", { name: "Ask AI for a Hint" })[0]);
    expect(tutorReply).toHaveBeenCalledTimes(1);
    reject(new ApiError("unconfigured", { status: 503, messageEn: "Set GROQ_API_KEY on the backend." }));
    expect(await screen.findByRole("alert")).toHaveTextContent("GROQ_API_KEY");
    expect(screen.queryByText("Look carefully at the sender.")).toBeNull();
  });
  it("renders Markdown without executing HTML, images or outbound links", async () => {
    vi.mocked(tutorReply).mockResolvedValueOnce({ reply: "**Important** [example](https://example.test) ![tracking](https://example.test/image) <script>alert(1)</script>", context_id: "test", turn: 1 });
    const user = userEvent.setup(); app();
    await user.click(screen.getAllByRole("button", { name: "Ask AI for a Hint" })[0]);
    await screen.findByText("Important");
    const log = screen.getByRole("log");
    expect(log.querySelector("strong")).toHaveTextContent("Important");
    expect(log.querySelectorAll("a,img,script")).toHaveLength(0);
  });
  it("restores this tab's global transcript, sends typed messages and clears storage on logout", async () => {
    sessionStorage.setItem("cyberquest.ai.session.42", JSON.stringify({ global: { messages: [{ role: "assistant", text: "Earlier advice" }] } }));
    const user = userEvent.setup(); const view = app();
    await user.click(screen.getByRole("button", { name: "Ask CyberQuest AI" }));
    expect(screen.getByText("Earlier advice")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "How do I check a link?" } });
    await user.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByText("Look carefully at the sender.");
    expect(tutorReply).toHaveBeenCalledWith("How do I check a link?", "en", undefined, expect.any(AbortSignal));
    view.unmount(); expect(sessionStorage.getItem("cyberquest.ai.session.42")).toBeNull();
  });
});
