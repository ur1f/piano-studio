// iPad screen: serves the app window as pictures to a browser on the same Wi-Fi.
// Each picture is one HTTP request that waits for the next frame, so a slow Wi-Fi only drops frames, it never piles up delay.
const http=require('http'),os=require('os'),crypto=require('crypto');
const A=require('./cast-assets.js');
const ICON=Buffer.from(A.icon,'base64'),WAKE=Buffer.from(A.wake,'base64');
const PORTS=[8777,8778,8779,8787,8797,8807];

function lanAddrs(){
  const out=[];
  for(const [name,list] of Object.entries(os.networkInterfaces())){
    for(const a of list||[]){
      if((a.family!=='IPv4'&&a.family!==4)||a.internal)continue;
      const ip=a.address;let s=0;
      if(/^192\.168\./.test(ip))s+=3;else if(/^10\./.test(ip))s+=2;else if(/^172\.(1[6-9]|2\d|3[01])\./.test(ip))s+=1;else if(/^169\.254\./.test(ip))s-=8;else s-=3;
      if(/wi-?fi|wlan|wireless|ethernet|^eth|^en\d|^wl/i.test(name))s+=2;
      if(/vethernet|virtual|vmware|vbox|hyper-v|wsl|docker|loopback|tailscale|zerotier|hamachi|radmin|vpn|tap|tun|bluetooth|npcap/i.test(name))s-=6;
      if(/^192\.168\.56\./.test(ip))s-=4;
      out.push({name,ip,s});
    }
  }
  return out.sort((a,b)=>b.s-a.s);
}
const newToken=()=>{const abc='abcdefghjkmnpqrstuvwxyz23456789';const b=crypto.randomBytes(6);let t='';for(const x of b)t+=abc[x%abc.length];return t};

