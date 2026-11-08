import { ChevronRight, MonitorSmartphone } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "../../hooks/useTranslation";
import { compareIpAddresses } from "../../lib/devices";
import {
  topologyDeviceHref,
  type TopologyModel,
  type TopologyRisk,
} from "../../lib/topology";
import type { Device } from "../../types";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import {
  TopologyDeviceIcon,
  TopologyRiskBadge,
} from "./TopologyVisuals";

const HEAD_CLASS =
  "px-4 py-3.5 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500";

interface Entry {
  device: Device;
  risk: TopologyRisk;
  gateway: boolean;
}

interface TopologyDeviceListProps {
  model: TopologyModel;
  scanId: string;
  selectedId: string | null;
  onSelect: (deviceId: string) => void;
}

export function TopologyDeviceList({
  model,
  scanId,
  selectedId,
  onSelect,
}: TopologyDeviceListProps) {
  const { t } = useTranslation();

  const entries: Entry[] = [
    ...(model.gateway.kind === "device"
      ? [
          {
            device: model.gateway.device,
            risk: model.gateway.risk,
            gateway: true,
          },
        ]
      : []),
    ...model.nodes.map((node) => ({
      device: node.device,
      risk: node.risk,
      gateway: false,
    })),
  ].sort((a, b) => compareIpAddresses(a.device.ipAddress, b.device.ipAddress));

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-aqua-400/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
            <MonitorSmartphone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight text-white">
              {t("topology.deviceList.title")}
            </h2>
            <p className="mt-1 text-sm text-ink-400">
              {t("topology.deviceList.subtitle")}
            </p>
          </div>
        </div>
        <Badge variant="outline">
          {t("topology.devices", { count: entries.length })}
        </Badge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">
            {t("topology.deviceList.caption", { id: scanId })}
          </caption>
          <thead className="border-y border-line/70 bg-night-800/60">
            <tr>
              <th scope="col" className={`${HEAD_CLASS} w-[34%]`}>
                {t("topology.deviceList.device")}
              </th>
              <th scope="col" className={`${HEAD_CLASS} w-[20%]`}>
                {t("topology.deviceList.ip")}
              </th>
              <th scope="col" className={`${HEAD_CLASS} w-[16%]`}>
                {t("topology.deviceList.type")}
              </th>
              <th scope="col" className={`${HEAD_CLASS} w-[18%]`}>
                {t("topology.deviceList.risk")}
              </th>
              <th scope="col" className={`${HEAD_CLASS} w-[12%]`}>
                {t("topology.deviceList.actions")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/50">
            {entries.map(({ device, risk, gateway }) => {
              const selected = selectedId === device.id;
              return (
                <tr
                  key={device.id}
                  className={
                    selected
                      ? "bg-aqua-400/[0.06]"
                      : "transition-colors hover:bg-white/[0.03]"
                  }
                >
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelect(device.id)}
                      aria-label={t("topology.selectDevice", {
                        device: device.name,
                      })}
                      className="focus-ring flex max-w-full items-center gap-3 rounded-lg px-1 py-0.5 text-left"
                    >
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset transition-colors ${
                          selected
                            ? "bg-aqua-400/15 text-aqua-300 ring-aqua-400/30"
                            : "bg-night-800 text-ink-300 ring-line/70"
                        }`}
                      >
                        <TopologyDeviceIcon
                          category={device.category}
                          className="h-4 w-4"
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span
                            className={`truncate font-medium ${
                              selected ? "text-aqua-200" : "text-white"
                            }`}
                          >
                            {device.name}
                          </span>
                          {gateway ? (
                            <Badge
                              variant="outline"
                              className="text-[9px]"
                            >
                              {t("topology.deviceList.gateway")}
                            </Badge>
                          ) : null}
                        </span>
                        <span className="block truncate font-mono text-[10px] text-ink-500">
                          {device.hostname || t("devices.hostnameUnknown")}
                        </span>
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-ink-200">
                    {device.ipAddress || t("common.notProvided")}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-300">
                    {t(`device.category.${device.category}`)}
                  </td>
                  <td className="px-4 py-3.5">
                    <TopologyRiskBadge risk={risk} />
                  </td>
                  <td className="px-4 py-3.5">
                    <Button asChild variant="ghost" size="sm">
                      <Link to={topologyDeviceHref(scanId, device.id)}>
                        {t("topology.viewDetails")}
                        <ChevronRight aria-hidden="true" />
                      </Link>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
