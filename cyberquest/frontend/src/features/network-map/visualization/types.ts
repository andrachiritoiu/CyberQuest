export type Language = 'ro' | 'en';
export type Audience = 'beginner' | 'senior' | 'advanced';
export type DeviceType = 'router' | 'laptop' | 'desktop' | 'camera' | 'tv' | 'printer' | 'iot' | 'hub' | 'server' | 'phone' | 'unknown';
export type RiskLevel = 'high' | 'medium' | 'low' | 'info' | 'none' | 'unknown';
export const FINDING_CODES = ['TELNET_OPEN','RDP_EXPOSED','VNC_EXPOSED','DB_EXPOSED','CAMERA_STREAM_EXPOSED','OUTDATED_SERVICE','FTP_CLEARTEXT','HTTP_ADMIN_CLEARTEXT','SMB_EXPOSED','MQTT_EXPOSED','UPNP_EXPOSED','SNMP_EXPOSED','PRINTER_RAW_EXPOSED','UNKNOWN_DEVICE','SSH_OPEN'] as const;
export type FindingCode = typeof FINDING_CODES[number];
export interface TopologyFinding {
  readonly id: string; readonly code: string; readonly severity?: string;
  readonly port: number | null; readonly protocol: string | null;
  readonly evidence?: string; readonly evidenceId?: string;
}
export interface OpenPort { readonly port: number; readonly protocol: string; readonly service?: string; readonly version?: string }
export interface TopologyDevice {
  readonly id: string; readonly name?: string; readonly ip?: string; readonly hostname?: string;
  readonly type: DeviceType; readonly reportedType?: string; readonly vendor?: string;
  readonly ports: readonly OpenPort[]; readonly findings: readonly TopologyFinding[];
  /** True only when the caller actually supplied a completed finding assessment. */
  readonly assessed: boolean;
}
export interface TopologyScan {
  readonly scanId: string | null; readonly source: 'scan' | 'demo';
  readonly status: 'completed' | 'running' | 'failed' | 'unknown';
  readonly network?: string; readonly gatewayIp?: string; readonly networkScore: number | null;
  readonly devices: readonly TopologyDevice[]; readonly unassignedFindings: readonly TopologyFinding[];
  readonly diagnostics: readonly string[];
}
export interface FindingContext { scanId: string | null; source: 'scan' | 'demo'; device: TopologyDevice; finding: TopologyFinding }
export interface SmartHomeTopologyProps {
  scan?: TopologyScan | null; initialLanguage?: Language; initialAudience?: Audience;
  initialDeviceId?: string; onOpenFixLab?: (context: FindingContext) => void;
  deviceDetailsHref?: (deviceId: string) => string;
}
export type Localized = Record<Language, string>;
