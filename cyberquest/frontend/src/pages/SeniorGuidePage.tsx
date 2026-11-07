import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Home,
  RefreshCw,
  ShieldCheck,
  Target,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { SeniorShell } from "../components/senior/SeniorShell";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useSelectedScan } from "../hooks/useSelectedScan";
import { useTranslation } from "../hooks/useTranslation";
import { findingMatchKey } from "../lib/labels";
import type { SecurityFinding } from "../types";
import { selectFirstAction } from "../lib/priority";

export function SeniorGuidePage() {
  const { t, language } = useTranslation();
  const [searchParams] = useSearchParams();
  const requestedScanId = searchParams.get("scan_id");
  const requestedFinding = searchParams.get("finding");
  const { scan, isLoading, error, noScans, retry } =
    useSelectedScan(requestedScanId);

  const finding = useMemo<SecurityFinding | null>(() => {
    if (!scan || scan.status !== "completed") {
      return null;
    }
    if (requestedFinding) {
      return (
        scan.findings.find(
          (item) => findingMatchKey(item) === requestedFinding,
        ) ?? null
      );
    }
    return selectFirstAction(scan, language, "family")?.finding ?? null;
  }, [scan, requestedFinding, language]);

  const device = finding?.deviceId
    ? (scan?.devices.find((item) => item.id === finding.deviceId) ?? null)
    : null;

  const title =
    (finding &&
      ((language === "ro" ? finding.familyTitle?.ro : finding.familyTitle?.en) ||
        (language === "ro" ? finding.title.ro : finding.title.en))) ||
    t("senior.guide.problemFallback");
  const explanation =
    finding &&
    ((language === "ro"
      ? finding.familyDescription?.ro
      : finding.familyDescription?.en) ||
      (language === "ro"
        ? finding.description.ro
        : finding.description.en));
  const recommendation =
    finding &&
    ((language === "ro"
      ? finding.familyRecommendation?.ro
      : finding.familyRecommendation?.en) ||
      (language === "ro"
        ? finding.recommendation?.ro
        : finding.recommendation?.en));

  const backendSteps = finding?.steps?.[language] ?? [];
  const hasBackendSteps = backendSteps.length > 0;
  const steps = hasBackendSteps
    ? backendSteps
    : recommendation
      ? [recommendation]
      : [t("senior.guide.noSteps")];

  const [stepIndex, setStepIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const doneHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setStepIndex(0);
    setFinished(false);
  }, [finding ? findingMatchKey(finding) : null]);

  useEffect(() => {
    if (finished) {
      doneHeadingRef.current?.focus();
    } else {
      stepHeadingRef.current?.focus();
    }
  }, [stepIndex, finished, scan?.status, finding]);

  const currentStep = steps[stepIndex] ?? "";
  const isLastStep = stepIndex + 1 >= steps.length;

  if (isLoading) {
    return (
      <SeniorShell
        title={t("senior.guide.title")}
        backTo="/senior/network"
        backLabel={t("senior.guide.backOverview")}
      >
        <Card role="status" aria-live="polite" className="p-6 sm:p-7">
          <p className="text-xl text-ink-200">{t("senior.network.loading")}</p>
        </Card>
      </SeniorShell>
    );
  }

  if (error) {
    return (
      <SeniorShell
        title={t("senior.guide.title")}
        backTo="/senior/network"
        backLabel={t("senior.guide.backOverview")}
      >
        <Card role="alert" className="p-6 sm:p-7">
          <p className="text-xl text-ink-200">{t("senior.network.error")}</p>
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
      </SeniorShell>
    );
  }

  if (noScans || !scan || scan.status !== "completed" || !finding) {
    return (
      <SeniorShell
        title={t("senior.guide.title")}
        backTo="/senior/network"
        backLabel={t("senior.guide.backOverview")}
      >
        <Card className="p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/80">
              <Target className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-2xl font-semibold text-white">
                {t("senior.guide.notFoundTitle")}
              </p>
              <p className="mt-2 text-lg leading-relaxed text-ink-300">
                {t("senior.guide.notFoundBody")}
              </p>
              <Button
                asChild
                size="lg"
                className="mt-4 min-h-12 text-base"
              >
                <Link to="/senior/network">
                  {t("senior.guide.backOverview")}
                </Link>
              </Button>
            </div>
          </div>
        </Card>
      </SeniorShell>
    );
  }

  return (
    <SeniorShell
      title={t("senior.guide.title")}
      backTo="/senior/network"
      backLabel={t("senior.guide.backOverview")}
    >
      <Card className="p-6 sm:p-7">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-ink-500">
          {t("senior.guide.problemTitle")}
        </p>
        <h2 className="mt-2 text-2xl font-semibold leading-snug text-white">
          {title}
        </h2>
        {device ? (
          <p className="mt-1 inline-flex items-center gap-2 text-base text-ink-400">
            <Home className="h-4 w-4" aria-hidden="true" />
            {t("senior.guide.deviceType", {
              type: t(`device.category.${device.category}`),
            })}
          </p>
        ) : null}
        {explanation ? (
          <p className="mt-3 text-lg leading-relaxed text-ink-300">
            {explanation}
          </p>
        ) : null}
      </Card>

      {finished ? (
        <Card className="cq-pop p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-mint-400/10 text-mint-400 ring-1 ring-inset ring-mint-400/25">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h2
                ref={doneHeadingRef}
                tabIndex={-1}
                className="text-2xl font-semibold leading-snug text-white outline-none"
              >
                {t("senior.guide.doneTitle")}
              </h2>
              <p className="mt-2 text-lg leading-relaxed text-ink-300">
                {t("senior.guide.doneBody")}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild size="lg" className="min-h-14 text-lg">
              <Link to="/scan">
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
                {t("senior.guide.rescan")}
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="min-h-14 text-lg"
            >
              <Link to="/senior/network">
                {t("senior.guide.backOverview")}
              </Link>
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="p-6 sm:p-7">
          <p className="text-xl font-semibold text-white">
            {t("senior.guide.stepProgress", {
              current: stepIndex + 1,
              total: steps.length,
            })}
          </p>
          <div
            role="progressbar"
            aria-label={t("senior.guide.progressLabel")}
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={stepIndex + 1}
            aria-valuetext={t("senior.guide.stepProgress", {
              current: stepIndex + 1,
              total: steps.length,
            })}
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-night-800/70 ring-1 ring-inset ring-line/60"
          >
            <div
              className="h-full rounded-full bg-aqua-400"
              style={{
                width: `${((stepIndex + 1) / steps.length) * 100}%`,
              }}
            />
          </div>

          <h2
            ref={stepHeadingRef}
            tabIndex={-1}
            className="mt-5 text-2xl font-semibold leading-relaxed text-white outline-none sm:text-3xl"
          >
            {currentStep}
          </h2>

          <p className="mt-3 flex items-start gap-2 text-base leading-relaxed text-ink-400">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-aqua-300"
              aria-hidden="true"
            />
            {hasBackendSteps
              ? t("senior.guide.sourceBackend")
              : t("senior.guide.sourceScan")}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="min-h-14 text-lg"
              onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
              disabled={stepIndex === 0}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              {t("senior.guide.back")}
            </Button>
            <Button
              type="button"
              size="lg"
              className="min-h-14 text-lg"
              onClick={() => {
                if (isLastStep) {
                  setFinished(true);
                } else {
                  setStepIndex((current) => current + 1);
                }
              }}
            >
              {isLastStep
                ? t("senior.guide.finish")
                : t("senior.guide.next")}
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>

          <Button
            asChild
            variant="ghost"
            size="lg"
            className="mt-4 min-h-12 text-base"
          >
            <Link to="/senior/network">{t("senior.guide.exit")}</Link>
          </Button>
        </Card>
      )}
    </SeniorShell>
  );
}
