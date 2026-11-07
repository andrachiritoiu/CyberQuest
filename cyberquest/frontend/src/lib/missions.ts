import type { TranslationKey, TranslationVars } from "../i18n";
import type {
  Device,
  DeviceCategory,
  Language,
  ScanResult,
  SecurityFinding,
} from "../types";
import { localizeText } from "./format";
import { findingMatchKey, sortFindingsBySeverity } from "./labels";

export type LearningZoneId =
  | "router-castle"
  | "laptop-lab"
  | "smart-home-island";

export interface LearningZoneMeta {
  id: LearningZoneId;
  titleKey: TranslationKey;
  subtitleKey: TranslationKey;
  topicKeys: TranslationKey[];
  visual: "castle" | "lab" | "island";
}

export const LEARNING_ZONES: LearningZoneMeta[] = [
  {
    id: "router-castle",
    titleKey: "zones.routerCastle.title",
    subtitleKey: "zones.routerCastle.subtitle",
    topicKeys: [
      "zones.routerCastle.topicRouter",
      "zones.routerCastle.topicWifi",
      "zones.routerCastle.topicFirmware",
      "zones.routerCastle.topicConfiguration",
    ],
    visual: "castle",
  },
  {
    id: "laptop-lab",
    titleKey: "zones.laptopLab.title",
    subtitleKey: "zones.laptopLab.subtitle",
    topicKeys: [
      "zones.laptopLab.topicUpdates",
      "zones.laptopLab.topicServices",
      "zones.laptopLab.topicConfiguration",
      "zones.laptopLab.topicProtection",
    ],
    visual: "lab",
  },
  {
    id: "smart-home-island",
    titleKey: "zones.smartHomeIsland.title",
    subtitleKey: "zones.smartHomeIsland.subtitle",
    topicKeys: [
      "zones.smartHomeIsland.topicCameras",
      "zones.smartHomeIsland.topicTvs",
      "zones.smartHomeIsland.topicIot",
      "zones.smartHomeIsland.topicConfiguration",
    ],
    visual: "island",
  },
];

export function findLearningZone(
  zoneId: string | undefined,
): LearningZoneMeta | undefined {
  return LEARNING_ZONES.find((zone) => zone.id === zoneId);
}

/**
 * Explicit mapping of engine finding codes to learning zones. Codes whose
 * home is ambiguous (SSH_OPEN, UNKNOWN_DEVICE) and informational findings
 * fall back to the generic mission instead of being forced into a zone.
 * The mapping lives here so it stays reviewable and maintainable.
 */
const ZONE_BY_CODE: Record<string, LearningZoneId> = {
  TELNET_OPEN: "router-castle",
  HTTP_ADMIN_CLEARTEXT: "router-castle",
  UPNP_EXPOSED: "router-castle",
  SNMP_EXPOSED: "router-castle",
  RDP_EXPOSED: "laptop-lab",
  VNC_EXPOSED: "laptop-lab",
  SMB_EXPOSED: "laptop-lab",
  FTP_CLEARTEXT: "laptop-lab",
  OUTDATED_SERVICE: "laptop-lab",
  DB_EXPOSED: "laptop-lab",
  CAMERA_STREAM_EXPOSED: "smart-home-island",
  PRINTER_RAW_EXPOSED: "smart-home-island",
  MQTT_EXPOSED: "smart-home-island",
};

const NEVER_ZONED_CODES = new Set([
  "SSH_OPEN",
  "UNKNOWN_DEVICE",
  "RESERVED_IP",
]);

const ZONE_BY_CATEGORY: Partial<Record<DeviceCategory, LearningZoneId>> = {
  router: "router-castle",
  laptop: "laptop-lab",
  camera: "smart-home-island",
  tv: "smart-home-island",
  printer: "smart-home-island",
};

/** Codes whose mission content documents a 20 XP reward. */
const XP_AWARD_CODES = new Set([
  "TELNET_OPEN",
  "HTTP_ADMIN_CLEARTEXT",
  "DB_EXPOSED",
  "SMB_EXPOSED",
  "CAMERA_STREAM_EXPOSED",
  "UPNP_EXPOSED",
  "RDP_EXPOSED",
  "VNC_EXPOSED",
  "OUTDATED_SERVICE",
  "FTP_CLEARTEXT",
  "MQTT_EXPOSED",
  "SNMP_EXPOSED",
  "PRINTER_RAW_EXPOSED",
  "UNKNOWN_DEVICE",
  "SSH_OPEN",
]);