function viewerHTML(){return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="شاشة البيانو">
<meta name="theme-color" content="#000"><link rel="apple-touch-icon" href="icon.png"><title>شاشة البيانو</title>
<style>
html,body{margin:0;height:100%;background:#000;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font-family:-apple-system,system-ui,sans-serif;color:#eee}
canvas{position:fixed;inset:0;width:100vw;height:100vh;display:block}
#st{position:fixed;inset:0;display:grid;place-items:center;text-align:center;pointer-events:none;transition:opacity .3s}
#st div{background:rgba(20,18,16,.86);border:1px solid rgba(212,173,98,.35);border-radius:18px;padding:18px 24px;max-width:80vw;line-height:1.7}
#st b{display:block;font-size:20px;color:#d4ad62}#st span{font-size:15px;color:#bbb}
#st.hide{opacity:0}
#bar{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:8px;align-items:center;background:rgba(20,18,16,.9);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:8px 10px;transition:opacity .25s}
#bar.hide{opacity:0;pointer-events:none}
#bar button{font:inherit;font-size:15px;color:#eee;background:#2a2622;border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:8px 14px}
#bar small{color:#999;font-size:13px;padding:0 6px;min-width:52px;text-align:center}
#tip{position:fixed;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);background:rgba(20,18,16,.9);border-radius:12px;padding:8px 14px;font-size:14px;color:#ccc;transition:opacity .4s;max-width:90vw;text-align:center}
#tip.hide{opacity:0}
video{position:fixed;width:1px;height:1px;opacity:0;pointer-events:none}
</style></head><body>
<canvas id="c"></canvas>
<div id="st"><div><b id="t">أتصل بالكمبيوتر…</b><span id="s">خل تطبيق البيانو مفتوح على الكمبيوتر</span></div></div>
<div id="bar" class="hide"><button id="fit">ملّي الشاشة</button><small id="fps">—</small></div>
<div id="tip" class="hide">عشان الشاشة ما تطفي: الإعدادات ← شاشة العرض والإضاءة ← القفل التلقائي ← أبدًا</div>
<video id="w" src="w.mp4" muted playsinline loop></video>
<script>
(()=>{
const cv=document.getElementById('c'),x=cv.getContext('2d'),st=document.getElementById('st'),bar=document.getElementById('bar'),tip=document.getElementById('tip');
let cover=false,last=null,s=0,frames=0,fails=0,lastOK=0,got=false,dead=false;
const vid=Math.random().toString(36).slice(2,9);
function size(){const d=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);if(last)draw(last)}
addEventListener('resize',size);size();
function draw(im){last=im;const W=cv.width,H=cv.height,iw=im.width,ih=im.height;if(!iw||!ih)return;const k=cover?Math.max(W/iw,H/ih):Math.min(W/iw,H/ih);const w=iw*k,h=ih*k;x.fillStyle='#000';x.fillRect(0,0,W,H);x.imageSmoothingQuality='high';x.drawImage(im,(W-w)/2,(H-h)/2,w,h)}
function decode(b){if(self.createImageBitmap)return createImageBitmap(b).catch(()=>img(b));return img(b)}
function img(b){return new Promise((ok,no)=>{const u=URL.createObjectURL(b),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>{URL.revokeObjectURL(u);no(new Error('img'))};i.src=u})}
let next=null,busy=false;
async function pump(){busy=true;while(next){const b=next;next=null;try{const im=await decode(b);const old=last;draw(im);if(old&&old!==im&&old.close)old.close();frames++}catch(e){}}busy=false}
function show(b){next=b;if(!busy)pump()}
function status(t,sub){document.getElementById('t').textContent=t;document.getElementById('s').textContent=sub||'';st.classList.remove('hide')}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function loop(){
  for(;;){
    try{
      const r=await fetch('f?s='+s+'&v='+vid,{cache:'no-store'});
      if(r.status===200){const q=+r.headers.get('X-Seq');s=q||s+1;const b=await r.blob();fails=0;lastOK=Date.now();if(!got){got=true;st.classList.add('hide')}if(dead){dead=false;st.classList.add('hide')}show(b)}
      else if(r.status===204){fails=0;lastOK=Date.now();if(dead){dead=false;if(got)st.classList.add('hide')}}
      else if(r.status===404||r.status===410){status('الرابط تغيّر','افتح «شاشة الآيباد» في التطبيق وصوّر الكود الجديد');await sleep(4000)}
      else throw new Error('http '+r.status);
    }catch(e){fails++;if(fails>1){dead=true;status('ما أقدر أوصل للكمبيوتر','تأكد إن التطبيق مفتوح وإن الآيباد والكمبيوتر على نفس الواي فاي')}await sleep(Math.min(3000,250*fails))}
  }
}
setInterval(()=>{document.getElementById('fps').textContent=frames+' fps';frames=0},1000);
let hideT=0;
function poke(){bar.classList.remove('hide');clearTimeout(hideT);hideT=setTimeout(()=>bar.classList.add('hide'),3500)}
document.getElementById('fit').onclick=e=>{e.stopPropagation();cover=!cover;e.target.textContent=cover?'الصورة كاملة':'ملّي الشاشة';if(last)draw(last);poke()};
let awake=false;
async function wake(){if(awake)return;try{if(navigator.wakeLock){await navigator.wakeLock.request('screen');awake=true;return}}catch(e){}try{await document.getElementById('w').play();awake=true}catch(e){}}
document.addEventListener('pointerdown',()=>{poke();wake()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){awake=false}});
tip.classList.remove('hide');setTimeout(()=>tip.classList.add('hide'),7000);
loop();
})();
</script></body></html>`}

const PAGE_404=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>شاشة البيانو</title></head><body style="background:#111;color:#eee;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0;text-align:center"><div><h2 style="color:#d4ad62">الرابط هذا قديم</h2><p>افتح «شاشة الآيباد» في تطبيق البيانو وصوّر الكود من جديد.</p></div></body></html>`;

