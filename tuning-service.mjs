import {setTimeout as delay} from 'node:timers/promises';
import {randomUUID} from 'node:crypto';
import {mkdir,readFile,rename,unlink,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {schemes} from './windows-tuning.mjs';

const profiles={
 gaming:{power:schemes.performance,gameMode:1,controller:0},
 studio:{power:schemes.performance},
 daily:{power:schemes.balanced},
 battery:{power:schemes.saver}
};
const actions={
 power:{title:'Plano de energia',effect:'Altera o plano de todo o PC. Alto desempenho pode aumentar o consumo e o calor.'},
 gameMode:{title:'Modo de Jogo',effect:'Ativa a preferência de Modo de Jogo do Windows para este utilizador.'},
 controller:{title:'Atalho da Game Bar no comando',effect:'Impede que o botão do comando abra a Game Bar. Mantém disponíveis os outros atalhos e a captura.'}
};
const names={[schemes.performance]:'Alto desempenho',[schemes.balanced]:'Equilibrado',[schemes.saver]:'Poupança de energia'};
const error=message=>Object.assign(Error(message),{status:400});
const label=(key,value)=>value===null?'Predefinição do Windows':key==='power'?(names[value]||'Plano personalizado · '+value):value?'Ativado':'Desativado';
const validValue=(key,x)=>key==='power'?typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x):x===null||x===0||x===1;
const states=new Set(['queued','pending','applied','reverted','unchanged','conflict','unavailable','unconfirmed','notApplied']);
const MAX_HISTORY=30;

