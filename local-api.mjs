import {windowsStartup} from './startup-service.mjs';
import {createCleaner,walkFiles} from './clean-engine.mjs';
import {createMeasure} from './disk-reader.mjs';
import {createPersonalFiles} from './personal-files.mjs';
import {createProcessControl,createUpdates,health,recycleBin,runningNames} from './windows-care.mjs';
import {createUninstaller} from './uninstall-service.mjs';
import {createAdminCleaner} from './admin-clean.mjs';
import {createPackageService} from './package-service.mjs';
import {telemetrySnapshot} from './telemetry-service.mjs';
import {browseFiles,saveRestartPlan,inspectRestartPlan} from './reinstall-service.mjs';
import {inspectAppFolders} from './app-review-service.mjs';
import {readDeviceInstallLog} from './driver-install-log.mjs';
import {createAppUsageService} from './app-usage-service.mjs';
import {inspectTemporaryFiles} from './maintenance-engine.mjs';
import {execFile,spawn} from 'node:child_process';
import {promises as fs} from 'node:fs';
import {randomBytes,randomUUID} from 'node:crypto';
import path from 'node:path';
import {planBackup,startBackup,getBackup,cancelBackup} from './backup-engine.mjs';
import {startStorageScan,getStorageScan,cancelStorageScan} from './storage-engine.mjs';
let saving=Promise.resolve(),maintenanceReading=null,investigationReading=null,driverReading=null;
const token=randomBytes(32).toString('hex');let reading=null,lastDiagnostics=null;
const dataDir=process.env.CLARA_DATA_DIR||path.join(process.cwd(),'.clara-data');
export const packageService=createPackageService({dataDir:path.join(dataDir,'packages')});
const allowedHosts=new Set(['127.0.0.1:4173','localhost:4173']);
const allowedOrigins=new Set(['http://127.0.0.1:4173','http://localhost:4173']);
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value))}
async function body(req,limit=12000){const chunks=[];let bytes=0;for await(const chunk of req){const buffer=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);bytes+=buffer.length;if(bytes>limit)throw Object.assign(Error('Pedido demasiado grande.'),{status:413});chunks.push(buffer)}try{return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}')}catch{throw Object.assign(Error('Pedido inválido.'),{status:400})}}
async function windows(kind){
 if(process.platform!=='win32')throw Error('Esta ligação local requer Windows.');
 return new Promise((resolve,reject)=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(process.env.CLARA_SCRIPTS_DIR||path.join(process.cwd(),'scripts'),kind==='investigate'?'windows-investigate.ps1':'windows-read.ps1'),...(kind==='investigate'?[]:['-Kind',kind])],{windowsHide:true,timeout:kind==='driver-updates'?180000:kind==='investigate'?90000:75000,maxBuffer:8*1024*1024,encoding:'utf8'},(err,stdout)=>{if(err)return reject(Error('O Windows não disponibilizou esta leitura. Tenta novamente na sessão local.'));try{resolve(JSON.parse(stdout.replace(/^\uFEFF/,'')))}catch{reject(Error('Não foi possível interpretar a resposta do Windows.'))}}));
}
export function desktopAppUsage(){return createAppUsageService({dataDir,readApps:()=>windows('apps'),readProcesses:()=>windows('app-usage')});}
const settingsPages=Object.freeze({storage:'ms-settings:storagesense',startup:'ms-settings:startupapps',apps:'ms-settings:appsfeatures',power:'ms-settings:powersleep',updates:'ms-settings:windowsupdate',optionalUpdates:'ms-settings:windowsupdate-optionalupdates',recovery:'ms-settings:recovery',security:'windowsdefender:'});
async function openWindowsTool(name){
 const tools={memory:['mdsched.exe',[]],reliability:['perfmon.exe',['/rel']],devices:['mmc.exe',[path.join(process.env.SystemRoot||'C:\\Windows','System32','devmgmt.msc')]]};
 if(process.platform!=='win32'||!Object.hasOwn(tools,name))throw Object.assign(Error('Ferramenta não disponível.'),{status:400});
 const [file,args]=tools[name];await new Promise((resolve,reject)=>{const child=spawn(path.join(process.env.SystemRoot||'C:\\Windows','System32',file),args,{windowsHide:true,stdio:'ignore'});child.once('error',()=>reject(Error('Não foi possível abrir esta ferramenta do Windows.')));child.once('spawn',()=>{child.unref();resolve()})});return {opened:true,tool:name};
}
async function openSettings(page){
 if(process.platform!=='win32'||!Object.hasOwn(settingsPages,page))throw Object.assign(Error('Página do Windows não disponível.'),{status:400});
 await new Promise((resolve,reject)=>execFile(path.join(process.env.SystemRoot||'C:\\Windows','explorer.exe'),[settingsPages[page]],{windowsHide:true,timeout:10000,maxBuffer:65536},error=>error?reject(Error('Não foi possível abrir as Definições do Windows nesta sessão.')):resolve()));
 return {opened:true,page};
}
async function inspectMaintenance(){
 const failures=[];
 if(!reading)reading=windows('diagnostics').finally(()=>reading=null);
 const results=await Promise.allSettled([reading,windows('processes'),windows('startup'),inspectTemporaryFiles()]);
 const [report,processes,startup,temporary]=results.map((item,index)=>{if(item.status==='fulfilled')return item.value;failures.push(['Diagnóstico indisponível.','Processos indisponíveis.','Arranque indisponível.','Temporários indisponíveis.'][index]);return null});
 if(report)lastDiagnostics=report;
 return {capturedAt:new Date().toISOString(),report,processes,startup,temporary,failures};
}
async function history(){try{const h=JSON.parse(await fs.readFile(path.join(dataDir,'backups.json'),'utf8'));return Array.isArray(h)?h.map(row=>row.phase==='running'&&getBackup()?.id!==row.id?{...row,phase:'error',stage:'Sessão anterior interrompida',error:'A sessão local terminou antes da confirmação. A pasta de destino pode conter uma cópia parcial.'}:row):[]}catch{return []}}
async function verifiedCopies(){try{const rows=JSON.parse(await fs.readFile(path.join(dataDir,'verified-copies.json'),'utf8'));if(Array.isArray(rows))return rows}catch{}return (await history()).filter(row=>row.phase==='complete')}
async function saveJob(job){
 await fs.mkdir(dataDir,{recursive:true});
 if(job.phase==='complete'){
  const copies=await verifiedCopies(),source=job.source.replace(/[\\/]+$/,'').toLowerCase();
  const kept=copies.filter(row=>row.source.replace(/[\\/]+$/,'').toLowerCase()!==source);kept.unshift(job);
  const temp=path.join(dataDir,'verified-copies.tmp');await fs.writeFile(temp,JSON.stringify(kept,null,2));await fs.rename(temp,path.join(dataDir,'verified-copies.json'));
 }
 const rows=await history(),existing=rows.findIndex(row=>row.id===job.id);if(existing!==-1)rows.splice(existing,1);rows.unshift(job);
 const temp=path.join(dataDir,'backups.tmp');await fs.writeFile(temp,JSON.stringify(rows.slice(0,100),null,2));await fs.rename(temp,path.join(dataDir,'backups.json'));
}
function persist(job){const next=saving.then(()=>saveJob(job));saving=next.catch(()=>{});return next}
const startupReader=windowsStartup();
const freeBytes=async()=>{const s=await fs.statfs((process.env.SystemDrive||'C:')+'\\');return s.bavail*s.bsize};
// Without the native confirmations these only read; every change answers 403.
export function createCare({confirmClean=null,confirmFiles=null,confirmClose=null,confirmUpdates=null,confirmUninstall=null,confirmLeftovers=null,confirmAdmin=null,recycle=null}={}){
 const measure=createMeasure(walkFiles),cleaner=createCleaner({dataDir,measure,runningNames,recycleBin,freeBytes,confirm:confirmClean});
 return {
  cleaner,
  uninstaller:createUninstaller({confirm:confirmUninstall,confirmFolders:confirmLeftovers,recycle,measure,readApps:async()=>(await windows('apps')).apps}),
  admin:createAdminCleaner({confirm:confirmAdmin,record:(bytes,parts)=>cleaner.record({id:randomUUID(),at:new Date().toISOString(),bytes,files:0,admin:true,items:parts.map(p=>({id:p.id,label:p.label,bytes:null,files:0,skipped:0,state:'done'}))})}),
  companion:null,updater:null,
  files:createPersonalFiles({recycle,confirm:confirmFiles}),
  processes:createProcessControl({confirm:confirmClose}),
  updates:createUpdates({dataDir,confirm:confirmUpdates})
 };
}
const desktopOnly=service=>{if(!service)throw Object.assign(Error('Disponível na aplicação Windows.'),{status:403});return service};
const readOnlyCare=createCare();let healthReading=null;
async function careApi(req,res,pathname,care){
 const key=req.method+' '+pathname.slice(5),input=req.method==='POST'?await body(req,64000):null;
 const routes={
  'GET clean/status':async()=>({job:care.cleaner.status(),history:(await care.cleaner.history()).slice(0,20)}),
  'POST clean/scan':()=>care.cleaner.scan(),
  'POST clean/run':()=>care.cleaner.run(input),
  'POST clean/cancel':()=>care.cleaner.cancel(),
  'GET personal/status':()=>({job:care.files.status()}),
  'POST personal/scan':()=>care.files.scan(),
  'POST personal/remove':()=>care.files.remove(input),
  'POST personal/cancel':()=>care.files.cancel(),
  'GET updates/status':()=>({job:care.updates.status()}),
  'POST updates/check':()=>care.updates.check(),
  'POST updates/start':()=>care.updates.start(input),
  'POST updates/stop':()=>care.updates.stop(),
  'GET uninstall/status':()=>({job:care.uninstaller.status()}),
  'POST uninstall/start':()=>care.uninstaller.start(input),
  'POST uninstall/recycle':()=>care.uninstaller.recycle(input),
  'GET system-clean/status':()=>({parts:care.admin.parts(),job:care.admin.status()}),
  'POST system-clean/start':()=>care.admin.start(input),
  'GET companion/status':async()=>({settings:care.companion?.get()||null,...(care.widget?await care.widget():{})}),
  'POST companion/set':async()=>({settings:await desktopOnly(care.companion).set(input.key,input.value)}),
  'GET clara-update/status':()=>care.updater?.status()||{},
  'POST clara-update/check':()=>desktopOnly(care.updater).check(),
  'POST clara-update/start':()=>desktopOnly(care.updater).start(),
  'POST health':()=>healthReading||(healthReading=health().finally(()=>healthReading=null)),
  'POST running-apps':()=>care.processes.apps(),
  'POST running-apps/close':()=>care.processes.close(input)
 };
 if(!Object.hasOwn(routes,key))return json(res,404,{error:'Pedido desconhecido.'});
 json(res,200,await routes[key]());
}
async function localDataSize(){
 let bytes=0,files=0;const stack=[dataDir];
 while(stack.length&&files<20000){const dir=stack.pop();let entries=[];try{entries=await fs.readdir(dir,{withFileTypes:true})}catch{continue}
  for(const e of entries){const full=path.join(dir,e.name);if(e.isDirectory())stack.push(full);else if(e.isFile()){try{bytes+=(await fs.stat(full)).size;files++}catch{}}}}
 return {bytes,files,path:dataDir};
}
export async function localApi(req,res,pathname,{temporaryCleanup,tuning,appUsage,startupControl,localData,care=readOnlyCare}={}){
 if(!pathname.startsWith('/api/'))return false;
 if(!allowedHosts.has(req.headers.host)||req.headers.origin&&!allowedOrigins.has(req.headers.origin)||req.headers['sec-fetch-site']==='cross-site'){json(res,403,{error:'Acesso local apenas.'});return true}
 try{
  if(pathname==='/api/session'&&req.method==='GET'){json(res,200,{token,platform:process.platform,capabilities:['diagnostics','app-inventory','verified-copy','maintenance-inspection','windows-settings','environment-plans','package-install']});return true}
  if(req.headers['x-clara-token']!==token){json(res,403,{error:'Reabre a Clara para renovar a sessão local.'});return true}
  if(/^\/api\/(clean|personal|updates|health|running-apps|uninstall|system-clean|companion|clara-update)(\/|$)/.test(pathname))await careApi(req,res,pathname,care);
  else if(pathname==='/api/telemetry'&&req.method==='GET')json(res,200,telemetrySnapshot());
  else if(pathname==='/api/investigate'&&req.method==='POST'){await body(req);if(!investigationReading)investigationReading=windows('investigate').finally(()=>investigationReading=null);json(res,200,await investigationReading)}
  else if(pathname==='/api/windows-tool'&&req.method==='POST'){const input=await body(req);json(res,200,await openWindowsTool(input.tool))}
  else if(pathname==='/api/files/browse'&&req.method==='POST')json(res,200,await browseFiles(await body(req)));
  else if(pathname==='/api/reinstall/inspect'&&req.method==='POST')json(res,200,await inspectRestartPlan(await body(req,2*1024*1024)));
  else if(pathname==='/api/reinstall/save'&&req.method==='POST'){const input=await body(req,2*1024*1024);if(!lastDiagnostics||Date.now()-Date.parse(lastDiagnostics.capturedAt)>60000)lastDiagnostics=await windows('diagnostics');json(res,200,await saveRestartPlan(input,await verifiedCopies(),lastDiagnostics.volumes))}
  else if(pathname==='/api/diagnostics'&&req.method==='POST'){
   if(!reading)reading=windows('diagnostics').finally(()=>reading=null);
   lastDiagnostics=await reading;json(res,200,lastDiagnostics);
  }else if(pathname==='/api/maintenance'&&req.method==='POST'){await body(req);if(!maintenanceReading)maintenanceReading=inspectMaintenance().finally(()=>maintenanceReading=null);json(res,200,await maintenanceReading)}
  else if(pathname==='/api/temporary/review'&&req.method==='POST'){
   if(!temporaryCleanup)throw Object.assign(Error('Abre a aplicação Windows da Clara para rever ficheiros para a Reciclagem.'),{status:403});
   await body(req);json(res,200,await temporaryCleanup.review());
  }else if(pathname==='/api/temporary/recycle'&&req.method==='POST'){
   if(!temporaryCleanup)throw Object.assign(Error('A Reciclagem está disponível na aplicação Windows.'),{status:403});
   json(res,200,await temporaryCleanup.apply(await body(req)));
  }
  else if(pathname==='/api/local-data'&&req.method==='POST'){await body(req);json(res,200,await localDataSize())}
  else if(pathname==='/api/local-data/clear'&&req.method==='POST'){
   await body(req);
   if(!localData)throw Object.assign(Error('Apagar os dados locais está disponível na aplicação Windows.'),{status:403});
   if(getBackup()?.phase==='running'||packageService.status()?.phase==='running'||care.cleaner.busy()||care.updates.busy()||care.uninstaller.busy()||care.admin.busy()||care.updater?.busy())throw Object.assign(Error('Espera que a operação em curso termine.'),{status:409});
   const size=await localDataSize();
   if(!await localData.confirm(size)){json(res,200,{cancelled:true});return true}
   for(const name of await fs.readdir(dataDir).catch(()=>[]))await fs.rm(path.join(dataDir,name),{recursive:true,force:true});
   json(res,200,{cleared:true});localData.done?.();
  }
  else if(pathname==='/api/startup-entries'&&req.method==='POST'){await body(req);json(res,200,startupControl?await startupControl.list():{capturedAt:new Date().toISOString(),items:await startupReader.list(),readOnly:true})}
  else if(pathname.startsWith('/api/startup-entries/')){
   if(!startupControl)throw Object.assign(Error('Ativar ou desativar o arranque está disponível na aplicação Windows.'),{status:403});
   if(pathname==='/api/startup-entries/history'&&req.method==='GET')json(res,200,{history:await startupControl.history()});
   else if(pathname==='/api/startup-entries/set'&&req.method==='POST')json(res,200,await startupControl.set(await body(req)));
   else if(pathname==='/api/startup-entries/undo'&&req.method==='POST')json(res,200,await startupControl.undo((await body(req)).id));
   else json(res,404,{error:'Pedido desconhecido.'});
  }
  else if(pathname.startsWith('/api/tuning/')){
   if(!tuning)throw Object.assign(Error('Os perfis de otimização estão disponíveis na aplicação Windows.'),{status:403});
   if(pathname==='/api/tuning/history'&&req.method==='GET')json(res,200,{history:await tuning.history()});
   else if(pathname==='/api/tuning/review'&&req.method==='POST')json(res,200,await tuning.review((await body(req)).profile));
   else if(pathname==='/api/tuning/apply'&&req.method==='POST')json(res,200,await tuning.apply(await body(req)));
   else if(pathname==='/api/tuning/undo'&&req.method==='POST')json(res,200,await tuning.undo((await body(req)).id));
   else json(res,404,{error:'Ação de otimização desconhecida.'});
  }
  else if(pathname==='/api/windows-settings'&&req.method==='POST'){const input=await body(req);json(res,200,await openSettings(input.page))}
  else if(pathname==='/api/packages/export'&&req.method==='POST'){await body(req);json(res,200,await packageService.exportPackages())}
  else if(pathname==='/api/packages/start'&&req.method==='POST'){const input=await body(req);json(res,202,await packageService.start(input.packages,input.confirmed))}
  else if(pathname==='/api/packages/status'&&req.method==='GET'){await packageService.ready();json(res,200,{job:packageService.status()});}
  else if(pathname==='/api/packages/reconcile'&&req.method==='POST'){const {id,confirmed}=await body(req);json(res,200,{job:await packageService.reconcile(id,confirmed)});}
  else if(pathname==='/api/packages/stop'&&req.method==='POST'){const {id}=await body(req);json(res,200,{job:packageService.stop(id)})}
  else if(pathname==='/api/reveal'&&req.method==='POST'){const input=await body(req);if(typeof input.path!=='string'||input.path.length>32768||! /^[a-z]:[\\/]/i.test(input.path)||input.path.includes('\0'))throw Object.assign(Error('Caminho Windows inválido.'),{status:400});await fs.access(input.path);await new Promise((resolve,reject)=>execFile(path.join(process.env.SystemRoot||'C:\\Windows','explorer.exe'),['/select,',path.resolve(input.path)],{windowsHide:true,timeout:10000},e=>e?reject(Error('Não foi possível abrir este caminho.')):resolve()));json(res,200,{opened:true})}
  else if(pathname==='/api/apps'&&req.method==='POST')json(res,200,appUsage?await appUsage.apps():await windows('apps'));
  else if(pathname.startsWith('/api/app-usage/')){
   if(!appUsage)throw Object.assign(Error('A observação está disponível na aplicação Windows.'),{status:403});
   if(pathname==='/api/app-usage/status'&&req.method==='GET')json(res,200,await appUsage.status());
   else if(pathname==='/api/app-usage/configure'&&req.method==='POST')json(res,200,await appUsage.configure((await body(req)).enabled));
   else if(pathname==='/api/app-usage/clear'&&req.method==='POST'){await body(req);json(res,200,await appUsage.clear());}
   else json(res,404,{error:'Ação de observação desconhecida.'});
  }
  else if(pathname==='/api/apps/folders'&&req.method==='POST'){
   await body(req);
   const inventory=await windows('apps');
   const paths=inventory.apps.map(app=>app.location).filter(value=>value&&/^[a-z]:[\\/]/i.test(value));
   json(res,200,await inspectAppFolders(paths,process.env,inventory.runningPaths));
  }
  else if(pathname==='/api/processes'&&req.method==='POST')json(res,200,await windows('processes'));
  else if(pathname==='/api/drivers/updates'&&req.method==='POST'){
   await body(req);
   if(!driverReading)driverReading=windows('driver-updates').finally(()=>driverReading=null);
   json(res,200,await driverReading);
  }
  else if(pathname==='/api/devices'&&req.method==='POST'){
   await body(req);
   const inventory=await windows('devices');
   const installLog=await readDeviceInstallLog(inventory.items.map(item=>item.deviceId));
   json(res,200,{...inventory,installLog});
  }
  else if(pathname==='/api/startup'&&req.method==='POST')json(res,200,await windows('startup'));
  else if(pathname==='/api/storage/start'&&req.method==='POST'){if(getBackup()?.phase==='running')throw Error('Termina a cópia antes de iniciar a análise.');json(res,202,await startStorageScan(await body(req)))}
  else if(pathname==='/api/storage/status'&&req.method==='GET')json(res,200,{scan:getStorageScan()});
  else if(pathname==='/api/storage/cancel'&&req.method==='POST'){const {id}=await body(req);json(res,200,{scan:cancelStorageScan(id)})}
  else if(pathname==='/api/backup/plan'&&req.method==='POST'){
   if(getStorageScan()?.phase==='running')throw Error('Termina a análise antes de preparar uma cópia.');
   const input=await body(req);if(!lastDiagnostics||Date.now()-Date.parse(lastDiagnostics.capturedAt)>60000)lastDiagnostics=await windows('diagnostics');json(res,200,await planBackup(input,lastDiagnostics.volumes));
  }else if(pathname==='/api/backup/start'&&req.method==='POST'){const input=await body(req);json(res,202,startBackup(input.planId,persist))}
  else if(pathname==='/api/backup/status'&&req.method==='GET')json(res,200,{job:getBackup()});
  else if(pathname==='/api/backup/history'&&req.method==='GET')json(res,200,{history:await history(),verifiedCopies:await verifiedCopies()});
  else if(pathname==='/api/backup/cancel'&&req.method==='POST'){const {id}=await body(req);json(res,200,{job:cancelBackup(id)})}
  else json(res,404,{error:'Operação não disponível.'});
 }catch(error){json(res,error.status||500,{error:error.message||'Não foi possível concluir a operação.'})}
 return true;
}
