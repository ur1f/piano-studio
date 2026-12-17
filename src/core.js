/* error log: the last 60 script errors stay on this device so a problem can be described exactly (حسابي ← سجل الأخطاء) */
const ERRLOG=(()=>{try{return JSON.parse(localStorage.getItem('pianoErr')||'[]')}catch(e){return []}})();
function logErr(k,m,src){try{const last=ERRLOG[ERRLOG.length-1],msg=String(m||'').slice(0,300);if(last&&last.m===msg&&Date.now()-last.t<2000){last.n=(last.n||1)+1}else ERRLOG.push({t:Date.now(),k,m:msg,s:String(src||'').slice(0,120),p:location.hash});if(ERRLOG.length>60)ERRLOG.splice(0,ERRLOG.length-60);localStorage.setItem('pianoErr',JSON.stringify(ERRLOG))}catch(e){}}
addEventListener('error',e=>{if(e&&e.message)logErr('خطأ',e.message,(e.lineno?'سطر '+e.lineno:'')+(e.colno?':'+e.colno:''))});
addEventListener('unhandledrejection',e=>{const r=e&&e.reason;logErr('وعد',r&&(r.message||r))});
/* frame pacing: never faster than 250 fps; and while Noire (Kontakt) is playing, about 60 so a 144/165 Hz screen doesn't take CPU time the piano needs */
(()=>{const raf0=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>{const req=performance.now(),MIN=window.__fpsCapMs||4;const w=t=>{if(performance.now()-req<MIN-.5)return raf0(w);cb(t)};return raf0(w)}})();
const N=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const NF=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
/* chords and keys the way musicians write them: Bb, Eb, Ab major (not A#, D#, G#) and C#m, F#m, G#m (not Dbm, Gbm, Abm),
   and chord tones spelled from the root (Eb major = Eb G Bb, B major = B D# F#, F#dim7 = F# A C Eb) */
const RMAJ=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'],RMIN=['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B'];
const rootName=(pc,minorish)=>(minorish?RMIN:RMAJ)[((pc%12)+12)%12];
function spellIv(root,iv,q){const L='CDEFGAB',LPC=[0,2,4,5,7,9,11],li=L.indexOf(root[0]),rpc=(LPC[li]+(root[1]==='#'?1:root[1]==='b'?-1:0)+12)%12;
  iv=((iv%12)+12)%12;const deg=[0,1,1,2,2,3,4,4,4,q==='dim7'?6:5,6,6][iv],l2=(li+deg)%7;let acc=((rpc+iv-LPC[l2])%12+12)%12;if(acc>6)acc-=12;
  return L[l2]+(acc===1?'#':acc===2?'##':acc===-1?'b':acc===-2?'bb':'')}
