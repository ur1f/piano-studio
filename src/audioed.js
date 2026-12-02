/* ================= EDITOR TABS ================= */
$$('[data-etab]').forEach(b=>b.onclick=()=>{$$('[data-etab]').forEach(x=>{x.classList.toggle('sel',x===b);x.setAttribute('aria-selected',x===b)});$$('.epane').forEach(p=>p.hidden=p.dataset.ep!==b.dataset.etab);document.dispatchEvent(new CustomEvent('etab',{detail:b.dataset.etab}))});
const curETab=()=>$('#edit.show')?($('[data-etab].sel')||{}).dataset?.etab:null;
function fillRecSelects(){const opts=RECS.length?RECS.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join(''):'<option value="">ما فيه تسجيلات</option>';['#aeRec','#rlRec'].forEach(s=>$(s).innerHTML=opts);
  const v=RECS.filter(r=>r.hasVid);$('#mtRec').innerHTML=v.length?v.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join(''):'<option value="">ما فيه فيديوهات</option>'}
document.addEventListener('page',e=>{if(e.detail==='edit'){fillRecSelects();setTimeout(()=>document.dispatchEvent(new CustomEvent('etab',{detail:curETab()})),30)}});
const fmtMs=s=>{s=Math.max(0,s);const m=Math.floor(s/60),x=s-m*60;return m+':'+(x<10?'0':'')+x.toFixed(2)};

/* ================= AUDIO EDITOR ================= */
const AE={buf:null,name:'',sel:null,cur:0,vs:0,ve:1,undo:[],redo:[],clip:null,chain:[],play:null,peaks:null,bits:24,loop:false};
const aeCv=$('#aeWave');let aeCtx=aeCv.getContext('2d');
const newBuf=(ch,len,sr)=>new AudioBuffer({numberOfChannels:ch,length:Math.max(1,len),sampleRate:sr});
function aeSet(buf,push=true){if(push&&AE.buf){AE.undo.push(AE.buf);if(AE.undo.length>20)AE.undo.shift();AE.redo=[]}AE.buf=buf;aePeaks();const d=buf.duration;if(AE.ve>d||AE.ve-AE.vs<=0){AE.vs=0;AE.ve=d}AE.cur=Math.min(AE.cur,d);if(AE.sel&&AE.sel.b>d)AE.sel=null;aeInfo();aeDraw()}
function aePeaks(){const b=AE.buf,B=256,n=Math.ceil(b.length/B),mn=new Float32Array(n),mx=new Float32Array(n);const chs=[...Array(b.numberOfChannels)].map((_,i)=>b.getChannelData(i));
  for(let k=0;k<n;k++){let lo=1,hi=-1;const e=Math.min(b.length,(k+1)*B);for(const d of chs)for(let i=k*B;i<e;i++){const v=d[i];if(v<lo)lo=v;if(v>hi)hi=v}mn[k]=lo;mx[k]=hi}AE.peaks={B,mn,mx}}
function aeInfo(){const b=AE.buf;if(!b)return;let pk=0,ss=0,n=0;for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i+=4){const v=Math.abs(d[i]);if(v>pk)pk=v;ss+=v*v;n++}}
  const db=v=>v>0?(20*Math.log10(v)).toFixed(1)+' dB':'-∞';$('#aeInfo').textContent=`${AE.name} · ${fmtMs(b.duration)} · ${b.sampleRate} Hz · ${b.numberOfChannels===1?'مونو':'ستيريو'}`;
  $('#aeStats').innerHTML=`أعلى قمة: <b class="ltr">${db(pk)}</b><br>متوسط العلو (RMS): <b class="ltr">${db(Math.sqrt(ss/Math.max(1,n)))}</b>${pk>=.999?'<br><span style="color:#ff8a80">فيه تقطيع (Clipping)! استخدم الكسب بالسالب أو التطبيع.</span>':''}`;$('#aeEmpty').hidden=true}
