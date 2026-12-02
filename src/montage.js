/* ================= MONTAGE (multi-track video editor) ================= */
const TRACKS=[['V2','فيديو 2','v'],['V1','فيديو 1','v'],['T','نص','t'],['A1','صوت 1','a'],['A2','صوت 2','a']];
const MT={media:[],clips:[],sel:null,t:0,playing:false,pps:40,x0:0,W:1920,H:1080,fps:60,vol:1,chain:[],undo:[],redo:[],exp:null};
const CEL=new Map();let MTA=null;
const mtCv=$('#mtCv'),mtX=mtCv.getContext('2d'),tlCv=$('#mtTl'),tlX=tlCv.getContext('2d');let TD=1;
const uid=()=>Math.random().toString(36).slice(2,9);
const clen=c=>(c.out-c.in)/(c.speed||1);
const mtEnd=()=>MT.clips.reduce((e,c)=>Math.max(e,c.start+clen(c)),0);
const medOf=c=>MT.media.find(m=>m.id===c.mid);
function mtAudio(){eng();if(MTA)return MTA;const inp=AC.createGain(),mg=AC.createGain(),dest=AC.createMediaStreamDestination();mg.gain.value=MT.vol;MTA={inp,mg,dest,rack:null};
  mg.connect(AC.destination);mg.connect(dest);mtRackBuild();return MTA}
async function mtRackBuild(){if(!MTA)return;const r=await buildRack(AC,MT.chain);try{MTA.inp.disconnect()}catch(e){}if(MTA.rack)MTA.rack.dispose();MTA.inp.connect(r.input);r.output.connect(MTA.mg);MTA.rack=r}
rackUI($('#mtRack'),()=>MT.chain,()=>mtRackBuild(),u=>{if(MTA&&MTA.rack)MTA.rack.set(u.id,u.p)});
$('#mtVol').oninput=e=>{MT.vol=e.target.value/100;$('#mtVolV').textContent=e.target.value+'%';if(MTA)MTA.mg.gain.value=MT.vol};
/* media */
async function mtAddBlob(blob,name,kind){kind=kind||(blob.type.startsWith('video')?'video':blob.type.startsWith('audio')?'audio':blob.type.startsWith('image')?'image':null);if(!kind){toast('نوع الملف مو مدعوم: '+name);return null}
  const m={id:uid(),name,kind,blob,url:URL.createObjectURL(blob),dur:5,w:0,h:0,thumb:null,peaks:null};
  if(kind==='image'){const im=new Image();im.src=m.url;await im.decode().catch(()=>{});m.w=im.naturalWidth;m.h=im.naturalHeight;m.img=im;m.thumb=m.url;m.dur=5}
  else{const el=document.createElement(kind==='video'?'video':'audio');el.preload='auto';el.muted=true;el.src=m.url;await new Promise(r=>{el.onloadedmetadata=r;el.onerror=r;setTimeout(r,8000)});m.dur=isFinite(el.duration)?el.duration:0;
    if(!m.dur||!isFinite(m.dur)){await new Promise(r=>{el.currentTime=1e7;el.ondurationchange=r;setTimeout(r,2500)});m.dur=isFinite(el.duration)&&el.duration>0?el.duration:10}
    if(kind==='video'){m.w=el.videoWidth;m.h=el.videoHeight;try{el.currentTime=Math.min(1,m.dur/3);await new Promise(r=>{el.onseeked=r;setTimeout(r,2500)});const c=document.createElement('canvas');c.width=160;c.height=90;const x=c.getContext('2d');x.drawImage(el,0,0,160,90);m.thumb=c.toDataURL('image/jpeg',.7)}catch(e){}}
    (async()=>{try{if(blob.size>400e6)return;const dc=new OfflineAudioContext(1,1,22050);const ab=await dc.decodeAudioData(await blob.arrayBuffer());const d=ab.getChannelData(0),n=1200,step=Math.max(1,Math.floor(d.length/n)),pk=new Float32Array(n);for(let i=0;i<n;i++){let v=0;for(let j=i*step;j<Math.min(d.length,(i+1)*step);j+=4)v=Math.max(v,Math.abs(d[j]));pk[i]=v}m.peaks=pk;tlDraw()}catch(e){}})()}
  MT.media.push(m);mtBin();return m}
