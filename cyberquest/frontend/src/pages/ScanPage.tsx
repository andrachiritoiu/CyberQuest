import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Clock,
  FileText,
  FolderOpen,
  Info,
  LoaderCircle,
  Play,
  Radar,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { EmptyPanel } from "../components/common/EmptyPanel";
import { PageHeader } from "../components/common/PageHeader";
import {
  Notification,
  type NotificationTone,
} from "../components/common/Notification";
import { StatusBadge, type BadgeTone } from "../components/common/StatusBadge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { usePreferences } from "../contexts/PreferencesContext";
import { useTranslation } from "../hooks/useTranslation";
import type { TranslationKey } from "../i18n";
import { formatDateTime, formatFileSize } from "../lib/format";
import { getScanStatusLabel } from "../lib/labels";
import {
  MAX_XML_IMPORT_BYTES,
  validateXmlFile,
  type XmlValidationError,
} from "../lib/xml";
import {
  ApiError,
  isMockDataEnabled,
  localizedApiMessage,
} from "../services/api";
import {
  fetchNetworkInfo,
  fetchScanSummaries,
  importScanXml,
  isLiveScanAvailable,
  sortScanSummaries,
  startLiveScan,
  type NetworkInfoResult,
} from "../services/scanService";
import type { ScanSummary } from "../types";

const FILE_ERROR_KEYS: Record<XmlValidationError, TranslationKey> = {
  invalidType: "scan.import.invalidType",
  empty: "scan.import.empty",
  tooLarge: "scan.import.tooLarge",
  invalidXml: "scan.import.invalidXml",
  readError: "scan.import.readError",
};

interface PageNotification {
  tone: NotificationTone;
  title: string;
  body?: string;
  detail?: string;
}

function scanStatusTone(status: string): BadgeTone {
  switch (status.toLowerCase()) {
    case "running":
      return "info";
    case "completed":
      return "success";
    case "failed":
      return "danger";
    default:
      return "neutral";
  }
}

function scanStatusAccent(status: string): string {
  switch (status.toLowerCase()) {
    case "running":
      return "bg-aqua-400";
    case "completed":
      return "bg-mint-400";
    case "failed":
      return "bg-berry-400";
    default:
      return "bg-ink-400";
  }
}

