import {createHash} from 'node:crypto';
import {createWriteStream,promises as fs} from 'node:fs';
import path from 'node:path';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';

// New versions of Clara come only from her own public releases. The installer
// must match the size and SHA-256 that GitHub publishes before it can be opened.
const LATEST='https://api.github.com/repos/Duartepxto/Clara/releases/latest',PREFIX='https://github.com/Duartepxto/Clara/releases/download/',FILE='Clara-Instalar.exe',MAX=400*1024**2;
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const parts=v=>/^v?(\d+)\.(\d+)\.(\d+)$/.exec(v||'')?.slice(1).map(Number);
export function isNewer(next,current){const a=parts(next),b=parts(current);if(!a||!b)return false;for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i];return false}
export function readRelease(value,current){
 const asset=(value?.assets||[]).find(a=>a?.name===FILE),hash=/^sha256:([0-9a-f]{64})$/.exec(asset?.digest||'')?.[1];
 if(!parts(value?.tag_name))throw fail('A resposta do GitHub não tem uma versão válida.',502);
 const ok=Boolean(hash&&asset.browser_download_url?.startsWith(PREFIX)&&asset.size>0&&asset.size<=MAX);
 return {version:value.tag_name.replace(/^v/,''),current,newer:isNewer(value.tag_name,current),notes:String(value.body||'').slice(0,6000),publishedAt:value.published_at||null,installable:ok,...(ok?{url:asset.browser_download_url,size:asset.size,hash}:{})};
}
export function createUpdater({dataDir,version,portable=false,confirm=null,install=null,fetcher=fetch}){
 let found=null,job=null;const folder=path.join(dataDir,'updates');
 const open=()=>({current:version,portable,release:found&&{version:found.version,newer:found.newer,notes:found.notes,publishedAt:found.publishedAt,installable:found.installable,size:found.size},job:job&&{phase:job.phase,bytes:job.bytes,size:job.size,error:job.error}});
 return {
  status:open,busy:()=>job?.phase==='running',
  async check(){
   let r;try{r=await fetcher(LATEST,{headers:{Accept:'application/vnd.github+json','User-Agent':'clara-desktop'},signal:AbortSignal.timeout(15000)})}catch{throw fail('Não consegui falar com o GitHub. Vê a ligação à Internet.',502)}
   if(!r.ok)throw fail('O GitHub não disponibilizou a versão mais recente.',502);
   found=readRelease(await r.json(),version);return open();
  },
  async start(){
   if(!confirm||!install)throw fail('A atualização está disponível na aplicação Windows.',403);
   if(portable)throw fail('A versão portátil atualiza-se substituindo o ficheiro. Descarrega a nova no GitHub.');
   if(job?.phase==='running')throw fail('A atualização já está em curso.',409);
   if(!found?.newer||!found.installable)throw fail('Não há uma versão nova para instalar.');
   const release=found;if(!await confirm(release))return {cancelled:true};
   const current=job={phase:'running',bytes:0,size:release.size,error:null};
   (async()=>{
    const file=path.join(folder,`Clara-${release.version}.exe`);
    try{
     await fs.rm(folder,{recursive:true,force:true});await fs.mkdir(folder,{recursive:true});
     const r=await fetcher(release.url,{headers:{'User-Agent':'clara-desktop'}});if(!r.ok||!r.body)throw fail('Não foi possível descarregar a nova versão.');
     const hash=createHash('sha256');
     await pipeline(Readable.fromWeb(r.body),async function*(source){for await(const chunk of source){current.bytes+=chunk.length;if(current.bytes>release.size)throw fail('O ficheiro descarregado não corresponde ao publicado.');hash.update(chunk);yield chunk}},createWriteStream(file,{flags:'wx'}));
     if(current.bytes!==release.size||hash.digest('hex')!==release.hash)throw fail('O ficheiro descarregado não corresponde ao publicado. Não o abri.');
     current.phase='ready';await install(file);
    }catch(e){await fs.rm(folder,{recursive:true,force:true}).catch(()=>{});current.phase='error';current.error=e.status?e.message:'Não foi possível concluir a atualização.'}
   })();
   return open();
  }
 };
}
