import type { ReactNode } from "react";
import { ShieldQuestion, Sparkles } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { localizeText } from "../../lib/format";
import { getSeverityLabel } from "../../lib/labels";
import { selectPriorityDevice } from "../../lib/priority";
import type { AppMode, ScanResult } from "../../types";
import { DeviceIcon } from "../common/DeviceIcon";
import { severityTone, StatusBadge } from "../common/StatusBadge";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

const SEVERITY_ACCENTS: Record<string, string> = {
  critical: "bg-berry-400",
  high: "bg-amber-300",
  medium: "bg-violette-400",
  low: "bg-aqua-400",
  info: "bg-ink-400",
};

interface PriorityDeviceCardProps {
  scan: ScanResult;
  mode: AppMode;
}

export function PriorityDeviceCard({ scan, mode }: PriorityDeviceCardProps) {
  const { t, language } = useTranslation();
  const priority = selectPriorityDevice(scan);
  const kicker =
    mode === "family"
      ? t("priority.kickerFamily")
      : t("priority.kickerEnterprise");
  const accent =
    priority.kind === "available"
      ? (SEVERITY_ACCENTS[priority.finding.severity.toLowerCase()] ??
        "bg-ink-400")
      : "bg-line";

  return (
    <Card className="relative flex h-full flex-col overflow-hidden p-6">
      <span
        aria-hidden="true"
        className={`absolute inset-y-5 left-0 w-1 rounded-r-full ${accent}`}
      />

      <div className="flex items-center justify-between gap-3">
        <p className="cq-eyebrow">{kicker}</p>
        {mode === "family" ? (
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-violette-400/10 px-2 text-violette-300 ring-1 ring-inset ring-violette-400/20">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
          </span>
        ) : (
          <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-lg border border-line/70 bg-night-800/50 px-1.5 font-mono text-[10px] text-ink-400">
            01
          </span>
        )}
      </div>

      {priority.kind === "available" ? (
        <>
          <div className="mt-4 flex min-w-0 items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400/15 to-violette-500/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <DeviceIcon
                category={priority.device.category}
                className="h-6 w-6"
              />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-xl font-semibold tracking-tight text-white">
                {priority.device.name}
              </h3>
              <p className="truncate text-xs text-ink-500">
                {t(`device.category.${priority.device.category}`)}
                {priority.device.hostname ? (
                  <>
                    {" · "}
                    <span className="font-mono">
                      {priority.device.hostname}
                    </span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={severityTone(priority.finding.severity)}
              label={getSeverityLabel(
                priority.finding.severity,
                language,
                mode,
              )}
            />
            {mode === "enterprise" && priority.finding.code ? (
              <Badge variant="outline" className="font-mono text-[10px]">
                {priority.finding.code}
              </Badge>
            ) : null}
          </div>

          {mode === "family" ? (
            <>
              <p className="mt-3 text-sm leading-relaxed text-ink-300">
                {t("priority.familyBody")}
              </p>
              <div className="mt-auto pt-4">
                <div className="rounded-2xl border border-dashed border-aqua-400/30 bg-aqua-400/[0.06] p-3.5">
                  <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {t("priority.relatedFinding")}
                  </p>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-200">
                    {localizeText(priority.finding.familyTitle, language) ||
                      localizeText(priority.finding.title, language) ||
                      t("findings.detailsUnavailable")}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <MetaBox label={t("priority.ip")} mono>
                {priority.device.ipAddress || t("common.notProvided")}
              </MetaBox>
              <MetaBox label={t("priority.hostname")} mono>
                {priority.device.hostname || t("devices.hostnameUnknown")}
              </MetaBox>
              <MetaBox label={t("priority.type")}>
                {t(`device.category.${priority.device.category}`)}
              </MetaBox>
              <MetaBox label={t("priority.highestSeverity")}>
                <StatusBadge
                  tone={severityTone(priority.finding.severity)}
                  label={getSeverityLabel(
                    priority.finding.severity,
                    language,
                    mode,
                  )}
                />
              </MetaBox>
              <MetaBox
                label={t("priority.relatedFinding")}
                className="col-span-2"
              >
                {localizeText(priority.finding.title, language) ||
                  t("findings.detailsUnavailable")}
              </MetaBox>
            </dl>
          )}
        </>
      ) : priority.kind === "multiple" ? (
        <UnavailableState
          title={t("priority.multiple.title")}
          body={t("priority.multiple.body", {
            severity: getSeverityLabel(priority.severity, language, mode),
          })}
          devices={priority.devices.map((device) => device.name)}
          deviceLabel={t("findings.table.asset")}
        />
      ) : (
        <UnavailableState
          title={t("priority.unavailable.title")}
          body={t("priority.unavailable.body")}
        />
      )}
    </Card>
  );
}

function MetaBox({
  label,
  children,
  mono,
  className = "",
}: {
  label: string;
  children: ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-2.5 ${className}`}
    >
      <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
        {label}
      </dt>
      <dd
        className={`mt-1 break-words text-ink-200 ${
          mono ? "font-mono text-[11px]" : "text-xs"
        }`}
      >
        {children}
      </dd>
    </div>
  );
}

function UnavailableState({
  title,
  body,
  devices,
  deviceLabel,
}: {
  title: string;
  body: string;
  devices?: string[];
  deviceLabel?: string;
}) {
  return (
    <div className="mt-4 flex flex-1 flex-col">
      <div className="rounded-2xl border border-dashed border-line/80 bg-night-800/30 p-4">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/80">
          <ShieldQuestion className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-3 text-base font-semibold text-white">{title}</p>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-300">{body}</p>
        {devices && devices.length > 0 ? (
          <div className="mt-3">
            <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-500">
              {deviceLabel}
            </p>
            <ul className="mt-1.5 space-y-1 text-sm text-ink-200">
              {devices.map((device) => (
                <li key={device} className="truncate">
                  {device}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