function aeResize(){const r=aeCv.getBoundingClientRect(),d=devicePixelRatio||1;aeCv.width=Math.max(1,r.width*d);aeCv.height=Math.max(1,r.height*d);aeDraw()}
new ResizeObserver(()=>{if(curETab()==='aud')aeResize()}).observe(aeCv);
const aeX=t=>(t-AE.vs)/(AE.ve-AE.vs)*aeCv.width,aeT=x=>AE.vs+x/aeCv.width*(AE.ve-AE.vs);
function aeDraw(){const c=aeCtx,W=aeCv.width,H=aeCv.height,d=devicePixelRatio||1;c.fillStyle='#0d0d11';c.fillRect(0,0,W,H);const b=AE.buf;if(!b)return;
  const RH=20*d,top=RH,h=H-top;c.fillStyle='#15151b';c.fillRect(0,0,W,RH);const span=AE.ve-AE.vs,step=[.01,.05,.1,.25,.5,1,2,5,10,15,30,60,120,300].find(s=>s*W/span>70*d)||600;
  c.fillStyle='#8a8990';c.font=`${11*d}px sans-serif`;c.textAlign='left';c.strokeStyle='rgba(255,255,255,.06)';for(let t=Math.ceil(AE.vs/step)*step;t<AE.ve;t+=step){const x=aeX(t);c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();c.fillText(fmtMs(t).replace(/\.00$/,''),x+3*d,14*d)}
  if(AE.sel){const x1=aeX(AE.sel.a),x2=aeX(AE.sel.b);c.fillStyle='rgba(143,125,255,.22)';c.fillRect(x1,top,x2-x1,h);c.fillStyle='#8f7dff';c.fillRect(x1,top,1.5*d,h);c.fillRect(x2,top,1.5*d,h)}
  const sr=b.sampleRate,spp=span*sr/W,mid=top+h/2,amp=h/2*.95;c.strokeStyle='rgba(255,255,255,.12)';c.beginPath();c.moveTo(0,mid);c.lineTo(W,mid);c.stroke();
  c.fillStyle='#3fcf9f';const chs=[...Array(b.numberOfChannels)].map((_,i)=>b.getChannelData(i));
  for(let x=0;x<W;x++){const s0=Math.floor((AE.vs*sr)+x*spp),s1=Math.max(s0+1,Math.floor(AE.vs*sr+(x+1)*spp));if(s0>=b.length)break;let lo=1,hi=-1;
    if(spp>=AE.peaks.B*2){const k0=Math.floor(s0/AE.peaks.B),k1=Math.min(AE.peaks.mn.length,Math.ceil(s1/AE.peaks.B));for(let k=k0;k<k1;k++){if(AE.peaks.mn[k]<lo)lo=AE.peaks.mn[k];if(AE.peaks.mx[k]>hi)hi=AE.peaks.mx[k]}}
    else for(const dd of chs)for(let i=s0;i<Math.min(s1,b.length);i++){const v=dd[i];if(v<lo)lo=v;if(v>hi)hi=v}
    if(hi<lo)continue;const inSel=AE.sel&&aeT(x)>=AE.sel.a&&aeT(x)<=AE.sel.b;c.fillStyle=inSel?'#b8acff':(Math.max(-lo,hi)>=.999?'#ff8a80':'#3fcf9f');c.fillRect(x,mid-hi*amp,1,Math.max(1,(hi-lo)*amp))}
  const pt=AE.play?aePlayPos():AE.cur;const px=aeX(pt);c.fillStyle='#fff';c.fillRect(px,top,1.5*d,h);c.beginPath();c.moveTo(px-5*d,top);c.lineTo(px+6*d,top);c.lineTo(px+.75*d,top+7*d);c.fill();
  $('#aeTime').textContent=fmtMs(pt)+(AE.sel?`  [${fmtMs(AE.sel.b-AE.sel.a)}]`:'');$('#aeScroll').value=Math.round(AE.vs/Math.max(.001,b.duration-span)*1000)||0}
let aeDrag=null;
aeCv.addEventListener('pointerdown',e=>{if(!AE.buf)return;aeCv.setPointerCapture(e.pointerId);const r=aeCv.getBoundingClientRect(),x=(e.clientX-r.left)*(devicePixelRatio||1),t=Math.max(0,Math.min(AE.buf.duration,aeT(x)));
  if(e.shiftKey&&(AE.sel||AE.cur!=null)){const a=AE.sel?AE.sel.a:AE.cur;AE.sel={a:Math.min(a,t),b:Math.max(a,t)};aeDraw();return}aeDrag={t0:t,moved:false}});
aeCv.addEventListener('pointermove',e=>{if(!aeDrag)return;const r=aeCv.getBoundingClientRect(),x=(e.clientX-r.left)*(devicePixelRatio||1),t=Math.max(0,Math.min(AE.buf.duration,aeT(x)));if(Math.abs(t-aeDrag.t0)*aeCv.width/(AE.ve-AE.vs)>4)aeDrag.moved=true;if(aeDrag.moved){AE.sel={a:Math.min(aeDrag.t0,t),b:Math.max(aeDrag.t0,t)};aeDraw()}});
aeCv.addEventListener('pointerup',()=>{if(!aeDrag)return;if(!aeDrag.moved){AE.sel=null;AE.cur=aeDrag.t0;if(AE.play){aeStop();aePlay()}}aeDrag=null;aeDraw()});
aeCv.addEventListener('wheel',e=>{if(!AE.buf)return;e.preventDefault();const span=AE.ve-AE.vs,r=aeCv.getBoundingClientRect(),at=aeT((e.clientX-r.left)*(devicePixelRatio||1));
  if(e.ctrlKey||e.metaKey){const f=e.deltaY>0?1.25:.8;aeZoomAt(at,span*f)}else{const dt=(e.deltaX||e.deltaY)/600*span;aeView(AE.vs+dt,AE.ve+dt)}},{passive:false});
