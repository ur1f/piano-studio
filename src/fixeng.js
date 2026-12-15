/* ---------- «راجع عزفتي»: the engine that finds wrong presses in a take (no DOM here; tools/pfix/pfix.py is its twin) ----------
   take = {notes:[{id,t,off,d,m,v}], ped:[[t,on]]}   ref = {notes:[{b,d,m,h}]} (b in beats or seconds: only the order matters)
   Each case: {kind:'extra'|'missed'|'pedal', conf:'high'|'mid'|'low'|'info', t, m, fix:{do:'delete'|'replace'|'add'|'repedal'|'drop', ...}}
   'high' = marked and accepted while the take plays on; 'mid' = the take stops and asks. */
const FIXE=(()=>{
const NAMES=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];const nname=m=>NAMES[m%12]+(Math.floor(m/12)-1);
const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),k=s.length>>1;return s.length%2?s[k]:(s[k-1]+s[k])/2};
const lowerBound=(a,x)=>{let lo=0,hi=a.length;while(lo<hi){const mid=(lo+hi)>>1;if(a[mid]<x)lo=mid+1;else hi=mid}return lo};
function takeGroups(notes,win=.035){const s=[...notes].sort((a,b)=>a.t-b.t||a.m-b.m),G=[];
  s.forEach(n=>{const g=G[G.length-1];if(g&&n.t-g.t0<win)g.n.push(n);else G.push({t0:n.t,n:[n]})});
  G.forEach(g=>{g.t=g.n.reduce((a,n)=>a+n.t,0)/g.n.length;g.ps=[...new Set(g.n.map(n=>n.m))].sort((a,b)=>a-b)});return G}
function refGroups(notes){const G=[];notes.forEach(n=>{const g=G[G.length-1];if(g&&Math.abs(n.b-g.b)<1e-6)g.n.push(n);else G.push({b:n.b,n:[n]})});
  G.forEach(g=>{g.ps=[...new Set(g.n.map(n=>n.m))].sort((a,b)=>a-b)});return G}
/* pitch sets as 4×32-bit masks */
const mask=ps=>{const k=new Uint32Array(4);ps.forEach(m=>{k[m>>5]|=1<<(m&31)});return k};
const pop=x=>{x-=(x>>>1)&0x55555555;x=(x&0x33333333)+((x>>>2)&0x33333333);return(((x+(x>>>4))&0xF0F0F0F)*0x1010101)>>>24};
function costRow(a,na,RM,RN,out){for(let j=0;j<RN.length;j++){const b=RM[j];const i=pop(a[0]&b[0])+pop(a[1]&b[1])+pop(a[2]&b[2])+pop(a[3]&b[3]);out[j]=1-2*i/Math.max(1,na+RN[j])}}
/* subsequence DTW over one window of take groups; steps (1,1) (1,2) (2,1) and a penalised (1,0) */
function sdtw(C,n,m){const INF=1e9,D=[],L=[],P=[];D[0]=Float64Array.from(C[0]);L[0]=new Float64Array(m).fill(1);P[0]=new Int8Array(m);
  for(let i=1;i<n;i++){const d=new Float64Array(m).fill(INF),l=new Float64Array(m).fill(1),p=new Int8Array(m);
    for(let j=0;j<m;j++){let best=INF,bl=1,bk=3,c,ln;
      if(j>=1){c=D[i-1][j-1];ln=L[i-1][j-1];if(c/ln<best/bl){best=c;bl=ln;bk=0}}
      if(j>=2){c=D[i-1][j-2]+C[i][j-1];ln=L[i-1][j-2]+1;if(c/ln<best/bl){best=c;bl=ln;bk=1}}
      if(i>=2&&j>=1){c=D[i-2][j-1]+C[i-1][j];ln=L[i-2][j-1]+1;if(c/ln<best/bl){best=c;bl=ln;bk=2}}
      c=D[i-1][j]+.3;ln=L[i-1][j];if(c/ln<best/bl){best=c;bl=ln;bk=3}
      d[j]=best+C[i][j];l[j]=bl+1;p[j]=bk}
    D[i]=d;L[i]=l;P[i]=p}
  let j=0,bv=INF;for(let k=0;k<m;k++){const v=D[n-1][k]/L[n-1][k];if(v<bv){bv=v;j=k}}
  const path=new Map();let i=n-1;while(i>=0){path.set(i,j);if(i===0)break;const k=P[i][j];
    if(k===0){i--;j--}else if(k===1){i--;j-=2}else if(k===2){path.set(i-1,Math.max(0,j-1));i-=2;j--}else i--;j=Math.max(j,0)}
  return {path,cost:bv}}