export function ScanPage() {
  const { mode } = usePreferences();
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const mocksEnabled = isMockDataEnabled();
  const liveAvailable = isLiveScanAvailable();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<XmlValidationError | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [pageNotification, setPageNotification] =
    useState<PageNotification | null>(null);

  const [authorized, setAuthorized] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<PageNotification | null>(null);
  const [networkInfo, setNetworkInfo] = useState<NetworkInfoResult | null>(
    null,
  );
  const [isNetworkLoading, setIsNetworkLoading] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const [scans, setScans] = useState<ScanSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<Error | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);

  const loadScans = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setListLoading(true);
    }
    setListError(null);
    try {
      const summaries = await fetchScanSummaries();
      setScans(sortScanSummaries(summaries));
    } catch (error) {
      setListError(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadScans();
  }, [loadScans]);

  async function handleFile(file: File | null) {
    setPageNotification(null);
    setFileError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    setFileError(await validateXmlFile(file));
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (file) {
      void handleFile(file);
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isUploading) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (isUploading) {
      return;
    }
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  }

  function removeFile() {
    setSelectedFile(null);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function backendErrorMessage(error: unknown): string | null {
    return localizedApiMessage(error, language);
  }

  function errorDetail(error: unknown): string | undefined {
    if (mode !== "enterprise" || !(error instanceof ApiError)) {
      return undefined;
    }
    return (
      [error.errorCode, error.detail ?? error.message]
        .filter(Boolean)
        .join(" · ") || undefined
    );
  }

  function importErrorNotification(error: unknown): PageNotification {
    const apiError = error instanceof ApiError ? error : null;
    const backendMessage = backendErrorMessage(error);
    return {
      tone: "error",
      title: t("scan.import.errorTitle"),
      body:
        backendMessage ??
        (apiError?.status === 403
          ? t("scan.import.forbidden")
          : t("scan.import.errorBody")),
      detail: errorDetail(error),
    };
  }

  function liveErrorNotification(error: unknown): PageNotification {
    const apiError = error instanceof ApiError ? error : null;
    const backendMessage = backendErrorMessage(error);
    return {
      tone: "error",
      title: t("scan.live.errorTitle"),
      body:
        backendMessage ??
        (apiError?.status === 403
          ? t("scan.live.forbidden")
          : t("scan.live.errorBody")),
      detail: errorDetail(error),
    };
  }

  async function handleImport() {
    if (!selectedFile || fileError || isUploading) {
      return;
    }

    setIsUploading(true);
    setPageNotification(null);
    try {
      const result = await importScanXml(selectedFile);
      await loadScans(false);
      if (result.scan_id) {
        navigate(`/scan/${encodeURIComponent(result.scan_id)}`, {
          state: { scanAction: "imported" },
        });
      } else {
        setPageNotification({
          tone: "success",
          title: t("scan.import.successTitle"),
          body: t("scan.import.successNoId"),
        });
      }
    } catch (error) {
      setPageNotification(importErrorNotification(error));
    } finally {
      setIsUploading(false);
    }
  }

  function openLiveDialog() {
    if (!liveAvailable) {
      return;
    }
    setAuthorized(false);
    setStartError(null);
    setNetworkInfo(null);
    setNetworkError(false);
    setIsNetworkLoading(true);
    setIsConfirmOpen(true);
    fetchNetworkInfo()
      .then((info) => setNetworkInfo(info))
      .catch(() => setNetworkError(true))
      .finally(() => setIsNetworkLoading(false));
  }

  async function handleStartLive() {
    const target = networkInfo?.subnet;
    if (!authorized || isStarting || !liveAvailable || !target) {
      return;
    }

    setIsStarting(true);
    setStartError(null);
    try {
      const result = await startLiveScan(target);
      setIsConfirmOpen(false);
      setAuthorized(false);
      await loadScans(false);
      navigate(`/scan/${encodeURIComponent(result.scan_id)}`, {
        state: { scanAction: "started" },
      });
    } catch (error) {
      setStartError(liveErrorNotification(error));
    } finally {
      setIsStarting(false);
    }
  }

  const fileErrorKey = fileError ? FILE_ERROR_KEYS[fileError] : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t(
          mode === "family"
            ? "header.familySpace"
            : "header.enterpriseSpace",
        )}
        title={t(
          mode === "family"
            ? "scan.page.titleFamily"
            : "scan.page.titleEnterprise",
        )}
        description={t(
          mode === "family"
            ? "scan.page.subtitleFamily"
            : "scan.page.subtitleEnterprise",
        )}
        icon={Radar}
      />

      {mocksEnabled ? (
        <Notification
          tone="info"
          title={t("scan.mockNoticeTitle")}
          body={t("scan.mockNoticeBody")}
        />
      ) : null}

      {pageNotification ? (
        <Notification
          tone={pageNotification.tone}
          title={pageNotification.title}
          body={pageNotification.body}
          detail={pageNotification.detail}
          onDismiss={() => setPageNotification(null)}
        />
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card className="p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-white">
                {t("scan.import.title")}
              </h2>
              <p className="mt-1 text-sm text-ink-500">
                {t(
                  mode === "family"
                    ? "scan.import.subtitleFamily"
                    : "scan.import.subtitleEnterprise",
                )}
              </p>
            </div>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`mt-5 rounded-2xl border border-dashed p-6 text-center transition-all duration-200 ${
              isDragging
                ? "scale-[1.005] border-aqua-400/70 bg-aqua-400/[0.08] shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-aqua-400)_10%,transparent)]"
                : "border-line/80 bg-gradient-to-br from-aqua-400/[0.04] via-night-800/30 to-violette-500/[0.05] hover:border-aqua-400/40"
            }`}
          >
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <UploadCloud className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-medium text-ink-100">
              {t("scan.import.dropTitle")}
            </p>
            <p id="scan-file-hint" className="mt-1 text-xs text-ink-500">
              {t("scan.import.dropHint", {
                size: formatFileSize(MAX_XML_IMPORT_BYTES, language),
              })}
            </p>
            <input
              ref={fileInputRef}
              id="scan-file-input"
              type="file"
              accept=".xml,text/xml,application/xml"
              onChange={handleFileChange}
              className="sr-only"
              tabIndex={-1}
              aria-label={t("scan.import.choose")}
              aria-describedby={
                fileErrorKey
                  ? "scan-file-hint scan-file-error"
                  : "scan-file-hint"
              }
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="mt-4"
            >
              <FolderOpen aria-hidden="true" />
              {t("scan.import.choose")}
            </Button>
          </div>

          {selectedFile ? (
            <div
              aria-live="polite"
              className="mt-4 rounded-xl border border-line/70 bg-night-800/40 p-3.5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
                {t("scan.import.selected")}
              </p>
              <div className="mt-2 flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/5 text-ink-300 ring-1 ring-inset ring-line/70">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium text-ink-100">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-ink-500">
                    {formatFileSize(selectedFile.size, language)}
                  </p>
                </div>
              </div>

              {fileErrorKey ? (
                <div id="scan-file-error" role="alert" className="mt-3">
                  <p className="text-sm text-berry-400">
                    {t(fileErrorKey, {
                      size: formatFileSize(MAX_XML_IMPORT_BYTES, language),
                    })}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">
                    {t("scan.import.retryHint")}
                  </p>
                </div>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  {t("scan.import.replace")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={removeFile}
                  disabled={isUploading}
                >
                  {t("scan.import.remove")}
                </Button>
              </div>
            </div>
          ) : null}

          <div className="mt-5">
            <Button
              type="button"
              onClick={() => void handleImport()}
              disabled={!selectedFile || !!fileError || isUploading}
            >
              {isUploading ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud aria-hidden="true" />
              )}
              {isUploading
                ? t("scan.import.uploading")
                : t("scan.import.upload")}
            </Button>
          </div>
        </Card>

        <Card className="cq-hero-card relative flex h-full flex-col overflow-hidden p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-16 h-40 w-40 rounded-full bg-violette-500/10 blur-3xl"
          />
          <div className="relative flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violette-400/10 text-violette-300 ring-1 ring-inset ring-violette-400/20">
              <Play className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-white">
                {t("scan.live.title")}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-500">
                {t(
                  mode === "family"
                    ? "scan.live.subtitleFamily"
                    : "scan.live.subtitleEnterprise",
                )}
              </p>
            </div>
          </div>

          <div className="relative mt-auto space-y-3 pt-6">
            <Button
              ref={startButtonRef}
              type="button"
              size="lg"
              onClick={openLiveDialog}
              disabled={!liveAvailable}
              className="w-full"
            >
              <Play aria-hidden="true" />
              {t("scan.live.start")}
            </Button>
            {mocksEnabled ? (
              <p className="text-[11px] leading-relaxed text-ink-500">
                {t("scan.live.demoLabel")}
              </p>
            ) : null}
            {!liveAvailable ? (
              <div className="rounded-xl border border-line/70 bg-night-800/40 p-3">
                <p className="text-sm font-medium text-ink-200">
                  {t("scan.live.unavailableTitle")}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-500">
                  {t("scan.live.unavailableBody")}
                </p>
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-white">
              {t("scan.list.title")}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              {t("scan.list.subtitle")}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadScans()}
            disabled={listLoading}
          >
            <RefreshCw
              className={listLoading ? "animate-spin" : ""}
              aria-hidden="true"
            />
            {t("scan.list.refresh")}
          </Button>
        </div>

        {listError ? (
          <Notification
            tone="error"
            title={t("scan.list.errorTitle")}
            body={t("common.errorBody")}
            detail={
              mode === "enterprise" && listError instanceof ApiError
                ? (listError.detail ?? listError.message)
                : undefined
            }
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadScans()}
            >
              {t("common.retry")}
            </Button>
          </Notification>
        ) : listLoading ? (
          <div
            role="status"
            className="flex items-center gap-2 text-sm text-ink-400"
          >
            <LoaderCircle
              className="h-4 w-4 animate-spin"
              aria-hidden="true"
            />
            {t("scan.list.loading")}
          </div>
        ) : scans.length === 0 ? (
          <EmptyPanel
            icon={Info}
            title={t("scan.list.emptyTitle")}
            body={t("scan.list.emptyBody")}
          />
        ) : (
          <div className="space-y-2">
            {scans.map((scan) => (
              <Card
                key={scan.scan_id}
                interactive
                className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden p-4"
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-3 left-0 w-1 rounded-full ${scanStatusAccent(scan.status)}`}
                />
                <div className="flex min-w-0 items-center gap-3">
                  <StatusBadge
                    tone={scanStatusTone(scan.status)}
                    label={getScanStatusLabel(scan.status, language)}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs text-ink-200">
                      {scan.scan_id}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {scan.scannedAt
                        ? formatDateTime(scan.scannedAt, language)
                        : t("common.notProvided")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="secondary" size="sm">
                    <Link to={`/scan/${encodeURIComponent(scan.scan_id)}`}>
                      {t("scan.list.viewResults")}
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link
                      to={`/devices?scan_id=${encodeURIComponent(scan.scan_id)}`}
                    >
                      {t("scan.list.viewDevices")}
                    </Link>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Dialog
        open={isConfirmOpen}
        onOpenChange={(open) => {
          setIsConfirmOpen(open);
          if (!open) {
            setAuthorized(false);
            setStartError(null);
          }
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="sm:max-w-lg"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            startButtonRef.current?.focus();
          }}
        >
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-400/10 text-amber-300 ring-1 ring-inset ring-amber-400/20">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <DialogHeader className="flex-1">
              <DialogTitle>{t("scan.live.confirmTitle")}</DialogTitle>
              <DialogDescription>
                {t("scan.live.confirmDescription")}
              </DialogDescription>
            </DialogHeader>
          </div>

          <ul className="space-y-2.5 text-sm leading-relaxed text-ink-300">
            <li className="flex items-start gap-2.5">
              <ShieldAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              {t("scan.live.pointOwnership")}
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-aqua-300"
                aria-hidden="true"
              />
              {t("scan.live.pointAuthorized")}
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-aqua-300"
                aria-hidden="true"
              />
              {t("scan.live.pointGuardrails")}
            </li>
          </ul>

          <div className="rounded-xl border border-line/70 bg-night-800/50 p-3.5">
            <p className="cq-eyebrow">{t("scan.live.targetTitle")}</p>
            {isNetworkLoading ? (
              <p className="mt-2 text-sm text-ink-400">
                {t("scan.live.detecting")}
              </p>
            ) : networkInfo ? (
              <dl className="mt-2 space-y-1.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-500">
                    {t("scan.live.target")}
                  </dt>
                  <dd className="font-mono text-xs text-ink-100">
                    {networkInfo.subnet || t("common.notProvided")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-500">
                    {t("scan.live.interface")}
                  </dt>
                  <dd className="text-ink-200">
                    {networkInfo.interfaceName || t("common.notProvided")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-500">{t("scan.live.ssid")}</dt>
                  <dd className="truncate text-ink-200">
                    {networkInfo.ssid || t("common.notProvided")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-500">
                    {t("scan.live.localIp")}
                  </dt>
                  <dd className="font-mono text-xs text-ink-200">
                    {networkInfo.localIp || t("common.notProvided")}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-2 text-sm text-berry-400">
                {networkError
                  ? t("scan.live.targetUnavailable")
                  : t("scan.live.targetMissing")}
              </p>
            )}
            {networkInfo && !networkInfo.subnet ? (
              <p className="mt-2 text-sm text-berry-400">
                {t("scan.live.targetMissing")}
              </p>
            ) : null}
            <p className="mt-2 text-[11px] leading-relaxed text-ink-500">
              {t("scan.live.targetHint")}
            </p>
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-line/70 bg-night-800/50 p-3.5">
            <input
              type="checkbox"
              checked={authorized}
              onChange={(event) => setAuthorized(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-line bg-night-900 accent-aqua-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400/70"
            />
            <span className="text-sm leading-relaxed text-ink-200">
              {t("scan.live.authorization")}
            </span>
          </label>

          {startError ? (
            <Notification
              tone={startError.tone}
              title={startError.title}
              body={startError.body}
              detail={startError.detail}
            />
          ) : null}

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isStarting}>
                {t("scan.live.cancel")}
              </Button>
            </DialogClose>
            <Button
              type="button"
              onClick={() => void handleStartLive()}
              disabled={
                !authorized ||
                isStarting ||
                isNetworkLoading ||
                !networkInfo?.subnet
              }
            >
              {isStarting ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Play aria-hidden="true" />
              )}
              {isStarting
                ? t("scan.live.starting")
                : t("scan.live.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
