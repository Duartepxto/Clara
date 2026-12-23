// The part of Clara that stays when her window is closed: the icon next to the
// clock and the desktop widget. Most readings come from Node; the Windows
// counters only start when GPU or network is chosen.
const {app,BrowserWindow,Tray,Menu,Notification,ipcMain,nativeImage,screen}=require('electron');
const {spawn,execFile}=require('node:child_process');
const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs/promises');
const PAD=14,sizes={small:['Quadrado',158,158],medium:['Retângulo',330,158],wide:['Extra largo',502,158],tall:['Vertical',158,330],large:['Quadrado grande',330,330]},styles={glass:'Vidro líquido',light:'Claro',dark:'Escuro'};
const itemNames={cpu:'CPU',memory:'Memória',disk:'Disco',gpu:'GPU',network:'Rede',battery:'Bateria',clock:'Hora',uptime:'Tempo ligado',clean:'Para limpar'};
function createCompanionWindow({appRoot,showMain,quit,companion}){
 let tray=null,widget=null,timer=null,before=null,moving=null,counters=null,sample=null,paper={id:'',data:null},closing=false;const toasts=new Set();
 const script=name=>['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(process.env.CLARA_SCRIPTS_DIR,name)];
 const times=()=>os.cpus().reduce((v,c)=>({idle:v.idle+c.times.idle,total:v.total+Object.values(c.times).reduce((a,b)=>a+b,0)}),{idle:0,total:0});
 let reading=null,readAt=0;
 async function read(){
  if(reading&&Date.now()-readAt<900)return reading;
  const now=times(),delta=before?now.total-before.total:0,cpu=delta>0?Math.max(0,Math.min(100,100*(1-(now.idle-before.idle)/delta))):null;before=now;
  let disk=null;try{const s=await fs.statfs((process.env.SystemDrive||'C:')+'\\');disk={free:s.bavail*s.bsize,total:s.blocks*s.bsize}}catch{}
  const total=os.totalmem(),free=os.freemem(),fresh=sample&&Date.now()-sample.at<12000;
  reading={cpu,memory:100*(1-free/total),memoryUsed:total-free,memoryTotal:total,disk,uptime:os.uptime(),clean:companion().get().lastFound,gpu:fresh?sample.gpu:null,network:fresh?sample.network:null};readAt=Date.now();return reading;
 }
 function count(){
  const wanted=widget&&companion().get().widgetItems.some(i=>i==='gpu'||i==='network');
  if(!wanted){counters?.kill();counters=null;sample=null;return}if(counters)return;
  const child=counters=spawn('powershell.exe',[...script('windows-monitor.ps1'),'-ParentId',String(process.pid),'-Light'],{windowsHide:true,stdio:['ignore','pipe','ignore']});let text='';
  child.stdout.setEncoding('utf8');child.stdout.on('data',d=>{text+=d;let end;while((end=text.indexOf('\n'))>=0){const line=text.slice(0,end);text=text.slice(end+1);try{const v=JSON.parse(line.replace(/^\uFEFF/,'')),list=x=>Array.isArray(x)?x:x?[x]:[],net=list(v.network),gpus=list(v.gpus);sample={at:Date.now(),gpu:gpus.length?Math.max(...gpus.map(g=>g.percent)):null,network:net.length?{down:net.reduce((n,i)=>n+(i.receivedBytesPerSec||0),0),up:net.reduce((n,i)=>n+(i.sentBytesPerSec||0),0)}:null}}catch{}}});
  const gone=()=>{if(counters===child)counters=null};child.once('exit',gone);child.once('error',gone);
 }
 // The picture Windows is already showing, cropped the same way, so the glass
 // can bend what is really behind it. It never leaves this PC.
 async function wallpaper(){
  const file=path.join(process.env.APPDATA||'','Microsoft/Windows/Themes/TranscodedWallpaper');let at=0;try{at=(await fs.stat(file)).mtimeMs}catch{}
  const display=widget&&!widget.isDestroyed()?screen.getDisplayMatching(widget.getBounds()):screen.getPrimaryDisplay(),{width,height}=display.bounds,id=[at,width,height].join('-');
  if(paper.id===id){await paper.ready;return paper}
  const next=paper={id,data:null};next.ready=at?paint(next,file,width,height):null;await next.ready;return next;
 }
 async function paint(next,file,width,height){
  try{
   const style=await new Promise(done=>execFile('reg.exe',['query','HKCU\\Control Panel\\Desktop','/v','WallpaperStyle'],{windowsHide:true},(_e,out)=>done(/REG_SZ\s+(\d+)/.exec(out||'')?.[1]||'10')));
   const image=nativeImage.createFromBuffer(await fs.readFile(file)),s=image.getSize();if(!s.width)return;
   let out;if(style==='2')out=image.resize({width,height,quality:'good'});
   else{const k=Math.max(width/s.width,height/s.height),w=Math.max(width,Math.round(s.width*k)),h=Math.max(height,Math.round(s.height*k));out=image.resize({width:w,height:h,quality:'good'}).crop({x:Math.floor((w-width)/2),y:Math.floor((h-height)/2),width,height})}
   next.data=out.toJPEG(86);
  }catch{}
 }
 const box=()=>{const [,w,h]=sizes[companion().get().widgetSize];return {width:w+PAD*2,height:h+PAD*2}};
 // A saved place may belong to a screen that is no longer connected.
 function place(saved,{width,height}){
  const all=screen.getAllDisplays(),home=saved&&all.find(d=>saved.x+width/2>=d.bounds.x&&saved.x+width/2<=d.bounds.x+d.bounds.width&&saved.y+height/2>=d.bounds.y&&saved.y+height/2<=d.bounds.y+d.bounds.height),area=(home||screen.getPrimaryDisplay()).workArea;
  if(!home)return {x:area.x+area.width-width-6,y:area.y+6};
  return {x:Math.round(Math.min(Math.max(saved.x,area.x-PAD),area.x+area.width-width+PAD)),y:Math.round(Math.min(Math.max(saved.y,area.y-PAD),area.y+area.height-height+PAD))};
 }
 const alive=()=>widget&&!widget.isDestroyed(),tell=(channel,value)=>{if(alive())widget.webContents.send(channel,value)};
 function config(){const s=companion().get();tell('widget:config',{style:s.widgetStyle,size:s.widgetSize,items:s.widgetItems})}
 async function scene(){if(!alive())return;const p=await wallpaper();if(!alive())return;const b=widget.getBounds(),d=screen.getDisplayMatching(b).bounds;tell('widget:scene',{image:p.data?`wallpaper.jpg?v=${p.id}`:null,width:d.width,height:d.height,x:b.x-d.x,y:b.y-d.y})}
 async function send(){if(!alive()||!widget.isVisible())return;tell('widget:reading',await read());const old=paper.id;await wallpaper();if(paper.id!==old)await scene()}
 ipcMain.on('widget:ready',event=>{if(alive()&&event.sender===widget.webContents){config();void scene();void read().then(()=>setTimeout(send,950))}});
 const change=(key,value)=>void companion().set(key,value).catch(()=>{});
 function options(){
  const s=companion().get();
  return [
   {label:'Mostrar',submenu:Object.entries(itemNames).map(([id,label])=>({label,type:'checkbox',checked:s.widgetItems.includes(id),click:()=>{const next=s.widgetItems.includes(id)?s.widgetItems.filter(i=>i!==id):[...s.widgetItems,id];if(next.length)change('widgetItems',next)}}))},
   {label:'Forma',submenu:Object.entries(sizes).map(([id,[label]])=>({label,type:'radio',checked:s.widgetSize===id,click:()=>change('widgetSize',id)}))},
   {label:'Estilo',submenu:Object.entries(styles).map(([id,label])=>({label,type:'radio',checked:s.widgetStyle===id,click:()=>change('widgetStyle',id)}))}
  ];
 }
 async function openWidget(){
  if(alive())return;closing=false;const size=box();
  const current=widget=new BrowserWindow({...size,...place(companion().get().widgetPosition,size),show:false,frame:false,transparent:true,resizable:false,maximizable:false,minimizable:false,fullscreenable:false,skipTaskbar:true,focusable:false,hasShadow:false,thickFrame:false,title:'Clara — widget',webPreferences:{preload:path.join(__dirname,'widget-preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false}});
  current.webContents.on('will-navigate',event=>event.preventDefault());current.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  current.on('move',()=>void scene());
  current.on('moved',()=>{clearTimeout(moving);moving=setTimeout(()=>{if(!current.isDestroyed()){const [x,y]=current.getPosition();void companion().remember({widgetPosition:{x,y}})}},400)});
  current.on('system-context-menu',event=>{event.preventDefault();Menu.buildFromTemplate([...options(),{type:'separator'},{label:'Abrir a Clara',click:()=>showMain()},{label:'Esconder widget',click:()=>change('widget',false)}]).popup({window:current})});
  // Explorer takes the widget with it when it restarts; bring it back.
  current.on('closed',()=>{if(widget!==current)return;widget=null;clearInterval(timer);timer=null;count();if(!closing)setTimeout(()=>{if(!closing&&companion().get().widget)void openWidget().catch(()=>{})},4000)});
  await current.loadURL('clara://app/widget.html');if(current.isDestroyed())return;
  current.showInactive();execFile('powershell.exe',[...script('windows-widget.ps1'),'-Handle',String(current.getNativeWindowHandle().readBigInt64LE())],{windowsHide:true,timeout:20000},()=>{});
  count();clearInterval(timer);timer=setInterval(()=>void send(),2000);
 }
 const closeWidget=()=>{closing=true;if(alive())widget.close()};
 function resize(){if(!alive())return;const size=box(),b=widget.getBounds();widget.setBounds({...size,...place({x:b.x,y:b.y},size)});void scene()}
 function menu(){
  if(!tray)return;const s=companion().get();
  tray.setContextMenu(Menu.buildFromTemplate([
   {label:'Abrir a Clara',click:()=>showMain()},{label:'Otimizar tudo',click:()=>showMain('care')},{label:'Limpeza',click:()=>showMain('clean')},{type:'separator'},
   {label:'Mostrar widget',type:'checkbox',checked:s.widget,click:i=>change('widget',i.checked)},...(s.widget?[{label:'Widget',submenu:options()}]:[]),
   {label:'Verificação semanal',type:'checkbox',checked:s.weekly,click:i=>change('weekly',i.checked)},{type:'separator'},{label:'Sair da Clara',click:quit}]));
 }
 function openTray(){if(tray)return;tray=new Tray(nativeImage.createFromPath(path.join(appRoot,'assets/icon.png')).resize({width:32,height:32}));tray.setToolTip('Clara');tray.on('click',()=>showMain());menu()}
 function loginItem(on){
  // Only the installed or portable app: in development this would register Electron itself.
  if(!app.isPackaged)return;app.setLoginItemSettings({openAtLogin:on,path:process.env.PORTABLE_EXECUTABLE_FILE||process.execPath,args:['--hidden']});
 }
 return {
  read,wallpaper:async()=>(await wallpaper()).data,
  scene(){const d=screen.getPrimaryDisplay().bounds;return {image:paper.data?`wallpaper.jpg?v=${paper.id}`:null,width:d.width,height:d.height}},
  start(){const s=companion().get();if(s.tray)openTray();if(s.widget)void openWidget().catch(()=>{});screen.on('display-metrics-changed',resize);screen.on('display-removed',resize)},
  async apply(key,value){
   if(key==='tray'){if(value)openTray();else{tray?.destroy();tray=null}}
   if(key==='widget'){if(value)await openWidget();else closeWidget()}
   if(key==='widgetSize')resize();
   if(key.startsWith('widget')){config();count();if(alive()){reading=null;void send()}}
   if(key==='openAtLogin')loginItem(value);
   menu();
  },
  notify({title,body,route}){if(!Notification.isSupported())return;const n=new Notification({title,body,icon:path.join(appRoot,'assets/icon.png')});toasts.add(n);const done=()=>toasts.delete(n);n.on('click',()=>{done();showMain(route)});n.on('close',done);n.show()},
  dispose(){clearInterval(timer);counters?.kill();closeWidget();tray?.destroy();tray=null}
 };
}
module.exports={createCompanionWindow};
