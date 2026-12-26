import {buildPanel,openBuild,thermal,profile} from './build.mjs';
import {serverPicker,manuals,sourceLinks} from './manuals.mjs';
import {serverName,version} from './hardware.mjs';
import {applyServer} from './power.mjs';
import {openDemand,sourceText,sourceRow,checkSource,guide} from './demand.mjs';
import { T, setupLocale, lang } from './locale.mjs';
import {cabinet,platforms,estimate,gpuName,usePlatform,reference,feeds,modes,limits,preset,applyLayout,pduIDs,phases,phaseFor,splitA,rewire,assignPhases,evaluate,oemFlags,exceeds} from './power.mjs';
import {icon} from './icons.mjs';
import {diagram,compactDiagram} from './diagram.mjs';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const val=(v,d=2)=>Number(v.toFixed(d)).toString();
const fixed=(v,d=2)=>{const t=v.toFixed(d);return Math.abs(Number(t))===0?(v===0?'0.0':(v>0?'<0.01':'−<0.01')):t.replace(/(\.\d)0$/,'$1').replace('-','−')};
const pct=r=>r===null?'—':r>1+1e-9&&r<1.0005?'>100%':r>0&&r<.0005?'<0.1%':val(r*100,1)+'%';
const en=t=>'<bdi dir="ltr">'+t+'</bdi>';
const kw=x=>en(fixed(x)+' kW');
const esc=t=>String(t).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const stateName=m=>m==='normal'?T('حالت عادی',"Normal"):T('قطع مسیر ',"Loss of feed ")+m;
const label=(t,type)=>'<span class="badge '+type+'">'+t+'</span>';
const meter=(x,c)=>'<span class="bar" dir="ltr"><span style="width:'+Math.min(100,x*100)+'%;background:'+(exceeds(x,1)?'var(--red)':c)+'"></span></span>';
const limitText=b=>b?en(b.where):T('بدون ورودی',"No input");
const sideTag=id=>'<span class="side '+id[0]+'" dir="ltr">'+id+'</span>';
const rack=cabinet;
const toggleLanguage=setupLocale();
$('#siteBadge').hidden=!location.hostname.endsWith('.chatgpt.site');
let s=preset('rack10'), mode='normal', data=evaluate(s), view='pdu',page='sim',timeout;
const key='rackvolt-v1';
let saved=[];
try {saved=JSON.parse(localStorage.getItem(key)||'[]').filter(item=>{try{return typeof item.name==='string'&&modes.includes(item.mode)&&!!evaluate(item.s)}catch{return false}})}catch{}
$$('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
function toast(t){$('#toast').innerHTML=t;$('#toast').hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>$('#toast').hidden=true,4000)}
function opt(options,v){return options.map(item=>{const [k,t]=Array.isArray(item)?item:[item,item];return '<option value="'+k+'" '+(String(k)===String(v)?'selected':'')+'>'+t+'</option>'}).join('')}
function get(path){const arr=path.split('.');return [arr.slice(0,-1).reduce((o,k)=>o[k],s),arr.at(-1)]}
function inp(path,name,unit='',step='any'){
  const [o,k]=get(path),[lo,hi]=limits[k];
  return '<span class="entry" dir="ltr"><input type="number" inputmode="decimal" aria-label="'+name+'" data-num="'+path+'" value="'+o[k]+'" min="'+lo+'" max="'+hi+'" step="'+step+'" required>'+(unit?'<span>'+unit+'</span>':'')+'</span>';
}
const select=(id,name,options,v,dir='ltr')=>'<select data-select="'+id+'" aria-label="'+name+'" dir="'+dir+'">'+opt(options,v)+'</select>';
const field=(name,control,tip='')=>'<label class="field"><span>'+name+(tip?info(tip):'')+'</span>'+control+'</label>';
const info=t=>'<span class="hint" tabindex="0" role="note" aria-label="'+t+'">'+icon('info')+'<span class="bubble">'+t+'</span></span>';
const toggle=(k,name,caption)=>'<label class="toggle"><span>'+name+'<small>'+caption+'</small></span><input type="checkbox" role="switch" '+(s[k]?'checked':'')+' data-toggle="'+k+'"></label>';
function group(id,title,symbol,content,subtitle=''){
  return '<details id="'+id+'"><summary>'+icon(symbol)+'<span>'+title+'</span><small>'+subtitle+'</small>'+icon('down')+'</summary><div class="groupBody">'+content+'</div></details>';
}
function settings(initial=false){
 const opened=initial?(s.model==='custom'?['gpu','sources']:['sources']):$$('#fields details[open]').map(el=>el.id);
 const ids=pduIDs(s);
 const gpuFields=(s.model==='custom'?T('<label class="field">نام مدل<input type="text" dir="auto" maxlength="40" id="gpuName" value="',"<label class=\"field\">Model name<input type=\"text\" dir=\"auto\" maxlength=\"40\" id=\"gpuName\" value=\"")+esc(s.gpuName)+'" placeholder="GPU model"></label>':'')+
 '<div class="two">'+field(T('تعداد GPU',"GPU count"),inp('units',T('تعداد GPU',"GPU count"),'','1'))+field(T('توان هر GPU',"W per GPU"),inp('gpuW',T('توان هر GPU',"W per GPU"),'W'))+'</div>'+
 field(T('سایر قطعات · DC',"Other loads · DC"),inp('rest',T('توان سایر قطعات',"Other DC load"),'W'),T('بار پردازنده‌های مرکزی، حافظه، فن‌ها، شبکه و سایر قطعات',"Include processors, memory, fans, networking, storage and other DC loads."))+
 T('<div id="estimateValue"></div><button class="btn block" id="applyEstimate">اعمال برآورد روی بار سرور</button><p class="note">مقدار برآورد شامل تلفات تبدیل است. فقط با زدن دکمه، جایگزین بار فعلی می‌شود.</p>',"<div id=\"estimateValue\"></div><button class=\"btn block\" id=\"applyEstimate\">Use this estimate</button><p class=\"note\">Includes conversion losses. Applying copies the value once. Reapply after editing the assumptions.</p>");
 const numberOpts=Array.from({length:11},(_,i)=>i+2);
 const splits=Array.from({length:s.count+1},(_,i)=>[s.count-i,'A  '+(s.count-i)+'   /   B  '+i]);
 s.dt??=15;s.design??=100;
 s.cabinets??=Array.from({length:4},(_,i)=>({kw:150,sku:'Rack 0'+(i+1)}));
 while(s.cabinets.length<4)s.cabinets.push({kw:10,sku:''});
 const nums=Array.from({length:s.racks},(_,i)=>i+1);
 const sku=(path,v)=>'<input class="sku" dir="auto" maxlength="48" data-sku="'+path+'" value="'+esc(v||'')+'">';
 const cabinetFields=nums.map(n=>'<div class="two">'+field('Rack '+n+' · ID / Model',sku('cabinets.'+(n-1)+'.sku',s.cabinets[n-1].sku))+field(T('سقف کل رک','Rack limit'),inp('cabinets.'+(n-1)+'.kw','Rack '+n,'kW'))+'</div>').join('');
 const pduFields=ids.map(id=>'<div class="miniConfig"><div class="row">'+sideTag(''+id)+select('pdus.'+id+'.rack','Rack · '+id,nums.map(n=>[n,'Rack '+n]),rack(s,id))+select('pdus.'+id+'.phase',T('نوع فاز ',"Phase type · ")+id,[['3','3Φ · L-N'],...phases.map(p=>[p,'1Φ · '+p])],s.pdus[id].phase)+'</div>'+field('PDU '+id+' · Model / SKU',sku('pdus.'+id+'.sku',s.pdus[id].sku))+'<div class="two">'+field(T('ظرفیت',"Capacity"),inp('pdus.'+id+'.kw',T('ظرفیت PDU ',"PDU capacity · ")+id,'kW'))+field(T('حد هر فاز',"Per phase"),inp('pdus.'+id+'.amps',T('جریان فاز PDU ',"Phase limit · PDU ")+id,'A'))+'</div></div>').join('');
 const mapping=s.cords.map((c,i)=>'<div class="mapLine">'+en('PSU '+c.id)+select('cords.'+i+'.pdu',T('اتصال PSU ',"Connection · PSU ")+c.id,ids.map(id=>[id,'PDU '+id]),c.pdu)+(s.pdus[c.pdu].phase==='3'?select('cords.'+i+'.phase',T('فاز PSU ',"Phase · PSU ")+c.id,phases,c.phase):en(phaseFor(s,c)))+'</div>').join('');
 const lineFields=feeds.map(f=>'<div class="miniConfig">'+sideTag(f+' · Feed')+'<div class="two">'+field(T('ظرفیت مسیر',"Feed rating"),inp('feeds.'+f+'.kw',T('توان Feed ',"Feed rating · ")+f,'kW'))+field(T('حد هر فاز',"Per phase"),inp('feeds.'+f+'.amps',T('جریان فاز Feed ',"Phase limit · Feed ")+f,'A'))+'</div></div>').join('');
 $('#fields').innerHTML='<section class="base">'+serverPicker(s)+T('<div class="demand"><label for="range">حداکثر توان ورودی ',"<div class=\"demand\"><label for=\"range\">Max server AC ")+info(T('توان اکتیو ورودی کل سرور در بار کامل، شامل تلفات منبع تغذیه.',"Whole-server real power at full load, including conversion losses. Edit this value directly in kW."))+'</label>'+inp('demand',T('حداکثر توان ورودی',"Maximum server AC power"),'kW')+'</div>'+
 T('<input type="range" id="range" dir="ltr" aria-label="تغییر توان سرور" min="0.1" max="40" step="0.1" value="',"<input type=\"range\" id=\"range\" dir=\"ltr\" aria-label=\"Set maximum AC demand\" min=\"0.1\" max=\"40\" step=\"0.1\" value=\"")+s.demand+'"><div class="scale" dir="ltr"><span>0.1 kW</span><span>40 kW</span></div>'+
 '<div id="sourceRow"></div>'+
 '<div class="two">'+field(T('ولتاژ ورودی',"Input voltage"),inp('voltage',T('ولتاژ ورودی',"Input voltage"),'V'),T('ولتاژ مؤثر فاز به نول در ورودی هر منبع',"RMS voltage from line to neutral at each input."))+field(T('ضریب توان PF','Power factor'),inp('pf',T('ضریب توان PF',"Power factor")))+'</div>'+
 toggle('full',T('حفظ بار کامل پس از قطع',"Full load on failover"),'Full Load on Failover')+
 (s.full?'':field(T('حداقل بار پس از قطع',"Target after an outage"),inp('reduced',T('حداقل درصد بار',"Minimum load percentage"),'%'))+T('<p class="note">کاهش بار به تأیید عملی نیاز دارد.</p>',"<p class=\"note\">Verify power capping and its response time before relying on a reduced target.</p>"))+'</section>'+
 group('gpu',T('برآورد توان',"Power estimate"),'bolt',gpuFields,'<span id="gpuStats"></span>')+
 group('sources',T('منابع تغذیه',"Power supplies"),'server','<div class="two">'+field(T('تعداد PSU','PSU count'),select('count',T('تعداد PSU',"PSU count"),numberOpts,s.count))+field(T('توان هر منبع',"Per PSU"),inp('watts',T('توان خروجی هر PSU',"Rated DC output per PSU"),'W'),T('حد توان خروجی DC در ولتاژ انتخابی',"DC output limit at the selected voltage."))+'</div>'+
 T('<div class="inlineField"><label>توزیع ورودی‌ها</label>',"<div class=\"inlineField\"><label>Feed split</label>")+select('split',T('توزیع ورودی‌های A و B',"A/B input allocation"),splits,splitA(s))+'</div>'+
 '<button class="textLink" data-docs="current">'+icon('info')+T('مرجع · ','Reference · ')+en(esc(serverName(s)))+'</button>','PSU')+
 group('pdus',T('رک و واحدهای توزیع',"Racks and PDUs"),'layers','<div class="two">'+field(T('تعداد رک',"Racks"),select('racks',T('تعداد رک',"Racks"),[1,2,3,4],s.racks))+field(en('PDU')+T(' در هر مسیر',"s per feed"),select('per',T('تعداد PDU در هر مسیر',"PDUs per feed"),[1,2],s.per))+T('</div><p class="note">حدود مجاز پیوسته را وارد کنید. تغییر تعداد واحدها، تقسیم کابل‌ها را بازسازی می‌کند.</p>',"</div><p class=\"note\">Enter usable continuous limits. Changing the PDU count resets cable assignments.</p>")+field(T('هدف طراحی توان هر PDU','PDU kW design target'),inp('design','PDU target','%'))+field('Air ΔT',inp('dt','Air ΔT','°C'))+T('<p class="note">سقف رک مجموع A و B است. ۱۵۰ مقدار پیش‌فرض غیرفعال برای طرح‌های قبلی است. مدل صرفاً برچسب است. حدود را از کاتالوگ وارد کنید.</p>','<p class="note">Rack limit covers A+B. Legacy default 150 is nonbinding. Model is a label. Enter verified limits.</p>')+cabinetFields+pduFields,ids.length+' PDU')+
 group('cords',T('اتصال کابل‌ها و فازها',"Cables and phases"),'network',T('<p class="note">هر ورودی را به یک واحد و فاز وصل کنید. برای واحد تک‌فاز، فاز را در تنظیمات رک تغییر دهید.</p><div dir="ltr">',"<p class=\"note\">Assign each cord to one PDU and phase. For a single-phase unit, select its phase in the rack settings.</p><div dir=\"ltr\">")+mapping+T('</div><button class="btn block" id="balance">توزیع مجدد فازها</button>',"</div><button class=\"btn block\" id=\"balance\">Redistribute phases</button>"),'L1–L3')+
 group('feeds',T('مسیرها و افزونگی',"Feeds and redundancy"),'shield',toggle('redundant',T('الزام افزونگی دو مسیر',"Require redundant feeds"),'A/B Redundancy')+T('<p class="note">حد واقعی هر مسیر بالادست را وارد کنید. با خاموش کردن افزونگی فقط حالت عادی در معیار قبولی لحاظ می‌شود.</p>',"<p class=\"note\">Enter the actual upstream limits. Turn redundancy off to base the overall result on normal operation alone.</p>")+lineFields,'A/B')+
 group('advanced',T('تنظیمات الکتریکی',"Electrical settings"),'bolt','<div class="two">'+field(T('بازده PSU','Efficiency'),inp('efficiency',T('بازده منبع تغذیه',"PSU efficiency"),'%'))+field(T('حد هر ورودی',"Cord limit"),inp('cord',T('حد جریان هر کابل و ورودی',"Maximum current per cord and inlet"),'A'))+T('</div><p class="note">کمترین جریان مجاز پیوسته بین کابل، پریز و ورودی منبع را لحاظ کنید.</p>',"</div><p class=\"note\">Use the lowest continuous rating of the inlet, cord and outlet.</p>"),'AC/DC');
 opened.forEach(id=>$('#'+id).open=true);
 $('#preset').value=s.kind;$('#platform').value=s.model;$('#platform').classList.toggle('customGPU',s.model==='custom');
 updateRange();
}
function updateRange(){
 const el=$('#range');el.value=s.demand;
 el.style.setProperty('--slider',(el.value-.1)/39.9*100+'%');
}
function validate(){
 const bad=$$('#fields input[type=number]').filter(el=>!el.validity.valid);
 $('#invalid').hidden=!bad.length;
 $('#results').classList.toggle('invalid',!!bad.length);
 $('#save').disabled=$('#export').disabled=$('#platform').disabled=!!bad.length;
 $('#applyEstimate').disabled=!!bad.length||estimate(s)>40||estimate(s)<.1;
 for(const el of $$('#fields input[type=number]')){
   const invalid=!el.validity.valid;
   el.setAttribute('aria-invalid',String(invalid));
   const old=el.closest('.entry').nextElementSibling;
   if(old?.classList.contains('bounds'))old.remove();
   if(invalid)el.closest('.entry').insertAdjacentHTML('afterend',T('<small class="bounds">از ',"<small class=\"bounds\">Range ")+el.min+T(' تا '," to ")+el.max+'</small>');
 }
 if(bad.length)$('#invalid').innerHTML=icon('alert')+T('برای محاسبه، مقدار «',"Enter a value for “")+bad[0].getAttribute('aria-label')+T('» را بین ',"” between ")+bad[0].min+T(' و '," and ")+bad[0].max+T(' وارد کنید.',".");
 return !bad.length;
}
function changed(rebuild=false){
 s.kind='custom';$('#preset').value='custom';
 if(rebuild)settings();
 refresh();
}
$('#fields').addEventListener('input',e=>{
 const el=e.target;
 if(el.dataset.sku){const [o,k]=get(el.dataset.sku);o[k]=el.value;changed();return}
 if(el.id==='gpuName'){s.gpuName=el.value;refresh();return}
 if(el.id==='range'||(el.dataset.num==='demand'&&el.validity.valid))s.origin={kind:'manual',layout:[s.count,s.watts,s.voltage]};
 if(el.dataset.num==='watts'&&el.validity.valid)delete s.psuSource;
 if(el.id==='range'){
   s.demand=+el.value;
   $('[data-num=demand]').value=s.demand;
 }else if(el.dataset.num){
   if(el.validity.valid){const [o,k]=get(el.dataset.num);o[k]=+el.value}
 }else return;
 if(!validate())return;
 updateRange();changed();
});
$('#fields').addEventListener('change',e=>{
 const el=e.target,k=el.dataset.select,t=el.dataset.toggle;
 if(!k&&!t)return;
 if(!validate()){settings();validate();refresh();toast(T('آخرین مقادیر معتبر حفظ شدند.',"Last valid values restored."));return}
 if(k==='chassis'){
  const oldCount=s.count;
  applyServer(s,el.value);
  toast(s.origin?.kind==='dgx'?'DGX · OEM max · '+s.demand+' kW':oldCount!==s.count?T('اتصالات و فازها بازسازی شدند. توان ورودی تغییر نکرد.','Cable and phase assignments rebuilt. AC demand unchanged.'):T('توان ورودی حفظ شد. آرایش کابل‌ها را بررسی کنید.','AC demand preserved. Review cable assignments.'));
 }
 else if(t)s[t]=el.checked;
 else if(k==='count'){delete s.psuSource;s.count=+el.value;rewire(s,Math.ceil(s.count/2))}
 else if(k==='split')rewire(s,+el.value);
 else if(k==='per'){s.per=+el.value;rewire(s,splitA(s))}
 else if(k==='racks'){s.racks=+el.value;for(const p of Object.values(s.pdus))if(+p.rack>s.racks)delete p.rack}
 else {const [o,prop]=get(k);o[prop]=el.value}
 changed(true);
 const focus=t?'[data-toggle="'+t+'"]':'[data-select="'+k+'"]';$(focus)?.focus({preventScroll:true});
});
function loadConfig(config,loss='normal'){
 s=structuredClone(config);mode=loss;view='pdu';settings(true);validate();refresh();
}
$('#platform').onchange=e=>{
 usePlatform(s,e.target.value);

 settings();validate();refresh();
 if(s.model==='custom'){
  $('#settings').classList.add('show');mobileConfig();
  $('#gpu').open=true;$('#gpuName').focus();
 }else toast(T('بار نمونهٔ ',"Sample demand for ")+en(platforms[s.model].name)+T(' اعمال شد. تنظیمات برق حفظ شدند.'," applied. Electrical settings retained."));
};
$('#preset').onchange=e=>{
 if(e.target.value==='rack10'){loadConfig(preset('rack10'));$('#pdus').open=true;return}
 loadConfig(applyLayout(s,e.target.value),mode);
};
$('#reset').onclick=()=>{loadConfig(preset('rack10'));toast(T('تنظیمات اولیه بازیابی شد.',"Defaults restored."))};
function kpis(r){
 const item=(ico,title,v,u,cls,help,bar='')=>'<div class="metric '+cls+'"><div class="mLabel">'+icon(ico)+title+info(help)+'</div><div class="mValue" dir="ltr">'+v+' <small>'+u+'</small>'+bar+'</div></div>';
 $('#kpis').innerHTML=item('bolt',T('بار مورد نیاز',"Required load"),fixed(r.target),'kW','purple',T('توان ورودی AC لازم برای هدف این حالت',"AC power needed to meet the target in this state."))+
 item('layers',T('ظرفیت مؤثر',"Usable capacity"),fixed(r.cap),'kW','blue',T('سقف بار با رعایت همهٔ حدود و تقسیم مساوی بین منابع فعال',"Highest AC load under all constraints, assuming equal sharing."))+
 item('battery',r.enough?T('ظرفیت آزاد',"Headroom"):T('کسری توان',"Shortfall"),fixed(Math.abs(r.margin)),'kW',r.enough?'green':'red',T('اختلاف ظرفیت مؤثر و بار مورد نیاز در این حالت',"Difference between capacity and required load in the current state."))+
 item('gauge',T('درصد استفاده',"Utilization"),r.ratio===null?'—':pct(r.ratio).slice(0,-1),r.ratio===null?'':'%',r.enough?'purple':'red',T('نسبت بار مورد نیاز به ظرفیت مؤثر',"Required load as a percentage of usable capacity."),r.ratio===null?'':meter(r.ratio,'var(--accent)'));
}
function statusBar(r){
 const invalidLoss=data.rows.filter(x=>!x.enough&&x.loss!=='normal');
 let kind=r.enough?'good':'bad';
 let title=r.enough?T('بار مورد نیاز تأمین می‌شود',"The requested load fits"):r.n?T('اضافه‌بار در ',"Overload · ")+stateName(mode):T('هیچ ورودی فعالی باقی نمانده است',"No powered inputs remain");
 let detail='';
 if(!r.enough){
   detail=T('کسری ',"Shortfall ")+kw(-r.margin)+(r.n?T(' · محدودکننده '," · Limiting element ")+limitText(r.bounds[0]):'');
 }else if(!data.pass){
   kind='warn';detail=T('کمبود ظرفیت در ',"Insufficient capacity during ")+data.rows.filter(x=>!x.enough).map(x=>stateName(x.loss)).join(T(' و '," and "));
 }else if(!s.redundant){
   kind='warn';detail=T('افزونگی الزامی نیست',"Redundancy is optional")+(invalidLoss.length?' · '+invalidLoss.map(x=>stateName(x.loss)).join(T(' و '," and "))+T(' ناموفق است'," fails"):'');
 }else if(!s.full){
   detail=T('هدف پس از قطع ',"Outage target ")+en(s.reduced+'%')+(data.fullPass?T(' · ظرفیت بار کامل هم موجود است'," · Full load also fits"):T(' · بار کامل قابل تأمین نیست'," · Full load exceeds capacity"));kind='warn';
 }else{
   title=T('بار کامل در هر دو حالت قطع تأمین می‌شود',"Either feed can carry full load");
   detail=T('کمترین ظرفیت پس از قطع ',"Minimum outage capacity ")+kw(Math.min(data.rows[1].cap,data.rows[2].cap));
 }
 if(r.enough&&r.ratio>=.9999999){kind='warn';title=T('بار هدف در مرز ظرفیت است',"The target reaches the limit");detail=T('هیچ ظرفیت آزادی در این حالت باقی نمی‌ماند.',"No remaining capacity in this state.")}
 const ref=reference(s);
 if(ref.warn){
   if(kind==='good')kind='warn';
   detail+=' · '+ref.msg;
 }
 if(ref.warn&&r.enough&&data.pass)title=T('ظرفیت عددی برای هدف کافی است',"Calculated capacity meets the target");
 if(r.effective.watts!==s.watts||r.effective.cord!==s.cord)detail+=T(' · حد مؤثر هر منبع '," · Effective PSU limit ")+en(r.effective.watts+' W / '+r.effective.cord+' A');
 if(checkSource(s)){if(kind==='good')kind='warn';detail+=' · '+checkSource(s)}
 if(r.restricted){kind='bad';title=T('محدودیت منابع فعال DGX','DGX live PSU constraint');detail=r.n<3?T('توقف یا فقط BMC','Shutdown or BMC only'):s.serverId==='dgx2'?T('سقف هر GPU برابر ۸۰۰ وات است.','800 W limit per GPU.'):T('کمتر از شش منبع فعال، کار مداوم تأیید نشده است.','Fewer than six PSUs. Continuous operation unverified.')}
 if(!r.n)detail=T('ظرفیت صفر است. ',"Zero capacity. ")+detail;
 const issues=r.violations.map(b=>'<li>'+en(b.where)+'<span>'+en(fixed(b.actual)+' '+b.unit+' / '+b.limit+' '+b.unit)+'</span></li>').join('');
 $('#summary').innerHTML='<div class="summary '+kind+'">'+icon(kind==='good'?'check':'alert')+'<div><strong>'+title+'</strong><span>'+detail+T('</span></div><button class="bare" data-jump="failure">تحلیل افزونگی</button></div>',"</span></div><button class=\"bare\" data-jump=\"failure\">Check redundancy</button></div>")+
 (issues?T('<div class="overloads"><strong>عبور از حد مجاز</strong> · مقدار لازم / حد مجاز<ul>',"<div class=\"overloads\"><strong>Overloads</strong> · Required / limit<ul>")+issues+'</ul></div>':'');
}
function refresh(){
 data=evaluate(s);
 const r=data.rows.find(x=>x.loss===mode);
 const estimated=estimate(s);
 $('#sourceRow').innerHTML=sourceRow(s);
 $('#exampleTag').hidden=s.origin?.kind!=='sample';
 $('#gpuStats').textContent=s.units+' × '+s.gpuW+' W';
 $('#estimateValue').innerHTML=T('<span>برآورد کل AC</span>',"<span>Estimated AC</span>")+kw(estimated)+(estimated>40||estimated<.1?T('<small>خارج از بازهٔ ۰٫۱ تا ۴۰ کیلووات</small>',"<small>Outside the supported 0.1–40 kW range</small>"):'');
 $('#applyEstimate').disabled=estimated>40||estimated<.1;
 document.title=gpuName(s)+' | RackVolt';
 kpis(r);
 $$('[data-mode]').forEach(btn=>{const active=btn.dataset.mode===mode;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',active)});
 $('#diagram').innerHTML=diagram(s,r)+compactDiagram(s,r);
 $('#live').innerHTML='<i class="dot '+(!r.enough?'error':'')+'"></i>'+(r.pair===2?'2 × C20 / PSU · ':'')+en(r.n+' / '+s.count)+T(' منبع تغذیه فعال'," PSUs powered");
 $('#badLegend').hidden=!r.violations.length;
 $('#rackView').innerHTML='<div class="heading"><h2>'+T('بار درخواستی رک‌ها','Requested rack loads')+'</h2><button class="btn" id="rackEdit">'+T('ویرایش رک و PDU','Edit racks & PDUs')+'</button></div>'+table(['Rack / PDU','A · kW','B · kW','Σ / kW',T('آزاد','Free')],r.racks.map((g,i)=>[en('R'+(i+1)+' · '+esc(s.cabinets[i].sku||'')),...feeds.map(f=>g.members.filter(m=>m.id[0]===f).map(m=>en(m.id+' · '+fixed(m.kw)+' / '+m.limit)+'<small>'+esc(s.pdus[m.id].sku||'')+'</small>').join('<br>')||'—'),en(fixed(g.kw)+' / '+g.limit),'<span class="'+(g.over?'hot':'')+'">'+kw(g.limit-g.kw)+'</span>']),'rackTable')+
 '<p dir="ltr">'+r.lines.map(g=>'Feed '+g.id+' · '+fixed(g.kw)+' / '+g.limit+' kW · '+pct(g.ratio)).join('　')+'</p><p>'+T('بار فرضی در هدف انتخابی، پیش از محدودیت شاسی. در هر مسیر، استقلال مدارها و ظرفیت بالادست را تأیید کنید.','Requested load before chassis limits. Verify circuit independence and upstream capacity.')+'</p>';
 $('#rackEdit').onclick=()=>{$('#settings').classList.add('show');mobileConfig();$('#pdus').open=true;$('#pdus').scrollIntoView({block:'start'})};
 statusBar(r);details(r);buildPanel(s,data);
 const flags=[checkSource(s),...oemFlags(s)].filter(Boolean);
 $('#kpis .metric:last-child').classList.toggle('longRatio',r.ratio>=10);
 $('#review').innerHTML='<details class="panel review" '+($('#review details')?.open||flags.length>1?'open':'')+'><summary>'+icon('alert')+T('<span>نیازمند تأیید مهندسی پیش از نصب</span>',"<span>Engineering review required before installation</span>")+icon('down')+'</summary><div><ul>'+flags.map(t=>'<li>'+t+'</li>').join('')+
 T('<li>توان واقعی شاسی، تقسیم بار منابع، افت توان، حفاظت، ظرفیت مجاز پیوسته و استقلال مسیرها را با مهندس برق و سازنده تأیید کنید.</li></ul><button class="bare" data-page="docs">مشخصات و حدود مدل</button></div></details>',"<li>Confirm full server demand, load sharing, derating, protection, continuous capacity and feed independence with the manufacturer and an electrical engineer.</li></ul><button class=\"bare\" data-page=\"docs\">Specifications and limitations</button></div></details>");
}
function table(head,rows,cls=''){
 return '<div class="scroll"><table class="'+cls+'"><thead><tr>'+head.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const rowStatus=g=>g.off?label(T('قطع',"Offline"),'neutral'):g.over?label(T('اضافه‌بار',"Overload"),'bad'):!g.count?label(T('بدون بار',"Idle"),'neutral'):g.worst>=.9999999?label(T('مرزی',"At limit"),'warn'):label(T('عادی',"Normal"),'good');
function pduTable(s,r){
 return table([T('واحد توزیع',"PDU"),T('محل',"Location"),T('بار / ظرفیت',"Load / capacity"),T('استفاده از توان',"Power use"),T('وضعیت',"Status")],r.pdus.map(g=>[
 '<span class="pduName '+g.id[0]+'" dir="ltr">PDU '+g.id+'</span>',en('Rack 0'+rack(s,g.id)),en(fixed(g.kw)+' / '+g.limit+' kW'),
 '<div class="usage" dir="ltr">'+meter(g.ratio,g.off?'#9aa5b4':g.id[0]==='A'?'var(--a)':'var(--b)')+'<b>'+pct(g.ratio)+'</b></div>',rowStatus(g)]),'pdutable')
}
function lineTable(r){
 return table([T('مسیر',"Feed"),T('بار / سقف توان',"Load / rating"),T('استفاده از توان',"Power use"),T('آزاد با حد فاز',"Phase-limited margin"),T('وضعیت',"Status")],r.lines.map(g=>[
   '<span class="pduName '+g.id+'" dir="ltr">Feed '+g.id+'</span>',en(fixed(g.kw)+' / '+g.limit+' kW'),
   '<div class="usage" dir="ltr">'+meter(g.ratio,g.id==='A'?'var(--a)':'var(--b)')+'<b>'+pct(g.ratio)+'</b></div>',
   g.off||!g.count?'—':'<span class="'+(g.over?'hot':'')+'">'+kw(g.capacity-g.kw)+'</span>',rowStatus(g)]));
}
function phaseTable(r){
 return table([T('مسیر یا واحد',"Feed or PDU"),'L1 (A)','L2 (A)','L3 (A)',T('حد هر فاز',"Per phase"),T('وضعیت',"Status")],[...r.lines,...r.pdus].map(g=>[
 en((g.id.length===1?'Feed ':'PDU ')+g.id),...g.legs.map(l=>'<span class="'+(l.over?'hot':'')+'">'+en(fixed(l.amps))+'</span>'),en(g.ampLimit+' A'),rowStatus(g)]));
}
function psuTable(s,r){
 return table([T('منبع',"PSU"),T('اتصال',"PDU"),T('فاز',"Phase"),T('توان AC',"AC input"),T('جریان کابل',"Cord current"),T('خروجی DC',"DC output"),T('وضعیت',"Status")],s.cords.map(c=>{
   const off=c.pdu[0]===r.loss,bad=exceeds(r.current,r.effective.cord)||exceeds(r.dc,r.effective.watts);
   return [en('PSU '+c.id),sideTag(c.pdu),phaseFor(s,c),kw(off?0:r.each),en(fixed(off?0:r.current)+' A'),en(val(off?0:r.dc,1)+' W'),off?label(T('قطع',"Offline"),'neutral'):bad?label(T('اضافه‌بار',"Overload"),'bad'):label(T('فعال',"Active"),'good')];
 }));
}
function failureTable(data,interactive=true){
 return table([T('سناریو',"Scenario"),T('هدف',"Target"),T('ظرفیت مؤثر',"Usable capacity"),T('آزاد / کسری',"Margin"),T('استفاده',"Utilization"),T('بار کامل',"Full load")],data.rows.map(r=>[
 interactive?'<button class="bare" data-switch="'+r.loss+'">'+stateName(r.loss)+'</button>':stateName(r.loss),kw(r.target),kw(r.cap),
 '<span class="'+(!r.enough?'hot':'')+'">'+kw(r.margin)+'</span>',en(pct(r.ratio)),r.fullEnough?label(T('کافی',"Sufficient"),'good'):label(T('ناکافی',"Insufficient"),'bad')]))
}
function details(r){
 $$('[data-view]').forEach(btn=>{btn.classList.toggle('active',btn.dataset.view===view);btn.setAttribute('aria-pressed',btn.dataset.view===view)});
 const desc={pdu:T('ستون درصد بر اساس توان واحد است. وضعیت، حد جریان فازها را هم در نظر می‌گیرد.',"The bar shows utilization against the kW rating. Status also accounts for per-phase limits."),phase:T('جریان هر فاز از مجموع جریان کابل‌های متصل به همان فاز محاسبه می‌شود.',"Each phase current is the sum of currents on cords assigned to that phase."),psu:T('حد هر ورودی ',"Each cord is limited to ")+en(r.effective.cord+' A')+T(' و حداکثر خروجی هر منبع '," and each PSU to ")+en(r.effective.watts+' W')+T(' است.',"."),failure:T('محدودکنندهٔ حالت جاری ',"Current constraint · ")+limitText(r.bounds[0])+T(' است. ',". ")+(s.redundant?T('هر سه حالت',"All three states"):T('فقط حالت عادی',"Normal conditions alone"))+T(' در معیار قبولی بررسی می‌شود.'," determine the overall result.")};
 const html=view==='pdu'?pduTable(s,r):view==='phase'?phaseTable(r):view==='psu'?psuTable(s,r):failureTable(data)+T('<h3 class="subhead">مسیرهای بالادست در ',"<h3 class=\"subhead\">Upstream feeds · ")+stateName(mode)+'</h3>'+lineTable(r);
 $('#dataView').innerHTML=html+'<div class="dataFoot">'+icon('info')+'<span>'+desc[view]+'</span></div>';
}
function current(){return data.rows.find(r=>r.loss===mode)}
function navigate(p){
 if($('#results').classList.contains('invalid')&&p==='compare'){toast(T('ابتدا ورودی نامعتبر را اصلاح کنید.',"Correct invalid settings first."));return}
 if($('#board').classList.contains('large'))expand();
 page=p;
 ['sim','compare','docs'].forEach(id=>$('#'+id).hidden=p!==id);
 $$('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===p);b.setAttribute('aria-current',b.dataset.page===p?'page':'false')});
 if(p==='compare')compare();
 if(p==='docs')manuals(s,'all');
 const url=new URL(location.href);
 if(p==='docs')url.searchParams.set('view','manuals');else url.searchParams.delete('view');
 history.replaceState(null,'',url);
 window.scrollTo({top:0,behavior:'instant'});
}
function countSaved(){
 $('#saveCount').hidden=!saved.length;$('#saveCount').textContent=saved.length;
}
function persist(){
 countSaved();
 try{localStorage.setItem(key,JSON.stringify(saved));return true}catch{toast(T('ذخیره در مرورگر ممکن نیست. تغییرات فقط تا بستن صفحه می‌مانند.',"Browser storage is unavailable. Changes will last until the page closes."));return false}
}
function compare(){
 const all=[{name:T('پیکربندی جاری',"Current configuration"),s,mode},...saved];
 $('#compare').innerHTML=T('<div class="pageHead"><h1>مقایسه سناریوها</h1><button class="btn" data-page="sim">بازگشت به شبیه‌ساز</button></div><section class="panel comparePanel"><div class="heading"><h2>',"<div class=\"pageHead\"><h1>Compare scenarios</h1><button class=\"btn\" data-page=\"sim\">Back to simulator</button></div><section class=\"panel comparePanel\"><div class=\"heading\"><h2>")+icon('columns')+T('نتیجه در هر سه حالت</h2></div>',"Results in all three states</h2></div>")+
 table([T('پیکربندی',"Configuration"),T('توان کامل',"Max AC"),T('ورودی‌ها',"Inputs"),T('ظرفیت عادی',"Normal"),T('ظرفیت با قطع A',"A offline"),T('ظرفیت با قطع B',"B offline"),T('معیار قطع',"Outage target"),T('نتیجهٔ عددی',"Capacity"),''],all.map(({s:cfg,name,mode:m},i)=>{
 const ev=evaluate(cfg);
 return ['<strong>'+esc(name)+'</strong><small>'+en(esc(gpuName(cfg)))+' · '+en(esc(serverName(cfg)))+' · '+cfg.racks+T(' رک · '," rack(s) · ")+en((cfg.per*2)+' PDU · '+cfg.voltage+' V')+'</small>',kw(cfg.demand)+'<small>'+sourceText(cfg)+'</small>',en('A '+splitA(cfg)+' / B '+(cfg.count-splitA(cfg))),...ev.rows.map(x=>'<span class="'+(!x.enough?'hot':'')+'">'+kw(x.cap)+'</span>'),
 cfg.redundant?en((cfg.full?100:cfg.reduced)+'%'):T('غیرفعال',"Optional"),ev.pass?(reference(cfg).warn?label(T('کافی · بررسی سازنده',"Sufficient · Check OEM"),'warn'):label(T('کافی',"Sufficient"),'good')):label(T('ناکافی',"Insufficient"),'bad'),
 i?'<div class="row"><button class="bare" data-load="'+(i-1)+T('">بارگذاری</button><button class="iconBtn" aria-label="حذف سناریو" data-delete="',"\">Load</button><button class=\"iconBtn\" aria-label=\"Delete scenario\" data-delete=\"")+(i-1)+'">'+icon('trash')+'</button></div>':T('<button class="bare" data-page="sim">ویرایش</button>',"<button class=\"bare\" data-page=\"sim\">Edit</button>")];
 }))+'<div class="dataFoot">'+icon('info')+(saved.length?T('نتیجه بر اساس هدف هر سناریو است. برای بررسی فازها و هشدارهای مهندسی، سناریو را بارگذاری کنید.',"Each result uses its own target. Load a scenario to review phase limits and engineering warnings."):T('ابتدا از بخش شبیه‌ساز یک سناریو ذخیره کنید. سپس تنظیمات را تغییر دهید تا دو طرح را مقایسه کنید.',"Save a scenario in the simulator, then change the settings to compare designs."))+'</div></section>';
}
function expand(){
 const open=$('#board').classList.toggle('large');
 document.body.classList.toggle('zoomed',open);$('#expand').innerHTML=icon(open?'close':'expand');
 $('#expand').title=open?T('بستن نمای بزرگ',"Close diagram"):T('بزرگ‌نمایی نقشه',"Expand diagram");$('#expand').setAttribute('aria-label',$('#expand').title);
 $('#expand').focus({preventScroll:true});
}
$('#expand').onclick=expand;
document.addEventListener('keydown',e=>{
 if(!$('#board').classList.contains('large'))return;
 if(e.key==='Escape')expand();
 if(e.key==='Tab'){
   if(!e.shiftKey&&document.activeElement===$('#expand')){e.preventDefault();$('[data-mode]').focus()}
   else if(e.shiftKey&&document.activeElement===$('[data-mode]')){e.preventDefault();$('#expand').focus()}
 }
});
function changeMode(m){mode=m;refresh();}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,[data-panel]');
 if(!b)return;
 const a=b.dataset;
 if(b.id==='openBuild'&&validate())openBuild(s,next=>{s=next;changed(true);validate()});
 if(a.page)navigate(a.page);
 if(a.docs){navigate('docs');manuals(s,'current')}
 if(a.hardware){
   if(!validate()){navigate('sim');return}
   const switched=s.model!==a.gpu,old=s.count;
   if(switched)usePlatform(s,a.gpu);
   applyServer(s,a.hardware);s.kind='custom';
   settings(true);validate();refresh();navigate('sim');
   toast((s.origin?.kind==='dgx'?'DGX · OEM max · '+s.demand+' kW ':switched?T('بار نمونه اعمال شد. ','Sample demand applied. '):T('توان ورودی حفظ شد. ','AC demand preserved. '))+
    (old!==s.count?T('تخصیص فاز و کابل بازسازی شد.','Cable and phase assignments rebuilt.'):T('اتصالات را بررسی کنید.','Review cable assignments.')));
 }

 if(a.mode)changeMode(a.mode);
 if(a.switch){changeMode(a.switch);$('#kpis').scrollIntoView({block:'start'})}
 if(a.view||a.jump){
   view=a.view||a.jump;details(current());
   if(a.jump)$('.detailCard').scrollIntoView({block:'nearest'});
 }
 if(b.id==='openSource'&&validate())openDemand(s,next=>{
   s=next;settings();validate();refresh();toast(T('مقادیر بررسی‌شده اعمال شدند.','Reviewed values applied.'));
 });
 if(b.id==='applyEstimate'){
   if(!validate()||estimate(s)>40||estimate(s)<.1)return;
   s.demand=Math.ceil((estimate(s)-1e-10)*1000)/1000;
   s.origin={kind:'estimate',layout:[s.count,s.watts,s.voltage],snapshot:[s.units,s.gpuW,s.rest,s.efficiency]};
   $('[data-num=demand]').value=s.demand;updateRange();changed();
   toast(T('بار ورودی به ',"AC demand changed to ")+kw(s.demand)+T(' تغییر کرد.',"."));
 }
 if(b.id==='balance'){
   if(!validate())return;
   assignPhases(s);changed(true);
 }
 if(a.close)$('#'+a.close).close();
 if(a.panel){
   if($('#board').classList.contains('large'))expand();
   $('#settings').classList.add('show');mobileConfig();const panel=$('#'+a.panel);panel.open=true;panel.scrollIntoView({block:'nearest'});panel.querySelector('summary').focus({preventScroll:true});
 }
 if(a.load!==undefined){const item=saved[+a.load];loadConfig(item.s,item.mode);navigate('sim')}
 if(a.delete!==undefined){
   const i=+a.delete;
   if(b.dataset.sure!=='yes'){b.dataset.sure='yes';b.innerHTML=T('حذف؟',"Delete?");b.classList.add('hot');return}
   saved.splice(i,1);persist();compare();
 }
});
let dark=false;
function setTheme(){
 document.documentElement.classList.toggle('dark',dark);
 $('#theme').innerHTML=icon(dark?'sun':'moon');$('#theme').title=dark?T('حالت روشن',"Light mode"):T('حالت تیره',"Dark mode");$('#theme').setAttribute('aria-label',$('#theme').title);
}
$('#theme').onclick=()=>{dark=!dark;setTheme()};
$('#save').onclick=()=>{
 $('#scenarioName').value=T('سناریو ',"Scenario ")+(saved.length+1);$('#saveDialog').showModal();$('#scenarioName').select();
};
$('#saveForm').onsubmit=e=>{
 e.preventDefault();const name=$('#scenarioName').value.trim();if(!name){$('#scenarioName').focus();return}
 saved.push({name,s:structuredClone(s),mode});$('#saveDialog').close();
 if(persist())toast(T('سناریو ذخیره شد. <button class="bare" data-page="compare">مشاهدهٔ مقایسه</button>',"Scenario saved. <button class=\"bare\" data-page=\"compare\">Compare</button>"));
};
$('#export').onclick=()=>$('#reportDialog').showModal();
function report(){
 const r=current();
 const provenance='<p>'+T('مبنای حداکثر توان','Maximum AC basis')+' · '+sourceText(s)+' '+esc(s.origin?.reference||'')+' '+esc(checkSource(s))+(s.psuSource?' · PSU · '+esc(s.psuSource):'')+'</p>';
 $('#report').innerHTML='<p dir="ltr">PDU target '+s.design+'% · ΔT '+s.dt+' °C · '+thermal(s)+' CFM est. · OEM CFM '+(profile(s).cfm||'—')+'</p>'+$('#rackView .scroll').outerHTML+'<p dir="ltr">RackVolt v'+version+' · '+esc(serverName(s))+'</p>'+provenance+T('<h1>RackVolt · گزارش شبیه‌سازی برق ',"<h1>RackVolt · Power report for ")+en(esc(gpuName(s)))+'</h1><p>'+en(s.units+' × '+s.gpuW+' W GPU + '+s.rest+' W DC')+T(' · برآورد اختیاری '," · Optional estimate ")+kw(estimate(s))+T('</p><p>یک سرور نمونه · ',"</p><p>One server · ")+stateName(mode)+' · '+s.racks+T(' رک · '," rack(s) · ")+en(s.count+' × '+s.watts+' W, '+s.voltage+' V, PF '+s.pf+', η '+s.efficiency+'%, '+s.cord+' A/cord')+'</p>'+
 T('<p>بار کامل ',"<p>Full load ")+kw(s.demand)+T(' · هدف پس از قطع '," · Outage target ")+en((s.full?100:s.reduced)+'%')+' · '+(s.redundant?T('الزام افزونگی',"Redundancy required"):T('فقط ارزیابی عادی',"Normal only"))+T(' · نتیجهٔ عددی '," · Capacity ")+(data.pass?T('کافی',"Sufficient"):T('ناکافی',"Insufficient"))+'</p>'+failureTable(data,false)+
 T('<h2>حدود بالادست و توزیع</h2>',"<h2>Upstream and distribution limits</h2>")+table([T('تجهیز',"Device"),T('رک',"Rack"),T('ظرفیت',"Capacity"),T('حد هر فاز',"Per phase"),T('فاز',"Phase")],[...feeds,...pduIDs(s)].map(id=>{const g=id.length===1?s.feeds[id]:s.pdus[id];return [id,id.length===1?'—':rack(s,id),kw(g.kw),en(g.amps+' A'),g.phase==='3'||!g.phase?'3Φ':g.phase]}))+
 T('<h2>اتصالات و بار در ',"<h2>Connections and load · ")+stateName(mode)+'</h2>'+psuTable(s,r)+data.rows.map(x=>'<section><h2>'+stateName(x.loss)+T(' · محدودکننده '," · Limiting element ")+limitText(x.bounds[0])+'</h2>'+lineTable(x)+pduTable(s,x)+phaseTable(x)+'<p>'+x.violations.map(b=>en(b.where+' '+val(b.actual)+' / '+b.limit+' '+b.unit)).join(' · ')+'</p></section>').join('')+
 T('<h2>نیازمند تأیید مهندسی</h2><p>',"<h2>Engineering review required</h2><p>")+oemFlags(s).join(' ')+T(' این گزارش مجوز نصب نیست. فرض مدل، تقسیم مساوی بار و انتقال بی‌درنگ است. توان ورودی کل، ولتاژ، ضریب توان، بازده، جریان مجاز، فازبندی و ظرفیت‌های مسیرها نمونه‌اند. شاسی و اتصالات، حفاظت و بالادست باید پیش از اجرا بررسی شوند.</p>'," This is a planning calculation. It assumes equal sharing and instant transfer. Validate the exact chassis, protection, wiring and upstream equipment before installation.</p>")+sourceLinks(s).map(([name,url])=>'<div dir="ltr">'+esc(name)+' · '+esc(url)+'</div>').join('');
}
$('#print').onclick=()=>{$('#reportDialog').close();window.print()};
window.addEventListener('beforeprint',report);
$('#csv').onclick=()=>{
 const rows=[['RackVolt v'+version+' - planning model - engineering review required'],['Chassis',serverName(s)],...sourceLinks(s),[],
 ['AC basis','Reference','Source warning','PSU source'],
 [sourceText(s),'Ref: '+(s.origin?.reference||''),checkSource(s),'Ref: '+(s.psuSource||'')],[],
 ['Platform','GPU model','Count','W per GPU','Other DC W','Estimated AC kW','Effective DC W per PSU','Effective cord A','Platform review'],
 [s.model,'GPU: '+gpuName(s),s.units,s.gpuW,s.rest,estimate(s),current().effective.watts,current().effective.cord,reference(s).msg],[],['Demand AC kW','Voltage L-N','PF','Efficiency %','PSU count','PSU DC W','Cord limit A','A/B required','Outage goal %','Racks'],[s.demand,s.voltage,s.pf,s.efficiency,s.count,s.watts,s.cord,s.redundant,s.full?100:s.reduced,s.racks],[],
 ['Loss','Target kW','Usable kW','Margin kW','Utilization %','Live PSUs','Goal met','Full load met','Limiting element','Violations']];
 data.rows.forEach(x=>rows.push([x.loss,x.target,x.cap,x.margin,x.ratio===null?'N/A':x.ratio*100,x.n,x.enough,x.fullEnough,x.bounds[0]?.where||'No source',x.violations.map(b=>b.where).join(' | ')]));
 rows.push([],['Loss','Equipment','Rack','Phase system','AC kW','kW limit','L1 A','L2 A','L3 A','Phase limit A','Overload']);
 for(const x of data.rows)for(const g of [...x.lines,...x.pdus])rows.push([x.loss,g.id,g.id.length===1?'':rack(s,g.id),s.pdus[g.id]?.phase||'3',g.kw,g.limit,...g.legs.map(l=>l.amps),g.ampLimit,g.over]);
 rows.push([],['PDU target %','Air delta C','Rack CFM estimate','OEM CFM'],[s.design,s.dt,thermal(s),profile(s).cfm||'Unknown'],[],['Loss','Rack','Model','Demand kW','Rack limit kW','Overload','PDUs']);
 for(const x of data.rows)x.racks.forEach((g,i)=>rows.push([x.loss,i+1,'Model: '+s.cabinets[i].sku,g.kw,g.limit,g.over,g.members.map(m=>m.id+' '+(s.pdus[m.id].sku||'')).join(' / ')]));
 rows.push([],['Loss','PSU','PDU','Phase','AC kW','DC W','Cord A','Cords per PSU']);
 for(const x of data.rows)for(const c of s.cords){const on=c.pdu[0]!==x.loss;rows.push([x.loss,c.id,c.pdu,phaseFor(s,c),on?x.each:0,on?x.dc:0,on?x.current:0,x.pair])}
 const content=rows.map(row=>row.map(v=>'"'+(typeof v==='number'?val(v,6):String(v).replace(/"/g,'""'))+'"').join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='RackVolt-'+s.model+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);$('#reportDialog').close();
};
$('#locale').onclick=()=>{
 const valid=validate();
 const draft=$$('#fields input[aria-invalid=true]').map(el=>[el.dataset.num,el.value]);
 toggleLanguage();guide();setTheme();settings();refresh();
 if(!valid)for(const [k,v] of draft)$('[data-num="'+k+'"]').value=v;
 validate();
 $('#toast').hidden=true;
 if(page==='compare')compare();
 if(page==='docs')manuals(s);
 loginLabel();
};
guide();setTheme();countSaved();settings(true);refresh();
const mobile=window.matchMedia('(max-width: 665px)');
const settingsLabel=$('.settingsTitle h2');
function mobileConfig(){
 const open=$('#settings').classList.contains('show');
 if(mobile.matches){
  settingsLabel.setAttribute('tabindex','0');settingsLabel.setAttribute('role','button');settingsLabel.setAttribute('aria-expanded',String(open));
 }else ['tabindex','role','aria-expanded'].forEach(a=>settingsLabel.removeAttribute(a));
}
settingsLabel.onclick=()=>{if(mobile.matches){$('#settings').classList.toggle('show');mobileConfig()}};
settingsLabel.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();settingsLabel.click()}};
mobile.addEventListener('change',mobileConfig);mobileConfig();

function loginLabel(){
 const e=$('#logoutButton');if(e){e.textContent=T('خروج','Sign out');e.form.action='/logout?lang='+lang}
}
loginLabel();
if(new URL(location.href).searchParams.get('view')==='manuals')navigate('docs');
