const {contextBridge,ipcRenderer}=require('electron');
const listen=channel=>listener=>{ipcRenderer.on(channel,(_event,value)=>listener(value))};
contextBridge.exposeInMainWorld('claraWidget',Object.freeze({onConfig:listen('widget:config'),onScene:listen('widget:scene'),onReading:listen('widget:reading'),ready:()=>ipcRenderer.send('widget:ready')}));
