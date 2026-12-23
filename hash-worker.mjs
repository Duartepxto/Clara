import {parentPort} from 'node:worker_threads';
import {createHash} from 'node:crypto';
import {createReadStream} from './disk.mjs';
// Reading gigabytes here keeps the window and every other request responsive.
parentPort.on('message',({id,file,end})=>{
 const hash=createHash('sha256');let seen=0,told=0;
 createReadStream(file,{highWaterMark:1<<20,...(end?{end}:{})})
  .on('data',chunk=>{hash.update(chunk);seen+=chunk.length;if(seen-told>16<<20){parentPort.postMessage({id,seen:seen-told});told=seen}})
  .on('error',error=>parentPort.postMessage({id,error:error.message}))
  .on('end',()=>parentPort.postMessage({id,seen:seen-told,value:hash.digest('hex')}));
});