function aeView(a,b){const d=AE.buf.duration,span=Math.max(.01,Math.min(d,b-a));a=Math.max(0,Math.min(d-span,a));AE.vs=a;AE.ve=a+span;aeDraw()}
function aeZoomAt(t,span){const f=(t-AE.vs)/(AE.ve-AE.vs);aeView(t-span*f,t-span*f+span)}
$('#aeScroll').oninput=e=>{if(!AE.buf)return;const span=AE.ve-AE.vs,a=e.target.value/1000*(AE.buf.duration-span);aeView(a,a+span)};
/* playback */
function aePlayPos(){const p=AE.play;let t=p.off+(AC.currentTime-p.t0);if(p.loop){const L=p.le-p.ls;if(t>p.le)t=p.ls+((t-p.ls)%L)}return Math.min(t,AE.buf.duration)}
async function aePlay(){if(!AE.buf)return;eng();if(AE.play){AE.cur=aePlayPos();aeStop();return}const src=AC.createBufferSource();src.buffer=AE.buf;const rack=await buildRack(AC,AE.chain);src.connect(rack.input);const g=AC.createGain();rack.output.connect(g);g.connect(AC.destination);
  let off=AE.cur,loop=false,ls=0,le=0;if(AE.sel&&AE.sel.b-AE.sel.a>.02){off=AE.sel.a;if(AE.loop){loop=true;ls=AE.sel.a;le=AE.sel.b;src.loop=true;src.loopStart=ls;src.loopEnd=le}}
  const t0=AC.currentTime+.03;src.start(t0,off,loop?undefined:(AE.sel&&AE.sel.b-AE.sel.a>.02?AE.sel.b-off:undefined));AE.play={src,rack,g,t0,off,loop,ls,le};$('#aePlay').textContent='⏸';
  src.onended=()=>{if(AE.play&&AE.play.src===src){AE.cur=AE.sel?AE.sel.a:0;aeStop()}};const tick=()=>{if(!AE.play||AE.play.src!==src)return;aeDraw();const t=aePlayPos();if(t>AE.ve||t<AE.vs){const sp=AE.ve-AE.vs;aeView(t-sp*.1,t+sp*.9)}requestAnimationFrame(tick)};tick()}
