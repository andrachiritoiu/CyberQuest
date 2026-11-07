import {
  AlertTriangle,
  CheckCircle2,
  MonitorSmartphone,
  ShieldAlert,
  ShieldQuestion,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { DemoDataBanner } from "../components/common/DemoDataBanner";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { ScanStatusView } from "../components/dashboard/ScanStatusView";
import { DeviceCard } from "../components/devices/DeviceCard";
import { DeviceTable } from "../components/devices/DeviceTable";
import { Badge } from "../components/ui/badge";
import { Card } from "../components/ui/card";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";

export function DevicesPage() {
  const { mode } = usePreferences();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const requestedScanId = searchParams.get("scan_id");
  const { scan, isLoading, error, noScans, retry } =
    useSelectedScan(requestedScanId);

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={retry} />;
  }

  if (noScans || !scan) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={t(
            mode === "family"
              ? "header.familySpace"
              : "header.enterpriseSpace",
          )}
          title={t("devices.title")}
          icon={MonitorSmartphone}
        />
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("devices.noScansTitle")}
          body={t("devices.noScansBody")}
        />
      </div>
    );
  }

  const isCompleted = scan.status === "completed";
  const summary = scan.deviceSummary;
  const hasRiskData = scan.devices.some((device) => device.risk !== null);
  const stats = [
    {
      label: t("risk.safe"),
      value: summary.safe,
      icon: CheckCircle2,
      surface: "bg-mint-400/10 text-mint-400 ring-mint-400/20",
    },
    {
      label: t("risk.attention"),
      value: summary.attention,
      icon: AlertTriangle,
      surface: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
    },
    {
      label: t("risk.highRisk"),
      value: summary.highRisk,
      icon: ShieldAlert,
      surface: "bg-berry-400/10 text-berry-400 ring-berry-400/25",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t(
          mode === "family"
            ? "header.familySpace"
            : "header.enterpriseSpace",
        )}
        title={t("devices.title")}
        description={t("devices.subtitle", { network: scan.network.name })}
        icon={MonitorSmartphone}
        actions={
          isCompleted ? (
            <>
              <Badge variant="outline">
                {t("devices.countLabel", { count: scan.devices.length })}
              </Badge>
              {mode === "enterprise" ? (
                <Badge variant="outline" className="font-mono text-[10px]">
                  {t("devices.scan")}: {scan.scan_id}
                </Badge>
              ) : null}
            </>
          ) : null
        }
      />

      {scan.isMock ? <DemoDataBanner /> : null}

      {isCompleted && scan.devices.length > 0 && !hasRiskData ? (
        <p className="rounded-xl border border-line/60 bg-night-800/40 px-4 py-3 text-sm text-ink-400">
          {t("devices.riskUnavailable")}
        </p>
      ) : null}

      {isCompleted && scan.devices.length > 0 && hasRiskData ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {stats.map(({ label, value, icon: Icon, surface }) => (
            <Card
              key={label}
              className="flex items-center gap-3 p-4 sm:gap-4 sm:p-5"
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${surface}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-2xl font-semibold tracking-tight text-white">
                  {value}
                </p>
                <p className="text-xs text-ink-400">{label}</p>
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {isCompleted ? (
        scan.devices.length === 0 ? (
          <EmptyPanel
            icon={MonitorSmartphone}
            title={t("devices.noDevicesTitle")}
            body={t("devices.noDevicesBody")}
          />
        ) : mode === "family" ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {scan.devices.map((device) => (
              <DeviceCard
                key={device.id}
                device={device}
                scanId={scan.scan_id}
              />
            ))}
          </div>
        ) : (
          <DeviceTable devices={scan.devices} scanId={scan.scan_id} />
        )
      ) : (
        <ScanStatusView scan={scan} mode={mode} />
      )}
    </div>
  );
}
