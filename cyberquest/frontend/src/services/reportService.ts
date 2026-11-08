import type { AppLanguage } from "../types";
import { ApiError, apiRequest } from "./api";

export interface DownloadedReport {
  blob: Blob;
  filename: string;
}

/** Builds a filesystem-safe name matching the backend's documented pattern. */
export function reportFilename(
  scanId: string,
  language: AppLanguage,
): string {
  const safeId = scanId.replace(/[^0-9A-Za-z_-]/g, "").slice(0, 64);
  return `cyberquest-scan-${safeId || "scan"}-${language}.pdf`;
}

/**
 * Structural Blob check. `instanceof Blob` depends on the realm: under jsdom on
 * Node 22, `Response.blob()` returns Node's Blob, not the jsdom global, so a
 * valid PDF would be rejected. In the browser both checks behave the same.
 */
function isBlobLike(value: unknown): value is Blob {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Blob).size === "number" &&
    typeof (value as Blob).type === "string"
  );
}

/**
 * Downloads the backend PDF (`GET /api/reports/{id}?lang=ro|en`).
 * Non-2xx responses are rejected by the centralized client; this function
 * additionally refuses empty or clearly non-PDF payloads.
 */
export async function downloadScanReport(
  scanId: string,
  language: AppLanguage,
): Promise<DownloadedReport> {
  const blob = await apiRequest<Blob>(
    `/api/reports/${encodeURIComponent(scanId)}?lang=${language}`,
    {
      responseType: "blob",
      headers: { Accept: "application/pdf" },
    },
  );

  if (!isBlobLike(blob) || !blob.size) {
    throw new ApiError("The report response was empty.", {
      path: `/api/reports/${scanId}`,
    });
  }

  const contentType = (blob.type || "").toLowerCase();
  if (contentType && !contentType.includes("pdf")) {
    throw new ApiError(
      `The report response was not a PDF (${contentType}).`,
      { path: `/api/reports/${scanId}` },
    );
  }

  return { blob, filename: reportFilename(scanId, language) };
}
