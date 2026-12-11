import test from 'node:test';
import assert from 'node:assert/strict';
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {makeHandoff,systemEvidence,symptomEvidence,deviceEvidence} from '../assistant-context.js';
import {uniqueAppLocations,recordUsage,summarizeUsage} from '../app-usage-model.js';
import {createAppUsageService} from '../app-usage-service.mjs';
import {associateDriverOffers,compareDeviceReadings} from '../driver-evidence.js';
import {parseDeviceInstallLog} from '../driver-install-log.mjs';
import {createTuningService} from '../tuning-service.mjs';
import {schemes} from '../windows-tuning.mjs';
import {createTemporaryCleanup} from '../temporary-cleanup.mjs';
import {inspectTemporaryFiles} from '../maintenance-engine.mjs';
import {optimizationFindings} from '../optimization-model.js';
import {validateEnvironment,mergeEnvironmentFolders,validatePackageIds,missingApplications,libraryEntries,createEnvironment} from '../environment-profile.js';
import {createPackageService} from '../package-service.mjs';

const fixtureBase=path.resolve('.impeccable');
async function fixture(t){
 await fs.mkdir(fixtureBase,{recursive:true});const root=await fs.mkdtemp(path.join(fixtureBase,'clara-fixture-'));
 t.after(async()=>{const target=path.resolve(root);assert.ok(target.startsWith(fixtureBase+path.sep)&&path.basename(target).startsWith('clara-fixture-'));await fs.rm(target,{recursive:true,force:true})});return root;
}
const now=Date.UTC(2026,9,21),old=new Date(now-8*86400000);
test('temporary inspection counts old files, excludes recent files and follows no junctions',async t=>{
 const base=await fixture(t),root=path.join(base,'temp'),outside=path.join(base,'outside');await fs.mkdir(root);await fs.mkdir(outside);await fs.mkdir(path.join(root,'nested'));
 await fs.writeFile(path.join(root,'old.tmp'),'old!');await fs.utimes(path.join(root,'old.tmp'),old,old);
 await fs.writeFile(path.join(root,'recent.tmp'),'new');await fs.utimes(path.join(root,'recent.tmp'),new Date(now),new Date(now));
 await fs.writeFile(path.join(root,'nested','old.tmp'),'123456789');await fs.utimes(path.join(root,'nested','old.tmp'),old,old);
 await fs.writeFile(path.join(outside,'excluded.tmp'),'outside');await fs.utimes(path.join(outside,'excluded.tmp'),old,old);
 await fs.symlink(outside,path.join(root,'link'),process.platform==='win32'?'junction':'dir');
 const result=await inspectTemporaryFiles({root,now});assert.equal(result.files,3);assert.equal(result.candidateFiles,2);assert.equal(result.candidateBytes,13);assert.equal(result.totalBytes,16);assert.ok(result.skipped>=1);assert.equal(result.samples.some(row=>row.name==='excluded.tmp'),false);assert.equal(await fs.readFile(path.join(root,'old.tmp'),'utf8'),'old!');
});
test('inspection marks bounded results partial and unavailable paths explicitly',async t=>{
 const root=await fixture(t);await fs.writeFile(path.join(root,'one.tmp'),'a');await fs.writeFile(path.join(root,'two.tmp'),'b');
 assert.equal((await inspectTemporaryFiles({root,now,maxEntries:1})).partial,true);
 assert.equal((await inspectTemporaryFiles({root,now,maxMs:0})).partial,true);
 assert.equal((await inspectTemporaryFiles({root:path.join(root,'missing'),now})).available,false);
});
test('missing readings do not become healthy findings',()=>{
 assert.ok(optimizationFindings(null).every(row=>row.state==='unknown'));
 const rows=optimizationFindings({report:{volumes:[{drive:'C:',totalBytes:100,freeBytes:2}],memory:{totalBytes:100,freeBytes:5}},startup:{items:[]}});
 assert.equal(rows.find(row=>row.id==='space').state,'attention');assert.equal(rows.find(row=>row.id==='memory').state,'attention');
});
const profile={format:'clara-environment',version:1,folders:[{source:'C:\\Projects\\A',name:'A',type:'Desenvolvimento',backed:true}],apps:[{name:'App'}],packages:['Vendor.App']};
test('profile import validates paths and identifiers and strips unverified backup status',()=>{
 const clean=validateEnvironment(profile);assert.equal(clean.folders[0].backed,undefined);
 assert.throws(()=>validateEnvironment({...profile,folders:[{...profile.folders[0],source:'../../outside'}]}));
 assert.throws(()=>validatePackageIds(['--id']));assert.throws(()=>validatePackageIds(['Vendor.App;cmd']));
 assert.throws(()=>validatePackageIds(['https://example.com/app.exe']));
 assert.deepEqual(missingApplications([{name:'APP'},{name:'Other'}],[{name:'app'}]),[{name:'Other'}]);
});
test('profile merge preserves existing names and deduplicates Windows paths',()=>{
 assert.deepEqual(mergeEnvironmentFolders([{source:'C:\\Projects\\A',name:'Existing'}],[{source:'c:\\projects\\a\\',name:'Imported'},{source:'D:\\B',name:'B'}]),[{source:'C:\\Projects\\A',name:'Existing'},{source:'D:\\B',name:'B'}]);
});
async function finished(service){for(let i=0;i<500;i++){const job=service.status();if(job.phase!=='running')return job;await new Promise(resolve=>setTimeout(resolve,1))}assert.fail('Fixture job did not settle')}
test('installation requires review and passes exact IDs as arguments without auto-accepting agreements',async t=>{
 const root=await fixture(t),calls=[];const service=createPackageService({dataDir:root,platform:'win32',run:async args=>{calls.push(args);if(args.includes('Bad.App'))throw Error('Fixture failure');return 'Fixture installed'}});
 await assert.rejects(service.start(['Vendor.App'],false));assert.equal(calls.length,0);
 await service.start(['Bad.App','Good.App'],true);const job=await finished(service);
 assert.equal(job.phase,'partial');assert.deepEqual(job.items.map(item=>item.status),['error','complete']);assert.equal(job.processed,2);
 assert.deepEqual(calls[1],['install','--id','Good.App','--exact','--source','winget','--no-upgrade','--disable-interactivity']);assert.equal(calls.flat().some(arg=>arg.includes('accept-')),false);
});
test('stop finishes the current installer and skips remaining applications',async t=>{
 const root=await fixture(t);let release;const calls=[];const service=createPackageService({dataDir:root,platform:'win32',run:args=>{calls.push(args);return new Promise(resolve=>{release=resolve})}});
 await service.start(['First.App','Second.App'],true);await assert.rejects(service.start(['Third.App'],true));while(!release)await new Promise(resolve=>setTimeout(resolve,1));service.stop();assert.equal(service.status().phase,'running');release('Finished current');const job=await finished(service);assert.equal(job.phase,'cancelled');assert.equal(calls.length,1);assert.deepEqual(job.items.map(item=>item.status),['complete','skipped']);
});
test('WinGet export reads IDs from its generated file, not a caller-provided path',async t=>{
 const root=await fixture(t);const service=createPackageService({dataDir:root,platform:'win32',run:async args=>{assert.equal(args[0],'export');assert.ok(path.resolve(args[2]).startsWith(root+path.sep));await fs.writeFile(args[2],JSON.stringify({Sources:[{Packages:[{PackageIdentifier:'Vendor.App'}]}]}));return ''}});
 assert.deepEqual((await service.exportPackages()).packages,['Vendor.App']);
});

