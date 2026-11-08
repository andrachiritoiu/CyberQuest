import { useEffect, useRef, useState } from "react";
import { AskAiHint } from "../ai/AiTutorProvider";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  MailWarning,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/common/PageHeader";
import { ScenarioMessage } from "../components/phishingAwareness/ScenarioMessage";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { usePreferences } from "../contexts/PreferencesContext";
import { useTranslation } from "../hooks/useTranslation";
import {
  PHISHING_AWARENESS_SCENARIOS,
  type AwarenessScenario,
} from "../lib/phishingAwareness/scenarios";
import {
  awarenessBand,
  awarenessScore,
} from "../lib/phishingAwareness/score";
import {
  createAwarenessResult,
  readAwarenessResult,
  saveAwarenessResult,
  type AwarenessResult,
} from "../lib/phishingAwareness/storage";

type Phase = "intro" | "playing" | "feedback" | "results";

interface ReviewEntry {
  scenarioId: string;
  correct: boolean;
}

function optionText(
  scenario: AwarenessScenario,
  optionId: string,
  language: "ro" | "en",
): string {
  return (
    scenario.options.find((option) => option.id === optionId)?.text[language] ??
    ""
  );
}

function AwarenessScoreRing({
  score,
  label,
}: {
  score: number;
  label: string;
}) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);

  return (
    <div
      role="img"
      aria-label={`${label}: ${score}%`}
      className="relative h-44 w-44 shrink-0"
    >
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient
            id="awareness-score-gradient"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle
          cx="60"
          cy="60"
          r="58"
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="1 7"
          className="stroke-line/70"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="9"
          className="stroke-night-700"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          stroke="url(#awareness-score-gradient)"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tracking-tight text-white">
          {score}%
        </span>
        <span className="mt-1 max-w-28 text-center text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
          {label}
        </span>
      </div>
    </div>
  );
}

