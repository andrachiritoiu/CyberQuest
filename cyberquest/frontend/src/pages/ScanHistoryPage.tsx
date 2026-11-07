import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, GitCompareArrows, History } from "lucide-react";
import { DemoDataBanner } from "../components/common/DemoDataBanner";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { StatusBadge, type BadgeTone } from "../components/common/StatusBadge";
import { ScanComparison } from "../components/history/ScanComparison";
import { ScoreEvolutionChart } from "../components/history/ScoreEvolutionChart";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { usePreferences } from "../contexts/PreferencesContext";
import { useScanHistory } from "../hooks/useScanHistory";
import { useTranslation } from "../hooks/useTranslation";
import { formatDateTime } from "../lib/format";
import { getScanStatusLabel, getSecurityStatusLabel } from "../lib/labels";
import type { ScanHistoryEntry, ScanResult } from "../types";

const HEAD_CLASS =
  "px-4 py-3.5 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500";

function scanStatusTone(status: string): BadgeTone {
  switch (status.toLowerCase()) {
    case "running":
      return "info";
    case "completed":
      return "success";
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}

function scanTimestamp(entry: ScanHistoryEntry): number {
  const value = Date.parse(
    entry.scan?.meta.scannedAt ?? entry.summary.scannedAt ?? "",
  );
  return Number.isNaN(value) ? 0 : value;
}

export function ScanHistoryPage() {
  const { mode } = usePreferences();
  const { t, language } = useTranslation();
  const { entries, isLoading, error, retry } = useScanHistory();
  const [beforeId, setBeforeId] = useState<string | null>(null);
  const [afterId, setAfterId] = useState<string | null>(null);

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => scanTimestamp(b) - scanTimestamp(a)),
    [entries],
  );

  const completedScans = useMemo(
    () =>
      sortedEntries
        .map((entry) => entry.scan)
        .filter(
          (scan): scan is ScanResult =>
            scan !== null && scan.status === "completed",
        ),
    [sortedEntries],
  );

  const completedKey = completedScans
    .map((scan) => scan.scan_id)
    .join("|");

  useEffect(() => {
    const ids = completedScans.map((scan) => scan.scan_id);
    if (ids.length === 0) {
      setBeforeId(null);
      setAfterId(null);
      return;
    }
    setAfterId((current) =>
      current && ids.includes(current) ? current : (ids[0] ?? null),
    );
    setBeforeId((current) =>
      current && ids.includes(current) ? current : (ids[1] ?? null),
    );
  }, [completedKey]);

  function compareFrom(entry: ScanHistoryEntry) {
    const scan = entry.scan;
    if (!scan || scan.status !== "completed") {
      return;
    }
    const chronological = [...completedScans].sort(
      (a, b) => Date.parse(a.meta.scannedAt) - Date.parse(b.meta.scannedAt),
    );
    const index = chronological.findIndex(
      (item) => item.scan_id === scan.scan_id,
    );
    if (index < 0 || chronological.length < 2) {
      return;
    }

    const before =
      index < chronological.length - 1
        ? chronological[index]
        : chronological[index - 1];
    const after =
      index < chronological.length - 1
        ? chronological[index + 1]
        : chronological[index];

    if (!before || !after || before.scan_id === after.scan_id) {
      return;
    }

    setBeforeId(before.scan_id);
    setAfterId(after.scan_id);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? "auto"
      : "smooth";
    document
      .getElementById("compare")
      ?.scrollIntoView({ behavior, block: "start" });
  }

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={retry} />;
  }

  const eyebrow = t(
    mode === "family" ? "header.familySpace" : "header.enterpriseSpace",
  );
  const completedCount = completedScans.length;

  if (sortedEntries.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={eyebrow}
          title={t("nav.history")}
          description={t("history.subtitle")}
          icon={History}
        />
        <EmptyPanel
          icon={History}
          title={t("history.emptyTitle")}
          body={t("history.emptyBody")}
        />
      </div>
    );
  }

  const anyMock = sortedEntries.some((entry) => entry.scan?.isMock);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={t("nav.history")}
        description={t("history.subtitle")}
        icon={History}
        actions={
          <>
            <Badge variant="outline">
              {t("history.totalCount", { count: sortedEntries.length })}
            </Badge>
            <Badge variant="outline">
              {t("history.completedCount", { count: completedCount })}
            </Badge>
          </>
        }
      />

      {anyMock ? <DemoDataBanner /> : null}

      <ScoreEvolutionChart scans={completedScans} mode={mode} />

      <section id="compare" className="scroll-mt-24">
        <ScanComparison
          scans={completedScans}
          beforeId={beforeId}
          afterId={afterId}
          onBeforeChange={setBeforeId}
          onAfterChange={setAfterId}
          mode={mode}
        />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {t("history.allScans")}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("history.allScansSubtitle")}
          </p>
        </div>

        {mode === "enterprise" ? (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <caption className="sr-only">{t("nav.history")}</caption>
                <thead className="border-b border-line/70 bg-night-800/60">
                  <tr>
                    <th scope="col" className={HEAD_CLASS}>
                      {t("history.table.date")}
                    </th>
                    <th scope="col" className={HEAD_CLASS}>
                      {t("history.table.network")}
                    </th>
                    <th scope="col" className={HEAD_CLASS}>
                      {t("history.table.score")}
                    </th>
                    <th scope="col" className={HEAD_CLASS}>
                      {t("history.table.status")}
                    </th>
                    <th scope="col" className={HEAD_CLASS}>
                      {t("history.table.findings")}
                    </th>
                    <th scope="col" className={HEAD_CLASS}>
                      {t("history.table.scanId")}
                    </th>
                    <th scope="col" className={HEAD_CLASS}>
                      {t("history.table.actions")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/50">
                  {sortedEntries.map((entry) => {
                    const scan = entry.scan;
                    const score =
                      typeof scan?.score?.value === "number"
                        ? scan.score.value
                        : null;
                    const findings =
                      scan && scan.status === "completed"
                        ? scan.findingSummary.total
                        : null;
                    const status = scan?.status ?? entry.summary.status;
                    const timestamp =
                      scan?.meta.scannedAt ?? entry.summary.scannedAt;
                    const canCompare =
                      scan !== null &&
                      scan.status === "completed" &&
                      completedCount >= 2;
                    return (
                      <tr
                        key={entry.summary.scan_id}
                        className="transition-colors hover:bg-white/[0.03]"
                      >
                        <td className="px-4 py-4 text-xs text-ink-300">
                          {timestamp
                            ? formatDateTime(timestamp, language)
                            : t("common.notProvided")}
                        </td>
                        <td className="px-4 py-4 text-ink-200">
                          {scan?.network.name ?? t("common.notProvided")}
                        </td>
                        <td className="px-4 py-4 font-mono text-xs text-ink-100">
                          {score !== null ? `${score}/100` : "—"}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge
                            tone={scanStatusTone(status)}
                            label={getScanStatusLabel(status, language)}
                          />
                        </td>
                        <td className="px-4 py-4 text-xs text-ink-300">
                          {findings !== null
                            ? findings
                            : t("history.scoreUnavailable")}
                        </td>
                        <td className="px-4 py-4 font-mono text-[11px] text-ink-400">
                          {entry.summary.scan_id}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            <Button asChild variant="ghost" size="sm">
                              <Link
                                to={`/scan/${encodeURIComponent(entry.summary.scan_id)}`}
                              >
                                {t("history.viewDetails")}
                                <ChevronRight aria-hidden="true" />
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={!canCompare}
                              onClick={() => compareFrom(entry)}
                            >
                              <GitCompareArrows aria-hidden="true" />
                              {t("history.compareAction")}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <div className="relative space-y-4 border-l border-line/70 pl-5">
            {sortedEntries.map((entry) => {
              const scan = entry.scan;
              const status = scan?.status ?? entry.summary.status;
              const score =
                typeof scan?.score?.value === "number"
                  ? scan.score.value
                  : null;
              const timestamp =
                scan?.meta.scannedAt ?? entry.summary.scannedAt;
              const scoreStatus = scan?.score?.status ?? null;
              const securityLabel = scoreStatus
                ? getSecurityStatusLabel(scoreStatus, language)
                : null;
              const friendlySummary =
                status !== "completed"
                  ? t("history.notCompleted")
                  : scoreStatus === "secure"
                    ? t("risk.secureFamily")
                    : scoreStatus === "attention"
                      ? t("risk.attentionFamily")
                      : scoreStatus === "critical"
                        ? t("risk.criticalFamily")
                        : t("history.scoreUnavailable");
              const canCompare =
                scan !== null &&
                scan.status === "completed" &&
                completedCount >= 2;
              const dotClass =
                status === "completed"
                  ? scoreStatus === "critical"
                    ? "bg-berry-400"
                    : scoreStatus === "attention"
                      ? "bg-amber-400"
                      : "bg-mint-400"
                  : status === "failed"
                    ? "bg-berry-400"
                    : "bg-aqua-400";
              return (
                <div key={entry.summary.scan_id} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[1.62rem] top-6 h-3 w-3 rounded-full ring-4 ring-night-950 ${dotClass}`}
                  />
                  <Card className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {scan?.network.name ?? t("common.notProvided")}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-500">
                          {timestamp
                            ? formatDateTime(timestamp, language)
                            : t("common.notProvided")}
                        </p>
                      </div>
                      <StatusBadge
                        tone={scanStatusTone(status)}
                        label={getScanStatusLabel(status, language)}
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-6">
                      <div>
                        <p className="text-3xl font-semibold tracking-tight text-white">
                          {score !== null ? score : "—"}
                          <span className="text-sm text-ink-500"> / 100</span>
                        </p>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-ink-500">
                          {t("score.kicker")}
                        </p>
                      </div>
                      <div className="min-w-0">
                        {securityLabel ? (
                          <p className="text-sm font-medium text-ink-200">
                            {securityLabel}
                          </p>
                        ) : null}
                        <p className="mt-1 text-sm leading-relaxed text-ink-400">
                          {friendlySummary}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          {t("history.table.findings")}:{" "}
                          {scan?.status === "completed"
                            ? scan.findingSummary.total
                            : "—"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button asChild variant="secondary" size="sm">
                        <Link
                          to={`/scan/${encodeURIComponent(entry.summary.scan_id)}`}
                        >
                          {t("history.viewDetails")}
                          <ChevronRight aria-hidden="true" />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!canCompare}
                        onClick={() => compareFrom(entry)}
                      >
                        <GitCompareArrows aria-hidden="true" />
                        {t("history.compareAction")}
                      </Button>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
