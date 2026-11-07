import {
  ArrowLeft,
  Castle,
  FlaskConical,
  LoaderCircle,
  Palmtree,
  Target,
  type LucideIcon,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { ScanStatusView } from "../components/dashboard/ScanStatusView";
import { CyberBot } from "../components/family/CyberBot";
import { MissionCard } from "../components/family/MissionCard";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useMissionProgress } from "../contexts/MissionProgressContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";
import { formatDateTime } from "../lib/format";
import {
  buildMissionsForScan,
  findLearningZone,
  missionsForZone,
  type LearningZoneMeta,
} from "../lib/missions";

const ZONE_ICONS: Record<LearningZoneMeta["visual"], LucideIcon> = {
  castle: Castle,
  lab: FlaskConical,
  island: Palmtree,
};

export function AcademyZonePage() {
  const { zoneId } = useParams<{ zoneId: string }>();
  const [searchParams] = useSearchParams();
  const requestedScanId = searchParams.get("scan_id");
  const { t, language } = useTranslation();
  const { isCompleted } = useMissionProgress();
  const { scan, isLoading, error, noScans, retry } =
    useSelectedScan(requestedScanId);

  const zone = findLearningZone(zoneId);

  const backLink = (
    <Button asChild variant="ghost" size="sm">
      <Link to="/academy">
        <ArrowLeft aria-hidden="true" />
        {t("zones.backToAcademy")}
      </Link>
    </Button>
  );

  if (!zone) {
    return (
      <div className="space-y-4">
        {backLink}
        <EmptyPanel
          icon={Target}
          title={t("zones.emptyTitle")}
          body={t("zones.emptyBody")}
        />
      </div>
    );
  }

  const ZoneIcon = ZONE_ICONS[zone.visual];
  const missions = scan ? buildMissionsForScan(scan, language, t) : [];
  const zoneMissions = missionsForZone(missions, zone.id);
  const completedCount = zoneMissions.filter((mission) =>
    isCompleted(mission.key),
  ).length;
  const scanLabel = scan
    ? scan.meta.scannedAt
      ? formatDateTime(scan.meta.scannedAt, language)
      : scan.scan_id
    : "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {backLink}
        <Button asChild variant="ghost" size="sm">
          <Link to="/dashboard">{t("zones.backToDashboard")}</Link>
        </Button>
      </div>

      <section
        className={`zone-hero zone-hero-${zone.visual} rounded-[2rem] border p-6 sm:p-8`}
      >
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="flex min-w-0 items-start gap-4">
            <span className="zone-icon zone-icon-hero">
              <ZoneIcon className="h-8 w-8" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="zone-soft text-[11px] font-semibold uppercase tracking-[0.2em]">
                {t("academy.eyebrow")}
              </p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {t(zone.titleKey)}
              </h2>
              <p className="mt-2 max-w-2xl text-base leading-relaxed zone-soft">
                {t(zone.subtitleKey)}
              </p>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {zone.topicKeys.map((topicKey) => (
                  <li key={topicKey}>
                    <span className="zone-chip">{t(topicKey)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="zone-chip zone-chip-strong">
              {t(
                zoneMissions.length === 1
                  ? "zones.missionCountOne"
                  : "zones.missionCountOther",
                { count: zoneMissions.length },
              )}
              {completedCount > 0
                ? ` · ${t("academy.missionDone")}: ${completedCount}`
                : ""}
            </span>
            <CyberBot className="hidden h-28 w-28 drop-shadow-2xl sm:block" />
          </div>
        </div>
      </section>

      {isLoading ? (
        <div
          role="status"
          className="flex items-center gap-2 text-sm text-ink-400"
        >
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t("zones.loading")}
        </div>
      ) : error ? (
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
      ) : noScans || !scan ? (
        <EmptyPanel
          icon={Target}
          title={t("academy.noScanTitle")}
          body={t("academy.noScanBody")}
        />
      ) : scan.status !== "completed" ? (
        <ScanStatusView scan={scan} mode="family" />
      ) : (
        <section className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-white">
              {t("zones.missionsTitle")}
            </h3>
            <p className="mt-1 text-sm text-ink-400">
              {t("zones.missionsBody", { scan: scanLabel })}
            </p>
          </div>

          {zoneMissions.length === 0 ? (
            <EmptyPanel
              icon={Target}
              title={t("zones.emptyTitle")}
              body={t("zones.emptyBody")}
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {zoneMissions.map((mission) => (
                <MissionCard
                  key={mission.key}
                  mission={mission}
                  completed={isCompleted(mission.key)}
                />
              ))}
            </div>
          )}

          <p className="rounded-xl border border-line/60 bg-night-800/40 p-3.5 text-xs leading-relaxed text-ink-400">
            {t("academy.zonesBody")}
          </p>
        </section>
      )}
    </div>
  );
}
