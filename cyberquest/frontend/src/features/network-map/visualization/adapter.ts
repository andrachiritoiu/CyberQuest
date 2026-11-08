import type { DeviceType, OpenPort, TopologyDevice, TopologyFinding, TopologyScan } from './types';
type Obj = Record<string, unknown>;
const object = (v: unknown): Obj => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Expected an object.'); return v as Obj; };
const text = (v: unknown) => typeof v === 'string' && v.trim() ? v : undefined;
const array = (v: unknown): unknown[] => { if (!Array.isArray(v)) throw new Error('Expected an array.'); return v; };
const idText = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? String(v) : text(v);
const code = (v: unknown) => { const c = text(v); if (!c) throw new Error('Missing finding code.'); return c; };
const numberPort = (v: unknown) => { if (v == null) return null; if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 65535) throw new Error('Invalid port.'); return v; };
const identity = (...v: unknown[]) => JSON.stringify(v);
const types: Record<string, DeviceType> = { router:'router', laptop:'laptop', desktop:'desktop', computer:'desktop', camera:'camera', tv:'tv', printer:'printer', iot:'iot', hub:'hub', server:'server', nas:'server', smartphone:'phone', phone:'phone', unknown:'unknown', other:'unknown' };
const deviceType = (v: unknown): DeviceType => typeof v === 'string' && Object.hasOwn(types,v.toLowerCase()) ? types[v.toLowerCase()] : 'unknown';
function finding(value: unknown, fallback: string): TopologyFinding {
  const r = object(value);
  const legacyEvidence = typeof r.evidenceLine === 'string' ? r.evidenceLine : undefined;
  return { id: text(r.id) ?? fallback, code: code(r.code), severity: text(r.severity), port: numberPort(r.port), protocol: text(r.protocol) ?? null,
    evidenceId: text(r.evidence_id) ?? text(r.evidenceId), evidence: text(r.evidence) ?? legacyEvidence };
}
function status(v: unknown): TopologyScan['status'] { return v === 'OK' || v === 'done' || v === 'completed' ? 'completed' : v === 'ERROR' || v === 'error' || v === 'failed' ? 'failed' : v === 'RUNNING' || v === 'running' ? 'running' : 'unknown'; }
function score(v: unknown) { return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100 ? v : null; }
function checkIds(devices: readonly TopologyDevice[]) {
  if (new Set(devices.map(d => d.id)).size !== devices.length) throw new Error('Duplicate device IDs. Supply explicit unique identities.');
  for (const d of devices) if (new Set(d.findings.map(f => f.id)).size !== d.findings.length) throw new Error('Duplicate finding IDs.');
}
/** Actual backend ScanRecord shape. Never fetches, scans, infers services or silently merges duplicate IPs. */
export function fromBackendScan(input: unknown, options: { gatewayIp?: string; source?: 'scan' | 'demo' } = {}): TopologyScan {
  const r = object(input); const rawDevices = array(r.devices); const supplied = Array.isArray(r.findings); const rawFindings = r.findings == null ? [] : array(r.findings);
  const scanId = idText(r.scan_id) ?? null; const scanStatus = status(r.status);
  const diagnostics: string[] = []; const unassigned: TopologyFinding[] = [];
  const devices = rawDevices.map((v, i): TopologyDevice => {
    const d = object(v); const ip = text(d.ip);
    const ports = (d.ports == null ? [] : array(d.ports)).map(object).filter(p => p.state === 'open').map((p): OpenPort => {
      const n = numberPort(p.port); if (n === null) throw new Error('Missing port number.');
      return { port:n, protocol:text(p.protocol) ?? '', service:text(p.service), version:text(p.version) };
    });
    return { id:text(d.id) ?? identity(scanId,'host',i,ip), name:text(d.hostname), hostname:text(d.hostname), ip, type:deviceType(d.type ?? d.deviceType), reportedType:text(d.type ?? d.deviceType), vendor:text(d.vendor), ports, findings:[], assessed:supplied && scanStatus === 'completed' };
  });
  rawFindings.forEach((v,i) => {
    const f = finding(v,identity(scanId,'finding',i)); const ip = text(object(v).ip); const matches = ip ? devices.filter(d => d.ip === ip) : [];
    if (matches.length === 1) { const index = devices.indexOf(matches[0]); devices[index] = { ...matches[0], findings:[...matches[0].findings,f] }; }
    else { if(matches.length > 1) matches.forEach(d => { const index=devices.indexOf(d); devices[index]={...d,assessed:false}; }); unassigned.push(f); diagnostics.push(matches.length > 1 ? `Ambiguous finding device: ${ip}` : `Unmatched finding device: ${ip ?? '(missing)'}`); }
  });
  checkIds(devices);
  return { scanId, source:options.source ?? 'scan', status:scanStatus, network:text(r.network), gatewayIp:options.gatewayIp, networkScore:score(r.network_score), devices, unassignedFindings:unassigned, diagnostics };
}
/** Existing frontend's normalized ScanResult, by structural typing; imports no teammate files. */
export function fromFrontendScan(input: unknown): TopologyScan {
  const r = object(input); const rows = array(r.devices); const provided = Array.isArray(r.findings); const scanId = idText(r.scan_id) ?? null; const scanStatus = status(r.status);
  const devices: TopologyDevice[] = rows.map(v => {
    const d = object(v); const id = text(d.id); if (!id) throw new Error('Missing frontend device ID.');
    const ports = (d.ports == null ? [] : array(d.ports)).map(v => {
      const p = object(v); const n = numberPort(p.port); if (n === null) throw new Error('Missing port number.');
      return { port:n, protocol:text(p.protocol) ?? '', service:text(p.service), version:text(p.version) };
    });
    return { id, name:text(d.name), ip:text(d.ipAddress), hostname:text(d.hostname), vendor:text(d.vendor), type:deviceType(d.category), reportedType:text(d.category), ports, findings:[], assessed:provided && scanStatus === 'completed' };
  });
  checkIds(devices); const unassigned: TopologyFinding[] = []; const diagnostics: string[] = [];
  (r.findings == null ? [] : array(r.findings)).forEach((v,i) => {
    const row = object(v); const f = finding(row,identity(scanId,'finding',i)); const target = devices.findIndex(d => d.id === row.deviceId);
    if (target < 0) { unassigned.push(f); diagnostics.push(`Unmatched finding identity: ${text(row.deviceId) ?? '(missing)'}`); }
    else devices[target] = { ...devices[target], findings:[...devices[target].findings,f] };
  });
  checkIds(devices); const network = r.network && typeof r.network === 'object' ? object(r.network) : {};
  return { scanId, source:r.isMock === true ? 'demo' : 'scan', status:scanStatus, network:text(network.subnet), gatewayIp:text(network.gatewayIp), networkScore:r.score && typeof r.score === 'object' ? score(object(r.score).value) : null, devices, unassignedFindings:unassigned, diagnostics };
}
