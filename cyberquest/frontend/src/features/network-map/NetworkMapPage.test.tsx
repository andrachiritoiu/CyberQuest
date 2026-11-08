import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NetworkMapPage from "./NetworkMapPage";
import { NetworkMapRoute } from "./NetworkMapRoute";
import { getNavItems, getPageTitleKey, NAV_ITEMS } from "../../config/navigation";
import { translate } from "../../i18n";
import type { ScanResult } from "../../types";

const harness = vi.hoisted(() => ({
  state: { scan: null as ScanResult | null, isLoading: false, error: null as Error | null, noScans: true, retry: vi.fn() },
  preferences: { language: "en" as "en" | "ro", mode: "family" as "family" | "enterprise" },
  hook: vi.fn(),
}));
vi.mock("../../hooks/useSelectedScan", () => ({ useSelectedScan: (id: string | null) => { harness.hook(id); return harness.state; } }));
vi.mock("../../contexts/PreferencesContext", () => ({ usePreferences: () => harness.preferences }));
// Host presentation components are unchanged; stub them here because the existing
// Vitest config does not define the production @ alias. Browser checks exercise them.
vi.mock("../../components/common/LoadingState", () => ({ LoadingState: () => <div role="status" aria-busy="true">Loading</div> }));
vi.mock("../../components/common/ErrorState", () => ({ ErrorState: ({ error, onRetry }: { error: Error; onRetry: () => void }) => <div role="alert">{error.message}<button type="button" onClick={onRetry}>Retry</button></div> }));
const localized = { en: "Reported MQTT service", ro: "Serviciu MQTT raportat" };
function fixture(): ScanResult {
  return {
    scan_id: "actual-scan-17", status: "completed", error: null,
    network: { name: "supplied network", subnet: "192.0.2.0/24", gatewayIp: "192.0.2.1" },
    meta: { scannedAt: "2026-11-08T00:00:00Z", durationSeconds: 1, scannerVersion: "supplied" },
    score: { value: 90, status: "attention" },
    devices: [{ id: "actual-device", name: "Actual broker", ipAddress: "192.0.2.41", category: "other", ports: [{ port: 8183, protocol: "tcp", service: "mosquitto" }] }],
    findings: [{ id: "actual-finding", deviceId: "actual-device", code: "MQTT_EXPOSED", severity: "medium", port: 8183, protocol: "tcp", title: localized, description: localized, familyTitle: null, familyDescription: null, explanation: null, evidence: "Actual supplied evidence", evidenceLine: 11, recommendation: null, familyRecommendation: null, steps: null }],
    deviceSummary: { total: 1, safe: 0, attention: 1, highRisk: 0 }, findingSummary: { total: 1, bySeverity: { medium: 1 } },
  };
}
function mount(url = "/network-map") { return render(<MemoryRouter initialEntries={[url]}><NetworkMapPage /></MemoryRouter>); }
beforeEach(() => { harness.state = { scan: null, isLoading: false, error: null, noScans: true, retry: vi.fn() }; harness.preferences = { language: "en", mode: "family" }; harness.hook.mockClear(); });
describe("Additive network page integration", () => {
  it("uses the existing latest-scan convention when no scan_id is selected", () => { mount(); expect(harness.hook).toHaveBeenCalledWith(null); expect(screen.getAllByText("No network scan available").length).toBeGreaterThan(0); });
  it("preserves the existing scan_id query convention", () => { mount("/network-map?scan_id=chosen-id"); expect(harness.hook).toHaveBeenCalledWith("chosen-id"); });
  it("opens the existing local topology from the world overview", () => {
    harness.state.scan = fixture(); mount();
    expect(screen.getByRole("heading", { name: "World network overview" })).toBeInTheDocument();
    expect(screen.getByText(/No third-party geolocation lookup/)).toBeInTheDocument();
    expect(screen.getByText("Connections represent logical network membership, not observed traffic.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Open local network/ }));
    expect(screen.getByRole("heading", { name: "Actual broker" })).toBeInTheDocument();
    expect(screen.getAllByText(/actual-scan-17/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/DEMO MODE/)).not.toBeInTheDocument();
    const details = screen.getByRole("link", { name: /View full device details/ });
    expect(details).toHaveAttribute("href", "/devices/actual-device?scan_id=actual-scan-17");
    fireEvent.click(screen.getByRole("button", { name: /^Understand the risk: Actual broker/ }));
    const story = screen.getByRole("region", { name: "Remediation guide" });
    expect(within(story).getByText("mosquitto")).toBeInTheDocument();
    expect(within(story).getByText("8183 / tcp")).toBeInTheDocument();
    expect(within(story).getByText("medium")).toBeInTheDocument();
    expect(screen.getByLabelText("Supplied score")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Back to world map/ }));
    expect(screen.getByRole("heading", { name: "World network overview" })).toBeInTheDocument();
  });
  it("retains compatibility with explicitly supplied legacy demo metadata", () => { const legacyDemo = { ...fixture(), isMock: true }; harness.state.scan = legacyDemo; mount(); fireEvent.click(screen.getByRole("button", { name: /Open local network/ })); expect(screen.getByText(/DEMO MODE/)).toBeInTheDocument(); });
  it("inherits the host Romanian language and Enterprise presentation default", () => { harness.state.scan = fixture(); harness.preferences = { language: "ro", mode: "enterprise" }; const { container } = mount(); fireEvent.click(screen.getByRole("button", { name: /Deschide rețeaua locală/ })); expect(container.querySelector(".cq-topology")).toHaveAttribute("lang", "ro"); fireEvent.click(screen.getByRole("tab", { name: "Remediere" })); expect(container.querySelector(".sht-remediation")).toHaveAttribute("data-audience", "advanced"); expect(container.querySelector(".cq-topology")).toHaveAttribute("data-audience", "beginner"); });
  it("uses the host loader while the selected scan is loading", () => { harness.state.isLoading = true; mount(); expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true"); expect(screen.queryByRole("button", { name: /^Actual/ })).not.toBeInTheDocument(); });
  it("shows scan errors and allows retry without inventing successful scan data", () => { harness.state.error = new Error("Synthetic load failure"); mount(); expect(screen.getByRole("alert")).toBeInTheDocument(); fireEvent.click(screen.getByRole("button", { name: /try again|retry/i })); expect(harness.state.retry).toHaveBeenCalledOnce(); expect(screen.getAllByText("No network scan available").length).toBeGreaterThan(0); });
  it("loads through the lazy route boundary", async () => { render(<MemoryRouter><NetworkMapRoute /></MemoryRouter>); expect((await screen.findAllByText("No network scan available")).length).toBeGreaterThan(0); });
});
describe("Existing menu preservation", () => {
  it.each(["family", "enterprise"] as const)("adds exactly one translated entry in %s", mode => {
    const items = getNavItems(mode); expect(items.filter(item => item.path === "/network-map")).toHaveLength(1);
    const original = mode === "family" ? ["/dashboard", "/scan", "/devices", "/history", "/notifications", "/academy", "/senior", "/management/agent"] : ["/dashboard", "/scan", "/devices", "/findings", "/logs-email", "/history", "/notifications", "/management/agent"];
    expect(items.filter(item => item.path !== "/network-map").map(item => item.path)).toEqual(original);
    expect(translate("ro", "nav.networkMap")).toBe("Harta rețelei"); expect(translate("en", "nav.networkMap")).toBe("Network Map");
  });
  it("preserves all original route identities and supplies the new page title", () => { expect(NAV_ITEMS.filter(item => item.path === "/network-map")).toHaveLength(1); expect(getPageTitleKey("/network-map")).toBe("nav.networkMap"); expect(getPageTitleKey("/dashboard")).toBe("nav.dashboard"); });
});
