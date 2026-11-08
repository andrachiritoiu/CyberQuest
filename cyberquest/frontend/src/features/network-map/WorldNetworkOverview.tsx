import {
  ArrowRight,
  Globe2,
  MapPinOff,
  Network,
  Route,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/common/PageHeader";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { useTranslation } from "../../hooks/useTranslation";
import type { ScanResult } from "../../types";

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
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("header.enterpriseSpace")}
        title={t("networkMap.worldTitle")}
        description={t("networkMap.worldSubtitle")}
        icon={Globe2}
        actions={
          <Badge variant="outline">{t("networkMap.schematicBadge")}</Badge>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.55fr)]">
        <Card className="relative overflow-hidden p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="cq-eyebrow">{t("networkMap.mapKicker")}</p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
                {t("networkMap.mapTitle")}
              </h2>
            </div>
            <Badge variant="outline" className="gap-1">
              <MapPinOff className="h-3 w-3" aria-hidden="true" />
              {t("networkMap.noGeolocation")}
            </Badge>
          </div>

          <div className="mt-3 h-[300px] overflow-hidden rounded-2xl border border-line/70 bg-night-900/40 sm:h-[360px]">
            <svg
              viewBox="0 0 800 380"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label={t("networkMap.mapAria")}
              className="h-full w-full text-aqua-400"
            >
              <defs>
                <pattern
                  id="network-map-world-dots"
                  width="8"
                  height="8"
                  patternUnits="userSpaceOnUse"
                >
                  <circle
                    cx="1"
                    cy="1"
                    r="0.8"
                    fill="currentColor"
                    opacity="0.16"
                  />
                </pattern>
              </defs>
              <rect
                width="800"
                height="380"
                fill="url(#network-map-world-dots)"
              />
              <g
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="1"
              >
                {[60, 110, 160, 210, 260, 310, 360].map((y) => (
                  <line key={y} x1="0" y1={y} x2="800" y2={y} />
                ))}
                {[100, 200, 300, 400, 500, 600, 700].map((x) => (
                  <line key={x} x1={x} y1="0" x2={x} y2="380" />
                ))}
              </g>
              <g
                fill="currentColor"
                fillOpacity="0.10"
                stroke="currentColor"
                strokeOpacity="0.28"
                strokeWidth="1.2"
              >
                <path d="M90 100 L180 78 L225 120 L202 168 L152 190 L118 148 Z" />
                <path d="M190 214 L230 210 L248 270 L220 330 L194 296 L178 250 Z" />
                <path d="M350 96 L412 88 L435 124 L402 152 L362 140 Z" />
                <path d="M378 162 L432 158 L452 220 L420 292 L388 250 L367 200 Z" />
                <path d="M440 90 L582 78 L646 120 L612 170 L538 184 L480 150 L448 120 Z" />
                <path d="M596 268 L650 262 L672 300 L630 322 L598 300 Z" />
              </g>
              <circle
                cx="400"
                cy="190"
                r="118"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeDasharray="2 6"
              />
            </svg>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-ink-500">
            {t("networkMap.mapNote")}
          </p>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">
                {t("networkMap.unlocatedTitle")}
              </h2>
              <Badge variant="outline">
                {scan ? 1 : 0} {t("networkMap.unlocatedCount")}
              </Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-400">
              {t("networkMap.unlocatedBody")}
            </p>

            <div
              className={`mt-4 rounded-2xl border p-4 ${
                scan
                  ? "border-aqua-400/35 bg-aqua-400/[0.06]"
                  : "border-dashed border-line/80 bg-night-800/30"
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
                  {scan ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 animate-pulse rounded-2xl ring-1 ring-aqua-400/30"
                    />
                  ) : null}
                  <Network className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {scan
                      ? t("networkMap.myNetwork")
                      : t("networkMap.noScanTitle")}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-ink-400">
                    {networkLabel || t("networkMap.noScanBody")}
                  </p>
                  {scan ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        {t("networkMap.deviceCount", {
                          count: scan.deviceSummary.total,
                        })}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="font-mono text-[10px]"
                      >
                        {scan.scan_id}
                      </Badge>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {scan ? (
                  <Button type="button" size="sm" onClick={onOpenLocal}>
                    {t("networkMap.openLocal")}
                    <ArrowRight aria-hidden="true" />
                  </Button>
                ) : (
                  <Button asChild variant="outline" size="sm">
                    <Link to="/scan">{t("networkMap.openScanner")}</Link>
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">
              {t("networkMap.legendTitle")}
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs text-ink-300">
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid h-6 w-6 place-items-center rounded-lg border border-line/70 bg-night-800/60 text-aqua-300"
                >
                  <Globe2 className="h-3.5 w-3.5" />
                </span>
                {t("networkMap.legendSchematic")}
              </li>
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid h-6 w-6 place-items-center rounded-lg border border-aqua-400/35 bg-aqua-400/10 text-aqua-300"
                >
                  <Network className="h-3.5 w-3.5" />
                </span>
                {t("networkMap.legendLocal")}
              </li>
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid h-6 w-6 place-items-center rounded-lg border border-line/70 bg-night-800/60 text-ink-400"
                >
                  <Route className="h-3.5 w-3.5" />
                </span>
                {t("networkMap.legendLogical")}
              </li>
            </ul>
          </Card>
        </div>
      </div>

      <p
        role="note"
        className="rounded-xl border border-aqua-400/25 bg-aqua-400/[0.06] px-4 py-3 text-sm font-medium leading-relaxed text-ink-200"
      >
        {t("networkMap.disclaimer")}
      </p>
    </div>
  );
}