function mtBin(){$('#mtBin').innerHTML=MT.media.length?MT.media.map(m=>`<div class="r" draggable="true" data-mid="${m.id}">${m.thumb?`<img src="${m.thumb}" alt="">`:''}<b>${esc(m.name)}</b><span class="note">${{video:'فيديو',audio:'صوت',image:'صورة'}[m.kind]} · ${fmtMs(m.dur).replace(/\.\d+$/,'')}${m.w?` · ${m.w}×${m.h}`:''}</span></div>`).join(''):'<p class="note">أضف فيديو أو صوت أو صورة.</p>'}
$('#mtAdd').onclick=()=>$('#mtFile').click();$('#mtFile').onchange=async e=>{for(const f of e.target.files)await mtAddBlob(f,f.name.replace(/\.[^.]+$/,''));e.target.value=''};
$('#mtFromRec').onclick=async()=>{const r=RECS.find(x=>x.id===$('#mtRec').value);if(!r)return;const v=await IDB.get(r.id+':v');if(!v){toast('هذا التسجيل ما له فيديو. سوّ له فيديو من تسجيلاتي في الاستوديو');return}const m=await mtAddBlob(v,r.name,'video');if(m)mtPlace(m)};
$('#mtBin').addEventListener('click',e=>{const it=e.target.closest('[data-mid]');if(!it)return;const m=MT.media.find(x=>x.id===it.dataset.mid);if(m)mtPlace(m)});
$('#mtBin').addEventListener('dragstart',e=>{const it=e.target.closest('[data-mid]');if(it)e.dataTransfer.setData('text/mid',it.dataset.mid)});
function trackFor(kind,pref){if(kind==='audio')return pref&&pref[0]==='A'?pref:'A1';if(kind==='text')return 'T';return pref&&pref[0]==='V'?pref:'V1'}
function mtPlace(m,t,track){mtSnap();const tr=trackFor(m.kind,track);let st=t;if(st==null){st=MT.t;const occ=MT.clips.filter(c=>c.track===tr&&st<c.start+clen(c)&&st>=c.start);if(occ.length)st=Math.max(...MT.clips.filter(c=>c.track===tr).map(c=>c.start+clen(c)))}
  const c={id:uid(),mid:m.id,track:tr,start:Math.max(0,st),in:0,out:m.dur,vol:1,fi:0,fo:0,speed:1,fit:'contain',op:1};MT.clips.push(c);MT.sel=c.id;mtFit(true);mtInsp();tlDraw();mtRender()}
/* undo */
function mtSnap(){MT.undo.push(JSON.stringify(MT.clips));if(MT.undo.length>60)MT.undo.shift();MT.redo=[]}
const mtUndo=()=>{if(!MT.undo.length)return;MT.redo.push(JSON.stringify(MT.clips));MT.clips=JSON.parse(MT.undo.pop());mtAfter()},mtRedo=()=>{if(!MT.redo.length)return;MT.undo.push(JSON.stringify(MT.clips));MT.clips=JSON.parse(MT.redo.pop());mtAfter()};
function mtAfter(){if(MT.sel&&!MT.clips.find(c=>c.id===MT.sel))MT.sel=null;CEL.forEach((v,id)=>{if(!MT.clips.find(c=>c.id===id)){v.el.pause();CEL.delete(id)}});mtInsp();tlDraw();mtRender()}
/* runtime elements */
function celOf(c){let r=CEL.get(c.id);const m=medOf(c);if(!m||m.kind==='image'||c.track==='T')return null;if(r&&r.mid===m.id)return r;if(r){r.el.pause()}
  const el=document.createElement(m.kind==='video'?'video':'audio');el.src=m.url;el.preload='auto';el.playsInline=true;el.crossOrigin='anonymous';r={el,mid:m.id,g:null};
  try{const a=mtAudio();const src=AC.createMediaElementSource(el),g=AC.createGain();src.connect(g);g.connect(a.inp);r.g=g}catch(e){el.muted=false}el.onseeked=()=>{if(!MT.playing)mtRender()};CEL.set(c.id,r);return r}
