import { BookOpen, Network, ShieldCheck } from 'lucide-react';
import type { Language, TopologyScan } from '../types';
import { t } from '../content/ui';
import { riskLevel } from '../graph/model';
export function SecurityOverviewPanels({scan,language}:{scan:TopologyScan;language:Language}) {
 const findings=[...scan.devices.flatMap(d=>d.findings),...scan.unassignedFindings];
 const distribution=(['high','medium','low','info','unknown'] as const).map(level=>({level,count:findings.filter(f=>{const s=f.severity?.toLowerCase();return level==='high'?s==='high'||s==='critical':level==='unknown'?!s||!['high','critical','medium','low','info'].includes(s):s===level;}).length}));
 const noFindings=scan.devices.filter(d=>riskLevel(d)==='none').length;
 return <div className="sht-overview-panels">
  <section><h3><Network size={16}/>{t('overview',language)}</h3><div className="sht-overview-numbers"><strong>{scan.devices.length}<small>{t('devices',language)}</small></strong><span/><strong>{findings.length}<small>{t('findings',language)}</small></strong></div><p>{scan.network??t('notProvided',language)}</p><small>{t('illustration',language)}</small></section>
  <section><h3><ShieldCheck size={16}/>{t('distribution',language)}</h3><div className="sht-distribution-bar" aria-hidden="true">{distribution.filter(d=>d.count>0).map(d=><span key={d.level} className={`sht-risk-${d.level}`} style={{flex:d.count}}/>)}</div><dl className="sht-distribution-labels">{distribution.map(d=><div className={`sht-risk-${d.level}`} key={d.level}><dt><i/>{t(d.level,language)}</dt><dd>{d.count}</dd></div>)}</dl><small>{noFindings} {t('none',language).toLowerCase()}. {t('noGuarantee',language)}</small></section>
  <section className="sht-education-card"><h3><BookOpen size={16}/>{t('learning',language)}</h3><p>{t('learningText',language)}</p><div className="sht-learning-path"><span>01</span><i/><span>02</span><i/><span>03</span><ShieldCheck size={24}/></div><small>{t('exposure',language)}</small></section>
 </div>;
}
