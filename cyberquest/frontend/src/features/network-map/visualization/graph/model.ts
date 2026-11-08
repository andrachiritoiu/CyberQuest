import type { RiskLevel, TopologyDevice } from '../types';
export const compareText = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
export function riskLevel(device: TopologyDevice): RiskLevel {
  const levels = device.findings.map(f => f.severity?.toLowerCase());
  if (levels.some(s => s === 'high' || s === 'critical')) return 'high';
  if (levels.includes('medium')) return 'medium';
  if (levels.some(s => !s || !['high','critical','medium','low','info'].includes(s))) return 'unknown';
  if (levels.includes('low')) return 'low';
  if (levels.includes('info')) return 'info';
  return device.assessed ? 'none' : 'unknown';
}
export interface PositionedDevice { device: TopologyDevice; x: number; y: number }
export interface Layout { nodes: PositionedDevice[]; width: number; height: number; hub: { x: number; y: number; deviceId?: string } }
/** Project-defined schematic. Never claims Nmap observed physical edges or rooms. */
export function layoutDevices(devices: readonly TopologyDevice[], gatewayIp?: string): Layout {
  const sorted = [...devices].sort((a,b) => compareText(a.id,b.id));
  const gateway = gatewayIp ? sorted.find(d => d.ip === gatewayIp && d.type === 'router') : undefined;
  const center = gateway ?? sorted.find(d => d.type === 'router');
  const satellites = sorted.filter(d => d.id !== center?.id);
  const rows = Math.max(1,Math.ceil(satellites.length / 6));
  const width = 1040; const height = Math.max(650,rows * 240 + 170);
  const hub = { x:width/2, y:height/2, deviceId:center?.id };
  const slots: {x:number;y:number}[] = [];
  if (satellites.length <= 8) {
    const count = Math.max(1,satellites.length);
    for (let i=0;i<satellites.length;i++) { const a = -Math.PI / 2 + i*2*Math.PI/count; slots.push({x:hub.x+Math.cos(a)*355,y:hub.y+Math.sin(a)*225}); }
  } else {
    // Six separated columns, reserving the two center columns so labels never overlap the hub.
    for (let row=0;slots.length<satellites.length;row++) for (const x of [95,255,415,625,785,945]) {
      const y=95+row*240;
      if (Math.abs(x-hub.x)<150 && Math.abs(y-hub.y)<160) continue;
      slots.push({x,y}); if (slots.length === satellites.length) break;
    }
  }
  const nodes = satellites.map((device,i) => ({device,...slots[i]}));
  if(center) nodes.push({device:center,...hub});
  const maxY = Math.max(height,...nodes.map(n=>n.y+100));
  return { nodes, width, height:maxY, hub };
}
export interface View { x:number; y:number; zoom:number }
export const fitView = (): View => ({x:0,y:0,zoom:1});
export const zoomView = (view: View, factor: number): View => ({...view,zoom:Math.max(.45,Math.min(3.5,view.zoom*factor))});

/** Display order only. Does not change rule points, findings or the official score. */
export function prioritizeFindings<T extends { severity?: string; code: string; port: number | null; protocol: string | null }>(findings: readonly T[]): T[] {
 const rank: Record<string,number>={critical:0,high:1,medium:2,low:3,info:5};
 return [...findings].sort((a,b)=>(rank[a.severity?.toLowerCase()??'']??4)-(rank[b.severity?.toLowerCase()??'']??4)||compareText(a.code,b.code)||(a.port??-1)-(b.port??-1)||compareText(a.protocol??'',b.protocol??''));
}
