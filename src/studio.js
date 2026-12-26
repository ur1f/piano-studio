/* ================= STUDIO ================= */
const IDB={db:null,async open(){if(this.db)return this.db;return this.db=await new Promise((res,rej)=>{const r=indexedDB.open('pianoAr',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
  async put(k,v){try{const db=await this.open();return await new Promise((res,rej)=>{const t=db.transaction('blobs','readwrite');t.objectStore('blobs').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>rej(t.error)})}catch(e){return false}},
  async get(k){try{const db=await this.open();return await new Promise((res)=>{const t=db.transaction('blobs').objectStore('blobs').get(k);t.onsuccess=()=>res(t.result);t.onerror=()=>res(null)})}catch(e){return null}},
  async del(k){try{const db=await this.open();db.transaction('blobs','readwrite').objectStore('blobs').delete(k)}catch(e){}}};

const DEF={pedWho:'auto',pedLane:true,velShade:true,dynCoach:false,theme:'lacquer',colorMode:'hands',c1:'#d4ad62',c2:'#efe3c8',split:60,speed:170,range:(innerWidth<700?49:88),names:'none',glow:true,parts:true,chord:true,grid:true,round:6,noteStyle:'crystal',noteW:84,noteA:100,glowI:55,hitFx:'beam',fadeTop:false,preset:'lacquer',
  bg:'lacquer',bgC:'#101018',bgC2:'#2a1f4a',bgImg:false,dim:35,blur:0,aSrc:'internal',dev:'',mon:false,lat:0,aspect:'auto',res:1080,fps:60,vid:true,hands:false,kbStyle:'grand',kbSize:100,q:'high',fpsShow:false,title:'',titleOn:false,mbps:0};
const S=Object.assign({},DEF,store.get('studio',{}));const saveS=()=>store.set('studio',S);
const THEMES={lacquer:{c1:'#d4ad62',c2:'#efe3c8',bg:'lacquer'},rose:{c1:'#ff8fab',c2:'#c77dff',bg:'night'},fire:{c1:'#ffb000',c2:'#ff4b3e',bg:'black'},ice:{c1:'#bde0fe',c2:'#6fa8ff',bg:'ocean'},mint:{c1:'#8ef6c5',c2:'#ffd166',bg:'black'},mono:{c1:'#f5f5f5',c2:'#9aa0a6',bg:'black'},night:{c1:'#3fcf9f',c2:'#8f7dff',bg:'lacquer'},neon:{c1:'#00e5ff',c2:'#ff4fd8',bg:'black'},sunset:{c1:'#ffb347',c2:'#ff5f6d',bg:'sunset'},ocean:{c1:'#7ee8fa',c2:'#4a90e2',bg:'ocean'},gold:{c1:'#f5d76e',c2:'#e8a33d',bg:'black'},paper:{c1:'#1f6f5c',c2:'#5a4bd6',bg:'paper'},space:{c1:'#a0e9ff',c2:'#cdb4ff',bg:'space'},aurora:{c1:'#6dfdc1',c2:'#7aa2ff',bg:'aurora'}};
const THN={lacquer:'ورنيش',rose:'وردي',fire:'نار',ice:'ثلج',mint:'نعناع',mono:'أبيض وأسود',night:'ليل',neon:'نيون',sunset:'غروب',ocean:'محيط',gold:'ذهبي',paper:'ورق',space:'فضاء',aurora:'شفق'};
const BGS={clouds:['سماء غيوم','linear-gradient(#0c1124,#232845 60%,#3a3550)'],lacquer:['ورنيش','linear-gradient(#161412,#0d0c0b)'],night:['ليل','linear-gradient(#0b0b14,#1d1736)'],space:['فضاء ونجوم','radial-gradient(#1b1f3a,#05060d)'],aurora:['شفق','linear-gradient(135deg,#04121c,#0e3b3a,#1c1744)'],sunset:['غروب','linear-gradient(#1d1238,#a23b5b,#f3a35c)'],ocean:['محيط','linear-gradient(#021622,#0b4f6c)'],black:['أسود','#000'],graphite:['رمادي غامق','#353535'],paper:['ورق','#f4f1ea'],green:['كروما','#00ff00'],custom:['مخصص','linear-gradient(#333,#111)']};

const cv=$('#cv'),stage=$('#stage'),ctx=cv.getContext('2d',{alpha:false,desynchronized:true});let CW=0,CH=0,DPR=1;
let bgImg=null,bgVid=null,bgCache=null;
const stars=Array.from({length:220},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.4+.3,p:Math.random()*6.28,s:Math.random()*.5+.2}));

function layout(){const r=stage.getBoundingClientRect();let w=r.width,h=r.height;const shH=typeof sheetH==='function'?sheetH():0;h-=shH;
  if(S.aspect!=='auto'){const [a,b]=S.aspect.split(':').map(Number);const ar=a/b;let dw=w,dh=w/ar;if(dh>h){dh=h;dw=h*ar}
    cv.style.width=dw+'px';cv.style.height=dh+'px';cv.style.left=(w-dw)/2+'px';cv.style.top=(h-dh)/2+shH+'px';
    const short=S.res;let W=ar>=1?Math.round(short*ar):short,H=ar>=1?short:Math.round(short/ar);CW=W&~1;CH=H&~1;DPR=CW/dw}
  else{cv.style.width='100%';cv.style.height=shH?`calc(100% - ${shH}px)`:'100%';cv.style.left='0';cv.style.top=shH+'px';if(REC.capRes){const sc2=S.res/Math.min(w,h);DPR=sc2;CW=Math.round(w*DPR)&~1;CH=Math.round(h*DPR)&~1;cv.width=CW;cv.height=CH;bgCache=null;geom();return}const dp=devicePixelRatio||1,QQ={auto:[Math.min(2,dp),3.7e6],high:[Math.max(dp,1.5),9e6],max:[Math.max(dp,1)*1.6,17e6]}[S.q]||[dp,9e6];DPR=QQ[0];if(w*h*DPR*DPR>QQ[1])DPR=Math.sqrt(QQ[1]/(w*h));CW=Math.round(w*DPR)&~1;CH=Math.round(h*DPR)&~1}
  cv.width=CW;cv.height=CH;bgCache=null;geom()}
/* while the window is being dragged the picture just stretches (cheap); it is drawn again at its new size when the drag stops. Rebuilding
   the canvas, the background and the hands at every step of the drag is what used to upset the playing. */
let lzTm=0,lzSz='';new ResizeObserver(()=>{if(!$('#studio.show'))return;const r=stage.getBoundingClientRect(),k=Math.round(r.width)+'x'+Math.round(r.height);if(!CW||!cv._laid){cv._laid=1;lzSz=k;layout();return}if(k===lzSz)return;lzSz=k;
  if(typeof AHEAD!=='undefined'){AHEAD.hold=performance.now()+1200;if(SONG.playing&&VCLK==null){const now=T();const d=Math.min(.5,now-lastT);lastT=now;songTick(d)}}
  if(S.aspect!=='auto')layoutBox(r);clearTimeout(lzTm);lzTm=setTimeout(()=>{lzSz='';layout()},SONG.playing||live.size?160:60)}).observe(stage);
/* a fixed picture shape: keep it in place while dragging */
function layoutBox(r){const shH=typeof sheetH==='function'?sheetH():0,w=r.width,h=r.height-shH,[a,b]=S.aspect.split(':').map(Number),ar=a/b;let dw=w,dh=w/ar;if(dh>h){dh=h;dw=h*ar}cv.style.width=dw+'px';cv.style.height=dh+'px';cv.style.left=(w-dw)/2+'px';cv.style.top=(h-dh)/2+shH+'px'}

/* keyboard geometry */
const RANGES={88:[21,108],76:[28,103],61:[36,96],49:[36,84],37:[48,84]};
let G={};
const WH88=[];for(let m=21;m<=108;m++)if(!isBlack(m))WH88.push(m);const WIDX=m=>{let i=0;while(i+1<WH88.length&&WH88[i+1]<=m)i++;return i};
const CAM={l:null,n:null,tl:0,tn:0,hold:0};
function geom(){const [lo0,hi0]=RANGES[S.range];let lo=lo0,hi=hi0,ww,camL=null;
  if(S.cam==='follow'&&CAM.n){ww=CW/CAM.n;camL=CAM.l;lo=WH88[Math.max(0,Math.floor(CAM.l))];hi=Math.min(108,WH88[Math.min(WH88.length-1,Math.ceil(CAM.l+CAM.n))]+1)}
  else{let n=0;for(let m=lo;m<=hi;m++)if(!isBlack(m))n++;ww=CW/n}
  const U_=(S.under??50)/50,bw=ww*.6,refH=S.reflect?CH*.07*U_:0,kbH=Math.min(CH*(S.kbTall?.22:.2),ww*(S.kbTall?5:6.2))*(S.kbSize/100),handH=S.hands?Math.min(CH*.2,kbH*(S.handStyle==='cartoon'?.36:.95))*Math.max(.4,U_):0,lift=S.kbLift>0&&CH>CW*1.2?CH*S.kbLift:0,kbTop=CH-refH-kbH-handH-lift,x={},w={};
  let wi=camL!=null?-camL:0;const from=camL!=null?21:lo,to=camL!=null?108:hi;
  for(let m=from;m<=to;m++){if(isBlack(m)){x[m]=wi*ww-bw/2;w[m]=bw}else{x[m]=wi*ww;w[m]=ww;wi++}}
  G={lo,hi,ww,bw,kbH,kbTop,handH,refH,x,w,sc:CH/900,camL}}
/* camera that follows the music: zooms to the notes coming up, like a filmed tutorial */
const RECENT=[];BUS.on((t,m)=>{if(t==='on'){RECENT.push([T(),m]);if(RECENT.length>64)RECENT.shift()}});
function camStep(dt,now){if(S.cam!=='follow'){if(CAM.n){CAM.n=null;geom()}return}if(!CW)return;
  let lo=999,hi=-1;const add=m=>{if(m<lo)lo=m;if(m>hi)hi=m};
  if(SONG.notes.length){const view=Math.max(2,(G.kbTop||CH*.7)/(S.speed*(G.sc||1)))+.3;for(const n of SONG.notes){if(n.t>SONG.time+view)break;if(n.t+n.d>SONG.time-.2)add(n.m)}}
  live.forEach((n,m)=>add(m));RECENT.forEach(([t,m])=>{if(now-t<3)add(m)});
  if(S.hands&&S.handStyle==='cartoon')['L','R'].forEach(hd=>{const L=TOON.last[hd];if(L)for(let f=1;f<=5;f++)add(L.tg[f].m);else(hd==='R'?[60,67]:[48,55]).forEach(add)});
  const minN=Math.min(52,Math.max(14,S.camMin||22));
  if(hi>=0){let a=WIDX(lo)-2,b=WIDX(hi)+2;let n=b-a+1;if(n<minN){const c0=(a+b)/2;a=c0-minN/2;n=minN}
    a=Math.max(0,Math.min(WH88.length-n,a));n=Math.min(n,WH88.length);
    const inside=CAM.tn&&a>=CAM.tl-.01&&a+n<=CAM.tl+CAM.tn+.01;const tooBig=CAM.tn>n*1.5;
    if(!CAM.tn||!inside||(tooBig&&now-CAM.hold>2.5)){CAM.tl=a;CAM.tn=Math.max(n,CAM.tn&&inside?CAM.tn*.85:n);CAM.hold=now}}
  else if(!CAM.tn){CAM.tl=WIDX(48);CAM.tn=minN}
  if(CAM.n==null){CAM.l=CAM.tl;CAM.n=CAM.tn;geom();return}
  const k=1-Math.exp(-dt*3.2),dl=(CAM.tl-CAM.l)*k,dn=(CAM.tn-CAM.n)*k;if(Math.abs(dl)>.002||Math.abs(dn)>.002){CAM.l+=dl;CAM.n+=dn;geom()}}
/* colours */
const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`};
const shade=(h,f)=>{const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=f<0?0:255,p=Math.abs(f);r=Math.round((t-r)*p+r);g=Math.round((t-g)*p+g);b=Math.round((t-b)*p+b);return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)};
function hsl2hex(h,sa,l){sa/=100;l/=100;const k=n=>(n+h/30)%12,a=sa*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return '#'+[f(0),f(8),f(4)].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')}
const mix=(a,b,t)=>{const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16),f=s=>Math.round(((A>>s)&255)*(1-t)+((B>>s)&255)*t);return '#'+((1<<24)+(f(16)<<16)+(f(8)<<8)+f(0)).toString(16).slice(1)};
function colOf(m,vel,hand){switch(S.colorMode){case 'one':return S.c1;case 'rainbow':return hsl2hex((m%12)*30,85,62);case 'pastel':return hsl2hex((m%12)*30,70,78);case 'octave':return hsl2hex(((Math.floor(m/12)-1)*47+200)%360,75,64);
  case 'pitch':return mix(S.c2,S.c1,Math.max(0,Math.min(1,(m-28)/72)));case 'grad':return S.c1;
  case 'vel':return hsl2hex(170-vel*170,85,45+vel*20);default:{const L=hand?hand==='L':m<S.split;return L?S.c2:S.c1}}}

/* background */
function drawBg(t){let c=ctx;const kind=S.bgImg&&(bgImg||bgVid)?'img':S.bg;
  if(kind==='img'){const src=bgVid||bgImg;const iw=bgVid?bgVid.videoWidth:bgImg.naturalWidth,ih=bgVid?bgVid.videoHeight:bgImg.naturalHeight;
    if(!bgVid&&bgCache){c.drawImage(bgCache,0,0);return}
    const target=bgVid?c:(()=>{bgCache=document.createElement('canvas');bgCache.width=CW;bgCache.height=CH;return bgCache.getContext('2d')})();
    target.fillStyle='#000';target.fillRect(0,0,CW,CH);if(iw){const s=Math.max(CW/iw,CH/ih),dw=iw*s,dh=ih*s;if(S.blur){target.filter=`blur(${S.blur*DPR}px)`}target.drawImage(src,(CW-dw)/2,(CH-dh)/2,dw,dh);target.filter='none'}
    target.fillStyle=`rgba(0,0,0,${S.dim/100})`;target.fillRect(0,0,CW,CH);if(!bgVid)c.drawImage(bgCache,0,0);return}
  if(!animatedBg()&&bgCache&&bgCache._k===kind+S.bgC+S.bgC2){c.drawImage(bgCache,0,0);return}
  if(!animatedBg()){const oc=document.createElement('canvas');oc.width=CW;oc.height=CH;const real=c;c=oc.getContext('2d');drawBgInto(c,kind,t);bgCache=oc;bgCache._k=kind+S.bgC+S.bgC2;real.drawImage(oc,0,0);return}
  drawBgInto(c,kind,t)}
let CLOUDS=null;function cloudSky(){const k=CW+'x'+CH;if(CLOUDS&&CLOUDS._k===k)return CLOUDS;const W=Math.ceil(CW*1.5),H=CH,o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d');
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a0f22');g.addColorStop(.45,'#161b36');g.addColorStop(.72,'#2a2b47');g.addColorStop(1,'#1a1a2c');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<220;i++){const x=rnd()*W,y=rnd()*H*.75,r=rnd()*1.3+.3;c.fillStyle=`rgba(255,255,255,${.25+rnd()*.6})`;c.beginPath();c.arc(x,y,r*DPR,0,6.283);c.fill()}
  const blob=(cx,cy,rx,ry,col,a)=>{const gr=c.createRadialGradient(cx,cy,0,cx,cy,rx);gr.addColorStop(0,col.replace('A',a));gr.addColorStop(1,col.replace('A',0));c.save();c.translate(cx,cy);c.scale(1,ry/rx);c.translate(-cx,-cy);c.fillStyle=gr;c.beginPath();c.arc(cx,cy,rx,0,6.283);c.fill();c.restore()};
  for(let band=0;band<3;band++){const yb=H*([.12,.38,.62][band]),n=18+band*8;for(let i=0;i<n;i++){const cx=rnd()*W,cy=yb+(rnd()-.5)*H*.16,rx=(60+rnd()*160)*DPR*(1+band*.35),ry=rx*(.32+rnd()*.25);
      blob(cx,cy,rx,ry,band===2?'rgba(120,104,150,A)':'rgba(96,98,140,A)',.18+rnd()*.18);blob(cx+rx*.2,cy-ry*.35,rx*.6,ry*.5,'rgba(210,190,220,A)',.06+rnd()*.07)}}
  const hz=c.createLinearGradient(0,H*.66,0,H*.78);hz.addColorStop(0,'rgba(255,220,200,0)');hz.addColorStop(.5,'rgba(255,220,210,.08)');hz.addColorStop(1,'rgba(255,220,200,0)');c.fillStyle=hz;c.fillRect(0,H*.66,W,H*.12);
  o._k=k;CLOUDS=o;return o}
function drawBgInto(c,kind,t){if(window.SCENES&&SCENES[kind]){SCENES[kind](c,t||0);return}if(kind==='clouds'){const o=cloudSky(),off=((t||0)*6*DPR)%(o.width-CW);c.drawImage(o,off,0,CW,CH,0,0,CW,CH);return}
  const lin=(a,b,cc)=>{const g=c.createLinearGradient(0,0,0,CH);g.addColorStop(0,a);if(cc){g.addColorStop(.6,b);g.addColorStop(1,cc)}else g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,CW,CH)};
  switch(kind){case 'lacquer':{lin('#161412','#0d0c0b');c.fillStyle='rgba(212,173,98,.035)';c.fillRect(0,CH*.18,CW,1.5*DPR);break}case 'night':lin('#0b0b14','#1d1736');break;case 'sunset':lin('#1d1238','#a23b5b','#f3a35c');break;case 'ocean':lin('#021622','#0b4f6c');break;
    case 'black':c.fillStyle='#000';c.fillRect(0,0,CW,CH);break;case 'graphite':c.fillStyle='#353535';c.fillRect(0,0,CW,CH);break;case 'paper':c.fillStyle='#f4f1ea';c.fillRect(0,0,CW,CH);break;case 'green':c.fillStyle='#00ff00';c.fillRect(0,0,CW,CH);break;
    case 'custom':lin(S.bgC,S.bgC2);break;
    case 'space':{const g=c.createRadialGradient(CW/2,CH*.4,0,CW/2,CH*.4,Math.max(CW,CH)*.8);g.addColorStop(0,'#1b1f3a');g.addColorStop(1,'#05060d');c.fillStyle=g;c.fillRect(0,0,CW,CH);
      stars.forEach(s=>{const a=.35+.65*Math.abs(Math.sin(t*s.s+s.p));c.fillStyle=`rgba(255,255,255,${a})`;c.beginPath();c.arc(s.x*CW,((s.y+t*.004*s.s)%1)*CH,s.r*DPR,0,6.283);c.fill()});break}
    case 'aurora':{c.fillStyle='#050d16';c.fillRect(0,0,CW,CH);[[.3,'rgba(64,255,190,.22)',.13],[.7,'rgba(120,120,255,.2)',.09],[.5,'rgba(60,200,255,.16)',.11]].forEach(([px,col,sp],i)=>{const x=CW*(px+.18*Math.sin(t*sp+i)),y=CH*(.32+.08*Math.cos(t*sp*1.3+i));const g=c.createRadialGradient(x,y,0,x,y,CW*.45);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,CW,CH)});break}}
  if(S.bg==='custom'||kind!=='green'){}}
const animatedBg=()=>S.bg==='clouds'||S.bg==='space'||S.bg==='aurora'||!!(window.SCENES&&SCENES[S.bg])||bgVid;

/* live notes, particles */
const live=new Map(),trails=[],parts=[];const LKP={v:0};let lastChord='',chordT=0;
let VCLK=null;const T=()=>VCLK??performance.now()/1000;
/* which hand a lit key belongs to, so the key lights in the same colour as its falling note: the song's own note for keys the song
   plays, and for your keys the song note on that key due now (a left-hand note above middle C lit in the right-hand colour before) */
function keyHand(m,src){if(src==='remote')return null;if(src==='play')return SONG.keyH&&SONG.keyH.get(m)||null;if(!SONG.notes||!SONG.notes.length)return null;
  const w=SONG.need&&SONG.need.get(m);if(w&&w.h)return w.h;const N=SONG.notes,t=SONG.time;let lo=0,hi=N.length;while(lo<hi){const k=(lo+hi)>>1;if(N[k].t<t-2)lo=k+1;else hi=k}
  let best=null,bd=.45;for(let k=lo;k<N.length&&N[k].t<t+.45;k++){const n=N[k];if(n.m!==m)continue;const d=t<n.t?n.t-t:t>n.t+n.d?t-(n.t+n.d):0;if(d<=bd){bd=d;best=n.h}}return best}
/* free play: the hands are told apart as you play (handsplit.js), not at a fixed key: a wide left-hand pattern may go past the middle of the
   piano and a tune may come down under it. A key of a chord can change hands within 45 ms, while the rest of the chord arrives. */
const HSL={w:null,t:0};
const smartHands=()=>S.handAuto!=='fixed'&&typeof HS!=='undefined';
function liveHands(now,m,n){if(SONG.notes.length||!smartHands()){HSL.w=null;return}
  if(!HSL.w||now<HSL.t-.5||now-HSL.t>20)HSL.w=new HS.Live();HSL.t=now;HSL.w.add(now,m);
  for(const [k,h] of HSL.w.last()){const q=live.get(k);if(q&&q.hand!==h&&q.src!=='remote'){q.hand=h;q.col=colOf(k,q.vel,h)}}}
const liveHand=(m,n)=>n&&n.hand||(m<S.split?'L':'R');
/* hands for a whole take (recordings, a MIDI file with one track) */
const handsFor=N=>{if(smartHands()&&N.length)HS.split(N);else N.forEach(n=>n.h=n.m<S.split?'L':'R');return N};
function visOn(m,vel,src){const rc=src==='remote'?REMOTE_COL.get(m):null;if((m<G.lo||m>G.hi)&&S.range!==88&&src!=='play'){S.range=88;saveS();geom();toast('وسّعنا العرض لـ 88 مفتاح');$$('#stRange button').forEach(b=>b.classList.toggle('sel',b.dataset.v==='88'))}const now=T(),hand=keyHand(m,src);const n0={m,t0:now,vel,col:rc||colOf(m,vel,hand),src};live.set(m,n0);if(!rc)liveHands(now,m,n0);const col=n0.col;if(S.parts&&m>=G.lo&&m<=G.hi)burst(m,col,10+vel*16)}
function visOff(m){const n=live.get(m);if(n){live.delete(m);n.t1=T();if(HSL.w&&n.src!=='remote')HSL.w.up(n.t1,m);trails.push(n);if(trails.length>800)trails.splice(0,200)}}
function burst(m,col,n){const x=G.x[m]+G.w[m]/2,y=G.kbTop;for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*2.4,vy:-Math.random()*3.2-1,l:1,col,r:Math.random()*2+1});if(parts.length>900)parts.splice(0,parts.length-900)}
const visQ=[];
BUS.on((type,a,b,src,at)=>{if(src==='play'&&(type==='on'||type==='off')&&BUS.uheld.has(a))return;const f=()=>{if(type==='on')visOn(a,b,src);else if(type==='off')visOff(a);staffDirty=true};const w=src==='play'&&at!=null?(at-performance.now()/1000)*1000:0;if(w>2)setTimeout(f,w);else if(S.lat&&src!=='play'){visQ.push(setTimeout(f,S.lat));if(visQ.length>64)visQ.splice(0,32)}else f();staffDirty=true});

/* song (learn mode) */
const SONG={audio:null,audioOn:true,aOff:1,log:[],notes:[],name:'',time:0,playing:false,rate:1,wait:false,hand:'both',A:null,B:null,loop:false,idx:0,need:new Map(),waiting:false,hits:0,miss:0,wrong:0,end:0,sounding:new Map(),recent:new Map()};
const userHand=h=>SONG.hand==='both'?(SONG.wait):SONG.hand==='all'?true:SONG.hand===h;
/* song notes are sent with an exact timestamp a little ahead (SCHED_D), so a slow screen frame no longer shifts them: the sound keeps its rhythm even when drawing stutters */
const SCHED_D=.04;let DUE_MIN=0;
/* how far ahead notes are handed to the piano. Normally an eighth of a second; when the screen is slow or the window is being resized, up to
   half a second, so a heavy redraw is never heard */
const AHEAD={slow:0,hold:0};
function songAhead(){if(VCLK!=null||SONG.wait||SONG.hand!=='both'||SONG.audio)return 0;if(performance.now()<AHEAD.hold)return .5;return Math.min(.45,Math.max(.12,AHEAD.slow*2))}
/* a key the song is really pressing now (one handed over early is not shown yet) */
const songLit=m=>{const a=SONG.onT&&SONG.onT.get(m);return a==null||a<=SONG.time+.05};
function songDue(te){if(VCLK!=null)return undefined;const pn=performance.now()/1000;const late=(SONG.time-te)/((SONG.rate||1)*(SONG.rk||1));return Math.max(pn,DUE_MIN,Math.min(lastT,pn)+SCHED_D-late)}
function songReset(t){if(SONG.out){const O=SONG.out;SONG.out=null;HANDS.groups.L=O.full.L;HANDS.groups.R=O.full.R}SONG.glide=null;SONG.inAt=null;SONG.rk=1;outClean();if(SONG.onT)SONG.onT.clear();SONG.time=t;pedReset(t);SONG.idx=SONG.notes.findIndex(n=>n.t>=t-1e-4);if(SONG.idx<0)SONG.idx=SONG.notes.length;SONG.notes.forEach(n=>{n.done=n.t<t-1e-4;n.hit=false});songAllOff();SONG.need.clear();SONG.waiting=false}
/* a pause that sounds like a pianist taking the hands off: the keys come up, the pedal catches what was ringing and then lifts slowly
   (about a second, half-pedal on the external piano), instead of everything cutting at once like the end of a clip */
const SOFT={tm:[]};function softCancel(){if(SOFT.tm.length){SOFT.tm.forEach(clearTimeout);SOFT.tm=[];if(SONG.appPed){BUS.emit('pedal',false,0,'play');SONG.appPed=false}}}
function songSoftStop(){softCancel();const own=EXT.pedSeen&&performance.now()-(EXT.userPedT||0)<10000;
  if(store.get('softStop',true)===false||own||!(SONG.sounding.size||SONG.appPed)){songAllOff();return}
  const at=VCLK!=null?undefined:Math.max(performance.now()/1000+SCHED_D,DUE_MIN)+.001;if(at!=null)DUE_MIN=at+.001;
  BUS.emit('pedal',true,1,'play',at);SONG.appPed=true;
  SONG.sounding.forEach((v,m)=>BUS.emit('off',m,0,'play',at));SONG.sounding.clear();SONG.offAt=new Map();
  [[200,.75],[350,.55],[500,.38],[650,.22],[800,.1]].forEach(([ms,v])=>SOFT.tm.push(setTimeout(()=>BUS.emit('pedal',true,v,'play'),ms)));
  SOFT.tm.push(setTimeout(()=>{SOFT.tm=[];BUS.emit('pedal',false,0,'play');SONG.appPed=false;EXT.songPed=false;songHoldFlush()},950))}
function songAllOff(){const at=VCLK!=null?undefined:Math.max(performance.now()/1000+SCHED_D,DUE_MIN)+.001;if(at!=null)DUE_MIN=at+.001;SONG.sounding.forEach((v,m)=>BUS.emit('off',m,0,'play',at));SONG.sounding.clear();SONG.offAt=new Map();if(SONG.appPed){BUS.emit('pedal',false,0,'play',at);SONG.appPed=false}EXT.songPed=false;songHoldFlush(at);
  /* a recording's soft pedal must not outlive the song */
  if(ENG&&ENG.softPed){ENG.softPed=false;if(EXT.live(ENG))EXT.send([0xb0,67,0],ENG,ENG.now())}}
function audioSync(){const a=SONG.audio;if(!a)return;const want=SONG.playing&&!SONG.waiting&&SONG.audioOn;if(!want){if(!a.paused)a.pause();return}
  const at=SONG.time-SONG.aOff;if(at<0||at>a.duration){if(!a.paused)a.pause();return}a.playbackRate=SONG.rate*(SONG.rk||1);{const v=(S.origVol??100)/100;if(Math.abs(a.volume-v)>.005)a.volume=v}if('preservesPitch' in a)a.preservesPitch=true;if(Math.abs(a.currentTime-at)>.12)a.currentTime=at;if(a.paused)a.play().catch(()=>{})}
function songTick(dt){audioSync();if(!SONG.playing||!SONG.notes.length)return;if(SONG.stopAt!=null&&SONG.time>=SONG.stopAt){SONG.stopAt=null;SONG.playing=false;songSoftStop();updSongUI();return}if(ENG&&VCLK==null)CLK.tick(ENG.ctx);
  const O=SONG.out;if(O&&O.phase){SONG.rk=songPace();SONG.time+=dt*SONG.rate*SONG.rk;$('#sgPos').value=Math.round(SONG.time/SONG.end*1000);outTick();return}
  SONG.rk=songPace();if(!SONG.waiting)SONG.time+=dt*SONG.rate*SONG.rk;
  /* notes up to here are handed over now, each with its own exact time */
  let te=SONG.time+songAhead()*SONG.rate*SONG.rk;if(te>SONG.time){if(SONG.loop&&SONG.A!=null&&SONG.B!=null)te=Math.min(te,Math.max(SONG.time,SONG.B-.001));if(SONG.stopAt!=null)te=Math.min(te,Math.max(SONG.time,SONG.stopAt))}if(O)te=Math.min(te,O.tg);const onT=SONG.onT||(SONG.onT=new Map());
  if(SONG.loop&&SONG.A!=null&&SONG.B!=null&&SONG.time>=SONG.B){loopPass();songReset(SONG.A)}
  pedTick();
  /* releases */
  const OA=SONG.offAt||(SONG.offAt=new Map());SONG.sounding.forEach((end,m)=>{if(te>=end){const at=songDue(end);if(at!=null)OA.set(m,at);BUS.emit('off',m,0,'play',at);SONG.sounding.delete(m)}});
  const onAt=(n)=>{let at=songDue(n.t);if(at!=null&&OA.has(n.m)){at=Math.max(at,OA.get(n.m)+.0005);OA.delete(n.m)}return at};
  while(SONG.idx<SONG.notes.length&&SONG.notes[SONG.idx].t<=te+1e-4){const n=SONG.notes[SONG.idx];if(outSkips(n)){SONG.idx++;continue}
    if(userHand(n.h)){if(SONG.wait){/* a press a moment early counts even if the key was already let go (a quick tap on a repeated note used to stop the song); each press counts for one note only */const pre=SONG.recent.get(n.m);if(pre&&!pre.used&&T()-pre.t<.35){pre.used=true;n.hit=true;SONG.hits++;SONG.log.push({m:n.m,exp:n.t,v:pre.v,tv:n.v,h:n.h,f:n.f,ok:1,wait:1})}else{SONG.need.set(n.m,n);SONG.waiting=true;SONG.time=n.t}}}
    else{let at=onAt(n);const ro=outRoll(n);if(ro&&at!=null)at+=ro;if(SONG.sounding.has(n.m))BUS.emit('off',n.m,0,'play',at);(SONG.keyH||(SONG.keyH=new Map())).set(n.m,n.h),BUS.emit('on',n.m,songVel(n),'play',at);SONG.sounding.set(n.m,outEnd(n));onT.set(n.m,n.t)}
    SONG.idx++;if(SONG.waiting){/* gather notes that start together */while(SONG.idx<SONG.notes.length&&SONG.notes[SONG.idx].t-n.t<.06){const k=SONG.notes[SONG.idx];if(userHand(k.h))SONG.need.set(k.m,k);else{const at=onAt(k);if(SONG.sounding.has(k.m))BUS.emit('off',k.m,0,'play',at);(SONG.keyH||(SONG.keyH=new Map())).set(k.m,k.h),BUS.emit('on',k.m,k.v||.7,'play',at);SONG.sounding.set(k.m,k.t+k.d)}SONG.idx++}break}}
  if(O&&SONG.time>=O.tg){outRing();return}
  /* misses (no-wait mode) */
  if(!SONG.wait)SONG.notes.forEach(n=>{if(!n.done&&userHand(n.h)&&n.t<SONG.time-avLag()-.3){n.done=true;if(!n.hit){SONG.miss++;SONG.log.push({m:n.m,exp:n.t,h:n.h,f:n.f,miss:1})}}});
  if(SONG.time>SONG.end+1.2){if(SONG.loop&&SONG.A!=null){loopPass();songReset(SONG.A)}else{SONG.playing=false;songAllOff();updSongUI();if(window.__plBg&&window.__plEnd)window.__plEnd();else showScore(true)}}
  $('#sgPos').value=Math.round(SONG.time/SONG.end*1000)}
BUS.on((type,a,b,src)=>{if(type!=='on'||src==='play'||!SONG.notes.length)return;const press={t:T(),v:b,used:false};SONG.recent.set(a,press);
  if(SONG.waiting){if(SONG.need.has(a)){press.used=true;const n=SONG.need.get(a);n.hit=true;SONG.need.delete(a);SONG.hits++;SONG.log.push({m:a,exp:n.t,v:b,tv:n.v,h:n.h,f:n.f,ok:1,wait:1});dynNote(a,b,n.v);if(!SONG.need.size)SONG.waiting=false}else{SONG.wrong++;SONG.log.push({m:a,at:SONG.time,v:b,ok:0,want:[...SONG.need.keys()]})}showScore();return}
  if(SONG.playing&&!SONG.wait){const ut=SONG.time-avLag();const n=SONG.notes.find(n=>n.m===a&&!n.hit&&userHand(n.h)&&Math.abs(n.t-ut)<.22);if(n){n.hit=true;n.done=true;SONG.hits++;SONG.log.push({m:a,exp:n.t,dt:ut-n.t,v:b,tv:n.v,h:n.h,f:n.f,ok:1});dynNote(a,b,n.v)}else{SONG.wrong++;SONG.log.push({m:a,at:SONG.time,v:b,ok:0})}showScore()}});
function showScore(final){if(SONG.log.length===6||final)updSongUI();const tot=SONG.hits+SONG.miss+(SONG.wait?0:0),acc=SONG.hits+SONG.miss+SONG.wrong?Math.round(100*SONG.hits/(SONG.hits+SONG.miss+SONG.wrong)):0;
  $('#sgScore').textContent=(SONG.hand==='both'&&!SONG.wait)?'':`صح ${SONG.hits} · غلط ${SONG.wrong}${SONG.wait?'':' · فاتك '+SONG.miss} · الدقة ${acc}%`+(()=>{const d=dynStats(),p=pedStats();let x='';if(d&&S.dynCoach)x+=` · القوة ${Math.round(d.ok*100)}%`+(Math.abs(d.bias)>.08?(d.bias>0?' (أقوى من اللازم)':' (أخف من اللازم)'):'');if(p)x+=` · الدواسة ${Math.round(p.rate*100)}%`;return x})()+(final?' — انتهت':'')}

/* demo songs: [midi, beat, dur, hand, finger] */
const DEMOS={
 ode:{name:'نشيد الفرح (بيتهوفن)',bpm:100,n:(()=>{const F={60:1,62:2,64:3,65:4,67:5},a=[];const ph=[64,64,65,67,67,65,64,62,60,60,62,64];[0,16].forEach((o,k)=>{ph.forEach((m,i)=>a.push([m,o+i,1,'R',F[m]]));if(!k){a.push([64,12,1.5,'R',3],[62,13.5,.5,'R',2],[62,14,2,'R',2])}else{a.push([62,28,1.5,'R',2],[60,29.5,.5,'R',1],[60,30,2,'R',1])}});
   [[48,0,5],[55,4,1],[48,8,5],[55,12,1],[48,16,5],[55,20,1],[48,24,5],[55,28,1],[48,30,5]].forEach(([m,t,f])=>a.push([m,t,t===28?2:4,'L',f]));return a})()},
 twinkle:{name:'نجمة صغيرة',bpm:100,n:(()=>{const L1=[60,60,67,67,69,69,67],L2=[65,65,64,64,62,62,60],L3=[67,67,65,65,64,64,62],lines=[L1,L2,L3,L3,L1,L2],a=[];
   lines.forEach((l,k)=>l.forEach((m,i)=>a.push([m,k*8+i,i===6?2:1,'R'])));const lh={0:[48,48,53,48],1:[53,48,55,48],2:[48,53,48,55],3:[48,53,48,55],4:[48,48,53,48],5:[53,48,55,48]};
   Object.entries(lh).forEach(([k,arr])=>arr.forEach((m,i)=>a.push([m,k*8+i*2,2,'L'])));return a})()},
 elise:{name:'من أجل إليزه (المقدمة)',bpm:80,unit:.25,n:(()=>{const a=[],R=(m,t,d=1)=>a.push([m,t*.5,d*.5,'R']),Lh=(m,t)=>a.push([m,t*.5,1.5,'L']);
   [[76,0],[75,1],[76,2],[75,3],[76,4],[71,5],[74,6],[72,7]].forEach(([m,t])=>R(m,t));R(69,8,2);Lh(45,8);Lh(52,9);Lh(57,10);R(60,11);R(64,12);R(69,13);
   R(71,14,2);Lh(40,14);Lh(52,15);Lh(56,16);R(64,17);R(68,18);R(71,19);R(72,20,2);Lh(45,20);Lh(52,21);Lh(57,22);R(64,23);R(76,24);R(75,25);
   [[76,26],[75,27],[76,28],[71,29],[74,30],[72,31]].forEach(([m,t])=>R(m,t));R(69,32,2);Lh(45,32);Lh(52,33);Lh(57,34);R(60,35);R(64,36);R(69,37);
   R(71,38,2);Lh(40,38);Lh(52,39);Lh(56,40);R(64,41);R(72,42);R(71,43);R(69,44,4);Lh(45,44);Lh(52,45);Lh(57,46);return a})()},
 bach:{name:'مقدمة باخ في C (أول 4 مازورات)',bpm:66,n:(()=>{const a=[];[[60,64,67,72,76],[60,62,69,74,77],[59,62,67,74,77],[60,64,67,72,76]].forEach((b,bi)=>{for(let h=0;h<2;h++){const o=bi*4+h*2,u=.25;a.push([b[0],o,2,'L'],[b[1],o+u,2-u,'L']);[2,3,4,2,3,4].forEach((k,i)=>a.push([b[k],o+(2+i)*u,u,'R']))}});return a})()},
 canon:{name:'كانون باخلبل (كوردات)',bpm:70,n:(()=>{const a=[],B=[50,45,47,42,43,38,43,45],C=[[62,66,69],[61,64,69],[62,66,71],[61,66,69],[62,67,71],[62,66,69],[62,67,71],[61,64,69]];
   for(let r=0;r<2;r++)B.forEach((m,i)=>{const t=r*16+i*2;a.push([m,t,2,'L']);C[i].forEach(x=>a.push([x,t,2,'R']))});return a})()}};
/* chord names from the notes, for songs with no written chord symbols. It knows the song's key (a bar of just D and A in D minor is
   Dm, not D; flats in flat keys), weighs the bass more than the melody, and looks at each half bar too, so a bar that moves
   Em → Am is not called one muddy «Esus4» or «Am7». */
function chordRegions(notes,meas,hint){const out=[];if(!notes.length)return out;const end=Math.max(...notes.map(n=>n.t+n.d));let cuts=(meas&&meas.length>1)?meas.slice():[];if(!cuts.length){for(let t=notes[0].t;t<end;t+=2)cuts.push(t)}
  const Q=[[0,4,7,''],[0,3,7,'m'],[0,4,7,10,'7'],[0,3,6,'dim'],[0,4,7,11,'maj7'],[0,3,7,10,'m7'],[0,2,7,'sus2'],[0,5,7,'sus4']];
  /* the key: Krumhansl profiles over the whole song */
  const MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
  const G=new Array(12).fill(0);notes.forEach(n=>G[n.m%12]+=n.d);const cor=(a,b)=>{const ma=a.reduce((x,y)=>x+y,0)/12,mb=b.reduce((x,y)=>x+y,0)/12;let s=0,sa=0,sb=0;for(let i=0;i<12;i++){s+=(a[i]-ma)*(b[i]-mb);sa+=(a[i]-ma)**2;sb+=(b[i]-mb)**2}return s/Math.sqrt(sa*sb||1)};
  let key={t:0,minor:false,r:-9};for(let t=0;t<12;t++)for(const [mn,P] of [[false,MAJ],[true,MIN]]){const rr=cor(G,P.map((_,i)=>P[(i-t+12)%12]));if(rr>key.r)key={t,minor:mn,r:rr}}
  /* a key signature from the score (or the library's key) beats the guess: an accompaniment full of open fifths fools it */
  const tonic=hint!=null?((hint%12)+12)%12:key.minor?(key.t+3)%12:key.t;const DIA=[[0,''],[2,'m'],[4,'m'],[5,''],[7,''],[9,'m'],[11,'dim']].map(([d,q])=>((tonic+d)%12)+q);DIA.push(((tonic+4)%12)+'');/* the major V of the minor key (E in A minor) */
  const flat=[5,10,3,8,1,6].includes(tonic);const NM=flat?['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']:['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const judge=(a,b)=>{const pc=new Array(12).fill(0);let lo=999,hi=0,bass=null,bt=1e9;notes.forEach(n=>{const ov=Math.min(b,n.t+n.d)-Math.max(a,n.t);if(ov<=0)return;pc[n.m%12]+=ov*(n.m<55?1.6:1);if(n.m<lo)lo=n.m;if(n.m>hi)hi=n.m;if(n.t<bt+.05&&(bass==null||n.m<bass)){bass=n.m;bt=Math.min(bt,n.t)}});
    const tot=pc.reduce((x,y)=>x+y,0);if(!tot)return null;let best=null;for(let r=0;r<12;r++)for(const q of Q){const iv=q.slice(0,-1),nm=q[q.length-1];
      let sc=iv.reduce((x,k)=>x+pc[(r+k)%12],0)/tot-(iv.length>3?.08:0)-(nm.startsWith('sus')?.06:0)+(bass!=null&&bass%12===r?.1:0)+(DIA.includes(r+(nm==='m7'?'m':nm==='7'||nm==='maj7'?'':nm))?.07:0);
      if(!best||sc>best.sc)best={sc,name:NM[r]+nm}}return best&&{...best,lo,hi}};
  const segs=[];cuts.forEach((s0,i)=>{const e=cuts[i+1]??end;const L=e-s0;const W=judge(s0,e);if(!W)return;
    /* two chords in the bar when each half is clearly its own chord */
    if(L>1){const h1=judge(s0,s0+L/2),h2=judge(s0+L/2,e);if(h1&&h2&&h1.name!==h2.name&&h1.sc>.62&&h2.sc>.62&&(h1.sc+h2.sc)/2>W.sc+.08){segs.push([s0,s0+L/2,h1],[s0+L/2,e,h2]);return}}
    segs.push([s0,e,W])});
  segs.forEach(([a,b,best])=>{if(best&&best.sc>.55){const prev=out[out.length-1];if(prev&&prev.name===best.name&&Math.abs(prev.e-a)<.01){prev.e=b;prev.lo=Math.min(prev.lo,best.lo);prev.hi=Math.max(prev.hi,best.hi)}else out.push({t:a,e:b,name:best.name,lo:best.lo,hi:best.hi})}});return out}
/* the arranger's own chord symbols from the score, placed on the played bars (they follow repeats and the expression's timing) */
function writtenChords(W,notes){const M=W.meas;if(!M||M.length<2)return null;const end=Math.max(...notes.map(n=>n.t+n.d));const bt=(k,f)=>{const a=M[k],b=M[k+1]??(a+(M[k]-M[k-1]||2));return a+f*(b-a)};
  const out=[];W.c.forEach((c,i)=>{if(c.k>=M.length)return;const t=bt(c.k,c.f),nx=W.c[i+1],e=nx&&nx.k<M.length?bt(nx.k,nx.f):end;if(e-t<.05)return;
    const prev=out[out.length-1];if(prev&&prev.name===c.name&&Math.abs(prev.e-t)<.01){prev.e=e;return}out.push({t,e,name:c.name,written:1})});
  /* a symbol whose third the notes contradict (the file writes «E» over E-G-B): the notes win, major ↔ minor */
  const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  out.forEach(c=>{let lo=999,hi=0;const pc=new Array(12).fill(0);notes.forEach(n=>{const ov=Math.min(c.e,n.t+n.d)-Math.max(c.t,n.t);if(ov>0){lo=Math.min(lo,n.m);hi=Math.max(hi,n.m);pc[n.m%12]+=ov}});c.lo=lo<999?lo:60;c.hi=hi||72;
    const m=c.name.match(/^([A-G])([#b]?)(m(?!aj))?(.*)$/);if(!m)return;const r=(PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12)%12,tot=pc.reduce((x,y)=>x+y,0)||1,maj=pc[(r+4)%12]/tot,min=pc[(r+3)%12]/tot;
    if(/^(|7|maj7|6|9|add9)(\/.*)?$/.test(m[4])&&!m[3]&&maj===0&&min>=.12){c.name=m[1]+m[2]+'m'+m[4];c.fixed=1}
    else if(m[3]&&/^(|7|6|9)(\/.*)?$/.test(m[4])&&min===0&&maj>=.12){c.name=m[1]+m[2]+m[4];c.fixed=1}});
  const M2=[];out.forEach(c=>{const p=M2[M2.length-1];if(p&&p.name===c.name&&Math.abs(p.e-c.t)<.01){p.e=c.e;p.lo=Math.min(p.lo,c.lo);p.hi=Math.max(p.hi,c.hi);p.fixed=p.fixed||c.fixed}else M2.push(c)});
  return M2.length?M2:null}
function setSong(notes,name,audio){SONG.stopAt=null;if(SONG.out){SONG.out=null}SONG.glide=null;SONG.inAt=null;SONG.rk=1;SONG.ended=null;SONG.outBack=null;SONG.onT=new Map();softCancel();notes=songDedupe(notes);SONG.meas=SONG._meas||[];SONG.measMap=SONG._measMap||null;SONG._measMap=null;SONG.ped=SONG._ped||[];SONG._ped=null;SONG.soft=SONG._soft||[];SONG._soft=null;SONG.perf=SONG._perf||null;SONG._perf=null;try{SONG.chords=(SONG._wchords&&writtenChords(SONG._wchords,notes))||chordRegions(notes.slice().sort((a,b)=>a.t-b.t),SONG.meas,SONG._keyHint)}catch(e){SONG.chords=null}SONG._wchords=null;SONG._keyHint=null;SONG._meas=null;SONG.lib=SONG._lib||null;SONG._lib=null;try{$('#sgVerW').hidden=!SONG.lib}catch(e){}SONG.lp=null;SONG.passes=0;if(SONG.audio&&SONG.audio!==audio)SONG.audio.pause();SONG.log=[];SONG.notes=notes.sort((a,b)=>a.t-b.t||a.m-b.m);try{assignFingers(SONG.notes)}catch(e){console.warn(e)}SONG.audio=audio||null;SONG.name=name;songRateRestore();SONG.end=notes.reduce((e,n)=>Math.max(e,n.t+n.d),0);SONG.A=SONG.B=null;SONG.loop=false;SONG.hits=SONG.miss=SONG.wrong=0;songReset(0);SONG.playing=false;
  $('#songBar').hidden=false;$('#stPlay').disabled=false;{const sel=$('#stSong');let o=$('option[value="custom"]',sel);if(!o){o=document.createElement('option');o.value='custom';sel.insertBefore(o,sel.children[1])}o.textContent='أغنيتك: '+name;sel.value='custom'}$('#sgAudio').hidden=!SONG.audio;$('#sgAudVolW').hidden=!SONG.audio;try{updMeasUI()}catch(e){}updSongUI();showScore();msg(name+' جاهزة. اضغط تشغيل.');try{if(SHEET.on)setTimeout(()=>sheetLoad(),30)}catch(e){}}
Object.values(DEMOS).forEach(d=>{if(!d.meas){const L=Math.max(...d.n.map(n=>n[1]+n[2]));d.meas=[...Array(Math.ceil(L/4))].map((_,i)=>i*4)}});
/* demos: the two built-in beginner songs; everything else comes from the library (library.js) */
async function loadDemo(id){if(!DEMOS[id]||DEMOS[id].lib){if(window.playLib)return playLib(OLD2LIB_[id]||id,'full');return}
  const d=DEMOS[id];const sb=60/d.bpm;SONG._meas=(d.meas||[]).map(b=>b*sb+1);SONG.beat=sb;SONG._lib=null;setSong(d.n.map(([m,t,dur,h,f])=>({m,t:t*sb+1,d:dur*sb*.95,h,f,v:.7})),d.name);const o=$('#stSong option[value="custom"]');if(o)o.remove();$('#stSong').value='demo:'+id}
const OLD2LIB_={minuet:'mt-bach-minuet-in-g-major-bwv-anh-114',canon:'mt-canon-in-d-easy',elise:'mt-fur-elise-fingered',bach:'mt-prelude-i-in-c-major-bwv-846-well-temper',gymno:'mt-erik-satie-gymnopedie-no-1',moon1:'lvb-14-1',chopin4:'chp-04',waltzam:'mt-waltz-in-a-minorchopin',k545:'wam-15-1',arab1:'mt-arabesque-l-66-no-1-in-e-major',clair:'mt-clair-de-lune-debussy',noct92:'mt-chopin-nocturne-op-9-no-2-e-flat-major',turca:'mt-wa-mozart-marche-turque-turkish-march-fi',moon3:'lvb-14-3',gnoss1:'mt-gnossienne-no-1',enter:'mt-the-entertainer-scott-joplin-1902',maple:'jop-mapleleaf',nocsharp:'mt-nocturne-in-c-sharp-minor',pathe2:'lvb-08-2',liebes:'mt-liebestraum-no-3-in-a-major',greens:'mt-greensleeves-for-piano-easy-and-beautifu',bwv847:'mt-prelude-no-2-bwv-847-in-c-minor',airg:'mt-j-s-bach-air-on-the-g-string-piano-arran'};
async function ensureScores(){if(window.libCoachRefs)await libCoachRefs()}
window.loadDemo=loadDemo;
function updSongUI(){$('#sgCoach').innerHTML=SONG.log.length>=6?'<a href="#coach" data-coach="song" style="color:#9fe1cb">خلّ المدرب يحلل عزفك</a>':'';$('#sgAudio').classList.toggle('sel',SONG.audioOn);$('#stPlay').textContent=SONG.playing?(SONG.out?'⏳ يختم…':SONG.stopAt!=null?'⏳ يوقف آخر الجملة':'⏸ إيقاف مؤقت'):'▶ تشغيل';$('#sgWait').classList.toggle('sel',SONG.wait);$$('[data-hand]').forEach(b=>b.classList.toggle('sel',b.dataset.hand===SONG.hand));
  $('#sgLoop').classList.toggle('sel',SONG.loop);$('#sgA').textContent=SONG.A!=null?'A '+SONG.A.toFixed(1):'A';$('#sgB').textContent=SONG.B!=null?'B '+SONG.B.toFixed(1):'B'}

/* MIDI file parsing */
function parseMidi(buf){const d=new DataView(buf);let p=0;const str=n=>{let s='';for(let i=0;i<n;i++)s+=String.fromCharCode(d.getUint8(p++));return s},u32=()=>{const v=d.getUint32(p);p+=4;return v},u16=()=>{const v=d.getUint16(p);p+=2;return v};
  const vlq=()=>{let v=0,b;do{b=d.getUint8(p++);v=(v<<7)|(b&127)}while(b&128);return v};
  if(str(4)!=='MThd')throw new Error('مو ملف MIDI');const hl=u32(),fmt=u16(),nt=u16(),div=u16();p=8+hl;const evs=[];let trackNotes=[];
  for(let ti=0;ti<nt&&p<buf.byteLength;ti++){if(str(4)!=='MTrk')break;const len=u32(),end=p+len;let tick=0,rs=0,cnt=0;
    while(p<end){tick+=vlq();let st=d.getUint8(p);if(st&128){p++;if(st<0xf0)rs=st}else st=rs;const ty=st&0xf0,ch=st&15;
      if(st===0xff){const mt=d.getUint8(p++),ml=vlq();if(mt===0x51)evs.push({tick,k:'tempo',v:(d.getUint8(p)<<16)|(d.getUint8(p+1)<<8)|d.getUint8(p+2)});p+=ml}
      else if(st===0xf0||st===0xf7){/* read the length first: `p+=vlq()` used p from before the length byte, so every SysEx shifted the rest of the track (a piano part started 41 minutes late) */const sl=vlq();p+=sl}
      else if(ty===0x90||ty===0x80){const m=d.getUint8(p++),v=d.getUint8(p++);if(ch!==9){evs.push({tick,k:(ty===0x90&&v>0)?'on':'off',m,v,tr:ti,ch});if(ty===0x90&&v>0)cnt++}}
      else if(ty===0xb0){const cc=d.getUint8(p++),cv=d.getUint8(p++);if(cc===64&&ch!==9)evs.push({tick,k:'ped',v:cv})}else if(ty===0xa0||ty===0xe0){p+=2}else if(ty===0xc0||ty===0xd0){p+=1}else p++}
    p=end;if(cnt)trackNotes.push(ti)}
  evs.sort((a,b)=>a.tick-b.tick||(a.k==='tempo'?-1:0));let tempo=500000,lt=0,sec=0;const open=new Map(),notes=[];
  const ped=[];let pdn=false;evs.forEach(e=>{sec+=(e.tick-lt)*tempo/1e6/div;lt=e.tick;if(e.k==='tempo'){tempo=e.v;return}if(e.k==='ped'){const on=e.v>=64;if(on!==pdn){pdn=on;ped.push({t:sec+1,on})}return}const key=e.ch*128+e.m;
    if(e.k==='on'){if(!open.has(key))open.set(key,[]);open.get(key).push({m:e.m,t:sec,v:e.v/127,tr:e.tr})}else{const a=open.get(key);if(a&&a.length){const n=a.shift();n.d=Math.max(.05,sec-n.t);notes.push(n)}}});
  const two=trackNotes.length>=2;notes.forEach(n=>{n.h=n.tr===trackNotes[0]?'R':'L';n.t+=1});if(!two)handsFor(notes);notes.ped=ped;return notes}

/* ---------- render loop ---------- */
let lastT=T(),staffDirty=true,frameN=0;const FPS={n:0,t:T(),v:0};
function rr(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function frame(){requestAnimationFrame(frame);lastRaf=performance.now();if(VCLK!=null)return;frameBody()}
/* when the window is minimised (or the tab hidden) the screen stops asking for frames, and the song used to crawl or stall because it
   only moved on a frame. A small worker keeps a 20 ms beat that browsers don't slow down; while no frame has come for 60 ms it moves
   the song on by itself (sound only, nothing drawn). */
let lastRaf=performance.now();
try{const wk=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),20)'],{type:'text/javascript'})));
  wk.onmessage=()=>{if(VCLK!=null||performance.now()-lastRaf<60)return;const now=T(),iv=now-lastT;AHEAD.slow=Math.max(Math.min(iv+.02,.4),AHEAD.slow);const d=Math.min(Math.max(.25,songAhead()),iv);lastT=now;if(SONG.playing)songTick(d)}}catch(e){}
/* the outside shortcut (desktop app): play or stop the song even when the app is minimised or another program is in front */
(()=>{const A=window.pianoApp&&pianoApp.hotkey;if(!A)return;const box=$('#hkBox'),sel=$('#hkSel');if(!box||!sel)return;box.hidden=false;
  const MAP={both:['MediaPlayPause','CommandOrControl+Shift+Space'],media:['MediaPlayPause'],cs:['CommandOrControl+Shift+Space'],f9:['F9'],off:[]};
  const apply=async v=>{let r=null;try{r=await A.set(MAP[v]||[])}catch(e){}const bad=(r&&r.failed)||[];
    $('#hkState').textContent=v==='off'?'':bad.length?('ما قدرت أحجز: '+bad.map(x=>x.replace('CommandOrControl','Ctrl').replace('MediaPlayPause','⏯')).join('، ')+' (برنامج ثاني ماسكه)'):'شغال ✓'};
  sel.value=store.get('hotkey','both');apply(sel.value);sel.onchange=()=>{store.set('hotkey',sel.value);apply(sel.value)};
  A.on(x=>{if(x!=='play')return;if(!SONG.notes.length){toast('افتح معزوفة أول');return}$('#stPlay').click();toast(SONG.out?'⏳ يختم…':SONG.playing?'▶ تشتغل':'⏸ وقفت')})})();
function frameBody(){if(!$('#studio.show')&&!REC.on&&!EXP.on){const now=T();if(window.__plBg&&SONG.playing)songTick(Math.min(.1,now-lastT));lastT=now;return}const now=T(),iv=now-lastT,dt=Math.min(.1,iv);AHEAD.slow=Math.max(Math.min(iv,.4),AHEAD.slow*.993);const ds=Math.min(Math.max(.1,songAhead()),iv);lastT=now;outGlide();songTick(ds);if(SHEET.on)sheetFollow();
  if(!CW)layout();camStep(dt,now);const c=ctx,{kbTop,kbH,x,w,ww,sc}=G,spd=S.speed*sc;
  drawBg(now);
  const light=S.bg==='paper'&&!S.bgImg;if(window.LK)LK.afterBg(c,now,dt,light);
  if(S.grid){c.strokeStyle=light?'rgba(0,0,0,.08)':'rgba(255,255,255,.07)';c.lineWidth=1;for(let m=G.lo;m<=G.hi;m++)if(m%12===0||m%12===5){c.beginPath();c.moveTo(x[m]+.5,0);c.lineTo(x[m]+.5,kbTop);c.stroke()}}
  const nTop=S.noteTop>0&&CH>CW*1.2?Math.round(CH*S.noteTop):0;if(nTop){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(0,0,CW,nTop)}
  c.save();c.beginPath();c.rect(0,nTop,CW,kbTop-nTop);c.clip();
  const songMode=SONG.notes.length>0;if(window.LK)LK.beforeNotes(c,songMode,spd,light);
  let barA=1;let drawBar=(m,yTop,yBot,col,vel,f,lab)=>{if(m<G.lo||m>G.hi||yBot<0||yTop>kbTop)return;const blk=isBlack(m),kw=blk?w[m]:ww,cx=x[m]+kw/2,vf=S.velW?(.5+.5*Math.min(1,(vel??.7)/.85)):1,bw=(blk?Math.min(ww*.95,w[m]*Math.max(.7,S.noteW/84)):ww*S.noteW/100)*vf,bx=cx-bw/2,h=Math.max(4,yBot-yTop);if(S.pulse&&LKP.v>0&&col&&col[0]==='#')col=shade(col,.28*LKP.v);
    let a=S.noteA/100*barA;if(S.fadeTop)a*=Math.max(.08,Math.min(1,yBot/(kbTop*.45)));
    if(S.noteLabel==='name'){f=0;lab=lab||N[m%12]}else if(S.noteLabel==='none'){f=0;lab=''}
    noteShape(c,S.noteStyle,bx,yTop,bw,h,col,{r:S.round*sc*1.5,sc:sc*1.4,glow:S.glow?S.glowI/100*(S.pulse?1+LKP.v*.8:1):0,a,c2:S.colorMode==='grad'?S.c2:null,light,blk,m,v:vel,yb:yBot,up:!songMode});if(S.decay>0&&window.LK)LK.decay(c,bx,yTop,bw,h,S.round*sc*1.5,light);
    const LS=window.NSHAPES&&NSHAPES[S.noteStyle]&&NSHAPES[S.noteStyle].label;if((f||lab)&&LS){LS(c,String(f||lab),cx,yTop,yBot,bw,h,col,sc*1.4)}else if(f||lab){const fs=Math.min(bw*.62,18*sc*1.6);if(h>fs*1.3){c.font=`700 ${fs}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=(S.noteStyle==='neon'||S.noteStyle==='ribbon')?'rgba(255,255,255,.92)':'rgba(0,0,0,.55)';c.fillText(f||lab,cx,yBot-fs*.75)}}};
  const label=m=>S.names==='letters'?N[m%12]:S.names==='sol'?SOL[m%12]:'';
  if(songMode){const st=SONG.time-avLag();for(const n of SONG.notes){if(n.t-st>kbTop/spd)break;if(n.t+n.d<st-.05)continue;const yb=kbTop-(n.t-st)*spd,yt=yb-n.d*spd;
      const mine=userHand(n.h);let col=colOf(n.m,n.v||.7,n.h);if(S.velShade!==false&&n.v!=null&&S.colorMode!=='vel'&&col[0]==='#')col=mix('#14110e',col,.4+.6*Math.min(1,n.v/.78));if(n.hit)col=shade(col,.35);if(n.mk)col=n.mk==='bad'?'#e5484d':'#e040fb';barA=outFade(n);if(barA<=.01)continue;drawBar(n.m,yt,yb,col,n.v,n.f,label(n.m));
      if(typeof FX!=='undefined'&&FX.sel===n){c.save();c.strokeStyle='#fff';c.lineWidth=3*sc;c.setLineDash([6*sc,4*sc]);rr(c,x[n.m]-2*sc,yt-2*sc,(isBlack(n.m)?w[n.m]:ww)+4*sc,yb-yt+4*sc,S.round*sc);c.stroke();c.restore();c.fillStyle='#fff';c.fillRect(x[n.m]+(isBlack(n.m)?w[n.m]:ww)/2-10*sc,yt-3*sc,20*sc,4*sc)}
      if(mine&&!n.hit&&SONG.need.has(n.m)){c.strokeStyle='#fff';c.lineWidth=2*sc*1.4;rr(c,x[n.m],yt,w[n.m],yb-yt,S.round*sc);c.stroke()}}}
  barA=1;if(!songMode){for(let i=trails.length-1;i>=0;i--){const n=trails[i],yb=kbTop-(now-n.t1)*spd;if(yb<0){trails.splice(i,1);continue}drawBar(n.m,kbTop-(now-n.t0)*spd,yb,n.col,n.vel,0,label(n.m))}
    live.forEach(n=>drawBar(n.m,kbTop-(now-n.t0)*spd,kbTop,n.col,n.vel,0,label(n.m)))}
  if(window.LK)LK.afterNotes(c,songMode,spd,light);
  if(songMode)drawPedal(c,kbTop,spd,sc);drawDyn(c,kbTop,x,w,ww,sc);
  if(S.parts){c.globalCompositeOperation=light?'source-over':'lighter';for(let i=parts.length-1;i>=0;i--){const p=parts[i];const k=dt*60;p.x+=p.vx*sc*1.6*k;p.y+=p.vy*sc*1.6*k;p.vy+=.02*k;p.l-=.018*k;if(p.l<=0){parts.splice(i,1);continue}c.globalAlpha=p.l;c.fillStyle=p.col;c.beginPath();c.arc(p.x,p.y,p.r*sc*1.6,0,6.283);c.fill()}c.globalAlpha=1;c.globalCompositeOperation='source-over';
    if((frameN+=dt*60)>=3){frameN=0;live.forEach(n=>{if(n.m>=G.lo&&n.m<=G.hi)burst(n.m,n.col,1)})}}
  if(typeof FX!=='undefined'&&FX.on&&FX.ask){const a=FX.ask,pin=(m,col,lab)=>{if(m==null||m<G.lo||m>G.hi)return;const kw=isBlack(m)?w[m]:ww,cx=x[m]+kw/2,y=kbTop-(isBlack(m)?34:28)*sc;
      c.save();c.fillStyle=col;c.beginPath();c.moveTo(cx,y);c.lineTo(cx-9*sc,y-14*sc);c.lineTo(cx+9*sc,y-14*sc);c.closePath();c.fill();c.font=`700 ${16*sc}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='bottom';c.fillText(lab,cx,y-17*sc);
      c.strokeStyle=col;c.lineWidth=2*sc;c.beginPath();c.moveTo(cx,y);c.lineTo(cx,kbTop);c.stroke();c.restore()};
    if(a.kind==='extra'){pin(a.m,a.conf==='high'?'#e5484d':'#e040fb',a.name);if(a.fix.do==='replace')pin(a.fix.m,'#3fbf74',a.fix.name)}else if(a.kind==='missed')pin(a.m,'#3fbf74',a.name)}
  if(S.hitFx!=='none'){const cols=[];live.forEach(n=>{if(n.m>=G.lo&&n.m<=G.hi)cols.push(n)});if(songMode)SONG.sounding.forEach((e,m)=>{if(!live.has(m)&&songLit(m)&&m>=G.lo&&m<=G.hi)cols.push({m,col:colOf(m,.7,SONG.keyH&&SONG.keyH.get(m)),t0:now})});
    c.globalCompositeOperation=light?'source-over':'lighter';cols.forEach(n=>{const cx=x[n.m]+(isBlack(n.m)?w[n.m]:ww)/2,age=Math.min(1,(now-(n.t0||now))/0.35),col=n.col&&n.col[0]==='#'?n.col:S.c1;
      if(S.hitFx==='beam'){const H=kbTop*.55,g=c.createLinearGradient(0,kbTop,0,kbTop-H);g.addColorStop(0,hexA(col,.42));g.addColorStop(1,hexA(col,0));c.fillStyle=g;const bw=ww*1.1;c.fillRect(cx-bw/2,kbTop-H,bw,H)}
      else if(S.hitFx==='flash'){const r=ww*2.2,g=c.createRadialGradient(cx,kbTop,0,cx,kbTop,r);g.addColorStop(0,hexA(col,.75));g.addColorStop(.35,hexA(col,.25));g.addColorStop(1,hexA(col,0));c.fillStyle=g;c.fillRect(cx-r,kbTop-r,r*2,r)}
      else if(S.hitFx==='warm'&&window.WARM&&!light)WARM.hit(c,n,cx,col,age,now);
      else if(S.hitFx==='ring'){const r=ww*(.6+age*2.4);c.strokeStyle=hexA(col,.85*(1-age)+.1);c.lineWidth=2.5*sc*1.4;c.beginPath();c.ellipse(cx,kbTop,r,r*.38,0,Math.PI,2*Math.PI);c.stroke()}});
    c.globalCompositeOperation='source-over'}
  /* glow line */
  if(S.kbStyle!=='warm'){const hl=c.createLinearGradient(0,kbTop-14*sc,0,kbTop);hl.addColorStop(0,'rgba(255,255,255,0)');hl.addColorStop(1,light?'rgba(0,0,0,.12)':'rgba(255,255,255,.18)');c.fillStyle=hl;c.fillRect(0,kbTop-14*sc,CW,14*sc)}
  /* chord */
  if(S.chord){const held=[...live.keys()];const name=held.length>=2?chordName(held):'';if(name){lastChord=name;chordT=now}
    const a=Math.max(0,1-(now-chordT-.6)/0.6);if(lastChord&&a>0){c.globalAlpha=a;c.font=`700 ${64*sc*1.2}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='top';c.fillStyle=light?'#111':'#fff';c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=12;c.fillText(lastChord,CW/2,CH*.07);c.shadowBlur=0;c.globalAlpha=1}}
  if(songMode&&S.chordTags&&SONG.chords){c.save();c.font=`italic 600 ${Math.max(11,13*sc*1.4)}px "IBM Plex Sans Arabic",sans-serif`;c.textBaseline='bottom';c.textAlign='left';
    for(const r of SONG.chords){const yB=kbTop-(r.t-SONG.time)*spd,yT=kbTop-(r.e-SONG.time)*spd;if(yT>kbTop||yB<0)continue;if(r.lo<G.lo-6&&r.hi<G.lo)continue;const xa=Math.max(2,x[Math.max(G.lo,r.lo)]??0)-ww*.6,xb=(x[Math.min(G.hi,r.hi)]??CW)+ww*1.6;
      c.strokeStyle=light?'rgba(0,0,0,.18)':'rgba(255,255,255,.16)';c.lineWidth=1;c.strokeRect(xa,yT,xb-xa,yB-yT);c.fillStyle=light?'rgba(0,0,0,.6)':'rgba(255,255,255,.72)';c.fillText(r.name,Math.max(4,xa-ww*1.6),yB-4*sc)}c.restore()}
  if(songMode&&SONG.waiting){c.font=`600 ${26*sc*1.2}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='top';c.fillStyle=light?'#111':'#fff';c.fillText('اعزف النوتات المحددة',CW/2,CH*.2)}
  c.restore();
  /* keyboard */
  drawKeyboard(c,songMode,light);if(S.noteStyle==='synth'){c.fillStyle='#c0392b';c.fillRect(0,G.kbTop-2*sc,CW,Math.max(1.5,2*sc))}
  /* «Ped.» shows the pedal Noire is really getting: yours while you use it, otherwise the song's */
  const pedShown=EXT.on&&EXT.out()?(EXT.userPed>=64||(EXT.songPed&&!(EXT.pedSeen&&performance.now()-(EXT.userPedT||0)<10000))):BUS.pedal;
  if(pedShown){c.save();c.fillStyle='#f2c94c';c.font=`italic 600 ${16*sc*1.3}px Georgia,"Times New Roman",serif`;c.textAlign='left';c.textBaseline='top';c.fillText('Ped.',(SONG.ped&&SONG.ped.length?44:12)*sc*1.3,12*sc);c.restore()}
  if(SPARKS.length)drawSparks(c,now,light);if(window.LK)LK.fx(c,now,dt,light);
  HANDS.dt=dt;drawHands(c);
  if(S.reflect&&G.refH){const y0=G.kbTop-G.kbH*.12,yB=CH-G.refH,h=yB-y0;c.save();c.fillStyle=light?'rgba(233,228,216,.7)':'rgba(5,6,10,.62)';c.fillRect(0,yB,CW,G.refH);c.globalAlpha=.3;c.translate(0,yB*2);c.scale(1,-1);c.drawImage(c.canvas,0,y0,CW,h,0,y0,CW,h);c.restore();
    const g=c.createLinearGradient(0,yB,0,CH);g.addColorStop(0,light?'rgba(233,228,216,.2)':'rgba(5,6,10,.15)');g.addColorStop(.7,light?'rgba(233,228,216,.92)':'rgba(5,6,10,.9)');g.addColorStop(1,light?'#e9e4d8':'#05060a');c.fillStyle=g;c.fillRect(0,yB,CW,G.refH)}
  if(S.titleOn&&S.title&&S.titleStyle==='serif'){c.save();const tf=f=>`500 ${f}px Georgia,"Times New Roman","IBM Plex Sans Arabic",serif`;let tfs=Math.round(Math.min(40*sc*1.3,CW*.09));c.font=tf(tfs);const tw0=c.measureText(S.title).width;if(tw0>CW*.86){tfs=Math.floor(tfs*CW*.86/tw0);c.font=tf(tfs)}c.textAlign='center';c.textBaseline='top';c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=18*sc;c.fillStyle=light?'#111':'#fbf3e6';c.fillText(S.title,CW/2,S.noteTop>0&&CH>CW*1.2?CH*S.noteTop*.38:CH*.045);c.restore()}
  else if(S.titleOn&&S.title){c.save();c.font=`700 ${34*sc*1.2}px "IBM Plex Sans Arabic","IBM Plex Sans Arabic",sans-serif`;c.textAlign='right';c.textBaseline='top';c.direction='rtl';c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=14*sc;c.fillStyle=light?'#111':'#fff';c.fillText(S.title,CW-28*sc,26*sc);c.restore()}
  if(REC.cd){const left=REC.cd-performance.now();if(left>0){c.save();c.fillStyle='rgba(0,0,0,.45)';c.fillRect(0,0,CW,CH);c.font=`800 ${200*sc}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(Math.ceil(left/1000),CW/2,CH*.42);c.restore()}}
  FPS.n++;if(now-FPS.t>=.5){FPS.v=Math.round(FPS.n/(now-FPS.t));FPS.n=0;FPS.t=now}if(S.fpsShow){c.save();c.font=`600 ${14*sc*1.3}px monospace`;c.textAlign='left';c.textBaseline='top';c.fillStyle='rgba(0,0,0,.5)';c.fillRect(8*sc,8*sc,96*sc,26*sc);c.fillStyle='#9fe1cb';c.fillText(FPS.v+' FPS',14*sc,12*sc);c.restore()}
  if(staffDirty&&$('#staffBox.show')){staffDirty=false;drawStaffBox()}
  meterTick()}
