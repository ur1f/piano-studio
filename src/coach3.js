/* ================= COACH v3: knows your own songs, follows the score with a tempo map, and judges you against the piece =================
   What was wrong before (Badr: "غير دقيق ابدًا"):
   - your own songs (أغانيي) were never searched, so the coach often didn't know what you played;
   - melody fingerprints broke on repeated notes (very common in pop melodies);
   - timing was measured against the exact matched pairs themselves, so per-note timing was ~0 and "late/early" almost never showed;
   - one straight-line tempo fit called any rubato "uneven", and the headline scores judged rhythm and dynamics with no piece at all
     (a dotted rhythm looked "uneven", an accent looked like "jumpy dynamics").
   Now: notes are aligned to the piece's chords (a rolled or split chord still counts as one), a smooth tempo map follows your rubato,
   each note is judged against the piece at your own tempo, and the headline scores come from that comparison. */
(function(){
/* 1) fingerprints that survive repeated notes */
grams=function(ms){const s=[];for(const m of ms)if(!s.length||s[s.length-1]!==m)s.push(m);const out=[];for(let i=0;i+4<s.length;i++){let k=0;const iv=[];for(;k<4;k++)iv.push(Math.max(-12,Math.min(12,s[i+k+1]-s[i+k])));out.push(iv.join(','))}return out};
/* 2) your own songs are references too (parsed once per session) */
const WFP=new Map();
async function wishRefs(){const out=[];if(typeof WISH==='undefined')return out;let k=0;const todo=WISH.filter(w=>w.fn||(w.vs&&w.vs.length)).length;
  for(const w of WISH){if((w.fn||(w.vs&&w.vs.length))&&++k%3===0){const el=$('#cmpRes');if(el&&!WFP.size)el.textContent=`أقرا أغانيك… ${k} من ${todo}`;await new Promise(r=>setTimeout(r,0))}let vs=[];try{vs=wishVers(w)}catch(e){}for(const v of vs){const key=v.k+'|'+(v.fn||'')+'|'+(v.n||0);let e=WFP.get(key);
      if(!e){try{const d=await IDB.get(v.k);if(!d||!d.buf)continue;const r=await wishParse(d.name,d.buf);if(!r.notes||r.notes.length<6)continue;const ns=r.notes.map(n=>({m:n.m,t:n.t,d:n.d||.3,v:n.v??.7,h:n.h}));
          const rn=ns.filter(n=>n.h==='R');e={ns,meas:r.meas||[],measNum:r.measNum||null,set:new Set([...grams(topLine(rn.length>ns.length*.25?rn:ns)),...grams(topLine(ns))])};WFP.set(key,e)}catch(err){continue}}
      out.push({id:'wish:'+v.k,name:w.t+(vs.length>1?' · '+(WLV[v.lv]||''):''),kind:'أغانيي'+(w.a?' · '+w.a:''),notes:e.ns,meas:e.meas,measNum:e.measNum,set:e.set})}}
  return out}
{const base=coachRefs;coachRefs=async function(ex){const r=await base(ex);try{(await wishRefs()).forEach(w=>{if(!r.some(x=>x.id===w.id))r.push(w)})}catch(e){}return r}}
/* identification: rarity-weighted melody fingerprints over the library and your songs, then a strict alignment on a short list */
identify=async function(perfNotes,excludeId){const prog=(i,n)=>{const el=$('#cmpRes');if(el&&i%4===0)el.textContent=`أدوّر في المكتبة وأغانيك… ${Math.round(i/n*100)}%`};
  try{await fpBuild(prog)}catch(e){}const P=groupsOf(perfNotes,.07).slice(0,320),qg=grams(topLine(perfNotes)),others=await coachRefs(excludeId);const cand=[];
  if(FP.idx&&qg.length>=3)FP.idx.map(x=>({x,f:fpScore(qg,x.set)})).sort((a,b)=>b.f-a.f).slice(0,12).forEach(({x,f})=>{if(f>=.1&&!others.some(r=>r.id==='demo:'+x.it.id))cand.push({r:{id:'demo:'+x.it.id,name:x.it.ar&&x.it.ar!==x.it.t?`${x.it.t} (${x.it.ar})`:x.it.t,kind:(x.it.by||'المكتبة'),notes:x.ns,lib:x.it.id},f})});
  others.forEach(r=>{const set=r.set||new Set(grams(topLine(r.notes)));cand.push({r,f:FP.df?fpScore(qg,set):(()=>{const u=[...new Set(qg)];return u.length?u.filter(g=>set.has(g)).length/u.length:0})()})});
  cand.sort((a,b)=>b.f-a.f);const res=[];
  /* the fingerprints don't care about key, so check the alignment in the key the notes suggest too (played in G, stored in F),
     and count same-letter matches at 90% so an octave-up melody still lines up */
  const ver=(R)=>{const a=alignSeq(P,R,true);let ok=0,pc=0;a.path.forEach(([i,j])=>{if(i<0||j<0)return;if(strictCost(P[i],R[j])<.5)ok++;if(pcCost(P[i],R[j])<.5)pc++});const n=Math.max(1,P.length);return {cov:Math.max(ok/n,.9*pc/n),d:Math.max(0,1-a.norm)}};
  for(const c of cand.slice(0,16)){const notes=c.r.notes;let v=ver(groupsOf(notes,.035).slice(0,2000)),key=0;
    if(v.cov<.6){const k=pcKey(perfNotes,notes);if(k){const w=ver(groupsOf(notes.map(n=>({...n,m:n.m+k})),.035).slice(0,2000));if(w.cov>v.cov){v=w;key=k}}}
    res.push({r:c.r,score:Math.max(0,Math.min(1,1.6*Math.pow(Math.max(c.f,.02),.6)*(.3+.5*v.cov+.2*v.d))),f:c.f,cov:v.cov,key})}
  res.sort((a,b)=>b.score-a.score);return res};

/* 3) score following */
const medn=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),h=s.length>>1;return s.length%2?s[h]:(s[h-1]+s[h])/2};
function thSen(xs,ys){const n=xs.length;if(n<2)return [1,(ys[0]||0)-(xs[0]||0)];const sl=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const dx=xs[j]-xs[i];if(dx>1e-3)sl.push((ys[j]-ys[i])/dx)}const a=sl.length?medn(sl):1;return [a,medn(ys.map((y,i)=>y-a*xs[i]))]}
/* a smooth, monotone map from your time to the piece's time, robust to single wrong pairs */
function smoothMap(pairs,win){const P=[];pairs.slice().sort((a,b)=>a[0]-b[0]).forEach(p=>{const l=P[P.length-1];if(l&&p[0]-l[0]<1e-3){l[1]=Math.min(l[1],p[1])}else P.push([p[0],p[1]])});
  const n=P.length,xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);if(n<2){const b=n?ys[0]-xs[0]:0;return {f:p=>p+b,inv:r=>r-b,slope:1,loc:[]}}
  const sub=n>80?xs.map((x,i)=>i).filter(i=>i%Math.ceil(n/80)===0):xs.map((x,i)=>i);let [gs]=thSen(sub.map(i=>xs[i]),sub.map(i=>ys[i]));if(!(gs>0.2&&gs<5))gs=1;
  /* neighbours by time (about two seconds each side), not by count: slow pieces and fast runs get the same musical window */
  const sm=new Array(n),loc=new Array(n);let a0=0,b0=0;for(let k=0;k<n;k++){while(a0<k&&(xs[k]-xs[a0]>2.2||k-a0>win))a0++;if(b0<k+1)b0=k+1;while(b0<n&&xs[b0]-xs[k]<=2.2&&b0-k<=win)b0++;
    const a=Math.min(a0,Math.max(0,k-3)),b=Math.max(b0,Math.min(n,k+4));let [s,i]=thSen(xs.slice(a,b),ys.slice(a,b));
    if(!(s>0.2&&s<5)){s=gs;i=medn(ys.slice(a,b).map((y,q)=>y-s*xs[a+q]))}sm[k]=s*xs[k]+i;loc[k]=s}
  for(let k=1;k<n;k++)if(sm[k]<sm[k-1]+1e-4*(xs[k]-xs[k-1]))sm[k]=sm[k-1]+1e-4*(xs[k]-xs[k-1]);
  const bs=(arr,v)=>{let lo=0,hi=arr.length-2;while(lo<hi){const md=(lo+hi+1)>>1;if(arr[md]<=v)lo=md;else hi=md-1}return lo};
  const f=p=>{if(p<=xs[0])return sm[0]+(p-xs[0])*gs;if(p>=xs[n-1])return sm[n-1]+(p-xs[n-1])*gs;const k=bs(xs,p);return sm[k]+(p-xs[k])*(sm[k+1]-sm[k])/((xs[k+1]-xs[k])||1e-6)};
  const inv=r=>{if(r<=sm[0])return xs[0]+(r-sm[0])/gs;if(r>=sm[n-1])return xs[n-1]+(r-sm[n-1])/gs;const k=bs(sm,r);return xs[k]+(r-sm[k])*(xs[k+1]-xs[k])/((sm[k+1]-sm[k])||1e-6)};
  return {f,inv,slope:gs,loc,xs,sm}}
