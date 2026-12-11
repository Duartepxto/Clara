export function validatePackageIds(ids){
 if(!Array.isArray(ids)||ids.length>1000)throw Error('Lista de pacotes inválida.');
 for(const id of ids)if(typeof id!=='string'||id.length>180||! /^[a-z0-9][a-z0-9._-]*\.[a-z0-9][a-z0-9._-]*$/i.test(id))throw Error('O plano inclui um identificador WinGet inválido.');
 return [...new Map(ids.map(id=>[id.toLowerCase(),id])).values()];
}
const types=new Set(['Desenvolvimento','Vídeo','Fotografia','Documentos']);
function text(value,max){if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u001f]/.test(value))throw Error('O plano contém um campo inválido.');return value.trim()}
export function validateEnvironment(input){
 if(!input||input.format!=='clara-environment'||input.version!==1||!Array.isArray(input.folders)||!Array.isArray(input.apps)||input.folders.length>500||input.apps.length>3000)throw Error('Escolhe um plano de recomeço exportado pela Clara.');
 const folders=input.folders.map(row=>{if(!row||typeof row!=='object')throw Error('Pasta inválida no plano.');const source=text(row.source,32768);if(!/^[a-z]:\\/i.test(source))throw Error('O plano inclui um caminho que não é uma pasta Windows absoluta.');return {name:text(row.name,120),source,type:types.has(row.type)?row.type:'Documentos'}});
 const apps=input.apps.map(row=>{if(!row||typeof row!=='object')throw Error('Aplicação inválida no plano.');return {name:text(row.name,300),version:typeof row.version==='string'?row.version.slice(0,200):'',publisher:typeof row.publisher==='string'?row.publisher.slice(0,300):''}});
 return {format:'clara-environment',version:1,createdAt:typeof input.createdAt==='string'?input.createdAt:null,folders,apps,packages:validatePackageIds(input.packages||[])};
}
export function createEnvironment(folders,apps,packages=[]){return validateEnvironment({format:'clara-environment',version:1,createdAt:new Date().toISOString(),folders,apps,packages})}
const key=source=>source.replace(/\\+$/,'').toLocaleLowerCase('en-US');
export function mergeEnvironmentFolders(existing,incoming){
 const result=[...existing],known=new Set(existing.map(row=>key(row.source)));
 for(const row of incoming){if(known.has(key(row.source)))continue;known.add(key(row.source));result.push({...row})}
 return result;
}
export function missingApplications(plan,inventory){
 const installed=new Set(inventory.map(app=>app.name.trim().toLocaleLowerCase('pt-PT')));
 return plan.filter(app=>!installed.has(app.name.trim().toLocaleLowerCase('pt-PT')));
}

export function libraryEntries(followed,history,hidden=[]){
 const concealed=new Set(hidden.map(key)),completed=history.filter(row=>row.phase==='complete'),all=new Map();
 for(const item of followed)if(!all.has(key(item.source)))all.set(key(item.source),item);
 for(const item of completed)if(!all.has(key(item.source)))all.set(key(item.source),{source:item.source,name:item.source.split(/[\\/]/).filter(Boolean).pop()||item.source,type:'Documentos'});
 return [...all.values()].filter(item=>!concealed.has(key(item.source))).map(item=>{const copy=completed.find(row=>key(row.source)===key(item.source));return {...item,backed:!!copy,copy}});
}
