import { ShieldCheck } from "lucide-react";
import { DemoDataBanner } from "../common/DemoDataBanner";
import { PageHeader } from "../common/PageHeader";
import { Badge } from "../ui/badge";
import { useTranslation } from "../../hooks/useTranslation";
import { formatDateTime } from "../../lib/format";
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

  const actions = isCompleted ? (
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
    </>
  ) : null;

  const meta = isCompleted ? (
    <>
      <Badge variant="outline" className="font-mono text-[10px]">
        {scan.scan_id}
      </Badge>
      {typeof scan.meta.durationSeconds === "number" ? (
        <>
          <span className="text-[11px] text-ink-500">
            {t("overview.metaDuration", {
              seconds: scan.meta.durationSeconds,
            })}
          </span>
          <span aria-hidden="true" className="text-ink-500">
            ·
          </span>
        </>
      ) : null}
      {scan.network.subnet ? (
        <span className="text-[11px] text-ink-500">
          {t("overview.metaSubnet", { subnet: scan.network.subnet })}
        </span>
      ) : null}
    </>
  ) : null;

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

      {scan.isMock ? <DemoDataBanner /> : null}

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
    </div>
  );
}