const fadeAt=(c,t)=>{const L=clen(c),x=t-c.start;let f=1;if(c.fi>0&&x<c.fi)f=Math.min(f,x/c.fi);if(c.fo>0&&x>L-c.fo)f=Math.min(f,(L-x)/c.fo);return Math.max(0,Math.min(1,f))};
const activeAt=t=>MT.clips.filter(c=>t>=c.start&&t<c.start+clen(c));
function mtSync(play){const t=MT.t,act=new Set(activeAt(t).map(c=>c.id));
  MT.clips.forEach(c=>{const r=CEL.get(c.id)||(act.has(c.id)?celOf(c):null);if(!r)return;if(!act.has(c.id)){if(!r.el.paused)r.el.pause();if(r.g)r.g.gain.value=0;return}
    const st=c.in+(t-c.start)*(c.speed||1);r.el.playbackRate=c.speed||1;if('preservesPitch' in r.el)r.el.preservesPitch=true;if(r.g)r.g.gain.setTargetAtTime((c.vol??1)*fadeAt(c,t),AC.currentTime,.015);
    if(play){if(r.el.paused){r.el.currentTime=st;r.el.play().catch(()=>{})}else if(Math.abs(r.el.currentTime-st)>.25)r.el.currentTime=st}else{if(!r.el.paused)r.el.pause();if(Math.abs(r.el.currentTime-st)>.04)r.el.currentTime=st}})}
