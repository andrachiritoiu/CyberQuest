import scanFixture from "../mocks/scan.json";
import type {
  Device,
  DeviceCategory,
  DevicePort,
  DeviceRisk,
  DeviceSummary,
  FindingSummary,
  LocalizedStepList,
  LocalizedText,
  ScanHistoryEntry,
  ScanResult,
  ScanStatus,
  ScanSummary,
  SecurityFinding,
  SecurityScore,
} from "../types";
import { ApiError, apiRequest, isMockDataEnabled } from "./api";

type ScanFixture = Omit<ScanResult, "deviceSummary" | "findingSummary">;

export type MockScanState =
  | "completed"
  | "running"
  | "failed"
  | "empty"
  | "noDevices";

/** Confirmed endpoints from cyberquest/docs/api.md. */
export const SCAN_LIST_ENDPOINT = "/api/scans";
export const IMPORT_SCAN_ENDPOINT = "/api/scans/import";
export const LIVE_SCAN_ENDPOINT = "/api/scans/live";
export const NETWORK_INFO_ENDPOINT = "/api/network/info";

const IMPORT_FILE_FIELD = "file";

interface ApiScanSummary {
  scan_id: number;
  file?: string | null;
  network_score?: number | null;
  created_at?: string | null;
  source?: string | null;
  status?: string | null;
}

interface ApiPort {
  port: number;
  protocol?: string | null;
  state?: string | null;
  service?: string | null;
  product?: string | null;
  version?: string | null;
  title?: string | null;
  tunnel?: string | null;
}

interface ApiDevice {
  ip: string;
  mac_masked?: string | null;
  vendor?: string | null;
  hostname?: string | null;
  type?: string | null;
  ports?: ApiPort[] | null;
}

interface ApiFinding {
  ip: string;
  port?: number | null;
  protocol?: string | null;
  code: string;
  severity?: string | null;
  points?: number | null;
  evidence_id?: string | null;
  evidence_line?: number | null;
  evidence?: string | null;
}

interface ApiMostDangerous {
  ip: string;
  code: string;
}

interface ApiScanRecord {
  scan_id: number;
  status?: string | null;
  error?: string | null;
  source?: string | null;
  file?: string | null;
  network?: string | null;
  created_at?: string | null;
  network_score?: number | null;
  most_dangerous?: ApiMostDangerous | null;
  first_fix_code?: string | null;
  devices?: ApiDevice[] | null;
  findings?: ApiFinding[] | null;
}

interface ApiExplanation {
  code: string;
  lang: string;
  title: string;
  explanation: string;
  steps: string[];
  references: string[];
  fallback: boolean;
}

interface ApiNetworkInfo {
  interface_name?: string | null;
  local_ip?: string | null;
  subnet?: string | null;
  gateway?: string | null;
  ssid?: string | null;
  is_team_hotspot?: boolean | null;
}

interface ApiLiveScanAccepted {
  scan_id: number;
  status: string;
  target: string;
}

export interface NetworkInfoResult {
  interfaceName: string | null;
  localIp: string | null;
  subnet: string | null;
  gateway: string | null;
  ssid: string | null;
  isTeamHotspot: boolean;
}

const MOCK_STATES: MockScanState[] = [
  "completed",
  "running",
  "failed",
  "empty",
  "noDevices",
];
const MOCK_LATENCY_MS = 450;
const MOCK_IMPORT_DELAY_MS = 900;
const MOCK_LIVE_START_DELAY_MS = 600;
const MOCK_LIVE_DURATION_MS = 8000;
const fixture = scanFixture as unknown as ScanFixture;

interface MockScanEntry {
  fixture: ScanFixture;
  completesAt: number | null;
}

const mockScanStore = new Map<string, MockScanEntry>();
let mockImportSequence = 0;
let mockLiveSequence = 0;