function aeStop(){const p=AE.play;if(!p)return;AE.play=null;try{p.src.onended=null;p.src.stop()}catch(e){}setTimeout(()=>{try{p.g.disconnect();p.rack.dispose()}catch(e){}},50);$('#aePlay').textContent='▶';aeDraw()}
$('#aePlay').onclick=aePlay;$('#aeStop').onclick=()=>{aeStop();AE.cur=AE.sel?AE.sel.a:0;aeDraw()};$('#aeLoop').onclick=e=>{AE.loop=!AE.loop;e.target.classList.toggle('sel',AE.loop);if(AE.play){aeStop();aePlay()}};
const aeRackUI=rackUI($('#aeRack'),()=>AE.chain,()=>{if(AE.play){const was=AE.play;aeStop();AE.cur=AE.cur;aePlay()}},u=>{if(AE.play)AE.play.rack.set(u.id,u.p)});
/* edit ops */
const S2=t=>Math.round(t*AE.buf.sampleRate);
function slice(buf,a,b){const sr=buf.sampleRate,s=Math.max(0,Math.round(a*sr)),e=Math.min(buf.length,Math.round(b*sr)),o=newBuf(buf.numberOfChannels,e-s,sr);for(let c=0;c<buf.numberOfChannels;c++)o.copyToChannel(buf.getChannelData(c).subarray(s,e),c);return o}
function concat(list,ch,sr){const len=list.reduce((s,b)=>s+b.length,0),o=newBuf(ch,len,sr);let p=0;list.forEach(b=>{for(let c=0;c<ch;c++)o.copyToChannel(b.getChannelData(Math.min(c,b.numberOfChannels-1)),c,p);p+=b.length});return o}
function cloneBuf(b){const o=newBuf(b.numberOfChannels,b.length,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++)o.copyToChannel(b.getChannelData(c),c);return o}
const needSel=()=>{if(!AE.sel||AE.sel.b-AE.sel.a<.005){toast('حدد جزء من الموجة أول (اسحب عليها)');return true}return false};
function aeRange(){return AE.sel&&AE.sel.b-AE.sel.a>.005?[S2(AE.sel.a),S2(AE.sel.b)]:[0,AE.buf.length]}
function aeMap(fn){const b=cloneBuf(AE.buf),[s,e]=aeRange();for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);fn(d,s,e,c)}aeSet(b)}
const AEOPS={
 undo(){if(!AE.undo.length)return;AE.redo.push(AE.buf);AE.buf=AE.undo.pop();aeSet(AE.buf,false)},redo(){if(!AE.redo.length)return;AE.undo.push(AE.buf);AE.buf=AE.redo.pop();aeSet(AE.buf,false)},
 del(){if(needSel())return;const b=AE.buf,sr=b.sampleRate;const o=concat([slice(b,0,AE.sel.a),slice(b,AE.sel.b,b.duration)],b.numberOfChannels,sr);AE.cur=AE.sel.a;AE.sel=null;aeSet(o)},
 crop(){if(needSel())return;const o=slice(AE.buf,AE.sel.a,AE.sel.b);AE.sel=null;AE.cur=0;AE.vs=0;AE.ve=o.duration;aeSet(o)},
 copy(){if(needSel())return;AE.clip=slice(AE.buf,AE.sel.a,AE.sel.b);toast('انسخ '+fmtMs(AE.clip.duration))},
 paste(){if(!AE.clip){toast('انسخ جزء أول');return}const b=AE.buf,at=AE.sel?AE.sel.a:AE.cur;const o=concat([slice(b,0,at),AE.clip,slice(b,AE.sel?AE.sel.b:at,b.duration)],b.numberOfChannels,b.sampleRate);AE.sel={a:at,b:at+AE.clip.duration};aeSet(o)},
 silence(){if(needSel())return;aeMap((d,s,e)=>d.fill(0,s,e))},
 fadein(){if(needSel())return;aeMap((d,s,e)=>{const n=e-s;for(let i=0;i<n;i++){const g=Math.sin(i/n*Math.PI/2)**2;d[s+i]*=g}})},
 fadeout(){if(needSel())return;aeMap((d,s,e)=>{const n=e-s;for(let i=0;i<n;i++){const g=Math.cos(i/n*Math.PI/2)**2;d[s+i]*=g}})},
 norm(){const [s,e]=aeRange();let pk=0;for(let c=0;c<AE.buf.numberOfChannels;c++){const d=AE.buf.getChannelData(c);for(let i=s;i<e;i++)pk=Math.max(pk,Math.abs(d[i]))}if(!pk)return;const g=dB(-1)/pk;aeMap((d,s,e)=>{for(let i=s;i<e;i++)d[i]*=g});toast('تطبيع لـ -1 dB')},
 gain(){const g=dB(+$('#aeGain').value||0);aeMap((d,s,e)=>{for(let i=s;i<e;i++)d[i]*=g})},
 rev(){aeMap((d,s,e)=>d.subarray(s,e).reverse())},
 zin(){if(AE.buf)aeZoomAt(AE.cur,(AE.ve-AE.vs)*.5)},zout(){if(AE.buf)aeZoomAt(AE.cur,(AE.ve-AE.vs)*2)},zfit(){if(AE.buf)aeView(0,AE.buf.duration)},zsel(){if(AE.sel)aeView(AE.sel.a-(AE.sel.b-AE.sel.a)*.05,AE.sel.b+(AE.sel.b-AE.sel.a)*.05)}};
$('#aeTools').addEventListener('click',e=>{const b=e.target.closest('[data-ae]');if(!b||!AE.buf)return;const wasPlaying=!!AE.play&&!['zin','zout','zfit','zsel','copy'].includes(b.dataset.ae);if(wasPlaying)aeStop();AEOPS[b.dataset.ae]()});
addEventListener('keydown',e=>{if(curETab()!=='aud'||!AE.buf||e.target.closest('input,select,textarea'))return;const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(k===' '){e.preventDefault();aePlay()}else if(k==='delete'||k==='backspace'){e.preventDefault();AEOPS.del()}else if(mod&&k==='z'){e.preventDefault();e.shiftKey?AEOPS.redo():AEOPS.undo()}else if(mod&&k==='y'){e.preventDefault();AEOPS.redo()}
  else if(mod&&k==='c'){e.preventDefault();AEOPS.copy()}else if(mod&&k==='v'){e.preventDefault();AEOPS.paste()}else if(mod&&k==='a'){e.preventDefault();AE.sel={a:0,b:AE.buf.duration};aeDraw()}});
