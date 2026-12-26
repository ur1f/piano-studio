/* ---------- «رسم على الآيباد»: the iPad runs this same app in view mode and draws the studio itself (sharp, full speed);
   the PC only tells it what changes: the look, the song, where the song is, and the notes you play ---------- */
const VIEW=new URLSearchParams(location.search).has('view');
const LIVE={n:0,sid:0,args:null,cfgT:0,timer:0,last:''};
/* the song exactly as the PC has it after loading (sorted, fingered); the iPad loads the same notes the same way */
const liveSongPack=()=>({sid:LIVE.sid,name:SONG.name||'',notes:SONG.notes.map(n=>[+(+n.t).toFixed(4),+(+n.d).toFixed(4),n.m,n.h||'',+(n.v??.7).toFixed(3),n.f||0]),
  meas:Array.isArray(SONG.meas)?SONG.meas:[],ped:Array.isArray(SONG.ped)?SONG.ped:[],soft:Array.isArray(SONG.soft)?SONG.soft:[]});

/* PC side: only in the desktop app, and only while the iPad screen is on */
(()=>{const L=window.pianoApp&&window.pianoApp.live;if(!L||VIEW)return;
  const on=()=>typeof CAST!=='undefined'&&CAST.on;
  const push=(t,d)=>{try{L.push(t,typeof d==='string'?d:JSON.stringify(d))}catch(e){}};
  const songNow=()=>{LIVE.sid++;LIVE.ref=SONG.notes;LIVE.len=SONG.notes.length;LIVE.args=liveSongPack();if(on())push('song',LIVE.args)};
  const cfg=()=>{const c={...S};delete c.bgImgData;return c};
  const _st=store.set.bind(store);store.set=function(k,v){const r=_st(k,v);if(k==='studio'&&on()){clearTimeout(LIVE.cfgT);LIVE.cfgT=setTimeout(()=>push('cfg',cfg()),150)}return r};
  const time=()=>({sid:LIVE.sid,t:+SONG.time.toFixed(4),p:SONG.playing&&!SONG.waiting?1:0,r:SONG.rate*(SONG.rk||1),h:SONG.hand,A:SONG.A,B:SONG.B,lp:SONG.loop?1:0,n:SONG.notes.length,at:Date.now()});
  LIVE.all=()=>{if(!on())return;push('cfg',cfg());if(SONG.notes!==LIVE.ref||!LIVE.args)songNow();else push('song',LIVE.args);push('time',time())};
  /* where the song is: 5 times a second, and at once when it starts, stops or jumps */
  let lp=null,lt=0,lr=1;LIVE.timer=setInterval(()=>{if(!on())return;if(SONG.notes!==LIVE.ref||SONG.notes.length!==LIVE.len)songNow();const p=SONG.playing&&!SONG.waiting,t=SONG.time,now=performance.now();
    const jump=lp!==null&&Math.abs(t-(lt+(lp?(now-LIVE.lastAt)/1000*lr:0)))>.25;if(p!==lp||jump||now-(LIVE.lastAt||0)>190){push('time',time());lp=p;lt=t;lr=SONG.rate*(SONG.rk||1);LIVE.lastAt=now}},50);
  BUS.on((type,a,b,src)=>{if(!LIVE.n||!on()||src==='play'||src==='silent'||src==='view')return;push('n',[type==='on'?1:type==='off'?0:2,type==='pedal'?(a?1:0):a,+(+b||0).toFixed(3)])});
  if(L.onCount)L.onCount(n=>{const more=n>LIVE.n;LIVE.n=n;if(more)LIVE.all()});
})();

/* iPad side: the app opened from the PC's link with ?view */
if(VIEW)(()=>{const H=document.documentElement;H.classList.add('viewMode');window.__mute=true;try{settingsSound.on=false}catch(e){}SONG.audioOn=false;
  try{store.set=()=>{}}catch(e){}
  const st=document.getElementById('stage');if(st&&st.parentNode!==document.body)document.body.appendChild(st);
  const box=document.createElement('div');box.className='viewSt';box.innerHTML='<div><b>أتصل بالكمبيوتر…</b><span>خل تطبيق البيانو مفتوح على الكمبيوتر</span></div>';document.body.appendChild(box);
  const say=(t,s)=>{box.querySelector('b').textContent=t;box.querySelector('span').textContent=s||'';box.classList.remove('hide')};
  const fit=()=>{try{layout()}catch(e){}};addEventListener('resize',()=>setTimeout(fit,60));addEventListener('orientationchange',()=>setTimeout(fit,250));
  let sid=-1,got=false;
  const apply=c=>{Object.assign(S,c,{lat:0,aspect:'auto'});if(c.bgImg)S.bgImg=false;bgCache=null;fit();try{syncLookUI()}catch(e){}};
  const song=s=>{sid=s.sid;SONG._meas=s.meas;SONG._ped=s.ped;SONG._soft=s.soft;setSong(s.notes.map(([t,d,m,h,v,f])=>({t,d,m,h,v,f:f||undefined})),s.name);SONG.wait=false;SONG.audioOn=false};
  const time=x=>{if(x.n===0&&SONG.notes.length){SONG.notes=[];SONG.playing=false}Object.assign(SONG,{rate:x.r||1,hand:x.h||'both',A:x.A,B:x.B,loop:!!x.lp,wait:false});
    const t=x.t+(x.p?.03*(x.r||1):0);if(!x.p){SONG.playing=false;SONG.time=x.t;return}if(!SONG.playing){SONG.time=t;SONG.playing=true;return}
    const d=t-SONG.time;if(Math.abs(d)>.12)SONG.time=t;else SONG.time+=d*.35};
  const go=()=>{const es=new EventSource('../live');
    es.addEventListener('cfg',e=>{try{apply(JSON.parse(e.data))}catch(x){}});
    es.addEventListener('song',e=>{try{song(JSON.parse(e.data))}catch(x){}});
    es.addEventListener('time',e=>{try{time(JSON.parse(e.data))}catch(x){}if(!got){got=true;box.classList.add('hide')}});
    es.addEventListener('n',e=>{try{const [k,a,b]=JSON.parse(e.data);BUS.emit(k===1?'on':k===0?'off':'pedal',k===2?!!a:a,b,'view')}catch(x){}});
    es.onopen=()=>{if(got)box.classList.add('hide')};
    es.onerror=()=>{say('ما أقدر أوصل للكمبيوتر','تأكد إن التطبيق مفتوح وإن «شاشة الآيباد» شغالة');[...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'view'))}};
  if(location.hash!=='#studio')location.hash='studio';setTimeout(()=>{fit();go()},300);
  /* keep the screen on where Safari allows it, and a tap brings up a small bar */
  document.addEventListener('pointerdown',()=>{try{navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{})}catch(e){}},{once:true});
})();
