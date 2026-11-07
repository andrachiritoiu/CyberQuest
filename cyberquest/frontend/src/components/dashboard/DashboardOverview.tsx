import {
  Accessibility,
  ChevronRight,
  Gamepad2,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { DemoDataBanner } from "../common/DemoDataBanner";
import { PageHeader } from "../common/PageHeader";
import { Badge } from "../ui/badge";
import { useTranslation } from "../../hooks/useTranslation";
import { formatDateTime } from "../../lib/format";
import type { AppMode, ScanResult } from "../../types";
import { FirstActionCard } from "./FirstActionCard";
import { FindingsSection } from "./FindingsSection";
import { PriorityDeviceCard } from "./PriorityDeviceCard";
import { RiskIndicator } from "./RiskIndicator";
import { ScanStatusView } from "./ScanStatusView";
import { SecurityScoreCard } from "./SecurityScoreCard";

interface DashboardOverviewProps {
  scan: ScanResult;
  mode: AppMode;
}

export function DashboardOverview({ scan, mode }: DashboardOverviewProps) {
  const { t, language } = useTranslation();
  const isCompleted = scan.status === "completed";
  const eyebrow = t(
    mode === "family" ? "header.familySpace" : "header.enterpriseSpace",
  );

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
    mode === "family" ? (
      <>
        <Badge variant="outline">
          {t("devices.countLabel", { count: scan.deviceSummary.total })}
        </Badge>
        <Badge variant="outline">
          {t("findings.subtitle", { count: scan.findingSummary.total })}
        </Badge>
      </>
    ) : (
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
    )
  ) : null;

  const meta =
    mode === "enterprise" && isCompleted ? (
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
    ) : mode === "family" ? (
      <>
        <Link
          to="/academy"
          className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-violette-400/30 bg-violette-400/10 px-3 py-1.5 text-xs font-semibold text-violette-300 transition-colors hover:bg-violette-400/15"
        >
          <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t("nav.academy")}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          to="/senior"
          className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-aqua-400/30 bg-aqua-400/10 px-3 py-1.5 text-xs font-semibold text-aqua-300 transition-colors hover:bg-aqua-400/15"
        >
          <Accessibility className="h-3.5 w-3.5" aria-hidden="true" />
          {t("nav.senior")}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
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
