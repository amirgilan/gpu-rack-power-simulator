import { T } from './locale.mjs';
import {phaseFor,exceeds,gpuName} from './power.mjs';
const box=(x,y,w,h,r,fill,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const txt=(x,y,t,size=16,c='#f4f8ff',weight=600)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-weight="'+weight+'" font-size="'+size+'">'+t+'</text>';
const dot=(x,y,r,fill,stroke='none',sw=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const path=(d,c,w=2)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const kw=x=>Number(x.toFixed(2)).toFixed(Math.abs(x*10-Math.round(x*10))<1e-6?1:2);
const gradient=(name,a,b,c)=>'<linearGradient id="'+name+'" x2="0" y2="100%"><stop stop-color="'+a+'"/><stop offset=".48" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>';
const defs='<defs>'+gradient('steel','#75869b','#344354','#192531')+gradient('body','#364454','#202d3f','#17212d')+gradient('psu','#394b60','#2e3e52','#243244')+gradient('edge','#8290a2','#424f62','#738298')+
'<pattern id="mesh" width="5" height="4" patternUnits="userSpaceOnUse"><rect width="5" height="4" fill="#334456"/><path d="M0 1h2M3 3h2" stroke="#111b29" stroke-width="1.8"/></pattern>'+
'<pattern id="holes" width="4" height="5" patternUnits="userSpaceOnUse"><rect width="4" height="5" fill="#0f1825"/><circle cx="2" cy="2.5" r="1" fill="#526177"/></pattern>'+
'<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5"/></filter>'+
'<linearGradient id="A" x2="1" y2="1"><stop stop-color="#153958"/><stop offset="1" stop-color="#102239"/></linearGradient>'+
'<linearGradient id="B" x2="1" y2="1"><stop stop-color="#432f23"/><stop offset="1" stop-color="#241f23"/></linearGradient></defs>';
const palette={A:'#46b6ff',B:'#ffa648',off:'#77849a',bad:'#ff6a79'};
function cable(d,col,off){
  return off?'<path d="'+d+'" stroke="'+col+'" stroke-width="2.1" stroke-dasharray="5 6" fill="none"/>':
    '<g opacity=".11">'+path(d,col,7)+'</g>'+path(d,col,2.3)+'<path class="trace" d="'+d+'" fill="none" stroke="#ffffff" stroke-width="2.3" opacity=".85" stroke-dasharray="7 170" stroke-linecap="round"/>';
}
function port(x,y,col,off){
  return dot(x,y,5,'#101b2c',col,1.6)+dot(x,y,2.2,off?'#344153':col);
}
function chassis(h,s){
  const top=8,base=h-8;
  const model=gpuName(s);
  const display=(model.length>14?model.slice(0,13)+'…':model).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  let out=box(361,top+4,238,h-14,8,'#060e18','#050d17',3)+box(364,top,232,h-16,6,'url(#body)','#728398',1.4);
  for(const x of [360,588]){
    out+=box(x,top+9,12,h-35,2,'url(#edge)','#162234',1.2);
    for(const y of [top+19,base-20])out+=dot(x+6,y,3.4,'#111a26','#98a6b3',0.6)+path('M'+(x+4)+' '+y+'h4','#7d8ea0',.9);
    out+=box(x+2,top+39,8,h-95,2,'#151f2d')+box(x+3,top+40,6,h-97,1,'url(#mesh)');
  }
  out+=box(374,top+5,212,42,3,'#0c1520','#47576b')+box(377,top+8,206,36,2,'url(#mesh)')+
    box(411,top+10,138,32,4,'#172331','#536479')+txt(480,top+33,display,model.length>10?13:18,'#f9fafc',720);
  out+=box(374,top+51,212,h-106,3,'#0b1421','#4a5869');
  out+=box(374,base-34,212,28,3,'#0a131e','#46566b')+repeat(8,i=>{
    const x=378+i*23;
    return box(x,base-30,20,20,2,'url(#steel)','#4d5867',.6)+box(x+2,base-28,16,16,1,'url(#holes)')+box(x+5,base-17,10,3,.8,'#060b13');
  })+box(564,base-29,18,18,1,'#1f2b39')+repeat(3,i=>dot(573,base-25+i*5,1.7,i===0?'#60edbe':'#758295'));
  return out;
}
export function diagram(s,r){
  const groups=r.lines.map(f=>s.cords.filter(c=>c.pdu[0]===f.id).sort((a,b)=>a.pdu.localeCompare(b.pdu)));
  const max=Math.max(...groups.map(g=>g.length),4), h=112+44*max,mid=h/2;
  let under='',over='',modules='';
  for(const [j,side] of r.lines.entries()){
    const f=side.id, off=side.off, mx=x=>j?960-x:x;
    const base=off?palette.off:palette[f], color=side.over?palette.bad:base;
    const bg=off?'#1d2939':side.over?'#411e2e':'url(#'+f+')';
    const fx=mx(79),fy=mid;
    const xP=mx(228),xOut=mx(287),xIn=mx(169),xS=mx(365);
    const bundle=groups[j];
    const slotY=i=>mid+5+44*(i-(bundle.length-1)/2);
    const pduList=r.pdus.filter(p=>p.id[0]===f);
    const firstCount=bundle.filter(c=>c.pdu===f+'1').length;
    const balanced=firstCount>0&&firstCount<bundle.length;
    const baseGap=Math.min(70,mid-51);
    pduList.forEach((p,pi)=>{
      const subs=bundle.filter(c=>c.pdu===p.id);
      const index=bundle.indexOf(subs[0]);
      let py=mid;
      if(s.per===2)py=balanced?
        (pi?Math.max(slotY(index+(subs.length-1)/2),mid+53):Math.min(slotY(index+(subs.length-1)/2),mid-53)):mid+(pi?1:-1)*baseGap;
      const col=off?palette.off:p.over?palette.bad:base;
      const pb=off?'#1c293a':p.over?'#3b2131':j?'#292427':'#112a42';
      const start=mx(130),k=mx(150),sign=pi?1:-1,dir=j?-1:1;
      const d='M'+start+' '+mid+(s.per===1?'H'+xIn:'H'+(k-dir*10)+' Q'+k+' '+mid+' '+k+' '+(mid+10*sign)+' V'+(py-10*sign)+' Q'+k+' '+py+' '+(k+10*dir)+' '+py+' H'+xIn);
      if(p.count||off)under+=cable(d,color,off);
      else under+=cable(d,palette.off,true);
      over+='<g class="node" data-panel="pdus"><title>'+p.id+' · '+kw(p.kw)+' / '+p.limit+' kW</title>'+
        box(xP-59,py-40,118,80,10,pb,col,1.4)+txt(xP,py-12,'PDU '+p.id,17,col,660)+
        txt(xP,py+13,off?'OFF':kw(p.kw)+' kW',16,off?palette.off:'#eef4ff',550)+
        box(xP-40,py+24,80,4,2,'#ffffff22')+box(xP-40,py+24,Math.min(p.ratio,1)*80,4,2,col)+port(xIn,py,col,off)+'</g>';
      subs.forEach((c,i)=>{
        const cy=slotY(index+i);
        const y=py+(i-(subs.length-1)/2)*Math.min(25,54/Math.max(1,subs.length-1));
        const phase=phaseFor(s,c), leg=p.legs.find(l=>l.phase===phase);
        const hot=!off&&(leg.over||side.legs.find(l=>l.phase===phase).over||exceeds(r.current,r.effective.cord)||exceeds(r.dc,r.effective.watts));
        const wire=hot?palette.bad:col;
        // Fan out in order. No crosses even if one leg has more modules.
        const step=Math.abs(y-cy),rad=Math.min(8,step/2),sign=cy>y?1:-1;
        const elbow=mx(311+(cy>y?(subs.length-i-1):i)*Math.min(6,25/subs.length));
        const line='M'+xOut+' '+y+' H'+(elbow-dir*rad)+' Q'+elbow+' '+y+' '+elbow+' '+(y+sign*rad)+' V'+(cy-sign*rad)+' Q'+elbow+' '+cy+' '+(elbow+dir*rad)+' '+cy+' H'+xS;
        under+=cable(line,wire,off);
        over+=port(xOut,y,wire,off)+port(xS,cy,wire,off)+txt(mx(345),cy-7,phase,13.5,wire,550);
      });
    });
    const active=side.count>0, led=off?'#6b7b91':side.over?palette.bad:active?color:'#788598';
    over+='<g class="node" data-panel="feeds"><title>Feed '+f+' · '+kw(side.kw)+' / '+side.limit+' kW</title>'+
      box(fx-51,fy-62,102,124,13,bg,color,1.6)+
      '<g transform="translate('+(fx-15)+' '+(fy-48)+')"><path d="M17 1 3 18h10l-2 13 16-19H16Z" fill="'+led+'" stroke="'+led+'" stroke-width="1.7" stroke-linejoin="round"/></g>'+
      txt(fx,fy+9,'Feed '+f,19,color,670)+txt(fx,fy+36,off?'OFF':kw(side.kw)+' kW',17,off?palette.off:'#fff',580)+port(mx(130),mid,color,off)+'</g>';
    for(let i=0;i<bundle.length;i++){
      const c=bundle[i], y=slotY(i),x=mx(427),v=off?palette.off:(exceeds(r.dc,r.effective.watts)||exceeds(r.current,r.effective.cord))?palette.bad:'#50f3b1';
      modules+='<g class="node" data-panel="cords"><title>PSU '+c.id+' · '+c.pdu+' / '+phaseFor(s,c)+' · '+(off?'OFF':r.current.toFixed(2)+' A')+'</title>'+
        box(x-49,y-19,98,38,3,'url(#psu)','#64748b',1)+box(x-45,y-15,90,30,2,'#192637','#101927')+
        box(x-41,y-12,82,24,1,'#253245')+box(x-39,y-10,9,20,1,'url(#holes)')+
        txt(x+1,y+5,'PSU '+c.id,15,off?'#92a0b3':'#f1f5f9',610)+
        '<g filter="url(#glow)">'+dot(x+33,y,4,v)+'</g>'+dot(x+33,y,2.6,v)+'</g>';
    }
    if(!bundle.length)modules+=txt(mx(427),mid+8,'—',19,palette.off);
  }
  return '<svg viewBox="0 0 960 '+h+T('" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="نقشهٔ منطقی اتصال ورودی‌ها، واحدهای توزیع و منابع تغذیه" direction="ltr">',"\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"Logical feed, distribution and PSU connections\" direction=\"ltr\">")+defs+under+chassis(h,s)+modules+over+'</svg>';
}

// Small screens keep the same logical mapping readable in two vertical branches.
export function compactDiagram(s,r){
 return '<div class="mobileMap" dir="ltr">'+r.lines.map(f=>{
   const color=f.off?palette.off:palette[f.id];
   const cells=r.pdus.filter(p=>p.id[0]===f.id).map(p=>{
     const cords=s.cords.filter(c=>c.pdu===p.id);
     const psus=cords.map(c=>{
       const leg=phaseFor(s,c);
       const hot=!f.off&&(exceeds(r.current,r.effective.cord)||exceeds(r.dc,r.effective.watts)||p.legs.some(l=>l.phase===leg&&l.over)||f.legs.some(l=>l.phase===leg&&l.over));
       return '<div class="miniPSU" style="--led:'+(f.off?color:hot?palette.bad:'#50f3b1')+'"><span>'+leg+'</span> PSU '+c.id+'<i></i></div>';
     }).join('');
     return '<div class="miniBranch"><button data-panel="pdus" style="color:'+(p.over?palette.bad:color)+'">PDU '+p.id+'<span>'+(p.off?'OFF':kw(p.kw)+' kW')+'</span></button><button class="miniCords" data-panel="cords">'+(psus||'—')+'</button></div>';
   }).join('');
   return '<div class="miniFeed" style="--feed:'+color+';--wire:'+(f.off?'dashed':'solid')+'"><button data-panel="feeds" style="color:'+(f.over?palette.bad:color)+'">Feed '+f.id+'<span>'+(f.off?'OFF':kw(f.kw)+' kW')+'</span></button>'+cells+'</div>';
 }).join('')+'</div>';
}
