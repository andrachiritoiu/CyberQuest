import type {
  AppMode,
  Device,
  Language,
  ScanResult,
  SecurityFinding,
} from "../types";
import { localizeText } from "./format";
import {
  isKnownSeverity,
  severityRank,
  sortFindingsBySeverity,
} from "./labels";

/** Info findings are never promoted into a remediation priority. */
const ACTIONABLE_SEVERITIES = new Set(["critical", "high", "medium", "low"]);

export type PriorityDeviceResult =
  | { kind: "available"; device: Device; finding: SecurityFinding }
  | { kind: "multiple"; devices: Device[]; severity: string }
  | { kind: "unavailable" };

/**
 * No explicit priority-device field is available in the contract, so the
 * device is derived from the documented deviceId association and severity
 * order. A tie across devices is reported honestly instead of being broken by
 * a security assumption.
 */
export function selectPriorityDevice(scan: ScanResult): PriorityDeviceResult {
  if (scan.status !== "completed") {
    return { kind: "unavailable" };
  }

  // Real scans carry an authoritative backend choice.
  if (scan.priority !== undefined) {
    if (!scan.priority) {
      return { kind: "unavailable" };
    }
    const { ip, code } = scan.priority;
    const device = scan.devices.find(
      (item) => item.ipAddress === ip || item.id === ip,
    );
    if (!device) {
      return { kind: "unavailable" };
    }
    const finding =
      scan.findings.find(
        (item) =>
          item.code === code &&
          (item.deviceId === ip || item.deviceId === device.id),
      ) ??
      scan.findings.find((item) => item.code === code) ??
      scan.findings.find((item) => item.deviceId === ip);
    if (!finding) {
      return { kind: "unavailable" };
    }
    return { kind: "available", device, finding };
  }

  if (scan.findings.length === 0) {
    return { kind: "unavailable" };
  }

  const sorted = sortFindingsBySeverity(scan.findings);
  const topFinding = sorted[0];

  if (
    !isKnownSeverity(topFinding.severity) ||
    !ACTIONABLE_SEVERITIES.has(topFinding.severity)
  ) {
    return { kind: "unavailable" };
  }

  const topRank = severityRank(topFinding.severity);
  const topFindings = sorted.filter(
    (finding) => severityRank(finding.severity) === topRank,
  );
  const devicesById = new Map(scan.devices.map((device) => [device.id, device]));
  const tiedDevices = new Map<string, Device>();

  for (const finding of topFindings) {
    if (finding.deviceId && devicesById.has(finding.deviceId)) {
      tiedDevices.set(finding.deviceId, devicesById.get(finding.deviceId)!);
    }
  }

  if (tiedDevices.size === 1) {
    const device = [...tiedDevices.values()][0];
    const finding =
      topFindings.find((item) => item.deviceId === device.id) ?? topFinding;
    return { kind: "available", device, finding };
  }

  if (tiedDevices.size > 1) {
    return {
      kind: "multiple",
      devices: [...tiedDevices.values()],
      severity: topFinding.severity,
    };
  }

  return { kind: "unavailable" };
}

export interface FirstActionSelection {
  finding: SecurityFinding;
  device: Device | null;
  recommendation: string;
}

/**
 * Selects the highest-ranked finding that actually carries remediation
 * guidance. Unknown/info severities are skipped rather than guessed at.
 */
export function selectFirstAction(
  scan: ScanResult,
  language: Language,
  mode: AppMode,
): FirstActionSelection | null {
  if (scan.status !== "completed") {
    return null;
  }

  // Real scans carry an authoritative backend first-fix code.
  if (scan.firstFixCode !== undefined) {
    if (!scan.firstFixCode) {
      return null;
    }
    const candidates = scan.findings.filter(
      (finding) => finding.code === scan.firstFixCode,
    );
    const finding =
      candidates.find(
        (item) =>
          scan.priority?.ip !== undefined &&
          item.deviceId === scan.priority.ip,
      ) ?? candidates[0];
    if (!finding) {
      return null;
    }
    const recommendation =
      mode === "family"
        ? localizeText(finding.familyRecommendation, language) ||
          localizeText(finding.recommendation, language)
        : localizeText(finding.recommendation, language);
    if (!recommendation) {
      return null;
    }
    const device = finding.deviceId
      ? (scan.devices.find((item) => item.id === finding.deviceId) ?? null)
      : null;
    return { finding, device, recommendation };
  }

  for (const finding of sortFindingsBySeverity(scan.findings)) {
    if (
      !isKnownSeverity(finding.severity) ||
      !ACTIONABLE_SEVERITIES.has(finding.severity)
    ) {
      continue;
    }

    const recommendation =
      mode === "family"
        ? localizeText(finding.familyRecommendation, language) ||
          localizeText(finding.recommendation, language)
        : localizeText(finding.recommendation, language);

    if (!recommendation) {
      continue;
    }

    const device = finding.deviceId
      ? (scan.devices.find((item) => item.id === finding.deviceId) ?? null)
      : null;

    return { finding, device, recommendation };
  }

  return null;
}
