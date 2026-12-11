import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {createStartupService} from '../startup-service.mjs';

function fakeAdapter(){
 const items=[
  {id:'user-run:Steam',scope:'user-run',name:'Steam',command:'steam.exe -silent',enabled:true,manageable:true,label:'Steam'},
  {id:'machine-run:Driver',scope:'machine-run',name:'Driver',command:'driver.exe',enabled:true,manageable:false,label:'Driver'}
 ];
 return {items,list:async()=>items.map(i=>({...i})),set:async(scope,name,enabled)=>{const item=items.find(i=>i.scope===scope&&i.name===name);item.enabled=enabled;return {enabled}}};
}
async function setup(confirmAnswer=true){
 const dataDir=await mkdtemp(path.join(process.cwd(),'.clara-dev-startup-'));
 const adapter=fakeAdapter(),asked=[];
 const service=createStartupService({dataDir,adapter,confirm:async(kind,entry)=>{asked.push([kind,entry.name]);return confirmAnswer}});
 return {dataDir,adapter,asked,service};
}

test('desativa uma entrada do utilizador, regista e reverte',async()=>{
 const {dataDir,adapter,asked,service}=await setup();
 try{
  const result=await service.set({id:'user-run:Steam',enabled:false});
  assert.equal(result.action.state,'applied');
  assert.equal(adapter.items[0].enabled,false);
  assert.deepEqual(asked,[['disable','Steam']]);
  const history=await service.history();
  assert.equal(history.length,1);assert.equal(history[0].canUndo,true);
  const undone=await service.undo(history[0].id);
  assert.equal(undone.action.kind,'undo');
  assert.equal(adapter.items[0].enabled,true);
  const after=await service.history();
  assert.equal(after.find(a=>a.kind==='set').canUndo,false);
 }finally{await rm(dataDir,{recursive:true,force:true})}
});

test('não altera entradas de todos os utilizadores',async()=>{
 const {dataDir,adapter,service}=await setup();
 try{
  await assert.rejects(service.set({id:'machine-run:Driver',enabled:false}),/todos os utilizadores/);
  assert.equal(adapter.items[1].enabled,true);
 }finally{await rm(dataDir,{recursive:true,force:true})}
});

test('cancelar na confirmação não muda nada',async()=>{
 const {dataDir,adapter,service}=await setup(false);
 try{
  const result=await service.set({id:'user-run:Steam',enabled:false});
  assert.equal(result.cancelled,true);
  assert.equal(adapter.items[0].enabled,true);
  assert.equal((await service.history()).length,0);
 }finally{await rm(dataDir,{recursive:true,force:true})}
});

test('recusa reverter se o estado mudou fora da Clara',async()=>{
 const {dataDir,adapter,service}=await setup();
 try{
  await service.set({id:'user-run:Steam',enabled:false});
  adapter.items[0].enabled=true;
  const [entry]=await service.history();
  await assert.rejects(service.undo(entry.id),/fora da Clara/);
 }finally{await rm(dataDir,{recursive:true,force:true})}
});
