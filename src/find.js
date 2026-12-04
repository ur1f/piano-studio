/* ---------- "what is this tune?": Shazam-style recognition ----------
   1) a song playing near the mic, or humming: ACRCloud (needs the user's own keys; the desktop app's bridge makes the call when it has one, else a direct fetch)
   2) a tune hummed, whistled or played on the piano: matched against the whole library offline, any key and any tempo */
const FIND={mode:store.get('findMode','song'),rec:null,busy:false,notes:[],live:false,cfg:store.get('acr',{})};
/* ----- pitch tracking for humming / whistling (YIN, 16 kHz) ----- */
function yinPitch(x,sr){const W=x.length>>1,d=new Float32Array(W);let rms=0;for(let i=0;i<x.length;i++)rms+=x[i]*x[i];rms=Math.sqrt(rms/x.length);if(rms<.008)return 0;
  for(let t=1;t<W;t++){let s=0;for(let i=0;i<W;i++){const v=x[i]-x[i+t];s+=v*v}d[t]=s}let run=0;const c=new Float32Array(W);c[0]=1;for(let t=1;t<W;t++){run+=d[t];c[t]=d[t]*t/(run||1)}
  const lo=Math.floor(sr/1100),hi=Math.min(W-2,Math.floor(sr/70));let T=-1;for(let t=lo;t<hi;t++){if(c[t]<.15){while(t+1<hi&&c[t+1]<c[t])t++;T=t;break}}if(T<0)return 0;
  const a=c[T-1],b=c[T],e=c[T+1],den=a+e-2*b;const tt=den?T+(a-e)/(2*den):T;return sr/tt}
function framesToNotes(f0,hop,sr){const notes=[];let cur=null;const sec=hop/sr;
  const mids=f0.map(f=>f>0?69+12*Math.log2(f/440):null);
  /* median smooth */
  const sm=mids.map((m,i)=>{const w=mids.slice(Math.max(0,i-2),i+3).filter(x=>x!=null).sort((a,b)=>a-b);return m==null||w.length<3?null:w[w.length>>1]});
  sm.forEach((m,i)=>{const r=m==null?null:Math.round(m);if(cur&&r!=null&&Math.abs(m-cur.acc/cur.n)<.6){cur.acc+=m;cur.n++;cur.e=i}else{if(cur&&cur.e-cur.s>=3)notes.push({m:Math.round(cur.acc/cur.n),t:cur.s*sec,d:(cur.e-cur.s+1)*sec,v:.7,h:'R'});cur=r==null?null:{s:i,e:i,acc:m,n:1}}});
  if(cur&&cur.e-cur.s>=3)notes.push({m:Math.round(cur.acc/cur.n),t:cur.s*sec,d:(cur.e-cur.s+1)*sec,v:.7,h:'R'});
  /* fold the sung octave near the piano middle; merge repeated same pitch only if joined */
  return notes}
async function hummedNotes(buf){const sr=16000;const oc=new OfflineAudioContext(1,Math.ceil(buf.duration*sr),sr);const s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start();const r=await oc.startRendering();const x=r.getChannelData(0);
  const N=1024,hop=160,f0=[];for(let i=0;i+N<x.length;i+=hop){f0.push(yinPitch(x.subarray(i,i+N),sr));if(f0.length%200===0)await new Promise(r=>setTimeout(r,0))}return framesToNotes(f0,hop,sr)}
/* ----- WAV for the recognition service: 8 kHz mono 16-bit is what it wants ----- */
async function toWav8k(buf,sec=12){const sr=8000,len=Math.min(buf.length,Math.ceil(buf.sampleRate*sec));const oc=new OfflineAudioContext(1,Math.ceil(len/buf.sampleRate*sr),sr);const s=oc.createBufferSource();s.buffer=buf;s.connect(oc.destination);s.start();const r=await oc.startRendering();const d=r.getChannelData(0);
  let pk=0;for(const v of d)pk=Math.max(pk,Math.abs(v));const g=pk>0?.9/pk:1;const ab=new ArrayBuffer(44+d.length*2),v=new DataView(ab);let p=0;const ws=t=>{for(const c of t)v.setUint8(p++,c.charCodeAt(0))};
  ws('RIFF');v.setUint32(p,36+d.length*2,true);p+=4;ws('WAVEfmt ');v.setUint32(p,16,true);p+=4;v.setUint16(p,1,true);p+=2;v.setUint16(p,1,true);p+=2;v.setUint32(p,sr,true);p+=4;v.setUint32(p,sr*2,true);p+=4;v.setUint16(p,2,true);p+=2;v.setUint16(p,16,true);p+=2;ws('data');v.setUint32(p,d.length*2,true);p+=4;
  for(let i=0;i<d.length;i++){v.setInt16(p,Math.max(-1,Math.min(1,d[i]*g))*32767,true);p+=2}return new Uint8Array(ab)}
