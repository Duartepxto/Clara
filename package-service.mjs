import {execFile} from 'node:child_process';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {validatePackageIds} from './environment-profile.js';

const terminalPhases=new Set(['complete','partial','cancelled','error','interrupted']);
const itemStates=new Set(['queued','running','complete','error','skipped','unknown','present']);

function runWinGet(args,timeout=600000){
 return new Promise((resolve,reject)=>{
  execFile('winget.exe',args,{windowsHide:true,timeout,maxBuffer:2*1024*1024,encoding:'utf8'},(error,stdout,stderr)=>{
   const output=(stdout+'\n'+stderr).replace(/\x1b\[[0-9;]*[a-zA-Z]/g,'').trim();
   if(error)reject(Error(output.slice(-2000)||'O WinGet não conseguiu concluir. Confirma que está instalado e disponível nesta conta.'));
   else resolve(output);
  });
 });
}

function readJournal(input){
 if(input?.version!==1||!input.job)throw Error('Formato de histórico inválido.');
 const job=input.job;
 if(typeof job.id!=='string'||(job.phase!=='running'&&!terminalPhases.has(job.phase))||!Array.isArray(job.items)||!job.items.length||job.items.length>20)throw Error('Lote inválido no histórico.');
 validatePackageIds(job.items.map(item=>item.id));
 if(job.items.some(item=>!itemStates.has(item.status)||typeof item.output!=='string'))throw Error('Resultado inválido no histórico.');
 return job;
}

export function createPackageService({dataDir,platform=process.platform,run=runWinGet}={}){
 const journal=path.join(dataDir,'last-install.json');
 let job=null,loading=null,reconciling=false;
 const status=()=>job?structuredClone(job):null;
 const supported=()=>{if(platform!=='win32')throw Error('A gestão por WinGet requer Windows.');};

 function ready(){
  if(!loading)loading=(async()=>{
   try {
    const stored=readJournal(JSON.parse(await fs.readFile(journal,'utf8')));
    if(stored.phase==='running'){
     stored.phase='interrupted';
     stored.needsReview=true;
     stored.current=null;
     for(const item of stored.items){
      if(item.status==='running')item.status='unknown';
      if(item.status==='queued')item.status='skipped';
     }
    }
    job=stored;
   }catch(error){
    if(error.code!=='ENOENT')throw Error('Não foi possível ler o registo de instalações. Confirma o ficheiro last-install.json antes de iniciar outro lote.');
   }
  })().catch(error=>{loading=null;throw error;});
  return loading;
 }

 async function persist(value){
  await fs.mkdir(dataDir,{recursive:true});
  const temporary=journal+'.'+randomUUID()+'.tmp';
  try{
   await fs.writeFile(temporary,JSON.stringify({version:1,job:value}),{flag:'wx',flush:true});
   await fs.rename(temporary,journal);
  }finally{await fs.unlink(temporary).catch(()=>{});}
 }

 async function exportPackages(){
  supported();
  await fs.mkdir(dataDir,{recursive:true});
  const output=path.join(dataDir,'winget-'+randomUUID()+'.json');
  try{
   await run(['export','--output',output,'--source','winget','--include-versions','--disable-interactivity'],120000);
   if((await fs.stat(output)).size>1000000)throw Error('O inventário WinGet ultrapassa o limite de 1 MB.');
   const data=JSON.parse((await fs.readFile(output,'utf8')).replace(/^\uFEFF/,''));
   const ids=(data.Sources||[]).flatMap(source=>(source.Packages||[]).map(item=>item.PackageIdentifier));
   return {packages:validatePackageIds(ids),capturedAt:new Date().toISOString()};
  }finally{await fs.unlink(output).catch(()=>{});}
 }

 async function runQueue(current){
  try{
   for(const item of current.items){
    if(current.stopRequested){item.status='skipped';continue;}
    current.current=item.id;
    item.status='running';
    await persist(current);
    if(current.stopRequested){item.status='skipped';continue;}
    try{
     item.output=(await run(['install','--id',item.id,'--exact','--source','winget','--no-upgrade','--disable-interactivity'])).slice(-2000);
     item.status='complete';
    }catch(error){item.status='error';item.output=String(error.message||error).slice(-2000);}
    current.processed++;
    await persist(current);
   }
   const phase=current.stopRequested?'cancelled':current.items.some(item=>item.status==='error')?'partial':'complete';
   const finished={...current,phase,finishedAt:new Date().toISOString(),current:null};
   await persist(finished);
   job=finished;
  }catch{
   current.phase='interrupted';
   current.needsReview=true;
   current.error='A Clara perdeu acesso ao registo do lote. Verifica as instalações antes de iniciar outro.';
   current.current=null;
   for(const item of current.items){
    if(item.status==='running')item.status='unknown';
    if(item.status==='queued')item.status='skipped';
   }
  }
 }

 async function start(ids,confirmed){
  supported();
  if(confirmed!==true)throw Error('Revê a lista de aplicações antes de instalar.');
  const packages=validatePackageIds(ids);
  if(!packages.length||packages.length>20)throw Error('Seleciona entre 1 e 20 aplicações por lote.');
  await ready();
  if(job?.phase==='running')throw Error('Já existe uma instalação em curso.');
  if(job?.needsReview||reconciling)throw Error('Revê o lote interrompido antes de começar outro.');
  const previous=job;
  const current={id:randomUUID(),phase:'running',startedAt:new Date().toISOString(),stopRequested:false,processed:0,items:packages.map(id=>({id,status:'queued',output:''}))};
  job=current;
  try{await persist(current);}catch{job=previous;throw Error('Não foi possível guardar o lote. Nenhum instalador foi iniciado.');}
  void runQueue(current);
  return status();
 }

 function stop(id){
  if(job?.phase==='running'&&(id==null||job.id===id))job.stopRequested=true;
  return status();
 }

 async function reconcile(id,confirmed){
  supported();
  await ready();
  if(confirmed!==true||!job?.needsReview||job.id!==id||reconciling)throw Error('Confirma que os instaladores anteriores terminaram antes de rever este lote.');
  reconciling=true;
  try{
   const inventory=await exportPackages();
   const installed=new Set(inventory.packages.map(value=>value.toLowerCase()));
   const reviewed=structuredClone(job);
   for(const item of reviewed.items){
    if(item.status==='unknown'&&installed.has(item.id.toLowerCase()))item.status='present';
   }
   reviewed.needsReview=false;
   reviewed.reviewedAt=inventory.capturedAt;
   reviewed.error=null;
   await persist(reviewed);
   job=reviewed;
   return status();
  }finally{reconciling=false;}
 }

 return {ready,exportPackages,start,status,stop,reconcile};
}
