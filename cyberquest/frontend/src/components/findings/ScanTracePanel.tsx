import { AlertCircle, ChevronDown, RefreshCw, Route, RouteOff } from "lucide-react";
import { useScanTrace } from "../../hooks/useScanTrace";
import { useTranslation } from "../../hooks/useTranslation";
import { formatDateTime } from "../../lib/format";
import type { TranslationKey } from "../../i18n";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

const STAGE_LABEL_KEYS: Record<string, TranslationKey> = {
  start: "trace.stage.start",
  xml_read: "trace.stage.xml_read",
  rules: "trace.stage.rules",
  score: "trace.stage.score",
  history_compared: "trace.stage.history_compared",
  report: "trace.stage.report",
};

const DETAIL_LABEL_KEYS: Record<string, TranslationKey> = {
  source: "trace.detail.source",
  file: "trace.detail.file",
  bytes: "trace.detail.bytes",
  hosts: "trace.detail.hosts",
  open_ports: "trace.detail.open_ports",
  rules: "trace.detail.rules",
  findings: "trace.detail.findings",
  codes: "trace.detail.codes",
  located_in_xml: "trace.detail.located_in_xml",
  formula: "trace.detail.formula",
  points: "trace.detail.points",
  network_score: "trace.detail.network_score",
  previous_scan_id: "trace.detail.previous_scan_id",
  score_delta: "trace.detail.score_delta",
  findings_resolved: "trace.detail.findings_resolved",
  findings_new: "trace.detail.findings_new",
  devices_new: "trace.detail.devices_new",
  stored: "trace.detail.stored",
  most_dangerous_ip: "trace.detail.most_dangerous_ip",
  first_fix_code: "trace.detail.first_fix_code",
};

function formatDetail(value: unknown): { text: string; block: boolean } {
  if (value === null || value === undefined) {
    return { text: "—", block: false };
  }
  if (typeof value === "string") {
    return { text: value, block: value.includes("\n") };
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return { text: String(value), block: false };
  }
  if (Array.isArray(value)) {
    return {
      text: value
        .map((item) =>
          typeof item === "string" ? item : JSON.stringify(item),
        )
        .join(", "),
      block: false,
    };
  }
  return { text: JSON.stringify(value, null, 2), block: true };
}

interface ScanTracePanelProps {
  scanId: string;
  className?: string;
}

export function ScanTracePanel({ scanId, className = "" }: ScanTracePanelProps) {
  const { t, language } = useTranslation();
  const { trace, isLoading, error, unavailable, retry } =
    useScanTrace(scanId);

  return (
    <section
      id="trace"
      aria-labelledby="scan-trace-title"
      className={`scroll-mt-24 ${className}`}
    >
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
              <Route className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="cq-eyebrow">{t("trace.kicker")}</p>
              <h2
                id="scan-trace-title"
                className="mt-1 text-lg font-semibold tracking-tight text-white"
              >
                {t("trace.title")}
              </h2>
              <p className="mt-1 text-sm text-ink-400">
                {t("trace.subtitle")}
              </p>
            </div>
          </div>
          {trace ? (
            <span className="rounded-full border border-line/70 bg-night-800/50 px-2.5 py-1 font-mono text-[10px] text-ink-300">
              {t("trace.stageCount", { count: trace.steps.length })}
            </span>
          ) : null}
        </div>

        <div className="mt-5">
          {isLoading ? (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 text-sm text-ink-300"
            >
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-aqua-400/30 border-t-aqua-400"
              />
              {t("common.loading")}
            </div>
          ) : unavailable ? (
            <div className="rounded-2xl border border-dashed border-line/80 bg-night-800/30 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-ink-300 ring-1 ring-inset ring-line/80">
                <RouteOff className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-white">
                {t("trace.unavailable.title")}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-300">
                {t("trace.unavailable.body")}
              </p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-berry-400/25 bg-berry-400/[0.06] p-4"
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-white">
                <AlertCircle className="h-4 w-4 text-berry-400" aria-hidden="true" />
                {t("trace.error.title")}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-300">
                {t("trace.error.body")}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={retry}
              >
                <RefreshCw aria-hidden="true" />
                {t("trace.retry")}
              </Button>
            </div>
          ) : trace ? (
            <ol className="space-y-2">
              {trace.steps.map((step, index) => {
                const labelKey = STAGE_LABEL_KEYS[step.step];
                const label = labelKey ? t(labelKey) : step.step;
                const entries = Object.entries(step.detail);
                return (
                  <li key={`${step.step}-${index}`}>
                    <details className="group rounded-2xl border border-line/70 bg-night-800/40 open:bg-night-800/60">
                      <summary className="focus-ring flex cursor-pointer list-none items-center gap-3 rounded-2xl px-3.5 py-3 [&::-webkit-details-marker]:hidden">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-line/70 bg-night-850 font-mono text-[10px] text-ink-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink-100">
                            {label}
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[10px] text-ink-500">
                            {step.ts
                              ? formatDateTime(step.ts, language)
                              : step.step}
                          </span>
                        </span>
                        <ChevronDown
                          className="h-4 w-4 shrink-0 text-ink-400 transition-transform group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>
                      <div className="border-t border-line/60 px-3.5 py-3">
                        {entries.length === 0 ? (
                          <p className="text-sm text-ink-500">
                            {t("trace.noDetail")}
                          </p>
                        ) : (
                          <dl className="grid gap-2 sm:grid-cols-2">
                            {entries.map(([key, value]) => {
                              const formatted = formatDetail(value);
                              const detailKey = DETAIL_LABEL_KEYS[key];
                              return (
                                <div
                                  key={key}
                                  className="min-w-0 rounded-xl border border-line/60 bg-night-850/60 p-2.5"
                                >
                                  <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
                                    {detailKey ? t(detailKey) : key}
                                  </dt>
                                  <dd className="mt-1 break-words text-xs text-ink-200">
                                    {formatted.block ? (
                                      <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed">
                                        {formatted.text}
                                      </pre>
                                    ) : (
                                      <span className="font-mono text-[11px]">
                                        {formatted.text}
                                      </span>
                                    )}
                                  </dd>
                                </div>
                              );
                            })}
                          </dl>
                        )}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
          ) : null}
        </div>
      </Card>
    </section>
  );
}
