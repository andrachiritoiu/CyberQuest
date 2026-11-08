export type AppMode = "family" | "enterprise";

export type AppLanguage = "ro" | "en";

export type Theme = "light" | "dark";

/** Kept as a shorthand for existing imports; prefer AppLanguage in new code. */
export type Language = AppLanguage;

export type ScanStatus = "running" | "completed" | "failed";

export type SecurityStatus = "secure" | "attention" | "critical";

export type DeviceRisk = "safe" | "attention" | "high_risk";

export type KnownSeverity = "critical" | "high" | "medium" | "low" | "info";

/** Backend severities are open-ended at runtime; known values are ordered. */
export type Severity = KnownSeverity;

export type DeviceCategory =
  | "router"
  | "laptop"
  | "smartphone"
  | "tv"
  | "camera"
  | "printer"
  | "other";

export interface LocalizedText {
  en: string;
  ro: string;
}

export interface LocalizedStepList {
  en: string[];
  ro: string[];
}

export interface NetworkInfo {
  name: string;
  gatewayIp: string;
  subnet: string;
}

export interface ScanMeta {
  /** ISO-8601 timestamp, as returned by the backend. */
  scannedAt: string;
  /** Null when the backend does not report a duration. */
  durationSeconds: number | null;
  scannerVersion: string;
}

export interface SecurityScore {
  /** Score reported by the scan engine (0-100). Null when unavailable. */
  value: number | null;
  /** Classification reported by the backend; never derived in the UI. */
  status: SecurityStatus | null;
}

export interface DevicePort {
  port: number;
  protocol: string;
  service?: string | null;
  version?: string | null;
}

export interface Device {
  id: string;
  name: string;
  /** Rendered as plain React text; never interpreted as HTML. */
  hostname?: string | null;
  category: DeviceCategory;
  vendor?: string | null;
  model?: string | null;
  os?: string | null;
  ipAddress?: string | null;
  macAddress?: string | null;
  /** Optional backend assessment; the UI never computes it. */
  risk?: DeviceRisk | null;
  /** Open ports, protocols and detected services, as reported by the backend. */
  ports?: DevicePort[];
  /** ISO-8601 timestamp with offset */
  lastSeen?: string | null;
}

export interface SecurityFinding {
  id: string;
  /** Backend finding code, e.g. RESERVED_IP. Displayed as a technical identifier. */
  code: string;
  /** Raw backend severity; known values are ranked, unknown values are shown as-is. */
  severity: string;
  /** Null when the backend does not associate the finding with a device. */
  deviceId: string | null;
  port?: number | null;
  protocol?: string | null;
  points?: number | null;
  title: LocalizedText;
  /** Plain-language title supplied for Family mode. */
  familyTitle: LocalizedText | null;
  description: LocalizedText;
  /** Plain-language explanation supplied for Family mode. */
  familyDescription: LocalizedText | null;
  /** Backend explanation of why the finding matters. */
  explanation: LocalizedText | null;
  /** Raw evidence text; preserved verbatim and rendered as plain text. */
  evidence: string | null;
  /** Line in the original XML that supports the finding, when reported. */
  evidenceLine: number | null;
  /** Backend-provided remediation guidance. Null means "not provided". */
  recommendation: LocalizedText | null;
  /** Plain-language remediation supplied for Family mode. */
  familyRecommendation: LocalizedText | null;
  /** Backend-provided step-by-step remediation guidance, when available. */
  steps: LocalizedStepList | null;
}

/** Minimal list DTO used to select a scan before loading its details. */
export interface ScanSummary {
  scan_id: string;
  status: ScanStatus;
  scannedAt: string | null;
}

/** A list entry plus its loaded detail, if the detail request succeeded. */
export interface ScanHistoryEntry {
  summary: ScanSummary;
  scan: ScanResult | null;
  detailError: string | null;
}

export interface DeviceSummary {
  total: number;
  safe: number;
  attention: number;
  highRisk: number;
}

export interface FindingSummary {
  total: number;
  bySeverity: Record<string, number>;
}

/** One recorded stage of the backend scan trace. */
export interface ScanTraceStep {
  /** Backend stage identifier, e.g. "start" or "xml_read". */
  step: string;
  ts: string | null;
  detail: Record<string, unknown>;
}

/** A finding as located in the original XML by the backend trace. */
export interface ScanTraceFinding {
  evidenceId: string | null;
  code: string;
  ip: string;
  port: number | null;
  protocol: string | null;
  evidenceLine: number | null;
  /** Untrusted XML text; render as plain text only. */
  xmlExcerpt: string | null;
  /** Untrusted evidence text; render as plain text only. */
  evidence: string | null;
}

/** Result of `GET /api/scans/{id}/trace`. */
export interface ScanTrace {
  scanId: string;
  status: string;
  file: string | null;
  steps: ScanTraceStep[];
  findings: ScanTraceFinding[];
}

export interface ScanResult {
  scan_id: string;
  status: ScanStatus;
  /** Backend error message for a failed scan; untrusted text. */
  error: string | null;
  /** Backend source of the scan: "import" or "live". */
  source?: string | null;
  /** Original scan file name reported by the backend; untrusted text. */
  file?: string | null;
  network: NetworkInfo;
  meta: ScanMeta;
  /** Null while running or when the backend did not provide a score. */
  score: SecurityScore | null;
  devices: Device[];
  findings: SecurityFinding[];
  deviceSummary: DeviceSummary;
  findingSummary: FindingSummary;
  /** Backend-selected priority asset, when the real contract provides it. */
  priority?: { ip: string; code: string } | null;
  /** Backend-selected first remediation code. Null means "none". */
  firstFixCode?: string | null;
}
