const {app,BrowserWindow,session,desktopCapturer,Menu,shell,ipcMain,net,globalShortcut}=require('electron');
const path=require('path'),fs=require('fs'),crypto=require('crypto');
const pkg=require('./package.json');
const {makeCast,newToken,listVids}=require('./cast');
const ALLOW=new Set(['midi','midiSysex','media','display-capture','clipboard-sanitized-write','fullscreen','speaker-selection','audioCapture']);
if(!app.requestSingleInstanceLock())app.quit();
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-features','CalculateNativeWinOcclusion');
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
/* a shortcut that works outside the app (minimised, or another program in front): plays or stops the song */
ipcMain.handle('hotkey:set',(e,list)=>{globalShortcut.unregisterAll();const failed=[];(Array.isArray(list)?list:[]).slice(0,4).forEach(acc=>{
  try{const ok=globalShortcut.register(String(acc),()=>{if(win&&!win.isDestroyed())win.webContents.send('hotkey','play')});if(!ok)failed.push(acc)}catch(x){failed.push(acc)}});return {failed}});
app.on('will-quit',()=>{try{globalShortcut.unregisterAll()}catch(e){}rbxStop()});
/* «وضع روبلوكس»: the notes you play become key presses for a Roblox piano. A small helper (rbxkeys.cs, compiled by PowerShell
   when you turn it on) presses the keys, only while a Roblox window is in front, and lets go of everything when it stops. */
const {spawn}=require('child_process');let rbx=null,rbxOut='',rbxWait=[];
function rbxSend(line){if(rbx&&rbx.stdin.writable)try{rbx.stdin.write(line+'\n')}catch(e){}}
function rbxState(st){if(win&&!win.isDestroyed())win.webContents.send('rbx:state',st)}
function rbxStart(any){if(rbx){rbxSend('any '+(any?1:0));return Promise.resolve({ok:true})}
  if(process.platform!=='win32')return Promise.resolve({ok:false,err:'windows only'});
  let cs='';try{cs=fs.readFileSync(path.join(__dirname,'rbxkeys.cs'),'utf8')}catch(e){return Promise.resolve({ok:false,err:'missing helper'})}
  const ps="$ErrorActionPreference='Stop'\nAdd-Type -TypeDefinition @'\n"+cs+"\n'@\n[Console]::Out.WriteLine('ready')\n$r=[Console]::In\nwhile(($l=$r.ReadLine()) -ne $null){$o=[RbxKeys]::Line($l);if($l -eq 'ping' -or $o.StartsWith('err')){[Console]::Out.WriteLine($o)}}\n[RbxKeys]::ReleaseAll()\n";
  const enc=Buffer.from(ps,'utf16le').toString('base64');
  return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};
    try{rbx=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-EncodedCommand',enc],{windowsHide:true})}catch(e){rbx=null;return fin({ok:false,err:String(e.message||e)})}
    let errTxt='';rbx.stderr.on('data',d=>{errTxt+=d.toString()});
    rbx.stdout.on('data',d=>{rbxOut+=d.toString();let i;while((i=rbxOut.indexOf('\n'))>=0){const l=rbxOut.slice(0,i).trim();rbxOut=rbxOut.slice(i+1);
      if(l==='ready'){rbxSend('any '+(any?1:0));fin({ok:true});rbxState({on:true})}else if(/^(front|back)\b/.test(l)){const w=rbxWait.shift();const pt=l.split(' ');if(w)w({front:pt[0]==='front',sent:+pt[1]||0,err:pt.slice(2).join(' ')})}else if(l.startsWith('err'))rbxState({on:true,err:l})}});
    rbx.on('exit',code=>{rbx=null;rbxWait.splice(0).forEach(w=>w(false));fin({ok:false,err:(errTxt.trim().split('\n').slice(-3).join(' ')||'stopped '+code).slice(0,300)});rbxState({on:false})});
    setTimeout(()=>fin({ok:false,err:'slow start'}),20000)})}
