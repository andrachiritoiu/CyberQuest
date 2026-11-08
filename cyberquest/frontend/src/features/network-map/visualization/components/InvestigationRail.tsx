import { useId, useRef } from 'react';
import { BookOpen, ScanLine } from 'lucide-react';
import type { Audience, FindingContext, Language, TopologyDevice, TopologyFinding } from '../types';
import { DeviceDetailsPanel } from './DeviceDetailsPanel';
import { RemediationPanel } from './RemediationPanel';
export function InvestigationRail({device,context,language,audience,view,onViewChange,onSelectFinding,onOpenFixLab,deviceDetailsHref}:{device?:TopologyDevice;context?:FindingContext;language:Language;audience:Audience;view:'device'|'story';onViewChange:(v:'device'|'story')=>void;onSelectFinding:(f:TopologyFinding)=>void;onOpenFixLab?:(c:FindingContext)=>void;deviceDetailsHref?:(deviceId:string)=>string}) {
 const id=useId();const buttons=useRef<(HTMLButtonElement|null)[]>([]);
 return <div className="sht-investigation-rail" data-spotlight="true">
  <div className="sht-rail-tabs" role="tablist" aria-label={language==='ro'?'Panoul de investigație':'Investigation panel'}>{(['device','story'] as const).map((value,i)=><button key={value} ref={el=>{buttons.current[i]=el;}} type="button" role="tab" id={`${id}-${value}-tab`} aria-controls={`${id}-${value}`} aria-selected={view===value} tabIndex={view===value?0:-1} disabled={value==='story'&&!context} onClick={()=>onViewChange(value)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?'device':event.key==='End'?'story':value==='device'?'story':'device';if(next==='story'&&!context)return;onViewChange(next);buttons.current[next==='device'?0:1]?.focus();}}>{value==='device'?<ScanLine size={14}/>:<BookOpen size={14}/>} {value==='device'?(language==='ro'?'Dispozitiv':'Device'):(language==='ro'?'Remediere':'Remediation')}</button>)}</div>
  <div role="tabpanel" id={`${id}-device`} aria-labelledby={`${id}-device-tab`} hidden={view!=='device'} className="sht-rail-view"><DeviceDetailsPanel key={device?.id??'none'} device={device} language={language} audience={audience} selectedFindingId={context?.finding.id} onSelectFinding={onSelectFinding} deviceDetailsHref={deviceDetailsHref}/></div>
  <div role="tabpanel" id={`${id}-story`} aria-labelledby={`${id}-story-tab`} hidden={view!=='story'} className="sht-rail-view">{context&&<RemediationPanel key={`${context.source}-${context.scanId}-${context.device.id}-${context.finding.id}`} context={context} language={language} initialAudience={audience} onOpenFixLab={onOpenFixLab}/>}</div>
 </div>;
}
