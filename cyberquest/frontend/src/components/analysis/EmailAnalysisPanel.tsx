import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import {
  Bell,
  FileText,
  LoaderCircle,
  MailWarning,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { TranslationKey } from "../../i18n";
import { useTranslation } from "../../hooks/useTranslation";
import {
  readIndicatorThreshold,
  saveIndicatorThreshold,
  type IndicatorThreshold,
} from "../../lib/indicatorThreshold";
import { formatFileSize } from "../../lib/format";
import { ApiError, localizedApiMessage } from "../../services/api";
import {
  analyzeEml,
  MAX_EML_BYTES,
  type EmlAnalysis,
} from "../../services/emlService";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmailResults } from "./EmailResults";

type FileError = "invalidType" | "empty" | "tooLarge";

const FILE_ERROR_KEYS: Record<FileError, TranslationKey> = {
  invalidType: "logsEmail.email.fileError.invalidType",
  empty: "logsEmail.email.fileError.empty",
  tooLarge: "logsEmail.email.fileError.tooLarge",
};

const ERROR_CODE_KEYS: Record<string, TranslationKey> = {
  EML_TOO_LARGE: "logsEmail.email.fileError.tooLarge",
  EML_EMPTY: "logsEmail.email.fileError.empty",
  EML_INVALID: "logsEmail.email.fileError.invalidContent",
  FILE_REQUIRED: "logsEmail.email.fileError.required",
};

function validateEmlFile(file: File): FileError | null {
  if (!file.name.trim().toLowerCase().endsWith(".eml")) {
    return "invalidType";
  }
  if (file.size === 0) {
    return "empty";
  }
  if (file.size > MAX_EML_BYTES) {
    return "tooLarge";
  }
  return null;
}