function rbxStop(){if(!rbx)return;const p=rbx;rbxSend('x');try{p.stdin.end()}catch(e){}setTimeout(()=>{try{p.kill()}catch(e){}},600);rbx=null}
ipcMain.handle('rbx:set',(e,on,any)=>on?rbxStart(!!any):(rbxStop(),{ok:true}));
ipcMain.on('rbx:cmd',(e,lines)=>{if(!rbx)return;(Array.isArray(lines)?lines:[lines]).slice(0,64).forEach(l=>{if(/^(d \d{1,3} [01]|u \d{1,3}|x|any [01])$/.test(String(l)))rbxSend(String(l))})});
ipcMain.handle('rbx:ping',()=>new Promise(res=>{if(!rbx)return res(null);rbxWait.push(res);rbxSend('ping');setTimeout(()=>{const i=rbxWait.indexOf(res);if(i>=0){rbxWait.splice(i,1);res(null)}},1500)}));
ipcMain.handle('ver',()=>({app:pkg.version,web:webDir().v}));
ipcMain.handle('getRepo',()=>repo());
ipcMain.handle('setRepo',(e,r)=>{const c=cfg();c.repo=String(r||'').trim();saveCfg(c);return true});
ipcMain.handle('check',()=>check(true));

/* ---------- iPad screen ---------- */
let cast=null,castOpt={mode:'stage',rect:null,q:'hi',view:'draw'},subOn=false,lastF=0,castMs=0;
const CASTQ={lo:{w:1280,j:70,fps:30},hi:{w:1920,j:82,fps:30},max:{w:2560,j:88,fps:30}};
// Uses Chromium's tab-capture path (the same one screen sharing uses), and only while an iPad is watching.
function castFrame(img){
  if(!cast||!cast.active||!img||img.isEmpty())return;const q=CASTQ[castOpt.q]||CASTQ.hi,now=Date.now();if(now-lastF<Math.max(1000/q.fps-8,castMs*1.3))return;lastF=now;const t0=process.hrtime.bigint();
  try{let im=img;const s=im.getSize(),r=castOpt.mode==='stage'&&castOpt.rect;
    if(r){const x=Math.max(0,Math.round(r.x*s.width)),y=Math.max(0,Math.round(r.y*s.height)),w=Math.min(s.width-x,Math.round(r.w*s.width)),h=Math.min(s.height-y,Math.round(r.h*s.height));if(w>32&&h>32)im=im.crop({x,y,width:w,height:h})}
    if(im.getSize().width>q.w)im=im.resize({width:q.w,quality:'good'});cast.push(im.toJPEG(q.j))}catch(e){}
  castMs=castMs*.9+Number(process.hrtime.bigint()-t0)/1e6*.1}
function castSub(on){if(!win||win.isDestroyed()||on===subOn)return;subOn=on;const wc=win.webContents;
  if(on){wc.beginFrameSubscription(false,castFrame);wc.capturePage().then(castFrame).catch(()=>{})}else{try{wc.endFrameSubscription()}catch(e){}}}
function castSend(ch,v){if(win&&!win.isDestroyed())win.webContents.send(ch,v)}
/* ---------- «مقاطعي»: every video the app saves goes to Videos\Piano Studio, and the phone can download it ---------- */
const VDIR=()=>{const d=path.join(app.getPath('videos'),'Piano Studio');try{fs.mkdirSync(d,{recursive:true})}catch(e){}return d};
const freePath=(dir,name)=>{const ext=path.extname(name),base=name.slice(0,name.length-ext.length);let p=path.join(dir,name),i=2;while(fs.existsSync(p))p=path.join(dir,`${base} (${i++})${ext}`);return p};
/* the phone page shows only the videos you chose («على الجوال»), not everything in the folder */
const phoneSet=()=>new Set(cfg().phoneShare||[]);
ipcMain.handle('vids:list',()=>{const S=phoneSet();return {dir:VDIR(),pick:true,list:listVids(VDIR()).map(x=>({...x,ph:S.has(x.n)}))}});
ipcMain.handle('vids:share',(e,name,on)=>{const c=cfg();const S=new Set(c.phoneShare||[]);name=String(name||'');if(!name||name.includes('/')||name.includes('\\'))return false;if(on)S.add(name);else S.delete(name);
  const have=new Set(listVids(VDIR()).map(x=>x.n));c.phoneShare=[...S].filter(n=>have.has(n));saveCfg(c);return true});