test('hidden history folders stay removed and return when the exclusion is undone',()=>{
 const history=[{phase:'complete',source:'C:\\Projects\\A'}];
 assert.equal(libraryEntries([],history,['c:\\projects\\a']).length,0);
 assert.equal(libraryEntries([],history,[])[0].backed,true);
 assert.equal(libraryEntries([{source:'C:\\Projects\\A',name:'My name'}],history,[])[0].name,'My name');
});
test('environment export and import retain recognised WinGet IDs',()=>{
 const data=createEnvironment(profile.folders,profile.apps,['Vendor.App']);
 assert.deepEqual(validateEnvironment(JSON.parse(JSON.stringify(data))).packages,['Vendor.App']);
});

test('interrupted WinGet batch is recovered and reconciled without replaying installers',async t=>{
 const root=await fixture(t),calls=[];
 const journal=path.join(root,'last-install.json');
 const stored={id:'fixture-batch',phase:'running',current:'Vendor.Pending',processed:1,items:[
  {id:'Vendor.Done',status:'complete',output:''},
  {id:'Vendor.Pending',status:'running',output:''},
  {id:'Vendor.Queued',status:'queued',output:''}
 ]};
 await fs.writeFile(journal,JSON.stringify({version:1,job:stored}));
 const service=createPackageService({dataDir:root,platform:'win32',run:async args=>{
  calls.push(args[0]);
  assert.equal(args[0],'export');
  await fs.writeFile(args[2],JSON.stringify({Sources:[{Packages:[{PackageIdentifier:'vendor.pending'}]}]}));
  return '';
 }});
 await service.ready();
 assert.equal(service.status().needsReview,true);
 assert.deepEqual(service.status().items.map(item=>item.status),['complete','unknown','skipped']);
 await assert.rejects(service.start(['Vendor.Next'],true),/lote interrompido/);
 await assert.rejects(service.reconcile(stored.id,false));
 const reviewed=await service.reconcile(stored.id,true);
 assert.deepEqual(reviewed.items.map(item=>item.status),['complete','present','skipped']);
 assert.deepEqual(calls,['export']);
 const reopened=createPackageService({dataDir:root});
 await reopened.ready();
 assert.equal(reopened.status().needsReview,false);
 assert.equal(reopened.status().items[1].status,'present');
});

