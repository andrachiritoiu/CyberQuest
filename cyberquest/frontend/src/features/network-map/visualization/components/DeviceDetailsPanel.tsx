import { ArrowRight, Network, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Audience, Language, TopologyDevice, TopologyFinding } from '../types';
import { t } from '../content/ui';
import { guidance } from '../content/scenarios';
import { DeviceIcon } from './DeviceIcon';
import { prioritizeFindings } from '../graph/model';
import { SecurityAlertBadge } from './SecurityAlertBadge';
export function DeviceDetailsPanel({device,language,audience,selectedFindingId,onSelectFinding,deviceDetailsHref}:{device?:TopologyDevice;language:Language;audience:Audience;selectedFindingId?:string;onSelectFinding:(finding:TopologyFinding)=>void;deviceDetailsHref?:(deviceId:string)=>string}) {
 if(!device)return <aside className="sht-details-panel"><h2>{t('details',language)}</h2><p>{t('selection',language)}</p></aside>;
 const findings=prioritizeFindings(device.findings);
 const severityCounts=new Map<string,number>();for(const f of findings){const s=f.severity||t('unknown',language);severityCounts.set(s,(severityCounts.get(s)||0)+1);}
 return <aside className="sht-details-panel" aria-label={t('details',language)}>
  <div className="sht-panel-header"><div><span className="sht-eyebrow">DEVICE INSPECTOR</span><h2>{t('details',language)}</h2></div><Network size={19}/></div>
  <div className="sht-device-heading"><span className="sht-large-device-icon"><DeviceIcon type={device.type} size={33}/></span><div><h3>{device.name||device.hostname||device.ip||device.id}</h3><span>{device.ip??t('notProvided',language)}</span></div></div>
  <SecurityAlertBadge device={device} language={language}/>
  {deviceDetailsHref && <Link className="sht-link-button" to={deviceDetailsHref(device.id)}>{language==='ro'?'Vezi detaliile complete ale dispozitivului':'View full device details'}<ArrowRight size={13}/></Link>}
  <dl className="sht-device-metadata">{([['hostname',device.hostname||t('hostnameUnknown',language)],['type',device.reportedType],['vendor',device.vendor]] as const).filter(([key,value])=>key==='hostname'||Boolean(value)).map(([key,value])=><div key={key}><dt>{t(key,language)}</dt><dd>{value||t('notProvided',language)}</dd></div>)}</dl>
  <div className="sht-ports"><h4>{t('ports',language)} <span>{device.ports.length}</span></h4>{device.ports.length===0?null:device.ports.map((p,i)=><span key={`${p.port}-${p.protocol}-${i}`} className="sht-port-chip"><b>{p.port}</b>/{p.protocol||'—'} {p.service||''}{audience==='advanced'&&p.version?` · ${p.version}`:''}</span>)}</div>
  <div className="sht-finding-heading"><h3>{t('findings',language)}</h3><span>{device.findings.length}</span></div>
  {device.findings.length>0&&<div className="sht-severity-summary" aria-label={language==='ro'?'Rezumat severități':'Severity summary'}>{[...severityCounts].map(([level,count])=><span key={level}>{level}<b>{count}</b></span>)}</div>}
  {device.findings.length===0?<div className="sht-no-findings"><ShieldCheck size={23}/><p>{t(device.assessed?'noFindings':'unassessed',language)}</p><small>{t('noGuarantee',language)}</small></div>:<div className="sht-finding-list">{findings.map(finding=><button type="button" className={`sht-finding-card ${selectedFindingId===finding.id?'active':''}`} key={finding.id} aria-pressed={selectedFindingId===finding.id} onClick={()=>onSelectFinding(finding)}><span className="sht-finding-card-top"><code>{finding.code}</code><span className={`sht-severity sht-risk-${finding.severity==='critical'?'high':finding.severity??'unknown'}`}>{finding.severity??t('unknown',language)}</span></span><strong>{guidance(finding.code,language)?.title??finding.code}</strong><span className="sht-finding-location">{finding.port==null?'—':finding.port}{finding.protocol?` / ${finding.protocol}`:''}</span><span className="sht-finding-action">{language==='ro'?'Vezi pașii de remediere':'View remediation steps'}<ArrowRight size={13}/></span></button>)}</div>}
  {audience==='advanced'&&device.findings.length>0&&<details className="sht-evidence"><summary>{t('evidence',language)}</summary>{device.findings.map(f=><div key={f.id}><code>{f.code} · {f.evidenceId??'—'}</code><pre>{f.evidence??t('notProvided',language)}</pre></div>)}</details>}
 </aside>;
}