function makeCast({onActive,onState}){
  let srv=null,port=0,token='',seq=0,last=null,waiters=new Set(),viewers=new Map(),active=false,tick=null,pushed=0,bytes=0;
  const page=viewerHTML();
  function sendFrame(res){if(res.writableEnded)return;res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':last.length,'Cache-Control':'no-store','X-Seq':String(seq)});res.end(last)}
  function push(buf){seq++;last=buf;pushed++;bytes+=buf.length;const w=[...waiters];waiters.clear();for(const x of w){clearTimeout(x.t);sendFrame(x.res)}}
  function handle(req,res){
    const u=new URL(req.url,'http://x');const parts=u.pathname.split('/').filter(Boolean);
    res.setHeader('X-Content-Type-Options','nosniff');
    if(parts[0]!==token){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(PAGE_404)}
    const p=parts[1]||'';
    if(!p&&!u.pathname.endsWith('/')){res.writeHead(301,{Location:'/'+token+'/'});return res.end()}
    if(!p){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(page)}
    if(p==='icon.png'){res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'max-age=86400'});return res.end(ICON)}
    if(p==='w.mp4'){const r=/bytes=(\d*)-(\d*)/.exec(req.headers.range||'');if(r){const a=r[1]?+r[1]:0,b=Math.min(WAKE.length-1,r[2]?+r[2]:WAKE.length-1);if(a>b||a>=WAKE.length){res.writeHead(416,{'Content-Range':'bytes */'+WAKE.length});return res.end()}
        res.writeHead(206,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Range':`bytes ${a}-${b}/${WAKE.length}`,'Content-Length':b-a+1});return res.end(WAKE.subarray(a,b+1))}
      res.writeHead(200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':WAKE.length});return res.end(WAKE)}
    if(p==='f'){
      const v=String(u.searchParams.get('v')||'x').slice(0,16),s=+u.searchParams.get('s')||0;
      viewers.set(v,Date.now());if(!active)beat();
      if(last&&seq!==s)return sendFrame(res);
      const x={res,t:setTimeout(()=>{waiters.delete(x);if(!res.writableEnded){res.writeHead(204,{'Cache-Control':'no-store'});res.end()}},8000)};
      waiters.add(x);res.on('close',()=>{clearTimeout(x.t);waiters.delete(x)});return;
    }
    res.writeHead(404,{'Content-Type':'text/plain'});res.end('');
  }
  function beat(){
    const now=Date.now();for(const [v,t] of viewers)if(now-t>4000)viewers.delete(v);
    const a=viewers.size>0;if(a!==active){active=a;try{onActive(a)}catch(e){}}
    try{onState({viewers:viewers.size,fps:pushed,kb:pushed?Math.round(bytes/pushed/1024):0})}catch(e){}
  }
  function listen(p){return new Promise((ok,no)=>{const s=http.createServer(handle);s.keepAliveTimeout=20000;s.headersTimeout=25000;s.once('error',no);s.listen(p,'0.0.0.0',()=>{s.removeListener('error',no);ok(s)})})}
  async function start(tok,preferPort){
    token=tok||token||newToken();
    if(srv)return info();
    const tries=[...new Set([preferPort,...PORTS].filter(Boolean))];let err=null;
    for(const p of tries){try{srv=await listen(p);port=p;break}catch(e){err=e}}
    if(!srv)throw err||new Error('no port');
    tick=setInterval(()=>{beat();pushed=0;bytes=0},1000);
    return info();
  }
  function stop(){if(tick)clearInterval(tick);tick=null;for(const x of waiters){clearTimeout(x.t);try{x.res.destroy()}catch(e){}}waiters.clear();viewers.clear();if(active){active=false;try{onActive(false)}catch(e){}}
    if(srv){try{srv.close();srv.closeAllConnections&&srv.closeAllConnections()}catch(e){}}srv=null;last=null}
  function info(){const ips=lanAddrs();return {on:!!srv,port,token,urls:ips.map(a=>({ip:a.ip,name:a.name,url:`http://${a.ip}:${port}/${token}/`}))}}
  function setToken(t){token=t;for(const x of waiters){clearTimeout(x.t);try{x.res.destroy()}catch(e){}}waiters.clear();viewers.clear()}
  return {start,stop,push,info,setToken,get active(){return active},get on(){return !!srv}};
}
module.exports={makeCast,newToken,lanAddrs};
