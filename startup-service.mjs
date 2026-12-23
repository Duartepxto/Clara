import {execFile} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdir,readFile,rename,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';

// Startup changes only flip the per-user approval switch (as Task Manager does).
// Every change is confirmed natively, written to a journal and can be reverted.
const MAX_HISTORY=60;
const manageable=new Set(['user-run','user-folder']);
const error=(message,status=400)=>Object.assign(Error(message),{status});
const label=name=>String(name).replace(/\.lnk$/i,'').replace(/_[0-9A-F]{16,}$/i,'').replace(/AutoLaunch$/,'').replace(/([a-z])([A-Z])/g,'$1 $2').trim()||String(name);

export function windowsStartup({scriptsDir=process.env.CLARA_SCRIPTS_DIR||path.join(process.cwd(),'scripts')}={}){
 const run=args=>new Promise((resolve,reject)=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(scriptsDir,'windows-startup.ps1'),...args],{windowsHide:true,timeout:20000,maxBuffer:2*1024*1024,encoding:'utf8'},(err,stdout)=>{
  if(err)return reject(error('O Windows não permitiu concluir a leitura do arranque.',502));
  try{resolve(JSON.parse(stdout.replace(/^﻿/,'')))}catch{reject(error('Resposta inesperada do Windows.',502))}
 }));
 return {
  list:async()=>{const value=await run(['-Action','list']);return (Array.isArray(value.items)?value.items:value.items?[value.items]:[]).map(item=>({...item,label:label(item.name)}))},
  set:(scope,name,enabled)=>run(['-Action','set','-Scope',scope,'-Name',name,'-Enabled',enabled?'1':'0'])
 };
}

export function createStartupService({dataDir,adapter,confirm,now=Date.now}){
 const journal=path.join(dataDir,'startup-actions.json');
 let busy=false;
 async function exclusive(task){if(busy)throw error('Já existe uma alteração de arranque em curso.');busy=true;try{return await task()}finally{busy=false}}
 async function read(){
  try{
   const parsed=JSON.parse(await readFile(journal,'utf8'));
   if(parsed?.version!==1||!Array.isArray(parsed.actions))throw Error();
   return parsed.actions.filter(a=>a&&typeof a.id==='string'&&manageable.has(a.scope)&&typeof a.name==='string'&&typeof a.before==='boolean'&&typeof a.after==='boolean').slice(0,MAX_HISTORY);
  }catch(err){if(err.code==='ENOENT')return [];throw error('Não foi possível ler o histórico de arranque.')}
 }
 async function save(actions){
  await mkdir(dataDir,{recursive:true});
  const temporary=journal+'.'+randomUUID()+'.tmp';
  try{await writeFile(temporary,JSON.stringify({version:1,actions:actions.slice(0,MAX_HISTORY)}),{flag:'wx'});await rename(temporary,journal)}
  catch{throw error('Não foi possível guardar o histórico de arranque.')}
  finally{await unlink(temporary).catch(()=>{})}
 }
 const publicHistory=actions=>actions.map((a,i)=>({...a,label:label(a.name),canUndo:a.kind==='set'&&a.state==='applied'&&!actions.slice(0,i).some(b=>b.scope===a.scope&&b.name===a.name)}));
 async function list(){return {capturedAt:new Date(now()).toISOString(),items:await adapter.list()}}
 async function change(entry,enabled,kind,source){
  const actions=await read();
  const action={id:randomUUID(),kind,source,at:new Date(now()).toISOString(),scope:entry.scope,name:entry.name,before:entry.enabled,after:enabled,state:'pending'};
  await save([action,...actions]);
  try{const result=await adapter.set(entry.scope,entry.name,enabled);action.state=result?.enabled===enabled?'applied':'conflict'}
  catch{action.state='failed'}
  const next=[action,...actions];await save(next);
  return {action:publicHistory(next)[0],items:await adapter.list(),history:publicHistory(next)};
 }
 async function set(input){
  return exclusive(async()=>{
   const id=String(input?.id||''),enabled=input?.enabled;
   if(typeof enabled!=='boolean')throw error('Indica se a entrada deve iniciar com o Windows.');
   const entry=(await adapter.list()).find(item=>item.id===id);
   if(!entry)throw error('A entrada de arranque já não existe. Atualiza a lista.');
   if(!manageable.has(entry.scope))throw error('Esta entrada é gerida para todos os utilizadores e requer as ferramentas do Windows.',403);
   if(entry.enabled===enabled)return {unchanged:true,items:await adapter.list(),history:publicHistory(await read())};
   if(!await confirm(enabled?'enable':'disable',{...entry,label:label(entry.name)}))return {cancelled:true};
   return change(entry,enabled,'set');
  });
 }
 async function undo(id){
  return exclusive(async()=>{
   const actions=publicHistory(await read());
   const original=actions.find(a=>a.id===id);
   if(!original?.canUndo)throw error('Esta alteração já não pode ser revertida.');
   const entry=(await adapter.list()).find(item=>item.scope===original.scope&&item.name===original.name);
   if(!entry)throw error('A entrada de arranque já não existe.');
   if(entry.enabled!==original.after)throw error('O estado atual já foi alterado fora da Clara.');
   if(!await confirm('undo',{...entry,label:label(entry.name),after:original.before}))return {cancelled:true};
   return change(entry,original.before,'undo',id);
  });
 }
 async function history(){return publicHistory(await read())}
 return {list,set,undo,history};
}
