/* ================= real hands: a small 3D hand that moves like a pianist's =================
   Shape and motion follow measurements of concert pianists (FürElise motion capture, Stanford 2024: 15 pianists, 3D hands + key presses):
   - the hand glides sideways and is in place about 0.12 s before the note; it never snaps (90% of a shift is done 0.15–0.25 s early)
   - a finger rises about 1.5–2 cm, peaking ~0.15 s before it plays, then drops onto the key gathering speed
   - fingers that are not playing hover about 1 cm over the keys, in their natural fan, and move a little with their neighbours
   - knuckles ~3.5 cm over the keys and level with the wrist; the hand is ~3.3 white keys wide at the knuckles
   - the thumb lies on its side, lower and nearer the player than the fingertips, and slips under the palm to cross
   - long fingers reach further in for black keys, so the whole hand moves in a little
   World units are white-key widths (U, 23.5 mm): u across the keys, d into the keys from the front edge of the white keys, z up from the white key tops.
   The hand is drawn from a camera tilted 75° (so fingers read clearly); key spots are placed exactly where the keyboard is drawn. */
const H3={plan:{L:null,R:null},live:{L:null,R:null},cv:null,sh:null};
const H3C={SIN:Math.sin(62*Math.PI/180),COS:Math.cos(62*Math.PI/180),ZB:.5,TRAVEL:.22,HOVER:.42,LIFT:.78,MCPZ:1.95,REACH:2.3};
/* key centres in white-key units, the same for any camera */
const WU=(()=>{const a=new Float64Array(128);let n=0;for(let m=0;m<128;m++){if(isBlack(m))a[m]=n;else{a[m]=n+.5;n++}}return a})();
/* bones (U). fingers: [proximal, middle, distal]; thumb: [metacarpal, proximal, distal] */
/* bones (U), measured from the hand mesh (see handmesh.js). fingers: [knuckle→middle joint, →last joint, →tip joint]; thumb: [base→knuckle, →joint, →tip joint].
   The tip joint sits inside the fingertip, about a quarter key above the pad that touches the key (PAD). */
const HB={len:{1:[1.385,1.437,.632],2:[1.93,1.03,.49],3:[1.99,1.17,.52],4:[1.82,1.13,.51],5:[1.47,.86,.51]},
  rad:{1:[.5,.42,.39,.35],2:[.38,.345,.32,.28],3:[.4,.36,.33,.29],4:[.37,.335,.31,.27],5:[.32,.29,.27,.24]},
  /* knuckles relative to the middle knuckle: [across (toward the little finger), forward, up] */
  mcp:{2:[-.929,-.132,-.203],3:[0,0,0],4:[.817,-.296,-.17],5:[1.565,-.755,-.474]},cmc:[-1.119,-2.37,-.707],wrist:[.073,-3.9,.108],
  /* where each fingertip rests, relative to its own knuckle: [across, forward] */
  rest:{1:[-.78,1.05],2:[-.06,1.86],3:[0,1.92],4:[.06,1.84],5:[.2,1.5]},pad:{1:.3,2:.25,3:.26,4:.25,5:.23}};
const H3S=(()=>{const R={};for(let f=2;f<=5;f++){const L=HB.len[f],tab=[];for(let i=0;i<=64;i++){const a=i/64*1.8,b=a*.68,x=L[0]+L[1]*Math.cos(a)+L[2]*Math.cos(a+b),y=-(L[1]*Math.sin(a)+L[2]*Math.sin(a+b));tab.push({a,r:Math.hypot(x,y),ang:Math.atan2(y,x)})}R[f]=tab}return R})();
const mjs=x=>x<=0?0:x>=1?1:x*x*x*(10+x*(-15+6*x));/* minimum-jerk */
const sstep=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const v3=(x,y,z)=>({x,y,z}),vadd=(a,b)=>v3(a.x+b.x,a.y+b.y,a.z+b.z),vsub=(a,b)=>v3(a.x-b.x,a.y-b.y,a.z-b.z),vmul=(a,k)=>v3(a.x*k,a.y*k,a.z*k),vdot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,vlen=a=>Math.hypot(a.x,a.y,a.z),vnorm=a=>{const l=vlen(a)||1;return v3(a.x/l,a.y/l,a.z/l)},vcross=(a,b)=>v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x),vmix=(a,b,k)=>v3(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,a.z+(b.z-a.z)*k);
/* key spot for a finger: white keys a little in from the front, black keys near their front end */
function h3Key(m,thumb){const {kbH,ww}=G,blk=isBlack(m);const fy=blk?(thumb?.5:.42):(thumb?.81:.7);const z=blk?H3C.ZB:0;const up=(1-fy)*kbH/ww;return {u:WU[m],d:(up-z*H3C.COS)/H3C.SIN,z,blk}}
const h3DW=()=>((1-.7)*G.kbH/G.ww)/H3C.SIN;
/* ---------- the plan: where each hand should be, built once per song from the fingering ----------
   For every note there is a range of hand positions from which its finger can reach it (the thumb can tuck far under the hand,
   the little finger can stretch out, the middle finger hardly moves). Notes still held narrow the range further.
   The hand then takes the shortest path through those ranges (a pulled string: it stays still while it can, glides through
   scales, starts a leap only when it has to), is in place a little before each note, and the corners are smoothed. */
const H3R={1:[-3.65,2.3],2:[-2.35,-.15],3:[-.8,.8],4:[.28,2.05],5:[1.2,3.75]};/* thumb to little finger spans an octave comfortably, a ninth at a stretch *//* how far each finger's key can sit from the hand centre, toward the little finger (U) */
const H3REST={1:HB.mcp[2][0]+HB.rest[1][0],2:HB.mcp[2][0]+HB.rest[2][0],3:0,4:HB.mcp[4][0]+HB.rest[4][0],5:HB.mcp[5][0]+HB.rest[5][0]};
function h3Range(m,f,s,k){const r=H3R[f],c=H3REST[f],a=c+(r[0]-c)*k,b=c+(r[1]-c)*k,u=WU[m];return s>0?[u-b,u-a]:[u+a,u+b]}
function h3Funnel(pt){/* pt: [{t,lo,hi}] sorted by t; returns corner points of the shortest path through every [lo,hi] */
  const out=[];if(!pt.length)return out;let ax=pt[0].t,ay=(pt[0].lo+pt[0].hi)/2;out.push([ax,ay]);let i=1;
  while(i<pt.length){let up=null,dn=null,ui=-1,di=-1,moved=false;
    for(let j=i;j<pt.length;j++){const P=pt[j],dt=Math.max(1e-6,P.t-ax),su=(P.hi-ay)/dt,sd=(P.lo-ay)/dt;
      if(up===null){up=su;dn=sd;ui=di=j;continue}
      if(su<=up){if(su<dn){const Q=pt[di];ax=Q.t;ay=Q.lo;out.push([ax,ay]);i=di+1;moved=true;break}up=su;ui=j}
      if(sd>=dn){if(sd>up){const Q=pt[ui];ax=Q.t;ay=Q.hi;out.push([ax,ay]);i=ui+1;moved=true;break}dn=sd;di=j}}
    if(!moved){const L=pt[pt.length-1],dt=Math.max(1e-6,L.t-ax);const y=Math.max(L.lo,Math.min(L.hi,ay+((up+dn)/2)*dt));out.push([L.t,y]);break}}
  return out}
