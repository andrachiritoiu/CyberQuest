import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";
import { PreferencesProvider } from "../../contexts/PreferencesContext";
import type { ScanDiff } from "../../services/comparisonService";
import { ComparisonChanges } from "./ComparisonChanges";

const memory = new Map<string, string>();
const memoryStorage: Storage = {
  get length() {
    return memory.size;
  },
  clear: () => memory.clear(),
  getItem: (key) => memory.get(key) ?? null,
  key: (index) => Array.from(memory.keys())[index] ?? null,
  removeItem: (key) => {
    memory.delete(key);
  },
  setItem: (key, value) => {
    memory.set(key, String(value));
  },
};
Object.defineProperty(window, "localStorage", {
  configurable: true,
  value: memoryStorage,
});

const longService = "very-long-service-name-" + "x".repeat(180);

function diff(overrides: Partial<ScanDiff> = {}): ScanDiff {
  return {
    before_scan_id: 1,
    after_scan_id: 2,
    score_before: 0,
    score_after: 55,
    score_delta: 55,
    score_trend: "up",
    devices_new: [
      {
        ip: "192.168.1.60",
        hostname: null,
        vendor: null,
        mac_masked: "AA:BB:CC:xx:xx:xx",
        type: "printer",
      },
    ],
    devices_gone: [
      {
        ip: "192.168.1.50",
        hostname: "old-host",
        vendor: "Hikvision",
        mac_masked: "11:22:33:xx:xx:xx",
        type: "camera",
      },
    ],
    devices_possible_change: [
      {
        ip: "192.168.1.30",
        before: {
          ip: "192.168.1.30",
          hostname: "old-name",
          vendor: "Dell",
          mac_masked: "44:55:66:xx:xx:xx",
          type: "computer",
        },
        after: {
          ip: "192.168.1.30",
          hostname: "new-name",
          vendor: "Lenovo",
          mac_masked: "77:88:99:xx:xx:xx",
          type: "computer",
        },
      },
    ],
    ports_opened: [
      {
        ip: "172.28.0.15",
        port: 8080,
        protocol: "tcp",
        service: longService,
        state_before: null,
        state_after: "open",
      },
    ],
    ports_closed: [
      {
        ip: "172.28.0.15",
        port: 21,
        protocol: "tcp",
        service: "ftp",
        state_before: "open",
        state_after: null,
      },
      {
        ip: "172.28.0.15",
        port: 2323,
        protocol: "tcp",
        service: "telnet",
        state_before: "open",
        state_after: "closed",
      },
      {
        ip: "172.28.0.15",
        port: 1900,
        protocol: "udp",
        service: "upnp",
        state_before: "open",
        state_after: "closed",
      },
      {
        ip: "172.28.0.15",
        port: 80,
        protocol: "tcp",
        service: "http",
        state_before: "open",
        state_after: "filtered",
      },
    ],
    ports_confirmed_closed: [
      {
        ip: "172.28.0.15",
        port: 2323,
        protocol: "tcp",
        service: "telnet",
        state_before: "open",
        state_after: "closed",
      },
      {
        ip: "172.28.0.15",
        port: 1900,
        protocol: "udp",
        service: "upnp",
        state_before: "open",
        state_after: "closed",
      },
    ],
    ports_no_longer_open: [
      {
        ip: "172.28.0.15",
        port: 21,
        protocol: "tcp",
        service: "ftp",
        state_before: "open",
        state_after: null,
      },
    ],
    ports_inconclusive: [
      {
        ip: "172.28.0.15",
        port: 80,
        protocol: "tcp",
        service: "http",
        state_before: "open",
        state_after: "filtered",
      },
    ],
    findings_resolved: [],
    findings_persistent: [],
    findings_new: [],
    findings_unverified: [],
    ...overrides,
  };
}

function renderChanges(value: ScanDiff, mode: "family" | "enterprise" = "enterprise") {
  return render(
    <PreferencesProvider>
      <ComparisonChanges
        diff={value}
        devicesBefore={5}
        devicesAfter={5}
        mode={mode}
        loading={false}
        error={false}
      />
    </PreferencesProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem("cyberquest.language", "en");
  window.localStorage.setItem("cyberquest.mode", "enterprise");
});

