import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
} from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import {
  maskMacAddress,
  sortDevices,
  type DeviceSortKey,
  type SortDirection,
} from "../../lib/devices";
import type { TranslationKey } from "../../i18n";
import type { Device, DeviceRisk } from "../../types";
import { DeviceIcon } from "../common/DeviceIcon";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { DeviceRiskBadge } from "./DeviceRiskBadge";

const COLUMNS: { key: DeviceSortKey | null; labelKey: TranslationKey }[] = [
  { key: "name", labelKey: "devices.col.device" },
  { key: "ip", labelKey: "devices.col.ip" },
  { key: "type", labelKey: "devices.col.type" },
  { key: "risk", labelKey: "devices.col.risk" },
  { key: "mac", labelKey: "devices.col.mac" },
  { key: null, labelKey: "devices.col.actions" },
];

const HEAD_CLASS =
  "px-4 py-3.5 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500";

const RISK_DOTS: Record<DeviceRisk, string> = {
  safe: "bg-mint-400",
  attention: "bg-amber-400",
  high_risk: "bg-berry-400",
};

interface DeviceTableProps {
  devices: Device[];
  scanId: string;
}

export function DeviceTable({ devices, scanId }: DeviceTableProps) {
  const { t } = useTranslation();
  const [sortKey, setSortKey] = useState<DeviceSortKey>("ip");
  const [direction, setDirection] = useState<SortDirection>("asc");

  const sortedDevices = useMemo(
    () => sortDevices(devices, sortKey, direction),
    [devices, sortKey, direction],
  );

  function handleSort(key: DeviceSortKey) {
    if (key === sortKey) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setDirection("asc");
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <caption className="sr-only">{t("devices.title")}</caption>
          <thead className="border-b border-line/70 bg-night-800/60">
            <tr>
              {COLUMNS.map(({ key, labelKey }) => (
                <th
                  key={labelKey}
                  scope="col"
                  aria-sort={
                    key
                      ? sortKey === key
                        ? direction === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                      : undefined
                  }
                  className={HEAD_CLASS}
                >
                  {key ? (
                    <button
                      type="button"
                      onClick={() => handleSort(key)}
                      aria-label={t("devices.sortBy", {
                        column: t(labelKey),
                      })}
                      className={`focus-ring -mx-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:text-ink-200 ${
                        sortKey === key ? "text-aqua-300" : ""
                      }`}
                    >
                      {t(labelKey)}
                      {sortKey === key ? (
                        direction === "asc" ? (
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown
                          className="h-3 w-3 text-ink-500"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  ) : (
                    t(labelKey)
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/50">
            {sortedDevices.map((device) => (
              <tr
                key={device.id}
                className="transition-colors hover:bg-white/[0.03]"
              >
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-night-800 text-ink-300 ring-1 ring-inset ring-line/70">
                      <DeviceIcon
                        category={device.category}
                        className="h-4 w-4"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            device.risk ? RISK_DOTS[device.risk] : "bg-ink-400"
                          }`}
                        />
                        <p className="font-medium text-white">{device.name}</p>
                      </div>
                      <p className="truncate font-mono text-[11px] text-ink-500">
                        {device.hostname || t("devices.hostnameUnknown")}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4 font-mono text-xs text-ink-200">
                  {device.ipAddress || t("common.notProvided")}
                </td>
                <td className="px-4 py-4 text-ink-200">
                  {t(`device.category.${device.category}`)}
                </td>
                <td className="px-4 py-4">
                  <DeviceRiskBadge risk={device.risk} />
                </td>
                <td className="px-4 py-4">
                  <span className="rounded-md border border-line/60 bg-night-800/50 px-1.5 py-0.5 font-mono text-[11px] text-ink-200">
                    {maskMacAddress(device.macAddress) ??
                      t("common.notProvided")}
                  </span>
                  <p className="mt-1 text-[9px] text-ink-500">
                    {t("devices.macMaskedNote")}
                  </p>
                </td>
                <td className="px-4 py-4">
                  <Button asChild variant="ghost" size="sm" className="group">
                    <Link
                      to={`/devices/${encodeURIComponent(device.id)}?scan_id=${encodeURIComponent(scanId)}`}
                    >
                      {t("devices.viewDetails")}
                      <ChevronRight
                        className="transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
