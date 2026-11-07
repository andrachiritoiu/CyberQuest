import { useTranslation } from "../../hooks/useTranslation";
import { getSecurityStatusLabel } from "../../lib/labels";
import type { AppMode, ScanResult } from "../../types";
import { StatusBadge, statusTone } from "../common/StatusBadge";
import { Card } from "../ui/card";
import { ScoreRing } from "./ScoreRing";

interface SecurityScoreCardProps {
  scan: ScanResult;
  mode: AppMode;
}

export function SecurityScoreCard({ scan, mode }: SecurityScoreCardProps) {
  const { t, language } = useTranslation();
  const score = scan.score;
  const value =
    scan.status === "completed" && typeof score?.value === "number"
      ? score.value
      : null;
  const status = value !== null ? (score?.status ?? null) : null;
  const statusLabel = status ? getSecurityStatusLabel(status, language) : null;
  const normalized =
    value !== null ? Math.min(100, Math.max(0, value)) : null;
  const unavailableBodyKey =
    scan.status === "running"
      ? "score.runningBody"
      : scan.status === "failed"
        ? "score.failedBody"
        : "score.completedUnavailableBody";
  const explanationKey =
    mode === "family"
      ? "score.familyExplanation"
      : "score.enterpriseExplanation";

  return (
    <Card className="cq-hero-card relative h-full overflow-hidden p-6 sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 -top-24 h-60 w-60 rounded-full bg-aqua-400/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-violette-500/10 blur-3xl"
      />

      <div className="relative flex flex-col items-center gap-7 sm:flex-row sm:items-center">
        <ScoreRing score={value} status={status} />

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
            <p className="cq-eyebrow">{t("score.kicker")}</p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-night-800/50 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-400">
              <span className="h-1.5 w-1.5 rounded-full bg-aqua-400 cq-live-dot" />
              {t(mode === "family" ? "mode.family" : "mode.enterprise")}
            </span>
          </div>

          {value !== null ? (
            <>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                {statusLabel ? (
                  <StatusBadge
                    tone={statusTone(status ?? "")}
                    label={statusLabel}
                  />
                ) : (
                  <StatusBadge
                    tone="neutral"
                    label={t("score.statusUnavailable")}
                  />
                )}
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-500">
                  <span>0</span>
                  <span>100</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-night-800/70 ring-1 ring-inset ring-line/60">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-aqua-400 via-aqua-300 to-violette-400 transition-[width] duration-700"
                    style={{ width: `${normalized ?? 0}%` }}
                  />
                </div>
              </div>

              <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-300">
                {t(explanationKey)}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-xl font-semibold tracking-tight text-white">
                {t("score.notAvailable")}
              </p>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-400">
                {t(unavailableBodyKey)}
              </p>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
