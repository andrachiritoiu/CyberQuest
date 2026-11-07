import { ShieldCheck, ShieldQuestion, Sparkles } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { localizeText } from "../../lib/format";
import { getSeverityLabel } from "../../lib/labels";
import { selectFirstAction } from "../../lib/priority";
import type { AppMode, ScanResult } from "../../types";
import { severityTone, StatusBadge } from "../common/StatusBadge";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";

interface FirstActionCardProps {
  scan: ScanResult;
  mode: AppMode;
}

export function FirstActionCard({ scan, mode }: FirstActionCardProps) {
  const { t, language } = useTranslation();
  const action = selectFirstAction(scan, language, mode);
  const kicker =
    mode === "family" ? t("action.kickerFamily") : t("action.kickerEnterprise");

  return (
    <Card className="relative flex h-full flex-col overflow-hidden p-6">
      <span
        aria-hidden="true"
        className="absolute inset-y-5 left-0 w-1 rounded-r-full bg-gradient-to-b from-aqua-400 to-violette-400"
      />

      <div className="flex items-center justify-between gap-3">
        <p className="cq-eyebrow">{kicker}</p>
        {mode === "family" ? (
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-aqua-400/10 px-2 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
          </span>
        ) : (
          <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-lg border border-line/70 bg-night-800/50 px-1.5 font-mono text-[10px] text-ink-400">
            01
          </span>
        )}
      </div>

      {action ? (
        mode === "family" ? (
          <>
            <div className="mt-4 rounded-2xl border border-aqua-400/25 bg-gradient-to-br from-aqua-400/10 via-transparent to-violette-500/10 p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                {t("action.recommended")}
              </p>
              <h3 className="mt-1.5 text-lg font-semibold leading-snug tracking-tight text-white">
                {action.recommendation}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-300">
                {localizeText(action.finding.familyDescription, language) ||
                  localizeText(action.finding.familyTitle, language) ||
                  localizeText(action.finding.title, language) ||
                  t("findings.detailsUnavailable")}
              </p>
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
              <StatusBadge
                tone={severityTone(action.finding.severity)}
                label={getSeverityLabel(
                  action.finding.severity,
                  language,
                  mode,
                )}
              />
              {action.device ? (
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-line/70 bg-night-800/40 px-2.5 py-1 text-xs text-ink-400">
                  <Sparkles
                    className="h-3 w-3 shrink-0 text-violette-300"
                    aria-hidden="true"
                  />
                  <span className="truncate">{action.device.name}</span>
                </span>
              ) : null}
            </div>
            <p className="flex items-center gap-1.5 pt-3 text-[10px] text-ink-500">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {t("action.noAutoNote")}
            </p>
          </>
        ) : (
          <>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="rounded-xl border border-line/60 bg-night-800/40 p-2.5">
                <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                  {t("findings.table.finding")}
                </dt>
                <dd className="mt-1 text-xs text-ink-200">
                  {localizeText(action.finding.title, language) ||
                    t("findings.detailsUnavailable")}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-2.5">
                  <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                    {t("findings.table.asset")}
                  </dt>
                  <dd className="mt-1 truncate text-xs text-ink-200">
                    {action.device ? action.device.name : t("findings.noAsset")}
                  </dd>
                </div>
                <div className="min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-2.5">
                  <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                    {t("findings.table.severity")}
                  </dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      tone={severityTone(action.finding.severity)}
                      label={getSeverityLabel(
                        action.finding.severity,
                        language,
                        mode,
                      )}
                    />
                    {action.finding.code ? (
                      <Badge
                        variant="outline"
                        className="font-mono text-[9px]"
                      >
                        {action.finding.code}
                      </Badge>
                    ) : null}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-4 rounded-2xl border border-aqua-400/25 bg-gradient-to-br from-aqua-400/10 via-transparent to-violette-500/10 p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                {t("action.recommended")}
              </p>
              <p className="mt-1.5 text-sm font-medium leading-relaxed text-ink-100">
                {action.recommendation}
              </p>
            </div>
            <p className="mt-auto flex items-center gap-1.5 pt-4 text-[10px] text-ink-500">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {t("action.noAutoNote")}
            </p>
          </>
        )
      ) : (
        <div className="mt-4 flex flex-1 flex-col">
          <div className="rounded-2xl border border-dashed border-line/80 bg-night-800/30 p-4">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/80">
              <ShieldQuestion className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-base font-semibold text-white">
              {t("action.unavailable.title")}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-300">
              {t("action.unavailable.body")}
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}