const SOL=['دو','دو#','ري','ري#','مي','فا','فا#','صول','صول#','لا','لا#','سي'];
const BL=[1,3,6,8,10];
const isBlack=m=>BL.includes(((m%12)+12)%12);
const nn=(m,flat)=>(flat?NF:N)[m%12]+(Math.floor(m/12)-1);
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem('pianoAr.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('pianoAr.'+k,JSON.stringify(v));kvMirror();return true}catch(e){return false}}};
/* settings backup: mirror saved settings into IndexedDB and restore them if localStorage was lost */
let kvT=0;function kvOpen(){return new Promise((res,rej)=>{const r=indexedDB.open('pianoArKV',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function kvSave(){try{const all={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('pianoAr.')||k==='pianoLook')all[k]=localStorage.getItem(k)}const db=await kvOpen();db.transaction('kv','readwrite').objectStore('kv').put(all,'all')}catch(e){}}
function kvMirror(){clearTimeout(kvT);kvT=setTimeout(kvSave,300)}
addEventListener('pagehide',()=>{clearTimeout(kvT);kvSave()});
(async()=>{try{const db=await kvOpen();const all=await new Promise(r=>{const q=db.transaction('kv').objectStore('kv').get('all');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)});if(!all)return kvMirror();let n=0;
  Object.entries(all).forEach(([k,v])=>{if(localStorage.getItem(k)==null){localStorage.setItem(k,v);n++}});if(n&&!sessionStorage.getItem('kvRestored')){sessionStorage.setItem('kvRestored','1');location.reload()}}catch(e){}})();

/* ---------- sound engine ---------- */
function impulse(ctx,sec=2.6){const r=ctx.sampleRate,len=Math.floor(r*sec),b=ctx.createBuffer(2,len,r),pre=Math.floor(r*.012);
  const ER=[[.007,.5],[.013,.38],[.019,.32],[.027,.26],[.034,.2],[.043,.16],[.052,.12]];
  for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;
    for(let i=pre;i<len;i++){const x=(i-pre)/(len-pre),k=.18+.75*x;lp+=((Math.random()*2-1)-lp)*(1-k);d[i]=lp*Math.pow(1-x,2.6)*.9}
    ER.forEach(([tt,a],j)=>{const i=Math.floor(r*(tt+(c?.0023*(j%3):.0017*(j%2))));if(i<len)d[i]+=a*(j%2?-1:1)})}
  return b}
function resonanceIR(ctx){const r=ctx.sampleRate,len=Math.floor(r*3.2),b=ctx.createBuffer(2,len,r);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;for(let i=0;i<len;i++){const x=i/len;lp+=((Math.random()*2-1)-lp)*.35;d[i]=lp*Math.pow(1-x,1.8)*Math.min(1,i/(r*.03))}}return b}
class Engine{
  constructor(ctx,opt={}){this.ctx=ctx;this.inst=opt.inst||'piano';this.voices=new Map();this.sus=false;this.pend=new Set();
    this.out=ctx.createGain();this.out.gain.value=opt.vol??.8;
    const dry=ctx.createGain(),wet=ctx.createGain(),conv=ctx.createConvolver();conv.buffer=impulse(ctx);this.wet=wet;wet.gain.value=opt.rev??.22;
    this.comp=ctx.createDynamicsCompressor();this.comp.threshold.value=-4;this.comp.knee.value=4;this.comp.ratio.value=16;this.comp.attack.value=.002;this.comp.release.value=.15;
    this.bus=ctx.createGain();this.bus.gain.value=.55;
    this.pre=ctx.createGain();this.bus.connect(this.pre);this.pre.connect(dry);this.pre.connect(conv);conv.connect(wet);this.rack=null;this.tone=opt.tone||{bright:1,rel:1,hard:1};const sym=ctx.createConvolver();sym.buffer=resonanceIR(ctx);this.symG=ctx.createGain();this.symG.gain.value=0;const symHp=ctx.createBiquadFilter();symHp.type='highpass';symHp.frequency.value=180;this.pre.connect(symHp);symHp.connect(sym);sym.connect(this.symG);this.symG.connect(this.comp);
    const body=ctx.createBiquadFilter();body.type='lowshelf';body.frequency.value=140;body.gain.value=.8;const air=ctx.createBiquadFilter();air.type='highshelf';air.frequency.value=7500;air.gain.value=.6;const mud=ctx.createBiquadFilter();mud.type='peaking';mud.frequency.value=420;mud.Q.value=.9;mud.gain.value=-.8;
    dry.connect(body);body.connect(mud);mud.connect(air);air.connect(this.comp);wet.connect(this.comp);const sp=ctx.createChannelSplitter(2),mg=ctx.createChannelMerger(2);this.stx=[0,1,2,3].map(()=>ctx.createGain());this.comp.connect(sp);sp.connect(this.stx[0],0);sp.connect(this.stx[1],1);sp.connect(this.stx[2],0);sp.connect(this.stx[3],1);this.stx[0].connect(mg,0,0);this.stx[1].connect(mg,0,0);this.stx[2].connect(mg,0,1);this.stx[3].connect(mg,0,1);mg.connect(this.out);this.setStereo();this.out.connect(ctx.destination);
    if(ctx.createMediaStreamDestination){try{this.stream=ctx.createMediaStreamDestination();this.out.connect(this.stream)}catch(e){}}
  }
  /* stereo image: width 0 = mono, 1 = as recorded, 1.5 = wider; flip = hear it from the audience instead of the bench */
  setStereo(){const T=this.tone||{},w=Math.max(0,Math.min(1.6,T.width??1)),a=(1+w)/2,b=(1-w)/2,f=!!T.flip,bal=Math.max(-1,Math.min(1,T.bal||0)),gL=bal>0?1-bal:1,gR=bal<0?1+bal:1;const g=this.stx;if(!g)return;g[0].gain.value=(f?b:a)*gL;g[1].gain.value=(f?a:b)*gL;g[2].gain.value=(f?a:b)*gR;g[3].gain.value=(f?b:a)*gR}
  async setRack(chain){const r=await buildRack(this.ctx,chain||[]);try{this.bus.disconnect()}catch(e){}if(this.rack)this.rack.dispose();this.bus.connect(r.input);r.output.connect(this.pre);this.rack=r;return r}
  now(){return this.ctx.currentTime}
  voice(m,vel,t){const c=this.ctx,f=440*2**((m-69)/12),v=Math.max(.05,vel);let inst=this.inst;if(inst==='grand'&&!GRAND.ready&&!SG.any)inst='piano';
    if(SMP.KIND[inst]){const sm=SMP.get(inst,m,v);if(sm){const K=SMP.KIND[inst],TN=this.tone,src=c.createBufferSource();src.buffer=sm.b;const rate=2**((m-sm.kc)/12);src.playbackRate.value=rate;
        const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.min(20000,(K.lp||16000)*TN.bright*(.55+.45*v));const env=c.createGain(),rel=c.createGain();const g0=K.g*(K.vt?(1-K.vt)+K.vt*Math.pow(v,1.2*TN.hard):1);
        env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(g0,t+(K.atk||.004));const pan=c.createStereoPanner?c.createStereoPanner():null;src.connect(lp);lp.connect(env);env.connect(rel);
        if(pan){pan.pan.value=Math.max(-.5,Math.min(.5,(m-64)/60*.5));rel.connect(pan);pan.connect(this.bus)}else rel.connect(this.bus);
        const end=t+sm.b.duration/rate,relT=(K.rel||.3)*TN.rel;src.start(t);src.stop(end);
        return {m,t,end,release:(tt)=>{tt=Math.max(tt,t+.01);if(tt>=end)return;rel.gain.setValueAtTime(1,tt);rel.gain.setTargetAtTime(0,tt,relT/3);try{src.stop(tt+relT*3)}catch(e){}}}}
      inst={upright:'piano',rhodes:'epiano',harpsi:'piano',porgan:'organ',harp:'piano',vibes:'celesta'}[inst]||'piano'}
    const sgs=(inst==='grand'||inst==='felt')?SG.get(m,inst==='felt'?Math.min(.34,v*.45):Math.pow(v,(this.tone&&this.tone.hard)||1)):null;
    if((inst==='grand'||inst==='felt')&&(sgs||GRAND.ready)){let best;if(sgs)best=sgs;else{best=GRAND.list[0];for(const s of GRAND.list)if(Math.abs(s.m-m)<Math.abs(best.m-m))best=s}const rate=2**((m-best.m)/12),felt=inst==='felt',real=!!sgs;
      const src=c.createBufferSource();src.buffer=best.b;src.playbackRate.value=rate;const TN=this.tone;
      const pure=real&&!felt&&TN.bright>=.99;const lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=felt?.5:.25;
      const open=felt?Math.min(5200,(700+Math.pow(v,1.2)*2600)*TN.bright):real?Math.min(20000,15000*TN.bright):Math.min(19000,(900+Math.pow(v,1.5)*16000)*TN.bright),settle=felt?Math.max(420,open*.5):real?open*.8:Math.max(1400,open*.42);
      if(!pure){lp.frequency.setValueAtTime(open,t);lp.frequency.setTargetAtTime(settle,t+.05,felt?.5:1.1)}
      const pan=c.createStereoPanner?c.createStereoPanner():null;
      const env=c.createGain(),rel=c.createGain();const g0=real?(felt?(.5+1.6*Math.pow(v,1.3*TN.hard))*2.4:Math.min(2.2,(best.g||1))*2.6):felt?.06+.8*Math.pow(v,1.9*TN.hard):.08+1.05*Math.pow(v,1.7*TN.hard);
      env.gain.setValueAtTime(felt?0:g0,t);if(felt)env.gain.linearRampToValueAtTime(g0,t+.012);
      if(pure)src.connect(env);else{src.connect(lp);lp.connect(env)}env.connect(rel);if(pan){const pa=real?(HQ.ready?0:.15):.55;pan.pan.value=Math.max(-pa,Math.min(pa,(m-64)/58*pa));rel.connect(pan);pan.connect(this.bus)}else rel.connect(this.bus);
      if(felt&&v>.15){const nb=GRAND.noise||(GRAND.noise=(()=>{const L=Math.floor(c.sampleRate*.06),b=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,4);return b})());
        const ns=c.createBufferSource();ns.buffer=nb;const nf=c.createBiquadFilter();nf.type='bandpass';nf.frequency.value=Math.min(4000,f*2.5);nf.Q.value=1.2;const ng=c.createGain();ng.gain.value=.05*v;ns.connect(nf);nf.connect(ng);ng.connect(this.bus);ns.start(t)}
      const end=t+best.b.duration/rate,relT=(m<48?.55:m<60?.38:m<84?.24:.12)*TN.rel*(felt?1.4:1);src.start(t);src.stop(end);
      const relN=real&&!felt?SG.rel(m):null,eng=this;
      const vel127=Math.round(v*127);return {m,t,end,release:(tt,soft)=>{tt=Math.max(tt,t+.01);if(real&&!felt&&!soft&&tt<end&&(TN.res??1)>0){const hb=SG.harm(m,vel127);if(hb){try{const L=vel127>=45,held=tt-t,hs=c.createBufferSource();hs.buffer=hb.b;hs.playbackRate.value=2**((m-hb.m)/12);const hg=c.createGain();hg.gain.value=2.6*(TN.res??1)*(L?.63:1)*(.06+.94*Math.pow(vel127/127,2))*Math.pow(10,-(L?7.5:7)*Math.min(held,8)/20);hs.connect(hg);hg.connect(eng.bus);hs.start(tt)}catch(e){}}}if(relN){try{const rs=c.createBufferSource();rs.buffer=relN;const rg=c.createGain();rg.gain.value=.05*(.2+.8*v)*TN.bright;rs.connect(rg);rg.connect(eng.bus);rs.start(tt)}catch(e){}}if(tt>=end)return;rel.gain.setValueAtTime(1,tt);rel.gain.setTargetAtTime(.25,tt,relT/6);rel.gain.setTargetAtTime(0,tt+relT/3,relT/3);try{src.stop(tt+relT*3)}catch(e){}}}}
    if(inst==='felt')inst='piano';
    const env=c.createGain(),rel=c.createGain();env.connect(rel);rel.connect(this.bus);env.gain.value=0;const oscs=[];let relT=.12,end;
    const add=(type,mult,amp,det=0,dest=env)=>{const o=c.createOscillator();o.type=type;o.frequency.value=f*mult;o.detune.value=det;const g=c.createGain();g.gain.value=amp;o.connect(g);g.connect(dest);oscs.push(o);return {o,g}};
    if(inst==='piano'){const lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=.4;lp.connect(env);
      const br=Math.min(14000,f*(3+12*v)*this.tone.bright);lp.frequency.setValueAtTime(br,t);lp.frequency.exponentialRampToValueAtTime(Math.max(f*2.2,300),t+1.2);
      const dur=Math.max(1.2,6.5-(m-21)*.065);end=t+dur;
      add('triangle',1,.9,0,lp);add('sine',1,.5,3,lp);add('sine',2,.38,-2,lp);add('sine',3,.16,4,lp);add('sine',4,.09,0,lp);add('sine',5.02,.04,0,lp);
      const pk=.42*v**1.4;env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(pk,t+.004);env.gain.exponentialRampToValueAtTime(pk*.32,t+.35);env.gain.exponentialRampToValueAtTime(.0001,end);relT=.13;
    }else if(inst==='epiano'){const car=add('sine',1,.8),mod=c.createOscillator(),mg=c.createGain();mod.frequency.value=f;mg.gain.setValueAtTime(f*(1.5+3*v),t);mg.gain.exponentialRampToValueAtTime(f*.08,t+1.1);mod.connect(mg);mg.connect(car.o.frequency);oscs.push(mod);
      add('sine',2,.08);end=t+4.2;const pk=.42*v**1.2;env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(pk,t+.005);env.gain.exponentialRampToValueAtTime(pk*.4,t+.6);env.gain.exponentialRampToValueAtTime(.0001,end);relT=.18;
    }else if(inst==='organ'){[[1,.5],[2,.35],[3,.18],[4,.16],[6,.06],[8,.08]].forEach(([h,a])=>add('sine',h,a));end=t+600;env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.18,t+.015);relT=.05;
    }else if(inst==='strings'){const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.min(9000,1800+f*2.2);lp.Q.value=.6;lp.connect(env);[-11,-4,4,11].forEach(d=>add('sawtooth',1,.07,d,lp));add('sawtooth',.5,.05,0,lp);
      const vib=c.createOscillator(),vg=c.createGain();vib.frequency.value=5.2;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(6,t+.8);vib.connect(vg);oscs.forEach(o=>vg.connect(o.detune));oscs.push(vib);
      end=t+600;env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.34*v+.08,t+.28);relT=.45;
    }else if(inst==='celesta'){add('sine',1,.55);add('sine',4,.16*v);add('sine',8.2,.05*v);end=t+2.6;const pk=.38*v**1.1;env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(pk,t+.002);env.gain.exponentialRampToValueAtTime(pk*.3,t+.25);env.gain.exponentialRampToValueAtTime(.0001,end);relT=.35;
    }else{const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900+1400*v;lp.connect(env);add('sawtooth',1,.18,-8,lp);add('sawtooth',1,.18,8,lp);add('sine',.5,.25,0,lp);end=t+600;env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.3*v+.06,t+.45);relT=.6}
    oscs.forEach(o=>{o.start(t);o.stop(end+.05)});
    return {m,t,end,release:(tt)=>{tt=Math.max(tt,t+.01);if(tt>=end)return;rel.gain.setValueAtTime(1,tt);rel.gain.setTargetAtTime(0,tt,relT/3);oscs.forEach(o=>{try{o.stop(tt+relT*2.5)}catch(e){}})}}}
  noteOn(m,vel=.8,t){t=t??this.now();const old=this.voices.get(m);if(old){old.forEach(v=>v.release(t,true));}
    if(this.softPed)vel*=.8;if(EXT.live(this)){EXT.send([0x90,m,Math.max(1,Math.min(127,Math.round(vel*127)))],this,t);this.voices.set(m,[{m,t,release:tt=>EXT.send([0x80,m,0],this,tt)}]);return}
    let n=0;this.voices.forEach(a=>n+=a.length);if(n>140){const k=this.voices.keys().next().value;this.voices.get(k).forEach(v=>v.release(t));this.voices.delete(k)}
    this.voices.set(m,[this.voice(m,vel,t)]);this.pend.delete(m)}
  noteOff(m,t){t=t??this.now();if(EXT.live(this)){const a=this.voices.get(m);if(a){a.forEach(v=>v.release(t));this.voices.delete(m)}return}if(this.sus){this.pend.add(m);return}const a=this.voices.get(m);if(a){a.forEach(v=>v.release(t));this.voices.delete(m)}}
  pedal(on,t,val){t=t??this.now();if(EXT.live(this)){EXT.send([0xb0,64,val!=null?Math.max(0,Math.min(127,Math.round(val*127))):on?127:0],this,t);this.sus=on;return}if(on!==this.sus&&(this.inst==='grand'||this.inst==='felt')){const pb=SG.pedalBuf(on);if(pb){try{const ps=this.ctx.createBufferSource();ps.buffer=pb;const pg=this.ctx.createGain();pg.gain.value=.09;ps.connect(pg);pg.connect(this.bus);ps.start(t)}catch(e){}}}this.sus=on;try{this.symG.gain.setTargetAtTime(on&&(this.inst==='grand'||this.inst==='felt'||this.inst==='piano')?.07:0,t,on?.08:.25)}catch(e){}if(!on){this.pend.forEach(m=>{const a=this.voices.get(m);if(a){a.forEach(v=>v.release(t));this.voices.delete(m)}});this.pend.clear()}}
  allOff(){const t=this.now();if(EXT.live(this))EXT.panic();this.voices.forEach(a=>a.forEach(v=>v.release(t)));this.voices.clear();this.pend.clear();this.sus=false}
}
let AC=null,ENG=null;
const settingsSound=Object.assign({inst:'grand',vol:.8,rev:.2,on:true,tone:{bright:1,rel:1,hard:1,width:1,flip:false,res:1},rack:[],mem:2},store.get('sound',{}));
function loadScript(name){return new Promise((res,rej)=>{const inl=document.querySelector(`script[data-lib="${name}"]`);const s=document.createElement('script');
  if(inl){s.textContent=inl.textContent;document.head.appendChild(s);res();return}s.src=name;s.onload=()=>res();s.onerror=()=>rej(new Error('ما قدرنا نحمل '+name));document.head.appendChild(s)})}
