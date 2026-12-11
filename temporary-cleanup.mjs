import {randomUUID} from 'node:crypto';
import {lstat,realpath} from 'node:fs/promises';
import path from 'node:path';
import {inspectTemporaryFiles} from './maintenance-engine.mjs';

const MAX_ITEMS=60;
const PLAN_LIFETIME=10*60*1000;
const MIN_AGE=7*86400000;
const invalid=message=>Object.assign(Error(message),{status:400});
const samePath=(left,right)=>path.normalize(left).toLowerCase()===path.normalize(right).toLowerCase();
const fingerprint=stat=>[stat.dev,stat.ino,stat.size,stat.mtimeNs,stat.ctimeNs].map(String).join(':');

function isInside(root,full){
 const relative=path.relative(root,full);
 return !!relative&&!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep);
}

// Only the desktop main process supplies the system confirmation and recycle operation.
export function createTemporaryCleanup({root,confirm,recycle,now=Date.now}){
 let plan=null,busy=false;

 async function safeRoot(){
  if(!root||!path.isAbsolute(root))throw invalid('A pasta Temp do teu utilizador não está disponível.');
  const actual=await realpath(root);
  if(!samePath(actual,root)||!(await lstat(actual)).isDirectory())throw invalid('A pasta Temp aponta para outra localização. Usa a limpeza do Windows.');
  return actual;
 }

 async function inspect(candidate,rootPath){
  if(!isInside(rootPath,candidate))return null;
  const actual=await realpath(candidate);
  if(!samePath(actual,candidate)||!isInside(rootPath,actual))return null;
  const stat=await lstat(actual,{bigint:true});
  if(!stat.isFile()||stat.nlink!==1n||stat.ino===0n||Number(stat.mtimeMs)>now()-MIN_AGE)return null;
  return {bytes:Number(stat.size),identity:fingerprint(stat),modifiedAt:new Date(Number(stat.mtimeMs)).toISOString()};
 }

 async function review(){
  if(busy)throw invalid('Já existe uma revisão ou limpeza em curso.');
  busy=true;
  plan=null;
  try{
   const location=await safeRoot();
   const reading=await inspectTemporaryFiles({root:location,now:now(),sampleLimit:MAX_ITEMS});
   if(!reading.available)throw invalid(reading.note);
   const items=[];
   for(const sample of reading.samples){
    const info=await inspect(sample.path,location).catch(()=>null);
    if(info)items.push({id:randomUUID(),path:sample.path,name:sample.name,...info});
   }
   plan={id:randomUUID(),expires:now()+PLAN_LIFETIME,location,items};
   return {id:plan.id,expiresAt:new Date(plan.expires).toISOString(),partial:reading.partial,candidateFiles:reading.candidateFiles,
    items:items.map(({identity,...item})=>item)};
  }finally{busy=false;}
 }

 async function apply(input){
  if(busy)throw invalid('Já existe uma revisão ou limpeza em curso.');
  if(!plan||input?.planId!==plan.id||now()>=plan.expires)throw invalid('A revisão expirou. Lê os temporários novamente.');
  if(!Array.isArray(input.ids)||!input.ids.length||input.ids.length>MAX_ITEMS||new Set(input.ids).size!==input.ids.length)throw invalid('Seleciona ficheiros da revisão atual.');
  const items=plan.items.filter(item=>input.ids.includes(item.id));
  if(items.length!==input.ids.length)throw invalid('A seleção inclui ficheiros que não estão na revisão.');
  const reviewed=plan;
  busy=true;
  try{
   const accepted=await confirm({count:items.length,bytes:items.reduce((sum,item)=>sum+item.bytes,0)});
   if(!accepted)return {cancelled:true,items:[]};
   if(now()>=reviewed.expires)throw invalid('A revisão expirou durante a confirmação. Lê os temporários novamente.');
   const results=[];
   plan=null;
   for(const item of items){
    let state='skipped',reason='O ficheiro mudou ou já não está disponível.';
    try{
     const location=await safeRoot();
     const current=await inspect(item.path,location);
     if(samePath(reviewed.location,location)&&current?.identity===item.identity){
      try{await recycle(item.path);state='recycled';reason=null;}
      catch{state='failed';reason='O Windows recusou mover este ficheiro para a Reciclagem.';}
     }
    }catch{ /* The result already records that the file could not be verified. */ }
    results.push({id:item.id,name:item.name,path:item.path,bytes:item.bytes,state,reason});
   }
   return {cancelled:false,items:results};
  }finally{busy=false;}
 }

 return {review,apply};
}