requestAnimationFrame(frame);
function drawStaffBox(){const h=[...live.keys()].sort((a,b)=>a-b);const t=h.filter(m=>m>=60),b=h.filter(m=>m<60);
  $('#staffBox').innerHTML=staffSVG('t',t.map(m=>({m,x:300,nostem:true})))+staffSVG('b',b.map(m=>({m,x:300,nostem:true})))}

/* pointer on stage keyboard */
const sPtr=new Map();
const keyAt=(px,py)=>{const r=cv.getBoundingClientRect(),X=(px-r.left)*CW/r.width,Y=(py-r.top)*CH/r.height;if(Y<G.kbTop||Y>G.kbTop+G.kbH)return null;
  if(Y<G.kbTop+G.kbH*.62)for(let m=G.lo;m<=G.hi;m++)if(isBlack(m)&&X>=G.x[m]&&X<=G.x[m]+G.w[m])return m;for(let m=G.lo;m<=G.hi;m++)if(!isBlack(m)&&X>=G.x[m]&&X<G.x[m]+G.ww)return m;return null};
/* which falling note is under the pointer (for editing a note in «راجع الأغلاط»): its note, and whether you grabbed its top end (its length) */
function songNoteAt(cx,cy){if(!SONG.notes.length||!G.x)return null;const r=cv.getBoundingClientRect(),k=cv.width/Math.max(1,r.width),px=(cx-r.left)*k,py=(cy-r.top)*k;
  const {kbTop,x,w,ww,sc}=G,spd=S.speed*sc,st=SONG.time-avLag();if(py>kbTop+4)return null;let best=null;
  for(const n of SONG.notes){if(n.t-st>kbTop/spd)break;if(n.t+n.d<st-.05)continue;const yb=kbTop-(n.t-st)*spd,yt=yb-n.d*spd,blk=isBlack(n.m),kw=blk?w[n.m]:ww,x0=x[n.m];
    if(px>=x0-3*sc&&px<=x0+kw+3*sc&&py>=yt-10*sc&&py<=yb+6*sc){const hit={n,edge:py<yt+Math.min(16*sc,(yb-yt)*.35)?'top':'body',k,spd};if(!best||blk)best=hit}}
  return best}