export function createTuningService({dataDir,adapters,confirm,now=Date.now}){
 const journal=path.join(dataDir,'optimization-actions.json');
 let busy=false,preview=null;
 async function exclusive(task){
  if(busy)throw error('Já existe uma operação de otimização em curso.');
  busy=true;
  try{return await task();}finally{busy=false;}
 }
 async function read(){
  try{
   const parsed=JSON.parse(await readFile(journal,'utf8'));
   if(parsed?.version!==1||!Array.isArray(parsed.batches)||parsed.batches.length>MAX_HISTORY)throw Error();
   for(const batch of parsed.batches){
    if(typeof batch.id!=='string'||!['apply','undo'].includes(batch.kind)||!Array.isArray(batch.items)||!batch.items.length||batch.items.length>3)throw Error();
    for(const entry of batch.items){
     if(!Object.hasOwn(actions,entry.key)||!validValue(entry.key,entry.before)||!validValue(entry.key,entry.after)||!states.has(entry.state))throw Error();
    }
   }
   return parsed.batches;
  }catch(err){
   if(err.code==='ENOENT')return [];
   throw error('Não foi possível ler o histórico de otimização. Revê o ficheiro de registo antes de alterar definições.');
  }
 }
 async function save(batches){
  await mkdir(dataDir,{recursive:true});
  const temporary=journal+'.'+randomUUID()+'.tmp';
  try{
   await writeFile(temporary,JSON.stringify({version:1,batches}),{flag:'wx',flush:true});
   for(let attempt=0;;attempt++){
    try{await rename(temporary,journal);break;}
    catch(err){
     if(attempt>=3||!['EPERM','EACCES','EBUSY'].includes(err.code))throw err;
     await delay(20*2**attempt);
    }
   }
  }catch{throw error('Não foi possível guardar o histórico. Consulta o estado atual antes de repetir.');}
  finally{await unlink(temporary).catch(()=>{});}
 }
 function describe(entry){return {...entry,...actions[entry.key],beforeLabel:label(entry.key,entry.before),afterLabel:label(entry.key,entry.after)};}
 async function reconcile(batches){
  let changed=false;
  for(const batch of batches){
   for(const entry of batch.items){
    if(entry.state==='queued'){entry.state='notApplied';changed=true;}
    if(entry.state!=='pending')continue;
    try{
     const current=await adapters[entry.key].read();
     if(!validValue(entry.key,current))continue;
     entry.state=current===entry.after?(batch.kind==='undo'?'reverted':'applied'):current===entry.before?'notApplied':'conflict';
     changed=true;
    }catch{ /* Keep the uncertain result until this setting can be read. */ }
   }
  }
  if(changed)await save(batches);
 }
 function undoable(batches,original){
  const prior=batches.slice(0,batches.indexOf(original));
  return original.items.filter(item=>item.state==='applied'&&!prior.some(batch=>batch.items.some(entry=>{
   if(entry.key!==item.key)return false;
   if(batch.source===original.id)return ['reverted','unchanged','pending'].includes(entry.state);
   return ['applied','reverted','pending'].includes(entry.state);
  })));
 }
 function publicHistory(batches){
  return batches.map(batch=>({...batch,items:batch.items.map(describe),canUndo:batch.kind==='apply'&&undoable(batches,batch).length>0}));
 }
 async function history(){return exclusive(async()=>{const batches=await read();await reconcile(batches);return publicHistory(batches);});}
 async function review(profile){
  return exclusive(async()=>{
   if(!Object.hasOwn(profiles,profile))throw error('Escolhe um perfil da Clara.');
   preview=null;
   const items=[];
   for(const [key,after] of Object.entries(profiles[profile])){
    const adapter=adapters[key];
    try{
     const before=await adapter.read();
     if(!validValue(key,before)||adapter.available&&!await adapter.available(after))throw Error();
     items.push(describe({key,before,after,state:before===after?'unchanged':'queued'}));
    }catch{items.push({...actions[key],key,state:'unavailable',beforeLabel:'Indisponível neste PC',afterLabel:label(key,after)});}
   }
   preview={id:randomUUID(),profile,expires:now()+5*60000,items};
   return {id:preview.id,expiresAt:new Date(preview.expires).toISOString(),items};
  });
 }
 async function execute(batches,{kind,profile,source,items}){
  const batch={id:randomUUID(),kind,profile,source,at:new Date(now()).toISOString(),items:items.map(({key,before,after})=>({key,before,after,state:'queued'}))};
  batches=[batch,...batches].slice(0,MAX_HISTORY);
  await save(batches);
  for(const entry of batch.items){
   const adapter=adapters[entry.key];
   let current;
   try{current=await adapter.read();}catch{entry.state='unavailable';await save(batches);continue;}
   if(current===entry.after){entry.state='unchanged';await save(batches);continue;}
   if(current!==entry.before){entry.state='conflict';await save(batches);continue;}
   entry.state='pending';
   await save(batches);
   try{await adapter.write(entry.after);}catch{ /* The current value decides the recorded result. */ }
   try{
    current=await adapter.read();
    entry.state=current===entry.after?(kind==='undo'?'reverted':'applied'):current===entry.before?'notApplied':'conflict';
   }catch{ /* Preserve pending until the next successful read. */ }
   await save(batches);
  }
  return publicHistory(batches);
 }
 async function apply(input){
  return exclusive(async()=>{
   if(!preview||preview.id!==input?.id||now()>=preview.expires)throw error('A revisão expirou. Volta a consultar o perfil.');
   const ids=input.keys;
   if(!Array.isArray(ids)||ids.length>3)throw error('Seleciona alterações disponíveis da revisão atual.');
   const items=preview.items.filter(item=>item.state==='queued'&&ids.includes(item.key));
   if(!items.length||items.length!==ids.length)throw error('Seleciona alterações disponíveis da revisão atual.');
   const batches=await read();
   await reconcile(batches);
   if(!await confirm('apply',items))return {cancelled:true,history:publicHistory(batches)};
   if(now()>=preview.expires)throw error('A revisão expirou. Volta a consultar o perfil.');
   const profile=preview.profile;
   preview=null;
   return {cancelled:false,history:await execute(batches,{kind:'apply',profile,items})};
  });
 }
 async function undo(id){
  return exclusive(async()=>{
   const batches=await read();
   await reconcile(batches);
   const original=batches.find(batch=>batch.id===id&&batch.kind==='apply');
   const items=original?undoable(batches,original).map(({key,before,after})=>describe({key,before:after,after:before})):[];
   if(!items.length)throw error('Já não há definições deste lote que possam ser revertidas.');
   if(!await confirm('undo',items))return {cancelled:true,history:publicHistory(batches)};
   preview=null;
   return {cancelled:false,history:await execute(batches,{kind:'undo',profile:original.profile,source:id,items})};
  });
 }
 return {review,apply,history,undo};
}
