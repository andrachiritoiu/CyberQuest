import { useEffect, useMemo, useState } from "react";
import { Info, Network, ShieldQuestion } from "lucide-react";
import { Navigate, useSearchParams } from "react-router-dom";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { StatusBadge, scanStatusTone } from "../components/common/StatusBadge";
import { ScanStatusView } from "../components/dashboard/ScanStatusView";
import { TopologyCanvas } from "../components/topology/TopologyCanvas";
import { TopologyDeviceList } from "../components/topology/TopologyDeviceList";
import { TopologyLegend } from "../components/topology/TopologyLegend";
import { Badge } from "../components/ui/badge";
import { Card } from "../components/ui/card";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";
import { formatDateTime } from "../lib/format";
import { getScanStatusLabel } from "../lib/labels";
import { buildTopology } from "../lib/topology";
import { fetchScanSummaries, sortScanSummaries } from "../services/scanService";
import type { ScanSummary } from "../types";

export function TopologyPage() {
  const { mode } = usePreferences();
  const { t, language } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedScanId = searchParams.get("scan_id");
  const { scan, isLoading, error, noScans, retry } =
    useSelectedScan(requestedScanId);

  const [summaries, setSummaries] = useState<ScanSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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

  useEffect(() => {
    setSelectedId(null);
  }, [scan?.scan_id]);

  const model = useMemo(
    () => (scan ? buildTopology(scan) : null),
    [scan],
  );

  if (mode !== "enterprise") {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={retry} />;
  }

  const eyebrow = t("header.enterpriseSpace");

  if (noScans || !scan) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={eyebrow}
          title={t("topology.title")}
          description={t("topology.subtitleEmpty")}
          icon={Network}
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
  const networkName = scan.network.name || t("common.notProvided");
  const scannedAt = scan.meta.scannedAt
    ? formatDateTime(scan.meta.scannedAt, language)
    : t("common.notProvided");

  const header = (
    <PageHeader
      eyebrow={eyebrow}
      title={t("topology.title")}
      description={t("topology.subtitle", {
        network: networkName,
        time: scannedAt,
      })}
      icon={Network}
      actions={
        <>
          <StatusBadge
            tone={scanStatusTone(scan.status)}
            label={getScanStatusLabel(scan.status, language)}
          />
          <Badge variant="outline">
            {t("topology.devices", { count: scan.devices.length })}
          </Badge>
          <Badge variant="outline" className="font-mono text-[10px]">
            {scan.scan_id}
          </Badge>
        </>
      }
      meta={
        scan.file ? (
          <span className="max-w-[20rem] truncate font-mono text-[11px] text-ink-500">
            {scan.file}
          </span>
        ) : null
      }
    />
  );

  const scanPicker =
    summaries.length > 1 ? (
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-0 flex-1 sm:max-w-sm">
          <label
            htmlFor="topology-scan"
            className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500"
          >
            {t("topology.selectScan")}
          </label>
          <select
            id="topology-scan"
            value={selectedScanId}
            onChange={(event) =>
              setSearchParams({ scan_id: event.target.value })
            }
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

  if (!model || scan.devices.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        {scanPicker}
        <EmptyPanel
          icon={Network}
          title={t("topology.noDevices.title")}
          body={t("topology.noDevices.body")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}
      {scanPicker}

      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-aqua-400/25 bg-aqua-400/[0.06] px-4 py-3.5"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
          <Info className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-white">
            {t("topology.disclaimer.title")}
          </p>
          <p className="mt-0.5 text-sm leading-relaxed text-ink-300">
            {t("topology.disclaimer.body")}
          </p>
        </div>
      </div>

      <TopologyCanvas
        scanId={scan.scan_id}
        model={model}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <TopologyLegend
        gateway={model.gateway}
        hasBackendDeviceRisk={model.hasBackendDeviceRisk}
        hasFindingSeverity={model.hasFindingSeverity}
      />

      <TopologyDeviceList
        model={model}
        scanId={scan.scan_id}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
    </div>
  );
}
