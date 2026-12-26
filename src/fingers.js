/* ---------- fingering and hand position, decided together ----------
   A pianist sets the hand over the keys and lets the fingers play from there; the hand moves only when the music leaves its reach. So for a
   row of notes this looks for the fingers AND the place of the hand (in white keys) that cost least over the whole row: every note costs a
   little if its key is far from where that finger rests, every move of the hand costs by its length (more when there is little time), and
   awkward things cost extra (the same finger hopping to another key, fingers crossing, the thumb on a black key). Before, fingers were
   chosen for a closed five-finger hand and the hand was then dragged after them: a broken octave (C#-A-C#-A) went back and forth twice a
   second. Weights were set against the fingerings people wrote in the library scores. */
const HFP={/* how far from the hand's centre each finger plays, and where it rests; replaced by the real bones in hands3d.js */
  R:{1:[-3.5,1.2],2:[-2.6,0],3:[-.85,.85],4:[.1,2.2],5:[1,4.2]},O:{1:-1.75,2:-1,3:0,4:.9,5:1.85},
  w:{far:.168,over:6.807,move:.457,tm:.675,hop:2.215,swap:.939,cross:.117,cross2:1.701,cross5:.98,tangle:9.134,thB:.93,p5B:.024,f4:.317,f5:.015,gapf:.252,skip:.11,open:.049}};
const HFPU=(()=>{const a=new Float64Array(128);let n=0;for(let m=0;m<128;m++){if([1,3,6,8,10].includes(m%12))a[m]=n;else{a[m]=n+.5;n++}}return a})();
/* cost of finger f on a key a white keys to the little-finger side of the hand's centre */
function fpFar(f,a){const r=HFP.R[f],o=HFP.O[f],e=a<o?(a-o)/(r[0]-o):(a-o)/(r[1]-o);return e<=1?HFP.w.far*e*e*e*e+.12*e*e:HFP.w.far+HFP.w.over*(e-1)*Math.abs((a<o?r[0]:r[1])-o)+1.5}
/* cost of going from fingering A to B that does not depend on where the hand is; s=1 right hand, -1 left */
function fpStep(A,B,s,dt,held){const W=HFP.w,a=A.ps,b=B.ps,k=dt<.9?1:dt<1.6?.4:.1;let c=0;
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){const fa=A.fs[i],fb=B.fs[j];
    if(a[i]===b[j]){if(fa!==fb)c+=W.swap*k;continue}
    if(fa===fb){c+=(a.length===1&&b.length===1?W.hop:W.hop*.45)*k+(held&&held[i]?5:0);continue}
    const d=(b[j]-a[i])*s;if(a.length===1&&b.length===1&&d*(fb-fa)>0){/* a step takes the next finger, not the one after it */const st=Math.max(1,Math.abs(HFPU[b[j]]-HFPU[a[i]]));c+=W.skip*Math.max(0,Math.abs(fb-fa)-st)*k}
    /* an open hand: the note a fourth or more from the thumb belongs to the index finger (two pianists filmed from above play it so) */
    if(((fa===1&&fb===3)||(fa===3&&fb===1))&&a.length===1&&b.length===1&&Math.abs(HFPU[b[j]]-HFPU[a[i]])>=3.4&&d*(fb-fa)>0)c+=W.open*k;
    if(d*(fb-fa)<0){/* order turned over (not when it is a leap: then the whole hand goes, and pays for the way) */
      const far=Math.abs(d),lp=Math.max(0,Math.min(1,(far-5)/5)),q=(1-lp)*k;if(!q&&!(held&&held[i]))continue;
      if(fa===1||fb===1){const g=fa===1?fb:fa;c+=((g===5?W.cross5+1.2:g===2?W.cross2+.5:W.cross)+(far>4?(far-4)*.35:0)+(a.length>1||b.length>1?1.2:0))*q}
      else c+=(a.length===1&&b.length===1?W.tangle:1.2)*q+(held&&held[i]?3:0)}}
  return c}
