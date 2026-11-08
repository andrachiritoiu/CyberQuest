import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Bot, BookOpenCheck, LoaderCircle, Send, Sparkles, UserRound } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { useTranslation } from "../../hooks/useTranslation";
import { localizedApiMessage } from "../../services/api";
import { askAssistant, type AssistantSource } from "../../services/assistantService";
import { fetchScanSummaries, HISTORY_DELETED_EVENT, sortScanSummaries } from "../../services/scanService";
import { formatDateTime } from "../../lib/format";
import type { ScanSummary } from "../../types";

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  source?: AssistantSource;
}

const SUGGESTIONS = [
  "assistant.suggest.dangerous",
  "assistant.suggest.first",
  "assistant.suggest.score",
  "assistant.suggest.finding",
] as const;

/**
 * FR-12 chat: answers come only from the selected scan's evidence.
 * Messages live only in this component's memory (never stored), and every
 * answer is rendered as plain text by React, never as HTML.
 */
export function AssistantChat() {
  const { t, language } = useTranslation();
  const inputId = useId();
  const nextId = useRef(1);
  const requestVersion = useRef(0);
  const pendingRequest = useRef<AbortController | null>(null);
  const [scans, setScans] = useState<ScanSummary[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [scanId, setScanId] = useState<string>("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetConversation = useCallback(() => {
    requestVersion.current++;
    pendingRequest.current?.abort();
    pendingRequest.current = null;
    setMessages([]);
    setQuestion("");
    setBusy(false);
    setError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    function onHistoryDeleted() {
      cancelled = true;
      resetConversation();
      setScans([]);
      setScanId("");
      setLoadError(false);
    }
    window.addEventListener(HISTORY_DELETED_EVENT, onHistoryDeleted);
    fetchScanSummaries()
      .then((list) => {
        if (cancelled) return;
        const done = sortScanSummaries(list).filter((s) => s.status === "completed");
        setScans(done);
        setScanId(done[0]?.scan_id ?? "");
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
      window.removeEventListener(HISTORY_DELETED_EVENT, onHistoryDeleted);
      requestVersion.current++;
      pendingRequest.current?.abort();
      pendingRequest.current = null;
    };
  }, [resetConversation]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !scanId || pendingRequest.current) return;
    const version = ++requestVersion.current;
    const controller = new AbortController();
    pendingRequest.current = controller;
    setError(null);
    setBusy(true);
    setMessages((current) => [...current, { id: nextId.current++, role: "user", text: trimmed }]);
    setQuestion("");
    try {
      const reply = await askAssistant(scanId, trimmed, language, controller.signal);
      if (version !== requestVersion.current) return;
      setMessages((current) => [
        ...current,
        { id: nextId.current++, role: "assistant", text: reply.answer, source: reply.source },
      ]);
    } catch (cause) {
      if (version !== requestVersion.current) return;
      setError(localizedApiMessage(cause, language) ?? t("assistant.error"));
    } finally {
      if (version === requestVersion.current) {
        pendingRequest.current = null;
        setBusy(false);
      }
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(question);
  }

  return (
    <Card className="space-y-5 p-6 text-base">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-white">{t("assistant.title")}</h2>
          <p className="text-base text-ink-300">{t("assistant.subtitle")}</p>
        </div>
      </div>

      {loadError ? (
        <p role="alert" className="text-base text-red-300">{t("assistant.scansError")}</p>
      ) : scans === null ? (
        <p role="status" className="text-base text-ink-300">{t("assistant.loadingScans")}</p>
      ) : scans.length === 0 ? (
        <p role="status" className="text-base text-ink-300">{t("assistant.noScans")}</p>
      ) : (
        <>
          <label className="block space-y-2">
            <span className="block text-base font-medium text-ink-200">{t("assistant.scanLabel")}</span>
            <select
              className="w-full rounded-lg border border-line bg-night-900 px-3 py-2 text-base text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400"
              value={scanId}
              onChange={(event) => {
                resetConversation();
                setScanId(event.target.value);
              }}
            >
              {scans.map((scan) => (
                <option key={scan.scan_id} value={scan.scan_id}>
                  #{scan.scan_id}
                  {scan.scannedAt ? ` · ${formatDateTime(scan.scannedAt, language)}` : ""}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-2" aria-label={t("assistant.suggestionsLabel")}>
            {SUGGESTIONS.map((key) => (
              <Button
                key={key}
                type="button"
                variant="outline"
                className="text-base"
                disabled={busy}
                onClick={() => void send(t(key))}
              >
                {t(key)}
              </Button>
            ))}
          </div>

          <ol className="space-y-3" aria-live="polite" aria-label={t("assistant.conversationLabel")}>
            {messages.map((message) => (
              <li
                key={message.id}
                className={
                  message.role === "user"
                    ? "ml-auto max-w-[85%] rounded-xl bg-aqua-400/10 p-3 text-base text-white"
                    : "max-w-[85%] rounded-xl border border-line p-3 text-base text-ink-100"
                }
              >
                <p className="mb-1 flex items-center gap-2 text-base font-medium text-ink-300">
                  {message.role === "user" ? (
                    <>
                      <UserRound className="h-4 w-4" aria-hidden="true" />
                      {t("assistant.you")}
                    </>
                  ) : message.source === "llm" ? (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      {t("assistant.sourceLlm")}
                    </>
                  ) : (
                    <>
                      <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
                      {t("assistant.sourceFallback")}
                    </>
                  )}
                </p>
                <p className="whitespace-pre-line">{message.text}</p>
              </li>
            ))}
            {busy ? (
              <li role="status" className="flex items-center gap-2 text-base text-ink-300">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                {t("assistant.thinking")}
              </li>
            ) : null}
          </ol>

          {error ? (
            <p role="alert" className="text-base text-red-300">{error}</p>
          ) : null}

          <form className="flex flex-col gap-3 sm:flex-row" onSubmit={onSubmit}>
            <label htmlFor={inputId} className="sr-only">{t("assistant.questionLabel")}</label>
            <input
              id={inputId}
              type="text"
              maxLength={500}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={t("assistant.placeholder")}
              className="min-w-0 flex-1 rounded-lg border border-line bg-night-900 px-3 py-2 text-base text-white placeholder:text-ink-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400"
            />
            <Button type="submit" disabled={busy || !question.trim()} className="text-base">
              <Send aria-hidden="true" />
              {t("assistant.send")}
            </Button>
          </form>
          <p className="text-base text-ink-400">{t("assistant.privacyNote")}</p>
        </>
      )}
    </Card>
  );
}
