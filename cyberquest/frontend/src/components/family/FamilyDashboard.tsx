import {
  Accessibility,
  ArrowRight,
  Bell,
  CheckCircle2,
  Gamepad2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useMissionProgress } from "../../contexts/MissionProgressContext";
import { useNotifications } from "../../contexts/NotificationsContext";
import { useTranslation } from "../../hooks/useTranslation";
import { formatDateTime } from "../../lib/format";
import {
  getSecurityStatusLabel,
  getSeverityLabel,
  isKnownSeverity,
  severityRank,
} from "../../lib/labels";
import {
  buildMissionsForScan,
  LEARNING_ZONES,
  missionHref,
  missionKeyFor,
  missionsForZone,
  type LearningZoneId,
} from "../../lib/missions";
import { selectFirstAction } from "../../lib/priority";
import type { Device, ScanResult, SecurityFinding } from "../../types";
import { DemoDataBanner } from "../common/DemoDataBanner";
import { DeviceIcon } from "../common/DeviceIcon";
import { PageHeader } from "../common/PageHeader";
import {
  severityTone,
  statusTone,
  StatusBadge,
} from "../common/StatusBadge";
import { NotificationItemContent } from "../notifications/NotificationItemContent";
import { ScanStatusView } from "../dashboard/ScanStatusView";
import { ScoreRing } from "../dashboard/ScoreRing";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { MissionCard } from "./MissionCard";
import { ZoneCard } from "./ZoneCard";

interface FamilyDashboardProps {
  scan: ScanResult;
  onRefresh?: () => void;
}

interface AttentionGroup {
  device: Device;
  findings: SecurityFinding[];
  topFinding: SecurityFinding;
  points: number;
}

function isAttentionFinding(finding: SecurityFinding): boolean {
  if (typeof finding.points === "number" && finding.points > 0) {
    return true;
  }
  return isKnownSeverity(finding.severity) && finding.severity !== "info";
}