/* how many white keys two fingers of one hand can span at once */
const HFSP={12:5.2,13:6.2,14:7,15:8.6,23:2.6,24:4,25:5.6,34:2.2,35:3.8,45:2.7};
/* sets g.fs, the fingers of g.use, and g.y (the hand's centre) for every group */
function fingerGroups(groups,hand){const s=hand==='R'?1:-1,W=HFP.w,Q=.25;if(!groups.length)return;
  groups.forEach(g=>{g.n.sort((a,b)=>a.m-b.m);g.use=g.n.length>5?(hand==='R'?g.n.slice(-5):g.n.slice(0,5)):g.n;g.ps=g.use.map(n=>n.m);g.fixed=g.use.every(n=>n.f)?g.use.map(n=>+n.f):null;
    const some=!g.fixed&&g.use.some(n=>n.f&&n.fk);g.cands=(g.fixed?[g.fixed]:candsFor(g.ps,hand)).map(fs=>({ps:g.ps,fs}));if(some){const c=g.cands.filter(c=>g.use.every((n,i)=>!n.fk||+n.f===c.fs[i]));if(c.length)g.cands=c}
    let lo=1e9,hi=-1e9;for(const m of g.ps){const u=HFPU[m];lo=Math.min(lo,s>0?u-HFP.R[5][1]:u+HFP.R[1][0]);hi=Math.max(hi,s>0?u-HFP.R[1][0]:u+HFP.R[5][1])}
    g.y0=Math.floor((lo-.5)/Q);g.ny=Math.ceil((hi+.5)/Q)-g.y0+1;g.end=Math.max(...g.n.map(n=>n.t+n.d));
    for(const c of g.cands){let ic=g.bias?g.bias(g.ps,c.fs):0;const E=c.E=new Float32Array(g.ny);for(let i=0;i<g.ps.length;i++){const f=c.fs[i],m=g.ps[i];if(isBlack(m)){if(f===1)ic+=g.ps.length>=3?W.thB*.3:W.thB;if(f===5)ic+=W.p5B}if(f===4)ic+=W.f4;if(f===5)ic+=W.f5;
        if(i){const sp=Math.abs(HFPU[m]-HFPU[g.ps[i-1]]),df=Math.abs(f-c.fs[i-1]);ic+=W.gapf*Math.max(0,df-1-sp*.75);for(let j=0;j<i;j++){const x=Math.abs(HFPU[m]-HFPU[g.ps[j]])-HFSP[Math.min(f,c.fs[j])*10+Math.max(f,c.fs[j])];if(x>0)ic+=2+6*x}}
        for(let q=0;q<g.ny;q++)E[q]+=fpFar(f,(HFPU[m]-(g.y0+q)*Q)*s)}
      for(let q=0;q<g.ny;q++)E[q]+=ic}});
  /* forward: the cheapest way to every (fingers, place) of every group; moving is |distance| × price, found with one sweep each way */
  let G=groups[0];for(const c of G.cands)c.V=c.E;
  for(let i=1;i<groups.length;i++){const P=groups[i-1],g=groups[i],dt=Math.max(.02,g.t-P.t);const price=W.move*Q*(dt>1.6?.25:Math.min(2.2,Math.max(.7,Math.sqrt(W.tm/dt))));g.price=price;const held=P.use.map(n=>n.t+n.d>g.t+.06);
    for(const c of P.cands){const D=c.D=Float32Array.from(c.V);for(let q=1;q<D.length;q++)if(D[q-1]+price<D[q])D[q]=D[q-1]+price;for(let q=D.length-2;q>=0;q--)if(D[q+1]+price<D[q])D[q]=D[q+1]+price}
    const off=g.y0-P.y0,nP=P.ny;for(const c of g.cands){const V=c.V=new Float32Array(g.ny),B=c.B=new Uint8Array(g.ny),st=P.cands.map(p=>fpStep(p,c,s,dt,held));
      for(let q=0;q<g.ny;q++){const z=q+off,k=z<0?0:z>=nP?nP-1:z,ex=Math.abs(z-k)*price;let b=1e9,bi=0;for(let j=0;j<st.length;j++){const v=P.cands[j].D[k]+st[j];if(v<b){b=v;bi=j}}V[q]=b+ex+c.E[q];B[q]=bi}}}
  /* back */
  G=groups[groups.length-1];let bc=0,bq=0,b=1e9;G.cands.forEach((c,j)=>{for(let q=0;q<G.ny;q++)if(c.V[q]<b){b=c.V[q];bc=j;bq=q}});
  for(let i=groups.length-1;i>=0;i--){const g=groups[i],c=g.cands[bc];g.fs=c.fs;g.use.forEach((n,k)=>n.f=c.fs[k]);g.y=(g.y0+bq)*Q;if(i){const P=groups[i-1],pc=c.B[bq],V=P.cands[pc].V,z=bq+g.y0-P.y0;let v0=1e9,q0=0;for(let q=0;q<P.ny;q++){const v=V[q]+Math.abs(q-z)*g.price;if(v<v0-1e-6){v0=v;q0=q}}bc=pc;bq=q0}}
  for(const g of groups){g.cands=null}}
