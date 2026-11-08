import { Info, Monitor, Router, ShieldQuestion } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "../../hooks/useTranslation";
import type { TopologyGateway, TopologyRisk } from "../../lib/topology";
import type { BadgeTone } from "../common/StatusBadge";
import { Card } from "../ui/card";
import {
  TopologyRiskBadge,
  TopologyRiskIcon,
  topologyRiskTone,
} from "./TopologyVisuals";

const TONE_TEXT: Record<BadgeTone, string> = {
  success: "text-mint-400",
  warning: "text-amber-300",
  danger: "text-berry-400",
  info: "text-aqua-300",
  violet: "text-violette-300",
  neutral: "text-ink-400",
};

const SEVERITY_RISKS: TopologyRisk[] = [
  "critical",
  "high",
  "medium",
  "low",
  "info",
].map((severity) => ({ kind: "findingSeverity", severity }));

const DEVICE_RISKS: TopologyRisk[] = [
  { kind: "deviceRisk", risk: "safe" },
  { kind: "deviceRisk", risk: "attention" },
  { kind: "deviceRisk", risk: "high_risk" },
];

const UNASSESSED: TopologyRisk = { kind: "none" };

function RiskEntry({ risk }: { risk: TopologyRisk }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-line/60 bg-night-800/40 px-2.5 py-2">
      <TopologyRiskIcon
        risk={risk}
        className={`h-4 w-4 shrink-0 ${TONE_TEXT[topologyRiskTone(risk)]}`}
      />
      <TopologyRiskBadge risk={risk} />
    </div>
  );
}

function LegendTile({
  icon,
  label,
}: {
  icon: ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-line/60 bg-night-800/40 px-3 py-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5 text-aqua-300 ring-1 ring-inset ring-line/70">
        {icon}
      </span>
      <span className="text-xs font-medium text-ink-200">{label}</span>
    </div>
  );
}

interface TopologyLegendProps {
  gateway: TopologyGateway;
  hasBackendDeviceRisk: boolean;
  hasFindingSeverity: boolean;
}

export function TopologyLegend({
  gateway,
  hasBackendDeviceRisk,
  hasFindingSeverity,
}: TopologyLegendProps) {
  const { t } = useTranslation();

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
          <Info className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-white">
            {t("topology.legend.title")}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-400">
            {t("topology.legend.subtitle")}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        <LegendTile
          icon={<Router className="h-4 w-4" aria-hidden="true" />}
          label={
            gateway.kind === "device"
              ? t("topology.legend.gatewayNode")
              : t("topology.legend.networkNode")
          }
        />
        <LegendTile
          icon={<Monitor className="h-4 w-4" aria-hidden="true" />}
          label={t("topology.legend.deviceNode")}
        />
        <div className="flex items-center gap-2.5 rounded-xl border border-line/60 bg-night-800/40 px-3 py-2.5">
          <svg
            viewBox="0 0 32 8"
            className="h-4 w-8 shrink-0 text-aqua-400/70"
            aria-hidden="true"
          >
            <line
              x1="1"
              y1="4"
              x2="31"
              y2="4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              strokeLinecap="round"
            />
          </svg>
          <div>
            <p className="text-xs font-medium text-ink-200">
              {t("topology.legend.connection")}
            </p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-ink-500">
              {t("topology.legend.connectionBody")}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {hasBackendDeviceRisk ? (
          <section>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
              {t("topology.legend.deviceRiskTitle")}
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {DEVICE_RISKS.map((risk) => (
                <RiskEntry key={JSON.stringify(risk)} risk={risk} />
              ))}
            </div>
          </section>
        ) : null}

        {hasFindingSeverity ? (
          <section>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500">
              {t("topology.legend.severityTitle")}
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {SEVERITY_RISKS.map((risk) => (
                <RiskEntry key={JSON.stringify(risk)} risk={risk} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500">
          <ShieldQuestion className="h-3.5 w-3.5" aria-hidden="true" />
          {t("topology.legend.unassessedTitle")}
        </span>
        <TopologyRiskBadge risk={UNASSESSED} />
      </div>

      {!hasBackendDeviceRisk && !hasFindingSeverity ? (
        <p className="mt-3 text-sm leading-relaxed text-ink-400">
          {t("topology.legend.noRisk")}
        </p>
      ) : null}

      <div className="mt-4 space-y-2 border-t border-line/60 pt-4">
        <p className="text-xs leading-relaxed text-ink-400">
          {t("topology.legend.riskNote")}
        </p>
        <p className="text-xs leading-relaxed text-ink-400">
          {t("topology.gatewayNote")}
        </p>
        <p className="rounded-xl border border-aqua-400/20 bg-aqua-400/[0.06] px-3 py-2 text-xs font-medium leading-relaxed text-ink-200">
          {t("topology.disclaimer.body")}
        </p>
      </div>
    </Card>
  );
}
