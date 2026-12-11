import {promises as fs} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
let current=null;
const MAX_ENTRIES=120000,MAX_MS=90000;
function failure(message){return Object.assign(Error(message),{status:400})}
function publicJob(){if(!current)return null;const {controller,startedClock,...job}=current;return job}
export const getStorageScan=publicJob;
export function cancelStorageScan(id){if(id==null||current?.id===id)current?.controller.abort();return publicJob()}
export async function startStorageScan(input){
 if(current?.phase==='running')throw failure('Já existe uma análise em curso.');
 if(typeof input.source!=='string'||!path.win32.isAbsolute(input.source)||!/^([a-z]:)[\\/]/i.test(input.source)||input.source.includes('\0'))throw failure('Escolhe uma pasta local do Windows.');
 const source=await fs.realpath(input.source);if(!(await fs.stat(source)).isDirectory())throw failure('Escolhe uma pasta existente.');
 const job=current={id:randomUUID(),source,phase:'running',stage:'A medir pastas e ficheiros',entries:0,files:0,directories:0,bytes:0,skipped:0,partial:false,pct:0,startedAt:new Date().toISOString(),startedClock:Date.now(),controller:new AbortController(),result:null};
 async function walk(full,depth=0){
  const node={name:path.basename(full)||full,path:full,directory:true,bytes:0,children:[]};
  if(job.controller.signal.aborted)throw Error('Cancelado');
  if(job.entries>=MAX_ENTRIES||Date.now()-job.startedClock>MAX_MS||depth>32){job.partial=true;node.unread=true;return node}
  let entries;try{entries=await fs.readdir(full,{withFileTypes:true})}catch{job.skipped++;node.unread=true;return node}
  for(const entry of entries){
   if(job.controller.signal.aborted)throw Error('Cancelado');
   if(job.entries>=MAX_ENTRIES||Date.now()-job.startedClock>MAX_MS){job.partial=true;node.unread=true;break}
   job.entries++;const filename=path.join(full,entry.name);
   if(entry.isSymbolicLink()){job.skipped++;continue}
   try{
    if(entry.isDirectory()){job.directories++;const child=await walk(filename,depth+1);node.bytes+=child.bytes;node.children.push(child)}
    else if(entry.isFile()){const stat=await fs.lstat(filename);if(stat.isSymbolicLink()){job.skipped++;continue}job.files++;job.bytes+=stat.size;node.bytes+=stat.size;node.children.push({name:entry.name,path:filename,directory:false,bytes:stat.size})}
   }catch(error){if(job.controller.signal.aborted)throw error;job.skipped++}
   // Yield to window/HTTP operations while walking a large directory.
   if(job.entries%100===0)await new Promise(resolve=>setImmediate(resolve));
  }
  node.children.sort((a,b)=>b.bytes-a.bytes);return node;
 }
 function compact(node,budget){if(!node.directory)return node;const kept=[];let omittedBytes=0,omittedCount=0;for(const child of node.children){if(kept.length>=60||budget.count>=6000){omittedBytes+=child.bytes;omittedCount++;continue}budget.count++;kept.push(compact(child,budget))}return {...node,children:kept,omittedBytes,omittedCount}}
 (async()=>{try{const tree=await walk(source);job.result=compact(tree,{count:0});job.partial=job.partial||job.skipped>0;job.phase='complete';job.stage=job.partial?'Leitura concluída com limitações':'Leitura concluída';job.pct=100}catch(error){job.phase=job.controller.signal.aborted?'cancelled':'error';job.stage=job.phase==='cancelled'?'Análise interrompida':'Não foi possível concluir a análise';job.error=job.phase==='error'?error.message:null}finally{job.finishedAt=new Date().toISOString()}})();
 return publicJob();
}
