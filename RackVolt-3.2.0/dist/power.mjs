import {servers,catalogEntry,isLenovo,canApply,publishedLimits,otherWarning,note} from './hardware.mjs';
import { T } from './locale.mjs';
// Steady-state model of one server. AC kW at the rack, DC W at the PSU output.
// A cord terminates on exactly one phase-to-neutral circuit on one PDU.
export const feeds=['A','B'], modes=['normal','A','B'], phases=['L1','L2','L3'];
// GPU-only limits are sourced in the UI. AC targets and non-GPU DC loads are illustrations.
export const platforms={
 B200:{name:'HGX B200',gpuW:1000,units:8,rest:3520,demand:12},
 B300:{name:'HGX B300',gpuW:1100,units:8,rest:4640,demand:14},
 H200:{name:'HGX H200',gpuW:700,units:8,rest:4000,demand:10},
 H100:{name:'HGX H100',gpuW:700,units:8,rest:3520,demand:9.5},
 Hygon:{name:'Hygon DCU-4G',gpuW:3000,units:8,rest:4800,demand:30},
 custom:{name:'Custom GPU',gpuW:500,units:4,rest:1840,demand:4}
};
export function usePlatform(s,model){
 if(!Object.hasOwn(platforms,model))throw new RangeError('model');
 const {gpuW,units,rest,demand}=platforms[model];
 delete s.build;delete s.psuPart;delete s.cfm;
 const previous=catalogEntry(s);
 if(s.serverId && !(previous?.gpus.includes(model)&&canApply(previous,model))){
   if(previous?.maker==='Lenovo')delete s.serverId;
   else s.serverId='other';
   delete s.psuSource;
 }else if(!s.serverId)delete s.psuSource;
 Object.assign(s,{model,gpuW,units,rest,demand,gpuName:'',origin:{kind:'sample'}});
}
export function applyServer(s,id){
 const r=servers.find(e=>e.id===id);
 delete s.build;delete s.psuPart;delete s.cfm;
 if(id==='other'){if(s.origin?.kind==='dgx')s.origin={kind:'manual'};s.serverId='other';delete s.psuSource;return}
 if(!r||!r.gpus.includes(s.model)||!canApply(r,s.model))throw new RangeError('server');
 const rebuild=s.count!==r.count;
 s.count=r.count;s.watts=r.watts;s.serverId=r.id;s.psuSource=r.maker+' '+r.name;
 if(rebuild)rewire(s,s.count/2);
 if(r.maker==='NVIDIA'&&['sample','dgx'].includes(s.origin?.kind)){
   s.demand=id==='dgx2'?14.3:15;s.origin={kind:'dgx',reference:r.name+' · OEM maximum',layout:[s.count,s.watts,s.voltage]};
 }else if(s.origin?.kind==='dgx'){s.origin={kind:'manual'};}

}
export const gpuName=s=>s.model==='custom'&&s.gpuName.trim()?s.gpuName.trim():platforms[s.model].name;
export const estimate=s=>(s.gpuW*s.units+s.rest)/(10*s.efficiency);
export function activeLimits(s){
 let watts=s.watts,cord=s.cord;
 const row=catalogEntry(s);
 if(!isLenovo(s)){
   const pair=row&&canApply(row,s.model)?publishedLimits(row,s.voltage):null;
   if(pair&&row.watts===s.watts){watts=Math.min(watts,pair[0]);cord=Math.min(cord,pair[1]??cord)}
   return {watts,cord};
 }
 // Apply only published Lenovo operating points. Do not interpolate a rating.
 if(s.model==='B300'&&[6,8].includes(s.count)){
   const point=({
    3200:{200:[2700,15],230:[3200,15.3],240:[3200,14.5]},
    3800:{200:[2900,16],230:[3200,15.3],277:[3800,14.4]}
   })[s.watts]?.[s.voltage];
   if(point){watts=point[0];cord=Math.min(s.cord,point[1])}
 }
 return {watts,cord};
}
export function reference(s){
 if(!isLenovo(s))return {warn:true,msg:otherWarning(s)};
 const b200=s.model==='B200',b300=s.model==='B300';
 const inRange=s.voltage>=200&&s.voltage<=(b300&&s.watts===3800?277:240);
 const isNN=b300&&s.count===8&&s.watts===3800&&s.voltage>249&&inRange&&splitA(s)===4;
 if(!(b200||b300))return {warn:true,msg:T('آرایش برق نمونه است. مشخصات شاسی و افزونگی را تأیید کنید.',"Electrical settings are illustrative. Check the exact chassis and redundancy mode.")};
 if(!inRange)return {warn:true,msg:T('ولتاژ با ورودی مدل مرجع منطبق نیست.',"The reference power supply does not support this voltage.")};
 if(b300&&!isNN)return {warn:true,msg:T('برای این ترکیب، افزونگی N+N در مرجع Lenovo V4 تأیید نشده است.',"Lenovo V4 does not confirm N+N for this combination.")};
 if(b200&&(s.count!==8||s.watts!==3200||s.cords.some(c=>c.pdu[0]!== (c.id%2?'A':'B'))))return {warn:true,msg:T('آرایش سفارشی نیازمند تأیید سازنده است.',"Confirm this custom layout with the manufacturer.")};
 if(s.cord>16)return {warn:true,msg:T('حد جریان ورودی را تأیید کنید.',"Confirm the inlet current rating.")};
 if(b300&&s.voltage!==277)return {warn:true,msg:T('توان قابل استفاده در این ولتاژ را با سازنده بررسی کنید.',"Check available output at the selected voltage with the manufacturer.")};
 return {warn:false,msg:''};
}
export const limits={
  design:[1,100],dt:[1,50],gpuW:[1,3000],units:[1,32],rest:[0,30000],
  demand:[0.1,40], voltage:[100,300], pf:[0.5,1], watts:[500,8000], efficiency:[70,100],
  cord:[1,64], reduced:[1,99], kw:[0.1,150], amps:[1,250]
};
export function preset(kind='dual'){
  const s={kind,demand:12, voltage:230, pf:0.98, count:8, watts:3200, efficiency:96, cord:16,
    redundant:true,full:true,reduced:70,racks:kind==='single'?1:2, per:kind==='single'?1:2,
    feeds:{A:{kw:16,amps:32},B:{kw:16,amps:32}}, pdus:{}, cords:[]};
  usePlatform(s,"B200");
  for(const side of feeds)for(let j=1;j<=2;j++){
    s.pdus[side+j]={kw:kind==='weak'&&side==='B'?5:10,amps:kind==='single'?32:16,phase:'3'};
  }
  if(kind==='rack10'){
    applyServer(s,'dgx2');
    for(const f of feeds){
      s.feeds[f]={kw:20,amps:63};
      for(const j of [1,2])s.pdus[f+j]={kw:10,amps:63,phase:'L'+j,rack:j,sku:'1Φ · 63 A'};
    }
    s.cabinets=[1,2].map(i=>({kw:10,sku:'Rack 0'+i}));
  }
  rewire(s,s.count/2);
  if(kind==='rack10')s.cords.filter(c=>c.pdu[0]==='B').forEach(c=>c.pdu=c.pdu==='B1'?'B2':'B1');
  if(kind==='phase') s.cords.filter(c=>c.pdu[0]==='A').forEach(c=>c.phase='L1');
  return s;
}
// Changing layouts replaces the rack wiring and distribution limits. Keep the
// actual server and its operating point, including values loaded from a catalog.
export function applyLayout(s,kind){
 const next=preset(kind);
 for(const k of ['build','cfm','psuPart','serverId','model','gpuName','units','gpuW','rest','demand','origin','psuSource',
   'count','watts','voltage','efficiency','pf','cord','full','reduced','redundant']){
   if(k in s)next[k]=structuredClone(s[k]);
 }
 rewire(next,splitA(s));
 if(kind==='phase')for(const c of next.cords)if(c.pdu[0]==='A')c.phase='L1';
 check(next);
 return next;
}
export const pduIDs=s=>feeds.flatMap(f=>s.per===2?[f+'1',f+'2']:[f+'1']);
export const phaseFor=(s,c)=>s.pdus[c.pdu].phase==='3'?c.phase:s.pdus[c.pdu].phase;
export const splitA=s=>s.cords.filter(c=>c.pdu[0]==='A').length;
export function rewire(s,nA){
  // Alternate odd and even bays first, then assign any surplus to the larger feed.
  const used={A:0,B:0};
  s.cords=Array.from({length:s.count},(_,i)=>{
    const f=used.A>=nA?'B':used.B>=s.count-nA?'A':i%2?'B':'A';
    const n=used[f]++, block=Math.ceil((f==='A'?nA:s.count-nA)/s.per);
    return {id:i+1,pdu:f+(1+Math.floor(n/block)),phase:phases[n%3]};
  });
}
export function assignPhases(s){
  for(const f of feeds){
    let i=0;
    for(const id of pduIDs(s).filter(id=>id[0]===f))
      for(const c of s.cords.filter(c=>c.pdu===id)) c.phase=phases[i++%3];
  }
}
export const cabinet=(s,id)=>s.racks===1?1:Number(s.pdus[id].rack)||(s.per===1?(id[0]==='A'?1:2):+id[1]);
export function check(s){
  function validate(o,keys){
    for(const key of keys){
      const v=o[key], [min,max]=limits[key];
      if(!Number.isFinite(v)||v<min||v>max)throw new RangeError(key);
    }
  }
  if(!Object.hasOwn(platforms,s.model)||typeof s.gpuName!=='string'||!Number.isInteger(s.units))throw new RangeError('platform');
  validate(s,['units','gpuW','rest','demand','voltage','pf','watts','efficiency','cord','reduced']);
  if(![1,2].includes(s.per)||![1,2,3,4].includes(s.racks)||!Number.isInteger(s.count)||s.count<2||s.count>12||s.cords.length!==s.count)throw new RangeError('topology');
  for(const f of feeds)validate(s.feeds[f],['kw','amps']);
  if(s.design!==undefined)validate(s,['design']);
  if(s.dt!==undefined)validate(s,['dt']);
  if(s.cabinets)for(const c of s.cabinets.slice(0,s.racks))validate(c,['kw']);
  const ids=pduIDs(s);
  for(const id of ids){
    if(!Number.isInteger(cabinet(s,id))||cabinet(s,id)<1||cabinet(s,id)>s.racks)throw new RangeError('rack');
    validate(s.pdus[id],['kw','amps']);
    if(!['3',...phases].includes(s.pdus[id].phase))throw new RangeError('PDU phase');
  }
  s.cords.forEach((c,i)=>{if(c.id!==i+1||!ids.includes(c.pdu)||!phases.includes(c.phase))throw new RangeError('cord')});
}
export const exceeds=(v,cap)=>v>cap+1e-9;
export function simulate(s,loss='normal'){
  check(s);
  if(!modes.includes(loss)) throw new RangeError('loss');
  const live=s.cords.filter(c=>c.pdu[0]!==loss);
  const n=live.length;
  const target=s.demand*(loss==='normal'||s.full?1:s.reduced/100);
  const each=n?target/n:0;
  const pair=catalogEntry(s)?.maker==='Supermicro'&&s.watts===6600?2:1;
  const acPerAmp=s.voltage*s.pf/1000, current=each/acPerAmp/pair, dc=each*s.efficiency*10;
  // A bound on the load of ONE equally loaded survivor. Unused legs add no capacity.
  const bounds=[],effective=activeLimits(s);
  if(n){
    bounds.push({where:'PSU · DC',scope:'psu',unit:'W',actual:dc,limit:effective.watts,per:effective.watts/(s.efficiency*10)});
    bounds.push({where:'Cord',scope:'cord',unit:'A',actual:current,limit:effective.cord,per:acPerAmp*effective.cord*pair});
  }
  function group(id,config,level){
    const members=live.filter(c=>c.pdu.startsWith(id)), count=members.length;
    const kw=each*count;
    const name=(level==='feed'?'Feed ':'PDU ')+id;
    const legs=phases.map(p=>{
      const qty=members.filter(c=>phaseFor(s,c)===p).length;
      const amps=qty*current*pair;
      if(qty)bounds.push({where:name+' · '+p,scope:id,unit:'A',actual:amps,limit:config.amps,per:config.amps*acPerAmp/qty});
      return {phase:p,qty,amps,ratio:amps/config.amps,over:exceeds(amps,config.amps)};
    });
    if(count)bounds.push({where:name,scope:id,unit:'kW',actual:kw,limit:config.kw,per:config.kw/count});
    const ratio=kw/config.kw, worst=Math.max(ratio,...legs.map(l=>l.ratio));
    const capacity=count?Math.min(config.kw,config.amps*acPerAmp*count/Math.max(...legs.map(l=>l.qty))):0;
    return {id,count,kw,legs,ratio,worst,capacity,over:exceeds(worst,1),off:id[0]===loss,limit:config.kw,ampLimit:config.amps};
  }
  const pdus=pduIDs(s).map(id=>group(id,{...s.pdus[id],kw:s.pdus[id].kw*(s.design??100)/100},'pdu'));
  const lines=feeds.map(f=>group(f,s.feeds[f],'feed'));
  const racks=Array.from({length:s.racks},(_,i)=>{
    const members=pdus.filter(g=>cabinet(s,g.id)===i+1),count=members.reduce((n,g)=>n+g.count,0),kw=count*each,limit=s.cabinets?.[i]?.kw;
    if(count&&limit)bounds.push({where:'Rack '+(i+1),scope:'rack',unit:'kW',actual:kw,limit,per:limit/count});
    return {members,kw,limit,over:!!limit&&exceeds(kw,limit)};
  });
  bounds.sort((a,b)=>a.per-b.per);
  const cap=n&&!(s.serverId==='dgx2'&&n<3)?bounds[0].per*n:0, margin=cap-target;
  const blocked=s.serverId==='dgx2'&&n<3;
  const restricted=blocked||(s.serverId==='dgx2'&&n<5)||(s.serverId==='dgx3'&&n<6);
  const violations=bounds.filter(b=>exceeds(b.actual,b.limit));
  return {loss,racks,n,pair,effective,target,each,dc,current,pdus,lines,cap,margin,violations,bounds,ratio:cap?target/cap:null,
    restricted,enough:n>0&&!blocked&&!(restricted&&(target>=s.demand||s.serverId==='dgx3'))&&!exceeds(target,cap), fullEnough:n>0&&!restricted&&!exceeds(s.demand,cap), maxServed:Math.min(target,cap),
    minKind:!n?'none':bounds[0].scope};
}
export function evaluate(s){
  const rows=modes.map(m=>simulate(s,m)), required=s.redundant?rows:[rows[0]];
  return {rows,pass:required.every(r=>r.enough),fullPass:rows.every(r=>r.fullEnough),
    minCap:Math.min(...required.map(r=>r.cap)),worst:required.reduce((a,b)=>a.cap/a.target<=b.cap/b.target?a:b)};
}
export function oemFlags(s){
  const flags=[];
  const ref=reference(s);
  const lenovo=isLenovo(s);
  if(!lenovo){
    flags.push(ref.msg);
    const r=catalogEntry(s);
    if(r&&ref.msg!==note(r))flags.push(note(r));
    if(r?.maker==='GIGABYTE'&&s.voltage===220&&r.id!=='g593sd1')flags.push(T('در هم‌پوشانی بازه‌های ولتاژ، حد پایین‌تر جریان و توان منظور شده است.','At the overlapping 220 V boundary the model uses the lower current and lower power limits.'));
  }
  if(lenovo&&s.model==='B300'){
   flags.push(T('در Lenovo SR680a V4 منابع ۳۲۰۰ وات تنها N+1 هستند. برای N+N در برق AC، هشت منبع ۳۸۰۰ واتی و ولتاژ بالاتر از ۲۴۹ تا ۲۷۷ ولت لازم است. معماری‌های این دو شاسی متفاوت‌اند.',"Lenovo SR680a V4 supports only N+1 with 3,200 W PSUs. N+N on AC requires eight 3,800 W units above 249 V through 277 V. These use a different chassis power architecture."));
   if(ref.warn)flags.push(ref.msg);
   const eff=activeLimits(s);
   if(eff.watts!==s.watts||eff.cord!==s.cord)flags.push(T('با اعمال مشخصات ورودی Lenovo V4، حد مؤثر هر منبع ',"Lenovo V4 effective limit per PSU at this voltage · ")+eff.watts+T(' وات و جریان هر ورودی حداکثر '," W and ")+eff.cord+T(' آمپر است.'," A per inlet."));
   if(!(s.watts===3200&&[200,230,240].includes(s.voltage)||s.watts===3800&&[200,230,277].includes(s.voltage)))flags.push(T('نقطهٔ کار انتخابی در جدول نمونه نیست. کاهش توان خودکار اعمال نشده است.',"This operating point is absent from the reference table. No automatic derating was applied."));
  }

  if(s.model!=='custom'&&(s.gpuW>platforms[s.model].gpuW||!(['H100','H200'].includes(s.model)?[4,8]:[8]).includes(s.units)))flags.push(T('تعداد یا توان GPU خارج از مشخصات نمونهٔ انتخابی است.',"The GPU count or GPU power is outside the selected example specification."));
  if(s.demand*s.efficiency*10<s.gpuW*s.units-1e-8)flags.push(T('توان ورودی کل برای بار همهٔ پردازنده‌ها در توان انتخابی کافی نیست. فرض توان کل را بازبینی کنید.',"Total AC input cannot supply every GPU at the chosen wattage. Recheck maximum server power."));
  if(lenovo&&s.model==='B200'&&(s.count!==8||s.watts!==3200))flags.push(T('تعداد یا توان منابع با نمونهٔ Lenovo SR680a V3 مطابقت ندارد. مشخصات شاسی و توان خروجی را از سازنده بگیرید.',"PSU count or output differs from the Lenovo SR680a V3 example. Verify the specific chassis and output rating."));
  if(lenovo&&s.model==="B200"&&s.count===8&&s.cords.some(c=>c.pdu[0]!==(c.id%2?'A':'B')))flags.push(T('آرایش با دستور نصب Lenovo متفاوت است. در مدل مرجع، شماره‌های فرد روی A و زوج روی B قرار می‌گیرند.',"The reference Lenovo wiring uses feed A for odd PSU numbers and feed B for even numbers. This assignment differs."));
  if(lenovo&&s.model==="B200"&&(s.voltage<200||s.voltage>240))flags.push(T('ولتاژ خارج از محدودهٔ اسمی ۲۰۰ تا ۲۴۰ ولت مدل مرجع است. نتایج صرفاً محاسبات فرضی‌اند.',"Voltage is outside the nominal 200–240 V range of the reference model. Results are hypothetical."));
  if(s.cord>16)flags.push(T('حد جریان انتخابی از ۱۶ آمپر کابل نمونه بالاتر است. ظرفیت واقعی ورودی، کابل و پریز را تأیید کنید.',"The chosen cord limit exceeds the 16 A example. Check the actual cord, outlet and inlet."));
  if(s.voltage*s.pf*activeLimits(s).cord*(catalogEntry(s)?.maker==='Supermicro'&&s.watts===6600?2:1)*s.efficiency/100+1e-7<activeLimits(s).watts)flags.push(T('با ولتاژ و جریان مجاز فعلی، هر ورودی به حداکثر توان نامی منبع نمی‌رسد. منحنی کاهش توان سازنده را بررسی کنید.',"At this voltage and current limit the inlet cannot deliver rated PSU output. Check the manufacturer derating curve."));
  if(s.racks>1&&s.cords.some(c=>s.per===1?c.pdu[0]==="B":c.pdu[1]==="2"))flags.push(T('کابل‌کشی بین دو رک نیازمند بررسی طول، مهار کابل، ارت، تفکیک مسیرها و امکان سرویس ایمن است.',"Check cable length, strain relief, grounding, separation and safe maintenance across racks."));
  if(lenovo&&s.model==="B200"&&s.count===6&&s.watts===6600&&s.voltage<239)flags.push(T('برای نمونهٔ Supermicro SYS-822GS-NBRT در ولتاژ کمتر از ۲۳۹ ولت مقدار ۶۶۰۰ وات را به کار نبرید. جدول ولتاژ سازنده و تعداد ورودی‌های هر منبع را بررسی کنید.',"For the Supermicro SYS-822GS-NBRT example, 6,600 W does not apply below 239 V. Check its voltage table and inlet count."));
  if(!s.full)flags.push(T('کاهش بار یک فرض است. قبل از اتکا به آن باید عملکرد و زمان واکنش Power Capping در زمان قطع مسیر تأیید شود.',"Load reduction is assumed. Verify the operation and response time of power capping during a feed loss."));
  if(!s.redundant)flags.push(T('افزونگی در معیار قبولی لحاظ نشده است. نتایج قطع A و B را جداگانه بررسی کنید.',"Only normal operation counts toward acceptance. Review each outage separately."));
  if(!splitA(s)||splitA(s)===s.count)flags.push(T('همهٔ ورودی‌ها روی یک مسیر هستند و با قطع همان مسیر، برق سرور قطع می‌شود.',"All inlets share one feed. Losing that feed removes all input power."));
  return flags;
}