const GRAND={ready:false,list:[],p:null,load(){if(this.p)return this.p;return this.p=(async()=>{if(!window.PIANO_SAMPLES)await loadScript('piano.js');
  const dc=new OfflineAudioContext(2,44100,44100),PC={C:0,Ds:3,Fs:6,A:9};
  const arr=await Promise.all(Object.entries(PIANO_SAMPLES).map(async([k,b64])=>{const mm=k.match(/^([A-Z]s?)(\d)$/);const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    const b=await dc.decodeAudioData(u.buffer);return {m:(+mm[2]+1)*12+PC[mm[1]],b}}));this.list=arr.sort((a,b)=>a.m-b.m);this.ready=true;document.dispatchEvent(new Event('grand'))})().catch(e=>{console.warn(e);this.p=null})}};
/* the iPad view only draws, it never plays sound: no need to download the piano */
if(!new URLSearchParams(location.search).has('view'))setTimeout(()=>GRAND.load(),1200);
/* Studio pack: the original Salamander Grand FLAC files (48 kHz, 24-bit, true stereo, full length, CC-BY 3.0 Alexander Holm), downloaded once and kept on this device */
const HQ={COMMIT:'3382bf9496bba2486f5ab0de55a264d1dfc38404',SIZE:748397030,db:null,ready:false,busy:false,got:0,total:0,bytes:0,err:'',listeners:[],
  url(k){return 'https://raw.githubusercontent.com/sfzinstruments/SalamanderGrandPiano/'+this.COMMIT+'/Samples/'+encodeURIComponent(k.replace(/s(\d)/,'#$1'))+'.flac'},
  keys(){const R=SG.REG.map(x=>x[0]),k=[];for(let v=1;v<=16;v++)R.forEach(r=>k.push(r+'v'+v));for(let i=1;i<=88;i++)k.push('rel'+i);k.push('pedalD1','pedalD2','pedalU1','pedalU2');R.slice(0,23).forEach(r=>k.push('harmL'+r,'harmS'+r));return k},
  open(){return this.db||(this.db=new Promise((res,rej)=>{const q=indexedDB.open('pianoHQ',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}))},
  async tx(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('f',mode),s=t.objectStore('f');let out;const r=fn(s);if(r)r.onsuccess=()=>out=r.result;t.oncomplete=()=>res(out);t.onerror=t.onabort=()=>rej(t.error)})},
  get(k){return this.tx('readonly',s=>s.get(k))},
  put(k,v){return this.tx('readwrite',s=>s.put(v,k))},
  async have(){try{return new Set(await this.tx('readonly',s=>s.getAllKeys()))}catch(e){return new Set()}},
  emit(){this.listeners.forEach(f=>{try{f()}catch(e){}})},
  async check(){if(!window.indexedDB)return false;const h=await this.have(),all=this.keys();this.total=all.length;this.got=all.filter(k=>h.has(k)).length;this.ready=this.got===this.total;this.emit();return this.ready},
  async download(){if(this.busy)return;this.busy=true;this.err='';this.bytes=0;this.emit();try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
      const h=await this.have(),todo=this.keys().filter(k=>!h.has(k));let i=0,fails=0;
      const worker=async()=>{while(i<todo.length&&this.busy){const k=todo[i++];let ok=false;for(let a=0;a<4&&!ok;a++){try{const r=await fetch(this.url(k),{cache:'no-store'});if(!r.ok)throw new Error(r.status);const ab=await r.arrayBuffer();await this.put(k,ab);this.bytes+=ab.byteLength;this.got++;ok=true;this.emit()}catch(e){if(e&&e.name==='QuotaExceededError'){this.err='مساحة الجهاز ما تكفي، فضّي ‎1 جيجا تقريباً وكمّل';this.busy=false;break}this.err=String(e&&e.message||e);await new Promise(r=>setTimeout(r,800*(a+1)))}}if(!ok)fails++}};
      await Promise.all([...Array(6)].map(worker));await this.check();if(this.ready){this.err='';SG.reset()}else if(fails)this.err='ما اكتمل التحميل ('+fails+' ملف). اضغط كمّل.'}
    catch(e){this.err=String(e&&e.message||e)}finally{this.busy=false;this.emit()}},
  stop(){this.busy=false},
  async remove(){this.busy=false;try{const db=await this.open();db.close()}catch(e){}this.db=null;await new Promise(r=>{const q=indexedDB.deleteDatabase('pianoHQ');q.onsuccess=q.onerror=q.onblocked=()=>r()});this.ready=false;this.got=0;SG.reset();this.emit()}};