function h3Plan(hand){const gs=HANDS.groups[hand];if(!gs||!gs.length)return null;let P=H3.plan[hand];if(P&&P.src===gs&&P.kbH===G.kbH&&P.ww===G.ww)return P;
  const s=hand==='R'?1:-1,ev={1:[],2:[],3:[],4:[],5:[]},kf=[];const body=WU[62];
  gs.forEach(g=>{let blk=0,th=null,k=0;const end=Math.max(...g.n.map(n=>n.t+n.d));
    g.use.forEach(n=>{const f=+n.f;if(!(f>=1&&f<=5))return;k++;const on=Math.max(n.t,g.t);ev[f].push({on,off:Math.max(on+.06,n.t+n.d),m:n.m});if(isBlack(n.m))blk=Math.max(blk,f===1?.35:f===5?.3:.62);if(f===1)th=n.m});
    if(k)kf.push({t:g.t,end,blk,th,notes:g.use.filter(n=>+n.f>=1&&+n.f<=5).map(n=>({m:n.m,f:+n.f,off:n.t+n.d}))})});
  /* the same finger cannot hold one key until the instant it plays another: it lets go a little early (at least ~0.1 s, or half the time between) */
  for(let f=1;f<=5;f++){const E=ev[f];E.sort((a,b)=>a.on-b.on);for(let i=0;i+1<E.length;i++){const a=E[i],b=E[i+1];if(b.m===a.m&&b.on-a.off>.04)continue;const need=Math.min(.11,(b.on-a.on)*.45);if(b.on-a.off<need)a.off=Math.max(a.on+.03,b.on-need)}}
  /* ranges at each onset (a little early), including notes still held by other fingers */
  const LEAD=.085,pt=[];const held=[];
  kf.forEach((K,i)=>{for(let j=held.length-1;j>=0;j--)if(held[j].off<K.t+.03)held.splice(j,1);
    const all=K.notes.concat(held.filter(h=>!K.notes.some(n=>n.f===h.f)));let lo=-1e9,hi=1e9,lo2=-1e9,hi2=1e9;
    for(const n of all){const r=h3Range(n.m,n.f,s,.5),R2=h3Range(n.m,n.f,s,1);lo=Math.max(lo,r[0]);hi=Math.min(hi,r[1]);lo2=Math.max(lo2,R2[0]);hi2=Math.min(hi2,R2[1])}
    if(lo>hi){lo=lo2;hi=hi2}if(lo>hi){/* not every note can be reached: keep the new ones */lo=-1e9;hi=1e9;for(const n of K.notes){const R2=h3Range(n.m,n.f,s,1);lo=Math.max(lo,R2[0]);hi=Math.min(hi,R2[1])}if(lo>hi){const c=(lo+hi)/2;lo=c-.05;hi=c+.05}}
    const pk=kf[i-1],lead=pk?Math.min(LEAD,.3*(K.t-pk.t)):LEAD,prev=pt[pt.length-1];if(prev&&pk){/* the hand stays while the last notes are held, and leaves only when it must:
        at the release, or a little before it if the leap needs the time (pianists let go early to jump) */
      const dist=Math.max(0,Math.max(lo-prev.hi,prev.lo-hi)),dur=Math.min(.9,.3+.08*dist);
      if(dist>.5){/* a leap: hold through the last notes (at least until they are struck), then go */
        let depart=Math.max(pk.t+.03,Math.min(pk.end-.02,K.t-lead-.7*dur));depart=Math.min(depart,K.t-lead-.03);
        const stay=Math.min(Math.max(depart,K.t-lead-dur),K.t-lead-.05);
        if(depart>prev.t+.03)pt.push({t:depart,lo:prev.lo,hi:prev.hi,i:prev.i});if(stay>Math.max(depart,prev.t)+.06)pt.push({t:stay,lo:prev.lo,hi:prev.hi})}}
    pt.push({t:K.t-lead,lo,hi,i});K.notes.forEach(n=>held.push(n))});
  const path=h3Funnel(pt);
  /* sample at 120 Hz and smooth the corners (about 60 ms) */
  const t0=(path.length?path[0][0]:0)-1,t1=(path.length?path[path.length-1][0]:0)+2,DT=1/120,N=Math.max(2,Math.ceil((t1-t0)/DT)+1),raw=new Float32Array(N);let pi=0;
  for(let i=0;i<N;i++){const t=t0+i*DT;while(pi<path.length-2&&path[pi+1][0]<=t)pi++;const A=path[pi],B=path[Math.min(path.length-1,pi+1)];raw[i]=t<=A[0]?A[1]:t>=B[0]?B[1]:A[1]+(B[1]-A[1])*(t-A[0])/(B[0]-A[0])}
  const sm=(arr,sig)=>{const R=Math.ceil(sig*3/DT),w=[];let ws=0;for(let k=-R;k<=R;k++){const x=Math.exp(-.5*Math.pow(k*DT/sig,2));w.push(x);ws+=x}const o=new Float32Array(arr.length);for(let i=0;i<arr.length;i++){let a=0;for(let k=-R;k<=R;k++){const j=Math.max(0,Math.min(arr.length-1,i+k));a+=arr[j]*w[k+R]}o[i]=a/ws}return o};
  const U=sm(raw,.07);
  /* smoothing cuts corners; nudge the path back inside every note's range with small smooth bumps (keeps leaps on time) */
  {const sb=.045,R=Math.ceil(sb*3/DT),bump=[];for(let k=-R;k<=R;k++)bump.push(Math.exp(-.5*Math.pow(k*DT/sb,2)));
    for(let it=0;it<6;it++){let worst=0;for(const q of pt){if(q.i==null)continue;const i=Math.round((q.t-t0)/DT);if(i<0||i>=N)continue;const v=U[i],d=v<q.lo-.01?q.lo-v:v>q.hi+.01?q.hi-v:0;if(!d)continue;worst=Math.max(worst,Math.abs(d));
        for(let k=-R;k<=R;k++){const j=i+k;if(j>=0&&j<N)U[j]+=d*bump[k+R]}}if(worst<.02)break}}
  /* a human arm has a top speed (fast leaps reach about 1 m/s, ~40 white keys a second): where the notes ask for more, the hand is
     simply a little late and the fingers stretch or let go. Limit speed forwards and backwards and take the middle. */
  {const VM=75*DT,F=new Float32Array(U),B=new Float32Array(U);for(let i=1;i<N;i++)F[i]=Math.max(F[i-1]-VM,Math.min(F[i-1]+VM,F[i]));for(let i=N-2;i>=0;i--)B[i]=Math.max(B[i+1]-VM,Math.min(B[i+1]+VM,B[i]));
    for(let i=0;i<N;i++)U[i]=(F[i]+B[i])/2;const U2=sm(U,.03);for(let i=0;i<N;i++)U[i]=U2[i]}
  /* depth (in for black keys) and turn of the hand: step targets per note, eased the same way */
  const Dr=new Float32Array(N),Yr=new Float32Array(N);let ki=0;for(let i=0;i<N;i++){const t=t0+i*DT+LEAD+.1;while(ki<kf.length-1&&kf[ki+1].t<=t)ki++;const K=kf[ki];Dr[i]=K?K.blk:0;
    let yaw=-s*.06+.011*(U[i]-body);/* the elbow sits out to the side: near the middle the hand turns in toward the body, far out it straightens */if(K&&K.th!=null){const reach=(WU[K.th]-U[i])*s-H3REST[1];if(reach>.2)yaw-=s*Math.min(.13,reach*.05)}Yr[i]=Math.max(-.27,Math.min(.27,yaw))}
  const D=sm(Dr,.11),Y=sm(Yr,.12);
  /* where the hand leaves a held key behind, the finger lets go at that moment (then eases after the hand) */
  /* a note the hand cannot be near in time (the score asks the impossible): the finger reaches as far as it can toward it and lets go at once */
  const uAt=x=>{const i=Math.max(0,Math.min(N-1,Math.round((x-t0)/DT)));return U[i]};
  for(let f=1;f<=5;f++)for(const e of ev[f]){const r=H3R[f],off=(WU[e.m]-uAt(e.on))*s;if(off<r[0]-.4||off>r[1]+.4){e.far=Math.max(r[0]-.4,Math.min(r[1]+.4,off));e.off=Math.min(e.off,e.on+.12);e.esc=1}}
  for(let f=1;f<=5;f++)for(const e of ev[f]){if(e.far!=null)continue;const r=H3R[f];for(let x=e.on+.04;x<e.off;x+=DT){const i=Math.max(0,Math.min(N-1,Math.round((x-t0)/DT))),off=(WU[e.m]-U[i])*s;if(off<r[0]-.2||off>r[1]+.2){e.off=x;e.esc=1;break}}}
  kf.forEach(K=>{K.n=K.notes.length});
  P={src:gs,kbH:G.kbH,ww:G.ww,s,ev,kf,t0,DT,U,D,Y};H3.plan[hand]=P;return P}
