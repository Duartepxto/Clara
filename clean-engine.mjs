import {randomUUID} from 'node:crypto';
import {fs} from './disk.mjs';
import path from 'node:path';

// Cleaning by category. Roots are fixed here and never come from a request:
// the interface can only choose category ids from the last scan. Links and
// junctions are never followed, the root folder itself is always kept, and
// everything removed is something Windows or an app creates again.
const HOUR=3600000,PLAN_LIFETIME=20*60000,PARALLEL=48;
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const same=(a,b)=>path.normalize(a).toLowerCase()===path.normalize(b).toLowerCase();

async function profiles(base,test){try{return (await fs.readdir(base,{withFileTypes:true})).filter(e=>e.isDirectory()&&test.test(e.name)).map(e=>path.join(base,e.name))}catch{return []}}

export async function cleaningRules({local=process.env.LOCALAPPDATA,roaming=process.env.APPDATA,home=process.env.USERPROFILE}={}){
 if(!local||!roaming||!home)return [];
 const chromium=async base=>(await profiles(path.join(local,base),/^(Default|Profile \d+)$/)).flatMap(p=>['Cache','Code Cache','GPUCache'].map(n=>path.join(p,n)));
 const electron=name=>['Cache','Code Cache','GPUCache'].map(n=>path.join(roaming,name,n));
 const firefox=(await profiles(path.join(local,'Mozilla/Firefox/Profiles'),/./)).map(p=>path.join(p,'cache2'));
 const L=(...p)=>path.join(local,...p),R=(...p)=>path.join(roaming,...p);
 return [
  {id:'temp',group:'windows',label:'Ficheiros temporários',note:'Restos de instalações e apps, sem uso há mais de 3 dias.',recommended:true,minAge:72*HOUR,roots:[L('Temp')]},
  {id:'crash',group:'windows',label:'Relatórios de falhas',note:'Registos guardados quando uma app falhou.',recommended:true,roots:[L('CrashDumps'),L('Microsoft/Windows/WER/ReportArchive'),L('Microsoft/Windows/WER/ReportQueue')]},
  {id:'shaders',group:'windows',label:'Cache gráfica',note:'Volta a criar-se. O primeiro arranque de um jogo pode demorar mais.',recommended:false,roots:[L('D3DSCache'),L('NVIDIA/DXCache'),L('NVIDIA/GLCache'),L('AMD/DxCache'),path.join(home,'AppData/LocalLow/Intel/ShaderCache')]},
  {id:'chrome',group:'browsers',label:'Google Chrome',note:'Só a cache. Sessões, palavras-passe e histórico ficam.',recommended:true,running:['chrome'],roots:await chromium('Google/Chrome/User Data')},
  {id:'edge',group:'browsers',label:'Microsoft Edge',note:'Só a cache. Sessões, palavras-passe e histórico ficam.',recommended:true,running:['msedge'],roots:await chromium('Microsoft/Edge/User Data')},
  {id:'brave',group:'browsers',label:'Brave',note:'Só a cache. Sessões, palavras-passe e histórico ficam.',recommended:true,running:['brave'],roots:await chromium('BraveSoftware/Brave-Browser/User Data')},
  {id:'firefox',group:'browsers',label:'Firefox',note:'Só a cache. Sessões, palavras-passe e histórico ficam.',recommended:true,running:['firefox'],roots:firefox},
  {id:'discord',group:'apps',label:'Discord',note:'Imagens e páginas já vistas.',recommended:true,running:['discord'],roots:electron('discord')},
  {id:'slack',group:'apps',label:'Slack',note:'Imagens e páginas já vistas.',recommended:true,running:['slack'],roots:electron('Slack')},
  {id:'vscode',group:'apps',label:'Visual Studio Code',note:'Cache do editor. Projetos e extensões ficam.',recommended:true,running:['code'],roots:[...electron('Code'),R('Code/CachedData')]},
  {id:'adobe',group:'apps',label:'Cache de média da Adobe',note:'O Premiere e o After Effects voltam a gerá-la ao abrir o projeto.',recommended:false,running:['adobe premiere pro','afterfx','adobe media encoder'],roots:[R('Adobe/Common/Media Cache Files'),R('Adobe/Common/Media Cache'),R('Adobe/Common/Peak Files')]},
  {id:'npm',group:'dev',label:'Cache do npm',note:'Pacotes já descarregados. Voltam a ser descarregados quando precisares.',recommended:false,roots:[L('npm-cache/_cacache')]},
  {id:'pip',group:'dev',label:'Cache do pip',note:'Pacotes Python já descarregados.',recommended:false,roots:[L('pip/cache')]},
  {id:'gradle',group:'dev',label:'Cache do Gradle',note:'A próxima compilação Android volta a descarregar tudo e demora mais.',recommended:false,running:['java','studio64'],roots:[path.join(home,'.gradle/caches')]},
  {id:'electron',group:'dev',label:'Cache do Electron',note:'Versões do Electron já descarregadas.',recommended:false,roots:[L('electron/Cache'),L('electron-builder/Cache')]}
 ];
}

