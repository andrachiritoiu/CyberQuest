import { ChevronRight, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "../../hooks/useTranslation";
import { findingHref } from "../../lib/findings";
import { localizeText } from "../../lib/format";
import {
  getSeverityLabel,
  isKnownSeverity,
  KNOWN_SEVERITIES,
  sortFindingsBySeverity,
} from "../../lib/labels";
import type { AppMode, ScanResult } from "../../types";
import { DeviceIcon } from "../common/DeviceIcon";
import { severityTone, StatusBadge } from "../common/StatusBadge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { FindingCard } from "./FindingCard";
import { SectionHeading } from "./SectionHeading";

const HEAD_CLASS =
  "px-4 py-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500";

const DOT_CLASSES: Record<string, string> = {
  critical: "bg-berry-400",
  high: "bg-amber-400",
  medium: "bg-violette-400",
  low: "bg-aqua-400",
  info: "bg-ink-400",
};

interface FindingsSectionProps {
  scan: ScanResult;
  mode: AppMode;
}

export function FindingsSection({ scan, mode }: FindingsSectionProps) {
  const { t, language } = useTranslation();
  const findings = sortFindingsBySeverity(scan.findings);
  const devicesById = new Map(
    scan.devices.map((device) => [device.id, device]),
  );
  const eyebrow = t(
    mode === "family" ? "header.familySpace" : "header.enterpriseSpace",
  );

  if (findings.length === 0) {
    return (
      <Card className="flex items-start gap-4 p-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
          <Info className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-white">
            {t("findings.empty.title")}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-300">
            {t("findings.empty.body")}
          </p>
        </div>
      </Card>
    );
  }

  const severityKeys = [
    ...KNOWN_SEVERITIES.filter(
      (severity) => (scan.findingSummary.bySeverity[severity] ?? 0) > 0,
    ),
    ...Object.keys(scan.findingSummary.bySeverity).filter(
      (severity) =>
        !isKnownSeverity(severity) &&
        (scan.findingSummary.bySeverity[severity] ?? 0) > 0,
    ),
  ];
  const totalSeverityCount = severityKeys.reduce(
    (total, severity) => total + (scan.findingSummary.bySeverity[severity] ?? 0),
    0,
  );

  const severityChips =
    mode === "enterprise" ? (
      <div
        role="group"
        aria-label={t("findings.severityBreakdown")}
        className="flex flex-wrap gap-2"
      >
        {severityKeys.map((severity) => (
          <span
            key={severity}
            className="inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-night-800/50 px-2.5 py-1 text-[11px] text-ink-300"
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                DOT_CLASSES[severity.toLowerCase()] ?? "bg-ink-400"
              }`}
            />
            {getSeverityLabel(severity, language, mode)}
            <span className="font-semibold text-white">
              {scan.findingSummary.bySeverity[severity]}
            </span>
          </span>
        ))}
      </div>
    ) : null;

  return (
    <section className="space-y-4">
      <SectionHeading
        eyebrow={eyebrow}
        title={t("findings.title")}
        subtitle={t("findings.subtitle", { count: findings.length })}
        action={
          mode === "enterprise" ? (
            <div className="flex flex-wrap items-center gap-2">
              {severityChips}
              <Button asChild variant="outline" size="sm">
                <Link
                  to={`/findings?scan_id=${encodeURIComponent(scan.scan_id)}`}
                >
                  {t("findings.page.openWorkspace")}
                  <ChevronRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          ) : null
        }
      />

      {mode === "enterprise" && totalSeverityCount > 0 ? (
        <div
          aria-hidden="true"
          className="flex h-2 overflow-hidden rounded-full bg-night-800/60 ring-1 ring-inset ring-line/60"
        >
          {severityKeys.map((severity) => (
            <span
              key={severity}
              className={`h-full ${
                DOT_CLASSES[severity.toLowerCase()] ?? "bg-ink-400"
              }`}
              style={{
                width: `${
                  ((scan.findingSummary.bySeverity[severity] ?? 0) /
                    totalSeverityCount) *
                  100
                }%`,
              }}
            />
          ))}
        </div>
      ) : null}

      {mode === "family" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {findings.map((finding) => (
            <FindingCard
              key={finding.id}
              finding={finding}
              device={
                finding.deviceId
                  ? devicesById.get(finding.deviceId)
                  : undefined
              }
              mode={mode}
            />
          ))}
        </div>
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{t("findings.title")}</caption>
                <thead className="border-b border-line/70 bg-night-800/60">
                  <tr>
                    <th scope="col" className={`${HEAD_CLASS} w-[10%]`}>
                      {t("findings.table.severity")}
                    </th>
                    <th scope="col" className={`${HEAD_CLASS} w-[30%]`}>
                      {t("findings.table.finding")}
                    </th>
                    <th scope="col" className={`${HEAD_CLASS} w-[19%]`}>
                      {t("findings.table.asset")}
                    </th>
                    <th scope="col" className={`${HEAD_CLASS} w-[11%]`}>
                      {t("findings.table.code")}
                    </th>
                    <th scope="col" className={`${HEAD_CLASS} w-[24%]`}>
                      {t("findings.table.recommendation")}
                    </th>
                    <th scope="col" className={`${HEAD_CLASS} w-[6%]`}>
                      {t("findings.page.actions")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/50">
                  {findings.map((finding) => {
                    const device = finding.deviceId
                      ? devicesById.get(finding.deviceId)
                      : undefined;
                    const title = localizeText(finding.title, language);
                    const description = localizeText(
                      finding.description,
                      language,
                    );
                    const recommendation = localizeText(
                      finding.recommendation,
                      language,
                    );
                    return (
                      <tr
                        key={finding.id}
                        className="align-top transition-colors hover:bg-white/[0.03]"
                      >
                        <td className="px-4 py-4">
                          <StatusBadge
                            tone={severityTone(finding.severity)}
                            label={getSeverityLabel(
                              finding.severity,
                              language,
                              mode,
                            )}
                          />
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-white">
                            {title || t("findings.detailsUnavailable")}
                          </p>
                          {description ? (
                            <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-ink-500">
                              {description}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4">
                          {device ? (
                            <div className="flex items-start gap-2">
                              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-night-800 text-ink-400 ring-1 ring-inset ring-line/60">
                                <DeviceIcon
                                  category={device.category}
                                  className="h-3.5 w-3.5"
                                />
                              </span>
                              <div className="min-w-0">
                                <p className="text-ink-200">{device.name}</p>
                                {device.hostname ? (
                                  <p className="truncate font-mono text-[11px] text-ink-500">
                                    {device.hostname}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-ink-500">
                              {t("findings.noAsset")}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <p className="break-words font-mono text-[10px] text-ink-400">
                            {finding.code || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          {recommendation ? (
                            <p className="break-words text-xs leading-relaxed text-ink-300">
                              {recommendation}
                            </p>
                          ) : (
                            <p className="text-xs text-ink-500">
                              {t("findings.noRecommendation")}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <Button asChild variant="ghost" size="sm">
                            <Link
                              to={findingHref(scan.scan_id, finding.id)}
                              aria-label={t("findings.page.viewEvidenceAria", {
                                code: finding.code || t("findings.detailsUnavailable"),
                              })}
                            >
                              <ChevronRight aria-hidden="true" />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid gap-4 lg:hidden">
            {findings.map((finding) => (
              <FindingCard
                key={finding.id}
                finding={finding}
                device={
                  finding.deviceId
                    ? devicesById.get(finding.deviceId)
                    : undefined
                }
                mode={mode}
                detailHref={findingHref(scan.scan_id, finding.id)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
