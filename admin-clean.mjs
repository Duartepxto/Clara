import {execFile} from 'node:child_process';
import path from 'node:path';
const fail=(message,status=400)=>Object.assign(Error(message),{status});
export const adminParts=Object.freeze([
 {id:'updates',flag:'-Updates',label:'Restos do Windows Update',note:'Instaladores de atualizações já descarregados.'},
 {id:'temporary',flag:'-Temporary',label:'Temporários do sistema',note:'Sem uso há mais de 3 dias.'},
 {id:'dumps',flag:'-Dumps',label:'Falhas do sistema',note:'Registos de ecrãs azuis. Guarda-os se estás a investigar um.'},
 {id:'delivery',flag:'-Delivery',label:'Otimização da Entrega',note:'Cópias de atualizações partilhadas com outros PCs.'}
]);
// Asks Windows for administrator rights for one fixed script and waits for it.
const elevate=flags=>new Promise((resolve,reject)=>{
 const script=path.join(process.env.CLARA_SCRIPTS_DIR||path.join(process.cwd(),'scripts'),'windows-admin-clean.ps1').replaceAll("'","''");
 const command=`try{$p=Start-Process powershell.exe -Verb RunAs -WindowStyle Hidden -Wait -PassThru -ArgumentList '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "${script}" ${flags.join(' ')}';Write-Output $p.ExitCode}catch{Write-Output 'refused'}`;
 execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,timeout:20*60000,encoding:'utf8'},(err,out)=>err?reject(fail('O Windows não concluiu a limpeza.',502)):resolve(out.trim()));
});
export function createAdminCleaner({confirm=null,record=async()=>{},run=elevate}={}){
 let job=null;
 return {
  parts:()=>adminParts.map(({flag,...part})=>part),status:()=>job,busy:()=>job?.phase==='running',
  async start(input){
   if(!confirm)throw fail('Esta limpeza está disponível na aplicação Windows.',403);
   if(job?.phase==='running')throw fail('A limpeza do Windows já está em curso.',409);
   const ids=Array.isArray(input?.ids)?[...new Set(input.ids)]:[],parts=adminParts.filter(p=>ids.includes(p.id));if(!parts.length||parts.length!==ids.length)throw fail('Escolhe o que queres limpar.');
   if(!await confirm(parts))return {cancelled:true};
   const current=job={phase:'running',bytes:null,error:null};
   (async()=>{try{
    const out=await run(parts.map(p=>p.flag)),mb=Number(out);
    if(out==='refused'){current.phase='cancelled';return}
    if(!Number.isInteger(mb)||mb<0)throw fail('O Windows não deu permissões de administrador.');
    current.bytes=mb*1024**2;current.phase='complete';await record(current.bytes,parts).catch(()=>{});
   }catch(e){current.phase='error';current.error=e.message}})();
   return job;
  }
 };
}
