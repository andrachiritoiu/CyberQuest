import { Info, Lock } from "lucide-react";
import { useRef, useState } from "react";
import { AnalysisResults } from "../components/senior/AnalysisResults";
import { MessageInput } from "../components/senior/MessageInput";
import { SeniorShell } from "../components/senior/SeniorShell";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useTranslation } from "../hooks/useTranslation";
import type { TranslationKey } from "../i18n";
import { analyzeMessage } from "../lib/phishing/analyzeMessage";
import type { PhishingAnalysis } from "../lib/phishing/types";

const EXAMPLES: {
  id: string;
  labelKey: TranslationKey;
  textKey: TranslationKey;
}[] = [
  {
    id: "bank",
    labelKey: "phishingCheck.example.bank.label",
    textKey: "phishingCheck.example.bank.text",
  },
  {
    id: "parcel",
    labelKey: "phishingCheck.example.parcel.label",
    textKey: "phishingCheck.example.parcel.text",
  },
  {
    id: "prize",
    labelKey: "phishingCheck.example.prize.label",
    textKey: "phishingCheck.example.prize.text",
  },
];

export function SeniorPhishingCheckerPage() {
  const { t } = useTranslation();
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PhishingAnalysis | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  function handleCheck() {
    if (!message.trim()) {
      setError(t("phishingCheck.error.empty"));
      setAnalysis(null);
      requestAnimationFrame(() => inputRef.current?.focus());
      return;
    }
    setError(null);
    const result = analyzeMessage(message);
    setAnalysis(result);
    requestAnimationFrame(() => resultsRef.current?.focus());
  }

  function handleClear() {
    setMessage("");
    setAnalysis(null);
    setError(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function useExample(textKey: TranslationKey) {
    setMessage(t(textKey));
    setAnalysis(null);
    setError(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  return (
    <SeniorShell
      title={t("senior.message.title")}
      subtitle={t("phishingCheck.subtitle")}
    >
      <Card className="p-6 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
            <Info className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-2xl font-semibold text-white">
              {t("phishingCheck.instructionsTitle")}
            </h2>
            <p className="mt-2 text-lg leading-relaxed text-ink-300">
              {t("phishingCheck.instructions")}
            </p>
            <p className="mt-3 flex items-start gap-2 text-base leading-relaxed text-ink-400">
              <Lock
                className="mt-0.5 h-4 w-4 shrink-0 text-mint-400"
                aria-hidden="true"
              />
              {t("phishingCheck.privacy")}
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-6 sm:p-7">
        <h2 className="text-xl font-semibold text-white">
          {t("phishingCheck.examplesTitle")}
        </h2>
        <p className="mt-1 text-base leading-relaxed text-ink-400">
          {t("phishingCheck.examplesNote")}
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {EXAMPLES.map((example) => (
            <Button
              key={example.id}
              type="button"
              variant="outline"
              size="lg"
              onClick={() => useExample(example.textKey)}
              className="h-auto min-h-14 justify-start whitespace-normal py-3 text-left text-base"
            >
              <Badge variant="violet" className="shrink-0 text-[10px]">
                {t("phishingCheck.example.badge")}
              </Badge>
              <span>{t(example.labelKey)}</span>
            </Button>
          ))}
        </div>
      </Card>

      <MessageInput
        value={message}
        onChange={setMessage}
        onCheck={handleCheck}
        onClear={handleClear}
        error={error}
        inputRef={inputRef}
      />

      {analysis ? (
        <AnalysisResults analysis={analysis} headingRef={resultsRef} />
      ) : null}
    </SeniorShell>
  );
}