function align(TG,RG,W=40,step=20){const RM=RG.map(g=>mask(g.ps)),RN=RG.map(g=>g.ps.length),m=RG.length,n=TG.length;
  const C=TG.map(g=>{const r=new Float32Array(m);costRow(mask(g.ps),g.ps.length,RM,RN,r);return r});
  const best=new Map();const starts=[];for(let s=0;s<=Math.max(0,n-W);s+=step)starts.push(s);if(!starts.length)starts.push(0);if(starts[starts.length-1]+W<n)starts.push(Math.max(0,n-W));
  starts.forEach(s=>{const e=Math.min(n,s+W),{path,cost}=sdtw(C.slice(s,e),e-s,m);
    path.forEach((j,i)=>{const gi=s+i,centr=Math.abs(i-(e-s)/2),o=best.get(gi);if(!o||cost<o.c||(cost===o.c&&centr<o.z))best.set(gi,{j,c:cost,z:centr})})});
  return {map:best,C}}
function makeMap(pairs){if(pairs.length<2)return null;const P=[...pairs].sort((a,b)=>a[0]-b[0]),bs=P.map(p=>p[0]),tt=P.map(p=>p[1]);
  const fit=(x,y)=>{const n=x.length,mx=x.reduce((a,b)=>a+b,0)/n,my=y.reduce((a,b)=>a+b,0)/n;let sxy=0,sxx=0;for(let i=0;i<n;i++){sxy+=(x[i]-mx)*(y[i]-my);sxx+=(x[i]-mx)**2}const a=sxx>1e-12?sxy/sxx:0;return [a,my-a*mx]};
  return b=>{const k=lowerBound(bs,b),lo=Math.max(0,k-8),hi=Math.min(bs.length,k+8);let x=bs.slice(lo,hi),y=tt.slice(lo,hi);
    if(Math.max(...x)-Math.min(...x)<1e-6)return median(y);let a,c;
    for(let it=0;it<2;it++){[a,c]=fit(x,y);const r=x.map((xx,i)=>Math.abs(y[i]-(a*xx+c))),thr=Math.max(.12,median(r)*3),keep=r.map(v=>v<thr);const nk=keep.filter(Boolean).length;
      if(nk<3||nk===keep.length)break;x=x.filter((_,i)=>keep[i]);y=y.filter((_,i)=>keep[i])}
    return a*b+c}}