function evGroups(notes,win){const s=[...notes].sort((a,b)=>a.t-b.t||a.m-b.m),E=[];s.forEach(n=>{const l=E[E.length-1];if(l&&n.t-l.t<win)l.n.push(n);else E.push({t:n.t,n:[n]})});E.forEach(e=>{e.ps=e.n.map(n=>n.m);e.set=new Set(e.ps)});return E}
/* note-level alignment inside a time band around the first guess; a block of your notes can fill one chord (rolled, split or with a slip) */
function alignNotes(p,E,M1){const n=p.length,m=E.length,BW=1.4,K=8,SPAN=.17,EXTRA=.95,MISS=.8,WRONG=.85,OCT=.45,LAM=1.4,TOL=.15;
  const et=E.map(e=>e.t),lower=v=>{let lo=0,hi=m;while(lo<hi){const md=(lo+hi)>>1;if(et[md]<v)lo=md+1;else hi=md}return lo};
  const q=p.map(x=>M1.f(x.t));const lo=new Int32Array(n+1),hi=new Int32Array(n+1),st=new Int32Array(n+2);
  for(let i=0;i<=n;i++){const qq=q[Math.max(0,i-1)];lo[i]=Math.max(0,lower(qq-BW)+(i?1:0)-1);hi[i]=Math.min(m,lower(qq+BW)+1);if(i&&lo[i]<lo[i-1])lo[i]=lo[i-1];if(hi[i]<lo[i])hi[i]=lo[i]}
  for(let i=0;i<=n;i++)st[i+1]=st[i]+(hi[i]-lo[i]+1);const D=new Float32Array(st[n+1]).fill(1e9),B=new Uint8Array(st[n+1]),KK=new Uint8Array(st[n+1]);
  const at=(i,j)=>(j<lo[i]||j>hi[i])?-1:st[i]+j-lo[i];
  for(let j=lo[0];j<=hi[0];j++)D[at(0,j)]=0;
  const cost=(i0,i1,j)=>{const ev=E[j],used=new Set();let c=0;for(let i=i0;i<i1;i++){const mm=p[i].m;if(ev.set.has(mm)&&!used.has(mm)){used.add(mm)}else{const oc=ev.ps.find(x=>!used.has(x)&&(x-mm)%12===0);if(oc!=null){used.add(oc);c+=OCT}else c+=WRONG}}
    c+=MISS*(ev.ps.length-used.size);const dt=Math.abs(q[i0]-ev.t);if(dt>TOL)c+=LAM*(dt-TOL);return c};
  /* free start anywhere: the first i notes can all be warm-up noodling (extra) */
  for(let i=0;i<=n;i++)for(let j=lo[i];j<=hi[i];j++){const id=at(i,j);let best=D[id],bt=B[id],bk=KK[id];if(i>0&&EXTRA*i<best){best=EXTRA*i;bt=3;bk=0}
    if(j>0){const a=at(i,j-1);if(a>=0){const v=D[a]+MISS*E[j-1].ps.length;if(v<best){best=v;bt=0;bk=0}}}
    if(i>0){const a=at(i-1,j);if(a>=0){const v=D[a]+EXTRA;if(v<best){best=v;bt=1;bk=0}}}
    if(i>0&&j>0)for(let k=1;k<=K&&k<=i;k++){if(p[i-1].t-p[i-k].t>SPAN)break;const a=at(i-k,j-1);if(a<0)continue;const v=D[a]+cost(i-k,i,j-1);if(v<best){best=v;bt=2;bk=k}}
    D[id]=best;B[id]=bt;KK[id]=bk}
  let j=lo[n],bv=1e9;for(let x=lo[n];x<=hi[n];x++){const v=D[at(n,x)];if(v<bv){bv=v;j=x}}
  const asg=new Int32Array(n).fill(-1),evN=E.map(()=>[]);let i=n,guard=0;
  while(i>0&&guard++<4*(n+m)+10){const id=at(i,j);if(id<0)break;const t=B[id];if(t===3)break;if(t===2){const k=KK[id];for(let x=i-k;x<i;x++){asg[x]=j-1;evN[j-1].push(x)}i-=k;j-=1}else if(t===1){i-=1}else{if(j===0)break;j-=1}}
  let jEnd=-1,jStart=m;asg.forEach(e=>{if(e>=0){jEnd=Math.max(jEnd,e);jStart=Math.min(jStart,e)}});return {asg,evN,cost:bv,jStart,jEnd}}
