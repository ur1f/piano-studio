const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('pianoApp',{version:()=>ipcRenderer.invoke('ver'),getRepo:()=>ipcRenderer.invoke('getRepo'),setRepo:r=>ipcRenderer.invoke('setRepo',r),check:()=>ipcRenderer.invoke('check'),onUpdated:f=>ipcRenderer.on('updated',(e,v)=>f(v))});
