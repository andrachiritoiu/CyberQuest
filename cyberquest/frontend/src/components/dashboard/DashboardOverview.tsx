import { ShieldAlert, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../common/PageHeader";
import { StatusBadge, scanStatusTone } from "../common/StatusBadge";
import { ScanTracePanel } from "../findings/ScanTracePanel";
import { ReportDownloadButton } from "../report/ReportDownloadButton";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { useTranslation } from "../../hooks/useTranslation";
import { formatDateTime } from "../../lib/format";
import { getScanStatusLabel } from "../../lib/labels";
import type { AppMode, ScanResult } from "../../types";
import { FamilyDashboard } from "../family/FamilyDashboard";
import { FirstActionCard } from "./FirstActionCard";
import { FindingsSection } from "./FindingsSection";
import { PriorityDeviceCard } from "./PriorityDeviceCard";
import { RiskIndicator } from "./RiskIndicator";
import { ScanStatusView } from "./ScanStatusView";
import { SecurityScoreCard } from "./SecurityScoreCard";

interface DashboardOverviewProps {
  scan: ScanResult;
  mode: AppMode;
  onRefresh?: () => void;
}

export function DashboardOverview({
  scan,
  mode,
  onRefresh,
}: DashboardOverviewProps) {
  if (mode === "family") {
    return <FamilyDashboard scan={scan} onRefresh={onRefresh} />;
  }

  const { t, language } = useTranslation();
  const isCompleted = scan.status === "completed";
  const eyebrow = t("header.enterpriseSpace");

  const subtitle =
    scan.status === "running"
      ? t("overview.subtitleRunning", { network: scan.network.name })
      : scan.status === "failed"
        ? t("overview.subtitleFailed", { network: scan.network.name })
        : isCompleted
          ? t("overview.subtitleCompleted", {
              network: scan.network.name,
              time: formatDateTime(scan.meta.scannedAt, language),
            })
          : t("overview.subtitleUnknown", { network: scan.network.name });

  const actions = (
    <>
      <StatusBadge
        tone={scanStatusTone(scan.status)}
        label={getScanStatusLabel(scan.status, language)}
      />
      {isCompleted ? (
        <>
          <Badge variant="outline">
            {t("overview.assetsCount", { count: scan.deviceSummary.total })}
          </Badge>
          <Badge variant="outline">
            {t("overview.findingsCount", { count: scan.findingSummary.total })}
          </Badge>
          <Badge variant="destructive">
            {t("overview.criticalCount", {
              count: scan.findingSummary.bySeverity.critical ?? 0,
            })}
          </Badge>
          <Button asChild variant="outline" size="sm">
            <Link
              to={`/findings?scan_id=${encodeURIComponent(scan.scan_id)}`}
            >
              <ShieldAlert aria-hidden="true" />
              {t("findings.page.openWorkspace")}
            </Link>
          </Button>
        </>
      ) : null}
      <ReportDownloadButton scanId={scan.scan_id} />
    </>
  );

  const meta = (
    <>
      <Badge variant="outline" className="font-mono text-[10px]">
        {scan.scan_id}
      </Badge>
      {scan.meta.scannedAt ? (
        <span className="text-[11px] text-ink-500">
          {formatDateTime(scan.meta.scannedAt, language)}
        </span>
      ) : null}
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
      {typeof scan.meta.durationSeconds === "number" ? (
        <span className="text-[11px] text-ink-500">
          {t("overview.metaDuration", {
            seconds: scan.meta.durationSeconds,
          })}
        </span>
      ) : null}
      {scan.network.subnet ? (
        <span className="text-[11px] text-ink-500">
          {t("overview.metaSubnet", { subnet: scan.network.subnet })}
        </span>
      ) : null}
    </>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={t("overview.title")}
        description={subtitle}
        icon={ShieldCheck}
        actions={actions}
        meta={meta}
      />

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <SecurityScoreCard scan={scan} mode={mode} />
        <RiskIndicator scan={scan} mode={mode} />
      </section>

      {isCompleted ? (
        <>
          <section className="grid gap-4 lg:grid-cols-2">
            <PriorityDeviceCard scan={scan} mode={mode} />
            <FirstActionCard scan={scan} mode={mode} />
          </section>
          <FindingsSection scan={scan} mode={mode} />
        </>
      ) : (
        <ScanStatusView scan={scan} mode={mode} />
      )}

      <ScanTracePanel
        key={`${scan.scan_id}:${scan.status}`}
        scanId={scan.scan_id}
      />
    </div>
  );
}
