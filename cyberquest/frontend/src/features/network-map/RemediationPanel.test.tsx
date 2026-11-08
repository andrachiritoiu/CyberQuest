import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RemediationPanel } from './visualization/components/RemediationPanel';
import { DeviceIllustration } from './visualization/components/DeviceIllustration';
import { SmartHomeTopology } from './visualization/SmartHomeTopology';
import { fromBackendScan } from './visualization/adapter';
import { FINDING_CODES, type FindingContext } from './visualization/types';
import { prioritizeFindings, layoutDevices } from './visualization/graph/model';
import { guidance } from './visualization/content/scenarios';
function context(code='TELNET_OPEN'): FindingContext {
 const scan=fromBackendScan({scan_id:12,status:'done',network_score:80,devices:[{ip:'192.0.2.1',hostname:'Synthetic test router',type:'router',ports:[{port:2323,state:'open',protocol:'tcp',service:'telnet',version:'supplied version'}]}],findings:[{ip:'192.0.2.1',code,port:2323,protocol:'tcp',severity:'high',evidence:'Synthetic test evidence'}]});
 return {scanId:scan.scanId,source:'scan',device:scan.devices[0],finding:scan.devices[0].findings[0]};
}
describe('Direct actionable remediation',()=>{
 it.each(FINDING_CODES)('%s opens actual detection facts and actionable steps immediately',code=>{
  const ctx=context(code);const {container}=render(<RemediationPanel context={ctx} language="en" initialAudience="beginner"/>);
  expect(screen.getByRole('region',{name:'How to fix it'})).toBeInTheDocument();
  expect(screen.getByText(guidance(code,'en')!.steps[0])).toBeInTheDocument();
  expect(screen.getByText('2323 / tcp')).toBeInTheDocument();expect(screen.getByText('telnet supplied version')).toBeInTheDocument();
  expect(container.querySelector('.sht-remediation')).toHaveAttribute('data-audience','beginner');
 });
 it('switches modes only inside guidance, preserves progress and never claims remediation',async()=>{
  const user=userEvent.setup();const ctx=context();const original=JSON.stringify(ctx);
  const {container}=render(<RemediationPanel context={ctx} language="en" initialAudience="beginner"/>);
  await user.click(screen.getByRole('checkbox',{name:'I have reviewed this step'}));await user.click(screen.getByRole('button',{name:'Continue'}));
  expect(screen.getByText(guidance('TELNET_OPEN','en')!.steps[1])).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'Senior · guided'}));expect(container.querySelector('.sht-remediation')).toHaveAttribute('data-audience','senior');
  expect(screen.getByText('Read-aloud is unavailable in this browser.')).toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'Advanced'}));expect(container.querySelector('.sht-remediation')).toHaveAttribute('data-audience','advanced');
  expect(screen.getByText('Synthetic test evidence')).toBeInTheDocument();expect(screen.getByText(/does not confirm remediation or change the score/)).toBeInTheDocument();
  expect(JSON.stringify(ctx)).toBe(original);
 });
 it('supports Romanian steps, reset, safe verification and help',async()=>{
  const user=userEvent.setup();render(<RemediationPanel context={context()} language="ro" initialAudience="beginner"/>);
  await user.click(screen.getByRole('checkbox',{name:'Am parcurs acest pas'}));await user.click(screen.getByRole('button',{name:'Continuă'}));
  await user.click(screen.getByRole('button',{name:'Reia pașii'}));expect(screen.getByRole('checkbox')).not.toBeChecked();
  expect(screen.getByText('Cum verifici')).toBeInTheDocument();expect(screen.getByText('Când să ceri ajutor')).toBeInTheDocument();
  expect(screen.getByText(/scanare eșuată sau absența dispozitivului/)).toBeInTheDocument();
 });
 it('does not invent steps for unsupported legacy findings or missing device metadata',()=>{
  const ctx=context('LEGACY_UNREVIEWED');render(<RemediationPanel context={{...ctx,device:{...ctx.device,name:undefined,ip:undefined,ports:[]},finding:{...ctx.finding,port:null,protocol:null}}} language="en" initialAudience="advanced"/>);
  expect(screen.getByText(/Reviewed steps for this code are not available/)).toBeInTheDocument();expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  expect(screen.getAllByText('Not provided').length).toBeGreaterThan(0);
 });
 it('does not borrow service metadata from another protocol',()=>{
  const ctx=context();render(<RemediationPanel context={{...ctx,device:{...ctx.device,ports:[{port:2323,protocol:'udp',service:'different'}]}}} language="en" initialAudience="advanced"/>);
  expect(screen.queryByText('different')).not.toBeInTheDocument();expect(screen.getByText('Service / version').nextElementSibling).toHaveTextContent('Not provided');
 });
 it('orders actual findings for display without mutating them or inventing findings',()=>{
  const base=context().finding;const findings=[{...base,id:'info',severity:'info'},{...base,id:'medium',severity:'medium'},{...base,id:'high',severity:'high'},{...base,id:'critical',severity:'critical'}];
  expect(prioritizeFindings(findings).map(f=>f.id)).toEqual(['critical','high','medium','info']);expect(findings[0].id).toBe('info');
 });
 it('opens direct guidance from the node warning and keeps the supplied score unchanged',()=>{
  const ctx=context();const scan={scanId:ctx.scanId,source:'scan' as const,status:'completed' as const,networkScore:80,devices:[ctx.device],unassignedFindings:[],diagnostics:[]};
  const {container}=render(<SmartHomeTopology scan={scan} initialLanguage="en"/>);
  expect(container.querySelector('.sht-overview-panels')).toBeNull();expect(container.querySelector('.sht-metrics')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:/^Understand the risk:/}));expect(screen.getByRole('region',{name:'Remediation guide'})).toBeVisible();
  fireEvent.click(screen.getByRole('checkbox'));expect(screen.getByLabelText('Supplied score')).toHaveTextContent('80');
  expect(screen.getByRole('group',{name:'Explanation mode'}).closest('.sht-remediation')).not.toBeNull();
 });
 it('keeps no-findings hosts compact and never fabricates guidance',()=>{
  const ctx=context();render(<SmartHomeTopology scan={{scanId:'safe',source:'scan',status:'completed',networkScore:100,devices:[{...ctx.device,findings:[]}],unassignedFindings:[],diagnostics:[]}} initialLanguage="en"/>);
  expect(screen.getByRole('tab',{name:'Remediation'})).toBeDisabled();expect(screen.queryByRole('region',{name:'Remediation guide'})).not.toBeInTheDocument();expect(screen.getByText('No findings were reported for this device.')).toBeInTheDocument();
 });
});
describe('Spatial vector topology',()=>{
 it.each(['router','laptop','desktop','camera','printer','server','iot','hub','phone','tv','unknown'] as const)('renders a lightweight %s object without an image or 3D runtime',type=>{
  const {container}=render(<svg><DeviceIllustration type={type}/></svg>);expect(container.querySelectorAll('path').length).toBeGreaterThan(0);expect(container.querySelector('img')).toBeNull();expect(container.querySelector('canvas')).toBeNull();
 });
 it('distributes two discovered edge hosts on opposite sides of the schematic center',()=>{
  const base=context().device;const devices=[base,{...base,id:'a',ip:'192.0.2.2',type:'laptop' as const},{...base,id:'b',ip:'192.0.2.3',type:'camera' as const}];const layout=layoutDevices(devices);
  const a=layout.nodes.find(n=>n.device.id==='a')!;const b=layout.nodes.find(n=>n.device.id==='b')!;expect(a.y).toBeLessThan(layout.hub.y);expect(b.y).toBeGreaterThan(layout.hub.y);
 });
});
