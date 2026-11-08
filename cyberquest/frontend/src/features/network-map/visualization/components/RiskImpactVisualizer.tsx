import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, LockKeyhole, RotateCcw, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { Audience, FindingContext, Language } from '../types';
import { t } from '../content/ui';
import { getScenario, guidance } from '../content/scenarios';
import { RiskScenarioRenderer } from './RiskScenarioRenderer';
import { BeforeAfterComparison } from './BeforeAfterComparison';
import { Narration } from './Narration';
export const storyLabels = {
  ro: ['Ce s-a detectat', 'Ce ar putea însemna', 'Exersează protecția', 'Compară schimbarea', 'Remediază în siguranță'],
  en: ['What was detected', 'What could happen', 'Practice protection', 'Compare the change', 'Fix it safely'],
};
export function RiskImpactVisualizer({ context, language, audience, onOpenFixLab }: {
  context: FindingContext; language: Language; audience: Audience; onOpenFixLab?: (context: FindingContext) => void;
}) {
  const [story, setStory] = useState(0);
  const [blend, setBlend] = useState(0);
  const [settings, setSettings] = useState<[boolean, boolean]>([false, false]);
  const [help, setHelp] = useState(false);
  const [packet, setPacket] = useState(false);
  const [guideStep, setGuideStep] = useState(0);
  const [protectionStep, setProtectionStep] = useState(0);
  const scenario = getScenario(context.finding.code);
  const copy = guidance(context.finding.code, language);
  const labels = storyLabels[language];
  const changeBlend = (v: number) => { setBlend(v); setSettings(v === 100 ? [true, true] : v === 0 ? [false, false] : [true, false]); };
  const reset = () => { changeBlend(0); setStory(0); setGuideStep(0); setProtectionStep(0); setPacket(false); setHelp(false); };
  const port = context.finding.port;
  const services = context.device.ports.filter(p => p.port === port && p.protocol === context.finding.protocol).map(p => [p.service, p.version].filter(Boolean).join(' ')).filter(Boolean);
  const narration = story === 0 ? copy?.explanation : story === 1 ? scenario?.consequence[language] : story === 2 ? scenario?.safer[language] : story === 3 ? t('blend',language) : copy?.steps[guideStep];
  return <section className="sht-risk-visualizer sht-story" aria-label={t('understand', language)} data-story-stage={story}>
    <div className="sht-story-masthead"><span><BookOpen size={15}/> RISK STORY</span><small>{String(story + 1).padStart(2,'0')} / 05</small></div>
    <nav className="sht-story-steps" aria-label={language === 'ro' ? 'Etapele explicației' : 'Risk story steps'}>
      {labels.map((label, i) => <button type="button" key={i} aria-current={story === i ? 'step' : undefined} disabled={!scenario && (i === 2 || i === 3)} aria-label={`${i+1}. ${label}`} onClick={() => setStory(i)}><span>{i < story ? <Check size={12}/> : i+1}</span><small>{label}</small></button>)}
    </nav>
    <div className="sht-story-progress" aria-hidden="true"><span style={{width:`${(story+1)*20}%`}}/></div>
    <header className="sht-story-heading"><span className="sht-eyebrow">{labels[story]}</span><h2>{copy?.title ?? context.finding.code}</h2><code>{context.finding.code}</code></header>
    <div className="sht-sim-notice"><LockKeyhole size={12}/>{t('simulated', language)}</div>
    <div key={story} className="sht-story-frame">
      {story === 0 && <>
        <p className="sht-story-description">{audience === 'advanced' ? copy?.technical : copy?.explanation}</p>
        <dl className="sht-story-facts">{[
          [t('device',language),context.device.name || context.device.hostname || context.device.ip],
          [t('ip',language),context.device.ip],
          [t('severity',language),context.finding.severity],
          [t('port',language),port == null ? '—' : `${port}${context.finding.protocol ? ` / ${context.finding.protocol}` : ''}`],
          [t('service',language),[...new Set(services)].join(' · ')],
        ].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value || t('notProvided',language)}</dd></div>)}</dl>
        {audience === 'advanced' && <details className="sht-evidence"><summary>{t('evidence',language)}</summary><code>{context.finding.evidenceId ?? '—'}</code><pre>{context.finding.evidence ?? t('notProvided',language)}</pre></details>}
      </>}
      {!scenario || !copy ? <p className="sht-warning">{t('unknownCode',language)}</p> : <>
        {(story === 1 || story === 2 || story === 3) && <>
          <RiskScenarioRenderer scene={scenario.scene} blend={story === 1 ? 0 : blend} language={language}/>
          <div className="sht-state-caption" role="status" aria-live="polite">{t(story===1 || blend===0?'potential':blend===100?'protected':'partial',language)}</div>
          <p className="sht-consequence">{story!==1 && blend===100 ? scenario.safer[language] : scenario.consequence[language]}</p>
        </>}
        {story === 1 && <>
          <button type="button" className="sht-link-button" aria-expanded={packet} onClick={() => setPacket(!packet)}>{t('packet',language)}<ArrowRight size={14}/></button>
          {packet && <p className="sht-hint">{t('packetText',language)}</p>}
        </>}
        {story === 2 && <>
          <fieldset className="sht-virtual-controls"><legend>{t('controls',language)}</legend>{scenario.controls.map((label,i) => audience === 'senior' && i !== protectionStep ? null : <label key={i}><span>{label[language]}</span><input type="checkbox" role="switch" checked={settings[i]} onChange={e => {const next:[boolean,boolean]=[...settings];next[i]=e.target.checked;setSettings(next);setBlend(next.every(Boolean)?100:next.some(Boolean)?50:0);}}/></label>)}</fieldset>
          {audience !== 'senior' && <button type="button" className="sht-button primary" onClick={() => changeBlend(100)}><ShieldCheck size={15}/>{t('safer',language)}</button>}
        </>}
        {story === 3 && <BeforeAfterComparison value={blend} onChange={changeBlend} language={language}/>}
        {story === 4 && <>
          <div className="sht-safe-guidance"><span className="sht-eyebrow">{t('step',language)} {guideStep+1} {t('of',language)} {copy.steps.length}</span><p>{copy.steps[guideStep]}</p><div className="sht-guidance-actions"><button type="button" className="sht-button secondary" aria-label={language==='ro'?'Pasul de remediere anterior':'Previous remediation step'} disabled={guideStep===0} onClick={() => setGuideStep(v=>v-1)}><ArrowLeft size={14}/>{t('back',language)}</button><button type="button" className="sht-button secondary" aria-label={language==='ro'?'Pasul de remediere următor':'Next remediation step'} disabled={guideStep===copy.steps.length-1} onClick={() => setGuideStep(v=>v+1)}>{t('next',language)}<ArrowRight size={14}/></button></div></div>
          <p className="sht-warning">{t('warning',language)}</p>
          <div className="sht-verification"><strong>{t('verify',language)}</strong><p>{t('verifyText',language)}</p></div>
        </>}
      </>}
      {audience === 'senior' && narration && <Narration text={narration} language={language}/>}
      {story === 4 && <><button type="button" className="sht-button primary sht-fixlab-button" disabled={!onOpenFixLab} onClick={() => onOpenFixLab?.(context)}><BookOpen size={16}/>{t('fix',language)}<ArrowRight size={15}/></button>{!onOpenFixLab && <small className="sht-muted">{t('noFix',language)}</small>}</>}
    </div>
    <div className="sht-story-navigation"><button type="button" className="sht-button secondary" disabled={story===0} onClick={() => {if(audience==='senior' && story===2 && protectionStep===1)setProtectionStep(0);else setStory(v=>v-1);}}><ArrowLeft size={14}/>{t('back',language)}</button><span>{story+1} / 5</span><button type="button" className="sht-button primary" disabled={story===4 || !scenario && story===1} onClick={() => {if(audience==='senior' && story===2 && protectionStep===0)setProtectionStep(1);else setStory(v=>v+1);}}>{t('next',language)}<ArrowRight size={14}/></button></div>
    <div className="sht-small-actions"><button type="button" className="sht-link-button" onClick={reset}><RotateCcw size={13}/>{t('reset',language)}</button><button type="button" className="sht-link-button" aria-expanded={help} onClick={() => setHelp(!help)}><CircleHelp size={14}/>{t('help',language)}</button></div>{help && <p className="sht-hint">{t('helpText',language)}</p>}
    <p className="sht-exposure"><TriangleAlert size={14}/>{t('exposure',language)}</p>
  </section>;
}
