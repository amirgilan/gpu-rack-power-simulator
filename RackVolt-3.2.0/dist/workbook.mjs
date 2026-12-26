// Narrow local reader for a single worksheet containing tabular values.
// Never executes formulas, macros or links, and never extracts ZIP files to disk.
import {T} from './locale.mjs';
import {toRows,parseRows} from './import.mjs';
const decoder=new TextDecoder('utf-8',{fatal:true});
const maxEntry=4*1024*1024;
function reject(){throw new Error(T('فایل Excel پشتیبانی نمی‌شود. یک برگهٔ ساده با مقادیر ثابت یا فایل CSV وارد کنید.','Unsupported workbook. Use a single values-only worksheet or export CSV.'))}
function entries(buf){
 const a=new DataView(buf);
 const u16=i=>a.getUint16(i,true),u32=i=>a.getUint32(i,true);
 let e=a.byteLength-22;
 for(;e>=Math.max(0,a.byteLength-65557);e--)if(u32(e)===0x06054b50)break;
 if(e<0||u32(e)!==0x06054b50||u16(e+10)>200)reject();
 const files=new Map();
 let pos=u32(e+16);
 for(let i=0;i<u16(e+10);i++){
  if(u32(pos)!==0x02014b50||(u16(pos+8)&1))reject();
  const n=u16(pos+28),name=decoder.decode(new Uint8Array(buf,pos+46,n));
  const off=u32(pos+42),method=u16(pos+10),length=u32(pos+20),raw=u32(pos+24);
  if(u32(off)!==0x04034b50||files.has(name))reject();
  const start=off+30+u16(off+26)+u16(off+28);
  files.set(name,{start,method,length,raw});pos+=46+n+u16(pos+30)+u16(pos+32);
 }
 return files;
}
async function uncompress(buf,file){
 if(!file||file.raw>maxEntry||file.start+file.length>buf.byteLength)reject();
 const bytes=new Uint8Array(buf,file.start,file.length);
 if(file.method===0&&bytes.length===file.raw)return bytes;
 if(file.method!==8||typeof DecompressionStream==='undefined')reject();
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
 const out=new Uint8Array(file.raw);
 let offset=0;
 for(;;){
   const {value,done}=await reader.read();if(done)break;
   if(offset+value.length>out.length){await reader.cancel();reject()}
   out.set(value,offset);offset+=value.length;
 }
 if(offset!==out.length)reject();
 return out;
}
export async function readWorkbook(buffer){
 let matrix=[];
 try{
  if(buffer.byteLength>2*1024*1024)reject();
  const files=entries(buffer);
  const xml=async name=>{
    const text=decoder.decode(await uncompress(buffer,files.get(name)));
    if(/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text))reject();
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if(doc.querySelector('parsererror'))reject();
    return doc;
  };
  const paths=[...files.keys()].filter(x=>/^xl\/worksheets\/sheet\d+\.xml$/i.test(x));
  if(paths.length!==1||files.has('xl/vbaProject.bin'))reject();
  const sheet=await xml(paths[0]);
  if(sheet.getElementsByTagNameNS('*','f').length)reject();
  const tags=(node,k)=>Array.from(node.getElementsByTagNameNS('*',k));
  const strings=files.has('xl/sharedStrings.xml')?tags(await xml('xl/sharedStrings.xml'),'si').map(el=>el.textContent):[];
  const rows=tags(sheet,'row');
  if(rows.length>510)reject();
  let total=0;
  for(const r of rows){
    const row=[];
    for(const cell of tags(r,'c')){
      const addr=cell.getAttribute('r'),m=/^([A-Z]{1,2})\d+$/.exec(addr);
      if(!m)reject();
      const i=Array.from(m[1]).reduce((v,ch)=>v*26+ch.charCodeAt(0)-64,0)-1;
      const type=cell.getAttribute('t')||'n';
      if(i>=48||!['inlineStr','s','n','str'].includes(type))reject();
      let v=(type==='inlineStr'?tags(cell,'is'):tags(cell,'v'))[0]?.textContent??'';
      if(type==='s'){if(!/^\d+$/.test(v)||strings[+v]===undefined)reject();v=strings[+v]}
      total+=v.length;if(total>1000000)reject();
      if(row[i]!==undefined)reject();row[i]=v;
    }
    matrix.push(Array.from(row,x=>x??''));
  }
 }catch{reject()}
 return parseRows(toRows(matrix));
}
