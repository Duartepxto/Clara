import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {access,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createCompanion} from '../companion.mjs';
import {createUpdater,isNewer} from '../updater.mjs';
import {createUninstaller,findLeftovers} from '../uninstall-service.mjs';
import {createAdminCleaner} from '../admin-clean.mjs';

const exists=f=>access(f).then(()=>true,()=>false);
const settle=async read=>{for(let i=0;i<2000&&read()?.phase==='running';i++)await new Promise(r=>setTimeout(r,5));return read()};
async function box(work){const dir=await mkdtemp(path.join(process.cwd(),'.clara-dev-companion-'));try{await work(dir)}finally{await rm(dir,{recursive:true,force:true})}}

test('a verificação semanal só corre quando é altura, avisa acima de 1 GB e respeita o interruptor',()=>box(async dir=>{
 let now=Date.parse('2026-12-01T10:00:00Z'),bytes=3*1024**3,reads=0;const told=[];
 const make=()=>createCompanion({dataDir:dir,now:()=>now,measure:async()=>{reads++;return bytes},notify:v=>told.push(v.route)});
 const c=make();await c.load();await c.set('updates',false);
 await c.tick();await c.tick();assert.equal(reads,1);assert.deepEqual(told,['clean']);
 now+=6*86400000;await c.tick();assert.equal(reads,1);
 now+=2*86400000;bytes=100;await c.tick();assert.equal(reads,2);assert.equal(told.length,1);
 await c.set('weekly',false);now+=30*86400000;await c.tick();assert.equal(reads,2);
 const again=make();assert.equal((await again.load()).weekly,false);
 await assert.rejects(c.set('lastCheck',true),/desconhecida/);await assert.rejects(c.set('tray','sim'),/desconhecida/);
 await assert.rejects(c.set('widgetItems',[]),/desconhecida/);await assert.rejects(c.set('widgetItems',['cpu','cpu']),/desconhecida/);await assert.rejects(c.set('widgetStyle','outro'),/desconhecida/);
 for(const size of ['small','medium','wide','tall','large'])assert.equal((await c.set('widgetSize',size)).widgetSize,size);
 assert.deepEqual((await c.set('widgetItems',['clock','gpu'])).widgetItems,['clock','gpu']);
}));

test('a Clara só instala um ficheiro igual ao publicado e só depois de confirmar',()=>box(async dir=>{
 assert.equal(isNewer('v0.28.0','0.27.9'),true);assert.equal(isNewer('0.28.0','0.28.0'),false);assert.equal(isNewer('x','0.1.0'),false);
 const file=Buffer.from('instalador de teste'),digest='sha256:'+createHash('sha256').update(file).digest('hex');let sent=file,url='https://github.com/Duartepxto/Clara/releases/download/v9.0.0/Clara-Instalar.exe',yes=false;const installed=[];
 const fetcher=async u=>u.includes('api.github.com')?Response.json({tag_name:'v9.0.0',assets:[{name:'Clara-Instalar.exe',size:file.length,digest,browser_download_url:url}]}):new Response(sent);
 const u=createUpdater({dataDir:dir,version:'0.28.0',confirm:async()=>yes,install:async f=>installed.push(await readFile(f,'utf8')),fetcher});
 await assert.rejects(u.start(),/versão nova/);await u.check();assert.deepEqual(await u.start(),{cancelled:true});
 yes=true;sent=Buffer.from('instalador alterado');await u.start();let job=await settle(()=>u.status().job);assert.equal(job.phase,'error');assert.equal(installed.length,0);assert.equal(await exists(path.join(dir,'updates')),false);
 sent=file;await u.start();await settle(()=>u.status().job);for(let i=0;i<100&&!installed.length;i++)await new Promise(r=>setTimeout(r,5));assert.deepEqual(installed,['instalador de teste']);
 url='https://example.com/Clara-Instalar.exe';assert.equal((await u.check()).release.installable,false);await assert.rejects(u.start(),/versão nova/);
}));

