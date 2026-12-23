import {fs} from './disk.mjs';
import path from 'node:path';
import {readDisk} from './disk-reader.mjs';
import {randomUUID} from 'node:crypto';
let current=null;
function failure(message){return Object.assign(Error(message),{status:400})}
function publicJob(){if(!current)return null;const {controller,startedClock,...job}=current;return job}
export const getStorageScan=publicJob;
export function cancelStorageScan(id){if(id==null||current?.id===id)current?.controller.abort();return publicJob()}
export async function startStorageScan(input){
 if(current?.phase==='running')throw failure('Já existe uma análise em curso.');
 if(typeof input.source!=='string'||!path.win32.isAbsolute(input.source)||!/^([a-z]:)[\\/]/i.test(input.source)||input.source.includes('\0'))throw failure('Escolhe uma pasta local do Windows.');
 const source=await fs.realpath(input.source);if(!(await fs.stat(source)).isDirectory())throw failure('Escolhe uma pasta existente.');
 const job=current={id:randomUUID(),source,phase:'running',stage:'A medir pastas e ficheiros',entries:0,files:0,directories:0,bytes:0,skipped:0,partial:false,pct:0,startedAt:new Date().toISOString(),startedClock:Date.now(),controller:new AbortController(),result:null};
 // Folders arrive one by one from the listing script; totals go up at the end.
 async function walk(root){
  const node=(full,parent)=>({name:path.basename(full)||full,path:full,directory:true,bytes:0,children:[],parent});
  const top=node(root,null),all=[top],byPath=new Map([[root.toLowerCase(),top]]);let current=top;
  const find=full=>{const key=full.toLowerCase(),known=byPath.get(key);if(known)return known;const up=path.dirname(full),parent=up===full?top:find(up),made=node(full,parent);parent.children.push(made);byPath.set(key,made);all.push(made);return made};
  await readDisk('tree',[{id:'0',root}],([kind,a,b,c])=>{
   if(kind==='D'){current=find(a);current.bytes=Number(b);current.own=Number(b);current.count=Number(c);job.directories++;job.files+=current.count;job.entries+=current.count+1;job.bytes+=current.bytes}
   else if(kind==='F'){const bytes=Number(b);current.children.push({name:a,path:path.join(current.path,a),directory:false,bytes});current.own-=bytes;current.count--}
   else if(kind==='S'){job.skipped++;find(b).unread=true}
   else if(kind==='L')job.skipped++;
  },job.controller.signal);
  for(let k=all.length-1;k>=0;k--){const n=all[k];n.smallBytes=Math.max(0,n.own||0);n.smallCount=Math.max(0,n.count||0);if(n.parent)n.parent.bytes+=n.bytes;delete n.parent;delete n.own;delete n.count;n.children.sort((x,y)=>y.bytes-x.bytes)}
  return top;
 }
 // Level by level, so one large folder cannot use up the room of the others.
 function compact(root,room=6000){
  const copy=({smallBytes,smallCount,children,...rest})=>({...rest,...(rest.directory?{children:[],omittedBytes:smallBytes||0,omittedCount:smallCount||0}:{})}),result=copy(root),queue=[[root,result]];
  for(let k=0;k<queue.length;k++){const [from,to]=queue[k];for(const child of from.children){if(to.children.length>=60||room<=0){to.omittedBytes+=child.bytes;to.omittedCount++;continue}room--;const kept=copy(child);to.children.push(kept);if(child.directory)queue.push([child,kept])}}
  return result;
 }
 (async()=>{try{const tree=await walk(source);job.result=compact(tree);job.partial=job.partial||job.skipped>0;job.phase='complete';job.stage=job.partial?'Leitura concluída com limitações':'Leitura concluída';job.pct=100}catch(error){job.phase=job.controller.signal.aborted?'cancelled':'error';job.stage=job.phase==='cancelled'?'Análise interrompida':'Não foi possível concluir a análise';job.error=job.phase==='error'?error.message:null}finally{job.finishedAt=new Date().toISOString()}})();
 return publicJob();
}