/* drawing */
function drawFit(x,src,sw,sh,W,H,fit,alpha){if(!sw||!sh)return;const s=fit==='cover'?Math.max(W/sw,H/sh):Math.min(W/sw,H/sh),dw=sw*s,dh=sh*s;x.globalAlpha=alpha;x.drawImage(src,(W-dw)/2,(H-dh)/2,dw,dh);x.globalAlpha=1}
function drawText(x,c,t,W,H){const tx2=c.text||{};const a=fadeAt(c,t);if(a<=0)return;const size=(tx2.size||7)/100*H,lines=String(tx2.s||'').split('\n');x.save();x.globalAlpha=a;x.font=`700 ${size}px "IBM Plex Sans Arabic","IBM Plex Sans Arabic",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.direction='rtl';
  const lh=size*1.25,total=lh*lines.length,cy=tx2.pos==='top'?H*.12+total/2:tx2.pos==='center'?H/2:H*.86-total/2;
  lines.forEach((ln,i)=>{const y=cy-total/2+lh*(i+.5);const w=x.measureText(ln).width;if(tx2.style==='box'){x.fillStyle='rgba(0,0,0,.6)';x.fillRect(W/2-w/2-size*.4,y-lh/2,w+size*.8,lh)}
    if(tx2.style==='outline'){x.lineWidth=size*.12;x.strokeStyle='#000';x.strokeText(ln,W/2,y)}if(tx2.style==='shadow'||!tx2.style){x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=size*.25}x.fillStyle=tx2.color||'#fff';x.fillText(ln,W/2,y);x.shadowBlur=0});x.restore()}
function mtDrawTo(x,W,H,t){x.fillStyle='#000';x.fillRect(0,0,W,H);const act=activeAt(t);
  ['V1','V2'].forEach(tr=>act.filter(c=>c.track===tr).forEach(c=>{const m=medOf(c);if(!m)return;const a=fadeAt(c,t)*(tr==='V2'?(c.op??1):1);if(m.kind==='image')drawFit(x,m.img,m.w,m.h,W,H,c.fit,a);else if(m.kind==='video'){const r=celOf(c);if(r&&r.el.readyState>=2)drawFit(x,r.el,r.el.videoWidth,r.el.videoHeight,W,H,c.fit,a)}}));
  act.filter(c=>c.track==='T').forEach(c=>drawText(x,c,t,W,H))}
function mtRender(){const r=mtCv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);const W=Math.round(r.width*d)||2,H=Math.round(r.height*d)||2;if(mtCv.width!==W||mtCv.height!==H){mtCv.width=W;mtCv.height=H}
  mtX.save();mtX.scale(W/MT.W,H/MT.H);mtDrawTo(mtX,MT.W,MT.H,MT.t);mtX.restore();$('#mtTime').textContent=fmtMs(MT.t)+' / '+fmtMs(mtEnd()).replace(/\.\d+$/,'')}
function mtSetRes(){const [w,h]=$('#mtRes').value.split('x').map(Number);MT.W=w;MT.H=h;$('.mtstage').style.aspectRatio=w+'/'+h;setTimeout(mtRender,30)}
$('#mtRes').onchange=mtSetRes;$('#mtFps').onchange=e=>MT.fps=+e.target.value;
/* timeline */
const HW=()=>72*TD,RU=()=>24*TD,TH=()=>40*TD;
const ttx=t=>HW()+(t-MT.x0)*MT.pps*TD,txt=x=>MT.x0+(x-HW())/(MT.pps*TD);
const trY=i=>RU()+i*TH();const trAt=y=>{const i=Math.floor((y-RU())/TH());return TRACKS[i]?TRACKS[i][0]:null};
function tlResize(){const r=tlCv.getBoundingClientRect();TD=devicePixelRatio||1;tlCv.width=Math.max(1,r.width*TD);tlCv.height=Math.max(1,r.height*TD);tlDraw();mtRender()}
new ResizeObserver(()=>{if(curETab()==='mont')tlResize()}).observe(tlCv);
const KC={video:'#2f6f9f',audio:'#2f8f6a',image:'#8a5fb0',text:'#a8742a'};
const imgCache=new Map();const thumbImg=m=>{if(!m.thumb)return null;let i=imgCache.get(m.id);if(!i){i=new Image();i.src=m.thumb;i.onload=()=>tlDraw();imgCache.set(m.id,i)}return i.complete?i:null};
function tlDraw(){const c=tlX,W=tlCv.width,H=tlCv.height,hw=HW(),ru=RU(),th=TH();c.fillStyle='#0d0d11';c.fillRect(0,0,W,H);
  TRACKS.forEach(([k,l],i)=>{const y=trY(i);c.fillStyle=i%2?'#121217':'#15151b';c.fillRect(hw,y,W-hw,th);c.fillStyle='#1b1b21';c.fillRect(0,y,hw,th);c.fillStyle='#bdbcb6';c.font=`600 ${12*TD}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(l,hw/2,y+th/2);c.fillStyle='#26262d';c.fillRect(0,y+th-1,W,1)});
  const span=(W-hw)/(MT.pps*TD),step=[.5,1,2,5,10,15,30,60,120,300].find(s=>s*MT.pps*TD>60*TD)||600;c.fillStyle='#15151b';c.fillRect(hw,0,W-hw,ru);c.fillStyle='#8a8990';c.font=`${11*TD}px sans-serif`;c.textAlign='left';
  for(let t=Math.floor(MT.x0/step)*step;t<MT.x0+span;t+=step){const x=ttx(t);c.fillRect(x,ru-6*TD,1,6*TD);c.fillText(fmtMs(t).replace(/\.00$/,''),x+3*TD,ru/2)}
  MT.clips.forEach(cl=>{const i=TRACKS.findIndex(t=>t[0]===cl.track),y=trY(i)+3*TD,h=th-6*TD,x=ttx(cl.start),w=Math.max(4,clen(cl)*MT.pps*TD);if(x>W||x+w<hw)return;const m=medOf(cl),kind=cl.track==='T'?'text':m?m.kind:'video';
    c.save();c.beginPath();c.rect(hw,0,W-hw,H);c.clip();c.fillStyle=KC[kind];rr(c,x,y,w,h,6*TD);c.fill();c.save();rr(c,x,y,w,h,6*TD);c.clip();
    if(kind==='video'||kind==='image'){const im=m&&thumbImg(m);if(im){const tw=h*16/9;for(let xx=x;xx<x+w;xx+=tw){c.globalAlpha=.55;c.drawImage(im,xx,y,tw,h)}c.globalAlpha=1}}
    if(m&&m.peaks&&kind!=='image'){c.fillStyle=kind==='audio'?'rgba(255,255,255,.55)':'rgba(255,255,255,.35)';const n=m.peaks.length;for(let px=0;px<w;px+=2*TD){const st=cl.in+(px/(MT.pps*TD))*(cl.speed||1),k=Math.floor(st/m.dur*n);if(k<0||k>=n)continue;const v=m.peaks[k]*(h*.45);c.fillRect(x+px,y+h/2-v,1.5*TD,v*2)}}
    if(cl.fi>0){c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.moveTo(x,y);c.lineTo(x+cl.fi*MT.pps*TD,y);c.lineTo(x,y+h);c.fill()}if(cl.fo>0){c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.moveTo(x+w,y);c.lineTo(x+w-cl.fo*MT.pps*TD,y);c.lineTo(x+w,y+h);c.fill()}
    c.fillStyle='#fff';c.font=`600 ${11*TD}px "IBM Plex Sans Arabic",sans-serif`;c.textAlign='left';c.textBaseline='top';c.fillText((cl.track==='T'?(cl.text&&cl.text.s||'نص'):m?m.name:'')+(cl.speed&&cl.speed!==1?` ×${cl.speed}`:''),x+6*TD,y+4*TD);c.restore();
    if(MT.sel===cl.id){c.strokeStyle='#fff';c.lineWidth=2*TD;rr(c,x,y,w,h,6*TD);c.stroke();c.fillStyle='#fff';c.fillRect(x,y+h/2-8*TD,3*TD,16*TD);c.fillRect(x+w-3*TD,y+h/2-8*TD,3*TD,16*TD)}c.restore()});
  const px=ttx(MT.t);if(px>=hw){c.fillStyle='#ff5f56';c.fillRect(px,0,2*TD,H);c.beginPath();c.moveTo(px-6*TD,0);c.lineTo(px+8*TD,0);c.lineTo(px+1*TD,9*TD);c.fill()}c.fillStyle='#0d0d11';c.fillRect(0,0,hw,ru)}
