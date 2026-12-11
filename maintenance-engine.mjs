import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Metadata only. The API always uses the current user's temporary directory.
// A root override exists for isolated filesystem tests, never for request input.
export async function inspectTemporaryFiles({root=os.tmpdir(),now=Date.now(),maxEntries=20000,maxMs=10000,maxDepth=16,sampleLimit=12}={}){
 const result={root:path.resolve(root),capturedAt:new Date(now).toISOString(),cutoffDays:7,visited:0,files:0,totalBytes:0,candidateFiles:0,candidateBytes:0,skipped:0,partial:false,available:true,samples:[]};
 let realRoot;const started=Date.now(),cutoff=now-7*86400000,stack=[{directory:result.root,depth:0}];
 try{const stat=await fs.lstat(result.root);if(stat.isSymbolicLink()||!stat.isDirectory())throw Error('A pasta temporária não é uma pasta local direta.');realRoot=await fs.realpath(result.root)}catch{result.available=false;result.note='A pasta temporária não está disponível nesta sessão.';return result}
 while(stack.length){
  if(result.visited>=maxEntries||Date.now()-started>=maxMs){result.partial=true;break}
  const {directory,depth}=stack.pop();let entries;
  try{const stat=await fs.lstat(directory),real=await fs.realpath(directory),relative=path.relative(realRoot,real);if(stat.isSymbolicLink()||relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative)){result.skipped++;continue}entries=await fs.opendir(directory)}catch{result.skipped++;result.partial=true;continue}
  try{for await(const entry of entries){
   if(result.visited>=maxEntries||Date.now()-started>=maxMs){result.partial=true;break}
   result.visited++;const full=path.join(directory,entry.name);let stat;
   try{stat=await fs.lstat(full)}catch{result.skipped++;result.partial=true;continue}
   if(stat.isSymbolicLink()){result.skipped++;continue}
   if(stat.isDirectory()){if(depth<maxDepth)stack.push({directory:full,depth:depth+1});else{result.skipped++;result.partial=true}continue}
   if(!stat.isFile()){result.skipped++;continue}
   result.files++;result.totalBytes+=stat.size;
   if(stat.mtimeMs<=cutoff){
    result.candidateFiles++;result.candidateBytes+=stat.size;
    result.samples.push({name:entry.name,path:full,bytes:stat.size,modifiedAt:stat.mtime.toISOString()});
    result.samples.sort((a,b)=>b.bytes-a.bytes);if(result.samples.length>sampleLimit)result.samples.pop();
   }
  }}catch{result.skipped++;result.partial=true}
 }
 result.note='Ficheiros sem alterações há pelo menos sete dias. A idade não prova que deixaram de ser necessários. Esta análise não elimina ficheiros nem verifica se estão abertos.';
 return result;
}
