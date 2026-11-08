import { useMemo,useState } from 'react';
import { ArrowLeft, ArrowUpRight, FlaskConical, Languages, Network, Radar, ShieldCheck } from 'lucide-react';
import type { FindingContext, SmartHomeTopologyProps } from './types';
import { t } from './content/ui';
import { TopologyCanvas } from './components/TopologyCanvas';
import { InvestigationRail } from './components/InvestigationRail';
import { SecurityOverviewPanels } from './components/SecurityOverviewPanels';
import { AudienceSelector } from './components/AudienceSelector';
import { createDemoScan } from './data/DemoDataProvider';
export function SmartHomeTopology({scan,initialLanguage='ro',initialAudience='beginner',initialDeviceId,onOpenFixLab}:SmartHomeTopologyProps) {
 const [language,setLanguage]=useState(initialLanguage);const [audience,setAudience]=useState(initialAudience);const [demo,setDemo]=useState(false);const [selectedId,setSelectedId]=useState(initialDeviceId);const [findingId,setFindingId]=useState<string>();
 const [railView,setRailView]=useState<'device'|'story'>('device');
 const demoScan=useMemo(createDemoScan,[]);const data=demo?demoScan:scan;
 const selected=data?.devices.find(d=>d.id===selectedId)??data?.devices[0];
 const finding=selected?.findings.find(f=>f.id===findingId)??selected?.findings[0];
 const context:FindingContext|undefined=selected&&finding?{scanId:data?.scanId??null,source:data?.source??'scan',device:selected,finding}:undefined;
 const duplicateIds=data&&(new Set(data.devices.map(d=>d.id)).size!==data.devices.length||data.devices.some(d=>new Set(d.findings.map(f=>f.id)).size!==d.findings.length));
 const select=(id:string)=>{setSelectedId(id);setFindingId(undefined);setRailView('device');};
 const findings=data?[...data.devices.flatMap(d=>d.findings),...data.unassignedFindings]:[];
 const changeDemo=()=>{setDemo(!demo);setSelectedId(undefined);setFindingId(undefined);setRailView('device');};
 return <div className="cq-topology" lang={language} data-audience={audience} onPointerMove={e=>{const card=(e.target as Element).closest<HTMLElement>('[data-spotlight]');if(!card)return;const r=card.getBoundingClientRect();card.style.setProperty('--sht-spot-x',`${e.clientX-r.left}px`);card.style.setProperty('--sht-spot-y',`${e.clientY-r.top}px`);}}>
  <div className="sht-shell">
   <header className="sht-header"><div className="sht-brand"><span><ShieldCheck size={27}/></span><div>CyberQuest<small>SMART HOME SECURITY MAP</small></div></div><div className="sht-header-right"><span className="sht-preview-label">ISOLATED MODULE</span><div className="sht-language" role="group" aria-label={t('language',language)}><Languages size={15}/>{(['ro','en'] as const).map(lang=><button type="button" key={lang} onClick={()=>setLanguage(lang)} aria-pressed={lang===language}>{lang.toUpperCase()}</button>)}</div></div></header>
   <section className="sht-title-row"><div><p className="sht-eyebrow"><span className="sht-live-dot"/> SEE THE NETWORK. UNDERSTAND THE RISK.</p><h1>{t('title',language)}</h1><p>{t('subtitle',language)}</p></div><div className="sht-status-plaque"><Radar size={21}/><div><span>{data?.source==='demo'?'DEMO':t('real',language)}</span><small>{data?.network??'—'}</small></div></div></section>
   <div className="sht-top-controls"><AudienceSelector value={audience} onChange={setAudience} language={language}/><button type="button" className="sht-link-button" onClick={changeDemo}>{demo?<ArrowLeft size={14}/>:<FlaskConical size={14}/>} {t(demo?'endDemo':'demoOffer',language)}<ArrowUpRight size={13}/></button></div>
   {data?.source==='demo'&&<div className="sht-demo-banner" role="note"><FlaskConical size={14}/>{t('demo',language)}</div>}
   {!data?<section className="sht-empty"><Network size={48}/><h2>{t('empty',language)}</h2><button type="button" className="sht-button primary" onClick={changeDemo}><FlaskConical size={16}/>{t('demoOffer',language)}</button></section>:duplicateIds?<p role="alert" className="sht-warning">{t('invalid',language)}</p>:<>
    {data.status!=='completed'&&<p className="sht-warning" role="status">{t('running',language)} ({data.status})</p>}
    <div className="sht-metrics"><div><span><Network size={17}/>{t('devices',language)}</span><strong>{data.devices.length}<small>{t('inventory',language)}</small></strong></div><div><span><Radar size={17}/>{t('findings',language)}</span><strong>{findings.length}<small>{t('noGuarantee',language)}</small></strong></div><div><span><ShieldCheck size={17}/>{t('score',language)}</span><strong>{data.networkScore??'—'}<small>{data.networkScore===null?t('noScore',language):language==='ro'?'Neschimbat de simulări':'Unchanged by simulations'}</small></strong></div><div className="sht-scan-meta"><span>{t('scan',language)}</span><code>{data.scanId??'—'}</code><small>{data.status}</small></div></div>
    {data.devices.length===0?<div className="sht-empty"><Network size={40}/><p>{t('emptyScan',language)}</p></div>:<div className="sht-investigation-grid"><div className="sht-map-column"><TopologyCanvas key={`${data.source}-${data.scanId}`} devices={data.devices} gatewayIp={data.gatewayIp} selectedId={selected?.id} onSelect={select} reduceMotion={audience==='senior'} onOpenStory={id=>{setSelectedId(id);const d=data.devices.find(d=>d.id===id);setFindingId(d?.findings.find(f=>f.severity?.toLowerCase()!=='info')?.id??d?.findings[0]?.id);setRailView('story');}} language={language}/><SecurityOverviewPanels scan={data} language={language}/></div><InvestigationRail key={`${data.source}-${data.scanId}`} device={selected} context={context} language={language} audience={audience} view={context?railView:'device'} onViewChange={setRailView} onSelectFinding={f=>{setFindingId(f.id);setRailView('story');}} onOpenFixLab={onOpenFixLab}/></div>}
    {(data.unassignedFindings.length>0||data.diagnostics.length>0)&&<section className="sht-unassigned"><h2>{t('diagnostics',language)} · {data.unassignedFindings.length}</h2><p>{t('diagnosticsText',language)}</p>{data.unassignedFindings.map((f,i)=><code key={`${f.id}-${i}`}>{f.code} · {f.port??'—'} · {f.severity??'—'}</code>)}<ul>{data.diagnostics.map((d,i)=><li key={i}>{d}</li>)}</ul></section>}
   </>}
   <footer className="sht-footer"><span><ShieldCheck size={14}/>CyberQuest <b>Network intelligence, made understandable.</b></span><span>{t('illustration',language)}</span></footer>
  </div>
 </div>;
}
