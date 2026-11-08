import type {
  OpenPort,
  TopologyDevice,
  TopologyFinding,
  TopologyScan,
} from "../types";

function port(
  value: number,
  protocol: string,
  service?: string,
  version?: string,
): OpenPort {
  return { port: value, protocol, service, version };
}

function finding(
  id: string,
  code: string,
  severity: string,
  value: number | null,
  protocol: string | null,
  evidence: string,
): TopologyFinding {
  return {
    id,
    code,
    severity,
    port: value,
    protocol,
    evidence,
    evidenceId: id,
  };
}

const DEVICES: readonly TopologyDevice[] = [
  {
    id: "192.168.1.1",
    name: "router.lan",
    hostname: "router.lan",
    ip: "192.168.1.1",
    type: "router",
    reportedType: "router",
    vendor: "TP-Link",
    assessed: true,
    ports: [
      port(23, "tcp", "telnet"),
      port(80, "tcp", "http", "lighttpd"),
      port(161, "udp", "snmp"),
      port(1900, "udp", "upnp", "MiniUPnP 2.1"),
    ],
    findings: [
      finding("demo-router-telnet", "TELNET_OPEN", "high", 23, "tcp", "23/tcp open telnet"),
      finding("demo-router-http", "HTTP_ADMIN_CLEARTEXT", "medium", 80, "tcp", "80/tcp open http, title \"Router Login\""),
      finding("demo-router-upnp", "UPNP_EXPOSED", "medium", 1900, "udp", "1900/udp open upnp MiniUPnP 2.1"),
      finding("demo-router-snmp", "SNMP_EXPOSED", "medium", 161, "udp", "161/udp open snmp"),
    ],
  },
  {
    id: "192.168.1.10",
    name: "office-printer",
    hostname: "office-printer",
    ip: "192.168.1.10",
    type: "printer",
    reportedType: "printer",
    vendor: "HP",
    assessed: true,
    ports: [port(9100, "tcp", "jetdirect")],
    findings: [
      finding("demo-printer-raw", "PRINTER_RAW_EXPOSED", "low", 9100, "tcp", "9100/tcp open jetdirect"),
    ],
  },
  {
    id: "192.168.1.20",
    name: "nas",
    hostname: "nas",
    ip: "192.168.1.20",
    type: "server",
    reportedType: "unknown",
    vendor: "Synology",
    assessed: true,
    ports: [
      port(22, "tcp", "ssh", "OpenSSH 8.9p1"),
      port(445, "tcp", "microsoft-ds", "Samba smbd 4.15"),
      port(3306, "tcp", "mysql", "MySQL 8.0.36"),
    ],
    findings: [
      finding("demo-nas-ssh", "SSH_OPEN", "info", 22, "tcp", "22/tcp open ssh OpenSSH 8.9p1"),
      finding("demo-nas-smb", "SMB_EXPOSED", "medium", 445, "tcp", "445/tcp open microsoft-ds Samba smbd 4.15"),
      finding("demo-nas-db", "DB_EXPOSED", "high", 3306, "tcp", "3306/tcp open mysql MySQL 8.0.36"),
    ],
  },
  {
    id: "192.168.1.30",
    name: "desk-01",
    hostname: "desk-01",
    ip: "192.168.1.30",
    type: "laptop",
    reportedType: "computer",
    vendor: "Dell",
    assessed: true,
    ports: [
      port(21, "tcp", "ftp", "vsftpd 2.3.4"),
      port(3389, "tcp", "ms-wbt-server"),
    ],
    findings: [
      finding("demo-desk-rdp", "RDP_EXPOSED", "high", 3389, "tcp", "3389/tcp open ms-wbt-server"),
      finding("demo-desk-ftp", "OUTDATED_SERVICE", "high", 21, "tcp", "21/tcp open ftp vsftpd 2.3.4"),
    ],
  },
  {
    id: "192.168.1.40",
    name: "ipcam",
    hostname: "ipcam",
    ip: "192.168.1.40",
    type: "camera",
    reportedType: "camera",
    vendor: "Hikvision",
    assessed: true,
    ports: [port(554, "tcp", "rtsp")],
    findings: [
      finding("demo-camera-stream", "CAMERA_STREAM_EXPOSED", "high", 554, "tcp", "554/tcp open rtsp"),
    ],
  },
  {
    id: "192.168.1.41",
    name: "smarthub",
    hostname: "smarthub",
    ip: "192.168.1.41",
    type: "iot",
    reportedType: "unknown",
    vendor: "Espressif",
    assessed: true,
    ports: [
      port(1883, "tcp", "mosquitto"),
      port(5900, "tcp", "vnc"),
    ],
    findings: [
      finding("demo-hub-mqtt", "MQTT_EXPOSED", "medium", 1883, "tcp", "1883/tcp open mosquitto"),
      finding("demo-hub-vnc", "VNC_EXPOSED", "high", 5900, "tcp", "5900/tcp open vnc"),
    ],
  },
  {
    id: "192.168.1.50",
    name: "living-room-tv",
    hostname: "living-room-tv",
    ip: "192.168.1.50",
    type: "tv",
    reportedType: "tv",
    vendor: "Samsung",
    assessed: true,
    ports: [port(21, "tcp", "ftp")],
    findings: [
      finding("demo-tv-ftp", "FTP_CLEARTEXT", "medium", 21, "tcp", "21/tcp open ftp"),
    ],
  },
  {
    id: "192.168.1.60",
    name: "phone",
    hostname: "phone",
    ip: "192.168.1.60",
    type: "phone",
    reportedType: "phone",
    vendor: "Apple",
    assessed: true,
    ports: [],
    findings: [
      finding("demo-phone-unknown", "UNKNOWN_DEVICE", "low", null, null, "Device could not be identified from its services"),
    ],
  },
];

/** Synthetic Network Map demo; never derived from a real scan. */
export function createDemoScan(): TopologyScan {
  return {
    scanId: "demo-network",
    source: "demo",
    status: "completed",
    network: "192.168.1.0/24",
    gatewayIp: "192.168.1.1",
    networkScore: 35,
    devices: DEVICES,
    unassignedFindings: [],
    diagnostics: [],
  };
}
