import {execFile,spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {promises as fs} from 'node:fs';
import path from 'node:path';

const fail=(message,status=400)=>Object.assign(Error(message),{status});
// Clara's own bundled scripts, for this one process. The default policy of a
// fresh Windows refuses every script file, and with it every reading.
export const scriptArgs=name=>['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(process.env.CLARA_SCRIPTS_DIR||path.join(process.cwd(),'scripts'),name)];
export const care=(args,timeout=45000)=>new Promise((resolve,reject)=>execFile('powershell.exe',[...scriptArgs('windows-care.ps1'),...args],{windowsHide:true,timeout,maxBuffer:4*1024*1024,encoding:'utf8'},(err,out)=>{if(err)return reject(fail('O Windows não respondeu a este pedido.',502));try{resolve(JSON.parse(out.replace(/^\uFEFF/,'')))}catch{reject(fail('Resposta inesperada do Windows.',502))}}));
export const recycleBin={size:()=>care(['-Action','bin-size']),empty:()=>care(['-Action','bin-empty'],180000)};
export const runningNames=async()=>(await care(['-Action','names'])).names||[];

// Reads the facts and turns each one into ok / attention / problem, with the
// reason. There is no invented overall score.
export function healthChecks(h,now=Date.now()){
 const arr=v=>Array.isArray(v)?v:v?[v]:[];h={...h,volumes:arr(h.volumes),disks:arr(h.disks),antivirus:arr(h.antivirus),firewall:arr(h.firewall),devices:arr(h.devices).filter(Boolean)};
 const days=v=>v?Math.floor((now-Date.parse(v))/86400000):null,rows=[],add=(id,icon,title,state,detail,action=null)=>rows.push({id,icon,title,state,detail,action});
 const ago=n=>n<=0?'hoje':n===1?'ontem':`há ${n} dias`;
 for(const v of h.volumes||[]){if(!v.total)continue;const p=v.free/v.total,gb=(v.free/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:0});add('space:'+v.drive,'disk','Espaço em '+v.drive,p<.1?'bad':p<.2?'warn':'ok',`${gb} GB livres (${Math.round(p*100)}%).`,p<.2?{label:'Limpar',route:'clean'}:null)}
 for(const d of h.disks||[])add('disk:'+d.name,'disk','Disco '+d.name,d.health==='Healthy'?'ok':d.health==='Unhealthy'?'bad':'warn',d.health==='Healthy'?'O Windows não assinala problemas.':d.health==='Unhealthy'?'O Windows assinala uma falha. Copia já o que é importante.':'O Windows assinala um aviso neste disco.',d.health==='Healthy'?null:{label:'Ver leituras',route:'diagnostics',tab:'readings'});
 if(h.defender||h.antivirus?.length){const own=h.defender?.antivirus&&h.defender?.realtime,other=(h.antivirus||[]).find(n=>!/defender/i.test(n)),age=days(h.defender?.signatures);
  add('antivirus','shield','Antivírus',own?(age>7?'warn':'ok'):other?'warn':'bad',own?`Microsoft Defender ligado, atualizado ${age==null?'em data desconhecida':ago(age)}.`:other?`O Defender está desligado. Confirma que o ${other} está ativo.`:'A proteção em tempo real está desligada.',own&&!(age>7)?null:{label:'Abrir segurança',settings:'security'})}
 if(h.firewall?.length){const off=h.firewall.filter(f=>!f.enabled);add('firewall','lock','Firewall',off.length?'warn':'ok',off.length?`Desligada em ${off.length} ${off.length===1?'perfil':'perfis'} de rede.`:'Ligada em todas as redes.',off.length?{label:'Abrir segurança',settings:'security'}:null)}
 const patch=days(h.patchAt);add('updates','download','Atualizações do Windows',patch==null?'unknown':patch>60?'warn':'ok',patch==null?'Data indisponível.':`Última instalada ${ago(patch)}.`,patch==null||patch>60?{label:'Procurar',settings:'updates'}:null);
 const up=days(h.bootAt);add('reboot','refresh','Reinício',h.reboot?'warn':up>7?'warn':'ok',h.reboot?'O Windows precisa de reiniciar para acabar uma atualização.':up>7?`Sem reiniciar há ${up} dias. Reiniciar liberta memória presa.`:`Reiniciado ${ago(up)}.`);
 if(h.battery?.design>0){const p=Math.min(100,Math.round(100*h.battery.full/h.battery.design));add('battery','bolt','Bateria',p<60?'bad':p<80?'warn':'ok',`Guarda ${p}% da capacidade original${h.battery.cycles?` · ${h.battery.cycles} ciclos`:''}.`,{label:'Energia',settings:'power'})}
 add('devices','cpu','Dispositivos',h.devices?.length?'warn':'ok',h.devices?.length?h.devices.slice(0,3).join(', ')+(h.devices.length>3?` e mais ${h.devices.length-3}`:'')+' com problema.':'Nenhum dispositivo com erro.',h.devices?.length?{label:'Ver drivers',route:'diagnostics',tab:'drivers'}:null);
 const order={bad:0,warn:1,unknown:2,ok:3};return rows.sort((a,b)=>order[a.state]-order[b.state]);
}
export async function health(){const read=(name,optional)=>care(['-Action',name],60000).catch(e=>{if(optional)return {};throw e});
 const raw=Object.assign({},...await Promise.all([read('health'),read('health-disk',true),read('health-patch',true)]));return {capturedAt:raw.capturedAt,os:raw.os,build:raw.build,checks:healthChecks(raw)}}

const protectedNames=/^(clara|electron|explorer|powershell|pwsh|dwm|csrss|winlogon|lsass|services|system|idle|svchost|msmpeng)$/i;
export function createProcessControl({confirm=null,run=care}={}){
 let busy=false;
 const valid=name=>{if(typeof name!=='string'||!/^[\p{L}\p{N} ._+()-]{1,120}$/u.test(name)||/[*?[\]]/.test(name))throw fail('App desconhecida.');if(protectedNames.test(name))throw fail('Esta app faz falta ao Windows ou à Clara.',403)};
 return {
  async apps(){const v=await run(['-Action','apps']);return {apps:(v.apps||[]).filter(a=>!protectedNames.test(a.name))}},
  async close(input){
   if(!confirm)throw fail('Fechar apps está disponível na aplicação Windows.',403);
   valid(input?.name);if(busy)throw fail('Já há uma app a fechar.',409);busy=true;
   try{
    const force=input.force===true;
    if(!await confirm({name:input.name,label:String(input.label||input.name).slice(0,120),force}))return {cancelled:true};
    const v=await run(['-Action','close','-Name',input.name,'-Mode',force?'force':'ask']);
    if(!v.found)throw fail('A app já não está aberta, ou pertence ao Windows.');
    return v;
   }finally{busy=false}
  }
 };
}

// winget prints a fixed-width table and has no JSON output for upgrades. The
// column order is stable while the headings change with the Windows language.
export function parseUpgrades(text){
 const lines=text.split(/\r?\n/).map(l=>l.split('\r').pop().replace(/[\u0008]/g,'')),items=[];
 for(let i=1;i<lines.length;i++){
  if(!/^-{20,}\s*$/.test(lines[i]))continue;
  const head=lines[i-1],starts=[...head.matchAll(/\S+/g)].map(m=>m.index);if(starts.length<4)continue;
  for(let j=i+1;j<lines.length&&lines[j].trim();j++){
   const row=lines[j],tail=row.match(/\s(\S+)\s+(<?\s?\S+)\s+(\S+)(?:\s+(winget|msstore))?\s*$/);
   if(!tail||!/[.\w]/.test(tail[1]))continue;
   const id=tail[1],name=row.slice(0,tail.index).trim();
   if(!/^[\w.+-]+$/.test(id)||!id.includes('.')||!name||!/\d/.test(tail[3]))continue;
   items.push({id,name,current:tail[2].trim(),available:tail[3]});
  }
 }
 return [...new Map(items.map(i=>[i.id,i])).values()];
}
export function createUpdates({dataDir,confirm=null,exec=null}={}){
 let list=null,job=null;
 const call=exec||((args,onChild)=>new Promise((resolve,reject)=>{const child=spawn('winget.exe',args,{windowsHide:true});let out='';child.stdout.setEncoding('utf8');child.stdout.on('data',d=>{out=(out+d).slice(-400000)});child.stderr.resume();child.once('error',()=>reject(fail('O WinGet não está disponível neste Windows.',502)));child.once('close',code=>resolve({code,out}));onChild?.(child)}));
 const status=()=>job;
 const busy=()=>job?.phase==='running';
 return {
  status,busy,
  async check(){if(busy())throw fail('Há atualizações em curso.',409);const {out}=await call(['upgrade','--source','winget','--disable-interactivity']);list=parseUpgrades(out);return {capturedAt:new Date().toISOString(),items:list}},
  async start(input){
   if(!confirm)throw fail('Atualizar apps está disponível na aplicação Windows.',403);
   if(busy())throw fail('Há atualizações em curso.',409);
   const ids=Array.isArray(input?.ids)?[...new Set(input.ids)]:[],items=(list||[]).filter(i=>ids.includes(i.id));
   if(!items.length||items.length!==ids.length)throw fail('Escolhe apps da lista atual.');
   if(!await confirm(items))return {cancelled:true};
   const current=job={id:randomUUID(),phase:'running',stop:false,done:0,items:items.map(i=>({...i,state:'waiting'}))};
   (async()=>{
    for(const item of current.items){
     if(current.stop){item.state='stopped';continue}
     item.state='running';
     try{const {code}=await call(['upgrade','--id',item.id,'--exact','--source','winget','--silent','--disable-interactivity']);item.code=code;item.state=code===0?'done':'failed'}catch{item.state='failed'}
     current.done++;if(item.state==='done')list=(list||[]).filter(i=>i.id!==item.id);
    }
    current.phase='complete';
    if(dataDir)await fs.mkdir(dataDir,{recursive:true}).then(()=>fs.writeFile(path.join(dataDir,'last-updates.json'),JSON.stringify({at:new Date().toISOString(),items:current.items}))).catch(()=>{});
   })();
   return job;
  },
  stop(){if(busy())job.stop=true;return job}
 };
}