// OneDrive folders are listed like links, but lstat knows the difference.
export async function cloudFolder(full){try{const s=await fs.lstat(full);return s.isDirectory()&&!s.isSymbolicLink()}catch{return false}}
async function realFolder(root){try{const stat=await fs.lstat(root);return stat.isDirectory()&&!stat.isSymbolicLink()&&same(await fs.realpath(root),root)}catch{return false}}
// Visits every regular file under a root without following links.
export async function walkFiles(root,visit,{signal,onFolder,skip,cloud}={}){
 if(!await realFolder(root))return false;
 let queue=[root];
 while(queue.length){
  if(signal?.aborted)throw fail('Interrompido.');
  const batch=queue.splice(-PARALLEL);
  const found=await Promise.all(batch.map(async dir=>{
   let entries;try{entries=await fs.readdir(dir,{withFileTypes:true})}catch{return []}
   const folders=[];const files=[];
   for(const e of entries){const full=path.join(dir,e.name);let folder=e.isDirectory();if(e.isSymbolicLink()){if(!cloud||!await cloudFolder(full))continue;folder=true}if(folder){if(skip?.(e.name))continue;folders.push(full);onFolder?.(full)}else if(e.isFile())files.push(full)}
   for(let i=0;i<files.length;i+=PARALLEL)await Promise.all(files.slice(i,i+PARALLEL).map(async f=>{let s;try{s=await fs.lstat(f)}catch{return}if(s.isFile())await visit(f,s)}));
   return folders;
  }));
  for(const list of found)for(const f of list)queue.push(f);
 }
 return true;
}

