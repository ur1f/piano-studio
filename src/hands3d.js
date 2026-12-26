/* ================= real hands: a small 3D hand that moves like a pianist's =================
   Shape and motion follow measurements of concert pianists (FürElise motion capture, Stanford 2024: 15 pianists, 3D hands + key presses):
   - the hand glides sideways and is in place about 0.12 s before the note; it never snaps (90% of a shift is done 0.15–0.25 s early)
   - a finger rises about 1.5–2 cm, peaking ~0.15 s before it plays, then drops onto the key gathering speed
   - fingers that are not playing hover about 1 cm over the keys, in their natural fan, and move a little with their neighbours
   - knuckles ~3.5 cm over the keys and level with the wrist; the hand is ~3.3 white keys wide at the knuckles
   - the thumb lies on its side, lower and nearer the player than the fingertips, and slips under the palm to cross
   - long fingers reach further in for black keys, so the whole hand moves in a little
   World units are white-key widths (U, 23.5 mm): u across the keys, d into the keys from the front edge of the white keys, z up from the white key tops.
   The hand is drawn from a camera tilted 75° (so fingers read clearly); key spots are placed exactly where the keyboard is drawn.
   Posture and suppleness were set again (Dec 2026) against joints measured, frame by frame, from two pianists filmed from straight above playing
   broken octaves, chords and leaps, and one filmed from the side:
   - the knuckles are over the keys, the long fingers play deep between the black keys, thumb and little finger nearer the front
   - the forearm comes in from the side (about 30° in the middle of the piano) and the hand straightens at the wrist
   - an open hand stays open: thumb and little finger wait over their keys instead of going home after every note
   - the hand itself hardly travels in a broken octave (a fifth of a key); what moves is the roll of the hand, the wrist, and every finger's own
     bend: a waiting finger is long and reaches in, and curls as it comes down; its neighbours follow it part of the way
   - the ring finger opens with the little finger, the knuckle sinks under a playing finger and rises with a lifted one */
const H3={song:{L:null,R:null},plan:{L:null,R:null},live:{L:null,R:null},cv:null,sh:null};
const H3C={SIN:Math.sin(62*Math.PI/180),COS:Math.cos(62*Math.PI/180),ZB:.5,TRAVEL:.22,HOVER:.36,LIFT:.66,MCPZ:1.92,REACH:1,DIP:.14,ARM:10.5};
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
/* one scale in every direction: the mesh's own proportions are those of a real hand (palm 1.3–1.5 times as long as the knuckle row is wide).
   Stretching it lengthwise made the fingers look pulled out. The bones above are measured again from the resized mesh. */
const H3SC=[1,1,1],H3SZ={s:1,m:1.07,l:1.15};let H3K=1;
/* how supple the hand is (S.handFlex): how far it goes along with the playing finger (keys), turns, rolls and dips at the wrist (radians),
   how much a lifted finger reaches in, how much the knuckles give */
/* go: how much of a far reach is done by the hand (it leans and turns to that side) instead of by stretching the finger */
const H3FX={calm:{u:.14,yaw:.03,roll:.12,pit:.06,ext:.5,kn:.8,cl:.2,go:.25},mid:{u:.36,yaw:.08,roll:.22,pit:.1,ext:.85,kn:1.1,cl:.26,go:.6},free:{u:.6,yaw:.13,roll:.34,pit:.16,ext:1.15,kn:1.45,cl:.38,go:.75}};let H3X=H3FX.mid;
function h3Flex(k){H3X=H3FX[k]||H3FX.mid;H3.plan={L:null,R:null}}
const h3J=n=>{const q=HANDMESH.joints[n],k=H3K;return [q[0]*H3SC[0]*k,q[1]*H3SC[1]*k,q[2]*H3SC[2]*k]};
function h3Bone(){if(typeof HANDMESH==='undefined')return;const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const F={2:'index',3:'middle',4:'ring',5:'pinky'};for(const f in F){const c=['proximal','intermediate','distal'].map(x=>h3J(F[f]+'-finger-phalanx-'+x)).concat([h3J(F[f]+'-finger-tip')]);HB.len[f]=[d(c[0],c[1]),d(c[1],c[2]),d(c[2],c[3])];HB.mcp[f]=c[0]}
  const t=['metacarpal','phalanx-proximal','phalanx-distal','tip'].map(x=>h3J('thumb-'+x));HB.len[1]=[d(t[0],t[1]),d(t[1],t[2]),d(t[2],t[3])];HB.cmc=t[0];HB.wrist=h3J('wrist')}
/* bend of the middle joint for a finger to span r, when its last joint bends q as much; and the direction from knuckle to tip then */
function h3Bend3(L,r,q){let a0=0,a1=1.8;const at=a=>{const x=L[0]+L[1]*Math.cos(a)+L[2]*Math.cos(a+a*q),y=-(L[1]*Math.sin(a)+L[2]*Math.sin(a+a*q));return [Math.hypot(x,y),Math.atan2(y,x)]};
  if(r>=at(0)[0])return {a:0,ang:0};for(let k=0;k<18;k++){const m=(a0+a1)/2;if(at(m)[0]>r)a0=m;else a1=m}const a=(a0+a1)/2;return {a,ang:at(a)[1]}}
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
/* Reach is worked out from the bones. H3F: how far forward of the middle knuckle each fingertip plays [least, natural]; the thumb and the
   little finger play nearer the player than the long fingers. h3Fmax: the furthest forward it gets at a sideways distance a. H3R: how far
   to each side a finger can play (little finger: toward the right for a right hand). The knuckle gives a little in a stretch (h3Spread). */
const H3F={1:[-.75,.3],2:[2.2,3.3],3:[2.35,3.45],4:[2.05,3.1],5:[1.1,2]};
/* where free fingertips are in an easy hand [to the side, forward] (measured) */
const H3N={1:[-3.12,.35],2:[-.95,3.3],3:[.1,3.5],4:[1.08,3.15],5:[1.98,2.05]};
const h3Spread=(f,a)=>f===5?Math.max(0,Math.min(.38,(a-HB.mcp[5][0]-.75)*.35)):f===4?Math.max(0,Math.min(.15,(a-HB.mcp[4][0]-.7)*.3)):f===2?-Math.max(0,Math.min(.2,(HB.mcp[2][0]-.7-a)*.3)):f===1?-Math.max(0,Math.min(.4,(-2.4-a)*.4)):0;
const H3AB={2:[-.5,.36],3:[-.32,.32],4:[-.3,.42],5:[-.3,.72]};/* how far each finger opens to either side (radians) */
function h3Fmax(f,a){const L=HB.len[f],b=f===1?HB.cmc:HB.mcp[f],R=(L[0]+L[1]+L[2])*(f===1?.985:.975),drop=H3C.MCPZ+b[2]-HB.pad[f]+.1,x=a-b[0]-h3Spread(f,a),q=R*R-drop*drop-x*x;return q>0?b[1]+Math.sqrt(q):-9}
const h3Reach=()=>{const o={};for(let f=1;f<=5;f++){let lo=9,hi=-9;for(let a=-5.4;a<=4.8;a+=.02){const m=h3Fmax(f,a);if(m<H3F[f][0])continue;if(f>1){const b=HB.mcp[f],y=Math.min(m,H3F[f][1])-b[1],an=Math.atan2(a-b[0]-h3Spread(f,a),y);if(an<H3AB[f][0]||an>H3AB[f][1])continue}
  lo=Math.min(lo,a);hi=Math.max(hi,a)}o[f]=[lo+.05,f===1?Math.min(hi,2.3):hi-.05]}return o};
const H3R={},H3P={},H3REST={};
/* the hand is turned a little outward, so a fingertip lands further toward the little finger than its place in the hand, the more the longer it is */
const H3YAW=.09,h3Sh=(f,y=H3YAW)=>H3F[f][1]*Math.tan(y);
/* the size of the hand (S.handSize): bones, reach and mesh together; the fingering plans with the same reach */
function h3Size(k){H3K=k;h3Bone();Object.assign(H3R,h3Reach());for(const f in H3N)H3REST[f]=H3N[f][0]*k/1.07;
  HFP.R={};HFP.O={};for(let f=1;f<=5;f++){const q=h3Sh(f);H3P[f]=[H3R[f][0]+q,H3R[f][1]+q];/* fingers are chosen as if the thumb reached a little further: the hand leans over to it */HFP.R[f]=f===1?[H3P[1][0]-.33,H3P[1][1]+.4]:H3P[f];HFP.O[f]=H3REST[f]+q}H3.plan={L:null,R:null};if(H3.gl)h3Mesh()}
/* the part of a key a finger may touch (depth from the front edge): a white key, also between the black ones when the hand is in there (a thumb stays in front), a black key from its near end in */
function h3Zone(m,f){const k=G.kbH/G.ww;if(isBlack(m)){const e=(.38*k-H3C.ZB*H3C.COS)/H3C.SIN;return [e+(f===1?.32:.2),e+(f===1?1.3:f===5?2.1:3)]}const e=.38*k/H3C.SIN;return [.3,Math.max(.6,Math.min(k/H3C.SIN-1.2,e+(f===1?.15:f===5?1.5:2.5)))]}
/* depth in the world of a point b forward of the hand, straight in line with a key x to the side (the hand may be turned) */
const h3Fwd=(x,b,yaw)=>{const c=Math.cos(yaw),sn=Math.sin(yaw);return c*b-sn*(x-sn*b)/c};
function h3Range(m,f,s,k){const r=H3P[f],c=HFP.O[f],a=c+(r[0]-c)*k,b=c+(r[1]-c)*k,u=WU[m];return s>0?[u-b,u-a]:[u+a,u+b]}
function h3Funnel(pt,y0){/* pt: [{t,lo,hi}] sorted by t; returns corner points of the shortest path through every [lo,hi] */
  const out=[];if(!pt.length)return out;let ax=pt[0].t,ay=y0==null?(pt[0].lo+pt[0].hi)/2:Math.max(pt[0].lo,Math.min(pt[0].hi,y0));out.push([ax,ay]);let i=1;
  while(i<pt.length){let up=null,dn=null,ui=-1,di=-1,moved=false;
    for(let j=i;j<pt.length;j++){const P=pt[j],dt=Math.max(1e-6,P.t-ax),su=(P.hi-ay)/dt,sd=(P.lo-ay)/dt;
      if(up===null){up=su;dn=sd;ui=di=j;continue}
      if(su<=up){if(su<dn){const Q=pt[di];ax=Q.t;ay=Q.lo;out.push([ax,ay]);i=di+1;moved=true;break}up=su;ui=j}
      if(sd>=dn){if(sd>up){const Q=pt[ui];ax=Q.t;ay=Q.hi;out.push([ax,ay]);i=ui+1;moved=true;break}dn=sd;di=j}}
    if(!moved){const L=pt[pt.length-1],dt=Math.max(1e-6,L.t-ax);const y=Math.max(L.lo,Math.min(L.hi,ay+((up+dn)/2)*dt));out.push([L.t,y]);break}}
  return out}
