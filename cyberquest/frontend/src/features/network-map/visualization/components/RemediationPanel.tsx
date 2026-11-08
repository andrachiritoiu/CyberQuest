import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, RotateCcw, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { Audience, FindingContext, Language } from '../types';
import { guidance, getScenario } from '../content/scenarios';
import { t } from '../content/ui';
import { AudienceSelector } from './AudienceSelector';
import { Narration } from './Narration';
import { RiskImpactVisualizer } from './RiskImpactVisualizer';
const labels={
 ro:{title:'Ghid de remediere',detected:'Ce s-a detectat',why:'De ce contează',fix:'Cum remediezi',verify:'Cum verifici',help:'Când să ceri ajutor',read:'Am parcurs acest pas',reviewed:'pași parcurși',notFixed:'Parcurgerea ghidului nu confirmă remedierea și nu schimbă scorul.',illustration:'Explorează separat simularea educațională',noGuide:'Nu există pași revizuiți pentru acest cod în catalogul paginii. Păstrează constatarea și cere îndrumarea echipei; nu presupunem o remediere.',code:'Cod',restart:'Reia pașii'},
 en:{title:'Remediation guide',detected:'What was detected',why:'Why it matters',fix:'How to fix it',verify:'How to verify',help:'When to ask for help',read:'I have reviewed this step',reviewed:'steps reviewed',notFixed:'Reviewing the guide does not confirm remediation or change the score.',illustration:'Explore the educational simulation separately',noGuide:'Reviewed steps for this code are not available in this page’s catalog. Preserve the finding and ask the team for guidance; no remediation is assumed.',code:'Code',restart:'Restart steps'},
};
/** Reading progress is temporary UI state, never actual remediation or scoring. */
export function RemediationPanel({context,language,initialAudience,onOpenFixLab}:{context:FindingContext;language:Language;initialAudience:Audience;onOpenFixLab?:(context:FindingContext)=>void}) {
 const [simulationOpen,setSimulationOpen]=useState(false);
 const [audience,setAudience]=useState(initialAudience);const [step,setStep]=useState(0);const [reviewed,setReviewed]=useState<number[]>([]);
 const copy=guidance(context.finding.code,language);const scenario=getScenario(context.finding.code);const l=labels[language];
 const service=context.device.ports.filter(p=>p.port===context.finding.port&&p.protocol===context.finding.protocol).map(p=>[p.service,p.version].filter(Boolean).join(' ')).filter(Boolean);
 const fields=[
  [t('device',language),context.device.name||context.device.hostname||context.device.ip],
  [t('ip',language),context.device.ip],
  [t('severity',language),context.finding.severity],
  [t('port',language),context.finding.port==null?'—':`${context.finding.port}${context.finding.protocol?` / ${context.finding.protocol}`:''}`],
  [t('service',language),[...new Set(service)].join(' · ')],
 ];
 return <section className="sht-remediation" aria-label={l.title} data-audience={audience}>
  <header className="sht-remediation-heading"><span className="sht-eyebrow"><BookOpen size={14}/>{l.title}</span><h2>{copy?.title??context.finding.code}</h2><code>{context.finding.code}</code><p className="sht-guide-device">{context.device.name||context.device.hostname||context.device.ip||context.device.id}</p></header>
  <AudienceSelector value={audience} onChange={setAudience} language={language}/>
  <details className="sht-detected" open={audience==='advanced'}><summary>{l.detected}<span className="sht-detected-preview">{context.finding.severity??'—'} · {context.finding.port??'—'}{context.finding.protocol?` / ${context.finding.protocol}`:''}</span></summary><dl>{fields.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value||t('notProvided',language)}</dd></div>)}</dl></details>
  {copy&&scenario?<>
   <details className="sht-why" open={audience==='advanced'}><summary>{l.why}</summary><p>{audience==='advanced'?copy.technical:copy.explanation}</p>{audience==='advanced'&&<p>{scenario.consequence[language]}</p>}</details>
   <p className="sht-step-safety"><TriangleAlert size={13}/>{language==='ro'?'Înainte de schimbări reale: acordul proprietarului, backup și o cale de administrare verificată.':'Before real changes: owner permission, a backup and a tested administration path.'}</p>
   <section className="sht-remediation-steps" aria-label={l.fix}>
    <div className="sht-steps-heading"><h3>{l.fix}</h3><span>{step+1} / {copy.steps.length}</span></div>
    <div className="sht-remediation-progress" aria-label={`${reviewed.length} / ${copy.steps.length} ${l.reviewed}`}>{copy.steps.map((_,i)=><span key={i} className={reviewed.includes(i)?'reviewed':i===step?'current':''}/>)}</div>
    <div key={step} className="sht-action-step"><span className="sht-action-number">{reviewed.includes(step)?<Check size={18}/>:String(step+1).padStart(2,'0')}</span><p>{copy.steps[step]}</p></div>
    {audience==='senior'&&<Narration text={copy.steps[step]} language={language}/>}
    <label className="sht-reviewed"><input type="checkbox" checked={reviewed.includes(step)} onChange={e=>setReviewed(prev=>e.target.checked?[...prev.filter(i=>i!==step),step]:prev.filter(i=>i!==step))}/>{l.read}</label>
    <div className="sht-guidance-actions"><button type="button" className="sht-button secondary" disabled={step===0} onClick={()=>setStep(v=>v-1)}><ArrowLeft size={14}/>{t('back',language)}</button><button type="button" className="sht-button primary" disabled={step===copy.steps.length-1} onClick={()=>setStep(v=>v+1)}>{t('next',language)}<ArrowRight size={14}/></button></div>
    <p className="sht-reading-note">{l.notFixed}</p>
   </section>
  </>:<p className="sht-warning">{l.noGuide}</p>}
  {audience==='advanced'&&<details className="sht-evidence"><summary>{t('evidence',language)}</summary><code>{context.finding.evidenceId??'—'}</code><pre>{context.finding.evidence??t('notProvided',language)}</pre></details>}
  <details className="sht-verify" open><summary><ShieldCheck size={14}/>{l.verify}</summary><p>{t('verifyText',language)}</p></details>
  <details className="sht-guide-help"><summary><CircleHelp size={14}/>{l.help}</summary><p>{t('helpText',language)}</p><p>{t('warning',language)}</p></details>
  {scenario&&<details className="sht-guide-simulation" onToggle={e=>setSimulationOpen(e.currentTarget.open)}><summary>{l.illustration}</summary>{simulationOpen&&<RiskImpactVisualizer context={context} language={language} audience={audience}/>}</details>}
  <div className="sht-guide-footer"><button type="button" className="sht-link-button" onClick={()=>{setStep(0);setReviewed([]);}}><RotateCcw size={13}/>{l.restart}</button>{onOpenFixLab&&<button type="button" className="sht-button secondary" onClick={()=>onOpenFixLab(context)}>{t('fix',language)}<ArrowRight size={14}/></button>}</div>
  <p className="sht-exposure"><TriangleAlert size={14}/>{t('exposure',language)}</p>
 </section>;
}