export function EmailAnalysisPanel() {
  const { t, language } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<FileError | null>(null);
  const [analysis, setAnalysis] = useState<EmlAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<Error | null>(null);
  const [threshold, setThreshold] = useState<IndicatorThreshold>(
    readIndicatorThreshold,
  );
  const [isDragging, setIsDragging] = useState(false);

  function selectFile(next: File | null) {
    setApiError(null);
    setAnalysis(null);
    setFileError(null);
    setFile(next);
    if (next) {
      setFileError(validateEmlFile(next));
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (next) {
      selectFile(next);
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isAnalyzing) {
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
    if (isAnalyzing) {
      return;
    }
    const next = event.dataTransfer.files?.[0];
    if (next) {
      selectFile(next);
    }
  }

  function clearFile() {
    selectFile(null);
    setAnalysis(null);
    setApiError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function updateThreshold(next: IndicatorThreshold) {
    setThreshold(next);
    saveIndicatorThreshold(next);
  }

  async function runAnalysis() {
    if (!file || fileError || isAnalyzing) {
      return;
    }
    setIsAnalyzing(true);
    setApiError(null);
    setAnalysis(null);
    try {
      const result = await analyzeEml(file);
      setAnalysis(result);
    } catch (cause) {
      setApiError(
        cause instanceof Error ? cause : new Error(String(cause)),
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  const apiErrorKey =
    apiError instanceof ApiError && apiError.errorCode
      ? ERROR_CODE_KEYS[apiError.errorCode]
      : undefined;
  const apiErrorMessage =
    localizedApiMessage(apiError, language) ??
    (apiErrorKey ? t(apiErrorKey) : null) ??
    (apiError ? t("logsEmail.email.errorBody") : null);
  const apiErrorDetail =
    apiError instanceof ApiError
      ? [apiError.errorCode, apiError.detail ?? apiError.message]
          .filter(Boolean)
          .join(" · ")
      : null;

  return (
    <div className="space-y-4">
      <Card className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
            <MailWarning className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-white">
              {t("logsEmail.email.panelTitle")}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-400">
              {t("logsEmail.email.panelSubtitle")}
            </p>
          </div>
        </div>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`mt-5 rounded-2xl border border-dashed p-6 text-center transition-colors ${
            isDragging
              ? "border-aqua-400/70 bg-aqua-400/[0.08]"
              : "border-line/80 bg-gradient-to-br from-aqua-400/[0.04] via-night-800/30 to-violette-500/[0.05] hover:border-aqua-400/40"
          }`}
        >
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-medium text-ink-100">
            {t("logsEmail.email.dropTitle")}
          </p>
          <p
            id="eml-file-hint"
            className="mt-1 text-xs text-ink-500"
          >
            {t("logsEmail.email.dropHint", {
              size: formatFileSize(MAX_EML_BYTES, language),
            })}
          </p>
          <input
            ref={inputRef}
            id="eml-file-input"
            type="file"
            accept=".eml,message/rfc822"
            onChange={handleFileChange}
            className="sr-only"
            tabIndex={-1}
            aria-label={t("logsEmail.email.choose")}
            aria-describedby={
              fileError ? "eml-file-hint eml-file-error" : "eml-file-hint"
            }
          />
          <Button
            type="button"
            variant="secondary"
            className="mt-4"
            disabled={isAnalyzing}
            onClick={() => inputRef.current?.click()}
          >
            <FileText aria-hidden="true" />
            {t("logsEmail.email.choose")}
          </Button>
        </div>

        {file ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/60 bg-night-800/40 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="truncate font-mono text-xs text-ink-100">
                {file.name}
              </p>
              <p className="text-[10px] text-ink-500">
                {formatFileSize(file.size, language)}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("logsEmail.email.remove")}
              disabled={isAnalyzing}
              onClick={clearFile}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        ) : null}

        {fileError ? (
          <p
            id="eml-file-error"
            role="alert"
            className="mt-2 text-sm text-berry-400"
          >
            {t(FILE_ERROR_KEYS[fileError])}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            disabled={!file || Boolean(fileError) || isAnalyzing}
            onClick={() => {
              void runAnalysis();
            }}
          >
            {isAnalyzing ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck aria-hidden="true" />
            )}
            {isAnalyzing
              ? t("logsEmail.email.analyzing")
              : t("logsEmail.email.analyze")}
          </Button>
          {analysis ? (
            <Button type="button" variant="outline" onClick={clearFile}>
              {t("logsEmail.email.analyzeAnother")}
            </Button>
          ) : null}
        </div>

        {isAnalyzing ? (
          <p
            role="status"
            aria-live="polite"
            className="mt-3 text-sm text-ink-400"
          >
            {t("logsEmail.email.analyzingStatus")}
          </p>
        ) : null}

        {apiError ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-berry-400/30 bg-berry-400/[0.07] p-3.5"
          >
            <p className="text-sm font-semibold text-white">
              {t("logsEmail.email.errorTitle")}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-300">
              {apiErrorMessage}
            </p>
            {apiErrorDetail ? (
              <p className="mt-2 break-words rounded-lg border border-line/60 bg-night-900/50 px-2.5 py-1.5 font-mono text-[10px] text-ink-500">
                {apiErrorDetail}
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="mt-4 rounded-xl border border-line/60 bg-night-800/40 px-3 py-2 text-[10px] leading-relaxed text-ink-500">
          {t("logsEmail.email.privacyNote")}
        </p>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violette-400/10 text-violette-300 ring-1 ring-inset ring-violette-400/20">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold tracking-tight text-white">
              {t("logsEmail.threshold.title")}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-400">
              {t("logsEmail.threshold.description")}
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="indicator-threshold"
                  className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500"
                >
                  {t("logsEmail.threshold.label")}
                </label>
                <select
                  id="indicator-threshold"
                  value={threshold}
                  onChange={(event) =>
                    updateThreshold(
                      event.target.value as IndicatorThreshold,
                    )
                  }
                  className="focus-ring h-10 min-w-48 rounded-xl border border-line/80 bg-night-850/80 px-3 text-sm text-ink-100"
                >
                  <option value="high">
                    {t("logsEmail.email.strength.high")}
                  </option>
                  <option value="medium">
                    {t("logsEmail.email.strength.medium")}
                  </option>
                  <option value="low">
                    {t("logsEmail.email.strength.low")}
                  </option>
                </select>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/notifications">
                  {t("logsEmail.threshold.openNotifications")}
                </Link>
              </Button>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-ink-500">
              {t("logsEmail.threshold.localNote")}
            </p>
          </div>
        </div>
      </Card>

      {analysis ? (
        <EmailResults
          analysis={analysis}
          threshold={threshold}
          fileName={file?.name ?? ""}
          fileSize={file?.size ?? 0}
        />
      ) : (
        <Card className="flex items-start gap-3 p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/80">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-white">
              {t("logsEmail.email.noResultTitle")}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-400">
              {t("logsEmail.email.noResultBody")}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
