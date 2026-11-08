import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Lock,
  MailWarning,
  Play,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AchievementIcon } from "../components/family/AchievementIcon";
import { CyberBot } from "../components/family/CyberBot";
import { ZoneCard } from "../components/family/ZoneCard";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { ACADEMY_GAMES, isAcademyGamePlayable } from "../config/academy";
import { useMissionProgress } from "../contexts/MissionProgressContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";
import { formatDateTime } from "../lib/format";
import {
  buildMissionsForScan,
  LEARNING_ZONES,
  missionHref,
  missionsForZone,
  zoneHref,
} from "../lib/missions";

export function KidsAcademyPage() {
  const { t, language } = useTranslation();
  const {
    xp,
    completedCount,
    levelInfo,
    achievements,
    activities,
    isCompleted,
  } = useMissionProgress();
  const { scan } = useSelectedScan(null);
  const missions = scan ? buildMissionsForScan(scan, language, t) : [];

  const nextMission =
    missions.find((mission) => !isCompleted(mission.key)) ?? null;
  const continueHref =
    nextMission && scan
      ? missionHref(scan.scan_id, nextMission.finding)
      : "#zones";

  const completedTimes = Object.values(activities)
    .map((activity) => Date.parse(activity.completedAt))
    .filter((time) => Number.isFinite(time));
  const lastCompletedAt =
    completedTimes.length > 0 ? Math.max(...completedTimes) : null;

  return (
    <div className="space-y-6">
      <section className="academy-hero relative overflow-hidden rounded-[2rem] border border-[rgba(255,255,255,0.16)] p-6 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-[rgba(251,191,36,0.22)] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-[rgba(34,211,238,0.2)] blur-3xl"
        />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] academy-soft">
              {t("academy.eyebrow")}
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t("academy.welcomeTitle")}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed academy-soft">
              {t("academy.welcomeGreeting")}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <Button
                asChild
                size="lg"
                className="bg-[#ffffff] text-[#5b21b6] shadow-lg shadow-[rgba(24,10,60,0.35)] hover:bg-[#f4ecff]"
              >
                <Link to={continueHref}>
                  <Play aria-hidden="true" />
                  {nextMission
                    ? t("academy.continueLearning")
                    : t("academy.chooseMission")}
                </Link>
              </Button>
              <Link
                to="/dashboard"
                className="academy-hero-link focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {t("academy.backToFamily")}
              </Link>
            </div>

            <div className="mt-6 max-w-md rounded-2xl academy-glass border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-white">
                <span>
                  {t("academy.levelLabel", { level: levelInfo.level })}
                </span>
                <span>{t("academy.xpTotal", { xp })}</span>
              </div>
              <div
                role="progressbar"
                aria-label={t("academy.progressLabel")}
                aria-valuemin={0}
                aria-valuemax={levelInfo.required}
                aria-valuenow={levelInfo.current}
                aria-valuetext={t("academy.progressToNext", {
                  current: levelInfo.current,
                  required: levelInfo.required,
                  next: levelInfo.nextLevel,
                })}
                className="mt-2 h-2.5 overflow-hidden rounded-full academy-track"
              >
                <div
                  className="academy-xp-fill h-full rounded-full transition-[width] duration-500"
                  style={{ width: `${levelInfo.percent}%` }}
                />
              </div>
              <p className="mt-2 text-xs leading-relaxed academy-soft">
                {t("academy.progressToNext", {
                  current: levelInfo.current,
                  required: levelInfo.required,
                  next: levelInfo.nextLevel,
                })}
              </p>
              <p className="mt-1 text-xs leading-relaxed academy-soft">
                {t("academy.levelRule")}
              </p>
            </div>
          </div>

          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute h-48 w-48 rounded-full bg-[rgba(255,255,255,0.12)] blur-2xl sm:h-60 sm:w-60"
            />
            <CyberBot className="academy-float relative h-56 w-56 drop-shadow-2xl sm:h-64 sm:w-64" />
          </div>
        </div>
      </section>

      <Card className="flex items-start gap-4 p-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-violette-400/15 text-violette-300 ring-1 ring-inset ring-violette-400/25">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="cq-eyebrow">{t("academy.tipLabel")}</p>
          <p className="mt-1 text-sm font-medium leading-relaxed text-ink-200">
            {t("academy.tip")}
          </p>
        </div>
      </Card>

      <section id="zones" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("academy.zonesTitle")}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("academy.zonesSubtitle")}
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {LEARNING_ZONES.map((zone) => {
            const zoneMissions = missionsForZone(missions, zone.id);
            return (
              <ZoneCard
                key={zone.id}
                zone={zone}
                href={zoneHref(zone.id, scan?.scan_id)}
                missionCount={zoneMissions.length}
                completedCount={
                  zoneMissions.filter((mission) =>
                    isCompleted(mission.key),
                  ).length
                }
              />
            );
          })}
        </div>
        <p className="rounded-xl border border-line/60 bg-night-800/40 p-3.5 text-xs leading-relaxed text-ink-400">
          {scan ? t("academy.zonesBody") : t("academy.noScanBody")}
        </p>
      </section>

      <section id="mini-games" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("academy.gamesTitle")}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("academy.gamesSubtitle")}
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {ACADEMY_GAMES.map((game) => {
            const Icon = game.icon;
            const playable = isAcademyGamePlayable(game);
            const gameKey = `game:${game.id}`;
            const gameCompleted = isCompleted(gameKey);
            return (
              <Card
                key={game.id}
                interactive
                className="relative overflow-hidden"
              >
                <Link
                  to={`/academy/games/${game.id}`}
                  className="focus-ring group flex h-full flex-col rounded-2xl p-5"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${game.accentClass}`}
                  />
                  <span
                    className={`grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-inset ${game.iconClass}`}
                  >
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight text-white">
                    {t(game.titleKey)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-400">
                    {t(game.descriptionKey)}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {playable ? (
                      gameCompleted ? (
                        <Badge variant="success" className="text-[10px]">
                          <CheckCircle2
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                          {t("academy.missionDone")}
                        </Badge>
                      ) : (
                        <Badge variant="default" className="text-[10px]">
                          {t("academy.playGame")}
                        </Badge>
                      )
                    ) : (
                      <Badge variant="outline" className="text-[10px]">
                        {t("academy.comingSoon")}
                      </Badge>
                    )}
                    {game.difficultyKey ? (
                      <Badge variant="outline" className="text-[10px]">
                        {t(game.difficultyKey)}
                      </Badge>
                    ) : null}
                    {typeof game.xpReward === "number" ? (
                      <Badge variant="violet" className="text-[10px]">
                        {t("academy.xpReward", { xp: game.xpReward })}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="mt-auto flex items-center justify-end gap-2 pt-5">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-violette-300 transition-colors group-hover:text-aqua-300">
                      {playable
                        ? gameCompleted
                          ? t("academy.continueGame")
                          : t("academy.playGame")
                        : t("academy.preview")}
                      <ChevronRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              </Card>
            );
          })}
        </div>

        <Card className="relative overflow-hidden border-aqua-400/25 bg-gradient-to-br from-aqua-400/[0.08] via-night-800/40 to-violette-500/[0.08]">
          <Link
            to="/phishing-awareness"
            className="focus-ring group flex flex-wrap items-center gap-4 rounded-2xl p-5"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-aqua-400/15 text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
              <MailWarning className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold tracking-tight text-white">
                {t("academy.awarenessTitle")}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-400">
                {t("academy.awarenessDescription")}
              </p>
            </div>
            <Badge variant="outline" className="text-[10px]">
              {t("academy.awarenessBadge")}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-aqua-300">
              {t("academy.awarenessCta")}
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </Card>

        <p className="rounded-xl border border-line/60 bg-night-800/40 p-3.5 text-xs leading-relaxed text-ink-400">
          {t("academy.gamesNote")}
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">
                {t("academy.achievementsTitle")}
              </h2>
              <p className="mt-1 text-sm text-ink-400">
                {t("academy.achievementsSubtitle")}
              </p>
            </div>
            <span className="rounded-full border border-line/70 bg-night-800/50 px-2.5 py-1 text-[11px] text-ink-400">
              {t("academy.achievementProgress", {
                current: achievements.filter((item) => item.unlocked).length,
                target: achievements.length,
              })}
            </span>
          </div>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {achievements.map((achievement) => (
              <li
                key={achievement.id}
                className={`rounded-2xl border p-3.5 ${
                  achievement.unlocked
                    ? "border-amber-400/35 bg-amber-400/[0.07]"
                    : "border-line/60 bg-night-800/40"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${
                      achievement.unlocked
                        ? "bg-amber-400/15 text-amber-300 ring-amber-400/30"
                        : "bg-white/5 text-ink-400 ring-line/70"
                    }`}
                  >
                    <AchievementIcon
                      icon={achievement.icon}
                      className="h-5 w-5"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-snug text-ink-100">
                      {t(achievement.titleKey)}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
                      {t(achievement.descriptionKey)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold">
                      {achievement.unlocked ? (
                        <>
                          <CheckCircle2
                            className="h-3 w-3 text-mint-400"
                            aria-hidden="true"
                          />
                          <span className="text-mint-400">
                            {t("academy.achievementUnlocked")}
                          </span>
                        </>
                      ) : (
                        <>
                          <Lock
                            className="h-3 w-3 text-ink-500"
                            aria-hidden="true"
                          />
                          <span className="text-ink-500">
                            {t("academy.achievementLocked")} ·{" "}
                            {t("academy.achievementProgress", {
                              current: achievement.current,
                              target: achievement.target,
                            })}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col p-5 sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("academy.progressTitle")}
          </h2>
          <div className="mt-4 rounded-2xl border border-line/60 bg-night-800/40 p-4">
            <p className="text-sm font-medium text-ink-200">
              {t(
                completedCount === 1
                  ? "academy.activitiesCompletedOne"
                  : "academy.activitiesCompletedOther",
                { count: completedCount },
              )}
            </p>
            {lastCompletedAt !== null ? (
              <p className="mt-1 text-xs text-ink-500">
                {t("academy.lastCompleted", {
                  time: formatDateTime(
                    new Date(lastCompletedAt).toISOString(),
                    language,
                  ),
                })}
              </p>
            ) : (
              <p className="mt-1 text-xs text-ink-500">
                {t("academy.noCompletedYet")}
              </p>
            )}
            <p className="mt-3 text-xl font-semibold tracking-tight text-white">
              {t("academy.xpTotal", { xp })}
            </p>
            <p className="mt-1 text-xs text-ink-500">
              {t("academy.levelLabel", { level: levelInfo.level })}
            </p>
          </div>

          <div className="mt-auto space-y-2 pt-4 text-[11px] leading-relaxed text-ink-500">
            <p className="flex items-start gap-1.5">
              <BookOpen
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              {t("academy.localProgressNote")}
            </p>
            <p>{t("academy.noPersonalData")}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
