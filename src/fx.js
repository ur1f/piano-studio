/* ================= FX RACK ================= */
const WORKLET_SRC=`
class Gate extends AudioWorkletProcessor{static get parameterDescriptors(){return[{name:'thr',defaultValue:-45},{name:'range',defaultValue:-60},{name:'att',defaultValue:.005},{name:'rel',defaultValue:.12}]}
 constructor(){super();this.env=0;this.g=1}
 process(i,o,p){const inp=i[0],out=o[0];if(!inp||!inp.length)return true;const n=inp[0].length,thr=Math.pow(10,p.thr[0]/20),fl=Math.pow(10,p.range[0]/20),a=Math.exp(-1/(sampleRate*Math.max(.0005,p.att[0]))),r=Math.exp(-1/(sampleRate*Math.max(.005,p.rel[0])));
  for(let s=0;s<n;s++){let pk=0;for(let c=0;c<inp.length;c++)pk=Math.max(pk,Math.abs(inp[c][s]));this.env=pk>this.env?pk:this.env*.9995+pk*.0005;const tgt=this.env>thr?1:fl;this.g=tgt>this.g?tgt+(this.g-tgt)*a:tgt+(this.g-tgt)*r;for(let c=0;c<out.length;c++)out[c][s]=(inp[c]||inp[0])[s]*this.g}return true}}
class Crush extends AudioWorkletProcessor{static get parameterDescriptors(){return[{name:'bits',defaultValue:8},{name:'down',defaultValue:4}]}
 constructor(){super();this.h=[0,0];this.c=0}
 process(i,o,p){const inp=i[0],out=o[0];if(!inp||!inp.length)return true;const q=Math.pow(2,Math.round(p.bits[0])-1),d=Math.max(1,Math.round(p.down[0]));
  for(let s=0;s<inp[0].length;s++){if(this.c++%d===0)for(let c=0;c<inp.length;c++)this.h[c]=Math.round(inp[c][s]*q)/q;for(let c=0;c<out.length;c++)out[c][s]=this.h[Math.min(c,inp.length-1)]}return true}}
class Pitch extends AudioWorkletProcessor{static get parameterDescriptors(){return[{name:'semi',defaultValue:0}]}
 constructor(){super();this.N=4096;this.buf=[new Float32Array(this.N),new Float32Array(this.N)];this.w=0;this.ph=0;this.win=2048}
 process(i,o,p){const inp=i[0],out=o[0];if(!inp||!inp.length)return true;const ratio=Math.pow(2,p.semi[0]/12),N=this.N,W=this.win;
  for(let s=0;s<inp[0].length;s++){for(let c=0;c<2;c++)this.buf[c][this.w]=(inp[c]||inp[0])[s];this.ph=(this.ph+(1-ratio)+W)%W;
   for(let c=0;c<out.length;c++){let v=0;for(let k=0;k<2;k++){const d=(this.ph+k*W/2)%W,pos=(this.w-d-1+N)%N,i0=Math.floor(pos),fr=pos-i0,b=this.buf[Math.min(c,1)],x=b[i0]+(b[(i0+1)%N]-b[i0])*fr;v+=x*Math.sin(Math.PI*d/W)}out[c][s]=v}
   this.w=(this.w+1)%N}return true}}
registerProcessor('fx-gate',Gate);registerProcessor('fx-crush',Crush);registerProcessor('fx-pitch',Pitch);`;
const WL=new WeakMap();let WL_URL=null;
function ensureWorklet(ctx){if(!ctx.audioWorklet)return Promise.resolve(false);if(WL.has(ctx))return WL.get(ctx);if(!WL_URL)WL_URL=URL.createObjectURL(new Blob([WORKLET_SRC],{type:'application/javascript'}));
  const p=ctx.audioWorklet.addModule(WL_URL).then(()=>true).catch(e=>{console.warn('worklet',e);return false});WL.set(ctx,p);return p}