function h3Plan(hand){const gs=HANDS.groups[hand];if(!gs||!gs.length)return null;let P=H3.plan[hand];if(P&&P.src===gs&&Math.abs(P.k-G.kbH/G.ww)<.07)return P;return H3.plan[hand]=h3Build(gs,hand)}
function h3Build(gs,hand){
  const s=hand==='R'?1:-1,ev={1:[],2:[],3:[],4:[],5:[]},kf=[];const body=WU[62];
  gs.forEach(g=>{let th=null,k=0;const end=Math.max(...g.n.map(n=>n.t+n.d));
    g.use.forEach(n=>{const f=+n.f;if(!(f>=1&&f<=5))return;k++;const on=Math.max(n.t,g.t);ev[f].push({on,off:Math.max(on+.06,n.t+n.d),m:n.m,gh:n.gh});if(f===1)th=n.m});
    if(k)kf.push({t:g.t,end,th,y:g.y,gh:g.n[0].gh,v:Math.max(...g.use.map(n=>n.v||.6)),notes:g.use.filter(n=>+n.f>=1&&+n.f<=5).map(n=>({m:n.m,f:+n.f,off:n.t+n.d}))})});
  /* the same finger cannot hold one key until the instant it plays another: it lets go a little early (at least ~0.1 s, or half the time between) */
  for(let f=1;f<=5;f++){const E=ev[f];E.sort((a,b)=>a.on-b.on);for(let i=0;i+1<E.length;i++){const a=E[i],b=E[i+1];if(b.m===a.m&&b.on-a.off>.04)continue;const need=Math.min(.11,(b.on-a.on)*.45);if(b.on-a.off<need)a.off=Math.max(a.on+.03,b.on-need)}}
  /* ranges at each onset (a little early), including notes still held by other fingers */
  const LEAD=.085,pt=[];const held=[];
  kf.forEach((K,i)=>{for(let j=held.length-1;j>=0;j--)if(held[j].off<K.t+.03)held.splice(j,1);
    const all=K.notes.concat(held.filter(h=>!K.notes.some(n=>n.f===h.f)));let lo=-1e9,hi=1e9,lo2=-1e9,hi2=1e9;
    for(const n of all){const r=h3Range(n.m,n.f,s,.5),R2=h3Range(n.m,n.f,s,1);lo=Math.max(lo,r[0]);hi=Math.min(hi,r[1]);lo2=Math.max(lo2,R2[0]);hi2=Math.min(hi2,R2[1])}
    if(lo>hi){lo=lo2;hi=hi2}if(lo>hi){/* not every note can be reached: keep the new ones */lo=-1e9;hi=1e9;for(const n of K.notes){const R2=h3Range(n.m,n.f,s,1);lo=Math.max(lo,R2[0]);hi=Math.min(hi,R2[1])}if(lo>hi){const c=(lo+hi)/2;lo=c-.05;hi=c+.05}}
    /* the place chosen together with the fingers (fingers.js), with a little play around it */
    if(K.y!=null){let a=K.y-.12,b=K.y+.12;if(a<lo2)a=Math.min(lo2,K.y+.6);if(b>hi2)b=Math.max(hi2,K.y-.6);if(a<=b){lo=a;hi=b}else lo=hi=K.y}
    const pk=kf[i-1],lead=pk?Math.min(LEAD,.3*(K.t-pk.t)):LEAD,prev=pt[pt.length-1];if(prev&&pk){/* the hand stays while the last notes are held, and leaves only when it must:
        at the release, or a little before it if the leap needs the time (pianists let go early to jump) */
      const dist=Math.max(0,Math.max(lo-prev.hi,prev.lo-hi)),dur=Math.min(.9,.3+.08*dist);
      if(dist>.5){/* a leap: hold through the last notes (at least until they are struck), then go */
        /* a leap itself is quick (a quarter to a third of a second); the hand holds its keys until then, at least a good third of the way */
        const gap=K.t-pk.t,go=Math.min(.17+.013*dist,.62*gap-lead*.4);let depart=Math.max(pk.t+.03,K.t-lead-Math.max(.05,go));depart=Math.min(depart,Math.max(pk.t+.03,pk.end-.02),K.t-lead-.03);
        const stay=Math.min(Math.max(depart,K.t-lead-dur),K.t-lead-.05);
        if(depart>prev.t+.03)pt.push({t:depart,lo:prev.lo,hi:prev.hi,i:prev.i});if(stay>Math.max(depart,prev.t)+.06)pt.push({t:stay,lo:prev.lo,hi:prev.hi})}}
    /* the place is a wish, the reach of the fingers is a must */const must=lo2<=hi2-.1;pt.push({t:K.t-lead,lo,hi,i,L:must?lo2+.04:lo,H:must?hi2-.04:hi});K.all=all.slice();K.notes.forEach(n=>held.push(n))});
  const path=h3Funnel(pt);
  /* sample at 120 Hz and smooth the corners (about 60 ms) */
  const t0=(path.length?path[0][0]:0)-1,t1=(path.length?path[path.length-1][0]:0)+2,DT=1/120,N=Math.max(2,Math.ceil((t1-t0)/DT)+1),raw=new Float32Array(N);let pi=0;
  for(let i=0;i<N;i++){const t=t0+i*DT;while(pi<path.length-2&&path[pi+1][0]<=t)pi++;const A=path[pi],B=path[Math.min(path.length-1,pi+1)];raw[i]=t<=A[0]?A[1]:t>=B[0]?B[1]:A[1]+(B[1]-A[1])*(t-A[0])/(B[0]-A[0])}
  const sm=(arr,sig)=>{const R=Math.ceil(sig*3/DT),w=[];let ws=0;for(let k=-R;k<=R;k++){const x=Math.exp(-.5*Math.pow(k*DT/sig,2));w.push(x);ws+=x}const o=new Float32Array(arr.length);for(let i=0;i<arr.length;i++){let a=0;for(let k=-R;k<=R;k++){const j=Math.max(0,Math.min(arr.length-1,i+k));a+=arr[j]*w[k+R]}o[i]=a/ws}return o};
  const U=sm(raw,.07);
  /* a settled hand still breathes: it goes along a little with the finger that plays (how much: S.handFlex), and rolls toward it (h3HandAt) */
  const Lr=new Float32Array(N);{let j=0;for(let i=0;i<N;i++){const t=t0+i*DT+.05;while(j<kf.length-1&&kf[j+1].t<=t)j++;const K=kf[j];if(!K||t<K.t-.3||t>K.end+.35)continue;let a=0;for(const n of K.notes)a+=(WU[n.m]-U[i])*s;a/=K.notes.length;Lr[i]=Math.max(-1,Math.min(1,(a+.6)/3.2))*(K.gh?.4:1)}}
  const Ls=sm(Lr,.12);for(let i=0;i<N;i++)U[i]+=s*H3X.u*Ls[i];
  /* a key far out to one side: the whole hand goes toward it, from the wrist, as far as the notes still held allow, so the thumb (or the little
     finger) plays it at an easy length and does not stretch there by itself. When both ends play together it stays between them */
  const Gr=new Float32Array(N);{const G0=kf.map(K=>{if(K.gh)return 0;const u=U[Math.max(0,Math.min(N-1,Math.round((K.t-t0)/DT)))];let a=0,b=0;for(const n of K.all||K.notes){const x=(WU[n.m]-u)*s-HFP.O[n.f],e=n.f===1||n.f===5?.25:.35;a=Math.min(a,x+e);b=Math.max(b,x-e)}
      let g=H3X.go*(a+b),lo=-1e9,hi=1e9;for(const n of K.all||K.notes){const r=h3Range(n.m,n.f,s,.92);lo=Math.max(lo,r[0]);hi=Math.min(hi,r[1])}if(lo>hi)return 0;const v=Math.max(Math.min(lo,u),Math.min(Math.max(hi,u),u+s*g));return Math.max(-1.6,Math.min(1.6,(v-u)*s))});
    let j=0;for(let i=0;i<N;i++){const t=t0+i*DT+.09;while(j<kf.length-1&&kf[j+1].t<=t)j++;const K=kf[j];if(!K||t<K.t-.3||t>K.end+.5)continue;Gr[i]=G0[j]}}
  const Gs=sm(Gr,.09);for(let i=0;i<N;i++)U[i]+=s*Gs[i];
  /* smoothing cuts corners; nudge the path back inside every note's range with small smooth bumps (keeps leaps on time) */
  {const sb=.045,R=Math.ceil(sb*3/DT),bump=[];for(let k=-R;k<=R;k++)bump.push(Math.exp(-.5*Math.pow(k*DT/sb,2)));
    for(let it=0;it<6;it++){let worst=0;for(const q of pt){if(q.i==null)continue;const i=Math.round((q.t-t0)/DT);if(i<0||i>=N)continue;const v=U[i],lo=q.L??q.lo,hi=q.H??q.hi,d=v<lo-.01?lo-v:v>hi+.01?hi-v:0;if(!d)continue;worst=Math.max(worst,Math.abs(d));
        for(let k=-R;k<=R;k++){const j=i+k;if(j>=0&&j<N)U[j]+=d*bump[k+R]}}if(worst<.02)break}}
  /* a human arm has a top speed (fast leaps reach about 1 m/s, ~40 white keys a second): where the notes ask for more, the hand is
     simply a little late and the fingers stretch or let go. Limit speed forwards and backwards and take the middle. */
  {const VM=75*DT,F=new Float32Array(U),B=new Float32Array(U);for(let i=1;i<N;i++)F[i]=Math.max(F[i-1]-VM,Math.min(F[i-1]+VM,F[i]));for(let i=N-2;i>=0;i--)B[i]=Math.max(B[i+1]-VM,Math.min(B[i+1]+VM,B[i]));
    for(let i=0;i<N;i++)U[i]=(F[i]+B[i])/2;const U2=sm(U,.03);for(let i=0;i<N;i++)U[i]=U2[i]}
  /* the forearm: the elbow hangs a little out to the side (about 11° in the middle of the piano, less further out) and is slow: when the hand goes
     somewhere quickly the forearm first turns about the elbow, then the elbow comes after. As the wrist moves, so does the arm. */
  const deg=Math.PI/180,AL=H3C.ARM,El=sm(U,.16),AR=new Float32Array(N);for(let i=0;i<N;i++)El[i]+=s*AL*Math.sin(Math.max(2,Math.min(16,11-.5*(El[i]-body)*s))*deg);
  /* turn of the hand: the fingers point a little outward, as far as the wrist can bend */
  const Yr=new Float32Array(N);for(let i=0;i<N;i++){const y=Math.min(H3YAW,.5-Math.asin(Math.max(-.7,Math.min(.7,(El[i]-U[i])*s/AL))));Yr[i]=s*Math.max(-.27,y)+s*(H3X.yaw*Ls[i]+.1*Gs[i])}
  /* the hand rides higher over black keys (they stand half a key up), by the share of them it is playing */
  const Zr=new Float32Array(N);{let j=0,z=0;for(let i=0;i<N;i++){const t=t0+i*DT+LEAD+.06;while(j<kf.length-1&&kf[j+1].t<=t)j++;const q=kf[j].all||kf[j].notes;z=q.length?q.reduce((a,n)=>a+(isBlack(n.m)?1:0),0)/q.length:z;Zr[i]=z*H3C.ZB*.9}}
  const HZ=sm(Zr,.16);
  const Y=sm(Yr,.12),at=x=>Math.max(0,Math.min(N-1,Math.round((x-t0)/DT)));
  {const ar=new Float32Array(N);for(let i=0;i<N;i++){const q=(U[i]+Math.sin(Y[i])*HB.wrist[1]-El[i])/AL;ar[i]=.32*Math.tanh(q/.32)};AR.set(sm(ar,.05))}
  /* depth of the hand: in far enough that every finger reaches its key (black keys start further in), and no further than it must */
  const base=h3DW()-H3C.REACH,pd=[];
  kf.forEach((K,q)=>{const i=at(K.t),u=U[i],y=Y[i];let lo=-1e9,hi=1e9,lb=-1e9;
    for(const n of K.all){const x=WU[n.m]-u,a=x*s-h3Sh(n.f,y*s),r=H3R[n.f];if(a<r[0]-.6||a>r[1]+.6)continue;const z=h3Zone(n.m,n.f),tw=n.f===1&&!isBlack(n.m),mx=Math.max(H3F[n.f][0]-.4,h3Fmax(n.f,a)-.06),mn=Math.min(tw?.05:H3F[n.f][0],mx);if(tw)z[1]-=.25;
      const l=z[0]-h3Fwd(x,mx,y),h=z[1]-h3Fwd(x,mn,y);lo=Math.max(lo,l);hi=Math.min(hi,h);if(isBlack(n.m))lb=Math.max(lb,l)}
    if(lo<-1e8){lo=hi=base}if(lo>hi){lo=hi=lb>-1e8?lb:(lo+hi)/2}
    const pk=kf[q-1],t=K.t-(pk?Math.min(.07,.3*(K.t-pk.t)):.07);pd.push({t,lo:lo-base,hi:hi-base,i:q});
    /* a rest: the hand comes back out */if(pk&&K.t-pk.end>1.2&&lo-base<0&&hi-base>0)pd[pd.length-1].lo=pd[pd.length-1].hi=0});
  const dp=h3Funnel(pd,0),Dr=new Float32Array(N);{let j=0;for(let i=0;i<N;i++){const t=t0+i*DT;while(j<dp.length-2&&dp[j+1][0]<=t)j++;const A=dp[j],B=dp[Math.min(dp.length-1,j+1)];Dr[i]=t<=A[0]?A[1]:t>=B[0]?B[1]:A[1]+(B[1]-A[1])*(t-A[0])/(B[0]-A[0])}}
  const D=sm(Dr,.05);{const sb=.045,R=Math.ceil(sb*3/DT);for(let it=0;it<4;it++){let worst=0;for(const q of pd){const i=at(q.t+.03),v=D[i],d=v<q.lo?q.lo-v:v>q.hi?q.hi-v:0;if(Math.abs(d)<.02)continue;worst=Math.max(worst,Math.abs(d));for(let k=-R;k<=R;k++){const j=i+k;if(j>=0&&j<N)D[j]+=d*Math.exp(-.5*Math.pow(k*DT/sb,2))}}if(worst<.03)break}}
  /* the spot on the key each finger goes to: its natural place in the hand, kept on the part of the key it can play */
  for(let f=1;f<=5;f++)for(const e of ev[f]){const i=at(e.on),x=WU[e.m]-U[i],z=h3Zone(e.m,f),y=base+D[i]+h3Fwd(x,Math.min(h3Curled(f,D[i]),h3Fmax(f,Math.max(H3R[f][0],Math.min(H3R[f][1],x*s-h3Sh(f,Y[i]*s))))-.04),Y[i]);e.cd=Math.max(z[0],Math.min(z[1],y))}
  /* where the hand leaves a held key behind, the finger lets go at that moment (then eases after the hand) */
  /* a note the hand cannot be near in time (the score asks the impossible): the finger reaches as far as it can toward it and lets go at once */
  const uAt=x=>{const i=Math.max(0,Math.min(N-1,Math.round((x-t0)/DT)));return U[i]};
  for(let f=1;f<=5;f++)for(const e of ev[f]){const r=H3P[f],off=(WU[e.m]-uAt(e.on))*s;if(off<r[0]-.4||off>r[1]+.4){e.far=Math.max(r[0]-.4,Math.min(r[1]+.4,off));e.off=Math.min(e.off,e.on+.12);e.esc=1}}
  /* (sooner when the hand is off to another place and the same finger is wanted there) */
  for(let f=1;f<=5;f++)for(let i=0;i<ev[f].length;i++){const e=ev[f][i],b=ev[f][i+1];if(e.far!=null)continue;const go=b&&Math.abs(uAt(b.on)-uAt(e.on))>1.5&&b.on-e.off<.4?.42:.85,c=HFP.O[f],a0=(WU[e.m]-uAt(e.on))*s,r=[Math.min(a0-.35,c+(H3P[f][0]-c)*go),Math.max(a0+.35,c+(H3P[f][1]-c)*go)];for(let x=e.on+.04;x<e.off;x+=DT){const i=Math.max(0,Math.min(N-1,Math.round((x-t0)/DT))),off=(WU[e.m]-U[i])*s;if(off<r[0]-.2||off>r[1]+.2){e.off=x;e.esc=1;break}}}
  /* between two notes a finger waits over its key, unless there is plenty of time or the hand moves on: then it goes back to its place (e.r) */
  for(let f=1;f<=5;f++){const E=ev[f];for(let i=0;i<E.length;i++){const a=E[i],b=E[i+1];a.r=1;if(!b||a.esc)continue;const mv=Math.abs(uAt(b.on)-uAt(a.off));a.r=Math.max(sstep((b.on-a.off-.8)/1.8),sstep((mv-.5)/1.1))}}
  kf.forEach(K=>{K.n=K.notes.length});
  return {src:gs,k:G.kbH/G.ww,s,ev,kf,t0,DT,U,D,Y,A:Ls,GO:Gs,AR,HZ}}
