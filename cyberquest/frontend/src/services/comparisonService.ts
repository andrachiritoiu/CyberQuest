import { apiRequest } from "./api";

export interface DiffDevice {
  ip: string;
  hostname: string | null;
  vendor: string | null;
  mac_masked: string | null;
  type: string | null;
}

export interface DiffDeviceChange {
  ip: string;
  before: DiffDevice;
  after: DiffDevice;
}

export interface DiffPort {
  ip: string;
  port: number;
  protocol: string;
  service: string | null;
  state_before: string | null;
  state_after: string | null;
}

export interface DiffFinding {
  ip: string;
  port: number | null;
  protocol: string | null;
  code: string;
  severity: string | null;
  points: number;
}

export interface ScanDiff {
  before_scan_id: number;
  after_scan_id: number;
  score_before: number | null;
  score_after: number | null;
  score_delta: number | null;
  score_trend: "up" | "down" | "same" | null;
  devices_new: DiffDevice[];
  devices_gone: DiffDevice[];
  devices_possible_change: DiffDeviceChange[];
  ports_opened: DiffPort[];
  ports_closed: DiffPort[];
  ports_confirmed_closed?: DiffPort[];
  ports_no_longer_open?: DiffPort[];
  ports_inconclusive?: DiffPort[];
  findings_resolved: DiffFinding[];
  findings_persistent: DiffFinding[];
  findings_new: DiffFinding[];
  findings_unverified: DiffFinding[];
}

/** Backend comparison DTO; never recompute differences client-side for devices/ports. */
export async function fetchScanDiff(
  beforeId: string,
  afterId: string,
  signal?: AbortSignal,
): Promise<ScanDiff> {
  return apiRequest<ScanDiff>(
    `/api/scans/${encodeURIComponent(beforeId)}/compare/${encodeURIComponent(afterId)}`,
    { signal },
  );
}
