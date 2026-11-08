import { ArrowDownRight, ArrowUpRight, HelpCircle, Laptop, Plug } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { maskMacAddress } from "../../lib/devices";
import type { AppMode, DeviceCategory } from "../../types";
import type { DiffDevice, DiffPort, ScanDiff } from "../../services/comparisonService";
import { Badge } from "../ui/badge";

interface ComparisonChangesProps {
  diff: ScanDiff | null;
  devicesBefore: number;
  devicesAfter: number;
  mode: AppMode;
  loading: boolean;
  error: boolean;
}

const TONE = {
  mint: "border-mint-400/25 bg-mint-400/[0.04]",
  berry: "border-berry-400/25 bg-berry-400/[0.04]",
  amber: "border-amber-400/25 bg-amber-400/[0.04]",
  violette: "border-violette-400/25 bg-violette-400/[0.04]",
} as const;

function categoryFor(type: string | null): DeviceCategory {
  switch ((type ?? "").toLowerCase()) {
    case "router":
      return "router";
    case "camera":
      return "camera";
    case "printer":
      return "printer";
    case "phone":
    case "smartphone":
      return "smartphone";
    case "computer":
    case "laptop":
      return "laptop";
    case "tv":
      return "tv";
    default:
      return "other";
  }
}

function DeviceCard({
  title,
  items,
  empty,
  tone,
}: {
  title: string;
  items: DiffDevice[];
  empty: string;
  tone: keyof typeof TONE;
}) {
  const { t } = useTranslation();
  return (
    <div className={`rounded-xl border p-3 ${TONE[tone]}`}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold text-white">{title}</h4>
        <Badge variant="outline">{items.length}</Badge>
      </div>
      {items.length === 0 ? (
        <p className="mt-2 rounded-lg border border-dashed border-line/70 bg-night-800/30 p-2 text-[11px] text-ink-500">
          {empty}
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {items.map((device) => (
            <li
              key={device.ip}
              className="rounded-lg border border-line/60 bg-night-850/70 p-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-ink-100">{device.ip}</span>
                <Badge variant="outline" className="text-[9px]">
                  {t(`device.category.${categoryFor(device.type)}`)}
                </Badge>
              </div>
              <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] text-ink-500">
                <div className="min-w-0">
                  <dt>{t("devices.hostname")}</dt>
                  <dd className="truncate text-ink-200" title={device.hostname ?? undefined}>
                    {device.hostname || t("common.unknown")}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt>{t("devices.vendor")}</dt>
                  <dd className="truncate text-ink-200" title={device.vendor ?? undefined}>
                    {device.vendor || t("common.unknown")}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt>{t("devices.mac")}</dt>
                  <dd className="truncate font-mono text-ink-200">
                    {maskMacAddress(device.mac_masked) ?? t("common.unknown")}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PortCard({
  title,
  items,
  empty,
  tone,
  mode,
  stateKind,
  Icon,
}: {
  title: string;
  items: DiffPort[];
  empty: string;
  tone: keyof typeof TONE;
  mode: AppMode;
  stateKind?: "opened" | "inconclusive";
  Icon: typeof ArrowUpRight;
}) {
  const { t } = useTranslation();
  return (
    <div className={`rounded-xl border p-3 ${TONE[tone]}`}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-xs font-semibold text-white">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {title}
        </h4>
        <Badge variant="outline">{items.length}</Badge>
      </div>
      {items.length === 0 ? (
        <p className="mt-2 rounded-lg border border-dashed border-line/70 bg-night-800/30 p-2 text-[11px] text-ink-500">
          {empty}
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {items.map((port) => (
            <li
              key={`${port.ip}|${port.port}|${port.protocol}`}
              className="rounded-lg border border-line/60 bg-night-850/70 p-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-ink-100">{port.ip}</span>
                {mode === "enterprise" ? (
                  <Badge variant="outline" className="font-mono text-[9px]">
                    {port.protocol.toUpperCase()}
                  </Badge>
                ) : null}
                <span className="text-xs font-medium text-ink-200">
                  {t("history.compare.portLabel", { port: port.port })}
                </span>
                {port.service ? (
                  <span
                    className="min-w-0 break-words text-[10px] text-ink-400"
                    title={port.service}
                  >
                    {port.service}
                  </span>
                ) : null}
              </div>
              {stateKind === "opened" && mode === "enterprise" ? (
                <p className="mt-1 text-[10px] text-ink-500">
                  {port.state_before
                    ? t("history.compare.portWas", {
                        state: port.state_before,
                      })
                    : t("history.compare.portWasNotPresent")}
                </p>
              ) : null}
              {stateKind === "inconclusive" && port.state_after ? (
                <p className="mt-1 font-mono text-[10px] text-amber-300">
                  {port.state_after}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ComparisonChanges({
  diff,
  devicesBefore,
  devicesAfter,
  mode,
  loading,
  error,
}: ComparisonChangesProps) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <p
        role="status"
        aria-live="polite"
        className="mt-5 rounded-xl border border-line/60 bg-night-800/40 p-3 text-xs text-ink-400"
      >
        {t("history.compare.detailsLoading")}
      </p>
    );
  }
  if (error || !diff) {
    return (
      <p
        role="status"
        className="mt-5 rounded-xl border border-line/60 bg-night-800/40 p-3 text-xs text-ink-400"
      >
        {t("history.compare.detailsUnavailable")}
      </p>
    );
  }

  const confirmedClosed =
    diff.ports_confirmed_closed ??
    diff.ports_closed.filter((port) => port.state_after === "closed");
  const noLongerOpen =
    diff.ports_no_longer_open ??
    diff.ports_closed.filter((port) => port.state_after == null);
  const inconclusive =
    diff.ports_inconclusive ??
    diff.ports_closed.filter(
      (port) => port.state_after != null && port.state_after !== "closed",
    );

  return (
    <div className="mt-5 space-y-5">
      <section
        aria-labelledby="history-device-changes"
        data-testid="device-changes"
      >
        <div className="flex items-center gap-2">
          <Laptop className="h-4 w-4 text-aqua-300" aria-hidden="true" />
          <h3
            id="history-device-changes"
            className="text-sm font-semibold text-white"
          >
            {t("history.compare.deviceChanges")}
          </h3>
        </div>
        <p className="mt-1 text-xs text-ink-400">
          {t("history.compare.deviceCounts", {
            before: devicesBefore,
            after: devicesAfter,
          })}
        </p>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <DeviceCard
            title={t("history.compare.devicesNew")}
            items={diff.devices_new}
            empty={t("history.compare.devicesNewEmpty")}
            tone="mint"
          />
          <DeviceCard
            title={t("history.compare.devicesGone")}
            items={diff.devices_gone}
            empty={t("history.compare.devicesGoneEmpty")}
            tone="berry"
          />
        </div>
        <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.04] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {t("history.compare.devicesChanged")}
            </h4>
            <Badge variant="outline">
              {diff.devices_possible_change.length}
            </Badge>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-ink-500">
            {t("history.compare.devicesChangedHint")}
          </p>
          {diff.devices_possible_change.length === 0 ? (
            <p className="mt-2 rounded-lg border border-dashed border-line/70 bg-night-800/30 p-2 text-[11px] text-ink-500">
              {t("history.compare.devicesChangedEmpty")}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {diff.devices_possible_change.map((change) => (
                <li
                  key={change.ip}
                  className="rounded-lg border border-line/60 bg-night-850/70 p-2"
                >
                  <p className="font-mono text-xs text-ink-100">{change.ip}</p>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-[10px]">
                    {(
                      [
                        ["history.compare.identityBefore", change.before],
                        ["history.compare.identityAfter", change.after],
                      ] as const
                    ).map(([label, device]) => (
                      <div key={label} className="min-w-0">
                        <p className="text-ink-500">{t(label)}</p>
                        <p className="truncate text-ink-200" title={device.hostname ?? undefined}>
                          {device.hostname || t("common.unknown")}
                        </p>
                        <p className="truncate font-mono text-ink-300">
                          {maskMacAddress(device.mac_masked) ?? t("common.unknown")}
                        </p>
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section
        aria-labelledby="history-port-changes"
        data-testid="port-changes"
      >
        <div className="flex items-center gap-2">
          <Plug className="h-4 w-4 text-aqua-300" aria-hidden="true" />
          <h3
            id="history-port-changes"
            className="text-sm font-semibold text-white"
          >
            {t("history.compare.portChanges")}
          </h3>
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <PortCard
            title={t("history.compare.portsOpened")}
            items={diff.ports_opened}
            empty={t("history.compare.portsOpenedEmpty")}
            tone="mint"
            mode={mode}
            stateKind="opened"
            Icon={ArrowUpRight}
          />
          <PortCard
            title={t("history.compare.portsConfirmedClosed")}
            items={confirmedClosed}
            empty={t("history.compare.portsConfirmedEmpty")}
            tone="berry"
            mode={mode}
            Icon={ArrowDownRight}
          />
          <PortCard
            title={t("history.compare.portsNoLongerOpen")}
            items={noLongerOpen}
            empty={t("history.compare.portsNoLongerEmpty")}
            tone="amber"
            mode={mode}
            Icon={HelpCircle}
          />
          <PortCard
            title={t("history.compare.portsInconclusive")}
            items={inconclusive}
            empty={t("history.compare.portsInconclusiveEmpty")}
            tone="violette"
            mode={mode}
            stateKind="inconclusive"
            Icon={HelpCircle}
          />
        </div>
        <p className="mt-3 rounded-xl border border-line/60 bg-night-800/40 p-3 text-[10px] leading-relaxed text-ink-400">
          {t("history.compare.portsNote")}
        </p>
      </section>
    </div>
  );
}
