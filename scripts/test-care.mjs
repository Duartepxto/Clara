import test from 'node:test';
import assert from 'node:assert/strict';
import {access,mkdir,mkdtemp,rm,symlink,utimes,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createCleaner} from '../clean-engine.mjs';
import {createPersonalFiles} from '../personal-files.mjs';
import {createProcessControl,createUpdates,healthChecks,parseUpgrades} from '../windows-care.mjs';

const exists=f=>access(f).then(()=>true,()=>false);
const until=async service=>{while(service.status()?.phase==='running')await new Promise(r=>setTimeout(r,5));return service.status()};
async function box(work){const dir=await mkdtemp(path.join(process.cwd(),'.clara-dev-care-'));try{await work(dir)}finally{await rm(dir,{recursive:true,force:true})}}
async function put(file,content,ageDays=0){await mkdir(path.dirname(file),{recursive:true});await writeFile(file,content);if(ageDays){const at=new Date(Date.now()-ageDays*86400000);await utimes(file,at,at)}}

test('limpa só as categorias escolhidas, guarda a pasta raiz e não segue ligações',()=>box(async dir=>{
 const cache=path.join(dir,'cache'),temp=path.join(dir,'temp'),outside=path.join(dir,'outside');
 await put(path.join(cache,'a/b.bin'),'12345');await put(path.join(temp,'old.tmp'),'123',9);await put(path.join(temp,'new.tmp'),'1');await put(path.join(outside,'keep.txt'),'importante',30);
 await symlink(outside,path.join(cache,'link'),'junction');
 const asked=[],rules=async()=>[{id:'cache',group:'dev',label:'Cache',note:'',recommended:true,roots:[cache]},{id:'temp',group:'windows',label:'Temp',note:'',recommended:true,minAge:3*86400000,roots:[temp]}];
 const cleaner=createCleaner({dataDir:path.join(dir,'data'),rules,confirm:async items=>{asked.push(items.map(i=>i.id));return true}});
 await cleaner.scan();const {result}=await until(cleaner);
 assert.deepEqual(result.items.map(i=>[i.id,i.bytes,i.files]),[['cache',5,1],['temp',3,1]]);
 await cleaner.run({planId:result.planId,ids:['cache']});let job=await until(cleaner);
 assert.equal(job.result.bytes,5);assert.deepEqual(asked,[['cache']]);
 assert.equal(await exists(path.join(cache,'a')),false);assert.equal(await exists(cache),true);
 assert.equal(await exists(path.join(outside,'keep.txt')),true);assert.equal(await exists(path.join(temp,'old.tmp')),true);
 await assert.rejects(cleaner.run({planId:result.planId,ids:['temp']}),/expirou/);
 await cleaner.scan();job=await until(cleaner);await cleaner.run({planId:job.result.planId,ids:['temp']});await until(cleaner);
 assert.equal(await exists(path.join(temp,'old.tmp')),false);assert.equal(await exists(path.join(temp,'new.tmp')),true);
 assert.equal((await cleaner.history()).length,2);
}));

test('não limpa apps abertas, sem confirmação ou com categorias desconhecidas',()=>box(async dir=>{
 const file=path.join(dir,'cache/x');await put(file,'1');let open=[],answer=false;
 const cleaner=createCleaner({dataDir:path.join(dir,'data'),rules:async()=>[{id:'app',group:'apps',label:'App',note:'',recommended:true,running:['app'],roots:[path.dirname(file)]}],runningNames:async()=>open,confirm:async()=>answer});
 await cleaner.scan();const {result}=await until(cleaner);
 await assert.rejects(cleaner.run({planId:result.planId,ids:['C:/']}),/Escolhe/);
 assert.deepEqual(await cleaner.run({planId:result.planId,ids:['app']}),{cancelled:true});
 answer=true;open=['App.exe'];await cleaner.run({planId:result.planId,ids:['app']});
 assert.equal((await until(cleaner)).result.items[0].state,'open');assert.equal(await exists(file),true);
}));

test('encontra repetidos e obriga a deixar uma cópia',()=>box(async dir=>{
 const data=Buffer.alloc(2*1024**2+10,7),other=Buffer.from(data);other[other.length-1]=1;
 await put(path.join(dir,'Docs/a.mp4'),data);await put(path.join(dir,'Docs/b.mp4'),data);await put(path.join(dir,'Docs/c.mp4'),other);await put(path.join(dir,'AppData/d.mp4'),data);
 const recycled=[],files=createPersonalFiles({home:dir,recycle:async f=>{recycled.push(path.basename(f))},confirm:async()=>true});
 await files.scan();const {result}=await until(files);
 assert.equal(result.duplicates.length,1);const group=result.duplicates[0].files;assert.deepEqual(group.map(f=>f.name).sort(),['a.mp4','b.mp4']);
 await assert.rejects(files.remove({planId:result.planId,ids:group.map(f=>f.id)}),/pelo menos uma/);
 await writeFile(group[0].path,Buffer.alloc(5));
 assert.equal((await files.remove({planId:result.planId,ids:[group[0].id]})).items[0].state,'skipped');
 assert.equal((await files.remove({planId:result.planId,ids:[group[1].id]})).items[0].state,'recycled');assert.equal(recycled.length,1);
}));

