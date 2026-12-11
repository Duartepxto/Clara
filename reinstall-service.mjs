import {promises as fs} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {validateEnvironment} from './environment-profile.js';

const bad=message=>Object.assign(Error(message),{status:400});
function localPath(value){if(typeof value!=='string'||value.length>32768||! /^[a-z]:[\\/]/i.test(value)||value.includes('\0'))throw bad('Indica um caminho local completo do Windows.');return path.win32.normalize(value)}
export async function browseFiles(input){
 const requested=localPath(input.path),root=await fs.realpath(requested),stat=await fs.stat(root);if(!stat.isDirectory())throw bad('Este caminho não é uma pasta.');
 const offset=Number.isInteger(input.offset)&&input.offset>=0?input.offset:0;
 const all=(await fs.readdir(root,{withFileTypes:true})).sort((a,b)=>Number(b.isDirectory())-Number(a.isDirectory())||a.name.localeCompare(b.name,'pt-PT'));
 const entries=await Promise.all(all.slice(offset,offset+150).map(async entry=>{const full=path.join(root,entry.name);let size=null,unavailable=false;try{if(entry.isFile())size=(await fs.lstat(full)).size}catch{unavailable=true}return {name:entry.name,path:full,directory:entry.isDirectory(),link:entry.isSymbolicLink(),bytes:size,unavailable}}));
 return {path:root,parent:path.dirname(root)===root?null:path.dirname(root),entries,total:all.length,offset,next:offset+entries.length<all.length?offset+entries.length:null};
}
export function validateRestartPlan(input){
 if(input?.format==='clara-environment')return {format:'clara-restart',version:2,createdAt:input.createdAt,environment:validateEnvironment(input),copies:[],selected:[]};
 if(!input||input.format!=='clara-restart'||input.version!==2||!Array.isArray(input.copies)||input.copies.length>500||!Array.isArray(input.selected)||input.selected.length>500)throw bad('Escolhe um plano de recomeço da Clara.');
 const text=v=>{if(typeof v!=='string'||v.length>32768||v.includes('\0'))throw bad('Campo inválido no plano.');return v};
 const relative=value=>typeof value==='string'&&value.length<=32768&&!value.includes('\0')&&!path.win32.isAbsolute(value)&&!value.includes(':')&&!value.split(/[\\/]/).includes('..')?value:null;
 return {format:'clara-restart',version:2,createdAt:typeof input.createdAt==='string'?input.createdAt:null,storageDrive:typeof input.storageDrive==='string'&&/^[a-z]:$/i.test(input.storageDrive)?input.storageDrive:null,environment:validateEnvironment(input.environment),selected:input.selected.map(row=>({source:localPath(row.source),name:text(row.name),directory:row.directory!==false})),copies:input.copies.map(row=>({source:localPath(row.source),target:localPath(row.target),relativeTarget:relative(row.relativeTarget),driveRelativeTarget:relative(row.driveRelativeTarget),files:Number.isSafeInteger(row.files)&&row.files>=0?row.files:0,bytes:Number.isFinite(row.bytes)&&row.bytes>=0?row.bytes:0,finishedAt:typeof row.finishedAt==='string'?row.finishedAt:null}))};
}
export async function saveRestartPlan(input,history,volumes){
 const destination=await fs.realpath(localPath(input.destination));if(!(await fs.stat(destination)).isDirectory())throw bad('Escolhe uma pasta de destino existente.');
 const system=volumes.find(v=>v.drive.toLowerCase()===(process.env.SystemDrive||'C:').toLowerCase()),target=volumes.find(v=>v.drive.toLowerCase()===destination.slice(0,2).toLowerCase());
 if(!system||!target||system.diskNumber==null||target.diskNumber==null)throw bad('Atualiza os discos para confirmar onde guardar o plano.');
 if(system.diskNumber===target.diskNumber)throw bad('Guarda o plano noutro disco físico que não o disco do Windows.');
 const checked=validateRestartPlan(input.plan),copied=new Set(),normalize=p=>p.replace(/[\\/]+$/,'').toLowerCase();
 const plan=validateRestartPlan({...checked,storageDrive:destination.slice(0,2),copies:history.filter(row=>{const source=normalize(row.source);if(row.phase!=='complete'||copied.has(source)||!checked.selected.some(item=>normalize(item.source)===source))return false;copied.add(source);return true}).map(row=>{const relative=path.relative(destination,row.target);return {source:row.source,target:row.target,relativeTarget:!relative.startsWith('..')&&!path.isAbsolute(relative)?relative:null,driveRelativeTarget:normalize(row.target.slice(0,2))===normalize(destination.slice(0,2))?row.target.slice(3):null,files:row.files,bytes:row.bytes,finishedAt:row.finishedAt}})});
 plan.createdAt=new Date().toISOString();
 const filename=path.join(destination,'Clara-Recomeco-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID().slice(0,6)+'.json');
 const serialized=JSON.stringify(plan,null,2);if(Buffer.byteLength(serialized)>1024*1024)throw bad('O plano final ultrapassa 1 MB. Divide o conteúdo em planos menores antes de guardar.');
 await fs.writeFile(filename,serialized,{flag:'wx'});return {path:filename,plan};
}
export async function inspectRestartPlan(input){
 if(Buffer.byteLength(JSON.stringify(input.plan))>1024*1024)throw bad('O plano ultrapassa 1 MB.');
 const plan=validateRestartPlan(input.plan),base=input.basePath?await fs.realpath(localPath(input.basePath)):null;
 const copies=await Promise.all(plan.copies.map(async copy=>{const target=base&&copy.relativeTarget?path.resolve(base,copy.relativeTarget):base&&copy.driveRelativeTarget&&copy.target.slice(0,2).toLowerCase()===plan.storageDrive?.toLowerCase()?path.join(path.parse(base).root,copy.driveRelativeTarget):copy.target;let available=false;try{available=(await fs.stat(target)).isDirectory()}catch{}return {...copy,target,available}}));
 return {plan:{...plan,copies,storageDrive:base?base.slice(0,2):plan.storageDrive},note:'A existência da pasta não verifica novamente o conteúdo. Confirma as cópias antes de recuperar.'};
}
