import { ChevronRight, Network } from "lucide-react";
import { Link } from "react-router-dom";
import type { TranslationKey } from "../../i18n";
import type { Language } from "../../types";
import { useTranslation } from "../../hooks/useTranslation";
import {
  topologyDeviceHref,
  type TopologyModel,
  type TopologyRisk,
} from "../../lib/topology";
import { Card } from "../ui/card";
import {
  TopologyDeviceIcon,
  TopologyRiskBadge,
  topologyRiskText,
} from "./TopologyVisuals";

function riskLabel(
  risk: TopologyRisk,
  language: Language,
  t: (key: TranslationKey) => string,
): string {
  const text = topologyRiskText(risk, language);
  if (risk.kind === "none") {
    return t("topology.risk.unassessed");
  }
  return risk.kind === "deviceRisk" ? t(text as TranslationKey) : text;
}

interface TopologyCanvasProps {
  scanId: string;
  model: TopologyModel;
  selectedId: string | null;
  onSelect: (deviceId: string) => void;
}

export function TopologyCanvas({
  scanId,
  model,
  selectedId,
  onSelect,
}: TopologyCanvasProps) {
  const { t, language } = useTranslation();

  return (
    <Card className="overflow-hidden">
      <div className="topology-canvas">
        <div className="hidden md:block">
          <div className="overflow-x-auto">
          <div
            role="group"
            aria-label={t("topology.canvasLabel", {
              count: model.deviceCount,
            })}
            className="relative h-[560px] min-w-[860px]"
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full text-aqua-400/30"
              aria-hidden="true"
            >
              <ellipse
                cx="50"
                cy="50"
                rx="33"
                ry="34"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.4"
                strokeDasharray="1 4"
                strokeOpacity="0.35"
                vectorEffect="non-scaling-stroke"
              />
              {model.nodes.length > 8 ? (
                <ellipse
                  cx="50"
                  cy="50"
                  rx="40"
                  ry="40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.4"
                  strokeDasharray="1 4"
                  strokeOpacity="0.25"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
              {model.nodes.map((node) => (
                <line
                  key={node.device.id}
                  x1="50"
                  y1="50"
                  x2={node.x}
                  y2={node.y}
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="2.5 3.5"
                  strokeOpacity="0.5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              <circle
                cx="50"
                cy="50"
                r="1.6"
                fill="currentColor"
                fillOpacity="0.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {model.gateway.kind === "device" ? (
              <Link
                to={topologyDeviceHref(scanId, model.gateway.device.id)}
                data-device-id={model.gateway.device.id}
                onFocus={() => onSelect(model.gateway.kind === "device" ? model.gateway.device.id : "")}
                onClick={() =>
                  onSelect(
                    model.gateway.kind === "device"
                      ? model.gateway.device.id
                      : "",
                  )
                }
                aria-label={t("topology.viewDetailsAria", {
                  device: `${model.gateway.device.name}, ${model.gateway.device.ipAddress ?? ""}, ${riskLabel(
                    model.gateway.risk,
                    language,
                    t,
                  )}`,
                })}
                className={`topology-node focus-ring group absolute left-1/2 top-1/2 z-20 w-56 rounded-3xl border p-4 shadow-[0_28px_70px_-38px_rgba(0,0,0,0.95)] backdrop-blur transition-colors ${
                  selectedId === model.gateway.device.id
                    ? "border-aqua-400/60 bg-night-800/95 ring-2 ring-aqua-400/50"
                    : "border-line/80 bg-night-850/90 hover:border-aqua-400/40 hover:bg-night-800/95"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400/20 to-violette-500/15 text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
                    <TopologyDeviceIcon
                      category={model.gateway.device.category}
                      className="h-5 w-5"
                    />
                  </span>
                  <TopologyRiskBadge risk={model.gateway.risk} />
                </div>
                <p className="mt-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                  {t("topology.gateway")}
                </p>
                <p className="mt-0.5 truncate text-sm font-semibold text-white">
                  {model.gateway.device.name}
                </p>
                <p className="truncate font-mono text-[10px] text-ink-500">
                  {model.gateway.device.ipAddress || t("common.notProvided")}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-aqua-300 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {t("topology.viewDetails")}
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </Link>
            ) : (
              <div className="topology-node absolute left-1/2 top-1/2 z-20 w-56 rounded-3xl border border-line/80 bg-night-850/90 p-4 text-center shadow-[0_28px_70px_-38px_rgba(0,0,0,0.95)] backdrop-blur">
                <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
                  <Network className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-2.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                  {t("topology.networkNode")}
                </p>
                <p className="mt-0.5 truncate font-mono text-xs text-ink-200">
                  {model.gateway.label || t("common.notProvided")}
                </p>
                <p className="mt-1 text-[10px] leading-relaxed text-ink-500">
                  {t("topology.networkNote")}
                </p>
              </div>
            )}

            {model.nodes.map((node, index) => {
              const selected = selectedId === node.device.id;
              return (
                <Link
                  key={node.device.id}
                  to={topologyDeviceHref(scanId, node.device.id)}
                  data-device-id={node.device.id}
                  onFocus={() => onSelect(node.device.id)}
                  onClick={() => onSelect(node.device.id)}
                  aria-label={t("topology.viewDetailsAria", {
                    device: `${node.device.name}, ${node.device.ipAddress ?? ""}, ${riskLabel(
                      node.risk,
                      language,
                      t,
                    )}`,
                  })}
                  style={{
                    left: `${node.x}%`,
                    top: `${node.y}%`,
                    animationDelay: `${Math.min(index, 12) * 40}ms`,
                  }}
                  className={`topology-node focus-ring group absolute z-10 w-40 rounded-2xl border p-3 shadow-[0_20px_50px_-32px_rgba(0,0,0,0.9)] backdrop-blur transition-colors ${
                    selected
                      ? "border-aqua-400/60 bg-night-800/95 ring-2 ring-aqua-400/50"
                      : "border-line/80 bg-night-850/90 hover:border-aqua-400/40 hover:bg-night-800/95"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-night-800 text-aqua-300 ring-1 ring-inset ring-line/70">
                      <TopologyDeviceIcon
                        category={node.device.category}
                        className="h-4 w-4"
                      />
                    </span>
                    <TopologyRiskBadge risk={node.risk} />
                  </div>
                  <p className="mt-2.5 truncate text-xs font-semibold text-white">
                    {node.device.name}
                  </p>
                  <p className="truncate font-mono text-[10px] text-ink-500">
                    {node.device.ipAddress || t("common.notProvided")}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <span className="truncate text-[9px] uppercase tracking-[0.08em] text-ink-500">
                      {t(`device.category.${node.device.category}`)}
                    </span>
                    <ChevronRight
                      className="h-3 w-3 shrink-0 text-aqua-300 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="p-4 md:hidden">
        <div className="rounded-2xl border border-line/80 bg-night-850/90 p-4">
          {model.gateway.kind === "device" ? (
            <Link
              to={topologyDeviceHref(scanId, model.gateway.device.id)}
              onFocus={() => onSelect(model.gateway.kind === "device" ? model.gateway.device.id : "")}
              onClick={() =>
                onSelect(
                  model.gateway.kind === "device"
                    ? model.gateway.device.id
                    : "",
                )
              }
              aria-label={t("topology.viewDetailsAria", {
                device: `${model.gateway.device.name}, ${model.gateway.device.ipAddress ?? ""}, ${riskLabel(
                  model.gateway.risk,
                  language,
                  t,
                )}`,
              })}
              className={`focus-ring flex items-center gap-3 rounded-xl p-1 transition-colors ${
                selectedId === model.gateway.device.id
                  ? "bg-aqua-400/10"
                  : "hover:bg-white/5"
              }`}
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400/20 to-violette-500/15 text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
                <TopologyDeviceIcon
                  category={model.gateway.device.category}
                  className="h-5 w-5"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                  {t("topology.gateway")}
                </span>
                <span className="block truncate text-sm font-semibold text-white">
                  {model.gateway.device.name}
                </span>
                <span className="block truncate font-mono text-[10px] text-ink-500">
                  {model.gateway.device.ipAddress || t("common.notProvided")}
                </span>
              </span>
              <TopologyRiskBadge risk={model.gateway.risk} />
            </Link>
          ) : (
            <div className="text-center">
              <span className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/25">
                <Network className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-aqua-300">
                {t("topology.networkNode")}
              </p>
              <p className="mt-0.5 truncate font-mono text-xs text-ink-200">
                {model.gateway.label || t("common.notProvided")}
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-ink-500">
                {t("topology.networkNote")}
              </p>
            </div>
          )}
        </div>

        <div
          aria-hidden="true"
          className="mx-auto h-5 w-px border-l border-dashed border-aqua-400/50"
        />

        <div className="grid gap-2 sm:grid-cols-2">
          {model.nodes.map((node) => {
            const selected = selectedId === node.device.id;
            return (
              <Link
                key={node.device.id}
                to={topologyDeviceHref(scanId, node.device.id)}
                onFocus={() => onSelect(node.device.id)}
                onClick={() => onSelect(node.device.id)}
                aria-label={t("topology.viewDetailsAria", {
                  device: `${node.device.name}, ${node.device.ipAddress ?? ""}, ${riskLabel(
                    node.risk,
                    language,
                    t,
                  )}`,
                })}
                className={`focus-ring flex items-center gap-3 rounded-xl border p-2.5 transition-colors ${
                  selected
                    ? "border-aqua-400/60 bg-aqua-400/10 ring-1 ring-aqua-400/40"
                    : "border-line/80 bg-night-850/90 hover:border-aqua-400/40 hover:bg-night-800/95"
                }`}
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-night-800 text-aqua-300 ring-1 ring-inset ring-line/70">
                  <TopologyDeviceIcon
                    category={node.device.category}
                    className="h-4 w-4"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-white">
                    {node.device.name}
                  </span>
                  <span className="block truncate font-mono text-[10px] text-ink-500">
                    {node.device.ipAddress || t("common.notProvided")}
                  </span>
                </span>
                <TopologyRiskBadge risk={node.risk} />
              </Link>
            );
          })}
        </div>
      </div>
      </div>
    </Card>
  );
}