ipcMain.handle('vids:open',()=>shell.openPath(VDIR()));
function castMake(){if(!cast)cast=makeCast({shared:phoneSet,vdir:VDIR,wdir:()=>webDir().dir,mode:()=>castOpt.view,onLive:n=>castSend('live:n',n),onActive:a=>castSub(a),onState:st=>castSend('cast:state',Object.assign(st,{ms:Math.round(castMs*10)/10}))});return cast}
async function castStart(){const c=cfg();if(!c.castToken){c.castToken=newToken();saveCfg(c)}
  try{const i=await castMake().start(c.castToken,c.castPort);if(c.castPort!==i.port||!c.cast){c.castPort=i.port;c.cast=true;saveCfg(c)}return i}catch(e){return {on:false,error:String(e.message||e)}}}
ipcMain.handle('cast:start',()=>castStart());
ipcMain.handle('cast:stop',()=>{if(cast)cast.stop();castSub(false);const c=cfg();c.cast=false;saveCfg(c);return {on:false}});
ipcMain.handle('cast:info',()=>cast&&cast.on?cast.info():{on:false});
ipcMain.handle('cast:newLink',()=>{const c=cfg();c.castToken=newToken();saveCfg(c);if(cast&&cast.on){cast.setToken(c.castToken);return cast.info()}return {on:false}});
/* the coach is waiting for a score you're downloading: look in Downloads every few seconds (for up to 45 minutes) instead of only at start */
let scoresTimer=null,scoresUntil=0;
ipcMain.on('scores:watch',(e,on)=>{if(on){scoresUntil=Date.now()+45*60e3;if(!scoresTimer)scoresTimer=setInterval(()=>{if(Date.now()>scoresUntil){clearInterval(scoresTimer);scoresTimer=null;return}autoImport()},3000);setTimeout(autoImport,500)}
  else{scoresUntil=0;if(scoresTimer){clearInterval(scoresTimer);scoresTimer=null}}});
ipcMain.on('live:push',(e,t,d)=>{if(cast&&cast.on&&typeof t==='string'&&t.length<12)cast.live(t,d)});
ipcMain.on('cast:opt',(e,o)=>{if(!o||typeof o!=='object')return;if(o.view==='draw'||o.view==='mirror')castOpt.view=o.view;if(o.mode==='stage'||o.mode==='window')castOpt.mode=o.mode;if(CASTQ[o.q])castOpt.q=o.q;
  if('rect' in o){const r=o.rect;castOpt.rect=r&&[r.x,r.y,r.w,r.h].every(v=>Number.isFinite(v)&&v>=0&&v<=1.001)&&r.w>.05&&r.h>.05?{x:r.x,y:r.y,w:r.w,h:r.h}:null}});
