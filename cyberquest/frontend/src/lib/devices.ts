import type { Device, DevicePort, DeviceRisk } from "../types";

export type DeviceSortKey = "name" | "ip" | "type" | "risk" | "mac";
export type SortDirection = "asc" | "desc";

const RISK_RANK: Record<DeviceRisk, number> = {
  high_risk: 0,
  attention: 1,
  safe: 2,
};

function compareText(a: string, b: string): number {
  return a.localeCompare(b, "en", { sensitivity: "base", numeric: true });
}

function ipv4Value(ip: string | null | undefined): number | null {
  if (!ip) {
    return null;
  }
  const parts = ip.trim().split(".");
  if (parts.length !== 4) {
    return null;
  }
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      return null;
    }
    const octet = Number(part);
    if (octet > 255) {
      return null;
    }
    value = value * 256 + octet;
  }
  return value;
}

/** IPv4 is compared numerically; other addresses fall back deterministically. */
export function compareIpAddresses(
  a: string | null | undefined,
  b: string | null | undefined,
): number {
  const aValue = ipv4Value(a);
  const bValue = ipv4Value(b);
  if (aValue !== null && bValue !== null) {
    return aValue - bValue;
  }
  if (aValue !== null) {
    return -1;
  }
  if (bValue !== null) {
    return 1;
  }
  return compareText(a ?? "", b ?? "");
}

export function riskRank(risk: DeviceRisk | null | undefined): number {
  return risk ? RISK_RANK[risk] : 3;
}

export function compareDevicePorts(a: DevicePort, b: DevicePort): number {
  return (
    a.port - b.port ||
    compareText(a.protocol, b.protocol) ||
    compareText(a.service ?? "", b.service ?? "") ||
    compareText(a.version ?? "", b.version ?? "")
  );
}

/** Masks the first four octets of a MAC and keeps the last two visible. */
export function maskMacAddress(
  mac: string | null | undefined,
): string | null {
  if (!mac) {
    return null;
  }
  const trimmed = mac.trim();
  const separator = trimmed.includes(":")
    ? ":"
    : trimmed.includes("-")
      ? "-"
      : "";
  if (!separator) {
    return "••";
  }
  const parts = trimmed.split(separator);
  if (parts.length < 2) {
    return "••";
  }
  const visible = Math.min(2, parts.length);
  return parts
    .map((part, index) => (index < parts.length - visible ? "••" : part))
    .join(separator);
}

function compareDevices(a: Device, b: Device, key: DeviceSortKey): number {
  switch (key) {
    case "name":
      return compareText(a.name, b.name);
    case "ip":
      return compareIpAddresses(a.ipAddress, b.ipAddress);
    case "type":
      return compareText(a.category, b.category);
    case "risk":
      return riskRank(a.risk) - riskRank(b.risk);
    case "mac":
      return compareText(a.macAddress ?? "", b.macAddress ?? "");
  }
}

export function sortDevices(
  devices: Device[],
  key: DeviceSortKey,
  direction: SortDirection,
): Device[] {
  return [...devices].sort((a, b) => {
    const comparison = compareDevices(a, b, key) || compareText(a.id, b.id);
    return direction === "asc" ? comparison : -comparison;
  });
}