const dB=v=>Math.pow(10,v/20);
function satCurve(drive,mode){const n=2048,c=new Float32Array(n),k=1+drive*.6;for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=mode==='hard'?Math.max(-1,Math.min(1,x*k)):mode==='tape'?Math.tanh(x*k)/Math.tanh(k)*(1+.08*Math.sin(x*3)):Math.tanh(x*k)/Math.tanh(k)}return c}
function lfo(ctx,rate,depth,param,type='sine'){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=rate;g.gain.value=depth;o.connect(g);g.connect(param);o.start();return {o,g}}
function wetDry(ctx){const input=ctx.createGain(),output=ctx.createGain(),dry=ctx.createGain(),wet=ctx.createGain();input.connect(dry);dry.connect(output);wet.connect(output);return {input,output,dry,wet,mix(m){dry.gain.value=Math.cos(m*Math.PI/2);wet.gain.value=Math.sin(m*Math.PI/2)}}}
/* [key,label,min,max,step,default,unit] */
const FXDEF={
 eq:{n:'إيكولايزر 5 باندات',c:'#3fcf9f',p:[['g1','باص',-15,15,.5,0,'dB'],['f1','تردد الباص',30,400,1,90,'Hz'],['g2','وسط منخفض',-15,15,.5,0,'dB'],['f2','تردده',150,1500,1,400,'Hz'],['g3','وسط',-15,15,.5,0,'dB'],['f3','تردده',500,5000,1,1500,'Hz'],['g4','وسط عالي',-15,15,.5,0,'dB'],['f4','تردده',1500,10000,1,4000,'Hz'],['g5','حدة',-15,15,.5,0,'dB'],['f5','ترددها',3000,16000,1,9000,'Hz'],['q','عرض البانادات',.3,4,.1,1,'']],
  build(ctx,p){const t=['lowshelf','peaking','peaking','peaking','highshelf'],fs=t.map(type=>{const f=ctx.createBiquadFilter();f.type=type;return f});for(let i=0;i<4;i++)fs[i].connect(fs[i+1]);
   return {input:fs[0],output:fs[4],filters:fs,set(p){fs.forEach((f,i)=>{f.gain.value=p['g'+(i+1)];f.frequency.value=p['f'+(i+1)];f.Q.value=i&&i<4?p.q:.7})}}}},
 filter:{n:'فلتر',c:'#7aa2ff',p:[['type','النوع',0,3,1,0,'lp,hp,bp,notch'],['freq','التردد',30,18000,1,8000,'Hz'],['q','الرنين',.1,18,.1,.7,''],['rate','سرعة الحركة (Wah)',0,8,.05,0,'Hz'],['depth','مدى الحركة',0,1,.01,.5,'']],
  build(ctx){const f=ctx.createBiquadFilter(),L=lfo(ctx,0,0,f.frequency);return {input:f,output:f,filters:[f],set(p){f.type=['lowpass','highpass','bandpass','notch'][p.type|0];f.frequency.value=p.freq;f.Q.value=p.q;L.o.frequency.value=p.rate;L.g.gain.value=p.rate?p.freq*p.depth*.9:0}}}},
 comp:{n:'كومبرسور',c:'#f0a36b',p:[['thr','العتبة',-60,0,.5,-18,'dB'],['ratio','النسبة',1,20,.1,4,':1'],['att','الهجوم',0,200,1,10,'ms'],['rel','الرجوع',10,1000,5,150,'ms'],['knee','النعومة',0,40,1,6,'dB'],['makeup','رفع الصوت',0,24,.5,3,'dB']],
  build(ctx){const c=ctx.createDynamicsCompressor(),g=ctx.createGain();c.connect(g);return {input:c,output:g,comp:c,set(p){c.threshold.value=p.thr;c.ratio.value=p.ratio;c.attack.value=p.att/1000;c.release.value=p.rel/1000;c.knee.value=p.knee;g.gain.value=dB(p.makeup)}}}},
 limit:{n:'ليمتر',c:'#ff8a80',p:[['ceil','السقف',-12,0,.1,-1,'dB'],['gain','رفع الدخل',0,18,.5,0,'dB'],['rel','الرجوع',10,500,5,60,'ms']],
  build(ctx){const pre=ctx.createGain(),c=ctx.createDynamicsCompressor(),post=ctx.createGain();pre.connect(c);c.connect(post);c.knee.value=0;c.ratio.value=20;c.attack.value=.001;return {input:pre,output:post,comp:c,set(p){pre.gain.value=dB(p.gain);c.threshold.value=p.ceil-1;c.release.value=p.rel/1000;post.gain.value=1}}}},
 reverb:{n:'ريفيرب',c:'#a79cff',p:[['size','حجم المكان',.3,8,.1,2.4,'s'],['decay','التلاشي',1,8,.1,3,''],['pre','تأخير أولي',0,200,1,15,'ms'],['damp','دفء',1000,18000,100,9000,'Hz'],['mix','الكمية',0,1,.01,.25,'']],
  build(ctx,p){const w=wetDry(ctx),pd=ctx.createDelay(1),cv=ctx.createConvolver(),lp=ctx.createBiquadFilter();lp.type='lowpass';w.input.connect(pd);pd.connect(cv);cv.connect(lp);lp.connect(w.wet);let last='';
   return {input:w.input,output:w.output,set(p){const k=p.size+'|'+p.decay;if(k!==last){last=k;const r=ctx.sampleRate,len=Math.floor(r*p.size),b=ctx.createBuffer(2,len,r);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,p.decay)}cv.buffer=b}
    pd.delayTime.value=p.pre/1000;lp.frequency.value=p.damp;w.mix(p.mix)}}}},
 delay:{n:'ديلاي (صدى)',c:'#5dcaa5',p:[['time','الوقت',10,1500,1,350,'ms'],['fb','التكرار',0,.92,.01,.35,''],['damp','دفء',500,16000,100,6000,'Hz'],['ping','بنق بونق',0,1,1,1,'bool'],['mix','الكمية',0,1,.01,.25,'']],
  build(ctx){const w=wetDry(ctx),dl=ctx.createDelay(2),dr=ctx.createDelay(2),fl=ctx.createGain(),fr=ctx.createGain(),lp=ctx.createBiquadFilter(),m=ctx.createChannelMerger(2);lp.type='lowpass';
   w.input.connect(lp);lp.connect(dl);dl.connect(fl);dl.connect(m,0,0);dr.connect(fr);dr.connect(m,0,1);m.connect(w.wet);let ping=null;
   return {input:w.input,output:w.output,set(p){dl.delayTime.value=p.time/1000;dr.delayTime.value=p.time/1000;fl.gain.value=p.fb;fr.gain.value=p.fb;lp.frequency.value=p.damp;w.mix(p.mix);
     if(ping!==p.ping){try{fl.disconnect()}catch(e){}try{fr.disconnect()}catch(e){}try{dl.disconnect(m,0,1)}catch(e){}if(p.ping){fl.connect(dr);fr.connect(dl)}else{fl.connect(dl);dl.connect(m,0,1)}ping=p.ping}}}}},
 chorus:{n:'كورس',c:'#9fe1cb',p:[['rate','السرعة',.05,6,.05,.8,'Hz'],['depth','العمق',0,12,.1,4,'ms'],['mix','الكمية',0,1,.01,.4,'']],
  build(ctx){const w=wetDry(ctx),sp=ctx.createChannelSplitter(2),m=ctx.createChannelMerger(2),d1=ctx.createDelay(.1),d2=ctx.createDelay(.1);w.input.connect(sp);sp.connect(d1,0);sp.connect(d2,1);d1.connect(m,0,0);d2.connect(m,0,1);m.connect(w.wet);
   d1.delayTime.value=.02;d2.delayTime.value=.022;const l1=lfo(ctx,1,.004,d1.delayTime),l2=lfo(ctx,1,-.004,d2.delayTime);
   return {input:w.input,output:w.output,set(p){[l1,l2].forEach((l,i)=>{l.o.frequency.value=p.rate*(1+i*.07);l.g.gain.value=(i?-1:1)*p.depth/1000/2});w.mix(p.mix)}}}},
 flanger:{n:'فلانجر',c:'#cdb4ff',p:[['rate','السرعة',.05,5,.05,.3,'Hz'],['depth','العمق',0,5,.1,2,'ms'],['fb','الرنين',0,.9,.01,.5,''],['mix','الكمية',0,1,.01,.5,'']],
  build(ctx){const w=wetDry(ctx),d=ctx.createDelay(.05),fb=ctx.createGain();d.delayTime.value=.003;w.input.connect(d);d.connect(fb);fb.connect(d);d.connect(w.wet);const L=lfo(ctx,.3,.002,d.delayTime);
   return {input:w.input,output:w.output,set(p){L.o.frequency.value=p.rate;L.g.gain.value=p.depth/1000/2;d.delayTime.value=p.depth/1000/2+.0005;fb.gain.value=p.fb;w.mix(p.mix)}}}},
 phaser:{n:'فيزر',c:'#7ee8fa',p:[['rate','السرعة',.05,5,.05,.4,'Hz'],['depth','العمق',0,1,.01,.7,''],['base','التردد',200,3000,10,800,'Hz'],['fb','الرنين',0,.9,.01,.4,''],['mix','الكمية',0,1,.01,.5,'']],
  build(ctx){const w=wetDry(ctx),aps=[0,1,2,3,4,5].map(()=>{const a=ctx.createBiquadFilter();a.type='allpass';a.Q.value=.6;return a}),fb=ctx.createGain();w.input.connect(aps[0]);for(let i=0;i<5;i++)aps[i].connect(aps[i+1]);aps[5].connect(fb);fb.connect(aps[0]);aps[5].connect(w.wet);
   const ls=aps.map(a=>lfo(ctx,.4,400,a.frequency));return {input:w.input,output:w.output,set(p){aps.forEach((a,i)=>{a.frequency.value=p.base*(1+i*.35)});ls.forEach((l,i)=>{l.o.frequency.value=p.rate;l.g.gain.value=p.base*(1+i*.35)*p.depth*.8});fb.gain.value=p.fb;w.mix(p.mix)}}}},
 dist:{n:'تشويه / تشبّع',c:'#ff6b5e',p:[['mode','النوع',0,2,1,0,'soft,tape,hard'],['drive','القوة',0,100,1,20,''],['tone','النغمة',500,16000,100,7000,'Hz'],['out','الخرج',-24,6,.5,-4,'dB'],['mix','الكمية',0,1,.01,1,'']],
  build(ctx){const w=wetDry(ctx),ws=ctx.createWaveShaper(),lp=ctx.createBiquadFilter(),g=ctx.createGain();ws.oversample='4x';lp.type='lowpass';w.input.connect(ws);ws.connect(lp);lp.connect(g);g.connect(w.wet);let k='';
   return {input:w.input,output:w.output,set(p){const kk=p.mode+'|'+p.drive;if(kk!==k){k=kk;ws.curve=satCurve(p.drive,['soft','tape','hard'][p.mode|0])}lp.frequency.value=p.tone;g.gain.value=dB(p.out);w.mix(p.mix)}}}},
 crush:{n:'بت كراشر (لوفاي)',c:'#e8a33d',p:[['bits','البتات',2,16,1,8,'bit'],['down','تقليل العينات',1,40,1,4,'x'],['mix','الكمية',0,1,.01,1,'']],
  worklet:true,build(ctx){const w=wetDry(ctx),n=new AudioWorkletNode(ctx,'fx-crush',{outputChannelCount:[2]});w.input.connect(n);n.connect(w.wet);return {input:w.input,output:w.output,set(p){n.parameters.get('bits').value=p.bits;n.parameters.get('down').value=p.down;w.mix(p.mix)}}}},
 trem:{n:'تريمولو',c:'#f5d76e',p:[['rate','السرعة',.1,20,.1,5,'Hz'],['depth','العمق',0,1,.01,.5,''],['shape','الشكل',0,1,1,0,'sine,square']],
  build(ctx){const g=ctx.createGain(),L=lfo(ctx,5,.25,g.gain);return {input:g,output:g,set(p){L.o.type=p.shape?'square':'sine';L.o.frequency.value=p.rate;g.gain.value=1-p.depth/2;L.g.gain.value=p.depth/2}}}},
 pan:{n:'بان وأوتو بان',c:'#b5d4f4',p:[['pan','الاتجاه',-1,1,.01,0,''],['rate','سرعة الحركة',0,10,.05,0,'Hz'],['depth','مدى الحركة',0,1,.01,.6,'']],
  build(ctx){const p2=ctx.createStereoPanner(),L=lfo(ctx,0,0,p2.pan);return {input:p2,output:p2,set(p){p2.pan.value=p.pan;L.o.frequency.value=p.rate;L.g.gain.value=p.rate?p.depth:0}}}},
 width:{n:'توسيع الستيريو',c:'#85b7eb',p:[['w','العرض',0,2,.01,1.3,'x']],
  build(ctx){const sp=ctx.createChannelSplitter(2),m=ctx.createChannelMerger(2),inp=ctx.createGain(),ll=ctx.createGain(),lr=ctx.createGain(),rl=ctx.createGain(),rr2=ctx.createGain();inp.channelCount=2;inp.channelCountMode='explicit';inp.connect(sp);
   sp.connect(ll,0);sp.connect(lr,0);sp.connect(rr2,1);sp.connect(rl,1);ll.connect(m,0,0);rl.connect(m,0,0);rr2.connect(m,0,1);lr.connect(m,0,1);
   return {input:inp,output:m,set(p){const a=(1+p.w)/2,b=(1-p.w)/2;ll.gain.value=a;rr2.gain.value=a;lr.gain.value=b;rl.gain.value=b}}}},
 gate:{n:'بوابة الضوضاء',c:'#97c459',p:[['thr','العتبة',-80,0,.5,-45,'dB'],['range','التخفيض',-80,0,1,-60,'dB'],['att','الفتح',0,50,.5,3,'ms'],['rel','الإغلاق',5,800,5,120,'ms']],
  worklet:true,build(ctx){const n=new AudioWorkletNode(ctx,'fx-gate',{outputChannelCount:[2]});return {input:n,output:n,set(p){n.parameters.get('thr').value=p.thr;n.parameters.get('range').value=p.range;n.parameters.get('att').value=p.att/1000;n.parameters.get('rel').value=p.rel/1000}}}},
 pitch:{n:'تغيير الطبقة',c:'#ed93b1',p:[['semi','نص تون',-12,12,1,0,'st'],['mix','الكمية',0,1,.01,1,'']],
  worklet:true,build(ctx){const w=wetDry(ctx),n=new AudioWorkletNode(ctx,'fx-pitch',{outputChannelCount:[2]});w.input.connect(n);n.connect(w.wet);return {input:w.input,output:w.output,set(p){n.parameters.get('semi').value=p.semi;w.mix(p.mix)}}}},
 gain:{n:'مستوى الصوت',c:'#d3d1c7',p:[['g','الكسب',-30,24,.5,0,'dB']],build(ctx){const g=ctx.createGain();return {input:g,output:g,set(p){g.gain.value=dB(p.g)}}}}
};
const FX_PRESETS={
 'بيانو قاعة حفلات':[['eq',{g1:1,g5:1.5}],['comp',{thr:-20,ratio:2.5,makeup:2}],['reverb',{size:3.2,decay:3,mix:.3,damp:8000}],['limit',{ceil:-1}]],
 'بيانو استوديو جاف':[['eq',{g1:-1,g3:-1,g5:2}],['comp',{thr:-16,ratio:3,makeup:3}],['reverb',{size:.8,mix:.1}],['limit',{ceil:-1}]],
 'لوفاي':[['filter',{type:0,freq:4200,q:.7}],['crush',{bits:10,down:3,mix:.5}],['dist',{mode:1,drive:15,mix:.6,out:-3}],['chorus',{rate:.3,depth:3,mix:.25}],['reverb',{size:1.6,mix:.2}]],
 'حلم (أمبينت)':[['chorus',{rate:.4,depth:5,mix:.35}],['delay',{time:420,fb:.45,mix:.3}],['reverb',{size:6,decay:2.5,mix:.5,damp:6000}],['width',{w:1.6}]],
 'كاتدرائية':[['reverb',{size:7.5,decay:2.2,pre:40,mix:.55,damp:5000}],['limit',{ceil:-1}]],
 'راديو قديم':[['filter',{type:2,freq:1500,q:.9}],['dist',{mode:0,drive:30,mix:.7}],['crush',{bits:12,down:2,mix:.4}]],
 'صوت (تسجيل كلام)':[['gate',{thr:-50}],['filter',{type:1,freq:80,q:.7}],['eq',{g2:-2,g4:2.5,g5:1.5}],['comp',{thr:-22,ratio:4,makeup:5}],['limit',{ceil:-1}]],
 'ماستر نظيف':[['eq',{}],['comp',{thr:-14,ratio:2,att:20,rel:200,makeup:2}],['limit',{ceil:-.8,gain:2}]]};
