/* ---------- «🎧 للجوال»: a take played on Noire and kept as a sound file for the phone ----------
   The take is sent to Noire with every message stamped ahead of time (exact rhythm, even if the window is in the background), and the
   sound comes back through the recording input (SteelSeries Sonar - Stream unless another input is chosen). When the sound has died
   away, silence is trimmed at both ends, the level is brought up to just under full (-1 dB peak, never boosted more than 4 times), and it
   is saved as a 24-bit WAV, no compression. In the desktop app the file goes to the Piano Studio folder and onto the phone page.
   Several presses queue up. Noire's own settings are never touched. */
const NX={q:[],busy:false,cancel:false,want:new Set()};
function nxBox(){let b=$('#nxBox');if(!b){b=document.createElement('div');b.id='nxBox';b.className='nxBox';b.setAttribute('role','status');document.body.appendChild(b);
    b.addEventListener('click',e=>{if(e.target.closest('[data-nx="stop"]')){NX.cancel=true;NX.q=[];nxShow('أوقف…')}})}return b}
function nxShow(txt,done){const b=nxBox();b.hidden=false;b.innerHTML=`<span>${txt}</span>${done?'':'<button type="button" data-nx="stop">إلغاء</button>'}`;clearTimeout(b._t);if(done)b._t=setTimeout(()=>b.hidden=true,7000)}
async function nxInput(){const ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput');
  const pick=(S.dev&&ds.find(d=>d.deviceId===S.dev))||ds.find(d=>/sonar.*stream/i.test(d.label))||ds.find(d=>/sonar.*aux/i.test(d.label))||null;return pick}
function nxQueue(r,base){NX.q.push({r,base});if(NX.busy){nxShow(`بالدور: «${esc(r.name)}» (${NX.q.length} بالانتظار)`);return}nxRun()}
async function nxRun(){if(NX.busy)return;NX.busy=true;NX.cancel=false;
  try{while(NX.q.length&&!NX.cancel){const {r,base}=NX.q.shift();await nxOne(r,base)}}finally{NX.busy=false}}
