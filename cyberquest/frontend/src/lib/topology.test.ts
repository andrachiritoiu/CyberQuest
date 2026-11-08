import { describe, expect, it } from "vitest";
import type {
  Device,
  DeviceCategory,
  ScanResult,
  SecurityFinding,
} from "../types";
import {
  buildTopology,
  layoutTopologyNodes,
  resolveTopologyRisk,
  topologyDeviceHref,
} from "./topology";

function device(
  id: string,
  category: DeviceCategory,
  overrides: Partial<Device> = {},
): Device {
  return {
    id,
    name: overrides.hostname || id,
    hostname: null,
    category,
    vendor: null,
    model: null,
    os: null,
    ipAddress: id,
    macAddress: null,
    risk: null,
    ports: [],
    lastSeen: null,
    ...overrides,
  };
}

function finding(
  overrides: Partial<SecurityFinding> & { id: string },
): SecurityFinding {
  return {
    code: "TELNET_OPEN",
    severity: "high",
    deviceId: "192.168.1.10",
    port: 23,
    protocol: "tcp",
    points: 20,
    title: { en: "", ro: "" },
    familyTitle: null,
    description: { en: "", ro: "" },
    familyDescription: null,
    explanation: null,
    evidence: null,
    evidenceLine: null,
    recommendation: null,
    familyRecommendation: null,
    steps: null,
    ...overrides,
  };
}

function scan(
  devices: Device[],
  findings: SecurityFinding[] = [],
  subnet = "192.168.1.0/24",
): ScanResult {
  return {
    scan_id: "7",
    status: "completed",
    error: null,
    source: "import",
    file: "scan.xml",
    network: { name: "scan.xml", gatewayIp: "", subnet },
    meta: {
      scannedAt: "2026-11-08T00:00:00Z",
      durationSeconds: null,
      scannerVersion: "import",
    },
    score: { value: 45, status: null },
    devices,
    findings,
    deviceSummary: {
      total: devices.length,
      safe: 0,
      attention: 0,
      highRisk: 0,
    },
    findingSummary: { total: findings.length, bySeverity: {} },
    priority: null,
    firstFixCode: null,
  };
}

describe("resolveTopologyRisk", () => {
  it("prefers backend device risk over findings", () => {
    const target = device("192.168.1.10", "laptop", { risk: "attention" });
    expect(
      resolveTopologyRisk(target, [
        finding({ id: "a", severity: "critical" }),
      ]),
    ).toEqual({ kind: "deviceRisk", risk: "attention" });
  });

  it("uses the highest backend finding severity for that device", () => {
    const target = device("192.168.1.10", "laptop");
    const risk = resolveTopologyRisk(target, [
      finding({ id: "low", severity: "low" }),
      finding({ id: "high", severity: "high" }),
      finding({ id: "other", deviceId: "192.168.1.99", severity: "critical" }),
    ]);
    expect(risk.kind).toBe("findingSeverity");
    if (risk.kind === "findingSeverity") {
      expect(risk.severity).toBe("high");
    }
  });

  it("returns none when no backend risk information exists", () => {
    expect(
      resolveTopologyRisk(device("192.168.1.10", "laptop"), [
        finding({ id: "other", deviceId: "192.168.1.99" }),
      ]),
    ).toEqual({ kind: "none" });
  });
});

describe("buildTopology", () => {
  it("uses a single backend router as the gateway and excludes it from nodes", () => {
    const router = device("192.168.1.1", "router", {
      hostname: "router.lan",
    });
    const model = buildTopology(
      scan([
        router,
        device("192.168.1.10", "printer"),
        device("192.168.1.20", "laptop"),
      ]),
    );

    expect(model.gateway.kind).toBe("device");
    if (model.gateway.kind === "device") {
      expect(model.gateway.device.id).toBe("192.168.1.1");
    }
    expect(model.nodes.map((node) => node.device.id)).toEqual([
      "192.168.1.10",
      "192.168.1.20",
    ]);
    expect(model.deviceCount).toBe(3);
  });

  it("uses a neutral network node when no router is reported (V3)", () => {
    const model = buildTopology(
      scan([
        device("192.168.1.10", "printer"),
        device("192.168.1.20", "other"),
        device("192.168.1.30", "laptop"),
      ]),
    );

    expect(model.gateway).toEqual({
      kind: "network",
      label: "192.168.1.0/24",
    });
    expect(model.nodes).toHaveLength(3);
  });

  it("does not guess between multiple routers", () => {
    const model = buildTopology(
      scan([
        device("192.168.1.1", "router"),
        device("192.168.1.2", "router"),
        device("192.168.1.30", "laptop"),
      ]),
    );

    expect(model.gateway.kind).toBe("network");
    expect(model.nodes).toHaveLength(3);
  });

  it("reports which backend risk sources are present", () => {
    const model = buildTopology(
      scan(
        [
          device("192.168.1.1", "router"),
          device("192.168.1.20", "laptop", { risk: "safe" }),
          device("192.168.1.30", "other"),
        ],
        [finding({ id: "f", deviceId: "192.168.1.30", severity: "medium" })],
      ),
    );

    expect(model.hasBackendDeviceRisk).toBe(true);
    expect(model.hasFindingSeverity).toBe(true);
  });
});

describe("layoutTopologyNodes", () => {
  it("returns deterministic positions inside the canvas", () => {
    const first = layoutTopologyNodes(6);
    const second = layoutTopologyNodes(6);
    expect(first).toEqual(second);
    expect(first).toHaveLength(6);
    for (const position of first) {
      expect(position.x).toBeGreaterThanOrEqual(0);
      expect(position.x).toBeLessThanOrEqual(100);
      expect(position.y).toBeGreaterThanOrEqual(0);
      expect(position.y).toBeLessThanOrEqual(100);
    }
  });

  it("uses two rings for larger scans", () => {
    const positions = layoutTopologyNodes(12);
    expect(positions).toHaveLength(12);
    for (const position of positions) {
      expect(Number.isFinite(position.x)).toBe(true);
      expect(Number.isFinite(position.y)).toBe(true);
    }
  });

  it("returns no positions without devices", () => {
    expect(layoutTopologyNodes(0)).toEqual([]);
  });
});

describe("topologyDeviceHref", () => {
  it("preserves scan_id and encodes the device id", () => {
    expect(topologyDeviceHref("7", "192.168.1.10")).toBe(
      "/devices/192.168.1.10?scan_id=7",
    );
    expect(topologyDeviceHref("a/b", "x y")).toBe(
      "/devices/x%20y?scan_id=a%2Fb",
    );
  });
});
