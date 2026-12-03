/* ---------- sound lab: live spectrum with the EQ drawn on top (drag the bands), peak / loudness / stereo meters, loudness-matched exports ---------- */
const LAB={an:null,anL:null,anR:null,kL:null,kR:null,raf:0,peak:[-90,-90],hold:[-90,-90],st:[],drag:null};
function labGraph(){const e=eng();if(LAB.an&&LAB.src===e.out)return;LAB.src=e.out;const ctx=AC;
  LAB.an=ctx.createAnalyser();LAB.an.fftSize=8192;LAB.an.smoothingTimeConstant=.78;e.out.connect(LAB.an);
  const sp=ctx.createChannelSplitter(2);e.out.connect(sp);LAB.anL=ctx.createAnalyser();LAB.anR=ctx.createAnalyser();LAB.anL.fftSize=LAB.anR.fftSize=2048;sp.connect(LAB.anL,0);sp.connect(LAB.anR,1);
  /* K-weighting (BS.1770): high shelf +4 dB around 1.7 kHz, high pass 38 Hz */
  const kw=ch=>{const s=ctx.createBiquadFilter();s.type='highshelf';s.frequency.value=1681;s.gain.value=4;const h=ctx.createBiquadFilter();h.type='highpass';h.frequency.value=38;h.Q.value=.5;const a=ctx.createAnalyser();a.fftSize=2048;s.connect(h);h.connect(a);return {s,a}};
  const kl=kw(),kr=kw();sp.connect(kl.s,0);sp.connect(kr.s,1);LAB.kL=kl.a;LAB.kR=kr.a}
const fx2x=(f,w)=>Math.log(f/20)/Math.log(20000/20)*w,x2f=(x,w)=>20*Math.pow(1000,x/w),db2y=(d,h,r=18)=>h/2-d/r*(h/2);
function labEq(){const ch=settingsSound.rack||[];const i=ch.findIndex(u=>u.k==='eq'&&u.on);return i<0?null:{u:ch[i],i}}
function labDraw(){const cv=$('#labCv');if(!cv||!$('#studio.show')||cv.offsetParent===null){LAB.raf=0;return}LAB.raf=requestAnimationFrame(labDraw);
  const dpr=devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;if(cv.width!==W*dpr){cv.width=W*dpr;cv.height=H*dpr}const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
  c.fillStyle='#0f0d0b';c.fillRect(0,0,W,H);c.strokeStyle='rgba(255,255,255,.06)';c.lineWidth=1;c.font='11px "IBM Plex Sans Arabic",sans-serif';c.fillStyle='rgba(236,229,214,.45)';c.textAlign='center';
  [50,100,200,500,1000,2000,5000,10000].forEach(f=>{const x=fx2x(f,W);c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();c.fillText(f>=1000?f/1000+'k':f,x,H-4)});
  if(!LAB.an)return;const n=LAB.an.frequencyBinCount,buf=new Float32Array(n);LAB.an.getFloatFrequencyData(buf);const sr=AC.sampleRate;
  /* spectrum, smoothed over 1/6 octave */
  c.beginPath();const pts=[];for(let x=0;x<=W;x+=2){const f=x2f(x,W),lo=f/1.06,hi=f*1.06;let s=-140,k0=Math.max(1,Math.floor(lo/sr*2*n)),k1=Math.min(n-1,Math.ceil(hi/sr*2*n));for(let k=k0;k<=k1;k++)s=Math.max(s,buf[k]);const y=H-(Math.max(-96,s)+96)/96*H;pts.push([x,y])}
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(240,200,120,.75)');g.addColorStop(1,'rgba(212,173,98,.05)');c.moveTo(0,H);pts.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(W,H);c.closePath();c.fillStyle=g;c.fill();
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle='#e8c47c';c.lineWidth=1.2;c.stroke();
  /* EQ response with draggable bands */
  const E=labEq();if(E){const p=E.u.p,ctx=AC,fs=[];const types=['lowshelf','peaking','peaking','peaking','highshelf'];
    const fr=new Float32Array(160),mag=new Float32Array(160),ph=new Float32Array(160);for(let i=0;i<160;i++)fr[i]=x2f(i/159*W,W);const tot=new Float32Array(160).fill(0);
    types.forEach((t,i)=>{const f=LAB._bq||(LAB._bq=new OfflineAudioContext(1,1,48000));const b=f.createBiquadFilter();b.type=t;b.frequency.value=p['f'+(i+1)];b.gain.value=p['g'+(i+1)];b.Q.value=i&&i<4?p.q:.7;b.getFrequencyResponse(fr,mag,ph);for(let k=0;k<160;k++)tot[k]+=20*Math.log10(mag[k]||1e-6)});
    c.beginPath();for(let k=0;k<160;k++){const x=k/159*W,y=db2y(tot[k],H);k?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle='#5fd39a';c.lineWidth=2;c.stroke();c.strokeStyle='rgba(95,211,154,.25)';c.beginPath();c.moveTo(0,H/2);c.lineTo(W,H/2);c.stroke();
    for(let i=1;i<=5;i++){const x=fx2x(p['f'+i],W),y=db2y(p['g'+i],H);c.beginPath();c.arc(x,y,LAB.drag===i?9:7,0,6.283);c.fillStyle=LAB.drag===i?'#5fd39a':'#1d4d3a';c.fill();c.strokeStyle='#5fd39a';c.lineWidth=2;c.stroke();c.fillStyle='#e9fff5';c.font='700 10px sans-serif';c.fillText(i,x,y+3.5)}}
  /* meters */
  const pk=(a)=>{const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);let m=0;for(const v of d)m=Math.max(m,Math.abs(v));return 20*Math.log10(m||1e-9)};
  const ms=a=>{const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return s/d.length};
  const now=performance.now();[pk(LAB.anL),pk(LAB.anR)].forEach((v,i)=>{LAB.peak[i]=Math.max(v,LAB.peak[i]-1.2);if(v>LAB.hold[i]||now-(LAB['ht'+i]||0)>1500){LAB.hold[i]=v;LAB['ht'+i]=now}});
  LAB.st.push(ms(LAB.kL)+ms(LAB.kR));if(LAB.st.length>180)LAB.st.shift();const lufs=-0.691+10*Math.log10(LAB.st.reduce((a,b)=>a+b,0)/LAB.st.length||1e-12);
  const dL=new Float32Array(2048),dR=new Float32Array(2048);LAB.anL.getFloatTimeDomainData(dL);LAB.anR.getFloatTimeDomainData(dR);let xy=0,xx=0,yy=0;for(let i=0;i<2048;i++){xy+=dL[i]*dR[i];xx+=dL[i]*dL[i];yy+=dR[i]*dR[i]}const corr=xx&&yy?xy/Math.sqrt(xx*yy):1;
  const fmt=v=>v<-80?'-∞':v.toFixed(1);$('#labPk').textContent=`${fmt(LAB.hold[0])} / ${fmt(LAB.hold[1])} dBFS`;$('#labPk').classList.toggle('hot',Math.max(...LAB.hold)>-.5);
  $('#labLu').textContent=lufs<-70?'—':lufs.toFixed(1)+' LUFS';$('#labCo').textContent=corr.toFixed(2);$('#labCo').classList.toggle('hot',corr<0);
  ['L','R'].forEach((s,i)=>{$('#labM'+s).style.width=Math.max(0,Math.min(100,(LAB.peak[i]+60)/60*100))+'%'})}
