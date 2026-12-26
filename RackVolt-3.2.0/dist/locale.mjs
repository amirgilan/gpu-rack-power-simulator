const labels = {
  "شبیه‌ساز برق سرور GPU | RackVolt": "GPU power simulator | RackVolt",
  "ناوبری": "Navigation",
  "شبیه‌ساز": "Simulator",
  "مقایسه سناریوها": "Compare scenarios",
  "مشخصات و منابع": "Specs & sources",
  "خصوصی": "Private",
  "حالت تیره": "Dark mode",
  "دریافت گزارش": "Export report",
  "شبیه‌ساز برق ": "Power simulator ",
  "انتخاب مدل GPU": "GPU model",
  "تغییر مدل و بار نمونه با حفظ تنظیمات برق": "Change sample demand while retaining the electrical layout",
  "داده‌های نمونه": "Example",
  "انتخاب پیکربندی نمونه": "Example layout",
  "دو رک، چهار PDU": "Two racks, four PDUs",
  "یک رک، دو PDU": "One rack, two PDUs",
  "محدودیت مسیر B": "Limited feed B",
  "عدم توازن فازها": "Unbalanced phases",
  "پیکربندی سفارشی": "Custom layout",
  "ذخیره سناریو": "Save scenario",
  "تنظیمات شبیه‌سازی": "Simulation controls",
  "تنظیمات سیستم": "System settings",
  "بازنشانی": "Reset",
  "نقشه اتصالات برق": "Power connections",
  "شبیه‌سازی قطع برق": "Simulate a feed outage",
  "حالت عادی": "Normal",
  "قطع مسیر A": "Lose A",
  "قطع مسیر B": "Lose B",
  "بزرگ‌نمایی نقشه": "Expand diagram",
  "قطع": "Offline",
  "اضافه‌بار": "Overload",
  "وضعیت توزیع بار": "Load distribution",
  "بار ": "Load · ",
  "جریان فازها": "Phase currents",
  "افزونگی": "Redundancy",
  "بازگشت به شبیه‌ساز": "Back to simulator",
  "مشخصات تأییدشده در مستندات سازنده": "Manufacturer specifications",
  "فرض‌های شبیه‌سازی و روش محاسبه": "Model assumptions and calculations",
  "پیش از نصب، تأیید مهندسی لازم است": "Engineering review before installation",
  "شبیه‌سازی محلی با داده‌های نمونه": "Local simulation",
  "روش محاسبه و محدودیت‌ها": "Method and limitations",
  "بستن": "Close",
  "نام سناریو": "Scenario name",
  "ذخیره برای مقایسه": "Save for comparison",
  "چاپ / ذخیره PDF": "Print / Save PDF",
  "جدول محاسبات CSV": "Export CSV",
  "شبیه‌سازی محلی": "Local simulation"
};
export let lang='fa';
export function T(fa,en){return lang==='en'?en:fa}
export function setLocale(code){lang=code==='en'?'en':'fa'}
export function setupLocale(){
 const bound=[];
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const n=walker.currentNode, fa=n.data;
  if(Object.hasOwn(labels,fa))bound.push(()=>n.data=T(fa,labels[fa]));
 }
 for(const el of document.querySelectorAll('[title],[aria-label]')){
  for(const key of ['title','aria-label']){
   const fa=el.getAttribute(key);
   if(fa&&Object.hasOwn(labels,fa))bound.push(()=>el.setAttribute(key,T(fa,labels[fa])));
  }
 }
 for(const p of document.querySelectorAll('[data-english]')){
  const fa=p.innerHTML;
  bound.push(()=>{if(lang==='fa')p.innerHTML=fa;else p.textContent=p.dataset.english});
 }
 let stored='fa';
 try{stored=localStorage.getItem('rackvolt-language')}catch{}
 const apply=code=>{
  setLocale(code);
  document.documentElement.lang=lang;
  document.documentElement.dir=T('rtl','ltr');
  for(const paint of bound)paint();
  const btn=document.getElementById('locale');
  btn.textContent=T('en','fa');
  btn.lang=T('en','fa'); btn.dir=T('ltr','rtl');
  btn.title=T('Switch to English','نمایش فارسی');
  for(const k of ['pdu','psu']) document.querySelector('[data-view="'+k+'"]').textContent=T('بار '+k.toUpperCase(),k.toUpperCase()+' load');
 };
 apply(new URL(location.href).searchParams.get('lang')||stored);
 return ()=>{
   apply(T('en','fa'));
   try{localStorage.setItem('rackvolt-language',lang)}catch{}
   const url=new URL(location.href);
   url.searchParams.set('lang',lang);
   history.replaceState(null,'',url);
 };
}
