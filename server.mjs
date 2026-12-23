import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {localApi} from './local-api.mjs';
const root=process.cwd();
const publicFiles=new Set(['widget.css','widget-view.js','companion-desk.js','care-desk.js','care-desk.css','native.css','motion.css','workbench.css','motion.js','optimization.js','optimization-model.js','tuning-view.js','environment-profile.js','native-ui.js','storage-view.js','treemap.js','live-monitor.js','monogram.js','guided-care.js','restart.js','boot-investigation.js','page-scenes.js','pages.css','interactions.css','handoff.css','workspace-input.js','protection-desk.js','library-inspector.js','app-catalog.js','symptom-investigation.js','driver-desk.js','driver-evidence.js','history-explorer.js','assets/fonts/InterVariable.woff2','assets/fonts/Manrope.ttf','assets/clara-mark.svg','assets/clara-handoff-mark.svg','assets/clara-icon.svg','assets/icon.png','index.html','styles.css','experience.css','notch.css','chrome.css','atelier.css','local.css','desktop.css','app.js','experience.js','notch.js','local.js','desktop.js','assistant.js','assistant-context.js','workspace-model.js','dist/Clara-prototipo.zip']);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.zip':'application/zip','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.png':'image/png'};
http.createServer(async(req,res)=>{
 try{
  if(!['127.0.0.1:4173','localhost:4173'].includes(req.headers.host)){res.writeHead(403).end();return}
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(await localApi(req,res,pathname))return;
  const relative=pathname==='/'?'index.html':pathname.slice(1);
  if(!['GET','HEAD'].includes(req.method)||!publicFiles.has(relative)){res.writeHead(404).end('Not found');return}
  const data=await readFile(path.join(root,relative));
  res.writeHead(200,{'Content-Type':mime[path.extname(relative)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(404).end('Not found')}
}).listen(4173,'127.0.0.1',()=>console.log('Clara local ready at http://127.0.0.1:4173'));