cv.addEventListener('pointerdown',e=>{const m=keyAt(e.clientX,e.clientY);if(m==null)return;cv.setPointerCapture(e.pointerId);sPtr.set(e.pointerId,m);BUS.emit('on',m,.8,'mouse')});
cv.addEventListener('pointermove',e=>{if(!sPtr.has(e.pointerId))return;const m=keyAt(e.clientX,e.clientY),o=sPtr.get(e.pointerId);if(m!=null&&m!==o){BUS.emit('off',o,0,'mouse');sPtr.set(e.pointerId,m);BUS.emit('on',m,.8,'mouse')}});
const sUp=e=>{const m=sPtr.get(e.pointerId);if(m!=null){sPtr.delete(e.pointerId);BUS.emit('off',m,0,'mouse')}};cv.addEventListener('pointerup',sUp);cv.addEventListener('pointercancel',sUp);

let msgT;function msg(s,ms=3000){const el=$('#stMsg');el.textContent=s;el.hidden=false;clearTimeout(msgT);msgT=setTimeout(()=>el.hidden=true,ms)}

/* ---------- audio routing for recording ---------- */
const AUD={mix:null,dest:null,ext:null,extGain:null,extStream:null,mon:null,meter:null,proc:null,pcm:null,level:0};
function audioGraph(){const e=eng();if(AUD.mix)return;AUD.mix=AC.createGain();AUD.dest=AC.createMediaStreamDestination();AUD.mix.connect(AUD.dest);
  AUD.meter=AC.createAnalyser();AUD.meter.fftSize=1024;AUD.mix.connect(AUD.meter);AUD.mon=AC.createGain();AUD.mon.gain.value=S.mon?1:0;AUD.mon.connect(AC.destination);routeInternal()}