function analyze(take,ref){const notes=take.notes;notes.forEach(n=>{delete n.ref;delete n.rj});
  const TG=takeGroups(notes),RG=refGroups(ref.notes);if(!TG.length||!RG.length)return {cases:[],matched:0,total:notes.length,fit:0};
  const {map,C}=align(TG,RG);TG.forEach((g,i)=>{const a=map.get(i);g.j=a?a.j:null;g.lc=a?C[i][a.j]:1});
  TG.forEach((g,i)=>{let s=0,c=0;for(let k=Math.max(0,i-6);k<Math.min(TG.length,i+7);k++){s+=TG[k].lc;c++}g.rel=1-s/c});
  /* passes: a jump back (repeat, restart) or far ahead (skip) starts a new one */
  let passes=[],cur=[];TG.forEach((g,i)=>{if(g.j==null)return;if(cur.length){const pj=TG[cur[cur.length-1]].j;if(g.j<pj-4||g.j>pj+30){passes.push(cur);cur=[]}}cur.push(i)});if(cur.length)passes.push(cur);
  const merged=[];passes.forEach(p=>{if(merged.length&&p.length<4)merged[merged.length-1].push(...p);else merged.push(p)});passes=merged;
  const vmed=median(notes.map(n=>n.v)),byId=new Map(notes.map(n=>[n.id,n]));const missed=[];
  passes.forEach(P=>{const js=P.map(i=>TG[i].j),j0=Math.max(0,Math.min(...js)-1),j1=Math.min(RG.length-1,Math.max(...js)+1);const pn=P.flatMap(i=>TG[i].n);let used=new Set();
    for(const radius of [0,1,2,3])P.forEach(i=>{const g=TG[i];g.n.forEach(n=>{if(n.ref)return;for(const dj of radius?[-radius,radius]:[0]){const j=g.j+dj;if(j<0||j>=RG.length)continue;
      const hit=RG[j].n.find(r=>r.m===n.m&&!used.has(r));if(hit){used.add(hit);n.ref=hit;n.rj=j;break}}})});
    const first=new Set(pn.filter(n=>n.ref).map(n=>n.ref.b+'|'+n.ref.m+'|'+n.id));
    const f=makeMap(pn.filter(n=>n.ref).map(n=>[n.ref.b,n.t]));pn.forEach(n=>{delete n.ref;delete n.rj});if(!f)return;
    const byM=new Map();pn.forEach(n=>{if(!byM.has(n.m))byM.set(n.m,[]);byM.get(n.m).push(n)});const cand=[],teOf=new Map();
    for(let j=j0;j<=j1;j++)RG[j].n.forEach(r=>{const te=f(r.b);teOf.set(r,te);(byM.get(r.m)||[]).forEach(n=>{const dt=Math.abs(n.t-te);if(dt<.35){const pen=(n.d<.09&&n.v<.6*vmed)?.04:0,bonus=first.has(r.b+'|'+r.m+'|'+n.id)?.12:0;cand.push([dt+pen-bonus,r,n,j])}})});
    cand.sort((a,b)=>a[0]-b[0]);used=new Set();const takenN=new Set();cand.forEach(([,r,n,j])=>{if(used.has(r)||takenN.has(n))return;used.add(r);takenN.add(n);n.ref=r;n.rj=j});
    const tA=Math.min(...pn.map(n=>n.t))-.1,tB=Math.max(...pn.map(n=>n.t))+.1;const allr=[];for(let j=j0;j<=j1;j++)RG[j].n.forEach(r=>allr.push([teOf.get(r),r.h,used.has(r)]));
    for(let j=j0;j<=j1;j++)RG[j].n.forEach(r=>{if(used.has(r))return;const te=teOf.get(r);if(te<tA||te>tB)return;
      const same=allr.filter(([t2,h2])=>h2===r.h&&Math.abs(t2-te)<2),frac=same.filter(x=>x[2]).length/Math.max(1,same.length);
      missed.push({m:r.m,b:r.b,d:r.d,h:r.h,t:te,j,arr:frac<.8})})});
  const ts=notes.map(n=>n.t),gof=new Map();TG.forEach(g=>g.n.forEach(n=>gof.set(n.id,g)));const cases=[];
  notes.filter(n=>!n.ref).forEach(n=>{const lo=lowerBound(ts,n.t-.08),hi=lowerBound(ts,n.t+.08001),near=[];for(let k=lo;k<hi;k++)if(notes[k]!==n)near.push(notes[k]);
    const nearOk=near.filter(x=>x.ref),g=gof.get(n.id),reasons=[];let score=0,fix=null,sub=null;
    missed.forEach(mm=>{if(mm.used!=null||mm.t==null)return;if(Math.abs(mm.m-n.m)<=2&&Math.abs(mm.t-n.t)<.18&&(!sub||Math.abs(mm.t-n.t)<Math.abs(sub.t-n.t)))sub=mm});
    if(sub){reasons.push('sub');score+=3;fix={do:'replace',m:sub.m,name:nname(sub.m)};sub.used=n.id}
    if(nearOk.some(x=>[1,2].includes(Math.abs(x.m-n.m)))){reasons.push('neighbour');score+=2}
    if(notes.some(x=>x.m===n.m&&n.t-x.t>0&&n.t-x.t<.15)){reasons.push('double');score+=2}
    if(n.d<.09){reasons.push('short');score+=1}if(n.v<.6*vmed){reasons.push('soft');score+=1}
    const oct=nearOk.some(x=>Math.abs(x.m-n.m)===12);if(oct)reasons.push('octave');
    const lo2=lowerBound(ts,n.t-2),hi2=lowerBound(ts,n.t+2.0001);let tot=0,ok=0;for(let k=lo2;k<hi2;k++)if(notes[k]!==n){tot++;if(notes[k].ref)ok++}const frac=ok/Math.max(1,tot);
    if(frac>=.85&&score<2){reasons.push('alone');score=2}if(g.rel<.45)reasons.push('unsure');
    let conf=score>=3&&g.rel>=.45&&frac>=.6?'high':score>=2?'mid':'low';if(oct&&!sub&&score<3)conf='low';
    cases.push({kind:'extra',note:n.id,m:n.m,name:nname(n.m),t:n.t,d:n.d,v:n.v,reasons,conf,g:g,fix:fix||{do:'delete'}})});
  const subsByG=new Map();cases.forEach(c=>{if(c.reasons.includes('sub')){if(!subsByG.has(c.g))subsByG.set(c.g,[]);subsByG.get(c.g).push(c)}});
  subsByG.forEach(cs=>{if(cs.length>=3)cs.forEach(c=>{c.conf='mid';c.reasons.push('chord')})});cases.forEach(c=>delete c.g);
  const tF=notes[0].t-.1,tL=notes[notes.length-1].t+.1;
  missed.forEach(mm=>{if(mm.used!=null||mm.t==null||mm.t<tF||mm.t>tL||mm.arr)return;cases.push({kind:'missed',m:mm.m,name:nname(mm.m),t:mm.t,b:mm.b,d:mm.d,h:mm.h,conf:'info',fix:{do:'add'}})});
  cases.sort((a,b)=>a.t-b.t);const matched=notes.filter(n=>n.ref).length;return {cases,matched,total:notes.length,fit:matched/Math.max(1,notes.length)}}
