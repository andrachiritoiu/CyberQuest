import { DeviceIllustration } from './DeviceIllustration';
import { riskLevel } from '../graph/model';
import { t } from '../content/ui';
import { useSpringScale } from '../motion/useSpringScale';
import type { Language, TopologyDevice } from '../types';
export function NetworkDeviceNode({device,x,y,central,selected,hovered=false,reducedMotion=false,index=0,onSelect,onOpenStory,onHover,language}:{device:TopologyDevice;x:number;y:number;central:boolean;selected:boolean;hovered?:boolean;reducedMotion?:boolean;index?:number;onSelect:()=>void;onOpenStory?:()=>void;onHover:(id:string|null)=>void;language:Language}) {
  const risk=riskLevel(device);
  const label=device.name || device.hostname || device.ip || device.id;
  const warning=device.findings.some(f=>f.severity?.toLowerCase()!=='info');
  const spring=useSpringScale(selected?1.12:hovered?1.065:1,reducedMotion);
  const activate=(event:React.KeyboardEvent<SVGGElement>,action:()=>void)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();action();}};
  return <g className={`sht-node sht-risk-${risk} ${central?'central':''} ${selected?'selected':''} ${hovered?'hovered':''}`} transform={`translate(${x},${y})`} data-node={device.id}
    onMouseEnter={()=>onHover(device.id)} onMouseLeave={()=>onHover(null)} onFocus={()=>onHover(device.id)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))onHover(null);}}>
    <g className="sht-node-arrival" style={{animationDelay:`${Math.min(index,10)*35}ms`}}>
      <g role="button" tabIndex={0} className="sht-node-target" aria-label={`${label} · ${device.ip ?? t('notProvided',language)} · ${t(risk,language)} · ${device.findings.length} ${t('findings',language)}`} aria-pressed={selected} onClick={onSelect} onKeyDown={e=>activate(e,onSelect)}>
        <title>{label}{'\n'}{device.ip??'—'}{'\n'}{t(risk,language)}</title>
        <g ref={spring}>
          <ellipse className="sht-node-halo" rx={central?80:60} ry={central?39:29} cy="22"/>
          <path className="sht-node-orbit" d={central?'M-67 25L0-9L67 25L0 59Z':'M-49 23L0-2L49 23L0 48Z'}/>
          <g className="sht-node-float">
            <ellipse className="sht-object-shadow" cx="0" cy="29" rx={central?48:35} ry="12"/>
            <DeviceIllustration type={device.type} central={central}/>
          </g>
        </g>
        <text className="sht-node-label" textAnchor="middle" y={central?76:63}>{label.length>21?label.slice(0,19)+'…':label}</text>
        <text className="sht-node-ip" textAnchor="middle" y={central?93:80}>{device.ip&&device.ip.length>28?device.ip.slice(0,25)+'…':device.ip??'—'}</text>
      </g>
      {device.findings.length>0&&<g role="button" tabIndex={0} className={`sht-node-alert ${warning?'warning':''}`} transform={`translate(${central?48:38},${central?-44:-35})`}
        aria-label={`${t('understand',language)}: ${label} · ${device.findings.length} ${t('findings',language)}`} onClick={e=>{e.stopPropagation();(onOpenStory??onSelect)();}} onKeyDown={e=>activate(e,onOpenStory??onSelect)}>
        <circle className="sht-alert-hit" r="19"/><circle r="11"/><text textAnchor="middle" y="4" aria-hidden="true">{warning?'!':'i'}</text>
      </g>}
    </g>
  </g>;
}