test('temporary cleanup requires a fresh selection and skips a changed file',async t=>{
 const root=await fixture(t),files=['kept.tmp','changed.tmp','moved.tmp','locked.tmp'];
 for(const name of files){const full=path.join(root,name);await fs.writeFile(full,name);await fs.utimes(full,old,old);}
 await fs.writeFile(path.join(root,'recent.tmp'),'recent');
 await fs.utimes(path.join(root,'recent.tmp'),new Date(now),new Date(now));
 let accept=false,called=0;
 const requests=[];
 const service=createTemporaryCleanup({root,now:()=>now,confirm:async()=>{called++;return accept;},recycle:async full=>{
  const name=path.basename(full);
  requests.push(name);
  if(name==='locked.tmp')throw Error('fixture locked');
 }});
 const plan=await service.review();
 assert.deepEqual(plan.items.map(item=>item.name).sort(),[...files].sort());
 const ids=names=>plan.items.filter(item=>names.includes(item.name)).map(item=>item.id);
 await assert.rejects(service.apply({planId:plan.id,ids:['unknown']}));
 assert.equal(called,0);
 const selection=ids(['moved.tmp','changed.tmp','locked.tmp']);
 assert.equal((await service.apply({planId:plan.id,ids:selection})).cancelled,true);
 assert.equal(requests.length,0);
 accept=true;
 await fs.writeFile(path.join(root,'changed.tmp'),'file changed after review');
 const result=await service.apply({planId:plan.id,ids:selection});
 assert.deepEqual(Object.fromEntries(result.items.map(item=>[item.name,item.state])),{'moved.tmp':'recycled','changed.tmp':'skipped','locked.tmp':'failed'});
 assert.deepEqual(requests.sort(),['locked.tmp','moved.tmp']);
 await assert.rejects(service.apply({planId:plan.id,ids:selection}),/expirou/);
});

test('temporary cleanup refuses an expired review before requesting confirmation',async t=>{
 const root=await fixture(t),full=path.join(root,'old.tmp');
 await fs.writeFile(full,'fixture');
 await fs.utimes(full,old,old);
 let clock=now;
 const service=createTemporaryCleanup({root,now:()=>clock,confirm:async()=>assert.fail('never confirm an expired plan'),recycle:async()=>assert.fail('never recycle')});
 const plan=await service.review();
 clock+=600001;
 await assert.rejects(service.apply({planId:plan.id,ids:[plan.items[0].id]}),/expirou/);
});

