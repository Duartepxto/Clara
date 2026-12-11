import test from 'node:test';
import assert from 'node:assert/strict';
import {promises as fs} from 'node:fs';
import path from 'node:path';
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
async function finished(service){for(let i=0;i<50;i++){const job=service.status();if(job.phase!=='running')return job;await new Promise(resolve=>setTimeout(resolve,1))}assert.fail('Fixture job did not settle')}
test('installation requires review and passes exact IDs as arguments without auto-accepting agreements',async t=>{
 const root=await fixture(t),calls=[];const service=createPackageService({dataDir:root,platform:'win32',run:async args=>{calls.push(args);if(args.includes('Bad.App'))throw Error('Fixture failure');return 'Fixture installed'}});
 assert.throws(()=>service.start(['Vendor.App'],false));assert.equal(calls.length,0);
 service.start(['Bad.App','Good.App'],true);const job=await finished(service);
 assert.equal(job.phase,'partial');assert.deepEqual(job.items.map(item=>item.status),['error','complete']);assert.equal(job.processed,2);
 assert.deepEqual(calls[1],['install','--id','Good.App','--exact','--source','winget','--no-upgrade','--disable-interactivity']);assert.equal(calls.flat().some(arg=>arg.includes('accept-')),false);
});
test('stop finishes the current installer and skips remaining applications',async t=>{
 const root=await fixture(t);let release;const calls=[];const service=createPackageService({dataDir:root,platform:'win32',run:args=>{calls.push(args);return new Promise(resolve=>{release=resolve})}});
 service.start(['First.App','Second.App'],true);assert.throws(()=>service.start(['Third.App'],true));service.stop();assert.equal(service.status().phase,'running');release('Finished current');const job=await finished(service);assert.equal(job.phase,'cancelled');assert.equal(calls.length,1);assert.deepEqual(job.items.map(item=>item.status),['complete','skipped']);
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
