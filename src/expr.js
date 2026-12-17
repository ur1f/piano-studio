/* ---------- musical expression: real human performances where we have them, a careful model everywhere else ----------
   human: ASAP dataset performances (CC BY-NC-SA 4.0, Foscarin et al.) mapped note by note onto the library score
   model: phrase arcs, melody over accompaniment, metric weight, contour, rubato at phrase ends, chord voicing, harmonic pedalling */
const HUMX={packs:{},cur:null};
function humPack(i){const n='libh'+String(i).padStart(2,'0')+'.js';return HUMX.packs[i]||(HUMX.packs[i]=loadScript(n).catch(e=>{HUMX.packs[i]=null;throw e}))}
async function humData(it){if(!it||it.hp==null)return null;try{await humPack(it.hp);return (window.LIBH||{})[it.id]||null}catch(e){return null}}
const PERFN=['آلي (بدون تعبير)','تعبيري (محسوب)'];
/* seeded noise so the same piece always breathes the same way */
function rnd(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)%10000)/10000}}
function hashStr(t){let h=2166136261;for(const ch of t)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
const PEDAL_STYLE=c=>{const by=(c&&c.by)||'',ty=c&&c.ty;if(ty==='h'||ty==='f'||ty==='e')return 0;if(/باخ|هاندل|باخلبل|بيتزولد/.test(by))return 0;if(/موتسارت|هايدن|سكوت جوبلن/.test(by))return 1;return 2};
/* time map from score quarters to seconds with gentle rubato */
function rubatoMap(meas,bpm,end,style){const sb=60/bpm,M=meas&&meas.length>1?meas.slice():[...Array(Math.ceil(end/4)+1)].map((_,i)=>i*4);if(M[M.length-1]<end)M.push(end+.001);
  const nM=M.length,pl=nM>40?8:4,pts=[[0,0]];let t=0;
  for(let i=0;i<nM-1;i++){const a=M[i],b=M[i+1],len=b-a;const pos=(i%pl)/pl,endPh=(i%pl)===pl-1;
    /* push ahead a hair into the middle of a phrase, broaden at its end; the last two bars slow down for real */
    let f=1-.025*Math.sin(Math.PI*pos)*style;const fromEnd=nM-2-i;
    if(endPh)f+=.035*style;if(fromEnd<2)f+=(.09+.12*(1-fromEnd/2))*style;
    const half=a+len/2,f2=endPh?f+.03*style:f;t+=(len/2)*sb*f;pts.push([half,t]);t+=(len/2)*sb*f2;pts.push([b,t])}
  return q=>{if(q<=0)return q*sb;let lo=0,hi=pts.length-1;if(q>=pts[hi][0])return pts[hi][1]+(q-pts[hi][0])*sb;while(hi-lo>1){const m=(lo+hi)>>1;if(pts[m][0]<=q)lo=m;else hi=m}const [q0,t0]=pts[lo],[q1,t1]=pts[hi];return t0+(q-q0)*(t1-t0)/(q1-q0)}}
function warpOf(w){const Q=w.map(x=>x[0]),T=w.map(x=>x[1]/1000);return q=>{let i=0,j=Q.length-1;if(q<=Q[0])return T[0]+(q-Q[0])*((T[1]-T[0])/(Q[1]-Q[0]||1));if(q>=Q[j])return T[j]+(q-Q[j])*((T[j]-T[j-1])/(Q[j]-Q[j-1]||1));while(j-i>1){const m=(i+j)>>1;if(Q[m]<=q)i=m;else j=m}return T[i]+(q-Q[i])*(T[j]-T[i])/(Q[j]-Q[i])}}
/* which notes carry the tune: highest right-hand note of each onset (or of the only hand) */
function melodyFlags(N){const two=N.some(n=>n.h==='L'),g=new Map();N.forEach((n,i)=>{if(two&&n.h!=='R')return;const k=Math.round(n.t*96);const c=g.get(k);if(c==null||N[c].m<n.m)g.set(k,i)});const mel=new Set(g.values());
  const bass=new Set();const gl=new Map();N.forEach((n,i)=>{if(two&&n.h!=='L')return;const k=Math.round(n.t*96);const c=gl.get(k);if(c==null||N[c].m>n.m)gl.set(k,i)});gl.forEach(i=>bass.add(i));return {mel,bass,two}}
function beatWeight(q,meas,ts){let i=0;while(i+1<meas.length&&meas[i+1]<=q+1e-6)i++;const pos=q-(meas[i]||0);const [num,den]=(ts||'4/4').split('/').map(Number);const beat=4/(den||4),comp=num%3===0&&num>3;const grp=comp?beat*3:beat;
  if(Math.abs(pos)<1e-3)return 1;const half=(num*beat)/2;if(num%2===0&&Math.abs(pos-half)<1e-3)return .55;if(Math.abs(pos/grp-Math.round(pos/grp))<1e-3)return .3;if(Math.abs(pos/beat-Math.round(pos/beat))<1e-3)return .1;return -.25}
/* the model, v1 (kept for comparison) */
/* the model: returns notes in seconds with velocity, plus pedal events */
function expressModel1(N,meas,bpm,it,opt={}){const end=Math.max(...N.map(n=>n.t+n.d)),style=opt.rubato??1;const tm=rubatoMap(meas,bpm,end,style);const R=rnd(hashStr((it&&it.id)||'x'));
  const M=meas&&meas.length>1?meas:[...Array(Math.ceil(end/4)+1)].map((_,i)=>i*4);const {mel,bass,two}=melodyFlags(N);
  const slow=bpm<72,fast=bpm>132,base=slow?.44:fast?.56:.5,pl=M.length>40?8:4;
  const mIdx=q=>{let lo=0,hi=M.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(M[m]<=q+1e-6)lo=m;else hi=m}return lo};
  /* average melody pitch per phrase for contour shaping */
  const phMean=new Map();N.forEach((n,i)=>{if(!mel.has(i))return;const p=Math.floor(mIdx(n.t)/pl);const a=phMean.get(p)||[0,0];a[0]+=n.m;a[1]++;phMean.set(p,a)});
  /* register of each 16-bar section gives the long-range dynamic plan */
  const secMean=new Map();N.forEach((n,i)=>{if(!mel.has(i))return;const s=Math.floor(mIdx(n.t)/16);const a=secMean.get(s)||[0,0];a[0]+=n.m;a[1]++;secMean.set(s,a)});const allMel=[...secMean.values()].reduce((a,b)=>[a[0]+b[0],a[1]+b[1]],[0,0]);const gMean=allMel[1]?allMel[0]/allMel[1]:66;
  const out=N.map((n,i)=>{const mi=mIdx(n.t),ph=Math.floor(mi/pl),pos=((mi%pl)+(n.t-M[mi])/Math.max(1e-3,(M[mi+1]??M[mi]+4)-M[mi]))/pl;
    let v=base+.11*Math.sin(Math.PI*Math.pow(Math.min(1,Math.max(0,pos)),.85))-.035;
    const sm=secMean.get(Math.floor(mi/16));if(sm)v+=Math.max(-.05,Math.min(.06,(sm[0]/sm[1]-gMean)*.006));
    const isMel=mel.has(i),isBass=bass.has(i);
    if(isMel){v+=two?.12:.06;const pm=phMean.get(ph);if(pm)v+=Math.max(-.05,Math.min(.05,(n.m-pm[0]/pm[1])*.007));if(n.d>=1.5)v+=.03}
    else if(two&&n.h==='R')v-=.08;else if(isBass)v+=.02;else v-=.1;
    v+=.045*beatWeight(n.t,M,it&&it.ts);
    if(n.d<.2&&!isMel)v-=.02;
    v+=(R()-.5)*.045;
    /* the last two bars settle */
    if(mi>=M.length-3)v-=.04*(mi-(M.length-4));
    let t=tm(n.t);const t2=tm(n.t+n.d);let d=t2-t;
    /* melody leads the accompaniment by a breath, chords spread a little from the bass up */
    t+=isMel?-.012:isBass?-.004:.004;t+=(R()-.5)*.012;
    if(isMel){d*=1.06}else d*=.95;
    return {...n,t,d:Math.max(.05,d),v:Math.max(.16,Math.min(.94,v))}});
  const ped=PEDAL_STYLE(it)&&opt.pedal!==false?autoPedal(N,M,tm,PEDAL_STYLE(it),bpm,it&&it.ts):[];
  return {notes:out,meas:M.map(tm),ped,tm}}
