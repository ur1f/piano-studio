/* ---------- sheet music that follows the playing (OpenSheetMusicDisplay, BSD-3) ---------- */
const SHEET={osmd:null,id:null,on:store.get('sheetOn',false),frac:store.get('sheetFrac',.36),ms:[],busy:false,lastX:-1,err:''};
function sheetH(){const st=$('#stage');if(!SHEET.on||!st||st.classList.contains('recmode'))return 0;if(SHEET.empty)return 38;return Math.round(st.getBoundingClientRect().height*SHEET.frac)}
function sheetEmpty(on){if(SHEET.empty===on)return;SHEET.empty=on;$('#sheetBox').classList.toggle('empty',on);sheetBoxShow()}
async function sheetXml(it){if(it.sp==null)return null;await loadScript('shp'+String(it.sp).padStart(2,'0')+'.js');const b64=(window.SHP||{})[it.id];if(!b64)return null;
  const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const ds=new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));return await new Response(ds).text()}
function sheetBoxShow(){const b=$('#sheetBox');b.hidden=!SHEET.on;b.style.height=sheetH()+'px';$('#stSheet').classList.toggle('sel',SHEET.on);try{layout()}catch(e){}}
async function sheetLoad(force){if(!SHEET.on)return;const lib=SONG.lib;const inner=$('#sheetInner'),info=$('#sheetInfo');$('#sheetHi').style.cssText='display:none';$('#sheetLine').style.cssText='display:none';SHEET._k=-1;
  if(!lib){inner.innerHTML='';info.textContent='الشيت يطلع لمعزوفات المكتبة. اختر معزوفة من صفحة المعزوفات.';SHEET.id=null;SHEET.ms=[];sheetEmpty(true);return}
  const key=lib.id;if(SHEET.id===key&&!force)return;const it=LIBX.byId[key];if(!it){return}
  if(it.sp==null){inner.innerHTML='';info.textContent='ما عندي شيت لهالمعزوفة.';SHEET.id=key;SHEET.ms=[];sheetEmpty(true);return}sheetEmpty(false);
  SHEET.busy=true;info.textContent='أجهّز الشيت…';inner.innerHTML='';SHEET.ms=[];SHEET.id=key;
  try{await loadScript('osmd.js');const xml=await sheetXml(it);if(!xml)throw new Error('no sheet');if(SHEET.id!==key)return;
    const o=new opensheetmusicdisplay.OpenSheetMusicDisplay(inner,{autoResize:false,backend:'svg',drawTitle:false,drawSubtitle:false,drawComposer:false,drawLyricist:false,drawPartNames:false,drawPartAbbreviations:false,drawCredits:false,drawMeasureNumbers:true,renderSingleHorizontalStaffline:true,drawingParameters:'compacttight',followCursor:false,coloringMode:0});
    await o.load(xml);if(SHEET.id!==key)return;o.zoom=S.sheetZoom||.85;o.render();SHEET.osmd=o;sheetMeasure();
    const nm=SHEET.ms.length,ns=(SONG.meas||[]).length;info.textContent=(lib.v&&lib.v!=='full'?'الشيت للنسخة الكاملة · ':'')+nm+' مازورة · اضغط على أي مازورة تبدأ منها';
    if(ns&&Math.abs(nm-ns)>1)console.warn('sheet measures',nm,'notes measures',ns)}
  catch(e){console.warn(e);info.textContent='ما قدرت أعرض الشيت لهالمعزوفة.';inner.innerHTML='';SHEET.ms=[];sheetEmpty(true)}finally{SHEET.busy=false;SHEET.lastX=-1}}
/* x range and vertical span of every measure, in pixels inside #sheetInner */
function sheetMeasure(){const o=SHEET.osmd;if(!o)return;const z=o.zoom*10,ML=o.GraphicSheet.MeasureList;const out=[];
  for(let i=0;i<ML.length;i++){const st=(ML[i]||[]).filter(Boolean);if(!st.length)continue;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    st.forEach(g=>{const p=g.PositionAndShape;const ax=p.AbsolutePosition.x,ay=p.AbsolutePosition.y;x0=Math.min(x0,ax+p.BorderLeft);x1=Math.max(x1,ax+p.BorderRight);y0=Math.min(y0,ay+p.BorderTop);y1=Math.max(y1,ay+p.BorderBottom)});
    out.push({x0:x0*z,x1:x1*z,y0:y0*z-6,y1:y1*z+6})}SHEET.ms=out}