/* Salamander Grand, all 16 velocity layers: lossless studio pack when present, otherwise the built-in stereo Opus packs; decoded on demand inside a memory budget */
const SG={REG:[['A0',21],['C1',24],['Ds1',27],['Fs1',30],['A1',33],['C2',36],['Ds2',39],['Fs2',42],['A2',45],['C3',48],['Ds3',51],['Fs3',54],['A3',57],['C4',60],['Ds4',63],['Fs4',66],['A4',69],['C5',72],['Ds5',75],['Fs5',78],['A5',81],['C6',84],['Ds6',87],['Fs6',90],['A6',93],['C7',96],['Ds7',99],['Fs7',102],['A7',105],['C8',108]],
  HV:[26,34,36,43,46,50,56,64,72,80,88,96,104,112,120,127],buf:new Map(),xbuf:new Map(),pend:new Set(),lay:{},ORDER:[8,11,5,13,7,10,3,15,9,6,12,4,14,2,16,1],any:false,started:false,bytes:0,gen:0,
  /* RAM: only the core layers load at start; every other layer loads the first time it is played and is freed after a few idle minutes. Nothing is trimmed: a freed layer comes back whole. While Noire (Kontakt) makes the sound, all of it is freed. */
  CORE:[8,11,5,13],IDLE:5*60e3,used:new Map(),
  extLive(){try{return typeof EXT!=='undefined'&&EXT.on&&!!EXT.out()}catch(e){return false}},
  budget(){return (settingsSound.mem||2)*1073741824},
  dc:null,ctx(){return this.dc||(this.dc=new OfflineAudioContext(2,1,48000))},
  b2a(b64){const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer},
  async layer(v){if(this.lay[v])return this.lay[v];return this.lay[v]=loadScript('sgv'+String(v).padStart(2,'0')+'.js').then(()=>window.SGP['v'+v]).catch(e=>{this.lay[v]=null;throw e})},
  sz(b){return b.length*b.numberOfChannels*4},
  keep(k,b){this.buf.set(k,b);this.used.set(k,Date.now());this.bytes+=this.sz(b);this.any=true;while(this.bytes>this.budget()&&this.buf.size>1){const f=this.buf.keys().next().value;this.bytes-=this.sz(this.buf.get(f));this.buf.delete(f);this.used.delete(f)}},
  sweep(){const now=Date.now(),ext=this.extLive(),keepV=v=>!ext&&this.CORE.includes(v);
    for(const [k,b] of [...this.buf]){const v=+k.split('v').pop();if(keepV(v))continue;if(ext||now-(this.used.get(k)||0)>this.IDLE){this.buf.delete(k);this.used.delete(k);this.bytes-=this.sz(b)}}
    const busy=v=>[...this.buf.keys(),...this.pend].some(k=>k.endsWith('v'+v));
    for(let v=1;v<=16;v++){if(keepV(v)||!window.SGP||!SGP['v'+v]||busy(v))continue;delete SGP['v'+v];this.lay[v]=null;document.querySelectorAll('script[src="sgv'+String(v).padStart(2,'0')+'.js"]').forEach(e=>e.remove())}
    if(ext){this.xbuf.clear();this.started=false}this.any=this.buf.size>0},
  async raw(k){if(HQ.ready){const ab=await HQ.get(k);return ab||null}if(/v\d+$/.test(k)){const v=+k.split('v').pop(),r=k.replace(/v\d+$/,''),L=window.SGP&&window.SGP['v'+v];return L&&L[r]?this.b2a(L[r]):null}return window.SGP&&SGP.x&&SGP.x[k]?this.b2a(SGP.x[k]):null},
  async dec(r,v){const k=r+'v'+v;if(this.buf.has(k)||this.pend.has(k))return;const g=this.gen;if(!HQ.ready&&!(window.SGP&&window.SGP['v'+v]&&window.SGP['v'+v][r]))return;this.pend.add(k);
    try{const ab=await this.raw(k);if(!ab||g!==this.gen)return;const b=await this.ctx().decodeAudioData(ab);if(g===this.gen)this.keep(k,b)}catch(e){}finally{this.pend.delete(k)}},
  reg(m){let i=0,best=0;for(;i<this.REG.length;i++)if(Math.abs(this.REG[i][1]-m)<Math.abs(this.REG[best][1]-m))best=i;return this.REG[best]},
  lv(r,L){const R=window.SGP&&SGP.x&&SGP.x._rms;return R?R[r+'v'+L]||.1:[.033,.053,.067,.082,.096,.103,.116,.124,.133,.162,.189,.206,.218,.26,.26,.26][L-1]},
  target(r,vel){/* loudness the player asked for: interpolate between the centres of neighbouring layers */const lo=[1,27,35,37,44,47,51,57,65,73,81,89,97,105,113,121];let i=this.HV.findIndex(h=>vel<=h);const c=k=>(lo[k]+this.HV[k])/2;
    if(vel<=c(i)&&i>0){const t=(vel-c(i-1))/(c(i)-c(i-1));return this.lv(r,i)*(1-t)+this.lv(r,i+1)*t}if(i<15){const t=(vel-c(i))/(c(i+1)-c(i));return this.lv(r,i+1)*(1-t)+this.lv(r,i+2)*t}return this.lv(r,16)*(.9+.1*(vel-c(15))/6)},
  want(m,v){const [r]=this.reg(m),vel=Math.max(1,Math.min(127,Math.round(v*127)));return [r,this.HV.findIndex(h=>vel<=h)+1]},
  get(m,v){if(!this.started)this.start();const [r,kc]=this.reg(m),vel=Math.max(1,Math.min(127,Math.round(v*127)));let L=this.HV.findIndex(h=>vel<=h)+1;const want=this.target(r,vel);
    const hit=this.buf.get(r+'v'+L);if(hit){this.buf.delete(r+'v'+L);this.buf.set(r+'v'+L,hit);this.used.set(r+'v'+L,Date.now());return {m:kc,b:hit,g:want/this.lv(r,L)}}
    if(HQ.ready||(this.lay[L]&&window.SGP&&window.SGP['v'+L]))this.dec(r,L);else this.layer(L).then(()=>this.dec(r,L)).catch(()=>{});
    for(let d=1;d<16;d++)for(const x of [L-d,L+d]){if(x<1||x>16)continue;const b=this.buf.get(r+'v'+x);if(b)return {m:kc,b,g:want/this.lv(r,x)}}return null},
  /* everything a recording needs, decoded before an offline render so exports always use the exact layers */
  async ensure(list){const need=new Set();list.forEach(([m,v])=>{const [r,L]=this.want(m,v);need.add(r+'|'+L)});for(const x of need){const [r,L]=x.split('|');if(!HQ.ready){try{await this.layer(+L)}catch(e){continue}}await this.dec(r,+L)}},
  xget(k){if(this.xbuf.has(k))return this.xbuf.get(k);this.decX(k);return null},
  rel(m){return this.xget('rel'+(m-20))},
  pedalBuf(on){return this.xget((on?'pedalD':'pedalU')+(HQ.ready&&Math.random()<.5?2:1))},
  /* string resonance heard when a damper falls (Salamander release resonances, ≥45 velocity uses the long set) */
  harm(m,vel){if(!HQ.ready||m>88)return null;const [r,kc]=this.reg(Math.min(m,87));const b=this.xget('harm'+(vel>=45?'L':'S')+r);return b?{b,m:kc}:null},
  async decX(k){if(this.pend.has(k))return;const g=this.gen;this.pend.add(k);try{const ab=await this.raw(k);if(ab&&g===this.gen){const b=await this.ctx().decodeAudioData(ab);if(g===this.gen)this.xbuf.set(k,b)}}catch(e){}finally{this.pend.delete(k)}},
  reset(){this.gen++;this.buf.clear();this.used.clear();this.xbuf.clear();this.pend.clear();this.bytes=0;this.any=false;this.started=false;this.start()},
  async start(){if(this.started)return;if(this.extLive())return;this.started=true;const g=this.gen;try{await HQ.check()}catch(e){}
    const xs=()=>{for(let i=1;i<=88;i+=1)this.decX('rel'+i);['pedalD1','pedalU1','pedalD2','pedalU2'].forEach(k=>this.decX(k));if(HQ.ready)this.REG.slice(0,23).forEach(([r])=>{this.decX('harmL'+r);this.decX('harmS'+r)})};
    try{loadScript('sgx.js').then(xs).catch(()=>{if(HQ.ready)xs()});
      for(const v of this.ORDER.filter(v=>this.CORE.includes(v))){if(g!==this.gen)return;if(!HQ.ready)await this.layer(v);if(this.bytes<this.budget()*.8){for(const [r] of this.REG){if(g!==this.gen)return;await this.dec(r,v)}document.dispatchEvent(new Event('grand'))}await new Promise(r=>setTimeout(r,40))}}catch(e){console.warn('SG',e)}}};