const fxDefaults=k=>Object.fromEntries(FXDEF[k].p.map(q=>[q[0],q[5]]));
const fxNew=(k,ov={})=>({k,on:true,p:{...fxDefaults(k),...ov},id:Math.random().toString(36).slice(2,8)});
const chainFromPreset=name=>FX_PRESETS[name].map(([k,o])=>fxNew(k,o));
async function buildRack(ctx,chain){const input=ctx.createGain(),output=ctx.createGain();const units=[];let last=input;const hasW=chain.some(u=>u.on&&FXDEF[u.k].worklet);const wl=hasW?await ensureWorklet(ctx):true;
  for(const u of chain){if(!u.on)continue;const d=FXDEF[u.k];if(!d||(d.worklet&&!wl))continue;try{const node=d.build(ctx,u.p);node.set(u.p);last.connect(node.input);last=node.output;units.push({u,node})}catch(e){console.warn('fx',u.k,e)}}
  last.connect(output);return {input,output,units,set(id,p){const x=units.find(x=>x.u.id===id);if(x)x.node.set(p)},dispose(){try{input.disconnect()}catch(e){}units.forEach(x=>{try{x.node.output.disconnect()}catch(e){}})}}}
/* rack UI */
function rackUI(el,getChain,onStruct,onParam){el.addEventListener('refresh',()=>render());const fmt=(v,q)=>q[6]==='bool'?(v?'تشغيل':'إيقاف'):q[6]&&q[6].includes(',')?q[6].split(',')[v|0]:(Math.abs(v)>=100?Math.round(v):+(+v).toFixed(2))+(q[6]&&!q[6].includes(',')?' '+q[6]:'');
  const LBL={lp:'يمرر المنخفض',hp:'يمرر العالي',bp:'نطاق',notch:'يقطع نطاق',soft:'ناعم',tape:'شريط',hard:'حاد',sine:'موجة',square:'مربع'};
  function render(){const ch=getChain();el.innerHTML=`<div class="rack-top"><select class="rk-add" aria-label="أضف تأثير"><option value="">+ أضف تأثير</option>${Object.entries(FXDEF).map(([k,d])=>`<option value="${k}">${d.n}</option>`).join('')}</select><select class="rk-pre" aria-label="بريسيت"><option value="">بريسيتات جاهزة</option>${Object.keys(FX_PRESETS).map(n=>`<option>${n}</option>`).join('')}</select><button class="rk-clear">امسح الكل</button></div>`+
    (ch.length?ch.map((u,i)=>{const d=FXDEF[u.k];return `<div class="fxu ${u.on?'':'off'}" data-i="${i}" style="--fc:${d.c}"><div class="fxh"><label class="sw1"><input type="checkbox" data-on ${u.on?'checked':''} aria-label="تشغيل ${d.n}"><span></span></label><b>${d.n}</b><span class="fxsp"></span><button data-mv="-1" aria-label="فوق">↑</button><button data-mv="1" aria-label="تحت">↓</button><button data-rm aria-label="حذف">✕</button></div>
      ${u.k==='eq'?'<canvas class="eqc"></canvas>':''}<div class="fxp">${d.p.map(q=>`<label><span>${q[1]}</span><input type="range" min="${q[2]}" max="${q[3]}" step="${q[4]}" value="${u.p[q[0]]}" data-pk="${q[0]}"><output>${(LBL[fmt(u.p[q[0]],q)]||fmt(u.p[q[0]],q))}</output></label>`).join('')}</div></div>`}).join(''):'<p class="note">ما فيه تأثيرات. أضف من القائمة أو اختر بريسيت.</p>');
    $$('.eqc',el).forEach(cv=>drawEqCurve(cv,ch[+cv.closest('.fxu').dataset.i].p))}
  el.oninput=e=>{const r=e.target.closest('[data-pk]');if(!r)return;const i=+r.closest('.fxu').dataset.i,u=getChain()[i],q=FXDEF[u.k].p.find(q=>q[0]===r.dataset.pk);u.p[q[0]]=+r.value;const o=r.nextElementSibling,f=fmt(u.p[q[0]],q);o.textContent=LBL[f]||f;onParam(u);const cv=$('.eqc',r.closest('.fxu'));if(cv)drawEqCurve(cv,u.p)};
  el.onchange=e=>{const t=e.target;if(t.classList.contains('rk-add')&&t.value){getChain().push(fxNew(t.value));onStruct();render()}else if(t.classList.contains('rk-pre')&&t.value){const ch=getChain();ch.splice(0,ch.length,...chainFromPreset(t.value));onStruct();render()}else if(t.matches('[data-on]')){getChain()[+t.closest('.fxu').dataset.i].on=t.checked;onStruct();render()}};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const ch=getChain();if(b.classList.contains('rk-clear')){ch.splice(0);onStruct();render();return}const fu=b.closest('.fxu');if(!fu)return;const i=+fu.dataset.i;
    if(b.dataset.rm!=null){ch.splice(i,1)}else if(b.dataset.mv){const j=i+ +b.dataset.mv;if(j<0||j>=ch.length)return;[ch[i],ch[j]]=[ch[j],ch[i]]}onStruct();render()};
  render();return {render}}
