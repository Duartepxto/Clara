import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';

// A single Windows reader is shared by every window. Polling never launches a
// second reader; its lease expires when no visible client requests measurements.
let worker=null,windowsSample=null,workerError='',lastDemand=0,previous=null,cached=null,clock=0;
const cpuTimes=()=>os.cpus().reduce((v,c)=>({idle:v.idle+c.times.idle,total:v.total+Object.values(c.times).reduce((a,b)=>a+b,0)}),{idle:0,total:0});
function startReader(){
 if(worker||process.platform!=='win32')return;
 workerError='';windowsSample=null;
 const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(process.env.CLARA_SCRIPTS_DIR||path.join(process.cwd(),'scripts'),'windows-monitor.ps1'),'-ParentId',String(process.pid)],{windowsHide:true,stdio:['ignore','pipe','pipe']});
 worker=child;let buffer='';
 child.stdout.setEncoding('utf8');
 child.stdout.on('data',chunk=>{buffer+=chunk;if(buffer.length>4*1024*1024){buffer='';workerError='Resposta do Windows demasiado grande.';child.kill();return}let end;while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end).replace(/^\uFEFF/,'').trim();buffer=buffer.slice(end+1);if(!line)continue;try{const value=JSON.parse(line);if(value&&typeof value.capturedAt==='string')windowsSample={...value,processes:value.processes||windowsSample?.processes||[],processCount:value.processCount??windowsSample?.processCount}}catch{workerError='Não foi possível interpretar os contadores do Windows.'}}});
 child.stderr.on('data',()=>{workerError='Alguns contadores do Windows não estão disponíveis.'});
 const clear=()=>{if(worker===child)worker=null};
 child.once('error',()=>{workerError='Não foi possível iniciar a monitorização do Windows.';clear()});child.once('exit',clear);
}
const lease=setInterval(()=>{if(worker&&Date.now()-lastDemand>12000){worker.kill();worker=null;windowsSample=null;previous=null}},4000);lease.unref();
export function stopTelemetry(){if(worker)worker.kill();worker=null;windowsSample=null;previous=null}
process.once('exit',stopTelemetry);
export function telemetrySnapshot(){
 if(process.platform!=='win32')throw Error('A monitorização local requer Windows.');
 lastDemand=Date.now();startReader();
 if(cached&&Date.now()-clock<700)return cached;
 const cpus=os.cpus(),current={...cpuTimes(),cores:cpus.map(c=>({idle:c.times.idle,total:Object.values(c.times).reduce((a,b)=>a+b,0)}))},delta=previous?current.total-previous.total:0;
 const cpuPercent=delta>0?Math.max(0,Math.min(100,100*(1-(current.idle-previous.idle)/delta))):null;
 const cores=previous?.cores?.length===current.cores.length?current.cores.map((c,i)=>{const d=c.total-previous.cores[i].total;return d>0?Math.max(0,Math.min(100,100*(1-(c.idle-previous.cores[i].idle)/d))):null}):[];previous=current;
 const total=os.totalmem(),free=os.freemem(),stale=!windowsSample||Date.now()-Date.parse(windowsSample.capturedAt)>15000;
 clock=Date.now();cached={capturedAt:new Date().toISOString(),cpu:{name:cpus[0]?.model||'Processador',logicalCores:cpus.length,speedMHz:cpus[0]?.speed||null,percent:cpuPercent,cores},memory:{totalBytes:total,usedBytes:total-free,percent:total?100*(1-free/total):null},uptimeSeconds:os.uptime(),windows:windowsSample,windowsStale:stale,readerError:workerError};return cached;
}
