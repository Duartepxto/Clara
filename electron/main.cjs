// Folder readings run in this pool; the default of 4 makes them crawl.
process.env.UV_THREADPOOL_SIZE='12';
const {app,BrowserWindow,protocol,ipcMain,dialog,shell,Menu,nativeTheme,screen}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const {Readable}=require('node:stream');
protocol.registerSchemesAsPrivileged([{scheme:'clara',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
const appRoot=path.resolve(__dirname,'..');
let window,care,background,quitting=false,localApi,getBackup,packageService,leaving=false;
if(!app.requestSingleInstanceLock()){app.quit()}else{
 app.on('second-instance',()=>showMain());
 app.whenReady().then(start).catch(error=>{dialog.showErrorBox('Não foi possível abrir a Clara',error.message);app.exit(1)});
}
const localURL=url=>{try{const u=new URL(url);return u.protocol==='clara:'&&u.hostname==='app'}catch{return false}};
// Opens the window from the tray, the widget or a notification.
function showMain(route){if(!window||window.isDestroyed())return;if(window.isMinimized())window.restore();window.show();window.focus();if(typeof route==='string'&&/^[a-z]+$/.test(route))window.webContents.send('clara:navigate',route)}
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
  done(){void background.apply('openAtLogin',false);setTimeout(()=>{app.relaunch();app.exit(0)},600)}
 };
 const gb=n=>n>=1024**3?(n/1024**3).toLocaleString('pt-PT',{maximumFractionDigits:1})+' GB':(n/1024**2).toLocaleString('pt-PT',{maximumFractionDigits:0})+' MB';
 const ask=async options=>{
  if(!window||window.isDestroyed())return false;
  const result=await dialog.showMessageBox(window,{type:'question',defaultId:0,cancelId:0,noLink:true,...options,buttons:['Cancelar',options.accept]});
  return result.response===1;
 };
 care=local.createCare({
  recycle:file=>shell.trashItem(file),
  confirmClean:items=>ask({type:'warning',title:'Limpar',message:`Apagar ${gb(items.reduce((n,i)=>n+i.bytes,0))}?`,detail:items.map(i=>`${i.label}: ${gb(i.bytes)}`).join('\n')+'\n\nIsto apaga de vez, sem passar pela Reciclagem. As caches voltam a ser criadas quando fizerem falta.',accept:'Apagar'}),
  confirmFiles:({count,bytes,names})=>ask({title:'Mover para a Reciclagem',message:`Mover ${count} ${count===1?'ficheiro':'ficheiros'} (${gb(bytes)}) para a Reciclagem?`,detail:names.join('\n')+(count>names.length?`\n… e mais ${count-names.length}`:'')+'\n\nPodes recuperá-los na Reciclagem. O espaço só fica livre depois de a esvaziares.',accept:'Mover para a Reciclagem'}),
  confirmClose:({name,label,force})=>ask({type:force?'warning':'question',title:force?'Forçar fecho':'Fechar app',message:force?`Forçar o fecho de «${label}»?`:`Fechar «${label}»?`,detail:(force?'O que não estiver guardado perde-se.':'A app recebe um pedido normal para fechar e pode perguntar se queres guardar.')+`\n\nProcesso: ${name}`,accept:force?'Forçar fecho':'Fechar'}),
  confirmUpdates:items=>ask({title:'Atualizar apps',message:`Atualizar ${items.length} ${items.length===1?'app':'apps'}?`,detail:items.map(i=>`${i.name}: ${i.current} → ${i.available}`).join('\n')+'\n\nGuarda o teu trabalho: os instaladores podem fechar estas apps. Ao continuar, aceitas instalar as versões publicadas no WinGet.',accept:'Atualizar'}),
  confirmUninstall:app=>ask({type:'warning',title:'Desinstalar',message:`Desinstalar «${app.name}»?`,detail:`Abre o desinstalador que a própria app registou no Windows. Guarda o teu trabalho nessa app antes de continuar.\n\n${app.program}`,accept:'Desinstalar'}),
  confirmLeftovers:items=>ask({title:'Mover restos para a Reciclagem',message:`Mover ${items.length} ${items.length===1?'pasta':'pastas'} (${gb(items.reduce((n,i)=>n+i.bytes,0))}) para a Reciclagem?`,detail:items.map(i=>i.path).join('\n')+'\n\nPodem ter definições e dados desta app. Podes recuperá-las na Reciclagem.',accept:'Mover para a Reciclagem'}),
  confirmAdmin:parts=>ask({type:'warning',title:'Limpeza do Windows',message:'Apagar estes ficheiros do Windows?',detail:parts.map(p=>p.label).join('\n')+'\n\nIsto apaga de vez. A seguir, o Windows pede-te permissão de administrador.',accept:'Continuar'})
 });
 const use=name=>import(pathToFileURL(path.join(appRoot,name)).href);
 const {createCompanion}=await use('companion.mjs'),{createUpdater}=await use('updater.mjs');
 const quit=()=>{window?.webContents.isDestroyed()||window.close();};
 care.updater=createUpdater({dataDir:process.env.CLARA_DATA_DIR,version:app.getVersion(),portable:Boolean(process.env.PORTABLE_EXECUTABLE_FILE)||!app.isPackaged,
  confirm:release=>ask({title:'Atualizar a Clara',message:`Instalar a Clara ${release.version}?`,detail:`Descarrega ${gb(release.size)} do GitHub, confirma que o ficheiro é o publicado e instala. A Clara fecha e volta a abrir.`,accept:'Atualizar'}),
  async install(file){await new Promise((resolve,reject)=>{const child=require('node:child_process').spawn(file,['--updated','/S','--force-run'],{detached:true,stdio:'ignore'});child.once('error',reject);child.once('spawn',()=>{child.unref();resolve()})});quitting=true;app.quit()}});
 const {createCompanionWindow}=require('./companion-window.cjs');let companion;
 background=createCompanionWindow({appRoot,showMain,companion:()=>companion,quit:()=>{leaving=true;quit()}});
 companion=createCompanion({dataDir:process.env.CLARA_DATA_DIR,apply:(key,value)=>background.apply(key,value),notify:value=>background.notify(value),
  async measure(){const {cleaner}=local.createCare();await cleaner.scan();while(cleaner.busy())await new Promise(r=>setTimeout(r,500));const job=cleaner.status();if(job.phase!=='complete')throw Error('scan');return job.result.totalBytes},
  async checkUpdate(){return (await care.updater.check()).release}});
 await companion.load();care.companion=companion;care.widget=async()=>{await background.wallpaper();return {reading:await background.read(),scene:background.scene()}};
 const allowed=new Set(['widget.html','widget.css','widget.js','widget-view.js','companion-desk.js','care-desk.js','care-desk.css','index.html','styles.css','experience.css','notch.css','chrome.css','atelier.css','local.css','desktop.css','native.css','motion.css','workbench.css','motion.js','optimization.js','optimization-model.js','tuning-view.js','environment-profile.js','app.js','experience.js','notch.js','local.js','desktop.js','assistant.js','assistant-context.js','workspace-model.js','storage-view.js','treemap.js','live-monitor.js','monogram.js','guided-care.js','restart.js','boot-investigation.js','page-scenes.js','pages.css','interactions.css','handoff.css','workspace-input.js','protection-desk.js','library-inspector.js','app-catalog.js','symptom-investigation.js','driver-desk.js','driver-evidence.js','history-explorer.js','native-ui.js','assets/fonts/InterVariable.woff2','assets/fonts/Manrope.ttf','assets/clara-mark.svg','assets/clara-handoff-mark.svg','assets/clara-icon.svg','assets/icon.png']);
 const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2','.png':'image/png'};
 protocol.handle('clara',async request=>{
  const u=new URL(request.url);if(u.hostname!=='app')return new Response('Not found',{status:404});
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"};
  try{
   const name=decodeURIComponent(u.pathname).replace(/^\//,'')||'index.html';
   if(u.pathname.startsWith('/api/')){
    if(request.headers.get('Origin')&&!['clara://app','null'].includes(request.headers.get('Origin')))return new Response('Forbidden',{status:403});
    const input=Buffer.from(await request.arrayBuffer());if(input.length>(u.pathname.startsWith('/api/reinstall/')?2*1024*1024:u.pathname==='/api/personal/remove'?64000:12000))return new Response('Too large',{status:413});
    const req=Readable.from(input.length?[input]:[]);req.method=request.method;req.headers={host:'127.0.0.1:4173',origin:'http://127.0.0.1:4173','x-clara-token':request.headers.get('x-clara-token')};
    let status=200,payload='';const res={writeHead(code){status=code;return this},end(value){payload=value||''}};
    await localApi(req,res,u.pathname,{temporaryCleanup,tuning,appUsage,startupControl,localData,care});return new Response(payload,{status,headers:{...headers,'Content-Type':'application/json'}});
   }
   if(name==='wallpaper.jpg'&&request.method==='GET'){const data=await background.wallpaper();return data?new Response(data,{headers:{...headers,'Content-Type':'image/jpeg'}}):new Response('Not found',{status:404})}
   if(!['GET','HEAD'].includes(request.method)||!allowed.has(name))return new Response('Not found',{status:404});
   return new Response(request.method==='HEAD'?null:await fs.readFile(path.join(appRoot,name)),{headers:{...headers,'Content-Type':mime[path.extname(name)]||'application/octet-stream'}});
  }catch{return new Response('Não foi possível concluir o pedido.',{status:500})}
 });
 Menu.setApplicationMenu(null);
 ipcMain.handle('clara:choose-folder',async event=>{trusted(event);const result=await dialog.showOpenDialog(window,{title:'Escolher uma pasta',properties:['openDirectory','dontAddToRecent']});return result.canceled?null:result.filePaths[0]});
 ipcMain.handle('clara:reveal-path',async(event,value)=>{trusted(event);if(typeof value!=='string'||value.length>32768||!path.isAbsolute(value)||value.includes('\0'))throw Error('Caminho inválido.');await fs.access(value);shell.showItemInFolder(value);return true});
 ipcMain.handle('clara:app-info',event=>{trusted(event);return {name:'Clara',version:app.getVersion(),dataPath:process.env.CLARA_DATA_DIR,packaged:app.isPackaged}});
 ipcMain.on('clara:theme',(event,value)=>{trusted(event);if(!['light','dark'].includes(value))return;nativeTheme.themeSource=value;window.setTitleBarOverlay({color:value==='dark'?'#0b0d17':'#eef1f7',symbolColor:value==='dark'?'#edf0f5':'#252a34'})});
 const area=screen.getPrimaryDisplay().workArea;
 const width=Math.min(1420,area.width-24),height=Math.min(940,area.height-24);
 window=new BrowserWindow({width,height,x:area.x+Math.round((area.width-width)/2),y:area.y+Math.round((area.height-height)/2),minWidth:Math.min(720,width),minHeight:Math.min(500,height),show:false,title:'Clara',backgroundColor:'#eef1f7',icon:path.join(appRoot,'assets/icon.png'),titleBarStyle:'hidden',titleBarOverlay:{color:'#eef1f7',symbolColor:'#252a34',height:46},webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webSecurity:true}});
 window.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 window.webContents.on('will-navigate',(event,url)=>{if(!localURL(url))event.preventDefault()});
 window.webContents.setWindowOpenHandler(({url})=>{const allowedExternal=new Set(['https://learn.chatgpt.com/docs/app-server','https://learn.microsoft.com/en-us/windows-hardware/test/wpt/windows-performance-recorder','https://support.microsoft.com/en-au/windows/hardware/drivers/automatically-get-recommended-and-updated-hardware-drivers','https://learn.microsoft.com/en-us/windows/win32/cimwin32prov/win32-pnpentity','https://learn.microsoft.com/en-us/windows/package-manager/winget/install']);if(allowedExternal.has(url))shell.openExternal(url);return {action:'deny'}});
 window.on('close',async event=>{if(quitting)return;
  if(!leaving&&companion.get().tray){event.preventDefault();window.hide();if(!companion.get().trayTold){void companion.remember({trayTold:true});background.notify({title:'A Clara continua aqui',body:'Fica junto ao relógio. Para sair de vez, clica no ícone com o botão direito.',route:'settings'})}return}
  leaving=false;const updating=packageService.status()?.phase==='running'||care?.updates.busy();if(getBackup()?.phase==='running'||updating||care?.cleaner.busy()||care?.uninstaller.busy()||care?.admin.busy()){event.preventDefault();window.show();const answer=await dialog.showMessageBox(window,{type:'warning',title:'Há uma operação em curso',message:'Queres sair com uma operação ainda em curso?',detail:updating?'Uma instalação pode continuar fora da Clara. Confirma o seu estado antes de voltar a instalar.':care?.cleaner.busy()?'A limpeza para a meio. O que já foi apagado não volta.':'A pasta de destino pode ficar parcial. Os originais são preservados.',buttons:['Continuar na Clara','Sair'],defaultId:0,cancelId:0});if(answer.response===1){quitting=true;app.quit()}return}
  quitting=true;app.quit()});
 // Without its window Clara must not linger where nobody can reach her.
 window.on('closed',()=>{if(!quitting){quitting=true;app.quit()}});
 app.on('before-quit',()=>{if(quitting)background.dispose()});
 // Windows is shutting down or signing out: never hold it back.
 window.on('session-end',()=>{quitting=true});
 window.once('ready-to-show',()=>{if(!process.argv.includes('--hidden'))window.show();console.log('Clara desktop ready')});
 window.webContents.on('render-process-gone',(_event,details)=>console.error('Renderer:',details.reason));
 await window.loadURL('clara://app/');
 background.start();setTimeout(()=>void companion.tick(),90000);setInterval(()=>void companion.tick(),30*60000);
 app.on('activate',()=>window?.show());
}
app.on('window-all-closed',()=>app.quit());