/* ----- ACRCloud identify (HMAC-SHA1 signature) ----- */
async function acrIdentify(wav,humming){const c=FIND.cfg;const host=(humming&&c.hhost?c.hhost:c.host||'').replace(/^https?:\/\//,'').replace(/\/.*$/,''),key=humming&&c.hkey?c.hkey:c.key,sec=humming&&c.hsecret?c.hsecret:c.secret;
  if(!host||!key||!sec)throw new Error('nokey');const ts=Math.floor(Date.now()/1000)+'';const str=['POST','/v1/identify',key,'audio','1',ts].join('\n');
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(sec),{name:'HMAC',hash:'SHA-1'},false,['sign']);const sig=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(str)))));
  const fields={access_key:key,data_type:'audio',signature_version:'1',signature:sig,sample_bytes:String(wav.length),timestamp:ts};const url='https://'+host+'/v1/identify';
  if(window.pianoApp&&window.pianoApp.httpForm){const r=await window.pianoApp.httpForm(url,fields,{name:'sample',filename:'q.wav',type:'audio/wav',data:wav});return JSON.parse(r)}
  const fd=new FormData();Object.entries(fields).forEach(([a,b])=>fd.append(a,b));fd.append('sample',new Blob([wav],{type:'audio/wav'}),'q.wav');const r=await fetch(url,{method:'POST',body:fd});return await r.json()}
/* ----- recording ----- */
async function findListen(){if(FIND.busy)return;const btn=$('#findGo');FIND.busy=true;btn.classList.add('on');const st=$('#findState');let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:FIND.mode==='hum',autoGainControl:true}})}catch(e){st.textContent='ما قدرت أفتح المايك. اسمح للبرنامج يستخدمه.';FIND.busy=false;btn.classList.remove('on');return}
  const ctx=new AudioContext();const src=ctx.createMediaStreamSource(stream);const an=ctx.createAnalyser();an.fftSize=1024;src.connect(an);const rec=new MediaRecorder(stream);const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);rec.start();
  const dur=FIND.mode==='song'?10:12;const t0=performance.now();const lvl=new Float32Array(an.fftSize);
  await new Promise(res=>{const tick=()=>{const el=(performance.now()-t0)/1000;an.getFloatTimeDomainData(lvl);let r=0;for(const v of lvl)r+=v*v;r=Math.sqrt(r/lvl.length);btn.style.setProperty('--lv',Math.min(1,r*6).toFixed(3));
      st.textContent=(FIND.mode==='song'?'أسمع الأغنية… ':'دندن أو صفّر اللحن… ')+Math.max(0,Math.ceil(dur-el))+'ث';if(el>=dur||FIND.stop){FIND.stop=false;res()}else requestAnimationFrame(tick)};tick()});
  rec.stop();await new Promise(r=>rec.onstop=r);stream.getTracks().forEach(t=>t.stop());btn.classList.remove('on');btn.style.removeProperty('--lv');
  try{const buf=await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer());ctx.close();await findRun(buf)}catch(e){console.warn(e);st.textContent='صار خطأ بالتسجيل، جرّب مرة ثانية.'}finally{FIND.busy=false}}
async function findRun(buf){const st=$('#findState'),out=$('#findOut');out.innerHTML='';const parts=[];
  /* global recognition first when keys are set */
  if(FIND.cfg.key||FIND.cfg.hkey){st.textContent='أسأل خدمة التعرف…';try{const wav=await toWav8k(buf);const j=await acrIdentify(wav,FIND.mode==='hum');parts.push(acrHTML(j))}catch(e){if(e.message!=='nokey'){const why=typeof acrWhy==='function'?await acrWhy(e,FIND.mode==='hum'):'ما قدرت أوصل لخدمة التعرف. تأكد من المفاتيح ومن الإنترنت.';parts.push(`<div class="panel"><p style="margin:0">${esc(why)}</p></div>`)}}}
  else parts.push(`<div class="panel"><p style="margin:0"><b>التعرف على أي أغنية في العالم</b> يحتاج مفتاح خدمة ACRCloud (مجاني). شوف الخطوات تحت في "الإعداد".</p></div>`);
  if(FIND.mode!=='song'){st.textContent='أحوّل صوتك لنوتات…';const ns=await hummedNotes(buf);FIND.notes=ns;parts.push(await libMatchHTML(ns))}
  out.innerHTML=parts.join('');st.textContent='';bindFindOut()}
function acrHTML(j){const st=j&&j.status;if(!st||st.code!==0)return `<div class="panel"><p style="margin:0">${st&&st.code===1001?'ما لقيت الأغنية. قرّب المايك من الصوت أو جرّب مقطع ثاني.':st&&st.code===3001?'المفتاح غلط أو منتهي.':st&&st.code===3003?'خلص حد الاستخدام المجاني لليوم.':'ما لقيت شي ('+esc(st?st.msg:'?')+').'}</p></div>`;
  const L=[...(j.metadata.music||[]),...(j.metadata.humming||[])].slice(0,5);
  return `<div class="panel"><h3 style="margin-top:0">لقيتها 🎵</h3>${L.map((m,i)=>{const t=m.title||'',a=(m.artists||[]).map(x=>x.name).join('، '),q=encodeURIComponent(t+' '+a);const sc=m.score!=null?Math.round(m.score):null;
    return `<div class="findHit${i?'':' top'}"><b>${esc(t)}</b><span>${esc(a)}${m.album&&m.album.name?' · '+esc(m.album.name):''}${sc!=null?' · '+sc+'%':''}</span><div class="row" style="margin:6px 0 0"><a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${q}+piano+tutorial">شرح بيانو في يوتيوب</a><a class="btn ghost" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${q}">الأغنية</a><a class="btn ghost" target="_blank" rel="noopener" href="https://musescore.com/sheetmusic?text=${q}">نوتتها</a></div></div>`}).join('')}</div>`}