export function FamilyDashboard({ scan, onRefresh }: FamilyDashboardProps) {
  const { t, language } = useTranslation();
  const { notifications, isRead } = useNotifications();
  const { xp, completedCount, isCompleted } = useMissionProgress();

  const completed = scan.status === "completed";
  const scoreValue =
    completed && typeof scan.score?.value === "number"
      ? scan.score.value
      : null;
  const status = completed ? (scan.score?.status ?? null) : null;
  const statusLabel = status
    ? getSecurityStatusLabel(status, language)
    : null;

  const devicesById = new Map(scan.devices.map((device) => [device.id, device]));
  const attentionGroups: AttentionGroup[] = [];
  if (completed) {
    const groups = new Map<string, AttentionGroup>();
    for (const finding of scan.findings) {
      if (!finding.deviceId || !isAttentionFinding(finding)) {
        continue;
      }
      const device = devicesById.get(finding.deviceId);
      if (!device) {
        continue;
      }
      const existing = groups.get(device.id);
      if (!existing) {
        groups.set(device.id, {
          device,
          findings: [finding],
          topFinding: finding,
          points: finding.points ?? 0,
        });
      } else {
        existing.findings.push(finding);
        existing.points += finding.points ?? 0;
        if (
          severityRank(finding.severity) <
          severityRank(existing.topFinding.severity)
        ) {
          existing.topFinding = finding;
        }
      }
    }
    attentionGroups.push(
      ...[...groups.values()].sort(
        (a, b) =>
          severityRank(a.topFinding.severity) -
            severityRank(b.topFinding.severity) || b.points - a.points,
      ),
    );
  }

  const missions = buildMissionsForScan(scan, language, t);
  const sortedMissions = [...missions].sort(
    (a, b) => Number(isCompleted(a.key)) - Number(isCompleted(b.key)),
  );
  const firstAction = completed
    ? selectFirstAction(scan, language, "family")
    : null;
  const firstMission = firstAction
    ? (missions.find(
        (mission) =>
          mission.key === missionKeyFor(firstAction.finding),
      ) ?? null)
    : null;

  const zoneMissionCounts = new Map<LearningZoneId, number>();
  const zoneCompletedCounts = new Map<LearningZoneId, number>();
  for (const zone of LEARNING_ZONES) {
    const zoneMissions = missionsForZone(missions, zone.id);
    zoneMissionCounts.set(zone.id, zoneMissions.length);
    zoneCompletedCounts.set(
      zone.id,
      zoneMissions.filter((mission) => isCompleted(mission.key)).length,
    );
  }

  const hasRiskClassification = scan.devices.some(
    (device) => device.risk !== null && device.risk !== undefined,
  );
  const attentionDeviceCount = scan.devices.filter(
    (device) => device.risk === "attention" || device.risk === "high_risk",
  ).length;

  const importantNotifications = notifications.slice(0, 3);
  const scanTime = scan.meta.scannedAt
    ? formatDateTime(scan.meta.scannedAt, language)
    : t("common.notProvided");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("family.dashboard.eyebrow")}
        title={t("family.dashboard.title")}
        description={t("family.dashboard.subtitle")}
        icon={ShieldCheck}
        meta={
          <span className="text-[11px] text-ink-500">
            {t("family.dashboard.scanInfo", { time: scanTime })}
          </span>
        }
        actions={
          onRefresh ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
            >
              <RefreshCw aria-hidden="true" />
              {t("family.dashboard.refresh")}
            </Button>
          ) : null
        }
      />

      {scan.isMock ? <DemoDataBanner /> : null}

      {!completed ? (
        <ScanStatusView scan={scan} mode="family" />
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <Card className="cq-hero-card relative overflow-hidden p-6 sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-16 -top-20 h-52 w-52 rounded-full bg-aqua-400/10 blur-3xl"
              />
              <div className="relative flex flex-wrap items-center justify-center gap-6">
                <ScoreRing score={scoreValue} status={status} />
                <div className="min-w-[280px] flex-1 text-center sm:text-left">
                  <p className="cq-eyebrow">
                    {t("family.dashboard.scoreKicker")}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">
                    {t("family.dashboard.safeQuestion")}
                  </h2>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    {statusLabel ? (
                      <StatusBadge
                        tone={statusTone(status ?? "")}
                        label={statusLabel}
                      />
                    ) : (
                      <StatusBadge
                        tone="neutral"
                        label={t("score.statusUnavailable")}
                      />
                    )}
                  </div>
                  <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-300">
                    {t("family.dashboard.scoreBody")}
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                    <Badge variant="outline">
                      {t("devices.countLabel", {
                        count: scan.deviceSummary.total,
                      })}
                    </Badge>
                    <Badge variant="outline">
                      {t("findings.subtitle", {
                        count: scan.findingSummary.total,
                      })}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="flex flex-col p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-400/10 text-amber-300 ring-1 ring-inset ring-amber-400/20">
                  <Target className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-lg font-semibold tracking-tight text-white">
                  {t("family.dashboard.deviceQuestion")}
                </h2>
              </div>

              {attentionGroups.length === 0 ? (
                <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-line/80 bg-night-800/30 px-4 py-8 text-center">
                  <CheckCircle2
                    className="h-8 w-8 text-mint-400"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-sm font-medium text-ink-200">
                    {t("family.dashboard.attentionEmpty")}
                  </p>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {attentionGroups.slice(0, 3).map((group) => (
                    <li
                      key={group.device.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-line/60 bg-night-800/40 p-3"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/5 text-ink-300 ring-1 ring-inset ring-line/70">
                        <DeviceIcon
                          category={group.device.category}
                          className="h-4 w-4"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-100">
                          {group.device.name}
                        </p>
                        <p className="text-[11px] text-ink-500">
                          {t(
                            group.findings.length === 1
                              ? "family.dashboard.findingCountOne"
                              : "family.dashboard.findingCountOther",
                            { count: group.findings.length },
                          )}
                        </p>
                      </div>
                      <StatusBadge
                        tone={severityTone(group.topFinding.severity)}
                        label={getSeverityLabel(
                          group.topFinding.severity,
                          language,
                          "family",
                        )}
                      />
                      <Button asChild variant="ghost" size="sm">
                        <Link
                          to={`/devices/${encodeURIComponent(
                            group.device.id,
                          )}?scan_id=${encodeURIComponent(scan.scan_id)}`}
                        >
                          {t("family.dashboard.viewDevice")}
                          <ArrowRight aria-hidden="true" />
                        </Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <Card className="relative overflow-hidden border-aqua-400/25 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="cq-eyebrow">
                    {t("family.dashboard.actionQuestion")}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
                    {t("family.dashboard.nextStepTitle")}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-300">
                    {firstAction?.recommendation ??
                      t("family.dashboard.nextStepEmpty")}
                  </p>
                </div>
              </div>
              {firstMission ? (
                <Button asChild variant="secondary" size="lg">
                  <Link to={missionHref(scan.scan_id, firstMission.finding)}>
                    <Gamepad2 aria-hidden="true" />
                    {t("family.dashboard.startMission")}
                  </Link>
                </Button>
              ) : null}
            </div>
          </Card>

          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-white">
                  {t("family.dashboard.missionsTitle")}
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-ink-400">
                  {t("family.dashboard.missionsBody")}
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to="/academy">
                  {t("family.dashboard.viewAllMissions")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
            {sortedMissions.length === 0 ? (
              <Card className="flex items-start gap-3 p-5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-mint-400"
                  aria-hidden="true"
                />
                <p className="text-sm leading-relaxed text-ink-300">
                  {t("family.dashboard.missionsEmpty")}
                </p>
              </Card>
            ) : (
              <div className="grid gap-3 lg:grid-cols-3">
                {sortedMissions.slice(0, 3).map((mission) => (
                  <MissionCard
                    key={mission.key}
                    mission={mission}
                    completed={isCompleted(mission.key)}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-white">
                  {t("family.dashboard.zonesTitle")}
                </h2>
                <p className="mt-1 text-sm text-ink-400">
                  {t("family.dashboard.zonesBody")}
                </p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/academy">
                  {t("family.dashboard.viewZones")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {LEARNING_ZONES.map((zone) => (
                <ZoneCard
                  key={zone.id}
                  zone={zone}
                  href={`/academy/zones/${zone.id}?scan_id=${encodeURIComponent(
                    scan.scan_id,
                  )}`}
                  missionCount={zoneMissionCounts.get(zone.id) ?? 0}
                  completedCount={zoneCompletedCounts.get(zone.id) ?? 0}
                />
              ))}
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-white">
                {t("family.dashboard.devicesTitle")}
              </h2>
              <p className="mt-1 text-sm text-ink-400">
                {t("family.dashboard.devicesBody", {
                  count: scan.deviceSummary.total,
                })}
              </p>
              <p className="mt-1 text-xs text-ink-500">
                {hasRiskClassification
                  ? t("family.dashboard.devicesRisk", {
                      count: attentionDeviceCount,
                    })
                  : t("family.dashboard.devicesRiskUnavailable")}
              </p>

              {scan.devices.length > 0 ? (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {scan.devices.slice(0, 6).map((device) => (
                    <li
                      key={device.id}
                      className="flex items-center gap-2.5 rounded-xl border border-line/60 bg-night-800/40 p-2.5"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-ink-300 ring-1 ring-inset ring-line/70">
                        <DeviceIcon
                          category={device.category}
                          className="h-4 w-4"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-ink-100">
                          {device.name}
                        </p>
                        <p className="truncate text-[10px] text-ink-500">
                          {device.hostname || t("common.notProvided")}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}

              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link
                  to={`/devices?scan_id=${encodeURIComponent(scan.scan_id)}`}
                >
                  {t("nav.devices")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </Card>

            <Card className="flex flex-col p-5 sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-white">
                {t("family.dashboard.progressTitle")}
              </h2>
              <p className="mt-1 text-sm text-ink-400">
                {t("family.dashboard.progressBody")}
              </p>
              <div className="mt-4 rounded-2xl border border-violette-400/25 bg-violette-400/[0.06] p-4">
                <p className="text-2xl font-semibold tracking-tight text-white">
                  {t("family.dashboard.xpTotal", { xp })}
                </p>
                <p className="mt-1 text-xs text-ink-400">
                  {t(
                    completedCount === 1
                      ? "family.dashboard.completedCountOne"
                      : "family.dashboard.completedCountOther",
                    { count: completedCount },
                  )}
                </p>
              </div>
              <p className="mt-auto pt-4 text-[11px] leading-relaxed text-ink-500">
                {t("family.dashboard.progressNote")}
              </p>
            </Card>
          </section>

          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
                  <Bell className="h-4 w-4 text-ink-400" aria-hidden="true" />
                  {t("family.dashboard.alertsTitle")}
                </h2>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/notifications">
                    {t("family.dashboard.viewAlerts")}
                  </Link>
                </Button>
              </div>
              {importantNotifications.length === 0 ? (
                <p className="mt-4 text-sm text-ink-400">
                  {t("family.dashboard.alertsEmpty")}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {importantNotifications.map((notification) => (
                    <li
                      key={notification.id}
                      className="rounded-xl border border-line/60 bg-night-800/40 p-3"
                    >
                      <NotificationItemContent
                        notification={notification}
                        mode="family"
                        unread={!isRead(notification.id)}
                        compact
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <Card className="flex items-start gap-3 p-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violette-400/10 text-violette-300 ring-1 ring-inset ring-violette-400/20">
                  <Gamepad2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-white">
                    {t("family.dashboard.academyTitle")}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-ink-400">
                    {t("family.dashboard.academyBody")}
                  </p>
                  <Link
                    to="/academy"
                    className="focus-ring mt-2 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-aqua-300 hover:underline"
                  >
                    {t("family.dashboard.academyOpen")}
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </Card>
              <Card className="flex items-start gap-3 p-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
                  <Accessibility className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-white">
                    {t("family.dashboard.seniorTitle")}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-ink-400">
                    {t("family.dashboard.seniorBody")}
                  </p>
                  <Link
                    to="/senior"
                    className="focus-ring mt-2 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-aqua-300 hover:underline"
                  >
                    {t("family.dashboard.seniorOpen")}
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </Card>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
