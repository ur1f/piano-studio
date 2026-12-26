/* ---------- pedal teaching (lamp + lane), pedal playback, and dynamics coaching ---------- */
let USERPED={on:false,at:-9};const DYNFX=[];
/* who presses the pedal: the app while you only listen or play one hand; you when you play both (or chose to) */
function pedMine(){const pm=S.pedWho||'auto';if(pm==='me')return true;if(pm==='app')return false;
  /* auto: you pedal when you play both hands, and also when you play one hand on a keyboard that has a real pedal you've used */
  return SONG.hand==='all'||(SONG.hand!=='both'&&!!(window.__pedSeen||EXT.pedSeen))}
function pedState(t){let on=false,val=0;for(const p of SONG.ped||[]){if(p.t>t+1e-4)break;on=p.on;val=p.val??(p.on?127:0)}return {on,val}}
function pedReset(t){if(!SONG.ped)return;SONG.pidx=SONG.ped.findIndex(p=>p.t>=t-1e-4);if(SONG.pidx<0)SONG.pidx=SONG.ped.length;const st=pedState(t-1e-3);SONG.pState=st.on;
  if(SONG.appPed){BUS.emit('pedal',false,0,'play');SONG.appPed=false}if(st.on&&!pedMine()&&SONG.playing){BUS.emit('pedal',true,(st.val||127)/127,'play');SONG.appPed=true}
  SONG.sidx=(SONG.soft||[]).findIndex(p=>p.t>=t-1e-4);if(SONG.sidx<0)SONG.sidx=(SONG.soft||[]).length}
function pedTick(){const P=SONG.ped;if(P&&P.length){while(SONG.pidx<P.length&&P[SONG.pidx].t<=SONG.time+songAhead()*SONG.rate+1e-4){const p=P[SONG.pidx++];const was=SONG.pState;SONG.pState=p.on;
      /* never fight your foot: while your real pedal is down the app's pedal stays quiet */
      if(!pedMine()){if(USERPED.on&&window.__pedSeen){if(window.NOIRE)NOIRE.count('pedHeld')}else if(p.on!==SONG.appPed||p.val!=null){BUS.emit('pedal',p.on,(p.val??(p.on?127:0))/127,'play',songDue(p.t));SONG.appPed=p.on}}
      else if(was!==p.on)SONG.pedCue={on:p.on,at:SONG.time}}}
  const F=SONG.soft;if(F&&F.length){while(SONG.sidx<F.length&&F[SONG.sidx].t<=SONG.time+1e-4){const p=F[SONG.sidx++];if(ENG){ENG.softPed=p.val>=64;if(EXT.live(ENG)){const at=songDue(p.t);EXT.send([0xb0,67,p.val],ENG,at!=null?CLK.toCtx(ENG.ctx,at):ENG.now())}}}}}
