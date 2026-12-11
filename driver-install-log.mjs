import {open} from 'node:fs/promises';
import path from 'node:path';

const MAX_BYTES=2*1024*1024;

// SetupAPI uses local system time. Keep that value as logged rather than guessing UTC.
export function parseDeviceInstallLog(text,deviceIds){
 const requested=new Map(deviceIds.filter(Boolean).map(id=>[id.toLowerCase(),id]));
 const results=[];
 let section=null;
 for(const row of text.split(/\r?\n/)){
  const heading=row.match(/^>>>\s*\[([^\]]+)\]/);
  if(heading){
   const [,title]=heading;
   const split=title.lastIndexOf(' - ');
   const id=split<0?null:requested.get(title.slice(split+3).trim().toLowerCase());
   section=id&&/^Device Install\b/i.test(title)?{deviceId:id,action:title.slice(0,split),at:null,inf:null,status:null}:null;
   continue;
  }
  if(!section)continue;
  const start=row.match(/^>>>\s+Section start\s+(\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?)/);
  if(start)section.at=start[1];
  const inf=row.match(/\bPublished Inf Name\s*[:=]\s*([a-z0-9._-]+\.inf)\b/i);
  if(inf)section.inf=inf[1];
  const exit=row.match(/^<<<\s*\[Exit status:\s*([^\]]{1,100})\]/i);
  if(exit){
   section.status=exit[1].trim();
   if(section.at)results.push(section);
   section=null;
  }
 }
 return results.sort((a,b)=>b.at.localeCompare(a.at)).slice(0,60);
}

export async function readDeviceInstallLog(deviceIds,{systemRoot=process.env.SystemRoot||'C:\\Windows'}={}){
 let file;
 try{
  file=await open(path.join(systemRoot,'INF','setupapi.dev.log'),'r');
  const {size}=await file.stat();
  const header=Buffer.alloc(2);
  await file.read(header,0,2,0);
  const utf16=header[0]===0xff&&header[1]===0xfe;
  let offset=Math.max(0,size-MAX_BYTES);
  if(utf16&&offset%2)offset--;
  const buffer=Buffer.alloc(size-offset);
  const {bytesRead}=await file.read(buffer,0,buffer.length,offset);
  const text=buffer.subarray(0,bytesRead).toString(utf16?'utf16le':'utf8').replace(/^\uFEFF/,'');
  return {available:true,partial:offset>0,items:parseDeviceInstallLog(text,deviceIds)};
 }catch{return {available:false,partial:false,items:[]};}
 finally{await file?.close().catch(()=>{});}
}
