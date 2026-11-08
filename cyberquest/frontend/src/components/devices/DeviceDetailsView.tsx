import { ArrowLeft, Info, Network } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "../../hooks/useTranslation";
import { compareDevicePorts, maskMacAddress } from "../../lib/devices";
import { formatDateTime, localizeText } from "../../lib/format";
import { getSeverityLabel, sortFindingsBySeverity } from "../../lib/labels";
import type {
  AppMode,
  Device,
  ScanResult,
  SecurityFinding,
} from "../../types";
import { DeviceIcon } from "../common/DeviceIcon";
import { severityTone, StatusBadge } from "../common/StatusBadge";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { DeviceRiskBadge } from "./DeviceRiskBadge";

const HEAD_CLASS =
  "px-4 py-3.5 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500";

const SEVERITY_ACCENTS: Record<string, string> = {
  critical: "bg-berry-400",
  high: "bg-amber-300",
  medium: "bg-violette-400",
  low: "bg-aqua-400",
  info: "bg-ink-400",
};

interface DeviceDetailsViewProps {
  scan: ScanResult;
  device: Device;
  mode: AppMode;
  backTo: string;
}

export function DeviceDetailsView({
  scan,
  device,
  mode,
  backTo,
}: DeviceDetailsViewProps) {
  const { t, language } = useTranslation();
  const ports = [...(device.ports ?? [])].sort(compareDevicePorts);
  const findings = sortFindingsBySeverity(
    scan.findings.filter((finding) => finding.deviceId === device.id),
  );
  const maskedMac = maskMacAddress(device.macAddress);
  const lastSeen = device.lastSeen
    ? formatDateTime(device.lastSeen, language)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to={backTo}>
            <ArrowLeft aria-hidden="true" />
            {t("devices.backToDevices")}
          </Link>
        </Button>
        <p className="cq-eyebrow">{t("devices.detailsTitle")}</p>
      </div>

      <Card className="cq-hero-card relative overflow-hidden p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-violette-500/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-aqua-400/20 to-violette-500/15 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <DeviceIcon category={device.category} className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-semibold tracking-tight text-white">
                {device.name}
              </h2>
              <p className="mt-1 truncate text-sm text-ink-500">
                {t(`device.category.${device.category}`)}
                {device.hostname ? (
                  <>
                    {" · "}
                    <span className="font-mono">{device.hostname}</span>
                  </>
                ) : null}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <DeviceRiskBadge risk={device.risk} />
                <Badge variant="outline">
                  {t("devices.findingsTitle")}: {findings.length}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <h3 className="relative mt-6 cq-eyebrow">
          {t("devices.informationTitle")}
        </h3>
        <dl className="relative mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoField
            label={t("devices.ip")}
            value={device.ipAddress || t("common.notProvided")}
            mono
          />
          <InfoField
            label={t("devices.hostname")}
            value={device.hostname || t("devices.hostnameUnknown")}
            mono
          />
          <InfoField
            label={t("devices.type")}
            value={t(`device.category.${device.category}`)}
          />
          <InfoField
            label={t("devices.mac")}
            value={maskedMac || t("common.notProvided")}
            hint={t("devices.macMaskedNote")}
            mono
          />
          <InfoField
            label={t("devices.vendor")}
            value={device.vendor || t("common.notProvided")}
          />
          <InfoField
            label={t("devices.model")}
            value={device.model || t("common.notProvided")}
          />
          <InfoField
            label={t("devices.os")}
            value={device.os || t("common.notProvided")}
          />
          <InfoField
            label={t("devices.lastSeen")}
            value={lastSeen || t("common.notProvided")}
          />
          <InfoField label={t("devices.scan")} value={scan.scan_id} mono />
        </dl>
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <Network className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-white">
                {t("devices.portsTitle")}
              </h2>
              <p className="mt-0.5 text-sm text-ink-500">
                {t("devices.portsSubtitle")}
              </p>
            </div>
          </div>
          <Badge variant="outline">{ports.length}</Badge>
        </div>

        {ports.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
              <caption className="sr-only">{t("devices.portsTitle")}</caption>
              <thead className="border-b border-line/70 bg-night-800/60">
                <tr>
                  <th scope="col" className={HEAD_CLASS}>
                    {t("devices.col.port")}
                  </th>
                  <th scope="col" className={HEAD_CLASS}>
                    {t("devices.col.protocol")}
                  </th>
                  <th scope="col" className={HEAD_CLASS}>
                    {t("devices.col.service")}
                  </th>
                  <th scope="col" className={HEAD_CLASS}>
                    {t("devices.col.version")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/50">
                {ports.map((port, index) => (
                  <tr
                    key={`${port.port}-${port.protocol}-${index}`}
                    className="transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-3 font-mono text-ink-100">
                      {port.port}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md border border-line/60 bg-night-800/50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-300">
                        {port.protocol || t("common.notProvided")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-200">
                      {port.service || t("devices.notDetected")}
                    </td>
                    <td className="px-4 py-3 text-ink-300">
                      {port.version || t("common.notProvided")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-ink-500">
            {t("devices.portsEmpty")}
          </p>
        )}
      </Card>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="cq-eyebrow">
              {t(
                mode === "family"
                  ? "header.familySpace"
                  : "header.enterpriseSpace",
              )}
            </p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
              {t("devices.findingsTitle")}
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              {t("devices.findingsSubtitle")}
            </p>
          </div>
          {findings.length > 0 ? (
            <Badge variant="outline">{findings.length}</Badge>
          ) : null}
        </div>

        {findings.length === 0 ? (
          <Card className="flex items-start gap-4 p-6">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <Info className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-sm leading-relaxed text-ink-300">
              {t("devices.findingsEmpty")}
            </p>
          </Card>
        ) : (
          findings.map((finding) => (
            <DeviceFinding key={finding.id} finding={finding} mode={mode} />
          ))
        )}
      </section>
    </div>
  );
}

function InfoField({
  label,
  value,
  mono,
  hint,
}: {
  label: string;
  value: string;
  mono?: boolean;
  hint?: string;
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
      {hint ? (
        <p className="mt-1 text-[9px] text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}

function DeviceFinding({
  finding,
  mode,
}: {
  finding: SecurityFinding;
  mode: AppMode;
}) {
  const { t, language } = useTranslation();
  const title =
    mode === "family"
      ? localizeText(finding.familyTitle, language) ||
        localizeText(finding.title, language)
      : localizeText(finding.title, language);
  const description =
    mode === "family"
      ? localizeText(finding.familyDescription, language) ||
        localizeText(finding.description, language)
      : localizeText(finding.description, language);
  const explanation = localizeText(finding.explanation, language);
  const recommendation =
    mode === "family"
      ? localizeText(finding.familyRecommendation, language) ||
        localizeText(finding.recommendation, language)
      : localizeText(finding.recommendation, language);
  const accent =
    SEVERITY_ACCENTS[finding.severity.toLowerCase()] ?? "bg-ink-400";

  return (
    <Card className="relative overflow-hidden p-5 sm:p-6">
      <span
        aria-hidden="true"
        className={`absolute inset-y-4 left-0 w-1 rounded-r-full ${accent}`}
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          tone={severityTone(finding.severity)}
          label={getSeverityLabel(finding.severity, language, mode)}
        />
        {mode === "enterprise" && finding.code ? (
          <Badge variant="outline" className="font-mono text-[10px]">
            {finding.code}
          </Badge>
        ) : null}
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-white">
        {title || t("findings.detailsUnavailable")}
      </h3>
      {description ? (
        <p className="mt-2 text-sm leading-relaxed text-ink-300">
          {description}
        </p>
      ) : null}

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-line/60 bg-night-800/40 p-3.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-500">
            {t("devices.explanation")}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-200">
            {explanation || t("devices.noExplanation")}
          </p>
        </div>
        {finding.evidence ? (
          <div className="rounded-xl border border-line/60 bg-night-800/40 p-3.5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-500">
              {t(
                mode === "family"
                  ? "devices.evidenceFamily"
                  : "devices.evidenceEnterprise",
              )}
              {typeof finding.evidenceLine === "number"
                ? ` · ${t("finding.detail.evidenceLine")} ${finding.evidenceLine}`
                : ""}
            </p>
            <pre className="mt-1.5 whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-ink-300">{finding.evidence}</pre>
          </div>
        ) : null}
      </div>

      <div className="mt-4 rounded-2xl border border-aqua-400/25 bg-gradient-to-br from-aqua-400/10 via-transparent to-violette-500/10 p-4">
        <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
          {t("devices.remediation")}
        </p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-100">
          {recommendation || t("devices.noRemediation")}
        </p>
      </div>
    </Card>
  );
}
