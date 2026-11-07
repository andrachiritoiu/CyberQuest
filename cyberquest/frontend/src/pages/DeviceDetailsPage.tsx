import { ArrowLeft, ShieldQuestion } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { DemoDataBanner } from "../components/common/DemoDataBanner";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingState } from "../components/common/LoadingState";
import { ScanStatusView } from "../components/dashboard/ScanStatusView";
import { DeviceDetailsView } from "../components/devices/DeviceDetailsView";
import { Button } from "../components/ui/button";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";

export function DeviceDetailsPage() {
  const { deviceId } = useParams<{ deviceId: string }>();
  const [searchParams] = useSearchParams();
  const requestedScanId = searchParams.get("scan_id");
  const { mode } = usePreferences();
  const { t } = useTranslation();
  const { scan, isLoading, error, noScans, retry } =
    useSelectedScan(requestedScanId);

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} onRetry={retry} />;
  }

  const resolvedScanId = scan?.scan_id ?? requestedScanId;
  const backTo = resolvedScanId
    ? `/devices?scan_id=${encodeURIComponent(resolvedScanId)}`
    : "/devices";

  if (noScans || !scan) {
    return (
      <div className="space-y-6">
        <BackLink to={backTo} />
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("devices.noScansTitle")}
          body={t("devices.noScansBody")}
        />
      </div>
    );
  }

  if (scan.status !== "completed") {
    return (
      <div className="space-y-6">
        {scan.isMock ? <DemoDataBanner /> : null}
        <BackLink to={backTo} />
        <ScanStatusView scan={scan} mode={mode} />
      </div>
    );
  }

  const device = scan.devices.find((item) => item.id === deviceId);

  if (!device) {
    return (
      <div className="space-y-6">
        {scan.isMock ? <DemoDataBanner /> : null}
        <BackLink to={backTo} />
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("devices.notFoundTitle")}
          body={t("devices.notFoundBody")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {scan.isMock ? <DemoDataBanner /> : null}
      <DeviceDetailsView
        scan={scan}
        device={device}
        mode={mode}
        backTo={backTo}
      />
    </div>
  );
}

function BackLink({ to }: { to: string }) {
  const { t } = useTranslation();

  return (
    <Button asChild variant="ghost" size="sm">
      <Link to={to}>
        <ArrowLeft aria-hidden="true" />
        {t("devices.backToDevices")}
      </Link>
    </Button>
  );
}