export const MISSION_XP = 20;

export function classifyFindingZone(
  finding: SecurityFinding,
  device: Device | null,
): LearningZoneId | null {
  const code = finding.code.trim().toUpperCase();
  const mapped = ZONE_BY_CODE[code];
  if (mapped) {
    return mapped;
  }
  if (NEVER_ZONED_CODES.has(code)) {
    return null;
  }
  return device ? (ZONE_BY_CATEGORY[device.category] ?? null) : null;
}

export function missionKeyFor(finding: SecurityFinding): string {
  return findingMatchKey(finding);
}

export interface LearningMission {
  key: string;
  scanId: string;
  finding: SecurityFinding;
  device: Device | null;
  zoneId: LearningZoneId | null;
  title: string;
  explanation: string;
  recommendation: string | null;
  steps: string[];
  stepsFromBackend: boolean;
  severity: string;
  xp: number;
}

type Translate = (key: TranslationKey, vars?: TranslationVars) => string;

export function buildLearningMission(
  scan: ScanResult,
  finding: SecurityFinding,
  language: Language,
  t: Translate,
): LearningMission {
  const device = finding.deviceId
    ? (scan.devices.find((item) => item.id === finding.deviceId) ?? null)
    : null;
  const zoneId = classifyFindingZone(finding, device);
  const title =
    localizeText(finding.familyTitle, language) ||
    localizeText(finding.title, language) ||
    finding.code;
  const explanation =
    localizeText(finding.familyDescription, language) ||
    localizeText(finding.description, language) ||
    localizeText(finding.explanation, language);
  const recommendation =
    localizeText(finding.familyRecommendation, language) ||
    localizeText(finding.recommendation, language) ||
    null;

  const backendSteps = finding.steps ? finding.steps[language] : [];
  const stepsFromBackend = backendSteps.length > 0;
  const steps = stepsFromBackend
    ? backendSteps
    : [
        ...(explanation ? [t("mission.genericStepUnderstand")] : []),
        ...(recommendation
          ? [t("mission.genericStepRecommendation", { recommendation })]
          : []),
        t("mission.genericStepVerify"),
      ];

  return {
    key: missionKeyFor(finding),
    scanId: scan.scan_id,
    finding,
    device,
    zoneId,
    title,
    explanation,
    recommendation,
    steps,
    stepsFromBackend,
    severity: finding.severity,
    xp:
      zoneId && XP_AWARD_CODES.has(finding.code.trim().toUpperCase())
        ? MISSION_XP
        : 0,
  };
}

/** All findings become missions; unclassified ones use the generic path. */
export function buildMissionsForScan(
  scan: ScanResult,
  language: Language,
  t: Translate,
): LearningMission[] {
  if (scan.status !== "completed") {
    return [];
  }
  return sortFindingsBySeverity(scan.findings).map((finding) =>
    buildLearningMission(scan, finding, language, t),
  );
}

export function missionsForZone(
  missions: LearningMission[],
  zoneId: LearningZoneId,
): LearningMission[] {
  return missions.filter((mission) => mission.zoneId === zoneId);
}

export function genericMissions(
  missions: LearningMission[],
): LearningMission[] {
  return missions.filter((mission) => mission.zoneId === null);
}

export function findMissionByKey(
  missions: LearningMission[],
  key: string | null,
): LearningMission | null {
  if (!key) {
    return null;
  }
  return missions.find((mission) => mission.key === key) ?? null;
}

export function missionHref(
  scanId: string,
  finding: SecurityFinding,
): string {
  const params = new URLSearchParams({
    scan_id: scanId,
    finding: missionKeyFor(finding),
  });
  return `/academy/mission?${params.toString()}`;
}

export function zoneHref(
  zoneId: LearningZoneId,
  scanId?: string | null,
): string {
  const base = `/academy/zones/${zoneId}`;
  return scanId ? `${base}?scan_id=${encodeURIComponent(scanId)}` : base;
}
