import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Bot, Send, Sparkles, Trash2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../auth/AuthContext";
import { useTranslation } from "../hooks/useTranslation";
import { localizedApiMessage } from "../services/api";
import { Button } from "../components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../components/ui/sheet";
import { clearTutor, contextKey, tutorReply, type TutorChallenge, type TutorMessage } from "./aiService";

interface Conversation { challenge?: TutorChallenge; messages: TutorMessage[]; error?: string; busy?: boolean }
interface TutorContext { openHint: (challenge?: TutorChallenge) => void; release: (key: string) => void }
const Tutor = createContext<TutorContext | null>(null);
const labels = {
  en: {
    global: "Ask CyberQuest AI", hint: "Ask AI for a Hint", send: "Send", clear: "Clear conversation",
    placeholder: "Ask a cybersecurity question…", pending: "CyberQuest AI is thinking…",
    privacy: "Your messages and this challenge's public text are sent to Groq. Do not share passwords, codes or personal details.",
    disclaimer: "AI guidance can be mistaken. It does not scan or change your devices.",
    error: "AI could not respond. Check the backend configuration or retry shortly.",
    first: "Give me one small hint without revealing the answer.",
    starters: ["Give me a hint", "Explain this concept", "What should I investigate first?", "Can you guide me step by step?"],
  },
  ro: {
    global: "Întreabă CyberQuest AI", hint: "Cere un indiciu de la AI", send: "Trimite", clear: "Șterge conversația",
    placeholder: "Pune o întrebare despre siguranța online…", pending: "CyberQuest AI pregătește răspunsul…",
    privacy: "Mesajele tale și textul public al provocării sunt trimise la Groq. Nu trimite parole, coduri sau date personale.",
    disclaimer: "AI poate greși. Nu scanează și nu modifică dispozitivele tale.",
    error: "AI nu a putut răspunde. Verifică setările serverului sau reîncearcă puțin mai târziu.",
    first: "Dă-mi un mic indiciu, fără să dezvălui răspunsul.",
    starters: ["Dă-mi un indiciu", "Explică acest concept", "Ce ar trebui să verific mai întâi?", "Mă poți ghida pas cu pas?"],
  },
};
function restore(key: string): Record<string, Conversation> {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(key) ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: Record<string, Conversation> = {};
    for (const [id, raw] of Object.entries(parsed).slice(-8)) {
      const c = raw as Conversation;
      if (!Array.isArray(c?.messages)) continue;
      result[id] = { challenge: c.challenge, messages: c.messages.filter(m =>
        m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string" && m.text.length <= 8000).slice(-12) };
    }
    return result;
  } catch { return {}; }
}
export function AiTutorProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { language } = useTranslation();
  const w = labels[language];
  const storageKey = "cyberquest.ai.session." + (user?.id ?? "local");
  const [conversations, setConversations] = useState<Record<string, Conversation>>(() => restore(storageKey));
  const memory = useRef(conversations);
  const [active, setActive] = useState<{ key: string; challenge?: TutorChallenge } | null>(null);
  const [input, setInput] = useState("");
  const pending = useRef(new Map<string, AbortController>());
  const end = useRef<HTMLDivElement>(null);
  const update = useCallback((key: string, fn: (c: Conversation) => Conversation) => {
    const next = { ...memory.current, [key]: fn(memory.current[key] ?? { messages: [] }) };
    const ids = Object.keys(next);
    if (ids.length > 8) {
      const victim = ids.find(id => id !== key && !next[id].busy);
      if (victim) delete next[victim];
    }
    memory.current = next; setConversations(next);
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(Object.entries(conversations)
        .map(([id, c]) => [id, { challenge: c.challenge, messages: c.messages.slice(-12) }]))));
    } catch { /* A memory-only conversation still works if session storage is unavailable. */ }
  }, [conversations, storageKey]);
  useEffect(() => () => {
    pending.current.forEach(controller => controller.abort());
    // Workspace unmounts on logout; do not leave another user's conversation in this tab.
    try { sessionStorage.removeItem(storageKey); } catch { /* unavailable */ }
  }, [storageKey]);

  const send = useCallback(async (text: string, target: { key: string; challenge?: TutorChallenge }) => {
    if (!text.trim() || text.length > 2000 || pending.current.has(target.key)) return;
    const controller = new AbortController(); pending.current.set(target.key, controller);
    update(target.key, c => ({ ...c, challenge: target.challenge, busy: true, error: undefined }));
    try {
      const response = await tutorReply(text, language, target.challenge, controller.signal);
      if (!controller.signal.aborted) update(target.key, c => ({
        ...c, busy: false, messages: [...(response.turn === 1 ? [] : c.messages), { role: "user", text }, { role: "assistant", text: response.reply }].slice(-12) as TutorMessage[],
      }));
    } catch (cause) {
      if (!controller.signal.aborted) update(target.key, c => ({
        ...c, busy: false, error: localizedApiMessage(cause, language) ?? w.error,
      }));
    } finally { pending.current.delete(target.key); }
  }, [language, update, w.error]);

  const openHint = useCallback((challenge?: TutorChallenge) => {
    const target = { key: contextKey(challenge), challenge };
    setActive(target); setInput("");
    if (challenge && !memory.current[target.key]?.messages.length && !pending.current.has(target.key)) {
      void send(w.first, target);
    }
  }, [send, w.first]);
  const release = useCallback((key: string) => setActive(current => current?.key === key ? null : current), []);
  const current = active ? conversations[active.key] : undefined;
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: "smooth", block: "end" }); }, [current?.messages.length, current?.busy]);
  return <Tutor.Provider value={{ openHint, release }}>
    <div className={active ? "xl:pr-[430px]" : undefined}>{children}</div>
    {!active && <Button className="fixed bottom-5 right-5 z-40 rounded-full shadow-xl" onClick={() => openHint()} aria-label={w.global}>
      <Bot aria-hidden="true" /><span className="hidden sm:inline">CyberQuest AI</span>
    </Button>}
    <Sheet modal={false} open={active !== null} onOpenChange={open => { if (!open) setActive(null); }}>
      <SheetContent side="right" onInteractOutside={event => event.preventDefault()}
        className="inset-y-auto bottom-3 right-3 top-16 h-auto w-[calc(100vw-1.5rem)] rounded-2xl border border-line sm:max-w-none sm:w-[405px]">
        <header className="border-b border-line p-4 pr-12">
          <SheetTitle className="flex items-center gap-2"><Bot className="h-5 w-5 text-aqua-300" />CyberQuest AI</SheetTitle>
          <SheetDescription className="mt-1 truncate">{active?.challenge?.title ?? w.global}</SheetDescription>
          <p className="mt-2 text-xs text-ink-400">{w.privacy}</p>
        </header>
        <div role="log" aria-live="polite" aria-label="CyberQuest AI conversation" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {(current?.messages ?? []).map((message, index) => <div key={index} className={message.role === "user"
            ? "ml-6 rounded-xl bg-aqua-400/15 p-3 text-sm text-ink-100"
            : "mr-3 space-y-2 rounded-xl border border-line bg-night-800/60 p-3 text-sm text-ink-200"}>
            <ReactMarkdown skipHtml components={{
              a: ({ children: text }) => <span className="break-all underline">{text}</span>,
              img: () => null,
              p: ({ children: text }) => <p className="mb-2 whitespace-pre-wrap last:mb-0">{text}</p>,
              ul: ({ children: text }) => <ul className="list-disc space-y-1 pl-5">{text}</ul>,
              ol: ({ children: text }) => <ol className="list-decimal space-y-1 pl-5">{text}</ol>,
              code: ({ children: text }) => <code className="break-all rounded bg-night-900 p-0.5">{text}</code>,
            }}>{message.text}</ReactMarkdown>
          </div>)}
          {current?.busy && <p role="status" className="animate-pulse text-sm text-aqua-300">{w.pending}</p>}
          {current?.error && <p role="alert" className="text-sm text-berry-400">{current.error}</p>}
          <div ref={end} />
        </div>
        <footer className="space-y-3 border-t border-line p-3">
          <div className="flex flex-wrap gap-1.5">{w.starters.map(text => <button key={text} disabled={current?.busy}
            onClick={() => { if (active) void send(text, active); }}
            className="focus-ring rounded-lg border border-line px-2 py-1 text-xs text-ink-300 disabled:opacity-50">{text}</button>)}</div>
          <form className="flex gap-2" onSubmit={event => {
            event.preventDefault(); if (active && input.trim()) { void send(input, active); setInput(""); }
          }}>
            <textarea aria-label={w.placeholder} placeholder={w.placeholder} value={input} maxLength={2000} rows={2}
              onChange={event => setInput(event.target.value)} disabled={current?.busy}
              className="focus-ring min-w-0 flex-1 resize-none rounded-xl border border-line bg-night-900 p-2 text-sm text-ink-100" />
            <Button type="submit" size="icon" disabled={current?.busy || !input.trim()} aria-label={w.send}><Send /></Button>
          </form>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] text-ink-500">{w.disclaimer}</p>
            <Button variant="ghost" size="icon" aria-label={w.clear} disabled={current?.busy} onClick={() => {
              if (!active) return;
              const selected = active;
              if (pending.current.has(selected.key)) return;
              const controller = new AbortController(); pending.current.set(selected.key, controller);
              update(selected.key, c => ({ ...c, busy: true, error: undefined }));
              void clearTutor(language, selected.challenge, controller.signal).then(() => {
                if (!controller.signal.aborted) update(selected.key, c => ({ ...c, busy: false, messages: [], error: undefined }));
              }).catch(cause => {
                if (!controller.signal.aborted) update(selected.key, c => ({ ...c, busy: false, error: localizedApiMessage(cause, language) ?? w.error }));
              }).finally(() => pending.current.delete(selected.key));
            }}><Trash2 /></Button>
          </div>
        </footer>
      </SheetContent>
    </Sheet>
  </Tutor.Provider>;
}
export function AskAiHint({ challenge }: { challenge: TutorChallenge }) {
  const tutor = useContext(Tutor);
  const { language } = useTranslation();
  const key = contextKey(challenge);
  useEffect(() => () => tutor?.release(key), [key, tutor?.release]);
  if (!tutor) return null;
  return <Button variant="outline" onClick={() => tutor.openHint(challenge)} title={labels[language].privacy}>
    <Sparkles aria-hidden="true" />{labels[language].hint}
  </Button>;
}
