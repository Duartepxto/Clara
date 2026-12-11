import {readdir, lstat} from 'node:fs/promises';
import path from 'node:path';

// Only enumerate immediate children in known per-user app locations.
export async function inspectAppFolders(installedPaths, env=process.env,runningPaths=[]) {
 const local=env.LOCALAPPDATA;
 const roots=[local&&path.join(local,'Programs'),local,env.APPDATA].filter(Boolean);
 const known=new Set(installedPaths.flatMap(value=>{const normalized=path.normalize(value).replace(/[\\/]+$/,'');return [normalized.toLowerCase(),path.dirname(normalized).toLowerCase()];}));
 const ignored=new Set(['temp','packages','microsoft','programs','connecteddevicesplatform','publishers','virtualstore']);
 const running=runningPaths.map(value=>path.normalize(value).toLowerCase());
 const folders=[], notes=[];
 for(const root of new Set(roots)){
  let entries;
  try {const stat=await lstat(root);if(stat.isSymbolicLink()||!stat.isDirectory())continue;entries=await readdir(root,{withFileTypes:true});}
  catch(error){if(error.code!=='ENOENT')notes.push('Uma localização de aplicações não pôde ser consultada.');continue;}
  const directories=entries.filter(entry=>entry.isDirectory()&&!ignored.has(entry.name.toLowerCase()));
  if(directories.length>200)notes.push('Uma localização excedeu o limite de 200 pastas nesta leitura.');
  for(const entry of directories.slice(0,200)){
   const location=path.join(root,entry.name);
   const key=location.toLowerCase();
   if(known.has(key)||running.some(value=>value.startsWith(key+path.sep)))continue;
   try {
    if((await lstat(location)).isSymbolicLink())continue;
    folders.push({name:entry.name,path:location,kind:root===local||root===env.APPDATA?'Dados locais da aplicação':'Pasta de programas do utilizador'});
   }catch{if(!notes.includes('Algumas pastas mudaram ou estão inacessíveis.'))notes.push('Algumas pastas mudaram ou estão inacessíveis.');}
  }
 }
 return {folders,notes};
}
