import type { Device, SecurityFinding } from "../types";
import { isKnownSeverity, severityRank } from "./labels";

export type FindingSortKey = "severity" | "code" | "device" | "ip";
export type SortDirection = "asc" | "desc";

export interface FindingFilters {
  /** Empty string means "all severities". */
  severity: string;
  /** Empty string means "all devices". */
  deviceId: string;
  /** Empty string means "all finding codes". */
  code: string;
  query: string;
}

export const EMPTY_FINDING_FILTERS: FindingFilters = {
  severity: "",
  deviceId: "",
  code: "",
  query: "",
};

export type DeviceMap = Map<string, Device>;

export function findingDevice(
  finding: SecurityFinding,
  devicesById: DeviceMap,
): Device | null {
  return finding.deviceId ? (devicesById.get(finding.deviceId) ?? null) : null;
}

function searchableText(
  finding: SecurityFinding,
  devicesById: DeviceMap,
): string {
  const device = findingDevice(finding, devicesById);
  return [
    finding.code,
    finding.severity,
    finding.port,
    finding.protocol,
    finding.title.en,
    finding.title.ro,
    finding.description.en,
    finding.description.ro,
    finding.deviceId,
    device?.name,
    device?.hostname,
    device?.ipAddress,
    device?.vendor,
  ]
    .filter((value) => value !== null && value !== undefined)
    .join(" ")
    .toLocaleLowerCase();
}

/** Applies severity, device and free-text filters without changing order. */
export function filterFindings(
  findings: SecurityFinding[],
  filters: FindingFilters,
  devicesById: DeviceMap,
): SecurityFinding[] {
  const query = filters.query.trim().toLocaleLowerCase();
  return findings.filter((finding) => {
    if (filters.severity && finding.severity !== filters.severity) {
      return false;
    }
    if (filters.deviceId && finding.deviceId !== filters.deviceId) {
      return false;
    }
    if (filters.code && finding.code !== filters.code) {
      return false;
    }
    if (query && !searchableText(finding, devicesById).includes(query)) {
      return false;
    }
    return true;
  });
}

/** Parses a dotted IPv4 address into a numeric key. Invalid values return null. */
export function ipv4ToNumber(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }
  const parts = value.trim().split(".");
  if (parts.length !== 4) {
    return null;
  }
  let result = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      return null;
    }
    const octet = Number(part);
    if (octet > 255) {
      return null;
    }
    result = result * 256 + octet;
  }
  return result;
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, "en", { sensitivity: "base", numeric: true });
}

function sortComparer(
  a: SecurityFinding,
  b: SecurityFinding,
  key: FindingSortKey,
  direction: SortDirection,
  devicesById: DeviceMap,
): number {
  if (key === "severity") {
    const aKnown = isKnownSeverity(a.severity);
    const bKnown = isKnownSeverity(b.severity);
    if (!aKnown && !bKnown) {
      return 0;
    }
    if (!aKnown) {
      return 1;
    }
    if (!bKnown) {
      return -1;
    }
    const delta = severityRank(a.severity) - severityRank(b.severity);
    return direction === "asc" ? delta : -delta;
  }

  if (key === "code") {
    const delta = compareText(a.code, b.code);
    return direction === "asc" ? delta : -delta;
  }

  if (key === "device") {
    const deviceA = findingDevice(a, devicesById);
    const deviceB = findingDevice(b, devicesById);
    const nameA = deviceA?.name ?? "";
    const nameB = deviceB?.name ?? "";
    if (!nameA && !nameB) {
      return 0;
    }
    if (!nameA) {
      return 1;
    }
    if (!nameB) {
      return -1;
    }
    const delta = compareText(nameA, nameB);
    return direction === "asc" ? delta : -delta;
  }

  const deviceA = findingDevice(a, devicesById);
  const deviceB = findingDevice(b, devicesById);
  const ipA = ipv4ToNumber(deviceA?.ipAddress ?? a.deviceId);
  const ipB = ipv4ToNumber(deviceB?.ipAddress ?? b.deviceId);
  if (ipA === null && ipB === null) {
    return 0;
  }
  if (ipA === null) {
    return 1;
  }
  if (ipB === null) {
    return -1;
  }
  const delta = ipA - ipB;
  return direction === "asc" ? delta : -delta;
}

/**
 * Stable sort: equal keys keep the backend order for both directions.
 * Values that cannot be ranked (unknown severity, missing/invalid IP) sort
 * last regardless of direction rather than being guessed at.
 */
export function sortFindings(
  findings: SecurityFinding[],
  key: FindingSortKey,
  direction: SortDirection,
  devicesById: DeviceMap,
): SecurityFinding[] {
  return findings
    .map((finding, index) => ({ finding, index }))
    .sort((a, b) => {
      const delta = sortComparer(
        a.finding,
        b.finding,
        key,
        direction,
        devicesById,
      );
      return delta !== 0 ? delta : a.index - b.index;
    })
    .map(({ finding }) => finding);
}

/** Distinct severity values in backend rank order, then unknown values. */
export function distinctSeverities(findings: SecurityFinding[]): string[] {
  const values = new Set(findings.map((finding) => finding.severity));
  return [...values].sort((a, b) => {
    const aKnown = isKnownSeverity(a);
    const bKnown = isKnownSeverity(b);
    if (aKnown && bKnown) {
      return severityRank(a) - severityRank(b);
    }
    if (aKnown) {
      return -1;
    }
    if (bKnown) {
      return 1;
    }
    return compareText(a, b);
  });
}

/** Distinct finding codes in a stable, case-insensitive order. */
export function distinctCodes(findings: SecurityFinding[]): string[] {
  const values = new Set(
    findings.map((finding) => finding.code).filter(Boolean),
  );
  return [...values].sort((a, b) => compareText(a, b));
}

export function findingHref(scanId: string, findingId: string): string {
  return `/findings/${encodeURIComponent(findingId)}?scan_id=${encodeURIComponent(scanId)}`;
}
