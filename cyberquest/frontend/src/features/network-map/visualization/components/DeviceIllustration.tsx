import { useId } from 'react';
import type { DeviceType } from '../types';
/** Original lightweight vector objects: perspective is illustrative, never a physical location. */
export function DeviceIllustration({type,central=false}:{type:DeviceType;central?:boolean}) {
 const id=useId().replace(/:/g,'');
 const top=`url(#${id}-top)`;const front=`url(#${id}-front)`;
 const computer=type==='laptop'||type==='desktop'||type==='tv';
 return <svg x={central?-60:-47} y={central?-57:-47} width={central?120:94} height={central?96:76} viewBox="0 0 120 96" className="sht-device-object" aria-hidden="true">
  <defs><linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#7294aa"/><stop offset=".42" stopColor="#2d526b"/><stop offset="1" stopColor="#16334a"/></linearGradient><linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#34556b"/><stop offset="1" stopColor="#0b2133"/></linearGradient></defs>
  <ellipse cx="61" cy="82" rx="45" ry="9" fill="#000" opacity=".32"/>
  {type==='router'&&<g>
   <path d="M27 48V10L30 8L33 11V48M89 47V10L92 8L95 11V49" fill={front} stroke="#9cc7d8" strokeWidth="1"/>
   <path d="M15 54L67 37L108 56L55 75Z" fill={top} stroke="#a0cad9" strokeWidth="1"/>
   <path d="M15 54L55 75V84L15 64ZM55 75L108 56V65L55 84Z" fill={front} stroke="#466a81" strokeWidth=".8"/>
   <path d="M23 55L66 42L98 56" fill="none" stroke="#d0f4f7" strokeWidth=".8" opacity=".6"/>
   {[0,1,2,3].map(i=><path key={i} d={`M${39+i*7} 56L${58+i*7} 50`} stroke="#142f43" strokeWidth="2"/>)}
   {[0,1,2].map(i=><circle key={i} cx={64+i*9} cy={74-i*3} r="1.7" fill="#74f2db" className="sht-object-led"/>)}
   <path d="M39 30Q59 17 79 30M46 33Q59 25 72 33" fill="none" stroke="#70dce8" strokeWidth="1.4" opacity=".65"/>
  </g>}
  {computer&&<g>
   <path d="M28 17L92 23L97 65L31 58Z" fill={front} stroke="#b0c5d3" strokeWidth="1.2"/>
   <path d="M33 22L87 27L91 58L36 53Z" fill="#081b2d"/>
   <path d="M37 26L84 30L86 43L39 39Z" fill="#226d7b" opacity=".5"/>
   <path d="M40 44L61 46M41 48L77 52" stroke="#6cb5c7" strokeWidth="1"/>
   {type==='laptop'?<><path d="M31 58L97 65L111 77L43 81L12 66Z" fill={top} stroke="#94b9cb"/><path d="M12 66L43 81L111 77V81L43 86L12 71Z" fill={front}/><path d="M38 65L88 69M43 69L94 73M53 75L69 76" stroke="#123148" strokeWidth="2"/></>:<><path d="M58 62L73 63L74 76L61 77Z" fill={front}/><path d="M43 79L70 72L93 81L65 88Z" fill={top} stroke="#6d98af"/></>}
  </g>}
  {type==='camera'&&<g>
   <path d="M65 62L67 77L49 82L40 77L56 69V59" fill={front} stroke="#7ca2b8"/>
   <path d="M38 24L87 34L103 48L83 64L34 51L22 37Z" fill={top} stroke="#a7c9da"/>
   <path d="M23 37L37 30L87 42L81 62L34 51Z" fill={front}/>
   <ellipse cx="85" cy="47" rx="13" ry="17" transform="rotate(24 85 47)" fill="#07182a" stroke="#84bbd0" strokeWidth="2"/>
   <ellipse cx="85" cy="47" rx="7" ry="10" transform="rotate(24 85 47)" fill="#1d6175" stroke="#aadbe2"/>
   <circle cx="83" cy="44" r="3" fill="#7cebf1" opacity=".8"/>
   <path d="M27 24L84 35L104 48L102 40L87 28L34 17Z" fill="#7195a9" stroke="#b2d4e1" strokeWidth=".7"/>
  </g>}
  {type==='printer'&&<g>
   <path d="M40 21L80 27L80 52L40 44Z" fill="#b8d0dc" stroke="#e1eff3"/>
   <path d="M46 29L72 33M46 35L71 39" stroke="#446a83"/>
   <path d="M20 48L73 37L101 52L50 67Z" fill={top} stroke="#93bdd0"/>
   <path d="M20 48L50 67V82L20 66ZM50 67L101 52V72L50 86Z" fill={front} stroke="#557f99"/>
   <path d="M51 66L88 56L88 65L51 77Z" fill="#071929"/>
   <path d="M52 70L83 62L83 79L52 87Z" fill="#b1cbd5"/>
   <circle cx="32" cy="57" r="2" fill="#71e4d5"/>
  </g>}
  {type==='server'&&<g>
   <path d="M34 17L74 10L96 24L54 34Z" fill={top} stroke="#96bacd"/>
   <path d="M34 17L54 34V85L34 70ZM54 34L96 24V76L54 85Z" fill={front} stroke="#5f839b"/>
   {[0,1,2].map(i=><g key={i}><path d={`M60 ${40+i*14}L89 ${33+i*14}V${43+i*14}L60 ${50+i*14}Z`} fill="#0a2033" stroke="#617f95" strokeWidth=".7"/><circle cx="84" cy={39+i*14} r="1.5" fill="#7cdec7"/></g>)}
  </g>}
  {(type==='iot'||type==='hub')&&<g>
   <path d="M25 38L66 22L98 40L58 60Z" fill={top} stroke="#b1ccd9"/>
   <path d="M25 38L58 60V77L25 55ZM58 60L98 40V57L58 77Z" fill={front} stroke="#537d94"/>
   <path d="M43 39L64 31L80 40L59 50Z" fill="#16384e" stroke="#8cd3dd"/>
   <circle cx="65" cy="66" r="2" fill="#7af2d3"/>
   <path d="M41 19Q59 6 78 19M47 23Q60 14 72 23" stroke="#7ddce8" fill="none" strokeWidth="1.5"/>
  </g>}
  {type==='phone'&&<g>
   <path d="M41 15L79 24L79 81L41 72Z" fill={front} stroke="#afc9d8" strokeWidth="1.5"/>
   <path d="M45 23L75 30V71L45 64Z" fill="#164454"/><path d="M54 22L65 25M54 69L64 71" stroke="#91c4d5"/>
  </g>}
  {type==='unknown'&&<g>
   <path d="M25 39L64 21L96 40L58 59Z" fill={top} stroke="#8ea9bb"/>
   <path d="M25 39L58 59V82L25 61ZM58 59L96 40V64L58 82Z" fill={front} stroke="#55778d"/>
   <path d="M51 35Q58 29 66 36Q72 44 60 46V50M59 55V57" fill="none" stroke="#d6e7ee" strokeWidth="3" strokeLinecap="round"/>
  </g>}
 </svg>;
}
