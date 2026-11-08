import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Play,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SeniorShell } from "../components/senior/SeniorShell";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useTranslation } from "../hooks/useTranslation";
import type { TranslationKey } from "../i18n";
import {
  SCAM_SCENARIOS,
  type ScamCategory,
} from "../lib/antiScam/scenarios";
import type { Language } from "../types";

type Phase = "intro" | "playing" | "feedback" | "recap";

const CATEGORY_KEYS: Record<ScamCategory, TranslationKey> = {
  banking: "antiScam.category.banking",
  parcel: "antiScam.category.parcel",
  prize: "antiScam.category.prize",
  family: "antiScam.category.family",
};

const PRINCIPLE_KEYS: TranslationKey[] = [
  "antiScam.principle1",
  "antiScam.principle2",
  "antiScam.principle3",
  "antiScam.principle4",
  "antiScam.principle5",
];

function optionText(
  scenarioOptions: { id: string; text: Record<Language, string> }[],
  id: string,
  language: Language,
): string {
  return scenarioOptions.find((option) => option.id === id)?.text[language] ?? "";
}

export function SeniorLearnPage() {
  const { t, language } = useTranslation();
  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const recapRef = useRef<HTMLHeadingElement>(null);

  const total = SCAM_SCENARIOS.length;
  const scenario = SCAM_SCENARIOS[index];
  const isCorrect = selected === scenario?.correctOptionId;

  useEffect(() => {
    if (phase === "playing") {
      questionRef.current?.focus();
    } else if (phase === "feedback") {
      feedbackRef.current?.focus();
    } else if (phase === "recap") {
      recapRef.current?.focus();
    }
  }, [phase, index]);

  function startLearning() {
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setPhase("playing");
  }

  function choose(optionId: string) {
    if (phase !== "playing" || !scenario) {
      return;
    }
    setSelected(optionId);
    if (optionId === scenario.correctOptionId) {
      setCorrectCount((count) => count + 1);
    }
    setPhase("feedback");
  }

  function nextScenario() {
    if (index + 1 < total) {
      setIndex((current) => current + 1);
      setSelected(null);
      setPhase("playing");
    } else {
      setPhase("recap");
    }
  }

  return (
    <SeniorShell
      title={t("senior.learn.title")}
      subtitle={t("senior.learn.subtitle")}
    >
      {phase === "intro" ? (
        <Card className="p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mint-400/10 text-mint-400 ring-1 ring-inset ring-mint-400/25">
              <BookOpen className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-2xl font-semibold text-white">
                {t("antiScam.introTitle")}
              </h2>
              <p className="mt-2 text-lg leading-relaxed text-ink-300">
                {t("antiScam.introBody")}
              </p>
              <ol className="mt-4 space-y-2">
                {[
                  t("antiScam.instructions1"),
                  t("antiScam.instructions2"),
                  t("antiScam.instructions3"),
                ].map((instruction, instructionIndex) => (
                  <li
                    key={instruction}
                    className="flex items-start gap-2.5 text-lg leading-relaxed text-ink-200"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-aqua-400/15 font-mono text-sm font-semibold text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
                      {instructionIndex + 1}
                    </span>
                    {instruction}
                  </li>
                ))}
              </ol>
              <p className="mt-4 flex items-start gap-2 text-base leading-relaxed text-ink-400">
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-mint-400"
                  aria-hidden="true"
                />
                {t("antiScam.fictionalNote")}
              </p>
              <Button
                type="button"
                size="lg"
                className="mt-5 min-h-14 text-lg"
                onClick={startLearning}
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                {t("antiScam.start")}
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      {phase === "playing" || phase === "feedback" ? (
        <div className="space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-semibold text-white">
                {t("antiScam.progress", { current: index + 1, total })}
              </p>
              <Badge variant="outline">
                {t(CATEGORY_KEYS[scenario.category])}
              </Badge>
            </div>
            <div
              role="progressbar"
              aria-label={t("antiScam.progressLabel")}
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={index + 1}
              aria-valuetext={t("antiScam.progress", {
                current: index + 1,
                total,
              })}
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-night-800/70 ring-1 ring-inset ring-line/60"
            >
              <div
                className="h-full rounded-full bg-aqua-400"
                style={{ width: `${((index + 1) / total) * 100}%` }}
              />
            </div>
          </div>

          <Card className="p-6 sm:p-7">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-500">
              {t("antiScam.situationLabel")}
            </p>
            <p className="mt-2 text-xl leading-relaxed text-ink-100">
              {scenario.situation[language]}
            </p>
          </Card>

          <Card className="p-6 sm:p-7">
            <h2
              ref={questionRef}
              tabIndex={-1}
              className="text-2xl font-semibold leading-snug text-white outline-none"
            >
              {scenario.question[language]}
            </h2>
            <p className="mt-1 text-base text-ink-400">
              {t("antiScam.answerHint")}
            </p>

            <div
              role="group"
              aria-labelledby="anti-scam-question"
              className="mt-4 space-y-3"
            >
              <span id="anti-scam-question" className="sr-only">
                {scenario.question[language]}
              </span>
              {scenario.options.map((option, optionIndex) => {
                const correctOption = option.id === scenario.correctOptionId;
                const chosen = option.id === selected;
                const stateClass =
                  phase === "feedback" && correctOption
                    ? "border-mint-400/70 bg-mint-400/[0.08]"
                    : phase === "feedback" && chosen
                      ? "border-berry-400/70 bg-berry-400/[0.08]"
                      : "border-line/70 bg-night-800/50 hover:border-aqua-400/50 hover:bg-aqua-400/[0.05]";
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => choose(option.id)}
                    disabled={phase !== "playing"}
                    aria-pressed={chosen}
                    className={`focus-ring flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-lg leading-relaxed transition-colors ${stateClass} ${
                      phase === "feedback" ? "cursor-default" : ""
                    }`}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/5 font-mono text-base font-semibold text-ink-300 ring-1 ring-inset ring-line/70">
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    <span className="min-w-0 flex-1 text-ink-100">
                      {option.text[language]}
                    </span>
                    {phase === "feedback" && correctOption ? (
                      <CheckCircle2
                        className="mt-0.5 h-6 w-6 shrink-0 text-mint-400"
                        aria-hidden="true"
                      />
                    ) : null}
                    {phase === "feedback" && chosen && !correctOption ? (
                      <XCircle
                        className="mt-0.5 h-6 w-6 shrink-0 text-berry-400"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </Card>

          {phase === "feedback" && selected ? (
            <Card
              role="status"
              aria-live="polite"
              className={`cq-pop p-6 sm:p-7 ${
                isCorrect ? "border-mint-400/35" : "border-amber-400/40"
              }`}
            >
              <div className="flex items-start gap-4">
                <span
                  className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${
                    isCorrect
                      ? "bg-mint-400/10 text-mint-400 ring-mint-400/25"
                      : "bg-amber-400/10 text-amber-300 ring-amber-400/25"
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-7 w-7" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <h3
                    ref={feedbackRef}
                    tabIndex={-1}
                    className="text-2xl font-semibold text-white outline-none"
                  >
                    {isCorrect
                      ? t("antiScam.feedback.correctTitle")
                      : t("antiScam.feedback.incorrectTitle")}
                  </h3>
                  <p className="mt-1 text-lg text-ink-300">
                    {t("antiScam.feedback.yourChoice", {
                      answer: optionText(scenario.options, selected, language),
                    })}
                  </p>
                  {!isCorrect ? (
                    <p className="mt-1 text-lg font-medium text-mint-400">
                      {t("antiScam.feedback.correctChoice", {
                        answer: optionText(
                          scenario.options,
                          scenario.correctOptionId,
                          language,
                        ),
                      })}
                    </p>
                  ) : null}
                </div>
              </div>

              <h4 className="mt-5 text-lg font-semibold text-white">
                {t("antiScam.explanationTitle")}
              </h4>
              <p className="mt-1 text-lg leading-relaxed text-ink-300">
                {scenario.explanation[language]}
              </p>

              <div className="mt-4 rounded-2xl border border-aqua-400/25 bg-aqua-400/[0.06] p-4">
                <h4 className="flex items-center gap-2 text-lg font-semibold text-white">
                  <ShieldCheck
                    className="h-5 w-5 text-aqua-300"
                    aria-hidden="true"
                  />
                  {t("antiScam.adviceTitle")}
                </h4>
                <p className="mt-1 text-lg leading-relaxed text-ink-200">
                  {scenario.advice[language]}
                </p>
              </div>

              <Button
                type="button"
                size="lg"
                className="mt-5 min-h-14 text-lg"
                onClick={nextScenario}
              >
                {index + 1 < total
                  ? t("antiScam.next")
                  : t("antiScam.seeRecap")}
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </Button>
            </Card>
          ) : null}
        </div>
      ) : null}

      {phase === "recap" ? (
        <Card className="cq-pop p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mint-400/10 text-mint-400 ring-1 ring-inset ring-mint-400/25">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h2
                ref={recapRef}
                tabIndex={-1}
                className="text-2xl font-semibold text-white outline-none sm:text-3xl"
              >
                {t("antiScam.recapTitle")}
              </h2>
              <p className="mt-2 text-lg leading-relaxed text-ink-300">
                {t("antiScam.recapSubtitle")}
              </p>
              <p className="mt-2 text-xl font-semibold text-white">
                {t("antiScam.recapCount", {
                  correct: correctCount,
                  total,
                })}
              </p>
            </div>
          </div>

          <h3 className="mt-6 text-xl font-semibold text-white">
            {t("antiScam.principlesTitle")}
          </h3>
          <ol className="mt-3 space-y-2.5">
            {PRINCIPLE_KEYS.map((key, principleIndex) => (
              <li
                key={key}
                className="flex items-start gap-3 text-lg leading-relaxed text-ink-200"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-aqua-400/15 font-mono text-sm font-semibold text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
                  {principleIndex + 1}
                </span>
                {t(key)}
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              type="button"
              size="lg"
              className="min-h-14 text-lg"
              onClick={startLearning}
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              {t("antiScam.practiceAgain")}
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="min-h-14 text-lg"
            >
              <Link to="/senior">{t("antiScam.backHome")}</Link>
            </Button>
          </div>
        </Card>
      ) : null}
    </SeniorShell>
  );
}
