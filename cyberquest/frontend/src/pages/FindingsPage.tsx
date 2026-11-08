import { useEffect, useMemo, useState } from "react";
import { SearchX, ShieldAlert, ShieldQuestion } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { StatusBadge, scanStatusTone } from "../components/common/StatusBadge";
import { ScanStatusView } from "../components/dashboard/ScanStatusView";
import { FindingsFilterBar } from "../components/findings/FindingsFilterBar";
import { FindingsTable } from "../components/findings/FindingsTable";
import { ReportDownloadButton } from "../components/report/ReportDownloadButton";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";
import {
  distinctCodes,
  distinctSeverities,
  EMPTY_FINDING_FILTERS,
  filterFindings,
  sortFindings,
  type FindingFilters,
  type FindingSortKey,
  type SortDirection,
} from "../lib/findings";
import { formatDateTime } from "../lib/format";
import { getScanStatusLabel } from "../lib/labels";
import { fetchScanSummaries, sortScanSummaries } from "../services/scanService";
import type { ScanSummary } from "../types";

export function FindingsPage() {
  const { mode } = usePreferences();
  const { t, language } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedScanId = searchParams.get("scan_id");
  const { scan, isLoading, error, noScans, retry } =
    useSelectedScan(requestedScanId);

  const [summaries, setSummaries] = useState<ScanSummary[]>([]);
  const [filters, setFilters] = useState<FindingFilters>(EMPTY_FINDING_FILTERS);
  const [sortKey, setSortKey] = useState<FindingSortKey>("severity");
  const [sortDirection, setSortDirection] =
    useState<SortDirection>("asc");

  useEffect(() => {
    let cancelled = false;
    fetchScanSummaries()
      .then((items) => {
        if (!cancelled) {
          setSummaries(sortScanSummaries(items));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSummaries([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const devicesById = useMemo(
    () => new Map((scan?.devices ?? []).map((device) => [device.id, device])),
    [scan],
  );

  const severities = useMemo(
    () => distinctSeverities(scan?.findings ?? []),
    [scan],
  );

  const codes = useMemo(
    () => distinctCodes(scan?.findings ?? []),
    [scan],
  );

  const visibleFindings = useMemo(() => {
    if (!scan) {
      return [];
    }
    const filtered = filterFindings(scan.findings, filters, devicesById);
    return sortFindings(filtered, sortKey, sortDirection, devicesById);
  }, [scan, filters, sortKey, sortDirection, devicesById]);

  const hasActiveFilters =
    filters.severity !== "" ||
    filters.deviceId !== "" ||
    filters.code !== "" ||
    filters.query.trim() !== "";

  function handleSort(key: FindingSortKey) {
    if (key === sortKey) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection("asc");
  }

  function resetFilters() {
    setFilters(EMPTY_FINDING_FILTERS);
  }

  function selectScan(scanId: string) {
    setFilters(EMPTY_FINDING_FILTERS);
    setSearchParams(scanId ? { scan_id: scanId } : {});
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

  if (noScans || !scan) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={eyebrow}
          title={t("findings.page.title")}
          description={t("findings.page.subtitleEmpty")}
          icon={ShieldAlert}
        />
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("devices.noScansTitle")}
          body={t("devices.noScansBody")}
        />
      </div>
    );
  }

  const selectedScanId = requestedScanId ?? scan.scan_id;

  const header = (
    <PageHeader
      eyebrow={eyebrow}
      title={t("findings.page.title")}
      description={t("findings.page.subtitle", {
        network: scan.network.name || t("common.notProvided"),
        time: scan.meta.scannedAt
          ? formatDateTime(scan.meta.scannedAt, language)
          : t("common.notProvided"),
      })}
      icon={ShieldAlert}
      actions={
        <>
          <StatusBadge
            tone={scanStatusTone(scan.status)}
            label={getScanStatusLabel(scan.status, language)}
          />
          <Badge variant="outline">
            {t("findings.page.results", {
              count: visibleFindings.length,
              total: scan.findings.length,
            })}
          </Badge>
          <ReportDownloadButton scanId={scan.scan_id} />
        </>
      }
      meta={
        <>
          <Badge variant="outline" className="font-mono text-[10px]">
            {scan.scan_id}
          </Badge>
          {scan.source ? (
            <span className="text-[11px] text-ink-500">
              {t("finding.detail.scanSource")}: {scan.source}
            </span>
          ) : null}
          {scan.file ? (
            <span className="max-w-[18rem] truncate font-mono text-[11px] text-ink-500">
              {scan.file}
            </span>
          ) : null}
        </>
      }
    />
  );

  const scanPicker =
    summaries.length > 1 ? (
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-0 flex-1 sm:max-w-sm">
          <label
            htmlFor="findings-scan"
            className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500"
          >
            {t("findings.page.selectScan")}
          </label>
          <select
            id="findings-scan"
            value={selectedScanId}
            onChange={(event) => selectScan(event.target.value)}
            className="focus-ring h-10 w-full rounded-xl border border-line/80 bg-night-850/80 px-3 text-sm text-ink-100"
          >
            {summaries.map((summary) => (
              <option key={summary.scan_id} value={summary.scan_id}>
                {summary.scan_id}
                {summary.scannedAt
                  ? ` — ${formatDateTime(summary.scannedAt, language)}`
                  : ""}
                {` — ${getScanStatusLabel(summary.status, language)}`}
              </option>
            ))}
          </select>
        </div>
      </Card>
    ) : null;

  if (scan.status !== "completed") {
    return (
      <div className="space-y-6">
        {header}
        {scanPicker}
        <ScanStatusView scan={scan} mode={mode} />
      </div>
    );
  }

  if (scan.findings.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        {scanPicker}
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("findings.empty.title")}
          body={t("findings.empty.body")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}
      {scanPicker}

      <FindingsFilterBar
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
        hasActiveFilters={hasActiveFilters}
        severities={severities}
        devices={scan.devices}
        codes={codes}
        resultCount={visibleFindings.length}
        totalCount={scan.findings.length}
        mode={mode}
      />

      {visibleFindings.length > 0 ? (
        <FindingsTable
          scan={scan}
          findings={visibleFindings}
          devicesById={devicesById}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={handleSort}
        />
      ) : (
        <Card
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-start gap-4 p-6"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
            <SearchX className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white">
              {t("findings.page.noResults.title")}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-300">
              {t("findings.page.noResults.body")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={resetFilters}
            >
              {t("findings.page.reset")}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