/* your own pedal, and your touch compared with the piece */
BUS.on((type,a,b,src)=>{if(type!=='pedal'||src==='play'||src==='silent')return;if(src==='midi')window.__pedSeen=true;USERPED={on:!!a,at:SONG.time};if(SONG.playing&&SONG.notes.length)SONG.log.push({ped:a?1:0,at:SONG.time,want:SONG.pState?1:0})});
function dynNote(m,played,want){if(!S.dynCoach||want==null||played==null)return;const d=played-want;const txt=Math.abs(d)<.1?'✓':d>0?'أخف':'أقوى';DYNFX.push({m,t0:T(),txt,good:Math.abs(d)<.1});if(DYNFX.length>24)DYNFX.shift()}
/* lane on the left edge: gold where the pedal is held, marks where it goes down and up; the lamp shows what it should be right now */
function pedIntervals(){if(SONG._pivFor===SONG.ped)return SONG._piv;const iv=[];let s=null;(SONG.ped||[]).forEach(p=>{if(p.on&&s==null)s=p.t;else if(!p.on&&s!=null){iv.push([s,p.t]);s=null}});if(s!=null)iv.push([s,SONG.end+2]);SONG._pivFor=SONG.ped;SONG._piv=iv;return iv}
function drawPedal(c,kbTop,spd,sc){if(!SONG.ped||!SONG.ped.length||S.pedLane===false)return;const st=SONG.time-avLag(),X=16*sc*1.4,W=9*sc*1.4,yOf=t=>kbTop-(t-st)*spd;
  c.save();c.globalAlpha=.9;
  pedIntervals().forEach(([a,b])=>{const y1=yOf(b),y2=yOf(a);if(y2<0||y1>kbTop)return;const top=Math.max(0,y1),bot=Math.min(kbTop,y2);
    const g=c.createLinearGradient(0,top,0,bot);g.addColorStop(0,'rgba(212,173,98,.25)');g.addColorStop(1,'rgba(212,173,98,.85)');c.fillStyle=g;rr(c,X,top,W,Math.max(2,bot-top),W/2);c.fill();
    /* down and up marks */
    c.fillStyle='#f3e6c9';if(y2<=kbTop&&y2>=0){c.beginPath();c.moveTo(X-2*sc,y2);c.lineTo(X+W+2*sc,y2);c.lineTo(X+W/2,y2+6*sc*1.4);c.closePath();c.fill()}
    if(y1>=0&&y1<=kbTop){c.beginPath();c.moveTo(X-2*sc,y1);c.lineTo(X+W+2*sc,y1);c.lineTo(X+W/2,y1-6*sc*1.4);c.closePath();c.fill()}});
  /* lamp */
  const R=11*sc*1.4,cx=X+W/2,cy=kbTop-R-8*sc;const want=!!SONG.pState;
  if(want){const gl=c.createRadialGradient(cx,cy,R*.2,cx,cy,R*2.4);gl.addColorStop(0,'rgba(255,214,130,.9)');gl.addColorStop(1,'rgba(255,214,130,0)');c.fillStyle=gl;c.beginPath();c.arc(cx,cy,R*2.4,0,6.283);c.fill()}
  c.fillStyle=want?'#ffd682':'rgba(30,27,24,.9)';c.beginPath();c.arc(cx,cy,R,0,6.283);c.fill();
  if(pedMine()){const ok=USERPED.on===want||(SONG.time-USERPED.at<.18&&SONG.time>USERPED.at);c.lineWidth=3*sc;c.strokeStyle=ok?'#5fd39a':'#ff6b5e';c.beginPath();c.arc(cx,cy,R+4*sc,0,6.283);c.stroke()}
  /* what is coming: the next change inside 0.9 s */
  const nx=(SONG.ped||[]).find(p=>p.t>st+1e-3);let txt=want?'الدواسة':'';
  if(nx&&nx.t-st<.9&&nx.on!==want){txt=nx.on?'دوس':'فك';c.globalAlpha=.55+.45*Math.max(0,1-(nx.t-st)/.9)}
  if(txt){c.font=`700 ${13*sc*1.4}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='left';c.textBaseline='middle';c.fillStyle='#f3e6c9';c.fillText(txt,cx+R+8*sc,cy)}
  c.restore()}
function drawDyn(c,kbTop,x,w,ww,sc){if(!DYNFX.length)return;const now=T();c.save();c.textAlign='center';c.textBaseline='bottom';c.font=`700 ${12*sc*1.4}px "IBM Plex Sans Arabic",sans-serif`;
  for(let i=DYNFX.length-1;i>=0;i--){const f=DYNFX[i],age=now-f.t0;if(age>.9||x[f.m]==null){DYNFX.splice(i,1);continue}const cx=x[f.m]+(isBlack(f.m)?w[f.m]:ww)/2;c.globalAlpha=1-age/.9;c.fillStyle=f.good?'#5fd39a':'#ffd682';c.fillText(f.txt,cx,kbTop-6*sc-age*30*sc)}c.restore()}
/* touch summary for the score line and the coach */
function dynStats(log){const L=(log||SONG.log).filter(e=>e.ok&&e.tv!=null&&e.v!=null);if(L.length<4)return null;const d=L.map(e=>e.v-e.tv);const bias=d.reduce((a,b)=>a+b,0)/d.length,mad=d.reduce((a,b)=>a+Math.abs(b),0)/d.length;
  return {n:L.length,bias,mad,ok:d.filter(x=>Math.abs(x)<.1).length/d.length}}
function pedStats(log){const P=(log||SONG.log).filter(e=>e.ped!=null);const ref=SONG.ped||[];if(!ref.length||!pedMine())return null;
  /* for every reference change, did you change within 0.25 s? */
  const ch=ref.filter((p,i)=>i===0||p.on!==ref[i-1].on);let hit=0,late=0,early=0;const used=new Set();
  ch.forEach(r=>{let best=null,bd=9;P.forEach((e,k)=>{if(used.has(k)||!!e.ped!==r.on)return;const dd=e.at-r.t;if(Math.abs(dd)<Math.abs(bd)){bd=dd;best=k}});if(best!=null&&Math.abs(bd)<=.35){used.add(best);hit++;if(bd>.12)late++;else if(bd<-.12)early++}});
  const played=ch.filter(r=>r.t<=SONG.time).length||1;return {n:played,hit,late,early,rate:hit/played}}
window.dynStats=dynStats;window.pedStats=pedStats;
/* song-bar controls */
(()=>{const PW={auto:'تلقائي',app:'البرنامج',me:'أنا'};const upd=()=>{$('#sgPed').textContent='الدواسة: '+PW[S.pedWho||'auto'];$('#sgPed').title=pedMine()?'أنت تدوس: اللمبة تقول لك متى تدوس ومتى تفك':'البرنامج يدوس الدواسة عنك';$('#sgDyn').classList.toggle('sel',!!S.dynCoach)};
  $('#sgPed').onclick=()=>{const o=['auto','app','me'];S.pedWho=o[(o.indexOf(S.pedWho||'auto')+1)%3];saveS();pedReset(SONG.time);upd();toast(pedMine()?'أنت المسؤول عن الدواسة: اتبع اللمبة':'البرنامج يدوس الدواسة')};
  $('#sgDyn').onclick=()=>{S.dynCoach=!S.dynCoach;saveS();upd();toast(S.dynCoach?'بقولك فوق كل نوتة: أقوى، أخف، أو ✓':'وقفت تدريب القوة')};upd();
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-hand]'))setTimeout(()=>{pedReset(SONG.time);upd()},0)})})();
window.__SONG=SONG;

/* what you see waits for what you hear: Kontakt (or any external synth) answers later than the screen */
function avLag(){const d=VCLK==null&&!SONG.wait?SCHED_D:0;try{if(EXT.on&&ENG&&EXT.live(ENG))return d+(S.extLat??60)/1000;if(AC)return d+Math.min(.08,(AC.outputLatency||0)+(AC.baseLatency||0))}catch(e){}return d}
/* external sound watchdog */
(()=>{let was=null;const chk=()=>{const now=!!(EXT.on&&EXT.out());if(was!==null&&now!==was&&EXT.on)toast(now?'رجع صوت نوار ✓':'انقطع loopMIDI: رجعت لصوت البرنامج لين يرجع');was=now};MIDI.listeners.push(chk);EXT.listeners.push(chk)})();
(()=>{const el=$('#extLat'),o=$('#extLatV');if(!el)return;el.value=S.extLat??60;o.textContent=el.value+'ms';el.oninput=()=>{S.extLat=+el.value;o.textContent=el.value+'ms';saveS()}})();

(()=>{const el=$('#stLoud');if(!el)return;el.value=S.loud||'peak';el.onchange=()=>{S.loud=el.value;saveS();toast(S.loud==='peak'?'الملفات بأعلى مستوى بدون تشويه':'الملفات تتطبّع على '+S.loud+' LUFS')}})();
