import { useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, Minus, Plus, Search } from 'lucide-react';
import type { Language, TopologyDevice } from '../types';
import { fitView, layoutDevices, zoomView } from '../graph/model';
import { t } from '../content/ui';
import { NetworkDeviceNode } from './NetworkDeviceNode';
import { AnimatedConnection } from './AnimatedConnection';
import { useReducedMotion } from '../motion/useReducedMotion';
import { SecurityAlertBadge } from './SecurityAlertBadge';
export function TopologyCanvas({devices,gatewayIp,selectedId,onSelect,onOpenStory,reduceMotion=false,language}:{devices:readonly TopologyDevice[];gatewayIp?:string;selectedId?:string;onSelect:(id:string)=>void;onOpenStory?:(id:string)=>void;reduceMotion?:boolean;language:Language}) {
 const systemReduced=useReducedMotion();const reduced=reduceMotion||systemReduced;
 const [view,setView]=useState(fitView); const [hover,setHover]=useState<string|null>(null); const [search,setSearch]=useState('');
 const filtered=useMemo(()=>devices.filter(d=>[d.name,d.hostname,d.ip,d.type].some(v=>v?.toLowerCase().includes(search.toLowerCase()))),[devices,search]);
 const layout=useMemo(()=>layoutDevices(filtered,gatewayIp),[filtered,gatewayIp]); const marker=useId().replace(/:/g,'');
 const drag=useRef<{x:number;y:number}|null>(null); const hovered=devices.find(d=>d.id===hover);
 const pan=(x:number,y:number)=>setView(v=>({...v,x:v.x+x,y:v.y+y}));
 const fit=()=>setView(fitView());
 return <section className="sht-map-panel" data-spotlight="true" aria-label={t('map',language)}>
  <header className="sht-panel-header"><div><span className="sht-eyebrow">NETWORK TOPOLOGY</span><h2>{t('map',language)}<span className="sht-count">{filtered.length}</span></h2></div><label className="sht-search"><Search size={14}/><input aria-label={t('search',language)} value={search} onChange={e=>{setSearch(e.target.value);fit();}} placeholder={t('search',language)}/></label></header>
  <div className="sht-canvas-wrap">
   <svg className={`sht-canvas ${filtered.length>40?'sht-large-network':''}`} data-has-selection={Boolean(selectedId)} data-reduced-motion={reduced} viewBox={`0 0 ${layout.width} ${layout.height}`} role="group" aria-label={t('map',language)}
    onPointerDown={e=>{if((e.target as Element).closest('[data-node]'))return;drag.current={x:e.clientX,y:e.clientY}; e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{if(!drag.current)return;const rect=e.currentTarget.getBoundingClientRect();const scale=Math.min(rect.width/layout.width,rect.height/layout.height);if(scale<=0)return;pan((e.clientX-drag.current.x)/scale/view.zoom,(e.clientY-drag.current.y)/scale/view.zoom);drag.current={x:e.clientX,y:e.clientY};}}
    onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onLostPointerCapture={()=>{drag.current=null;}}>
    <defs><marker id={marker} viewBox="0 0 10 10" refX="30" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10" fill="#498fa8"/></marker><radialGradient id={`${marker}halo`}><stop stopColor="#22d3ee" stopOpacity=".13"/><stop offset="1" stopColor="#22d3ee" stopOpacity="0"/></radialGradient></defs>
    <g transform={`translate(${layout.width/2},${layout.height/2}) scale(${view.zoom}) translate(${-layout.width/2+view.x},${-layout.height/2+view.y})`}>
     <circle cx={layout.hub.x} cy={layout.hub.y} r="235" fill={`url(#${marker}halo)`} aria-hidden="true"/>
     <g className="sht-spatial-floor" aria-hidden="true"><ellipse cx={layout.hub.x} cy={layout.hub.y+95} rx="420" ry="160"/><ellipse cx={layout.hub.x} cy={layout.hub.y+95} rx="315" ry="115"/><path d={`M${layout.hub.x-420} ${layout.hub.y+95}H${layout.hub.x+420}M${layout.hub.x} ${layout.hub.y-65}V${layout.hub.y+255}`}/></g>
     {layout.nodes.filter(n=>n.device.id!==layout.hub.deviceId).map((node,i)=><AnimatedConnection key={node.device.id} x1={layout.hub.x} y1={layout.hub.y} x2={node.x} y2={node.y} highlight={node.device.id===selectedId||node.device.id===hover} index={i} animate={!reduced&&i<12} id={marker}/>)}
     {!layout.hub.deviceId && filtered.length>0 && <g className="sht-abstract-hub" transform={`translate(${layout.hub.x},${layout.hub.y})`} aria-label={t('schematicCenter',language)}><circle r="42"/><path d="M-18 0H18M0-18V18"/><text textAnchor="middle" y="65">{t('schematicCenter',language)}</text></g>}
     {layout.nodes.map(n=><NetworkDeviceNode key={n.device.id} {...n} central={n.device.id===layout.hub.deviceId} index={layout.nodes.indexOf(n)} hovered={hover===n.device.id} reducedMotion={reduced||filtered.length>40} selected={selectedId===n.device.id} onOpenStory={()=>onOpenStory?onOpenStory(n.device.id):onSelect(n.device.id)} onSelect={()=>onSelect(n.device.id)} onHover={setHover} language={language}/>)}
    </g>
   </svg>
   {filtered.length===0 && <p className="sht-no-matches">{t('noMatches',language)}</p>}
   {hovered && <div className="sht-hover-card" role="tooltip"><strong>{hovered.name||hovered.ip||hovered.id}</strong><small>{hovered.ip??t('notProvided',language)}</small><SecurityAlertBadge device={hovered} language={language}/></div>}
   <div className="sht-map-controls" role="group" aria-label={t('map',language)}>
    <button type="button" aria-label={t('zoomIn',language)} onClick={()=>setView(v=>zoomView(v,1.25))}><Plus size={16}/></button><button type="button" aria-label={t('zoomOut',language)} onClick={()=>setView(v=>zoomView(v,.8))}><Minus size={16}/></button><span className="sht-zoom">{Math.round(view.zoom*100)}%</span><button type="button" aria-label={t('fit',language)} onClick={fit}><Crosshair size={16}/></button><i/>
    {[[ArrowLeft,-80,0,'panLeft'],[ArrowRight,80,0,'panRight'],[ArrowUp,0,-80,'panUp'],[ArrowDown,0,80,'panDown']].map(([Icon,x,y,key])=>{const I=Icon as typeof ArrowLeft;return <button type="button" key={String(key)} aria-label={t(key as 'panLeft',language)} onClick={()=>pan(x as number,y as number)}><I size={15}/></button>;})}
   </div>
   <div className="sht-map-stamp"><span className="sht-live-dot"/>{language==='ro'?'VIZUALIZARE ILUSTRATIVĂ':'ILLUSTRATIVE VIEW'}</div>
  </div>
  <div className="sht-legend">{(['high','medium','low','info','none','unknown'] as const).map(level=><span key={level} className={`sht-risk-${level}`}><i/>{t(level,language)}</span>)}</div>
  <p className="sht-map-note">{t('illustration',language)} {t('notGateway',language)}</p><p className="sht-keyboard-note">{t('hints',language)}</p>
  <label className="sht-device-select">{t('selection',language)}<select value={filtered.some(d=>d.id===selectedId)?selectedId:''} onChange={e=>{if(e.target.value)onSelect(e.target.value);}}><option value="" disabled>{t('selection',language)}</option>{filtered.map(d=><option key={d.id} value={d.id}>{d.name||d.ip||d.id} · {d.ip??'—'}</option>)}</select></label>
 </section>;
}