/* is the hand in use? 1 while playing, fading out when it has nothing to play for a while (and back in before it starts again) */
function h3Presence(P,t){const kf=P.kf;let lo=0,hi=kf.length;while(lo<hi){const md=(lo+hi)>>1;if(kf[md].t<=t)lo=md+1;else hi=md}
  const prev=lo>0?kf[lo-1]:null,next=lo<kf.length?kf[lo]:null;let lastEnd=-9;for(let i=lo-1;i>=0&&i>=lo-6;i--)lastEnd=Math.max(lastEnd,kf[i].end);
  const after=prev?t-lastEnd:9,before=next?next.t-t:9;if(after<=1.2||before<=1.4)return 1;const a=Math.max(0,1-(after-1.2)/.6),b=Math.max(0,1-(before-1.4)/.6);return Math.max(a,b)}
function h3HandAt(P,t){const x=(t-P.t0)/P.DT,i=Math.max(0,Math.min(P.U.length-2,Math.floor(x))),k=Math.max(0,Math.min(1,x-i));const L=(A)=>A[i]+(A[i+1]-A[i])*k;
  let sink=0;{const kf=P.kf;let a=0,b=kf.length-1,j=-1;while(a<=b){const md=(a+b)>>1;if(kf[md].t<=t){j=md;a=md+1}else b=md-1}if(j>=0&&kf[j].n>=3){const q=(t-kf[j].t)/.32;if(q<1)sink=.16*Math.sin(Math.PI*Math.min(1,q*2.2))*(1-q)}}
  return {u:L(P.U),d:L(P.D),yaw:L(P.Y),sink}}
/* ---------- the hand frame ---------- */
function h3Frame(hand,st){const s=hand==='R'?1:-1,c=Math.cos(st.yaw),sn=Math.sin(st.yaw);const F=v3(sn,c,0),R=v3(c,-sn,0),Z=v3(0,0,1);
  const O=v3(st.u,h3DW()-H3C.REACH+st.d*.85,H3C.MCPZ-(st.sink||0));
  const at=(a,b,z)=>vadd(O,vadd(vmul(R,a*s),vadd(vmul(F,b),vmul(Z,z))));return {s,F,R,Z,O,at,yaw:st.yaw,hand}}
/* where a free fingertip rests: fingers in their natural fan over the white keys, the thumb on its side near the front of the keys */
function h3Rest(f,fr){if(f===1){const p=fr.at(HB.mcp[2][0]+HB.rest[1][0],0,0),dt=((1-.81)*G.kbH/G.ww)/H3C.SIN;return v3(p.x,dt-.1,H3C.HOVER+.05)}
  /* free fingertips rest over the white keys where they would play (the long finger a touch further in, the little finger a touch nearer) */
  const p=fr.at(HB.mcp[f][0]+HB.rest[f][0],0,0);return v3(p.x,h3DW()+(f===3?.12:f===5?-.12:0),H3C.HOVER)}
/* ---------- fingers in time: where each fingertip should be at time t ---------- */
function h3Tip(P,f,t,fr){const E=P.ev[f];let lo=0,hi=E.length;while(lo<hi){const md=(lo+hi)>>1;if(E[md].on<=t)lo=md+1;else hi=md}
  /* continuous by construction: on the key from press to release; after release it eases back to its place in the hand; before the next note
     it eases onto the next key and is there exactly on time. Early let-go (leaps, same finger again) is already in the plan. */
  const prev=lo>0?E[lo-1]:null,next=lo<E.length?E[lo]:null,th=f===1,rest=h3Rest(f,fr);
  /* where the finger meets this note's key (for an out-of-reach note: as far as the hand allows, toward it) */
  const keyOf=(e,F)=>{const K=h3Key(e.m,th);if(e.far==null)return K;const q=vadd(F.O,vmul(F.R,F.s*e.far));return {u:q.x,d:K.d,z:K.z,blk:K.blk}};
  if(prev&&t<=prev.off){const K=keyOf(prev,fr),p=Math.min(1,(t-prev.on)/.028);return {p:v3(K.u,K.d,K.z-H3C.TRAVEL*p),down:1,lift:0,m:prev.m,on:1,soon:next?next.on-t:9,w:1}}
  let pos=rest,z=H3C.HOVER,lift=0,wN=0;
  if(prev){const K=keyOf(prev,fr),w=sstep((t-prev.off)/(prev.esc?.13:.3));pos=vmix(v3(K.u,K.d,0),rest,w);const zr=K.z+H3C.HOVER*sstep((t-prev.off)/.12);z=zr+(H3C.HOVER-zr)*w}
  if(next){const K=next.far!=null&&fr.P?keyOf(next,h3Frame(fr.hand,h3HandAt(fr.P,next.on))):h3Key(next.m,th),gap=next.on-(prev?prev.off:next.on-9),Tp=Math.min(gap,Math.max(.04,Math.min(.4,gap*.85))),w=mjs((t-(next.on-Tp))/Tp);
    /* the finger shapes itself for the next key relative to where the hand will be then, and the hand carries it there */
    let Kn=v3(K.u,K.d,0);if(w>0&&fr.P){const fN=h3Frame(fr.hand,h3HandAt(fr.P,next.on)),rel=vsub(Kn,fN.O),lx=vdot(rel,fN.R),ly=vdot(rel,fN.F);Kn=vadd(fr.O,vadd(vmul(fr.R,lx),vmul(fr.F,ly)));Kn.z=0}
    pos=vmix(pos,Kn,w);wN=w;
    const hl=Math.max(.3,Math.min(H3C.LIFT,.24+.9*gap)),Tf=Math.min(.15,gap*.55),Tr=Math.min(.3,Math.max(0,gap-Tf-.04)),t0=next.on-Tf,tr0=t0-Tr,base=K.z;
    if(t>=t0){const x=(t-t0)/Tf;const top=base+hl;z=top+(base-top)*x*x;lift=1}
    else if(Tr>0&&t>=tr0){const x=sstep((t-tr0)/Tr);const top=base+hl;z=z+(top-z)*x;lift=x}
    else z=z+(base+H3C.HOVER-z)*w}
  return {p:v3(pos.x,pos.y,z),down:0,lift,m:next?next.m:null,on:0,soon:next?next.on-t:9,w:wN}}
/* ---------- inverse kinematics ---------- */
function h3Finger(f,M,T,fr){const v=vsub(T,M),hu=v.x,hd=v.y;let ang=Math.atan2(hu,hd),abd=ang-fr.yaw;while(abd>Math.PI)abd-=2*Math.PI;while(abd<-Math.PI)abd+=2*Math.PI;
  const lim=f===5?.42:f===2?.36:.3;abd=Math.max(-lim,Math.min(lim,abd));const pa=fr.yaw+abd,e=v3(Math.sin(pa),Math.cos(pa),0);
  const a=hu*e.x+hd*e.y,b=v.z,dist=Math.hypot(a,b);const tab=H3S[f];let row;
  if(dist>=tab[0].r)row=tab[0];else if(dist<=tab[64].r)row=tab[64];else{let i=0;while(i<64&&tab[i+1].r>dist)i++;const r0=tab[i],r1=tab[i+1],k=(dist-r0.r)/(r1.r-r0.r);row={a:r0.a+(r1.a-r0.a)*k,ang:r0.ang+(r1.ang-r0.ang)*k}}
  let t1=row.ang-Math.atan2(b,a);t1=Math.max(-.5,Math.min(1.45,t1));const t2=row.a,t3=t2*.68,L=HB.len[f];
  const dir=th=>vadd(vmul(e,Math.cos(th)),v3(0,0,-Math.sin(th)));const J1=M,J2=vadd(J1,vmul(dir(t1),L[0])),J3=vadd(J2,vmul(dir(t1+t2),L[1])),J4=vadd(J3,vmul(dir(t1+t2+t3),L[2]));
  return [J1,J2,J3,J4]}
