/* ================= SONG ANALYSIS ================= */
makeKb('kbSong',36,29);
function fftReal(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
  for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const ur=re[i+k],ui=im[i+k],vr=re[i+k+len/2]*cr-im[i+k+len/2]*ci,vi=re[i+k+len/2]*ci+im[i+k+len/2]*cr;
    re[i+k]=ur+vr;im[i+k]=ui+vi;re[i+k+len/2]=ur-vr;im[i+k+len/2]=ui-vi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
async function resampleMono(buf,sr,maxSec){const len=Math.min(buf.length,Math.floor(buf.sampleRate*(maxSec||1e9)));const oc=new OfflineAudioContext(1,Math.ceil(len*sr/buf.sampleRate),sr);
  const src=oc.createBufferSource();const mono=oc.createBuffer(1,len,buf.sampleRate),d=mono.getChannelData(0);for(let c=0;c<buf.numberOfChannels;c++){const x=buf.getChannelData(c);for(let i=0;i<len;i++)d[i]+=x[i]/buf.numberOfChannels}
  src.buffer=mono;src.connect(oc.destination);src.start();return (await oc.startRendering()).getChannelData(0)}
const yieldUI=()=>new Promise(r=>setTimeout(r,0));
async function chromaFrames(x,sr,N,hop,onP){const win=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),frames=[],re=new Float32Array(N),im=new Float32Array(N);
  const binPc=[],binBass=[];for(let k=1;k<N/2;k++){const f=k*sr/N;if(f<40||f>2200){binPc[k]=-1;continue}const p=69+12*Math.log2(f/440);binPc[k]=((Math.round(p)%12)+12)%12;binBass[k]=f<260}
  const total=Math.floor((x.length-N)/hop);for(let fi=0;fi<total;fi++){const o=fi*hop;for(let i=0;i<N;i++){re[i]=x[o+i]*win[i];im[i]=0}fftReal(re,im);
    const ch=new Float32Array(12),bs=new Float32Array(12);let e=0;for(let k=1;k<N/2;k++){if(binPc[k]<0)continue;const m=Math.sqrt(re[k]*re[k]+im[k]*im[k]);e+=m;if(binBass[k])bs[binPc[k]]+=m;else ch[binPc[k]]+=Math.sqrt(m)}
    frames.push({ch,bs,e});if(fi%200===0){onP&&onP(fi/total);await yieldUI()}}return frames}
const KQ=[['',[0,4,7],0],['m',[0,3,7],0],['7',[0,4,7,10],.05],['maj7',[0,4,7,11],.06],['m7',[0,3,7,10],.05]];
function detectChords(frames,dt){const n=frames.length;const sm=frames.map((f,i)=>{const c=new Float32Array(12),b=new Float32Array(12);for(let k=-1;k<=1;k++){const g=frames[Math.min(n-1,Math.max(0,i+k))];for(let p=0;p<12;p++){c[p]+=g.ch[p];b[p]+=g.bs[p]}}return {c,b,e:f.e}});
  const maxE=Math.max(...frames.map(f=>f.e))||1;const states=[];for(let r=0;r<12;r++)KQ.forEach((q,qi)=>{const t=new Float32Array(12);q[1].forEach(iv=>t[(r+iv)%12]=iv===0?1.15:1);const nrm=Math.hypot(...t);states.push({r,qi,t:t.map(v=>v/nrm),pen:q[2]})});
  const S=states.length,NS=S+1,score=sm.map(f=>{const nrm=Math.hypot(...f.c)||1,bm=Math.max(...f.b)||1;const out=new Float32Array(NS);states.forEach((s,i)=>{let d=0;for(let p=0;p<12;p++)d+=f.c[p]/nrm*s.t[p];out[i]=d-s.pen+.18*f.b[s.r]/bm});out[S]=f.e<maxE*.04?.95:.3;return out});
  const lam=.55;let prev=score[0].slice();const bp=[];for(let i=1;i<n;i++){let bi=0;for(let j=1;j<NS;j++)if(prev[j]>prev[bi])bi=j;const cur=new Float32Array(NS),b=new Int16Array(NS);
    for(let j=0;j<NS;j++){const stay=prev[j],sw=prev[bi]-lam;if(stay>=sw){cur[j]=stay+score[i][j];b[j]=j}else{cur[j]=sw+score[i][j];b[j]=bi}}bp.push(b);prev=cur}
  let j=0;for(let k=1;k<NS;k++)if(prev[k]>prev[j])j=k;const path=new Int16Array(n);path[n-1]=j;for(let i=n-2;i>=0;i--){j=bp[i][j];path[i]=j}
  let segs=[];for(let i=0;i<n;i++){const s=path[i];const last=segs[segs.length-1];if(last&&last.s===s)last.e=i+1;else segs.push({s,b:i,e:i+1})}
  segs=segs.reduce((a,g)=>{if(a.length&&(g.e-g.b)*dt<.55){a[a.length-1].e=g.e}else a.push(g);return a},[]);
  const merged=[];segs.forEach(g=>{const l=merged[merged.length-1];if(l&&l.s===g.s)l.e=g.e;else merged.push(g)});
  return merged.map(g=>{if(g.s===S)return {t:g.b*dt,d:(g.e-g.b)*dt,name:'N'};const st=states[g.s],q=KQ[st.qi];const bb=new Float32Array(12);for(let i=g.b;i<g.e;i++)for(let p=0;p<12;p++)bb[p]+=sm[i].b[p];
    const bass=bb.indexOf(Math.max(...bb)),mi=q[0].startsWith('m')&&q[0]!=='maj7';const rn=rootName(st.r,mi),nm=rn+q[0];const slash=bass!==st.r&&q[1].some(iv=>(st.r+iv)%12===bass)?'/'+spellIv(rn,bass-st.r,q[0]):'';
    return {t:g.b*dt,d:(g.e-g.b)*dt,name:nm+slash,r:st.r,iv:q[1],bass}})}