describe("ComparisonChanges", () => {
  test("renders device counts, changes and unknown fallbacks", () => {
    renderChanges(diff());
    expect(screen.getByTestId("device-changes")).toHaveTextContent(
      "Devices before: 5",
    );
    expect(screen.getByTestId("device-changes")).toHaveTextContent(
      "Devices after: 5",
    );
    expect(screen.getByText("New devices")).toBeInTheDocument();
    expect(screen.getByText("Devices no longer detected")).toBeInTheDocument();
    expect(screen.getByText("Possible identity changes")).toBeInTheDocument();
    // Missing hostname and vendor both render as a clear Unknown.
    expect(screen.getAllByText("Unknown").length).toBeGreaterThanOrEqual(2);
  });

  test("never renders the full MAC value", () => {
    renderChanges(diff());
    expect(screen.queryByText("AA:BB:CC:xx:xx:xx")).not.toBeInTheDocument();
    expect(screen.getAllByText(/xx:xx/).length).toBeGreaterThan(0);
  });

  test("renders opened, confirmed closed, missing and inconclusive ports", () => {
    renderChanges(diff());
    const ports = screen.getByTestId("port-changes");
    expect(ports).toHaveTextContent("Newly opened ports");
    expect(ports).toHaveTextContent("Confirmed closed ports");
    expect(ports).toHaveTextContent("Ports no longer reported open");
    expect(ports).toHaveTextContent("Inconclusive port states");
    expect(ports).toHaveTextContent("Port 8080");
    expect(ports).toHaveTextContent("Port 2323");
    expect(ports).toHaveTextContent("Port 1900");
    expect(ports).toHaveTextContent("Port 21");
    expect(ports).toHaveTextContent(longService);
  });

  test("renders empty states", () => {
    renderChanges(
      diff({
        devices_new: [],
        devices_gone: [],
        devices_possible_change: [],
        ports_opened: [],
        ports_confirmed_closed: [],
        ports_no_longer_open: [],
        ports_inconclusive: [],
      }),
    );
    expect(screen.getByText("No new devices.")).toBeInTheDocument();
    expect(screen.getByText("No devices disappeared.")).toBeInTheDocument();
    expect(screen.getByText("No newly opened ports.")).toBeInTheDocument();
    expect(screen.getByText("No confirmed closed ports.")).toBeInTheDocument();
    expect(
      screen.getByText("No previously open ports dropped out."),
    ).toBeInTheDocument();
  });

  test("family mode omits protocol badges but keeps the changes", () => {
    renderChanges(diff(), "family");
    expect(screen.getByTestId("device-changes")).toBeInTheDocument();
    expect(screen.getByTestId("port-changes")).toHaveTextContent("Port 8080");
    expect(screen.queryByText("TCP")).not.toBeInTheDocument();
  });

  test("renders Romanian labels", () => {
    window.localStorage.setItem("cyberquest.language", "ro");
    renderChanges(diff());
    expect(screen.getByText("Modificări de dispozitive")).toBeInTheDocument();
    expect(screen.getByText("Porturi închise confirmat")).toBeInTheDocument();
    expect(screen.getAllByText("Necunoscut").length).toBeGreaterThanOrEqual(2);
  });

  test("renders loading and unavailable states", () => {
    const { rerender } = render(
      <PreferencesProvider>
        <ComparisonChanges
          diff={null}
          devicesBefore={0}
          devicesAfter={0}
          mode="enterprise"
          loading
          error={false}
        />
      </PreferencesProvider>,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading device and port changes",
    );
    rerender(
      <PreferencesProvider>
        <ComparisonChanges
          diff={null}
          devicesBefore={0}
          devicesAfter={0}
          mode="enterprise"
          loading={false}
          error
        />
      </PreferencesProvider>,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Detailed device and port changes are unavailable",
    );
  });
});