/* no reference: only the clear slips */
function heuristic(take){const notes=take.notes,ts=notes.map(n=>n.t),vmed=median(notes.map(n=>n.v)),cases=[];
  notes.forEach(n=>{const lo=lowerBound(ts,n.t-.06),hi=lowerBound(ts,n.t+.06001),near=[];for(let k=lo;k<hi;k++)if(notes[k]!==n)near.push(notes[k]);
    const nb=near.filter(x=>[1,2].includes(Math.abs(x.m-n.m))&&x.v>n.v*1.4),reasons=[];let score=0;
    if(nb.length){reasons.push('neighbour');score+=2}if(n.d<.09){reasons.push('short');score+=1}if(n.v<.55*vmed){reasons.push('soft');score+=1}
    if(notes.some(x=>x.m===n.m&&n.t-x.t>0&&n.t-x.t<.08)){reasons.push('double');score+=2}
    if(score>=3){const strong=nb.length&&n.d<.07&&n.v<.4*Math.max(...nb.map(x=>x.v));cases.push({kind:'extra',note:n.id,m:n.m,name:nname(n.m),t:n.t,d:n.d,v:n.v,reasons,conf:strong?'high':'mid',fix:{do:'delete'}})}});
  return {cases,matched:null,total:notes.length,fit:null}}