/* ---------- the model, v2: each piece played the way its style asks ----------
   baroque: terraced levels, crisp detached notes, almost no rubato, no pedal; classical: clear tune over a light Alberti bass,
   small arcs; romantic: singing tune well above the rest, wide phrase swells, push-and-pull rubato, the tune leading the beat;
   impressionist: soft and blended, long pedal; ragtime: steady beat, strong oom-pah, syncopations leaned on; pop / modern /
   game and anime songs: steady tempo, verse softer and chorus fuller, soft legato accompaniment under a clear melody. */
const XSTY={
 /* baroque tuned against 58 ASAP recordings of Bach (modern pianists): they shape lines and bend time, they don't play in terraces.
    Old settings: velocity match 0.12, timing variation 15% of theirs. Now: 0.35 and 43% (the old v1 model: 0.31 and 44%). */
 baroque:{n:'باروك',base:.52,arc:.08,melB:.15,acc:-.04,beat:.03,rub:1,lead:-.004,legM:.86,legA:.8,jT:.006,jV:.03,sect:.015,terr:0,ped:0},
 classical:{n:'كلاسيكي',base:.5,arc:.09,melB:.11,acc:-.12,beat:.05,rub:.6,lead:-.01,legM:1.03,legA:.88,jT:.008,jV:.035,sect:.05,ped:1},
 beethoven:{n:'بيتهوفن',base:.5,arc:.12,melB:.13,acc:-.11,beat:.05,rub:.85,lead:-.014,legM:1.05,legA:.92,jT:.009,jV:.04,sect:.08,ped:2},
 romantic:{n:'رومانسي',base:.48,arc:.14,melB:.15,acc:-.1,beat:.035,rub:1.35,lead:-.022,legM:1.08,legA:.98,jT:.012,jV:.045,sect:.07,ped:2,agogic:1},
 impress:{n:'انطباعي',base:.41,arc:.1,melB:.1,acc:-.12,beat:.02,rub:1.1,lead:-.015,legM:1.1,legA:1.05,jT:.012,jV:.035,sect:.06,ped:2},
 rag:{n:'راغتايم',base:.55,arc:.05,melB:.07,acc:-.06,beat:.11,rub:.15,lead:-.004,legM:.92,legA:.75,jT:.005,jV:.03,sect:.04,ped:1,off:.05},
 pop:{n:'بوب',base:.5,arc:.08,melB:.13,acc:-.12,beat:.04,rub:.4,lead:-.012,legM:1.04,legA:.97,jT:.009,jV:.04,sect:.09,ped:2,chorus:1},
 modern:{n:'بيانو حديث',base:.45,arc:.12,melB:.14,acc:-.13,beat:.025,rub:.9,lead:-.016,legM:1.07,legA:1,jT:.01,jV:.04,sect:.1,ped:2,chorus:1},
 game:{n:'ألعاب وأنمي',base:.52,arc:.1,melB:.13,acc:-.1,beat:.05,rub:.5,lead:-.012,legM:1.03,legA:.95,jT:.009,jV:.04,sect:.09,ped:2,chorus:1},
 study:{n:'تمرين',base:.52,arc:.05,melB:.06,acc:-.05,beat:.05,rub:.25,lead:-.006,legM:1,legA:.95,jT:.006,jV:.025,sect:.03,ped:0}};