async function nxOne(r,base){
  if(!MIDI.access||!EXT.on||!EXT.out()){nxShow('شغّل «أرسل الصوت لنوار» من «الصوت والأجهزة» أول، عشان العزفة تنعزف على نوار.',true);NX.q=[];return}
  eng();if(AC.state!=='running')try{await AC.resume()}catch(e){}
  const dev=await nxInput();if(!dev){nxShow('ما لقيت مدخل الصوت. اختر جهاز التسجيل (مثل Sonar - Stream) من تبويب «التسجيل».',true);NX.q=[];return}
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{deviceId:{exact:dev.deviceId},echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:2,sampleRate:48000,latency:0}})}
  catch(e){nxShow('ما قدرت أفتح «'+esc(dev.label||'المدخل')+'».',true);NX.q=[];return}
  const src=AC.createMediaStreamSource(st),L=[],R=[];let node,zero=AC.createGain();zero.gain.value=0;
  const take=(l,rr)=>{L.push(l);R.push(rr)};
  if(await ensureTap()){node=new AudioWorkletNode(AC,'rec-tap',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});node.port.onmessage=e=>take(e.data[0],e.data[1])}
  else{node=AC.createScriptProcessor(8192,2,2);node.onaudioprocess=e=>take(new Float32Array(e.inputBuffer.getChannelData(0)),new Float32Array(e.inputBuffer.getChannelData(1)))}
  src.connect(node);node.connect(zero);zero.connect(AC.destination);
  const o=EXT.out(),sent=[];const send=(b,ts)=>{try{if(window.NOIRE)NOIRE.sent(b,'app');o.send(b,ts)}catch(e){}};
  /* a clean start: pedals up, nothing sounding */
  try{o.send([0xb0,64,0]);o.send([0xb0,66,0]);o.send([0xb0,123,0])}catch(e){}
  const t0=performance.now()+900,ev=r.ev.slice().sort((a,b)=>a[0]-b[0]);let i=0;const last=ev.length?ev[ev.length-1][0]:0,total=last/1000;
  /* messages go out a few seconds ahead with their exact times, so a busy or hidden window can't shift the rhythm */
  const pump=()=>{const lim=performance.now()+4000;while(i<ev.length&&t0+ev[i][0]<=lim){const [t,k,a,v]=ev[i++],ts=t0+t;
      if(k===1)send([0x90,a,Math.max(1,Math.min(127,v|0))],ts);else if(k===0)send([0x80,a,0],ts);else send([0xb0,64,a>1?Math.min(127,a|0):(a?127:0)],ts)}};
  pump();const iv=setInterval(pump,500);const name=esc(r.name),fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  const rms=a=>{let s=0;for(let k=0;k<a.length;k+=4)s+=a[k]*a[k];return Math.sqrt(s/Math.max(1,a.length/4))};
  try{
    /* wait for the take to play, then for the sound to die away (pedal released at the end, then quiet for over a second, at most 12 s) */
    while(!NX.cancel&&performance.now()<t0+last+300){const el=Math.max(0,(performance.now()-t0)/1000);nxShow(`🎧 «${name}» تنعزف على نوار وتتسجّل… ${fmt(Math.min(el,total))} / ${fmt(total)}${NX.q.length?` · بالدور ${NX.q.length}`:''}`);await new Promise(z=>setTimeout(z,250))}
    try{o.send([0xb0,64,0],t0+last+320);[...new Set(ev.filter(e=>e[1]===1).map(e=>e[2]))].forEach(m=>o.send([0x80,m,0],t0+last+330))}catch(e){}
    const tEnd=performance.now();let quiet=0;
    while(!NX.cancel&&performance.now()-tEnd<12000){await new Promise(z=>setTimeout(z,200));const b=L[L.length-1];if(b&&rms(b)<Math.pow(10,-66/20))quiet+=200;else quiet=0;if(quiet>=1200)break;nxShow(`🎧 «${name}» ينتظر الصوت يخلص…`)}
  }finally{clearInterval(iv);try{src.disconnect();node.disconnect();zero.disconnect()}catch(e){}st.getTracks().forEach(t=>t.stop())}
  if(NX.cancel){try{EXT.panic()}catch(e){}nxShow('انلغى التصدير.',true);return}
  const cat=a=>{const n=a.reduce((s,x)=>s+x.length,0),out=new Float32Array(n);let p=0;a.forEach(x=>{out.set(x,p);p+=x.length});return out};
  let l=cat(L),rr=cat(R);const sr=AC.sampleRate,on=Math.pow(10,-60/20),off=Math.pow(10,-70/20);
  let a=0;while(a<l.length&&Math.abs(l[a])<on&&Math.abs(rr[a])<on)a++;let b=l.length-1;while(b>a&&Math.abs(l[b])<off&&Math.abs(rr[b])<off)b--;
  if(b-a<sr*.3){nxShow(`ما وصلني صوت من «${esc(dev.label||'المدخل')}». تأكد إن نوار يطلع في مكس الـ Stream في Sonar.`,true);return}
  a=Math.max(0,a-Math.round(sr*.06));b=Math.min(l.length-1,b+Math.round(sr*.35));l=l.slice(a,b+1);rr=rr.slice(a,b+1);
  let pk=0;for(let k=0;k<l.length;k++){const x=Math.max(Math.abs(l[k]),Math.abs(rr[k]));if(x>pk)pk=x}
  const g=pk>0?Math.min(4,.891/pk):1,fo=Math.min(l.length,Math.round(sr*.3)),n=l.length;
  for(let k=0;k<n;k++){const f=k>=n-fo?(n-k)/fo:1;l[k]*=g*f;rr[k]*=g*f}
  const fn=`${base} (نوار).wav`;NX.want.add(fn);const blob=encodeWav([l,rr],sr,24);
  const ok=await saveFile(fn,blob,'audio/wav');
  if(!ok){NX.want.delete(fn);nxShow('ما انحفظ الملف.',true);return}
  if(!(window.pianoApp&&pianoApp.vids))nxShow(`انحفظ «${esc(fn)}» ✓`,true);else nxShow(`انحفظ «${esc(fn)}»، ويطلع في صفحة الجوال بعد ثواني ✓`,true)}
/* the desktop app tells us where the file landed (it may add a number to the name): put it on the phone page */
(()=>{const V=window.pianoApp&&window.pianoApp.vids;if(!V||!V.onSaved)return;V.onSaved(async x=>{if(!x||!x.ok||!/\.wav$/i.test(x.name||''))return;
  const want=[...NX.want].find(f=>x.name===f||x.name.startsWith(f.replace(/\.wav$/i,'')));if(!want)return;NX.want.delete(want);
  try{await V.share(x.name,true);nxShow(`«${esc(x.name.replace(/\.wav$/i,''))}» جاهزة في صفحة الجوال 🎧`,true)}catch(e){}})})();