/* pedal: a tap (down for a blink) and a blur (held through a bass step, old notes clashing a semitone with the new chord) */
function pedal(take){const ped=[...take.ped].sort((a,b)=>a[0]-b[0]),notes=[...take.notes].sort((a,b)=>a.t-b.t),spans=[];let down=null;
  ped.forEach(([t,v])=>{if(v&&down==null)down=t;else if(!v&&down!=null){spans.push([down,t]);down=null}});if(down!=null)spans.push([down,notes.length?notes[notes.length-1].off:down+1]);
  const cases=[];spans.forEach(([a,b])=>{if(b-a<.05&&a>.3)cases.push({kind:'pedal',what:'tap',t:a,conf:'mid',fix:{do:'drop',down:a,up:b}})});
  const G=takeGroups(notes);spans.forEach(([a,b])=>{let last=a,bass=null;G.forEach(g=>{if(!(g.t>a+.12&&g.t<b-.08))return;const lo=g.ps[0];if(bass==null){bass=lo;return}
    if(lo>=60||lo%12===bass%12)return;
    const rel=notes.filter(n=>n.t>=last-.02&&n.t<g.t-.05&&n.off<g.t-.03),old=new Set(rel.map(n=>n.m%12)),oldBass=new Set(rel.filter(n=>n.m<60&&n.m<=bass+7).map(n=>n.m%12));
    const nw=new Set(notes.filter(n=>n.t>=g.t-.02&&n.t<g.t+.3).map(n=>n.m%12));let clash=0;old.forEach(x=>nw.forEach(y=>{if([1,11].includes(((x-y)%12+12)%12))clash++}));
    const bclash=[...oldBass].some(x=>[1,11,2,10].includes(((x-lo)%12+12)%12));
    if(bclash&&clash>=2&&g.t-last>1&&nw.size>=2){const firstOff=Math.min(...g.n.map(n=>n.off));const dn=Math.max(g.t+.03,Math.min(g.t+.06,firstOff-.02));cases.push({kind:'pedal',what:'blur',t:g.t,clash,conf:'mid',fix:{do:'repedal',up:g.t-.005,down:dn}});last=g.t}
    bass=lo})});return cases.sort((a,b)=>a.t-b.t)}