function routeInternal(){if(!AUD.mix)return;try{ENG.out.disconnect(AUD.mix)}catch(e){}if(S.aSrc==='internal'||S.aSrc==='both')ENG.out.connect(AUD.mix)}
async function openExternal(kind){audioGraph();closeExternal();try{let st;
    if(kind==='system'){st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},systemAudio:'include'});st.getVideoTracks().forEach(t=>t.stop());if(!st.getAudioTracks().length)throw new Error('ما تم اختيار صوت. فعّل "مشاركة صوت النظام".')}
    else{st=await navigator.mediaDevices.getUserMedia({audio:{deviceId:S.dev?{exact:S.dev}:undefined,echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:2,sampleRate:48000,latency:0}})}
    AUD.extStream=st;AUD.ext=AC.createMediaStreamSource(st);AUD.extGain=AC.createGain();AUD.ext.connect(AUD.extGain);AUD.extGain.connect(AUD.mix);AUD.extGain.connect(AUD.mon);
    const tr=st.getAudioTracks()[0];msg('الدخل: '+(tr&&tr.label||'جهاز خارجي'));listDevices();return true}
  catch(e){msg('ما قدرنا نفتح الصوت الخارجي هنا. '+(e&&e.message||''),6000);$('#stRecInfo').innerHTML='المتصفح منع الوصول للصوت. افتح <b>نسخة الكمبيوتر</b> في Chrome أو Edge. <button data-offline style="min-height:34px;padding:2px 10px">نزّلها</button>';return false}}
function closeExternal(){if(AUD.extStream){AUD.extStream.getTracks().forEach(t=>t.stop());AUD.extStream=null}if(AUD.ext){try{AUD.ext.disconnect();AUD.extGain.disconnect()}catch(e){}AUD.ext=null}}
async function listDevices(){try{const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');const sel=$('#stDev');
  sel.innerHTML=ds.map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||'جهاز إدخال '+(i+1))}</option>`).join('')||'<option value="">ما فيه أجهزة</option>';if(S.dev)sel.value=S.dev}catch(e){}}
const SRC_N={internal:'صوت البرنامج',system:'صوت الجهاز',device:'جهاز الإدخال',both:'البرنامج + جهاز'};let lvlHot=0,lvlT=0;
function srcName(){if((S.aSrc==='device'||S.aSrc==='both')&&AUD.extStream){const t=AUD.extStream.getAudioTracks()[0];if(t&&t.label)return t.label.replace(/\s*\(.*\)\s*$/,'')}return SRC_N[S.aSrc]||''}
/* true when Noire (Kontakt) makes the sound: then the app's own output is silent */
const noireSilent=()=>{try{return S.aSrc==='internal'&&EXT.on&&!!ENG&&EXT.live(ENG)}catch(e){return false}};
function lvlPaint(){const db=AUD.level>1e-5?20*Math.log10(AUD.level):-99,now=performance.now();if(db>-50)lvlHot=now;
  const w=Math.max(0,Math.min(100,(db+60)/60*100))+'%',clip=AUD.level>.98,warn=noireSilent()||(!AUD.mix);
  const txt=!AUD.mix?'اضغط للتشغيل':noireSilent()?'ساكت: نوار شغّال، اختر جهاز إدخال':(S.aSrc!=='internal'&&!AUD.ext)?srcName()+' · مو مفتوح':(now-lvlHot<1500?srcName()+' · '+(db>-99?Math.round(db)+' dB':''):srcName()+' · ما فيه صوت');
  document.querySelectorAll('.lvlBar i').forEach(i=>i.style.width=w);
  if(now-lvlT>120){lvlT=now;const b=$('#stLvl');if(b){b.classList.toggle('warn',warn);b.classList.toggle('clip',clip);$('#stLvlT').textContent=txt}const d=$('#dlgLvlT');if(d)d.textContent=txt;const dw=$('#dlgWarn');if(dw)dw.hidden=!noireSilent()}}
const mBuf=new Float32Array(1024);function meterTick(){if(!AUD.meter){lvlPaint();return}AUD.meter.getFloatTimeDomainData(mBuf);let pk=0;for(const v of mBuf)pk=Math.max(pk,Math.abs(v));AUD.level=Math.max(pk,AUD.level*.92);$('#stMeter i').style.width=Math.min(100,AUD.level*100)+'%';$('#stMeter i').style.background=AUD.level>.98?'#ff5f56':'#3fcf9f';lvlPaint()}

/* ---------- recording ---------- */
const REC={on:false,t0:0,ev:[],mr:null,chunks:[],pcmL:[],pcmR:[],proc:null,timer:null};
const EXP={on:false};
BUS.on((type,a,b,src)=>{if(!REC.on||src==='play'||src==='silent')return;const t=Math.round(performance.now()-REC.t0);REC.ev.push([t,type==='on'?1:type==='off'?0:2,type==='pedal'?(a?1:0):a,type==='on'?Math.round(b*127):0])});
const VIDMIME=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1,mp4a','video/webm;codecs=h264,opus','video/mp4','video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm'];
const pickMime=()=>window.MediaRecorder?VIDMIME.find(m=>MediaRecorder.isTypeSupported(m))||'':'';
const BITRATE={720:8e6,1080:16e6,1440:28e6,2160:45e6};
let TAP_OK=false;async function ensureTap(){if(TAP_OK||!AC.audioWorklet)return TAP_OK;try{const src=`class T extends AudioWorkletProcessor{constructor(){super();this.L=[];this.R=[];this.n=0}process(i){const x=i[0];if(x&&x.length){this.L.push(new Float32Array(x[0]));this.R.push(new Float32Array(x[1]||x[0]));this.n+=x[0].length;if(this.n>=4800){const cat=a=>{const o=new Float32Array(this.n);let p=0;a.forEach(b=>{o.set(b,p);p+=b.length});return o};const l=cat(this.L),r=cat(this.R);this.port.postMessage([l,r],[l.buffer,r.buffer]);this.L=[];this.R=[];this.n=0}}return true}}registerProcessor('rec-tap',T);`;
  await AC.audioWorklet.addModule(URL.createObjectURL(new Blob([src],{type:'application/javascript'})));TAP_OK=true}catch(e){TAP_OK=false}return TAP_OK}
function startCapture(withVideo){audioGraph();routeInternal();const needPCM=S.aSrc!=='internal'&&AUD.ext;REC.pcmL=[];REC.pcmR=[];
  if(needPCM){if(TAP_OK){const p=new AudioWorkletNode(AC,'rec-tap',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});p.port.onmessage=e=>{REC.pcmL.push(e.data[0]);REC.pcmR.push(e.data[1])};AUD.mix.connect(p);const z=AC.createGain();z.gain.value=0;p.connect(z);z.connect(AC.destination);REC.proc=p}
    else{const p=AC.createScriptProcessor(16384,2,2);p.onaudioprocess=e=>{REC.pcmL.push(new Float32Array(e.inputBuffer.getChannelData(0)));REC.pcmR.push(new Float32Array(e.inputBuffer.getChannelData(1)))};AUD.mix.connect(p);const z=AC.createGain();z.gain.value=0;p.connect(z);z.connect(AC.destination);REC.proc=p}}
  REC.chunks=[];REC.mr=null;if(withVideo){REC.capRes=S.aspect==='auto';if(REC.capRes)layout();const mime=pickMime();if(!mime||!cv.captureStream){msg('المتصفح ما يدعم تسجيل الفيديو، بنسجل الصوت والميدي بس');return}
    const vs=cv.captureStream(S.fps),st=new MediaStream([...vs.getVideoTracks(),...AUD.dest.stream.getAudioTracks()]);
    const vbr=S.mbps?S.mbps*1e6:(BITRATE[S.res]||24e6)*(S.fps>=120?1.6:S.fps<=30?.7:1);try{REC.mr=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:vbr,audioBitsPerSecond:mime.includes('opus')?510000:320000})}catch(e){try{REC.mr=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:vbr,audioBitsPerSecond:320000})}catch(e2){REC.mr=new MediaRecorder(st)}}
    REC.mr.ondataavailable=e=>{if(e.data&&e.data.size)REC.chunks.push(e.data)};REC.mr.start(1000)}}
function stopCapture(){if(REC.capRes){REC.capRes=false;setTimeout(layout,50)}return new Promise(res=>{if(REC.proc&&REC.proc.port){REC.proc.port.postMessage('flush')}if(REC.proc){try{REC.proc.disconnect();AUD.mix.disconnect(REC.proc)}catch(e){}REC.proc=null}
  const pcm=REC.pcmL.length?{L:REC.pcmL,R:REC.pcmR,sr:AC.sampleRate}:null;
  if(REC.mr&&REC.mr.state!=='inactive'){REC.mr.onstop=()=>res({video:new Blob(REC.chunks,{type:REC.mr.mimeType}),pcm});REC.mr.stop()}else res({video:null,pcm})})}
async function startRec(){eng();await ensureTap();if(S.aSrc!=='internal'&&!AUD.ext){const ok=await openExternal(S.aSrc==='system'?'system':'device');if(!ok)return}
  REC.on=true;REC.ev=[];REC.t0=performance.now();BUS.held.forEach((v,m)=>REC.ev.push([0,1,m,Math.round(v*127)]));startCapture(S.vid);
  $('#stRec').textContent='■ وقّف';$('#stRec').setAttribute('aria-pressed','true');REC.timer=setInterval(()=>{const s=Math.floor((performance.now()-REC.t0)/1000);$('#stRecT').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},250);msg('جاري التسجيل…',1500)}
async function stopRec(){REC.on=false;clearInterval(REC.timer);$('#stRec').textContent='● سجّل';$('#stRec').setAttribute('aria-pressed','false');
  const dur=Math.round(performance.now()-REC.t0);const out=await stopCapture();
  const id='r'+Date.now(),d=new Date(),name='تسجيل '+d.toLocaleDateString('ar-SA-u-nu-latn',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('ar-SA-u-nu-latn',{hour:'2-digit',minute:'2-digit'});
  const rec={id,name,dur,ev:REC.ev,inst:ENG?ENG.inst:'piano',hasVid:!!out.video,hasWav:!!out.pcm,lat:S.lat};
  if(out.video)await IDB.put(id+':v',out.video);if(out.pcm)await IDB.put(id+':w',encodeWav([concatF(out.pcm.L),concatF(out.pcm.R)],out.pcm.sr,24));
  if(SONG.notes.length&&!SONG._fx){try{await IDB.put(id+':ref',{name:SONG.name,n:SONG.notes.map(n=>[Math.round(n.t*1000)/1000,n.m,Math.round((n.d||.2)*1000)/1000,n.h||'R'])})}catch(e){}}
  RECS.unshift(rec);saveRecs();renderRecs();recKeepAsk(rec)}
/* every take is kept by default; for a few seconds after stopping you can throw it away */
function recKeepAsk(rec){let b=$('#recKeep');if(!b){b=document.createElement('div');b.id='recKeep';b.className='recKeep';b.setAttribute('role','status');$('#stage').appendChild(b)}
  b.innerHTML=`<span>انحفظ التسجيل ✓</span><button type="button" data-rk="del">احذفه</button><button type="button" data-rk="ok" aria-label="إخفاء">×</button>`;b.hidden=false;
  clearTimeout(b._t);b._t=setTimeout(()=>{b.hidden=true},12000);
  b.onclick=async e=>{const k=e.target.closest('[data-rk]');if(!k)return;b.hidden=true;if(k.dataset.rk!=='del')return;
    RECS=RECS.filter(x=>x.id!==rec.id);saveRecs();await IDB.del(rec.id+':v');await IDB.del(rec.id+':w');await IDB.del(rec.id+':ref');renderRecs();msg('انحذف التسجيل')}}
const concatF=arr=>{const n=arr.reduce((s,a)=>s+a.length,0),o=new Float32Array(n);let p=0;arr.forEach(a=>{o.set(a,p);p+=a.length});return o};
function encodeWav(ch,sr,bits=16){const n=ch[0].length,nc=ch.length,bps=bits/8,buf=new ArrayBuffer(44+n*nc*bps),v=new DataView(buf);let p=0;const ws=s=>{for(const c of s)v.setUint8(p++,c.charCodeAt(0))};
  ws('RIFF');v.setUint32(p,36+n*nc*bps,true);p+=4;ws('WAVEfmt ');v.setUint32(p,16,true);p+=4;v.setUint16(p,1,true);p+=2;v.setUint16(p,nc,true);p+=2;v.setUint32(p,sr,true);p+=4;v.setUint32(p,sr*nc*bps,true);p+=4;v.setUint16(p,nc*bps,true);p+=2;v.setUint16(p,bits,true);p+=2;ws('data');v.setUint32(p,n*nc*bps,true);p+=4;
  for(let i=0;i<n;i++)for(let c=0;c<nc;c++){let s=Math.max(-1,Math.min(1,ch[c][i]));if(bits===24){const x=Math.round(s*8388607);v.setUint8(p,x&255);v.setUint8(p+1,(x>>8)&255);v.setUint8(p+2,(x>>16)&255);p+=3}else{v.setInt16(p,s<0?s*32768:s*32767,true);p+=2}}
  return new Blob([buf],{type:'audio/wav'})}
let RECS=store.get('recs',[]);const saveRecs=()=>{if(!store.set('recs',RECS))toast('مساحة الحفظ امتلأت، احذف تسجيلات قديمة')};
const fmtT=ms=>{const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function renderRecs(){const el=$('#stRecs');if(!RECS.length){el.innerHTML='<p class="note">ما عندك تسجيلات للحين. اضغط ● سجّل فوق.</p>';return}
  el.innerHTML=RECS.map(r=>`<div class="r" data-id="${esc(r.id)}"><b>${esc(r.name)}</b><span class="note">${fmtT(r.dur)} · ${r.ev.filter(e=>e[1]===1).length} نوتة${r.hasWav?' · صوت خارجي':''}${r.hasVid?' · فيديو':''}</span>
  <div class="row"><button data-a="play">▶ أعد</button><button data-a="learn">تعلّمها</button><button data-a="fix" title="يشغّل عزفتك ويعلّم الأغلاط، ويطلع لك نسخة نظيفة">راجع الأغلاط</button>${r.hasVid?'<button data-a="vid">نزّل الفيديو</button>':''}<button data-a="mp4" title="كل إطار ينرسم بوقته بالضبط ويتشفّر بكرت الشاشة: أنعم وأوضح">فيديو MP4 فائق</button><button data-a="mkvid">${r.hasVid?'فيديو جديد':'اصنع فيديو'}</button>${r.hasWav?'<button data-a="wavx">WAV خارجي</button>':''}<button data-a="wav">WAV</button><button data-a="mid">MIDI</button><button data-a="noire" title="تنعزف على نوار وتتسجّل ملف صوت بأعلى جودة (WAV) ويطلع في صفحة الجوال">🎧 للجوال بصوت نوار</button><button data-a="cloud">ارفعه للجوال</button><button data-a="json">نسخة احتياطية</button><button data-a="ren">تسمية</button><button data-a="del">حذف</button></div></div>`).join('')}
$('#stRecs').addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;const id=b.closest('.r').dataset.id,r=RECS.find(x=>x.id===id);if(!r)return;const a=b.dataset.a,base=r.name.replace(/[\\/:*?"<>|]/g,'-');
  if(a==='play')replay(r);else if(a==='learn')setSong(recToNotes(r),r.name);
  else if(a==='fix'){fxStart(r)}
  else if(a==='vid'){const v=await IDB.get(id+':v');if(v)saveFile(base+(v.type.includes('mp4')?'.mp4':'.webm'),v);else toast('الفيديو مو موجود')}
  else if(a==='wavx'){const w=await IDB.get(id+':w');if(w)saveFile(base+'.wav',w);else toast('الصوت مو موجود')}
  else if(a==='wav'){await renderWav(r,base)}else if(a==='mid'){saveFile(base+'.mid',makeMidi(r),'audio/midi')}
  else if(a==='mkvid'){makeVideo(r)}else if(a==='mp4'){exportMp4(r)}
  else if(a==='json'){saveFile(base+'.piano.json',JSON.stringify({type:'piano-recording',v:1,rec:r}),'application/json')}
  else if(a==='cloud'){cloudUploadRec(r,base)}
  else if(a==='noire'){nxQueue(r,base)}
  else if(a==='ren'){const box=b.closest('.r');box.querySelector('b').outerHTML=`<input type="text" value="${esc(r.name)}" aria-label="اسم التسجيل">`;const inp=$('input',box);inp.focus();inp.select();const done=()=>{r.name=inp.value.trim()||r.name;saveRecs();renderRecs()};inp.onblur=done;inp.onkeydown=k=>{if(k.key==='Enter')inp.blur()}}
  else if(a==='del'){if(b.dataset.sure){RECS=RECS.filter(x=>x.id!==id);saveRecs();IDB.del(id+':v');IDB.del(id+':w');IDB.del(id+':ref');renderRecs()}else{b.dataset.sure=1;b.textContent='متأكد؟';setTimeout(()=>{if(b.isConnected){b.textContent='حذف';delete b.dataset.sure}},3000)}}});
function recToNotes(r){const open=new Map(),out=[];r.ev.forEach(([t,k,m,v])=>{if(k===1)open.set(m,{m,t:t/1000+1,v:v/127});else if(k===0&&open.has(m)){const n=open.get(m);n.d=Math.max(.06,t/1000+1-n.t);out.push(n);open.delete(m)}});open.forEach(n=>{n.d=.5;out.push(n)});return handsFor(out)}
let playTim=[];function replay(r,onEnd){playTim.forEach(clearTimeout);playTim=[];[...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'play'));
  r.ev.forEach(([t,k,a,v])=>playTim.push(setTimeout(()=>{if(k===1)BUS.emit('on',a,v/127,'play');else if(k===0)BUS.emit('off',a,0,'play');else BUS.emit('pedal',!!a,0,'play')},t+200)));
  playTim.push(setTimeout(()=>{[...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'play'));BUS.emit('pedal',false,0,'play');onEnd&&onEnd()},r.dur+400))}
async function renderRecBuffer(r){const sr=48000,len=Math.ceil((r.dur/1000+4.5)*sr);
  try{msg('أجهّز طبقات الصوت المطلوبة…');const hd=(settingsSound.tone&&settingsSound.tone.hard)||1;await SG.ensure(r.ev.filter(e=>e[1]===1).map(e=>[e[2],Math.pow(Math.max(.05,e[3]/127),hd)]))}catch(e){}
  const off=new OfflineAudioContext(2,len,sr),E=new Engine(off,{inst:ENG?ENG.inst:settingsSound.inst,vol:1,rev:settingsSound.rev,tone:settingsSound.tone});if(settingsSound.rack.length)await E.setRack(settingsSound.rack);
  r.ev.forEach(([t,k,a,v])=>{const tt=t/1000+.05;if(k===1)E.noteOn(a,v/127,tt);else if(k===0)E.noteOff(a,tt);else E.pedal(!!a,tt)});E.pedal(false,r.dur/1000+.1);
  const buf=await off.startRendering();const L=buf.getChannelData(0),R=buf.getChannelData(1);let pk=0;for(let i=0;i<L.length;i++)pk=Math.max(pk,Math.abs(L[i]),Math.abs(R[i]));let g=pk>0?.891/pk:1;
  if(S.loud&&S.loud!=='peak'&&pk>0){const lu=integratedLufs(buf);if(lu>-70)g=Math.min(g,Math.pow(10,(+S.loud-lu)/20))}for(let i=0;i<L.length;i++){L[i]*=g;R[i]*=g}return buf}
async function renderWav(r,base){msg('أجهّز الصوت بجودة عالية…');const buf=await renderRecBuffer(r);saveFile(base+'.wav',encodeWav([buf.getChannelData(0),buf.getChannelData(1)],buf.sampleRate,24))}
function makeMidi(r){const ev=[];const tick=ms=>Math.round(ms*480/500);r.ev.forEach(([t,k,a,v])=>ev.push([tick(t),k===1?[0x90,a,Math.max(1,v)]:k===0?[0x80,a,0]:[0xb0,64,a?127:0]]));
  const bytes=[];const vlq=n=>{const s=[n&127];while(n>>=7)s.unshift((n&127)|128);return s};let last=0;
  bytes.push(0,0xff,0x51,3,0x07,0xa1,0x20);ev.forEach(([t,b])=>{bytes.push(...vlq(t-last),...b);last=t});bytes.push(0,0xff,0x2f,0);
  const hdr=[0x4d,0x54,0x68,0x64,0,0,0,6,0,0,0,1,1,0xe0],trk=[0x4d,0x54,0x72,0x6b,(bytes.length>>>24)&255,(bytes.length>>16)&255,(bytes.length>>8)&255,bytes.length&255];
  return new Uint8Array([...hdr,...trk,...bytes])}
async function makeVideo(r){if(REC.on||EXP.on)return;eng();await ensureTap();if(S.aSrc!=='internal'&&!AUD.ext){const ok=await openExternal(S.aSrc==='system'?'system':'device');if(!ok)return}
  EXP.on=true;msg('أسجّل الفيديو… خلّ الصفحة مفتوحة',r.dur+1500);const bar=$('#stExpBar');bar.hidden=false;const t0=performance.now();const iv=setInterval(()=>$('i',bar).style.width=Math.min(100,(performance.now()-t0)/(r.dur+1200)*100)+'%',200);
  startCapture(true);await new Promise(res=>setTimeout(res,400));replay(r,async()=>{await new Promise(res=>setTimeout(res,800));const out=await stopCapture();clearInterval(iv);bar.hidden=true;EXP.on=false;
    if(out.video){await IDB.put(r.id+':v',out.video);r.hasVid=true;saveRecs();renderRecs();saveFile(r.name.replace(/[\\/:*?"<>|]/g,'-')+(out.video.type.includes('mp4')?'.mp4':'.webm'),out.video)}else msg('ما قدرنا نسجل فيديو في هالمتصفح')})}

/* ---------- controls ---------- */
const sw=(id,opts,key,cb)=>{const el=$(id);el.innerHTML=opts.map(([v,l])=>`<button data-v="${v}">${l}</button>`).join('');const upd=()=>$$('button',el).forEach(b=>b.classList.toggle('sel',b.dataset.v===String(S[key])));
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.v;S[key]=isNaN(+v)||v===''?v:+v;saveS();upd();cb&&cb()};upd();return upd};
const rng=(id,key,fmt,cb)=>{const el=$(id),o=$(id+'V');el.value=S[key];const f=()=>{if(o)o.textContent=fmt(S[key])};f();el.oninput=()=>{S[key]=+el.value;saveS();f();cb&&cb()}};
const chk=(id,key,cb)=>{const el=$(id);el.checked=!!S[key];el.onchange=()=>{S[key]=el.checked;saveS();cb&&cb()}};
let updTheme;
updTheme=sw('#stThemes',Object.keys(THEMES).map(k=>[k,THN[k]]),'theme',()=>{const t=THEMES[S.theme];S.c1=t.c1;S.c2=t.c2;S.bg=t.bg;S.bgImg=false;saveS();$('#stC1').value=S.c1;$('#stC2').value=S.c2;drawBgBtns();bgCache=null});
const updCM=sw('#stColorMode',[['hands','حسب اليد'],['one','لون واحد'],['grad','تدرّج بين لونين'],['pitch','حسب علو النوتة'],['rainbow','قوس قزح'],['pastel','باستيل'],['octave','كل أوكتاف بلون'],['vel','حسب القوة']],'colorMode',()=>{S.preset='';drawNoteUI()});
$('#stC1').value=S.c1;$('#stC2').value=S.c2;$('#stC1').oninput=e=>{S.c1=e.target.value;saveS()};$('#stC2').oninput=e=>{S.c2=e.target.value;saveS()};
rng('#stSplit','split',v=>nn(v));rng('#stSpeed','speed',v=>Math.round(v/1.7)+'%');rng('#stRound','round',v=>v);
sw('#stRange',[[88,'88'],[76,'76'],[61,'61'],[49,'49'],[37,'37']],'range',geom);
const updNames=sw('#stNames',[['none','بدون'],['letters','C D E'],['sol','دو ري مي']],'names');
chk('#stGlow','glow');chk('#stParts','parts');chk('#stChord','chord');chk('#stGrid','grid');
function drawBgBtns(){$('#stBgs').innerHTML=Object.entries(BGS).map(([k,[l,css]])=>`<button data-bg="${k}" style="background:${k==='custom'?`linear-gradient(${S.bgC},${S.bgC2})`:css}${k==='paper'?';color:#111;text-shadow:none':''}" class="${!S.bgImg&&S.bg===k?'sel':''}">${l}</button>`).join('')}
drawBgBtns();$('#stBgs').onclick=e=>{const b=e.target.closest('[data-bg]');if(!b)return;S.bg=b.dataset.bg;S.bgImg=false;saveS();bgCache=null;drawBgBtns()};
$('#stBgC').value=S.bgC;$('#stBgC2').value=S.bgC2;const cust=()=>{S.bgC=$('#stBgC').value;S.bgC2=$('#stBgC2').value;S.bg='custom';S.bgImg=false;saveS();bgCache=null;drawBgBtns()};$('#stBgC').oninput=cust;$('#stBgC2').oninput=cust;
$('#stBgUp').onclick=()=>$('#stBgFile').click();
async function useBgBlob(f){if(bgVid){bgVid.pause();URL.revokeObjectURL(bgVid.src);bgVid=null}bgImg=null;const u=URL.createObjectURL(f);
  if(f.type.startsWith('video')){const v=document.createElement('video');v.src=u;v.muted=true;v.loop=true;v.playsInline=true;await v.play().catch(()=>{});bgVid=v}else{const im=new Image();im.src=u;await im.decode().catch(()=>{});bgImg=im}bgCache=null}
$('#stBgFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;await useBgBlob(f);S.bgImg=true;saveS();drawBgBtns();if(f.size<60e6)IDB.put('bg',f)};
$('#stBgClr').onclick=()=>{S.bgImg=false;saveS();bgImg=null;if(bgVid){bgVid.pause();bgVid=null}IDB.del('bg');bgCache=null;drawBgBtns()};
rng('#stDim','dim',v=>v+'%',()=>bgCache=null);rng('#stBlur','blur',v=>v+'px',()=>bgCache=null);
if(S.bgImg)IDB.get('bg').then(f=>{if(f)useBgBlob(f);else{S.bgImg=false;saveS()}});
/* sound */
$('#stInst').innerHTML=[['grand','بيانو كونسرت (16 طبقة)'],['upright','بيانو بيت (ياماها)'],['felt','بيانو فِلت (هادي)'],['rhodes','رودز كهربائي'],['harpsi','هاربسيكورد'],['porgan','أورغن كنيسة'],['harp','هارب'],['vibes','فايبرافون'],['celesta','سيليستا'],['strings','وتريات'],['epiano','بيانو كهربائي مركّب'],['organ','أورغ كهربائي'],['piano','بيانو مركّب'],['pad','باد']].map(([v,l])=>`<button data-v="${v}">${l}</button>`).join('');
const updInst=()=>$$('#stInst button').forEach(b=>b.classList.toggle('sel',b.dataset.v===settingsSound.inst));updInst();
$('#stInst').onclick=e=>{const b=e.target.closest('button');if(!b)return;settingsSound.inst=b.dataset.v;if(SMP.KIND[b.dataset.v])SMP.load(b.dataset.v);if(ENG)ENG.inst=settingsSound.inst;store.set('sound',settingsSound);updInst()};
$('#stVol').value=Math.round(settingsSound.vol*100);$('#stVolV').textContent=$('#stVol').value+'%';$('#stVol').oninput=e=>{settingsSound.vol=e.target.value/100;$('#stVolV').textContent=e.target.value+'%';if(ENG)ENG.out.gain.value=settingsSound.vol;store.set('sound',settingsSound)};
$('#stRev').value=Math.round(settingsSound.rev*100);$('#stRevV').textContent=$('#stRev').value+'%';$('#stRev').oninput=e=>{settingsSound.rev=e.target.value/100;$('#stRevV').textContent=e.target.value+'%';if(ENG)ENG.wet.gain.value=settingsSound.rev;store.set('sound',settingsSound)};
$('#stSnd').checked=settingsSound.on;$('#stSnd').onchange=e=>{settingsSound.on=e.target.checked;store.set('sound',settingsSound)};
$('#stThru').checked=MIDI.thru;$('#stThru').onchange=e=>{MIDI.thru=e.target.checked;store.set('midiThru',MIDI.thru)};
$('#stIn').onchange=e=>MIDI.sel=e.target.value;$('#stOut').onchange=e=>{MIDI.panic();MIDI.outSel=e.target.value;store.set('midiOut',MIDI.outSel);if(MIDI.outSel&&settingsSound.on){toast('نصيحة: طفّ صوت الموقع عشان ما يتكرر الصوت مع برنامجك')}};
MIDI.listeners.push(()=>{$('#stIn').innerHTML='<option value="all">كل الأجهزة</option>'+MIDI.inputs.map(i=>`<option value="${esc(i.id)}">${esc(i.name)}</option>`).join('');$('#stIn').value=MIDI.sel;
  $('#stOut').innerHTML='<option value="">بدون</option>'+MIDI.outputs.map(o=>`<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('');$('#stOut').value=MIDI.outputs.some(o=>o.id===MIDI.outSel)?MIDI.outSel:'';
  $('#stMidi').textContent=MIDI.inputs.length?'الميدي متصل ✓':'وصّل الميدي';/* connected: the button in the side menu already shows the device, so the studio bar keeps the room */$('#stMidi').hidden=!!MIDI.inputs.length;if(MIDI.inputs.length&&S.range!==88){S.range=88;saveS();geom();$$('#stRange button').forEach(b=>b.classList.toggle('sel',b.dataset.v==='88'))}});