function normalizeLocalized(value: unknown): LocalizedText | null {
  if (typeof value === "string") {
    const text = value.trim();
    return text ? { en: text, ro: text } : null;
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const en = typeof record.en === "string" ? record.en.trim() : "";
    const ro = typeof record.ro === "string" ? record.ro.trim() : "";
    if (!en && !ro) {
      return null;
    }
    return { en: en || ro, ro: ro || en };
  }
  return null;
}

function normalizeSteps(value: unknown): LocalizedStepList | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const record = value as Record<string, unknown>;
  const read = (raw: unknown): string[] =>
    Array.isArray(raw)
      ? raw
          .filter((step): step is string => typeof step === "string")
          .map((step) => step.trim())
          .filter(Boolean)
      : [];
  const ro = read(record.ro);
  const en = read(record.en);
  if (ro.length === 0 && en.length === 0) {
    return null;
  }
  return { ro: ro.length > 0 ? ro : en, en: en.length > 0 ? en : ro };
}

function normalizeScore(raw: SecurityScore | null): SecurityScore | null {
  if (!raw) {
    return null;
  }
  const value =
    typeof raw.value === "number" && Number.isFinite(raw.value)
      ? raw.value
      : null;
  return { value, status: raw.status ?? null };
}

function normalizeFinding(
  raw: SecurityFinding,
  index: number,
): SecurityFinding {
  return {
    id: raw.id || `finding-${index}`,
    code: typeof raw.code === "string" ? raw.code.trim() : "",
    severity:
      typeof raw.severity === "string" ? raw.severity.trim().toLowerCase() : "",
    deviceId:
      typeof raw.deviceId === "string" && raw.deviceId ? raw.deviceId : null,
    port: typeof raw.port === "number" ? raw.port : null,
    protocol: typeof raw.protocol === "string" ? raw.protocol : null,
    points: typeof raw.points === "number" ? raw.points : null,
    title: normalizeLocalized(raw.title) ?? { en: "", ro: "" },
    familyTitle: normalizeLocalized(raw.familyTitle),
    description: normalizeLocalized(raw.description) ?? { en: "", ro: "" },
    familyDescription: normalizeLocalized(raw.familyDescription),
    explanation: normalizeLocalized(raw.explanation),
    evidenceLine:
      typeof raw.evidenceLine === "string" && raw.evidenceLine.length > 0
        ? raw.evidenceLine
        : null,
    recommendation: normalizeLocalized(raw.recommendation),
    familyRecommendation: normalizeLocalized(raw.familyRecommendation),
    steps: normalizeSteps((raw as { steps?: unknown }).steps),
  };
}

function normalizePort(raw: DevicePort): DevicePort | null {
  if (typeof raw.port !== "number" || !Number.isFinite(raw.port)) {
    return null;
  }
  return {
    port: raw.port,
    protocol:
      typeof raw.protocol === "string" ? raw.protocol.trim().toLowerCase() : "",
    service:
      typeof raw.service === "string" && raw.service.trim()
        ? raw.service
        : null,
    version:
      typeof raw.version === "string" && raw.version.trim()
        ? raw.version
        : null,
  };
}

function normalizeDevice(raw: Device): Device {
  const risks: DeviceRisk[] = ["safe", "attention", "high_risk"];
  return {
    ...raw,
    hostname: typeof raw.hostname === "string" ? raw.hostname : null,
    ipAddress: typeof raw.ipAddress === "string" ? raw.ipAddress : null,
    risk: raw.risk && risks.includes(raw.risk) ? raw.risk : null,
    ports: Array.isArray(raw.ports)
      ? raw.ports
          .map(normalizePort)
          .filter((port): port is DevicePort => port !== null)
      : [],
  };
}

function summarizeDevices(devices: Device[]): DeviceSummary {
  return {
    total: devices.length,
    safe: devices.filter((device) => device.risk === "safe").length,
    attention: devices.filter((device) => device.risk === "attention").length,
    highRisk: devices.filter((device) => device.risk === "high_risk").length,
  };
}

