import type { Audience, Language } from '../types';
import { t } from '../content/ui';
export function AudienceSelector({value,onChange,language}:{value:Audience;onChange:(value:Audience)=>void;language:Language}) {
 return <div className="sht-audience" role="group" aria-label={t('audience',language)}>{(['beginner','senior','advanced'] as const).map(mode=><button type="button" key={mode} aria-pressed={value===mode} onClick={()=>onChange(mode)}>{t(mode,language)}</button>)}</div>;
}
