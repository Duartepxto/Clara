const {app,BrowserWindow,protocol,ipcMain,dialog,shell,Menu,nativeTheme,screen}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {Readable}=require('node:stream');
protocol.registerSchemesAsPrivileged([{scheme:'clara',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
const appRoot=path.resolve(__dirname,'..');
let window,quitting=false,localApi,getBackup,packageService;
if(!app.requestSingleInstanceLock()){app.quit()}else{
 app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.show();window.focus()}});
 app.whenReady().then(start).catch(error=>{dialog.showErrorBox('Não foi possível abrir a Clara',error.message);app.exit(1)});
}
const localURL=url=>{try{const u=new URL(url);return u.protocol==='clara:'&&u.hostname==='app'}catch{return false}};
function trusted(event){if(!window||event.sender!==window.webContents||!event.senderFrame||event.senderFrame.routingId!==window.webContents.mainFrame.routingId||event.senderFrame.processId!==window.webContents.mainFrame.processId||!localURL(event.senderFrame.url))throw Error('Pedido não autorizado.');}
async function start(){
 app.setAppUserModelId('pt.clara.desktop');
 process.env.CLARA_DATA_DIR=path.join(app.getPath('userData'),'data');
 process.env.CLARA_SCRIPTS_DIR=app.isPackaged?path.join(process.resourcesPath,'app.asar.unpacked','scripts'):path.join(appRoot,'scripts');
 const local=await import(pathToFileURL(path.join(appRoot,'local-api.mjs')).href);
 ({localApi,packageService}=local);
 const appUsage=local.desktopAppUsage();
 await appUsage.init();
 ({getBackup}=await import(pathToFileURL(path.join(appRoot,'backup-engine.mjs')).href));
 const {createTemporaryCleanup}=await import(pathToFileURL(path.join(appRoot,'temporary-cleanup.mjs')).href);
 const temporaryCleanup=createTemporaryCleanup({
  root:process.env.LOCALAPPDATA?path.join(process.env.LOCALAPPDATA,'Temp'):null,
  recycle:file=>shell.trashItem(file),
  async confirm({count,bytes}){
   if(!window||window.isDestroyed())return false;
   const size=(bytes/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:2});
   const result=await dialog.showMessageBox(window,{
    type:'question',title:'Mover para a Reciclagem',message:`Mover ${count} ${count===1?'ficheiro temporário':'ficheiros temporários'} para a Reciclagem?`,
    detail:`Tamanho lógico da seleção: ${size} MB. Confirma o espaço disponível depois de rever a Reciclagem.`,
    buttons:['Cancelar','Mover para a Reciclagem'],defaultId:0,cancelId:0,noLink:true
   });
   return result.response===1;
  }
 });
 const {createWindowsTuning}=await import(pathToFileURL(path.join(appRoot,'windows-tuning.mjs')).href);
 const {createTuningService}=await import(pathToFileURL(path.join(appRoot,'tuning-service.mjs')).href);
 const tuning=createTuningService({dataDir:process.env.CLARA_DATA_DIR,adapters:createWindowsTuning(),
  async confirm(kind,items){
   if(!window||window.isDestroyed())return false;
   const undo=kind==='undo';
   const result=await dialog.showMessageBox(window,{
    type:'question',title:undo?'Reverter otimização':'Aplicar otimização',
    message:undo?'Repor os valores anteriores das definições deste lote que ainda podem ser revertidas?':'Aplicar as alterações selecionadas ao Windows?',
    detail:items.map(item=>`${item.title}: ${item.beforeLabel} → ${item.afterLabel}`).join('\n'),
    buttons:['Cancelar',undo?'Reverter alterações':'Aplicar alterações'],defaultId:0,cancelId:0,noLink:true
   });
   return result.response===1;
  }
 });
 const {createStartupService,windowsStartup}=await import(pathToFileURL(path.join(appRoot,'startup-service.mjs')).href);
 const startupControl=createStartupService({dataDir:process.env.CLARA_DATA_DIR,adapter:windowsStartup(),
  async confirm(kind,entry){
   if(!window||window.isDestroyed())return false;
   const enable=kind==='enable'||kind==='undo'&&entry.after===true;
   const result=await dialog.showMessageBox(window,{
    type:'question',title:kind==='undo'?'Reverter alteração de arranque':enable?'Ativar no arranque':'Desativar no arranque',
    message:enable?`Deixar «${entry.label}» iniciar com o Windows?`:`Impedir «${entry.label}» de iniciar com o Windows?`,
    detail:`A entrada não é apagada: a Clara muda apenas o interruptor de arranque deste utilizador, como o Gestor de Tarefas. Podes reverter no Histórico.\n\n${entry.command||''}`,
    buttons:['Cancelar',enable?'Ativar':'Desativar'],defaultId:0,cancelId:0,noLink:true
   });
   return result.response===1;
  }
 });
 const localData={
  async confirm({bytes,files}){
   if(!window||window.isDestroyed())return false;
   const result=await dialog.showMessageBox(window,{
    type:'warning',title:'Apagar dados locais',message:'Apagar os dados locais da Clara?',
    detail:`${files} ficheiros · ${(bytes/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:1})} MB: histórico de cópias, alterações de otimização e de arranque, observação de utilização e casos guardados. Não toca nos teus ficheiros nem nas definições do Windows, mas deixa de ser possível reverter pela Clara as alterações já feitas. A Clara reinicia a seguir.`,
    buttons:['Cancelar','Apagar dados locais'],defaultId:0,cancelId:0,noLink:true
   });
   return result.response===1;
  },
  done(){setTimeout(()=>{app.relaunch();app.exit(0)},600)}
 };
 const allowed=new Set(['index.html','styles.css','experience.css','notch.css','chrome.css','atelier.css','local.css','desktop.css','native.css','motion.css','workbench.css','motion.js','optimization.js','optimization-model.js','tuning-view.js','environment-profile.js','app.js','experience.js','notch.js','local.js','desktop.js','assistant.js','assistant-context.js','workspace-model.js','storage-view.js','treemap.js','live-monitor.js','monogram.js','guided-care.js','restart.js','boot-investigation.js','page-scenes.js','pages.css','interactions.css','handoff.css','workspace-input.js','protection-desk.js','library-inspector.js','app-catalog.js','symptom-investigation.js','driver-desk.js','driver-evidence.js','history-explorer.js','native-ui.js','assets/fonts/InterVariable.woff2','assets/fonts/Manrope.ttf','assets/clara-mark.svg','assets/clara-handoff-mark.svg','assets/clara-icon.svg','assets/icon.png']);
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.png':'image/png'};
 protocol.handle('clara',async request=>{
  const u=new URL(request.url);if(u.hostname!=='app')return new Response('Not found',{status:404});
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"};
  try{
   const name=decodeURIComponent(u.pathname).replace(/^\//,'')||'index.html';
   if(u.pathname.startsWith('/api/')){
    if(request.headers.get('Origin')&&!['clara://app','null'].includes(request.headers.get('Origin')))return new Response('Forbidden',{status:403});
    const input=Buffer.from(await request.arrayBuffer());if(input.length>(u.pathname.startsWith('/api/reinstall/')?2*1024*1024:12000))return new Response('Too large',{status:413});
    const req=Readable.from(input.length?[input]:[]);req.method=request.method;req.headers={host:'127.0.0.1:4173',origin:'http://127.0.0.1:4173','x-clara-token':request.headers.get('x-clara-token')};
    let status=200,payload='';const res={writeHead(code){status=code;return this},end(value){payload=value||''}};
    await localApi(req,res,u.pathname,{temporaryCleanup,tuning,appUsage,startupControl,localData});return new Response(payload,{status,headers:{...headers,'Content-Type':'application/json'}});
   }
   if(!['GET','HEAD'].includes(request.method)||!allowed.has(name))return new Response('Not found',{status:404});
   return new Response(request.method==='HEAD'?null:await fs.readFile(path.join(appRoot,name)),{headers:{...headers,'Content-Type':mime[path.extname(name)]||'application/octet-stream'}});
  }catch{return new Response('Não foi possível concluir o pedido.',{status:500})}
 });
 Menu.setApplicationMenu(null);
 ipcMain.handle('clara:choose-folder',async event=>{trusted(event);const result=await dialog.showOpenDialog(window,{title:'Escolher uma pasta',properties:['openDirectory','dontAddToRecent']});return result.canceled?null:result.filePaths[0]});
 ipcMain.handle('clara:reveal-path',async(event,value)=>{trusted(event);if(typeof value!=='string'||value.length>32768||!path.isAbsolute(value)||value.includes('\0'))throw Error('Caminho inválido.');await fs.access(value);shell.showItemInFolder(value);return true});
 ipcMain.handle('clara:app-info',event=>{trusted(event);return {name:'Clara',version:app.getVersion(),dataPath:process.env.CLARA_DATA_DIR,packaged:app.isPackaged}});
 ipcMain.on('clara:theme',(event,value)=>{trusted(event);if(!['light','dark'].includes(value))return;nativeTheme.themeSource=value;window.setTitleBarOverlay({color:value==='dark'?'#0b0b0f':'#f2f2f6',symbolColor:value==='dark'?'#edf0f5':'#252a34'})});
 const area=screen.getPrimaryDisplay().workArea;
 const width=Math.min(1420,area.width-24),height=Math.min(940,area.height-24);
 window=new BrowserWindow({width,height,x:area.x+Math.round((area.width-width)/2),y:area.y+Math.round((area.height-height)/2),minWidth:Math.min(720,width),minHeight:Math.min(500,height),show:false,title:'Clara',backgroundColor:'#eef1f7',icon:path.join(appRoot,'assets/icon.png'),titleBarStyle:'hidden',titleBarOverlay:{color:'#f2f2f6',symbolColor:'#252a34',height:46},webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webSecurity:true}});
 window.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 window.webContents.on('will-navigate',(event,url)=>{if(!localURL(url))event.preventDefault()});
 window.webContents.setWindowOpenHandler(({url})=>{const allowedExternal=new Set(['https://learn.chatgpt.com/docs/app-server','https://learn.microsoft.com/en-us/windows-hardware/test/wpt/windows-performance-recorder','https://support.microsoft.com/en-au/windows/hardware/drivers/automatically-get-recommended-and-updated-hardware-drivers','https://learn.microsoft.com/en-us/windows/win32/cimwin32prov/win32-pnpentity','https://learn.microsoft.com/en-us/windows/package-manager/winget/install']);if(allowedExternal.has(url))shell.openExternal(url);return {action:'deny'}});
 window.on('close',async event=>{if(quitting)return;if(getBackup()?.phase==='running'||packageService.status()?.phase==='running'){event.preventDefault();const answer=await dialog.showMessageBox(window,{type:'warning',title:'Há uma operação em curso',message:'Queres sair com uma operação ainda em curso?',detail:packageService.status()?.phase==='running'?'Uma instalação pode continuar fora da Clara. Confirma o seu estado antes de voltar a instalar.':'A pasta de destino pode ficar parcial. Os originais são preservados.',buttons:['Continuar na Clara','Sair'],defaultId:0,cancelId:0});if(answer.response===1){quitting=true;window.close()}}});
 window.once('ready-to-show',()=>{window.show();console.log('Clara desktop ready')});
 window.webContents.on('render-process-gone',(_event,details)=>console.error('Renderer:',details.reason));
 await window.loadURL('clara://app/');
 app.on('activate',()=>window?.show());
}
app.on('window-all-closed',()=>app.quit());
