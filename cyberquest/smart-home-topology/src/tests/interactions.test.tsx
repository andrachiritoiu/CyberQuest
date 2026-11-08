import { act,fireEvent,render,screen,within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe,expect,it,vi } from 'vitest';
import { DeviceIcon } from '../components/DeviceIcon';
import { SmartHomeTopology } from '../SmartHomeTopology';
import { RiskImpactVisualizer,storyLabels } from '../components/RiskImpactVisualizer';
import { createDemoScan } from '../data/DemoDataProvider';
import { fromBackendScan } from '../adapter';
import { FINDING_CODES,type FindingContext } from '../types';
import { guidance } from '../content/scenarios';
const demo=createDemoScan();
const context=(code:string):FindingContext=>{const device=demo.devices.find(d=>d.findings.some(f=>f.code===code))!;return {source:'demo',scanId:demo.scanId,device,finding:device.findings.find(f=>f.code===code)!};};
async function stage(user:ReturnType<typeof userEvent.setup>,index:number) {await user.click(screen.getByRole('button',{name:`${index+1}. ${storyLabels.en[index]}`}));}
describe('Protected network experience',()=>{
 it('never substitutes demo data automatically and preserves a separate reversible demo mode',async()=>{
  const user=userEvent.setup();render(<SmartHomeTopology initialLanguage="en"/>);expect(screen.getByRole('heading',{name:/No scan supplied/})).toBeInTheDocument();expect(screen.queryByRole('button',{name:/Home router ·/})).not.toBeInTheDocument();await user.click(screen.getAllByRole('button',{name:'Explore the separate demo network'})[0]);expect(screen.getByText(/DEMO MODE · Synthetic/)).toBeInTheDocument();await user.click(screen.getByRole('button',{name:'Return to supplied data'}));expect(screen.getByRole('heading',{name:/No scan supplied/})).toBeInTheDocument();
 });
 it('selects the correct device and finding and opens its story from an alert marker',async()=>{
  const user=userEvent.setup();render(<SmartHomeTopology scan={demo} initialLanguage="en"/>);await user.click(screen.getByRole('button',{name:/^IP camera ·/}));const inspector=screen.getByRole('complementary',{name:'Investigate device'});expect(within(inspector).getByText('CAMERA_STREAM_EXPOSED')).toBeInTheDocument();expect(within(inspector).queryByText('TELNET_OPEN')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:/^Understand the risk: IP camera/}));expect(screen.getByRole('tab',{name:/Risk Story/})).toHaveAttribute('aria-selected','true');expect(screen.getByRole('heading',{name:guidance('CAMERA_STREAM_EXPOSED','en')!.title})).toBeInTheDocument();await stage(user,1);expect(screen.getByRole('img',{name:/Fictional stream/})).toBeInTheDocument();
 });
 it('supports keyboard SVG selection, tooltip, and the mobile/list selection alternative',async()=>{
  const user=userEvent.setup();render(<SmartHomeTopology scan={demo} initialLanguage="en"/>);const camera=screen.getByRole('button',{name:/^IP camera ·/});act(()=>camera.focus());await user.keyboard('{Enter}');expect(camera).toHaveAttribute('aria-pressed','true');await user.hover(camera);expect(screen.getByRole('tooltip')).toHaveTextContent('192.0.2.40');await user.unhover(camera);await user.selectOptions(screen.getByRole('combobox',{name:'Select a device'}),'demo-broker');expect(screen.getByRole('heading',{name:'Smart home broker'})).toBeInTheDocument();
 });
 it('supports zoom, pan, fit and search without changing source data',async()=>{
  const user=userEvent.setup();const before=JSON.stringify(demo);const {container}=render(<SmartHomeTopology scan={demo} initialLanguage="en"/>);await user.click(screen.getByRole('button',{name:'Zoom in'}));expect(screen.getByText('125%')).toBeInTheDocument();const graph=container.querySelector('.sht-canvas > g')!;const transform=graph.getAttribute('transform');await user.click(screen.getByRole('button',{name:'Pan left'}));expect(graph.getAttribute('transform')).not.toBe(transform);await user.click(screen.getByRole('button',{name:'Fit map'}));expect(screen.getByText('100%')).toBeInTheDocument();await user.type(screen.getByRole('textbox',{name:'Search name or IP'}),'192.0.2.40');expect(container.querySelectorAll('[data-node]')).toHaveLength(1);await user.clear(screen.getByRole('textbox',{name:'Search name or IP'}));await user.type(screen.getByRole('textbox',{name:'Search name or IP'}),'no-such-host');expect(screen.getByText('No devices match this filter.')).toBeInTheDocument();expect(JSON.stringify(demo)).toBe(before);
 });
 it('keeps no-findings devices distinct from guaranteed security and disables the story tab',async()=>{
  const user=userEvent.setup();render(<SmartHomeTopology scan={demo} initialLanguage="en"/>);await user.click(screen.getByRole('button',{name:/^Personal laptop ·/}));expect(screen.getByText('No findings were reported for this device.')).toBeInTheDocument();expect(screen.getAllByText(/No findings is not a security guarantee/).length).toBeGreaterThan(0);expect(screen.getByRole('tab',{name:/Risk Story/})).toBeDisabled();expect(screen.queryByRole('slider')).not.toBeInTheDocument();
 });
 it('handles empty real scans without fabricated routers or findings',()=>{
  render(<SmartHomeTopology scan={fromBackendScan({scan_id:7,status:'done',devices:[],findings:[],network_score:100})} initialLanguage="en"/>);expect(screen.getByText('The supplied scan contains no devices.')).toBeInTheDocument();expect(screen.queryByText(/DEMO MODE/)).not.toBeInTheDocument();
 });
 it('preserves real IPv6 scan data when visiting and leaving the demo',async()=>{
  const user=userEvent.setup();const scan=fromBackendScan({scan_id:99,status:'done',devices:[{ip:'2001:db8::42',hostname:'Actual IPv6 host',type:'computer'}],findings:[]});render(<SmartHomeTopology scan={scan} initialLanguage="en"/>);expect(screen.getByRole('heading',{name:'Actual IPv6 host'})).toBeInTheDocument();await user.click(screen.getByRole('button',{name:'Explore the separate demo network'}));expect(screen.getByText(/DEMO MODE/)).toBeInTheDocument();await user.click(screen.getByRole('button',{name:'Return to supplied data'}));expect(screen.getByRole('heading',{name:'Actual IPv6 host'})).toBeInTheDocument();
 });
 it('switches audience and language while preserving story stage and virtual configuration',async()=>{
  const user=userEvent.setup();const {container}=render(<SmartHomeTopology scan={demo} initialLanguage="en"/>);await user.click(screen.getByRole('tab',{name:/Risk Story/}));await stage(user,2);await user.click(screen.getByRole('button',{name:'Show safer configuration'}));await user.click(screen.getByRole('button',{name:'Senior · guided'}));expect(screen.getByText('Read-aloud is unavailable in this browser.')).toBeInTheDocument();expect(container.querySelector('.sht-canvas')).toHaveAttribute('data-reduced-motion','true');await user.click(screen.getByRole('button',{name:'RO'}));await user.click(screen.getByRole('button',{name:'4. Compară schimbarea'}));expect(screen.getByRole('slider')).toHaveValue('100');expect(screen.getByRole('status')).toHaveTextContent('Restricții simulate activate');
 });
 it('renders untrusted metadata/evidence safely and preserves nonstandard service metadata',()=>{
  const raw='<img src=x onerror=alert(1)>';const scan=fromBackendScan({scan_id:1,status:'done',devices:[{ip:'192.0.2.88',hostname:raw,ports:[{port:8183,state:'open',protocol:'tcp',service:'mosquitto'}]}],findings:[{ip:'192.0.2.88',code:'MQTT_EXPOSED',severity:'medium',port:8183,protocol:'tcp',evidence:raw}]});const {container}=render(<SmartHomeTopology scan={scan} initialLanguage="en" initialAudience="advanced"/>);expect(screen.getByRole('heading',{name:raw})).toBeInTheDocument();expect(container.querySelector('img')).toBeNull();expect(container.querySelector('.sht-port-chip')).toHaveTextContent('8183');
 });
 it('keeps unmatched findings visible without guessing their device',()=>{
  const scan=fromBackendScan({scan_id:1,status:'done',devices:[{ip:'192.0.2.1'}],findings:[{ip:'192.0.2.99',code:'TELNET_OPEN',severity:'high',port:23}]});render(<SmartHomeTopology scan={scan} initialLanguage="en"/>);expect(screen.getByRole('heading',{name:/Findings without an unambiguous/})).toBeInTheDocument();expect(screen.getByText(/TELNET_OPEN · 23/)).toBeInTheDocument();
 });
 it('supports the investigation tabs with keyboard arrows, Home and End',async()=>{
  const user=userEvent.setup();render(<SmartHomeTopology scan={demo} initialLanguage="en"/>);const deviceTab=screen.getByRole('tab',{name:'Device'});deviceTab.focus();await user.keyboard('{End}');expect(screen.getByRole('tab',{name:/Risk Story/})).toHaveFocus();await user.keyboard('{Home}');expect(deviceTab).toHaveFocus();expect(deviceTab).toHaveAttribute('aria-selected','true');
 });
});
describe('Five-stage stories for every official finding',()=>{
 it.each(FINDING_CODES)('%s preserves real context and supports meaningful state changes, comparison and reset',async code=>{
  const user=userEvent.setup();const ctx=context(code);const before=JSON.stringify(ctx);render(<RiskImpactVisualizer context={ctx} language="en" audience="beginner"/>);expect(screen.getByRole('heading',{name:guidance(code,'en')!.title})).toBeInTheDocument();expect(screen.getByText('Supplied severity')).toBeInTheDocument();await stage(user,1);expect(screen.getByRole('img')).not.toHaveClass('safer');await stage(user,2);await user.click(screen.getByRole('button',{name:'Show safer configuration'}));expect(screen.getByRole('img')).toHaveClass('safer');expect(screen.getAllByRole('switch').every(s=>(s as HTMLInputElement).checked)).toBe(true);await user.click(screen.getAllByRole('switch')[0]);expect(screen.getByRole('status')).toHaveTextContent('Partial simulated protections');await stage(user,3);expect(screen.getByRole('slider')).toHaveValue('50');fireEvent.change(screen.getByRole('slider'),{target:{value:'100'}});expect(screen.getByRole('img')).toHaveClass('safer');await user.click(screen.getByRole('button',{name:'Reset simulation'}));expect(screen.queryByRole('slider')).not.toBeInTheDocument();await stage(user,3);expect(screen.getByRole('slider')).toHaveValue('0');expect(JSON.stringify(ctx)).toBe(before);
 });
 it('offers packet explanations, contextual help and one remediation instruction at a time',async()=>{
  const user=userEvent.setup();render(<RiskImpactVisualizer context={context('HTTP_ADMIN_CLEARTEXT')} language="en" audience="beginner"/>);await stage(user,1);await user.click(screen.getByRole('button',{name:'Inspect illustrative packet'}));expect(screen.getByText(/Fictional packet: without encryption/)).toBeInTheDocument();await stage(user,4);await user.click(screen.getByRole('button',{name:'Next remediation step'}));expect(screen.getByText(/Step 2 of/)).toBeInTheDocument();await user.click(screen.getByRole('button',{name:'Previous remediation step'}));expect(screen.getByText(/Step 1 of/)).toBeInTheDocument();await user.click(screen.getByRole('button',{name:'I need help'}));expect(screen.getByText(/Menus vary by model/)).toBeInTheDocument();
 });
 it('does not fake successful FixLab integration',async()=>{
  const user=userEvent.setup();render(<RiskImpactVisualizer context={context('MQTT_EXPOSED')} language="en" audience="beginner"/>);await stage(user,4);expect(screen.getByRole('button',{name:'Learn how to fix'})).toBeDisabled();expect(screen.getByText(/FixLab integration is not connected/)).toBeInTheDocument();
 });
 it('passes exact actual finding/scan/device context to the optional callback',async()=>{
  const user=userEvent.setup();const callback=vi.fn();const ctx=context('CAMERA_STREAM_EXPOSED');render(<RiskImpactVisualizer context={ctx} language="en" audience="advanced" onOpenFixLab={callback}/>);await stage(user,4);await user.click(screen.getByRole('button',{name:'Learn how to fix'}));expect(callback).toHaveBeenCalledExactlyOnceWith(ctx);
 });
 it('renders unknown-code diagnostics without inventing guidance',()=>{
  const ctx=context('SSH_OPEN');render(<RiskImpactVisualizer context={{...ctx,finding:{...ctx.finding,code:'FUTURE_RULE'}}} language="en" audience="advanced"/>);expect(screen.getByText(/does not yet have reviewed guidance/)).toBeInTheDocument();expect(screen.getByRole('button',{name:'3. Practice protection'})).toBeDisabled();
 });
 it('associates service metadata by BOTH port and protocol and never invents missing service',()=>{
  const ctx=context('TELNET_OPEN');render(<RiskImpactVisualizer context={{...ctx,device:{...ctx.device,ports:[{port:23,protocol:'udp',service:'different-service'}]}}} language="en" audience="advanced"/>);expect(screen.queryByText('different-service')).not.toBeInTheDocument();expect(screen.getByText('Service / version').nextElementSibling).toHaveTextContent('Not provided');
 });
});
describe('Icons and score isolation',()=>{
 it.each(['router','laptop','desktop','camera','tv','printer','iot','hub','server','phone','unknown'] as const)('renders the %s icon without external assets',type=>{const {container}=render(<DeviceIcon type={type}/>);expect(container.querySelector('svg')).toBeInTheDocument();expect(container.querySelector('img')).toBeNull();});
 it('never changes the supplied score while simulating protection',async()=>{
  const user=userEvent.setup();const scan=fromBackendScan({scan_id:77,status:'done',network_score:80,devices:[{ip:'192.0.2.8'}],findings:[{ip:'192.0.2.8',code:'TELNET_OPEN',severity:'high',port:2323,protocol:'tcp'}]});const before=JSON.stringify(scan);const {container}=render(<SmartHomeTopology scan={scan} initialLanguage="en"/>);await user.click(screen.getByRole('tab',{name:/Risk Story/}));await stage(user,2);await user.click(screen.getByRole('button',{name:'Show safer configuration'}));expect(container.querySelectorAll('.sht-metrics strong')[2]).toHaveTextContent('80');expect(JSON.stringify(scan)).toBe(before);
 });
});

