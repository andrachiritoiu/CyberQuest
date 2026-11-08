import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchScanById, fetchScanSummaries } from "../../services/scanService";
import { fromFrontendScan } from "./visualization/adapter";
/** Synthetic wire responses test the REAL existing service path; no HTTP/DB writes. */
const record = {
  scan_id: 701, status: "done", created_at: "2026-11-08T00:00:00Z", source: "import", file: "synthetic-integration.xml", network: "192.0.2.0/24", network_score: 70,
  devices: [{ ip: "192.0.2.41", hostname: "Synthetic wire broker", type: "unknown", ports: [{ port: 8183, protocol: "tcp", state: "open", service: "mosquitto", product: "Mosquitto", version: "1.6.15" }, { port: 23, protocol: "tcp", state: "closed", service: "telnet" }] }],
  findings: [{ ip: "192.0.2.41", code: "MQTT_EXPOSED", severity: "medium", port: 8183, protocol: "tcp", points: 10, evidence_id: "wire-e1", evidence: "Synthetic integration evidence" }],
};
beforeEach(() => {
  vi.stubEnv("VITE_USE_MOCKS", "false");
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
    const url = String(input);
    if (url.endsWith("/api/scans")) return Response.json([{ scan_id: 701, status: "done", created_at: record.created_at }]);
    if (url.endsWith("/api/scans/701")) return Response.json(record);
    if (url.includes("/explanation?lang=")) return Response.json({ title: "Synthetic explanation", explanation: "Test-only content", steps: [], references: [] });
    throw new Error(`Unexpected test URL: ${url}`);
  }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("Existing API service to Network Map adapter", () => {
  it("retains scan, finding/device IDs, severity, evidence, nonstandard service and supplied score", async () => {
    const scan = await fetchScanById("701"); const map = fromFrontendScan(scan);
    expect(map.scanId).toBe("701"); expect(map.source).toBe("scan"); expect(map.networkScore).toBe(70);
    expect(map.devices[0].ip).toBe("192.0.2.41"); expect(map.devices[0].ports).toHaveLength(1);
    expect(map.devices[0].ports[0]).toMatchObject({ port: 8183, protocol: "tcp", service: "mosquitto" });
    expect(map.devices[0].findings[0]).toMatchObject({ code: "MQTT_EXPOSED", severity: "medium", port: 8183, evidence: "Synthetic integration evidence" });
    expect(map.unassignedFindings).toHaveLength(0);
  });
  it("uses existing list/detail endpoints with no new API or mutation", async () => {
    const summaries = await fetchScanSummaries(); expect(summaries[0].scan_id).toBe("701"); await fetchScanById(summaries[0].scan_id);
    for (const [, init] of vi.mocked(fetch).mock.calls) expect(!init?.method || init.method === "GET").toBe(true);
  });
});
