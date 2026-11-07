import { ArrowLeft, ShieldQuestion } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingState } from "../components/common/LoadingState";
import { Notification } from "../components/common/Notification";
import { DashboardOverview } from "../components/dashboard/DashboardOverview";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";

type ScanAction = "imported" | "started";

interface ScanActionState {
  scanAction?: ScanAction;
}

export function ScanDetailsPage() {
  const { scanId } = useParams<{ scanId: string }>();
  const location = useLocation();
  const { mode } = usePreferences();
  const { t } = useTranslation();
  const { scan, isLoading, error, retry } = useSelectedScan(scanId ?? null);
  const action = (location.state as ScanActionState | null)?.scanAction;

  const backLink = (
    <Button asChild variant="ghost" size="sm">
      <Link to="/scan">
        <ArrowLeft aria-hidden="true" />
        {t("scan.details.backToScan")}
      </Link>
    </Button>
  );

  if (!scanId) {
    return (
      <div className="space-y-4">
        {backLink}
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("devices.noScansTitle")}
          body={t("devices.noScansBody")}
        />
      </div>
    );
  }

  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState error={error} onRetry={retry} />
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="space-y-4">
        {backLink}
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("devices.noScansTitle")}
          body={t("devices.noScansBody")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {backLink}
        <div className="flex flex-wrap items-center gap-2">
          {mode === "enterprise" ? (
            <Badge variant="outline" className="font-mono text-[10px]">
              {scan.scan_id}
            </Badge>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <Link
              to={`/devices?scan_id=${encodeURIComponent(scan.scan_id)}`}
            >
              {t("scan.list.viewDevices")}
            </Link>
          </Button>
        </div>
      </div>

      {action === "imported" ? (
        <Notification
          tone="success"
          title={t("scan.import.successTitle")}
          body={t("scan.import.successBody")}
        />
      ) : action === "started" ? (
        <Notification
          tone="success"
          title={t("scan.live.startedTitle")}
          body={t("scan.live.startedBody")}
        />
      ) : null}

      <DashboardOverview scan={scan} mode={mode} />
    </div>
  );
}
