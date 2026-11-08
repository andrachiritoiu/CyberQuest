import { icons } from './DeviceIcon';
import { riskLevel } from '../graph/model';
import { t } from '../content/ui';
import { useSpringScale } from '../motion/useSpringScale';
import type { Language, TopologyDevice } from '../types';
export function NetworkDeviceNode({device,x,y,central,selected,hovered=false,reducedMotion=false,index=0,onSelect,onOpenStory,onHover,language}:{device:TopologyDevice;x:number;y:number;central:boolean;selected:boolean;hovered?:boolean;reducedMotion?:boolean;index?:number;onSelect:()=>void;onOpenStory?:()=>void;onHover:(id:string|null)=>void;language:Language}) {
  const Icon=icons[device.type]; const risk=riskLevel(device);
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
          <circle className="sht-node-halo" r={central?69:51}/><circle className="sht-node-orbit" r={central?60:43}/>
          <g className="sht-node-float">
            <rect className="sht-node-base" x={central?-41:-31} y={central?-41:-31} width={central?82:62} height={central?82:62} rx={central?23:18}/>
            <path className="sht-node-edge" d={central?'M-25-35H18Q35-35 35-18':'M-18-25H13Q25-25 25-13'} fill="none"/>
            <Icon x={central?-24:-18} y={central?-24:-18} width={central?48:36} height={central?48:36} strokeWidth={1.3} className="sht-node-icon" aria-hidden="true"/>
            <circle className="sht-node-led" cx={central?30:23} cy={central?31:24} r="4"/>
          </g>
        </g>
        <text className="sht-node-label" textAnchor="middle" y={central?78:64}>{label.length>21?label.slice(0,19)+'…':label}</text>
        <text className="sht-node-ip" textAnchor="middle" y={central?95:81}>{device.ip&&device.ip.length>28?device.ip.slice(0,25)+'…':device.ip??'—'}</text>
      </g>
      {device.findings.length>0&&<g role="button" tabIndex={0} className={`sht-node-alert ${warning?'warning':''}`} transform={`translate(${central?48:38},${central?-44:-35})`}
        aria-label={`${t('understand',language)}: ${label} · ${device.findings.length} ${t('findings',language)}`} onClick={e=>{e.stopPropagation();(onOpenStory??onSelect)();}} onKeyDown={e=>activate(e,onOpenStory??onSelect)}>
        <circle className="sht-alert-hit" r="19"/><circle r="11"/><text textAnchor="middle" y="4" aria-hidden="true">{warning?'!':'i'}</text>
      </g>}
    </g>
  </g>;
}
