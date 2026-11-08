import { useEffect, useRef, useState } from "react";
import { AskAiHint } from "../ai/AiTutorProvider";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AchievementIcon } from "../components/family/AchievementIcon";
import { CyberBot } from "../components/family/CyberBot";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import {
  PASSWORD_CHALLENGES,
  type PasswordChallenge,
} from "../data/passwordChallenges";
import { useMissionProgress } from "../contexts/MissionProgressContext";
import { useTranslation } from "../hooks/useTranslation";
import {
  evaluateAchievements,
  gameActivityKey,
  levelInfoForXp,
  PASSWORD_GAME_XP,
  type AchievementState,
} from "../lib/progress";

type GamePhase = "intro" | "playing" | "feedback" | "results";

const GAME_ID = "password-hero";
const GAME_KEY = gameActivityKey(GAME_ID);
const OPTION_LETTERS = ["A", "B", "C", "D"];

export function PasswordHeroPage() {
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
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpAwarded, setXpAwarded] = useState(0);
  const [replayNoXp, setReplayNoXp] = useState(false);
  const [newAchievements, setNewAchievements] = useState<AchievementState[]>(
    [],
  );
  const [leveledUpTo, setLeveledUpTo] = useState<number | null>(null);

  const challengeHeadingRef = useRef<HTMLHeadingElement>(null);
  const feedbackHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  const challenge: PasswordChallenge = PASSWORD_CHALLENGES[index];
  const total = PASSWORD_CHALLENGES.length;
  const alreadyCompleted = isCompleted(GAME_KEY);

  useEffect(() => {
    if (phase === "playing") {
      challengeHeadingRef.current?.focus();
    } else if (phase === "feedback") {
      feedbackHeadingRef.current?.focus();
    } else if (phase === "results") {
      resultsHeadingRef.current?.focus();
    }
  }, [phase, index]);

  function optionText(challengeItem: PasswordChallenge, optionId: string) {
    return (
      challengeItem.options.find((option) => option.id === optionId)?.text[
        language
      ] ?? ""
    );
  }

  function startGame() {
    setPhase("playing");
    setIndex(0);
    setSelectedOptionId(null);
    setCorrectCount(0);
    setXpAwarded(0);
    setReplayNoXp(false);
    setNewAchievements([]);
    setLeveledUpTo(null);
  }

  function choose(optionId: string) {
    if (phase !== "playing" || !challenge) {
      return;
    }
    setSelectedOptionId(optionId);
    if (optionId === challenge.correctOptionId) {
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
          xp: PASSWORD_GAME_XP,
          kind: "game" as const,
          code: "PASSWORD_HERO",
        },
      };
      const unlockedBefore = new Set(
        achievements.filter((item) => item.unlocked).map((item) => item.id),
      );
      const newlyUnlocked = evaluateAchievements(nextActivities).filter(
        (item) => item.unlocked && !unlockedBefore.has(item.id),
      );
      const nextLevel = levelInfoForXp(xp + PASSWORD_GAME_XP).level;
      const awarded = completeActivity({
        key: GAME_KEY,
        xp: PASSWORD_GAME_XP,
        kind: "game",
        code: "PASSWORD_HERO",
      });
      if (awarded) {
        setXpAwarded(PASSWORD_GAME_XP);
        setNewAchievements(newlyUnlocked);
        setLeveledUpTo(nextLevel > levelInfo.level ? nextLevel : null);
      }
    }
    setPhase("results");
  }

  function next() {
    if (index + 1 < total) {
      setIndex((current) => current + 1);
      setSelectedOptionId(null);
      setPhase("playing");
    } else {
      finishGame();
    }
  }

  const isCorrect = selectedOptionId === challenge?.correctOptionId;
  const accuracy = Math.round((correctCount / total) * 100);
  const resultsMessage =
    correctCount === total
      ? t("password.results.perfect")
      : accuracy >= 50
        ? t("password.results.good")
        : t("password.results.practice");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to="/academy">
            <ArrowLeft aria-hidden="true" />
            {t("password.backToAcademy")}
          </Link>
        </Button>
        {phase === "playing" || phase === "feedback" ? (
          <span className="rounded-full border border-line/70 bg-night-800/50 px-2.5 py-1 text-[11px] text-ink-400">
            {t("password.challenge", { current: index + 1, total })}
          </span>
        ) : (
          <Badge variant="outline">{t("academy.difficulty.beginner")}</Badge>
        )}
      </div>

      <PageHeader
        eyebrow={t("password.eyebrow")}
        title={t("password.title")}
        description={t("password.subtitle")}
        icon={KeyRound}
        actions={
          <>
          {(phase === "playing" || phase === "feedback") && (
            <AskAiHint challenge={{ kind: "password", id: challenge.id, title: challenge.topic[language] }} />
          )}
          {alreadyCompleted ? (
            <Badge variant="success">{t("academy.missionDone")}</Badge>
          ) : null}
          </>
        }
      />

      {phase === "intro" ? (
        <Card className="password-stage relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[rgba(167,139,250,0.35)] blur-3xl"
          />
          <div className="relative grid items-center gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {t("password.intro.title")}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-300 sm:text-base">
                {t("password.intro.body")}
              </p>

              <h3 className="mt-5 text-sm font-semibold uppercase tracking-[0.14em] text-aqua-300">
                {t("password.intro.howTitle")}
              </h3>
              <ol className="mt-2 space-y-2">
                {[
                  t("password.intro.how.1"),
                  t("password.intro.how.2"),
                  t("password.intro.how.3"),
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
                <Lock
                  className="mt-0.5 h-4 w-4 shrink-0 text-mint-400"
                  aria-hidden="true"
                />
                {t("password.intro.demoNote")}
              </p>

              {alreadyCompleted ? (
                <p className="mt-3 text-xs leading-relaxed text-amber-300">
                  {t("password.replayNote")}
                </p>
              ) : null}

              <Button
                type="button"
                size="lg"
                className="mt-5"
                onClick={startGame}
              >
                <Play aria-hidden="true" />
                {t("password.start")}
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
              aria-label={t("password.progressLabel")}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={index + 1}
              aria-valuetext={t("password.challenge", {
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
              {t("password.challenge", { current: index + 1, total })}
            </p>
          </div>

          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="violet">{challenge.topic[language]}</Badge>
              <span className="text-[11px] text-ink-500">
                {t("password.topicLabel")}
              </span>
            </div>
            <h2
              ref={challengeHeadingRef}
              tabIndex={-1}
              className="mt-3 text-xl font-semibold tracking-tight text-white outline-none sm:text-2xl"
            >
              {challenge.question[language]}
            </h2>

            <div
              role="group"
              aria-label={challenge.question[language]}
              className="mt-4 space-y-2.5"
            >
              {challenge.options.map((option, optionIndex) => {
                const isCorrectOption =
                  option.id === challenge.correctOptionId;
                const isSelected = option.id === selectedOptionId;
                const stateClass =
                  phase === "feedback" && isCorrectOption
                    ? "border-mint-400/70 bg-mint-400/[0.08]"
                    : phase === "feedback" && isSelected
                      ? "border-berry-400/70 bg-berry-400/[0.08]"
                      : "border-line/70 bg-night-800/50 hover:border-aqua-400/50 hover:bg-aqua-400/[0.05]";
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => choose(option.id)}
                    disabled={phase !== "playing"}
                    aria-pressed={isSelected}
                    className={`password-choice focus-ring flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-all ${stateClass} ${
                      phase === "feedback" ? "cursor-default" : ""
                    }`}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/5 font-mono text-sm font-semibold text-ink-300 ring-1 ring-inset ring-line/70">
                      {OPTION_LETTERS[optionIndex] ?? optionIndex + 1}
                    </span>
                    <span
                      className={`min-w-0 break-words text-sm leading-relaxed text-ink-100 ${
                        option.mono ? "font-mono" : ""
                      }`}
                    >
                      {option.text[language]}
                    </span>
                    {phase === "feedback" && isCorrectOption ? (
                      <CheckCircle2
                        className="ml-auto h-5 w-5 shrink-0 text-mint-400"
                        aria-hidden="true"
                      />
                    ) : null}
                    {phase === "feedback" &&
                    isSelected &&
                    !isCorrectOption ? (
                      <XCircle
                        className="ml-auto h-5 w-5 shrink-0 text-berry-400"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </Card>

          {phase === "feedback" && selectedOptionId ? (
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
                      ? t("password.feedback.correctTitle")
                      : t("password.feedback.incorrectTitle")}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-300">
                    {isCorrect
                      ? t("password.feedback.correctBody")
                      : t("password.feedback.incorrectBody")}
                  </p>
                  <p className="mt-2 text-[11px] text-ink-400">
                    {t("password.feedback.yourChoice", {
                      choice: optionText(challenge, selectedOptionId),
                    })}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-mint-400/30 bg-mint-400/[0.07] p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mint-400">
                  {t("password.feedback.strongest")}
                </p>
                <p className="mt-1 break-words font-mono text-sm font-semibold text-ink-100">
                  {optionText(challenge, challenge.correctOptionId)}
                </p>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-200">
                {challenge.explanation[language]}
              </p>

              <div className="mt-4 flex items-start gap-2 rounded-xl border border-line/60 bg-night-800/40 p-3">
                <CyberBot className="h-10 w-10 shrink-0" />
                <p className="text-xs leading-relaxed text-ink-300">
                  {isCorrect
                    ? t("password.feedback.cyberBotCorrect")
                    : t("password.feedback.cyberBotIncorrect")}
                </p>
              </div>

              <Button type="button" className="mt-4" onClick={next}>
                {index + 1 < total
                  ? t("password.next")
                  : t("password.seeResults")}
                <ChevronRight aria-hidden="true" />
              </Button>
            </Card>
          ) : null}
        </div>
      ) : null}

      {phase === "results" ? (
        <div className="space-y-4">
          <Card className="password-stage @container relative overflow-hidden p-6 sm:p-8">
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2
                  ref={resultsHeadingRef}
                  tabIndex={-1}
                  className="text-2xl font-bold tracking-tight text-white outline-none sm:text-3xl"
                >
                  {t("password.results.title")}
                </h2>
                <p className="mt-1 text-sm text-ink-300">
                  {t("password.results.subtitle")}
                </p>
              </div>
              <CyberBot className="h-24 w-24 shrink-0 sm:h-28 sm:w-28" />
            </div>

            <div className="relative mt-5 grid gap-3 @2xl:grid-cols-3">
              <div className="min-w-0 rounded-2xl border border-line/60 bg-night-800/50 p-4">
                <p className="break-words text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
                  {t("password.results.correct")}
                </p>
                <p className="mt-1 break-words text-2xl font-semibold text-white">
                  {t("password.results.score", {
                    correct: correctCount,
                    total,
                  })}
                </p>
              </div>
              <div className="min-w-0 rounded-2xl border border-line/60 bg-night-800/50 p-4">
                <p className="break-words text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
                  {t("password.results.accuracy")}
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
                    ? t("password.results.xpEarned", { xp: xpAwarded })
                    : t("password.results.xpNone")}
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
                {t("password.playAgain")}
              </Button>
              <Link
                to="/academy"
                className="focus-ring inline-flex max-w-full items-center justify-center gap-2 rounded-xl border border-line/80 bg-night-850/70 px-5 py-2.5 text-center text-sm font-semibold text-ink-200 transition-colors hover:bg-white/5 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0">{t("password.backToAcademy")}</span>
              </Link>
            </div>

            {replayNoXp ? (
              <p className="relative mt-3 text-xs text-ink-500">
                {t("password.replayNote")}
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
                {t("password.results.summaryTitle")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">
                {t("password.results.summaryBody")}
              </p>
            </Card>
            <Card className="flex items-start gap-3 p-5">
              <CyberBot className="h-16 w-16 shrink-0" />
              <p className="min-w-0 break-words text-sm leading-relaxed text-ink-300">
                {t("password.cyberBotResults")}
              </p>
            </Card>
          </div>

          <p className="text-xs leading-relaxed text-ink-500">
            {t("password.results.xpNote")}
          </p>
        </div>
      ) : null}

      {phase === "playing" || phase === "feedback" ? (
        <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t("password.exitNote")}
        </p>
      ) : null}
    </div>
  );
}