test('os restos são só pastas com o nome exato da app e nunca as de outra app',()=>box(async dir=>{
 const env={LOCALAPPDATA:path.join(dir,'Local'),APPDATA:path.join(dir,'Roaming'),ProgramFiles:path.join(dir,'Programs')};
 const dirs=['Local/Foto Lab','Local/Foto Labirinto','Local/Google','Roaming/Estudio/Foto Lab','Roaming/Outra','Programs/Foto Lab'];for(const d of dirs)await mkdir(path.join(dir,d),{recursive:true});
 const app={name:'Foto Lab 2.4.1',publisher:'Estudio',location:path.join(dir,'Programs/Foto Lab')};
 const list=async others=>(await findLeftovers(app,others,env)).map(f=>path.relative(dir,f).replaceAll('\\','/')).sort();
 assert.deepEqual(await list([]),['Local/Foto Lab','Programs/Foto Lab','Roaming/Estudio/Foto Lab']);
 assert.deepEqual(await list([path.join(dir,'Local/Foto Lab/plugin')]),['Programs/Foto Lab','Roaming/Estudio/Foto Lab']);
 assert.deepEqual(await findLeftovers({name:'Google',publisher:'Google'},[],env),[]);
}));

test('desinstalar confirma, espera pelo Windows e só recicla restos escolhidos da lista',()=>box(async dir=>{
 const folder=path.join(dir,'resto');await mkdir(folder);await writeFile(path.join(folder,'a'),'1');
 let installed=true,yes=false,ready=true;const calls=[],recycled=[];
 const command=async(action,id)=>{calls.push(action);if(action==='run')installed=false;return {found:action==='find'?true:installed,ready,name:'App',program:'C:\\x\\u.exe'}};
 const u=createUninstaller({confirm:async()=>yes,confirmFolders:async()=>true,recycle:async f=>recycled.push(f),readApps:async()=>[],measure:async jobs=>new Map(jobs.map(j=>[j.id,{bytes:1,files:1}])),command,leftovers:async()=>[folder]});
 for(const id of ['','x:y','hklm:..\\outra','hkcu:a/b'])await assert.rejects(u.start({id}),/desconhecida/);
 assert.deepEqual(await u.start({id:'hkcu:App'}),{cancelled:true});assert.deepEqual(calls,['find']);
 ready=false;await assert.rejects(u.start({id:'hkcu:App'}),/Definições do Windows/);ready=true;yes=true;
 await u.start({id:'hkcu:App'});const job=await settle(u.status);assert.equal(job.removed,true);assert.equal(job.leftovers.items.length,1);
 await assert.rejects(u.recycle({planId:job.leftovers.planId,ids:['outra']}),/da lista/);
 const v=await u.recycle({planId:job.leftovers.planId,ids:[job.leftovers.items[0].id]});assert.deepEqual(recycled,[folder]);assert.equal(v.job.leftovers.items.length,0);
}));

test('a limpeza de administrador só aceita partes conhecidas e distingue uma recusa',async()=>{
 let out='12',yes=true;const flags=[],records=[];const a=createAdminCleaner({confirm:async()=>yes,run:async f=>{flags.push(f);return out},record:async b=>records.push(b)});
 await assert.rejects(a.start({ids:['temporary','C:\\']}),/Escolhe/);await a.start({ids:['temporary','dumps']});assert.equal((await settle(a.status)).bytes,12*1024**2);assert.deepEqual(flags,[['-Temporary','-Dumps']]);
 out='refused';await a.start({ids:['updates']});assert.equal((await settle(a.status)).phase,'cancelled');out='-1';await a.start({ids:['updates']});assert.equal((await settle(a.status)).phase,'error');assert.equal(records.length,1);
 yes=false;assert.deepEqual(await a.start({ids:['updates']}),{cancelled:true});await assert.rejects(createAdminCleaner().start({ids:['updates']}),{status:403});
});
