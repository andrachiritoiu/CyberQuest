import { FileCode2, Info, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { useScanTrace } from "../../hooks/useScanTrace";
import { useTranslation } from "../../hooks/useTranslation";
import { findingDevice, type DeviceMap } from "../../lib/findings";
import { formatDateTime, localizeText } from "../../lib/format";
import { getScanStatusLabel, getSeverityLabel } from "../../lib/labels";
import type { ScanResult, SecurityFinding } from "../../types";
import { DeviceIcon } from "../common/DeviceIcon";
import { severityTone, StatusBadge } from "../common/StatusBadge";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

const SEVERITY_ACCENTS: Record<string, string> = {
  critical: "bg-berry-400",
  high: "bg-amber-300",
  medium: "bg-violette-400",
  low: "bg-aqua-400",
  info: "bg-ink-400",
};

interface FindingEvidenceViewProps {
  scan: ScanResult;
  finding: SecurityFinding;
  devicesById: DeviceMap;
}

export function FindingEvidenceView({
  scan,
  finding,
  devicesById,
}: FindingEvidenceViewProps) {
  const { t, language } = useTranslation();
  const device = findingDevice(finding, devicesById);
  const { trace, isLoading: traceLoading, unavailable } = useScanTrace(
    scan.scan_id,
  );
  const title = localizeText(finding.title, language);
  const description = localizeText(finding.description, language);
  const explanation =
    localizeText(finding.explanation, language) || description;
  const recommendation = localizeText(finding.recommendation, language);
  const accent =
    SEVERITY_ACCENTS[finding.severity.toLowerCase()] ?? "bg-ink-400";
  const scanPath = `/scan/${encodeURIComponent(scan.scan_id)}`;
  const findingsPath = `/findings?scan_id=${encodeURIComponent(scan.scan_id)}`;

  const traceFinding = trace?.findings.find(
    (item) =>
      (item.evidenceId !== null && item.evidenceId === finding.id) ||
      (item.code === finding.code &&
        item.ip === (finding.deviceId ?? "") &&
        (item.port ?? null) === (finding.port ?? null) &&
        (item.protocol ?? null) === (finding.protocol ?? null)),
  );

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden p-6">
        <span
          aria-hidden="true"
          className={`absolute inset-y-5 left-0 w-1 rounded-r-full ${accent}`}
        />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="cq-eyebrow">{t("finding.detail.kicker")}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
              {title || t("findings.detailsUnavailable")}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge
                tone={severityTone(finding.severity)}
                label={getSeverityLabel(
                  finding.severity,
                  language,
                  "enterprise",
                )}
              />
              {finding.code ? (
                <Badge variant="outline" className="font-mono text-[10px]">
                  {finding.code}
                </Badge>
              ) : null}
              {typeof finding.points === "number" ? (
                <Badge variant="outline" className="font-mono text-[10px]">
                  {t("finding.detail.points")}: {finding.points}
                </Badge>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={scanPath}>{t("finding.detail.viewScan")}</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to={`${scanPath}#trace`}>
                {t("finding.detail.viewTrace")}
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-line/60 bg-night-800/40 p-3.5">
          {device ? (
            <>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-night-800 text-ink-300 ring-1 ring-inset ring-line/60">
                <DeviceIcon category={device.category} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">
                  {device.name}
                </p>
                <p className="truncate font-mono text-[11px] text-ink-500">
                  {[device.ipAddress, device.hostname]
                    .filter(Boolean)
                    .join(" · ") || t("common.notProvided")}
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-ink-400">{t("findings.noAsset")}</p>
          )}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="cq-eyebrow">{t("finding.detail.scanInfo")}</h2>
        <dl className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoField label={t("history.table.scanId")} value={scan.scan_id} mono />
          <InfoField
            label={t("finding.detail.scanStatus")}
            value={getScanStatusLabel(scan.status, language)}
          />
          <InfoField
            label={t("findings.page.ipColumn")}
            value={device?.ipAddress || finding.deviceId || t("common.notProvided")}
            mono
          />
          <InfoField
            label={t("finding.detail.port")}
            value={
              typeof finding.port === "number"
                ? String(finding.port)
                : t("common.notProvided")
            }
            mono
          />
          <InfoField
            label={t("finding.detail.protocol")}
            value={finding.protocol || t("common.notProvided")}
            mono
          />
          <InfoField
            label={t("finding.detail.evidenceLine")}
            value={
              typeof finding.evidenceLine === "number"
                ? String(finding.evidenceLine)
                : t("common.notProvided")
            }
            mono
          />
          <InfoField
            label={t("finding.detail.scanDate")}
            value={
              scan.meta.scannedAt
                ? formatDateTime(scan.meta.scannedAt, language)
                : t("common.notProvided")
            }
          />
          <InfoField
            label={t("finding.detail.scanFile")}
            value={scan.file || t("common.notProvided")}
            mono
          />
          <InfoField
            label={t("finding.detail.scanSource")}
            value={scan.source || t("common.notProvided")}
            mono
          />
        </dl>
        {scan.file ? (
          <p className="mt-3 text-[10px] text-ink-500">
            {t("finding.detail.untrustedFileNote")}
          </p>
        ) : null}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-white">
            <Info className="h-4 w-4 text-aqua-300" aria-hidden="true" />
            {t("finding.detail.description")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">
            {description || t("finding.detail.descriptionUnavailable")}
          </p>
        </Card>
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-white">
            <ShieldAlert className="h-4 w-4 text-aqua-300" aria-hidden="true" />
            {t("finding.detail.explanation")}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">
            {explanation || t("devices.noExplanation")}
          </p>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-white">
          <FileCode2 className="h-4 w-4 text-aqua-300" aria-hidden="true" />
          {t("finding.detail.evidence")}
        </h2>
        {finding.evidence ? (
          <pre className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-line/60 bg-night-850/70 p-3.5 font-mono text-[11px] leading-relaxed text-ink-200">
            {finding.evidence}
          </pre>
        ) : (
          <p className="mt-2 text-sm text-ink-400">
            {t("finding.detail.evidenceUnavailable")}
          </p>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold tracking-tight text-white">
          {t("finding.detail.xmlExcerpt")}
        </h2>
        {traceLoading ? (
          <p className="mt-2 text-sm text-ink-400">
            {t("finding.detail.xmlPending")}
          </p>
        ) : traceFinding?.xmlExcerpt ? (
          <>
            {typeof traceFinding.evidenceLine === "number" ? (
              <p className="mt-1 font-mono text-[10px] text-ink-500">
                {t("finding.detail.evidenceLine")}:{" "}
                {traceFinding.evidenceLine}
              </p>
            ) : null}
            <pre className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-line/60 bg-night-850/70 p-3.5 font-mono text-[11px] leading-relaxed text-ink-200">
              {traceFinding.xmlExcerpt}
            </pre>
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-400">
            {unavailable
              ? t("finding.detail.xmlUnavailable")
              : t("finding.detail.xmlNotLocated")}
          </p>
        )}
      </Card>

      <Card className="p-6">
        <h2 className="text-base font-semibold tracking-tight text-white">
          {t("finding.detail.remediation")}
        </h2>
        {recommendation ? (
          <p className="mt-2 text-sm leading-relaxed text-ink-100">
            {recommendation}
          </p>
        ) : (
          <p className="mt-2 text-sm text-ink-400">
            {t("finding.detail.remediationUnavailable")}
          </p>
        )}
        {finding.steps ? (
          <div className="mt-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
              {t("finding.detail.steps")}
            </p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-300">
              {finding.steps[language].map((step, index) => (
                <li key={`${index}-${step}`}>{step}</li>
              ))}
            </ol>
          </div>
        ) : null}
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to={findingsPath}>{t("finding.detail.back")}</Link>
        </Button>
      </div>
    </div>
  );
}

function InfoField({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-3">
      <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
        {label}
      </dt>
      <dd
        className={`mt-1 break-words text-sm text-ink-100 ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
