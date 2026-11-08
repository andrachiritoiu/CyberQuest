import type { CSSProperties } from 'react';
import { LockOpen, ShieldCheck } from 'lucide-react';
import { t } from '../content/ui';
import type { Language } from '../types';
export function BeforeAfterComparison({value,onChange,language}:{value:number;onChange:(value:number)=>void;language:Language}) {
 return <div className="sht-comparison" style={{'--sht-compare':`${value}%`} as CSSProperties}>
  <div className="sht-compare-endpoints"><span><LockOpen size={16}/>{t('before',language)}</span><span><ShieldCheck size={16}/>{t('after',language)}</span></div>
  <label><strong>{t('comparison',language)}</strong><span>{value}%</span><input type="range" min="0" max="100" step="1" value={value} onChange={e=>onChange(Number(e.target.value))} aria-label={t('comparison',language)}/></label>
  <small>{t('blend',language)}</small>
 </div>;
}
