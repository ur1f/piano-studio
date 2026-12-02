const {app,BrowserWindow,session,desktopCapturer,Menu,shell,ipcMain,net}=require('electron');
const path=require('path'),fs=require('fs'),crypto=require('crypto');
const pkg=require('./package.json');
const ALLOW=new Set(['midi','midiSysex','media','display-capture','clipboard-sanitized-write','fullscreen','speaker-selection','audioCapture']);
if(!app.requestSingleInstanceLock())app.quit();
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
let win;
const UD=()=>app.getPath('userData'),CFG=()=>path.join(UD(),'config.json');
const cfg=()=>{try{return JSON.parse(fs.readFileSync(CFG(),'utf8'))}catch(e){return {}}};
const saveCfg=c=>fs.writeFileSync(CFG(),JSON.stringify(c));
const cmpV=(a,b)=>{const x=String(a).replace(/^v/,'').split('.').map(Number),y=String(b).replace(/^v/,'').split('.').map(Number);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)-(y[i]||0)}return 0};
function webDir(){const d=path.join(UD(),'web','current');try{const v=JSON.parse(fs.readFileSync(path.join(d,'version.json'),'utf8')).version;if(cmpV(v,pkg.webVersion)>0&&fs.existsSync(path.join(d,'index.html')))return {dir:d,v}}catch(e){}return {dir:path.join(__dirname,'web'),v:pkg.webVersion}}
const repo=()=>cfg().repo||pkg.updateRepo||'';
async function getJSON(u){const r=await net.fetch(u,{headers:{'User-Agent':'PianoStudio','Accept':'application/vnd.github+json'}});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
async function getBuf(u){const r=await net.fetch(u,{headers:{'User-Agent':'PianoStudio'}});if(!r.ok)throw new Error('HTTP '+r.status);return Buffer.from(await r.arrayBuffer())}
let checking=false;
async function check(manual){const R=repo();if(!R)return {error:'اكتب مستودع التحديثات أول'};if(checking)return {error:'جاري التحقق'};checking=true;
  try{const br=cfg().branch||pkg.updateBranch||'app-source',base=`https://raw.githubusercontent.com/${R}/${br}/web/`;const bust='?t='+Date.now();
    const vj=JSON.parse((await getBuf(base+'version.json'+bust)).toString('utf8'));const ver=String(vj.version||'').replace(/^v/,'');const cur=webDir().v;
    if(!ver||cmpV(ver,cur)<=0)return {updated:false,version:cur};
    const stg=path.join(UD(),'web','staging');fs.rmSync(stg,{recursive:true,force:true});fs.mkdirSync(stg,{recursive:true});
    const have=webDir().dir,sha=vj.sha||{};let got=0;const list=vj.files||['index.html','bp.js','piano.js','peer.js'];
    for(const n of list){const old=path.join(have,n);if(sha[n]&&fs.existsSync(old)){try{const b=fs.readFileSync(old);if(crypto.createHash('sha1').update(b).digest('hex')===sha[n]){fs.writeFileSync(path.join(stg,n),b);continue}}catch(e){}}
      if(win)win.webContents.send('progress',{n,i:++got,total:list.length});const buf=await getBuf(base+n+bust);if(n==='index.html'&&!/^\s*<!DOCTYPE/i.test(buf.toString('utf8',0,64)))throw new Error('ملف غير صالح');fs.writeFileSync(path.join(stg,n),buf)}
    fs.writeFileSync(path.join(stg,'version.json'),JSON.stringify({version:ver,sha}));const cur2=path.join(UD(),'web','current');fs.rmSync(cur2,{recursive:true,force:true});fs.renameSync(stg,cur2);
    if(win){win.webContents.send('updated',ver);setTimeout(()=>win.loadFile(path.join(cur2,'index.html')),1500)}return {updated:true,version:ver}}
  catch(e){return {error:String(e.message||e)}}finally{checking=false}}
ipcMain.handle('ver',()=>({app:pkg.version,web:webDir().v}));
ipcMain.handle('getRepo',()=>repo());
ipcMain.handle('setRepo',(e,r)=>{const c=cfg();c.repo=String(r||'').trim();saveCfg(c);return true});
ipcMain.handle('check',()=>check(true));
function create(){
  const s=session.defaultSession;
  s.setPermissionRequestHandler((wc,perm,cb)=>cb(ALLOW.has(perm)));
  s.setPermissionCheckHandler((wc,perm)=>ALLOW.has(perm));
  if(s.setDevicePermissionHandler)s.setDevicePermissionHandler(()=>true);
  s.setDisplayMediaRequestHandler((req,cb)=>{desktopCapturer.getSources({types:['screen']}).then(src=>cb({video:src[0],audio:'loopback'})).catch(()=>cb({}))},{useSystemPicker:false});
  win=new BrowserWindow({width:1440,height:920,minWidth:900,minHeight:600,backgroundColor:'#0d0c0b',title:'بيانو · ورنيش',autoHideMenuBar:true,
    webPreferences:{contextIsolation:true,backgroundThrottling:false,spellcheck:false,preload:path.join(__dirname,'preload.js')}});
  Menu.setApplicationMenu(null);
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))shell.openExternal(url);return {action:'deny'}});
  win.webContents.on('before-input-event',(e,i)=>{if(i.type==='keyDown'&&i.key==='F11'){win.setFullScreen(!win.isFullScreen());e.preventDefault()}if(i.type==='keyDown'&&i.key==='F12')win.webContents.toggleDevTools();if(i.type==='keyDown'&&i.key==='F5')win.reload()});
  win.loadFile(path.join(webDir().dir,'index.html'));
  setTimeout(()=>check(false),4000);setInterval(()=>check(false),6*3600*1000);
}
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(create);
app.on('window-all-closed',()=>app.quit());