if(!new URLSearchParams(location.search).has('view')){setTimeout(()=>SG.start(),1500);setInterval(()=>SG.sweep(),60e3)}
/* more real instruments from free sample libraries (Rhodes: jlearman CC BY-NC, the rest VCSL CC0) */
const SMP={KIND:{upright:{g:2.3,vt:.45,rel:.32,lp:16000},rhodes:{g:.55,vt:.7,rel:.35,lp:12000},harpsi:{g:5.5,vt:.15,rel:.22,lp:18000},porgan:{g:1.45,vt:.1,rel:.25,atk:.03,lp:12000},harp:{g:9,vt:.5,rel:1.6,lp:16000},vibes:{g:3.6,vt:.5,rel:1.4,lp:14000}},
  I:{},P:{},dc:null,ctx(){return this.dc||(this.dc=new OfflineAudioContext(1,1,48000))},
  load(k){if(this.P[k])return this.P[k];return this.P[k]=loadScript('smp_'+k+'.js').then(async()=>{const I=window.SMPI[k];this.I[k]=I;const rs=I.r.slice().sort((a,b)=>Math.abs(a.kc-60)-Math.abs(b.kc-60));for(const r of rs){await this.dec(r)}}).catch(e=>{this.P[k]=null})},
  async dec(r){if(r.buf||r.p)return;r.p=1;try{r.buf=await this.ctx().decodeAudioData(SG.b2a(r.b))}catch(e){}r.p=0},
  get(k,m,v){const I=this.I[k];if(!I){this.load(k);return null}const vel=Math.max(1,Math.min(127,Math.round(v*127)));let best=null,bs=1e9;
    for(const r of I.r){if(!r.buf)continue;const sc=(m>=r.lo&&m<=r.hi?0:Math.min(Math.abs(m-r.lo),Math.abs(m-r.hi))*10)+(vel>=r.lv&&vel<=r.hv?0:Math.min(Math.abs(vel-r.lv),Math.abs(vel-r.hv))*.2);if(sc<bs){bs=sc;best=r}}
    return best?{b:best.buf,kc:best.kc}:null}};
window.__dbg={SG,HQ,get Engine(){return Engine},get SMP(){return SMP},get EXT(){return EXT},get ENG(){return ENG},get MIDI(){return MIDI}};
function eng(){if(!AC){const AX=window.AudioContext||window.webkitAudioContext;try{AC=new AX({latencyHint:'interactive',sampleRate:48000})}catch(e){AC=new AX({latencyHint:'interactive'})}ENG=new Engine(AC,settingsSound);if(settingsSound.rack.length)ENG.setRack(settingsSound.rack)}if(AC.state==='suspended')AC.resume();return ENG}
const tone=(m,when=0,dur=1.4,vel=.75)=>{const e=eng(),t=e.now()+when;e.noteOn(m,vel,t);setTimeout(()=>{const a=e.voices.get(m);if(a&&a[0].t===t)e.noteOff(m)},(when+dur)*1000)};
const chordPlay=(ns,arp,gap=.3)=>ns.forEach((m,i)=>tone(m,arp?i*gap:i*.012,arp?1.3:2.2));
/* click for metronome */
function click(t,acc){const e=eng(),c=AC,o=c.createOscillator(),g=c.createGain();o.frequency.value=acc?1760:1100;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(acc?.5:.32,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.06);o.connect(g);g.connect(e.out);o.start(t);o.stop(t+.08)}

/* ---------- input bus (MIDI, computer keys, screen) ---------- */
const BUS={fns:[],held:new Map(),uheld:new Set(),pedal:false,on(f){this.fns.push(f)},
  emit(type,a,b,src,at){if(type==='on'){this.held.set(a,b)}else if(type==='off'){this.held.delete(a)}else if(type==='pedal'){this.pedal=a}
    /* keys your own hands are holding (keyboard, mouse, MIDI), apart from what the song plays */
    if(src!=='play'&&src!=='silent'&&src!=='remote'){if(type==='on')this.uheld.add(a);else if(type==='off')this.uheld.delete(a)}
    this.fns.forEach(f=>{try{f(type,a,b,src,at)}catch(e){console.error(e)}})}};
/* steady map between the page clock and the audio clock: ctx.currentTime moves in steps of one audio buffer (about 10 ms on Windows), so it can't be used as 'now' for precise scheduling */
const CLK={s:[],o:0,tick(ctx){const p=performance.now()/1000,d=ctx.currentTime-p,s=this.s;while(s.length&&p-s[0][0]>.3)s.shift();if(!s.length||p-s[s.length-1][0]>.002)s.push([p,d]);else if(d>s[s.length-1][1])s[s.length-1][1]=d;let m=-1e9;for(const x of s)if(x[1]>m)m=x[1];this.o=m;return m},
  toCtx(ctx,p){return p+this.tick(ctx)},toPerf(ctx,t){return (t-this.tick(ctx))*1000}};
/* sound follows bus for live sources */
BUS.on((type,a,b,src,at)=>{if(src==='silent')return;if(src==='play'&&window.__mute)return;if(src==='midi'&&EXT.on&&EXT.out())return;
  /* a key you are holding belongs to you: the song never re-strikes it or lets it go under your finger (that choked held notes on Noire) */
  if(src==='play'&&(type==='on'||type==='off')&&EXT.on&&EXT.userHeld.has(a)&&EXT.out()){if(window.NOIRE)NOIRE.count('kept');return}
  /* the same with the app's own sound: a song note on a key you are holding used to re-strike it or cut your note short (a quick touch that vanishes) */
  if(src==='play'&&(type==='on'||type==='off')&&BUS.uheld.has(a))return;
  /* the pedal is yours while you play: a song playing along would otherwise hold Noire's pedal down after you lift your foot */
  /* …but the song still keeps its own notes ringing: while its pedal is down (and not sent), its releases wait for its pedal to come up,
     so a recorded pianist's short key presses under the pedal don't come out as quick touches that vanish */
  if(src==='play'&&EXT.on&&EXT.out()){const H=EXT.songHold||(EXT.songHold=new Map()),own=EXT.pedSeen&&performance.now()-(EXT.userPedT||0)<10000;
    /* your foot stopped for 10 s: the pedal goes back to the song (its current state is sent, what it was holding rings on that pedal) */
    if(!own&&EXT.ownWas){EXT.ownWas=false;if(EXT.songPed&&ENG){const t0=at!=null?CLK.toCtx(ENG.ctx,at):undefined;ENG.pedal(true,t0);EXT.songPedSent=true}songHoldFlush(at)}
    if(own)EXT.ownWas=true;
    if(type==='pedal'){EXT.songPed=!!a;if(!a)songHoldFlush(at);
      if(own){/* the pedal is yours: the song's pedal isn't sent… unless the song had pressed Noire's pedal before you started and you aren't
               holding yours now: then it is lifted, or Noire's pedal stayed down and everything rang on (stuck notes) */
        if(!a&&EXT.songPedSent&&!(EXT.userPed>=64)){EXT.songPedSent=false;if(ENG)ENG.pedal(false,at!=null?CLK.toCtx(ENG.ctx,at):undefined,null)}
        EXT.pedSkip=true;if(window.NOIRE)NOIRE.count('kept');return}
      EXT.pedSkip=false;EXT.songPedSent=!!a}
    else if(type==='on')H.delete(a);
    /* while the song's pedal is down and yours rules, the song's releases wait for its pedal to come up, so its notes keep ringing as
       recorded instead of being cut short by your foot (the quick touches that vanish) */
    else if(type==='off'&&EXT.songPed&&own){H.set(a,1);return}}
  else if(src==='play'&&type==='pedal')EXT.pedSkip=false;
  const sound=settingsSound.on||src==='key'||src==='mouse'||src==='play';const tt=e=>at!=null&&e?CLK.toCtx(e.ctx,at):undefined;if(type==='on'&&sound){const e=eng();e.noteOn(a,b,tt(e))}else if(type==='off'&&ENG)ENG.noteOff(a,tt(ENG));else if(type==='pedal'&&ENG)ENG.pedal(a,tt(ENG),b>0?b:null)});
