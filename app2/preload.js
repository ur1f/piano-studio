const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('pianoApp',{version:()=>ipcRenderer.invoke('ver'),getRepo:()=>ipcRenderer.invoke('getRepo'),setRepo:r=>ipcRenderer.invoke('setRepo',r),check:()=>ipcRenderer.invoke('check'),onUpdated:f=>ipcRenderer.on('updated',(e,v)=>f(v)),
  httpForm:(url,fields,file)=>ipcRenderer.invoke('httpForm',url,fields,file),
  roblox:{set:(on,any)=>ipcRenderer.invoke('rbx:set',on,any),cmd:l=>ipcRenderer.send('rbx:cmd',l),ping:()=>ipcRenderer.invoke('rbx:ping'),onState:f=>ipcRenderer.on('rbx:state',(e,st)=>f(st))},
  vids:{list:()=>ipcRenderer.invoke('vids:list'),share:(n,on)=>ipcRenderer.invoke('vids:share',n,on),open:()=>ipcRenderer.invoke('vids:open'),onSaved:f=>{const h=(e,v)=>f(v);ipcRenderer.on('vid:saved',h);return ()=>ipcRenderer.removeListener('vid:saved',h)}},
  scoresWatch:on=>ipcRenderer.send('scores:watch',!!on),
  hotkey:{set:list=>ipcRenderer.invoke('hotkey:set',list),on:cb=>{ipcRenderer.on('hotkey',(e,x)=>cb(x))}},
  live:{push:(t,d)=>ipcRenderer.send('live:push',t,d),onCount:f=>{const h=(e,v)=>f(v);ipcRenderer.on('live:n',h);return ()=>ipcRenderer.removeListener('live:n',h)}},
  cast:{start:()=>ipcRenderer.invoke('cast:start'),stop:()=>ipcRenderer.invoke('cast:stop'),info:()=>ipcRenderer.invoke('cast:info'),newLink:()=>ipcRenderer.invoke('cast:newLink'),
    opt:o=>ipcRenderer.send('cast:opt',o),onState:f=>{const h=(e,v)=>f(v);ipcRenderer.on('cast:state',h);return ()=>ipcRenderer.removeListener('cast:state',h)}}});
