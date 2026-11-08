import { useEffect,useState } from 'react';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import type { Language } from '../types';
import { t } from '../content/ui';
export function Narration({text,language}:{text:string;language:Language}) {
 const [state,setState]=useState<'idle'|'speaking'|'paused'>('idle');
 const available=typeof window!=='undefined'&&'speechSynthesis'in window&&'SpeechSynthesisUtterance'in window;
 useEffect(()=>{setState('idle');return()=>{if(available)window.speechSynthesis.cancel();};},[text,language,available]);
 if(!available)return <small className="sht-muted">{t('noSpeech',language)}</small>;
 const read=()=>{window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang=language==='ro'?'ro-RO':'en-US';utterance.rate=.85;utterance.onend=()=>setState('idle');utterance.onerror=()=>setState('idle');window.speechSynthesis.speak(utterance);setState('speaking');};
 return <div className="sht-narration"><button type="button" className="sht-button secondary" onClick={read}><Volume2 size={15}/>{t('listen',language)}</button>{state!=='idle'&&<button type="button" className="sht-icon-button" aria-label={state==='paused'?(language==='ro'?'Continuă lectura':'Resume reading'):(language==='ro'?'Pauză':'Pause')} onClick={()=>{if(state==='paused'){window.speechSynthesis.resume();setState('speaking');}else{window.speechSynthesis.pause();setState('paused');}}}>{state==='paused'?<Play size={15}/>:<Pause size={15}/>}</button>}<button type="button" className="sht-icon-button" aria-label={language==='ro'?'Reia lectura':'Replay narration'} onClick={read}><RotateCcw size={15}/></button></div>;
}