/* load */
async function aeLoadBuf(buf,name){aeStop();AE.undo=[];AE.redo=[];AE.sel=null;AE.cur=0;AE.vs=0;AE.ve=buf.duration;AE.name=name;AE.buf=null;aeSet(buf,false);aeResize()}
$('#aeOpen').onclick=()=>$('#aeFile').click();
$('#aeFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{$('#aeInfo').textContent='أفتح الملف…';const dc=new OfflineAudioContext(2,1,48000);const buf=await dc.decodeAudioData(await f.arrayBuffer());await aeLoadBuf(buf,f.name.replace(/\.[^.]+$/,''))}catch(err){$('#aeInfo').textContent='ما قدرنا نفتح الملف. جرّب WAV أو MP3.'}};
$('#aeFromRec').onclick=async()=>{const r=RECS.find(x=>x.id===$('#aeRec').value);if(!r)return;$('#aeInfo').textContent='أجهّز الصوت…';let buf=null;
  if(r.hasWav){const w=await IDB.get(r.id+':w');if(w){const dc=new OfflineAudioContext(2,1,48000);buf=await dc.decodeAudioData(await w.arrayBuffer())}}if(!buf)buf=await renderRecBuffer(r);await aeLoadBuf(buf,r.name)};
$('#aeBits').innerHTML='<button data-v="16">16-bit</button><button data-v="24" class="sel">24-bit</button><button data-v="32">32-bit float</button>';
$('#aeBits').onclick=e=>{const b=e.target.closest('button');if(!b)return;AE.bits=+b.dataset.v;$$('#aeBits button').forEach(x=>x.classList.toggle('sel',x===b))};
async function aeRender(withFx){const b=AE.buf;if(!withFx||!AE.chain.some(u=>u.on))return b;const tail=AE.chain.some(u=>u.on&&['reverb','delay'].includes(u.k))?3:0;
  const off=new OfflineAudioContext(2,b.length+Math.round(tail*b.sampleRate),b.sampleRate);const src=off.createBufferSource();src.buffer=b;const rack=await buildRack(off,AE.chain);src.connect(rack.input);rack.output.connect(off.destination);src.start();
  $('#aeBar').hidden=false;$('#aeBar i').style.width='40%';const out=await off.startRendering();$('#aeBar i').style.width='100%';setTimeout(()=>$('#aeBar').hidden=true,600);return out}
function encodeWavF(buf,bits){const ch=[...Array(buf.numberOfChannels)].map((_,i)=>buf.getChannelData(i));if(bits!==32)return encodeWav(ch,buf.sampleRate,bits);
  const n=ch[0].length,nc=ch.length,ab=new ArrayBuffer(44+n*nc*4),v=new DataView(ab);let p=0;const ws=s=>{for(const c of s)v.setUint8(p++,c.charCodeAt(0))};ws('RIFF');v.setUint32(p,36+n*nc*4,true);p+=4;ws('WAVEfmt ');v.setUint32(p,16,true);p+=4;v.setUint16(p,3,true);p+=2;v.setUint16(p,nc,true);p+=2;v.setUint32(p,buf.sampleRate,true);p+=4;v.setUint32(p,buf.sampleRate*nc*4,true);p+=4;v.setUint16(p,nc*4,true);p+=2;v.setUint16(p,32,true);p+=2;ws('data');v.setUint32(p,n*nc*4,true);p+=4;
  for(let i=0;i<n;i++)for(let c=0;c<nc;c++){v.setFloat32(p,ch[c][i],true);p+=4}return new Blob([ab],{type:'audio/wav'})}
$('#aeExport').onclick=async()=>{if(!AE.buf)return;const out=await aeRender($('#aeFxExp').checked);saveFile((AE.name||'صوت')+'.wav',encodeWavF(out,AE.bits))};
$('#aeBake').onclick=async()=>{if(!AE.buf||!AE.chain.some(u=>u.on)){toast('أضف تأثير أول');return}aeStop();const out=await aeRender(true);aeSet(out);AE.chain.splice(0);aeRackUI.render();toast('انطبقت التأثيرات ✓')};
$('#aeToMont').onclick=async()=>{if(!AE.buf)return;const out=await aeRender($('#aeFxExp').checked);const blob=encodeWavF(out,16);mtAddBlob(blob,(AE.name||'صوت')+' (محرر)','audio');$('[data-etab="mont"]').click();toast('انضاف للمونتاج ✓')};
document.addEventListener('etab',e=>{if(e.detail==='aud')setTimeout(aeResize,20)});
