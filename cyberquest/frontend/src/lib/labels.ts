import { translate, type TranslationKey } from "../i18n";
import type {
  AppMode,
  DeviceRisk,
  KnownSeverity,
  Language,
  SecurityFinding,
} from "../types";

export const RISK_LABEL_KEYS = {
  safe: "risk.safe",
  attention: "risk.attention",
  high_risk: "risk.highRisk",
} as const satisfies Record<DeviceRisk, TranslationKey>;

export const DEVICE_RISK_FAMILY_KEYS = {
  safe: "devices.risk.safeFamily",
  attention: "devices.risk.attentionFamily",
  high_risk: "devices.risk.highRiskFamily",
} as const satisfies Record<DeviceRisk, TranslationKey>;

/**
 * Provisional ordering of the severities used by the backend contract.
 * Unknown severities are never assigned a security rank; they sort last
 * and are displayed verbatim.
 */
export const KNOWN_SEVERITIES: KnownSeverity[] = [
  "critical",
  "high",
  "medium",
  "low",
  "info",
];

export function isKnownSeverity(value: string): value is KnownSeverity {
  return (KNOWN_SEVERITIES as string[]).includes(value);
}

export function severityRank(severity: string): number {
  const rank = KNOWN_SEVERITIES.indexOf(severity as KnownSeverity);
  return rank === -1 ? Number.MAX_SAFE_INTEGER : rank;
}

/** Stable sort: ties keep their original order. */
export function sortFindingsBySeverity<T extends { severity: string }>(
  findings: T[],
): T[] {
  return findings
    .map((finding, index) => ({ finding, index }))
    .sort(
      (a, b) =>
        severityRank(a.finding.severity) - severityRank(b.finding.severity) ||
        a.index - b.index,
    )
    .map(({ finding }) => finding);
}

export function getSeverityLabel(
  severity: string,
  language: Language,
  mode: AppMode,
): string {
  if (!isKnownSeverity(severity)) {
    return severity.trim() || translate(language, "severity.unknown");
  }
  const key =
    mode === "family"
      ? (`severity.family.${severity}` as const)
      : (`severity.${severity}` as const);
  return translate(language, key);
}

const SECURITY_STATUS_KEYS: Record<string, TranslationKey> = {
  secure: "status.secure",
  attention: "status.attention",
  critical: "status.critical",
};

export function getSecurityStatusLabel(
  status: string,
  language: Language,
): string | null {
  const key = SECURITY_STATUS_KEYS[status.toLowerCase()];
  return key ? translate(language, key) : null;
}

/**
 * Matches findings across scans using the backend-documented association
 * (device/ip + code + port + protocol). Falls back to the stable finding id.
 */
export function findingMatchKey(
  finding: Pick<
    SecurityFinding,
    "id" | "code" | "deviceId" | "port" | "protocol"
  >,
): string {
  if (finding.code && finding.deviceId) {
    return [
      finding.deviceId,
      finding.code,
      finding.port ?? "",
      finding.protocol ?? "",
    ].join("|");
  }
  return finding.id;
}

const SCAN_STATUS_KEYS: Record<string, TranslationKey> = {
  running: "scan.status.running",
  completed: "scan.status.completed",
  failed: "scan.status.failed",
};

export function getScanStatusLabel(
  status: string,
  language: Language,
): string {
  const key = SCAN_STATUS_KEYS[status.toLowerCase()];
  return translate(language, key ?? "scan.status.unknown");
}