function styleOf(it){const by=(it&&it.by)||'',ty=it&&it.ty;
  if(ty==='s'){let g='';try{const w=WISH.find(x=>x.id===it.id);g=w&&w.g||''}catch(e){}return g==='modern'?'modern':g==='game'||g==='film'?'game':'pop'}
  if(ty==='e'||ty==='h'||ty==='f')return 'study';
  if(/باخ|هاندل|باخلبل|بيتزولد|سكارلاتي|كوبران/.test(by))return 'baroque';if(/سكوت جوبلن/.test(by)||ty==='r')return 'rag';if(/ديبوسي|رافيل|ساتي/.test(by))return 'impress';
  if(/موتسارت|هايدن/.test(by))return 'classical';if(/بيتهوفن/.test(by))return 'beethoven';return by?'romantic':'classical'}
function expressModel(N,meas,bpm,it,opt={}){if(opt.v1||!N.length)return expressModel1(N,meas,bpm,it,opt);const st=styleOf(it),P=XSTY[st];
  const end=Math.max(...N.map(n=>n.t+n.d)),tm0=rubatoMap(meas,bpm,end,(opt.rubato??1)*P.rub);const R=rnd(hashStr(((it&&it.id)||'x')+st));
  const M=meas&&meas.length>1?meas:[...Array(Math.ceil(end/4)+1)].map((_,i)=>i*4);const {mel,bass,two}=melodyFlags(N);
  const fast=bpm>132,pl=M.length>40?8:4,base=P.base+(fast?.03:0)-(bpm<60?.03:0);
  const mIdx=q=>{let lo=0,hi=M.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(M[m]<=q+1e-6)lo=m;else hi=m}return lo};
  const phMean=new Map(),phTop=new Map();N.forEach((n,i)=>{if(!mel.has(i))return;const p=Math.floor(mIdx(n.t)/pl);const a=phMean.get(p)||[0,0];a[0]+=n.m;a[1]++;phMean.set(p,a);const tp=phTop.get(p);if(tp==null||N[tp].m<n.m)phTop.set(p,i)});
  /* long-range plan: blocks of 8 bars (songs) or 16 (classical forms), louder where the tune sits higher and the texture is fuller */
  const BL=P.chorus?8:16,blk=new Map();N.forEach((n,i)=>{const b=Math.floor(mIdx(n.t)/BL);const a=blk.get(b)||{n:0,p:0,c:0};a.n++;if(mel.has(i)){a.p+=n.m;a.c++}blk.set(b,a)});
  const bs=[...blk.entries()].map(([b,a])=>({b,d:a.n,p:a.c?a.p/a.c:0})),mu=k=>bs.reduce((s,x)=>s+x[k],0)/Math.max(1,bs.length),sdv=k=>{const m=mu(k);return Math.sqrt(bs.reduce((s,x)=>s+(x[k]-m)**2,0)/Math.max(1,bs.length))||1};
  const md=mu('d'),sd=sdv('d'),mp=mu('p'),sp=sdv('p'),lvl=new Map();bs.forEach(x=>{let z=(P.chorus?.6:.3)*(x.d-md)/sd+(P.chorus?.4:.7)*(x.p-mp)/sp;z=Math.max(-1.5,Math.min(1.5,z));if(P.terr)z=Math.round(z);lvl.set(x.b,z*P.sect)});
  /* romantic agogic: the high point of each phrase arrives a breath late */
  const late=new Map();if(P.agogic)phTop.forEach(i=>{const q=N[i].t;late.set(Math.round(q*96),.028)});
  const lateQ=[...late.keys()].map(k=>k/96).sort((a,b)=>a-b);const tm=q=>{let t=tm0(q);for(const q0 of lateQ){if(q>=q0-1e-6)t+=.028;else break}return t};
  /* timing feel: one clock that wanders gently for both hands (each onset follows the last one, it does not jump about), never more than
     about 3% of the gap to the nearest note, so a fast run stays even; the tune leads only when something else sounds with it.
     Before this every note got its own random nudge of up to ±9–12 ms, and a fast 16th-note line sounded like it was stumbling. */
  const RT=rnd(hashStr(((it&&it.id)||'x')+st+':t')),okey=n=>Math.round(n.t*96),grpN=new Map();N.forEach(n=>{const k=okey(n);grpN.set(k,(grpN.get(k)||0)+1)});
  const onK=[...grpN.keys()].sort((a,b)=>a-b),jit=new Map();{let w=0;onK.forEach((k,i)=>{w=Math.max(-1.5,Math.min(1.5,.7*w+.714*(RT()-.5)*2));const q=k/96,
    gap=Math.min(i>0?tm(q)-tm(onK[i-1]/96):9,i+1<onK.length?tm(onK[i+1]/96)-tm(q):9);jit.set(k,w*Math.min(P.jT,.03*Math.max(0,gap)))})}
  const out=N.map((n,i)=>{const mi=mIdx(n.t),ph=Math.floor(mi/pl),pos=((mi%pl)+(n.t-M[mi])/Math.max(1e-3,(M[mi+1]??M[mi]+4)-M[mi]))/pl;
    let v=base+P.arc*Math.sin(Math.PI*Math.pow(Math.min(1,Math.max(0,pos)),.85))-P.arc*.32+(lvl.get(Math.floor(mi/BL))||0);
    const isMel=mel.has(i),isBass=bass.has(i);
    if(isMel){v+=two?P.melB:P.melB*.55;const pm=phMean.get(ph);if(pm)v+=Math.max(-.06,Math.min(.06,(n.m-pm[0]/pm[1])*.0075*(P.arc/.1)));if(n.d>=1.5)v+=.03;if(P.off&&n.d>=.5&&Math.abs((n.t-M[mi])%1)>.2)v+=P.off}
    else if(two&&n.h==='R')v+=P.acc;else if(isBass)v+=.02;else v+=P.acc-.02;
    v+=P.beat*beatWeight(n.t,M,it&&it.ts);if(n.d<.2&&!isMel)v-=.02;v+=(R()-.5)*2*P.jV;
    if(mi>=M.length-3)v-=.04*(mi-(M.length-4));
    let t=tm(n.t);const t2=tm(n.t+n.d);let d=t2-t;const k=okey(n),many=grpN.get(k)>1;if(many)t-=isMel?0:isBass?P.lead*.7:P.lead*1.3;/* same gap as before (tune ahead of the rest), but the tune stays on the clock and the others sit a breath behind it, so a running line does not hiccup at every chord */
    /* R() is still drawn here (it used to be the per-note nudge) so every piece keeps exactly the loudness it had */
    R();t+=jit.get(k)||0;if(many&&!isMel)t+=(RT()-.5)*.003;
    d*=isMel?P.legM:P.legA;return {...n,t,d:Math.max(.05,d),v:Math.max(.16,Math.min(.94,v))}});
  const ps=PEDAL_STYLE(it)===0?0:Math.min(P.ped,2),pst=ps&&st==='beethoven'&&bpm>=96?1:ps;
  const ped=pst&&opt.pedal!==false?autoPedal(N,M,tm,pst,bpm,it&&it.ts):[];return {notes:out,meas:M.map(tm),ped,tm,style:st}}