function h3Thumb(C,T,fr){const L=HB.len[1],s=fr.s;let md=vnorm(vadd(vnorm(vsub(T,C)),vadd(vmul(fr.F,.12),v3(-fr.R.x*s*.12,-fr.R.y*s*.12,-.22))));let M=vadd(C,vmul(md,L[0]));
  let ax=vsub(T,M),d=vlen(ax);const tot=L[1]+L[2]-.02;if(d>tot){M=vadd(M,vmul(vnorm(ax),Math.min(d-tot,.9)));ax=vsub(T,M);d=vlen(ax)}
  if(d>tot){T=vadd(M,vmul(vnorm(ax),tot));ax=vsub(T,M);d=tot}
  /* the thumb's last joint bends a little toward the fingers, so its tip lies along the keys like theirs */
  const an=vnorm(ax),pole=vnorm(vadd(v3(0,0,.55),vadd(vmul(fr.R,s*.85),vmul(fr.F,-.25)))),pp=vnorm(vsub(pole,vmul(an,vdot(pole,an))));
  const ca=Math.max(-1,Math.min(1,(L[1]*L[1]+d*d-L[2]*L[2])/(2*L[1]*Math.max(d,1e-4)))),sa=Math.sqrt(1-ca*ca);const I=vadd(M,vadd(vmul(an,L[1]*ca),vmul(pp,L[1]*sa)));
  return [C,M,I,T]}
/* ---------- drawing ---------- */
const SKC={alb:[236,192,160],sh:[150,88,66],hi:[255,232,214],rim:[196,112,92],nail:[238,196,182],nailTip:[246,226,214]};
const rgb=(a,k=1)=>`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${k})`,mixc=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
function h3Cam(){const {kbTop,kbH,ww}=G,oX=(()=>{for(let m=G.lo;m<=G.hi;m++)if(G.x[m]!=null&&!isBlack(m))return G.x[m]+G.w[m]/2-WU[m]*ww;return 0})();
  const yF=kbTop+kbH,S=H3C.SIN,C=H3C.COS;const V=v3(0,-C,S);/* toward the camera */
  return {ww,yF,oX,P:p=>({x:oX+p.x*ww,y:yF-(p.y*S+p.z*C)*ww}),V,depth:p=>-p.y*C+p.z*S}}
const LIGHT=vnorm(v3(-.32,-.28,1));
/* a soft tapered capsule from 3D point a to b, shaded like a cylinder lit from above */
function h3Cap(c,cam,a,b,ra,rb,col,opt){const A=cam.P(a),B=cam.P(b),r0=ra*cam.ww,r1=rb*cam.ww,dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy);
  c.beginPath();if(L<=Math.abs(r0-r1)+.5){const big=r0>r1?A:B;c.arc(big.x,big.y,Math.max(r0,r1),0,6.2832)}
  else{const th=Math.atan2(dy,dx),ph=Math.acos(Math.max(-1,Math.min(1,(r0-r1)/L)));c.arc(A.x,A.y,r0,th+ph,th-ph+2*Math.PI);c.arc(B.x,B.y,r1,th-ph,th+ph)}c.closePath();
  if(opt&&opt.shadow){c.fill();return}
  /* cylinder shading across the visible width */
  const ax=vnorm(vsub(b,a)),n1=vnorm(vsub(cam.V,vmul(ax,vdot(cam.V,ax)))),n2=vcross(ax,n1);const mid=vmix(a,b,.5),rm=(ra+rb)/2;
  const p0=cam.P(vadd(mid,vmul(n2,-rm))),p1=cam.P(vadd(mid,vmul(n2,rm)));const g=c.createLinearGradient(p0.x,p0.y,p1.x,p1.y);
  for(const s of [-1,-.7,-.35,0,.35,.7,1]){const n=vadd(vmul(n2,s),vmul(n1,Math.sqrt(Math.max(0,1-s*s))));const dif=Math.max(0,vdot(n,LIGHT)),spec=Math.pow(Math.max(0,vdot(vnorm(vadd(LIGHT,cam.V)),n)),18)*.18;
    let cc=mixc(SKC.sh,col||SKC.alb,Math.min(1,.28+dif*.85));cc=mixc(cc,SKC.rim,Math.pow(Math.abs(s),5)*.35);cc=mixc(cc,SKC.hi,spec);g.addColorStop((s+1)/2,rgb(cc))}
  c.fillStyle=g;c.fill();if(opt&&opt.line){c.strokeStyle=opt.line;c.lineWidth=Math.max(.7,cam.ww*.022);c.stroke()}}
function h3Ball(c,cam,p,r,k){const P=cam.P(p),R=r*cam.ww,g=c.createRadialGradient(P.x-R*.25,P.y-R*.35,R*.1,P.x,P.y,R);g.addColorStop(0,`rgba(255,238,222,${.32*k})`);g.addColorStop(1,'rgba(255,238,222,0)');c.fillStyle=g;c.beginPath();c.arc(P.x,P.y,R,0,6.2832);c.fill()}
function h3Nail(c,cam,J3,J4,r,thumb){const ax=vsub(J4,J3),L=vlen(ax),an=vnorm(ax);const base=vadd(J3,vmul(an,L*(thumb?.42:.4))),tip=vadd(J4,vmul(an,-r*.5));
  const up=v3(0,0,1),side=vnorm(vcross(an,up)),nrm=vnorm(vcross(side,an));const lift=vmul(nrm,r*.92*(thumb?.7:1));
  const A=cam.P(vadd(base,lift)),B=cam.P(vadd(tip,lift));const vis=Math.abs(vdot(nrm,cam.V));if(vis<.12)return;const w=r*cam.ww*(thumb?.95:1.08)*Math.max(.45,vis),dx=B.x-A.x,dy=B.y-A.y,ln=Math.hypot(dx,dy);if(ln<1)return;
  c.save();c.translate(A.x,A.y);c.rotate(Math.atan2(dy,dx));const g=c.createLinearGradient(0,0,ln,0);g.addColorStop(0,rgb(SKC.nail,.55));g.addColorStop(.8,rgb(SKC.nail,.8));g.addColorStop(1,rgb(SKC.nailTip,.9));
  c.fillStyle=g;c.beginPath();c.moveTo(0,-w*.42);c.lineTo(ln*.78,-w*.5);c.quadraticCurveTo(ln*1.02,-w*.5,ln*1.02,0);c.quadraticCurveTo(ln*1.02,w*.5,ln*.78,w*.5);c.lineTo(0,w*.42);c.quadraticCurveTo(-w*.18,0,0,-w*.42);c.fill();
  c.strokeStyle='rgba(150,92,80,.22)';c.lineWidth=Math.max(.5,cam.ww*.012);c.stroke();c.fillStyle='rgba(255,255,255,.22)';c.beginPath();c.ellipse(ln*.45,-w*.16,ln*.28,w*.1,0,0,6.2832);c.fill();c.restore()}
/* the back of the hand: a smooth outline through knuckles, edges and wrist */
function h3PalmPath(c,cam,fr,thumb){const s=fr.s;const P=q=>cam.P(fr.at(q[0],q[1],q[2]));
  const pts=[[-1.4,.0,-.05],[-.98,.22,.3],[0,.28,.34],[.93,.1,.27],[1.76,-.24,.1],[2.1,-.6,-.12],[2.1,-1.9,-.08],[1.62,-3.9,.02],[-.98,-3.9,.02]].map(P);
  if(thumb){/* thenar mound and web: from the wrist along the thumb's long bone to its first joint, then back to the index knuckle */
    const M=thumb[1],C=thumb[0],mid=vmix(C,M,.55),idx=fr.at(-1.38,-.25,-.05),web=vmix(M,idx,.45);const side=vsub(mid,fr.at(-.4,-1.6,0));const bulge=vadd(mid,vmul(vnorm(v3(side.x,side.y,0)),.42));
    pts.push(cam.P(vadd(C,v3(0,0,.15))),cam.P(vadd(bulge,v3(0,0,.1))),cam.P(vadd(M,v3(0,0,.12))),cam.P(vadd(web,v3(0,0,.05))))}
  else pts.push(P([-1.78,-2.5,-.3]),P([-1.8,-1.25,-.22]));
  c.beginPath();const n=pts.length;for(let i=0;i<n;i++){const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];if(i===0)c.moveTo(p1.x,p1.y);c.bezierCurveTo(p1.x+(p2.x-p0.x)/6,p1.y+(p2.y-p0.y)/6,p2.x-(p3.x-p1.x)/6,p2.y-(p3.y-p1.y)/6,p2.x,p2.y)}c.closePath();return pts}