/* ---- the wrong-press model (no reference needed): features mirror tools/pfix/feats.py, trees from tools/pfix/fit_model.py ---- */
const KMAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],KMIN=[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const corr=(a,b)=>{const n=a.length,ma=a.reduce((x,y)=>x+y,0)/n,mb=b.reduce((x,y)=>x+y,0)/n;let sab=0,saa=0,sbb=0;for(let i=0;i<n;i++){sab+=(a[i]-ma)*(b[i]-mb);saa+=(a[i]-ma)**2;sbb+=(b[i]-mb)**2}return saa>0&&sbb>0?sab/Math.sqrt(saa*sbb):NaN};
const roll=(P,r)=>P.map((_,i)=>P[((i-r)%12+12)%12]);
function feats(notes){const n=notes.length,T=notes.map(x=>x.t),D=notes.map(x=>x.d),M=notes.map(x=>x.m),V=notes.map(x=>+x.v),OFF=T.map((t,i)=>t+D[i]);const F=[];
  const G=[];let cur=[],t0=null;T.forEach((t,i)=>{if(cur.length&&t-t0<.035)cur.push(i);else{if(cur.length)G.push(cur);cur=[i];t0=t}});if(cur.length)G.push(cur);
  const gof=new Int32Array(n);G.forEach((g,gi)=>g.forEach(i=>gof[i]=gi));const top=G.map(g=>Math.max(...g.map(i=>M[i])));
  const ctx=new Map(),keys=G.map((g,gi)=>{if(gi>=3&&gi+3<G.length){const k=top.slice(gi-3,gi).concat(top.slice(gi+1,gi+4)).join(',');if(!ctx.has(k))ctx.set(k,[]);ctx.get(k).push(gi);return k}return null});
  const gsets=G.map(g=>new Set(g.map(i=>M[i])));const lastOn=new Map(),lastOff=new Map();
  for(let i=0;i<n;i++){const t=T[i],m=M[i],v=V[i],d=D[i],f=new Array(19).fill(0);
    const lo=lowerBound(T,t-1.5),hi=lowerBound(T,t+1.5),idx=[];for(let k=lo;k<hi;k++)if(k!==i)idx.push(k);
    const vm=idx.length?median(idx.map(k=>V[k])):v,dm=idx.length?median(idx.map(k=>D[k])):d;
    f[0]=Math.min(d,2);f[1]=Math.log((v+1)/(vm+1));const g=G[gof[i]],others=g.filter(k=>k!==i);f[2]=v/Math.max(Math.max(...g.map(k=>V[k])),1);
    const lo2=lowerBound(T,t-.06),hi2=lowerBound(T,t+.06),nb=[];for(let k=lo2;k<hi2;k++)if(k!==i&&[1,2].includes(Math.abs(M[k]-m))&&V[k]>=v)nb.push(k);
    if(nb.length){const k=nb.reduce((a,b)=>Math.abs(T[b]-t)<Math.abs(T[a]-t)?b:a);f[3]=1;f[4]=v/Math.max(V[k],1);f[5]=Math.abs(T[k]-t)}else{f[4]=1;f[5]=.1}
    f[6]=lastOff.has(m)?Math.min(1,t-lastOff.get(m)):1;f[7]=lastOn.has(m)?Math.min(1,t-lastOn.get(m)):1;lastOn.set(m,t);lastOff.set(m,OFF[i]);
    const lo3=lowerBound(T,t-3),hi3=lowerBound(T,t+3);const h=new Array(12).fill(0);let any=false;for(let k=lo3;k<hi3;k++)if(k!==i){h[M[k]%12]+=Math.min(D[k],1)+.1;any=true}
    if(any){const hs=h.reduce((a,b)=>a+b,0);f[8]=h[m%12]/hs;let best=-2,bk=[0,0];for(let r=0;r<12;r++)for(const [mode,P] of [[0,KMAJ],[1,KMIN]]){const c=corr(h,roll(P,r));if(c>best){best=c;bk=[r,mode]}}
      const P=roll(bk[1]===0?KMAJ:KMIN,bk[0]),pmin=Math.min(...P),pmax=Math.max(...P);f[9]=(P[m%12]-pmin)/(pmax-pmin);f[18]=h[m%12]<1e-9?1:0}else{f[8]=0;f[9]=.5;f[18]=0}
    f[10]=g.length;const ps=[...g.map(k=>M[k])].sort((a,b)=>a-b);f[11]=ps.length===1?.5:ps.indexOf(m)/(ps.length-1);f[12]=others.length?Math.min(...others.map(k=>Math.abs(M[k]-m)),12):12;
    const k_=keys[gof[i]];if(k_!=null){const reps=ctx.get(k_).filter(gj=>Math.abs(gj-gof[i])>3);f[13]=Math.min(reps.length,5);f[14]=reps.length?reps.filter(gj=>gsets[gj].has(m)).length/reps.length:.5}else{f[13]=0;f[14]=.5}
    const lo4=lowerBound(T,t-1),hi4=lowerBound(T,t+1);f[15]=(hi4-lo4)/2;f[16]=Math.log((d+.02)/(dm+.02));
    const lo5=lowerBound(T,t-4);let cl=0;for(let k=lo5;k<i;k++)if(OFF[k]>t+.03&&[1,11].includes(((M[k]-m)%12+12)%12)&&V[k]>=v*.8)cl++;f[17]=Math.min(cl,3);
    F.push(f)}
  return F}
function modelP(f,MD){let raw=MD.init;for(const tr of MD.trees){let i=0;while(tr[i][2]!==-1){i=Math.fround(f[tr[i][0]])<=tr[i][1]?tr[i][2]:tr[i][3]}raw+=MD.lr*tr[i][4]}return 1/(1+Math.exp(-raw))}
/* the model's say on every note: [p] in note order (notes sorted by t, m) */
function scoreNotes(take,MD){const N=[...take.notes].sort((a,b)=>a.t-b.t||a.m-b.m),F=feats(N);N.forEach((n,i)=>{n.p=modelP(F[i],MD)});return N}
/* identification against the library index (tools/pfix/build_idx.py: per piece, 16-bit hashes of melody and bass 4-grams) */
const h16=(tag,a)=>{let h=2166136261^tag;for(const x of a){h^=x;h=Math.imul(h,16777619)>>>0}return((h>>>16)^h)&0xffff};
function takeGrams(take){const G=takeGroups(take.notes),mel=G.map(g=>g.ps[g.ps.length-1]),bas=G.map(g=>g.ps[0]),out=new Set();
  for(let i=0;i+3<mel.length;i++)out.add(h16(1,mel.slice(i,i+4)));for(let i=0;i+3<bas.length;i++)out.add(h16(2,bas.slice(i,i+4)));return out}
function identify(take,IDX,top=5){const q=takeGrams(take);if(!q.size)return [];const df=new Uint32Array(65536);const N=IDX.ids.length,sc=new Float64Array(N);
  for(let p=0;p<N;p++){const a=IDX.off[p],b=IDX.off[p+1];for(let k=a;k<b;k++)df[IDX.g[k]]++}
  let tot=0;const w=new Map();q.forEach(g=>{const v=Math.max(0,Math.log(N/(1+df[g])));w.set(g,v);tot+=v});
  for(let p=0;p<N;p++){const a=IDX.off[p],b=IDX.off[p+1];let s=0;for(let k=a;k<b;k++){const v=w.get(IDX.g[k]);if(v)s+=v}sc[p]=(s-tot*(b-a)/65536)/Math.max(tot,1e-9)}
  return [...sc.keys()].sort((a,b)=>sc[b]-sc[a]).slice(0,top).map(p=>({id:IDX.ids[p],s:sc[p]}))}
/* a recording's events -> take */
function fromRec(r){const open=new Map(),notes=[],ped=[];r.ev.forEach(([t,k,a,v],idx)=>{t/=1000;
    if(k===1){if(open.has(a)){const n=open.get(a);n.off=t;notes.push(n)}open.set(a,{t,m:a,v,eon:idx})}
    else if(k===0&&open.has(a)){const n=open.get(a);n.off=t;n.eoff=idx;notes.push(n);open.delete(a)}else if(k===2)ped.push([t,a?1:0])});
  open.forEach(n=>{n.off=r.dur/1000;notes.push(n)});notes.sort((a,b)=>a.t-b.t||a.m-b.m);notes.forEach((n,i)=>{n.id=i;n.d=Math.max(0,n.off-n.t)});return {notes,ped}}
/* the accepted cases -> a new list of events */
function applyCases(take,cases){const del=new Set(),rep=new Map(),add=[];let ped=take.ped.map(p=>[...p]);
  cases.forEach(c=>{if(c.kind==='extra'){if(c.fix.do==='replace')rep.set(c.note,c.fix.m);else del.add(c.note)}else if(c.kind==='missed')add.push(c);
    else if(c.fix.do==='repedal'){const P=take.ped,downAt=t=>{let st=0;P.forEach(([tt,v])=>{if(tt<=t)st=v});return st};const between=P.some(([tt])=>tt>c.fix.up&&tt<=c.fix.down+.05);
      if(downAt(c.fix.up)&&!between)ped.push([c.fix.up,0],[c.fix.down,1]);else if(downAt(c.fix.up))ped.push([c.fix.up,0])}else if(c.fix.do==='drop')ped=ped.filter(p=>!(Math.abs(p[0]-c.fix.down)<1e-4&&p[1])&&!(Math.abs(p[0]-c.fix.up)<1e-4&&!p[1]))});
  const N=take.notes.filter(n=>!del.has(n.id)&&!n.del).map(n=>({t:n.t,off:n.off,m:rep.has(n.id)?rep.get(n.id):n.m,v:n.v}));
  add.forEach(c=>{const near=take.notes.filter(n=>Math.abs(n.t-c.t)<1.5).map(n=>n.v);const dur=Math.max(.12,Math.min(1.5,(c.d||.5)*.45));N.push({t:c.t,off:c.t+dur,m:c.m,v:Math.round(median(near.length?near:[64]))})});
  const ev=[];N.forEach(n=>{ev.push([Math.round(n.t*1000),1,n.m,n.v|0]);ev.push([Math.round(n.off*1000),0,n.m,0])});ped.forEach(([t,v])=>ev.push([Math.round(t*1000),2,v,0]));
  ev.sort((a,b)=>a[0]-b[0]||(a[1]===0?0:a[1]===2?1:2)-(b[1]===0?0:b[1]===2?1:2));
  const held=new Set(),out=[];ev.forEach(e=>{if(e[1]===1){if(held.has(e[2]))out.push([e[0]-1,0,e[2],0]);held.add(e[2])}else if(e[1]===0){if(!held.has(e[2]))return;held.delete(e[2])}out.push(e)});
  return out.sort((a,b)=>a[0]-b[0])}
return {analyze,heuristic,pedal,identify,takeGrams,fromRec,applyCases,nname,h16,feats,modelP,scoreNotes}})();
if(typeof window!=='undefined')window.FIXE=FIXE;else if(typeof module!=='undefined')module.exports=FIXE;
