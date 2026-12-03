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
/* the model: returns notes in seconds with velocity, plus pedal events */
function expressModel(N,meas,bpm,it,opt={}){const end=Math.max(...N.map(n=>n.t+n.d)),style=opt.rubato??1;const tm=rubatoMap(meas,bpm,end,style);const R=rnd(hashStr((it&&it.id)||'x'));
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
  const ped=PEDAL_STYLE(it)&&opt.pedal!==false?autoPedal(N,M,tm,PEDAL_STYLE(it),bpm):[];
  return {notes:out,meas:M.map(tm),ped,tm}}
/* harmonic pedalling: change with the bass/harmony, lift through scale runs and rests */
function autoPedal(N,M,tm,style,bpm){const ev=[];const beatsPer=bpm<80?1:2;const segs=[];
  M.forEach((s,i)=>{const e=M[i+1]??s+4;const len=e-s;const parts=Math.max(1,Math.round(len/beatsPer));for(let k=0;k<parts;k++)segs.push([s+k*len/parts,s+(k+1)*len/parts])});
  let prev=null,down=false;const PC=a=>new Set(a.map(n=>n.m%12));
  segs.forEach(([a,b])=>{const inS=N.filter(n=>n.t>=a-1e-4&&n.t<b-1e-4);const sounding=N.some(n=>n.t<b&&n.t+n.d>a);
    if(!inS.length&&!sounding){if(down){ev.push({t:tm(a),on:false});down=false}prev=null;return}
    /* a stepwise run inside one hand: pedal would blur it */
    const R=inS.filter(n=>n.h==='R').sort((x,y)=>x.t-y.t);let steps=0;for(let i=1;i<R.length;i++)if(Math.abs(R[i].m-R[i-1].m)<=2&&R[i].t>R[i-1].t)steps++;
    const runny=steps>=5&&steps/(b-a)>=3;
    const bassN=inS.filter(n=>n.h==='L').sort((x,y)=>x.m-y.m)[0]||inS.slice().sort((x,y)=>x.m-y.m)[0];
    const pcs=PC(inS);let change=true;if(prev){const inter=[...pcs].filter(x=>prev.pcs.has(x)).length,uni=new Set([...pcs,...prev.pcs]).size;change=(bassN&&prev.bass!=null&&bassN.m%12!==prev.bass%12)||inter/uni<.5}
    const want=!runny&&(style===2||(b-a)>=1.5||bpm<90);
    if(!want){if(down){ev.push({t:tm(a)+.01,on:false});down=false}prev={pcs,bass:bassN?bassN.m:null};return}
    if(!down){ev.push({t:tm(a)+.08,on:true});down=true}
    else if(change){const t=tm(a);ev.push({t:t+.015,on:false});ev.push({t:t+.11,on:true})}
    prev={pcs,bass:bassN?bassN.m:null}});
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