function songHoldFlush(at){const H=EXT.songHold;if(!H||!H.size)return;if(ENG){const t0=at!=null?CLK.toCtx(ENG.ctx,at):undefined;H.forEach((v,m)=>{if(!EXT.userHeld.has(m))ENG.noteOff(m,t0)})}H.clear()}
const MIDI={access:null,inputs:[],outputs:[],sel:'all',outSel:store.get('midiOut',''),thru:store.get('midiThru',true),state:'idle',err:'',listeners:[],
  /* one connection only: two at once (the start-up auto-connect racing the Noire auto-connect, or a click on the MIDI button) left two
     listeners on the same keyboard, so every note, release and pedal went to Noire twice and the sound piled up */
  async connect(){if(!navigator.requestMIDIAccess){this.state='unsupported';this.upd();return false}
    if(this.access){this.scan();return true}if(this._busyP)return this._busyP;
    /* Windows sometimes never answers (a driver stuck because another program holds the piano): say so after 6 s instead of hanging */
    const slow=setTimeout(()=>{if(this.access)return;this.stuck=true;const d=$('#midiDot');if(d){d.classList.add('busy');$('span',d).textContent='الميدي ما رد';d.title='ويندوز ما رد على الميدي. غالبًا برنامج ثاني ماسك البيانو (Kontakt أو كروم أو نسخة ثانية من البرنامج): سكّره، وافصل سلك البيانو ورجّعه، وبعدين اضغط هنا'}
      try{toast('ويندوز ما رد على الميدي. غالبًا برنامج ثاني ماسك البيانو (Kontakt أو كروم أو نسخة ثانية من البرنامج): سكّره، وافصل سلك البيانو ورجّعه، وأعد فتح البرنامج',9000)}catch(e){}},6000);
    this._busyP=(async()=>{try{const acc=await navigator.requestMIDIAccess({sysex:false});clearTimeout(slow);this.stuck=false;if(this.access&&this.access!==acc){this.scan();return true}
        this.access=acc;this.state='ok';acc.onstatechange=()=>this.scan();this.scan();return true}
      catch(e){clearTimeout(slow);this.state='denied';this.err=String(e&&e.message||e);this.upd();return false}finally{this._busyP=null}})();
    return this._busyP},
  scan(){this.inputs=[...this.access.inputs.values()];this.outputs=[...this.access.outputs.values()];this.busy=this.busy||new Set();this.inputs.forEach(i=>{i.onmidimessage=ev=>this.msg(ev,i);if(i.open)i.open().then(()=>{this.busy.delete(i.id);this.upd()}).catch(()=>{this.busy.add(i.id);this.upd()})});this.upd()},
  out(){return this.outSel&&this.access?this.access.outputs.get(this.outSel):null},
  send(bytes,ts){const o=this.out();if(o){try{o.send(bytes,ts)}catch(e){}}},
  panic(){const o=this.out();if(!o)return;try{o.send([0xb0,64,0]);o.send([0xb0,123,0]);for(let m=21;m<=108;m++)o.send([0x80,m,0])}catch(e){}},
  /* never listen to a port we send to: loopMIDI hands our own notes straight back and they would loop forever */
  isLoop(inp){const n=inp&&inp.name;if(!n)return false;const outs=[];if(typeof EXT!=='undefined'&&EXT.on){const o=EXT.out();outs.push(o?o.name:'');if(EXT.port){const p=this.outputs.find(x=>x.id===EXT.port);if(p)outs.push(p.name)}}const so=this.out();if(so&&/loopmidi|loopbe|virtual/i.test(so.name))outs.push(so.name);return outs.some(x=>x&&x===n)||(typeof EXT!=='undefined'&&EXT.on&&/loopmidi|loopbe|virtual/i.test(n))},
  /* the same bytes from a second copy of the same port within a couple of ms are one message, not two (some systems list a keyboard twice) */
  dup(ev,inp){const d=ev.data,k=d[0]+','+d[1]+','+d[2],ts=ev.timeStamp||performance.now(),R=this._recent||(this._recent=[]);while(R.length&&(ts-R[0].ts>6||R.length>48))R.shift();const twin=R.some(r=>r.k===k&&r.inp!==inp&&Math.abs(ts-r.ts)<2.5);if(!twin)R.push({k,ts,inp});return twin},
  msg(ev,inp){if(this.isLoop(inp))return;if(this.dup(ev,inp)){if(window.NOIRE)NOIRE.count('twin');return}this.lastMsg=performance.now();const dd=document.getElementById('midiDot');if(dd&&(ev.data[0]&0xf0)===0x90){dd.classList.add('hit');clearTimeout(this._ht);this._ht=setTimeout(()=>dd.classList.remove('hit'),120)}if(this.sel!=='all'&&inp.id!==this.sel)return;const[s,d1,d2]=ev.data,cmd=s&0xf0;if(EXT.on&&EXT.out()&&s<0xf0)EXT.fwd(ev);
    if(cmd===0x90&&d2>0)BUS.emit('on',d1,d2/127,'midi');else if(cmd===0x80||(cmd===0x90&&d2===0))BUS.emit('off',d1,0,'midi');
    else if(cmd===0xb0&&d1===64){const was=MIDI.lastPed??0;if(d2>=12||was>=12||(d2===0&&was!==0)){MIDI.lastPed=d2;BUS.emit('pedal',d2>=64,d2/127,'midi')}}else if(cmd===0xb0&&(d1===123||d1===120)){[...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'midi'))}},
  upd(){const d=$('#midiDot');if(d){const real=this.inputs.filter(i=>!this.isLoop(i)),n=real.length,busy=this.busy&&this.inputs.length&&this.inputs.every(i=>this.busy.has(i.id));d.classList.toggle('on',n>0&&!busy);d.classList.toggle('busy',!!busy);$('span',d).textContent=busy?'الميدي مستخدم في برنامج ثاني':n?(n===1?real[0].name:n+' أجهزة ميدي'):'وصّل الميدي';d.title=busy?'سكّر البرنامج الثاني اللي ماسك البيانو (مثل النسخة القديمة أو برنامج الصوت)، وبعدين اضغط هنا':'توصيل الميدي'}this.listeners.forEach(f=>f())}};
BUS.on((type,a,b,src,at)=>{if(src==='silent'||!MIDI.outSel)return;const ts=at!=null?at*1000:undefined;if(src==='play'&&window.__mute)return;if(EXT.on&&EXT.port===MIDI.outSel)return;if(src==='midi'&&!MIDI.thru)return;
  if(type==='on')MIDI.send([0x90,a,Math.max(1,Math.round(b*127))],ts);else if(type==='off')MIDI.send([0x80,a,0],ts);else if(type==='pedal')MIDI.send([0xb0,64,a?127:0],ts)});
