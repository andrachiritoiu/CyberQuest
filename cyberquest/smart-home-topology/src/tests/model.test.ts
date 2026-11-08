import { describe,expect,it } from 'vitest';
import { fromBackendScan,fromFrontendScan } from '../adapter';
import { fitView,layoutDevices,riskLevel,zoomView } from '../graph/model';
import { FINDING_CODES,type DeviceType,type TopologyDevice } from '../types';
import { guidance,getScenario } from '../content/scenarios';
import { createDemoScan } from '../data/DemoDataProvider';
const host=(id:string,type:DeviceType='laptop'):TopologyDevice=>({id,ip:`192.0.2.${id}`,type,assessed:true,ports:[],findings:[]});
describe('Actual data adapters',()=>{
 it('joins backend findings by exact unique IP, preserves metadata and filters only explicitly open ports',()=>{
  const input={scan_id:1,status:'OK',network_score:70,network:'192.0.2.0/24',devices:[{ip:'2001:db8::1',hostname:'real-host',type:'computer',ports:[{port:8888,protocol:'tcp',state:'open',service:'mqtt',version:'provided'},{port:8888,protocol:'udp',state:'open',service:'mqtt'},{port:23,protocol:'tcp',state:'filtered',service:'telnet'},{port:22,state:'closed'},{port:80}]}],findings:[{ip:'2001:db8::1',port:8888,protocol:'tcp',code:'MQTT_EXPOSED',severity:'medium',evidence_id:'real1',evidence:'reported'}]};
  const before=JSON.stringify(input);const actual=fromBackendScan(input);
  expect(actual.devices[0].ports).toHaveLength(2);expect(actual.devices[0].findings[0]).toMatchObject({code:'MQTT_EXPOSED',evidence:'reported',evidenceId:'real1',port:8888});
  expect(actual.networkScore).toBe(70);expect(actual.devices[0].type).toBe('desktop');expect(actual.source).toBe('scan');expect(JSON.stringify(input)).toBe(before);
  expect(fromBackendScan(input)).toEqual(actual);
 });
 it('does not guess a service from 1883 or discard device-level findings',()=>{
  const actual=fromBackendScan({devices:[{ip:'192.0.2.1',ports:[{port:1883,state:'open'}]}],findings:[{ip:'192.0.2.1',code:'UNKNOWN_DEVICE',port:null,protocol:null}],status:'OK'});
  expect(actual.devices[0].ports[0].service).toBeUndefined();expect(actual.devices[0].findings[0].port).toBeNull();
 });
 it('keeps ambiguous duplicate-host findings unassigned instead of double-counting',()=>{
  const actual=fromBackendScan({devices:[{ip:'192.0.2.1'},{ip:'192.0.2.1'}],findings:[{ip:'192.0.2.1',code:'SSH_OPEN',severity:'info'}],status:'OK'});
  expect(actual.devices).toHaveLength(2);expect(actual.devices.every(d=>d.findings.length===0)).toBe(true);expect(actual.unassignedFindings).toHaveLength(1);expect(actual.diagnostics[0]).toContain('Ambiguous');
 });
 it('does not match absent IPs or unmatched frontend identities',()=>{
  const raw=fromBackendScan({devices:[{}],findings:[{code:'UNKNOWN_DEVICE'},{ip:'192.0.2.99',code:'TELNET_OPEN'}]});
  expect(raw.unassignedFindings).toHaveLength(2);expect(raw.devices[0].ip).toBeUndefined();
  const normalized=fromFrontendScan({devices:[{id:'d1'}],findings:[{id:'f1',deviceId:'other',code:'SSH_OPEN'}]});expect(normalized.unassignedFindings).toHaveLength(1);
 });
 it('adapts existing frontend data by device ID and preserves exact same-port findings',()=>{
  const actual=fromFrontendScan({scan_id:'scan-x',status:'completed',isMock:false,network:{gatewayIp:'192.0.2.1',subnet:'real subnet'},score:{value:60},devices:[{id:'d1',name:'Actual server',category:'other',ports:[{port:21,protocol:'tcp',service:'ftp'}]}],findings:[{id:'f1',deviceId:'d1',port:21,protocol:'tcp',code:'FTP_CLEARTEXT',severity:'medium',evidenceLine:'source evidence'},{id:'f2',deviceId:'d1',port:21,protocol:'tcp',code:'OUTDATED_SERVICE',severity:'high'}]});
  expect(actual.devices[0].findings).toHaveLength(2);expect(actual.devices[0].findings[0].evidence).toBe('source evidence');expect(actual.networkScore).toBe(60);expect(actual.gatewayIp).toBe('192.0.2.1');
 });
 it('requires explicit demo provenance and never infers a score',()=>{
  expect(fromBackendScan({devices:[],findings:[]})).toMatchObject({source:'scan',networkScore:null,status:'unknown'});
  expect(fromFrontendScan({devices:[],findings:[],isMock:true})).toMatchObject({source:'demo',networkScore:null});
 });
 it('distinguishes missing findings and incomplete/failed scans from completed assessments',()=>{
  for(const input of [{devices:[{}],status:'OK'},{devices:[{}],findings:[],status:'ERROR'},{devices:[{}],findings:[],status:'RUNNING'}]) expect(fromBackendScan(input).devices[0].assessed).toBe(false);
  expect(fromBackendScan({devices:[{}],findings:[],status:'OK'}).devices[0].assessed).toBe(true);
 });
 it.each([null,{}, {devices:[],findings:[{code:'SSH_OPEN',port:-1}]},{devices:[],findings:[{code:'SSH_OPEN',port:1.1}]},{devices:[],findings:[{port:22}]}])('rejects invalid raw backend input %j',input=>{expect(()=>fromBackendScan(input)).toThrow();});
 it('does not silently collapse duplicate explicit identities',()=>{
  expect(()=>fromFrontendScan({devices:[{id:'same'},{id:'same'}],findings:[]})).toThrow('Duplicate device');
  expect(()=>fromFrontendScan({devices:[{id:'d'}],findings:[{id:'same',deviceId:'d',code:'SSH_OPEN'},{id:'same',deviceId:'d',code:'SSH_OPEN'}]})).toThrow('Duplicate finding');
 });
});
describe('Schematic layout and status',()=>{
 it.each([0,1,2,3,8,9,10,24,100,200])('lays out %i hosts deterministically without overlapping node/label boxes',count=>{
  const devices=Array.from({length:count},(_,i)=>host(String(i),i===0?'router':'laptop'));const before=JSON.stringify(devices);const layout=layoutDevices(devices);
  expect(layout).toEqual(layoutDevices([...devices].reverse()));expect(layout.nodes).toHaveLength(count);expect(JSON.stringify(devices)).toBe(before);
  for(const a of layout.nodes){expect(a.y+90).toBeLessThanOrEqual(layout.height);for(const b of layout.nodes){if(a===b)continue;expect(Math.abs(a.x-b.x)>=150||Math.abs(a.y-b.y)>=150).toBe(true);}}
 });
 it('never invents a discovered router and honors an explicitly supplied router gateway',()=>{
  expect(layoutDevices([host('x')]).hub.deviceId).toBeUndefined();
  const a=host('1','router'),b=host('2','router');expect(layoutDevices([a,b],b.ip).hub.deviceId).toBe('2');
 });
 it('clamps zoom and resets to a complete fit',()=>{
  expect(zoomView(fitView(),100).zoom).toBe(3.5);expect(zoomView(fitView(),.01).zoom).toBe(.45);expect(fitView()).toEqual({x:0,y:0,zoom:1});
 });
 it('uses actual severities without calling no findings guaranteed secure',()=>{
  const d=host('1');expect(riskLevel(d)).toBe('none');expect(riskLevel({...d,assessed:false})).toBe('unknown');
  const f={id:'f',code:'SSH_OPEN',port:null,protocol:null};expect(riskLevel({...d,findings:[{...f,severity:'info'}]})).toBe('info');expect(riskLevel({...d,findings:[{...f,severity:'critical'}]})).toBe('high');expect(riskLevel({...d,findings:[{...f,severity:'new-level'}]})).toBe('unknown');
 });
});
describe('Educational catalog',()=>{
 it.each(FINDING_CODES)('%s has meaningful RO/EN guidance and a suitable interactive scene',code=>{
  const s=getScenario(code);expect(s).toBeDefined();for(const lang of ['ro','en'] as const){const copy=guidance(code,lang)!;expect(copy.title.length).toBeGreaterThan(3);expect(copy.explanation.length).toBeGreaterThan(25);expect(copy.technical.length).toBeGreaterThan(25);expect(copy.steps.length).toBeGreaterThan(1);expect(s!.consequence[lang].length).toBeGreaterThan(25);expect(s!.safer[lang].length).toBeGreaterThan(25);expect(s!.controls.every(c=>c[lang].length>4)).toBe(true);}
 });
 it('has all 15 codes in the clearly synthetic example, including a no-findings device',()=>{
  const d=createDemoScan();expect(d.source).toBe('demo');expect(d.networkScore).toBeNull();expect(new Set(d.devices.flatMap(d=>d.findings.map(f=>f.code)))).toEqual(new Set(FINDING_CODES));expect(d.devices.some(d=>d.findings.length===0)).toBe(true);expect(createDemoScan()).toEqual(d);
 });
 it('does not invent guidance for an unknown future code',()=>{expect(getScenario('FUTURE_CODE')).toBeUndefined();expect(guidance('FUTURE_CODE','ro')).toBeUndefined();});
});