/* follow the song: highlight the bar, slide a line through it, keep it in view */
function sheetFollow(){if(!SHEET.on||!SHEET.ms.length||!SONG.notes.length)return;const M=SONG.meas||[];if(!M.length)return;const t=SONG.time-avLag();
  let i=0;while(i+1<M.length&&M[i+1]<=t)i++;if(t<M[0])i=0;const a=M[i],b=M[i+1]??(SONG.end+.5);const f=Math.max(0,Math.min(1,(t-a)/Math.max(.05,b-a)));
  const MAP=SONG.measMap&&SONG.measMap.length===M.length?SONG.measMap:null,nPr=MAP?Math.max(...MAP)+1:M.length;
  if(Math.abs(SHEET.ms.length-nPr)>1){if(!SHEET.mis){SHEET.mis=1;$('#sheetHi').style.display='none';$('#sheetLine').style.display='none';$('#sheetInfo').textContent='ترتيب التكرار بهالتسجيل يختلف عن الشيت، فما أقدر أتابع المازورة. بدّل «الأداء» إلى «تعبيري» عشان يمشي معك.'}return}if(SHEET.mis){SHEET.mis=0;SHEET._k=-1}
  const k=Math.min(MAP?MAP[i]:i,SHEET.ms.length-1),m=SHEET.ms[k];if(!m)return;const lx=m.x0+(m.x1-m.x0)*f;
  const hi=$('#sheetHi'),ln=$('#sheetLine'),sc=$('#sheetScroll');
  if(SHEET._k!==k){SHEET._k=k;hi.style.cssText=`left:${m.x0}px;top:${m.y0}px;width:${m.x1-m.x0}px;height:${m.y1-m.y0}px`}
  ln.style.cssText=`left:${lx}px;top:${m.y0}px;height:${m.y1-m.y0}px`;
  const want=lx-sc.clientWidth*.3;if(Math.abs(sc.scrollLeft-want)>2&&!SHEET.drag)sc.scrollLeft+= (want-sc.scrollLeft)*(SONG.playing?.18:1)}
function sheetClick(e){if(!SHEET.ms.length)return;const r=$('#sheetInner').getBoundingClientRect();const x=e.clientX-r.left;const k=SHEET.ms.findIndex(m=>x>=m.x0&&x<=m.x1);if(k<0)return;const M=SONG.meas||[];const MAP=SONG.measMap&&SONG.measMap.length===M.length?SONG.measMap:null;let j=k;if(MAP){const occ=MAP.map((x,i)=>x===k?i:-1).filter(i=>i>=0);if(!occ.length)return;j=occ.find(i=>M[i]>=SONG.time-.05)??occ[0]}if(M[j]==null)return;songReset(Math.max(0,M[j]-.05));SHEET._k=-1;sheetFollow()}
(()=>{$('#stSheet').onclick=()=>{SHEET.on=!SHEET.on;store.set('sheetOn',SHEET.on);sheetBoxShow();if(SHEET.on)sheetLoad()};
  $('#sheetInner').addEventListener('click',sheetClick);
  $('#sheetZoomIn').onclick=()=>{S.sheetZoom=Math.min(1.6,(S.sheetZoom||.85)+.1);saveS();sheetLoad(true)};$('#sheetZoomOut').onclick=()=>{S.sheetZoom=Math.max(.45,(S.sheetZoom||.85)-.1);saveS();sheetLoad(true)};
  $('#sheetTall').onclick=()=>{SHEET.frac=SHEET.frac>.5?.3:SHEET.frac>.34?.62:.44;store.set('sheetFrac',SHEET.frac);sheetBoxShow()};
  const sc=$('#sheetScroll');sc.addEventListener('pointerdown',()=>{SHEET.drag=true});addEventListener('pointerup',()=>{setTimeout(()=>SHEET.drag=false,1500)});
  sheetBoxShow()})();
window.sheetLoad=sheetLoad;
Object.assign(window.__dbg,{BUS,songReset,SHEET});
