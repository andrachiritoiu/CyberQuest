import { Download, LoaderCircle } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { useReportDownload } from "../../hooks/useReportDownload";
import { ApiError } from "../../services/api";
import { Button } from "../ui/button";

interface ReportDownloadButtonProps {
  scanId: string;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "secondary" | "outline" | "ghost";
  className?: string;
  showStatus?: boolean;
}

export function ReportDownloadButton({
  scanId,
  size = "sm",
  variant = "outline",
  className = "",
  showStatus = true,
}: ReportDownloadButtonProps) {
  const { t } = useTranslation();
  const { download, status, error, isDownloading } = useReportDownload();
  const unavailable =
    error instanceof ApiError &&
    (error.status === 404 || error.status === 501);

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <Button
        type="button"
        size={size}
        variant={variant}
        disabled={isDownloading}
        aria-label={
          isDownloading
            ? t("report.downloading")
            : t("report.aria", { id: scanId })
        }
        onClick={() => {
          void download(scanId);
        }}
      >
        {isDownloading ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : (
          <Download aria-hidden="true" />
        )}
        {isDownloading ? t("report.downloading") : t("report.download")}
      </Button>
      {showStatus ? (
        <div aria-live="polite" className="min-w-0">
          {status === "success" ? (
            <p role="status" className="text-[11px] text-mint-400">
              {t("report.ready")}
            </p>
          ) : status === "error" ? (
            <p role="alert" className="text-[11px] text-berry-400">
              {unavailable ? t("report.unavailable") : t("report.error")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