/* recording settings */
const updASrc=()=>{$('#stDevF').hidden=S.aSrc==='internal'||S.aSrc==='system';$('#stMonF').hidden=S.aSrc==='internal';
  $('#stRecInfo').textContent={internal:'التسجيل بصوت الموقع. ملف WAV يتجهز بعدين بجودة 48kHz/24-bit.',device:'يسجل من جهاز الإدخال اللي تختاره (مثل Sonar – Stream). الملف WAV بجودة 24-bit.',system:'يسجل صوت النظام. المتصفح بيطلب مشاركة الشاشة، اختر الشاشة وفعّل الصوت.',both:'يجمع صوت الموقع والجهاز الخارجي.'}[S.aSrc]};
sw('#stASrc',[['internal','صوت الموقع'],['device','جهاز خارجي'],['system','صوت النظام'],['both','الاثنين']],'aSrc',async()=>{updASrc();if(S.aSrc==='internal'){closeExternal();if(AUD.mix)routeInternal()}else{await openExternal(S.aSrc==='system'?'system':'device');routeInternal()}});updASrc();
function lvlArm(){try{audioGraph();if(AC&&AC.state==='suspended')AC.resume()}catch(e){}if((S.aSrc==='device'||S.aSrc==='both')&&!AUD.ext)openExternal('device').then(()=>routeInternal())}
$('#stLvl').onclick=()=>{if(!AUD.mix||((S.aSrc==='device'||S.aSrc==='both')&&!AUD.ext)){lvlArm();return}const t=document.querySelector('.tabs [data-t="rec"],[data-tab="rec"]');if(t)t.click();const b=$('#stASrc');if(b)b.scrollIntoView({block:'center',behavior:'smooth'})};
addEventListener('hashchange',()=>{if(location.hash==='#studio')setTimeout(lvlArm,300)});addEventListener('pointerdown',()=>{if(location.hash==='#studio'&&!AUD.mix)lvlArm()},{once:true});
$('#stDev').onchange=async e=>{S.dev=e.target.value;saveS();if(S.aSrc==='device'||S.aSrc==='both')await openExternal('device')};
chk('#stMon','mon',()=>{if(AUD.mon)AUD.mon.gain.value=S.mon?1:0});rng('#stLat','lat',v=>v+' ms');
sw('#stAspect',[['auto','حسب الشاشة'],['16:9','16:9 يوتيوب'],['9:16','9:16 ريلز'],['1:1','1:1']],'aspect',layout);
sw('#stRes',[[720,'720p'],[1080,'1080p'],[1440,'1440p'],[2160,'4K']],'res',layout);sw('#stFps',[[30,'30'],[60,'60'],[120,'120']],'fps');chk('#stVid','vid');
/* top bar */
$('#stMidi').onclick=async()=>{const ok=await MIDI.connect();if(!ok)msg(MIDI.state==='unsupported'?'المتصفح هذا ما يدعم الميدي. استخدم Chrome أو Edge.':'المتصفح منع الميدي هنا. نزّل نسخة الكمبيوتر وافتحها بـ Chrome.',6000);else if(!MIDI.inputs.length)msg('ما لقينا بيانو. تأكد من الكيبل وإنه مو محجوز لبرنامج ثاني.',6000);else msg('متصل: '+MIDI.inputs.map(i=>i.name).join('، '))};
$('#stRec').onclick=()=>{eng();REC.on?stopRec():startRec()};
$('#stXL').onclick=e=>{stage.classList.toggle('xl');e.target.textContent=stage.classList.contains('xl')?'تصغير':'تكبير';setTimeout(layout,30)};
$('#stFull').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}catch(e){stage.classList.add('xl');$('#stXL').textContent='تصغير';msg('ملء الشاشة ممنوع هنا، كبّرنا المسرح بدالها')}setTimeout(layout,120)};
document.addEventListener('fullscreenchange',()=>setTimeout(layout,120));
const updHandsBtn=()=>{$('#stHands').classList.toggle('sel',!!S.hands);const ck=$('#stHandsChk');if(ck)ck.checked=!!S.hands};updHandsBtn();$('#stHands').onclick=()=>{S.hands=!S.hands;saveS();updHandsBtn();geom();if(S.hands&&!SONG.notes.length)msg('اعزف واليدين توريك الأصابع، أو اختر أغنية وتشوف الأصابع على كل نوتة')};
$('#stStaff').onclick=e=>{$('#staffBox').classList.toggle('show');e.target.classList.toggle('sel');staffDirty=true};
$('#stPanic').onclick=()=>{[...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'silent'));live.clear();if(ENG)ENG.allOff();MIDI.panic();SONG.playing=false;songAllOff();playTim.forEach(clearTimeout);updSongUI()};
/* song selector */
const FEAT=[['mt-fur-elise-fingered','من أجل إليزه'],['mt-bach-minuet-in-g-major-bwv-anh-114','مينويت صول'],['mt-prelude-i-in-c-major-bwv-846-well-temper','مقدمة باخ في C'],['mt-erik-satie-gymnopedie-no-1','جيمنوبيدي رقم 1'],['lvb-14-1','ضوء القمر، الحركة 1'],['mt-clair-de-lune-debussy','ضوء القمر (ديبوسي)'],['mt-chopin-nocturne-op-9-no-2-e-flat-major','نوكتورن Op. 9 رقم 2'],['mt-wa-mozart-marche-turque-turkish-march-fi','المارش التركي'],['mt-the-entertainer-scott-joplin-1902','The Entertainer'],['lvb-14-3','ضوء القمر، الحركة 3']];
function fillSongSel(){const rec=(store.get('libRecent',[])||[]).slice(0,6);$('#stSong').innerHTML='<option value="">النوتات الطالعة (عزف حر)</option><optgroup label="للبداية"><option value="demo:ode">'+DEMOS.ode.name+'</option><option value="demo:twinkle">'+DEMOS.twinkle.name+'</option></optgroup>'+(rec.length?'<optgroup label="آخر اللي تدربت عليه">'+rec.map(r=>`<option value="lib:${r.id}">${esc(r.n)}</option>`).join('')+'</optgroup>':'')+'<optgroup label="مختارات">'+FEAT.map(([k,n])=>`<option value="lib:${k}">${n}</option>`).join('')+'</optgroup><option value="all">المكتبة كاملة (650 معزوفة)…</option><option value="file">افتح ملف MIDI أو MusicXML…</option>'}
fillSongSel();
$('#stSong').onchange=e=>{const v=e.target.value;if(v==='custom'||v.startsWith('lib@'))return;if(v.startsWith('lib:')){playLib(v.slice(4));return}if(v==='all'){location.hash='#pieces';e.target.value='';return}if(v.startsWith('demo:'))loadDemo(v.slice(5));else if(v==='file'){$('#stMidFile').click();e.target.value=''}else{SONG.notes=[];if(SONG.audio)SONG.audio.pause();SONG.audio=null;SONG.playing=false;songAllOff();$('#songBar').hidden=true;$('#stPlay').disabled=true}};
$('#stImport').onclick=()=>$('#stMidFile').click();
$('#stMidFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(/\.json$/i.test(f.name)){try{const d=JSON.parse(await f.text());if(d.type!=='piano-recording')throw 0;if(!RECS.some(x=>x.id===d.rec.id)){d.rec.hasVid=false;d.rec.hasWav=false;RECS.unshift(d.rec);saveRecs();renderRecs()}toast('انضاف التسجيل ✓')}catch(err){toast('الملف مو نسخة تسجيل')}e.target.value='';return}try{const notes=parseMidi(await f.arrayBuffer());if(!notes.length)throw new Error('ما فيه نوتات');setSong(notes,f.name.replace(/\.midi?$/i,''));location.hash='#studio'}catch(err){msg('ما قدرنا نقرا الملف: '+err.message,5000)}e.target.value=''};
$('#stPlay').onclick=()=>{eng();if(!SONG.notes.length)return;
  if(SONG.playing&&SONG.stopAt==null&&store.get('stopPhrase',false)&&['soft','cut'].includes(stopStyle())){SONG.stopAt=phraseEnd(SONG.time);updSongUI();return}  /* stops at the end of the phrase; a second press stops now */
  if(SONG.playing&&SONG.stopAt==null&&!(store.get('stopPhrase',false)&&['soft','cut'].includes(stopStyle()))&&outPause())return;
  SONG.stopAt=null;if(SONG.time>=SONG.end)songReset(SONG.A??0);SONG.playing=!SONG.playing;if(!SONG.playing)songSoftStop();else{softCancel();if(SONG.glide){SONG.time=SONG.glide.b;SONG.glide=null}if(SONG.ended!=null)outClean();else{SONG.outBack=null;SONG.outBackH=0}if(SONG.time>1.2&&!SONG.wait&&SONG.hand==='both'&&!SONG.audio&&!['soft','cut'].includes(stopStyle()))SONG.inAt=T()}updSongUI()};
/* the end of the phrase: the next bar line, or the next breath (a gap of a third of a second with nothing starting), whichever comes
   first, never more than 6 s away */
/* the same key written twice at the same moment (two voices sharing a note): one note, the longer and the louder, instead of a
   strike that cuts itself off */
function songDedupe(notes){if(!Array.isArray(notes)||notes.length<2)return notes;const s=notes.slice().sort((a,b)=>a.m-b.m||a.t-b.t),out=[];
  for(const n of s){const p=out[out.length-1];if(p&&p.m===n.m&&Math.abs(p.t-n.t)<.005){if((n.d||0)>(p.d||0))p.d=n.d;if((n.v||0)>(p.v||0))p.v=n.v;continue}out.push({...n})}
  return out.length===notes.length?notes:out.sort((a,b)=>a.t-b.t||a.m-b.m)}
function phraseEnd(t){let best=t+6;const M=SONG.meas||[];for(const b of M){if(b>t+.3){best=Math.min(best,b-.02);break}}
  let i=SONG.notes.findIndex(n=>n.t>=t);if(i>=0){let end=Math.max(t,...SONG.notes.filter(n=>n.t<t&&n.t+n.d>t).map(n=>n.t+n.d));
    for(;i<SONG.notes.length&&SONG.notes[i].t<best;i++){const n=SONG.notes[i];if(n.t-end>=.33&&n.t>t+.3){best=Math.min(best,n.t-.02);break}end=Math.max(end,n.t+n.d)}}
  return best}
$('#sgAudio').onclick=()=>{SONG.audioOn=!SONG.audioOn;updSongUI()};
{const v=$('#sgAudVol');v.value=S.origVol??100;v.oninput=()=>{S.origVol=+v.value;saveS();if(SONG.audio)SONG.audio.volume=S.origVol/100;if(!SONG.audioOn&&S.origVol>0){SONG.audioOn=true;updSongUI()}}}
$('#sgWait').onclick=()=>{SONG.wait=!SONG.wait;songReset(SONG.time);updSongUI();msg(SONG.wait?'وضع الانتظار: الأغنية تستنى لين تعزف النوتة الصح':'وضع الانتظار طافي')};
$$('[data-hand]').forEach(b=>b.onclick=()=>{SONG.hand=b.dataset.hand;songReset(SONG.time);updSongUI();showScore()});
/* the speed you set for a song is kept for that song (a file with no tempo written plays at the standard 120, often too fast) */
$('#sgSpeed').oninput=e=>{SONG.rate=e.target.value/100;$('#sgSpeedV').textContent=e.target.value+'%';if(SONG.name&&!SONG.climb){const m=store.get('songRate',{});if(Math.abs(SONG.rate-1)<.005)delete m[SONG.name];else m[SONG.name]=SONG.rate;store.set('songRate',m)}};
function songRateRestore(){const m=store.get('songRate',{}),r=SONG.name&&m[SONG.name];if(!r)return 0;SONG.rate=r;const el=$('#sgSpeed');if(el){el.value=Math.round(SONG.rate*100);$('#sgSpeedV').textContent=Math.round(SONG.rate*100)+'%'}return r}
$('#sgA').onclick=()=>{SONG.A=SONG.time;if(SONG.B!=null&&SONG.B<=SONG.A)SONG.B=null;updSongUI()};$('#sgB').onclick=()=>{if(SONG.A==null||SONG.time>SONG.A){SONG.B=SONG.time;updSongUI()}};
$('#sgLoop').onclick=()=>{if(SONG.A==null||SONG.B==null){msg('حدد A وB أول: شغّل واضغط A عند البداية وB عند النهاية');return}SONG.loop=!SONG.loop;if(SONG.loop)songReset(SONG.A);updSongUI()};
$('#sgPos').oninput=e=>{songReset(e.target.value/1000*SONG.end)};
document.addEventListener('page',e=>{if(e.detail==='studio')setTimeout(layout,20)});
renderRecs();

/* ================= FINGERING + HANDS ================= */
const OFFS=[0,2,4,5,7];
const MAXS={12:6,13:7,14:9,15:12,23:3,24:5,25:7,34:3,35:5,45:3};
const mx=(a,b)=>MAXS[Math.min(a,b)*10+Math.max(a,b)];
const COMBOS={};for(let k=1;k<=5;k++){COMBOS[k]=[];const rec=(st,arr)=>{if(arr.length===k){COMBOS[k].push(arr.slice());return}for(let f=st;f<=5;f++){arr.push(f);rec(f+1,arr);arr.pop()}};rec(1,[])}
function candsFor(ps,hand){const k=Math.min(5,ps.length);return COMBOS[k].map(c=>hand==='R'?c:c.slice().reverse())}
function internalCost(ps,fs){let c=0;for(let i=0;i<ps.length;i++){if(fs[i]===1&&isBlack(ps[i])&&ps.length<4)c+=2;if(fs[i]===5&&isBlack(ps[i]))c+=.4}
  for(let i=1;i<ps.length;i++){const span=ps[i]-ps[i-1],a=fs[i-1],b=fs[i],M=mx(a,b),mn=Math.abs(b-a)*.8;c+=Math.max(0,span-M)*2+Math.max(0,mn-span)*1.2}
  if(ps.length>=2){const used=Math.abs(fs[fs.length-1]-fs[0]),span=ps[ps.length-1]-ps[0];if(span>=7&&used<4)c+=(4-used)*.8}
  /* fingers spread evenly over a chord (C-E-G is 1-3-5, not 1-2-5): a whole tone or two per finger step */
  if(ps.length>=3)for(let i=1;i<ps.length;i++)c+=.15*Math.abs((ps[i]-ps[i-1])/2-Math.abs(fs[i]-fs[i-1]));return c}
const hpOf=(ps,fs,hand)=>{let s=0;ps.forEach((p,i)=>s+=hand==='R'?p-OFFS[fs[i]-1]:p+OFFS[fs[i]-1]);return s/ps.length};
function transCost(A,B,hand,gap){const dh=Math.abs(hpOf(B.ps,B.fs,hand)-hpOf(A.ps,A.fs,hand));if(gap>1.2)return dh*.08;let c=dh*.35;
  if(A.ps.length===1&&B.ps.length===1){const p1=A.ps[0],p2=B.ps[0],f1=A.fs[0],f2=B.fs[0],d=(p2-p1)*(hand==='R'?1:-1);
    if(p1===p2)c+=f1===f2?0:.5;else if(f1===f2)c+=3;
    else if(f2>f1){if(d>0)c+=Math.max(0,d-mx(f1,f2))+Math.max(0,(f2-f1)-d)*.8;else c+=(f1===1&&f2<=4)?1.4+Math.max(0,-d-5)*.5:5}
    else{if(d<0)c+=Math.max(0,-d-mx(f1,f2))+Math.max(0,(f1-f2)+d)*.8;else c+=(f2===1&&f1<=4)?1.4+Math.max(0,d-5)*.5:5}}
  return c}
function assignFingers(notes){
  /* fingers written in the score stay; the ones worked out here are worked out again each time */
  notes.forEach(n=>{if(n.f0===undefined)n.f0=n.f||0;n.f=n.f0||undefined});
  /* a chord one hand can't span, while the other hand has nothing to do: the other hand takes the far notes (as pianists do; the score
     often writes them in the wrong staff). Only the hand animation and the fingering change, not which hand the note belongs to. */
  notes.forEach(n=>{delete n.hp});{const busy={L:[],R:[]};notes.forEach(n=>busy[n.h].push(n.t));busy.L.sort((a,b)=>a-b);busy.R.sort((a,b)=>a-b);
    const free=(h,t)=>{const A=busy[h];let lo=0,hi=A.length;while(lo<hi){const md=(lo+hi)>>1;if(A[md]<t-.25)lo=md+1;else hi=md}return !(lo<A.length&&A[lo]<=t+.25)};
    ['L','R'].forEach(hand=>{const o=hand==='R'?'L':'R',ns=notes.filter(n=>n.h===hand).sort((a,b)=>a.t-b.t);let k0=0;
      for(const n of ns){const at=n.t+.05;while(k0<ns.length&&ns[k0].t+Math.max(ns[k0].d,.3)<n.t-.05)k0++;let lo=n.m,hi=n.m,any=false;
        for(let k=k0;k<ns.length&&ns[k].t<=at;k++){const q=ns[k];if(q===n||q.hp||q.t+q.d<=at)continue;any=true;lo=Math.min(lo,q.m);hi=Math.max(hi,q.m)}
        /* n sits on the far side of what the hand is holding (low side for the right hand, high side for the left) */
        if(any&&hi-lo>16&&(hand==='R'?n.m-lo<=12&&hi-n.m>16:hi-n.m<=12&&n.m-lo>16)&&free(o,n.t))n.hp=o}})}
  ['L','R'].forEach(hand=>{const ns=notes.filter(n=>(n.hp||n.h)===hand).sort((a,b)=>a.t-b.t||a.m-b.m);if(!ns.length)return;
  const groups0=[];ns.forEach(n=>{const g=groups0[groups0.length-1];if(g&&n.t-g.t<.05)g.n.push(n);else groups0.push({t:n.t,n:[n]})});
  /* a chord wider than a hand can stretch (more than a tenth, often a note written for the other hand): it is played rolled, from the bottom
     up, in parts the hand can span, each part fingered on its own (the sound is not changed, only how the hand plays it) */
  const groups=[];groups0.forEach((g,gi)=>{const ps=g.n.map(n=>n.m).sort((a,b)=>a-b);if(ps[ps.length-1]-ps[0]<=16){groups.push(g);return}
    const srt=g.n.slice().sort((a,b)=>hand==='R'?a.m-b.m:b.m-a.m),parts=[];for(const n of srt){const P=parts[parts.length-1];if(P&&Math.abs(n.m-P[0].m)<=12&&P.length<5)P.push(n);else parts.push([n])}
    if(hand==='L')parts.reverse();const nx=groups0[gi+1],room=nx?nx.t-g.t:1;
    /* time to move between parts like a quick arm (about 65 white keys a second), squeezed if the next notes come sooner */
    const gaps=parts.map((P,k)=>k?.03+Math.abs(P[0].m-parts[k-1][0].m)*7/12/65:0),tot=gaps.reduce((a,b)=>a+b,0),sq=tot>room*.6?room*.6/tot:1;let tt=g.t;
    parts.forEach((P,k)=>{tt+=gaps[k]*sq;groups.push({t:tt,n:P,roll:k>0})})});
  fingerGroups(groups,hand);
  HANDS.groups[hand]=groups})}
const HANDS={groups:{L:[],R:[]},pos:{L:null,R:null}};
const keyCx=m=>G.x[m]+G.w[m]/2;
function nearestWhite(p){let m=Math.round(p);if(isBlack(m))m+=(p>=m?1:-1);return Math.max(G.lo,Math.min(G.hi,m))}
function handTargets(hand,ps,fs){const t=[];const hp=hpOf(ps,fs,hand);for(let f=1;f<=5;f++){const i=fs.indexOf(f);if(i>=0)t[f]={m:ps[i],on:true};else{const p=hand==='R'?hp+OFFS[f-1]:hp-OFFS[f-1];t[f]={m:nearestWhite(p),on:false}}}return t}
function currentHand(hand){if(SONG.notes.length){const gs=HANDS.groups[hand];if(!gs||!gs.length)return null;const st=SONG.time;let lo=0,hi=gs.length-1,idx=gs.length;
    while(lo<=hi){const md=(lo+hi)>>1;if(gs[md].t+Math.max(...gs[md].n.map(n=>n.d))>st-.02){idx=md;hi=md-1}else lo=md+1}
    if(idx>=gs.length)idx=gs.length-1;const g=gs[idx];if(g.t-st>3)return null;const sounding=g.t<=st+.03;return {tg:handTargets(hand,g.ps,g.fs),hot:sounding,soon:g.t-st}}
  const held=[...live].filter(([m,n])=>liveHand(m,n)===hand).map(([m])=>m).sort((a,b)=>a-b).slice(0,5);if(!held.length)return null;
  return {tg:handTargets(hand,held,liveFingers(hand,held)),hot:true,soon:0}}
const SKIN={base:'#e9c2a0',mid:'#d9a982',dark:'#b9825d',line:'rgba(120,70,40,.35)',nail:'#f6dccd'};
function fingerPath(c,x0,y0,x1,y1,w0,w1){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;c.beginPath();c.moveTo(x0+nx*w0/2,y0+ny*w0/2);
  c.quadraticCurveTo(x0+dx*.5+nx*w0*.52,y0+dy*.5+ny*w0*.52,x1+nx*w1/2,y1+ny*w1/2);c.arc(x1,y1,w1/2,Math.atan2(ny,nx),Math.atan2(ny,nx)+Math.PI,true);
  c.quadraticCurveTo(x0+dx*.5-nx*w0*.52,y0+dy*.5-ny*w0*.52,x0-nx*w0/2,y0-ny*w0/2);c.closePath()}
function drawFinger(c,k,tip,w,press,active,col,num,sc){const dx=tip.x-k.x,dy=tip.y-k.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy,ny=ux;const w1=w*.82;
  if(S.handStyle==='cartoon'){w*=1.18;c.fillStyle=press?'#e9c39c':'#f2d4b0';fingerPath(c,k.x,k.y,tip.x,tip.y,w,w*.9);c.fill();c.strokeStyle='rgba(150,105,70,.3)';c.lineWidth=1*sc;c.stroke();return}
  const lift=press?0:w*.18;c.save();c.globalAlpha=.28;c.fillStyle='#000';fingerPath(c,k.x+lift*.6,k.y+lift*1.4,tip.x+lift*.6,tip.y+lift*1.4,w,w1);c.fill();c.restore();
  const g=c.createLinearGradient(k.x+nx*w/2,k.y+ny*w/2,k.x-nx*w/2,k.y-ny*w/2);g.addColorStop(0,SKIN.dark);g.addColorStop(.3,press?SKIN.mid:SKIN.base);g.addColorStop(.7,press?SKIN.mid:SKIN.base);g.addColorStop(1,SKIN.dark);
  c.fillStyle=g;fingerPath(c,k.x,k.y,tip.x,tip.y,w,w1);c.fill();c.strokeStyle='rgba(110,60,35,.45)';c.lineWidth=1*sc;c.stroke();
  [.36,.66].forEach(f=>{const px=k.x+dx*f,py=k.y+dy*f,ww2=(w+(w1-w)*f)*.38;c.strokeStyle=SKIN.line;c.lineWidth=1.1*sc;c.beginPath();c.moveTo(px+nx*ww2,py+ny*ww2);c.quadraticCurveTo(px+ux*2*sc,py+uy*2*sc,px-nx*ww2,py-ny*ww2);c.stroke()});
  const nl=w1*.95,nw=w1*.62,ncx=tip.x-ux*nl*.32,ncy=tip.y-uy*nl*.32;c.save();c.translate(ncx,ncy);c.rotate(Math.atan2(uy,ux)+Math.PI/2);c.fillStyle=SKIN.nail;rr(c,-nw/2,-nl/2,nw,nl,nw*.45);c.fill();c.strokeStyle='rgba(160,100,80,.5)';c.lineWidth=.8*sc;c.stroke();
  c.fillStyle='rgba(255,255,255,.7)';rr(c,-nw/2+nw*.12,-nl/2+nl*.06,nw*.76,nl*.16,nw*.2);c.fill();c.restore();
  if(active){c.save();c.strokeStyle=col;c.lineWidth=3*sc;c.shadowColor=col;c.shadowBlur=10*sc;c.beginPath();c.arc(tip.x,tip.y,w1*.62,0,6.283);c.stroke();c.restore()}
  const fs=Math.max(10*sc,w1*.62);c.font=`800 ${fs}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=3*sc;c.strokeStyle='rgba(255,255,255,.9)';const ty=tip.y-uy*w1*1.25,tx2=tip.x-ux*w1*1.25;c.strokeText(num,tx2,ty);c.fillStyle=active?shade(col.startsWith('#')?col:'#3fcf9f',-.35):'#6b4a33';c.fillText(num,tx2,ty)}
function drawHands(c){if(!S.hands)return;if(S.handStyle==='cartoon')return drawToonHands(c,HANDS.dt);if(S.handStyle!=='classic')return drawRealHands(c);const {kbTop,kbH,ww,sc}=G;const yK=kbTop+kbH*.97+G.handH*.06;
  ['L','R'].forEach(hand=>{const st=currentHand(hand);if(!st){HANDS.pos[hand]=null;return}let P=HANDS.pos[hand];const dir=hand==='R'?1:-1;
    const tgt=[];for(let f=1;f<=5;f++){const m=st.tg[f].m;if(m<G.lo||m>G.hi)return;const on=st.tg[f].on;const press=on&&st.hot;tgt[f]={x:keyCx(m),y:isBlack(m)?kbTop+kbH*(press?.4:.33):kbTop+kbH*(press?.66:on?.6:.74),on,press}}
    /* anatomical clamp: keep spread realistic around the centre */
    const cxT=(tgt[2].x+tgt[3].x+tgt[4].x)/3;for(let f=1;f<=5;f++){const lim=ww*(f===1?3.2:f===5?3:2.4);tgt[f].x=Math.max(cxT-lim,Math.min(cxT+lim,tgt[f].x))}
    const k=1-Math.pow(.7,(HANDS.dt||.016)*60);if(!P){P=[];for(let f=1;f<=5;f++)P[f]={x:tgt[f].x,y:tgt[f].y}}for(let f=1;f<=5;f++){P[f].x+=(tgt[f].x-P[f].x)*k;P[f].y+=(tgt[f].y-P[f].y)*k}HANDS.pos[hand]=P;
    const cx=(P[2].x+P[3].x+P[4].x)/3+dir*ww*.25,col=hand==='L'?S.c2:S.c1,fw=Math.max(9*sc,ww*.8);
    const KN={1:{x:cx-dir*ww*2.15,y:yK+G.handH*.62},2:{x:cx-dir*ww*.95,y:yK+G.handH*.04},3:{x:cx-dir*ww*.02,y:yK},4:{x:cx+dir*ww*.88,y:yK+G.handH*.04},5:{x:cx+dir*ww*1.62,y:yK+G.handH*.14}};
    c.save();c.beginPath();c.rect(0,kbTop,CW,CH-kbTop);c.clip();
    /* palm + wrist */
    const pg=c.createRadialGradient(cx,yK+G.handH*.55,ww*.5,cx,yK+G.handH*.6,ww*3.6);pg.addColorStop(0,'#f0cfb1');pg.addColorStop(.7,SKIN.base);pg.addColorStop(1,SKIN.dark);
    const toon=S.handStyle==='cartoon';if(!toon){c.save();c.globalAlpha=.3;c.fillStyle='#000';c.beginPath();c.ellipse(cx+4*sc,yK+G.handH*.62,ww*2.5,G.handH*.62,0,0,6.283);c.fill();c.restore()}
    c.fillStyle=toon?'#f2d4b0':pg;c.beginPath();c.moveTo(KN[5].x+dir*fw*.55,KN[5].y);c.quadraticCurveTo(KN[5].x+dir*fw*.75,yK+G.handH*.6,cx+dir*ww*1.45,CH+4);c.lineTo(cx-dir*ww*1.35,CH+4);
    c.quadraticCurveTo(cx-dir*ww*2.25,yK+G.handH*.75,KN[1].x-dir*fw*.1,KN[1].y-G.handH*.08);c.quadraticCurveTo(KN[2].x-dir*fw*.6,yK-G.handH*.02,KN[2].x,KN[2].y-fw*.35);c.quadraticCurveTo(cx,yK-fw*.45,KN[4].x,KN[4].y-fw*.35);c.quadraticCurveTo(KN[5].x,KN[5].y-fw*.4,KN[5].x+dir*fw*.55,KN[5].y);c.closePath();c.fill();c.strokeStyle=toon?'rgba(150,105,70,.28)':'rgba(110,60,35,.4)';c.lineWidth=1.2*sc;c.stroke();
    /* thumb first (goes under), then fingers 5→2 */
    const order=[1,5,4,3,2];order.forEach(f=>{const w=fw*(f===1?1.12:f===5?.82:f===4?.92:1);drawFinger(c,KN[f],P[f],w,tgt[f].press,tgt[f].on,col,f,sc)});
    if(!toon)[2,3,4,5].forEach(f=>{c.fillStyle='rgba(255,235,215,.35)';c.beginPath();c.ellipse(KN[f].x,KN[f].y+fw*.1,fw*.32,fw*.2,0,0,6.283);c.fill()});
    c.restore();if(!toon){c.fillStyle='rgba(255,255,255,.85)';c.font=`600 ${Math.max(12*sc,ww*.4)}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(hand==='L'?'اليسار':'اليمين',cx,Math.min(CH-10*sc-(G.refH||0),yK+G.handH*.75))}})}