const hitClip=(x,y)=>{const tr=trAt(y);if(!tr)return null;for(let i=MT.clips.length-1;i>=0;i--){const c=MT.clips[i];if(c.track!==tr)continue;const cx=ttx(c.start),w=Math.max(4,clen(c)*MT.pps*TD);if(x>=cx&&x<=cx+w)return {c,edge:x<cx+8*TD?'L':x>cx+w-8*TD?'R':null}}return null};
let TG=null;
const tpt=e=>{const r=tlCv.getBoundingClientRect();return {x:(e.clientX-r.left)*TD,y:(e.clientY-r.top)*TD}};
function snapTime(t,ex){if(!$('#mtSnap').checked)return t;const tol=10*TD/(MT.pps*TD);let best=t,bd=tol;const pts=[0,MT.t];MT.clips.forEach(c=>{if(c.id===ex)return;pts.push(c.start,c.start+clen(c))});pts.forEach(p=>{if(Math.abs(p-t)<bd){bd=Math.abs(p-t);best=p}});return best}
tlCv.addEventListener('pointerdown',e=>{tlCv.focus();const {x,y}=tpt(e);if(x<HW())return;tlCv.setPointerCapture(e.pointerId);const t=Math.max(0,txt(x));
  if(y<RU()){MT.t=t;TG={k:'seek'};mtSeek();return}const h=hitClip(x,y);
  if(!h){MT.sel=null;MT.t=t;TG={k:'seek'};mtInsp();mtSeek();return}
  MT.sel=h.c.id;mtInsp();mtSnap();TG={k:h.edge?'trim'+h.edge:'move',c:h.c,x,t,o:{...h.c}};tlDraw()});
tlCv.addEventListener('pointermove',e=>{const {x,y}=tpt(e);const h=!TG&&hitClip(x,y);tlCv.style.cursor=h&&h.edge?'ew-resize':h?'grab':'default';if(!TG)return;const t=Math.max(0,txt(x));
  if(TG.k==='seek'){MT.t=t;mtSeek();return}const c=TG.c,o=TG.o,dt=t-TG.t,m=medOf(c),sp=c.speed||1;
  if(TG.k==='move'){let ns=Math.max(0,o.start+dt);const s1=snapTime(ns,c.id),s2=snapTime(ns+clen(c),c.id)-clen(c);ns=Math.abs(s1-ns)<=Math.abs(s2-ns)?s1:s2;c.start=Math.max(0,ns);const tr=trAt(y),kind=c.track==='T'?'text':m?m.kind:'video';if(tr&&trackFor(kind,tr)===tr)c.track=tr}
  else if(TG.k==='trimL'){let ns=snapTime(Math.max(0,o.start+dt),c.id);let nin=o.in+(ns-o.start)*sp;if(m&&m.kind!=='image'&&c.track!=='T')nin=Math.max(0,nin);if(nin>o.out-.1){nin=o.out-.1}ns=o.start+(nin-o.in)/sp;c.in=nin;c.start=Math.max(0,ns)}
  else if(TG.k==='trimR'){const ne=snapTime(o.start+clen(o)+dt,c.id);let nout=o.in+(ne-o.start)*sp;const max=(m&&m.kind!=='image'&&c.track!=='T')?m.dur:1e9;c.out=Math.max(o.in+.1,Math.min(max,nout))}
  tlDraw();mtRender()});
