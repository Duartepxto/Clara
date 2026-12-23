import {randomUUID} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {fs} from './disk.mjs';
import path from 'node:path';
import {cloudFolder,walkFiles} from './clean-engine.mjs';

// Large and repeated files among the user's own folders. App data and hidden
// folders are left out on purpose: removing those can break an application.
const BIG=100*1024**2,DUP=2*1024**2,TOP=150,PLAN_LIFETIME=30*60000;
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const kinds=[['video',/\.(mp4|mov|mkv|avi|wmv|webm|m4v|mxf)$/i],['image',/\.(jpe?g|png|gif|webp|heic|tiff?|psd|raw|cr2|nef|arw)$/i],['audio',/\.(mp3|wav|flac|m4a|aac|ogg)$/i],['archive',/\.(zip|rar|7z|tar|gz|iso)$/i],['installer',/\.(exe|msi|msix|appx)$/i]];
const kindOf=name=>kinds.find(([,re])=>re.test(name))?.[0]||'other';
function createHasher(signal){
 const worker=new Worker(new URL('./hash-worker.mjs',import.meta.url)),waiting=new Map();let next=0;worker.unref();
 const stop=()=>{for(const w of waiting.values())w.reject(Error('Interrompido.'));waiting.clear();void worker.terminate()};
 worker.on('message',m=>{const w=waiting.get(m.id);if(!w)return;if(m.seen)w.seen(m.seen);if(m.value){waiting.delete(m.id);w.resolve(m.value)}else if(m.error){waiting.delete(m.id);w.reject(Error(m.error))}});
 worker.on('error',stop);signal.addEventListener('abort',stop,{once:true});
 return {stop,hash:(file,end,seen)=>new Promise((resolve,reject)=>{if(signal.aborted)return reject(Error('Interrompido.'));const id=++next;waiting.set(id,{resolve,reject,seen});worker.postMessage({id,file,end})})};
}