test('tuning only applies reviewed settings and persists values for guarded reversal',async t=>{
 const dataDir=await fixture(t);
 const current={power:schemes.balanced,gameMode:null,controller:1};
 const writes=[];
 const adapters=Object.fromEntries(Object.keys(current).map(key=>[key,{read:async()=>current[key],write:async value=>{current[key]=value;writes.push(key);}}]));
 let accepted=false;
 const confirm=async()=>accepted;
 const service=createTuningService({dataDir,adapters,confirm});
 const preview=await service.review('gaming');
 await assert.rejects(service.apply({id:preview.id,keys:['not-a-setting']}));
 assert.equal((await service.apply({id:preview.id,keys:['gameMode']})).cancelled,true);
 assert.equal(writes.length,0);
 accepted=true;
 const applied=await service.apply({id:preview.id,keys:['gameMode','controller']});
 assert.deepEqual(writes,['gameMode','controller']);
 assert.equal(applied.history[0].items[0].state,'applied');
 assert.equal(current.power,schemes.balanced);
 await assert.rejects(service.apply({id:preview.id,keys:['gameMode']}),/expirou/);
 // External change: the recorded value before reversal no longer matches.
 current.controller=null;
 const reopened=createTuningService({dataDir,adapters,confirm});
 const undone=await reopened.undo(applied.history[0].id);
 assert.deepEqual(undone.history[0].items.map(item=>item.state),['reverted','conflict']);
 assert.equal(current.gameMode,null);
 assert.equal(current.controller,null);
 assert.equal(writes.length,3);
});

test('tuning reconciles a journal interrupted mid-write without replaying changes',async t=>{
 const dataDir=await fixture(t);
 await fs.writeFile(path.join(dataDir,'optimization-actions.json'),JSON.stringify({version:1,batches:[{
  id:'fixture',kind:'apply',profile:'gaming',at:new Date(now).toISOString(),items:[
   {key:'gameMode',before:0,after:1,state:'pending'},
   {key:'controller',before:1,after:0,state:'queued'}
  ]
 }]}));
 const service=createTuningService({dataDir,adapters:{gameMode:{read:async()=>1,write:async()=>assert.fail('never replay')}},confirm:async()=>assert.fail('read only')});
 assert.deepEqual((await service.history())[0].items.map(item=>item.state),['applied','notApplied']);
});

test('SetupAPI history associates complete device-install sections by exact instance ID',()=>{
 const id='USB\\VID_0123\\instance';
 const section=(device,exit)=>`>>>  [Device Install (Hardware initiated) - ${device}]\n>>>  Section start 2026/10/22 09:30:55.101\n     sto: Published Inf Name = oem43.inf\n${exit?'<<<  [Exit status: SUCCESS]':''}`;
 const rows=parseDeviceInstallLog([section(id.toLowerCase(),true),section(id+'2',true),section(id,false)].join('\n'),[id]);
 assert.deepEqual(rows,[{deviceId:id,action:'Device Install (Hardware initiated)',at:'2026/10/22 09:30:55.101',inf:'oem43.inf',status:'SUCCESS'}]);
});

test('driver offers use exact hardware or compatible IDs and preserve unmatched offers',()=>{
 const devices=[
  {deviceId:'one',hardwareIds:['PCI\\VEN_1234&DEV_0001'],compatibleIds:['PCI\\CC_0300']},
  {deviceId:'two',hardwareIds:['PCI\\VEN_1234&DEV_0002'],compatibleIds:['PCI\\CC_0300']}
 ];
 const result=associateDriverOffers(devices,[{hardwareId:'pci\\ven_1234&dev_0001'},{hardwareId:'PCI\\CC_0300'},{hardwareId:'PCI\\VEN_1234'}]);
 assert.deepEqual(result.map(item=>item.matches),[
  [{deviceId:'one',kind:'hardware'}],
  [{deviceId:'one',kind:'compatible'},{deviceId:'two',kind:'compatible'}],
  []
 ]);
});

test('driver comparison distinguishes an absent code from a device with no reported problem',()=>{
 const snapshot=code=>({code});
 assert.equal(compareDeviceReadings(snapshot(10),snapshot(0)),'cleared');
 assert.equal(compareDeviceReadings(snapshot(10),snapshot(43)),'changed');
 assert.equal(compareDeviceReadings(snapshot(10),snapshot(10)),'same');
 assert.equal(compareDeviceReadings(snapshot(10),snapshot(null)),'unknown');
 assert.equal(compareDeviceReadings(snapshot(10),null),'missing');
});