/* The same piece in another key or octave (a MuseScore arrangement in G when the reference is in F, or the tune an octave up on a short
   keyboard) used to come out as "everything wrong". Find how far it moved first, then compare in your key and say so.
   1) pitch-class histograms suggest a few keys; 2) a quick chord alignment at each picks the key; 3) the notes paired in that
   alignment give the octave; 4) the shift is kept only if it clearly beats playing it as written. */
const pcOf=m=>((m%12)+12)%12;
function pcCost(a,b){const A=a.pc,B=b.pc;let hit=0;A.forEach(x=>{if(B.has(x))hit++});return 1-hit/Math.max(1,A.size+B.size-hit)}
function pcKey(perf,ref){const hp=new Float64Array(12),hr=new Float64Array(12);perf.forEach(n=>hp[pcOf(n.m)]+=Math.min(1.2,n.d||.3));ref.forEach(n=>hr[pcOf(n.m)]+=Math.min(1.2,n.d||.3));
  let bk=0,bv=-1;for(let k=0;k<12;k++){let s=0;for(let i=0;i<12;i++)s+=hp[(i+k)%12]*hr[i];if(s>bv+1e-9){bv=s;bk=k}}return bk>6?bk-12:bk}
function keyShift(perf,refNotes){if(perf.length<12||refNotes.length<12)return 0;const P=groupsOf(perf,.07).slice(0,260);if(P.length<8)return 0;
  const hp=new Float64Array(12),hr=new Float64Array(12);perf.forEach(n=>hp[pcOf(n.m)]+=Math.min(1.2,n.d||.3));refNotes.forEach(n=>hr[pcOf(n.m)]+=Math.min(1.2,n.d||.3));
  const corr=k=>{let s=0;for(let i=0;i<12;i++)s+=hp[(i+k)%12]*hr[i];return s};const ks=[...Array(12).keys()].sort((a,b)=>corr(b)-corr(a)).slice(0,3).map(k=>k>6?k-12:k);
  const Rof=sh=>evGroups(sh?refNotes.map(n=>({...n,m:n.m+sh})):refNotes,.035).map(e=>({t:e.t,n:e.n,ps:e.ps,pc:new Set(e.ps.map(pcOf))}));
  /* share of your notes that land on the same note (ex) or the same letter name (pc) of the chord they line up with.
     Counting your notes, not whole chords, keeps it fair when you play one hand only. */
  const tot=P.reduce((a,g)=>a+g.ps.length,0);
  const run=sh=>{const R=Rof(sh),al=alignSeq(P,R,true);let ex=0,pc=0;al.path.forEach(([i,j])=>{if(i<0||j<0)return;const r=R[j];P[i].ps.forEach(m=>{if(r.ps.includes(m))ex++;if(r.pc.has(pcOf(m)))pc++})});return {sh,ex:ex/tot,pc:pc/tot}};
  const memo=new Map(),get=sh=>{if(!memo.has(sh))memo.set(sh,run(sh));return memo.get(sh)};
  const base=get(0);let best=base;[...new Set([0,...ks])].forEach(k=>[k,k-12,k+12].forEach(sh=>{const r=get(sh);if(r.ex>best.ex+1e-9)best=r}));
  return best.sh&&best.ex>=Math.max(.45,base.ex*1.25+.08)?best.sh:0}