export function PhishingAwarenessPage() {
  const { mode } = usePreferences();
  const { t, language } = useTranslation();
  const total = PHISHING_AWARENESS_SCENARIOS.length;

  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [review, setReview] = useState<ReviewEntry[]>([]);
  const [lastResult, setLastResult] = useState<AwarenessResult | null>(() =>
    readAwarenessResult(),
  );

  const questionRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLHeadingElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  const scenario = PHISHING_AWARENESS_SCENARIOS[index];
  const isCorrect = selected !== null && selected === scenario?.correctOptionId;
  const score = awarenessScore(correctCount, total);
  const band = awarenessBand(score);
  const isEnterprise = mode === "enterprise";
  const backTo = isEnterprise ? "/dashboard" : "/academy";
  const backLabel = isEnterprise
    ? t("phishingAwareness.backToDashboard")
    : t("phishingAwareness.backToAcademy");

  useEffect(() => {
    if (phase === "playing") {
      questionRef.current?.focus();
    } else if (phase === "feedback") {
      feedbackRef.current?.focus();
    } else if (phase === "results") {
      resultsRef.current?.focus();
    }
  }, [phase, index]);

  function startAssessment() {
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setReview([]);
    setPhase("playing");
  }

  function choose(optionId: string) {
    if (phase !== "playing" || selected !== null || !scenario) {
      return;
    }
    const correct = optionId === scenario.correctOptionId;
    setSelected(optionId);
    if (correct) {
      setCorrectCount((count) => count + 1);
    }
    setReview((current) => [
      ...current,
      { scenarioId: scenario.id, correct },
    ]);
    setPhase("feedback");
  }

  function finishAssessment() {
    const result = createAwarenessResult(correctCount, total);
    saveAwarenessResult(result);
    setLastResult(result);
    setPhase("results");
  }

  function nextScenario() {
    if (index + 1 < total) {
      setIndex((current) => current + 1);
      setSelected(null);
      setPhase("playing");
    } else {
      finishAssessment();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to={backTo}>
            <ArrowLeft aria-hidden="true" />
            {backLabel}
          </Link>
        </Button>
        {phase === "playing" || phase === "feedback" ? (
          <span className="rounded-full border border-line/70 bg-night-800/50 px-2.5 py-1 text-[11px] text-ink-400">
            {t("phishingAwareness.progress", {
              current: index + 1,
              total,
            })}
          </span>
        ) : (
          <Badge variant="outline">
            {t("phishingAwareness.intro.badge")}
          </Badge>
        )}
      </div>

      <PageHeader
        eyebrow={t(
          isEnterprise ? "header.enterpriseSpace" : "header.familySpace",
        )}
        title={t("phishingAwareness.title")}
        description={t(
          isEnterprise
            ? "phishingAwareness.subtitleEnterprise"
            : "phishingAwareness.subtitleFamily",
        )}
        icon={MailWarning}
        actions={
          <>
          {(phase === "playing" || phase === "feedback") && (
            <AskAiHint challenge={{ kind: "awareness", id: scenario.id, title: scenario.subject?.[language] ?? scenario.sender }} />
          )}
          {phase === "intro" && lastResult ? (
            <Badge variant="outline">
              {t("phishingAwareness.intro.lastScore", {
                score: lastResult.score,
              })}
            </Badge>
          ) : null}
          </>
        }
      />

      {phase === "intro" ? (
        <Card
          className={`relative overflow-hidden p-6 sm:p-8 ${
            isEnterprise ? "" : "cq-hero-card"
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-violette-500/10 blur-3xl"
          />
          <div className="relative grid items-center gap-7 lg:grid-cols-[1.35fr_0.65fr]">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {t("phishingAwareness.intro.title")}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-300 sm:text-base">
                {t("phishingAwareness.intro.body")}
              </p>

              <h3 className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-aqua-300">
                {t("phishingAwareness.intro.howTitle")}
              </h3>
              <ol className="mt-2 space-y-2">
                {[
                  t("phishingAwareness.intro.how1"),
                  t("phishingAwareness.intro.how2"),
                  t("phishingAwareness.intro.how3"),
                ].map((step, stepIndex) => (
                  <li
                    key={step}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-200"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-aqua-400/15 font-mono text-[10px] font-semibold text-aqua-300 ring-1 ring-inset ring-aqua-400/30">
                      {stepIndex + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>

              <div className="mt-5 space-y-2">
                <p className="flex items-start gap-2 rounded-xl border border-line/60 bg-night-800/50 p-3 text-xs leading-relaxed text-ink-400">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-mint-400"
                    aria-hidden="true"
                  />
                  {t("phishingAwareness.intro.fiction")}
                </p>
                <p className="flex items-start gap-2 rounded-xl border border-aqua-400/25 bg-aqua-400/[0.06] p-3 text-xs leading-relaxed text-ink-300">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-aqua-300"
                    aria-hidden="true"
                  />
                  {t("phishingAwareness.intro.separation")}
                </p>
              </div>

              <Button
                type="button"
                size="lg"
                className="mt-5"
                onClick={startAssessment}
              >
                <Play aria-hidden="true" />
                {t("phishingAwareness.start")}
              </Button>
            </div>

            <div className="mx-auto flex w-full max-w-xs flex-col items-center gap-4">
              <span className="grid h-28 w-28 place-items-center rounded-[2rem] bg-gradient-to-br from-violette-500/25 via-aqua-400/15 to-aqua-400/25 text-aqua-300 shadow-[0_30px_70px_-40px_color-mix(in_oklab,var(--color-aqua-400)_75%,transparent)] ring-1 ring-inset ring-aqua-400/25">
                <MailWarning className="h-12 w-12" aria-hidden="true" />
              </span>
              <div className="grid w-full gap-2">
                <div className="rounded-xl border border-line/60 bg-night-800/40 px-3 py-2.5 text-center">
                  <p className="text-lg font-semibold text-white">{total}</p>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-ink-500">
                    {t("phishingAwareness.intro.statScenarios")}
                  </p>
                </div>
                <div className="rounded-xl border border-line/60 bg-night-800/40 px-3 py-2.5 text-center">
                  <p className="text-lg font-semibold text-white">0–100%</p>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-ink-500">
                    {t("phishingAwareness.intro.statScale")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      {phase === "playing" || phase === "feedback" ? (
        <div className="space-y-4">
          <div
            role="progressbar"
            aria-label={t("phishingAwareness.progressLabel")}
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={index + 1}
            aria-valuetext={t("phishingAwareness.progress", {
              current: index + 1,
              total,
            })}
            className="h-2 overflow-hidden rounded-full bg-night-800/70 ring-1 ring-inset ring-line/60"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-violette-400 to-aqua-400 transition-[width] duration-300"
              style={{ width: `${((index + 1) / total) * 100}%` }}
            />
          </div>

          <ScenarioMessage scenario={scenario} />

          <Card className="p-5 sm:p-6">
            <h2
              id="awareness-question"
              ref={questionRef}
              tabIndex={-1}
              className="text-xl font-semibold leading-snug text-white outline-none"
            >
              {scenario.question[language]}
            </h2>
            <p className="mt-1 text-sm text-ink-400">
              {t("phishingAwareness.answerHint")}
            </p>

            <div
              role="group"
              aria-labelledby="awareness-question"
              className="mt-4 space-y-2.5"
            >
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
                    className={`focus-ring flex w-full items-start gap-3 rounded-2xl border p-4 text-left text-sm leading-relaxed transition-colors ${stateClass} ${
                      phase === "feedback" ? "cursor-default" : ""
                    }`}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/5 font-mono text-xs font-semibold text-ink-300 ring-1 ring-inset ring-line/70">
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    <span className="min-w-0 flex-1 text-ink-100">
                      {option.text[language]}
                    </span>
                    {phase === "feedback" && correctOption ? (
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-mint-400"
                        aria-hidden="true"
                      />
                    ) : null}
                    {phase === "feedback" && chosen && !correctOption ? (
                      <XCircle
                        className="mt-0.5 h-5 w-5 shrink-0 text-berry-400"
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
              className={`cq-pop p-5 sm:p-6 ${
                isCorrect ? "border-mint-400/35" : "border-amber-400/40"
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${
                    isCorrect
                      ? "bg-mint-400/10 text-mint-400 ring-mint-400/25"
                      : "bg-amber-400/10 text-amber-300 ring-amber-400/25"
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <XCircle className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0">
                  <h3
                    ref={feedbackRef}
                    tabIndex={-1}
                    className="text-lg font-semibold text-white outline-none"
                  >
                    {isCorrect
                      ? t("phishingAwareness.feedback.correctTitle")
                      : t("phishingAwareness.feedback.incorrectTitle")}
                  </h3>
                  <p className="mt-1 text-sm text-ink-300">
                    {t("phishingAwareness.feedback.yourChoice", {
                      answer: optionText(scenario, selected, language),
                    })}
                  </p>
                  {!isCorrect ? (
                    <p className="mt-1 text-sm font-medium text-mint-400">
                      {t("phishingAwareness.feedback.correctChoice", {
                        answer: optionText(
                          scenario,
                          scenario.correctOptionId,
                          language,
                        ),
                      })}
                    </p>
                  ) : null}
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-200">
                {scenario.explanation[language]}
              </p>

              <h4 className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                {t("phishingAwareness.feedback.indicatorsTitle")}
              </h4>
              <ul className="mt-2 space-y-1.5">
                {scenario.indicators[language].map((indicator) => (
                  <li
                    key={indicator}
                    className="flex items-start gap-2 text-sm leading-relaxed text-ink-300"
                  >
                    <Search
                      className="mt-0.5 h-4 w-4 shrink-0 text-aqua-300"
                      aria-hidden="true"
                    />
                    {indicator}
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-xl border border-aqua-400/25 bg-aqua-400/[0.06] p-3.5">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldCheck
                    className="h-4 w-4 text-aqua-300"
                    aria-hidden="true"
                  />
                  {t("phishingAwareness.feedback.recommendationTitle")}
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-ink-200">
                  {scenario.recommendation[language]}
                </p>
              </div>

              <Button
                type="button"
                className="mt-4"
                onClick={nextScenario}
              >
                {index + 1 < total
                  ? t("phishingAwareness.next")
                  : t("phishingAwareness.seeResults")}
                <ChevronRight aria-hidden="true" />
              </Button>
            </Card>
          ) : null}
        </div>
      ) : null}

      {phase === "results" ? (
        <Card className="cq-pop p-6 sm:p-8">
          <div className="grid items-center gap-7 lg:grid-cols-[auto_1fr]">
            <AwarenessScoreRing
              score={score}
              label={t("phishingAwareness.results.scoreLabel")}
            />
            <div>
              <p className="cq-eyebrow">
                {t("phishingAwareness.results.kicker")}
              </p>
              <h2
                ref={resultsRef}
                tabIndex={-1}
                className="mt-1 text-2xl font-semibold tracking-tight text-white outline-none sm:text-3xl"
              >
                {t("phishingAwareness.results.title")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">
                {t("phishingAwareness.results.subtitle", {
                  correct: correctCount,
                  total,
                })}
              </p>
              <p className="mt-2 rounded-lg border border-line/60 bg-night-800/50 px-3 py-2 font-mono text-xs text-ink-300">
                {t("phishingAwareness.results.formula", {
                  correct: correctCount,
                  total,
                  score,
                })}
              </p>
              <p className="mt-3 text-sm font-medium leading-relaxed text-ink-200">
                {t(`phishingAwareness.results.band.${band}`)}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            <p className="flex items-start gap-2 rounded-xl border border-aqua-400/25 bg-aqua-400/[0.06] p-3.5 text-xs leading-relaxed text-ink-300">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-aqua-300"
                aria-hidden="true"
              />
              {t("phishingAwareness.results.separation")}
            </p>
            <p className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5 text-xs leading-relaxed text-ink-300">
              <MailWarning
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              {t("phishingAwareness.results.notGuarantee")}
            </p>
          </div>

          <h3 className="mt-6 text-base font-semibold tracking-tight text-white">
            {t("phishingAwareness.results.reviewTitle")}
          </h3>
          <ul className="mt-3 space-y-2">
            {review.map((entry) => {
              const reviewed = PHISHING_AWARENESS_SCENARIOS.find(
                (item) => item.id === entry.scenarioId,
              );
              if (!reviewed) {
                return null;
              }
              return (
                <li
                  key={entry.scenarioId}
                  className="flex items-start gap-2.5 rounded-xl border border-line/60 bg-night-800/40 p-3"
                >
                  {entry.correct ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-mint-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-berry-400"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">
                      {t(
                        `phishingAwareness.category.${reviewed.category}` as const,
                      )}{" "}
                      ·{" "}
                      {entry.correct
                        ? t("phishingAwareness.results.correct")
                        : t("phishingAwareness.results.incorrect")}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-400">
                      {optionText(
                        reviewed,
                        reviewed.correctOptionId,
                        language,
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button type="button" onClick={startAssessment}>
              <RotateCcw aria-hidden="true" />
              {t("phishingAwareness.restart")}
            </Button>
            <Button asChild variant="outline">
              <Link to={backTo}>
                <ArrowLeft aria-hidden="true" />
                {backLabel}
              </Link>
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