window.styleOf=styleOf;window.XSTY=XSTY;
/* harmonic pedalling: change with the bass/harmony, lift through scale runs and rests */
/* pedal segments follow the metre: half a bar in 4/4, the whole bar in a fast 3/4 (a waltz bass has to ring through it), the dotted beat in 6/8 and 12/8 */
function autoPedal(N,M,tm,style,bpm,ts){const ev=[];const [tn,td]=(ts||'4/4').split('/').map(Number),bq=4/(td||4),comp=tn%3===0&&tn>3;
  const beatsPer=comp?bq*3:tn===3?(bpm<80?bq:bq*3):(bpm<80?bq:bq*2);const segs=[];
  M.forEach((s,i)=>{const e=M[i+1]??s+4;const len=e-s;const parts=Math.max(1,Math.round(len/beatsPer));for(let k=0;k<parts;k++)segs.push([s+k*len/parts,s+(k+1)*len/parts])});
  let prev=null,down=false;const PC=a=>new Set(a.map(n=>n.m%12));
  segs.forEach(([a,b])=>{const inS=N.filter(n=>n.t>=a-1e-4&&n.t<b-1e-4);const sounding=N.some(n=>n.t<b&&n.t+n.d>a);
    if(!inS.length&&!sounding){if(down){ev.push({t:tm(a),on:false});down=false}prev=null;return}
    /* a stepwise run inside one hand: pedal would blur it */
    const R=inS.filter(n=>n.h==='R').sort((x,y)=>x.t-y.t);let steps=0;for(let i=1;i<R.length;i++)if(Math.abs(R[i].m-R[i-1].m)<=2&&R[i].t>R[i-1].t)steps++;
    const runny=steps>=5&&steps/(b-a)>=3;
    /* the bass is what the left hand plays or still holds here; a right-hand run over a held chord isn't a new bass */
    const bassN=inS.filter(n=>n.h==='L').concat(N.filter(n=>n.h==='L'&&n.t<a-1e-4&&n.t+n.d>a+.05)).sort((x,y)=>x.m-y.m)[0]||inS.slice().sort((x,y)=>x.m-y.m)[0];
    const pcs=PC(inS);let change=true;
    /* the harmony: the bass, and the notes held long enough to count (an arpeggio's passing notes and quick melody don't) */
    const longPc=new Set(inS.filter(n=>n.h==='L'||n.d>=.9*bq).map(n=>n.m%12));
    if(prev){const inter=[...pcs].filter(x=>prev.pcs.has(x)).length,uni=new Set([...pcs,...prev.pcs]).size;
      const sameBass=bassN&&prev.bass!=null&&bassN.m%12===prev.bass%12;
      /* same bass: only a real clash (a semitone against what is still ringing) asks for a new pedal. Before, an arpeggio's two
         halves (B F# | B C#) counted as a new chord, so the pedal lifted mid-bar and the bass and the pattern were cut short */
      /* only what the keys already let go of rings on the pedal: those are the notes that can clash (a note still held sounds anyway) */
      const rel=new Set((prev.notes||[]).filter(n=>n.t+n.d<=a+.02).map(n=>n.m%12));const clash=[...longPc].some(x=>[...rel].some(y=>{const d=((x-y)%12+12)%12;return d===1||d===11}));
      change=sameBass?(inter/uni<.5&&clash):true}
    const want=!runny&&(style===2||(b-a)>=1.5||bpm<90);
    if(!want){if(down){ev.push({t:tm(a)+.01,on:false});down=false}prev={pcs,long:longPc,notes:inS,bass:bassN?bassN.m:null};return}
    if(!down){ev.push({t:tm(a)+.08,on:true});down=true}
    else if(change){const t=tm(a);ev.push({t:t+.015,on:false});ev.push({t:t+.11,on:true})}
    /* a bass line walking by step inside one pedal (F then E, or a passing note) turns to mud: change on the new bass note */
    const low=inS.filter(n=>n.m<55).sort((x,y)=>x.t-y.t);for(let i=1;i<low.length;i++){const dm=Math.abs(low[i].m-low[i-1].m);if((dm===1||dm===2)&&low[i].t-low[i-1].t>=.25&&low[i].t>a+.05){const t=tm(low[i].t);ev.push({t:t+.015,on:false});ev.push({t:t+.11,on:true})}}
    prev={pcs,long:longPc,notes:change||!prev?inS:prev.notes.concat(inS),bass:bassN?bassN.m:null}});
  if(down){const last=Math.max(...N.map(n=>n.t+n.d));ev.push({t:tm(last)+.6,on:false})}
  return ev}