function compare3(perfNotes,refNotes,bpm){const p=[...perfNotes].sort((a,b)=>a.t-b.t||a.m-b.m);let shift=0;try{shift=keyShift(p,refNotes)}catch(e){console.warn('keyShift',e)}if(shift)refNotes=refNotes.map(n=>({...n,m:n.m+shift}));const E=evGroups(refNotes,.035);if(p.length<4||E.length<4)return null;
  /* pass 1: chord-group alignment by pitch only -> first tempo map */
  const P=groupsOf(p,.07),R=E.map(e=>({t:e.t,n:e.n,ps:e.ps,pc:new Set(e.ps.map(x=>x%12))}));const al=alignSeq(P.slice(0,2500),R,true);const anch=[];al.path.forEach(([i,j])=>{if(i>=0&&j>=0&&strictCost(P[i],R[j])<.5)anch.push([P[i].t,R[j].t])});
  if(anch.length<4)return null;const M1=smoothMap(anch,10);
  /* pass 2: note by note inside a band, with a time cost */
  const A=alignNotes(p,E,M1);if(A.jEnd<0)return null;
  const hits=[],evHit=E.map(()=>[]),pst=p.map(()=>({st:'extra'})),wrong=[],extra=[];
  A.evN.forEach((list,j)=>{if(!list.length)return;const ev=E[j],used=new Set();list.forEach(x=>{const mm=p[x].m;if(ev.set.has(mm)&&!used.has(mm)){used.add(mm);const rn=ev.n.find(r=>r.m===mm);pst[x]={st:'hit',j,rn};evHit[j].push(x)}});
    list.forEach(x=>{if(pst[x].st==='hit')return;const mm=p[x].m,miss=ev.ps.filter(r=>!used.has(r));const oc=miss.find(r=>(r-mm)%12===0);const near=miss.slice().sort((a,b)=>Math.abs(a-mm)-Math.abs(b-mm))[0];
      /* a wrong key only when it stands in for a note of this chord (close by, or the same note in another octave); otherwise it's an added note */
      const want=oc!=null?oc:near!=null&&Math.abs(near-mm)<=4?near:null;if(want==null)return;used.add(want);pst[x]={st:'wrong',j,want};wrong.push({t:p[x].t,rt:ev.t,m:mm,want,d:mm-want,h:(ev.n.find(r=>r.m===want)||ev.n[0]).h})});
    ev.used=used});
  /* repair: when two chords sit close together (a bass note just before the right hand, a quick broken chord) your notes for them
     interleave, and the alignment, which gives each chord one run of your notes, left the right key unmatched: the coach then said
     you missed a note you played and called it an extra or a wrong one. A note you played on exactly that key, close to where that
     chord falls (within 0.15 s on the piece's clock) and not used by anything else, now counts for it. */
  for(let j=Math.max(0,A.jStart);j<=A.jEnd;j++){const ev=E[j];for(const mm of ev.ps){if(evHit[j].some(x=>p[x].m===mm))continue;if(wrong.some(w=>w.want===mm&&Math.abs(w.rt-ev.t)<1e-6))continue;
      let best=-1,bd=.15;for(let x=0;x<p.length;x++){if(p[x].m!==mm)continue;const st=pst[x].st;if(st!=='extra'&&st!=='wrong')continue;const dd=Math.abs(M1.f(p[x].t)-ev.t);if(dd<=bd){bd=dd;best=x}}
      if(best<0)continue;if(pst[best].st==='wrong'){const k=wrong.findIndex(w=>Math.abs(w.t-p[best].t)<1e-9&&w.m===p[best].m);if(k>=0)wrong.splice(k,1)}
      pst[best]={st:'hit',j,rn:ev.n.find(r=>r.m===mm)};evHit[j].push(best)}}
  p.forEach((n,x)=>{if(pst[x].st==='extra')extra.push({t:n.t,m:n.m})});
  /* pass 3: final tempo map from chord onsets you got right, then timing at your own tempo */
  const an2=[];E.forEach((ev,j)=>{if(evHit[j].length)an2.push([Math.min(...evHit[j].map(x=>p[x].t)),ev.t])});const M=an2.length>=4?smoothMap(an2,6):M1;
  const tolOf=j=>{const a=E[Math.max(0,j-1)],b=E[Math.min(E.length-1,j+1)];const ioi=Math.abs(M.inv(b.t)-M.inv(a.t))/(b===a?1:2)||.4;return Math.max(.045,Math.min(.11,.13*ioi))};
  const evErr=[];E.forEach((ev,j)=>{if(!evHit[j].length)return;const on=Math.min(...evHit[j].map(x=>p[x].t)),exp=M.inv(ev.t),e=on-exp,tol=tolOf(j);evErr.push({j,e,tol,rt:ev.t,t:on,exp,loc:0})});
  /* rubato moves a whole phrase together, a late chord sticks out of it: judge each chord against the chords around it
     (up to 4 each side, median, the chord itself left out). The window is 2 s, wider in slow pieces (about three beats each side)
     so a Gymnopedie still has neighbours. The smooth map alone flagged the tops of every rubato swell. */
  const iois=evErr.slice(1).map((x,i)=>x.t-evErr[i].t).filter(d=>d>.02),W=Math.max(2,Math.min(4,3.2*(iois.length?medn(iois):.5)));
  const rawE=evErr.map(x=>x.e);evErr.forEach((x,i)=>{const nb=[];for(let k=i-1,c=0;k>=0&&c<4&&x.t-evErr[k].t<=W;k--,c++)nb.push(rawE[k]);for(let k=i+1,c=0;k<evErr.length&&c<4&&evErr[k].t-x.t<=W;k++,c++)nb.push(rawE[k]);
    if(nb.length>=3){x.loc=medn(nb);x.e=rawE[i]-x.loc}});
  evErr.forEach(x=>{const on=x.t;evHit[x.j].forEach(q=>{const d=p[q].t-x.exp-x.loc;pst[q].dt=d;pst[q].tol=x.tol;pst[q].evE=x.e;pst[q].roll=p[q].t-on})});
  const missing=[];const segs=[];for(let j=Math.max(0,A.jStart);j<=A.jEnd;j++){const ev=E[j],u=ev.used||new Set(),h=evHit[j].length,wr=A.evN[j].length-h;ev.ps.forEach(mm=>{if(!evHit[j].some(x=>p[x].m===mm)&&!wrong.some(w=>w.want===mm&&Math.abs(w.rt-ev.t)<1e-6))missing.push({rt:ev.t,m:mm,h:(ev.n.find(r=>r.m===mm)||{}).h})});
    segs.push({rt:ev.t,st:!A.evN[j].length?'miss':h===ev.ps.length&&!wr?'ok':h?'part':'bad'})}
  const out={P,R,path:al.path,ok:0,wrong,missing,extra,segs,pairs:an2,warp:M.f,inv:M.inv,tempo:1/M.slope,bpm,v:3,evErr,E,shift};
  out.pnotes=p.map((n,x)=>{const s=pst[x],wt=M.f(n.t);let st=s.st==='hit'?'ok':s.st;let dir=null;
    /* the chord's first note says early/late for the chord; a later note of the same chord only counts if it trails clearly behind */
    if(s.st==='hit'){if(Math.abs(s.evE)>s.tol){st='late';dir=s.evE>0?'late':'early'}else if(s.roll>Math.max(.07,s.tol*1.3)){st='late';dir='late'}}return {...n,wt,wd:Math.max(.03,M.f(n.t+n.d)-wt),st,dir,dt:s.dt,h:s.rn?s.rn.h:n.h}});
  out.ok=out.pnotes.filter(n=>n.st==='ok'||n.st==='late').length;
  const hitSet=new Set();evHit.forEach((list,j)=>list.forEach(x=>{if(pst[x].st==='hit')hitSet.add(j+'|'+p[x].m)}));
  out.rnotes=refNotes.map(n=>({...n,st:'miss'}));const rIdx=new Map();E.forEach((ev,j)=>ev.n.forEach(r=>rIdx.set(r,j)));out.rnotes.forEach((r,k)=>{const j=rIdx.get(refNotes[k]);if(j!=null&&hitSet.has(j+'|'+r.m))r.st='ok'});
  const inSpan=out.rnotes.filter((r,k)=>{const j=rIdx.get(refNotes[k]);return j!=null&&j>=A.jStart&&j<=A.jEnd}).length;
  out.acc=Math.round(100*out.ok/Math.max(1,inSpan+.5*extra.length));out.refSpan=[E[Math.max(0,A.jStart)].t,E[A.jEnd].t];
  /* timing in plain numbers */
  const errs=evErr.map(x=>x.e*1000),inTol=evErr.filter(x=>Math.abs(x.e)<=x.tol).length;out.timingSd=errs.length>=4?Math.round(Math.sqrt(errs.reduce((a,b)=>a+b*b,0)/errs.length)):null;
  out.tim={n:evErr.length,inTolPct:evErr.length?Math.round(100*inTol/evErr.length):null,medAbs:Math.round(medn(errs.map(Math.abs))),early:evErr.filter(x=>x.e<-x.tol).length,late:evErr.filter(x=>x.e>x.tol).length};
  out.drag=evErr.filter(x=>Math.abs(x.e)>Math.max(.18,2.2*x.tol)).map(x=>({t:x.t,rt:x.rt,ms:Math.round(x.e*1000)}));
  /* hands: which one is late in chords where both play */
  const lag=[];E.forEach((ev,j)=>{const L=evHit[j].filter(x=>pst[x].rn&&pst[x].rn.h==='L').map(x=>p[x].t),Rr=evHit[j].filter(x=>pst[x].rn&&pst[x].rn.h==='R').map(x=>p[x].t);if(L.length&&Rr.length)lag.push((Math.min(...Rr)-Math.min(...L))*1000)});
  const byH=h=>{const d=out.pnotes.filter(n=>n.h===h&&n.dt!=null).map(n=>n.dt*1000);return d.length>=6?{n:d.length,med:Math.round(medn(d)),late:d.filter(x=>x>60).length,early:d.filter(x=>x<-60).length}:null};
  out.hands={lagMs:lag.length>=4?Math.round(medn(lag)):null,n:lag.length,L:byH('L'),R:byH('R'),errL:wrong.filter(w=>w.h==='L').length+missing.filter(x=>x.h==='L').length,errR:wrong.filter(w=>w.h==='R').length+missing.filter(x=>x.h==='R').length};
  /* chords: how spread your chord notes are compared with the piece */
  const spr=[],rspr=[];E.forEach((ev,j)=>{if(evHit[j].length>=2){const ts=evHit[j].map(x=>p[x].t);spr.push((Math.max(...ts)-Math.min(...ts))*1000)}if(ev.n.length>=2)rspr.push((Math.max(...ev.n.map(r=>r.t))-Math.min(...ev.n.map(r=>r.t)))*1000)});
  out.chords={n:spr.length,spreadMs:spr.length>=4?Math.round(medn(spr)):null,refMs:rspr.length?Math.round(medn(rspr)):0};
  /* tempo: where you rushed or dragged (by bar when the piece has bars) */
  const loc=M.loc||[];const ratio=loc.map(s=>1/s);out.tempoCv=ratio.length>=8?Math.round(100*Math.sqrt(ratio.reduce((a,b)=>a+(b-medn(ratio))**2,0)/ratio.length)/Math.max(.1,medn(ratio))):null;
  /* hesitations: a gap clearly longer than the piece asks for at your tempo */
  const hes=[];for(let k=1;k<evErr.length;k++){const a=evErr[k-1],b=evErr[k];const want=(E[b.j].t-E[a.j].t)/M.slope,got=b.t-a.t;if(got-want>Math.max(.35,want*1.5))hes.push({t:a.t,rt:E[a.j].t,extra:+(got-want).toFixed(2)})}out.hes=hes;
  return out}
