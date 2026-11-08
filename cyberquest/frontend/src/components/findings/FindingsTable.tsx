import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  ChevronRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "../../hooks/useTranslation";
import {
  findingDevice,
  findingHref,
  type DeviceMap,
  type FindingSortKey,
  type SortDirection,
} from "../../lib/findings";
import { localizeText } from "../../lib/format";
import { getSeverityLabel } from "../../lib/labels";
import type { ScanResult, SecurityFinding } from "../../types";
import { DeviceIcon } from "../common/DeviceIcon";
import { severityTone, StatusBadge } from "../common/StatusBadge";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";

const HEAD_CLASS =
  "px-4 py-3.5 text-left text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-500";

interface FindingsTableProps {
  scan: ScanResult;
  findings: SecurityFinding[];
  devicesById: DeviceMap;
  sortKey: FindingSortKey;
  sortDirection: SortDirection;
  onSort: (key: FindingSortKey) => void;
}

function SortableHeader({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
  className = "",
}: {
  label: string;
  sortKey: FindingSortKey;
  activeKey: FindingSortKey;
  direction: SortDirection;
  onSort: (key: FindingSortKey) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const active = activeKey === sortKey;
  const Icon = !active
    ? ChevronsUpDown
    : direction === "asc"
      ? ArrowUp
      : ArrowDown;

  return (
    <th
      scope="col"
      aria-sort={
        active ? (direction === "asc" ? "ascending" : "descending") : "none"
      }
      className={className}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        aria-label={t("findings.page.sortBy", { column: label })}
        className={`focus-ring inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 uppercase tracking-[0.14em] transition-colors hover:text-ink-200 ${
          active ? "text-ink-200" : ""
        }`}
      >
        {label}
        <Icon className="h-3 w-3" aria-hidden="true" />
      </button>
    </th>
  );
}

export function FindingsTable({
  scan,
  findings,
  devicesById,
  sortKey,
  sortDirection,
  onSort,
}: FindingsTableProps) {
  const { t, language } = useTranslation();

  return (
    <>
      <Card className="hidden overflow-hidden lg:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <caption className="sr-only">
              {t("findings.page.tableCaption", { id: scan.scan_id })}
            </caption>
            <thead className="border-b border-line/70 bg-night-800/60">
              <tr>
                <SortableHeader
                  label={t("findings.table.severity")}
                  sortKey="severity"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                  className={`${HEAD_CLASS} w-[11%]`}
                />
                <th scope="col" className={`${HEAD_CLASS} w-[27%]`}>
                  {t("findings.table.finding")}
                </th>
                <SortableHeader
                  label={t("findings.table.asset")}
                  sortKey="device"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                  className={`${HEAD_CLASS} w-[18%]`}
                />
                <SortableHeader
                  label={t("findings.page.ipColumn")}
                  sortKey="ip"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                  className={`${HEAD_CLASS} w-[12%]`}
                />
                <SortableHeader
                  label={t("findings.table.code")}
                  sortKey="code"
                  activeKey={sortKey}
                  direction={sortDirection}
                  onSort={onSort}
                  className={`${HEAD_CLASS} w-[14%]`}
                />
                <th scope="col" className={`${HEAD_CLASS} w-[9%]`}>
                  {t("findings.page.port")}
                </th>
                <th scope="col" className={`${HEAD_CLASS} w-[9%]`}>
                  {t("findings.page.points")}
                </th>
                <th scope="col" className={`${HEAD_CLASS} w-[12%]`}>
                  {t("findings.page.actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/50">
              {findings.map((finding) => {
                const device = findingDevice(finding, devicesById);
                const title = localizeText(finding.title, language);
                const description = localizeText(
                  finding.description,
                  language,
                );
                return (
                  <tr
                    key={finding.id}
                    className="align-top transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-4">
                      <StatusBadge
                        tone={severityTone(finding.severity)}
                        label={getSeverityLabel(
                          finding.severity,
                          language,
                          "enterprise",
                        )}
                      />
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-white">
                        {title || t("findings.detailsUnavailable")}
                      </p>
                      {description ? (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-500">
                          {description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-4">
                      {device ? (
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-night-800 text-ink-400 ring-1 ring-inset ring-line/60">
                            <DeviceIcon
                              category={device.category}
                              className="h-3.5 w-3.5"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-ink-200">
                              {device.name}
                            </p>
                            {device.hostname ? (
                              <p className="truncate font-mono text-[11px] text-ink-500">
                                {device.hostname}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-ink-500">
                          {t("findings.noAsset")}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 font-mono text-[11px] text-ink-300">
                      {device?.ipAddress || finding.deviceId || "—"}
                    </td>
                    <td className="px-4 py-4">
                      <p className="break-words font-mono text-[10px] text-ink-400">
                        {finding.code || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-mono text-[11px] text-ink-300">
                      {typeof finding.port === "number"
                        ? `${finding.port}${finding.protocol ? `/${finding.protocol}` : ""}`
                        : "—"}
                    </td>
                    <td className="px-4 py-4 font-mono text-[11px] text-ink-300">
                      {typeof finding.points === "number"
                        ? finding.points
                        : "—"}
                    </td>
                    <td className="px-4 py-4">
                      <Button asChild variant="ghost" size="sm">
                        <Link to={findingHref(scan.scan_id, finding.id)}>
                          {t("findings.page.viewEvidence")}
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

      <div className="grid gap-3 lg:hidden">
        {findings.map((finding) => {
          const device = findingDevice(finding, devicesById);
          const title = localizeText(finding.title, language);
          return (
            <Card key={finding.id} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={severityTone(finding.severity)}
                  label={getSeverityLabel(
                    finding.severity,
                    language,
                    "enterprise",
                  )}
                />
                {finding.code ? (
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {finding.code}
                  </Badge>
                ) : null}
              </div>
              <p className="mt-2.5 text-sm font-semibold text-white">
                {title || t("findings.detailsUnavailable")}
              </p>
              <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.12em] text-ink-500">
                    {t("findings.table.asset")}
                  </dt>
                  <dd className="mt-0.5 truncate text-ink-300">
                    {device?.name || t("findings.noAsset")}
                  </dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.12em] text-ink-500">
                    {t("findings.page.ipColumn")}
                  </dt>
                  <dd className="mt-0.5 truncate font-mono text-ink-300">
                    {device?.ipAddress || finding.deviceId || "—"}
                  </dd>
                </div>
              </dl>
              <Button asChild variant="outline" size="sm" className="mt-3">
                <Link to={findingHref(scan.scan_id, finding.id)}>
                  {t("findings.page.viewEvidence")}
                  <ChevronRight aria-hidden="true" />
                </Link>
              </Button>
            </Card>
          );
        })}
      </div>
    </>
  );
}
