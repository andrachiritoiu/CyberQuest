import { describe, expect, it } from "vitest";
import type { Device, SecurityFinding } from "../types";
import {
  distinctCodes,
  distinctSeverities,
  EMPTY_FINDING_FILTERS,
  filterFindings,
  ipv4ToNumber,
  sortFindings,
  type DeviceMap,
} from "./findings";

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
    title: { en: "Telnet open", ro: "Telnet deschis" },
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

function device(id: string, ip: string, name = id): Device {
  return {
    id,
    name,
    hostname: null,
    category: "other",
    vendor: null,
    model: null,
    os: null,
    ipAddress: ip,
    macAddress: null,
    risk: null,
    ports: [],
  };
}

const devices = new Map<string, Device>([
  ["192.168.1.2", device("192.168.1.2", "192.168.1.2")],
  ["192.168.1.10", device("192.168.1.10", "192.168.1.10")],
  ["192.168.1.1", device("192.168.1.1", "192.168.1.1")],
  ["unknown", device("unknown", "", "No IP device")],
]) satisfies DeviceMap;

describe("filterFindings", () => {
  const findings = [
    finding({ id: "a", severity: "high", deviceId: "192.168.1.1" }),
    finding({
      id: "b",
      severity: "low",
      deviceId: "192.168.1.2",
      code: "TELNET_OPEN",
      title: { en: "Camera exposure", ro: "Cameră expusă" },
    }),
    finding({ id: "c", severity: "high", deviceId: null }),
  ];

  it("filters by severity and device together", () => {
    const result = filterFindings(
      findings,
      { ...EMPTY_FINDING_FILTERS, severity: "high", deviceId: "192.168.1.1" },
      devices,
    );
    expect(result.map((item) => item.id)).toEqual(["a"]);
  });

  it("searches code, titles and device data case-insensitively", () => {
    expect(
      filterFindings(
        findings,
        { ...EMPTY_FINDING_FILTERS, query: "camera" },
        devices,
      ).map((item) => item.id),
    ).toEqual(["b"]);
    expect(
      filterFindings(
        findings,
        { ...EMPTY_FINDING_FILTERS, query: "telnet_open" },
        devices,
      ).map((item) => item.id),
    ).toEqual(["a", "b", "c"]);
  });

  it("filters by finding code", () => {
    expect(
      filterFindings(
        findings,
        { ...EMPTY_FINDING_FILTERS, code: "TELNET_OPEN" },
        devices,
      ).map((item) => item.id),
    ).toEqual(["a", "b", "c"]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(
      filterFindings(
        findings,
        { ...EMPTY_FINDING_FILTERS, query: "nonexistent" },
        devices,
      ),
    ).toEqual([]);
  });
});

describe("ipv4ToNumber", () => {
  it("parses valid IPv4 and rejects invalid values", () => {
    expect(ipv4ToNumber("192.168.1.1")).toBe(3232235777);
    expect(ipv4ToNumber("192.168.1.2")).toBe(3232235778);
    expect(ipv4ToNumber("10.0.0.1")).toBe(167772161);
    expect(ipv4ToNumber("256.0.0.1")).toBeNull();
    expect(ipv4ToNumber("192.168.1")).toBeNull();
    expect(ipv4ToNumber("")).toBeNull();
    expect(ipv4ToNumber(null)).toBeNull();
  });
});

describe("sortFindings", () => {
  it("sorts IPv4 numerically, not as text", () => {
    const findings = [
      finding({ id: "ten", deviceId: "192.168.1.10" }),
      finding({ id: "two", deviceId: "192.168.1.2" }),
      finding({ id: "one", deviceId: "192.168.1.1" }),
    ];
    expect(
      sortFindings(findings, "ip", "asc", devices).map((item) => item.id),
    ).toEqual(["one", "two", "ten"]);
    expect(
      sortFindings(findings, "ip", "desc", devices).map((item) => item.id),
    ).toEqual(["ten", "two", "one"]);
  });

  it("keeps backend order for equal keys and pushes invalid IPs last", () => {
    const findings = [
      finding({ id: "first", deviceId: "192.168.1.1" }),
      finding({ id: "invalid", deviceId: "unknown" }),
      finding({ id: "second", deviceId: "192.168.1.1" }),
    ];
    expect(
      sortFindings(findings, "ip", "asc", devices).map((item) => item.id),
    ).toEqual(["first", "second", "invalid"]);
    expect(
      sortFindings(findings, "ip", "desc", devices).map((item) => item.id),
    ).toEqual(["first", "second", "invalid"]);
  });

  it("orders known severities and leaves unknown values last", () => {
    const findings = [
      finding({ id: "info", severity: "info" }),
      finding({ id: "critical", severity: "critical" }),
      finding({ id: "unknown", severity: "experimental" }),
      finding({ id: "high", severity: "high" }),
    ];
    expect(
      sortFindings(findings, "severity", "asc", devices).map(
        (item) => item.id,
      ),
    ).toEqual(["critical", "high", "info", "unknown"]);
    expect(
      sortFindings(findings, "severity", "desc", devices).map(
        (item) => item.id,
      ),
    ).toEqual(["info", "high", "critical", "unknown"]);
  });

  it("sorts codes case-insensitively with stable ties", () => {
    const findings = [
      finding({ id: "b", code: "TELNET_OPEN" }),
      finding({ id: "a", code: "RDP_EXPOSED" }),
      finding({ id: "c", code: "telnet_open" }),
    ];
    expect(
      sortFindings(findings, "code", "asc", devices).map((item) => item.id),
    ).toEqual(["a", "b", "c"]);
  });

  it("sorts by device name and keeps findings without a device last", () => {
    const named = new Map(devices);
    named.set("dev-a", device("dev-a", "192.168.1.1", "Alpha"));
    named.set("dev-b", device("dev-b", "192.168.1.2", "Beta"));
    const findings = [
      finding({ id: "beta", deviceId: "dev-b" }),
      finding({ id: "none", deviceId: null }),
      finding({ id: "alpha", deviceId: "dev-a" }),
    ];
    expect(
      sortFindings(findings, "device", "asc", named).map((item) => item.id),
    ).toEqual(["alpha", "beta", "none"]);
  });
});

describe("distinctCodes", () => {
  it("deduplicates and sorts codes case-insensitively", () => {
    expect(
      distinctCodes([
        finding({ id: "1", code: "TELNET_OPEN" }),
        finding({ id: "2", code: "RDP_EXPOSED" }),
        finding({ id: "3", code: "TELNET_OPEN" }),
      ]),
    ).toEqual(["RDP_EXPOSED", "TELNET_OPEN"]);
  });
});

describe("distinctSeverities", () => {
  it("deduplicates and orders known severities before unknown ones", () => {
    expect(
      distinctSeverities([
        finding({ id: "1", severity: "low" }),
        finding({ id: "2", severity: "critical" }),
        finding({ id: "3", severity: "low" }),
        finding({ id: "4", severity: "experimental" }),
      ]),
    ).toEqual(["critical", "low", "experimental"]);
  });
});