/* a recorded human performance mapped onto these notes (full or simplified version) */
function expressHuman(N,meas,P,it){const W=warpOf(P.w),pn=P.n;const out=[];
  const near=(h,q)=>{let best=null,bd=9;for(const n of N){if(n.i==null||n.h!==h)continue;const r=pn[n.i];if(!r||r[2]<0)continue;const dd=Math.abs(n.t-q);if(dd<bd){bd=dd;best=r[2]}if(n.t>q+4)break}return best};
  N.forEach(n=>{const r=n.i!=null?pn[n.i]:null;if(r&&r[2]>=0){let d=r[1]/1000;const sd=W(n.t+n.d)-W(n.t);if(n.simp)d=Math.max(Math.min(d,sd),sd*.9);out.push({...n,t:r[0]/1000,d:Math.max(.04,d),v:r[2]/127})}
    else{const t=W(n.t);const v=near(n.h,n.t);out.push({...n,t,d:Math.max(.05,W(n.t+n.d)-t),v:v?v/127:.45})}});
  const ped=[];let on=false;(P.pd||[]).forEach(([ms,val])=>{ped.push({t:ms/1000,on:val>=64,val});on=val>=64});
  const soft=(P.sf||[]).map(([ms,val])=>({t:ms/1000,val}));
  return {notes:out,meas:(meas||[]).map(W),ped,soft,tm:W}}
window.expressModel=expressModel;window.expressHuman=expressHuman;window.humData=humData;
