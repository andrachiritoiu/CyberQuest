import {
  ArrowRight,
  Globe2,
  MapPinOff,
  Network,
  Route,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/common/PageHeader";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { useTranslation } from "../../hooks/useTranslation";
import type { ScanResult } from "../../types";
import { WORLD_LAND_PATH } from "./worldMapData";

const DECORATIVE_NODES = [
  { x: 170, y: 120, tone: "amber" as const },
  { x: 248, y: 94, tone: "cyan" as const },
  { x: 322, y: 106, tone: "amber" as const },
  { x: 338, y: 286, tone: "amber" as const },
  { x: 468, y: 126, tone: "cyan" as const },
  { x: 520, y: 104, tone: "amber" as const },
  { x: 522, y: 248, tone: "amber" as const },
  { x: 572, y: 294, tone: "cyan" as const },
  { x: 684, y: 136, tone: "cyan" as const },
  { x: 756, y: 158, tone: "amber" as const },
  { x: 678, y: 222, tone: "amber" as const },
  { x: 744, y: 246, tone: "cyan" as const },
  { x: 824, y: 354, tone: "amber" as const },
];

const DECORATIVE_ARCS: [number, number, "amber" | "cyan"][] = [
  [0, 1, "cyan"],
  [1, 4, "amber"],
  [0, 3, "amber"],
  [4, 5, "cyan"],
  [4, 6, "amber"],
  [6, 7, "cyan"],
  [5, 8, "amber"],
  [8, 10, "cyan"],
  [8, 9, "cyan"],
  [10, 11, "amber"],
  [9, 11, "cyan"],
  [7, 12, "amber"],
  [2, 8, "cyan"],
];

const TONES = {
  amber: "#D6A85F",
  cyan: "#4BC9E8",
};

function arcPath(from: { x: number; y: number }, to: { x: number; y: number }) {
  const midX = (from.x + to.x) / 2;
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const midY = Math.min(from.y, to.y) - Math.max(16, distance * 0.18);
  return `M${from.x} ${from.y} Q${midX} ${midY} ${to.x} ${to.y}`;
}

function SchematicWorldMap({ label }: { label: string }) {
  return (
    <svg
      viewBox="0 0 1000 500"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={label}
      className="world-map-svg h-full w-full"
    >
      <defs>
        <linearGradient id="world-ocean" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#050B14" />
          <stop offset="52%" stopColor="#071222" />
          <stop offset="100%" stopColor="#040911" />
        </linearGradient>
        <pattern
          id="world-land-dots"
          width="4.2"
          height="4.2"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r="0.72" fill="#7C9CB2" opacity="0.62" />
        </pattern>
        <pattern
          id="world-ocean-grid"
          width="18"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r="0.55" fill="#4BC9E8" opacity="0.12" />
        </pattern>
        <filter
          id="world-node-glow"
          x="-200%"
          y="-200%"
          width="400%"
          height="400%"
        >
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter
          id="world-arc-glow"
          x="-20%"
          y="-40%"
          width="140%"
          height="180%"
        >
          <feGaussianBlur stdDeviation="1.3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id="world-land-clip">
          <path d={WORLD_LAND_PATH} />
        </clipPath>
      </defs>

      <rect width="1000" height="500" fill="url(#world-ocean)" />
      <rect width="1000" height="500" fill="url(#world-ocean-grid)" />

      <ellipse
        cx="490"
        cy="240"
        rx="440"
        ry="210"
        fill="#0B2036"
        opacity="0.55"
        filter="url(#world-node-glow)"
      />

      <g
        fill="none"
        stroke="#4BC9E8"
        strokeOpacity="0.07"
        strokeWidth="1"
      >
        {[70, 130, 190, 250, 310, 370, 430].map((y, index) => (
          <path
            key={`lat-${y}`}
            d={`M0 ${y} Q500 ${y + (index % 2 === 0 ? 10 : -10)} 1000 ${y}`}
          />
        ))}
        {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
          <path
            key={`lon-${x}`}
            d={`M${x} 0 Q${x + (x < 500 ? 22 : -22)} 250 ${x} 500`}
          />
        ))}
      </g>

      <g clipPath="url(#world-land-clip)">
        <rect width="1000" height="500" fill="url(#world-land-dots)" />
      </g>
      <g
        fill="none"
        stroke="#4BC9E8"
        strokeOpacity="0.18"
        strokeWidth="0.9"
      >
        <path d={WORLD_LAND_PATH} />
      </g>

      <g
        fill="none"
        strokeWidth="1.1"
        strokeLinecap="round"
        filter="url(#world-arc-glow)"
        aria-hidden="true"
      >
        {DECORATIVE_ARCS.map(([fromIndex, toIndex, tone], index) => (
          <path
            key={`arc-${index}`}
            d={arcPath(
              DECORATIVE_NODES[fromIndex]!,
              DECORATIVE_NODES[toIndex]!,
            )}
            stroke={TONES[tone]}
            strokeOpacity="0.4"
            strokeWidth="1.2"
            strokeDasharray="2.5 7"
            className="world-map-arc"
            style={{ animationDelay: `${index * 0.4}s` }}
          />
        ))}
      </g>

      <g filter="url(#world-node-glow)" aria-hidden="true">
        {DECORATIVE_NODES.map((node, index) => (
          <g key={`node-${index}`}>
            <circle
              cx={node.x}
              cy={node.y}
              r="5"
              fill={TONES[node.tone]}
              opacity="0.12"
            />
            <circle
              cx={node.x}
              cy={node.y}
              r="1.9"
              fill={TONES[node.tone]}
              opacity="0.9"
            />
          </g>
        ))}
      </g>

      <ellipse
        cx="500"
        cy="250"
        rx="330"
        ry="164"
        fill="none"
        stroke="#4BC9E8"
        strokeOpacity="0.10"
        strokeDasharray="2 9"
      />
      <ellipse
        cx="500"
        cy="250"
        rx="420"
        ry="205"
        fill="none"
        stroke="#D6A85F"
        strokeOpacity="0.06"
        strokeDasharray="1 12"
      />

      <g
        fill="none"
        stroke="#4BC9E8"
        strokeOpacity="0.35"
        strokeWidth="1"
        aria-hidden="true"
      >
        <path d="M18 42 V18 H42" />
        <path d="M958 18 H982 V42" />
        <path d="M18 458 V482 H42" />
        <path d="M982 458 V482 H958" />
      </g>
    </svg>
  );
}

