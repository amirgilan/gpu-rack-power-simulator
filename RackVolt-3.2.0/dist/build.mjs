import {catalogEntry,serverName} from './hardware.mjs';
import {T} from './locale.mjs';
import {evaluate,activeLimits} from './power.mjs';
const $=id=>document.getElementById(id),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const num=x=>+x.toFixed(3);
export function profile(s){
 const id=catalogEntry(s)?.id||'',dg=id.startsWith('dgx'),sm=id.startsWith('sm'),g=id.startsWith('g894');
 const part=({sm2:'PWS-6K61G-2R',sm3:'PWS-6K61G-2R ?',xd685:'S4R02A',g593sd1:'25EP0-203K00-L0S',g593sd0:'25EP0-23000J-D0S',v3:'4P57A88623'})[id];
 return {max:id==='dgx2'?14.3:id==='dgx3'?15:null,cfm:id==='dgx2'?1550:id==='dgx3'?1500:null,part,known:dg||sm||g,ram:id.startsWith('g894ad')?24:32,drive:dg||sm?(id==='dgx2'?'U.2':'E1.S'):'NVMe'};
}
export function initial(s){
 const p=profile(s);
 return [['GPU',p.known?8:s.units,s.gpuW],['CPU',2,350],['RAM',p.ram,14],['Storage',8,23],['SSD',2,9],['NIC',8,65],['Fan',1,900],['Other',1,650]];
}
export function calculate(s,rows,kw){
 const total=rows.reduce((a,[,q,w])=>a+q*w,0);
 const next=structuredClone(s);
 next.units=rows[0][1];next.gpuW=rows[0][2];next.rest=num(total-next.units*next.gpuW);
 next.demand=kw||Math.ceil(total*100/s.efficiency-1e-7)/1000;
 next.build=rows;next.origin={kind:kw?'catalog':'lom',reference:serverName(s)+(kw?' · OEM AC cap kW':' · DC estimate'),snapshot:[next.units,next.gpuW,next.rest,next.efficiency],layout:[s.count,s.watts,s.voltage]};
 const ev=evaluate(next);
 return {next,ev,total};
}
function outcome(s,r){
 if(!r.n||s.serverId==='dgx2'&&r.n<3)return T('توقف','Shutdown');
 if(r.restricted)return s.serverId==='dgx2'?T('کاهش توان تا ۸۰۰ وات برای هر GPU','GPU cap 800 W'):T('کمتر از حداقل ۶ منبع','Below 6 PSU minimum');
 return r.fullEnough?T('ظرفیت عددی کافی','Within calculated limits'):T('کسری ظرفیت، خطر افت عملکرد یا قطع','Shortfall, throttling or shutdown risk');
}
function report(s,ev){
 const eff=activeLimits(s);
 return '<div class="scroll"><table><thead><tr>'+[T('حالت','State'),'AC cap kW','Δ kW','W / PSU¹',T('نتیجه در بار کامل','Full load')].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+ev.rows.map(r=>'<tr>'+[r.loss==='normal'?T('عادی','Normal'):r.loss+' OFF',num(r.cap)+' kW',num(r.cap-s.demand),r.n?Math.ceil(s.demand*s.efficiency*10/r.n):'—',outcome(s,r)+(r.cap<s.demand?' · '+(r.bounds[0]?.where||'—'):'')].map(x=>'<td class="'+(r.fullEnough?'':'hot')+'">'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><small>¹ '+T('حداقل خروجی DC هر منبع فعال در بار کامل، بدون حاشیه. حد مؤثر فعلی ','Minimum DC per live PSU at full load before reserve. Current effective limit ')+eff.watts+' W. '+T('پاور قوی‌تر محدودیت مسیر، فاز یا کابل را رفع نمی‌کند.','A larger PSU cannot fix a feed, phase or cord limit.')+'</small>';
}
export const thermal=s=>Math.ceil(1000*s.demand/(1.2*1005*0.00047194745*(s.dt||15)));
const enAir=s=>'<b dir="ltr">'+(s.dt||15)+' °C · '+thermal(s)+' CFM</b>';
function meta(s){
 const p=profile(s);
 return '<div class="buildMeta" dir="ltr"><b>OEM AC · '+(p.max?p.max+' kW':'—')+'</b><span>Airflow · '+(s.cfm||p.cfm||thermal(s))+' CFM'+(s.cfm?' *':p.cfm?' OEM':' est.')+'</span><span>PSU · '+esc(s.psuPart||(catalogEntry(s)?.watts===s.watts?p.part:null)||'—')+' · '+s.count+' × '+s.watts+' W</span></div>';
}
export function buildPanel(s,ev){
 $('buildPanel').innerHTML='<div class="heading"><h2>'+T('بار کامل و قطعات','Full load & components')+'</h2><button class="btn" id="openBuild">'+T('پیکربندی و خروجی LOM','Configure & export LOM')+'</button></div>'+meta(s)+'<p>'+T('برآورد هوای رک با دفع کل گرما به هوا، در چگالی ۱٫۲ و اختلاف دمای ورودی و خروجی ','Rack airflow estimate for all-air cooling at 1.2 kg/m³ and inlet-to-exhaust ΔT ')+enAir(s)+T('؛ برای خنک‌کاری مایع یا ارتفاع، نیازمند اصلاح است.',' · Adjust for altitude or liquid cooling.')+'</p>'+report(s,ev)+
 '<p>'+T('خط تیره یعنی دادهٔ سازنده در دسترس نیست. * مقدار دستی، ؟ نیازمند تأیید.','Dash means unavailable. * Manual value. ? Verify part number.')+'</p>'+
 (s.model==='Hygon'?'<p>'+T('نمونهٔ فرضی شتاب‌دهندهٔ ۳۰۰۰ واتی است. آرایش سرور و برق تأیید نشده است.','Hypothetical 3,000 W accelerator. Server and electrical layout unverified.')+'</p>':'');
}
export function openBuild(s,apply){
 const p=profile(s),dlg=$('buildDialog');
 const base=initial(s),saved=s.build;
 const title=T('بار کامل و فهرست قطعات','Full-load configuration & LOM');
 const notes=T('توان هر قطعه فرضی و قابل ویرایش است. برای CPU، حافظه، ذخیره‌سازی، فن و برد از مشخصات قطعات واقعی استفاده کنید. نتیجه برآورد است.','Component watts are editable assumptions. Replace CPU, memory, storage, fan and board values with actual ratings. The result is an estimate.');
 dlg.innerHTML='<div class="heading"><h2>'+title+'</h2><button data-close="buildDialog" aria-label="Close">✕</button></div><b dir="ltr">'+esc(serverName(s))+'</b>'+meta(s)+'<p>'+notes+'</p><button id="fillSlots" class="btn">'+(p.known?T('پر کردن همهٔ اسلات‌ها','Fill all slots'):T('بارگذاری نمونهٔ فرضی','Load illustrative build'))+'</button> <small>'+ (p.known?p.ram+' DIMM · 8 '+p.drive+' · 2 M.2':T('تعداد اسلات‌ها تأیید نشده','Slot counts unverified'))+'</small>'+
 '<div id="bomRows" dir="ltr"></div><div class="two"><label>CFM<input id="air" type="number" min="1" max="99999" placeholder="'+(p.cfm||thermal(s))+'" value="'+(s.cfm||'')+'"></label><label>PSU P/N<input id="pn" maxlength="64" dir="ltr" placeholder="'+esc(p.part||'—')+'" value="'+esc(s.psuPart||'')+'"></label></div>'+
 '<p>'+T('مبنای محاسبه','Calculation basis')+'</p><select id="basisBuild"><option value="est">'+T('برآورد قطعات با بازده ','Components at efficiency ')+s.efficiency+'%</option><option value="current">'+T('توان فعلی','Current AC')+' · '+s.demand+' kW</option>'+(p.max?'<option value="max" selected>OEM max · '+p.max+' kW</option>':'')+'</select><div id="bomPreview"></div><div class="docLinks"><button class="btn primary" id="applyBuild">'+T('اعمال در شبیه‌ساز','Apply to simulator')+'</button><button class="btn" id="bomExport">LOM CSV</button><button class="btn" id="auditExport">'+T('گزارش قطع CSV','Outage CSV')+'</button></div>';
 const names=['GPU','CPU','DIMM',p.drive,'M.2','NIC','Fans ∑','Board + other ∑'];
 function draw(rows){
 $('bomRows').innerHTML='<b>DC</b><b>Qty</b><b>W / unit</b>'+rows.map(([,q,w],i)=>'<span>'+names[i]+'</span><input type="number" aria-label="'+names[i]+' qty" value="'+q+'" min="'+(i===0?1:0)+'" max="'+(p.known&&i<5?base[i][1]:i===0?32:1000)+'" required><input type="number" aria-label="'+names[i]+' W" value="'+w+'" min="0.01" max="'+(i?30000:3000)+'" step="any" required>').join('');
 }
 draw(saved||base);
 let candidate;
 function preview(){
 candidate=null;
 $('applyBuild').disabled=$('bomExport').disabled=$('auditExport').disabled=true;
 try{
 if(dlg.querySelector(':invalid'))throw Error();
 const inputs=[...$('bomRows').querySelectorAll('input')];
 const rows=base.map(([k],i)=>[k,+inputs[2*i].value,+inputs[2*i+1].value]);
 const mode=$('basisBuild').value,selected=mode==='max'?p.max:mode==='current'?s.demand:null;
 const {next,ev,total}=calculate(s,rows,selected);
 next.cfm=+$('air').value||null;next.psuPart=$('pn').value.trim();
 if(mode==='current')next.origin=s.origin;
 const est=num(total*0.1/s.efficiency);
 $('bomPreview').innerHTML='<p dir="ltr">'+num(total)+' W DC · '+est+' kW AC (est.) · <b>'+next.demand+' kW AC</b> · '+thermal(next)+' CFM est.</p>'+
 ((p.max&&est>p.max||selected&&est>selected)?'<p class="hot">'+T('برآورد از حد انتخابی یا سقف سازنده بیشتر است. هم‌زمانی بارها و محدودیت توان را بررسی کنید.','Estimate exceeds the selected or manufacturer limit. Verify concurrency and power caps.')+'</p>':'')+report(next,ev);
 candidate={next,ev,rows};$('applyBuild').disabled=$('bomExport').disabled=$('auditExport').disabled=false;
 }catch{$('bomPreview').textContent=T('ورودی‌ها و محدودهٔ ۰٫۱ تا ۴۰ کیلووات را بررسی کنید.','Check values and the supported 0.1–40 kW range.')}
 }
 dlg.oninput=preview;$('fillSlots').onclick=()=>{draw(base);preview()};
 $('applyBuild').onclick=()=>{if(candidate){dlg.close();apply(candidate.next)}};
 function download(name,rows){
 const url=URL.createObjectURL(new Blob(['\ufeff',rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='RackVolt-'+s.model+'-'+name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 $('bomExport').onclick=()=>{
 const {next,rows}=candidate;
 const info=[serverName(s),s.model,next.cfm||p.cfm||thermal(next),next.demand,s.efficiency,'P/N '+(next.psuPart||(catalogEntry(s)?.watts===s.watts?p.part:null)||'unverified'),$('basisBuild').value];
 download('LOM',[['type','description','quantity','unit_w','chassis','gpu','cfm','scenario_kw','efficiency_pct','psu_part','basis','cfm_source'],...rows.map(([k,q,w],i)=>[k,names[i]+' · estimate',q,w,...info,next.cfm?'manual':p.cfm?'OEM':'estimate']).filter(r=>r[2]),['PSU','Rated DC output',s.count,s.watts,...info,next.cfm?'manual':p.cfm?'OEM':'estimate']]);
 };
 $('auditExport').onclick=()=>{const {next,ev}=candidate;download('failover',[['Server','Loss','Full AC kW','Capacity kW','Margin kW','Live PSU','Required W each','Limit','Result'],...ev.rows.map(r=>[serverName(s),r.loss,next.demand,num(r.cap),num(r.cap-next.demand),r.n,r.n?Math.ceil(next.demand*s.efficiency*10/r.n):'',r.bounds[0]?.where,outcome(next,r)])])};
 preview();dlg.showModal();
}