function labStart(){labGraph();if(!LAB.raf)LAB.raf=requestAnimationFrame(labDraw)}
(()=>{const cv=$('#labCv');if(!cv)return;const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top,r.width,r.height]};
  cv.addEventListener('pointerdown',e=>{const E=labEq();if(!E){toast('أضف "إيكولايزر 5 باندات" من الرف تحت عشان تعدّل من هنا');return}const [x,y,W,H]=pos(e);let best=0,bd=26;for(let i=1;i<=5;i++){const d=Math.hypot(fx2x(E.u.p['f'+i],W)-x,db2y(E.u.p['g'+i],H)-y);if(d<bd){bd=d;best=i}}if(best){LAB.drag=best;cv.setPointerCapture(e.pointerId)}});
  cv.addEventListener('pointermove',e=>{if(!LAB.drag)return;const E=labEq();if(!E)return;const [x,y,W,H]=pos(e);const q=FXDEF.eq.p,i=LAB.drag;const fq=q.find(z=>z[0]==='f'+i),gq=q.find(z=>z[0]==='g'+i);
    E.u.p['f'+i]=Math.round(Math.max(fq[2],Math.min(fq[3],x2f(x,W))));E.u.p['g'+i]=Math.round(Math.max(gq[2],Math.min(gq[3],-(y-H/2)/(H/2)*18))*2)/2;if(ENG&&ENG.rack)ENG.rack.set(E.u.id,E.u.p)});
  cv.addEventListener('pointerup',()=>{if(!LAB.drag)return;LAB.drag=null;store.set('sound',settingsSound);try{$('#liveRack').dispatchEvent(new Event('refresh'))}catch(e){}});
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-tab="sound"]'))setTimeout(labStart,60)});
  $('#labGo').onclick=()=>{labStart();$('#labGo').hidden=true}})();
/* integrated loudness of a rendered buffer (BS.1770 gating) */
function integratedLufs(buf){const sr=buf.sampleRate,oc=[...Array(buf.numberOfChannels)].map((_,c)=>buf.getChannelData(c));
  /* K-weighting biquads at this sample rate (pre-filter + RLB) */
  const bq=(b0,b1,b2,a1,a2)=>({b0,b1,b2,a1,a2});const K=sr===48000?[bq(1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585),bq(1,-2,1,-1.99004745483398,.99007225036621)]:null;
  const filt=x=>{if(!K)return x;let y=x;K.forEach(f=>{const o=new Float32Array(y.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<y.length;i++){const v=y[i],r=f.b0*v+f.b1*x1+f.b2*x2-f.a1*y1-f.a2*y2;x2=x1;x1=v;y2=y1;y1=r;o[i]=r}y=o});return y};
  const ch=oc.map(filt),blk=Math.round(.4*sr),hop=Math.round(.1*sr),L=[];for(let s=0;s+blk<=ch[0].length;s+=hop){let z=0;ch.forEach(d=>{let a=0;for(let i=s;i<s+blk;i++)a+=d[i]*d[i];z+=a/blk});L.push(z)}
  const lu=z=>-0.691+10*Math.log10(z||1e-12);const abs=L.filter(z=>lu(z)>-70);if(!abs.length)return -70;const rel=lu(abs.reduce((a,b)=>a+b,0)/abs.length)-10;const g=abs.filter(z=>lu(z)>rel);return lu(g.reduce((a,b)=>a+b,0)/g.length)}
window.integratedLufs=integratedLufs;