/* ================= KEYBOARD STYLES ================= */
const KBS={sketch:'مرسوم باليد',grand:'جراند لامع',real:'ثري دي واقعي',flat:'مسطح',glass:'زجاجي',neon:'نيون',wood:'خشبي',minimal:'بسيط',ivory:'عاجي كلاسيكي'};
function mixCol(col,base,a){return col.startsWith('#')?hexA(col,a):col}
const KBC={cv:null,key:''};
function kbPressedCol(m,songMode){const n=live.get(m);if(n)return n.col;if(songMode&&SONG.sounding.has(m)&&songLit(m))return colOf(m,.7,SONG.keyH&&SONG.keyH.get(m));return null}
function kbLab(c,m,col,y){const st=S.kbStyle,{x,ww,sc}=G;if(S.names!=='none'||m%12===0){c.fillStyle=col?'#fff':(st==='neon'||st==='glass'?'rgba(255,255,255,.55)':'#8a8990');c.font=`600 ${Math.min(ww*.42,15*sc*1.5)}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='bottom';c.fillText(S.names==='sol'?SOL[m%12]:(N[m%12]+(m%12===0&&S.names==='none'?Math.floor(m/12)-1:'')),x[m]+ww/2,y)}}
function kbCase(c,light){if(S.kbStyle==='warm'&&window.WARM)return WARM.kbCase(c);const {kbTop:T0,kbH:H}=G,st=S.kbStyle;if(st==='sketch'){c.fillStyle='#16161c';c.fillRect(0,T0-H*.035,CW,H*.035);c.fillStyle='#111';c.fillRect(0,T0,CW,H);return}
  if(st==='grand'){const ch=H*.2,g=c.createLinearGradient(0,T0-ch,0,T0);g.addColorStop(0,'#000');g.addColorStop(.55,'#141418');g.addColorStop(.8,'#2a2a31');g.addColorStop(1,'#050507');c.fillStyle=g;c.fillRect(0,T0-ch,CW,ch);
    const hl=c.createLinearGradient(0,T0-ch*.62,0,T0-ch*.5);hl.addColorStop(0,'rgba(255,255,255,0)');hl.addColorStop(.5,'rgba(255,255,255,.16)');hl.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=hl;c.fillRect(0,T0-ch*.62,CW,ch*.12);c.fillStyle='#6d1219';c.fillRect(0,T0-H*.03,CW,H*.03);c.fillStyle='rgba(212,175,55,.55)';c.fillRect(0,T0-H*.034,CW,1.2*G.sc)}
  else if(st==='real'||st==='ivory'||st==='wood'){const g=c.createLinearGradient(0,T0-H*.12,0,T0);if(st==='wood'){g.addColorStop(0,'#6b3f1f');g.addColorStop(1,'#3d220f')}else{g.addColorStop(0,'#1d1d22');g.addColorStop(1,'#050507')}
    c.fillStyle=g;c.fillRect(0,T0-H*.12,CW,H*.12);c.fillStyle=st==='wood'?'#2a160a':'#8a1c22';c.fillRect(0,T0-H*.035,CW,H*.035);
    if(st==='wood'){c.strokeStyle='rgba(255,220,170,.08)';c.lineWidth=1;for(let i=0;i<6;i++){c.beginPath();c.moveTo(0,T0-H*.11+i*H*.016);c.bezierCurveTo(CW*.3,T0-H*.1+i*H*.018,CW*.6,T0-H*.12+i*H*.016,CW,T0-H*.105+i*H*.016);c.stroke()}}}
  c.fillStyle=st==='glass'||st==='neon'||st==='minimal'?'#060608':'#0a0a0c';c.fillRect(0,T0,CW,H+(S.reflect?0:G.handH))}
function kbWhite(c,m,col,need,light){if(S.kbStyle==='sketch')return skWhite(c,m,col,need);if(S.kbStyle==='warm'&&window.WARM)return WARM.white(c,m,col,need);const {kbTop:T0,kbH:H,x,ww,sc}=G,st0=S.kbStyle,st=st0==='grand'?'real':st0,X=x[m]+.5,W=ww-1;
  if(st==='real'||st==='ivory'||st==='wood'){const dip=col?H*.018:0,lip=col?H*.02:H*.045,top=T0+dip,body=H-lip-dip;c.fillStyle='#0a0a0c';c.fillRect(X-.5,T0,ww,H);
    const g=c.createLinearGradient(0,top,0,top+body);if(col){g.addColorStop(0,shade(col.startsWith('#')?col:'#3fcf9f',.55));g.addColorStop(1,col)}else if(st==='real'){g.addColorStop(0,'#f4f2ea');g.addColorStop(.85,'#ffffff');g.addColorStop(1,'#ecebe4')}else{g.addColorStop(0,'#efe5cc');g.addColorStop(1,'#fbf4e2')}
    c.fillStyle=g;rr(c,X,top,W,body,2*sc);c.fill();
    const fc=col?(col.startsWith('#')?col:'#3fcf9f'):null;c.fillStyle=col?shade(fc,-.45):'#b9b6ab';rr(c,X,top+body-2*sc,W,lip+2*sc,3*sc);c.fill();
    c.fillStyle='rgba(0,0,0,.14)';c.fillRect(X+W-1,top,1,body);
    if(col){const gl=c.createLinearGradient(0,top,0,top+body);gl.addColorStop(0,'rgba(255,255,255,0)');gl.addColorStop(1,'rgba(255,255,255,.35)');c.fillStyle=gl;rr(c,X+W*.15,top+body*.55,W*.7,body*.4,3*sc);c.fill()}
    if(need){c.fillStyle='rgba(255,215,80,.55)';rr(c,X,top,W,body,2*sc);c.fill()}kbLab(c,m,col,top+body-5*sc)}
  else if(st==='flat'){c.fillStyle='#0a0a0c';c.fillRect(X-.5,T0,ww,H);c.fillStyle=col||'#f7f6f1';rr(c,X,T0+2,W-1,H-3,4*sc);c.fill();if(need){c.fillStyle='rgba(255,215,80,.55)';rr(c,X,T0+2,W-1,H-3,4*sc);c.fill()}kbLab(c,m,col,T0+H-6*sc)}
  else if(st==='glass'){c.fillStyle='#060608';c.fillRect(X-.5,T0,ww,H);c.fillStyle=col?hexA(col.startsWith('#')?col:'#3fcf9f',.78):'rgba(255,255,255,.14)';rr(c,X+1,T0+2,W-2,H-4,6*sc);c.fill();c.strokeStyle=col?'#fff':'rgba(255,255,255,.35)';c.lineWidth=1;c.stroke();
    c.fillStyle='rgba(255,255,255,.16)';rr(c,X+2,T0+3,W-4,H*.35,5*sc);c.fill();if(need){c.strokeStyle='#ffd750';c.lineWidth=3*sc;rr(c,X+1,T0+2,W-2,H-4,6*sc);c.stroke()}kbLab(c,m,col,T0+H-6*sc)}
  else if(st==='neon'){c.fillStyle='#060608';c.fillRect(X-.5,T0,ww,H);const k=col||S.c1;c.fillStyle=col?hexA(col.startsWith('#')?col:'#3fcf9f',.85):'#07070b';rr(c,X+1,T0+2,W-2,H-4,4*sc);c.fill();
    c.save();c.shadowColor=k;c.shadowBlur=(col?22:10)*sc;c.strokeStyle=col?'#fff':hexA(k.startsWith('#')?k:'#3fcf9f',.9);c.lineWidth=1.6*sc;c.stroke();c.restore();if(need){c.strokeStyle='#ffd750';c.lineWidth=3*sc;c.stroke()}kbLab(c,m,col,T0+H-6*sc)}
  else{c.fillStyle='#060608';c.fillRect(X-.5,T0,ww,H);c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;rr(c,X+1,T0+2,W-2,H-4,3*sc);if(col){c.fillStyle=col;c.fill()}c.stroke();if(need){c.fillStyle='rgba(255,215,80,.4)';c.fill()}kbLab(c,m,col,T0+H-6*sc)}}
function kbBlack(c,m,col,need){if(S.kbStyle==='sketch')return skBlack(c,m,col,need);if(S.kbStyle==='warm'&&window.WARM)return WARM.black(c,m,col,need);const {kbTop:T0,kbH:H,x,w,sc}=G,st0=S.kbStyle,st=st0==='grand'?'real':st0,X=x[m],W=w[m],BH=H*.63;
  if(st==='real'||st==='ivory'||st==='wood'){const sh=H*.045,sg=c.createLinearGradient(0,T0+BH-2*sc,0,T0+BH+sh);sg.addColorStop(0,'rgba(0,0,0,.32)');sg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=sg;rr(c,X-W*.04,T0+BH-2*sc,W*1.12,sh+2*sc,W*.3);c.fill();
    const dip=col?H*.012:0,h=BH-dip,base=col?shade(col.startsWith('#')?col:'#3fcf9f',-.25):null;const g=c.createLinearGradient(X,0,X+W,0);
    if(col){g.addColorStop(0,shade(base,-.3));g.addColorStop(.5,base);g.addColorStop(1,shade(base,-.35))}else{g.addColorStop(0,'#0b0b0d');g.addColorStop(.5,'#26262b');g.addColorStop(1,'#0b0b0d')}
    c.fillStyle=g;rr(c,X,T0,W,h,2.5*sc);c.fill();const tg=c.createLinearGradient(0,T0,0,T0+h);tg.addColorStop(0,col?'rgba(255,255,255,.08)':'rgba(255,255,255,.03)');tg.addColorStop(.9,col?'rgba(255,255,255,.3)':'rgba(255,255,255,.17)');tg.addColorStop(1,'rgba(255,255,255,.05)');c.fillStyle=tg;rr(c,X+W*.13,T0+1,W*.74,h-(col?H*.035:H*.06),2*sc);c.fill();
    c.fillStyle='rgba(255,255,255,.22)';c.fillRect(X+W*.3,T0+h*.08,Math.max(1,W*.08),h*.62);
    if(need){c.fillStyle='rgba(255,215,80,.8)';rr(c,X,T0,W,h,2.5*sc);c.fill()}}
  else if(st==='flat'){c.fillStyle=col?shade(col.startsWith('#')?col:'#3fcf9f',-.15):'#18181c';rr(c,X,T0,W,BH,3*sc);c.fill();if(!col){c.fillStyle='rgba(255,255,255,.1)';c.fillRect(X+W*.15,T0+2,W*.7,BH*.8)}if(need){c.fillStyle='rgba(255,215,80,.8)';rr(c,X,T0,W,BH,3*sc);c.fill()}}
  else if(st==='glass'){c.fillStyle=col?hexA(col.startsWith('#')?col:'#3fcf9f',.92):'#0c0c16';rr(c,X,T0+1,W,BH,4*sc);c.fill();c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=1;c.stroke();if(need){c.strokeStyle='#ffd750';c.lineWidth=3*sc;c.stroke()}}
  else if(st==='neon'){const k=col||S.c2;c.fillStyle=col?hexA(col.startsWith('#')?col:'#3fcf9f',.9):'#000';rr(c,X,T0+1,W,BH,3*sc);c.fill();c.strokeStyle=hexA(k.startsWith('#')?k:'#3fcf9f',.3);c.lineWidth=5*sc;c.stroke();c.strokeStyle=col?'#fff':hexA(k.startsWith('#')?k:'#3fcf9f',.85);c.lineWidth=1.4*sc;c.stroke();if(need){c.strokeStyle='#ffd750';c.lineWidth=3*sc;c.stroke()}}
  else{c.fillStyle=col||'rgba(255,255,255,.55)';rr(c,X+W*.2,T0+2,W*.6,BH,2*sc);c.fill();if(need){c.fillStyle='#ffd750';c.fill()}}}
function kbTopShade(c){const st=S.kbStyle;if(st==='warm'&&window.WARM)return WARM.topShade(c);if(st==='real'||st==='ivory'||st==='wood'||st==='grand'){const {kbTop:T0,kbH:H}=G;const sh=c.createLinearGradient(0,T0,0,T0+H*.06);sh.addColorStop(0,'rgba(0,0,0,.45)');sh.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=sh;c.fillRect(0,T0,CW,H*.06)}}
function kbBase(){const key=[S.kbStyle,CW,CH,G.kbTop,G.kbH,G.handH,G.lo,G.hi,G.ww,G.camL,S.names,S.c1,S.c2].join('|');if(KBC.key===key&&KBC.cv)return KBC.cv;
  const cv2=KBC.cv||document.createElement('canvas');cv2.width=CW;cv2.height=CH;const c=cv2.getContext('2d');c.clearRect(0,0,CW,CH);kbCase(c);
  for(let m=G.lo;m<=G.hi;m++)if(!isBlack(m))kbWhite(c,m,null,false);for(let m=G.lo;m<=G.hi;m++)if(isBlack(m))kbBlack(c,m,null,false);kbTopShade(c);KBC.cv=cv2;KBC.key=key;return cv2}
/* with the real hands shown: a key whose finger has gone on to another place comes up and keeps only a faint colour while its sound is still held
   (that is what the pedal does at a piano) */
const KBH=.24;
function kbHold(m,songMode){const l=live.get(m);if(!songMode||(l&&l.src!=='play')||SONG.need.has(m)||!S.hands||S.handStyle!=='real'||!SONG.sounding.has(m))return 1;const q=h3Holds(SONG.keyH&&SONG.keyH.get(m)||'R',m,SONG.time);return q>=1?1:KBH+(1-KBH)*q}
function kbKey(draw,c,m,songMode){const col=kbPressedCol(m,songMode),need=songMode&&SONG.need.has(m),q=col?kbHold(m,songMode):1;if(q<1){draw(c,m,null,need);c.save();c.globalAlpha*=q;draw(c,m,col,false);c.restore()}else draw(c,m,col,need)}
function drawKeyboard(c,songMode,light,full){const top=G.kbTop-G.kbH*(S.kbStyle==='grand'?.2:.12);if(full){kbCase(c);for(let m=G.lo;m<=G.hi;m++)if(!isBlack(m))kbWhite(c,m,kbPressedCol(m,songMode),songMode&&SONG.need.has(m));for(let m=G.lo;m<=G.hi;m++)if(isBlack(m))kbBlack(c,m,kbPressedCol(m,songMode),songMode&&SONG.need.has(m));kbTopShade(c);return}
  const base=kbBase();c.drawImage(base,0,top,CW,CH-top,0,top,CW,CH-top);
  const act=new Set();live.forEach((v,m)=>act.add(m));if(songMode){SONG.sounding.forEach((v,m)=>{if(songLit(m))act.add(m)});SONG.need.forEach((v,m)=>act.add(m))}if(!act.size)return;
  const blacks=new Set();act.forEach(m=>{if(m<G.lo||m>G.hi)return;if(isBlack(m))blacks.add(m);else{kbKey(kbWhite,c,m,songMode);[m-1,m+1].forEach(b=>{if(b>=G.lo&&b<=G.hi&&isBlack(b))blacks.add(b)})}});
  blacks.forEach(m=>kbKey(kbBlack,c,m,songMode));if(act.size&&[...act].some(m=>!isBlack(m)))kbTopShade(c)}
/* tabs + style picker */
$$('.tabs [data-tab]').forEach(b=>b.onclick=()=>{$$('.tabs [data-tab]').forEach(x=>{x.classList.toggle('sel',x===b);x.setAttribute('aria-selected',x===b)});$$('.tabp').forEach(p=>p.hidden=p.dataset.p!==b.dataset.tab)});
function kbPreview(cv,style){cv.width=300;cv.height=150;const c=cv.getContext('2d');const sv={G,CW,CH,st:S.kbStyle,nm:S.names,hs:S.hands};
  try{CW=cv.width;CH=cv.height;S.kbStyle=style;S.names='none';const lo=48,hi=71;let wi=0;const ww=CW/14,x={},w={};for(let m=lo;m<=hi;m++){if(isBlack(m)){x[m]=wi*ww-ww*.3;w[m]=ww*.6}else{x[m]=wi*ww;w[m]=ww;wi++}}
    G={lo,hi,ww,bw:ww*.6,kbH:CH*.82,kbTop:CH*.18,handH:0,x,w,sc:.25};c.fillStyle='#111';c.fillRect(0,0,CW,CH);live.set(64,{m:64,col:S.c1,t0:0,vel:.8});live.set(68,{m:68,col:S.c1,t0:0,vel:.8});drawKeyboard(c,false,false,true)}
  finally{live.delete(64);live.delete(68);G=sv.G;CW=sv.CW;CH=sv.CH;S.kbStyle=sv.st;S.names=sv.nm}}
function drawKbStyles(){$('#stKbStyle').innerHTML=Object.entries(KBS).map(([k,l])=>`<button data-kbs="${k}" class="${S.kbStyle===k?'sel':''}" aria-label="${l}"><canvas></canvas><span>${l}</span></button>`).join('');$$('#stKbStyle button').forEach(b=>kbPreview($('canvas',b),b.dataset.kbs));geom()}
$('#stKbStyle').onclick=e=>{const b=e.target.closest('[data-kbs]');if(!b)return;S.kbStyle=b.dataset.kbs;saveS();$$('#stKbStyle button').forEach(x=>x.classList.toggle('sel',x===b))};
document.addEventListener('page',e=>{if(e.detail==='studio'&&!$('#stKbStyle canvas'))setTimeout(drawKbStyles,60)});
rng('#stKbSize','kbSize',v=>v+'%',()=>geom());
$('#stHandsChk').checked=!!S.hands;$('#stHandsChk').onchange=e=>{S.hands=e.target.checked;saveS();updHandsBtn();geom()};

/* ================= CLOUD (assets) ================= */
let ASSETS=null;(async()=>{try{if(window.claude&&claude.use)ASSETS=await claude.use('assets')}catch(e){ASSETS=null}cloudInit()})();
function cloudInit(){if(!ASSETS){$('#cloudNote').innerHTML='السحابة تشتغل لما تفتح الموقع من رابط Claude. من هنا: صدّر الملف (فيديو أو نسخة احتياطية)، وافتح رابط الموقع وارفعه من تبويب تسجيلاتي، أو انقله بالطرق اللي تحت.';$('#cloudUp').hidden=true;$('#cloudRefresh').hidden=true;
    $('#cloudList').innerHTML='<p class="note">طرق سريعة للجوال: تيليجرام (الرسائل المحفوظة كملف بنفس الجودة)، أو Google Drive، أو Quick Share / Phone Link في ويندوز للأندرويد.</p>';return}cloudList()}
const CLOUDN=store.get('cloudNames',{});
async function cloudList(){if(!ASSETS)return;try{const r=await ASSETS.list();const items=(r.assets||[]).slice().reverse();const mb=b=>(b/1048576).toFixed(1)+'MB';
    $('#cloudUse').textContent=r.usage&&r.usage.bytes!=null?'المستخدم: '+mb(r.usage.bytes):'';
    $('#cloudList').innerHTML=items.length?items.map(a=>{const nm=CLOUDN[a.id]||a.name||a.id;const isJson=(a.contentType||'').includes('json');const isVid=(a.contentType||'').startsWith('video');
      return `<div class="r" data-aid="${esc(a.id)}"><b>${esc(nm)}</b><span class="note">${esc(a.contentType||'')} · ${mb(a.sizeBytes||0)}</span><div class="row">${isVid?`<a href="/_blob/${encodeURIComponent(a.id)}" target="_blank" rel="noopener" class="kbd" style="padding:6px 10px">افتح</a>`:''}<button data-ca="dl">نزّل</button>${isJson?'<button data-ca="imp">أضفه لتسجيلاتي</button>':''}<button data-ca="del">حذف</button></div></div>`}).join(''):'<p class="note">ما فيه ملفات للحين.</p>'}
  catch(e){$('#cloudList').innerHTML='<p class="note">ما قدرنا نجيب الملفات الحين.</p>'}}
async function cloudPut(blob,name){if(!ASSETS){toast('السحابة تشتغل من رابط الموقع بس');return false}if(blob.size>20*1048576){toast('الملف أكبر من 20MB. سجّل بدقة أقل أو استخدم تيليجرام');return false}
  try{toast('أرفع '+name+'…');const r=await ASSETS.upload(blob);CLOUDN[r.id]=name;store.set('cloudNames',CLOUDN);toast('انرفع ✓ افتح الموقع من جوالك');cloudList();return true}catch(e){toast('ما انرفع: '+(e&&e.message||'نوع الملف مو مدعوم'));return false}}
async function cloudUploadRec(r,base){const json=new Blob([JSON.stringify({type:'piano-recording',v:1,rec:r})],{type:'application/json'});await cloudPut(json,base+' (تسجيل)');
  if(r.hasVid){const v=await IDB.get(r.id+':v');if(v)await cloudPut(v,base+' (فيديو)')}}
$('#cloudUp').onclick=()=>$('#cloudFile').click();$('#cloudRefresh').onclick=cloudList;
$('#cloudFile').onchange=async e=>{for(const f of e.target.files)await cloudPut(f,f.name);e.target.value=''};
$('#cloudList').addEventListener('click',async e=>{const b=e.target.closest('[data-ca]');if(!b)return;const id=b.closest('[data-aid]').dataset.aid,nm=CLOUDN[id]||id;
  if(b.dataset.ca==='del'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='متأكد؟';return}try{await ASSETS.delete(id);delete CLOUDN[id];store.set('cloudNames',CLOUDN)}catch(err){toast('ما انحذف')}cloudList();return}
  try{const r=await fetch('/_blob/'+encodeURIComponent(id));const blob=await r.blob();
    if(b.dataset.ca==='dl'){const ext=blob.type.includes('mp4')?'.mp4':blob.type.includes('webm')?'.webm':blob.type.includes('json')?'.json':'';saveFile(nm.replace(/[\\/:*?"<>|]/g,'-')+(nm.includes('.')?'':ext),blob)}
    else{const d=JSON.parse(await blob.text());if(d.type!=='piano-recording')throw 0;const rec=d.rec;if(!RECS.some(x=>x.id===rec.id)){rec.hasVid=false;rec.hasWav=false;RECS.unshift(rec);saveRecs();renderRecs()}toast('انضاف لتسجيلاتي ✓ تقدر تطلعه WAV أو فيديو')}}catch(err){toast('ما قدرنا نفتح الملف')}});
/* import backup json via the MIDI import button too */

/* live sound design */
const TN=settingsSound.tone;const tnRng=(id,key)=>{const el=$(id),o=$(id+'V');el.value=Math.round(TN[key]*100);o.textContent=el.value+'%';el.oninput=()=>{TN[key]=el.value/100;o.textContent=el.value+'%';store.set('sound',settingsSound);if(ENG)ENG.tone=TN}};
tnRng('#tnBright','bright');tnRng('#tnHard','hard');tnRng('#tnRel','rel');
TN.width??=1;TN.res??=1;TN.flip??=false;tnRng('#tnWidth','width');tnRng('#tnRes','res');
$('#tnWidth').addEventListener('input',()=>{if(ENG)ENG.setStereo()});$('#tnFlip').checked=!!TN.flip;$('#tnFlip').onchange=e=>{TN.flip=e.target.checked;store.set('sound',settingsSound);if(ENG)ENG.setStereo()};
/* studio sound pack */
(()=>{const mb=n=>(n/1048576).toFixed(0);const ui=()=>{const done=HQ.ready,busy=HQ.busy,pct=HQ.total?Math.round(HQ.got/HQ.total*100):0;
    $('#hqTag').textContent=done?'شغّال ✓':busy?pct+'%':HQ.got?'ناقص':'';$('#hqTag').classList.toggle('ok',done);
    $('#hqBar').hidden=!busy&&!(HQ.got&&!done);$('#hqBar i').style.width=pct+'%';
    $('#hqGo').hidden=done;$('#hqGo').textContent=HQ.got&&!done?'كمّل التحميل':'نزّل صوت الاستوديو';$('#hqGo').disabled=busy;$('#hqStop').hidden=!busy;$('#hqDel').hidden=!(done||HQ.got)||busy;
    $('#hqState').textContent=busy?`${HQ.got} من ${HQ.total} ملف · ${mb(HQ.bytes)} ميقا نزلت`:done?'البيانو يعزف الحين بالملفات الأصلية بدون ضغط':HQ.err||(HQ.got?`${HQ.got} من ${HQ.total} ملف موجودة`:'')};
  HQ.listeners.push(ui);HQ.check().catch(()=>{});ui();
  $('#hqGo').onclick=()=>{HQ.download().then(()=>{if(HQ.ready)toast('صوت الاستوديو جاهز ✓')})};$('#hqStop').onclick=()=>HQ.stop();
  $('#hqDel').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='متأكد؟';setTimeout(()=>{delete b.dataset.sure;b.textContent='احذفه'},3000);return}HQ.remove()};
  $('#hqMem').value=String(settingsSound.mem||2);$('#hqMem').onchange=e=>{settingsSound.mem=+e.target.value;store.set('sound',settingsSound);SG.reset()}})();
/* external sound in one press */
(()=>{let waiting=false;const name=()=>{const o=EXT.out();return o?o.name:''};
  const ui=()=>{const live=EXT.on&&!!EXT.out();$('#extTag').textContent=live?'متصل ✓':EXT.on?'ينتظر Kontakt':'';$('#extTag').classList.toggle('ok',live);$('#extOff').hidden=!EXT.on;$('#extTest').hidden=!live;
    $('#extState').textContent=live?'الصوت يطلع من '+name():waiting?'أدوّر على loopMIDI… سوّ الخطوات تحت وأنا ألقطه لحالي':EXT.on?'المنفذ مقفل. شغّل loopMIDI و Kontakt وأرجع ألقطه':'';$('#extSteps').hidden=!(waiting||(EXT.on&&!live))};
  const test=()=>{eng();[[48,.62],[55,.6],[60,.66],[64,.7],[67,.72]].forEach(([m,v],i)=>tone(m,i*.09,2.4,v))};
  const tryPick=()=>{const o=EXT.pick();if(!o)return false;if(MIDI.outSel===o.id){MIDI.outSel='';store.set('midiOut','')}if(!settingsSound.on){settingsSound.on=true;store.set('sound',settingsSound);const c=$('#stSnd');if(c)c.checked=true}
    const was=EXT.on&&EXT.port===o.id;EXT.set(true,o.id);waiting=false;ui();if(!was){toast('وصلنا بـ '+o.name+' ✓ لو سمعت الكورد من نوار يعني كل شي تمام');setTimeout(test,250)}return true};
  MIDI.listeners.push(()=>{if(waiting)tryPick();ui()});EXT.listeners.push(ui);
  $('#extGo').onclick=async()=>{if(!MIDI.access){$('#extState').textContent='أفتح الميدي…';const ok=await MIDI.connect();if(!ok){$('#extState').textContent='المتصفح ما سمح بالميدي';return}}waiting=true;if(!tryPick())ui()};
  $('#extTest').onclick=test;$('#extOff').onclick=()=>{waiting=false;EXT.set(false);ui();toast('رجع صوت البرنامج')};
  if(EXT.on&&!MIDI.access)MIDI.connect().then(()=>{if(!EXT.out())tryPick();ui()});ui()})();
let rackBusy=null;const liveRackStruct=()=>{store.set('sound',settingsSound);if(ENG){clearTimeout(rackBusy);rackBusy=setTimeout(()=>ENG.setRack(settingsSound.rack),60)}};
rackUI($('#liveRack'),()=>settingsSound.rack,liveRackStruct,u=>{store.set('sound',settingsSound);if(ENG&&ENG.rack)ENG.rack.set(u.id,u.p)});
$('#fxTest').onclick=()=>{eng();const seq=[[48,60,64,67],[43,59,62,67],[45,60,64,69],[41,60,65,69]];seq.forEach((ch,i)=>setTimeout(()=>{ch.forEach(m=>tone(m,0,1.1,.7));tone([76,74,72,72][i],.35,.6,.8)},i*900))};

/* recording mode */
$('#stTitle').value=S.title;$('#stTitle').oninput=e=>{S.title=e.target.value;saveS()};chk('#stTitleOn','titleOn');chk('#stFpsShow','fpsShow');
sw('#stQ',[['auto','عادي'],['high','عالي'],['max','أقصى (سوبر سامبلنق)']],'q',layout);
sw('#stMbps',[[0,'تلقائي'],[16,'16'],[32,'32'],[50,'50'],[80,'80 Mbps']],'mbps');
function recModeOn(){stage.classList.add('recmode');$('#recHud').hidden=false;try{stage.requestFullscreen&&stage.requestFullscreen().catch(()=>{})}catch(e){}setTimeout(layout,150);hudSync()}
function recModeOff(){if(REC.on)stopRec();stage.classList.remove('recmode');$('#recHud').hidden=true;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});setTimeout(layout,150)}
function hudSync(){$('#hudGo').hidden=REC.on||!!REC.cd;$('#hudStop').hidden=!REC.on}
$('#stRecMode').onclick=recModeOn;$('#hudExit').onclick=recModeOff;
$('#hudGo').onclick=()=>{eng();REC.cd=performance.now()+3000;hudSync();setTimeout(async()=>{REC.cd=0;await startRec();hudSync()},3000)};
$('#hudStop').onclick=async()=>{await stopRec();hudSync()};
setInterval(()=>{if(REC.on)$('#hudT').textContent=$('#stRecT').textContent},250);
addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('recmode'))recModeOff()});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&stage.classList.contains('recmode')&&!REC.on){}});

/* practice by bars, and speed that climbs when a loop goes clean */
function measAt(t){const M=SONG.meas||[];let i=0;while(i+1<M.length&&M[i+1]<=t+1e-4)i++;return i}
function updMeasUI(){const has=(SONG.meas||[]).length>1;$('#sgMeas').hidden=!has;if(has){$('#sgM1').max=$('#sgM2').max=SONG.meas.length;if(+$('#sgM2').value>SONG.meas.length)$('#sgM2').value=Math.min(4,SONG.meas.length)}}
function setMeasLoop(){const M=SONG.meas||[];if(M.length<2)return;let a=Math.max(1,Math.min(M.length,+$('#sgM1').value||1)),b=Math.max(a,Math.min(M.length,+$('#sgM2').value||a));$('#sgM1').value=a;$('#sgM2').value=b;
  SONG.A=Math.max(0,M[a-1]-.6);SONG.B=b<M.length?M[b]:SONG.end+.1;SONG.loop=true;SONG.lp=null;songReset(SONG.A);SONG.playing=true;updSongUI();msg(`تكرار المازورات ${a} إلى ${b}`+(SONG.climb?` · السرعة تزيد لما تخلّصها نظيفة`:''))}
function loopPass(){const c={h:SONG.hits,m:SONG.miss,w:SONG.wrong},p=SONG.lp||{h:0,m:0,w:0};SONG.lp=c;const h=c.h-p.h,bad=(c.m-p.m)+(c.w-p.w),tot=h+bad;if(!tot)return;const acc=h/tot;
  SONG.passes=(SONG.passes||0)+1;
  if(SONG.climb&&acc>=.9&&SONG.rate<1){SONG.rate=Math.min(1,Math.round((SONG.rate+.05)*100)/100);$('#sgSpeed').value=Math.round(SONG.rate*100);$('#sgSpeedV').textContent=Math.round(SONG.rate*100)+'%';msg(`نظيفة ${Math.round(acc*100)}% · رفعت السرعة إلى ${Math.round(SONG.rate*100)}%`)}
  else if(SONG.climb&&acc<.7&&SONG.rate>.4){SONG.rate=Math.max(.4,Math.round((SONG.rate-.05)*100)/100);$('#sgSpeed').value=Math.round(SONG.rate*100);$('#sgSpeedV').textContent=Math.round(SONG.rate*100)+'%';msg(`الدقة ${Math.round(acc*100)}% · نزّلت السرعة شوي`)}
  else msg(`الدقة في هالمرة ${Math.round(acc*100)}%`)}
$('#sgMGo').onclick=setMeasLoop;
$('#sgClimb').onclick=()=>{SONG.climb=!SONG.climb;$('#sgClimb').classList.toggle('sel',SONG.climb);if(SONG.climb&&SONG.rate>.7){SONG.rate=.6;$('#sgSpeed').value=60;$('#sgSpeedV').textContent='60%'}msg(SONG.climb?'السرعة تبدأ 60% وتزيد 5% كل ما تخلّص التكرار بدقة 90% أو أكثر':'السرعة ثابتة')};

/* MusicXML (.musicxml / .xml / .mxl) import: practise any score you own with the same tools */
async function unzipFirstScore(buf){const u=new Uint8Array(buf),dv=new DataView(buf);let e=u.length-22;while(e>0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<=0)throw new Error('ملف mxl تالف');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files=[];
  for(let i=0;i<n;i++){const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));files.push({name,meth,csz,off});p+=46+nl+xl+cl}
  const read=async f=>{const lnl=dv.getUint16(f.off+26,true),lxl=dv.getUint16(f.off+28,true),st=f.off+30+lnl+lxl,data=u.subarray(st,st+f.csz);if(f.meth===0)return new TextDecoder().decode(data);
    const ds=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return await new Response(ds).text()};
  let target=null;const cont=files.find(f=>f.name==='META-INF/container.xml');if(cont){const m=(await read(cont)).match(/full-path="([^"]+)"/);if(m)target=files.find(f=>f.name===m[1])}
  target=target||files.find(f=>/\.(musicxml|xml)$/i.test(f.name)&&!f.name.startsWith('META-INF'));if(!target)throw new Error('ما لقيت نوتة داخل الملف');return read(target)}
/* the MusicXML reader lives in mxl.js */
{const inp=$('#stMidFile');inp.accept='.mid,.midi,audio/midi,.json,.mxl,.musicxml,.xml';const prev=inp.onchange;
 inp.onchange=async e=>{const f=e.target.files[0];if(!f||!/\.(mxl|musicxml|xml)$/i.test(f.name))return prev.call(inp,e);
   try{const txt=/\.mxl$/i.test(f.name)?await unzipFirstScore(await f.arrayBuffer()):await f.text();const r=parseMusicXML(txt);SONG._meas=r.meas;SONG._ped=r.notes.ped||[];SONG._measMap=r.measMap;setSong(r.notes,r.name||f.name.replace(/\.(mxl|musicxml|xml)$/i,''));location.hash='#studio';msg(`انفتحت النوتة · ${r.notes.length} نوتة · ${r.meas.length} مازورة`,4000)}catch(err){msg('ما قدرت أقرا النوتة: '+err.message,5000)}e.target.value=''}}

/* ---------- falling-note styles ---------- */
function noteShape(c,st,bx,y,bw,h,col,o){if(!col||col[0]!=='#')col=S.c1;if(window.NSHAPES&&NSHAPES[st]){c.globalAlpha=o.a??1;try{NSHAPES[st](c,bx,y,bw,h,col,o)}finally{c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0}return}const r=Math.min(o.r,bw/2),k=o.sc,G0=o.glow,A=o.a??1,lt=o.light;
  const glow=(blur,alpha,grow)=>{if(G0<=0)return;c.globalAlpha=alpha*G0*A;c.fillStyle=col;const g=grow*k;rr(c,bx-g,y-g,bw+2*g,h+2*g,r+g);c.fill();c.globalAlpha=1};
  c.globalAlpha=A;
  switch(st){
  /* classic falling-notes look: flat colour, darker on black keys, thin dark outline */
  case 'synth':{const f=o.blk?shade(col,-.42):col;c.fillStyle=f;rr(c,bx,y,bw,h,r);c.fill();c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=1*k;c.stroke();c.fillStyle='rgba(255,255,255,.16)';rr(c,bx+1.5*k,y+1.5*k,Math.max(0,bw-3*k),Math.min(h-3*k,5*k),Math.max(0,r-1.5*k));if(h>4*k)c.fill();break}
  case 'glass':{glow(0,.35,4);glow(0,.18,9);const g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,hexA(col,.55));g.addColorStop(.5,hexA(col,.22));g.addColorStop(1,hexA(col,.5));c.globalAlpha=A;c.fillStyle=g;rr(c,bx,y,bw,h,r);c.fill();
    c.strokeStyle=hexA(shade(col,.45),.95);c.lineWidth=1.4*k;c.stroke();c.fillStyle='rgba(255,255,255,.38)';rr(c,bx+bw*.16,y+2*k,bw*.18,Math.max(0,h-4*k),bw*.09);c.fill();break}
  case 'neon':{c.save();c.shadowColor=col;c.shadowBlur=(8+22*G0)*k;c.strokeStyle=col;c.lineWidth=2.4*k;rr(c,bx+1.2*k,y+1.2*k,bw-2.4*k,h-2.4*k,r);c.stroke();c.restore();
    c.fillStyle=hexA(col,.13);c.fill();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=.9*k;rr(c,bx+1.2*k,y+1.2*k,bw-2.4*k,h-2.4*k,r);c.stroke();break}
  case 'flat':{glow(0,.25,4);c.globalAlpha=A;c.fillStyle=col;rr(c,bx,y,bw,h,r);c.fill();c.fillStyle=hexA(shade(col,-.3),.9);c.fillRect(bx+r*.3,y+h-3*k,bw-r*.6,3*k);break}
  case 'crystal':{glow(0,.28,4);glow(0,.12,10);const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,shade(col,.55));g.addColorStop(.25,shade(col,.12));g.addColorStop(1,shade(col,-.18));c.globalAlpha=A;c.fillStyle=g;rr(c,bx,y,bw,h,r);c.fill();
    const s2=c.createLinearGradient(bx,0,bx+bw,0);s2.addColorStop(0,'rgba(255,255,255,0)');s2.addColorStop(.22,'rgba(255,255,255,.42)');s2.addColorStop(.38,'rgba(255,255,255,0)');c.fillStyle=s2;rr(c,bx,y,bw,h,r);c.fill();
    c.strokeStyle=hexA(shade(col,.6),.7);c.lineWidth=1*k;c.stroke();break}
  case 'capsule':{glow(0,.25,5);const R=bw/2,g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,shade(col,-.3));g.addColorStop(.42,shade(col,.3));g.addColorStop(1,shade(col,-.35));c.globalAlpha=A;c.fillStyle=g;rr(c,bx,y,bw,Math.max(h,bw),R);c.fill();break}
  case 'ribbon':{c.globalCompositeOperation=lt?'source-over':'lighter';const g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,hexA(col,0));g.addColorStop(.5,hexA(col,.55+.35*G0));g.addColorStop(1,hexA(col,0));c.fillStyle=g;c.globalAlpha=A;c.fillRect(bx-bw*.4,y,bw*1.8,h);
    c.fillStyle=lt?shade(col,-.2):shade(col,.75);rr(c,bx+bw*.38,y,bw*.24,h,bw*.12);c.fill();c.globalCompositeOperation='source-over';break}
  case 'block':{const d=Math.min(6*k,bw*.22);c.fillStyle=shade(col,-.45);c.beginPath();c.moveTo(bx+bw,y);c.lineTo(bx+bw+d,y-d);c.lineTo(bx+bw+d,y+h-d);c.lineTo(bx+bw,y+h);c.closePath();c.fill();
    c.fillStyle=shade(col,.4);c.beginPath();c.moveTo(bx,y);c.lineTo(bx+d,y-d);c.lineTo(bx+bw+d,y-d);c.lineTo(bx+bw,y);c.closePath();c.fill();c.fillStyle=col;c.fillRect(bx,y,bw,h);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(bx,y,bw,Math.min(h,3*k));break}
  case 'soft':{c.fillStyle=col;rr(c,bx,y,bw,h,r);c.fill();const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(255,255,255,.18)');g.addColorStop(.12,'rgba(255,255,255,0)');c.fillStyle=g;c.fill();c.strokeStyle=hexA(shade(col,-.45),.9);c.lineWidth=1.1*k;c.stroke();break}
  case 'ink':{c.fillStyle=hexA(col,.92);rr(c,bx,y,bw,h,r);c.fill();c.strokeStyle=lt?'#141210':shade(col,-.55);c.lineWidth=1.6*k;c.stroke();break}
  default:{glow(0,.22,4);glow(0,.12,9);c.globalAlpha=A;const g=c.createLinearGradient(0,y,0,y+h);if(o.c2){g.addColorStop(0,o.c2);g.addColorStop(1,col)}else{g.addColorStop(0,shade(col,.25));g.addColorStop(1,col)}c.fillStyle=g;rr(c,bx,y,bw,h,r);c.fill()}}
  if(o.c2&&st!=='bar'){c.globalCompositeOperation='source-atop';const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,hexA(o.c2,.55));g.addColorStop(1,hexA(o.c2,0));c.fillStyle=g;c.fillRect(bx-2,y-2,bw+4,h+4);c.globalCompositeOperation='source-over'}
  c.globalAlpha=1}
const NSTYLES={soft:'ناعم (مثل الفيديو)',crystal:'كريستال',bar:'كلاسيك',glass:'زجاج',neon:'نيون',ribbon:'شرائط ضوء',capsule:'كبسولة',block:'مكعبات',flat:'مسطّح',ink:'حبر',synth:'سينثيسيا'};
const NPRESETS={
 keyflow:{n:'سماء الليل (مثل الفيديو)',noteStyle:'soft',noteLabel:'name',chord:false,c1:'#b39ddb',c2:'#7e93c9',colorMode:'hands',bg:'clouds',glow:false,glowI:0,hitFx:'spark',parts:false,round:3,noteW:62,fadeTop:false,names:'letters',cam:'follow',reflect:true,hands:true,handStyle:'cartoon',chordTags:true,kbStyle:'sketch',grid:false,kbTall:true},
 lacquer:{n:'ورنيش وذهب',noteStyle:'crystal',c1:'#d4ad62',c2:'#efe3c8',colorMode:'hands',bg:'lacquer',glow:true,glowI:45,hitFx:'beam',parts:false,round:5,noteW:80,fadeTop:false},
 neon:{n:'نيون الليل',noteStyle:'neon',c1:'#00e5ff',c2:'#ff4fd8',colorMode:'hands',bg:'black',glow:true,glowI:90,hitFx:'ring',parts:true,round:7,noteW:78,fadeTop:false},
 glass:{n:'زجاج الشفق',noteStyle:'glass',c1:'#9be7ff',c2:'#c3a6ff',colorMode:'hands',bg:'aurora',glow:true,glowI:55,hitFx:'flash',parts:false,round:9,noteW:84,fadeTop:true},
 ribbon:{n:'شرائط ضوء',noteStyle:'ribbon',c1:'#a0e9ff',c2:'#cdb4ff',colorMode:'rainbow',bg:'space',glow:true,glowI:80,hitFx:'beam',parts:true,round:6,noteW:70,fadeTop:true},
 candy:{n:'كبسولات باستيل',noteStyle:'capsule',c1:'#ffd6a5',c2:'#bdb2ff',colorMode:'pastel',bg:'night',glow:true,glowI:30,hitFx:'flash',parts:false,round:20,noteW:72,fadeTop:false},
 blocks:{n:'مكعبات الغروب',noteStyle:'block',c1:'#ffb347',c2:'#ff5f6d',colorMode:'hands',bg:'sunset',glow:false,glowI:20,hitFx:'flash',parts:true,round:0,noteW:80,fadeTop:false},
 fire:{n:'نار',noteStyle:'crystal',c1:'#ffb000',c2:'#ff4b3e',colorMode:'grad',bg:'black',glow:true,glowI:75,hitFx:'beam',parts:true,round:4,noteW:82,fadeTop:true},
 ocean:{n:'عمق المحيط',noteStyle:'glass',c1:'#7ee8fa',c2:'#4a90e2',colorMode:'pitch',bg:'ocean',glow:true,glowI:50,hitFx:'ring',parts:false,round:12,noteW:80,fadeTop:true},
 paper:{n:'ورق وحبر',noteStyle:'ink',c1:'#1f6f5c',c2:'#b3261e',colorMode:'hands',bg:'paper',glow:false,glowI:0,hitFx:'none',parts:false,round:3,noteW:80,fadeTop:false},
 classic:{n:'كلاسيك أخضر وبنفسجي',noteStyle:'bar',c1:'#3fcf9f',c2:'#8f7dff',colorMode:'hands',bg:'night',glow:true,glowI:60,hitFx:'flash',parts:true,round:6,noteW:84,fadeTop:false},
 mono:{n:'أبيض نقي',noteStyle:'flat',c1:'#f5f5f5',c2:'#8d939a',colorMode:'hands',bg:'black',glow:true,glowI:35,hitFx:'beam',parts:false,round:2,noteW:76,fadeTop:true},
 synth:{n:'سينثيسيا: أزرق وبرتقالي',noteStyle:'synth',c1:'#ffbe4d',c2:'#93b8e3',colorMode:'hands',bg:'graphite',glow:false,glowI:0,hitFx:'flash',parts:false,round:4,noteW:90,fadeTop:false,kbStyle:'flat',grid:true,noteLabel:'none',chord:false},
 octaves:{n:'ألوان الأوكتافات',noteStyle:'capsule',c1:'#ffffff',c2:'#ffffff',colorMode:'octave',bg:'lacquer',glow:true,glowI:40,hitFx:'ring',parts:false,round:20,noteW:70,fadeTop:false}};
function previewNotes(cv,cfg){const d=devicePixelRatio||1,W=cv.clientWidth||150,H=cv.clientHeight||86;cv.width=W*d;cv.height=H*d;const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);
  const bg=BGS[cfg.bg]?BGS[cfg.bg][1]:'#000';const lt=cfg.bg==='paper';
  if(bg.startsWith('#')){c.fillStyle=bg}else{const cols=bg.match(/#[0-9a-f]{3,6}/gi)||['#111','#000'];const g=c.createLinearGradient(0,0,0,H);cols.forEach((x,i)=>g.addColorStop(i/(Math.max(1,cols.length-1)),x));c.fillStyle=g}c.fillRect(0,0,W,H);
  const kbY=H-14;c.fillStyle='#f4f1e8';c.fillRect(0,kbY,W,14);for(let i=1;i<10;i++){c.fillStyle='#0003';c.fillRect(i*W/10,kbY,1,14)}
  const keep={...S};try{Object.assign(S,cfg);const notes=[[0,.55,52,'L'],[1,.35,59,'L'],[3,.7,64,'R'],[4.5,.45,67,'R'],[6,.62,71,'R'],[7.6,.38,74,'R'],[2.2,.25,55,'L'],[8.6,.5,79,'R']];
  const ww=W/10;notes.forEach(([i,hh,m,hd],k)=>{const yb=kbY-(k%3)*6,yt=yb-hh*(kbY-8),bw=ww*cfg.noteW/100,bx=i*ww+(ww-bw)/2;let col=colOf(m,.5+k*.06,hd);let a=1;if(cfg.fadeTop)a=1;
    noteShape(c,cfg.noteStyle,bx,yt,bw,yb-yt,col,{r:cfg.round*.9,sc:.55,glow:cfg.glow?cfg.glowI/100:0,a,c2:cfg.colorMode==='grad'?cfg.c2:null,light:lt})});
  if(cfg.hitFx==='beam'){c.globalCompositeOperation=lt?'source-over':'lighter';const g=c.createLinearGradient(0,kbY,0,kbY-40);g.addColorStop(0,hexA(cfg.c1,.45));g.addColorStop(1,hexA(cfg.c1,0));c.fillStyle=g;c.fillRect(3*ww-2,kbY-40,ww+4,40);c.globalCompositeOperation='source-over'}
  }finally{Object.keys(S).forEach(k=>delete S[k]);Object.assign(S,keep)}}
function drawNoteUI(){const pr=$('#stPresets'),ns=$('#stNStyles');if(!pr||!ns)return;
  pr.innerHTML=Object.entries(NPRESETS).map(([k,p])=>`<button data-np="${k}" class="${S.preset===k?'sel':''}"><canvas></canvas><span>${p.n}</span></button>`).join('');$$('#stPresets button').forEach(b=>previewNotes($('canvas',b),NPRESETS[b.dataset.np]));
  ns.innerHTML=Object.entries(NSTYLES).map(([k,l])=>`<button data-ns="${k}" class="${S.noteStyle===k?'sel':''}"><canvas></canvas><span>${l}</span></button>`).join('');$$('#stNStyles button').forEach(b=>previewNotes($('canvas',b),{...S,noteStyle:b.dataset.ns}))}
function applyPreset(k){const p=NPRESETS[k];if(!p)return;const {n,...cfg}=p;if(S.preset==='warm'&&k!=='warm')Object.assign(S,{kbSize:100,velShade:true,titleStyle:'',kbLift:0,noteTop:0});Object.assign(S,{cam:'fixed',reflect:false,handStyle:'real',chordTags:false,noteLabel:'finger',kbTall:false},cfg,{preset:k,bgImg:false});saveS();bgCache=null;geom();try{updHandsBtn();drawKbStyles&&drawKbStyles();updNames&&updNames()}catch(e){}syncLookUI();drawNoteUI();msg('النموذج: '+n)}
function syncLookUI(){$('#stC1').value=S.c1;$('#stC2').value=S.c2;['noteW','noteA','glowI','round','speed'].forEach(k=>{const el=$('#st'+k[0].toUpperCase()+k.slice(1));if(el){el.value=S[k];el.dispatchEvent(new Event('sync'))}});
  $('#stGlow').checked=S.glow;$('#stParts').checked=S.parts;$('#stFadeTop').checked=S.fadeTop;try{updCM();updHit();updTheme();drawBgBtns()}catch(e){}}
$('#stPresets').onclick=e=>{const b=e.target.closest('[data-np]');if(b)applyPreset(b.dataset.np)};
$('#stNStyles').onclick=e=>{const b=e.target.closest('[data-ns]');if(!b)return;S.noteStyle=b.dataset.ns;S.preset='';saveS();$$('#stNStyles button').forEach(x=>x.classList.toggle('sel',x===b));$$('#stPresets button').forEach(x=>x.classList.remove('sel'))};
const updHit=sw('#stHitFx',[['spark','شرارة مرسومة'],['beam','عمود ضوء'],['flash','وميض'],['ring','حلقة'],['none','بدون']],'hitFx');
rng('#stNoteW','noteW',v=>v+'%');rng('#stNoteA','noteA',v=>v+'%');rng('#stGlowI','glowI',v=>v+'%');chk('#stFadeTop','fadeTop');
$$('#stSpeedP button').forEach(b=>b.onclick=()=>{S.speed=+b.dataset.sp;saveS();$('#stSpeed').value=S.speed;$('#stSpeedV').textContent=Math.round(S.speed/1.7)+'%'});
['#stNoteW','#stNoteA','#stGlowI','#stRound','#stSpeed'].forEach(id=>{const el=$(id);el.addEventListener('sync',()=>{const o=$(id+'V');if(o)o.textContent=id==='#stSpeed'?Math.round(S.speed/1.7)+'%':id==='#stRound'?S.round:el.value+'%'})});
['#stC1','#stC2'].forEach(id=>$(id).addEventListener('change',()=>{S.preset='';drawNoteUI()}));
document.addEventListener('page',e=>{if(e.detail==='studio')setTimeout(drawNoteUI,80)});
$$('[data-tab="look"]').forEach(b=>b.addEventListener('click',()=>setTimeout(drawNoteUI,30)));

/* camera, reflection, chord tags, hand style */
S.cam=S.cam||'fixed';S.handStyle=S.handStyle||'real';S.handSize=S.handSize||'m';S.handFlex=S.handFlex||'mid';S.handAuto=S.handAuto||'smart';if(S.camMin==null)S.camMin=24;
const updCam=sw('#stCam',[['fixed','ثابتة'],['follow','تتبع النوتات (زوم)']],'cam',()=>{CAM.n=null;CAM.tn=0;geom()});
const updHS=sw('#stHandStyle',[['real','واقعية'],['cartoon','كرتونية ناعمة'],['classic','القديمة']],'handStyle');
/* the size of the drawn hand also decides what it can reach, so a song is fingered again for the new size */
sw('#stHandSize',[['s','عادية'],['m','كبيرة'],['l','كبيرة جدًا']],'handSize',()=>{try{h3Size(H3SZ[S.handSize]||H3SZ.m);if(SONG.notes.length)assignFingers(SONG.notes);LIVEH.L=LIVEH.R=null}catch(e){console.warn(e)}});
/* how much the wrist and the hand go along with the fingers */
sw('#stHandFlex',[['calm','هادية'],['mid','متوازنة'],['free','حرّة']],'handFlex',()=>{try{h3Flex(S.handFlex);LIVEH.L=LIVEH.R=null}catch(e){console.warn(e)}});
sw('#stHandAuto',[['smart','يتعرّف لحاله'],['fixed','فاصل ثابت (دو الوسط)']],'handAuto',()=>{HSL.w=null});
chk('#stReflect','reflect',()=>geom());chk('#stChordTags','chordTags');rng('#stCamMin','camMin',v=>v+' مفتاح أبيض');
const _sync=syncLookUI;syncLookUI=function(){_sync();try{updCam();updHS();$('#stReflect').checked=!!S.reflect;$('#stChordTags').checked=!!S.chordTags;$('#stCamMin').value=S.camMin}catch(e){}};
const updNL=sw('#stNoteLabel',[['finger','رقم الإصبع'],['name','اسم النوتة'],['none','بدون']],'noteLabel');S.noteLabel=S.noteLabel||'finger';
{const _s2=syncLookUI;syncLookUI=function(){_s2();try{updNL();const ck=$('#stChord');if(ck)ck.checked=!!S.chord}catch(e){}}}

/* ================= cartoon hands, drawn like a filmed piano tutorial =================
   one silhouette (palm + 5 fingers) with an ink outline, soft cel shading, finger creases,
   spring physics for every fingertip, a slower palm that trails the fingers, bent (shorter) fingers on press,
   and a wrist that fades into the floor */
const TOON={s:{L:null,R:null},last:{L:null,R:null},cv:null};
const SKN={fill:'#f3d6ae',shade:'#e2b98c',deep:'#cf9f72',line:'#7a5638',crease:'rgba(122,86,56,.38)',hi:'rgba(255,246,226,.55)'};
function spring(o,tx,ty,k,d,dt){const ax=(tx-o.x)*k-o.vx*d,ay=(ty-o.y)*k-o.vy*d;o.vx+=ax*dt;o.vy+=ay*dt;o.x+=o.vx*dt;o.y+=o.vy*dt}
function toonTargets(hand){let st=currentHand(hand);if(st){TOON.last[hand]={tg:st.tg,t:T()};return st}const L=TOON.last[hand];
  const rest=hand==='R'?[0,60,62,64,65,67]:[0,55,53,52,50,48];const tg={};for(let f=1;f<=5;f++)tg[f]={m:L?L.tg[f].m:rest[f],on:false};return {tg,hot:false,rest:true}}
function capsule(c,x0,y0,x1,y1,w0,w1){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,a=Math.atan2(dy,dx);
  c.moveTo(x0+nx*w0/2,y0+ny*w0/2);c.lineTo(x1+nx*w1/2,y1+ny*w1/2);c.arc(x1,y1,w1/2,a+Math.PI/2,a-Math.PI/2,true);c.lineTo(x0-nx*w0/2,y0-ny*w0/2);c.arc(x0,y0,w0/2,a-Math.PI/2,a+Math.PI/2,true);c.closePath()}
/* proportions in white-key widths (U): a real hand spans about five white keys */
const HANDP={len:{1:2.15,2:2.75,3:3.05,4:2.85,5:2.3},w0:{1:.92,2:.8,3:.82,4:.78,5:.68},w1:{1:.74,2:.66,3:.68,4:.64,5:.56},kx:{2:-1.28,3:-.42,4:.44,5:1.24},ky:{2:.08,3:0,4:.1,5:.42}};
function drawToonHands(c,dt){const {kbTop,kbH,ww:U,sc}=G;if(!TOON.cv)TOON.cv=document.createElement('canvas');const o=TOON.cv;if(o.width!==CW||o.height!==CH){o.width=CW;o.height=CH}
  const oc=o.getContext('2d');oc.clearRect(0,0,CW,CH);const yW=kbTop+kbH*.5,yB=kbTop+kbH*.3,knY0=kbTop+kbH*.98,LS=(knY0-yW)/3.05,floor=CH-(G.refH||0),fadeTop=Math.min(floor-U*.6,knY0+LS*1.6),fadeBot=Math.min(floor,knY0+LS*3.4);
  const h=Math.min(dt||.016,.04);
  ['L','R'].forEach(hand=>{const st=toonTargets(hand);const dir=hand==='R'?1:-1;
    const tip={};for(let f=1;f<=5;f++){const m=st.tg[f].m;tip[f]={x:keyCx(m),y:(isBlack(m)?yB:yW)+(f===1?LS*.55:0),on:st.tg[f].on&&st.hot}}
    /* fingers stay in order with room between them */
    const ord=dir>0?[1,2,3,4,5]:[5,4,3,2,1];for(let i=1;i<5;i++){const a=tip[ord[i-1]],b=tip[ord[i]],gap=U*((ord[i]===1||ord[i-1]===1)?.75:.86);if(b.x<a.x+gap)b.x=a.x+gap}
    let S0=TOON.s[hand];const mid=(tip[2].x+tip[3].x+tip[4].x)/3+dir*U*.05;
    if(!S0){S0={f:{},palm:{x:mid,y:0,vx:0,vy:0},tilt:0};for(let f=1;f<=5;f++)S0.f[f]={x:tip[f].x,y:tip[f].y,vx:0,vy:0,p:0,pv:0};TOON.s[hand]=S0}
    for(let f=1;f<=5;f++){const F=S0.f[f],t=tip[f];spring(F,t.x,t.y,st.rest?55:190,st.rest?13:26,h);const pt=t.on?1:0;F.pv+=((pt-F.p)*(pt>F.p?1100:300)-F.pv*(pt>F.p?60:32))*h;F.p=Math.max(-.1,Math.min(1.15,F.p+F.pv*h))}
    const P=S0.palm,pvx=P.vx;spring(P,mid,0,60,15,h);S0.tilt+=(Math.max(-.14,Math.min(.14,-pvx/(U*60)))-S0.tilt)*Math.min(1,h*7);
    const cx=P.x,knY=knY0,tilt=S0.tilt,rot=(x,y)=>{const dx=x-cx,dy=y-knY;return {x:cx+dx*Math.cos(tilt)-dy*Math.sin(tilt),y:knY+dx*Math.sin(tilt)+dy*Math.cos(tilt)}};
    const kn={};[2,3,4,5].forEach(f=>{const bx=cx+dir*HANDP.kx[f]*U;kn[f]=rot(bx+Math.max(-U*1.1,Math.min(U*1.1,(S0.f[f].x-bx)*.4)),knY+HANDP.ky[f]*U)});
    kn[1]=rot(cx-dir*U*1.45+Math.max(-U*1.2,Math.min(U*1.2,(S0.f[1].x-(cx-dir*U*1.45))*.3)),knY+LS*1.6);
    const fing={};for(let f=1;f<=5;f++){const F=S0.f[f],k=kn[f],L0=HANDP.len[f]*LS;let tx=F.x,ty=F.y+Math.max(0,F.p)*LS*.4;let L=Math.hypot(tx-k.x,ty-k.y);
      const maxL=L0*1.55,minL=L0*.62;if(L>maxL){tx=k.x+(tx-k.x)*maxL/L;ty=k.y+(ty-k.y)*maxL/L}else if(L<minL){tx=k.x+(tx-k.x)*minL/L;ty=k.y+(ty-k.y)*minL/L}
      fing[f]={k,t:{x:tx,y:ty},w0:HANDP.w0[f]*U,w1:HANDP.w1[f]*U*(1-Math.max(0,F.p)*.06),bend:Math.max(0,F.p)}}
    const wTopY=knY+LS*2.7,wristW=U*2.5,wx=cx+dir*U*.05+tilt*U*1.5;
    const palm=pc=>{const e2=kn[2],e5=kn[5];pc.moveTo(e2.x-dir*fing[2].w0*.5,e2.y);pc.quadraticCurveTo(cx-dir*U*.4,knY-U*.28,cx+dir*U*.4,knY-U*.22);pc.quadraticCurveTo(e5.x,e5.y-U*.32,e5.x+dir*fing[5].w0*.5,e5.y);
      pc.bezierCurveTo(e5.x+dir*U*.55,e5.y+LS*1.1,wx+dir*wristW*.62,wTopY-LS*.7,wx+dir*wristW*.5,wTopY);pc.lineTo(wx+dir*wristW*.5,fadeBot+U);pc.lineTo(wx-dir*wristW*.5,fadeBot+U);pc.lineTo(wx-dir*wristW*.5,wTopY);
      pc.bezierCurveTo(wx-dir*wristW*.62,wTopY-LS*.6,kn[1].x-dir*U*.35,kn[1].y+LS*.75,kn[1].x-dir*U*.42,kn[1].y);pc.quadraticCurveTo(kn[1].x,kn[1].y-LS*.9,e2.x-dir*fing[2].w0*.5,e2.y);pc.closePath()};
    const parts=[palm,...[1,5,4,3,2].map(f=>pc=>{const q=fing[f];capsule(pc,q.k.x,q.k.y,q.t.x,q.t.y,q.w0,q.w1)})];
    /* contact shadow */
    oc.save();oc.fillStyle='rgba(20,14,30,.2)';oc.filter=`blur(${Math.max(3,U*.4)}px)`;oc.beginPath();oc.ellipse(cx+U*.3,knY-LS*.6,U*2.8,LS*1.2,0,0,6.283);oc.fill();oc.restore();
    const lw=Math.max(1.4,U*.075);oc.save();oc.lineJoin='round';oc.lineCap='round';oc.strokeStyle=SKN.line;parts.forEach(fn=>{oc.beginPath();fn(oc);oc.lineWidth=lw*2;oc.stroke()});oc.fillStyle=SKN.fill;parts.forEach(fn=>{oc.beginPath();fn(oc);oc.fill()});
    /* soft cel shading inside the silhouette */
    oc.save();oc.beginPath();parts.forEach(fn=>fn(oc));oc.clip();
    oc.globalAlpha=.5;oc.fillStyle=SKN.shade;oc.beginPath();oc.ellipse(kn[1].x+dir*U*.25,kn[1].y+LS*.55,U*.75,LS*1.05,dir*.35,0,6.283);oc.fill();
    oc.beginPath();oc.ellipse(wx+dir*wristW*.58,wTopY-LS*.9,U*.35,LS*1.4,0,0,6.283);oc.fill();
    for(let f=1;f<=5;f++){const q=fing[f];if(q.bend>.05){oc.globalAlpha=q.bend*.25;oc.fillStyle=SKN.deep;oc.beginPath();capsule(oc,q.k.x+(q.t.x-q.k.x)*.7,q.k.y+(q.t.y-q.k.y)*.7,q.t.x,q.t.y,q.w1*.95,q.w1*.9);oc.fill()}}
    oc.globalAlpha=1;oc.restore();
    /* lines between neighbouring fingers, one knuckle crease each, the thumb crease */
    for(let f=1;f<=5;f++){const q=fing[f],dx=q.t.x-q.k.x,dy=q.t.y-q.k.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,nx=-uy*-dir,ny=ux*-dir;
      if(f>=3||f===1){const side=f===1?-1:1,w=q.w0*.5;oc.strokeStyle=SKN.line;oc.lineWidth=lw;oc.beginPath();oc.moveTo(q.k.x+dx*.42+nx*w*side*-1,q.k.y+dy*.42+ny*w*side*-1);oc.lineTo(q.t.x-ux*q.w1*.15+nx*q.w1*.5*side*-1,q.t.y-uy*q.w1*.15+ny*q.w1*.5*side*-1);if(f!==1)oc.stroke()}
      oc.strokeStyle=SKN.crease;oc.lineWidth=lw*.75;const r=.62,px=q.k.x+dx*r,py=q.k.y+dy*r,w2=(q.w0+(q.w1-q.w0)*r)*.26;oc.beginPath();oc.moveTo(px-uy*w2,py+ux*w2);oc.quadraticCurveTo(px+ux*w2*.5,py+uy*w2*.5,px+uy*w2,py-ux*w2);oc.stroke()}
    oc.strokeStyle=SKN.crease;oc.lineWidth=lw*.85;oc.beginPath();oc.moveTo(kn[1].x+dir*U*.55,kn[1].y-LS*.55);oc.quadraticCurveTo(cx-dir*U*.15,knY+LS*1.25,cx+dir*U*.35,knY+LS*2.1);oc.stroke();
    oc.restore()});
  oc.save();oc.globalCompositeOperation='destination-in';const g=oc.createLinearGradient(0,0,0,CH);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(Math.max(0,Math.min(1,fadeTop/CH)),'rgba(0,0,0,1)');g.addColorStop(Math.max(0,Math.min(1,fadeBot/CH)),'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0)');oc.fillStyle=g;oc.fillRect(0,0,CW,CH);oc.restore();
  c.drawImage(o,0,0)}
/* little ink sparks where a key is struck */
const SPARKS=[];BUS.on((t,m)=>{if(t==='on'&&S.hitFx==='spark')SPARKS.push({m,t:T()})});
function drawSparks(c,now,light){const {kbTop,kbH,ww,sc}=G;for(let i=SPARKS.length-1;i>=0;i--){const s=SPARKS[i],a=(now-s.t)/.42;if(a>1||s.m<G.lo||s.m>G.hi){SPARKS.splice(i,1);continue}
    const cx=keyCx(s.m),cy=kbTop+(isBlack(s.m)?kbH*.05:kbH*.02),r0=ww*(.35+a*.55),r1=ww*(.6+a*.95);c.save();c.strokeStyle=light?`rgba(40,30,20,${1-a})`:`rgba(255,250,240,${(1-a)*.95})`;c.lineWidth=Math.max(1,ww*.06)*(1-a*.5);c.lineCap='round';
    for(let k=0;k<9;k++){const an=Math.PI*(1.05+k*.1125)+((s.m*7+k*13)%5-2)*.04;c.beginPath();c.moveTo(cx+Math.cos(an)*r0,cy+Math.sin(an)*r0*.8);c.lineTo(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1*.8);c.stroke()}c.restore()}}

/* hand-drawn keyboard: ink outlines that wobble a little, handwritten letters */
function wob(m,k){const v=Math.sin(m*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)-.5}
function inkRect(c,x,y,w,h,m,j){c.beginPath();c.moveTo(x+wob(m,1)*j,y+wob(m,2)*j);c.lineTo(x+w+wob(m,3)*j,y+wob(m,4)*j);c.lineTo(x+w+wob(m,5)*j,y+h+wob(m,6)*j);c.lineTo(x+wob(m,7)*j,y+h+wob(m,8)*j);c.closePath()}
function skWhite(c,m,col,need){const {kbTop:T0,kbH:H,x,ww,sc}=G,X=x[m],W=ww;c.fillStyle=col?hexA(col[0]==='#'?col:'#9ab',.85):'#fbfaf4';c.fillRect(X,T0,W,H);
  if(col){const g=c.createLinearGradient(0,T0,0,T0+H);g.addColorStop(0,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(X,T0,W,H)}
  if(need){c.fillStyle='rgba(255,215,80,.5)';c.fillRect(X,T0,W,H)}
  c.strokeStyle='#1d1b22';c.lineWidth=Math.max(1,ww*.05);inkRect(c,X+.5,T0,W-1,H-1,m,ww*.04);c.stroke();
  c.fillStyle='rgba(0,0,0,.06)';c.fillRect(X,T0+H*.93,W,H*.07);
  if(S.names!=='none'||m%12===0){c.fillStyle=col?'#1d1b22':'#3a3742';c.font=`italic 600 ${Math.min(ww*.46,18*sc*1.5)}px "Segoe Print","Comic Sans MS","Chalkboard SE","IBM Plex Sans Arabic",cursive`;c.textAlign='center';c.textBaseline='bottom';c.fillText(S.names==='sol'?SOL[m%12]:N[m%12].toLowerCase(),X+W/2+wob(m,9)*ww*.08,T0+H-5*sc)}}
function skBlack(c,m,col,need){const {kbTop:T0,kbH:H,x,w,sc}=G,X=x[m],W=w[m],BH=H*.62;const base=col?shade(col[0]==='#'?col:'#556',-.1):'#1b1a20';
  c.fillStyle=base;c.beginPath();c.moveTo(X,T0);c.lineTo(X+W,T0);c.lineTo(X+W,T0+BH-W*.25);c.quadraticCurveTo(X+W,T0+BH,X+W-W*.25,T0+BH);c.lineTo(X+W*.25,T0+BH);c.quadraticCurveTo(X,T0+BH,X,T0+BH-W*.25);c.closePath();c.fill();
  c.strokeStyle='#08080a';c.lineWidth=Math.max(1,W*.08);c.stroke();
  if(!col){c.fillStyle='rgba(255,255,255,.13)';c.fillRect(X+W*.2,T0+BH*.05,W*.16,BH*.82);c.fillStyle='rgba(255,255,255,.07)';c.fillRect(X+W*.12,T0+BH*.88,W*.76,BH*.06)}
  if(need){c.fillStyle='rgba(255,215,80,.7)';c.fillRect(X,T0,W,BH)}}
if(S.under==null){S.under=50}rng('#stUnder','under',v=>v+'%',()=>{geom()});
