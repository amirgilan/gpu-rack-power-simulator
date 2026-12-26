// Source links are only opened on user request. PSU entries refer to module output, never server demand.
import {T} from './locale.mjs';
export const version='3.2.0';
export const servers=[
 ...[2,3].map(n=>({id:'dgx'+n,maker:'NVIDIA',name:'DGX B'+n+'00 · AC',gpus:['B'+n+'00'],count:n===2?6:12,watts:n===2?3300:3200,tag:n===2?'5+1':'N+N',pdf:'https://docs.nvidia.com/dgx/dgxb'+n+'00-'+(n===2?'user-guide/dgxb200-user-guide.pdf':'service-manual/dgxb300-service-manual.pdf'),manual:'https://docs.nvidia.com/dgx/dgxb'+n+'00-service-manual/index.html',web:'https://docs.nvidia.com/dgx/dgxb'+n+'00-user-guide/introduction-to-dgxb'+n+'00.html'})),
 {
  "id": "g894sd1",
  "maker": "GIGABYTE",
  "name": "G894-SD1-AAX5",
  "gpus": [
   "B200"
  ],
  "count": 12,
  "watts": 3000,
  "tag": "6+6",
  "pdf": "https://download.gigabyte.com/FileList/DataSheet/GIGABYTE%20G894-SD1-AAX5_datasheet.pdf?v=8f498c21f848c936febd7bc91068cf20",
  "manual": "https://download.gigabyte.com/FileList/Manual/server_manual_G894-SD1-AAX5_e_v1.0.pdf?v=8b746b0ae4d714b2d34c51356ab80da5",
  "web": "https://www.gigabyte.com/us/Enterprise/GPU-Server/G894-SD1-AAX5"
 },
 {
  "id": "g894ad1",
  "maker": "GIGABYTE",
  "name": "G894-AD1-AAX5",
  "gpus": [
   "B200"
  ],
  "count": 12,
  "watts": 3000,
  "tag": "6+6",
  "pdf": "https://download.gigabyte.com/FileList/DataSheet/GIGABYTE%20G894-AD1-AAX5_datasheet.pdf?v=eae360b1bd4884d120c793fede18463f",
  "manual": "https://download.gigabyte.com/FileList/Manual/server_manual_G894-AD1-AAX5_e_v1.0.pdf?v=5ced97503c9466e828c1443d1b869129",
  "web": "https://www.gigabyte.com/us/Enterprise/GPU-Server/G894-AD1-AAX5"
 },
 {
  "id": "g894sd3",
  "maker": "GIGABYTE",
  "name": "G894-SD3-AAX7",
  "gpus": [
   "B300"
  ],
  "count": 12,
  "watts": 3000,
  "tag": "12 PSU",
  "pdf": "https://download.gigabyte.com/FileList/DataSheet/GIGABYTE%20G894-SD3-AAX7_datasheet.pdf?v=0d6b551aed6ee68cb6a95f88cb9271e1",
  "manual": "https://download.gigabyte.com/FileList/Manual/server_manual_G894-SD3-AAX7_e_v1.0.pdf?v=313f8ffb6de74088b3c6e27378fb98d8",
  "web": "https://www.gigabyte.com/Enterprise/GPU-Server/G894-SD3-AAX7"
 },
 {
  "id": "g894ad3",
  "maker": "GIGABYTE",
  "name": "G894-AD3-AAX7",
  "gpus": [
   "B300"
  ],
  "count": 12,
  "watts": 3000,
  "tag": "6+6",
  "pdf": "https://download.gigabyte.com/FileList/DataSheet/g894-ad3-aax7_datasheet_v1.0.pdf?v=145847dd0e0280990c7bc261565cd423",
  "manual": "https://download.gigabyte.com/FileList/Manual/sever_manual_e_G894-AD3-AAX7_v1.0.pdf?v=c27d7450ca76fdf83573e40f08986410",
  "web": "https://www.gigabyte.com/Enterprise/GPU-Server/G894-AD3-AAX7"
 },
 {
  "id": "g593sd1",
  "maker": "GIGABYTE",
  "name": "G593-SD1-AAX3",
  "gpus": [
   "H200"
  ],
  "count": 6,
  "watts": 3000,
  "tag": "4+2",
  "pdf": "https://download.gigabyte.com/FileList/DataSheet/g593-sd1-aax3_datasheet_v2.0.pdf?v=a7ad7405c35545661afd9e8f80856c6e",
  "manual": "https://download.gigabyte.com/FileList/Manual/server_manual_G593-SD1-AAX3_e_v1.0.pdf",
  "web": "https://www.gigabyte.com/Enterprise/GPU-Server/G593-SD1-AAX3"
 },
 {
  "id": "g593sd0",
  "maker": "GIGABYTE",
  "name": "G593-SD0-AAX1",
  "gpus": [
   "H100"
  ],
  "count": 6,
  "watts": 3000,
  "tag": "4+2",
  "pdf": "https://download.gigabyte.com/FileList/DataSheet/G593-SD0-AAX1_datasheet_v1.2.pdf?v=6ff85972d04a6e9aaa0e723c931f0fe4",
  "manual": "https://download.gigabyte.com/FileList/Manual/sever_manual_G593-SD0_e_v1.0.pdf?v=59b6cf73d584829f77942bd5abff6c79",
  "web": "https://www.gigabyte.com/Enterprise/GPU-Server/G593-SD0-AAX1"
 },
 {
  "id": "v3",
  "maker": "Lenovo",
  "name": "ThinkSystem SR680a V3 · 7DM9",
  "gpus": [
   "B200"
  ],
  "count": 8,
  "watts": 3200,
  "tag": "N+N",
  "pdf": "https://lenovopress.lenovo.com/lp2247.pdf",
  "manual": "https://pubs.lenovo.com/sr680a-v3-7dm9/pdf_files",
  "web": "https://lenovopress.lenovo.com/lp2247-thinksystem-sr680a-v3-with-b200"
 },
 {
  "id": "v4",
  "maker": "Lenovo",
  "name": "ThinkSystem SR680a V4",
  "gpus": [
   "B300"
  ],
  "count": 8,
  "watts": 3200,
  "tag": "3,200 / 3,800 W",
  "pdf": "https://lenovopress.lenovo.com/lp2264.pdf",
  "manual": "https://pubs.lenovo.com/sr680a-v4/sr680a_v4_user_guide.pdf",
  "web": "https://lenovopress.lenovo.com/lp2264-thinksystem-sr680a-v4-server"
 },
 {
  "id": "xe9780",
  "maker": "Dell",
  "name": "PowerEdge XE9780",
  "gpus": [
   "B200",
   "B300"
  ],
  "count": 12,
  "watts": 3200,
  "tag": "200–240 VAC",
  "pdf": "https://www.delltechnologies.com/asset/en-us/products/servers/technical-support/poweredge-xe-ai-spec-sheet.pdf",
  "manual": "https://www.dell.com/support/product-details/en-us/product/poweredge-XE9780/resources/manuals"
 },
 {
  "id": "xe9680",
  "maker": "Dell",
  "name": "PowerEdge XE9680",
  "gpus": [
   "H100",
   "H200"
  ],
  "count": 6,
  "watts": 2800,
  "tag": "2,800 W option",
  "pdf": "https://www.delltechnologies.com/asset/en-in/products/servers/technical-support/poweredge-xe9680-spec-sheet.pdf",
  "manual": "https://www.dell.com/support/product-details/en-us/product/poweredge-xe9680/resources/manuals",
  "web": "https://www.dell.com/en-us/infohub/articles/poweredge-xe9680-rack-integration"
 },
 {
  "id": "xd685",
  "maker": "HPE",
  "name": "ProLiant Compute XD685 · DLC",
  "gpus": [
   "B200",
   "B300",
   "H200"
  ],
  "count": 12,
  "watts": 3000,
  "tag": "S4R02A",
  "pdf": "https://www.hpe.com/psnow/downloadDoc/HPE%20ProLiant%20Compute%20XD685%20QuickSpecs-a00073553enw.pdf?contentDisposition=attachment&form=false&hf=regular&id=a00073553enw.pdf&isFutureVersion=false&isLinearized=false&preview=false&ver=10",
  "manual": "https://support.hpe.com/hpesc/public/docDisplay?docId=sd00005740en_us&page=GUID-878C1034-AE15-4D86-914F-37C51780E9A4.html",
  "web": "https://www.hpe.com/us/en/collaterals/collateral.a00073553enw.html"
 },
 {
  "id": "sm2",
  "maker": "Supermicro",
  "name": "SYS-822GS-NBRT",
  "gpus": [
   "B200"
  ],
  "count": 6,
  "watts": 6600,
  "tag": "3+3",
  "pdf": "https://www.supermicro.com/en/products/system/datasheet/sys-822gs-nbrt",
  "manual": "https://www.supermicro.com/manuals/superserver/8U/MNL-2878.pdf",
  "web": "https://www.supermicro.com/en/products/system/gpu/4u/sys-822gs-nbrt"
 },
 {
  "id": "sm3",
  "maker": "Supermicro",
  "name": "SYS-822GS-NB3RT",
  "gpus": [
   "B300"
  ],
  "count": 6,
  "watts": 6600,
  "tag": "3+3",
  "pdf": "https://www.supermicro.com/en/products/system/datasheet/sys-822gs-nb3rt",
  "manual": "https://www.supermicro.com/en/support/manuals/product/system/sys-822gs-nb3rt/Content/introduction/overview-sys-822gs-nb3rt.htm",
  "web": "https://www.supermicro.com/en/products/system/gpu/8u/sys-822gs-nb3rt"
 }
];
export const accelerators=[
 {
  "name": "B200",
  "arch": "Blackwell",
  "desc": "Platform line card",
  "pdf": "https://dam-cdn.nvd.orangelogic.com/AssetLink/4bn0fw2v4bd05hs46w5m88abf55ll365.pdf",
  "web": "https://docs.nvidia.com/reference-architectures/hgx-ai-factory-h100-h200-b200/components",
  "manual": "https://docs.nvidia.com/datacenter/tesla/pdf/MIG_User_Guide.pdf#page=10",
  "guide": "https://docs.nvidia.com/datacenter/tesla/mig-user-guide/latest/supported-gpus.html"
 },
 {
  "name": "B300",
  "arch": "Blackwell Ultra",
  "desc": "Blackwell Ultra",
  "pdf": "https://dam-cdn.nvd.orangelogic.com/AssetLink/1k0p832eq8r5ca0u5383ie5o4tp3bst1.pdf",
  "web": "https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components",
  "manual": "https://docs.nvidia.com/datacenter/tesla/pdf/MIG_User_Guide.pdf#page=10",
  "guide": "https://docs.nvidia.com/datacenter/tesla/mig-user-guide/latest/supported-gpus.html"
 },
 {
  "name": "H200",
  "arch": "Hopper",
  "desc": "H200 SXM",
  "pdf": "https://dam-cdn.nvd.orangelogic.com/AssetLink/b2kt2580e5b6424if22lg65223m6ghjb.pdf",
  "web": "https://docs.nvidia.com/reference-architectures/hgx-ai-factory-h100-h200-b200/components",
  "manual": "https://docs.nvidia.com/datacenter/tesla/pdf/MIG_User_Guide.pdf#page=10",
  "guide": "https://docs.nvidia.com/datacenter/tesla/mig-user-guide/latest/supported-gpus.html",
  "hgx": "https://dam-cdn.nvd.orangelogic.com/AssetLink/44wa8u63l12ps4ie2870214xa2exoyra.pdf"
 },
 {
  "name": "H100",
  "arch": "Hopper",
  "desc": "H100 SXM",
  "pdf": "https://dam-cdn.nvd.orangelogic.com/AssetLink/u5hh6fv4r7564i4y673484y3m20083nj.pdf",
  "web": "https://docs.nvidia.com/reference-architectures/hgx-ai-factory-h100-h200-b200/components",
  "manual": "https://docs.nvidia.com/datacenter/tesla/pdf/MIG_User_Guide.pdf#page=10",
  "guide": "https://docs.nvidia.com/datacenter/tesla/mig-user-guide/latest/supported-gpus.html",
  "hgx": "https://dam-cdn.nvd.orangelogic.com/AssetLink/44wa8u63l12ps4ie2870214xa2exoyra.pdf"
 }
];
export const catalogEntry=s=>servers.find(r=>r.id===(s.serverId??({B200:'v3',B300:'v4'}[s.model]))&&r.gpus.includes(s.model));
export const isLenovo=s=>catalogEntry(s)?.maker==='Lenovo';
export const serverName=s=>{const r=catalogEntry(s);return r?r.maker+' '+r.name:T('سفارشی','Custom')};
export const canApply=(r,gpu)=>!(gpu==='H200'&&['xd685','xe9680'].includes(r.id));
export function note(r){
 if(r.id==='dgx2')return T('حداکثر ۱۴٫۳ کیلووات، افزونگی ۵+۱. با سه یا چهار منبع فعال، سقف هر GPU برابر ۸۰۰ وات است.','14.3 kW maximum, 5+1. Three or four active PSUs limit each GPU to 800 W.');
 if(r.id==='dgx3')return T('مصرف ۱۴٫۵ و سقف سیستم ۱۵ کیلووات. جدول کلی ۳٫۲ و جدول ورودی ۳٫۳ کیلووات را ذکر می‌کند. مبنا ۳٫۲ است. حداقل شش منبع لازم است.','14.5 kW listed, 15 kW system maximum. Overview lists 3.2 kW and input table 3.3 kW. Model uses 3.2 kW and requires six live PSUs.');
 if(r.maker==='Supermicro')return T('هر خط نقشه یک جفت کابل روی همان PDU و فاز است. تقسیم مساوی فرض شده است. مدل و سیم‌کشی را تأیید کنید.','Each line represents two cords on the same PDU and phase with assumed equal sharing. Verify the PSU and wiring.');
 if(r.tag==='4+2')return T('در تقسیم ۳+۳، با قطع یک مسیر فقط سه منبع باقی می‌ماند. برای بار کامل به تأیید سازنده نیاز است.','A 3+3 feed split leaves only three supplies after an outage. Verify full-load operation separately.');
 if(r.id==='g894sd3')return T('دفترچه دوازده منبع را ذکر می‌کند. تقسیم ۶+۶ و ادامهٔ بار کامل پس از قطع، فرض شبیه‌سازی است.','The manual lists 12 PSUs. A 6+6 feed split and full-load failover are planning assumptions.');
 if(r.maker==='GIGABYTE')return T('افزونگی به قطعات نصب‌شده بستگی دارد. آرایش فیزیکی ورودی‌ها را با سازنده بررسی کنید.','Full redundancy depends on the installed components. Confirm physical feed assignments with GIGABYTE.');
 if(r.id==='v3')return T('فقط مدل 7DM9 با B200. در چیدمان مرجع، ورودی‌های فرد روی A و زوج روی B هستند.','B200 model 7DM9. Lenovo assigns odd PSU bays to A and even bays to B.');
 if(r.id==='v4')return T('نمونهٔ ۳۲۰۰ وات فقط N+1 است. برای N+N هشت منبع ۳۸۰۰ واتی با ورودی بالاتر از ۲۴۹ تا ۲۷۷ ولت لازم است.','The 3,200 W example is N+1 only. N+N requires eight 3,800 W units above 249 V through 277 V.');
 if(r.id==='xe9780')return T('در فایل مشترک سری XE، ستون XE9780 را بخوانید. چیدمان هر ورودی را بررسی کنید.','Use the XE9780 column in the shared XE series PDF. Verify the inlet assignments.');
 if(r.id==='xe9680')return T('نمونهٔ شش منبع ۲۸۰۰ واتی و برآورد ۱۱٫۵ کیلووات فقط مربوط به پیکربندی H100 در راهنمای رک Dell است.','The six 2,800 W supplies and approximate 11.5 kW draw refer to Dell’s H100 rack example only.');
 if(r.id==='xd685')return T('خنک‌کاری مایع مستقیم. نمونهٔ ۱۲ منبع برای B200 و B300 است. نوع شاسی و کیت برق را با QuickSpecs تطبیق دهید.','Direct liquid cooling. The 12-PSU example applies to B200 and B300. Match the chassis and power kit to QuickSpecs.');
 return T('در ۲۳۰ ولت، خروجی هر ماژول ۶۵۰۰ وات است. تعداد ورودی‌های هر ماژول را بررسی کنید. مدل تک‌کابل خودکار اعمال نمی‌شود.','At 230 V each module is rated for 6,500 W. Verify the number of AC inlets per module. The single-cord model is not applied automatically.');
}
// Rated output at the chosen voltage, capped at the nominal rating. At overlapping
// voltage boundaries select the lower output and lower current conservatively.
export function publishedLimits(r,v){
 if(!r)return null;
 if(r.maker==='NVIDIA'&&v>=200&&v<=240)return [r.watts,16];
 if(r.maker==='Supermicro'&&v>=200&&v<=240)return [v<208?5900:v<220?6000:v<230?6300:v<239?6500:6600,16];
 if(r.id==='g593sd1'){
  if(v>=100&&v<=110)return [1320,16];
  if(v>=111&&v<=120)return [1500,16];
  if(v>=200&&v<=207)return [2810,16];
  if(v>=208&&v<=240)return [3000,16];
 }else if(r.maker==='GIGABYTE'){
  if(v>=115&&v<=127)return [1450,14.2];
  if(v>=200&&v<=220)return [2900,v===220?14.9:15.8];
  if(v>220&&v<=240)return [3000,14.9];
 }else if(r.id==='xd685'){
  if(v===200)return [2900,null];
  if(v>=207&&v<=277)return [3000,null];
 }else if(r.maker==='Dell'&&v>=200&&v<=240)return [r.watts,null];
 return null;
}
export function otherWarning(s){
 const r=catalogEntry(s);
 if(!r)return T('پیکربندی سفارشی است. مشخصات برق و افزونگی را تأیید کنید.','Custom configuration. Verify power ratings and redundancy.');
 if(r.watts!==s.watts||r.count!==s.count||s.units!==8||!canApply(r,s.model))
  return T('پیکربندی با نمونهٔ سازنده متفاوت است. تأیید مهندسی لازم است.','Configuration differs from the documented example. Engineering validation required.');
 if(!publishedLimits(r,s.voltage))return T('برای این ولتاژ حد تأییدشده نداریم. محاسبات فرضی است.','No verified operating point for this voltage. Results are hypothetical.');
 if(s.cords.filter(c=>c.pdu.startsWith('A')).length!==s.count/2)return T('تقسیم نامساوی ورودی‌ها به تأیید سازنده نیاز دارد.','Confirm this unequal feed split with the manufacturer.');
 return note(r);
}
