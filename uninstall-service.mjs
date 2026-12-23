import {execFile} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {fs} from './disk.mjs';
import {scriptArgs} from './windows-care.mjs';

const fail=(message,status=400)=>Object.assign(Error(message),{status});
const run=(action,id)=>new Promise((resolve,reject)=>execFile('powershell.exe',[...scriptArgs('windows-uninstall.ps1'),'-Action',action,'-Id',id],{windowsHide:true,timeout:action==='run'?45*60000:30000,maxBuffer:1024*1024,encoding:'utf8'},(err,out)=>{if(err)return reject(fail('O Windows não concluiu este pedido.',502));try{resolve(JSON.parse(out.replace(/^\uFEFF/,'')))}catch{reject(fail('Resposta inesperada do Windows.',502))}}));
const plain=v=>String(v||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/\s*(version|versao)?\s*v?\d+(\.\d+)+.*$/,'').replace(/\((x64|x86|64-bit|32-bit|user)\)/g,'').replace(/[^a-z0-9]/g,'');
const inside=(child,parent)=>child.toLowerCase().startsWith(parent.toLowerCase().replace(/\\+$/,'')+'\\');
// Names too broad to belong to a single app.
const shared=new Set(['microsoft','google','adobe','intel','nvidia','amd','windows','programs','packages','temp','common','apps','data','local','roaming','application','update','updater','java','python','node','npm','cache','electron','lenovo','apple','mozilla','jetbrains','autodesk','valve']);

// Only folders whose name is exactly the app's, in the places apps keep their
// own data, and that hold no other installed app.
export async function findLeftovers(app,others=[],env=process.env){
 const name=plain(app.name),publisher=plain(app.publisher);if(name.length<3||shared.has(name))return [];
 const bases=[env.LOCALAPPDATA,env.LOCALAPPDATA&&path.join(env.LOCALAPPDATA,'Programs'),env.APPDATA].filter(Boolean),found=new Map();
 const add=async full=>{full=path.normalize(full).replace(/\\+$/,'');try{const s=await fs.lstat(full);if(!s.isDirectory()||s.isSymbolicLink())return}catch{return}
  if(others.some(o=>o&&(inside(path.normalize(o)+'\\',full)||path.normalize(o).replace(/\\+$/,'').toLowerCase()===full.toLowerCase())))return;found.set(full.toLowerCase(),full)};
 const children=async dir=>{try{return (await fs.readdir(dir,{withFileTypes:true})).filter(e=>e.isDirectory()&&!e.isSymbolicLink()).map(e=>e.name)}catch{return []}};
 for(const base of bases)for(const child of await children(base)){
  if(plain(child)===name)await add(path.join(base,child));
  else if(publisher.length>2&&plain(child)===publisher)for(const deep of await children(path.join(base,child)))if(plain(deep)===name)await add(path.join(base,child,deep));
 }
 const programs=[env.ProgramFiles,env['ProgramFiles(x86)'],env.LOCALAPPDATA&&path.join(env.LOCALAPPDATA,'Programs')].filter(Boolean),location=app.location&&path.normalize(app.location).replace(/\\+$/,'');
 if(location&&programs.some(p=>inside(location,p))&&(plain(path.basename(location))===name))await add(location);
 return [...found.values()];
}
export function createUninstaller({confirm=null,confirmFolders=null,recycle=null,readApps,measure,command=run,leftovers=findLeftovers}){
 let job=null,plan=null;const open=()=>job&&{...job};
 async function look(app){
  const others=(await readApps()).filter(a=>a.id!==app.id).map(a=>a.location).filter(Boolean),folders=await leftovers(app,others);
  const totals=folders.length?await measure(folders.map((root,id)=>({id,root,before:Infinity})),()=>{}).catch(()=>new Map()):new Map();
  plan={id:randomUUID(),expires:Date.now()+30*60000,items:folders.map((full,i)=>({id:randomUUID(),path:full,bytes:totals.get(i)?.bytes??0,files:totals.get(i)?.files??0}))};
  return {planId:plan.id,items:plan.items};
 }
 return {
  status:open,busy:()=>job?.phase==='running',
  async start(input){
   if(!confirm)throw fail('Desinstalar está disponível na aplicação Windows.',403);
   if(job?.phase==='running')throw fail('Já há uma desinstalação em curso.',409);
   const id=String(input?.id||'');if(!/^(hklm|wow|hkcu):[^\\/]{1,255}$/.test(id))throw fail('App desconhecida.');
   const info=await command('find',id);
   if(!info.found)throw fail('Esta app já não está instalada. Atualiza a lista.');
   if(!info.ready)throw fail('Esta app não indicou um desinstalador que a Clara possa abrir. Usa as Definições do Windows.');
   if(!await confirm(info))return {cancelled:true};
   const current=job={id,name:info.name,phase:'running',step:'uninstall',removed:false,leftovers:null,error:null};plan=null;
   (async()=>{try{
    const result=await command('run',id);
    // Some uninstallers finish in a second process: give the registry a moment.
    let still=result.found;for(let i=0;still&&!result.refused&&i<4;i++){await new Promise(r=>setTimeout(r,1500));still=(await command('exists',id)).found}
    current.removed=!still;
    if(current.removed){current.step='leftovers';current.leftovers=await look({id,...info})}
    current.phase='complete';
   }catch(e){current.phase='error';current.error=e.message}})();
   return open();
  },
  async recycle(input){
   if(!confirmFolders||!recycle)throw fail('A Reciclagem está disponível na aplicação Windows.',403);
   if(!plan||input?.planId!==plan.id||Date.now()>plan.expires)throw fail('A lista expirou.');
   const ids=Array.isArray(input.ids)?[...new Set(input.ids)]:[],items=plan.items.filter(i=>ids.includes(i.id));if(!items.length||items.length!==ids.length)throw fail('Escolhe pastas da lista.');
   if(!await confirmFolders(items))return {cancelled:true};
   const results=[];for(const item of items){let state='failed';try{const s=await fs.lstat(item.path);if(s.isDirectory()&&!s.isSymbolicLink()){await recycle(item.path);state='recycled'}}catch{}results.push({...item,state})}
   const gone=new Set(results.filter(r=>r.state==='recycled').map(r=>r.id));plan.items=plan.items.filter(i=>!gone.has(i.id));if(job)job.leftovers={planId:plan.id,items:plan.items};
   return {items:results,job:open()};
  }
 };
}
