import http from 'node:http';
import { readFile } from 'node:fs/promises';
const files=new Map([['/',['index.html','text/html; charset=utf-8']],['/index.html',['index.html','text/html; charset=utf-8']],['/gallery.css',['gallery.css','text/css; charset=utf-8']],['/gallery.js',['gallery.js','text/javascript; charset=utf-8']],['/references.json',['references.json','application/json; charset=utf-8']]]);
const server=http.createServer(async(req,res)=>{
  if(!['127.0.0.1:4174','localhost:4174'].includes(req.headers.host)||!['GET','HEAD'].includes(req.method)){res.writeHead(403);res.end();return;}
  let pathname;try{pathname=new URL(req.url,'http://127.0.0.1:4174').pathname;}catch{res.writeHead(400);res.end();return;}
  const entry=files.get(pathname);if(!entry){res.writeHead(404);res.end();return;}
  try{const body=await readFile(new URL(entry[0],import.meta.url));res.writeHead(200,{'Content-Type':entry[1],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src https:; media-src https:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});res.end(req.method==='HEAD'?undefined:body);}catch{res.writeHead(500);res.end();}
});
server.listen(4174,'127.0.0.1',()=>console.log('Galeria de referências: http://127.0.0.1:4174/'));
server.on('error',err=>{console.error(err.message);process.exitCode=1;});