/* is the hand in use? 1 while playing, fading out when it has nothing to play for a while (and back in before it starts again) */
function h3Presence(P,t){const kf=P.kf;let lo=0,hi=kf.length;while(lo<hi){const md=(lo+hi)>>1;if(kf[md].t<=t)lo=md+1;else hi=md}
  const prev=lo>0?kf[lo-1]:null,next=lo<kf.length?kf[lo]:null;let lastEnd=-9;for(let i=lo-1;i>=0&&i>=lo-6;i--)lastEnd=Math.max(lastEnd,kf[i].end);
  const after=prev?t-lastEnd:9,before=next?next.t-t:9;if(after<=1.2||before<=1.4)return 1;const a=Math.max(0,1-(after-1.2)/.6),b=Math.max(0,1-(before-1.4)/.6);return Math.max(a,b)}
function h3HandAt(P,t){const x=(t-P.t0)/P.DT,i=Math.max(0,Math.min(P.U.length-2,Math.floor(x))),k=Math.max(0,Math.min(1,x-i));const L=(A)=>A[i]+(A[i+1]-A[i])*k;
  let sink=0,rise=0;{const kf=P.kf;let a=0,b=kf.length-1,j=-1;while(a<=b){const md=(a+b)>>1;if(kf[md].t<=t){j=md;a=md+1}else b=md-1}
    /* the wrist gives a little with every note, more with chords and louder notes, and comes back */
    let end=-9;for(let z=j;z>=0&&z>j-4;z--){if(kf[z].gh)continue;end=Math.max(end,kf[z].end);const q=(t-kf[z].t)/.36;if(q<1){const e=Math.sin(Math.PI*Math.min(1,Math.sqrt(q)))*(1-q*.4);sink=Math.max(sink,(kf[z].n>=3?1:.35+.4*(kf[z].v||.6))*e)}}
    /* in a rest it floats up, and comes down with the next note */
    if(j>=0){const nx=kf[j+1];rise=sstep((t-end-.08)/.4)*(nx?sstep((nx.t-t)/.26):Math.max(0,1-(t-end)/6))}}
  const lean=L(P.A),br=Math.sin(t*1.7+P.s)*.6+Math.sin(t*2.9+P.s*2)*.4;
  /* roll toward the playing side; the wrist is lower for the thumb, higher for the little finger */
  return {u:L(P.U)+.02*br,d:L(P.D),yaw:L(P.Y)+.004*br,sink:.09*sink-.22*rise-L(P.HZ),roll:H3X.roll*lean+.1*L(P.GO)+.008*br,pit:.05+H3X.pit*(.8*sink-.55*lean-1.1*rise),arm:L(P.AR)}}
/* ---------- the hand frame ----------
   O is the middle knuckle; R to the right, F toward the fingertips, Z up the back of the hand. roll: the little-finger side goes down;
   pit: the wrist goes down; arm: the direction of the forearm */
function h3Set(hand,O,st,P){const s=hand==='R'?1:-1,c=Math.cos(st.yaw),sn=Math.sin(st.yaw),r=st.roll||0,p=st.pit||0,cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p);
  const X=v3(c*s*cr,-sn*s*cr,-sr),Zr=v3(c*s*sr,-sn*s*sr,cr),F0=v3(sn,c,0),F=vadd(vmul(F0,cp),vmul(Zr,sp)),Z=vsub(vmul(Zr,cp),vmul(F0,sp)),R=vmul(X,s);
  const at=(a,b,z)=>vadd(O,vadd(vmul(R,a*s),vadd(vmul(F,b),vmul(Z,z))));return {s,F,R,Z,O,at,yaw:st.yaw,roll:r,pit:p,arm:st.arm||0,hand,P}}
function h3Frame(hand,st){return h3Set(hand,v3(st.u,h3DW()-H3C.REACH+st.d,H3C.MCPZ-(st.sink||0)),st)}
/* where a free fingertip rests: fingers in their natural fan over the white keys, the thumb on its side near the front of the keys */
/* the further in the hand is, the more the fingers curl (they do not stretch on to the end of the keys) */
const h3Curled=(f,d)=>H3F[f][1]-(f===1?.05:.1)-(f===1?0:Math.max(0,Math.min(1.8,d))*.12);
function h3Rest(f,fr){const a=H3REST[f]+(f===1&&fr.tuck?1.25*fr.tuck:0),c=Math.cos(fr.yaw),sn=Math.sin(fr.yaw),b=H3N[f][1]-(f===1?0:Math.max(0,Math.min(1.8,fr.O.y-h3DW()+H3C.REACH))*.12),e=.38*G.kbH/G.ww/H3C.SIN;
  const x=fr.O.x+c*fr.s*a+sn*b,d=Math.max(.25,fr.O.y-sn*fr.s*a+c*b);
  /* over the black keys the free fingers are carried a little higher; they go up and down with the roll of the hand */
  return v3(x,d,Math.max(.16,H3C.HOVER+(f===1?.04:0)+.3*sstep((d-e+.35)/.5)-a*Math.sin(fr.roll||0)*.7))}