interface WorldNetworkOverviewProps {
  scan: ScanResult | null;
  onOpenLocal: () => void;
}

export function WorldNetworkOverview({
  scan,
  onOpenLocal,
}: WorldNetworkOverviewProps) {
  const { t } = useTranslation();
  const networkLabel =
    scan?.network.name || scan?.file || scan?.scan_id || null;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t("header.enterpriseSpace")}
        title={t("networkMap.worldTitle")}
        description={t("networkMap.worldSubtitle")}
        icon={Globe2}
        actions={
          <Badge variant="outline" className="gap-1.5">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            {t("networkMap.schematicBadge")}
          </Badge>
        }
      />

      <div className="relative overflow-hidden rounded-[1.75rem] border border-white/[0.04] bg-[#050B14] shadow-[0_45px_120px_-60px_rgba(0,0,0,0.95)]">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#4BC9E8]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-[#D6A85F]/10 blur-3xl" />

        <div className="relative h-[430px] sm:h-[500px] lg:h-[540px]">
          <SchematicWorldMap label={t("networkMap.mapAria")} />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="world-map-sweep h-28 w-full bg-gradient-to-b from-transparent via-[#4BC9E8]/[0.06] to-transparent" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_42%,rgba(5,11,20,0.62)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#050B14] via-[#050B14]/75 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#050B14]/80 to-transparent"
          />

          <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-2 sm:inset-x-6 sm:top-5">
            <div>
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-[#4BC9E8]/70">
                {t("networkMap.mapKicker")}
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[#F4F8FC] sm:text-xl">
                {t("networkMap.mapTitle")}
              </h2>
              <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-[#8FA5B8]">
                {t("networkMap.mapNote")}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-1.5">
              <span className="rounded-full border border-[#D6A85F]/25 bg-[#D6A85F]/10 px-2.5 py-1 font-mono text-[8px] font-semibold uppercase tracking-[0.14em] text-[#D6A85F]">
                {t("networkMap.decorativeBadge")}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#4BC9E8]/20 bg-[#4BC9E8]/[0.07] px-2.5 py-1 font-mono text-[8px] font-semibold uppercase tracking-[0.14em] text-[#4BC9E8]">
                <MapPinOff className="h-3 w-3" aria-hidden="true" />
                {t("networkMap.noGeolocation")}
              </span>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-4 bottom-[185px] hidden justify-between gap-2 font-mono text-[8px] font-semibold uppercase tracking-[0.16em] text-[#4BC9E8]/35 md:flex">
            <span>{t("networkMap.mapHudGrid")}</span>
            <span>{t("networkMap.mapHudScope")}</span>
          </div>
        </div>

        <div className="relative z-10 grid gap-3 p-4 md:absolute md:inset-x-4 md:bottom-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:p-0">
          <div className="rounded-2xl border border-white/10 bg-[#08111F]/90 p-4 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.18em] text-[#4BC9E8]/65">
                  {t("networkMap.unlocatedTitle")}
                </p>
                <h3 className="mt-1 text-sm font-semibold text-[#F4F8FC]">
                  {scan
                    ? t("networkMap.myNetwork")
                    : t("networkMap.noScanTitle")}
                </h3>
              </div>
              <Badge variant="outline" className="border-white/15 text-[9px] text-[#A9BCCB]">
                {scan ? 1 : 0} / {t("networkMap.unlocatedCount")}
              </Badge>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#8FA5B8]">
              {t("networkMap.unlocatedBody")}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#4BC9E8]/30 bg-[#4BC9E8]/10 text-[#4BC9E8]">
                {scan ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 animate-ping rounded-2xl bg-[#4BC9E8]/10"
                  />
                ) : null}
                <Network className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-[11px] text-[#C7D6E2]">
                  {networkLabel || t("networkMap.noScanBody")}
                </p>
                {scan ? (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] text-[#A9BCCB]">
                      {t("networkMap.deviceCount", {
                        count: scan.deviceSummary.total,
                      })}
                    </span>
                    <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] text-[#A9BCCB]">
                      {scan.scan_id}
                    </span>
                    <span className="rounded-full border border-[#D6A85F]/25 bg-[#D6A85F]/10 px-2 py-0.5 text-[9px] text-[#D6A85F]">
                      {t("networkMap.locationUnavailable")}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {scan ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenLocal}
                  className="bg-[#4BC9E8] text-[#03121A] hover:bg-[#6BD7F0]"
                >
                  {t("networkMap.openLocal")}
                  <ArrowRight aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="border-white/15 bg-transparent text-[#C7D6E2] hover:bg-white/5 hover:text-[#F4F8FC]"
                >
                  <Link to="/scan">{t("networkMap.openScanner")}</Link>
                </Button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#08111F]/90 p-4 backdrop-blur-xl">
            <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.18em] text-[#D6A85F]/75">
              {t("networkMap.legendTitle")}
            </p>
            <ul className="mt-2 space-y-2 text-[10px] text-[#A9BCCB]">
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-[#D6A85F] shadow-[0_0_8px_#D6A85F]"
                />
                {t("networkMap.decorativeNodes")}
              </li>
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-px w-5 border-t border-dashed border-[#4BC9E8]"
                />
                {t("networkMap.decorativeArcs")}
              </li>
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full border border-[#4BC9E8]"
                />
                {t("networkMap.legendLocal")}
              </li>
              <li className="flex items-center gap-2">
                <Route className="h-3 w-3 shrink-0" aria-hidden="true" />
                {t("networkMap.legendLogical")}
              </li>
            </ul>
            <p className="mt-2 text-[9px] leading-relaxed text-[#6F879A]">
              {t("networkMap.decorativeNote")}
            </p>
          </div>
        </div>
      </div>

      <p
        role="note"
        className="flex items-start gap-2 rounded-xl border border-aqua-400/25 bg-aqua-400/[0.06] px-4 py-3 text-sm font-medium leading-relaxed text-ink-200"
      >
        <Globe2
          className="mt-0.5 h-4 w-4 shrink-0 text-aqua-300"
          aria-hidden="true"
        />
        {t("networkMap.disclaimer")}
      </p>
    </div>
  );
}
