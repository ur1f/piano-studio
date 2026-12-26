/* ---------- stopping like a player ----------
   Pressing pause no longer cuts the music like a clip: the piece is brought to an end the way someone at the piano would do it. A place to
   end is looked for in the next few seconds (the start of a bar, a long note, a chord that sounds at rest), and the way there is played:
   - rit:    both hands slow down and get softer, and the last chord is laid down and left to ring
   - melody: the left hand sets one last low note and lets go; the tune goes on alone, slower and slower, and stops on a note at rest
   - right:  the left hand simply stops; the right goes on by itself, slows down and ends, with nothing under it
   - fade:   the tune stops and the accompaniment dies away under it
   The slowing follows the curve measured in recorded performances (Friberg & Sundberg 1999: like a runner coming to a stop). Then the keys
   are held, let go, and the pedal comes up slowly. The song waits at the bar it ended on, and starts again gently from there. */
const OUTN={auto:'عازف حقيقي (ينوّع)',rit:'يبطّي ويختم',melody:'يترك اليسار ويكمّل اللحن',right:'يختم باليمين لحالها',fade:'يخفّ لين يتلاشى',soft:'ناعم وسريع',cut:'فوري'};
const stopStyle=()=>{const v=store.get('stopStyle',store.get('softStop',true)===false?'cut':'auto');return OUTN[v]?v:'auto'};
/* the note the piece is at home on: from how often each note is heard (Krumhansl's key profiles) */
function outTonic(){if(SONG._tonic&&SONG._tonic.n===SONG.notes)return SONG._tonic.k;const h=new Float64Array(12);for(const n of SONG.notes)h[n.m%12]+=Math.min(2,n.d);
  const M=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],m=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];let b=-1e9,k=0;for(let t=0;t<12;t++)for(const P of [M,m]){let s=0;for(let i=0;i<12;i++)s+=h[(t+i)%12]*P[i];if(s>b){b=s;k=t}}SONG._tonic={n:SONG.notes,k};return k}
/* where to end: the best resting place between about one and four seconds on */
function outPlace(t){const N=SONG.notes,eff=SONG.rate||1,A=t+.9*eff,B=Math.min(t+4.2*eff,SONG.loop&&SONG.B!=null?SONG.B-.05:1e9),ton=outTonic(),M=SONG.meas||[];const G=[];
  for(let i=SONG.idx;i<N.length&&N[i].t<=B;i++){const g=G[G.length-1];if(g&&N[i].t-g.t<.05)g.n.push(N[i]);else G.push({t:N[i].t,n:[N[i]]})}
  const near=(x,arr)=>arr.some(b=>Math.abs(b-x)<.07);let best=null;const ds=N.slice(Math.max(0,SONG.idx-60),SONG.idx+60).map(n=>n.d).sort((a,b)=>a-b),med=ds[ds.length>>1]||.3;
  for(let i=0;i<G.length;i++){const g=G[i];if(g.t<A)continue;let lo=null;for(let k=N.indexOf(g.n[0])+g.n.length-1,c=0;k>=0&&c<40&&N[k].t>g.t-2.2;k--,c++)if(N[k].h==='L'&&(lo==null||N[k].m<lo))lo=N[k].m;
    const top=g.n.reduce((a,b)=>b.m>a.m?b:a),bass=g.n.some(n=>n.h==='L')?Math.min(...g.n.map(n=>n.m)):lo;let s=0;
    if(near(g.t,M))s+=3;if(top.h==='R'){s+=1;if(top.d>med*1.6)s+=1.5}if(g.n.some(n=>n.h==='L'))s+=.8;
    if(bass!=null){const iv=(top.m-bass+120)%12;if([0,3,4,7].includes(iv))s+=1.6;else if([1,2,6,10,11].includes(iv))s-=1.5;if(bass%12===ton)s+=1.4}if(top.m%12===ton)s+=1;
    const nx=G[i+1];if(nx&&nx.t-g.t>.45)s+=.8;s-=.55*Math.abs((g.t-t)/eff-2.3);if(!best||s>best.s)best={s,g}}
  return best&&best.g}
