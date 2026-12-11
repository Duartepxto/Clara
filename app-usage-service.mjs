import {mkdir,readFile,rename,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {HISTORY_DAYS,SAMPLE_INTERVAL,uniqueAppLocations,recordUsage,summarizeUsage} from './app-usage-model.js';

export function createAppUsageService({dataDir,readApps,readProcesses,now=Date.now}){
 const file=path.join(dataDir,'app-usage.json');
 const refreshAfter=15*60_000;
 let state=null,inventory=null,inventoryAt=null,pending=Promise.resolve(),timer=null,sampling=false,issue='',unreadable=false;
 const serial=task=>{const next=pending.then(task);pending=next.catch(()=>{});return next;};
 const defaults=()=>({version:1,enabled:false,days:[]});
 async function load(){
  if(state)return;
  try{
   const value=JSON.parse(await readFile(file,'utf8'));
   if(value?.version!==1||typeof value.enabled!=='boolean'||!Array.isArray(value.days)||value.days.length>HISTORY_DAYS||value.days.some(day=>typeof day?.day!=='string'||!Number.isInteger(day.reads)||typeof day.apps!=='object'||!day.apps))throw Error('Formato inválido');
   state=value;
  }catch(error){
   state=defaults();
   if(error.code!=='ENOENT'){unreadable=true;issue='Não foi possível ler o histórico de observação. Podes limpar o histórico para começar novamente.';}
  }
 }
 async function save(next){
  await mkdir(dataDir,{recursive:true});
  const temporary=file+'.'+randomUUID()+'.tmp';
  try{await writeFile(temporary,JSON.stringify(next),{flag:'wx',flush:true});await rename(temporary,file);}
  finally{await unlink(temporary).catch(()=>{});}
  state=next;
  unreadable=false;
 }
 function retainedDays(){
  const date=new Date(now());
  const today=date.toISOString().slice(0,10);
  date.setUTCDate(date.getUTCDate()-(HISTORY_DAYS-1));
  const cutoff=date.toISOString().slice(0,10);
  return state.days.filter(day=>day.day>=cutoff&&day.day<=today);
 }
 function metadata(){
  const days=retainedDays();
  return {enabled:state.enabled,days:days.length,reads:days.reduce((sum,day)=>sum+day.reads,0),first:days[0]?.day||null,last:days.at(-1)?.day||null,issue,unreadable};
 }
 function snapshot(apps){return {usage:metadata(),items:summarizeUsage(apps,state.days,now())};}
 async function refresh(){
  inventory=await readApps();inventoryAt=now();
  return inventory;
 }
 async function sample(){
  if(sampling)return;
  sampling=true;
  try{await serial(async()=>{
   await load();
   if(!state.enabled)return;
   let data;
   if(inventoryAt===null||now()-inventoryAt>=refreshAfter)data=await refresh();
   else data=await readProcesses();
   if(!Array.isArray(data.runningPaths)||!data.runningPaths.length)throw Error('O Windows não devolveu caminhos de processos utilizáveis nesta leitura.');
   const days=recordUsage(structuredClone(state.days),uniqueAppLocations(inventory.apps),data.runningPaths,now());
   await save({...state,days});
   issue='';
  });}catch{issue='Uma leitura de utilização falhou. A cobertura não inclui essa leitura.';}
  finally{sampling=false;}
 }
 function schedule(){
  clearInterval(timer);timer=null;
  if(state.enabled){timer=setInterval(()=>void sample(),SAMPLE_INTERVAL);timer.unref();}
 }
 async function init(){return serial(async()=>{
  await load();
  const days=retainedDays();
  if(!unreadable&&days.length!==state.days.length){
   try{await save({...state,days});}
   catch{issue='Não foi possível limpar as observações antigas.';}
  }
  schedule();
 });}
 async function configure(enabled){
  if(typeof enabled!=='boolean')throw Error('Escolhe ativar ou pausar a observação.');
  await serial(async()=>{await load();if(unreadable)throw Error(issue);await save({...state,enabled});schedule();});
  return status();
 }
 async function clear(){
  await serial(async()=>{await load();await save({...state,days:[]});issue='';});
  return status();
 }
 async function status(){return serial(async()=>{await load();return snapshot(inventory?.apps||[]);});}
 async function apps(){return serial(async()=>{
  await load();
  const data=await refresh();
  const summary=snapshot(data.apps);
  const {runningPaths,...publicData}=data;
  return {...publicData,usage:summary.usage,apps:data.apps.map((app,index)=>({...app,usage:summary.items[index]}))};
 });}
 return {init,configure,clear,status,apps};
}
