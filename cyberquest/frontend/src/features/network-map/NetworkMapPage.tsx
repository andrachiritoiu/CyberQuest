import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useSelectedScan } from "../../hooks/useSelectedScan";
import { useTranslation } from "../../hooks/useTranslation";
import { fromFrontendScan, SmartHomeTopology } from "./visualization";
import { WorldNetworkOverview } from "./WorldNetworkOverview";
import "./visualization/styles.css";
import "./network-map.css";

/** Additional page; existing scan service, authorization and polling remain unchanged. */
export default function NetworkMapPage() {
  const { language, mode } = usePreferences();
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const requestedScanId = params.get("scan_id");
  const [view, setView] = useState<"world" | "local">("world");
  const { scan, isLoading, error, retry } = useSelectedScan(requestedScanId);
  const adapted = useMemo(() => {
    try { return { data: scan ? fromFrontendScan(scan) : null, error: null }; }
    catch (cause) { return { data: null, error: cause instanceof Error ? cause : new Error(String(cause)) }; }
  }, [scan]);
  if (isLoading) return <LoadingState />;

  const scanId = scan?.scan_id ?? adapted.data?.scanId ?? requestedScanId;
  const deviceDetailsHref = scanId
    ? (deviceId: string) =>
        `/devices/${encodeURIComponent(deviceId)}?scan_id=${encodeURIComponent(scanId)}`
    : undefined;

  return <div className="network-map-page">
    {(error || adapted.error) && <div className="network-map-load-error"><ErrorState error={(error || adapted.error)!} onRetry={retry} /></div>}
    {view === "local" && scan ? (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => setView("world")}>
            <ArrowLeft aria-hidden="true" />
            {t("networkMap.backToWorld")}
          </Button>
          <Badge variant="outline" className="font-mono text-[10px]">
            {scan.scan_id}
          </Badge>
        </div>
        <SmartHomeTopology
          key={`${scan.scan_id}-${language}-${mode}`}
          scan={adapted.data}
          initialLanguage={language}
          initialAudience={mode === "enterprise" ? "advanced" : "beginner"}
          deviceDetailsHref={deviceDetailsHref}
        />
      </div>
    ) : (
      <WorldNetworkOverview scan={scan} onOpenLocal={() => setView("local")} />
    )}
  </div>;
}