function outStart(style){const t=SONG.time,g=outPlace(t);if(!g)return false;const N=SONG.notes;let end=g.t;for(const n of g.n)end=Math.max(end,n.t);
  const mid=[];for(let i=SONG.idx;i<N.length&&N[i].t<g.t-.02;i++)mid.push(N[i]);const R=mid.filter(n=>n.h==='R'),L=mid.filter(n=>n.h==='L'),tune=g.n.some(n=>n.h==='R')&&R.length>=2;
  if(style==='auto'){const can=['rit'];if(tune&&L.length>=2)can.push('melody','right','right');if(L.length>=4&&g.n.some(n=>n.h==='L'))can.push('fade');const last=store.get('stopLast','');const o=can.filter(x=>x!==last);style=(o.length?o:can)[Math.random()*(o.length||can.length)|0];store.set('stopLast',style)}
  if((style==='melody'||style==='right')&&!tune)style='rit';if(style==='fade'&&(!g.n.some(n=>n.h==='L')||L.length<4))style='rit';/* nothing to fade under */
  const O={style,t0:t,tg:end+.001,first:g.t,T0:T(),w:style==='melody'||style==='right'?.42:style==='fade'?.5:.46,q:2.4,phase:0,play:new Set(),hold:new Set()};
  const top=(H)=>{const by=new Map();H.forEach(n=>{const k=Math.round(n.t*20);const o=by.get(k);if(!o||n.m>o.m)by.set(k,n)});return new Set(by.values())};
  if(style==='rit'){mid.forEach(n=>O.play.add(n));g.n.forEach(n=>{O.play.add(n);O.hold.add(n)})}
  else if(style==='melody'){/* one last low note, on the next bass note that comes; then the tune alone */
    let bs=null;for(const n of L)if(n.t<t+1.1*SONG.rate&&(!bs||n.m<bs.m-2))bs=n;if(bs){O.play.add(bs);O.hold.add(bs);O.bass=bs;L.forEach(n=>{if(n.t<bs.t)O.play.add(n)})}
    top(R).forEach(n=>O.play.add(n));R.forEach(n=>{if(n.t<t+.35)O.play.add(n)});const tp=g.n.filter(n=>n.h==='R').reduce((a,b)=>!a||b.m>a.m?b:a,null);if(tp){O.play.add(tp);O.hold.add(tp)}}
  else if(style==='right'){/* what the left hand is just about to play still sounds, then nothing */
    L.forEach(n=>{if(n.t<t+.12*SONG.rate)O.play.add(n)});R.forEach(n=>O.play.add(n));g.n.forEach(n=>{if(n.h==='R'){O.play.add(n);O.hold.add(n)}})}
  else{L.forEach(n=>O.play.add(n));R.forEach(n=>{if(n.t<t+.3)O.play.add(n)});g.n.forEach(n=>{if(n.h==='L'){O.play.add(n);O.hold.add(n)}})}
  SONG.out=O;/* the hands follow only what is really played */
  O.full={L:HANDS.groups.L,R:HANDS.groups.R};for(const h of ['L','R'])HANDS.groups[h]=(O.full[h]||[]).map(q=>{if(q.t<t-.02)return q;const n=q.n.filter(x=>O.play.has(x));if(n.length===q.n.length)return q;return n.length?{...q,n,use:(q.use||q.n).filter(x=>O.play.has(x))}:null}).filter(q=>q&&(q.t<t-.02||q.t<=O.tg)&&(!q.use||q.use.length));
  updSongUI();return true}
const outX=O=>Math.max(0,Math.min(1,(SONG.time-O.t0)/Math.max(.2,O.first-O.t0)));
/* speed on the way to the end; after the last chord the page glides to a halt */
function outRate(O){if(O.phase)return O.w*Math.exp(-(T()-O.T1)/.3);const x=outX(O);return Math.pow(1+(Math.pow(O.w,O.q)-1)*x,1/O.q)}
/* starting again: from a little under tempo and a little softer, for about a second */
const inX=()=>SONG.inAt==null?1:Math.max(0,Math.min(1,(T()-SONG.inAt)/1.1));
function songPace(){const O=SONG.out;if(O)return outRate(O);if(SONG.inAt!=null){const x=inX();if(x>=1)SONG.inAt=null;return .86+.14*x*x*(3-2*x)}return 1}
function songVel(n){let v=n.v||.7;const O=SONG.out;if(O){const x=Math.max(0,Math.min(1,(n.t-O.t0)/Math.max(.2,O.first-O.t0)));const d=O.style==='fade'?.62:O.style==='melody'?(n.h==='R'?.3:.12):O.style==='right'?.34:.42;v*=1-d*x;if(O.style==='melody'&&n.h==='R')v*=1.04-.04*x;return Math.max(.12,v)}
  if(SONG.inAt!=null)v*=.8+.2*inX();return v}
const outSkips=n=>SONG.out&&!SONG.out.play.has(n);
/* the last chord goes down from the bottom up, not all at one instant */
function outRoll(n){const O=SONG.out;if(!O||n.t<O.first-.02||!O.hold.has(n)||O.bass===n)return 0;const k=[...O.hold].filter(x=>x!==O.bass).sort((a,b)=>a.m-b.m).indexOf(n);return k>0?Math.min(.16,k*.034):0}
function outEnd(n){const O=SONG.out;return O&&O.hold.has(n)?1e9:n.t+n.d}
/* the last chord is down: hold it, let the keys go, then the pedal */
function outRing(){const O=SONG.out;O.phase=1;O.T1=T();const own=EXT.pedSeen&&performance.now()-(EXT.userPedT||0)<10000;const at=x=>O.ev.push(x);O.ev=[];
  const emit=v=>{if(!own){BUS.emit('pedal',v>0,v,'play');SONG.appPed=v>0}};at([140,()=>emit(1)]);
  at([1250,()=>{SONG.sounding.forEach((v,m)=>BUS.emit('off',m,0,'play'));SONG.sounding.clear();SONG.offAt=new Map();if(own)songHoldFlush()}]);
  [[1700,.8],[2000,.62],[2300,.46],[2600,.32],[2900,.18],[3150,0]].forEach(([ms,v])=>at([ms,()=>emit(v)]));at([3200,()=>outDone(true)])}
