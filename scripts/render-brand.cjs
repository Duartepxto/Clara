// Exporta as peças da marca e as capturas da app real para PNG.
//   npx electron scripts/render-brand.cjs            → marca (brand/export.html e brand/index.html)
//   npx electron scripts/render-brand.cjs --screens  → capturas da app (precisa de `npm run preview` a correr)
const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.join(__dirname,'..');
const screensOnly=process.argv.includes('--screens');
const wait=ms=>new Promise(r=>setTimeout(r,ms));

async function open(url,width,height){
 const win=new BrowserWindow({show:false,width,height,useContentSize:true,frame:false,transparent:true,backgroundColor:'#00000000',webPreferences:{offscreen:true,backgroundThrottling:false}});
 await win.loadURL(url).catch(e=>console.warn('aviso:',e.message));await wait(1500);
 const cdp=win.webContents.debugger;cdp.attach('1.3');
 await cdp.sendCommand('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 await win.webContents.executeJavaScript('document.fonts.ready.then(()=>true)');
 return {win,cdp};
}
async function shot(cdp,file,clip,{scale=1,transparent=false}={}){
 await cdp.sendCommand('Emulation.setDefaultBackgroundColorOverride',transparent?{color:{r:0,g:0,b:0,a:0}}:{});
 const {data}=await cdp.sendCommand('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,fromSurface:true,clip:{...clip,scale}});
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(data,'base64'));
 console.log('✓',path.relative(root,file));
}
const rects=async(win,selector,cdp)=>{
 // A página inteira cabe na janela: sem barra de deslocamento, as medidas são as da captura.
 if(cdp){const height=await win.webContents.executeJavaScript('Math.ceil(document.documentElement.scrollHeight)');const width=await win.webContents.executeJavaScript('innerWidth');await cdp.sendCommand('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await wait(400)}
 return win.webContents.executeJavaScript(`[...document.querySelectorAll(${JSON.stringify(selector)})].map(e=>{const r=e.getBoundingClientRect();return {name:e.dataset.export||'',x:r.left+scrollX,y:r.top+scrollY,width:Math.ceil(r.width),height:Math.ceil(r.height)}})`)};

async function brand(){
 const {win,cdp}=await open(pathToFileURL(path.join(root,'brand/export.html')).href,1400,1000);
 for(const r of await rects(win,'[data-export]',cdp)){
  const lockup=r.name.startsWith('lockup');
  await shot(cdp,path.join(root,'brand',lockup?'logo':'export',`clara-${r.name}${lockup?'@2x':''}.png`),r,{scale:lockup?2:1,transparent:lockup});
 }
 const book=await open(pathToFileURL(path.join(root,'brand/index.html')).href,1336,800);
 let i=1;for(const r of await rects(book.win,'.page',book.cdp))await shot(book.cdp,path.join(root,'brand/book',`${String(i++).padStart(2,'0')}.png`),r);
 book.win.destroy();win.destroy();
}

async function screens(){
 const base='http://127.0.0.1:4173/';
 const {win,cdp}=await open(base+'#overview',1440,900);
 const go=async(route,ms=5000)=>{await win.webContents.executeJavaScript(`location.hash=${JSON.stringify(route)}`);await wait(ms)};
 const full={x:0,y:0,width:1440,height:900};
 const js=code=>win.webContents.executeJavaScript(code);
 const save=name=>shot(cdp,path.join(root,'docs/media',name+'.png'),full);
 await wait(3000);
 await go('#care',1500);await js(`document.querySelector('[data-care="scan"]')?.click()`);await wait(15000);
 await js(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Continuar'))?.click()`);await wait(4000);await save('otimizar-tudo');
 await go('#cleanup',1500);await save('ferramentas');
 // O mapa usa uma pasta do Windows, para não mostrar pastas pessoais.
 await go('#storage',2500);await js(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Escolher uma pasta'))?.click()`);await wait(600);
 await js(`(()=>{const f=document.querySelector('#local-scan-form');f.source.value=(${JSON.stringify(process.env.SystemRoot||'C:\\Windows')});f.requestSubmit()})()`);await wait(16000);await save('disco');
 await go('#resources',12000);await save('recursos');
 // A Visão geral fica para o fim, quando o Windows já respondeu às leituras.
 await go('#overview',9000);await save('visao-geral');
 win.destroy();
}

app.disableHardwareAcceleration();
app.whenReady().then(async()=>{try{await(screensOnly?screens():brand())}catch(e){console.error(e);process.exitCode=1}app.quit()});