/* external sound: Noire (or any Kontakt / VST library) through a virtual MIDI cable; every note the app makes goes there with sample-accurate timestamps */
const EXT={on:store.get('extOn',false),port:store.get('extPort',''),pname:store.get('extName',''),
  out(){if(!MIDI.access)return null;let o=this.port?MIDI.access.outputs.get(this.port):null;if(!o&&this.pname){o=[...MIDI.access.outputs.values()].find(x=>x.name===this.pname)||null;if(o){this.port=o.id;store.set('extPort',o.id)}}return o||null},
  live(e){return this.on&&!!ENG&&e===ENG&&!!this.out()},
  send(b,e,t){const o=this.out();if(!o)return;if(window.NOIRE)NOIRE.sent(b,'app');try{const ts=e&&t!=null?CLK.toPerf(e.ctx,t):undefined;o.send(b,ts!=null&&ts>performance.now()+.5?ts:undefined)}catch(x){}},
  /* panic also lifts the soft and sostenuto pedals: a soft pedal left down from a recording kept Noire muffled until the next restart */
  panic(){const o=this.out();if(!o)return;try{o.send([0xb0,64,0]);o.send([0xb0,66,0]);o.send([0xb0,67,0]);o.send([0xb0,123,0]);o.send([0xb0,120,0])}catch(e){}try{if(ENG)ENG.softPed=false}catch(e){}},
  /* the keyboard's own bytes go straight through: exact velocity, continuous (half) pedal, soft and sostenuto pedals, timing untouched */
  raw(d){const o=this.out();if(o)try{o.send(d)}catch(e){}},
  /* how your own playing reaches Noire.
     'thru'  : this app passes every byte on. The browser hands MIDI to us on the page's main thread, so a busy frame can hold a note back
               for a few ms; each message is re-sent at (its real arrival time + a small steady lead) so chords stay tight and rhythm stays even.
     'direct': the keyboard is wired to Kontakt itself and the app only listens (cleanest; nothing is ever sent twice). */
  mode:store.get('extMode','thru'),userHeld:new Set(),userPed:0,pedSeen:false,lagS:[],leadMs:2,
  fwd(ev){const d=ev.data,s=d[0],cmd=s&0xf0;
    if(cmd===0x90&&d[2]>0)this.userHeld.add(d[1]);else if(cmd===0x80||(cmd===0x90&&d[2]===0))this.userHeld.delete(d[1]);else if(cmd===0xb0&&d[1]===64){
      /* a resting foot on a continuous pedal sends tiny values (1–11) on and off: that isn't you using the pedal. Only a real press
         (or letting one go) makes the pedal yours, and the tiny ones aren't passed on to Noire, where they lifted the song's pedal */
      const was=this.userPed,v=d[2];this.userPed=v;const real=v>=12||was>=12;
      if(real||(v===0&&(this.pedFwd||0)!==0)){this.pedSeen=true;this.userPedT=performance.now();this.songPedSent=false;if(real)this.userT=performance.now()}
      if(!real&&!(v===0&&(this.pedFwd||0)!==0))return;this.pedFwd=v}
    if(cmd===0x90||cmd===0x80)this.userT=performance.now();
    if(this.mode==='direct')return;const o=this.out();if(!o)return;const now=performance.now(),ts=ev.timeStamp;
    const ok=ts>0&&ts<=now+2,lag=ok?now-ts:0;if(ok){const L=this.lagS;L.push(lag);if(L.length>240)L.shift();if((this._n=(this._n||0)+1)%24===0){const q=[...L].sort((a,b)=>a-b),p90=q[Math.floor(q.length*.9)]||0;this.leadMs=Math.max(1,Math.min(25,this.leadMs*.7+(p90+1)*.3))}}
    /* every message is sent with a time just after the one before it, never "right now": Windows sends a message without a time ahead of
       ones still waiting for their time, so the last pedal value (0, pedal up) could land before 40 or 90 and the pedal stayed down in Noire */
    const at=Math.max(ok?ts+this.leadMs:now,now+.8,(this.lastAt||0)+.01);this.lastAt=at;
    if(window.NOIRE)NOIRE.sent(d,'you',lag);try{o.send(d,at)}catch(e){try{o.send(d)}catch(x){}}},
  pick(){const ins=new Set(MIDI.inputs.map(i=>i.name)),outs=MIDI.outputs.filter(o=>!/wavetable|microsoft gs/i.test(o.name));
    return outs.find(o=>/loopmidi|loopbe|virtual|kontakt|noire/i.test(o.name))||null},
  set(on,port){if(this.on&&!on)this.panic();if(on&&MIDI.outSel){MIDI.panic();MIDI.outSel='';store.set('midiOut','');const so=document.getElementById('stOut');if(so)so.value=''}try{[...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'silent'))}catch(e){}this.on=on;if(port!==undefined){this.port=port;const o=MIDI.access&&MIDI.access.outputs.get(port);this.pname=o?o.name:'';store.set('extName',this.pname)}store.set('extOn',this.on);store.set('extPort',this.port);if(this.on&&MIDI.outSel===this.port){}this.listeners.forEach(f=>f())},
  listeners:[]};
/* computer keyboard → notes (layout independent via e.code) */
const KEYMAP={KeyA:0,KeyW:1,KeyS:2,KeyE:3,KeyD:4,KeyF:5,KeyT:6,KeyG:7,KeyY:8,KeyH:9,KeyU:10,KeyJ:11,KeyK:12,KeyO:13,KeyL:14,KeyP:15,Semicolon:16,Quote:17};
let kbOct=store.get('kbOct',4);
const keyDown=new Map();
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='KeyZ'){kbOct=Math.max(1,kbOct-1);store.set('kbOct',kbOct);toast('أوكتاف الكيبورد: '+kbOct);return}
  if(e.code==='KeyX'){kbOct=Math.min(7,kbOct+1);store.set('kbOct',kbOct);toast('أوكتاف الكيبورد: '+kbOct);return}
  if(e.code==='Space'&&$('#studio.show')){e.preventDefault();if(!e.repeat)BUS.emit('pedal',true,0,'key');return}
  if(!(e.code in KEYMAP)||e.repeat)return;const m=(kbOct+1)*12+KEYMAP[e.code];keyDown.set(e.code,m);BUS.emit('on',m,.78,'key')});
addEventListener('keyup',e=>{if(e.code==='Space'&&BUS.pedal){BUS.emit('pedal',false,0,'key');return}const m=keyDown.get(e.code);if(m!=null){keyDown.delete(e.code);BUS.emit('off',m,0,'key')}});
addEventListener('blur',()=>{keyDown.forEach(m=>BUS.emit('off',m,0,'key'));keyDown.clear()});