function h3DrawHand(c,cam,fr,J,thumb,info,hand,shadow){const s=fr.s;const col=SKC.alb;
  const elbow=vadd(fr.at(...HB.wrist),v3(s*2.6,-9,1.2)),wr=fr.at(...HB.wrist);
  if(!shadow){/* forearm */h3Cap(c,cam,vadd(wr,v3(0,0,-.05)),vmix(wr,elbow,.75),1.22,1.5,col)}
  /* thumb (under the palm edge) */
  const tr=HB.rad[1];h3Cap(c,cam,thumb[0],thumb[1],tr[0]*1.15,tr[1]*1.08,col,shadow?{shadow:1}:{line:'rgba(120,62,44,.28)'});h3Cap(c,cam,thumb[1],thumb[2],tr[1],tr[2],col,shadow?{shadow:1}:{line:'rgba(120,62,44,.28)'});h3Cap(c,cam,thumb[2],thumb[3],tr[2],tr[3],col,shadow?{shadow:1}:{line:'rgba(120,62,44,.28)'});
  if(!shadow)h3Nail(c,cam,thumb[2],thumb[3],tr[3],1);
  /* palm */
  const pts=h3PalmPath(c,cam,fr,thumb);if(shadow){c.fill()}else{const a=cam.P(fr.at(-1.6,-1.5,.1)),b=cam.P(fr.at(2.1,-1.5,.1));const g=c.createLinearGradient(a.x,a.y,b.x,b.y);
    g.addColorStop(0,rgb(mixc(SKC.sh,col,.62)));g.addColorStop(.18,rgb(mixc(col,SKC.hi,.05)));g.addColorStop(.55,rgb(mixc(col,SKC.hi,.12)));g.addColorStop(.86,rgb(mixc(SKC.sh,col,.82)));g.addColorStop(1,rgb(mixc(SKC.sh,col,.55)));
    c.fillStyle=g;c.fill();c.strokeStyle='rgba(120,62,44,.3)';c.lineWidth=Math.max(.7,cam.ww*.022);c.stroke();
    /* soft light from above, darker toward the wrist where it turns away */
    c.save();c.clip();const w0=cam.P(fr.at(0,-3.9,0)),k0=cam.P(fr.at(0,.2,0));const g2=c.createLinearGradient(k0.x,k0.y,w0.x,w0.y);g2.addColorStop(0,'rgba(255,240,226,.16)');g2.addColorStop(.5,'rgba(255,240,226,0)');g2.addColorStop(1,'rgba(120,60,40,.12)');c.fillStyle=g2;c.fill();
    /* knuckles: light bumps with soft valleys between them */
    for(let f=2;f<=5;f++){const k=HB.mcp[f],p=cam.P(fr.at(k[0],k[1]-.05,.42)),R=cam.ww*HB.rad[f][0]*1.15,g3=c.createRadialGradient(p.x-R*.2,p.y-R*.3,R*.1,p.x,p.y,R);g3.addColorStop(0,'rgba(255,240,228,.42)');g3.addColorStop(1,'rgba(255,240,228,0)');c.fillStyle=g3;c.beginPath();c.arc(p.x,p.y,R,0,6.2832);c.fill();
      if(f<5){const k2=HB.mcp[f+1],v=cam.P(fr.at((k[0]+k2[0])/2,(k[1]+k2[1])/2-.25,.3)),Rv=cam.ww*.3,g4=c.createRadialGradient(v.x,v.y,0,v.x,v.y,Rv);g4.addColorStop(0,'rgba(140,76,54,.2)');g4.addColorStop(1,'rgba(140,76,54,0)');c.fillStyle=g4;c.beginPath();c.ellipse(v.x,v.y,Rv*.7,Rv*1.3,0,0,6.2832);c.fill()}}
    /* tendons from the wrist to each knuckle */
    c.lineCap='round';for(let f=2;f<=5;f++){const k=HB.mcp[f],p=cam.P(fr.at(k[0]*.92,k[1]-.35,.3)),m=cam.P(fr.at(k[0]*.62+.08,-1.7,.22)),q=cam.P(fr.at(k[0]*.35+.2,-3.1,.12));const g5=c.createLinearGradient(p.x,p.y,q.x,q.y);g5.addColorStop(0,'rgba(255,238,224,.13)');g5.addColorStop(1,'rgba(255,238,224,0)');
      c.strokeStyle=g5;c.lineWidth=cam.ww*.16;c.beginPath();c.moveTo(p.x,p.y);c.quadraticCurveTo(m.x,m.y,q.x,q.y);c.stroke()}
    c.restore()}
  /* fingers, lowest first so a finger crossing over is drawn on top */
  const order=[2,3,4,5].sort((a,b)=>(J[a][3].z+J[a][2].z)-(J[b][3].z+J[b][2].z));
  for(const f of order){const j=J[f],r=HB.rad[f];if(shadow){for(let i=0;i<3;i++)h3Cap(c,cam,j[i],j[i+1],r[i],r[i+1],col,{shadow:1});continue}
    const ln={line:'rgba(120,62,44,.3)'};h3Cap(c,cam,j[0],j[1],r[0],r[1],col,ln);h3Cap(c,cam,j[1],j[2],r[1],r[2],col,ln);h3Cap(c,cam,j[2],j[3],r[2],r[3],col,ln);
    h3Ball(c,cam,vadd(j[0],v3(0,0,r[0]*.55)),r[0]*1.05,.9);h3Ball(c,cam,vadd(j[1],v3(0,0,r[1]*.6)),r[1]*.9,.7);
    /* knuckle creases */
    const crease=(p,q,rr)=>{const A=cam.P(p),B=cam.P(q),dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,w=rr*cam.ww*.42;c.strokeStyle='rgba(130,70,52,.2)';c.lineWidth=Math.max(.5,cam.ww*.016);c.beginPath();c.moveTo(A.x+nx*w,A.y+ny*w);c.quadraticCurveTo(A.x+dx/L*w*.35,A.y+dy/L*w*.35,A.x-nx*w,A.y-ny*w);c.stroke()};
    crease(j[1],j[2],r[1]);crease(j[2],j[3],r[2]);
    h3Nail(c,cam,j[2],j[3],r[3],0)}
  if(shadow)return;
  /* playing fingers glow in the hand's colour, and show their number */
  const colH=hand==='L'?S.c2:S.c1;for(let f=1;f<=5;f++){const I=info[f];if(!I)continue;const tip=f===1?thumb[3]:J[f][3],P=cam.P(tip),rr=(f===1?HB.rad[1][3]:HB.rad[f][3])*cam.ww;
    const a=I.on?1:I.soon<.35?Math.max(0,1-I.soon/.35)*.55:0;if(a>.02){c.save();c.globalAlpha=a;c.strokeStyle=colH;c.lineWidth=Math.max(2,cam.ww*.07);c.shadowColor=colH;c.shadowBlur=cam.ww*.35;c.beginPath();c.arc(P.x,P.y,rr*1.25,0,6.2832);c.stroke();c.restore()}
    if(a>.2){c.save();c.globalAlpha=Math.min(1,a*1.3);const fs=Math.max(9*G.sc,cam.ww*.32);const base=f===1?thumb[2]:J[f][2],B=cam.P(base),tx=B.x+(P.x-B.x)*.1,ty=B.y+(P.y-B.y)*.1;
      c.fillStyle=I.on?colH:'rgba(40,24,16,.62)';c.beginPath();c.arc(tx,ty,fs*.62,0,6.2832);c.fill();c.font=`800 ${fs}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(f,tx,ty+fs*.04);c.restore()}}}
/* ---------- free play: no song, follow the keys you hold ---------- */
function h3LiveState(hand,dt){const st=currentHand(hand);let L=H3.live[hand];const s=hand==='R'?1:-1;if(!st){if(L){L.idle=(L.idle||0)+dt;for(let f=1;f<=5;f++){const F=L.f[f];if(F){F.on=0;F.p+=(0-F.p)*Math.min(1,dt*14)}}}return L&&L.idle<4?L:null}
  const tg=st.tg;let su=0,k=0;for(let f=1;f<=5;f++)if(tg[f].on){const r=f===1?HB.rest[1][0]+HB.mcp[2][0]:HB.mcp[f][0]+HB.rest[f][0];su+=WU[tg[f].m]-s*r;k++}
  const u=k?su/k:(L?L.u:WU[hand==='R'?64:52]);if(!L){L={u,vu:0,f:{}};H3.live[hand]=L}L.idle=0;const w=1-Math.pow(.0009,dt);L.vu+=((u-L.u)*120-L.vu*22)*dt;L.u+=L.vu*dt;
  for(let f=1;f<=5;f++){const F=L.f[f]||(L.f[f]={p:0,m:tg[f].m});const on=tg[f].on?1:0;F.p+=(on-F.p)*Math.min(1,dt*(on?40:14));F.m=tg[f].m;F.on=on}return L}
/* ---------- the real hand: a skinned 3D mesh drawn with WebGL ----------
   Mesh: WebXR Input Profiles "generic-hand", © 2019 Amazon, MIT License ("Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software ... THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND."). Bones are posed from the motion above; skin is lit in the shader. */
const H3G={ok:null,gl:null,cv:null,prog:null,loc:{},n:0,B:null,idx:null};
const H3VS=`attribute vec3 aP;attribute vec3 aN;attribute vec4 aJ;attribute vec4 aW;attribute vec4 aK;uniform mat4 uB[25];uniform mat4 uH;uniform mat4 uP;varying vec3 vN;varying vec4 vK;
void main(){mat4 S=aW.x*uB[int(aJ.x)]+aW.y*uB[int(aJ.y)]+aW.z*uB[int(aJ.z)]+aW.w*uB[int(aJ.w)];vec4 w=uH*(S*vec4(aP,1.0));vN=normalize(mat3(uH)*(mat3(S)*aN));vK=aK;gl_Position=uP*w;}`;
/* skin: soft key light from above-left, a weak fill from the right, sky light from above; light bleeding red where the light turns (skin is translucent);
   knuckles a little redder, fingertips pinker, nails pale and glossy; the occlusion baked into the mesh darkens the gaps between fingers */
const H3FS=`precision mediump float;varying vec3 vN;varying vec4 vK;uniform vec3 uL;uniform vec3 uV;uniform float uA;uniform vec3 uS;
void main(){vec3 N=normalize(vN);float ao=mix(.42,1.,vK.w);float d1=dot(N,uL);float wrap=clamp((d1+.3)/1.3,0.,1.);float d2=clamp(dot(N,normalize(vec3(.65,-.25,.45))),0.,1.);float hemi=.5+.5*N.z;
 vec3 alb=uS;alb=mix(alb,alb*vec3(1.,.8,.76),vK.y*.6);alb=mix(alb,vec3(.96,.74,.68),vK.z*.25);
 vec3 col=alb*(wrap*.8*mix(.7,1.,vK.w)+d2*.1+hemi*.24*ao+.05);col+=vec3(.55,.1,.05)*pow(1.-abs(d1),3.)*.2*ao;
 vec3 H=normalize(uL+uV);float sp=pow(max(dot(N,H),0.),20.)*.07*ao;
 col=mix(col,vec3(.98,.88,.86)*(.48+.58*wrap),vK.x*.85);sp+=vK.x*pow(max(dot(N,H),0.),60.)*.35;
 float rim=pow(1.-max(dot(N,uV),0.),2.4);col=mix(col,col*vec3(.72,.52,.46),rim*.5);
 gl_FragColor=vec4((col+sp)*uA,uA);}`;
function h3GLInit(){if(H3G.ok!==null)return H3G.ok;H3G.ok=false;try{if(typeof HANDMESH==='undefined')return false;const cv=document.createElement('canvas');const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true});if(!gl)return false;
  const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,H3VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,H3FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
  const bin=atob(HANDMESH.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);const nv=HANDMESH.nv,ni=HANDMESH.ni;let o=0;
  const take=(n)=>{const a=u8.slice(o,o+n);o+=n;return a};const pos=new Float32Array(take(nv*12).buffer);/* the rounded end of the hand at the wrist is drawn in a little, so it stays inside the forearm */for(let i=0;i<nv;i++){const y=pos[i*3+1];if(y<-3.55){const k=Math.min(1,(-3.55-y)/.45),q=1-.14*k;pos[i*3]=.13+(pos[i*3]-.13)*q;pos[i*3+2]=.1+(pos[i*3+2]-.1+.02*k)*q}}const nrm=take(nv*3),jn=take(nv*4),wt=take(nv*4),att=take(nv*4),ix=new Uint16Array(take(ni*2).buffer);
  const L={};const buf=(data,name,size,type,norm)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);L[name]={b,size,type,norm,at:gl.getAttribLocation(pr,name)}};
  buf(pos,'aP',3,gl.FLOAT,false);buf(new Int8Array(nrm.buffer),'aN',3,gl.BYTE,true);buf(jn,'aJ',4,gl.UNSIGNED_BYTE,false);buf(wt,'aW',4,gl.UNSIGNED_BYTE,true);buf(att,'aK',4,gl.UNSIGNED_BYTE,true);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
  for(const u of ['uB','uH','uP','uL','uV','uA','uS'])L[u]=gl.getUniformLocation(pr,u);
  /* the forearm: a tube in the hand's own space that starts inside the wrist and swallows the end of the hand mesh, so hand and arm are
     one piece (it used to be a flat shape drawn under the hand, and the rounded end of the hand showed as a disc at the wrist) */
  {const NS=28,NR=18,fp=[],fn=[],fi=[];const A0=-3.4,ex=2.4,ey=-10.6,ez=-.35;
    for(let r=0;r<=NR;r++){const k=r/NR,y=A0+(ey-A0)*k,e=Math.min(1,Math.max(0,(A0-y)/.6)),g=Math.min(1,Math.max(0,(-4.2-y)/4.5)),gs=g*g*(3-2*g);
      const rx=1.1+.11*e+.32*gs,rz=.78+.14*e+.3*gs,cx=.13+ex*Math.pow(k,1.4),cz=.12*e+ez*k;
      for(let j=0;j<NS;j++){const a=j/NS*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);fp.push(cx+rx*ca,y,cz+rz*sa);const nx=ca/rx,nz=sa/rz,l=Math.hypot(nx,nz);fn.push(Math.round(nx/l*127),0,Math.round(nz/l*127))}}
    for(let r=0;r<NR;r++)for(let j=0;j<NS;j++){const a=r*NS+j,b=r*NS+(j+1)%NS,c=a+NS,d=b+NS;fi.push(a,c,b,b,c,d)}
    const nvA=fp.length/3,A={};A.aP=new Float32Array(fp);A.aN=new Int8Array(fn);A.aJ=new Uint8Array(nvA*4);A.aW=new Uint8Array(nvA*4);A.aK=new Uint8Array(nvA*4);
    for(let i=0;i<nvA;i++){A.aW[i*4]=255;A.aK[i*4+3]=255}
    const mk=(d)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b};
    const arm={n:fi.length,ib:gl.createBuffer()};for(const k of ['aP','aN','aJ','aW','aK'])arm[k]=mk(A[k]);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,arm.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(fi),gl.STATIC_DRAW);L.arm=arm}
  /* bind positions of the 25 joints */const B=HANDMESH.names.map(n=>{const q=HANDMESH.joints[n];return v3(q[0],q[1],q[2])});
  Object.assign(H3G,{ok:true,gl,cv,prog:pr,loc:L,n:ni,ib,B,idx:Object.fromEntries(HANDMESH.names.map((n,i)=>[n,i]))})}catch(e){console.warn('hands: WebGL off',e);H3G.ok=false}return H3G.ok}
/* rotation taking unit a to unit b (smallest turn), as 3×3 rows */
function h3RotTo(a,b){const v=vcross(a,b),c=vdot(a,b);if(c<-.9999){const p=Math.abs(a.x)<.9?v3(1,0,0):v3(0,1,0),ax=vnorm(vcross(a,p));return [[2*ax.x*ax.x-1,2*ax.x*ax.y,2*ax.x*ax.z],[2*ax.y*ax.x,2*ax.y*ax.y-1,2*ax.y*ax.z],[2*ax.z*ax.x,2*ax.z*ax.y,2*ax.z*ax.z-1]]}
  const k=1/(1+c);return [[v.x*v.x*k+c,v.x*v.y*k-v.z,v.x*v.z*k+v.y],[v.y*v.x*k+v.z,v.y*v.y*k+c,v.y*v.z*k-v.x],[v.z*v.x*k-v.y,v.z*v.y*k+v.x,v.z*v.z*k+c]]}
const m3mul=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j])),m3v=(A,v)=>v3(A[0][0]*v.x+A[0][1]*v.y+A[0][2]*v.z,A[1][0]*v.x+A[1][1]*v.y+A[1][2]*v.z,A[2][0]*v.x+A[2][1]*v.y+A[2][2]*v.z);
function h3AxisRot(ax,an){const c=Math.cos(an),s=Math.sin(an),t=1-c,{x,y,z}=ax;return [[t*x*x+c,t*x*y-s*z,t*x*z+s*y],[t*x*y+s*z,t*y*y+c,t*y*z-s*x],[t*x*z-s*y,t*y*z+s*x,t*z*z+c]]}
/* bone matrices (hand space → posed hand space) from the joint positions the motion worked out */
function h3Bones(fr,J,thumb){const G3=H3G,B=G3.B,I=G3.idx,out=new Float32Array(25*16),R0=[[1,0,0],[0,1,0],[0,0,1]];
  const loc=p=>{const r=vsub(p,fr.O);return v3(vdot(r,fr.R)*fr.s,vdot(r,fr.F),vdot(r,fr.Z))};
  const put=(i,R,Lp)=>{const b=B[i],t=vsub(Lp,m3v(R,b)),o=i*16;out[o]=R[0][0];out[o+1]=R[1][0];out[o+2]=R[2][0];out[o+4]=R[0][1];out[o+5]=R[1][1];out[o+6]=R[2][1];out[o+8]=R[0][2];out[o+9]=R[1][2];out[o+10]=R[2][2];out[o+12]=t.x;out[o+13]=t.y;out[o+14]=t.z;out[o+15]=1};
  for(let i=0;i<25;i++)put(i,R0,B[i]);
  const chain=(names,pts,twist)=>{let R=R0;for(let k=0;k<names.length-1;k++){const a=I[names[k]],b=I[names[k+1]],d0=vnorm(m3v(R,vsub(B[b],B[a]))),d1=vnorm(vsub(pts[k+1],pts[k]));R=m3mul(h3RotTo(d0,d1),R);
      if(twist&&twist[k])R=m3mul(h3AxisRot(d1,twist[k]),R);put(a,R,pts[k]);if(k===names.length-2)put(b,R,pts[k+1])}};
  [['index',2],['middle',3],['ring',4],['pinky',5]].forEach(([n,f])=>chain([n+'-finger-phalanx-proximal',n+'-finger-phalanx-intermediate',n+'-finger-phalanx-distal',n+'-finger-tip'],J[f].map(loc)));
  chain(['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],thumb.map(loc),[-.55,-.15,0]);
  return out}
function h3GLDraw(cam,draws,y0,hh){const G3=H3G,gl=G3.gl,L=G3.loc;
  /* draw only the box around the hands (much less to fill and copy) */
  let x0=1e9,x1=-1e9,ya=1e9,yb=-1e9;const add=p=>{const q=cam.P(p);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);ya=Math.min(ya,q.y);yb=Math.max(yb,q.y)};
  for(const D of draws){for(let f=2;f<=5;f++)D.J[f].forEach(add);D.thumb.forEach(add);add(D.fr.at(...HB.wrist));add(D.fr.at(-1.8,-3.9,0));add(D.fr.at(2.4,-3.9,0));add(D.fr.at(1,-8,.8));add(D.fr.at(3.8,-8,.8))}
  const pad=cam.ww*1.1;const bx=Math.max(0,Math.floor(x0-pad)),by=Math.max(y0,Math.floor(ya-pad)),bw=Math.max(8,Math.min(CW,Math.ceil(x1+pad))-bx),bh=Math.max(8,Math.min(y0+hh,Math.ceil(yb+pad))-by);
  if(G3.cv.width!==bw||G3.cv.height!==bh){G3.cv.width=bw;G3.cv.height=bh}gl.viewport(0,0,bw,bh);G3.box=[bx,by,bw,bh];gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(G3.prog);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const bindMesh=(arm)=>{for(const k of ['aP','aN','aJ','aW','aK']){const a=L[k];if(a.at<0)continue;gl.bindBuffer(gl.ARRAY_BUFFER,arm?arm[k]:a.b);gl.enableVertexAttribArray(a.at);gl.vertexAttribPointer(a.at,a.size,a.type,a.norm,0,0)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,arm?arm.ib:G3.ib)};
  /* world (u across, d into the keys, z up; in white keys) → clip: the same camera the keyboard uses */
  const ww=cam.ww,S=H3C.SIN,C=H3C.COS,ZR=40,ox=cam.oX-bx;const P=new Float32Array([2*ww/bw,0,0,0, 0,2*ww*S/bh,C/ZR,0, 0,2*ww*C/bh,-S/ZR,0, 2*ox/bw-1,1-2*(cam.yF-by)/bh,0,1]);
  gl.uniformMatrix4fv(L.uP,false,P);gl.uniform3f(L.uL,LIGHT.x,LIGHT.y,LIGHT.z);gl.uniform3f(L.uV,cam.V.x,cam.V.y,cam.V.z);gl.uniform3f(L.uS,.96,.79,.68);
  for(const D of draws){const fr=D.fr,s=fr.s;const H=new Float32Array([fr.R.x*s,fr.R.y*s,fr.R.z*s,0, fr.F.x,fr.F.y,fr.F.z,0, 0,0,1,0, fr.O.x,fr.O.y,fr.O.z,1]);gl.uniformMatrix4fv(L.uH,false,H);
    gl.uniformMatrix4fv(L.uB,false,h3Bones(fr,D.J,D.thumb));gl.uniform1f(L.uA,D.alpha);bindMesh(null);gl.drawElements(gl.TRIANGLES,G3.n,gl.UNSIGNED_SHORT,0);
    if(L.arm){bindMesh(L.arm);gl.drawElements(gl.TRIANGLES,L.arm.n,gl.UNSIGNED_SHORT,0)}}
  return G3.cv}
/* the glow and number on playing fingers, over the hands */
function h3Marks(c,cam,D){const colH=D.hand==='L'?S.c2:S.c1;for(let f=1;f<=5;f++){const I=D.info[f];if(!I)continue;const tip=f===1?D.thumb[3]:D.J[f][3],P=cam.P(vadd(tip,v3(0,0,-HB.pad[f]*.6))),rr=(f===1?HB.rad[1][3]:HB.rad[f][3])*cam.ww;
    const a=(I.on?1:I.soon<.35?Math.max(0,1-I.soon/.35)*.55:0)*D.alpha;if(a>.02){c.save();c.globalAlpha=a;c.strokeStyle=colH;c.lineWidth=Math.max(2,cam.ww*.07);c.shadowColor=colH;c.shadowBlur=cam.ww*.35;c.beginPath();c.arc(P.x,P.y,rr*1.25,0,6.2832);c.stroke();c.restore()}
    if(a>.2){c.save();c.globalAlpha=Math.min(1,a*1.3);const fs=Math.max(9*G.sc,cam.ww*.32);const base=f===1?D.thumb[2]:D.J[f][2],B=cam.P(base),tx=B.x+(P.x-B.x)*.1,ty=B.y+(P.y-B.y)*.1;
      c.fillStyle=I.on?colH:'rgba(40,24,16,.62)';c.beginPath();c.arc(tx,ty,fs*.62,0,6.2832);c.fill();c.font=`800 ${fs}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(f,tx,ty+fs*.04);c.restore()}}}
