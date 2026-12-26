import {T} from './locale.mjs';
import {icon} from './icons.mjs';
import {servers,accelerators,note,catalogEntry,canApply,serverName} from './hardware.mjs';

const $=q=>document.querySelector(q);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
const option=(key,text,selected)=>'<option value="'+esc(key)+'" '+(key===selected?'selected':'')+'>'+esc(text)+'</option>';
const rowName=r=>r.maker+' '+r.name;
const docLabel=()=>T('دفترچه و PDF','Manuals & PDFs');
export function serverPicker(s){
 const curr=catalogEntry(s);
 if(s.model==='Hygon')return '<div class="chassis"><button class="bare" data-docs="all">Sugon scaleX · '+docLabel()+'</button><small>'+T('فقط نمونهٔ فرضی و بدون تأیید مدل شاسی','Hypothetical example. Chassis unverified.')+'</small></div>';
 const choices=servers.filter(r=>r.gpus.includes(s.model)&&canApply(r,s.model));
 return '<div class="chassis"><div><label for="chassis">'+T('مدل سرور','Server model')+'</label><button class="bare" data-docs="current">'+icon('book')+docLabel()+'</button></div>'+
 (choices.length?'<select id="chassis" data-select="chassis" dir="ltr">'+option('other',T('سفارشی','Custom'),curr?'':'other')+choices.map(r=>option(r.id,rowName(r),curr?.id)).join('')+'</select>':'')+
 (choices.length?'<small>'+T('انتخاب شاسی، مشخصات PSU را اعمال می‌کند. برای DGX در حالت نمونه سقف سازنده اعمال می‌شود.','Selecting a chassis sets the PSUs. DGX loads its maximum for sample inputs.')+'</small>':'')+'</div>';
}
export function sourceLinks(s){
 const r=catalogEntry(s),gpu=accelerators.find(a=>a.name===s.model);
 return [...(r?[[serverName(s)+' PDF',r.pdf],[serverName(s)+' Manual',r.manual],...(r.web?[[serverName(s)+' Specifications',r.web]]:[])]:[]),
 ...(gpu?[[s.model+' · '+gpu.desc+' PDF',gpu.pdf],['NVIDIA HGX',gpu.web],['NVIDIA MIG User Guide',gpu.manual]]:[])];
}
export function validDocument(v){
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname&&!/[\u0000-\u001f]/.test(v)&&v.length<2049}catch{return false}
}
const storeName='rackvolt-user-docs-1';
const filter={gpu:'',maker:'',q:''};
const list=()=>{
 try{return JSON.parse(localStorage.getItem(storeName)||'[]').filter(x=>x&&typeof x.title==='string'&&['GPU','Server'].includes(x.type)&&validDocument(x.manual)&&validDocument(x.pdf)).slice(0,80)}catch{return []}
};
const save=records=>{try{localStorage.setItem(storeName,JSON.stringify(records));return true}catch{return false}};
function personal(){
 const el=$('#myDocs');
 el.innerHTML=list().map((r,i)=>'<div class="myItem"><strong dir="auto">'+esc(r.title)+'</strong><span dir="ltr">'+r.type+'</span>'+link(r.pdf,'PDF')+link(r.manual,T('دفترچه','Manual'))+'<button class="bare" data-remove-doc="'+i+'">'+T('حذف','Remove')+'</button></div>').join('');
}
function addForm(){
 return '<details class="addDocs"><summary>'+icon('book')+T('افزودن لینک سرور یا GPU دیگر','Add links for another server or GPU')+icon('down')+'</summary>'+
 '<p>'+T('لینک‌های شخصی در همین مرورگر ذخیره می‌شوند و مشخصات تأییدشدهٔ سازنده محسوب نمی‌شوند.','These personal links stay in this browser. They are separate from the verified manufacturer list.')+'</p>'+
 '<form id="addManual"><select name="type" dir="ltr" aria-label="'+T('نوع تجهیز','Hardware type')+'"><option>Server</option><option>GPU</option></select>'+
 '<input name="title" required maxlength="90" placeholder="'+T('نام مدل','Model name')+'" aria-label="'+T('نام مدل','Model name')+'">'+
 '<input name="pdf" dir="ltr" required type="url" maxlength="2048" placeholder="PDF · https://" aria-label="PDF URL">'+
 '<input name="manual" dir="ltr" required type="url" maxlength="2048" placeholder="Manual · https://" aria-label="Manual URL">'+
 '<button class="btn">'+T('ذخیره','Save links')+'</button></form><div id="docMessage" role="status"></div><div id="myDocs"></div></details>';
}
function draw(s){
 const rows=servers.filter(r=>(!filter.gpu||r.gpus.includes(filter.gpu))&&(!filter.maker||filter.maker===r.maker)&&
  [rowName(r),r.gpus.join(' '),r.tag].join(' ').toLowerCase().includes(filter.q.trim().toLowerCase()));
 const curr=catalogEntry(s);
 const cards=rows.map(r=>{
   const gpu=r.gpus.includes(filter.gpu)?filter.gpu:r.gpus.includes(s.model)?s.model:r.gpus[0];
   const allowed=canApply(r,gpu);
   return '<article class="docCard'+(curr===r?' selectedDoc':'')+'"><div class="docMaker"><span dir="ltr">'+r.maker+'</span><bdi dir="ltr">'+r.gpus.join(' · ')+'</bdi></div>'+
    '<h3 dir="ltr">'+esc(r.name)+'</h3><div class="specStrip" dir="ltr">'+(r.id==='v4'?'6 / 8 × 3200 W · 8 × 3800 W':r.count+' × '+r.watts+' W'+(['xe9680','g894sd3'].includes(r.id)?'':' · '+r.tag))+'</div>'+
    '<p>'+note(r)+'</p><div class="docLinks">'+link(r.pdf,T('دیتاشیت PDF','Specs PDF'))+link(r.manual,T('دفترچه','Manual'))+
    (r.web?link(r.web,r.id==='xe9680'?T('راهنمای رک','Rack guide'):T('مشخصات','Product guide')):'')+'</div>'+
    (allowed?'<button class="btn useServer" data-hardware="'+r.id+'" data-gpu="'+gpu+'">'+icon('settings')+T('اعمال نمونهٔ ','Use ')+gpu+T(' و PSU',' PSU example')+'</button>':'<small class="refOnly">'+T('فقط مرجع • آرایش ورودی‌ها را بررسی کنید','Reference only · check the inlet design')+'</small>')+'</article>';
 });
 $('#serverCards').innerHTML=cards.join('')||'<p>'+T('نتیجه‌ای یافت نشد. فیلترها را پاک کنید.','No matches. Clear the filters to see all models.')+'</p>';
 $('#serverCount').textContent=rows.length+' / '+servers.length;
 $('#gpuCards').innerHTML=accelerators.filter(g=>!filter.gpu||g.name===filter.gpu).map(g=>
   '<article class="gpuCard"><div><h3 dir="ltr">NVIDIA HGX '+g.name+'</h3><small dir="ltr">'+g.arch+'</small></div><div class="docLinks">'+link(g.pdf,g.desc+' PDF')+
   (g.hgx?link(g.hgx,'HGX PDF'):'')+link(g.web,T('معماری مرجع','Platform guide'))+link(g.manual,'MIG Manual PDF')+'</div></article>').join('');
}
export function manuals(s,focus='keep'){
 if(focus==='all'||focus==='current')Object.assign(filter,{gpu:focus==='current'&&s.model!=='custom'?s.model:'',maker:'',q:''});
 const makers=[...new Set(servers.map(x=>x.maker))];
 const makeFilter=(k,labels,title)=>'<select id="doc-'+k+'" dir="ltr" aria-label="'+title+'">'+option('',title,filter[k])+labels.map(x=>option(x,x,filter[k])).join('')+'</select>';
 $('#manuals').innerHTML='<div class="docTitle"><h2>'+icon('book')+T('دفترچه‌ها و فایل‌های PDF سازندگان','Manufacturer manuals and PDFs')+'</h2><span id="serverCount" dir="ltr" aria-live="polite"></span></div>'+
 '<p>'+T('حدود توان مربوط به خروجی PSU است. با اعمال نمونه، آرایش منابع جایگزین می‌شود. با تغییر مدل GPU بار نمونه هم تغییر می‌کند.','Ratings below describe PSU output. Applying an example replaces the PSU settings. Changing GPU also loads its sample demand.')+'</p>'+
 '<p dir="auto"><b>Sugon scaleX8 / 32 / 64 / 96 / 192</b> · '+T('خانوادهٔ چینی، فقط مرجع. توان ۳۰۰۰ وات برای هر شتاب‌دهندهٔ Hygon گزارش شده است. تطبیق با شاسی و توان ورودی تأیید نشده است.','Chinese systems, reference only. Reported Hygon 3,000 W per accelerator. Chassis compatibility and AC input unverified.')+' '+link('https://www.sugon.com/cut?id=3091&nav_id=48','Sugon')+' · '+link('https://www.tomshardware.com/tech-industry/artificial-intelligence/hygon-unveils-290-billion-transistor-ai-accelerator-claims-up-to-70-percent-of-the-performance-of-gb300-at-the-cost-of-efficiency-nvidia-retains-6-49x-performance-per-watt-lead-in-fp4-operations','DCU-4G report')+'</p>'+
 '<p dir="ltr">'+link('https://www.supermicro.com/manuals/superserver/8U/Lot9_SYS-822GS-NBRT.pdf','SYS-822GS-NBRT · PSU PDF')+' · '+link('https://store.supermicro.com/us_en/6600w-2u-pws-6k61g-2r.html','PWS-6K61G-2R · 2 × C20')+'</p>'+
 '<div class="docControls"><input type="search" id="doc-query" value="'+esc(filter.q)+'" placeholder="'+T('جست‌وجوی مدل سرور','Search server models')+'" aria-label="'+T('جست‌وجوی مدل سرور','Search server models')+'">'+makeFilter('maker',makers,T('همهٔ سازندگان','All manufacturers'))+makeFilter('gpu',accelerators.map(g=>g.name),T('همهٔ پردازنده‌ها','All GPUs'))+'<button class="bare" id="clearDocs">'+T('حذف فیلترها','Clear filters')+'</button></div>'+
 '<div class="docSection"><h3>'+T('مدارک GPU','GPU documents')+'</h3><span>'+T('راهنمای MIG به پارتیشن‌بندی GPU مربوط است. برای برق به دفترچهٔ شاسی رجوع کنید.','MIG covers GPU partitioning. Use the server manual for power cabling.')+'</span></div><div id="gpuCards"></div>'+
 '<div class="docSection"><h3>'+T('مدارک سرور','Server documents')+'</h3><span>'+T('برخی لینک‌ها صفحهٔ دانلود سازنده را باز می‌کنند.','Some manuals open the manufacturer’s download page.')+'</span></div><div id="serverCards"></div>'+addForm();
 draw(s);personal();
 for(const k of ['gpu','maker'])$('#doc-'+k).onchange=e=>{filter[k]=e.target.value;draw(s)};
 $('#doc-query').oninput=e=>{filter.q=e.target.value;draw(s)};
 $('#clearDocs').onclick=()=>manuals(s,'all');
 $('#addManual').onsubmit=e=>{
   e.preventDefault();const data=Object.fromEntries(new FormData(e.target));
   const rows=list(),msg=$('#docMessage');data.title=data.title.trim();
   if(!data.title||!validDocument(data.manual)||!validDocument(data.pdf)){
     msg.textContent=T('نام مدل و دو نشانی HTTPS معتبر بدون اطلاعات ورود وارد کنید.','Enter a model and two valid HTTPS links without credentials.');return;
   }
   if(rows.length>=80||!save([data,...rows])){msg.textContent=T('فضای ذخیره‌سازی در دسترس نیست.','Browser storage is unavailable or full.');return}
   e.target.reset();personal();msg.textContent=T('در مرورگر ذخیره شد.','Saved in this browser.');
 };
 $('#myDocs').onclick=e=>{
   const b=e.target.closest('[data-remove-doc]');if(!b)return;
   const rows=list();rows.splice(+b.dataset.removeDoc,1);if(save(rows))personal();
 };
}