h3Flex(S.handFlex);h3Size(H3SZ[S.handSize]||H3SZ.m);
/* is a finger of this hand on the key at time t? 1 on it, falling to 0 just after it has left; 1 too for a key no finger was given */
function h3Holds(hand,m,t){const P=h3Plan(hand);if(!P)return 1;if(!P.by){P.by=new Map();for(let f=1;f<=5;f++)for(const e of P.ev[f]){if(!P.by.has(e.m))P.by.set(e.m,[]);P.by.get(e.m).push(e)}for(const a of P.by.values())a.sort((x,y)=>x.on-y.on)}
  const A=P.by.get(m);if(!A)return 1;let lo=0,hi=A.length;while(lo<hi){const k=(lo+hi)>>1;if(A[k].on<=t+.06)lo=k+1;else hi=k}if(!lo)return 1;return 1-sstep((t-A[lo-1].off)/.16)}
/* ---------- fingers in time: where each fingertip should be at time t ---------- */
function h3Tip(P,f,t,fr){const E=P.ev[f];let lo=0,hi=E.length;while(lo<hi){const md=(lo+hi)>>1;if(E[md].on<=t&&!E[md].gh)lo=md+1;else hi=md}
  if(lo<E.length&&E[lo].gh)t=Math.min(t,Math.max(lo?E[lo-1].off:-1e9,E[lo].on-.13));/* a guessed note: ready over the key, never pressed */
  /* continuous by construction: on the key from press to release; after release it eases back to its place in the hand; before the next note
     it eases onto the next key and is there exactly on time. Early let-go (leaps, same finger again) is already in the plan. */
  const prev=lo>0?E[lo-1]:null,next=lo<E.length?E[lo]:null,th=f===1,rest=h3Rest(f,fr);
  /* where the finger meets this note's key (for an out-of-reach note: as far as the hand allows, toward it) */
  const keyOf=(e,F)=>{const K=h3Key(e.m,th);if(e.cd!=null)K.d=e.cd;if(e.far!=null)K.u=F.O.x+F.s*e.far;return K};
  if(prev&&t<=prev.off){const K=keyOf(prev,fr),p=Math.min(1,(t-prev.on)/.028);return {p:v3(K.u,K.d,K.z-H3C.TRAVEL*p),h:-H3C.TRAVEL*p,down:1,lift:0,m:prev.m,on:1,soon:next?next.on-t:9,w:1}}
  const side=(x)=>-vdot(vsub(v3(x,fr.O.y,0),v3(fr.O.x,fr.O.y,0)),v3(fr.R.x,fr.R.y,0))*fr.s*Math.sin(fr.roll||0)*.7;/* a waiting finger goes up and down with the roll */
  let pos=rest,z=rest.z,lift=0,wN=0,base=0,ext=0;
  /* a place on the keys as the hand carries it: seen from the hand at time q, put where the hand is now */
  const carry=(K,q)=>{const fN=h3Frame(fr.hand,h3HandAt(fr.P,q)),dx=K.u-fN.O.x,dy=K.d-fN.O.y,a=fr.yaw-fN.yaw,c=Math.cos(a),sn=Math.sin(a);return v3(fr.O.x+dx*c+dy*sn,fr.O.y-dx*sn+dy*c,0)};
  if(prev){const K=keyOf(prev,fr),r=prev.r??1,w=sstep((t-prev.off)/(prev.esc?.24:.32))*r;if(fr.P){const q=carry(K,prev.off);K.u=q.x;K.d=q.y}base=K.z*(1-w);pos=vmix(v3(K.u,K.d,0),rest,w);const up=sstep((t-prev.off)/.14),zr=K.z-H3C.TRAVEL*(1-sstep((t-prev.off)/.07))+Math.max(.12,H3C.HOVER+side(K.u))*up;z=zr+(rest.z-zr)*w;if(!th)ext=.45*up*(1-w)*(next?sstep((next.on-prev.off-.05)/.5):1)}
  if(next){const K=keyOf(next,next.far!=null&&fr.P?h3Frame(fr.hand,h3HandAt(fr.P,next.on)):fr),gap=next.on-(prev?prev.off:next.on-9),ea=Math.min(.05,gap*.12),Tp=Math.min(gap-ea,Math.max(.04,Math.min(.55,gap*.85))),w=mjs((t+(next.gh?.1:0)-(next.on-ea-Tp))/Tp);
    /* the finger shapes itself for the next key relative to where the hand will be then, and the hand carries it there */
    const Kn=w>0&&fr.P?carry(K,next.on):v3(K.u,K.d,0);
    pos=vmix(pos,Kn,w);wN=w;base+=(K.z-base)*w;ext*=1-w;
    const hl=Math.max(.3,Math.min(H3C.LIFT,.24+.9*gap)),Tf=Math.min(.15,gap*.55),Tr=Math.min(.34,Math.max(0,gap-Tf)),eg=sstep((gap-.05)/.5),t0=next.on-Tf,tr0=t0-Tr;
    if(t>=t0){const x=Math.min(1,(t-t0)/Tf);const top=K.z+hl;z=top+(K.z-top)*x*x;lift=1;ext=Math.max(ext,(1-x*x)*eg)}
    else if(Tr>0&&t>=tr0){const x=sstep((t-tr0)/Tr);const top=K.z+hl;z=z+(top-z)*x;lift=x;ext=Math.max(ext,x*eg)}
    else z=z+(K.z+Math.max(.12,H3C.HOVER+side(K.u))-z)*w}
  /* a lifted finger is longer: it reaches in, and curls back onto its key as it comes down */
  if(!th&&ext>0)pos=vadd(pos,vmul(v3(Math.sin(fr.yaw),Math.cos(fr.yaw),0),H3X.ext*ext*(f===5?.6:1)));
  if(th||f===5){const a=(pos.x-fr.O.x)*Math.cos(fr.yaw)*fr.s-(pos.y-fr.O.y)*Math.sin(fr.yaw)*fr.s,o=H3REST[f],d=th?o-.35-a:a-o-.35;if(d>0){const near=Math.max(next?sstep(1-(next.on-t)/.2):0,prev?sstep(1-(t-prev.off)/.16):0),k=d*.6*(1-near)*(th?1:-1)*fr.s;pos=v3(pos.x+Math.cos(fr.yaw)*k,pos.y-Math.sin(fr.yaw)*k,0)}}
  return {p:v3(pos.x,pos.y,z),down:0,lift,m:next?next.m:null,on:0,soon:next&&!next.gh?next.on-t:9,w:wN,h:z-base,rel:prev?1-sstep((t-prev.off)/.16):0}}
/* the knuckle of a finger, given a little toward a far key */
function h3Base(f,T,fr,h){const b=f===1?HB.cmc:HB.mcp[f],a=vdot(vsub(T,fr.O),fr.R)*fr.s;
  /* the knuckle sinks under a playing finger and rises with a lifted one (the outer two have looser bones in the palm) */
  const g=f===1||h==null?0:H3X.kn*(f===5?.26:f===4?.2:.14)*Math.max(-1,Math.min(1,(h-.36)/.55));return fr.at(b[0]+h3Spread(f,a),b[1],b[2]+g)}
/* ---------- inverse kinematics ---------- */
function h3Finger(f,M,T,fr,q=H3C.DIP){const v=vsub(T,M),hu=v.x,hd=v.y;let ang=Math.atan2(hu,hd),abd=ang-fr.yaw;while(abd>Math.PI)abd-=2*Math.PI;while(abd<-Math.PI)abd+=2*Math.PI;
  const ab=H3AB[f];abd=Math.max(ab[0],Math.min(ab[1],abd*fr.s))*fr.s;const pa=fr.yaw+abd,e=v3(Math.sin(pa),Math.cos(pa),0);
  const a=hu*e.x+hd*e.y,b=v.z,dist=Math.hypot(a,b);const row=h3Bend3(HB.len[f],dist,q);
  let t1=row.ang-Math.atan2(b,a);t1=Math.max(-.5,Math.min(1.45,t1));const t2=row.a,t3=t2*q,L=HB.len[f];
  const dir=th=>vadd(vmul(e,Math.cos(th)),v3(0,0,-Math.sin(th)));const J1=M,J2=vadd(J1,vmul(dir(t1),L[0])),J3=vadd(J2,vmul(dir(t1+t2),L[1])),J4=vadd(J3,vmul(dir(t1+t2+t3),L[2]));
  return [J1,J2,J3,J4]}