function detectKey(frames){const tot=new Float32Array(12);frames.forEach(f=>{for(let p=0;p<12;p++)tot[p]+=f.ch[p]});const MJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],MN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
  const corr=(a,b)=>{const ma=a.reduce((s,v)=>s+v,0)/12,mb=b.reduce((s,v)=>s+v,0)/12;let n=0,da=0,db=0;for(let i=0;i<12;i++){n+=(a[i]-ma)*(b[i]-mb);da+=(a[i]-ma)**2;db+=(b[i]-mb)**2}return n/Math.sqrt(da*db)};
  let best={s:-2};for(let r=0;r<12;r++){const rot=p=>Array.from({length:12},(_,i)=>p[(i-r+12)%12]);const a=corr([...tot],rot(MJ)),b=corr([...tot],rot(MN));if(a>best.s)best={s:a,r,m:0};if(b>best.s)best={s:b,r,m:1}}
  return best.m?rootName(best.r,true)+' ماينور':rootName(best.r,false)+' ميجر'}
async function detectTempo(x,sr){const N2=1024,hop=256,win=new Float32Array(N2).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/N2)),re=new Float32Array(N2),im=new Float32Array(N2);let prev=new Float32Array(N2/2);const env=[];
  const lim=Math.min(x.length-N2,sr*90);for(let o=0;o<lim;o+=hop){for(let i=0;i<N2;i++){re[i]=x[o+i]*win[i];im[i]=0}fftReal(re,im);let fl=0;const cur=new Float32Array(N2/2);for(let k=1;k<N2/2;k++){cur[k]=Math.log1p(Math.hypot(re[k],im[k])*10);fl+=Math.max(0,cur[k]-prev[k])}prev=cur;env.push(fl);if(env.length%400===0)await yieldUI()}
  const mean=env.reduce((a,b)=>a+b,0)/env.length;const e=env.map(v=>Math.max(0,v-mean));const fdt=hop/sr;let best={v:-1,b:0};
  for(let bpm=60;bpm<=180;bpm+=.5){const lag=60/bpm/fdt,L=Math.round(lag);let s=0;for(let i=L;i<e.length;i++)s+=e[i]*e[i-L];s*=Math.exp(-.5*(Math.log2(bpm/110)/.9)**2);if(s>best.v)best={v:s,b:bpm}}return Math.round(best.b)}

