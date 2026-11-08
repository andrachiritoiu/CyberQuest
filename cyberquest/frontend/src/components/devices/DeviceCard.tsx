import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "../../hooks/useTranslation";
import { maskMacAddress } from "../../lib/devices";
import { DEVICE_RISK_FAMILY_KEYS } from "../../lib/labels";
import type { Device, DeviceRisk } from "../../types";
import { DeviceIcon } from "../common/DeviceIcon";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { DeviceRiskBadge } from "./DeviceRiskBadge";

const RISK_SURFACES: Record<DeviceRisk, string> = {
  safe: "bg-mint-400/10 text-mint-400 ring-mint-400/20",
  attention: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  high_risk: "bg-berry-400/10 text-berry-400 ring-berry-400/25",
};

const RISK_TOP_ACCENTS: Record<DeviceRisk, string> = {
  safe: "from-mint-400/80 via-aqua-400/40 to-transparent",
  attention: "from-amber-300/80 via-amber-400/30 to-transparent",
  high_risk: "from-berry-400/80 via-violette-400/30 to-transparent",
};

interface DeviceCardProps {
  device: Device;
  scanId: string;
}

export function DeviceCard({ device, scanId }: DeviceCardProps) {
  const { t } = useTranslation();
  const maskedMac = maskMacAddress(device.macAddress);
  const detailUrl = `/devices/${encodeURIComponent(device.id)}?scan_id=${encodeURIComponent(scanId)}`;
  const riskHint = device.risk
    ? t(DEVICE_RISK_FAMILY_KEYS[device.risk])
    : null;
  const accent = device.risk
    ? RISK_TOP_ACCENTS[device.risk]
    : "from-line/80 via-line/40 to-transparent";

  return (
    <Card
      interactive
      className="relative flex h-full flex-col overflow-hidden p-5"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`}
      />

      <div className="flex items-start gap-3">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${
            device.risk
              ? RISK_SURFACES[device.risk]
              : "bg-aqua-400/10 text-aqua-300 ring-aqua-400/20"
          }`}
        >
          <DeviceIcon category={device.category} className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-semibold tracking-tight text-white">
            {device.name}
          </h3>
          <p className="truncate font-mono text-xs text-ink-500">
            {device.hostname || t("devices.hostnameUnknown")}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <DeviceRiskBadge risk={device.risk} />
        {riskHint ? (
          <span className="text-xs text-ink-400">{riskHint}</span>
        ) : null}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div className="min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-2.5">
          <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
            {t("devices.ip")}
          </dt>
          <dd className="mt-1 truncate font-mono text-[11px] text-ink-200">
            {device.ipAddress || t("common.notProvided")}
          </dd>
        </div>
        <div className="min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-2.5">
          <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
            {t("devices.type")}
          </dt>
          <dd className="mt-1 truncate text-xs text-ink-200">
            {t(`device.category.${device.category}`)}
          </dd>
        </div>
        <div className="col-span-2 min-w-0 rounded-xl border border-line/60 bg-night-800/40 p-2.5">
          <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-500">
            {t("devices.mac")}
          </dt>
          <dd className="mt-1 font-mono text-[11px] text-ink-200">
            {maskedMac || t("common.notProvided")}
            <span className="mt-0.5 block font-sans text-[9px] text-ink-500">
              {t("devices.macMaskedNote")}
            </span>
          </dd>
        </div>
      </dl>

      <div className="mt-auto pt-5">
        <Button asChild variant="secondary" className="group w-full">
          <Link to={detailUrl}>
            {t("devices.viewDetails")}
            <ChevronRight
              className="transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </Button>
      </div>
    </Card>
  );
}
