import {execFile} from 'node:child_process';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {validatePackageIds} from './environment-profile.js';

export function createPackageService({dataDir,platform=process.platform,run}={}){
 const execute=run||((args,timeout=600000)=>new Promise((resolve,reject)=>execFile('winget.exe',args,{windowsHide:true,timeout,maxBuffer:2*1024*1024,encoding:'utf8'},(error,stdout,stderr)=>{const output=(stdout+'\n'+stderr).replace(/\x1b\[[0-9;]*[a-zA-Z]/g,'').trim();if(error)reject(Error(output.slice(-2000)||'O WinGet não conseguiu concluir. Confirma que está instalado e disponível nesta conta.'));else resolve(output)})));
 let job=null;
 function supported(){if(platform!=='win32')throw Error('A gestão por WinGet requer Windows.')}
 function status(){return job?structuredClone(job):null}
 async function exportPackages(){
  supported();await fs.mkdir(dataDir,{recursive:true});const output=path.join(dataDir,'winget-'+randomUUID()+'.json');
  await execute(['export','--output',output,'--source','winget','--include-versions','--disable-interactivity'],120000);
  if((await fs.stat(output)).size>1000000)throw Error('O inventário WinGet ultrapassa o limite de 1 MB.');
  const data=JSON.parse((await fs.readFile(output,'utf8')).replace(/^\uFEFF/,''));
  const ids=(data.Sources||[]).flatMap(source=>(source.Packages||[]).map(item=>item.PackageIdentifier));
  return {packages:validatePackageIds(ids),capturedAt:new Date().toISOString()};
 }
 function start(ids,confirmed){
  supported();if(confirmed!==true)throw Error('Revê a lista de aplicações antes de instalar.');
  if(job?.phase==='running')throw Error('Já existe uma instalação em curso.');
  const packages=validatePackageIds(ids);if(!packages.length||packages.length>20)throw Error('Seleciona entre 1 e 20 aplicações por lote.');
  job={id:randomUUID(),phase:'running',startedAt:new Date().toISOString(),stopRequested:false,processed:0,items:packages.map(id=>({id,status:'queued',output:''}))};const current=job;
  (async()=>{for(const item of current.items){
   if(current.stopRequested){item.status='skipped';continue}
   current.current=item.id;item.status='running';
   try{item.output=(await execute(['install','--id',item.id,'--exact','--source','winget','--no-upgrade','--disable-interactivity'])).slice(-2000);item.status='complete'}catch(error){item.status='error';item.output=error.message.slice(-2000)}
   current.processed++;
  }current.phase=current.stopRequested?'cancelled':current.items.some(item=>item.status==='error')?'partial':'complete';current.finishedAt=new Date().toISOString();current.current=null})().catch(error=>{current.phase='error';current.error=error.message});
  return status();
 }
 function stop(id){if(job?.phase==='running'&&(id==null||job.id===id))job.stopRequested=true;return status()}
 return {exportPackages,start,status,stop};
}