export function createPersonalFiles({home=process.env.USERPROFILE,recycle=null,confirm=null,now=Date.now}={}){
 let job=null,plan=null;
 const status=()=>{if(!job)return null;const {controller,...rest}=job;return rest};
 async function roots(){
  if(!home)return [];
  const entries=await fs.readdir(home,{withFileTypes:true});
  const folders=[];for(const e of entries)if(e.isDirectory()&&!e.isSymbolicLink()||e.isSymbolicLink()&&await cloudFolder(path.join(home,e.name)))folders.push(e);
  return folders.filter(e=>!e.name.startsWith('.')&&!/^(AppData|node_modules)$/i.test(e.name)).map(e=>path.join(home,e.name));
 }
 const skip=name=>/^(node_modules|\.git|\.gradle|\.venv|venv)$/i.test(name);
 async function scan(){
  if(job?.phase==='running')throw fail('Já existe uma procura em curso.',409);
  const current=job={id:randomUUID(),phase:'running',label:'A percorrer as tuas pastas',files:0,bytes:0,done:0,total:0,result:null,error:null,controller:new AbortController()};
  const signal=current.controller.signal;
  (async()=>{try{
   const big=[],sizes=new Map(),list=await roots();current.total=list.length;
   for(const root of list){
    current.label=path.basename(root);
    await walkFiles(root,(file,s)=>{
     current.files++;current.bytes+=s.size;
     // Cloud-only files report no allocated blocks: they take no space here.
     if(s.blocks===0||s.size<DUP||s.nlink!==1)return;
     const item={path:file,name:path.basename(file),folder:path.dirname(file),bytes:s.size,modifiedAt:s.mtime.toISOString(),stamp:s.mtimeMs,kind:kindOf(file)};
     if(s.size>=BIG)big.push(item);
     const group=sizes.get(s.size);if(group)group.push(item);else sizes.set(s.size,[item]);
    },{signal,skip,cloud:true});current.done++;
   }
   big.sort((a,b)=>b.bytes-a.bytes);
   const suspects=[...sizes.values()].filter(g=>g.length>1).sort((a,b)=>b[0].bytes*(b.length-1)-a[0].bytes*(a.length-1)).slice(0,300);
   // The largest files can be used right away; exact copies arrive as they are confirmed.
   const known=new Map(),publish=f=>{let row=known.get(f.path);if(!row){row={...f,id:randomUUID()};known.set(f.path,row);plan.files.push(row)}const {stamp,...open}=row;return open};
   const own=plan={id:randomUUID(),expires:now()+PLAN_LIFETIME,files:[],groups:[],gone:new Set()};
   current.result={planId:own.id,big:big.slice(0,TOP).map(publish),bigCount:big.length,duplicates:[]};
   current.label='A comparar cópias';current.done=0;current.total=suspects.length;current.compared=0;
   const split=async(group,end)=>{const by=new Map(),queue=[...group];const work=async()=>{for(let f;f=queue.shift();){try{const k=await hasher.hash(f.path,end,n=>{current.compared+=n});by.set(k,[...(by.get(k)||[]),f])}catch{}}};await Promise.all([work(),work()]);if(signal.aborted)throw fail('Interrompido.');return [...by.values()].filter(g=>g.length>1)};
   const hasher=createHasher(signal);
   try{for(const group of suspects){
    for(const near of await split(group,65535))for(const equal of await split(near)){
     const left=equal.filter(f=>!own.gone.has(f.path)).sort((x,y)=>x.stamp-y.stamp);if(left.length<2)continue;
     const files=left.map(publish);own.groups.push(files.map(f=>f.id));current.result.duplicates.push({bytes:files[0].bytes,wasted:files[0].bytes*(files.length-1),files});
    }
    current.done++;
   }}finally{hasher.stop()}
   own.expires=now()+PLAN_LIFETIME;current.phase='complete';
  }catch(e){current.phase=signal.aborted?'cancelled':'error';current.error=signal.aborted?null:e.message}})();
  return status();
 }
 async function remove(input){
  if(!recycle||!confirm)throw fail('A Reciclagem está disponível na aplicação Windows.',403);
  if(!plan||input?.planId!==plan.id||now()>plan.expires)throw fail('A lista expirou. Procura outra vez.');
  const ids=Array.isArray(input.ids)?[...new Set(input.ids)]:[],files=plan.files.filter(f=>ids.includes(f.id));
  if(!files.length||files.length!==ids.length)throw fail('Escolhe ficheiros da lista atual.');
  if(plan.groups.some(g=>g.every(id=>ids.includes(id))))throw fail('Deixa pelo menos uma cópia de cada ficheiro repetido.');
  if(!await confirm({count:files.length,bytes:files.reduce((n,f)=>n+f.bytes,0),names:files.slice(0,8).map(f=>f.name)}))return {cancelled:true};
  const items=[];
  for(const f of files){
   let state='skipped';
   try{const s=await fs.lstat(f.path);if(s.isFile()&&s.size===f.bytes&&s.mtimeMs===f.stamp){try{await recycle(f.path);state='recycled'}catch{state='failed'}}}catch{}
   items.push({id:f.id,name:f.name,bytes:f.bytes,state});
  }
  for(const f of files)if(items.find(i=>i.id===f.id).state==='recycled')plan.gone.add(f.path);
  const gone=new Set(items.filter(i=>i.state==='recycled').map(i=>i.id));
  plan.files=plan.files.filter(f=>!gone.has(f.id));plan.groups=plan.groups.map(g=>g.filter(id=>!gone.has(id))).filter(g=>g.length>0);
  if(job?.result){job.result.big=job.result.big.filter(f=>!gone.has(f.id));job.result.duplicates=job.result.duplicates.map(g=>{const left=g.files.filter(f=>!gone.has(f.id));return {...g,files:left,wasted:g.bytes*(left.length-1)}}).filter(g=>g.files.length>1)}
  return {items,bytes:items.filter(i=>i.state==='recycled').reduce((n,i)=>n+i.bytes,0),result:job?.result||null};
 }
 return {scan,remove,status,cancel(){if(job?.phase==='running')job.controller.abort();return status()}};
}