tlCv.addEventListener('pointerup',()=>{if(TG&&TG.k!=='seek'&&JSON.stringify(TG.o)===JSON.stringify(MT.clips.find(c=>c.id===TG.c.id)))MT.undo.pop();TG=null;mtInsp();mtSeek()});
tlCv.addEventListener('wheel',e=>{e.preventDefault();const {x}=tpt(e);if(e.ctrlKey||e.metaKey){const at=txt(x);MT.pps=Math.max(2,Math.min(600,MT.pps*(e.deltaY>0?.82:1.22)));MT.x0=Math.max(0,at-(x-HW())/(MT.pps*TD))}else MT.x0=Math.max(0,MT.x0+(e.deltaX||e.deltaY)/(MT.pps*TD));tlDraw()},{passive:false});
tlCv.addEventListener('dragover',e=>e.preventDefault());
tlCv.addEventListener('drop',e=>{e.preventDefault();const id=e.dataTransfer.getData('text/mid');const m=MT.media.find(x=>x.id===id);if(m){const {x,y}=tpt(e);mtPlace(m,snapTime(Math.max(0,txt(x))),trAt(y))}else if(e.dataTransfer.files.length){(async()=>{for(const f of e.dataTransfer.files){const mm=await mtAddBlob(f,f.name.replace(/\.[^.]+$/,''));if(mm)mtPlace(mm)}})()}});
function mtFit(onlyGrow){const end=Math.max(5,mtEnd()),W=tlCv.width/TD-80;const pps=Math.max(2,Math.min(200,W/(end*1.08)));if(!onlyGrow||pps<MT.pps)MT.pps=pps;if(!onlyGrow)MT.x0=0}
/* ops */
function mtSplit(){const t=MT.t;let targets=MT.sel?MT.clips.filter(c=>c.id===MT.sel):activeAt(t);targets=targets.filter(c=>t>c.start+.05&&t<c.start+clen(c)-.05);if(!targets.length){toast('حط المؤشر داخل مقطع');return}mtSnap();
  targets.forEach(c=>{const cut=c.in+(t-c.start)*(c.speed||1),b={...c,id:uid(),start:t,in:cut,fi:0};c.out=cut;c.fo=0;MT.clips.push(b)});mtAfter()}
function mtDelete(){if(!MT.sel)return;mtSnap();MT.clips=MT.clips.filter(c=>c.id!==MT.sel);MT.sel=null;mtAfter()}
function mtDup(){const c=MT.clips.find(c=>c.id===MT.sel);if(!c)return;mtSnap();const d={...c,id:uid(),start:c.start+clen(c),text:c.text?{...c.text}:undefined};MT.clips.push(d);MT.sel=d.id;mtAfter()}
function mtAddText(){mtSnap();const c={id:uid(),mid:null,track:'T',start:MT.t,in:0,out:4,speed:1,fi:.3,fo:.3,text:{s:'اكتب هنا',size:8,color:'#ffffff',pos:'bottom',style:'shadow'}};MT.clips.push(c);MT.sel=c.id;mtAfter()}
$('#mtSplit').onclick=mtSplit;$('#mtDel').onclick=mtDelete;$('#mtDup').onclick=mtDup;$('#mtText').onclick=mtAddText;
document.querySelector('[data-ep="mont"]').addEventListener('click',e=>{const b=e.target.closest('[data-mt]');if(!b)return;const k=b.dataset.mt;if(k==='undo')mtUndo();else if(k==='redo')mtRedo();else if(k==='zin'){MT.pps=Math.min(600,MT.pps*1.4);tlDraw()}else if(k==='zout'){MT.pps=Math.max(2,MT.pps/1.4);tlDraw()}else if(k==='fit'){mtFit();tlDraw()}});
addEventListener('keydown',e=>{if(curETab()!=='mont'||e.target.closest('input,select,textarea'))return;const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(k===' '){e.preventDefault();mtPlay()}else if(k==='s'&&!mod){e.preventDefault();mtSplit()}else if(k==='delete'||k==='backspace'){e.preventDefault();mtDelete()}else if(mod&&k==='z'){e.preventDefault();e.shiftKey?mtRedo():mtUndo()}else if(mod&&k==='y'){e.preventDefault();mtRedo()}else if(mod&&k==='d'){e.preventDefault();mtDup()}
  else if(k==='arrowright'||k==='arrowleft'){e.preventDefault();MT.t=Math.max(0,MT.t+(k==='arrowright'?1:-1)/(e.shiftKey?1:MT.fps));mtSeek()}});
