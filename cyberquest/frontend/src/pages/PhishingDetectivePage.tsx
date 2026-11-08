import { useEffect, useRef, useState } from "react";
import { AskAiHint } from "../ai/AiTutorProvider";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Mail,
  MessageSquare,
  MessagesSquare,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AchievementIcon } from "../components/family/AchievementIcon";
import { CyberBot } from "../components/family/CyberBot";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import {
  PHISHING_SCENARIOS,
  type PhishingAnswer,
  type PhishingFormat,
  type PhishingScenario,
} from "../data/phishingScenarios";
import { useMissionProgress } from "../contexts/MissionProgressContext";
import { useTranslation } from "../hooks/useTranslation";
import {
  evaluateAchievements,
  gameActivityKey,
  levelInfoForXp,
  PHISHING_GAME_XP,
  type AchievementState,
} from "../lib/progress";

type GamePhase = "intro" | "playing" | "feedback" | "results";

const GAME_ID = "phishing-detective";
const GAME_KEY = gameActivityKey(GAME_ID);

const FORMAT_ICONS: Record<PhishingFormat, LucideIcon> = {
  sms: MessageSquare,
  chat: MessagesSquare,
  email: Mail,
};

const FORMAT_LABEL_KEYS = {
  sms: "phishing.format.sms",
  chat: "phishing.format.chat",
  email: "phishing.format.email",
} as const;