export function createCleaner({dataDir,rules=cleaningRules,runningNames=async()=>[],recycleBin=null,measure=null,freeBytes=async()=>null,confirm=null,now=Date.now}){
 let plan=null,job=null;
 const journal=path.join(dataDir,'clean-history.json');
 const status=()=>{if(!job)return null;const {controller,...rest}=job;return rest};
 const busy=()=>job?.phase==='running';
 async function history(){try{const v=JSON.parse(await fs.readFile(journal,'utf8'));return Array.isArray(v)?v:[]}catch{return []}}
 async function record(entry){
  const rows=[entry,...await history()].slice(0,60);await fs.mkdir(dataDir,{recursive:true});
  const temp=journal+'.'+randomUUID()+'.tmp';await fs.writeFile(temp,JSON.stringify(rows));await fs.rename(temp,journal);
 }
 const isOpen=(rule,names)=>(rule.running||[]).some(n=>names.includes(n));
 async function names(){try{return (await runningNames()).map(n=>String(n).toLowerCase().replace(/\.exe$/,''))}catch{return []}}

 function start(kind,work){
  if(busy())throw fail('Já existe uma limpeza em curso.',409);
  const current=job={id:randomUUID(),kind,phase:'running',label:'',bytes:0,files:0,done:0,total:0,startedAt:new Date(now()).toISOString(),result:null,error:null,controller:new AbortController()};
  (async()=>{try{current.result=await work(current);current.phase='complete'}catch(e){current.phase=current.controller.signal.aborted?'cancelled':'error';current.error=current.phase==='error'?e.message:null}})();
  return status();
 }
 async function scan(){
  return start('scan',async current=>{
   plan=null;const measuring=recycleBin?.size().catch(()=>null);const [list,open]=await Promise.all([rules(),names()]);current.total=list.length+(recycleBin?1:0);const items=[];
   const add=(rule,bytes,files)=>{if(files)items.push({id:rule.id,group:rule.group,label:rule.label,note:rule.note,recommended:rule.recommended,open:isOpen(rule,open),bytes,files})},before=rule=>rule.minAge?now()-rule.minAge:Infinity;
   if(measure){
    // Only real folders that exist, checked before the listing starts.
    const jobs=[];for(const rule of list)for(const root of rule.roots)if(await realFolder(root))jobs.push({id:jobs.length,rule,root,before:before(rule)});
    const totals=await measure(jobs,(all,id)=>{current.bytes=0;current.files=0;for(const t of all.values()){current.bytes+=t.bytes;current.files+=t.files}if(id!=null)current.label=jobs[id].rule.label},current.controller.signal);
    for(const rule of list){const own=jobs.filter(j=>j.rule===rule).map(j=>totals.get(j.id));add(rule,own.reduce((n,t)=>n+t.bytes,0),own.reduce((n,t)=>n+t.files,0))}
    current.done=list.length;
   }else for(const rule of list){
    current.label=rule.label;let bytes=0,files=0;
    for(const root of rule.roots)await walkFiles(root,(_f,s)=>{if(s.mtimeMs>before(rule))return;bytes+=s.size;files++;current.bytes+=s.size;current.files++},{signal:current.controller.signal});
    current.done++;add(rule,bytes,files);
   }
   if(recycleBin){current.label='Reciclagem';const bin=await measuring;current.done++;if(bin?.files){current.bytes+=bin.bytes;items.push({id:'recycle',group:'windows',label:'Reciclagem',note:'O que já apagaste. Depois de esvaziar não dá para recuperar.',recommended:false,open:false,bytes:bin.bytes,files:bin.files})}}
   plan={id:randomUUID(),expires:now()+PLAN_LIFETIME,items};
   return {planId:plan.id,items,totalBytes:items.reduce((n,i)=>n+i.bytes,0)};
  });
 }
 async function run(input){
  if(!confirm)throw fail('A limpeza está disponível na aplicação Windows.',403);
  if(busy())throw fail('Já existe uma limpeza em curso.',409);
  if(!plan||input?.planId!==plan.id||now()>plan.expires)throw fail('A análise expirou. Analisa outra vez.');
  const ids=Array.isArray(input.ids)?[...new Set(input.ids)]:[],chosen=plan.items.filter(i=>ids.includes(i.id));
  if(!chosen.length||chosen.length!==ids.length)throw fail('Escolhe o que queres limpar.');
  const reviewed=plan;
  if(!await confirm(chosen))return {cancelled:true};
  if(plan!==reviewed)throw fail('A análise mudou. Analisa outra vez.');
  plan=null;
  return start('clean',async current=>{
   const list=await rules(),open=await names(),before=await freeBytes().catch(()=>null);current.total=chosen.length;const results=[];
   for(const item of chosen){
    current.label=item.label;let bytes=0,files=0,skipped=0;
    if(item.id==='recycle'){try{await recycleBin.empty();bytes=item.bytes;files=item.files;current.bytes+=bytes;current.files+=files}catch{skipped=item.files}}
    else{
     const rule=list.find(r=>r.id===item.id);
     if(isOpen(rule,open)){results.push({id:item.id,label:item.label,bytes:0,files:0,skipped:item.files,state:'open'});current.done++;continue}
     const limit=rule.minAge?now()-rule.minAge:Infinity;
     for(const root of rule.roots){
      const folders=[];
      await walkFiles(root,async(file,s)=>{if(s.mtimeMs>limit)return;try{await fs.unlink(file);bytes+=s.size;files++;current.bytes+=s.size;current.files++}catch{skipped++}},{signal:current.controller.signal,onFolder:f=>folders.push(f)});
      // Deepest first. rmdir refuses folders that still hold something.
      folders.sort((a,b)=>b.length-a.length);
      for(const f of folders){if(rule.minAge){try{if((await fs.lstat(f)).birthtimeMs>limit)continue}catch{continue}}await fs.rmdir(f).catch(()=>{})}
     }
    }
    results.push({id:item.id,label:item.label,bytes,files,skipped,state:skipped&&!files?'failed':skipped?'partial':'done'});current.done++;
   }
   const after=await freeBytes().catch(()=>null);
   const summary={id:current.id,at:new Date(now()).toISOString(),bytes:current.bytes,files:current.files,freeBefore:before,freeAfter:after,items:results};
   await record(summary).catch(()=>{});return summary;
  });
 }
 return {scan,run,status,history,busy,record,cancel(){if(busy())job.controller.abort();return status()}};
}
