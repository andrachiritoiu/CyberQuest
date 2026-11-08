export function AnimatedConnection({x1,y1,x2,y2,highlight,id,index,animate=true}:{x1:number;y1:number;x2:number;y2:number;highlight:boolean;id:string;index:number;animate?:boolean}) {
 const path=`M ${x1} ${y1} Q ${(x1+x2)/2+30} ${(y1+y2)/2-20} ${x2} ${y2}`;
 return <g className={`sht-connection ${highlight?'highlight':''}`} aria-hidden="true">
  <path d={path} className="sht-wire-glow"/><path d={path} pathLength="1" className="sht-wire" markerEnd={`url(#${id})`}/>
  {animate&&<circle r={highlight?3:2} className="sht-particle" style={{offsetPath:`path('${path}')`,animationDelay:`-${index%7}s`}}/>}
 </g>;
}
