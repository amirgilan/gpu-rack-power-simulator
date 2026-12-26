import {T} from './locale.mjs';
import {icon} from './icons.mjs';
import {readText,demandKW,previewImport} from './import.mjs';
import {readWorkbook} from './workbook.mjs';
import {evaluate} from './power.mjs';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kw=v=>'<bdi dir="ltr">'+Number(v.toFixed(4))+' kW</bdi>';
export function sourceText(s){
 const labels={
 dgx:T('سقف سازنده','OEM maximum'),sample:T('مثال','Example'),manual:T('دستی','Manual'),catalog:T('کاتالوگ','Catalog'),planner:T('برآورد سازنده','OEM estimate'),
 import:T('ورودی فایل','Imported AC'),estimate:T('برآورد قطعات','Estimated'),lom:T('برآورد LOM','LOM estimate'),previous:T('ذخیرهٔ قبلی','Previous value')};
 const k=s.origin?.kind;
 return Object.hasOwn(labels,k)?labels[k]:labels.previous;
}
export function checkSource(s){
 if(s.origin?.snapshot&&s.origin.snapshot.join()!==[s.units,s.gpuW,s.rest,s.efficiency].join())
  return T('مقادیر قطعات یا بازده تغییر کرده‌اند. برای به‌روزرسانی حداکثر توان، برآورد را دوباره اعمال کنید.','Component inputs or efficiency changed. Reapply the estimate to update the maximum.');
 if(s.origin?.layout&&s.origin.layout.join()!==[s.count,s.watts,s.voltage].join())
  return T('ولتاژ یا منابع تغییر کرده‌اند. مقدار واردشده را برای پیکربندی جدید تأیید کنید.','Voltage or PSU ratings changed. Verify that the imported or entered maximum still applies.');
 return '';
}
export function sourceRow(s){
 const warning=checkSource(s);
 return '<div class="sourceRow"><span>'+sourceText(s)+'</span><button id="openSource" class="bare">'+icon('book')+T('کاتالوگ یا LOM','Catalog / LOM')+'</button></div>'+
 (s.origin?.reference?'<small class="refLine" dir="auto">'+esc(s.origin.reference)+'</small>':'')+
 (warning?'<small class="sourceWarning">'+esc(warning)+'</small>':'');
}
export function guide(){
 $('#maxGuide').innerHTML='<h2>'+icon('bolt')+T('چطور حداکثر مصرف سرور را پیدا کنم؟','How do I find the maximum input power?')+'</h2>'+
 T('<p>ابتدا مدل دقیق سرور و قطعات، ولتاژ ورودی، نوع خنک‌کاری، حالت افزونگی و محدودیت‌های توان را با کاتالوگ سازنده تطبیق دهید. حداکثر توان اکتیو ورودی متناوب کل سرور در بار کامل را به وات یا کیلووات وارد کنید. توان خروجی منابع، مجموع توان حرارتی پردازنده‌ها، توان ظاهری برحسب kVA و بیشترین مصرف ثبت‌شده در یک بازه، هر کدام معنای دیگری دارند.</p><p>اگر سازنده این عدد را برای پیکربندی شما منتشر نکرده است، مشخصات کامل را در ابزار برنامه‌ریزی سازنده وارد کنید و نتیجه را با برچسب «برآورد سازنده» ثبت کنید. اگر فقط فهرست قطعات دارید، از الگوی LOM استفاده کنید. توان DC همهٔ قطعات باید معلوم باشد. توان خروجی PSU از مصرف کنار گذاشته می‌شود. مقدار حاصل یک برآورد است.</p>',
 '<p>Match the exact chassis, bill of materials, voltage, cooling, power limits and redundancy mode. Look for the maximum real AC input of the entire server at full load, in W or kW. PSU output ratings describe supply capacity. GPU TDP, apparent power in kVA, a configured cap and a historical peak are different quantities.</p><p>If the catalog lacks that value, configure the exact build in the manufacturer’s planner and label the result “OEM estimate”. A component LOM needs the DC power of every significant load. PSU output is excluded. Confirm peak and transient requirements separately before installation.</p>')+
 '<div class="formula" dir="ltr">12,500 W AC = 12.5 kW AC &nbsp; · &nbsp; 8 × 3,200 W PSU ≠ 25.6 kW server demand</div>'+
 '<a dir="ltr" rel="noreferrer" target="_blank" href="https://datacentersupport.lenovo.com/us/en/solutions/lnvo-lcp">Lenovo Capacity Planner</a>'+
 '<a dir="ltr" rel="noreferrer" target="_blank" href="https://h50146.www5.hpe.com/products/software/oe/linux/mainstream/support/whitepaper/pdfs/4AA5-9121ENW.pdf#page=10">HPE Power Advisor · Max Load Input Power</a>';
}
export function openDemand(s,apply){
 const dlg=$('#importDialog');
 let items=[],choice=null,section='manual',pending=0;
 const close=T('بستن','Close');
 const field=(name,html)=>'<label class="field"><span>'+name+'</span>'+html+'</label>';
 const tab=(id,name)=>'<button data-method="'+id+'">'+name+'</button>';
 const manualOptions=[['catalog',T('حداکثر اعلامی سازنده','Catalog maximum')],['planner',T('برآورد ابزار سازنده','OEM planner estimate')],['manual',T('فرض دستی','Manual assumption')]];
 const template=(name,title)=>'<a href="./examples/'+name+'.csv" download>'+title+'</a>';
 dlg.innerHTML='<div class="heading"><h2 id="importTitle">'+icon('bolt')+T('حداکثر توان ورودی سرور','Maximum server AC input')+'</h2><button class="iconBtn" data-close="importDialog" aria-label="'+close+'">'+icon('close')+'</button></div>'+
 '<div class="viewToggle methods">'+tab('manual',T('ورود از کاتالوگ','Catalog entry'))+tab('file',T('ورود فایل یا LOM','Import file / LOM'))+'</div>'+
 '<p>'+T('توان اکتیو ورودی کل شاسی را در بار کامل و ولتاژ انتخابی وارد کنید. توان نامی PSU ظرفیت خروجی است.','Use the whole chassis AC input at full load and the selected voltage. PSU ratings measure output capacity.')+'</p>'+
 '<div id="entryPage"><div class="two">'+field(T('حداکثر توان ورودی','Maximum AC input'),'<div class="powerVal" dir="ltr"><input id="catalogValue" type="number" inputmode="decimal" step="any" required placeholder="12.5" aria-label="AC"><select id="catalogUnit" aria-label="'+T('واحد توان','Power unit')+'"><option>kW</option><option>W</option></select></div>')+
 field(T('مبنای مقدار','Basis'),'<select id="basis">'+manualOptions.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>')+'</div>'+
 field(T('مدل و مرجع (اختیاری)','Model and source (optional)'),'<input dir="auto" id="catalogRef" maxlength="180" placeholder="'+T('مدل، شمارهٔ سفارش، صفحهٔ کاتالوگ','Model, order code, catalog page')+'">')+
 '<p class="subnote">'+T('برای PDF، عدد ورودی AC را از جدول سازنده بخوانید. هر ۱۰۰۰ وات یک کیلووات است.','For a PDF, enter the AC figure from the manufacturer’s table. 1,000 W equals 1 kW.')+'</p></div>'+
 '<div id="filePage" hidden><div class="examples">'+T('الگوی CSV','CSV templates')+' · '+template('catalog',T('کاتالوگ','Catalog'))+template('lom','LOM')+template('psu',T('فقط PSU','PSUs only'))+'</div>'+
 '<label class="filePick" for="sourceFile">'+icon('layers')+'<strong id="fileCaption">'+T('انتخاب فایل','Choose a file')+'</strong><span dir="ltr">CSV · TSV · JSON · XLSX · 2 MB</span><input type="file" id="sourceFile" accept=".csv,.tsv,.txt,.xlsx,.json"></label>'+
 '<details class="pasting"><summary>'+T('چسباندن جدول یا JSON','Paste a table or JSON')+icon('down')+'</summary><textarea id="pasteData" dir="ltr" aria-label="CSV / TSV / JSON" placeholder="model,max_ac_w,psu_count,psu_w&#10;Example,12500,8,3200"></textarea><button class="btn block" id="parsePasted">'+T('بررسی داده‌ها','Review data')+'</button></details>'+
 '<p class="subnote">'+T('برای Excel از یک برگهٔ بدون فرمول استفاده کنید. فقط ستون‌های الگو خوانده می‌شوند. در LOM، توان هر قطعه را به وات DC وارد کنید.','Use one values-only Excel sheet. Follow the template headers. For a component LOM, enter DC watts per unit.')+'</p>'+
 '<div id="rowSelection" hidden>'+field(T('ردیف سرور','Choose a server'),'<select id="catalogRow" dir="ltr"></select>')+'</div>'+
 '<label class="approval" id="psuOption" hidden><input id="usePSU" type="checkbox" checked>'+T('اعمال تعداد و توان PSU','Apply PSU count and rating')+'</label></div>'+
 '<div id="importPreview" aria-live="polite"></div>'+
 '<label class="approval" hidden id="confirmParts"><input type="checkbox" id="allParts">'+T('فهرست همهٔ بارهای مهم DC را پوشش می‌دهد. این عدد فقط برآورد است.','I included all significant DC loads and understand this is an estimate.')+'</label>'+
 '<div class="dialogEnd"><small>'+icon('lock')+T('پردازش فقط در مرورگر','Processed only in this browser')+'</small><button class="btn primary" id="useInput" disabled>'+T('اعمال در شبیه‌ساز','Apply to simulator')+'</button></div>';
 const error=e=>{choice=null;$('#useInput').disabled=true;$('#importPreview').innerHTML='<div class="bad">'+esc(e.message)+'</div>'};
 const metric=(t,v)=>'<div><span>'+t+'</span><b>'+v+'</b></div>';
 function preview(){
  choice=null;$('#useInput').disabled=true;$('#importPreview').innerHTML='';
  $('#psuOption').hidden=true;$('#confirmParts').hidden=true;
  try{
   let item;
   if(section==='manual'){
    if(!$('#catalogValue').value)return;
    item={kind:$('#basis').value,kw:demandKW($('#catalogValue').value,$('#catalogUnit').value),reference:$('#catalogRef').value.trim()};
   }else{
    item=items[+$('#catalogRow').value];if(!item)return;
    $('#psuOption').hidden=!item.psu||item.kind==='psu';
    $('#confirmParts').hidden=item.kind!=='lom';
   }
   const use=section==='file'&&($('#usePSU').checked||item.kind==='psu');
   const {next,rewired}=previewImport(s,item,use);
   const ev=evaluate(next);
   const pct=x=>Number(x.toFixed(2));
   let html=metric(item.kind==='psu'?T('بار بدون تغییر','Unchanged maximum'):sourceText(next),kw(s.demand)+' → '+kw(next.demand));
   if(item.reference)html+=metric(T('مرجع','Source'),'<bdi>'+esc(item.reference)+'</bdi>');
   if(item.kind==='lom')html+=metric(T('جمع بار مستقیم و بازده','DC total and efficiency'),'<bdi dir="ltr">'+pct(item.gpuCount*item.gpuW+item.other)+' W / '+s.efficiency+'%</bdi>');
   if(item.psu)html+=metric(T('توان خروجی منابع در فایل','File PSU ratings'),'<bdi dir="ltr">'+item.psu.count+' × '+item.psu.watts+' W</bdi> '+(use?'':T('بدون اعمال','(ignored)')));
   html+=metric(T('کمترین ظرفیت در قطع','Min. outage capacity'),kw(Math.min(ev.rows[1].cap,ev.rows[2].cap)));
   if(rewired)html+='<p>'+T('تعداد PSU تغییر می‌کند. انتساب کابل‌ها و فازها بازسازی می‌شود.','PSU count changes. Cable and phase assignments will be rebuilt.')+'</p>';
   if(item.kind==='psu')html+='<p>'+T('فایل فقط ظرفیت منابع را تعیین می‌کند. حداکثر توان سرور را جداگانه وارد کنید.','The file only sets PSU capacity. Enter server maximum AC demand separately.')+'</p>';
   if(!ev.fullPass)html+='<p class="hot">'+T('ظرفیت برای بار کامل در همهٔ حالت‌ها کافی نیست.','Full load exceeds capacity in at least one state.')+'</p>';
   $('#importPreview').innerHTML='<div class="previewData">'+html+'</div>';
   choice=next;$('#useInput').disabled=item.kind==='lom'&&!$('#allParts').checked;
  }catch(e){error(e)}
 }
 function clearFile(){
  pending++;items=[];choice=null;$('#rowSelection').hidden=true;$('#allParts').checked=false;$('#usePSU').checked=true;preview();
 }
 function parsed(rows){
  items=rows;
  $('#catalogRow').replaceChildren(...rows.map((row,i)=>new Option((i+1)+' · '+(row.reference||row.model||row.kind)+(row.kw?' · '+row.kw+' kW':''),String(i))));
  $('#rowSelection').hidden=rows.length<2;preview();
 }
 function switchTo(id){
  section=id;$('#entryPage').hidden=id!=='manual';$('#filePage').hidden=id!=='file';
  for(const b of dlg.querySelectorAll('[data-method]')){b.classList.toggle('active',b.dataset.method===id);b.setAttribute('aria-pressed',String(b.dataset.method===id))}
  preview();
 }
 for(const b of dlg.querySelectorAll('[data-method]'))b.onclick=()=>switchTo(b.dataset.method);
 $('#entryPage').oninput=preview;
 $('#catalogRow').onchange=preview;
 $('#allParts').onchange=preview;$('#usePSU').onchange=preview;
 $('#pasteData').oninput=clearFile;
 $('#parsePasted').onclick=()=>{
  clearFile();$('#fileCaption').textContent=T('انتخاب فایل','Choose a file');$('#sourceFile').value='';
  try{parsed(readText($('#pasteData').value))}catch(e){error(e)}
 };
 $('#sourceFile').onchange=async e=>{
  clearFile();$('#pasteData').value='';const f=e.target.files[0];if(!f)return;
  $('#fileCaption').textContent=f.name;
  const version=pending;
  try{
   if(f.size>2*1024*1024)throw new Error(T('حداکثر حجم ۲ مگابایت است.','File exceeds 2 MB.'));
   const rows=/\.xlsx$/i.test(f.name)?await readWorkbook(await f.arrayBuffer()):readText(await f.text());
   if(version===pending&&dlg.open)parsed(rows);
  }catch(ex){if(version===pending&&dlg.open)error(ex)}
 };
 $('#useInput').onclick=()=>{
   preview();if(!choice||$('#useInput').disabled)return;
   dlg.close();apply(choice);
 };
 dlg.onclose=()=>{pending++;dlg.replaceChildren()};
 switchTo(section);dlg.showModal();$('#catalogValue').focus();
}
