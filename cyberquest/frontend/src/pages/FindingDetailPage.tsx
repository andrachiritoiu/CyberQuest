import { ArrowLeft, ShieldQuestion } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingState } from "../components/common/LoadingState";
import { ScanStatusView } from "../components/dashboard/ScanStatusView";
import { FindingEvidenceView } from "../components/findings/FindingEvidenceView";
import { Button } from "../components/ui/button";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";

export function FindingDetailPage() {
  const { findingId } = useParams<{ findingId: string }>();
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
    ? `/findings?scan_id=${encodeURIComponent(resolvedScanId)}`
    : "/findings";

  const backLink = (
    <Button asChild variant="ghost" size="sm">
      <Link to={backTo}>
        <ArrowLeft aria-hidden="true" />
        {t("finding.detail.back")}
      </Link>
    </Button>
  );

  if (noScans || !scan) {
    return (
      <div className="space-y-5">
        {backLink}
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
      <div className="space-y-5">
        {backLink}
        <ScanStatusView scan={scan} mode={mode} />
      </div>
    );
  }

  const finding = findingId
    ? scan.findings.find((item) => item.id === findingId)
    : undefined;

  if (!finding) {
    return (
      <div className="space-y-5">
        {backLink}
        <EmptyPanel
          icon={ShieldQuestion}
          title={t("finding.detail.notFoundTitle")}
          body={t("finding.detail.notFoundBody")}
        />
      </div>
    );
  }

  const devicesById = new Map(
    scan.devices.map((device) => [device.id, device]),
  );

  return (
    <div className="space-y-5">
      {backLink}
      <FindingEvidenceView
        scan={scan}
        finding={finding}
        devicesById={devicesById}
      />
    </div>
  );
}