test('app review needs observations across separate days and excludes ambiguous folders',()=>{
 const apps=[
  {name:'Large',publisher:'Vendor',location:'C:\\Apps\\Large'},
  {name:'Seen',publisher:'Vendor',location:'C:\\Apps\\Seen'},
  {name:'Helper',publisher:'Vendor',location:'C:\\Apps\\Shared'},
  {name:'Other',publisher:'Vendor',location:'c:\\apps\\shared\\'}
 ];
 const locations=uniqueAppLocations(apps);
 assert.equal(locations.length,2);
 const start=Date.UTC(2026,11,1);
 let days=[];
 for(let date=0;date<7;date++)for(let sample=0;sample<3;sample++){
  const timestamp=start+date*86400000+sample*60000;
  days=recordUsage(days,locations,['C:\\Apps\\Seen\\app.exe'],timestamp);
 }
 const status=summarizeUsage(apps,days,start+7*86400000);
 assert.equal(status[0].review,true);
 assert.equal(status[0].days,7);
 assert.equal(status[1].review,false);
 assert.ok(status[1].lastSeen);
 assert.equal(status[2].observable,false);
 assert.equal(summarizeUsage(apps,days,start+96*86400000)[1].lastSeen,null);
 assert.equal(summarizeUsage(apps,days.slice(0,6),start+7*86400000)[0].review,false);
 const nested=[apps[0],{name:'Child',publisher:'Vendor',location:'C:\\Apps\\Large\\Child'}];
 assert.equal(uniqueAppLocations(nested).length,1);
});

test('app observation defaults to off and persists opt-in and history reset',async t=>{
 const dataDir=await fixture(t);
 const create=()=>createAppUsageService({dataDir,readApps:async()=>({apps:[],runningPaths:['C:\\Example\\app.exe']}),readProcesses:async()=>assert.fail('never sample in fixture')});
 const service=create();
 assert.equal((await service.status()).usage.enabled,false);
 assert.equal((await service.configure(true)).usage.enabled,true);
 assert.equal((await create().status()).usage.enabled,true);
 assert.ok(!Object.hasOwn(await service.apps(),'runningPaths'));
 assert.equal((await service.configure(false)).usage.enabled,false);
 assert.equal((await service.clear()).usage.reads,0);
 const corrupted=path.join(dataDir,'app-usage.json');
 await fs.writeFile(corrupted,'{');
 const retry=create();
 assert.equal((await retry.status()).usage.unreadable,true);
 await assert.rejects(retry.configure(true));
 assert.equal((await retry.clear()).usage.unreadable,false);
});

test('assistant handoff includes selected evidence and excludes paths and device instance IDs',()=>{
 const capturedAt='2026-12-11T12:00:00Z';
 const system=systemEvidence({capturedAt,os:{name:'Windows',build:'26000',user:'PersonalUser'},volumes:[{drive:'C:',name:'PrivateName',freeBytes:1024**3,totalBytes:2*1024**3}],folder:'C:\\Private'});
 const symptom=symptomEvidence({kind:'slow',label:'Lento',query:'Discord',report:{capturedAt,applicationEvents:[{app:'Discord.exe',id:1000,provider:'Application Error',message:'C:\\Private'}]},measurements:[{name:'Discord',seconds:8}]});
 const device=deviceEvidence({device:{deviceId:'USB\\unique-serial',name:'Device',hardwareIds:['unique-serial'],code:10},inventory:{capturedAt,installLog:{items:[{deviceId:'USB\\unique-serial',at:'2026/12/11 12:00:00',status:'SUCCESS'}]}}});
 const input={question:'Revê o PC',notes:'Reiniciei',route:'diagnostics',system,symptom,device};
 const minimal=makeHandoff({...input,include:{}});
 assert.ok(!minimal.includes('cpuPercentagem')&&!minimal.includes('Application Error'));
 assert.throws(()=>makeHandoff({...input,question:' ',include:{}}));
 const reviewed=makeHandoff({...input,include:{system:true,symptom:true,device:true}});
 assert.ok(['Application Error','medicoesManuaisSegundos','SUCCESS','Reiniciei'].every(value=>reviewed.includes(value)));
 assert.ok(['PersonalUser','PrivateName','Private','unique-serial'].every(value=>!reviewed.includes(value)));
});
