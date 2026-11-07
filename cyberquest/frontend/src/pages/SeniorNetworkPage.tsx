import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Home,
  LoaderCircle,
  RefreshCw,
  ShieldQuestion,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SeniorShell } from "../components/senior/SeniorShell";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";
import { formatDateTime } from "../lib/format";
import { findingMatchKey, isKnownSeverity } from "../lib/labels";
import { selectFirstAction } from "../lib/priority";

function isAttentionFinding(
  finding: { points?: number | null; severity: string },
): boolean {
  if (typeof finding.points === "number" && finding.points > 0) {
    return true;
  }
  return isKnownSeverity(finding.severity) && finding.severity !== "info";
}

export function SeniorNetworkPage() {
  const { t, language } = useTranslation();
  const { scan, isLoading, error, noScans, retry } = useSelectedScan(null);

  const completed = scan?.status === "completed";
  const status = completed ? (scan?.score?.status ?? null) : null;
  const scoreValue =
    completed && typeof scan?.score?.value === "number"
      ? scan.score.value
      : null;

  const simpleStatus =
    status === "secure"
      ? t("senior.network.simpleSafe")
      : status === "attention"
        ? t("senior.network.simpleAttention")
        : status === "critical"
          ? t("senior.network.simpleCritical")
          : t("senior.network.statusUnavailable");

  const firstAction = completed
    ? selectFirstAction(scan, language, "family")
    : null;

  const attentionDeviceCount = completed
    ? new Set(
        scan.findings
          .filter(isAttentionFinding)
          .map((finding) => finding.deviceId)
          .filter((deviceId): deviceId is string => Boolean(deviceId)),
      ).size
    : 0;

  const guideHref =
    scan && firstAction
      ? `/senior/guide?scan_id=${encodeURIComponent(
          scan.scan_id,
        )}&finding=${encodeURIComponent(
          findingMatchKey(firstAction.finding),
        )}`
      : "/senior/network";

  const deviceCount = scan?.deviceSummary.total ?? 0;
  const problemCount = scan?.findingSummary.total ?? 0;

  return (
    <SeniorShell
      title={t("senior.network.title")}
      subtitle={t("senior.network.pageSubtitle")}
    >
      {isLoading ? (
        <Card role="status" aria-live="polite" className="p-6 sm:p-7">
          <p className="text-xl leading-relaxed text-ink-200">
            {t("senior.network.loading")}
          </p>
        </Card>
      ) : error ? (
        <Card role="alert" className="p-6 sm:p-7">
          <p className="text-xl leading-relaxed text-ink-200">
            {t("senior.network.error")}
          </p>
          <Button
            type="button"
            size="lg"
            onClick={retry}
            className="mt-4 min-h-12 text-base"
          >
            <RefreshCw className="h-5 w-5" aria-hidden="true" />
            {t("senior.network.retry")}
          </Button>
        </Card>
      ) : noScans || !scan ? (
        <Card className="p-6 sm:p-7">
          <p className="text-xl leading-relaxed text-ink-200">
            {t("senior.network.noScan")}
          </p>
          <Button asChild size="lg" className="mt-4 min-h-12 text-base">
            <Link to="/scan">{t("senior.network.startScan")}</Link>
          </Button>
        </Card>
      ) : scan.status === "running" ? (
        <Card role="status" aria-live="polite" className="p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <LoaderCircle
                className="h-7 w-7 animate-spin"
                aria-hidden="true"
              />
            </span>
            <div>
              <p className="text-2xl font-semibold text-white">
                {t("senior.network.runningTitle")}
              </p>
              <p className="mt-2 text-xl leading-relaxed text-ink-300">
                {t("senior.network.running")}
              </p>
            </div>
          </div>
        </Card>
      ) : scan.status === "failed" ? (
        <Card role="alert" className="p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-berry-400/10 text-berry-400 ring-1 ring-inset ring-berry-400/25">
              <AlertTriangle className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-2xl font-semibold text-white">
                {t("senior.network.failedTitle")}
              </p>
              <p className="mt-2 text-xl leading-relaxed text-ink-300">
                {t("senior.network.failed")}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  type="button"
                  size="lg"
                  onClick={retry}
                  className="min-h-12 text-base"
                >
                  <RefreshCw className="h-5 w-5" aria-hidden="true" />
                  {t("senior.network.retry")}
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="min-h-12 text-base"
                >
                  <Link to="/scan">{t("senior.network.startScan")}</Link>
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <>
          <Card className="p-6 sm:p-7">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-ink-500">
              {t("senior.network.heading")}
            </p>
            <div className="mt-4 flex items-start gap-4">
              <span
                className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${
                  status === "secure"
                    ? "bg-mint-400/10 text-mint-400 ring-mint-400/25"
                    : status === "attention"
                      ? "bg-amber-400/10 text-amber-300 ring-amber-400/25"
                      : status === "critical"
                        ? "bg-berry-400/10 text-berry-400 ring-berry-400/25"
                        : "bg-white/5 text-ink-300 ring-line/80"
                }`}
              >
                {status === "secure" ? (
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                ) : status === "attention" || status === "critical" ? (
                  <AlertTriangle className="h-8 w-8" aria-hidden="true" />
                ) : (
                  <ShieldQuestion className="h-8 w-8" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-3xl font-bold leading-snug text-white">
                  {simpleStatus}
                </p>
                {scoreValue !== null ? (
                  <p className="mt-1 text-lg text-ink-300">
                    {t("senior.network.safetyScore", { score: scoreValue })}
                  </p>
                ) : null}
                {scan.meta.scannedAt ? (
                  <p className="mt-1 text-base text-ink-400">
                    {t("senior.network.scanTime", {
                      time: formatDateTime(scan.meta.scannedAt, language),
                    })}
                  </p>
                ) : null}
              </div>
            </div>

            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line/60 bg-night-800/40 p-4">
                <dt className="flex items-center gap-2 text-base text-ink-400">
                  <Home className="h-5 w-5" aria-hidden="true" />
                  {t("senior.network.devicesLabel")}
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-white">
                  {t(
                    deviceCount === 1
                      ? "senior.network.devicesFoundOne"
                      : "senior.network.devicesFoundOther",
                    { count: deviceCount },
                  )}
                </dd>
              </div>
              <div className="rounded-2xl border border-line/60 bg-night-800/40 p-4">
                <dt className="flex items-center gap-2 text-base text-ink-400">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  {t("senior.network.problemsLabel")}
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-white">
                  {t(
                    problemCount === 1
                      ? "senior.network.problemsFoundOne"
                      : "senior.network.problemsFoundOther",
                    { count: problemCount },
                  )}
                </dd>
              </div>
            </dl>

            {attentionDeviceCount > 0 ? (
              <p className="mt-3 text-lg leading-relaxed text-ink-300">
                {t(
                  attentionDeviceCount === 1
                    ? "senior.network.devicesAttentionOne"
                    : "senior.network.devicesAttentionOther",
                  { count: attentionDeviceCount },
                )}
              </p>
            ) : null}
          </Card>

          <Card className="p-6 sm:p-7">
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              {t("senior.network.recommendedTitle")}
            </h2>
            <p className="mt-3 text-xl leading-relaxed text-ink-200">
              {firstAction?.recommendation ?? t("senior.network.noAction")}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {firstAction ? (
                <Button asChild size="lg" className="min-h-14 text-lg">
                  <Link to={guideHref}>
                    {t("senior.network.seeWhatToDo")}
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
              <Button
                asChild
                variant="outline"
                size="lg"
                className="min-h-14 text-lg"
              >
                <Link to="/scan">{t("senior.network.checkAgain")}</Link>
              </Button>
            </div>
          </Card>

          <p className="text-base leading-relaxed text-ink-500">
            {t("senior.network.simpleNote")}
          </p>
        </>
      )}
    </SeniorShell>
  );
}