function outDone(ring){const O=SONG.out;if(!O)return;SONG.out=null;HANDS.groups.L=O.full.L;HANDS.groups.R=O.full.R;SONG.playing=false;if(ring)SONG.ended=T();const to=Math.max(0,O.first-.12);
  if(ring){songHoldFlush();EXT.songPed=false;SONG.glide={a:SONG.time,b:to,T:T()};SONG.idx=SONG.notes.findIndex(n=>n.t>=to-1e-4);if(SONG.idx<0)SONG.idx=SONG.notes.length;SONG.notes.forEach(n=>{n.done=n.t<to-1e-4;n.hit=false})}updSongUI()}
/* what is due since the last chord (by the clock, so it also runs minimised) */
function outTick(){const O=SONG.out;if(!O||!O.ev)return;const ms=(T()-O.T1)*1000;while(O.ev.length&&O.ev[0][0]<=ms){O.ev.shift()[1]();if(SONG.out!==O)return}}
/* the page settles back to the bar it will start from */
function outGlide(){const g=SONG.glide;if(!g)return;if(SONG.playing){SONG.time=g.b;SONG.glide=null;return}const x=Math.min(1,(T()-g.T)/.6);SONG.time=g.a+(g.b-g.a)*x*x*(3-2*x);if(x>=1)SONG.glide=null}
/* the pause button: true if the ending has been taken care of */
function outPause(){const st=stopStyle();if(st==='soft'||st==='cut')return false;if(SONG.out){/* pressed again: stop now, softly */const O=SONG.out;SONG.out=null;HANDS.groups.L=O.full.L;HANDS.groups.R=O.full.R;return false}
  /* the song only moves on the studio page (or in the background player): elsewhere there is nothing to bring to an end */
  if(!$('#studio.show')&&!window.__plBg)return false;
  if(SONG.wait||SONG.hand!=='both'||SONG._fx||(SONG.audio&&SONG.audioOn)||VCLK!=null&&!window.__outTest)return false;return outStart(st)}
/* after the last chord the page stays clean and the hands leave the keys, as at the end of a performance; the notes come back when the song
   is played again (or by themselves after a while, for someone who only wanted to stop and look) */
const OUTB=9;
const outMs=()=>{const O=SONG.out;return O&&O.phase?(T()-O.T1)*1000:-1};
function outFade(n){const O=SONG.out;if(O){if(O.phase){const m=outMs();if(!O.play.has(n)&&n.t>=O.t0-.02)return 0;return m<1250?1:Math.max(0,1-(m-1250)/600)}if(O.play.has(n)||n.t<O.t0-.02)return 1;return Math.max(0,1-(T()-O.T0)/.6)}
  if(SONG.ended!=null){const x=T()-SONG.ended;return x<OUTB?0:Math.min(1,(x-OUTB)/1.2)}return SONG.outBack!=null?Math.min(1,(T()-SONG.outBack)/.4):1}
/* the hands: 1 on the keys … 0 gone; and how far they have lifted */
function outHands(){const m=outMs();if(m>=0)return m<2300?1:Math.max(0,1-(m-2300)/800);if(SONG.ended!=null){const x=T()-SONG.ended;return x<OUTB?0:Math.min(1,(x-OUTB)/1.2)}return SONG.outBack!=null&&SONG.outBackH?Math.min(1,(T()-SONG.outBack)/.25):1}
function outLift(){const m=outMs();if(m<1250)return 0;const x=Math.min(1,(m-1250)/1300);return x*x*(3-2*x)}
/* then the arms draw back from the keyboard */
function outAway(){const m=outMs();if(m<1750)return 0;const x=Math.min(1,(m-1750)/1350);return x*x*(3-2*x)}
function outClean(){if(SONG.ended!=null){SONG.ended=null;SONG.outBack=T();SONG.outBackH=1}}
(function(){const el=$('#stopStyle');if(!el)return;el.innerHTML=Object.entries(OUTN).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');el.value=stopStyle();const ph=()=>{const b=$('#stopPhraseBox');if(b)b.hidden=!['soft','cut'].includes(el.value)};ph();el.onchange=()=>{store.set('stopStyle',el.value);store.set('softStop',el.value!=='cut');ph()}})();
