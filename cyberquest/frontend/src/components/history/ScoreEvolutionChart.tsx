import { useMemo, useState } from "react";
import { TrendingUp } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { LOCALES } from "../../i18n";
import { formatDateTime } from "../../lib/format";
import { getSecurityStatusLabel } from "../../lib/labels";
import type { AppMode, ScanResult } from "../../types";
import { Card } from "../ui/card";

const WIDTH = 720;
const HEIGHT = 280;
const LEFT = 46;
const RIGHT = 50;
const TOP = 18;
const BOTTOM = 46;
const PLOT_WIDTH = WIDTH - LEFT - RIGHT;
const PLOT_HEIGHT = HEIGHT - TOP - BOTTOM;

const STATUS_COLORS: Record<string, string> = {
  secure: "#34d399",
  attention: "#fbbf24",
  critical: "#fb7185",
};

interface ChartPoint {
  scan: ScanResult;
  score: number;
  time: number;
  x: number;
  y: number;
}

interface ScoreEvolutionChartProps {
  scans: ScanResult[];
  mode: AppMode;
}

export function ScoreEvolutionChart({
  scans,
  mode,
}: ScoreEvolutionChartProps) {
  const { t, language } = useTranslation();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const points = useMemo<ChartPoint[]>(() => {
    const items = scans
      .filter(
        (scan) =>
          scan.status === "completed" &&
          typeof scan.score?.value === "number",
      )
      .map((scan) => ({
        scan,
        score: Math.min(100, Math.max(0, scan.score?.value ?? 0)),
        time: Date.parse(scan.meta.scannedAt),
      }))
      .sort((a, b) => {
        const aTime = Number.isNaN(a.time) ? Number.POSITIVE_INFINITY : a.time;
        const bTime = Number.isNaN(b.time) ? Number.POSITIVE_INFINITY : b.time;
        return (
          aTime - bTime ||
          a.scan.scan_id.localeCompare(b.scan.scan_id, "en")
        );
      });

    const finiteTimes = items
      .map((item) => item.time)
      .filter((time) => Number.isFinite(time));
    const minTime = Math.min(...finiteTimes);
    const maxTime = Math.max(...finiteTimes);
    const useTimeScale =
      finiteTimes.length > 1 && Number.isFinite(minTime) && maxTime > minTime;

    return items.map((item, index) => {
      let ratio: number;
      if (items.length === 1) {
        ratio = 0.5;
      } else if (useTimeScale && Number.isFinite(item.time)) {
        ratio = (item.time - minTime) / (maxTime - minTime);
      } else {
        ratio = index / (items.length - 1);
      }
      return {
        ...item,
        x: LEFT + ratio * PLOT_WIDTH,
        y: TOP + (1 - item.score / 100) * PLOT_HEIGHT,
      };
    });
  }, [scans]);

  const linePath = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
    )
    .join(" ");
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1]?.x.toFixed(2)} ${
          TOP + PLOT_HEIGHT
        } L ${points[0]?.x.toFixed(2)} ${TOP + PLOT_HEIGHT} Z`
      : "";
  const active = activeIndex !== null ? points[activeIndex] : null;
  const activeStatusLabel = active?.scan.score?.status
    ? getSecurityStatusLabel(active.scan.score.status, language)
    : null;

  const tickIndices = Array.from(
    new Set(
      points.length <= 4
        ? points.map((_, index) => index)
        : [
            0,
            Math.floor((points.length - 1) / 3),
            Math.floor(((points.length - 1) * 2) / 3),
            points.length - 1,
          ],
    ),
  );

  const title = t(
    mode === "family"
      ? "history.chart.titleFamily"
      : "history.chart.titleEnterprise",
  );

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="cq-eyebrow">{t("history.chart.eyebrow")}</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
            {title}
          </h2>
          <p className="mt-1 text-sm text-ink-400">
            {t("history.chart.subtitle")}
          </p>
        </div>
        {points.length > 0 ? (
          <span className="rounded-full border border-line/70 bg-night-800/50 px-2.5 py-1 text-[11px] text-ink-400">
            {t("history.chart.points", { count: points.length })}
          </span>
        ) : null}
      </div>

      {points.length > 0 ? (
        <div className="sr-only">
          <h3>{title}</h3>
          <ul>
            {points.map((point) => {
              const statusLabel = point.scan.score?.status
                ? getSecurityStatusLabel(
                    point.scan.score.status,
                    language,
                  )
                : null;
              return (
                <li key={`sr-${point.scan.scan_id}`}>
                  {formatDateTime(point.scan.meta.scannedAt, language)}:{" "}
                  {point.score}/100, {t("history.chart.findings")}{" "}
                  {point.scan.findingSummary.total}
                  {statusLabel ? `, ${statusLabel}` : ""}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {points.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line/80 bg-night-800/30 px-4 py-10 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
            <TrendingUp className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="mt-3 text-base font-semibold text-white">
            {t("history.chart.emptyTitle")}
          </p>
          <p className="mt-1 max-w-md text-sm text-ink-400">
            {t("history.chart.emptyBody")}
          </p>
        </div>
      ) : (
        <div className="relative mt-5">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="h-auto w-full text-aqua-400"
            role="group"
            aria-label={`${title}: ${t("history.chart.points", {
              count: points.length,
            })}`}
          >
            <defs>
              <linearGradient id="cq-score-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[0, 25, 50, 75, 100].map((value) => {
              const y = TOP + (1 - value / 100) * PLOT_HEIGHT;
              return (
                <g key={value}>
                  <line
                    x1={LEFT}
                    y1={y}
                    x2={WIDTH - RIGHT}
                    y2={y}
                    className="stroke-line/60"
                    strokeWidth="1"
                    strokeDasharray="3 6"
                  />
                  <text
                    x={LEFT - 10}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-ink-500 text-[10px]"
                  >
                    {value}
                  </text>
                </g>
              );
            })}

            {areaPath ? (
              <path d={areaPath} fill="url(#cq-score-area)" stroke="none" />
            ) : null}
            {points.length > 1 ? (
              <path
                d={linePath}
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                className="chart-line"
              />
            ) : null}

            {points.map((point, index) => {
              const status = point.scan.score?.status?.toLowerCase() ?? "";
              const color = STATUS_COLORS[status] ?? "var(--color-ink-400)";
              const statusLabel = point.scan.score?.status
                ? getSecurityStatusLabel(
                    point.scan.score.status,
                    language,
                  )
                : null;
              const label = `${formatDateTime(
                point.scan.meta.scannedAt,
                language,
              )}: ${point.score}/100, ${t("history.chart.findings")} ${
                point.scan.findingSummary.total
              }${statusLabel ? `, ${statusLabel}` : ""}`;
              return (
                <g key={point.scan.scan_id}>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="12"
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={label}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onFocus={() => setActiveIndex(index)}
                    onBlur={() => setActiveIndex(null)}
                    className="cursor-pointer outline-none focus-visible:stroke-aqua-300 focus-visible:stroke-2"
                  />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={activeIndex === index ? 6.5 : 4.5}
                    fill={color}
                    stroke="var(--color-night-850)"
                    strokeWidth="2"
                    className="transition-all duration-200"
                  >
                    <title>{label}</title>
                  </circle>
                </g>
              );
            })}

            {tickIndices.map((index) => {
              const point = points[index];
              if (!point) return null;
              const date = new Date(point.scan.meta.scannedAt);
              const label = Number.isNaN(date.getTime())
                ? point.scan.scan_id
                : new Intl.DateTimeFormat(LOCALES[language], {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(date);
              return (
                <text
                  key={point.scan.scan_id}
                  x={point.x}
                  y={HEIGHT - 18}
                  textAnchor="middle"
                  className="fill-ink-500 text-[9px]"
                >
                  {label}
                </text>
              );
            })}
          </svg>

          {active ? (
            <div
              role="tooltip"
              className="pointer-events-none absolute z-10 w-48 -translate-x-1/2 -translate-y-[115%] rounded-xl border border-line/80 bg-night-850 p-3 shadow-xl"
              style={{
                left: `${Math.min(88, Math.max(12, (active.x / WIDTH) * 100))}%`,
                top: `${Math.max(18, (active.y / HEIGHT) * 100)}%`,
              }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-500">
                {formatDateTime(active.scan.meta.scannedAt, language)}
              </p>
              <p className="mt-1 text-xl font-semibold text-white">
                {active.score}
                <span className="text-xs text-ink-500"> / 100</span>
              </p>
              <p className="mt-1 text-xs text-ink-400">
                {t("history.chart.findings")}:{" "}
                {active.scan.findingSummary.total}
              </p>
              {activeStatusLabel ? (
                <p className="mt-0.5 text-xs text-ink-400">
                  {activeStatusLabel}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}
