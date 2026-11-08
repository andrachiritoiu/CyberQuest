import { RotateCcw, Search } from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import { getSeverityLabel } from "../../lib/labels";
import type { FindingFilters } from "../../lib/findings";
import type { AppMode, Device } from "../../types";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

const CONTROL_CLASS =
  "focus-ring h-10 w-full rounded-xl border border-line/80 bg-night-850/80 px-3 text-sm text-ink-100 placeholder:text-ink-500";

interface FindingsFilterBarProps {
  filters: FindingFilters;
  onChange: (filters: FindingFilters) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
  severities: string[];
  devices: Device[];
  codes: string[];
  resultCount: number;
  totalCount: number;
  mode: AppMode;
}

export function FindingsFilterBar({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
  severities,
  devices,
  codes,
  resultCount,
  totalCount,
  mode,
}: FindingsFilterBarProps) {
  const { t, language } = useTranslation();

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-sm font-semibold tracking-tight text-white">
          {t("findings.page.filters")}
        </h2>
        <p
          role="status"
          aria-live="polite"
          className="text-xs text-ink-400"
        >
          {t("findings.page.results", {
            count: resultCount,
            total: totalCount,
          })}
        </p>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <label
            htmlFor="findings-search"
            className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500"
          >
            {t("findings.page.searchLabel")}
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <input
              id="findings-search"
              type="search"
              value={filters.query}
              onChange={(event) =>
                onChange({ ...filters, query: event.target.value })
              }
              placeholder={t("findings.page.searchPlaceholder")}
              className={`${CONTROL_CLASS} pl-9`}
            />
          </div>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="findings-severity"
            className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500"
          >
            {t("findings.page.severityFilter")}
          </label>
          <select
            id="findings-severity"
            value={filters.severity}
            onChange={(event) =>
              onChange({ ...filters, severity: event.target.value })
            }
            className={CONTROL_CLASS}
          >
            <option value="">{t("findings.page.allSeverities")}</option>
            {severities.map((severity) => (
              <option key={severity} value={severity}>
                {getSeverityLabel(severity, language, mode)}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="findings-device"
            className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500"
          >
            {t("findings.page.deviceFilter")}
          </label>
          <select
            id="findings-device"
            value={filters.deviceId}
            onChange={(event) =>
              onChange({ ...filters, deviceId: event.target.value })
            }
            className={CONTROL_CLASS}
          >
            <option value="">{t("findings.page.allDevices")}</option>
            {devices.map((device) => (
              <option key={device.id} value={device.id}>
                {device.name}
                {device.ipAddress ? ` — ${device.ipAddress}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="findings-code"
            className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-500"
          >
            {t("findings.page.codeFilter")}
          </label>
          <select
            id="findings-code"
            value={filters.code}
            onChange={(event) =>
              onChange({ ...filters, code: event.target.value })
            }
            className={`${CONTROL_CLASS} font-mono text-xs`}
          >
            <option value="">{t("findings.page.allCodes")}</option>
            {codes.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          disabled={!hasActiveFilters}
          className="sm:col-span-2 lg:col-span-1"
        >
          <RotateCcw aria-hidden="true" />
          {t("findings.page.reset")}
        </Button>
      </div>
    </Card>
  );
}
