import {execFile} from 'node:child_process';
import path from 'node:path';
import {promisify} from 'node:util';

const exec=promisify(execFile);
const guid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const gameKey='HKCU\\Software\\Microsoft\\GameBar';
const buildKey='HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';

export const schemes={
 balanced:'381b4222-f694-41f0-9685-ff5bb260df2e',
 performance:'8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c',
 saver:'a1841308-3541-4fab-bc81-f71556f20b4a'
};

export function createWindowsTuning({systemRoot=process.env.SystemRoot||'C:\\Windows'}={}){
 const tool=(name,args)=>exec(path.join(systemRoot,'System32',name),args,{windowsHide:true,timeout:6000,maxBuffer:64*1024}).then(result=>result.stdout);
 const reg=args=>tool('reg.exe',args);
 const power=args=>tool('powercfg.exe',args);
 let windows11;
 async function requireGamingSupport(){
  windows11??=reg(['query',buildKey,'/v','CurrentBuildNumber']).then(text=>Number(text.match(/REG_SZ\s+(\d+)/)?.[1])>=22000).catch(()=>false);
  if(!await windows11)throw Error('Esta definição requer Windows 11.');
 }
 function toggle(name){return {
  async read(){
   await requireGamingSupport();
   // Query the key before treating a missing value as an unset preference.
   const text=await reg(['query',gameKey]);
   const row=text.split(/\r?\n/).find(line=>line.trim().split(/\s+/)[0].toLowerCase()===name.toLowerCase());
   if(!row)return null;
   const match=row.trim().match(/\sREG_DWORD\s+0x([01])$/i);
   if(!match)throw Error('O Windows devolveu um valor inesperado.');
   return Number(match[1]);
  },
  async write(value){
   await requireGamingSupport();
   if(value===null)await reg(['delete',gameKey,'/v',name,'/f']);
   else if(value===0||value===1)await reg(['add',gameKey,'/v',name,'/t','REG_DWORD','/d',String(value),'/f']);
   else throw Error('Valor de jogo inválido.');
  }
 };}
 return {
  gameMode:toggle('AutoGameModeEnabled'),
  controller:toggle('UseNexusForGameBarEnabled'),
  power:{
   async read(){
    const output=await power(['/getactivescheme']);
    const active=output.match(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/i)?.[0];
    if(!active)throw Error('Plano de energia ativo indisponível.');
    return active.toLowerCase();
   },
   async available(value){
    const output=await power(['/list']);
    return (output.toLowerCase().match(/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}/g)||[]).includes(value.toLowerCase());
   },
   async write(value){
    if(typeof value!=='string'||!guid.test(value)||!await this.available(value))throw Error('O plano de energia já não está disponível.');
    await power(['/setactive',value]);
   }
  }
 };
}
