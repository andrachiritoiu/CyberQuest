import { useCallback, useRef, useState } from "react";
import { usePreferences } from "../contexts/PreferencesContext";
import { downloadScanReport } from "../services/reportService";

export type ReportDownloadStatus =
  | "idle"
  | "downloading"
  | "success"
  | "error";

/**
 * Triggers the backend PDF download with a single in-flight request.
 * The object URL is revoked after the browser has started the download.
 */
export function useReportDownload() {
  const { language } = usePreferences();
  const [status, setStatus] = useState<ReportDownloadStatus>("idle");
  const [error, setError] = useState<Error | null>(null);
  const inFlight = useRef(false);

  const download = useCallback(
    async (scanId: string) => {
      if (inFlight.current) {
        return;
      }
      inFlight.current = true;
      setStatus("downloading");
      setError(null);

      try {
        const { blob, filename } = await downloadScanReport(scanId, language);
        const objectUrl = URL.createObjectURL(blob);
        try {
          const anchor = document.createElement("a");
          anchor.href = objectUrl;
          anchor.download = filename;
          anchor.rel = "noopener";
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
        } finally {
          window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        }
        setStatus("success");
      } catch (cause) {
        setStatus("error");
        setError(
          cause instanceof Error ? cause : new Error(String(cause)),
        );
      } finally {
        inFlight.current = false;
      }
    },
    [language],
  );

  return {
    download,
    status,
    error,
    isDownloading: status === "downloading",
  };
}