/* ---------- main ---------- */
function h3Layer(key,w,h){let o=H3[key];if(!o){o=H3[key]=document.createElement('canvas')}if(o.width!==w||o.height!==h){o.width=w;o.height=h}return o}
function drawRealHands(c){const {kbTop,kbH,ww,sc}=G;const cam=h3Cam(),dt=Math.min(HANDS.dt||.016,.05);const songMode=SONG.notes.length>0;const t=SONG.time;
  const draws=[];
  ['L','R'].forEach(hand=>{let fr,tips={},info={};
    let alpha=1;if(songMode){const P=h3Plan(hand);if(!P||!P.kf.length)return;alpha=h3Presence(P,t);if(alpha<=.01)return;const st=h3HandAt(P,t);if(!st)return;fr=h3Frame(hand,st);fr.P=P;
      for(let f=1;f<=5;f++){const T=h3Tip(P,f,t,fr);tips[f]=T.p;info[f]=T}
      /* free fingers keep out of the way of playing ones: tips stay in order across the hand, about 3/4 of a key apart */
      {const ax=v3(fr.R.x*fr.s,fr.R.y*fr.s,0),pos=f=>vdot(tips[f],ax),fx=f=>info[f].on?1:Math.max(info[f].w||0,info[f].lift||0);
        /* a finger on its way to a key is (almost) fixed; a free one gives way; the push fades in smoothly so nothing jumps */
        for(let pass=0;pass<3;pass++)for(let f=3;f<=5;f++){const gap=pos(f)-pos(f-1),need=.74;if(gap<need){const sh=need-gap,a=1-fx(f),b=1-fx(f-1),tot=a+b;if(tot<.02)continue;tips[f]=vadd(tips[f],vmul(ax,sh*a/tot));tips[f-1]=vadd(tips[f-1],vmul(ax,-sh*b/tot))}}}
      /* neighbours move a little with a lifting finger (fingers are not fully independent) */
      for(let f=2;f<=5;f++){if(info[f].on)continue;let k=0;for(const g of [f-1,f+1])if(g>=2&&g<=5&&info[g].lift>0)k=Math.max(k,info[g].lift*(f+g===9?.32:.18));if(k>0)tips[f]=vadd(tips[f],v3(0,0,k*.4))}}
    else{const L=h3LiveState(hand,dt);if(!L)return;fr=h3Frame(hand,{u:L.u,d:0,yaw:-(hand==='R'?1:-1)*.06+.011*(L.u-WU[62])});
      for(let f=1;f<=5;f++){const F=L.f[f],th=f===1,K=h3Key(F.m,th);const rest=h3Rest(f,fr);tips[f]=F.on||F.p>.05?vmix(rest,v3(K.u,K.d,K.z-H3C.TRAVEL*F.p),Math.min(1,F.p*1.6)):rest;info[f]={on:F.on,soon:9}}}
    const J={};for(let f=2;f<=5;f++)J[f]=h3Finger(f,fr.at(...HB.mcp[f]),vadd(tips[f],v3(0,0,HB.pad[f])),fr);const thumb=h3Thumb(fr.at(...HB.cmc),vadd(tips[1],v3(0,0,HB.pad[1])),fr);
    draws.push({hand,fr,J,thumb,info,alpha})});
  if(!draws.length)return;
  /* soft shadows on the keys, drawn small and scaled up (that is the blur): one very soft, one closer */
  const lp=LIGHT,proj=p=>v3(p.x-p.z*lp.x/lp.z*.9,p.y-p.z*lp.y/lp.z*.9,0),scam={...cam,P:p=>cam.P(proj(p))};
  const shadow=(q,al)=>{const w=Math.max(8,Math.ceil(CW*q)),h=Math.max(4,Math.ceil(kbH*q)),o=h3Layer(q<.2?'sh1':'sh2',w,h),x=o.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.setTransform(q,0,0,q,0,-kbTop*q);x.fillStyle='#000';
    draws.forEach(D=>{x.globalAlpha=D.alpha;h3DrawHand(x,scam,D.fr,D.J,D.thumb,D.info,D.hand,1)});x.globalAlpha=1;c.save();c.globalAlpha=al;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(o,0,kbTop,CW,kbH);c.restore()};
  shadow(1/10,.24);shadow(1/4,.16);
  /* where a fingertip touches a key: a small dark contact shadow */
  c.save();c.beginPath();c.rect(0,kbTop,CW,kbH);c.clip();draws.forEach(D=>{for(let f=1;f<=5;f++){const I=D.info[f];if(!I||!I.on)continue;const tip=f===1?D.thumb[3]:D.J[f][3],P=cam.P(v3(tip.x,tip.y+.05,tip.z-.1)),r=ww*.32;const g=c.createRadialGradient(P.x,P.y,0,P.x,P.y,r);g.addColorStop(0,`rgba(0,0,0,${.28*D.alpha})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.ellipse(P.x,P.y,r,r*.6,0,0,6.2832);c.fill()}});c.restore();
  /* the hands on a layer the size of the keyboard and the space below it (so the arm can fade into the floor) */
  const y0=Math.floor(kbTop),hh=Math.max(4,Math.ceil(CH-y0)),o=h3Layer('cv',CW,hh),oc=o.getContext('2d');oc.setTransform(1,0,0,1,0,0);oc.clearRect(0,0,CW,hh);oc.setTransform(1,0,0,1,0,-y0);
  const useGL=S.handGL!==false&&h3GLInit();
  if(useGL){oc.setTransform(1,0,0,1,0,0);
    /* the 3D hands and forearms */
    const gcv=h3GLDraw(cam,draws,y0,hh),b=H3G.box;oc.drawImage(gcv,b[0],b[1]-y0);oc.setTransform(1,0,0,1,0,-y0)}
  else draws.forEach(D=>{oc.save();oc.globalAlpha=D.alpha;h3DrawHand(oc,cam,D.fr,D.J,D.thumb,D.info,D.hand,0);oc.restore()});
  const floor=CH-(G.refH||0),f0=Math.min(floor-ww*.5,kbTop+kbH+G.handH*.74),f1=floor;oc.save();oc.globalCompositeOperation='destination-out';const g=oc.createLinearGradient(0,f0,0,f1);/* eased, so the start of the fade doesn't read as a line across the arm */[0,.2,.4,.6,.8,1].forEach(x=>g.addColorStop(x,`rgba(0,0,0,${(x*x*(3-2*x)).toFixed(3)})`));oc.fillStyle=g;oc.fillRect(0,f0,CW,CH-f0+2);oc.restore();
  c.drawImage(o,0,y0);if(useGL)draws.forEach(D=>h3Marks(c,cam,D));
  if(S.handLabels!==false){c.save();c.fillStyle='rgba(255,255,255,.55)';c.font=`600 ${Math.max(11*sc,ww*.36)}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';
    draws.forEach(D=>{const p=cam.P(D.fr.at(.3,-2.6,.4));if(p.y<floor-ww*.3){c.globalAlpha=D.alpha;c.fillText(D.hand==='L'?'اليسار':'اليمين',p.x,p.y)}});c.restore()}}
