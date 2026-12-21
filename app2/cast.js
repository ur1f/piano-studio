// iPad screen: serves the app window as pictures to a browser on the same Wi-Fi.
// Each picture is one HTTP request that waits for the next frame, so a slow Wi-Fi only drops frames, it never piles up delay.
const http=require('http'),os=require('os'),crypto=require('crypto'),fs=require('fs'),path=require('path'),zlib=require('zlib');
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

function viewerHTML(){return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><script>/* opened by number: move to the fixed name if this network knows it, so «Add to Home Screen» saves that */(function(){if(!/^\\d+\\.\\d+\\.\\d+\\.\\d+$/.test(location.hostname))return;var seg=location.pathname.split("/")[1],c=window.AbortController?new AbortController():null;if(c)setTimeout(function(){c.abort()},1500);fetch("http://piano.local:"+location.port+"/"+seg+"/ping",c?{signal:c.signal}:{}).then(function(r){if(r.ok)location.replace("http://piano.local:"+location.port+location.pathname+location.search+location.hash)}).catch(function(){})})()</script>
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
let cover=false,last=null,s=0,frames=0,fails=0,lastOK=0,got=false,dead=false,shown=0;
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
      if(r.status===200){const q=+r.headers.get('X-Seq')||s+1;s=q;fails=0;lastOK=Date.now();if(!got){got=true;st.classList.add('hide')}if(dead){dead=false;st.classList.add('hide')}r.blob().then(b=>{if(q>=shown||q<shown-500){shown=q;show(b)}}).catch(()=>{})}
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


/* «مقاطعي»: the phone sees every video saved by the app and downloads it */
const VEXT=/\.(mp4|m4v|mov|webm|wav|m4a|flac|mp3)$/i,AEXT=/\.(wav|m4a|flac|mp3)$/i;
function listVids(dir){try{return fs.readdirSync(dir).filter(n=>VEXT.test(n)).map(n=>{try{const st=fs.statSync(path.join(dir,n));return st.isFile()?{n,s:st.size,t:st.mtimeMs}:null}catch(e){return null}}).filter(Boolean).sort((a,b)=>b.t-a.t)}catch(e){return []}}
function vidsHTML(){return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><script>/* opened by number: move to the fixed name if this network knows it, so «Add to Home Screen» saves that */(function(){if(!/^\\d+\\.\\d+\\.\\d+\\.\\d+$/.test(location.hostname))return;var seg=location.pathname.split("/")[1],c=window.AbortController?new AbortController():null;if(c)setTimeout(function(){c.abort()},1500);fetch("http://piano.local:"+location.port+"/"+seg+"/ping",c?{signal:c.signal}:{}).then(function(r){if(r.ok)location.replace("http://piano.local:"+location.port+location.pathname+location.search+location.hash)}).catch(function(){})})()</script>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="مقاطعي">
<meta name="theme-color" content="#14110e"><link rel="apple-touch-icon" href="../icon.png"><title>مقاطعي · بيانو</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}
body{margin:0;background:#14110e;color:#efe7da;font-family:-apple-system,system-ui,"Segoe UI",sans-serif;padding:max(16px,env(safe-area-inset-top)) 14px 40px}
h1{font-size:24px;margin:6px 4px 2px;color:#e2b866}.sub{color:#a99c8a;font-size:14px;margin:0 4px 14px}
.tip{background:#211c17;border:1px solid #3a3128;border-radius:14px;padding:10px 14px;font-size:14px;line-height:1.7;color:#cfc3b1;margin-bottom:14px}
.tip b{color:#efe7da}
.list{display:grid;gap:12px}
.v{background:#1d1915;border:1px solid #33291f;border-radius:16px;overflow:hidden}
.v video{display:block;width:100%;max-height:56vh;background:#000}
.aw{display:flex;align-items:center;gap:10px;padding:14px 12px 0}.ai{font-size:26px}.aw audio{flex:1;min-width:0;width:100%}
.row{display:flex;align-items:center;gap:10px;padding:10px 12px}
.meta{flex:1;min-width:0}.meta b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meta small{color:#a99c8a;font-size:13px}
a.dl{flex:none;text-decoration:none;background:#d9a845;color:#1b140c;font-weight:700;font-size:15px;padding:10px 16px;border-radius:12px}
a.dl:active{transform:scale(.97)}
.empty{text-align:center;color:#a99c8a;padding:40px 10px;line-height:1.8}
.top{display:flex;align-items:center;justify-content:space-between}
button.r{font:inherit;font-size:14px;background:#2a231c;color:#efe7da;border:1px solid #3f342a;border-radius:10px;padding:8px 12px}
</style></head><body>
<div class="top"><h1>مقاطعي</h1><button class="r" id="re">تحديث</button></div>
<p class="sub">من تطبيق البيانو على الكمبيوتر · على نفس الواي فاي</p>
<div class="tip" id="tip"></div>
<div class="list" id="L"></div>
<script>
(()=>{
const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
document.getElementById('tip').innerHTML=ios?'اضغط <b>تنزيل</b>، وبعدها: افتح تطبيق <b>الملفات</b> ← <b>التنزيلات</b> ← المقطع ← زر المشاركة ← <b>حفظ الفيديو</b>، ويصير في الصور. العزفات الصوتية 🎧 تنحفظ في <b>الملفات</b> وتسمعها منه حتى برا البيت.':'اضغط <b>تنزيل</b> وينحفظ في التنزيلات، ويطلع لك في الاستوديو/المعرض.';
const fmt=b=>b>1073741824?(b/1073741824).toFixed(1)+' جيجا':b>1048576?(b/1048576).toFixed(1)+' ميقا':Math.max(1,Math.round(b/1024))+' كيلو';
const when=t=>{const d=new Date(t);return d.toLocaleDateString('ar-SA-u-nu-latn',{day:'numeric',month:'long'})+' · '+d.toLocaleTimeString('ar-SA-u-nu-latn',{hour:'numeric',minute:'2-digit'})};
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function load(){const L=document.getElementById('L');try{const r=await fetch('list.json',{cache:'no-store'});if(r.status===404){L.innerHTML='<div class="empty">الرابط تغيّر. افتح «الآيباد والجوال» في التطبيق وصوّر الكود الجديد.</div>';return}const a=await r.json();
  if(!a.length){L.innerHTML='<div class="empty">ما فيه مقاطع للحين.<br>سجّل مقطع في الاستوديو على الكمبيوتر، أو صدّر فيديو، ويطلع هنا.</div>';return}
  L.innerHTML=a.map(v=>{const u='f/'+encodeURIComponent(v.n),au=/\\.(wav|m4a|flac|mp3)$/i.test(v.n);return '<div class="v'+(au?' au':'')+'">'+(au?'<div class="aw"><span class="ai">🎧</span><audio src="'+u+'" controls preload="metadata"></audio></div>':'<video src="'+u+'#t=0.5" controls playsinline preload="metadata"></video>')+'<div class="row"><div class="meta"><b>'+esc(v.n.replace(/\\.[^.]+$/,''))+'</b><small>'+when(v.t)+' · '+fmt(v.s)+(/\\.webm$/i.test(v.n)?' · WebM':au?' · صوت بدون ضغط':'')+'</small></div><a class="dl" href="'+u+'?dl=1" download="'+esc(v.n)+'">تنزيل</a></div></div>'}).join('')}
  catch(e){L.innerHTML='<div class="empty">ما قدرت أوصل للكمبيوتر.<br>تأكد إن التطبيق مفتوح وإنك على نفس الواي فاي.</div>'}}
document.getElementById('re').onclick=load;load();
})();
</script></body></html>`}
function sendVid(req,res,dir,name,dl){if(!name||name!==path.basename(name)||!VEXT.test(name)){res.writeHead(404);return res.end()}
  const f=path.join(dir,name);let st;try{st=fs.statSync(f);if(!st.isFile())throw 0}catch(e){res.writeHead(404);return res.end()}
  const type=/\.webm$/i.test(name)?'video/webm':/\.mov$/i.test(name)?'video/quicktime':/\.wav$/i.test(name)?'audio/wav':/\.m4a$/i.test(name)?'audio/mp4':/\.flac$/i.test(name)?'audio/flac':/\.mp3$/i.test(name)?'audio/mpeg':'video/mp4',size=st.size,h={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'no-store'};
  if(dl)h['Content-Disposition']=`attachment; filename="${name.replace(/[^\x20-\x7e]/g,'_').replace(/"/g,'')}"; filename*=UTF-8''${encodeURIComponent(name)}`;
  const r=/bytes=(\d*)-(\d*)/.exec(req.headers.range||'');let a=0,b=size-1,code=200;
  if(r){if(r[1]===''&&r[2]!==''){a=Math.max(0,size-(+r[2]))}else{a=+r[1]||0;if(r[2]!=='')b=Math.min(size-1,+r[2])}if(a>b||a>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}code=206;h['Content-Range']=`bytes ${a}-${b}/${size}`}
  h['Content-Length']=b-a+1;res.writeHead(code,h);if(req.method==='HEAD')return res.end();const rs=fs.createReadStream(f,{start:a,end:b});rs.on('error',()=>res.destroy());rs.pipe(res)}

const PAGE_404=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>شاشة البيانو</title></head><body style="background:#111;color:#eee;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0;text-align:center"><div><h2 style="color:#d4ad62">الرابط هذا قديم</h2><p>افتح «شاشة الآيباد» في تطبيق البيانو وصوّر الكود من جديد.</p></div></body></html>`;

/* «رسم على الآيباد»: the iPad runs the app itself and draws the studio at its own sharpness and speed; the PC only sends what changes */
const APPEXT={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.wasm':'application/wasm'};
const GZ=new Map();
function sendApp(req,res,dir,name){name=name||'index.html';if(name!==path.basename(name)||!APPEXT[path.extname(name).toLowerCase()]){res.writeHead(404);return res.end()}
  const f=path.join(dir,name);let st;try{st=fs.statSync(f);if(!st.isFile())throw 0}catch(e){res.writeHead(404);return res.end()}
  const tag=`"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`,type=APPEXT[path.extname(name).toLowerCase()];
  if(req.headers['if-none-match']===tag){res.writeHead(304,{ETag:tag});return res.end()}
  const h={'Content-Type':type,ETag:tag,'Cache-Control':'no-cache'},gz=/gzip/.test(req.headers['accept-encoding']||'')&&/text|json|svg|wasm/.test(type);
  try{if(gz){const k=f+tag;let b=GZ.get(k);if(!b){b=zlib.gzipSync(fs.readFileSync(f),{level:6});if(GZ.size>40)GZ.clear();GZ.set(k,b)}h['Content-Encoding']='gzip';h['Content-Length']=b.length;res.writeHead(200,h);return res.end(b)}
    h['Content-Length']=st.size;res.writeHead(200,h);fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)}catch(e){res.writeHead(500);res.end()}}

/* «piano.local»: a fixed name for this PC on the home network (mDNS, what iPhone/iPad use for .local names), so a
   home-screen icon keeps working when the router gives the PC a new address. Answers A queries for one name only. */
const dgram=require('dgram');const MDNS_NAME='piano.local';
function mdnsName(b,o){const out=[];let jumped=false,end=o,guard=0;while(guard++<64){const l=b[o];if(l===undefined)return null;if(l===0){o++;break}
    if((l&0xc0)===0xc0){if(!jumped)end=o+2;o=((l&0x3f)<<8)|b[o+1];jumped=true;continue}out.push(b.toString('utf8',o+1,o+1+l));o+=1+l}
  return {name:out.join('.').toLowerCase(),next:jumped?end:o}}
function mdnsStart(getIp){let sock;try{sock=dgram.createSocket({type:'udp4',reuseAddr:true})}catch(e){return null}
  sock.on('error',()=>{try{sock.close()}catch(e){}});
  sock.on('message',(b,r)=>{try{if(b.length<12||(b[2]&0x80))return;const qd=b.readUInt16BE(4);let o=12,want=false,unicast=false;
      for(let i=0;i<qd;i++){const n=mdnsName(b,o);if(!n)return;const ty=b.readUInt16BE(n.next),cl=b.readUInt16BE(n.next+2);o=n.next+4;
        if(n.name===MDNS_NAME&&(ty===1||ty===255)){want=true;if(cl&0x8000)unicast=true}}
      if(!want)return;const ip=getIp(r.address);if(!ip)return;
      const nm=Buffer.concat([...MDNS_NAME.split('.').map(x=>Buffer.concat([Buffer.from([x.length]),Buffer.from(x)])),Buffer.from([0])]);
      const legacy=r.port!==5353,h=Buffer.alloc(12);h.writeUInt16BE(legacy?b.readUInt16BE(0):0,0);h.writeUInt16BE(0x8400,2);h.writeUInt16BE(legacy?1:0,4);h.writeUInt16BE(1,6);
      const q=legacy?Buffer.concat([nm,Buffer.from([0,1,0,1])]):Buffer.alloc(0);
      const rr=Buffer.alloc(10);rr.writeUInt16BE(1,0);rr.writeUInt16BE(legacy?1:0x8001,2);rr.writeUInt32BE(120,4);rr.writeUInt16BE(4,8);
      const pkt=Buffer.concat([h,q,nm,rr,Buffer.from(ip.split('.').map(Number))]);
      if(legacy||unicast)sock.send(pkt,r.port,r.address);else sock.send(pkt,5353,'224.0.0.251')}catch(e){}});
  sock.bind(5353,()=>{try{sock.setMulticastTTL(255);sock.setMulticastLoopback(true)}catch(e){}
    for(const a of lanAddrs()){try{sock.addMembership('224.0.0.251',a.ip)}catch(e){}}});
  return sock}
/* the address of this PC on the same network as the asker */
function ipFor(from){const L=lanAddrs();const same=L.find(a=>a.ip.split('.').slice(0,3).join('.')===String(from).split('.').slice(0,3).join('.'));return (same||L[0]||{}).ip}
function makeCast({onActive,onState,vdir,wdir,mode,onLive,shared}){
  let srv=null,mdns=null,port=0,token='',seq=0,last=null,waiters=new Set(),viewers=new Map(),active=false,tick=null,pushed=0,bytes=0;
  const lives=new Set(),snap={};let liveN=0;
  const page=viewerHTML();
  function sendFrame(res){if(res.writableEnded)return;res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':last.length,'Cache-Control':'no-store','X-Seq':String(seq)});res.end(last)}
  function push(buf){seq++;last=buf;pushed++;bytes+=buf.length;const w=[...waiters];waiters.clear();for(const x of w){clearTimeout(x.t);sendFrame(x.res)}}
  function handle(req,res){
    const u=new URL(req.url,'http://x');const parts=u.pathname.split('/').filter(Boolean);
    res.setHeader('X-Content-Type-Options','nosniff');
    if(parts[0]!==token){res.writeHead(404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(PAGE_404)}
    const p=parts[1]||'';
    if(!p&&!u.pathname.endsWith('/')){res.writeHead(301,{Location:'/'+token+'/'});return res.end()}
    if(!p){if(mode&&mode()==='draw'&&wdir&&!u.searchParams.has('mirror')){res.writeHead(302,{Location:'app/index.html?view=1#studio','Cache-Control':'no-store'});return res.end()}
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(page)}
    if(p==='app'){if(!wdir){res.writeHead(404);return res.end()}if(!parts[2]&&!u.pathname.endsWith('/')){res.writeHead(301,{Location:'/'+token+'/app/'});return res.end()}return sendApp(req,res,wdir(),parts[2])}
    if(p==='live'){res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store','Connection':'keep-alive','X-Accel-Buffering':'no'});try{req.socket.setNoDelay(true)}catch(e){}
      res.write('retry: 1500\n\n');['cfg','song','time'].forEach(k=>{if(snap[k])res.write(`event: ${k}\ndata: ${snap[k]}\n\n`)});lives.add(res);liveCount();
      res.on('close',()=>{lives.delete(res);liveCount()});return}
    if(p==='v'){const q=parts[2]||'';if(!vdir){res.writeHead(404);return res.end()}
      if(!q&&!u.pathname.endsWith('/')){res.writeHead(301,{Location:'/'+token+'/v/'});return res.end()}
      if(!q){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(vidsHTML())}
      if(q==='list.json'){res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});const S=shared?shared():null;return res.end(JSON.stringify(listVids(vdir()).filter(x=>!S||S.has(x.n))))}
      if(q==='f'){let n='';try{n=decodeURIComponent(parts.slice(3).join('/'))}catch(e){}if(shared&&!shared().has(n)){res.writeHead(404);return res.end()}return sendVid(req,res,vdir(),n,u.searchParams.has('dl'))}
      res.writeHead(404);return res.end()}
    if(p==='ping'){res.writeHead(200,{'Content-Type':'text/plain','Access-Control-Allow-Origin':'*','Cache-Control':'no-store'});return res.end('ok')}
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
  function liveCount(){if(lives.size!==liveN){liveN=lives.size;try{onLive&&onLive(liveN)}catch(e){}beat()}}
  function live(type,data){const j=typeof data==='string'?data:JSON.stringify(data);if(type==='cfg'||type==='song'||type==='time')snap[type]=j;if(!lives.size)return;const msg=`event: ${type}\ndata: ${j}\n\n`;for(const r of lives){try{r.write(msg)}catch(e){}}}
  function beat(){
    const now=Date.now();for(const [v,t] of viewers)if(now-t>4000)viewers.delete(v);
    const a=viewers.size>0;if(a!==active){active=a;try{onActive(a)}catch(e){}}
    try{onState({viewers:viewers.size+lives.size,live:lives.size,fps:pushed,kb:pushed?Math.round(bytes/pushed/1024):0})}catch(e){}
  }
  function listen(p){return new Promise((ok,no)=>{const s=http.createServer(handle);s.keepAliveTimeout=20000;s.headersTimeout=25000;s.once('error',no);s.listen(p,'0.0.0.0',()=>{s.removeListener('error',no);ok(s)})})}
  async function start(tok,preferPort){
    token=tok||token||newToken();
    if(srv)return info();
    const tries=[...new Set([preferPort,...PORTS].filter(Boolean))];let err=null;
    for(const p of tries){try{srv=await listen(p);port=p;break}catch(e){err=e}}
    if(!srv)throw err||new Error('no port');
    if(!mdns)mdns=mdnsStart(ipFor);
    tick=setInterval(()=>{beat();pushed=0;bytes=0;if((Date.now()/1000|0)%15===0)for(const r of lives){try{r.write(':\n\n')}catch(e){}}},1000);
    return info();
  }
  function stop(){if(tick)clearInterval(tick);tick=null;for(const r of lives){try{r.end()}catch(e){}}lives.clear();liveCount();for(const x of waiters){clearTimeout(x.t);try{x.res.destroy()}catch(e){}}waiters.clear();viewers.clear();if(active){active=false;try{onActive(false)}catch(e){}}
    if(srv){try{srv.close();srv.closeAllConnections&&srv.closeAllConnections()}catch(e){}}srv=null;last=null;if(mdns){try{mdns.close()}catch(e){}mdns=null}}
  function info(){const ips=lanAddrs();return {on:!!srv,port,token,local:`http://${MDNS_NAME}:${port}/${token}/`,urls:ips.map(a=>({ip:a.ip,name:a.name,url:`http://${a.ip}:${port}/${token}/`,vids:`http://${a.ip}:${port}/${token}/v/`}))}}
  function setToken(t){token=t;for(const r of lives){try{r.end()}catch(e){}}lives.clear();liveCount();for(const x of waiters){clearTimeout(x.t);try{x.res.destroy()}catch(e){}}waiters.clear();viewers.clear()}
  return {start,stop,push,info,setToken,live,get active(){return active},get on(){return !!srv},get lives(){return lives.size}};
}
module.exports={makeCast,newToken,lanAddrs,listVids};
