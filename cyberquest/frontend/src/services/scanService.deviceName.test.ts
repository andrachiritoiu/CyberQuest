import { afterEach, describe, expect, it, vi } from "vitest";
import { deviceDisplayName, fetchScanById } from "./scanService";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("deviceDisplayName", () => {
  it("prefers the hostname reported by the scan", () => {
    expect(deviceDisplayName("printer.lan", "HP", "192.168.1.10")).toBe("printer.lan");
  });

  it("falls back to vendor and IP when no hostname is visible", () => {
    expect(deviceDisplayName(null, "Intel Corporate", "172.20.10.4")).toBe(
      "Intel Corporate · 172.20.10.4",
    );
    expect(deviceDisplayName("  ", "Apple", "172.20.10.5")).toBe("Apple · 172.20.10.5");
  });

  it("uses the IP when neither hostname nor vendor is known", () => {
    expect(deviceDisplayName(null, null, "172.20.10.1")).toBe("172.20.10.1");
    expect(deviceDisplayName(undefined, " ", "172.20.10.2")).toBe("172.20.10.2");
  });
});

describe("live scan devices", () => {
  it("labels devices without changing hostname, vendor or IP fields", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            scan_id: 2,
            status: "done",
            network_score: 70,
            devices: [
              { ip: "172.20.10.1", mac_masked: "72:22:FE:xx:xx:xx", vendor: null, hostname: null, type: "unknown", ports: [] },
              { ip: "172.20.10.4", mac_masked: "18:5E:0F:xx:xx:xx", vendor: "Intel Corporate", hostname: null, type: "unknown", ports: [] },
              { ip: "192.168.1.10", mac_masked: null, vendor: "HP", hostname: "printer.lan", type: "printer", ports: [] },
            ],
            findings: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const scan = await fetchScanById("2");

    expect(scan.devices.map((d) => d.name)).toEqual([
      "172.20.10.1",
      "Intel Corporate · 172.20.10.4",
      "printer.lan",
    ]);
    expect(scan.devices.map((d) => [d.hostname, d.vendor, d.ipAddress])).toEqual([
      [null, null, "172.20.10.1"],
      [null, "Intel Corporate", "172.20.10.4"],
      ["printer.lan", "HP", "192.168.1.10"],
    ]);
  });
});