async function libMatchHTML(ns){if(ns.length<6)return `<div class="panel"><p style="margin:0">ما طلع معي لحن واضح (${ns.length} نوتات). دندن بصوت أوضح أو أطول شوي.</p></div>`;
  let all=[];try{all=await identify(ns,null)}catch(e){console.warn(e)}const hits=all.filter(x=>x.score>=.2).slice(0,6);
  const tune=`<p class="note" style="margin:0 0 8px">سمعت: ${ns.slice(0,24).map(n=>nn(n.m)).join(' ')}${ns.length>24?' …':''}</p><button data-play-hum>▶ اسمع اللي سمعته</button>`;
  if(!hits.length)return `<div class="panel"><h3 style="margin-top:0">من مكتبتك</h3>${tune}<p style="margin:8px 0 0">ما لقيتها في المكتبة.</p></div>`;
  return `<div class="panel"><h3 style="margin-top:0">من مكتبتك</h3>${tune}<div class="cands" style="margin-top:10px">${hits.map(h=>`<button data-findlib="${esc(h.r.lib||h.r.id)}"><b>${esc(h.r.name)}</b><span>${esc(h.r.kind)}</span><i style="--p:${Math.round(h.score*100)}%"></i><em>${Math.round(h.score*100)}%</em></button>`).join('')}</div></div>`}
function bindFindOut(){const out=$('#findOut');out.onclick=e=>{const b=e.target.closest('[data-findlib],[data-play-hum]');if(!b)return;if(b.dataset.findlib!=null){const id=b.dataset.findlib.replace(/^demo:/,'');if(window.playLib)playLib(id,'full');return}
  const t0=FIND.notes[0]?FIND.notes[0].t:0;FIND.notes.forEach(n=>{let m=n.m;while(m<55)m+=12;while(m>84)m-=12;tone(m,n.t-t0,Math.max(.15,n.d),.7)})}}
/* ----- play the tune on the piano instead ----- */
function findPianoStart(){FIND.live=true;FIND.notes=[];FIND.t0=null;$('#findState').textContent='اعزف اللحن على البيانو (يد يمين)، وإذا خلصت اضغط "دوّر".';$('#findPiano').hidden=true;$('#findPianoGo').hidden=false}
BUS.on((type,a,b,src)=>{if(!FIND.live||type!=='on'||src==='play')return;const now=performance.now()/1000;if(FIND.t0==null)FIND.t0=now;FIND.notes.push({m:a,t:now-FIND.t0,d:.3,v:b,h:'R'});$('#findState').textContent=`سمعت ${FIND.notes.length} نوتة… كمّل أو اضغط "دوّر"`});
async function findPianoGo(){FIND.live=false;$('#findPiano').hidden=false;$('#findPianoGo').hidden=true;$('#findOut').innerHTML=await libMatchHTML(FIND.notes);bindFindOut();$('#findState').textContent=''}
/* ----- settings ----- */
function findCfgUI(){const c=FIND.cfg;['host','key','secret','hhost','hkey','hsecret'].forEach(k=>{const el=$('#acr_'+k);if(el){el.value=c[k]||'';el.oninput=()=>{c[k]=el.value.trim();store.set('acr',c);findCfgState()}}});findCfgState()}
function findCfgState(){const c=FIND.cfg;$('#acrState').textContent=c.key&&c.secret&&c.host?'✓ التعرف العالمي جاهز'+(c.hkey?' (والدندنة)':''):'ما فيه مفاتيح بعد: البرنامج يدوّر في المكتبة بس'}
(()=>{$$('#findModes [data-fm]').forEach(b=>{b.classList.toggle('sel',b.dataset.fm===FIND.mode);b.onclick=()=>{FIND.mode=b.dataset.fm;store.set('findMode',FIND.mode);$$('#findModes [data-fm]').forEach(x=>x.classList.toggle('sel',x===b));$('#findHint').textContent=FIND.mode==='song'?'شغّل الأغنية قريب من المايك 10 ثواني.':'دندن أو صفّر اللحن بوضوح، 8 إلى 12 ثانية.'}});
  $('#findGo').onclick=()=>{if(FIND.busy){FIND.stop=true;return}findListen()};$('#findPiano').onclick=findPianoStart;$('#findPianoGo').onclick=findPianoGo;findCfgUI()})();
window.__find={hummedNotes,libMatchHTML,toWav8k,acrIdentify};
