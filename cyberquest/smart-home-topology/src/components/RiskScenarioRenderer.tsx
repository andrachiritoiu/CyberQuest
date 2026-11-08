import { useId } from 'react';
import { Camera, CircleHelp, Cpu, Database, Download, FileText, FolderOpen, HardDrive, Laptop, Lightbulb, LockOpen, Monitor, Printer, Radio, Router, Server, ShieldCheck, Upload, UserRound, Wifi } from 'lucide-react';
import type { Language } from '../types';
import type { Scene } from '../content/scenarios';
/** Fictional SVGs: no video feeds, packets, credentials or device requests. */
export function RiskScenarioRenderer({scene,blend,language}:{scene:Scene;blend:number;language:Language}) {
 const safe=blend===100; const mix=Math.max(0,Math.min(100,blend))/100; const color=`rgb(${Math.round(239-139*mix)} ${Math.round(179+46*mix)} ${Math.round(115+74*mix)})`; const id=useId();
 const is=language==='ro';
 const common={size:43,strokeWidth:1.25};
 const leftIcon=scene==='camera'?<Camera {...common}/>:scene==='mqtt'?<Cpu {...common}/>:scene==='remote'?<Monitor {...common}/>:scene==='files'?<FolderOpen {...common}/>:scene==='database'?<Database {...common}/>:scene==='printer'?<Printer {...common}/>:scene==='update'?<Server {...common}/>:scene==='transfer'?<Upload {...common}/>:scene==='monitor'?<Radio {...common}/>:scene==='identity'?<CircleHelp {...common}/>:<Router {...common}/>;
 const rightIcon=scene==='camera'?<UserRound {...common}/>:scene==='mqtt'?<Lightbulb {...common}/>:scene==='database'?<Laptop {...common}/>:scene==='printer'?<FileText {...common}/>:scene==='update'?<Download {...common}/>:scene==='transfer'?<HardDrive {...common}/>:scene==='monitor'?<Monitor {...common}/>:scene==='identity'?<FileText {...common}/>:<Laptop {...common}/>;
 const labels:Record<Scene,[string,string]>={camera:[is?'Flux fictiv':'Fictional stream',is?'Acces de verificat':'Access to review'],telnet:[is?'Administrare':'Management',safe?'SSH / TLS':'TELNET'],mqtt:['BROKER',is?'Client virtual':'Virtual client'],http:[is?'Dispozitiv virtual':'Virtual device',safe?'HTTPS':'HTTP'],remote:[is?'Desktop fictiv':'Fictional desktop',is?'Sursă virtuală':'Virtual source'],files:[is?'Fișiere fictive':'Fictional files',is?'Permisiuni':'Permissions'],database:[is?'Bază virtuală':'Virtual database',is?'Aplicație':'Application'],printer:[is?'Imprimantă':'Printer',is?'Lucrări fictive':'Fictional jobs'],update:[is?'Serviciu virtual':'Virtual service',is?'Revizuire versiune':'Version review'],transfer:[is?'Transfer fictiv':'Fictional transfer',is?'Client virtual':'Virtual client'],discovery:[is?'Mapări virtuale':'Virtual mappings',is?'Descoperire':'Discovery'],monitor:[is?'Monitorizare':'Monitoring',is?'Sursă aprobată':'Approved source'],identity:[is?'Identitate necunoscută':'Unknown identity',is?'Inventar fictiv':'Fictional inventory'],ssh:['SSH',is?'Administrare':'Management']};
 return <svg className={`sht-scene ${safe?'safer':''}`} data-protection={blend} viewBox="0 0 460 234" role="img" aria-labelledby={id}>
  <title id={id}>{labels[scene].join(' · ')} · {is?'Ilustrație simulată':'Simulated illustration'}</title>
  <defs><pattern id={`${id}grid`} width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#29415b" strokeWidth=".5"/></pattern></defs>
  <rect width="460" height="234" rx="12" fill="#071220"/><rect width="460" height="234" fill={`url(#${id}grid)`} opacity=".3"/>
  <ellipse cx="230" cy="122" rx="180" ry="85" fill="none" stroke="#1f3a52" strokeDasharray="3 8"/>
  <path className="sht-scene-route" d="M120 115H340" stroke={color} strokeWidth="1.5" strokeDasharray={safe?'0':'5 6'}/>
  <path className="sht-scene-route" d="M120 115H340" stroke={color} strokeWidth="9" opacity=".06"/>
  <circle cx="165" cy="115" r="3" fill={color} className="sht-scene-packet"/><circle cx="295" cy="115" r="3" fill={color} className="sht-scene-packet delayed"/>
  <rect x="216" y="63" width="28" height="105" rx="10" fill={color} opacity={.03+mix*.22} stroke={color} strokeDasharray={safe?'0':'3 5'}/><path className="sht-access-boundary" d="M205 54L230 44L255 54V133Q254 155 230 171Q206 155 205 133Z" fill={color} opacity={mix*.1} stroke={color} strokeWidth="1"/>
  <g transform="translate(70,78)" className="sht-scene-asset"><rect x="-15" y="-15" width="86" height="80" rx="19"/><g transform="translate(6,4)">{leftIcon}</g></g>
  <g transform="translate(344,78)" className="sht-scene-asset"><rect x="-15" y="-15" width="86" height="80" rx="19"/><g transform="translate(6,4)">{rightIcon}</g></g>
  <g transform="translate(214,102)" color={color}>{safe?<ShieldCheck size={32} strokeWidth={1.3}/>:<LockOpen size={32} strokeWidth={1.3}/>}</g>
  <text x="98" y="176" textAnchor="middle">{labels[scene][0]}</text><text x="372" y="176" textAnchor="middle">{labels[scene][1]}</text>
  {scene==='camera'&&<g><rect x="145" y="24" width="100" height="44" rx="5" fill="#102738" stroke="#3a667b"/><path d="M154 55L176 38L193 49L207 33L236 55" fill="none" stroke="#5c9cb2"/><text x="195" y="17" textAnchor="middle">{is?'FĂRĂ VIDEO REAL':'NO REAL VIDEO'}</text></g>}
  {scene==='http'&&<g><rect x="142" y="24" width="176" height="32" rx="6" fill="#122839" stroke={color}/><text x="230" y="44" textAnchor="middle">{safe?'https://device.example':'http://device.example'}</text></g>}
  {scene==='mqtt'&&<g color="#a599da"><path d="M95 65L175 30M95 65L40 30" stroke="#806fa9" strokeDasharray="4 5"/><g transform="translate(169,12)"><Wifi size={22}/></g><g transform="translate(32,12)"><Lightbulb size={22}/></g><circle cx="315" cy="55" r="13" fill="none" stroke={color}/><path d={safe?'M309 55L314 60L322 49':'M310 50L320 60M320 50L310 60'} stroke={color}/></g>}
  {scene==='remote'&&<g><rect x="144" y="25" width="170" height="42" rx="5" fill="#142538" stroke="#4e597c"/><rect x="154" y="34" width="26" height="24" rx="3" fill="#7f6dab" opacity=".45"/><path d="M190 38H300M190 48H266" stroke="#6f8b9f"/></g>}
  {scene==='files'&&[170,203,236].map(x=><g key={x} transform={`translate(${x},30)`} color="#b5a0e6"><FolderOpen size={25}/></g>)}
  {scene==='printer'&&[0,1,2].map(i=><g key={i} transform={`translate(${170+i*33},27)`}><rect width="22" height="31" rx="3" fill="#22384a" stroke={color}/><path d="M5 10H16M5 16H16M5 22H12" stroke={color}/></g>)}
  {scene==='database'&&<g><path d="M172 34H287M172 44H287M172 54H246" stroke="#8badd0" strokeDasharray="7 4"/><text x="230" y="22" textAnchor="middle">{is?'DATE FICTIVE':'FICTIONAL DATA'}</text></g>}
  {scene==='update'&&<g><rect x="158" y="27" width="144" height="30" rx="6" fill="#24304a"/><text x="230" y="46" textAnchor="middle">{safe?(is?'REVIZUIT · SIMULAT':'REVIEWED · SIMULATED'):(is?'SUPORT DE VERIFICAT':'SUPPORT TO REVIEW')}</text></g>}
  <text className="sht-scene-caption" x="230" y="214" textAnchor="middle" fill={color}>{is?'SCENARIU EDUCAȚIONAL · NU ESTE UN ATAC REAL':'EDUCATIONAL SCENARIO · NOT A REAL ATTACK'}</text>
 </svg>;
}
