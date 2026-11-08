import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorState } from "../../components/common/ErrorState";
import { LoadingState } from "../../components/common/LoadingState";
import { usePreferences } from "../../contexts/PreferencesContext";
import { useSelectedScan } from "../../hooks/useSelectedScan";
import { fromFrontendScan, SmartHomeTopology } from "./visualization";
import "./visualization/styles.css";
import "./network-map.css";

/** Additional page; existing scan service, authorization and polling remain unchanged. */
export default function NetworkMapPage() {
  const { language, mode } = usePreferences();
  const [params] = useSearchParams();
  const requestedScanId = params.get("scan_id");
  const { scan, isLoading, error, retry } = useSelectedScan(requestedScanId);
  const adapted = useMemo(() => {
    try { return { data: scan ? fromFrontendScan(scan) : null, error: null }; }
    catch (cause) { return { data: null, error: cause instanceof Error ? cause : new Error(String(cause)) }; }
  }, [scan]);
  if (isLoading) return <LoadingState />;
  return <div className="network-map-page">
    {(error || adapted.error) && <div className="network-map-load-error"><ErrorState error={(error || adapted.error)!} onRetry={retry} /></div>}
    <SmartHomeTopology
      key={`${scan?.scan_id ?? "no-scan"}-${language}-${mode}`}
      scan={adapted.data}
      initialLanguage={language}
      initialAudience={mode === "enterprise" ? "advanced" : "beginner"}
    />
  </div>;
}