function MessagePreview({ scenario }: { scenario: PhishingScenario }) {
  const { t, language } = useTranslation();
  const Icon = FORMAT_ICONS[scenario.format];
  const initial = scenario.sender.trim().charAt(0).toUpperCase();
  const bubbleClass =
    scenario.format === "sms"
      ? "rounded-2xl border border-aqua-400/25 bg-aqua-400/[0.06] px-4 py-3"
      : scenario.format === "chat"
        ? "rounded-2xl rounded-tl-sm border border-violette-400/25 bg-violette-400/[0.06] px-4 py-3"
        : "";

  return (
    <Card className="phishing-message overflow-hidden p-0">
      <div className="flex items-center gap-3 border-b border-line/60 bg-night-800/50 p-4">
        {scenario.format === "chat" ? (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violette-400/15 text-sm font-semibold text-violette-300 ring-1 ring-inset ring-violette-400/25">
            {initial}
          </span>
        ) : (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/70">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-ink-100">
              {scenario.sender}
            </p>
            <Badge variant="outline" className="text-[10px]">
              {t(FORMAT_LABEL_KEYS[scenario.format])}
            </Badge>
          </div>
          <p className="truncate font-mono text-[10px] text-ink-500">
            {scenario.senderDetail}
          </p>
        </div>
      </div>

      {scenario.subject ? (
        <div className="border-b border-line/60 bg-night-800/30 px-4 py-2.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-500">
            {t("phishing.subject")}
          </p>
          <p className="mt-0.5 text-sm font-medium text-ink-100">
            {scenario.subject[language]}
          </p>
        </div>
      ) : null}

      <div className="p-4">
        <div className={bubbleClass}>
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink-200">
            {scenario.content[language]}
          </p>
        </div>
      </div>
    </Card>
  );
}

export function PhishingDetectivePage() {
  const { t, language } = useTranslation();
  const {
    isCompleted,
    completeActivity,
    activities,
    xp,
    levelInfo,
    achievements,
  } = useMissionProgress();

  const [phase, setPhase] = useState<GamePhase>("intro");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<PhishingAnswer | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpAwarded, setXpAwarded] = useState(0);
  const [replayNoXp, setReplayNoXp] = useState(false);
  const [newAchievements, setNewAchievements] = useState<AchievementState[]>(
    [],
  );
  const [leveledUpTo, setLeveledUpTo] = useState<number | null>(null);

  const scenarioHeadingRef = useRef<HTMLHeadingElement>(null);
  const feedbackHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  const scenario = PHISHING_SCENARIOS[index];
  const total = PHISHING_SCENARIOS.length;
  const alreadyCompleted = isCompleted(GAME_KEY);

  useEffect(() => {
    if (phase === "playing") {
      scenarioHeadingRef.current?.focus();
    } else if (phase === "feedback") {
      feedbackHeadingRef.current?.focus();
    } else if (phase === "results") {
      resultsHeadingRef.current?.focus();
    }
  }, [phase, index]);

  function answerLabel(answer: PhishingAnswer): string {
    return answer === "safe"
      ? t("phishing.safe")
      : t("phishing.suspicious");
  }

  function startGame() {
    setPhase("playing");
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setXpAwarded(0);
    setReplayNoXp(false);
    setNewAchievements([]);
    setLeveledUpTo(null);
  }

  function choose(answer: PhishingAnswer) {
    if (phase !== "playing" || !scenario) {
      return;
    }
    setSelected(answer);
    if (answer === scenario.answer) {
      setCorrectCount((count) => count + 1);
    }
    setPhase("feedback");
  }

  function finishGame() {
    if (alreadyCompleted) {
      setReplayNoXp(true);
      setXpAwarded(0);
    } else {
      const nextActivities = {
        ...activities,
        [GAME_KEY]: {
          completedAt: new Date().toISOString(),
          xp: PHISHING_GAME_XP,
          kind: "game" as const,
          code: "PHISHING_DETECTIVE",
        },
      };
      const unlockedBefore = new Set(
        achievements.filter((item) => item.unlocked).map((item) => item.id),
      );
      const newlyUnlocked = evaluateAchievements(nextActivities).filter(
        (item) => item.unlocked && !unlockedBefore.has(item.id),
      );
      const nextLevel = levelInfoForXp(xp + PHISHING_GAME_XP).level;
      const awarded = completeActivity({
        key: GAME_KEY,
        xp: PHISHING_GAME_XP,
        kind: "game",
        code: "PHISHING_DETECTIVE",
      });
      if (awarded) {
        setXpAwarded(PHISHING_GAME_XP);
        setNewAchievements(newlyUnlocked);
        setLeveledUpTo(nextLevel > levelInfo.level ? nextLevel : null);
      }
    }
    setPhase("results");
  }

  function next() {
    if (index + 1 < total) {
      setIndex((current) => current + 1);
      setSelected(null);
      setPhase("playing");
    } else {
      finishGame();
    }
  }

  const isCorrect = selected === scenario?.answer;
  const accuracy = Math.round((correctCount / total) * 100);
  const resultsMessage =
    correctCount === total
      ? t("phishing.results.perfect")
      : accuracy >= 50
        ? t("phishing.results.good")
        : t("phishing.results.practice");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/academy">
            <ArrowLeft aria-hidden="true" />
            {t("phishing.backToAcademy")}
          </Link>
        </Button>
        {phase === "playing" || phase === "feedback" ? (
          <span className="rounded-full border border-line/70 bg-night-800/50 px-2.5 py-1 text-[11px] text-ink-400">
            {t("phishing.round", { current: index + 1, total })}
          </span>
        ) : (
          <Badge variant="outline">{t("academy.difficulty.beginner")}</Badge>
        )}
      </div>

      <PageHeader
        eyebrow={t("phishing.eyebrow")}
        title={t("phishing.title")}
        description={t("phishing.subtitle")}
        icon={Search}
        actions={
          <>
          {(phase === "playing" || phase === "feedback") && (
            <AskAiHint challenge={{ kind: "phishing", id: scenario.id, title: scenario.subject?.[language] ?? scenario.sender }} />
          )}
          {alreadyCompleted ? (
            <Badge variant="success">{t("academy.missionDone")}</Badge>
          ) : null}
          </>
        }
      />

      {phase === "intro" ? (
        <Card className="phishing-stage relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[rgba(167,139,250,0.35)] blur-3xl"
          />
          <div className="relative grid items-center gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {t("phishing.intro.title")}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-300 sm:text-base">
                {t("phishing.intro.body")}
              </p>

              <h3 className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-aqua-300">
                {t("phishing.intro.howTitle")}
              </h3>
              <ol className="mt-2 space-y-2">
                {[
                  t("phishing.intro.how.1"),
                  t("phishing.intro.how.2"),
                  t("phishing.intro.how.3"),
                ].map((step, stepIndex) => (
                  <li
                    key={step}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-200"
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-aqua-400/15 font-mono text-[10px] font-semibold text-aqua-300 ring-1 ring-inset ring-aqua-400/30">
                      {stepIndex + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>

              <p className="mt-5 flex items-start gap-2 rounded-xl border border-line/60 bg-night-800/50 p-3 text-xs leading-relaxed text-ink-400">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-mint-400"
                  aria-hidden="true"
                />
                {t("phishing.intro.fiction")}
              </p>

              {alreadyCompleted ? (
                <p className="mt-3 text-xs leading-relaxed text-amber-300">
                  {t("phishing.replayNote")}
                </p>
              ) : null}

              <Button
                type="button"
                size="lg"
                className="mt-5"
                onClick={startGame}
              >
                <Play aria-hidden="true" />
                {t("phishing.start")}
              </Button>
            </div>

            <div className="relative flex items-center justify-center">
              <CyberBot className="academy-float h-40 w-40 drop-shadow-2xl sm:h-52 sm:w-52" />
            </div>
          </div>
        </Card>
      ) : null}

      {phase === "playing" || phase === "feedback" ? (
        <div className="space-y-4">
          <div>
            <div
              role="progressbar"
              aria-label={t("phishing.progressLabel")}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={index + 1}
              aria-valuetext={t("phishing.round", {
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
            <p className="mt-1.5 text-xs text-ink-500">
              {t("phishing.round", { current: index + 1, total })}
            </p>
          </div>

          <h2
            ref={scenarioHeadingRef}
            tabIndex={-1}
            className="sr-only outline-none"
          >
            {t("phishing.round", { current: index + 1, total })}
          </h2>

          <MessagePreview scenario={scenario} />

          <p className="text-base font-semibold text-white sm:text-lg">
            {t("phishing.question")}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => choose("safe")}
              disabled={phase !== "playing"}
              aria-pressed={selected === "safe"}
              className={`phishing-choice focus-ring flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                phase === "feedback" && scenario.answer === "safe"
                  ? "border-mint-400/70 bg-mint-400/[0.08]"
                  : phase === "feedback" &&
                      selected === "safe" &&
                      scenario.answer !== "safe"
                    ? "border-berry-400/70 bg-berry-400/[0.08]"
                    : "border-line/70 bg-night-800/50 hover:border-aqua-400/50 hover:bg-aqua-400/[0.05]"
              } ${phase === "feedback" ? "cursor-default" : ""}`}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint-400/10 text-mint-400 ring-1 ring-inset ring-mint-400/25">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-base font-semibold text-white">
                  {t("phishing.safe")}
                </span>
                <span className="mt-0.5 block text-xs text-ink-400">
                  {t("phishing.safeHint")}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => choose("suspicious")}
              disabled={phase !== "playing"}
              aria-pressed={selected === "suspicious"}
              className={`phishing-choice focus-ring flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                phase === "feedback" && scenario.answer === "suspicious"
                  ? "border-mint-400/70 bg-mint-400/[0.08]"
                  : phase === "feedback" &&
                      selected === "suspicious" &&
                      scenario.answer !== "suspicious"
                    ? "border-berry-400/70 bg-berry-400/[0.08]"
                    : "border-line/70 bg-night-800/50 hover:border-amber-400/50 hover:bg-amber-400/[0.05]"
              } ${phase === "feedback" ? "cursor-default" : ""}`}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/10 text-amber-300 ring-1 ring-inset ring-amber-400/25">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-base font-semibold text-white">
                  {t("phishing.suspicious")}
                </span>
                <span className="mt-0.5 block text-xs text-ink-400">
                  {t("phishing.suspiciousHint")}
                </span>
              </span>
            </button>
          </div>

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
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${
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
                    ref={feedbackHeadingRef}
                    tabIndex={-1}
                    className="text-lg font-semibold text-white outline-none"
                  >
                    {isCorrect
                      ? t("phishing.feedback.correctTitle")
                      : t("phishing.feedback.incorrectTitle")}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-300">
                    {isCorrect
                      ? t("phishing.feedback.correctBody")
                      : t("phishing.feedback.incorrectBody", {
                          answer: answerLabel(scenario.answer),
                        })}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded-full border border-line/70 bg-night-800/60 px-2.5 py-1 text-ink-300">
                      {t("phishing.feedback.yourAnswer", {
                        answer: answerLabel(selected),
                      })}
                    </span>
                    {!isCorrect ? (
                      <span className="rounded-full border border-mint-400/30 bg-mint-400/10 px-2.5 py-1 text-mint-300">
                        {t("phishing.feedback.correctAnswer", {
                          answer: answerLabel(scenario.answer),
                        })}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-200">
                {scenario.explanation[language]}
              </p>

              <h4 className="mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                {t("phishing.feedback.cluesTitle")}
              </h4>
              <ul className="mt-2 space-y-1.5">
                {scenario.clues[language].map((clue) => (
                  <li
                    key={clue}
                    className="flex items-start gap-2 text-sm leading-relaxed text-ink-300"
                  >
                    <Search
                      className="mt-0.5 h-4 w-4 shrink-0 text-aqua-300"
                      aria-hidden="true"
                    />
                    {clue}
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-line/60 bg-night-800/40 p-3">
                <CyberBot className="h-10 w-10 shrink-0" />
                <p className="text-xs leading-relaxed text-ink-300">
                  {isCorrect
                    ? t("phishing.feedback.cyberBotCorrect")
                    : t("phishing.feedback.cyberBotIncorrect")}
                </p>
              </div>

              <Button type="button" className="mt-4" onClick={next}>
                {index + 1 < total
                  ? t("phishing.next")
                  : t("phishing.seeResults")}
                <ChevronRight aria-hidden="true" />
              </Button>
            </Card>
          ) : null}
        </div>
      ) : null}

      {phase === "results" ? (
        <div className="space-y-4">
          <Card className="phishing-stage @container relative overflow-hidden p-6 sm:p-8">
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2
                  ref={resultsHeadingRef}
                  tabIndex={-1}
                  className="text-2xl font-bold tracking-tight text-white outline-none sm:text-3xl"
                >
                  {t("phishing.results.title")}
                </h2>
                <p className="mt-1 text-sm text-ink-300">
                  {t("phishing.results.subtitle")}
                </p>
              </div>
              <CyberBot className="h-24 w-24 shrink-0 sm:h-28 sm:w-28" />
            </div>

            <div className="relative mt-5 grid gap-3 @2xl:grid-cols-3">
              <div className="min-w-0 rounded-2xl border border-line/60 bg-night-800/50 p-4">
                <p className="break-words text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
                  {t("phishing.results.correct")}
                </p>
                <p className="mt-1 break-words text-2xl font-semibold text-white">
                  {t("phishing.results.score", {
                    correct: correctCount,
                    total,
                  })}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl border border-line/60 bg-night-800/50 p-4">
                <p className="break-words text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
                  {t("phishing.results.accuracy")}
                </p>
                <p className="mt-1 break-words text-2xl font-semibold text-white">
                  {accuracy}%
                </p>
              </div>
              <div className="min-w-0 rounded-2xl border border-violette-400/30 bg-violette-400/[0.08] p-4">
                <p className="break-words text-[10px] font-semibold uppercase tracking-[0.14em] text-violette-300">
                  {t("academy.xpLabel")}
                </p>
                <p className="mt-1 break-words text-sm font-semibold text-white">
                  {xpAwarded > 0
                    ? t("phishing.results.xpEarned", { xp: xpAwarded })
                    : t("phishing.results.xpNone")}
                </p>
              </div>
            </div>

            <p className="relative mt-4 text-base font-semibold text-white">
              {resultsMessage}
            </p>

            {leveledUpTo ? (
              <div className="cq-pop relative mt-3 flex items-start gap-3 rounded-xl border border-violette-400/35 bg-violette-400/10 p-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violette-400/15 text-violette-300 ring-1 ring-inset ring-violette-400/30">
                  <Zap className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {t("mission.levelUpTitle")}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-300">
                    {t("mission.levelUpBody", { level: leveledUpTo })}
                  </p>
                </div>
              </div>
            ) : null}

            {newAchievements.length > 0 ? (
              <div className="cq-pop relative mt-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.08] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">
                  {t("mission.newAchievementsTitle")}
                </p>
                <ul className="mt-2 space-y-2">
                  {newAchievements.map((achievement) => (
                    <li
                      key={achievement.id}
                      className="flex items-center gap-2 text-sm font-medium text-ink-100"
                    >
                      <AchievementIcon
                        icon={achievement.icon}
                        className="h-4 w-4 text-amber-300"
                      />
                      {t(achievement.titleKey)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="relative mt-5 flex flex-wrap items-center gap-2">
              <Button type="button" size="lg" onClick={startGame}>
                <RotateCcw aria-hidden="true" />
                {t("phishing.playAgain")}
              </Button>
              <Link
                to="/academy"
                className="focus-ring inline-flex max-w-full items-center justify-center gap-2 rounded-xl border border-line/80 bg-night-850/70 px-5 py-2.5 text-center text-sm font-semibold text-ink-200 transition-colors hover:bg-white/5 hover:text-white"
              >
                <ArrowLeft
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span className="min-w-0">{t("phishing.backToAcademy")}</span>
              </Link>
            </div>

            {replayNoXp ? (
              <p className="relative mt-3 text-xs text-ink-500">
                {t("phishing.replayNote")}
              </p>
            ) : null}
          </Card>

          <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <Card className="p-5">
              <h3 className="flex items-center gap-2 text-base font-semibold text-white">
                <Sparkles
                  className="h-4 w-4 text-amber-300"
                  aria-hidden="true"
                />
                {t("phishing.results.summaryTitle")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">
                {t("phishing.results.summaryBody")}
              </p>
            </Card>
            <Card className="flex items-start gap-3 p-5">
              <CyberBot className="h-16 w-16 shrink-0" />
              <p className="min-w-0 break-words text-sm leading-relaxed text-ink-300">
                {t("phishing.cyberBotResults")}
              </p>
            </Card>
          </div>

          <p className="text-xs leading-relaxed text-ink-500">
            {t("phishing.results.xpNote")}
          </p>
        </div>
      ) : null}

      {phase === "playing" || phase === "feedback" ? (
        <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t("phishing.exitNote")}
        </p>
      ) : null}
    </div>
  );
}