/* the thumb: almost straight when it reaches out, bowed when it is near; it keeps its length: for a key further out the hand goes there. Only when the hand is held open from the little finger to the thumb (pin) does its root give a little */
function h3Thumb(C,T,fr,pin=0){const Q=HB.len[1],sum=Q[0]+Q[1]+Q[2],X=vmul(fr.R,fr.s);let v=vsub(T,C),D=vlen(v);const st=Math.max(.95,Math.min(1.02+.07*pin,D/(sum*.985))),L=Q.map(x=>x*st),mx=sum*st*.999;
  if(D>mx){T=vadd(C,vmul(v,mx/D));D=mx;v=vsub(T,C)}D=Math.max(D,.4);const an=vnorm(v),tot=L[1]+L[2],ort=(p,a)=>vnorm(vsub(p,vmul(a,vdot(p,a))));
  let dd=tot*(.9+.09*sstep((D/(sum*st)-.62)/.33));dd=Math.min(D+L[0]-.002,Math.max(dd,D-L[0]+.002,L[0]-D+.002));dd=Math.min(dd,tot-.001);
  /* flexed, its joints stand out to the side and a little back (never in under the index finger) */
  const out=vadd(vmul(X,-.65),vadd(vmul(fr.F,-.1),v3(0,0,.85))),p1=ort(out,an),a=(L[0]*L[0]-dd*dd+D*D)/(2*D),h=Math.sqrt(Math.max(0,L[0]*L[0]-a*a)),M=vadd(C,vadd(vmul(an,a),vmul(p1,h)));
  const ax=vnorm(vsub(T,M)),p2=ort(vadd(vmul(X,-.5),v3(0,0,.5)),ax),ca=Math.max(-1,Math.min(1,(L[1]*L[1]+dd*dd-L[2]*L[2])/(2*L[1]*dd))),sa=Math.sqrt(1-ca*ca),I=vadd(M,vadd(vmul(ax,L[1]*ca),vmul(p2,L[1]*sa)));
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
  const wr=fr.at(...HB.wrist),elbow=vadd(wr,v3(-Math.sin(fr.arm)*9.4,-Math.cos(fr.arm)*9.4,.5));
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
/* ---------- free play: no song, follow the keys as they are played ----------
   The same plan and motion as for songs, made again at every key: the last notes really played, then a guess at the next few. The guess
   comes from what was just played (most music repeats: a broken chord going round, a pattern moving on), so the hand can stay where it is
   needed and get ready, as a player's does. A guess only shapes the hand and picks the finger; a finger goes down only on a real key.
   When the plan changes, the drawn hand flows from where it was into the new plan over a few hundredths of a second (no jumps). */
const LIVEH={L:null,R:null};
const liveNew=()=>({groups:[],open:new Map(),P:null,until:0,gh:1e9,X:null,e:null,te:0,a:0,ver:0});
function liveSync(hand){const now=T();let H=LIVEH[hand];if(!H||(H.groups.length&&H.groups[H.groups.length-1].t>now+1))H=LIVEH[hand]=liveNew();let ch=false;const cur=new Map();
  for(const [m,n] of live)if(liveHand(m,n)===hand)cur.set(m,n);
  for(const [m,o] of H.open)if(cur.get(m)!==o.src){if(live.get(m)===o.src){/* the key turned out to be the other hand's: this hand never played it */const g=H.groups.find(g=>g.n.includes(o.n));if(g){g.n=g.n.filter(n=>n!==o.n);g.use=null;if(!g.n.length)H.groups=H.groups.filter(x=>x!==g)}H.open.delete(m);ch=true;continue}o.n.d=Math.max(.05,(o.src.t1||now)-o.n.t);o.n.up=1;H.open.delete(m);ch=true}
  const add=[...cur].filter(([m])=>!H.open.has(m)).sort((a,b)=>a[1].t0-b[1].t0||a[0]-b[0]);
  for(const [m,src] of add){const n={m,t:src.t0,d:.3,h:hand};let g=H.groups[H.groups.length-1];
    if(!g||n.t-g.t>=.05)H.groups.push(g={t:n.t,n:[]});else g.n.forEach(q=>{if(!q.up||n.t-g.t<.05)delete q.f});/* keys within 0.05 s are one chord, fingered together */
    g.n.push(n);H.open.set(m,{n,src});ch=true;H.add=1}
  if(H.groups.length>160)H.groups.splice(0,60);
  if(!H.groups.length)return H;
  if(ch||now>H.until||!H.P||Math.abs(H.P.k-G.kbH/G.ww)>.07)livePlan(hand,H,now);return H}
const liveSig=g=>g.sig&&g.sigN===g.n.length?g.sig:(g.sigN=g.n.length,g.sig=g.n.map(n=>n.m).sort((a,b)=>a-b).join(','));
/* what comes next, going by what was just played: the longest stretch before now that ends the way things stand, and what followed it */
function liveGuess(gs){const n=gs.length,out=[];if(n<2)return out;let bl=0,bi=-1;const from=Math.max(0,n-140);
  for(let i=n-2;i>=from;i--){let l=0;while(l<8&&i-l>=from&&liveSig(gs[i-l])===liveSig(gs[n-1-l]))l++;if(l>bl){bl=l;bi=i;if(l===8)break}}
  if(bl<2&&!(bl===1&&n>=4&&n-1-bi<=4)){/* nothing like it before: a line of single notes moving by steps is taken to go on the same way */
    const a=gs[n-1],b=gs[n-2],c=gs[n-3]||{n:[]};if(a.n.length>1||b.n.length>1||a.t-b.t>1.2)return out;const d=a.n[0].m-b.n[0].m,e=c.n.length===1&&b.t-c.t<1.2?b.n[0].m-c.n[0].m:0;
    if(!d||Math.abs(d)>4||(n>2&&b.t-c.t<1.2&&(e*d<=0||Math.abs(e)>4)))return out;
    /* in the key being played in: the major scale that holds most of the last notes */
    const pc=new Set();for(let i=Math.max(0,n-16);i<n;i++)gs[i].n.forEach(q=>pc.add(q.m%12));let bk=0,bc=-1;for(const k of [0,7,5,2,10,9,3,4,8,11,1,6]){let c2=0;for(const x of pc)if([0,2,4,5,7,9,11].includes((x-k+12)%12))c2++;if(c2>bc){bc=c2;bk=k}}
    let m=a.n[0].m,t=a.t;const gap=Math.max(.12,a.t-b.t),st=d>0?1:-1;for(let i=0;i<7;i++){do m+=st;while(![0,2,4,5,7,9,11].includes((m-bk+120)%12));t+=gap;if(m<22||m>107)break;out.push({t,ps:[m]})}return out}
  let t=gs[n-1].t;for(let j=bi+1;j<n&&out.length<5;j++){const gap=Math.max(.08,Math.min(1.5,gs[j].t-gs[j-1].t));t+=gap;out.push({t,ps:gs[j].n.map(q=>q.m)})}
  return out}
function livePlan(hand,H,now){const all=H.groups,last=all[all.length-1];let k0=Math.max(0,all.length-12);while(k0<all.length-1&&all[k0].t<last.t-6)k0++;
  /* keys still down keep a finger for as long as they are down */
  for(const o of H.open.values())o.n.d=Math.max(.3,now-o.n.t+.3);H.until=H.open.size?now+.15:1e9;
  let gu=now-last.t>1.6?[]:liveGuess(all);
  /* late guesses wait: the hand stays ready and does not run on ahead of the player */
  if(gu.length){const late=now+.2-gu[0].t;if(late>0)gu.forEach(g=>g.t+=late);H.until=Math.min(H.until,Math.max(now+.05,gu[0].t-.1))}
  const real=all.slice(k0),ghosts=gu.map(g=>({t:g.t,n:g.ps.map(m=>({m,t:g.t,d:.15,h:hand,gh:1}))}));
  if(H.add){H.add=0;const s=hand==='R'?1:-1,holding=[];
    for(const g of real)if(g!==last)for(const n of g.n)if(H.open.has(n.m)&&H.open.get(n.m).n===n)holding.push(n);
    /* a finger holding a key is not free, and fingers do not cross the ones that hold (the thumb may) */
    last.bias=(ps,fs)=>{let c=0;for(const q of holding){if(!q.f)continue;for(let i=0;i<ps.length;i++){if(ps[i]===q.m)continue;const f=fs[i];if(f===q.f){c+=9;continue}
      const d=(ps[i]-q.m)*s;if(d*(f-q.f)<0)c+=f===1||q.f===1?2.5:7;else c+=Math.max(0,Math.abs(d)-mx(f,q.f))*1.2}}return c};
    /* one key after another in a tune: a new key takes a new finger, also when the last key was let go first (never the same finger hopping along) */
    {const pg=real[real.length-2];if(pg&&pg.n.length===1&&last.n.length===1&&pg.n[0].f&&last.t-pg.t<1.5&&pg.n[0].m!==last.n[0].m){const pf=pg.n[0].f,far=Math.abs(pg.n[0].m-last.n[0].m)>5;if(!far){const up=(last.n[0].m-pg.n[0].m)*s;/* and the thumb passes the 3rd or 4th finger, not the 2nd (no 1-2-1-2) */
      last.bias=(b=>(ps,fs)=>b(ps,fs)+(fs[0]===pf?6:0)+((pf===2&&fs[0]===1&&up>0)||(pf===1&&fs[0]===2&&up<0)?2.2:0))(last.bias)}}}
    /* from the little finger inward by less than an octave: the thumb is kept for what may come beyond (5-2-1, not 5-1 and a jump) */
    {const pg=real[real.length-2];if(pg&&pg.n.length===1&&last.n.length===1&&+pg.n[0].f===5&&last.t-pg.t<1.5&&(pg.n[0].m-last.n[0].m)*s>0&&Math.abs(WU[pg.n[0].m]-WU[last.n[0].m])<6)last.bias=(b=>(ps,fs)=>b(ps,fs)+(fs[0]===1?1.4:0))(last.bias)}
    /* nothing before it to go by: a low note is likelier the little finger of the left hand, a tune starts on any finger */
    if(!gu.length&&(all.length<2||last.t-all[all.length-2].t>2))last.bias=(b=>(ps,fs)=>b(ps,fs)+(ps.length===1?(hand==='L'?[.5,.35,.3,.12,0]:[.1,.05,0,.2,.35])[fs[0]-1]:0))(last.bias);
    /* the key that was expected: the finger already waiting over it plays it */
    {const w=H.gf&&H.gf[0];if(w&&liveSig(w)===liveSig(last)){const want=w.n.slice().sort((a,b)=>a.m-b.m).map(n=>n.f);if(want.every(Boolean))last.bias=(b=>(ps,fs)=>b(ps,fs)+(fs.every((f,i)=>f===want[i])?0:1.6))(last.bias)}}
    fingerGroups([...real,...ghosts],hand);last.bias=null;H.gf=ghosts}
  /* fingers of the guess carry over while nothing new has been played */
  else if(ghosts.length)ghosts.forEach((g,i)=>{const o=H.gf&&H.gf[i];if(o&&liveSig(o)===liveSig(g)){g.y=o.y;g.n.forEach((n,k)=>{const q=o.n.find(x=>x.m===n.m);n.f=q&&q.f})}});
  const gl=ghosts.filter(g=>g.n.some(n=>n.f));const src=[...real,...gl];src.forEach(g=>{if(!g.use)g.use=g.n;g.n.sort((a,b)=>a.m-b.m);if(g.use.length!==Math.min(5,g.n.length))g.use=g.n.slice(0,5)});
  H.P=h3Build(src,hand);H.gh=gl.length?gl[0].t:1e9;H.ver++}
/* the fingers on the keys being held (also used by the other hand styles) */
function liveFingers(hand,held){const H=liveSync(hand),out=held.map(m=>{const o=H.open.get(m);return o&&+o.n.f||0});
  /* every key has a finger, each finger once, whatever happened (more than five keys, say) */
  const used=new Set();for(let i=0;i<out.length;i++){if(out[i]&&used.has(out[i]))out[i]=0;if(out[i])used.add(out[i])}
  for(let i=0;i<out.length;i++)if(!out[i]){const free=[1,2,3,4,5].filter(f=>!used.has(f)),f=hand==='R'?free[Math.min(i,free.length-1)]:free[Math.max(0,free.length-1-i)];out[i]=f||1;used.add(out[i])}
  return out}
/* ---------- the real hand: a skinned 3D mesh drawn with WebGL ----------
   Mesh: WebXR Input Profiles "generic-hand", © 2019 Amazon, MIT License ("Permission is hereby granted, free of charge, to any person obtaining a copy
   of this software ... THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND."). Bones are posed from the motion above; skin is lit in the shader. */
const H3G={ok:null,gl:null,cv:null,prog:null,loc:{},n:0,B:null,idx:null};
const H3VS=`attribute vec3 aP;attribute vec3 aN;attribute vec4 aJ;attribute vec4 aW;attribute vec4 aK;uniform mat4 uB[25];uniform mat4 uH;uniform mat4 uP;uniform float uK;varying vec3 vN;varying vec4 vK;varying vec3 vB;
void main(){mat4 S=aW.x*uB[int(aJ.x)]+aW.y*uB[int(aJ.y)]+aW.z*uB[int(aJ.z)]+aW.w*uB[int(aJ.w)];vec4 w=uH*(S*vec4(aP,1.0));vN=normalize(mat3(uH)*(mat3(S)*aN));vK=aK;vB=vec3(aP.xy/uK,aN.z);gl_Position=uP*w;}`;
/* skin: soft key light from above-left, a weak fill from the right, sky light from above; light bleeding red where the light turns (skin is translucent);
   knuckles a little redder, fingertips pinker, nails pale and glossy; the occlusion baked into the mesh darkens the gaps between fingers.
   The back of the hand has what shows under real skin (bump, in the hand's own space): a knuckle under each finger with a hollow between them, the
   tendons running back to the wrist (they stand out when that finger lifts, uT), two faint veins; and creases over the finger joints */
const H3FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN;varying vec4 vK;varying vec3 vB;uniform vec3 uL;uniform vec3 uV;uniform float uA;uniform vec3 uS;uniform vec3 uX;uniform vec3 uY;uniform vec4 uT;
float bp(vec2 p,vec2 c,float r){vec2 d=(p-c)/r;return exp(-dot(d,d));}
float ln(vec2 p,vec2 a,vec2 b,float r){vec2 e=b-a;float k=clamp(dot(p-a,e)/dot(e,e),0.,1.);vec2 d=p-a-e*k;return exp(-dot(d,d)/(r*r))*smoothstep(0.,.16,k)*smoothstep(1.,.45,k);}
float td(vec2 p,vec2 k,vec2 w,float t){return bp(p,k,.4)*(.06-.02*t)+ln(p,k,w,.2)*(.012+.045*max(t,0.));}
float hh(vec2 p){float h=td(p,vec2(-.93,-.16),vec2(-.16,-3.3),uT.x)+td(p,vec2(0.,-.04),vec2(.05,-3.4),uT.y)+td(p,vec2(.82,-.34),vec2(.3,-3.3),uT.z)+td(p,vec2(1.55,-.8),vec2(.62,-3.2),uT.w);
 h-=.04*(bp(p,vec2(-.47,.12),.24)+bp(p,vec2(.42,.06),.24)+bp(p,vec2(1.22,-.36),.22));return h+.007*(ln(p,vec2(.44,-.55),vec2(.62,-3.1),.1)+ln(p,vec2(1.2,-1.),vec2(.5,-2.5),.09));}
float cr(vec2 p,vec2 c,vec2 d,float n){vec2 q=p-c;float a=dot(q,d),b=dot(q,vec2(d.y,-d.x));return exp(-a*a/.026)*exp(-b*b/.09)*(.5+.5*cos(a*n+b*b*3.));}
void main(){vec3 N=normalize(vN);vec2 p=vB.xy;float bk=smoothstep(.15,.6,vB.z);
 if(bk>0.&&p.y<.9&&p.y>-3.7){float e=.05,h0=hh(p);vec2 g=vec2(hh(p+vec2(e,0.))-h0,hh(p+vec2(0.,e))-h0)/e;N=normalize(N-(g.x*uX+g.y*uY)*bk);}
 float cs=0.;if(bk>0.&&p.y>.2){cs=max(max(cr(p,vec2(-.86,1.8),vec2(.03,1.),38.),cr(p,vec2(.19,1.99),vec2(.1,.995),38.)),max(cr(p,vec2(1.21,1.49),vec2(.21,.977),38.),cr(p,vec2(1.88,.68),vec2(.24,.97),42.)));
  cs=max(cs,.7*max(max(cr(p,vec2(-.81,2.84),vec2(.05,1.),46.),cr(p,vec2(.32,3.15),vec2(.13,.99),46.)),max(cr(p,vec2(1.49,2.57),vec2(.2,.98),46.),cr(p,vec2(2.16,1.49),vec2(.24,.97),50.))));cs*=bk*(1.-vK.x);}
 float ao=mix(.42,1.,vK.w);float d1=dot(N,uL);float wrap=clamp((d1+.42)/1.42,0.,1.);float d2=clamp(dot(N,normalize(vec3(.4,.55,.55))),0.,1.);float hemi=.5+.5*N.z;
 vec3 alb=uS;alb=mix(alb,alb*vec3(1.,.8,.76),vK.y*.6);alb=mix(alb,vec3(.96,.74,.68),vK.z*.25);alb*=1.-cs*vec3(.08,.14,.15);
 alb*=1.+.02*sin(p.x*5.1+p.y*2.3)*sin(p.y*4.3-p.x*1.7);
 vec3 col=alb*(wrap*.84*mix(.7,1.,vK.w)+d2*.16+hemi*.2*ao+.04);col+=vec3(.55,.1,.05)*pow(1.-abs(d1),3.)*.2*ao;
 vec3 H=normalize(uL+uV);float sp=pow(max(dot(N,H),0.),20.)*.08*ao;
 col=mix(col,vec3(.98,.88,.86)*(.48+.58*wrap),vK.x*.85);sp+=vK.x*pow(max(dot(N,H),0.),60.)*.35;
 float rim=pow(1.-max(dot(N,uV),0.),2.4);col=mix(col,col*vec3(.78,.6,.54),rim*.24);
 gl_FragColor=vec4((col+sp)*uA,uA);}`;
/* how much of the forearm's turn the skin takes, going up the arm from the hand */
const h3Bend=y=>sstep((-2.2-y)/3.8);/* over a good length, so the wrist curves and has no corner */
/* the wrist and forearm at y: middle and half widths [across, up] (measured: wrist 6 × 4 cm, a hand's length up 8 × 6.5 cm) */
const h3Arm=y=>{const q=-y,a=sstep((q-3.2)/1.6),b=sstep((q-4.2)/8);return {x:.17-.05*a,z:.1-.03*q*b,rx:1.27-.03*a+.44*b,rz:.8+.02*a+.42*b}};
function h3Skin(pos,nrm,jn,wt,att,ix,nv){const YC=-3.15,keep=[];for(let i=0;i<ix.length;i+=3)if(pos[ix[i]*3+1]>YC&&pos[ix[i+1]*3+1]>YC&&pos[ix[i+2]*3+1]>YC)keep.push(ix[i],ix[i+1],ix[i+2]);
  /* the open edge, once round */
  const key=v=>Math.round(pos[v*3]*2e3)+','+Math.round(pos[v*3+1]*2e3)+','+Math.round(pos[v*3+2]*2e3),id=new Map(),rep=v=>{const k=key(v);if(!id.has(k))id.set(k,v);return id.get(k)};
  const E=new Map();for(let i=0;i<keep.length;i+=3)for(let k=0;k<3;k++){const a=rep(keep[i+k]),b=rep(keep[i+(k+1)%3]);if(E.has(b+'_'+a))E.delete(b+'_'+a);else E.set(a+'_'+b,[a,b])}
  const nx=new Map();for(const [a,b] of E.values())if(pos[a*3+1]<YC+.9)nx.set(a,b);let best=[];const seen=new Set();for(const a0 of nx.keys()){if(seen.has(a0))continue;const l=[];let v=a0;while(v!=null&&!seen.has(v)){seen.add(v);l.push(v);v=nx.get(v)}if(l.length>best.length)best=l}
  const M=best.length,NR=22,P=Array.from(pos),N=Array.from(nrm),J=Array.from(jn),Wt=Array.from(wt),K=Array.from(att),F=keep.slice();
  /* the skin near the wrist belongs to the wrist alone, then more and more to the forearm */
  for(let i=0;i<nv;i++){const y=pos[i*3+1],a=sstep((-1.75-y)/1.4),b=h3Bend(y);if(a>0){let q=[0,1,2,3].map(k=>[J[i*4+k],Wt[i*4+k]*(1-a)]);q.sort((x,z)=>z[1]-x[1]);q=[q[0],q[1],[0,255*a],[4,0]];const t=q.reduce((x,z)=>x+z[1],0)||1;q.forEach((z,k)=>{J[i*4+k]=z[0];Wt[i*4+k]=z[1]/t*255})}
    if(b>0){let k=[0,1,2,3].find(k=>J[i*4+k]===4);if(k==null){k=[0,1,2,3].sort((x,z)=>Wt[i*4+x]-Wt[i*4+z])[0];J[i*4+k]=4;Wt[i*4+k]=0}for(let z=0;z<4;z++)Wt[i*4+z]*=1-b;Wt[i*4+k]+=255*b}
    let u=0;for(let k=0;k<4;k++){Wt[i*4+k]=Math.round(Wt[i*4+k]);u+=Wt[i*4+k]}let m=0;for(let k=1;k<4;k++)if(Wt[i*4+k]>Wt[i*4+m])m=k;Wt[i*4+m]+=255-u}
  /* rings down the arm: from the shape of the cut to an even oval */
  const c0=h3Arm(YC),th=best.map(v=>Math.atan2((pos[v*3+2]-c0.z)/c0.rz,(pos[v*3]-c0.x)/c0.rx));let prev=best;const ring=[best.map(v=>[pos[v*3],pos[v*3+1],pos[v*3+2]])],idx=[best];
  const th0=th[0],dir=(()=>{let s=0;for(let i=0;i<M;i++){let d=th[(i+1)%M]-th[i];while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;s+=d}return s>0?1:-1})();
  for(let r=1;r<=NR;r++){const f=Math.pow(r/NR,1.35),yr=YC-.05-8.3*f,g=sstep((YC-yr)/1.5),S=h3Arm(yr),row=[],id2=[];for(let i=0;i<M;i++){let a=th[i],e=th0+dir*i/M*2*Math.PI,d=e-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;a+=d*g;const v=best[i],h=YC-yr,x0=pos[v*3]+(S.x-c0.x),y0=pos[v*3+1]-h,z0=pos[v*3+2]+(S.z-c0.z),x1=S.x+S.rx*Math.cos(a),z1=S.z+S.rz*Math.sin(a);
      row.push([x0+(x1-x0)*g,y0+(yr-y0)*g,z0+(z1-z0)*g]);id2.push(P.length/3);P.push(...row[i]);N.push(0,0,0);const b=h3Bend(row[i][1]),w4=Math.round(255*b);J.push(0,4,0,0);Wt.push(255-w4,w4,0,0);K.push(0,0,0,255)}
    for(let i=0;i<M;i++){const k=(i+1)%M;F.push(prev[i],id2[i],prev[k],prev[k],id2[i],id2[k])}ring.push(row);idx.push(id2);prev=id2}
  /* normals of the arm from its own shape; at the cut the hand's normals stay and the first rings lean toward them */
  for(let r=1;r<=NR;r++)for(let i=0;i<M;i++){const A=ring[r][(i+1)%M],B=ring[r][(i+M-1)%M],U=ring[r-1][i],D=ring[Math.min(NR,r+1)][i],a=[A[0]-B[0],A[1]-B[1],A[2]-B[2]],b=[U[0]-D[0],U[1]-D[1],U[2]-D[2]];let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const S=h3Arm(ring[r][i][1]),o=n[0]*(ring[r][i][0]-S.x)+n[2]*(ring[r][i][2]-S.z)<0?-1:1,l=Math.hypot(...n)||1;n=n.map(x=>x/l*o);
      const v=best[i],q=Math.max(0,1-r/6)*.85;for(let k=0;k<3;k++)n[k]+=(nrm[v*3+k]/127-n[k])*q;const l2=Math.hypot(...n)||1;for(let k=0;k<3;k++)N[idx[r][i]*3+k]=Math.round(n[k]/l2*127)}
  return {pos:new Float32Array(P),nrm:new Int8Array(N),jn:new Uint8Array(J),wt:new Uint8Array(Wt),att:new Uint8Array(K),ix:new Uint16Array(F)}}
const h3Bind=()=>HANDMESH.names.map(n=>v3(...h3J(n)));
function h3Mesh(){const gl=H3G.gl,put=(b,raw)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,raw.map((v,i)=>v*H3SC[i%3]*H3K),gl.STATIC_DRAW)};put(H3G.loc.aP.b,H3G.raw);H3G.B=h3Bind()}
function h3GLInit(){if(H3G.ok!==null)return H3G.ok;H3G.ok=false;try{if(typeof HANDMESH==='undefined')return false;const cv=document.createElement('canvas');const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true});if(!gl)return false;
  const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,H3VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,H3FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
  const bin=atob(HANDMESH.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);const nv=HANDMESH.nv,ni=HANDMESH.ni;let o=0;
  const take=(n)=>{const a=u8.slice(o,o+n);o+=n;return a};
  /* the hand of the mesh ends in a rounded stump at the wrist. It is cut off and the skin goes on from the cut as a wrist and a forearm: one
     surface, no seam. Wrist 2.5 keys wide (6 cm), the forearm 3.4 further up */
  const W=h3Skin(new Float32Array(take(nv*12).buffer),new Int8Array(take(nv*3).buffer),take(nv*4),take(nv*4),take(nv*4),new Uint16Array(take(ni*2).buffer),nv),raw=W.pos,nrm=W.nrm,jn=W.jn,wt=W.wt,att=W.att,ix=W.ix,pos=raw.map(v=>v*H3K);
  const L={};const buf=(data,name,size,type,norm)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);L[name]={b,size,type,norm,at:gl.getAttribLocation(pr,name)}};
  buf(pos,'aP',3,gl.FLOAT,false);buf(nrm,'aN',3,gl.BYTE,true);buf(jn,'aJ',4,gl.UNSIGNED_BYTE,false);buf(wt,'aW',4,gl.UNSIGNED_BYTE,true);buf(att,'aK',4,gl.UNSIGNED_BYTE,true);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
  for(const u of ['uB','uH','uP','uL','uV','uA','uS','uX','uY','uT','uK'])L[u]=gl.getUniformLocation(pr,u);
  /* bind positions of the 25 joints */const B=h3Bind();
  H3.gl=1;Object.assign(H3G,{raw,ok:true,gl,cv,prog:pr,loc:L,n:ix.length,ib,B,idx:Object.fromEntries(HANDMESH.names.map((n,i)=>[n,i]))})}catch(e){console.warn('hands: WebGL off',e);H3G.ok=false}return H3G.ok}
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
  /* the bones of the palm point to their knuckles, wherever these have gone: the back of the hand gives with the fingers */
  [['index',2],['middle',3],['ring',4],['pinky',5]].forEach(([n,f])=>{const a=I[n+'-finger-metacarpal'],b=I[n+'-finger-phalanx-proximal'];put(a,h3RotTo(vnorm(vsub(B[b],B[a])),vnorm(vsub(loc(J[f][0]),B[a]))),B[a])});
  /* the forearm turns about the wrist */
  {const w=fr.at(...HB.wrist),A=vnorm(v3(Math.sin(fr.arm),Math.cos(fr.arm),(w.z-1.35)/H3C.ARM)),W=v3(...HB.wrist),Q=h3RotTo(v3(0,1,0),vnorm(v3(vdot(A,fr.R)*fr.s,vdot(A,fr.F),vdot(A,fr.Z)))),b=B[4];put(4,Q,vadd(W,m3v(Q,vsub(b,W))))}
  return out}
function h3GLDraw(cam,draws,y0,hh){const G3=H3G,gl=G3.gl,L=G3.loc;
  /* draw only the box around the hands (much less to fill and copy) */
  let x0=1e9,x1=-1e9,ya=1e9,yb=-1e9;const add=p=>{const q=cam.P(p);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);ya=Math.min(ya,q.y);yb=Math.max(yb,q.y)};
  for(const D of draws){for(let f=2;f<=5;f++)D.J[f].forEach(add);D.thumb.forEach(add);add(D.fr.at(...HB.wrist));add(D.fr.at(-1.8,-3.9,0));add(D.fr.at(2.4,-3.9,0));{const w=D.fr.at(...HB.wrist),e=v3(w.x-Math.sin(D.fr.arm)*8,w.y-Math.cos(D.fr.arm)*8,w.z);add(vadd(e,v3(-1.7,0,0)));add(vadd(e,v3(1.7,0,0)))}}
  const pad=cam.ww*1.1;const bx=Math.max(0,Math.floor(x0-pad)),by=Math.max(y0,Math.floor(ya-pad)),bw=Math.max(8,Math.min(CW,Math.ceil(x1+pad))-bx),bh=Math.max(8,Math.min(y0+hh,Math.ceil(yb+pad))-by);
  if(G3.cv.width!==bw||G3.cv.height!==bh){G3.cv.width=bw;G3.cv.height=bh}gl.viewport(0,0,bw,bh);G3.box=[bx,by,bw,bh];gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(G3.prog);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  for(const k of ['aP','aN','aJ','aW','aK']){const a=L[k];if(a.at<0)continue;gl.bindBuffer(gl.ARRAY_BUFFER,a.b);gl.enableVertexAttribArray(a.at);gl.vertexAttribPointer(a.at,a.size,a.type,a.norm,0,0)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,G3.ib);
  /* world (u across, d into the keys, z up; in white keys) → clip: the same camera the keyboard uses */
  const ww=cam.ww,S=H3C.SIN,C=H3C.COS,ZR=40,ox=cam.oX-bx;const P=new Float32Array([2*ww/bw,0,0,0, 0,2*ww*S/bh,C/ZR,0, 0,2*ww*C/bh,-S/ZR,0, 2*ox/bw-1,1-2*(cam.yF-by)/bh,0,1]);
  gl.uniformMatrix4fv(L.uP,false,P);gl.uniform3f(L.uL,LIGHT.x,LIGHT.y,LIGHT.z);gl.uniform3f(L.uV,cam.V.x,cam.V.y,cam.V.z);gl.uniform3f(L.uS,.96,.79,.68);
  for(const D of draws){const fr=D.fr,s=fr.s;const H=new Float32Array([fr.R.x*s,fr.R.y*s,fr.R.z*s,0, fr.F.x,fr.F.y,fr.F.z,0, fr.Z.x,fr.Z.y,fr.Z.z,0, fr.O.x,fr.O.y,fr.O.z,1]);gl.uniformMatrix4fv(L.uH,false,H);gl.uniform1f(L.uK,H3K);gl.uniform3f(L.uX,fr.R.x*s,fr.R.y*s,fr.R.z*s);gl.uniform3f(L.uY,fr.F.x,fr.F.y,fr.F.z);
    {const q=[2,3,4,5].map(f=>Math.max(-1,Math.min(1,((D.info[f].h??.36)-.3)/.6)));gl.uniform4f(L.uT,q[0],q[1],q[2],q[3])}
    gl.uniformMatrix4fv(L.uB,false,h3Bones(fr,D.J,D.thumb));gl.uniform1f(L.uA,D.alpha);gl.drawElements(gl.TRIANGLES,G3.n,gl.UNSIGNED_SHORT,0);}
  return G3.cv}
/* the glow and number on playing fingers, over the hands */
function h3Marks(c,cam,D){const colH=D.hand==='L'?S.c2:S.c1;for(let f=1;f<=5;f++){const I=D.info[f];if(!I)continue;const tip=f===1?D.thumb[3]:D.J[f][3],P=cam.P(vadd(tip,v3(0,0,-HB.pad[f]*.6))),rr=(f===1?HB.rad[1][3]:HB.rad[f][3])*cam.ww;
    const a=(I.on?1:I.soon<.35?Math.max(0,1-I.soon/.35)*.55:0)*D.alpha;if(a>.02){c.save();c.globalAlpha=a;c.strokeStyle=colH;c.lineWidth=Math.max(2,cam.ww*.07);c.shadowColor=colH;c.shadowBlur=cam.ww*.35;c.beginPath();c.arc(P.x,P.y,rr*1.25,0,6.2832);c.stroke();c.restore()}
    if(a>.2){c.save();c.globalAlpha=Math.min(1,a*1.3);const fs=Math.max(9*G.sc,cam.ww*.32);const base=f===1?D.thumb[2]:D.J[f][2],B=cam.P(base),tx=B.x+(P.x-B.x)*.1,ty=B.y+(P.y-B.y)*.1;
      c.fillStyle=I.on?colH:'rgba(40,24,16,.62)';c.beginPath();c.arc(tx,ty,fs*.62,0,6.2832);c.fill();c.font=`800 ${fs}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(f,tx,ty+fs*.04);c.restore()}}}