function summarizeFindings(findings: SecurityFinding[]): FindingSummary {
  const bySeverity: Record<string, number> = {};
  for (const finding of findings) {
    const key = finding.severity || "unknown";
    bySeverity[key] = (bySeverity[key] ?? 0) + 1;
  }
  return { total: findings.length, bySeverity };
}

/** Summaries are derived for display only; they never override backend values. */
export function normalizeScan(raw: ScanFixture): ScanResult {
  const devices = Array.isArray(raw.devices)
    ? raw.devices.map(normalizeDevice)
    : [];
  const findings = Array.isArray(raw.findings)
    ? raw.findings.map(normalizeFinding)
    : [];

  return {
    ...raw,
    score: normalizeScore(raw.score),
    devices,
    findings,
    deviceSummary: summarizeDevices(devices),
    findingSummary: summarizeFindings(findings),
  };
}

function readMockState(): MockScanState {
  if (typeof window === "undefined") {
    return "completed";
  }
  const requested = new URLSearchParams(window.location.search).get("mockState");
  return MOCK_STATES.find((state) => state === requested) ?? "completed";
}

function hasExplicitMockState(): boolean {
  return (
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("mockState")
  );
}

/**
 * Builds the demo response for a lifecycle state. Only completed scans carry
 * results or a score; running/failed fixtures mirror the documented shape.
 */
function buildMockScan(state: MockScanState): ScanFixture {
  const base = structuredClone(fixture);

  switch (state) {
    case "running":
      return {
        ...base,
        status: "running",
        error: null,
        score: null,
        devices: [],
        findings: [],
        meta: { ...base.meta, durationSeconds: 0 },
      };
    case "failed":
      return {
        ...base,
        status: "failed",
        error:
          "The scan engine could not complete the network probe before timing out.",
        score: null,
        devices: [],
        findings: [],
        meta: { ...base.meta, durationSeconds: 0 },
      };
    case "empty":
      return {
        ...base,
        status: "completed",
        error: null,
        score: { value: 96, status: "secure" },
        findings: [],
        devices: base.devices.map((device) => ({ ...device, risk: null })),
      };
    case "noDevices":
      return {
        ...base,
        status: "completed",
        error: null,
        score: null,
        devices: [],
        findings: [],
      };
    case "completed":
      return base;
  }
}

const V6A_SCAN_ID = "demo-v6a-2026-11-07";
const V6B_SCAN_ID = "demo-v6b-2026-11-07";

/**
 * Clearly labelled, contract-compatible V6a/V6b demonstration fixtures.
 * V6a: score 60 with three findings. V6b: score 100 with no findings.
 * Finding ids are stable across the demo so comparisons can match them.
 */
function buildV6aFixture(): ScanFixture {
  const base = structuredClone(fixture);
  return {
    ...base,
    scan_id: V6A_SCAN_ID,
    status: "completed",
    error: null,
    score: { value: 60, status: "attention" },
    findings: structuredClone(base.findings.slice(0, 3)),
    meta: {
      ...base.meta,
      scannedAt: "2026-11-07T13:30:00+02:00",
      durationSeconds: 38,
    },
  };
}

function buildV6bFixture(): ScanFixture {
  const base = structuredClone(fixture);
  return {
    ...base,
    scan_id: V6B_SCAN_ID,
    status: "completed",
    error: null,
    score: { value: 100, status: "secure" },
    findings: [],
    devices: base.devices.map((device) => ({ ...device, risk: "safe" })),
    meta: {
      ...base.meta,
      scannedAt: "2026-11-07T14:10:00+02:00",
      durationSeconds: 35,
    },
  };
}