describe('Motion budgets and reduced motion',()=>{
 it('removes decorative graph particles immediately in Senior mode',()=>{
  const {container}=render(<SmartHomeTopology scan={demo} initialLanguage="en" initialAudience="senior"/>);
  expect(container.querySelector('.sht-canvas')).toHaveAttribute('data-reduced-motion','true');
  expect(container.querySelectorAll('.sht-particle')).toHaveLength(0);
 });
 it('caps particles and disables floating nodes for large illustrative networks',()=>{
  const template=demo.devices.find(d=>d.findings.length===0)!;
  const devices=Array.from({length:100},(_,i)=>({...template,id:`large-${i}`,name:`Synthetic host ${i}`,ip:`192.0.2.${i+1}`}));
  const {container}=render(<SmartHomeTopology scan={{...demo,devices}} initialLanguage="en"/>);
  expect(container.querySelectorAll('[data-node]')).toHaveLength(100);
  expect(container.querySelector('.sht-canvas')).toHaveClass('sht-large-network');
  expect(container.querySelectorAll('.sht-particle').length).toBeLessThanOrEqual(12);
 });
});

describe('Senior protection pacing',()=>{
 it('shows one virtual protective action at a time and preserves each choice',async()=>{
  const user=userEvent.setup();render(<RiskImpactVisualizer context={context('TELNET_OPEN')} language="en" audience="senior"/>);
  await stage(user,2);expect(screen.getAllByRole('switch')).toHaveLength(1);await user.click(screen.getByRole('switch'));expect(screen.getByRole('switch')).toBeChecked();
  await user.click(screen.getByRole('button',{name:'Continue'}));expect(screen.getAllByRole('switch')).toHaveLength(1);expect(screen.getByRole('switch')).not.toBeChecked();await user.click(screen.getByRole('switch'));
  await user.click(screen.getByRole('button',{name:'Continue'}));expect(screen.getByRole('slider')).toHaveValue('100');
 });
});
