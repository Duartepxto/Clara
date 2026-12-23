import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {scriptArgs} from './windows-care.mjs';
// Runs the read-only listing script and hands over each line as it arrives.
export function readDisk(mode,jobs,onLine,signal){
 return new Promise((resolve,reject)=>{
  if(signal?.aborted)return reject(Error('Interrompido.'));
  const child=spawn('powershell.exe',[...scriptArgs('windows-disk.ps1'),'-Mode',mode],{windowsHide:true,stdio:['pipe','pipe','ignore']});
  let ended=false;const stop=()=>child.kill();signal?.addEventListener('abort',stop,{once:true});
  createInterface({input:child.stdout,crlfDelay:Infinity}).on('line',line=>{if(line==='Z')ended=true;else onLine(line.split('\t'))}).on('close',()=>{signal?.removeEventListener('abort',stop);ended?resolve():reject(Error(signal?.aborted?'Interrompido.':'O Windows interrompeu a leitura do disco.'))});
  child.once('error',reject);child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify({jobs})+'\n');
 });
}
// Totals for several folders. Folders the listing could not open (such as very
// long paths) are tried again one file at a time by the caller's walker.
export function createMeasure(walk){
 return async(jobs,onTotal,signal)=>{
  const totals=new Map(jobs.map(j=>[j.id,{bytes:0,files:0}])),retry=[];
  await readDisk('measure',jobs.map(j=>({id:String(j.id),root:j.root,before:Number.isFinite(j.before)?new Date(j.before).toISOString():null})),([kind,id,a,b])=>{
   if(kind==='S')retry.push([Number(id),a]);else if(kind==='P'||kind==='E'){totals.set(Number(id),{bytes:Number(a),files:Number(b)});onTotal(totals,Number(id))}
  },signal);
  for(const [id,folder] of retry){const job=jobs.find(j=>j.id===id),t=totals.get(id);if(job)await walk(folder,(_f,s)=>{if(s.mtimeMs<=(job.before??Infinity)){t.bytes+=s.size;t.files++}},{signal})}
  onTotal(totals,null);return totals;
 };
}
