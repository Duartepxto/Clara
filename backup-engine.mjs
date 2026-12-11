import {promises as fs,createReadStream,createWriteStream} from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
const plans=new Map();let active=null;
const failure=message=>Object.assign(new Error(message),{status:400});
async function scan(root){
 const files=[],dirs=[];let bytes=0;
 const rootStat=await fs.lstat(root);if(rootStat.isSymbolicLink())throw failure('Escolhe um ficheiro ou pasta sem ligação/junção.');
 if(rootStat.isFile())return {files:[{relative:path.basename(root),size:rootStat.size,mtimeMs:rootStat.mtimeMs}],dirs:[],bytes:rootStat.size};
 async function walk(relative=''){
  for(const entry of await fs.readdir(path.join(root,relative),{withFileTypes:true})){
   const rel=path.join(relative,entry.name),full=path.join(root,rel),stat=await fs.lstat(full);
   if(stat.isSymbolicLink())throw failure('A pasta contém uma ligação/junção: '+rel+'. Escolhe uma pasta sem ligações para esta primeira cópia.');
   if(stat.isDirectory()){dirs.push(rel);await walk(rel)}else if(stat.isFile()){files.push({relative:rel,size:stat.size,mtimeMs:stat.mtimeMs});bytes+=stat.size}else throw failure('Tipo de ficheiro não suportado: '+rel);
   if(files.length+dirs.length>150000)throw failure('Esta pasta ultrapassa o limite de 150 000 entradas. Divide a cópia em pastas menores.');
  }
 }
 await walk();dirs.sort();files.sort((a,b)=>a.relative.localeCompare(b.relative));return {files,dirs,bytes};
}
async function directory(input){if(typeof input!=='string'||!/^([a-z]:)[\\/]/i.test(input)||input.includes('\0'))throw failure('Indica o caminho completo de uma pasta local, por exemplo C:\\Projetos\\MeuProjeto.');const resolved=await fs.realpath(input);if(!(await fs.stat(resolved)).isDirectory())throw failure('O caminho tem de ser uma pasta existente.');return resolved;}
export async function planBackup(input,volumes){
 if((active?.phase==='running'||active?.finalizing))throw failure('Espera que a cópia em curso termine.');
 if(typeof input.source!=='string'||!/^([a-z]:)[\\/]/i.test(input.source)||input.source.includes('\0'))throw failure('Escolhe um caminho local completo.');
 if((await fs.lstat(input.source)).isSymbolicLink())throw failure('Escolhe uma origem sem ligação/junção.');
 const source=await fs.realpath(input.source),sourceStat=await fs.stat(source),destination=await directory(input.destination);
 if(!sourceStat.isDirectory()&&!sourceStat.isFile())throw failure('Origem não suportada.');
 const sourceRoot=sourceStat.isFile()?path.dirname(source):source;
 if(source.toLowerCase()===path.parse(source).root.toLowerCase())throw failure('Escolhe uma pasta, em vez da raiz inteira do disco.');
 const from=volumes.find(v=>v.drive.toLowerCase()===source.slice(0,2).toLowerCase()),to=volumes.find(v=>v.drive.toLowerCase()===destination.slice(0,2).toLowerCase());
 if(!from||!to||from.diskNumber==null||to.diskNumber==null)throw failure('Não foi possível confirmar os discos físicos. Atualiza o diagnóstico e volta a tentar.');
 if(from.diskNumber===to.diskNumber)throw failure('Escolhe uma pasta de destino noutro disco físico. Duas partições do mesmo disco não protegem de uma falha desse disco.');
 const snapshot=await scan(source);
 if(!snapshot.files.length)throw failure('A pasta não contém ficheiros para copiar.');
 if(to.freeBytes<snapshot.bytes+Math.max(100*1024*1024,snapshot.bytes*.02))throw failure('O destino não tem espaço livre suficiente, incluindo uma margem de segurança.');
 const id=randomUUID(),stamp=new Date().toISOString().replace(/[:.]/g,'-'),target=path.join(destination,`Clara-${path.basename(source)}-${stamp}-${id.slice(0,6)}`);
 plans.clear();plans.set(id,{id,source,sourceRoot,destination,target,...snapshot,expires:Date.now()+15*60*1000});
 return {id,source,destination,target,files:snapshot.files.length,directories:snapshot.dirs.length,bytes:snapshot.bytes,expiresAt:new Date(Date.now()+15*60*1000).toISOString()};
}
async function digest(file,signal,onBytes){const hash=createHash('sha256');for await(const chunk of createReadStream(file,{signal})){hash.update(chunk);onBytes?.(chunk.length)}return hash.digest('hex');}
export function getBackup(){if(!active)return null;const {controller,finalizing,...publicJob}=active;return finalizing?{...publicJob,phase:'running',stage:'A guardar o relatório',pct:Math.min(99,publicJob.pct)}:publicJob;}
export function cancelBackup(id){if(id!=null&&active?.id!==id)return getBackup();if((active?.phase==='running'||active?.finalizing)){active.cancelRequested=true;active.controller.abort();}return getBackup();}
export function startBackup(id,persist){
 const plan=plans.get(id);if(!plan||plan.expires<Date.now())throw failure('O plano expirou. Revê novamente as pastas.');if((active?.phase==='running'||active?.finalizing))throw failure('Já existe uma cópia em curso.');plans.delete(id);
 active={id:randomUUID(),phase:'running',stage:'A preparar',source:plan.source,target:plan.target,files:plan.files.length,done:0,bytes:plan.bytes,pct:0,startedAt:new Date().toISOString(),cancelRequested:false,controller:new AbortController()};
 const job=active,signal=job.controller.signal;
 (async()=>{
  try{
   {const {controller,...initialJob}=job;await persist(initialJob)}
   if((await fs.realpath(plan.destination))!==plan.destination)throw failure('O caminho do destino mudou. Revê o plano.');
   await fs.mkdir(plan.target,{recursive:false});
   for(const dir of plan.dirs){if(signal.aborted)throw Error('Cancelado');await fs.mkdir(path.join(plan.target,dir),{recursive:false})}
   const manifest=[];let processedBytes=0,workBytes=0;const advance=length=>{workBytes+=length;job.pct=Math.min(98,Math.floor(workBytes/Math.max(1,plan.bytes*3)*98))};
   for(const file of plan.files){
    if(signal.aborted)throw Error('Cancelado');
    const sourceFile=path.join(plan.sourceRoot,file.relative),targetFile=path.join(plan.target,file.relative),before=await fs.lstat(sourceFile);
    if((await fs.realpath(sourceFile)).toLowerCase()!==sourceFile.toLowerCase())throw failure('O caminho da origem mudou: '+file.relative);
    if(!before.isFile()||before.isSymbolicLink()||before.size!==file.size||before.mtimeMs!==file.mtimeMs)throw failure('A origem mudou desde a revisão: '+file.relative);
    job.stage='A copiar';job.current=file.relative;
    const input=createReadStream(sourceFile,{signal});input.on('data',chunk=>advance(chunk.length));await pipeline(input,createWriteStream(targetFile,{flags:'wx',signal}));
    job.stage='A comparar conteúdo';
    const [sourceHash,targetHash]=await Promise.all([digest(sourceFile,signal,advance),digest(targetFile,signal,advance)]),after=await fs.lstat(sourceFile);
    if(sourceHash!==targetHash||after.size!==before.size||after.mtimeMs!==before.mtimeMs)throw failure('Não foi possível verificar '+file.relative+'. Fecha aplicações que estejam a alterar a pasta e cria uma nova cópia.');
    await fs.utimes(targetFile,before.atime,before.mtime);
    manifest.push({path:file.relative,bytes:file.size,mtime:before.mtime.toISOString(),sha256:targetHash});processedBytes+=file.size;job.done++;job.pct=Math.max(job.pct,Math.min(99,Math.round(processedBytes/plan.bytes*99)||Math.round(job.done/plan.files.length*99)));
   }
   job.stage='A confirmar a pasta';const final=await scan(plan.source);
   if(final.files.length!==plan.files.length||final.files.some((f,i)=>f.relative!==plan.files[i].relative||f.size!==plan.files[i].size||f.mtimeMs!==plan.files[i].mtimeMs)||final.dirs.length!==plan.dirs.length||final.dirs.some((d,i)=>d!==plan.dirs[i]))throw failure('A pasta mudou durante a cópia. A cópia não foi marcada como verificada.');
   if(signal.aborted)throw Error('Cancelado');
   const report={format:'clara-backup',version:1,source:plan.source,target:plan.target,createdAt:new Date().toISOString(),verification:'SHA-256',files:manifest,directories:plan.dirs};
   await fs.writeFile(path.join(plan.target,`.clara-manifest-${job.id}.json`),JSON.stringify(report,null,2),{flag:'wx'});
   job.phase='complete';job.pct=100;job.stage='Conteúdo verificado';job.finishedAt=new Date().toISOString();
  }catch(error){job.phase=job.cancelRequested?'cancelled':'error';job.stage=job.cancelRequested?'Cópia interrompida':'Cópia por concluir';job.error=job.cancelRequested?'Os originais estão intactos. A pasta de destino pode conter uma cópia parcial.':error.message;job.finishedAt=new Date().toISOString();}
  job.finalizing=true;try{const {controller,finalizing,...finishedJob}=job;await persist(finishedJob)}catch{job.persistenceWarning='Não foi possível atualizar o histórico local. Guarda o resumo exportado e confirma o conteúdo da pasta de destino.'}finally{job.finalizing=false}
 })();return getBackup();
}