/* ---------- main ---------- */
function h3Layer(key,w,h){let o=H3[key];if(!o){o=H3[key]=document.createElement('canvas')}if(o.width!==w||o.height!==h){o.width=w;o.height=h}return o}
/* free play: here while you play and a few seconds after, then fades; it comes in quickly when you start again */
function livePresence(H,t,dt){const last=H.groups[H.groups.length-1];let end=H.open.size?t:-1e9;if(!H.open.size)for(let i=H.groups.length-1;i>=0&&i>=H.groups.length-4;i--)for(const n of H.groups[i].n)end=Math.max(end,n.t+n.d);
  const want=t-end<=4?1:Math.max(0,1-(t-end-4)/.6);if(t<last.t-.5)return 0;H.a=want<1?want:Math.min(1,H.a+dt/.09);return H.a}
/* a new plan starts from where the hand is drawn now: the difference is kept and let go smoothly (quicker for a finger that must press) */
function liveFlow(H,hand,t,fr,tips,info){const KS=['yaw','roll','pit','arm'],X={u:fr.O.x,d:fr.O.y,z:fr.O.z,tips:{},on:{}};for(const k of KS)X[k]=fr[k];for(let f=1;f<=5;f++)X.tips[f]=tips[f];
  if(H.X&&H.ver!==H.Xver){const o=H.X;H.e={u:o.u-X.u,d:o.d-X.d,z:o.z-X.z,tips:{}};for(const k of KS)H.e[k]=o[k]-X[k];for(let f=1;f<=5;f++)H.e.tips[f]=vsub(o.tips[f],tips[f]);H.te=H.Xt}
  H.Xver=H.ver;H.Xt=t;const e=H.e;if(e){const x=t-H.te,dec=q=>{const y=x/q;return y>9?0:(1+y)*Math.exp(-y)};const k=dec(H.slow||.03),k2=dec((H.slow||.03)*2);
    if(k2<.002)H.e=null;else{X.u+=e.u*k;X.d+=e.d*k;X.z+=e.z*k;for(const q of KS)X[q]+=e[q]*k2;for(let f=1;f<=5;f++)X.tips[f]=vadd(tips[f],vmul(e.tips[f],info[f].on&&!H.rest?dec(.014):k))}}
  H.X=X;return {tips:X.tips,fr:h3Set(hand,v3(X.u,X.d,X.z),X,fr.P)}}