const baseCompare=compare;
compare=function(perfNotes,refNotes,bpm){try{const c=compare3(perfNotes,refNotes,bpm);if(c)return c}catch(e){console.warn('coach v3',e)}return baseCompare(perfNotes,refNotes,bpm)};
/* sure = clearly ahead of the best candidate that is a different piece (an easy or intro version of the same piece is no rival) */
const famBase=x=>x.r.name.replace(/\(.*?\)/g,'').replace(/beginner|easy|simplified|intro|version \d+|المقدمة|للمبتدئ|سهلة/gi,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase();
const famGs=x=>x.r._gs||(x.r._gs=new Set(grams(topLine(x.r.notes||[]).slice(0,400))));
function sameFam(a,b){if(famBase(a)===famBase(b))return true;const A=famGs(a),B=famGs(b);if(!A.size||!B.size)return false;let n=0;A.forEach(g=>{if(B.has(g))n++});return n/Math.min(A.size,B.size)>.35}
window.coachSure=ids=>{const top=ids[0];if(!top||top.score<.55)return false;const rival=ids.find(x=>x!==top&&!sameFam(x,top));return !rival||top.score-rival.score>=.08};
window.__coach3={compare3,keyShift,shiftTxt,smoothMap,alignNotes,evGroups,wishRefs,baseCompare,identify:(...a)=>identify(...a),run:(p,n)=>runCoach(p,n),get CO(){return CO}};

/* 4) the headline scores come from the comparison when there is one */
const mrat=n=>n===1?'مرة وحدة':n===2?'مرتين':n<=10?n+' مرات':n+' مرة';
const G2=v=>v>=85?['ممتاز','var(--maj)']:v>=70?['زين','var(--maj)']:v>=55?['يحتاج شغل','var(--warn)']:['ضعيف','var(--bad)'];
const clampS=v=>Math.max(0,Math.min(100,Math.round(v)));
function refScores(){const c=CO.cmp;if(!c||c.v!==3)return;const S2={},why={};
  S2.accuracy=c.acc;why.accuracy=`صح ${c.ok} نوتة، غلط ${c.wrong.length}، فاتتك ${c.missing.length}${c.extra.length?`، وزيادة ${c.extra.length}`:''}`;
  if(c.tim&&c.tim.n>=6){S2.rhythm=clampS(c.tim.inTolPct*1.04-Math.max(0,c.tim.medAbs-28)*.35);why.rhythm=`${c.tim.inTolPct}% من ضرباتك نزلت بوقتها على سرعتك أنت، ومتوسط بعدك عن الوقت ${c.tim.medAbs}ms${c.tim.late>c.tim.early*1.5&&c.tim.late>2?'. واللي طلعت عن وقتها أغلبها متأخرة':c.tim.early>c.tim.late*1.5&&c.tim.early>2?'. واللي طلعت عن وقتها أغلبها مستعجلة':''}`}
  if(c.tempoCv!=null){S2.steady=clampS(100-Math.max(0,c.tempoCv-4)*4.5);why.steady=c.tempoCv<=6?'سرعتك ثابتة من أول القطعة لآخرها':`سرعتك تتغير ${c.tempoCv}% بين مقطع ومقطع${c.tempo>1.08?`، وعزفتها أبطأ من الأصل بـ ${Math.round((c.tempo-1)*100)}% (عادي وأنت تتعلم)`:''}`}
  S2.flow=clampS(100-c.hes.length*11);why.flow=c.hes.length?`وقفت ${mrat(c.hes.length)} في أماكن ما فيها وقفة بالقطعة`:'ما وقفت ولا مرة في مكان ما فيه وقفة';
  if(c.chords.spreadMs!=null&&c.chords.n>=4){S2.sync=clampS(100-Math.max(0,c.chords.spreadMs-Math.max(15,c.chords.refMs)-10)*1.5);why.sync=`نوتات الكورد الواحد بينها ${c.chords.spreadMs}ms${c.chords.refMs>25?` (والأصل نفسه يفرقها ${c.chords.refMs}ms)`:''}`}
  if(c.dyn&&c.dyn.corr!=null){S2.dynamics=clampS(55+c.dyn.corr*45-Math.max(0,c.dyn.mad-.12)*120);why.dynamics=`علو وهدوء عزفك يمشي مع الأصل بنسبة ${Math.max(0,Math.round(c.dyn.corr*100))}%`}
  if(c.ped&&!c.ped.none&&c.ped.want>=3){S2.pedal=clampS(100*c.ped.hit/c.ped.want);why.pedal=`غيّرت الدواسة صح ${c.ped.hit} من ${c.ped.want}`}
  const N={accuracy:'النوتات',rhythm:'التوقيت',steady:'ثبات السرعة',flow:'السلاسة',sync:'تزامن الكوردات',dynamics:'التعبير (العلو والهدوء)',pedal:'الدواسة'};
  const show=Object.entries(S2).filter(([k,v])=>v!=null);CO.refScores={S:S2,why,N};
  $('#coScores').innerHTML=show.map(([k,v])=>{const [g,col]=G2(v);return `<div class="sc"><span class="sct">${N[k]}</span><b style="color:${col}">${v}<small>/100</small></b><em style="color:${col}">${g}</em><p>${esc(why[k]||'')}</p></div>`}).join('');
  const good=show.filter(([k,v])=>v>=80).map(([k])=>N[k]),bad=show.filter(([k,v])=>v<70).sort((a,b)=>a[1]-b[1]).map(([k])=>N[k]);
  $('#coSum').innerHTML=`<b>الخلاصة (مقارنة بـ «${esc(c.ref.name)}»${c.shift?`، وعزفتها ${shiftTxt(c.shift)}`:''}):</b> ${good.length?`زين في ${good.join(' و')}`:'كل الجوانب تحتاج شوية شغل'}${bad.length?`، وركّز على ${bad.join(' و')}`:'، وما فيه شي ضعيف'}.`}
{const base=renderCompare;renderCompare=function(){base();try{refScores()}catch(e){console.warn(e)}}}
/* a library piece you opened before sits in the list with flat touch (every note 0.7); compare against the real one (a pianist's recording or the expression model) */
{const base=doCompare;doCompare=async function(ref,score){try{const k=ref&&ref.id&&ref.id.startsWith('demo:')?ref.id.slice(5):null;if(k&&DEMOS[k]&&DEMOS[k].lib&&!(ref.notes||[]).some(n=>n.v!=null&&Math.abs(n.v-.7)>.02))ref=await libRefFor(k)}catch(e){console.warn(e)}return base(ref,score)}}

/* 5) feedback that points at bars, hands and kinds of mistakes */
/* bar numbers as printed in the score (a repeated bar keeps its own number) */
function barOf(c,t){const dk=c.ref.id.startsWith('demo:')?c.ref.id.slice(5):null,dm=c.ref.meas&&c.ref.meas.length?c.ref.meas:dk&&DEMOS[dk]&&DEMOS[dk].meas?DEMOS[dk].meas.map(b=>b*60/DEMOS[dk].bpm):null;if(!dm)return null;let i=0;while(i+1<dm.length&&dm[i+1]<=t+1e-3)i++;const pn=c.ref.measNum&&c.ref.measNum.length===dm.length?parseInt(c.ref.measNum[i],10):NaN;return pn>0?pn:i+1}
function hotBars(c,list,key){const cnt=new Map();list.forEach(x=>{const b=barOf(c,x[key]);if(b)cnt.set(b,(cnt.get(b)||0)+1)});return [...cnt.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]).sort((a,b)=>a-b)}
function shiftTxt(s){let k=((s%12)+12)%12;if(k>6)k-=12;const o=(s-k)/12,oct=o?`${Math.abs(o)===1?'أوكتاف':'أوكتافين'} ${o>0?'أعلى':'أوطى'}`:'';if(!k)return oct+' من الأصل';
  const a=Math.abs(k),key=`${k>0?'أعلى':'أوطى'} من الأصل ${a===1?'بنص تون':a===2?'بتون كامل':'بـ '+a+' أنصاف تون'}`;return oct?`${key}، و${oct}`:key}
