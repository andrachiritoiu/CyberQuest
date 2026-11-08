import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { fetchScanDiff, type ScanDiff } from "../../services/comparisonService";
import { ComparisonChanges } from "./ComparisonChanges";
import { formatDateTime, localizeText } from "../../lib/format";
import {
  findingMatchKey,
  getSeverityLabel,
  getSecurityStatusLabel,
} from "../../lib/labels";
import type { AppMode, Device, ScanResult, SecurityFinding } from "../../types";
import { severityTone, statusTone, StatusBadge } from "../common/StatusBadge";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

const SEVERITY_ACCENTS: Record<string, string> = {
  critical: "bg-berry-400",
  high: "bg-amber-300",
  medium: "bg-violette-400",
  low: "bg-aqua-400",
  info: "bg-ink-400",
};

type FindingColumnTone = "danger" | "warning" | "success";

interface ScanComparisonProps {
  scans: ScanResult[];
  beforeId: string | null;
  afterId: string | null;
  onBeforeChange: (scanId: string) => void;
  onAfterChange: (scanId: string) => void;
  mode: AppMode;
}

function scoreOf(scan: ScanResult | null): number | null {
  return typeof scan?.score?.value === "number" ? scan.score.value : null;
}

function findingLabel(
  finding: SecurityFinding,
  language: "ro" | "en",
  mode: AppMode,
): string {
  return (
    localizeText(
      mode === "family" ? finding.familyTitle : finding.title,
      language,
    ) || localizeText(finding.title, language)
  );
}

function statusLabelFor(
  scan: ScanResult,
  language: "ro" | "en",
): string | null {
  return scan.score?.status
    ? getSecurityStatusLabel(scan.score.status, language)
    : null;
}

