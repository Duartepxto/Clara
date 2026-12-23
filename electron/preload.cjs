const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('claraDesktop',Object.freeze({
 platform:'windows',
 chooseFolder:()=>ipcRenderer.invoke('clara:choose-folder'),
 revealPath:path=>ipcRenderer.invoke('clara:reveal-path',path),
 appInfo:()=>ipcRenderer.invoke('clara:app-info'),
 onNavigate:listener=>{ipcRenderer.on('clara:navigate',(_event,route)=>listener(route))},
 setTheme:theme=>ipcRenderer.send('clara:theme',theme)
}));