/* inspector */
function mtInsp(){const c=MT.clips.find(c=>c.id===MT.sel),el=$('#mtInsp');if(!c){el.innerHTML='<h3>خصائص المقطع</h3><p class="note">اختر مقطع من الخط الزمني.</p>';return}const m=medOf(c);
  const R=(k,l,min,max,step,v,unit='')=>`<div class="fld"><label>${l}</label><output>${(+v).toFixed(step<1?2:0)}${unit}</output><input type="range" data-ck="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
  let h=`<h3>${c.track==='T'?'نص':esc(m?m.name:'')}</h3><p class="note ltr" style="text-align:right">${fmtMs(c.start)} → ${fmtMs(c.start+clen(c))} (${fmtMs(clen(c))})</p>`;
  if(c.track==='T'){const T=c.text;h+=`<textarea data-tk="s" rows="2" style="width:100%;font:inherit;background:#1b1b21;color:#ecebe6;border:1px solid #2e2e36;border-radius:10px;padding:8px">${esc(T.s)}</textarea>`+R('t.size','الحجم',2,25,.5,T.size,'%')+
    `<div class="row"><label class="note">اللون</label><input type="color" data-tk="color" value="${T.color}"></div><div class="sw" data-tsw="pos">${[['top','فوق'],['center','نص'],['bottom','تحت']].map(([v,l])=>`<button data-v="${v}" class="${T.pos===v?'sel':''}">${l}</button>`).join('')}</div>
    <div class="sw" data-tsw="style" style="margin-top:6px">${[['shadow','ظل'],['box','خلفية'],['outline','إطار'],['plain','بدون']].map(([v,l])=>`<button data-v="${v}" class="${T.style===v?'sel':''}">${l}</button>`).join('')}</div>`+R('out','المدة',.5,30,.1,c.out-c.in,' ث')}
  else{if(m&&m.kind!=='image')h+=R('vol','الصوت',0,2,.01,c.vol??1,'x');if(m&&m.kind!=='audio')h+=`<div class="sw" data-csw="fit">${[['contain','احتواء'],['cover','ملء الشاشة']].map(([v,l])=>`<button data-v="${v}" class="${c.fit===v?'sel':''}">${l}</button>`).join('')}</div>`;
    if(c.track==='V2')h+=R('op','الشفافية',0,1,.01,c.op??1);if(m&&m.kind!=='image')h+=R('speed','السرعة',.25,4,.05,c.speed||1,'x');if(m&&m.kind==='image')h+=R('out','المدة',.5,60,.1,c.out-c.in,' ث')}
  h+=R('fi','تلاشي دخول',0,5,.05,c.fi||0,' ث')+R('fo','تلاشي خروج',0,5,.05,c.fo||0,' ث');el.innerHTML=h}
$('#mtInsp').addEventListener('pointerdown',e=>{if(e.target.matches('input[type=range],textarea,input[type=color]'))mtSnap()});
$('#mtInsp').addEventListener('input',e=>{const c=MT.clips.find(c=>c.id===MT.sel);if(!c)return;const t=e.target;
  if(t.dataset.ck){const k=t.dataset.ck,v=+t.value;if(k==='t.size')c.text.size=v;else if(k==='out')c.out=c.in+v;else if(k==='speed'){c.speed=v}else c[k]=v;t.previousElementSibling.textContent=v.toFixed(+t.step<1?2:0)}
  else if(t.dataset.tk){c.text[t.dataset.tk]=t.value}tlDraw();mtRender();if(MT.playing)mtSync(true)});
$('#mtInsp').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const c=MT.clips.find(c=>c.id===MT.sel);if(!c)return;mtSnap();const g=b.parentElement;if(g.dataset.tsw)c.text[g.dataset.tsw]=b.dataset.v;else if(g.dataset.csw)c[g.dataset.csw]=b.dataset.v;mtInsp();mtRender()});
/* transport */
let mtRaf=0;function mtSeek(){mtSync(false);tlDraw();mtRender()}
function mtPlay(){if(MT.playing){mtPause();return}if(!MT.clips.length)return;mtAudio();if(MT.t>=mtEnd()-.02)MT.t=0;MT.playing=true;MT.ac0=AC.currentTime;MT.t0=MT.t;$('#mtPlay').textContent='⏸';mtSync(true);
  const loop=()=>{if(!MT.playing)return;MT.t=MT.t0+(AC.currentTime-MT.ac0);if(MT.t>=mtEnd()){MT.t=mtEnd();mtPause();if(MT.exp)mtExpDone();return}mtSync(true);mtRender();if(MT.exp)mtExpFrame();
    const px=ttx(MT.t);if(px>tlCv.width*.95){MT.x0=MT.t-(tlCv.width*.1)/(MT.pps*TD)}tlDraw();$('#mtBar i').style.width=MT.exp?(MT.t/mtEnd()*100)+'%':'0';mtRaf=requestAnimationFrame(loop)};mtRaf=requestAnimationFrame(loop)}
function mtPause(){MT.playing=false;cancelAnimationFrame(mtRaf);CEL.forEach(r=>r.el.pause());$('#mtPlay').textContent='▶';tlDraw();mtRender()}
$('#mtPlay').onclick=mtPlay;$('#mtStop').onclick=()=>{mtPause();MT.t=0;mtSeek()};
/* export */
function mtExpFrame(){const e=MT.exp;e.x.save();mtDrawTo(e.x,MT.W,MT.H,MT.t);e.x.restore();if(e.track&&e.track.requestFrame)e.track.requestFrame()}
async function mtExport(){if(!MT.clips.length){toast('أضف مقاطع أول');return}const mime=pickMime();if(!mime||!window.MediaRecorder){toast('المتصفح ما يدعم تصدير الفيديو');return}mtPause();const a=mtAudio();
  const cv2=document.createElement('canvas');cv2.width=MT.W;cv2.height=MT.H;const x=cv2.getContext('2d',{alpha:false});const vs=cv2.captureStream(MT.fps);const st=new MediaStream([...vs.getVideoTracks(),...a.dest.stream.getAudioTracks()]);
  const px=MT.W*MT.H,br=Math.round(Math.min(60e6,px*MT.fps*.12));let mr;try{mr=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:br,audioBitsPerSecond:mime.includes('opus')?510000:320000})}catch(e){try{mr=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:br,audioBitsPerSecond:320000})}catch(e2){mr=new MediaRecorder(st)}}
  const chunks=[];mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};MT.exp={mr,x,cv:cv2,chunks,track:vs.getVideoTracks()[0],cancel:false};
  $('#mtBar').hidden=false;$('#mtCancel').hidden=false;$('#mtExport').disabled=true;$('#mtExpInfo').textContent=`أصدّر ${MT.W}×${MT.H} · ${MT.fps} فريم… خلّ الصفحة مفتوحة وقدامك`;
  MT.t=0;mtSync(false);await new Promise(r=>setTimeout(r,400));mtExpFrame();mr.start(500);mtPlay()}
function mtExpDone(){const e=MT.exp;if(!e)return;MT.exp=null;$('#mtCancel').hidden=true;$('#mtExport').disabled=false;
  setTimeout(()=>{e.mr.onstop=()=>{$('#mtBar').hidden=true;if(e.cancel){$('#mtExpInfo').textContent='انلغى التصدير';return}const blob=new Blob(e.chunks,{type:e.mr.mimeType});$('#mtExpInfo').textContent=`خلص ✓ الحجم ${(blob.size/1048576).toFixed(1)}MB`;
    saveFile('مونتاج-'+new Date().toISOString().slice(0,10)+(blob.type.includes('mp4')?'.mp4':'.webm'),blob);mtAddBlob(blob,'المونتاج المصدّر','video')};e.mr.stop()},300)}
$('#mtExport').onclick=mtExport;$('#mtCancel').onclick=()=>{if(MT.exp){MT.exp.cancel=true;mtPause();mtExpDone()}};
/* project save/load */
$('#mtSaveP').onclick=async()=>{const meta=MT.media.map(m=>({id:m.id,name:m.name,kind:m.kind}));for(const m of MT.media)await IDB.put('mtm:'+m.id,m.blob);const ok=await IDB.put('mtproj',{clips:MT.clips,meta,res:$('#mtRes').value,fps:MT.fps,chain:MT.chain,vol:MT.vol});toast(ok?'انحفظ المشروع ✓':'ما قدرنا نحفظ')};
$('#mtLoadP').onclick=async()=>{const p=await IDB.get('mtproj');if(!p){toast('ما فيه مشروع محفوظ');return}mtPause();MT.media=[];CEL.forEach(r=>r.el.pause());CEL.clear();
  for(const mm of p.meta){const b=await IDB.get('mtm:'+mm.id);if(!b)continue;const m=await mtAddBlob(b,mm.name,mm.kind);if(m){const old=mm.id;p.clips.forEach(c=>{if(c.mid===old)c.mid=m.id})}}
  MT.clips=p.clips.filter(c=>c.track==='T'||MT.media.some(m=>m.id===c.mid));$('#mtRes').value=p.res;mtSetRes();MT.fps=p.fps;$('#mtFps').value=p.fps;MT.chain.splice(0,MT.chain.length,...(p.chain||[]));MT.vol=p.vol||1;mtRackBuild();MT.undo=[];MT.redo=[];mtFit();mtAfter();toast('انفتح المشروع ✓')};
document.addEventListener('etab',e=>{if(e.detail==='mont')setTimeout(()=>{tlResize();mtSetRes()},20)});
mtBin();
