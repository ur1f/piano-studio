const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('pianoApp',{version:()=>ipcRenderer.invoke('ver'),getRepo:()=>ipcRenderer.invoke('getRepo'),setRepo:r=>ipcRenderer.invoke('setRepo',r),check:()=>ipcRenderer.invoke('check'),onUpdated:f=>ipcRenderer.on('updated',(e,v)=>f(v)),
  httpForm:(url,fields,file)=>ipcRenderer.invoke('httpForm',url,fields,file),
  cast:{start:()=>ipcRenderer.invoke('cast:start'),stop:()=>ipcRenderer.invoke('cast:stop'),info:()=>ipcRenderer.invoke('cast:info'),newLink:()=>ipcRenderer.invoke('cast:newLink'),
    opt:o=>ipcRenderer.send('cast:opt',o),onState:f=>{const h=(e,v)=>f(v);ipcRenderer.on('cast:state',h);return ()=>ipcRenderer.removeListener('cast:state',h)}}});