let toastT;function toast(s){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.style.cssText='position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#111114;color:#fff;padding:10px 18px;border-radius:999px;z-index:50;font-size:15px;max-width:90vw;text-align:center';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=s;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',2600)}

/* ---------- SVG keyboard component ---------- */
const kbs={};
function makeKb(id,start,whites){const el=document.getElementById(id);if(!el)return;const W=40,H=170,BW=24,BH=104;let w=0,ws='',bs='',m=start;
  while(w<whites){const pc=m%12;if(BL.includes(pc)){bs+=`<g class="k b" data-m="${m}"><rect x="${w*W-BW/2}" y="0" width="${BW}" height="${BH}" rx="3"/><text class="fg" x="${w*W}" y="${BH-12}" text-anchor="middle"></text></g>`}
  else{ws+=`<g class="k w" data-m="${m}"><rect x="${w*W}" y="0" width="${W}" height="${H}" rx="4"/><text class="fg" x="${w*W+W/2}" y="${H-44}" text-anchor="middle"></text><text x="${w*W+W/2}" y="${H-14}" text-anchor="middle">${N[pc]}${pc===0?Math.floor(m/12)-1:''}</text></g>`;w++}m++}
  el.innerHTML=`<svg viewBox="-1 -1 ${whites*W+2} ${H+2}" role="img" aria-label="لوحة مفاتيح بيانو">${ws}${bs}</svg>`;
  const ptr=new Map();
  el.addEventListener('pointerdown',e=>{const g=e.target.closest('[data-m]');if(!g)return;e.preventDefault();const mm=+g.dataset.m;ptr.set(e.pointerId,mm);BUS.emit('on',mm,.78,'mouse');el.dispatchEvent(new CustomEvent('key',{detail:mm}))});
  const up=e=>{const mm=ptr.get(e.pointerId);if(mm!=null){ptr.delete(e.pointerId);BUS.emit('off',mm,0,'mouse')}};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('pointerleave',up);
  kbs[id]={el,lo:start,hi:m-1};return el}
const mark=(id,ns,cls='on')=>{const k=kbs[id];if(!k)return;$$('[data-m]',k.el).forEach(g=>{g.classList.remove('on','mi','tg');if(ns.includes(+g.dataset.m))g.classList.add(cls)})};
const fingers=(id,map)=>{const k=kbs[id];if(!k)return;$$('[data-m]',k.el).forEach(g=>{$('.fg',g).textContent=map&&map[g.dataset.m]!=null?map[g.dataset.m]:''})};
const flash=(id,m,cls='hit',ms=0)=>{const k=kbs[id];if(!k)return;const g=$(`[data-m="${m}"]`,k.el);if(!g)return;g.classList.add(cls);if(ms)setTimeout(()=>g.classList.remove(cls),ms)};
/* every visible keyboard lights up with any input */
BUS.on((type,a)=>{if(type!=='on'&&type!=='off')return;Object.values(kbs).forEach(k=>{if(a<k.lo||a>k.hi||!k.el.offsetParent)return;const g=$(`[data-m="${a}"]`,k.el);if(g)g.classList.toggle('hit',type==='on')})});

/* ---------- chords ---------- */
const MINQ=['min','m7','m6','m7b5','dim','dim7'];const isMinQ=q=>MINQ.includes(q);
const CHORDS=[['maj',[0,4,7],'','ميجر'],['min',[0,3,7],'m','ماينور'],['7',[0,4,7,10],'7','سابع (دومينانت)'],['maj7',[0,4,7,11],'maj7','ميجر سابع'],['m7',[0,3,7,10],'m7','ماينور سابع'],['sus2',[0,2,7],'sus2','معلّق 2'],['sus4',[0,5,7],'sus4','معلّق 4'],['dim',[0,3,6],'dim','مُنقَص'],['aug',[0,4,8],'aug','زائد'],['6',[0,4,7,9],'6','ميجر 6'],['m6',[0,3,7,9],'m6','ماينور 6'],['dim7',[0,3,6,9],'dim7','مُنقَص سابع'],['m7b5',[0,3,6,10],'m7b5','نصف مُنقَص'],['add9',[0,2,4,7],'add9','ميجر مع 9'],['5',[0,7],'5','باور كورد']];
function chordName(notes){const ns=[...new Set(notes)].sort((a,b)=>a-b);if(!ns.length)return '';if(ns.length===1)return nn(ns[0]);
  const pcs=[...new Set(ns.map(m=>m%12))];const bass=ns[0]%12;
  if(pcs.length===1)return N[bass]+' (أوكتاف)';
  for(const r of [bass,...pcs.filter(p=>p!==bass)]){const set=pcs.map(p=>(p-r+12)%12).sort((a,b)=>a-b).join(',');const c=CHORDS.find(c=>c[1].join(',')===set);
    if(c){const rn=rootName(r,isMinQ(c[0])),name=rn+c[2];return r===bass?name:name+'/'+spellIv(rn,bass-r,c[0])}}
  if(pcs.length===2){const iv=(pcs[1]-pcs[0]+12)%12;const I=['','نصف تون','تون','ثالثة صغيرة','ثالثة كبيرة','رابعة','تريتون','خامسة','سادسة صغيرة','سادسة كبيرة','سابعة صغيرة','سابعة كبيرة'];return I[Math.min(iv,12-iv)===iv?iv:iv]}
  return ''}

/* ---------- downloads ---------- */
let DL=null;(async()=>{try{if(window.claude&&claude.use)DL=await claude.use('downloads')}catch(e){DL=null}})();
async function saveFile(filename,data,type){const blob=data instanceof Blob?data:new Blob([data],{type:type||'application/octet-stream'});
  if(DL){try{await DL.save({filename,data:blob});toast('تم الحفظ: '+filename);return true}catch(e){toast('ما تم الحفظ');return false}}
  try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return true}catch(e){toast('المتصفح منع التحميل هنا');return false}}
async function downloadOffline(){toast('أجهّز النسخة…');let html='';const get=async n=>{try{const r=await fetch(n,{cache:'no-store'});return r.ok?await r.text():''}catch(e){return ''}};
  html=await get('index.html');if(!/^\s*<!DOCTYPE/i.test(html))html='<!DOCTYPE html>\n'+document.documentElement.outerHTML;
  for(const lib of ['piano.js','bp.js','peer.js']){if(html.includes(`data-lib="${lib}"`))continue;let code=document.querySelector(`script[data-lib="${lib}"]`)?.textContent||await get(lib);
    if(code){code=code.replace(/<\/script/gi,'<\\/script');html=html.replace(/<\/body>\s*<\/html>\s*$/i,`<script type="text/plain" data-lib="${lib}">${code}<\/script>\n</body>\n</html>\n`)}}
  return saveFile('piano-studio.html',html,'text/html')}
/* ---------- router ---------- */
const PAGES=['home','path','basics','lessons','pieces','studio','edit','mysong','coach','train','find','todo','account','play','listen'];
function route(){const h=(location.hash||'#home').slice(1);let pg=PAGES.includes(h)?h:null,el=null;
  if(!pg){el=document.getElementById(h);const p=el&&el.closest('.page');pg=p?p.id:'home'}
  $$('.page').forEach(p=>p.classList.toggle('show',p.id===pg));$$('.top a[href^="#"]').forEach(a=>a.classList.toggle('cur',a.getAttribute('href')==='#'+pg));
  if(el&&!PAGES.includes(h))requestAnimationFrame(()=>el.scrollIntoView());else scrollTo(0,0);
  document.dispatchEvent(new CustomEvent('page',{detail:pg}))}
addEventListener('hashchange',route);

/* drawn transport icons: playback glyphs in buttons become SVG, including when scripts swap them later */
{const G={'▶':'<path d="M7 5v14l12-7z" class="f"/>','⏸':'<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" class="f"/>','■':'<rect x="6" y="6" width="12" height="12" rx="1.5" class="f"/>','●':'<circle cx="12" cy="12" r="6.5" class="f"/>','✕':'<path d="M6 6l12 12M18 6 6 18"/>','✓':'<path d="M5 12.5l4.5 4.5L19 7"/>'};
 const RX=/^\s*([▶⏸■●✕✓])️?\s*/;
 const fix=b=>{if(!b||b.tagName!=='BUTTON'||b.querySelector(':scope>svg.ic'))return;const t=b.textContent,m=t.match(RX);if(!m)return;const rest=t.slice(m[0].length);
   b.innerHTML=`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${G[m[1]].replace(/class="f"/g,'fill="currentColor" stroke="none"')}</svg>`+(rest?`<span>${rest.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</span>`:'');
   if(!rest&&(b.dataset.icl||!b.getAttribute('aria-label'))){b.dataset.icl=1;b.setAttribute('aria-label',{'▶':'تشغيل','⏸':'إيقاف مؤقت','■':'إيقاف','●':'تسجيل','✕':'إغلاق','✓':'تم'}[m[1]])}};
 const scan=r=>{if(r.nodeType!==1)r=r.parentElement;if(!r)return;const b=r.closest('button');if(b)fix(b);r.querySelectorAll&&r.querySelectorAll('button').forEach(fix)};
 scan(document.body);new MutationObserver(ms=>{for(const m of ms){scan(m.target)}}).observe(document.body,{subtree:true,childList:true,characterData:true});}

/* look picker */
{const LOOKS=['lacquer','velvet','paper','night','desert','emerald','sakura','oled'],TC={lacquer:'#0d0c0b',velvet:'#1f0b10',paper:'#efe8da',night:'#0c1116',desert:'#0d0b1a',emerald:'#08140f',sakura:'#f6e9ee',oled:'#000000'};
 const setLook=(k,save)=>{if(!LOOKS.includes(k))k='lacquer';document.documentElement.dataset.look=k;try{if(save){localStorage.setItem('pianoLook',k);kvMirror()}}catch(e){}
   const sl=document.getElementById('lookSel');if(sl)sl.value=k;document.querySelectorAll('#looks [data-look]').forEach(b=>b.classList.toggle('sel',b.dataset.look===k));
   const m=document.querySelector('meta[name=theme-color]');if(m)m.content=TC[k];document.dispatchEvent(new Event('look'))};
 let cur='lacquer';try{cur=localStorage.getItem('pianoLook')||'lacquer'}catch(e){}setLook(cur);
 document.getElementById('lookSel').onchange=e=>setLook(e.target.value,1);
 document.getElementById('looks').addEventListener('click',e=>{const b=e.target.closest('[data-look]');if(!b)return;if(document.startViewTransition)document.startViewTransition(()=>setLook(b.dataset.look,1));else setLook(b.dataset.look,1)});}