const MS={buf:null,url:null,audio:null,name:'',chords:[],notes:null,key:'',bpm:0,dur:0,arr:'chords',id:null,raf:0};
const fmtS=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const msStep=(t,p)=>{$('#msProg').hidden=false;$('#msStep').textContent=t;$('#msProg i').style.width=Math.round(p*100)+'%'};
$('#msPick').onclick=()=>$('#msFile').click();
$('#msFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;await analyzeFile(f,f.name.replace(/\.[^.]+$/,''))};
async function analyzeFile(f,name,saved){try{msStep('أفك ملف الصوت…',.03);const ab=await f.arrayBuffer();const dc=new OfflineAudioContext(1,1,44100);const buf=await dc.decodeAudioData(ab.slice(0));
    MS.blob=f;MS.name=name;MS.dur=buf.duration;if(MS.url)URL.revokeObjectURL(MS.url);MS.url=URL.createObjectURL(f);if(MS.audio)MS.audio.pause();MS.audio=new Audio(MS.url);MS.audio.preload='auto';
    if(saved){Object.assign(MS,saved);showSong();$('#msProg').hidden=true;return}
    msStep('أجهّز الصوت للتحليل…',.08);const x=await resampleMono(buf,11025,600);
    msStep('أطلع الكوردات…',.12);const fr=await chromaFrames(x,11025,4096,2048,p=>msStep('أطلع الكوردات…',.12+p*.3));const dt=2048/11025;
    MS.chords=detectChords(fr,dt).map(c=>({...c,t:Math.max(0,c.t+2048/11025)}));if(MS.chords[0])MS.chords[0].t=0;MS.key=detectKey(fr);msStep('أحسب السرعة…',.45);MS.bpm=await detectTempo(x,11025);MS.notes=null;MS.id=null;
    if($('#msNotes').checked){msStep('أحمّل نموذج الذكاء الاصطناعي…',.5);try{if(!window.BPitch)await loadScript('bp.js');
        const y=await resampleMono(buf,22050,360);msStep('أستخرج النوتات بالذكاء الاصطناعي… (ممكن ياخذ دقيقة)',.52);
        MS.notes=await BPitch.transcribe(y,p=>msStep(`أستخرج النوتات بالذكاء الاصطناعي… ${Math.round(p*100)}%`,.52+p*.46));
        if(buf.duration>360)toast('النوتات طلعت لأول 6 دقايق بس')}catch(err){console.warn(err);toast('ما قدرنا نستخرج النوتات، بس الكوردات جاهزة');MS.notes=null}}
    msStep('خلصنا ✓',1);setTimeout(()=>$('#msProg').hidden=true,900);showSong()}
  catch(err){console.error(err);msStep('ما قدرنا نقرا الملف. جرّب MP3 أو WAV.',0)}}
function chordNotes2(c){if(!c||c.name==='N')return [];return c.iv.map(i=>60+((c.r+i)%12)).sort((a,b)=>a-b)}
function showSong(){$('#msOut').hidden=false;$('#msTitle').textContent=MS.name;$('#msMeta').textContent=`المقام: ${MS.key} · السرعة تقريبًا ${MS.bpm} BPM · المدة ${fmtS(MS.dur)} · ${MS.chords.filter(c=>c.name!=='N').length} تغيير كورد${MS.notes?` · ${MS.notes.length} نوتة`:''}`;
  $('#msSheet').innerHTML=MS.chords.map((c,i)=>`<button data-ci="${i}" style="min-width:${Math.max(56,Math.min(160,c.d*22))}px;padding:6px 8px;font:700 17px 'IBM Plex Sans Arabic';display:flex;flex-direction:column;align-items:center;line-height:1.2"><span>${c.name==='N'?'—':esc(c.name)}</span><small style="font:400 11px 'IBM Plex Sans Arabic';color:var(--mute)">${fmtS(c.t)}</small></button>`).join('');
  const uniq=[...new Set(MS.chords.filter(c=>c.name!=='N').map(c=>c.name))];const cnt=n=>MS.chords.filter(c=>c.name===n).reduce((s,c)=>s+c.d,0);uniq.sort((a,b)=>cnt(b)-cnt(a));
  $('#msUniq').innerHTML=uniq.slice(0,16).map(n=>`<button data-un="${esc(n)}" style="font:700 17px 'IBM Plex Sans Arabic'">${esc(n)}</button>`).join('');
  $$('[data-arr]').forEach(b=>{b.classList.toggle('sel',b.dataset.arr===MS.arr);if(b.dataset.arr!=='chords')b.disabled=!MS.notes});
  $('#msWarn').textContent=MS.notes?'':'التوزيع السهل وكل النوتات يحتاجون استخراج النوتات بالذكاء الاصطناعي.';msTick()}
const chordAt=t=>{for(let i=MS.chords.length-1;i>=0;i--)if(MS.chords[i].t<=t+.02)return i;return -1};
let lastCi=-2;function msTick(){cancelAnimationFrame(MS.raf);const a=MS.audio;if(!a)return;const t=a.currentTime,ci=chordAt(t);
  $('#msTime').textContent=fmtS(t)+' / '+fmtS(MS.dur);if(!a.paused||ci!==lastCi){$('#msSeek').value=Math.round(t/MS.dur*1000)}
  if(ci!==lastCi){lastCi=ci;const c=MS.chords[ci];$('#msNow').textContent=c&&c.name!=='N'?c.name:'—';const nx=MS.chords.slice(ci+1).find(c=>c.name!=='N');$('#msNext').textContent=nx?'الجاي: '+nx.name:'';
    mark('kbSong',chordNotes2(c),c&&c.name.includes('m')&&!c.name.includes('maj')?'mi':'on');const fm={};const ns=chordNotes2(c);const fa=ns.length===4?[1,2,3,5]:[1,3,5];ns.forEach((m,i)=>fm[m]=fa[i]);fingers('kbSong',fm);
    $$('#msSheet button').forEach((b,i)=>{b.classList.toggle('sel',i===ci)});const cur=$(`#msSheet [data-ci="${ci}"]`);if(cur&&!a.paused){const r=cur.getBoundingClientRect();if(r.top<80||r.bottom>innerHeight)cur.scrollIntoView({block:'nearest'})}}
  if(!a.paused)MS.raf=requestAnimationFrame(msTick)}
$('#msPlay').onclick=()=>{const a=MS.audio;if(!a)return;if(a.paused){a.play();$('#msPlay').textContent='⏸ وقّف';msTick();a.onended=()=>{$('#msPlay').textContent='▶ شغّل'}}else{a.pause();$('#msPlay').textContent='▶ شغّل'}};
$('#msSeek').oninput=e=>{if(!MS.audio)return;MS.audio.currentTime=e.target.value/1000*MS.dur;lastCi=-2;msTick()};
$('#msSheet').addEventListener('click',e=>{const b=e.target.closest('[data-ci]');if(!b||!MS.audio)return;MS.audio.currentTime=MS.chords[+b.dataset.ci].t+.01;lastCi=-2;msTick();chordPlay(chordNotes2(MS.chords[+b.dataset.ci]).map(m=>m))});
$('#msSheet').addEventListener('dblclick',e=>{const b=e.target.closest('[data-ci]');if(!b)return;const c=MS.chords[+b.dataset.ci];b.innerHTML=`<input type="text" value="${esc(c.name)}" style="width:90px;min-height:32px;padding:2px 6px" aria-label="اسم الكورد">`;const inp=$('input',b);inp.focus();inp.select();
  const pcOf=x=>(N.indexOf(x[0])+(x[1]==='#'?1:x[1]==='b'?-1:0)+12)%12;
  const done=()=>{const v=inp.value.trim();const mm=v.match(/^([A-G][#b]?)(maj7|m7|m|7)?(?:\/([A-G][#b]?))?$/);if(mm){const r=pcOf(mm[1]),q=KQ.find(k=>k[0]===(mm[2]||''));Object.assign(c,{name:v,r,iv:q[1],bass:mm[3]?pcOf(mm[3]):r})}else if(v==='-'||v==='N')c.name='N';showSong()};inp.onblur=done;inp.onkeydown=k=>{if(k.key==='Enter')inp.blur()}});
$('#msUniq').onclick=e=>{const b=e.target.closest('[data-un]');if(!b)return;const c=MS.chords.find(c=>c.name===b.dataset.un);const ns=chordNotes2(c);mark('kbSong',ns);chordPlay(ns)};
$$('[data-arr]').forEach(b=>b.onclick=()=>{MS.arr=b.dataset.arr;$$('[data-arr]').forEach(x=>x.classList.toggle('sel',x===b))});
function voiceChord(c,prev){const pcs=c.iv.map(i=>(c.r+i)%12);let best=null;for(let lo=53;lo<=67;lo++){if(!pcs.includes(lo%12))continue;const v=[lo];let p=lo;for(let k=1;k<pcs.length;k++){p++;while(!pcs.includes(p%12)||v.some(x=>x%12===p%12))p++;v.push(p)}
    const cost=prev?v.reduce((s,m,i)=>s+Math.abs(m-(prev[i]??prev[prev.length-1])),0):Math.abs(v[0]-60)*2;if(!best||cost<best.c)best={v,c:cost}}return best.v}
function arrange(kind){const out=[],beat=60/(MS.bpm||100),bar=beat*4;const OFF=1;
  if(kind!=='full'){let prev=null;MS.chords.forEach(c=>{if(c.name==='N')return;const v=voiceChord(c,prev);prev=v;const root=36+((c.bass??c.r)+12)%12+(((c.bass??c.r)%12)<4?12:0);
      for(let t=c.t;t<c.t+c.d-.05;t+=bar){const d=Math.min(bar,c.t+c.d-t)*.96;out.push({m:root,t:t+OFF,d,h:'L',v:.6});if(kind==='chords')v.forEach(m=>out.push({m,t:t+OFF,d,h:'R',v:.55}))}})}
  if(kind==='easy'&&MS.notes){const hi=MS.notes.filter(n=>n.m>=60&&n.m<=88&&n.d>.07&&n.v>.25).sort((a,b)=>a.t-b.t);const mel=[];hi.forEach(n=>{const l=mel[mel.length-1];if(l&&n.t-l.t<.07){if(n.v>l.v*1.1||(n.v>l.v*.9&&n.m>l.m&&n.m-l.m<12))Object.assign(l,{m:n.m,d:n.d,v:n.v})}else mel.push({...n})});
    mel.forEach((n,i)=>{const nx=mel[i+1];const d=nx?Math.min(n.d,nx.t-n.t-.01):n.d;if(d>.05)out.push({m:n.m,t:n.t+OFF,d,h:'R',v:Math.min(1,.4+n.v*.6)})})}
  if(kind==='full'&&MS.notes)MS.notes.forEach(n=>out.push({m:n.m,t:n.t+OFF,d:Math.max(.06,n.d),h:n.m<60?'L':'R',v:Math.min(1,.35+n.v*.65)}));
  return out}
$('#msLearn').onclick=()=>{const ns=arrange(MS.arr);if(!ns.length){toast('ما فيه نوتات بهالتوزيع');return}location.hash='#studio';setTimeout(()=>{const a=new Audio(MS.url);setSong(ns,MS.name+' — '+{chords:'كوردات',easy:'سهل',full:'كل النوتات'}[MS.arr],a);SONG.audioOn=false;updSongUI();toast('الأغنية الأصلية مطفية. شغّلها من «صوت الأغنية الأصلية» وتحكم بعلوّها من الشريط جنبه',5000)},60)};
$('#msMidi').onclick=()=>{const ns=arrange(MS.arr);const ev=[];ns.forEach(n=>{ev.push([Math.round(n.t*1000),1,n.m,Math.round(n.v*127)],[Math.round((n.t+n.d)*1000),0,n.m,0])});ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);saveFile(MS.name+'.mid',makeMidi({ev}),'audio/midi')};
let SONGS=store.get('songs',[]);
function renderSongs(){$('#msList').innerHTML=SONGS.length?SONGS.map(s=>`<div class="r card" data-sid="${esc(s.id)}" style="padding:12px"><b>${esc(s.name)}</b><span class="note">${esc(s.key)} · ${s.bpm} BPM · ${fmtS(s.dur)}</span><div class="row" style="margin:6px 0 0"><button data-sa="open">افتح</button><button data-sa="del">حذف</button></div></div>`).join(''):'<p class="note">ما حفظت أغاني للحين.</p>'}
renderSongs();
$('#msSave').onclick=async()=>{if(!MS.blob)return;const id=MS.id||'s'+Date.now();MS.id=id;const meta={id,name:MS.name,key:MS.key,bpm:MS.bpm,dur:MS.dur,chords:MS.chords};
  const okB=await IDB.put('song:'+id,MS.blob);await IDB.put('songdata:'+id,{notes:MS.notes});SONGS=SONGS.filter(s=>s.id!==id);SONGS.unshift(meta);store.set('songs',SONGS);renderSongs();toast(okB?'انحفظت ✓':'ما قدرنا نحفظ الملف');if(okB&&window.__wishAudio&&window.__wishLink)window.__wishLink(id,(MS.notes||[]).length)};
$('#msList').addEventListener('click',async e=>{const b=e.target.closest('[data-sa]');if(!b)return;const id=b.closest('[data-sid]').dataset.sid,meta=SONGS.find(s=>s.id===id);
  if(b.dataset.sa==='del'){SONGS=SONGS.filter(s=>s.id!==id);store.set('songs',SONGS);IDB.del('song:'+id);IDB.del('songdata:'+id);renderSongs();return}
  const blob=await IDB.get('song:'+id),data=await IDB.get('songdata:'+id);if(!blob){toast('الملف مو موجود');return}await analyzeFile(blob,meta.name,{chords:meta.chords,key:meta.key,bpm:meta.bpm,notes:data&&data.notes,id});scrollTo(0,0)});