let EQCTX=null;function drawEqCurve(cv,p){const r=cv.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=(r.width||300)*d;cv.height=(r.height||80)*d;const c=cv.getContext('2d'),W=cv.width,H=cv.height;
  if(!EQCTX)EQCTX=new OfflineAudioContext(1,1,44100);const fs=['lowshelf','peaking','peaking','peaking','highshelf'].map((t,i)=>{const f=EQCTX.createBiquadFilter();f.type=t;f.gain.value=p['g'+(i+1)];f.frequency.value=p['f'+(i+1)];f.Q.value=i&&i<4?p.q:.7;return f});
  const n=W,fr=new Float32Array(n);for(let i=0;i<n;i++)fr[i]=20*Math.pow(1000,i/n);const tot=new Float32Array(n).fill(0),mag=new Float32Array(n),ph=new Float32Array(n);fs.forEach(f=>{f.getFrequencyResponse(fr,mag,ph);for(let i=0;i<n;i++)tot[i]+=20*Math.log10(mag[i])});
  c.fillStyle='#101014';c.fillRect(0,0,W,H);c.strokeStyle='rgba(255,255,255,.08)';[100,1000,10000].forEach(f=>{const x=Math.log(f/20)/Math.log(1000)*W;c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()});c.beginPath();c.moveTo(0,H/2);c.lineTo(W,H/2);c.stroke();
  c.beginPath();for(let i=0;i<n;i++){const y=H/2-tot[i]/18*(H/2);i?c.lineTo(i,y):c.moveTo(i,y)}c.strokeStyle='#d4ad62';c.lineWidth=2*d;c.stroke();c.lineTo(W,H/2);c.lineTo(0,H/2);c.fillStyle='rgba(63,207,159,.15)';c.fill()}