/* two hands close together: free thumbs are drawn in, the hands lean away from each other, and when there is still no room the right hand
   goes over the left: higher and further in, the left flatter and nearer the player. It works from where both plans are, so it comes and goes smoothly. */
const H3A={L:{th:0,ov:0,t:-9},R:{th:0,ov:0,t:-9}};
function h3Other(hand,t){const o=hand==='L'?'R':'L',P=SONG.notes.length?h3Plan(o):LIVEH[o]&&LIVEH[o].P;if(!P||!P.kf||!P.kf.length)return null;const al=SONG.notes.length?h3Presence(P,t):LIVEH[o].a;if(al<.05)return null;return {P,al,u:h3HandAt(P,t).u}}
function h3Apart(hand,st,t){const A=H3A[hand],now=T(),s=hand==='R'?1:-1,o=h3Other(hand,t);let th=0,ov=0;if(o){const d=(st.u-o.u)*s;/* between the middle knuckles; negative: crossed */
    const E=o.P.ev[1];let busy=0;for(let i=0,lo=0,hi=E.length;;){while(lo<hi){const m=(lo+hi)>>1;if(E[m].on<=t+.3)lo=m+1;else hi=m}const e=E[lo-1];if(e&&!e.gh&&e.off>t-.15)busy=Math.abs(WU[e.m]-o.u);break}
    th=sstep((6.9+(busy>3?busy-3:0)-d)/2)*o.al;ov=sstep((4.5-d)/1.9)*o.al}
  const k=now-A.t>.3||now<A.t?1:1-Math.exp(-(now-A.t)/.05);A.t=now;A.th+=(th-A.th)*k;A.ov+=(ov-A.ov)*k;return A}
