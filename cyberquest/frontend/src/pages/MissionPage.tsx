import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Gamepad2,
  LoaderCircle,
  MapPin,
  Play,
  Target,
  Zap,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { DeviceIcon } from "../components/common/DeviceIcon";
import { AchievementIcon } from "../components/family/AchievementIcon";
import { CyberBot } from "../components/family/CyberBot";
import { PageHeader } from "../components/common/PageHeader";
import { AskAiHint } from "../ai/AiTutorProvider";
import {
  severityTone,
  StatusBadge,
} from "../components/common/StatusBadge";
import { ScanStatusView } from "../components/dashboard/ScanStatusView";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useMissionProgress } from "../contexts/MissionProgressContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";
import { formatDateTime } from "../lib/format";
import { getSeverityLabel } from "../lib/labels";
import {
  buildMissionsForScan,
  findLearningZone,
  findMissionByKey,
  zoneHref,
} from "../lib/missions";
import {
  evaluateAchievements,
  levelInfoForXp,
  type AchievementState,
} from "../lib/progress";

export function MissionPage() {
  const [searchParams] = useSearchParams();
  const requestedScanId = searchParams.get("scan_id");
  const missionKey = searchParams.get("finding");
  const { t, language } = useTranslation();
  const {
    isCompleted,
    completeActivity,
    activities,
    xp,
    levelInfo,
    achievements,
  } = useMissionProgress();
  const { scan, isLoading, error, noScans, retry } =
    useSelectedScan(requestedScanId);

  const mission = useMemo(
    () =>
      scan
        ? findMissionByKey(
            buildMissionsForScan(scan, language, t),
            missionKey,
          )
        : null,
    [scan, language, missionKey, t],
  );

  const [started, setStarted] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<boolean[]>([]);
  const [justCompleted, setJustCompleted] = useState(false);
  const [newAchievements, setNewAchievements] = useState<AchievementState[]>(
    [],
  );
  const [leveledUpTo, setLeveledUpTo] = useState<number | null>(null);
  const stepsHeadingRef = useRef<HTMLHeadingElement>(null);
  const completedHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setStarted(false);
    setJustCompleted(false);
    setNewAchievements([]);
    setLeveledUpTo(null);
    setCheckedSteps(mission ? mission.steps.map(() => false) : []);
  }, [mission?.key, language, mission]);

  useEffect(() => {
    if (started) {
      stepsHeadingRef.current?.focus();
    }
  }, [started]);

  useEffect(() => {
    if (justCompleted) {
      completedHeadingRef.current?.focus();
    }
  }, [justCompleted]);

  const completedNow = mission ? isCompleted(mission.key) : false;
  const doneCount = checkedSteps.filter(Boolean).length;
  const totalSteps = mission?.steps.length ?? 0;
  const allChecked = totalSteps > 0 && doneCount === totalSteps;
  const zone = mission?.zoneId ? findLearningZone(mission.zoneId) : undefined;

  const backLinks = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Button asChild variant="ghost" size="sm">
        <Link
          to={
            mission?.zoneId
              ? zoneHref(mission.zoneId, scan?.scan_id ?? null)
              : "/academy"
          }
        >
          <ArrowLeft aria-hidden="true" />
          {mission?.zoneId ? t("mission.backToZone") : t("zones.backToAcademy")}
        </Link>
      </Button>
      <Button asChild variant="ghost" size="sm">
        <Link to="/dashboard">{t("mission.backToDashboard")}</Link>
      </Button>
    </div>
  );

  if (isLoading) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 text-sm text-ink-400"
      >
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        {t("zones.loading")}
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        {backLinks}
        <Card role="alert" className="p-6">
          <h2 className="text-base font-semibold text-white">
            {t("zones.errorTitle")}
          </h2>
          <p className="mt-1.5 text-sm text-ink-400">
            {t("zones.errorBody")}
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={retry}
          >
            {t("zones.retry")}
          </Button>
        </Card>
      </div>
    );
  }

  if (noScans || !scan) {
    return (
      <div className="space-y-4">
        {backLinks}
        <EmptyPanel
          icon={Target}
          title={t("academy.noScanTitle")}
          body={t("academy.noScanBody")}
        />
      </div>
    );
  }

  if (scan.status !== "completed") {
    return (
      <div className="space-y-4">
        {backLinks}
        <ScanStatusView scan={scan} mode="family" />
        <p className="text-sm text-ink-400">{t("mission.incompleteScan")}</p>
      </div>
    );
  }

  if (!mission) {
    return (
      <div className="space-y-4">
        {backLinks}
        <EmptyPanel
          icon={Target}
          title={t("mission.notFoundTitle")}
          body={t("mission.notFoundBody")}
        />
      </div>
    );
  }

  function handleComplete() {
    if (!mission || !allChecked) {
      return;
    }
    const completedAt = new Date().toISOString();
    const nextActivities = {
      ...activities,
      [mission.key]: {
        completedAt,
        xp: mission.xp,
        kind: "mission" as const,
        code: mission.finding.code,
        zoneId: mission.zoneId,
      },
    };
    const unlockedBefore = new Set(
      achievements.filter((item) => item.unlocked).map((item) => item.id),
    );
    const newlyUnlocked = evaluateAchievements(nextActivities).filter(
      (item) => item.unlocked && !unlockedBefore.has(item.id),
    );
    const nextLevel = levelInfoForXp(xp + mission.xp).level;

    const newlyCompleted = completeActivity({
      key: mission.key,
      xp: mission.xp,
      kind: "mission",
      code: mission.finding.code,
      zoneId: mission.zoneId,
    });
    if (newlyCompleted) {
      setNewAchievements(newlyUnlocked);
      setLeveledUpTo(nextLevel > levelInfo.level ? nextLevel : null);
      setJustCompleted(true);
    }
  }

  const progressPercent =
    totalSteps > 0 ? Math.round((doneCount / totalSteps) * 100) : 0;

  return (
    <div className="space-y-5">
      {backLinks}

      <PageHeader
        eyebrow={t("mission.eyebrow")}
        title={mission.title || t("mission.titleFallback")}
        description={mission.device?.name ?? t("mission.cardNoDevice")}
        icon={Gamepad2}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AskAiHint challenge={{ kind: "mission", id: mission.finding.code, title: mission.title,
              scope: (scan.scan_id + "|" + mission.key).replace(/[^A-Za-z0-9_.:|/=-]/g, "_").slice(0, 180) }} />
            <Badge variant="violet">{t("mission.learningOnly")}</Badge>
            {completedNow ? (
              <StatusBadge
                tone="success"
                label={t("mission.completedBadge")}
              />
            ) : (
              <Badge variant="outline">{t("mission.notStartedBadge")}</Badge>
            )}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.85fr)]">
        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="cq-eyebrow">{t("mission.findingTitle")}</p>
              {mission.finding.code ? (
                <Badge variant="outline" className="font-mono text-[10px]">
                  {mission.finding.code}
                </Badge>
              ) : null}
            </div>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-white">
              {mission.title || t("mission.titleFallback")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-300">
              {mission.explanation || t("findings.detailsUnavailable")}
            </p>
          </Card>

          <Card className="border-aqua-400/25 p-5 sm:p-6">
            <p className="cq-eyebrow">
              {t("mission.recommendationTitle")}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-200">
              {mission.recommendation ?? t("mission.noRecommendation")}
            </p>
          </Card>

          {completedNow ? (
            <Card
              role="status"
              className="border-mint-400/30 p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-mint-400/10 text-mint-400 ring-1 ring-inset ring-mint-400/25">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2
                    ref={completedHeadingRef}
                    tabIndex={-1}
                    className="text-lg font-semibold text-white outline-none"
                  >
                    {t("mission.completedTitle")}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-300">
                    {t("mission.completedBody")}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-mint-400">
                    {mission.xp > 0
                      ? justCompleted
                        ? t("mission.xpEarned", { xp: mission.xp })
                        : t("mission.xpAlready")
                      : t("mission.practiceNoXp")}
                  </p>
                  <p className="mt-2 text-xs text-ink-500">
                    {t("mission.scoreNote")}
                  </p>
                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-ink-200">
                    <span aria-hidden="true" className="mt-0.5 text-aqua-300">
                      CyberBot:
                    </span>
                    {t("mission.cyberBotPraise")}
                  </p>
                </div>
                <CyberBot className="hidden h-24 w-24 shrink-0 sm:block" />
              </div>

              {leveledUpTo ? (
                <div
                  role="status"
                  className="cq-pop mt-4 flex items-start gap-3 rounded-xl border border-violette-400/35 bg-violette-400/10 p-3.5"
                >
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
                <div className="cq-pop mt-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.08] p-3.5">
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

              <ol className="mt-4 space-y-2">
                {mission.steps.map((step, index) => (
                  <li
                    key={`${mission.key}-done-${index}`}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-300"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-mint-400"
                      aria-hidden="true"
                    />
                    {step}
                  </li>
                ))}
              </ol>
            </Card>
          ) : !started ? (
            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-white">
                {t("mission.startTitle")}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-400">
                {t("mission.startBody")}
              </p>
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-line/60 bg-night-800/40 p-3">
                <CyberBot className="h-12 w-12 shrink-0" />
                <p className="text-sm leading-relaxed text-ink-200">
                  {t("mission.cyberBotIntro")}
                </p>
              </div>
              <Button
                type="button"
                size="lg"
                className="mt-4"
                onClick={() => setStarted(true)}
              >
                <Play aria-hidden="true" />
                {t("mission.start")}
              </Button>
            </Card>
          ) : (
            <Card className="p-5 sm:p-6">
              <h2
                ref={stepsHeadingRef}
                tabIndex={-1}
                className="text-lg font-semibold tracking-tight text-white outline-none"
              >
                {t("mission.stepsTitle")}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-500">
                {mission.stepsFromBackend
                  ? t("mission.stepsBackendNote")
                  : t("mission.stepsFallbackNote")}
              </p>

              <fieldset className="mt-4">
                <legend className="sr-only">{t("mission.stepsAria")}</legend>
                <ul className="space-y-2">
                  {mission.steps.map((step, index) => (
                    <li key={`${mission.key}-step-${index}`}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line/60 bg-night-800/40 p-3 transition-colors hover:bg-night-700/40">
                        <input
                          type="checkbox"
                          checked={checkedSteps[index] ?? false}
                          onChange={(event) => {
                            const next = [...checkedSteps];
                            next[index] = event.target.checked;
                            setCheckedSteps(next);
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-line bg-night-900 accent-aqua-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400/70"
                        />
                        <span className="text-sm leading-relaxed text-ink-200">
                          {step}
                          <span className="sr-only">
                            {" "}
                            {t("mission.stepCheckbox")}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>

              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-400">
                  <span>{t("mission.stepsTitle")}</span>
                  <span>{progressPercent}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label={t("mission.completionProgress")}
                  aria-valuemin={0}
                  aria-valuemax={totalSteps}
                  aria-valuenow={doneCount}
                  aria-valuetext={t("mission.stepProgress", {
                    done: doneCount,
                    total: totalSteps,
                  })}
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-night-800/70 ring-1 ring-inset ring-line/60"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-aqua-400 to-violette-400 transition-[width] duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-2 text-xs text-ink-400"
                >
                  {t("mission.stepProgress", {
                    done: doneCount,
                    total: totalSteps,
                  })}
                </p>
              </div>

              <Button
                type="button"
                size="lg"
                className="mt-4"
                onClick={handleComplete}
                disabled={!allChecked}
              >
                <CheckCircle2 aria-hidden="true" />
                {t("mission.complete")}
              </Button>
            </Card>
          )}
        </div>

        <Card className="h-fit p-5">
          <h2 className="text-base font-semibold text-white">
            {t("mission.eyebrow")}
          </h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                {t("mission.severity")}
              </dt>
              <dd className="mt-1">
                <StatusBadge
                  tone={severityTone(mission.severity)}
                  label={getSeverityLabel(
                    mission.severity,
                    language,
                    "family",
                  )}
                />
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                {t("mission.device")}
              </dt>
              <dd className="mt-1 flex items-start gap-2">
                {mission.device ? (
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/5 text-ink-300 ring-1 ring-inset ring-line/70">
                    <DeviceIcon
                      category={mission.device.category}
                      className="h-3.5 w-3.5"
                    />
                  </span>
                ) : null}
                <span className="min-w-0">
                  <span className="block text-ink-100">
                    {mission.device?.name ?? t("mission.cardNoDevice")}
                  </span>
                  {mission.device?.hostname ? (
                    <span className="flex items-center gap-1 truncate font-mono text-[10px] text-ink-500">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      {mission.device.hostname}
                    </span>
                  ) : null}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                {t("mission.zone")}
              </dt>
              <dd className="mt-1">
                {mission.zoneId ? (
                  <Badge
                    variant="violet"
                    className="h-auto whitespace-normal py-1 text-left"
                  >
                    {zone ? t(zone.titleKey) : t("mission.genericZone")}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="h-auto whitespace-normal py-1 text-left"
                  >
                    {t("mission.genericZone")}
                  </Badge>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                {t("mission.scan")}
              </dt>
              <dd className="mt-1 break-words font-mono text-[11px] text-ink-300">
                {scan.scan_id}
                {scan.meta.scannedAt ? (
                  <span className="mt-0.5 block font-sans text-[10px] text-ink-500">
                    {formatDateTime(scan.meta.scannedAt, language)}
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                {t("academy.xpLabel")}
              </dt>
              <dd className="mt-1 text-sm text-ink-200">
                {mission.xp > 0
                  ? t("mission.cardXp", { xp: mission.xp })
                  : t("mission.practiceNoXp")}
              </dd>
            </div>
          </dl>

          <p className="mt-4 rounded-xl border border-line/60 bg-night-800/40 p-3 text-[11px] leading-relaxed text-ink-400">
            {t("mission.learningNote")}
          </p>
        </Card>
      </div>
    </div>
  );
}
