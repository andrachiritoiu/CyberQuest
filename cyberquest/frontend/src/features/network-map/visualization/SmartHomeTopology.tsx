import { useMemo,useState } from 'react';
import { ArrowLeft, FlaskConical, Network, ShieldCheck } from 'lucide-react';
import type { FindingContext, SmartHomeTopologyProps } from './types';
import { t } from './content/ui';
import { TopologyCanvas } from './components/TopologyCanvas';
import { InvestigationRail } from './components/InvestigationRail';
import { prioritizeFindings } from './graph/model';
import { createDemoScan } from './data/DemoDataProvider';
export function SmartHomeTopology({scan,initialLanguage='ro',initialAudience='beginner',initialDeviceId,onOpenFixLab,deviceDetailsHref}:SmartHomeTopologyProps) {
 const language=initialLanguage;
 const [demo,setDemo]=useState(false);const [selectedId,setSelectedId]=useState(initialDeviceId);const [findingId,setFindingId]=useState<string>();
 const [railView,setRailView]=useState<'device'|'story'>('device');
 const demoScan=useMemo(createDemoScan,[]);const data=demo?demoScan:scan;
 const selected=data?.devices.find(d=>d.id===selectedId)??data?.devices[0];
 const finding=selected?.findings.find(f=>f.id===findingId)??(selected?prioritizeFindings(selected.findings)[0]:undefined);
 const context:FindingContext|undefined=selected&&finding?{scanId:data?.scanId??null,source:data?.source??'scan',device:selected,finding}:undefined;
 const duplicateIds=data&&(new Set(data.devices.map(d=>d.id)).size!==data.devices.length||data.devices.some(d=>new Set(d.findings.map(f=>f.id)).size!==d.findings.length));
 const select=(id:string)=>{setSelectedId(id);setFindingId(undefined);setRailView('device');};
 const findingCount=data?data.devices.reduce((n,d)=>n+d.findings.length,data.unassignedFindings.length):0;
 const changeDemo=()=>{setDemo(!demo);setSelectedId(undefined);setFindingId(undefined);setRailView('device');};
 return <div className="cq-topology sht-focused-map" lang={language} data-audience="beginner" onPointerMove={e=>{const card=(e.target as Element).closest<HTMLElement>('[data-spotlight]');if(!card)return;const r=card.getBoundingClientRect();card.style.setProperty('--sht-spot-x',`${e.clientX-r.left}px`);card.style.setProperty('--sht-spot-y',`${e.clientY-r.top}px`);}}>
  <div className="sht-shell">
   <section className="sht-title-row"><div><p className="sht-eyebrow"><span className="sht-live-dot"/>{language==='ro'?'REȚEAUA TA, ÎN PERSPECTIVĂ':'YOUR NETWORK, IN PERSPECTIVE'}</p><h1>{t('title',language)}</h1><p>{t('subtitle',language)}</p></div>{data&&<button type="button" className="sht-link-button" onClick={changeDemo}>{demo?<ArrowLeft size={14}/>:<FlaskConical size={14}/>} {t(demo?'endDemo':'demoOffer',language)}</button>}</section>
   {data?.source==='demo'&&<div className="sht-demo-banner" role="note"><FlaskConical size={14}/>{t('demo',language)}</div>}
   {!data?<section className="sht-empty"><Network size={42}/><h2>{t('empty',language)}</h2><button type="button" className="sht-button primary" onClick={changeDemo}><FlaskConical size={16}/>{t('demoOffer',language)}</button></section>:duplicateIds?<p role="alert" className="sht-warning">{t('invalid',language)}</p>:<>
    {data.status!=='completed'&&<p className="sht-warning" role="status">{t('running',language)} ({data.status})</p>}
    <div className="sht-mini-overview" aria-label={t('overview',language)}><span><Network size={13}/><b>{data.devices.length}</b> {t('devices',language)}</span><span><b>{findingCount}</b> {t('findings',language)}</span>{data.networkScore!==null&&<span><ShieldCheck size={13}/>{t('score',language)} <b aria-label={t('score',language)}>{data.networkScore}</b></span>}{data.network&&<code>{data.network}</code>}{data.scanId&&<small>{t('scan',language)}: {data.scanId}</small>}</div>
    {data.devices.length===0?<div className="sht-empty"><Network size={40}/><p>{t('emptyScan',language)}</p></div>:<div className="sht-investigation-grid"><div className="sht-map-column"><TopologyCanvas key={`${data.source}-${data.scanId}`} devices={data.devices} gatewayIp={data.gatewayIp} selectedId={selected?.id} onSelect={select} onOpenStory={id=>{setSelectedId(id);const d=data.devices.find(d=>d.id===id);setFindingId(d?prioritizeFindings(d.findings)[0]?.id:undefined);setRailView('story');}} language={language}/></div><InvestigationRail key={`${data.source}-${data.scanId}`} device={selected} context={context} language={language} audience={initialAudience} view={context?railView:'device'} onViewChange={setRailView} onSelectFinding={f=>{setFindingId(f.id);setRailView('story');}} onOpenFixLab={onOpenFixLab} deviceDetailsHref={deviceDetailsHref}/></div>}
    {(data.unassignedFindings.length>0||data.diagnostics.length>0)&&<details className="sht-unassigned"><summary>{t('diagnostics',language)} · {data.unassignedFindings.length}</summary><p>{t('diagnosticsText',language)}</p>{data.unassignedFindings.map((f,i)=><code key={`${f.id}-${i}`}>{f.code} · {f.port??'—'} · {f.severity??'—'}</code>)}<ul>{data.diagnostics.map((d,i)=><li key={i}>{d}</li>)}</ul></details>}
   </>}
  </div>
 </div>;
}
