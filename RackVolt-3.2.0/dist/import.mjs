import {T} from './locale.mjs';
import {platforms,rewire,check} from './power.mjs';

function fail(fa,en){throw new Error(T(fa,en))}
function invalid(){fail('ساختار فایل معتبر نیست. از الگوی نمونه استفاده کنید.','Invalid file structure. Start from a sample template.')}
const exists=v=>v!==undefined&&v!==null&&String(v).trim()!=='';
const normalizeDigits=v=>String(v).trim().replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace('٫','.');
function number(v,key,min,max,whole=false){
 const value=normalizeDigits(v);
 if(!/^\d+(?:\.\d+)?$/.test(value)||!Number.isFinite(+value)||+value<min||+value>max||(whole&&!Number.isInteger(+value)))
   fail('مقدار نامعتبر برای '+key+'، بازهٔ مجاز '+min+' تا '+max+(whole?'، فقط عدد صحیح':''),'Invalid '+key+'. Enter '+min+' to '+max+(whole?' as a whole number.':'.'));
 return +value;
}
export function demandKW(value,unit){
 if(!['W','kW'].includes(unit))invalid();
 return unit==='W'?number(value,'W',100,40000)/1000:number(value,'kW',.1,40);
}
function keyOf(k){
 const key=String(k).trim().toLowerCase().replace(/[()\[\]]/g,'').replace(/[.\s/-]+/g,'_');
 const aliases={qty:'quantity',count:'quantity',component:'type',component_type:'type',category:'type',watts_each:'unit_w',unit_power_w:'unit_w',w_per_unit:'unit_w',server_model:'model',gpu_model:'platform',max_input_power_w:'max_ac_w',max_ac_input_w:'max_ac_w',max_load_input_power_w:'max_ac_w',max_ac_input_kw:'max_ac_kw',maximum_ac_input_w:'max_ac_w',psu_watts:'psu_w',input_voltage_v:'voltage_v','تعداد':'quantity','نوع':'type','شرح':'description','مدل':'model','توان_واحد_وات':'unit_w'};
 return Object.hasOwn(aliases,key)?aliases[key]:key;
}
function normalize(obj){
 if(typeof obj!=='object'||!obj||Array.isArray(obj)||Object.keys(obj).length>48)invalid();
 const row=Object.create(null);
 for(const [k,v] of Object.entries(obj)){
   const key=keyOf(k);
   if(!key||Object.hasOwn(row,key)||!['number','string'].includes(typeof v)||String(v).length>500)invalid();
   row[key]=String(v).trim();
 }
 return row;
}
export function toRows(matrix){
 const rows=matrix.filter(row=>row.some(exists));
 if(rows.length<2||rows.length>501)invalid();
 const heads=rows.shift().map(keyOf);
 if(new Set(heads).size!==heads.length||heads.some(k=>!k)||heads.length>48)invalid();
 return rows.map(row=>{
  if(row.slice(heads.length).some(exists))invalid();
  return normalize(Object.fromEntries(heads.map((k,i)=>[k,row[i]??''])));
 });
}
function delimited(text){
 const header=text.split(/\r?\n/,1)[0],sep=header.includes('\t')?'\t':header.includes(';')?';':',';
 let quoted=false,closed=false,field='',row=[],matrix=[];
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){
   if(c==='"'){if(text[i+1]==='"'){i++;field+='"'}else{quoted=false;closed=true}}
   else field+=c;
  }else if(c===sep||c==='\n'||c==='\r'){
   row.push(field.trim());closed=false;field='';
   if(row.length>48)invalid();
   if(c!==sep){
    matrix.push(row);row=[];
    if(matrix.length>510)invalid();
    if(c==='\r'&&text[i+1]==='\n')i++;
   }
  }else if(c==='"'){if(field.trim()||closed)invalid();quoted=true}
  else if(!closed)field+=c;
  else if(!/\s/.test(c))invalid();
 }
 if(quoted)invalid();
 row.push(field.trim());matrix.push(row);
 return toRows(matrix);
}
export function readText(input){
 const text=input.replace(/^\uFEFF/,'').trim();
 if(!text||text.length>1000000)invalid();
 let rows;
 if(/^[\[{]/.test(text)){
   let obj;try{obj=JSON.parse(text)}catch{invalid()}
   rows=(Array.isArray(obj)?obj:[obj]).map(normalize);
 }else rows=delimited(text);
 return parseRows(rows);
}
function validatePSU(q,w){
 return {count:number(q,'psu_count',2,12,true),watts:number(w,'psu_w',500,8000)};
}
export function parseRows(rows){
 if(!rows.length||rows.length>500)invalid();
 const catalog=rows.some(row=>exists(row.max_ac_kw)||exists(row.max_ac_w)||exists(row.psu_count)||exists(row.psu_w));
 if(catalog)return rows.map(row=>{
   if(exists(row.type)||exists(row.unit_w)||exists(row.quantity))fail('ردیف‌های کاتالوگ و قطعه را در یک فایل ترکیب نکنید.','Use separate files for catalog entries and component rows.');
   const hasKW=exists(row.max_ac_kw),hasW=exists(row.max_ac_w);
   const psu=exists(row.psu_count)||exists(row.psu_w)?validatePSU(row.psu_count,row.psu_w):null;
   if((hasKW&&hasW)||(!hasKW&&!hasW&&!psu))fail('برای هر ردیف فقط یک مقدار max_ac_w یا max_ac_kw تعیین کنید.','Supply exactly one max_ac_w or max_ac_kw per server, or a PSU-only entry.');
   const model=String(row.platform||'').toUpperCase().replace(/^HGX[ _-]*/,'');
   if(model&&!Object.hasOwn(platforms,model)&&model!=='CUSTOM')fail('پلتفرم ناشناخته است. از custom برای مدل‌های دیگر استفاده کنید.','Unknown platform. Use custom for other models.');
   return {kind:hasW||hasKW?'import':'psu',kw:hasW?demandKW(row.max_ac_w,'W'):hasKW?demandKW(row.max_ac_kw,'kW'):null,psu,
     reference:[row.model,row.source].filter(Boolean).join(' · ').slice(0,180),
     model:model==='CUSTOM'?'custom':model,voltage:exists(row.voltage_v)?number(row.voltage_v,'voltage_v',100,300):null};
 });
 const types=new Set(['gpu','cpu','ram','memory','dimm','fan','fans','nic','network','ssd','storage','drive','board','switch','other','dc','psu']);
 let gpuCount=0,gpuW=0,other=0,psu=null;
 const parts=[];
 for(const [i,row] of rows.entries()){
  const type=String(row.type||'').trim().toLowerCase();
  if(!types.has(type))fail('نوع قطعه در ردیف '+(i+2)+' مشخص نیست. الگوی LOM را ببینید.','Unrecognized component type on row '+(i+2)+'. Use the LOM template.');
  const qty=number(row.quantity,'quantity',1,1000,true);
  const w=number(row.unit_w,'unit_w',.01,30000);
  if(type==='psu'){
    if(psu&&psu.watts!==w)fail('توان منابع تغذیه یکسان نیست.','Mixed PSU ratings are unsupported.');
    psu={count:(psu?.count||0)+qty,watts:w};
  }else if(type==='gpu'){
    if(gpuW&&gpuW!==w)fail('برای هر سرور، توان یکسان برای GPUها وارد کنید.','Use a single per-GPU rating for this server.');
    gpuCount+=qty;gpuW=w;
  }else other+=qty*w;
  parts.push({type,qty,w});
 }
 if(psu)psu=validatePSU(psu.count,psu.watts);
 if(other||gpuCount){
  if(!other||!gpuCount)fail('برای برآورد، بار GPU و سایر قطعات DC را وارد کنید. توان PSU جزو مصرف نیست.','A DC estimate requires GPUs and other DC loads. PSU capacity is excluded.');
  number(gpuCount,'GPU count',1,32,true);number(gpuW,'GPU W',1,3000);number(other,'other DC W',.01,30000);
 }
 if(!psu&&!gpuCount)invalid();
 return [{kind:gpuCount?'lom':'psu',gpuCount,gpuW,other,psu,parts}];
}
export function previewImport(s,item,applyPsu=true){
 if(item.model&&item.model!==s.model)fail('پلتفرم فایل با مدل انتخابی متفاوت است. ابتدا مدل '+item.model+' را انتخاب کنید.','Platform mismatch. Select '+item.model+' in the simulator first.');
 if(item.voltage&&item.voltage!==s.voltage)fail('ولتاژ ردیف با مدار یکسان نیست. ابتدا مقدار '+item.voltage+' V را بررسی کنید.','Voltage mismatch. Review the '+item.voltage+' V catalog condition first.');
 const next=structuredClone(s);
 if(item.kind==='lom'){
   next.units=item.gpuCount;next.gpuW=item.gpuW;next.rest=item.other;
   next.demand=Math.ceil((item.gpuCount*item.gpuW+item.other)*100/s.efficiency-1e-8)/1000;
   if(next.demand<.1||next.demand>40)fail('برآورد خارج از بازهٔ ۰٫۱ تا ۴۰ کیلووات است.','Estimated demand is outside the 0.1–40 kW range.');
 }else if(item.kind!=='psu')next.demand=demandKW(item.kw,'kW');
 const rewired=!!(applyPsu&&item.psu&&item.psu.count!==s.count);
 if(applyPsu&&item.psu){
   next.count=item.psu.count;next.watts=item.psu.watts;
   if(rewired)rewire(next,Math.ceil(next.count/2));
 }
 const source={kind:item.kind,reference:String(item.reference||'').slice(0,180),voltage:item.voltage||null};
 if(item.kind!=='psu'){
   next.origin=source;
   if(item.kind==='lom')source.snapshot=[next.units,next.gpuW,next.rest,next.efficiency];
   source.layout=[next.count,next.watts,next.voltage];
 }
 if(applyPsu&&item.psu)next.psuSource=source.reference||'LOM';
 next.kind='custom';check(next);
 return {next,rewired};
}