test('fecha apps só com nome válido e confirmação',async()=>{
 const calls=[],make=answer=>createProcessControl({confirm:async()=>answer,run:async a=>{calls.push(a);return {found:1,closed:1,left:0}}});
 await assert.rejects(make(true).close({name:'explorer'}),/faz falta/);await assert.rejects(make(true).close({name:'*'}),/desconhecida/);
 assert.deepEqual(await make(false).close({name:'Discord'}),{cancelled:true});assert.equal(calls.length,0);
 assert.equal((await make(true).close({name:'Discord'})).closed,1);assert.equal(calls[0].at(-1),'ask');
 await assert.rejects(createProcessControl().close({name:'Discord'}),/aplicação Windows/);
});

const table=`Nome                         ID                    Versão      Disponível  Origem
----------------------------------------------------------------------------------
Git                          Git.Git               2.52.0      2.56.1.2    winget
Python 3.12.8 (64-bit)       Python.Python.3.12    3.12.8      3.12.10     winget
2 atualizações disponíveis.`;
test('lê a tabela do WinGet e atualiza uma app de cada vez',async()=>{
 assert.deepEqual(parseUpgrades(table),[{id:'Git.Git',name:'Git',current:'2.52.0',available:'2.56.1.2'},{id:'Python.Python.3.12',name:'Python 3.12.8 (64-bit)',current:'3.12.8',available:'3.12.10'}]);
 const calls=[],updates=createUpdates({confirm:async()=>true,exec:async a=>{calls.push(a);return a.includes('--id')?{code:a.includes('Git.Git')?0:1,out:''}:{code:0,out:table}}});
 await updates.check();await assert.rejects(updates.start({ids:['Outra.App']}),/lista atual/);
 await updates.start({ids:['Git.Git','Python.Python.3.12']});assert.deepEqual((await until(updates)).items.map(i=>i.state),['done','failed']);
});

test('explica a saúde sem inventar leituras',()=>{
 const now=Date.parse('2026-12-23T12:00:00Z'),rows=healthChecks({volumes:{drive:'C:',total:100,free:15},disks:{name:'SSD',health:'Healthy'},defender:{antivirus:true,realtime:true,signatures:'2026-12-22T12:00:00Z'},firewall:[{name:'Public',enabled:true}],bootAt:'2026-12-10T12:00:00Z',battery:{design:100,full:95,cycles:3},devices:[]},now);
 const by=Object.fromEntries(rows.map(r=>[r.id,r.state]));
 assert.equal(by['space:C:'],'warn');assert.equal(by['disk:SSD'],'ok');assert.equal(by.reboot,'warn');assert.equal(by.updates,'unknown');assert.equal(by.battery,'ok');
 assert.equal(healthChecks({defender:{antivirus:false,realtime:false},bootAt:null},now).find(r=>r.id==='antivirus').state,'bad');
});

test('a leitura rápida do Windows conta o mesmo e não segue ligações',{skip:process.platform!=='win32'},()=>box(async dir=>{
 const {createMeasure}=await import('../disk-reader.mjs'),{walkFiles}=await import('../clean-engine.mjs'),{startStorageScan,getStorageScan}=await import('../storage-engine.mjs');
 const root=path.join(dir,'raiz ção'),outside=path.join(dir,'fora');
 await put(path.join(root,'velho.bin'),'12345',9);await put(path.join(root,'a/novo.bin'),'123');await put(path.join(root,'b/grande.bin'),Buffer.alloc(2*1024**2));await put(path.join(outside,'x.bin'),'999');await symlink(outside,path.join(root,'ligacao'),'junction');
 const totals=await createMeasure(walkFiles)([{id:0,root},{id:1,root,before:Date.now()-3*86400000}],()=>{});
 assert.deepEqual(totals.get(0),{bytes:8+2*1024**2,files:3});assert.deepEqual(totals.get(1),{bytes:5,files:1});
 await startStorageScan({source:root});while(getStorageScan().phase==='running')await new Promise(r=>setTimeout(r,20));
 const job=getStorageScan();assert.equal(job.phase,'complete');assert.equal(job.result.bytes,8+2*1024**2);assert.equal(job.files,3);
 assert.deepEqual(job.result.children.map(c=>[c.name,c.bytes]),[['b',2*1024**2],['a',3]]);assert.equal(job.result.children[0].children[0].name,'grande.bin');assert.equal(job.result.omittedBytes,5);
}));