function seedMockStore() {
  if (mockScanStore.size === 0) {
    mockScanStore.set(fixture.scan_id, {
      fixture: structuredClone(fixture),
      completesAt: null,
    });
    mockScanStore.set(V6A_SCAN_ID, {
      fixture: buildV6aFixture(),
      completesAt: null,
    });
    mockScanStore.set(V6B_SCAN_ID, {
      fixture: buildV6bFixture(),
      completesAt: null,
    });
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

/** Advances a simulated live scan to completed once its timer elapses. */
function materializeMockEntry(entry: MockScanEntry): ScanFixture {
  if (entry.completesAt === null || Date.now() < entry.completesAt) {
    return entry.fixture;
  }

  const completed = structuredClone(entry.fixture);
  completed.status = "completed";
  completed.error = null;
  completed.score = structuredClone(fixture.score);
  completed.devices = structuredClone(fixture.devices);
  completed.findings = structuredClone(fixture.findings);
  completed.meta = { ...completed.meta, durationSeconds: 3 };
  entry.fixture = completed;
  entry.completesAt = null;
  scanHistoryCache = null;
  return completed;
}

function mockSummaries(): ScanSummary[] {
  seedMockStore();
  if (hasExplicitMockState()) {
    const scan = buildMockScan(readMockState());
    return [
      {
        scan_id: scan.scan_id,
        status: scan.status,
        scannedAt: scan.meta.scannedAt,
      },
    ];
  }

  return [...mockScanStore.values()].map((entry) => {
    const scan = materializeMockEntry(entry);
    return {
      scan_id: scan.scan_id,
      status: scan.status,
      scannedAt: scan.meta.scannedAt,
    };
  });
}

function compareScanSummaries(a: ScanSummary, b: ScanSummary): number {
  const aTime = a.scannedAt ? Date.parse(a.scannedAt) : Number.NaN;
  const bTime = b.scannedAt ? Date.parse(b.scannedAt) : Number.NaN;
  const aValue = Number.isNaN(aTime) ? Number.NEGATIVE_INFINITY : aTime;
  const bValue = Number.isNaN(bTime) ? Number.NEGATIVE_INFINITY : bTime;
  return bValue - aValue || a.scan_id.localeCompare(b.scan_id, "en");
}

export function sortScanSummaries(summaries: ScanSummary[]): ScanSummary[] {
  return [...summaries].sort(compareScanSummaries);
}

/** Latest scan by timestamp, with a deterministic scan_id tie-breaker. */
export function pickLatestScan(
  summaries: ScanSummary[],
): ScanSummary | null {
  return sortScanSummaries(summaries)[0] ?? null;
}

function mapApiStatus(status: string | null | undefined): ScanStatus {
  if (status === "done") {
    return "completed";
  }
  if (status === "running") {
    return "running";
  }
  return "failed";
}

function mapApiCategory(type: string | null | undefined): DeviceCategory {
  switch ((type ?? "").toLowerCase()) {
    case "router":
      return "router";
    case "camera":
      return "camera";
    case "printer":
      return "printer";
    case "phone":
      return "smartphone";
    case "computer":
      return "laptop";
    default:
      return "other";
  }
}

function mapApiPorts(ports: ApiPort[] | null | undefined): DevicePort[] {
  if (!Array.isArray(ports)) {
    return [];
  }
  return ports
    .filter((port) => !port.state || port.state === "open")
    .map((port) => ({
      port: port.port,
      protocol: (port.protocol ?? "").toLowerCase(),
      service:
        port.service || port.title || port.product || null,
      version:
        [port.product, port.version].filter(Boolean).join(" ") || null,
    }));
}

function mapApiDevice(device: ApiDevice): Device {
  return {
    id: device.ip,
    name: device.hostname || device.ip,
    hostname: device.hostname ?? null,
    category: mapApiCategory(device.type),
    vendor: device.vendor ?? null,
    model: null,
    os: null,
    ipAddress: device.ip,
    macAddress: device.mac_masked ?? null,
    risk: null,
    ports: mapApiPorts(device.ports),
    lastSeen: null,
  };
}

interface FindingCopy {
  title: LocalizedText;
  description: LocalizedText;
  recommendation: LocalizedText | null;
  steps: LocalizedStepList | null;
}

const explanationCache = new Map<string, Promise<FindingCopy>>();

async function loadFindingCopy(code: string): Promise<FindingCopy> {
  const cached = explanationCache.get(code);
  if (cached) {
    return cached;
  }

  const promise = (async () => {
    try {
      const [ro, en] = await Promise.all(
        (["ro", "en"] as const).map((lang) =>
          apiRequest<ApiExplanation>(
            `/api/findings/${encodeURIComponent(code)}/explanation?lang=${lang}`,
          ),
        ),
      );
      const roSteps = ro.steps.filter(Boolean);
      const enSteps = en.steps.filter(Boolean);
      const roJoined = roSteps.join(" ");
      const enJoined = enSteps.join(" ");
      return {
        title: { ro: ro.title || code, en: en.title || code },
        description: {
          ro: ro.explanation || "",
          en: en.explanation || "",
        },
        recommendation:
          roJoined || enJoined
            ? {
                ro: roJoined || enJoined,
                en: enJoined || roJoined,
              }
            : null,
        steps:
          roSteps.length > 0 || enSteps.length > 0
            ? {
                ro: roSteps.length > 0 ? roSteps : enSteps,
                en: enSteps.length > 0 ? enSteps : roSteps,
              }
            : null,
      };
    } catch {
      return {
        title: { ro: code, en: code },
        description: { ro: "", en: "" },
        recommendation: null,
        steps: null,
      };
    }
  })();

  explanationCache.set(code, promise);
  promise.then((copy) => {
    if (copy.title.en === code && explanationCache.get(code) === promise) {
      explanationCache.delete(code);
    }
  });
  return promise;
}

async function adaptApiScan(record: ApiScanRecord): Promise<ScanResult> {
  const rawDevices = Array.isArray(record.devices) ? record.devices : [];
  const rawFindings = Array.isArray(record.findings) ? record.findings : [];
  const codes = [...new Set(rawFindings.map((finding) => finding.code))];
  const copies = new Map<string, FindingCopy>();
  await Promise.all(
    codes.map(async (code) => {
      copies.set(code, await loadFindingCopy(code));
    }),
  );

  const devices = rawDevices.map(mapApiDevice);
  const findings: SecurityFinding[] = rawFindings.map((finding, index) => {
    const copy = copies.get(finding.code);
    return {
      id:
        finding.evidence_id ||
        `${finding.ip}|${finding.code}|${finding.port ?? ""}|${
          finding.protocol ?? ""
        }|${index}`,
      code: finding.code,
      severity: (finding.severity ?? "").toLowerCase(),
      deviceId: finding.ip,
      port: finding.port ?? null,
      protocol: finding.protocol ?? null,
      points: typeof finding.points === "number" ? finding.points : null,
      title: copy?.title ?? { ro: finding.code, en: finding.code },
      familyTitle: copy?.title ?? null,
      description: copy?.description ?? { ro: "", en: "" },
      familyDescription: copy?.description ?? null,
      explanation: copy?.description ?? null,
      evidenceLine: finding.evidence ?? null,
      recommendation: copy?.recommendation ?? null,
      familyRecommendation: copy?.recommendation ?? null,
      steps: copy?.steps ?? null,
    };
  });

  const fixture: ScanFixture = {
    scan_id: String(record.scan_id),
    status: mapApiStatus(record.status),
    error: record.error ?? null,
    isMock: false,
    network: {
      name:
        record.network ||
        record.file ||
        `scan-${record.scan_id}`,
      gatewayIp: "",
      subnet: record.network ?? "",
    },
    meta: {
      scannedAt: record.created_at ?? "",
      durationSeconds: null,
      scannerVersion: record.source ?? "backend",
    },
    score:
      typeof record.network_score === "number"
        ? { value: record.network_score, status: null }
        : null,
    devices,
    findings,
    priority: record.most_dangerous
      ? { ip: record.most_dangerous.ip, code: record.most_dangerous.code }
      : null,
    firstFixCode: record.first_fix_code ?? null,
  };

  return normalizeScan(fixture);
}

/**
 * Mock mode supports `?mockState=running|failed|empty|noDevices`. Real mode
 * uses the confirmed `GET /api/scans` endpoint.
 */
export async function fetchScanSummaries(): Promise<ScanSummary[]> {
  if (isMockDataEnabled()) {
    await new Promise((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));
    return mockSummaries();
  }

  const raw = await apiRequest<ApiScanSummary[]>(SCAN_LIST_ENDPOINT);
  if (!Array.isArray(raw)) {
    throw new ApiError(
      `The scan list response from ${SCAN_LIST_ENDPOINT} was not an array.`,
    );
  }
  return raw
    .filter(
      (summary) =>
        typeof summary.scan_id === "number" &&
        typeof summary.status === "string",
    )
    .map((summary) => ({
      scan_id: String(summary.scan_id),
      status: mapApiStatus(summary.status),
      scannedAt: summary.created_at ?? null,
    }));
}

/** Loads a full scan via the confirmed `GET /api/scans/{id}` endpoint. */
export async function fetchScanById(scanId: string): Promise<ScanResult> {
  if (isMockDataEnabled()) {
    await new Promise((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));
    seedMockStore();

    if (hasExplicitMockState() && scanId === fixture.scan_id) {
      return normalizeScan(buildMockScan(readMockState()));
    }

    const entry = mockScanStore.get(scanId);
    if (!entry) {
      throw new ApiError(`Scan "${scanId}" was not found in the demo data.`, {
        status: 404,
      });
    }
    return normalizeScan(materializeMockEntry(entry));
  }

  const record = await apiRequest<ApiScanRecord>(
    `${SCAN_LIST_ENDPOINT}/${encodeURIComponent(scanId)}`,
  );
  return adaptApiScan(record);
}

/** Latest scan for the dashboard; uses list+detail in real mode. */
export async function fetchLatestScan(): Promise<ScanResult> {
  if (!isMockDataEnabled()) {
    const latest = pickLatestScan(await fetchScanSummaries());
    if (!latest) {
      throw new ApiError("No scans are available yet.", { status: 404 });
    }
    return fetchScanById(latest.scan_id);
  }

  await new Promise((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));
  seedMockStore();

  if (hasExplicitMockState()) {
    return normalizeScan(buildMockScan(readMockState()));
  }

  const latest = pickLatestScan(mockSummaries());
  const entry = latest ? mockScanStore.get(latest.scan_id) : undefined;
  return normalizeScan(
    entry ? materializeMockEntry(entry) : buildMockScan("completed"),
  );
}

export interface ImportScanResponse {
  scan_id: string | null;
}

/**
 * Imports XML results through the confirmed endpoint. In mock mode a demo scan
 * is registered locally; uploaded XML is never parsed into results.
 */
export async function importScanXml(file: File): Promise<ImportScanResponse> {
  if (isMockDataEnabled()) {
    await new Promise((resolve) => setTimeout(resolve, MOCK_IMPORT_DELAY_MS));
    seedMockStore();
    mockImportSequence += 1;
    const scanId = `demo-import-${Date.now()}-${mockImportSequence}`;
    const imported = structuredClone(fixture);
    imported.scan_id = scanId;
    imported.status = "completed";
    imported.error = null;
    imported.isMock = true;
    imported.meta = {
      ...imported.meta,
      scannedAt: nowIso(),
      durationSeconds: 1,
    };
    mockScanStore.set(scanId, { fixture: imported, completesAt: null });
    scanHistoryCache = null;
    return { scan_id: scanId };
  }

  const formData = new FormData();
  formData.append(IMPORT_FILE_FIELD, file, file.name);
  // Content-Type is intentionally omitted so the browser adds the boundary.
  const payload = await apiRequest<unknown>(IMPORT_SCAN_ENDPOINT, {
    method: "POST",
    body: formData,
  });
  scanHistoryCache = null;

  if (!payload || typeof payload !== "object") {
    return { scan_id: null };
  }
  const rawScanId = (payload as Record<string, unknown>).scan_id;
  const scanId =
    typeof rawScanId === "number"
      ? String(rawScanId)
      : typeof rawScanId === "string" && rawScanId.trim()
        ? rawScanId.trim()
        : null;
  return { scan_id: scanId };
}

/** `/api/scans/live` is verified in docs/api.md. */
export function isLiveScanAvailable(): boolean {
  return true;
}

/**
 * Starts an explicitly authorized live scan. Mock mode simulates it; real mode
 * sends the verified target to the backend, which enforces the guardrails.
 */
export async function startLiveScan(
  target: string,
): Promise<{ scan_id: string; status: string; target: string }> {
  if (isMockDataEnabled()) {
    await new Promise((resolve) =>
      setTimeout(resolve, MOCK_LIVE_START_DELAY_MS),
    );
    seedMockStore();
    mockLiveSequence += 1;
    const scanId = `demo-live-${Date.now()}-${mockLiveSequence}`;
    const running = structuredClone(fixture);
    running.scan_id = scanId;
    running.status = "running";
    running.error = null;
    running.score = null;
    running.devices = [];
    running.findings = [];
    running.isMock = true;
    running.meta = {
      ...running.meta,
      scannedAt: nowIso(),
      durationSeconds: 0,
    };
    mockScanStore.set(scanId, {
      fixture: running,
      completesAt: Date.now() + MOCK_LIVE_DURATION_MS,
    });
    scanHistoryCache = null;
    return {
      scan_id: scanId,
      status: "running",
      target: target || "192.168.1.0/24",
    };
  }

  const raw = await apiRequest<ApiLiveScanAccepted>(LIVE_SCAN_ENDPOINT, {
    method: "POST",
    json: { target, confirm: true },
  });
  scanHistoryCache = null;
  return {
    scan_id: String(raw.scan_id),
    status: raw.status,
    target: raw.target,
  };
}

/** Network information used to prefill the authorized live-scan target. */
export async function fetchNetworkInfo(): Promise<NetworkInfoResult> {
  if (isMockDataEnabled()) {
    return {
      interfaceName: "Demo Wi-Fi",
      localIp: "192.168.1.10",
      subnet: "192.168.1.0/24",
      gateway: "192.168.1.1",
      ssid: "RSH-DEMO",
      isTeamHotspot: true,
    };
  }

  const raw = await apiRequest<ApiNetworkInfo>(NETWORK_INFO_ENDPOINT);
  return {
    interfaceName: raw.interface_name ?? null,
    localIp: raw.local_ip ?? null,
    subnet: raw.subnet ?? null,
    gateway: raw.gateway ?? null,
    ssid: raw.ssid ?? null,
    isTeamHotspot: Boolean(raw.is_team_hotspot),
  };
}

let scanHistoryCache: {
  createdAt: number;
  promise: Promise<ScanHistoryEntry[]>;
} | null = null;

const SCAN_HISTORY_CACHE_MS = 15_000;

async function loadScanHistory(): Promise<ScanHistoryEntry[]> {
  const summaries = sortScanSummaries(await fetchScanSummaries());

  return Promise.all(
    summaries.map(async (summary) => {
      try {
        const scan = await fetchScanById(summary.scan_id);
        return { summary, scan, detailError: null };
      } catch (error) {
        return {
          summary,
          scan: null,
          detailError:
            error instanceof Error ? error.message : String(error),
        };
      }
    }),
  );
}

/**
 * Short-lived cache shared by Scan History and the Notification Center.
 * Pass `force` for explicit refresh/retry actions.
 */
export function fetchScanHistory(
  force = false,
): Promise<ScanHistoryEntry[]> {
  if (
    !force &&
    scanHistoryCache &&
    Date.now() - scanHistoryCache.createdAt < SCAN_HISTORY_CACHE_MS
  ) {
    return scanHistoryCache.promise;
  }

  const promise = loadScanHistory();
  scanHistoryCache = { createdAt: Date.now(), promise };
  promise.catch(() => {
    if (scanHistoryCache?.promise === promise) {
      scanHistoryCache = null;
    }
  });
  return promise;
}