function feedback3(){const c=CO.cmp,R=CO.refScores;if(!c||c.v!==3||!R)return null;const good=[],bad=[];const S2=R.S,bl=l=>l.length?(l.length===1?'المازورة ':'المازورات ')+l.join('، '):'القطعة';
  const hName=h=>h==='L'?'اليسار':'اليمين',cntN=n=>n===1?'نوتة وحدة':n===2?'نوتتين':n<=10?n+' نوتات':n+' نوتة';
  if(S2.accuracy>=90)good.push(`النوتات نفسها شبه كاملة: ${c.acc}%.`);if(S2.rhythm>=85)good.push(`توقيتك مضبوط: ${c.tim.inTolPct}% من الضربات بوقتها.`);if(S2.steady>=85)good.push('سرعتك ثابتة، ما تسرع ولا تبطئ بدون سبب.');if(S2.sync>=85)good.push('الكوردات تنزل مع بعض نظيفة.');if(S2.dynamics>=80)good.push('تعبيرك يمشي مع الأصل: تعلي وتهدي بنفس الأماكن.');
  /* 1) wrong and missing notes: where, which notes, what kind of mistake it is, and a practice plan for that kind */
  const errs=[...c.wrong.map(w=>({t:w.rt})),...c.missing.map(x=>({t:x.rt}))];
  if(errs.length>=3){const hb=hotBars(c,errs,'t'),slips=c.wrong.filter(w=>w.d!=null&&Math.abs(w.d)<=2),oct=c.wrong.filter(w=>w.d!=null&&Math.abs(w.d)===12),hand=c.hands.errL>c.hands.errR*1.6?'اليسار':c.hands.errR>c.hands.errL*1.6?'اليمين':null;
    const inHot=t=>{const b=barOf(c,t);return !hb.length||hb.includes(b)};
    const ex=[...c.wrong.filter(w=>w.want!=null&&inHot(w.rt)).slice(0,2).map(w=>`${barOf(c,w.rt)?'م'+barOf(c,w.rt)+': ':''}ضغطت ${nn(w.m)} بدل ${nn(w.want)}`),...c.missing.filter(x=>inHot(x.rt)).slice(0,1).map(x=>`${barOf(c,x.rt)?'م'+barOf(c,x.rt)+': ':''}فاتتك ${nn(x.m)}${x.h?` (${hName(x.h)})`:''}`)];
    const kind=slips.length>=2?'slip':oct.length>=2?'oct':c.missing.length>c.wrong.length*1.5?'miss':'mem';
    const why={slip:`${mrat(slips.length)} كانت النوتة اللي جنب الصح بالضبط. هذا مو نسيان، هذا يد: الإصبع ينزل قبل ما تتأكد من مكانه، أو وضعية اليد تزحزحت نص خطوة، أو كل مرة تعزف المقطع بأصابع غير، فاليد ما تحفظ المسافات.`,
      oct:`${mrat(oct.length)} عزفت النوتة الصح بس بأوكتاف ثاني. يعني تعرف النوتة، بس النطة نفسها ما انضبطت: اليد تقفز بدون ما تعرف المسافة بالضبط.`,
      miss:`أغلب المشكلة نوتات فاتتك (${c.missing.length}) مو نوتات غلط (${c.wrong.length}). غالبًا تعزف اللحن أو الطبقة العليا وتسقط النوتات اللي بالنص في الكوردات، أو المقطع ما انحفظ كامل فتختصره.`,
      mem:'الأغلاط متنوعة وما فيها نمط واحد. هذا غالبًا معناه إن المقطع للحين ما ثبت بالذاكرة، فاليد تخمّن.'}[kind];
    const fix=[`افتح ${bl(hb)} في الاستوديو وحط عليها تكرار A–B.`,hand?`ابدأ بيدك ${hand} لحالها مع وضع الانتظار على 60% من السرعة.`:'شغّل وضع الانتظار على 60% من السرعة: كل يد لحالها، بعدين اليدين.',
      {slip:'ثبّت أرقام الأصابع: نفس الإصبع لنفس النوتة كل مرة. وقبل كل نقلة، طالع النوتة الجاية بعينك قبل ما تنزل.',oct:'تمرين النطة: آخر نوتة قبل النطة ثم أول نوتة بعدها، 10 مرات، ومرتين منها وعيونك على النوتة مو على يدك.',miss:'اعزف كل كورد ضربة وحدة ببطء وتأكد إن كل الأصابع نزلت، بعدين رجّع الإيقاع.',mem:'قسّم المقطع لجمل قصيرة (مازورتين مازورتين)، واحفظ كل جملة لحالها قبل ما توصلها باللي بعدها.'}[kind],
      'بعد 3 مرات نظيفة ورا بعض، ارفع السرعة 10%.'];
    bad.push({title:'نوتات غلط أو فايتة',what:`${c.wrong.length?cntN(c.wrong.length)+' غلط':''}${c.wrong.length&&c.missing.length?' و':''}${c.missing.length?cntN(c.missing.length)+' فاتتك':''}، أكثرها في ${bl(hb)}${hand?`، وأغلبها بيدك ${hand}`:''}.${ex.length?' مثلًا: '+ex.join('، ')+'.':''}`,why,fix,check:`تعزف ${bl(hb)} ثلاث مرات ورا بعض بدون غلط، على 80% من السرعة.`})}
  /* 2) timing, measured against your own tempo */
  if(c.tim&&c.tim.n>=6&&S2.rhythm<75){const dir=c.tim.late>c.tim.early*1.5?'late':c.tim.early>c.tim.late*1.5?'early':null;const hb=hotBars(c,c.drag,'rt');
    bad.push({title:dir==='late'?'تتأخر عن الإيقاع':dir==='early'?'تستعجل قبل الإيقاع':'الإيقاع يتقدم ويتأخر',
      what:`${c.tim.inTolPct}% بس من ضرباتك نزلت بوقتها، والباقي يبعد بالعادة ${c.tim.medAbs}ms (${c.tim.late} متأخرة و${c.tim.early} مستعجلة)${hb.length?`، وأكثرها في ${bl(hb)}`:''}. هذا محسوب على سرعتك أنت، يعني مو لأنك أبطأ من الأصل.`,
      why:dir==='late'?'التأخير يجي غالبًا لأنك تدوّر على النوتة الجاية بعد ما تخلص اللي قبلها، بدل ما تجهّز يدك وأنت تعزف. ويكثر عند الانتقالات والكوردات الكبيرة.':dir==='early'?'الاستعجال يجي في المقاطع اللي تعرفها زين أو لما تتحمس: الأصابع تسبق العد، وخصوصًا بعد النوتات الطويلة (ما تعطيها وقتها كامل).':'ما فيه نبض داخلي ثابت تمشي عليه، فكل مقطع ياخذ سرعته من صعوبته.',
      fix:['شغّل المترونوم أبطأ بـ 15% من سرعتك اليوم.',dir==='early'?'عدّ بصوت عالي (1 و 2 و)، وخلّ النوتات الطويلة تكمل عدّها كامل قبل اللي بعدها.':dir==='late'?'أول ما تضغط نوتة، حرّك يدك للمكان الجاي على طول. جهّز قبل لا تحتاج.':'عدّ بصوت عالي (1 و 2 و) وخلّ العدّ يقود أصابعك، مو العكس.',hb.length?`ركّز على ${bl(hb)}: 5 مرات مع المترونوم، وكل ضربة تنزل مع التكّة.`:'اعزف القطعة مع المترونوم من أولها، كل ضربة مع التكّة.','ارفع المترونوم 5 بس لما تصير 3 مرات نظيفة.'],
      check:'أكثر من 85% من ضرباتك بوقتها في المقارنة الجاية.'})}
  /* 3) one hand behind the other */
  if(c.hands.lagMs!=null&&Math.abs(c.hands.lagMs)>35){const slow=c.hands.lagMs>0?'اليمين':'اليسار',fast=slow==='اليمين'?'اليسار':'اليمين',ms=Math.abs(c.hands.lagMs);
    bad.push({title:`يدك ${slow} تتأخر عن ${fast}`,what:`في الضربات اللي فيها اليدين مع بعض (${c.hands.n})، يدك ${slow} تنزل بعد ${fast} بـ ${ms}ms بالعادة. الأذن تسمعها نوتتين بدل ضربة وحدة.`,
      why:`غالبًا تركيزك على يد وحدة (${fast}) واليد ${slow} تلحقها، أو اليد ${slow} عندها مسافة أبعد تتحرك لها قبل الضربة.`,
      fix:['اعزف بس الضربات المشتركة بدون اللي بينها، ببطء.','قل «الحين» بصوت وانزل باليدين على الكلمة، لين يصير صوتهم ضربة وحدة.','رجّع النوتات اللي بينها على 70% من السرعة، وحافظ على نفس الإحساس.'],check:'الفرق بين اليدين تحت 25ms.'})}
  /* 4) stops */
  if(c.hes.length>=2){const hb=hotBars(c,c.hes,'rt'),longest=Math.max(0,...c.hes.map(h=>h.extra||0));
    bad.push({title:'وقفات في نص العزف',what:`وقفت ${mrat(c.hes.length)}${hb.length?` في ${bl(hb)}`:''}${longest>.3?`، وأطولها ${longest.toFixed(1)} ثانية زيادة`:''}، في أماكن ما فيها وقفة بالقطعة.`,
      why:'الوقفة تجي غالبًا عند انتقال: اليد تغيّر مكانها، أو جملة جديدة تبدأ، أو مقطع ما انحفظ، فالمخ يوقف يدوّر وش بعده.',
      fix:['خذ كل وقفة لحالها: آخر نوتتين قبلها وأول نوتتين بعدها، 10 مرات.','وسّعها: مازورة قبل ومازورة بعد، 5 مرات.','اعزف القطعة كاملة أبطأ، والقاعدة: لا توقف حتى لو غلطت، كمّل.'],check:'تعزف القطعة كاملة بدون ولا وقفة، حتى لو على سرعة بطيئة.'})}
  if(S2.steady!=null&&S2.steady<70)bad.push({title:'سرعتك تتغير بين المقاطع',what:`السرعة تتغير ${c.tempoCv}% بين أجزاء القطعة.`,why:'غالبًا تسرع في المقاطع السهلة وتبطئ في الصعبة، فالقطعة تطلع مثل الموج.',
    fix:['حدد أصعب مقطع، وشوف أسرع سرعة تعزفه فيها نظيف.','اعزف القطعة كلها على هالسرعة مع المترونوم، حتى المقاطع السهلة.','لما تثبت، ارفع الكل 5 مع بعض.'],check:'التغيّر في السرعة تحت 6%.'});
  const lagExplains=c.hands.lagMs!=null&&Math.abs(c.hands.lagMs)>35&&c.chords.spreadMs!=null&&Math.abs(c.chords.spreadMs-Math.abs(c.hands.lagMs))<20;
  if(S2.sync!=null&&S2.sync<70&&!lagExplains)bad.push({title:'نوتات الكورد ما تنزل مع بعض',what:`نوتات الكورد الواحد تتفرق ${c.chords.spreadMs}ms (في الأصل ${c.chords.refMs}ms).`,
    why:'الأصابع تنزل وحدة ورا وحدة لأن شكل الكورد ما يكون جاهز قبل ما توصل، أو لأنك تضغط بالأصابع بدل وزن اليد.',
    fix:['قبل كل كورد بلحظة، شكّل يدك فوق المفاتيح بنفس شكل الكورد.','انزل بوزن اليد والرسغ مرة وحدة، والأصابع ثابتة مثل القالب.','تمرين: كل كورد 4 مرات ورا بعض ببطء، بعدين بالإيقاع.'],check:'التفريق تحت 25ms.'});
  if(c.dyn&&c.dyn.corr!=null&&S2.dynamics<70&&c.dyn.loud&&c.dyn.loud.length)bad.push({title:'العلو والهدوء غير الأصل',what:`عزفك أعلى من الأصل في ${bl(c.dyn.loud.slice(0,3).map(x=>x.bar))}${c.dyn.soft&&c.dyn.soft.length?`، وأهدى منه في ${bl(c.dyn.soft.slice(0,3).map(x=>x.bar))}`:''}.`,
    why:'غالبًا تعزف كل شي بنفس القوة، أو تضغط أقوى في المقاطع الصعبة من التوتر، فيضيع شكل الجملة (وين تكبر ووين تهدى).',
    fix:['اسمع الأصل من زر «▶ الأصلية» وحدد: وين يعلى ووين يهدى.','العالي: وزن اليد من الكتف والرسغ مرخي. الهادي: أطراف الأصابع قريبة من المفاتيح وضغط أبطأ.','خلّ اللحن دايم أعلى من المرافقة بشوي، حتى في المقاطع الهادية.'],check:'هالمازورات تختفي من قائمة «أعلى/أهدى من الأصل» في المقارنة الجاية.'});
  if(c.ped&&!c.ped.none&&c.ped.want>=3&&S2.pedal<70)bad.push({title:'الدواسة',what:`غيّرتها صح ${c.ped.hit} من ${c.ped.want} مرة${c.ped.bars.length?`، وفاتتك في ${bl(c.ped.bars.slice(0,4))}`:''}.`,
    why:'الغلط المعتاد إنك ترفع الدواسة وتنزلها مع الكورد الجديد بنفس اللحظة، فيا الصوت ينقطع يا يختلط القديم بالجديد. الصح إنها تتغير بعد الكورد بلحظة.',
    fix:['«بيدال متأخر»: اضغط الكورد الجديد، وبعدها على طول ارفع الدواسة ونزّلها.','تمرين: كوردات بطيئة C ثم F ثم G، وغيّر الدواسة بعد كل كورد، لين يصير الصوت متصل بدون خلط.','طبّقه على المازورات اللي فاتتك ببطء.'],check:'تغيّرها صح 8 من كل 10 مرات.'});
  if(!good.length)good.push('كمّلت القطعة، وهذا أهم شي. نشتغل على التفاصيل وحدة وحدة.');
  const goal=S2.accuracy<85?`ارفع النوتات الصح لـ ${Math.min(100,c.acc+7)}%`:S2.rhythm!=null&&S2.rhythm<85?`خلّ ${Math.min(100,(c.tim.inTolPct||0)+10)}% من ضرباتك بوقتها`:'نفس الدقة على سرعة أعلى بـ 5%';
  const top=bad.slice(0,3);
  const per=top.length===1?10:5,plan=top.length?`\n\nخطة تمرين اليوم (${per*top.length+5} دقيقة تقريبًا):\n${top.map((x,i)=>`• ${per} دقايق: ${x.title}`).join('\n')}\n• 5 دقايق: اعزف القطعة كاملة بدون ما توقف، وبعدها سوّ مقارنة جديدة.`:'';
  return `${c.shift?`ملاحظة: عزفتها ${shiftTxt(c.shift)}، فقارنتك على مقامك أنت (هذا مو غلط).\n\n`:''}اللي سويته زين:\n${good.map(x=>'• '+x).join('\n')}\n\n${top.length?`أهم الملاحظات:\n${top.map((x,i)=>`${i+1}. ${fbItem(x)}`).join('\n\n')}`:'عزف نظيف. الخطوة الجاية: ارفع السرعة 5–10% أو جرّب نسخة أصعب.'}${plan}\n\nهدفك الجاي: ${goal}.`}
{const base=ruleFeedback;ruleFeedback=function(){try{const t=feedback3();if(t)return t}catch(e){console.warn(e)}return base()}}
/* the AI coach gets the precise comparison numbers too */
{const base=cmpSummary;cmpSummary=function(){const c=CO.cmp;let s=base();if(c&&c.v===3){const R=CO.refScores;s+=`\nتفاصيل دقيقة (محسوبة على سرعته هو): التوقيت ${c.tim.inTolPct}% بوقته، متوسط البعد ${c.tim.medAbs}ms، تأخير ${c.tim.late} واستعجال ${c.tim.early}. تأخر اليد اليمين عن اليسار ${c.hands.lagMs??'—'}ms. أغلاط اليسار ${c.hands.errL} واليمين ${c.hands.errR}. وقفات ${c.hes.length}. تغيّر السرعة ${c.tempoCv??'—'}%. فرق نوتات الكورد ${c.chords.spreadMs??'—'}ms (الأصل ${c.chords.refMs}ms).${R?' الدرجات: '+Object.entries(R.S).map(([k,v])=>R.N[k]+' '+v).join('، '):''}`}return s}}
})();