export function ScanComparison({
  scans,
  beforeId,
  afterId,
  onBeforeChange,
  onAfterChange,
  mode,
}: ScanComparisonProps) {
  const { t, language } = useTranslation();
  const selectedBefore =
    scans.find((scan) => scan.scan_id === beforeId) ?? scans[1] ?? null;
  const selectedAfter =
    scans.find((scan) => scan.scan_id === afterId) ?? scans[0] ?? null;
  const fetchBeforeId = selectedBefore?.scan_id ?? null;
  const fetchAfterId = selectedAfter?.scan_id ?? null;
  const [scanDiff, setScanDiff] = useState<ScanDiff | null>(null);
  const [diffLoading, setDiffLoading] = useState(false);
  const [diffError, setDiffError] = useState(false);

  useEffect(() => {
    if (!fetchBeforeId || !fetchAfterId || fetchBeforeId === fetchAfterId) {
      setScanDiff(null);
      setDiffError(false);
      setDiffLoading(false);
      return;
    }
    const controller = new AbortController();
    setDiffLoading(true);
    setDiffError(false);
    fetchScanDiff(fetchBeforeId, fetchAfterId, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setScanDiff(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setScanDiff(null);
          setDiffError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDiffLoading(false);
      });
    return () => controller.abort();
  }, [fetchBeforeId, fetchAfterId]);

  if (scans.length < 2) {
    return (
      <Card className="p-5 sm:p-6">
        <p className="cq-eyebrow">{t("history.compare.eyebrow")}</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
          {t("history.compare.unavailableTitle")}
        </h2>
        <p className="mt-2 text-sm text-ink-400">
          {t("history.compare.unavailableBody")}
        </p>
      </Card>
    );
  }

  const before = selectedBefore;
  const after = selectedAfter;
  const beforeScore = scoreOf(before);
  const afterScore = scoreOf(after);
  const diff =
    beforeScore !== null && afterScore !== null
      ? afterScore - beforeScore
      : null;

  const beforeFindings = before?.findings ?? [];
  const afterFindings = after?.findings ?? [];
  const beforeById = new Map(
    beforeFindings.map((finding) => [findingMatchKey(finding), finding]),
  );
  const afterById = new Map(
    afterFindings.map((finding) => [findingMatchKey(finding), finding]),
  );
  const newFindings = afterFindings.filter(
    (finding) => !beforeById.has(findingMatchKey(finding)),
  );
  const persistentFindings = afterFindings.filter((finding) =>
    beforeById.has(findingMatchKey(finding)),
  );
  const afterDeviceIds = new Set(
    (after?.devices ?? []).map((device) => device.id),
  );
  const noLongerFindings = beforeFindings.filter(
    (finding) =>
      !afterById.has(findingMatchKey(finding)) &&
      afterDeviceIds.has(finding.deviceId ?? ""),
  );
  const unverifiedFindings = beforeFindings.filter(
    (finding) =>
      !afterById.has(findingMatchKey(finding)) &&
      !afterDeviceIds.has(finding.deviceId ?? ""),
  );

  const plural = (
    oneKey: Parameters<typeof t>[0],
    otherKey: Parameters<typeof t>[0],
    count: number,
  ) => t(count === 1 ? oneKey : otherKey, { count });

  const heading =
    diff === null
      ? t("history.compare.scoresUnavailable")
      : diff > 0
        ? t("history.compare.improvement")
        : diff < 0
          ? t("history.compare.decline")
          : t("history.compare.noChange");

  const diffLabel =
    diff === null
      ? null
      : t("history.compare.points", {
          points: `${diff > 0 ? "+" : ""}${diff}`,
        });
  const DiffIcon =
    diff === null || diff === 0 ? Minus : diff > 0 ? TrendingUp : TrendingDown;
  const diffVariant =
    diff === null || diff === 0
      ? "outline"
      : diff > 0
        ? "success"
        : "destructive";

  const beforeDevices = new Map(
    (before?.devices ?? []).map((device) => [device.id, device]),
  );
  const afterDevices = new Map(
    (after?.devices ?? []).map((device) => [device.id, device]),
  );

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="cq-eyebrow">{t("history.compare.eyebrow")}</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
            {t("history.compare.title")}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("history.compare.subtitle")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={diffVariant}>
            <DiffIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {diffLabel ?? t("history.compare.scoresUnavailable")}
          </Badge>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="cq-eyebrow mb-1 block">
            {t("history.compare.selectBefore")}
          </span>
          <select
            value={before?.scan_id ?? ""}
            onChange={(event) => onBeforeChange(event.target.value)}
            className="focus-ring min-h-10 w-full rounded-xl border border-line/80 bg-night-800/60 px-3 text-sm text-ink-100"
          >
            {scans.map((scan) => (
              <option key={scan.scan_id} value={scan.scan_id}>
                {formatDateTime(scan.meta.scannedAt, language)} ·{" "}
                {scoreOf(scan) ?? "—"}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="cq-eyebrow mb-1 block">
            {t("history.compare.selectAfter")}
          </span>
          <select
            value={after?.scan_id ?? ""}
            onChange={(event) => onAfterChange(event.target.value)}
            className="focus-ring min-h-10 w-full rounded-xl border border-line/80 bg-night-800/60 px-3 text-sm text-ink-100"
          >
            {scans.map((scan) => (
              <option key={scan.scan_id} value={scan.scan_id}>
                {formatDateTime(scan.meta.scannedAt, language)} ·{" "}
                {scoreOf(scan) ?? "—"}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-4 text-base font-semibold text-white">{heading}</p>

      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
        <ScorePanel
          label={t("history.compare.before")}
          scan={before}
          score={beforeScore}
        />
        <div className="flex min-w-0 items-center justify-center gap-2">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-line/70 bg-night-800/50 text-aqua-300">
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </span>
          {diffLabel ? (
            <Badge variant={diffVariant} className="lg:hidden">
              {diffLabel}
            </Badge>
          ) : null}
        </div>
        <ScorePanel
          label={t("history.compare.after")}
          scan={after}
          score={afterScore}
        />
      </div>

      <ComparisonChanges
        diff={scanDiff}
        devicesBefore={before?.devices.length ?? 0}
        devicesAfter={after?.devices.length ?? 0}
        mode={mode}
        loading={diffLoading}
        error={diffError}
      />

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full border border-mint-400/25 bg-mint-400/10 px-3 py-1 text-xs font-medium text-mint-400">
          {plural(
            "history.compare.noLongerCountOne",
            "history.compare.noLongerCountOther",
            noLongerFindings.length,
          )}
        </span>
        <span className="rounded-full border border-violette-400/25 bg-violette-400/10 px-3 py-1 text-xs font-medium text-violette-300">
          {plural(
            "history.compare.newCountOne",
            "history.compare.newCountOther",
            newFindings.length,
          )}
        </span>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <FindingsColumn
          title={t("history.compare.newTitle")}
          hint={t(
            mode === "family"
              ? "history.compare.newHintFamily"
              : "history.compare.newHintEnterprise",
          )}
          empty={t("history.compare.newEmpty")}
          tone="danger"
          findings={newFindings}
          devices={afterDevices}
          mode={mode}
        />
        <FindingsColumn
          title={t("history.compare.persistentTitle")}
          hint={t(
            mode === "family"
              ? "history.compare.persistentHintFamily"
              : "history.compare.persistentHintEnterprise",
          )}
          empty={t("history.compare.persistentEmpty")}
          tone="warning"
          findings={persistentFindings}
          devices={afterDevices}
          mode={mode}
        />
        <FindingsColumn
          title={t("history.compare.noLongerTitle")}
          hint={t(
            mode === "family"
              ? "history.compare.noLongerHintFamily"
              : "history.compare.noLongerHintEnterprise",
          )}
          empty={t("history.compare.noLongerEmpty")}
          tone="success"
          findings={noLongerFindings}
          devices={beforeDevices}
          mode={mode}
        />
      </div>

      {unverifiedFindings.length > 0 ? (
        <div
          className="mt-4 rounded-2xl border border-amber-400/25 bg-amber-400/[0.04] p-4"
          data-testid="unverified-findings"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              {t("history.compare.unverifiedTitle")}
            </h3>
            <Badge variant="outline">{unverifiedFindings.length}</Badge>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
            {t("history.compare.unverifiedHint")}
          </p>
          <ul className="mt-2 space-y-1">
            {unverifiedFindings.map((finding) => (
              <li
                key={finding.id}
                className="truncate text-xs text-ink-200"
              >
                {findingLabel(finding, language, mode)}
                {mode === "enterprise" && finding.code ? (
                  <span className="ml-2 font-mono text-[9px] text-ink-500">
                    {finding.code}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 rounded-xl border border-line/60 bg-night-800/40 p-3 text-xs leading-relaxed text-ink-400">
        {t("history.compare.noLongerNote")}
      </p>
    </Card>
  );
}

function ScorePanel({
  label,
  scan,
  score,
}: {
  label: string;
  scan: ScanResult | null;
  score: number | null;
}) {
  const { t, language } = useTranslation();
  const status = scan?.score?.status
    ? statusLabelFor(scan, language)
    : null;

  return (
    <div className="min-w-0 rounded-2xl border border-line/60 bg-night-800/40 p-4">
      <p className="cq-eyebrow">{label}</p>
      <div className="mt-1 flex flex-wrap items-end gap-2">
        <p className="text-3xl font-semibold tracking-tight text-white">
          {score !== null ? score : "—"}
          <span className="text-sm text-ink-500"> / 100</span>
        </p>
        {status ? (
          <StatusBadge tone={statusTone(scan?.score?.status ?? "")} label={status} />
        ) : null}
      </div>
      <p className="mt-2 text-xs text-ink-400">
        {scan ? formatDateTime(scan.meta.scannedAt, language) : "—"}
      </p>
      <p className="mt-1 text-xs text-ink-400">
        {t("history.table.findings")}:{" "}
        {scan?.findingSummary.total ?? "—"}
      </p>
    </div>
  );
}

function FindingsColumn({
  title,
  hint,
  empty,
  tone,
  findings,
  devices,
  mode,
}: {
  title: string;
  hint: string;
  empty: string;
  tone: FindingColumnTone;
  findings: SecurityFinding[];
  devices: Map<string, Device>;
  mode: AppMode;
}) {
  const { t, language } = useTranslation();
  const toneClasses: Record<FindingColumnTone, string> = {
    danger: "border-berry-400/25 bg-berry-400/[0.04]",
    warning: "border-amber-400/25 bg-amber-400/[0.04]",
    success: "border-mint-400/25 bg-mint-400/[0.04]",
  };

  return (
    <div
      className={`rounded-2xl border p-3.5 ${toneClasses[tone]}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <Badge variant="outline">{findings.length}</Badge>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-ink-500">{hint}</p>
      <div className="mt-3 space-y-2">
        {findings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line/70 bg-night-800/30 p-3 text-xs text-ink-500">
            {empty}
          </p>
        ) : (
          findings.map((finding) => {
            const device = finding.deviceId
              ? devices.get(finding.deviceId)
              : undefined;
            const accent =
              SEVERITY_ACCENTS[finding.severity.toLowerCase()] ?? "bg-ink-400";
            return (
              <div
                key={finding.id}
                className="relative overflow-hidden rounded-xl border border-line/60 bg-night-850/70 p-3"
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-2 left-0 w-1 rounded-r-full ${accent}`}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    tone={severityTone(finding.severity)}
                    label={getSeverityLabel(finding.severity, language, mode)}
                  />
                  {mode === "enterprise" && finding.code ? (
                    <span className="font-mono text-[9px] text-ink-500">
                      {finding.code}
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 line-clamp-2 text-xs font-medium leading-snug text-ink-100">
                  {findingLabel(finding, language, mode) ||
                    t("findings.detailsUnavailable")}
                </p>
                <p className="mt-1 truncate text-[10px] text-ink-500">
                  {device?.name ?? t("findings.noAsset")}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
