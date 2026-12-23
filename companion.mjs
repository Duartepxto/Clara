import {randomUUID} from 'node:crypto';
import {promises as fs} from 'node:fs';
import path from 'node:path';

// What Clara does while her window is closed: a small settings file, a weekly
// look at what could be cleaned and a daily look for a new version. Both only
// read; nothing is cleaned or installed from here.
export const companionDefaults=Object.freeze({tray:true,widget:false,widgetStyle:'glass',widgetSize:'medium',widgetItems:Object.freeze(['cpu','memory','disk','battery']),widgetPosition:null,weekly:true,updates:true,openAtLogin:false,lastCheck:null,lastFound:null,lastUpdateCheck:null,trayTold:false});
const flag=v=>typeof v==='boolean',one=(...list)=>v=>list.includes(v),items=['cpu','memory','disk','gpu','network','battery','clock','uptime','clean'];
const rules={tray:flag,widget:flag,weekly:flag,updates:flag,openAtLogin:flag,widgetStyle:one('glass','light','dark'),widgetSize:one('small','medium','wide','tall','large'),widgetItems:v=>Array.isArray(v)&&v.length>0&&v.length<=items.length&&new Set(v).size===v.length&&v.every(i=>items.includes(i))};
const DAY=86400000,WORTH=1024**3;
export const checkDue=(settings,now)=>settings.weekly&&(!settings.lastCheck||now-Date.parse(settings.lastCheck)>=7*DAY);
export const updateDue=(settings,now)=>settings.updates&&(!settings.lastUpdateCheck||now-Date.parse(settings.lastUpdateCheck)>=DAY);

export function createCompanion({dataDir,measure,checkUpdate=async()=>null,notify,apply=async()=>{},now=Date.now}){
 const file=path.join(dataDir,'companion.json');let settings={...companionDefaults},busy=false,saving=Promise.resolve();
 const save=()=>{const value=JSON.stringify(settings);saving=saving.catch(()=>{}).then(async()=>{await fs.mkdir(dataDir,{recursive:true});const temp=file+'.'+randomUUID()+'.tmp';await fs.writeFile(temp,value);await fs.rename(temp,file)});return saving};
 return {
  async load(){try{const v=JSON.parse(await fs.readFile(file,'utf8'));for(const key of Object.keys(companionDefaults))if(key in v&&(!rules[key]||rules[key](v[key])))settings[key]=v[key]}catch{}return {...settings}},
  get:()=>({...settings}),
  async set(key,value){if(!Object.hasOwn(rules,key)||!rules[key](value))throw Object.assign(Error('Definição desconhecida.'),{status:400});settings[key]=value;await save();await apply(key,value,{...settings});return {...settings}},
  async remember(values){Object.assign(settings,values);await save()},
  // Called every so often; does the work only when it is due.
  async tick(){
   if(busy)return;busy=true;
   try{
    if(checkDue(settings,now())){
     const bytes=await measure();settings.lastCheck=new Date(now()).toISOString();settings.lastFound=bytes;await save();
     if(bytes>=WORTH)notify({title:'Há espaço para libertar',body:`A Clara encontrou ${(bytes/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:1})} GB que podes limpar. Escolhes tu o que sai.`,route:'clean'});
    }
    if(updateDue(settings,now())){
     settings.lastUpdateCheck=new Date(now()).toISOString();await save();
     const next=await checkUpdate();if(next?.newer)notify({title:'Há uma Clara nova',body:`A versão ${next.version} já saiu. Atualiza quando te der jeito.`,route:'settings'});
    }
   }catch{}finally{busy=false}
  }
 };
}