/* where one hand and its fingertips are right now: from the plan in a song, from the keys you hold in free play */
function h3Pose(hand,dt){const songMode=SONG.notes.length>0;let t=SONG.time,H=null;let fr,tips={},info={};
    let alpha=1,P;if(songMode){P=h3Plan(hand);if(!P||!P.kf.length)return null;alpha=h3Presence(P,t)*outHands()}
    else{H=liveSync(hand);P=H.P;if(!P)return null;t=T();alpha=livePresence(H,t,dt)}
    if(alpha<=.01){if(H){H.X=null;H.e=null}return null}{const st=h3HandAt(P,Math.min(t,H?H.gh-.03:1e9));if(!st)return null;const ap=h3Apart(hand,st,t);if(ap.ov>.001){const o=ap.ov,s=hand==='R'?1:-1;st.u+=s*.35*o;st.sink+=hand==='R'?-1.15*o:.35*o;st.d+=hand==='R'?.7*o:-.75*o;st.pit+=hand==='R'?-.16*o:.08*o;st.roll+=hand==='R'?0:.05*o}
      fr=h3Frame(hand,st);fr.P=P;fr.tuck=ap.th;
      for(let f=1;f<=5;f++){const T=h3Tip(P,f,t,fr);tips[f]=T.p;info[f]=T}
      const ax=v3(Math.cos(fr.yaw)*fr.s,-Math.sin(fr.yaw)*fr.s,0),pos=f=>(tips[f].x-fr.O.x)*ax.x+(tips[f].y-fr.O.y)*ax.y,fx=f=>info[f].on?1:Math.max(info[f].w||0,info[f].lift||0,info[f].rel||0),cl=(x,a,b)=>Math.max(a,Math.min(b,x));
      /* fingers are not independent: the ring finger opens with the little finger, the long ones follow the thumb a little */
      {const d5=cl(pos(5)-H3REST[5],-.7,1.2),d1=cl(pos(1)-H3REST[1],-1.8,1);const go=(f,x)=>{const q=(1-fx(f))*x;if(q)tips[f]=vadd(tips[f],vmul(ax,q))};go(4,.42*d5+.04*d1);go(3,.17*d5+.08*d1);go(2,.05*d5+.16*d1)}
      /* next to a finger that goes down the others bend with it; next to one that lifts they come up a little */
      {const pr=f=>cl((.3-(info[f].h??.4))/.5,0,1),P0={},C={2:[[3,.5]],3:[[2,.45],[4,.6]],4:[[5,.95],[3,.6]],5:[[4,.55]]};for(let f=2;f<=5;f++)P0[f]=pr(f);
        for(let f=2;f<=5;f++){const a=1-fx(f);if(a<.02)continue;let d=0,u=0;for(const [g,k] of C[f]){d=Math.max(d,P0[g]*k);u=Math.max(u,(info[g].lift||0)*k*.6)}
          if(d||u)tips[f]=vadd(tips[f],v3(-Math.sin(fr.yaw)*H3X.cl*d*a,-Math.cos(fr.yaw)*H3X.cl*d*a,(u*.22-d*.14)*a))}}
      /* free fingers keep out of the way of playing ones: tips stay in order across the hand, about 3/4 of a key apart */
      /* a finger on its way to a key is (almost) fixed; a free one gives way; the push fades in smoothly so nothing jumps */
      for(let pass=0;pass<3;pass++)for(let f=3;f<=5;f++){const gap=pos(f)-pos(f-1),need=.74;if(gap<need){const sh=need-gap,a=1-fx(f),b=1-fx(f-1),tot=a+b;if(tot<.02)continue;tips[f]=vadd(tips[f],vmul(ax,sh*a/tot));tips[f-1]=vadd(tips[f-1],vmul(ax,-sh*b/tot))}}}
    if(H){const F=liveFlow(H,hand,t,fr,tips,info);fr=F.fr;tips=F.tips}
    else{/* a song: only when its plan is made again (an ending, a new size), or it jumps back a little */const Q=H3.song[hand]||(H3.song[hand]={ver:0,Xver:0,X:null,e:null,P:null,t:0});const now=T(),jump=Math.abs(t-Q.t)>.35;if(P!==Q.P||(jump&&Math.abs(t-Q.t)<3)){Q.P=P;Q.ver++}else if(jump)Q.X=null;if(now-(Q.now||0)>.3)Q.X=null;Q.now=now;Q.t=t;
      Q.P=P;/* a hand that has just stopped playing (an ending) stays where it is */const O=SONG.out,rs=O&&(O.style==='right'&&hand==='L'||O.style==='fade'&&hand==='R');Q.slow=rs?(O.style==='right'?1e6:.3):.055;Q.rest=rs;const F=liveFlow(Q,hand,now,fr,tips,info);fr=F.fr;tips=F.tips;
      /* leaving the keys at the end: the wrist goes up first and the fingers follow */
      const up=outLift();if(up>0){const aw=outAway(),O=vadd(fr.O,v3(0,-.35*up-6.5*aw,1.5*up)),f0=fr;fr={...f0,O,at:(a,b,z)=>vadd(O,vadd(vmul(f0.R,a*f0.s),vadd(vmul(f0.F,b),vmul(f0.Z,z))))};for(let f=1;f<=5;f++){info[f].on=0;info[f].soon=9;tips[f]=vadd(tips[f],v3(0,-.35*up-6.5*aw,(H3C.TRAVEL+1.15)*up))}}}
    const J={};for(let f=2;f<=5;f++)J[f]=h3Finger(f,h3Base(f,tips[f],fr,info[f].h),vadd(tips[f],v3(0,0,HB.pad[f])),fr,.1+.2*Math.max(0,Math.min(1,((info[f].h??.36)+.05)/.45)));const thumb=h3Thumb(h3Base(1,tips[1],fr),vadd(tips[1],v3(0,0,HB.pad[1])),fr,(g=>Math.min(g(1),Math.max(g(5),g(4))))(f=>info[f].on?1:Math.max(info[f].rel||0,info[f].w||0)));
    return {hand,fr,J,thumb,info,alpha,tips}}
function drawRealHands(c){const {kbTop,kbH,ww,sc}=G;const cam=h3Cam(),dt=Math.min(HANDS.dt||.016,.05);
  const draws=[];
  ['L','R'].forEach(hand=>{const D=h3Pose(hand,dt);if(D)draws.push(D)});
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
    /* a hand that is fading is drawn whole and then faded (faded triangle by triangle, its inside showed through) */
    const solid=draws.filter(D=>D.alpha>.995),put=(ds,al)=>{const g=h3GLDraw(cam,ds,y0,hh),b=H3G.box;oc.globalAlpha=al;oc.drawImage(g,b[0],b[1]-y0);oc.globalAlpha=1};
    if(solid.length)put(solid,1);for(const D of draws)if(D.alpha<=.995)put([{...D,alpha:1}],D.alpha);oc.setTransform(1,0,0,1,0,-y0)}
  else draws.forEach(D=>{oc.save();oc.globalAlpha=D.alpha;h3DrawHand(oc,cam,D.fr,D.J,D.thumb,D.info,D.hand,0);oc.restore()});
  const floor=CH-(G.refH||0),f0=Math.min(floor-ww*.5,kbTop+kbH+G.handH*.74),f1=floor;oc.save();oc.globalCompositeOperation='destination-out';const g=oc.createLinearGradient(0,f0,0,f1);/* eased, so the start of the fade doesn't read as a line across the arm */[0,.2,.4,.6,.8,1].forEach(x=>g.addColorStop(x,`rgba(0,0,0,${(x*x*(3-2*x)).toFixed(3)})`));oc.fillStyle=g;oc.fillRect(0,f0,CW,CH-f0+2);oc.restore();
  c.drawImage(o,0,y0);if(useGL)draws.forEach(D=>h3Marks(c,cam,D));
  if(S.handLabels!==false){c.save();c.fillStyle='rgba(255,255,255,.55)';c.font=`600 ${Math.max(11*sc,ww*.36)}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';
    draws.forEach(D=>{const p=cam.P(D.fr.at(.3,-2.6,.4));if(p.y<floor-ww*.3){c.globalAlpha=D.alpha;c.fillText(D.hand==='L'?'اليسار':'اليمين',p.x,p.y)}});c.restore()}}
