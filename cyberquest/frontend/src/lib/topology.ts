import type { Device, DeviceRisk, ScanResult, SecurityFinding } from "../types";
import { severityRank } from "./labels";

export type TopologyRisk =
  | { kind: "deviceRisk"; risk: DeviceRisk }
  | { kind: "findingSeverity"; severity: string }
  | { kind: "none" };

export interface TopologyNode {
  device: Device;
  risk: TopologyRisk;
  /** Position in percent of the canvas (0-100). */
  x: number;
  y: number;
}

export interface TopologyGatewayDevice {
  kind: "device";
  device: Device;
  risk: TopologyRisk;
}

export interface TopologyGatewayNetwork {
  kind: "network";
  /** Backend network/file label, when present. */
  label: string | null;
}

export type TopologyGateway = TopologyGatewayDevice | TopologyGatewayNetwork;

export interface TopologyModel {
  gateway: TopologyGateway;
  nodes: TopologyNode[];
  deviceCount: number;
  hasBackendDeviceRisk: boolean;
  hasFindingSeverity: boolean;
}

/** Device risk supplied by the backend wins; otherwise show the highest
 * backend finding severity for that device. No score is computed here. */
export function resolveTopologyRisk(
  device: Device,
  findings: SecurityFinding[],
): TopologyRisk {
  if (device.risk) {
    return { kind: "deviceRisk", risk: device.risk };
  }

  let highest: SecurityFinding | null = null;
  for (const finding of findings) {
    if (finding.deviceId !== device.id) {
      continue;
    }
    if (
      highest === null ||
      severityRank(finding.severity) < severityRank(highest.severity)
    ) {
      highest = finding;
    }
  }

  if (highest) {
    return {
      kind: "findingSeverity",
      severity: highest.severity,
    };
  }

  return { kind: "none" };
}

interface RingPosition {
  x: number;
  y: number;
}

function ringPositions(
  count: number,
  radiusX: number,
  radiusY: number,
): RingPosition[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (-90 + (360 / count) * index) * (Math.PI / 180);
    return {
      x: 50 + radiusX * Math.cos(angle),
      y: 50 + radiusY * Math.sin(angle),
    };
  });
}

/** Deterministic radial layout: one ring up to 8 devices, then two rings. */
export function layoutTopologyNodes(count: number): RingPosition[] {
  if (count <= 0) {
    return [];
  }
  if (count <= 8) {
    return ringPositions(count, 33, 34);
  }

  const innerCount = Math.min(8, Math.ceil(count / 2));
  const outerCount = count - innerCount;
  return [
    ...ringPositions(innerCount, 25, 27),
    ...ringPositions(outerCount, 40, 40),
  ];
}

/**
 * Builds the topology from backend data only.
 * A single backend device of type "router" becomes the gateway; otherwise the
 * scan is represented by a neutral scanned-network node.
 */
export function buildTopology(scan: ScanResult): TopologyModel {
  const routers = scan.devices.filter(
    (device) => device.category === "router",
  );
  const gatewayDevice = routers.length === 1 ? routers[0] : null;
  const surrounding = gatewayDevice
    ? scan.devices.filter((device) => device.id !== gatewayDevice.id)
    : scan.devices;

  const positions = layoutTopologyNodes(surrounding.length);
  const nodes: TopologyNode[] = surrounding.map((device, index) => ({
    device,
    risk: resolveTopologyRisk(device, scan.findings),
    x: positions[index]?.x ?? 50,
    y: positions[index]?.y ?? 50,
  }));

  const allRisks = [
    ...nodes.map((node) => node.risk),
    ...(gatewayDevice
      ? [resolveTopologyRisk(gatewayDevice, scan.findings)]
      : []),
  ];

  return {
    gateway: gatewayDevice
      ? {
          kind: "device",
          device: gatewayDevice,
          risk: resolveTopologyRisk(gatewayDevice, scan.findings),
        }
      : {
          kind: "network",
          label: scan.network.subnet || scan.network.name || scan.file || null,
        },
    nodes,
    deviceCount: scan.devices.length,
    hasBackendDeviceRisk: allRisks.some(
      (risk) => risk.kind === "deviceRisk",
    ),
    hasFindingSeverity: allRisks.some(
      (risk) => risk.kind === "findingSeverity",
    ),
  };
}

export function topologyDeviceHref(
  scanId: string,
  deviceId: string,
): string {
  return `/devices/${encodeURIComponent(deviceId)}?scan_id=${encodeURIComponent(scanId)}`;
}