/* ---------- song recognition upload (ACRCloud only) ---------- */
ipcMain.handle('httpForm',async(e,url,fields,file)=>{const u=new URL(String(url));if(u.protocol!=='https:'||!/(^|\.)acrcloud\.com$/i.test(u.hostname))throw new Error('host not allowed');
  const b='----piano'+crypto.randomBytes(8).toString('hex'),parts=[];
  for(const [k,v] of Object.entries(fields||{}))parts.push(Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="${String(k).replace(/"/g,'')}"\r\n\r\n${String(v)}\r\n`));
  if(file&&file.data){parts.push(Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="${String(file.name||'file').replace(/"/g,'')}"; filename="${String(file.filename||'f').replace(/"/g,'')}"\r\nContent-Type: ${String(file.type||'application/octet-stream')}\r\n\r\n`));parts.push(Buffer.from(file.data));parts.push(Buffer.from('\r\n'))}
  parts.push(Buffer.from(`--${b}--\r\n`));
  const r=await net.fetch(u.toString(),{method:'POST',headers:{'Content-Type':'multipart/form-data; boundary='+b,'User-Agent':'PianoStudio'},body:Buffer.concat(parts)});return await r.text()});
/* ---------- auto-import new score files from Downloads into «أغانيي» ---------- */
const SCORE_RE=/\.(mxl|musicxml|mid|midi)$/i,SEED_CUTOFF=1796714500000;
let importing=false;
function newScores(){const dir=app.getPath('downloads');let names=[];try{names=fs.readdirSync(dir).filter(n=>SCORE_RE.test(n))}catch(e){return []}
  const c=cfg();if(!Array.isArray(c.seenScores)){c.seenScores=names.filter(n=>{try{return fs.statSync(path.join(dir,n)).mtimeMs<SEED_CUTOFF}catch(e){return true}});saveCfg(c)}
  const seen=new Set(c.seenScores),out=[];
  for(const n of names){if(seen.has(n))continue;try{const f=path.join(dir,n),st=fs.statSync(f);if(!st.isFile()||st.size>8e6)continue;out.push({n,d:fs.readFileSync(f).toString('base64')})}catch(e){}if(out.length>=40)break}
  return out}
async function autoImport(){if(importing||!win||win.isDestroyed())return;importing=true;
  try{const L=newScores();if(!L.length)return;
    const ok=await win.webContents.executeJavaScript(`(async()=>{const btn=document.querySelector('[data-wish-bulk]');if(!btn)return false;const L=${JSON.stringify(L)};
      const dt=new DataTransfer();L.forEach(x=>{const b=atob(x.d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);dt.items.add(new File([u],x.n))});
      let inp=document.getElementById('wishBulkF');if(!inp){inp=document.createElement('input');inp.type='file';inp.multiple=true;inp.id='wishBulkF';inp.hidden=true;inp.accept='.mid,.midi,audio/midi,.mxl,.musicxml,.xml';document.body.appendChild(inp)}
      inp.click=()=>{};try{btn.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))}finally{delete inp.click}
      if(typeof inp.onchange!=='function')return false;inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));
      for(let i=0;i<240;i++){await new Promise(r=>setTimeout(r,250));const t=document.getElementById('toast');if(t&&/خلصت/.test(t.textContent))return true}return true})()`,true);
    if(ok===true){const c=cfg();c.seenScores=[...new Set([...(c.seenScores||[]),...L.map(x=>x.n)])];saveCfg(c)}}
  catch(e){}finally{importing=false}}
function create(){
  const s=session.defaultSession;
  s.on('will-download',(e,item)=>{const fn=(item.getFilename()||'').replace(/[\\/:*?"<>|]/g,'-');if(!/\.(mp4|m4v|mov|webm|wav|m4a|flac|mp3)$/i.test(fn))return;const p=freePath(VDIR(),fn);item.setSavePath(p);
    item.once('done',(ev,state)=>{if(win&&!win.isDestroyed())win.webContents.send('vid:saved',{ok:state==='completed',name:path.basename(p),dir:VDIR()})})});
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
  win.webContents.on('did-finish-load',()=>setTimeout(autoImport,3500));
  setTimeout(()=>check(false),4000);setInterval(()=>check(false),6*3600*1000);
  if(cfg().cast)setTimeout(()=>castStart(),1500);
  win.on('closed',()=>{subOn=false;if(cast)cast.stop()});
}
app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(create);
app.on('window-all-closed',()=>app.quit());
