/* ================= big library: catalog + lazy note packs + versions ================= */
const TY={c:'كلاسيك',r:'راغتايم',h:'كورالات باخ (قراءة)',f:'ألحان شعبية',s:'أغاني وأفلام',e:'تمارين تقنية'};
const LVN={1:'مبتدئ',2:'بعد البداية',3:'متوسط',4:'متوسط متقدم',5:'متقدم'};
const VERS={mel:'اللحن بس',easy:'سهلة',mid:'متوسطة',full:'الأصلية'};
const LIBX={p:null,packs:{},items:[],byId:{}};
function libLoad(){if(LIBX.items.length)return Promise.resolve();return LIBX.p||(LIBX.p=(window.LIBCAT?Promise.resolve():loadScript('libcat.js')).then(()=>{
  const cat=window.LIBCAT.items.map(x=>({...x,lib:1}));
  /* curated texts win for pieces we wrote about by hand */
  PIECES.forEach(p=>{const id=p.demo&&OLD2LIB_[p.demo];const it=id&&cat.find(x=>x.id===id);if(it){it.why=p.why;it.tips=[p.tip,...(it.tips||[])].slice(0,3);it.sk=[...new Set([...p.sk,...it.sk])].slice(0,5);it.ar=p.ar||it.ar}});
  const songs=PIECES.filter(p=>!p.demo||!OLD2LIB_[p.demo]).filter(p=>p.demo!=='ode'&&p.demo!=='twinkle'&&p.ty!=='e').map((p,i)=>({id:'cur-'+i,t:p.t,ar:p.ar,by:p.by,ty:p.ty,lv:[0,1,3,4][p.lv]||p.lv,sk:p.sk,why:p.why,tips:[p.tip],d:'',lib:0,cur:1}));
  const base=[{id:'demo:ode',t:'Ode to Joy (in C)',ar:'نشيد الفرح',by:'بيتهوفن',ty:'c',lv:1,sk:['rh','rd'],d:'خمس نوتات بوضعية C بدون تحريك اليد، واليسار جذر الكورد.',tips:['ابدأ باليمين بس، وبعدين ضيف اليسار.'],lib:2,h:2,k:'C الكبير',dur:40},
    {id:'demo:twinkle',t:'Twinkle Twinkle Little Star',ar:'نجمة صغيرة',by:'تراثي',ty:'f',lv:1,sk:['rh','rhy'],d:'لحن قصير يعلمك القفزة من C إلى G والعد المنتظم.',tips:['عدّ بصوت عالي 1-2-3-4.'],lib:2,h:2,k:'C الكبير',dur:30}];
  LIBX.items=[...base,...GENEX,...cat,...songs];LIBX.items.forEach(x=>LIBX.byId[x.id]=x)}))}
function libPack(i){const n='libp'+String(i).padStart(2,'0')+'.js';return LIBX.packs[i]||(LIBX.packs[i]=loadScript(n).catch(e=>{LIBX.packs[i]=null;throw e}))}
async function libNotes(id){await libLoad();const it=LIBX.byId[id];if(!it)throw new Error('ما لقيت المعزوفة');
  if(it.gen)return it.gen();
  await libPack(it.p);const b=LIBP[id],q=LIBCAT.tpq,e=b.e,notes=[];let t=0;
  for(let i=0;i<e.length;i+=4){t+=e[i];const hf=e[i+3];notes.push({m:e[i+2],t:t/q,d:e[i+1]/q,h:hf>=8?'L':'R',f:(hf&7)||undefined,i:notes.length})}
  return {notes:libTidy(notes,1/q),meas:b.m.map(x=>x/q),bpm:it.bpm,tm:b.tm?b.tm.map(([k,v])=>[k/q,v]):null}}
/* two voices sharing a notehead (or both hands on one key) were stored as two notes: the key was struck twice at once, a «miss» for
   the coach when you pressed it once, and a doubled attack. 664 library pieces had them. One note stays: the longer. */
function libDedupe(N,tick){const by=new Map();let dup=false;N.forEach(n=>{const k=Math.round(n.t/tick)+'|'+n.m,o=by.get(k);if(!o)by.set(k,n);else{dup=true;if(n.d>o.d){by.set(k,n);n._keep=1;o._drop=1}else n._drop=1}});
  if(!dup)return N;const out=N.filter(n=>!n._drop);out.forEach(n=>{delete n._keep});N.forEach(n=>{delete n._drop});return out}
/* a few scores carry leftovers one tick long (1/48 of a beat): a second copy of a chord note that is already there, or a chord note
   that lost its length. They showed up as a quick touch that vanishes, sometimes in the wrong hand. The copy goes; a lone chord
   note joins the chord it sits in (its length and hand). Fast runs written that short (a cadenza) stay as they are. */
function libTidy(N,tick){N=libDedupe(N,tick);const tiny=n=>n.d<=tick+1e-6;if(!N.some(tiny))return N;const by=new Map();N.forEach(n=>{const k=Math.round(n.t/tick);if(!by.has(k))by.set(k,[]);by.get(k).push(n)});
  const was=new Set(N.filter(tiny));const near=(n,dk)=>{const o=[];for(let k=-dk;k<=dk;k++)(by.get(Math.round(n.t/tick)+k)||[]).forEach(x=>o.push(x));return o};const drop=new Set();
  N.forEach(n=>{if(!was.has(n))return;const at=near(n,1);if(at.some(x=>x!==n&&x.m===n.m&&!tiny(x))){drop.add(n);return}
    const run=near(n,3).some(x=>x!==n&&tiny(x)&&Math.abs(x.t-n.t)>tick/2);if(run)return;
    const ch=at.filter(x=>x!==n&&!tiny(x)&&Math.abs(x.t-n.t)<tick/2);if(ch.length>=2){const hs={};ch.forEach(x=>hs[x.h]=(hs[x.h]||0)+1);const h=(hs.L||0)>=(hs.R||0)?'L':'R';const same=ch.filter(x=>x.h===h);
      const lo=Math.min(...same.map(x=>x.m)),hi=Math.max(...same.map(x=>x.m));if(n.m>=lo-12&&n.m<=hi+12){n.d=Math.min(...same.map(x=>x.d));n.h=h;n.f=undefined}}});
  /* two tiny copies on the same key at the same moment (both hands): keep one */
  const seen=new Set();N.forEach(n=>{if(!was.has(n)||drop.has(n))return;const k=Math.round(n.t/tick)+'|'+n.m;if(seen.has(k))drop.add(n);else seen.add(k)});
  return drop.size?N.filter(n=>!drop.has(n)):N}
/* simpler versions made from the real score */
function verNotes(N,meas,v){if(v==='full'||!N.some(n=>n.h==='L'))return v==='mel'?libTopLine(N.filter(n=>n.h==='R')):N.map(n=>({...n}));
  const R=N.filter(n=>n.h==='R'),L=N.filter(n=>n.h==='L');
  const grp=a=>{const g=new Map();a.forEach(n=>{const k=Math.round(n.t*96);if(!g.has(k))g.set(k,[]);g.get(k).push(n)});return [...g.values()].sort((x,y)=>x[0].t-y[0].t)};
  const end=Math.max(...N.map(n=>n.t+n.d));
  let rh=v==='mid'?grp(R).flatMap(g=>g.sort((a,b)=>b.m-a.m).slice(0,2)):libTopLine(R);
  rh=rh.map(n=>({...n,f:v==='mid'?n.f:undefined}));
  const lh=[];const M=meas&&meas.length>1?meas:[...Array(Math.ceil(end/4))].map((_,i)=>i*4);
  if(v==='mel')return rh;
  if(v==='easy'){M.forEach((s,i)=>{const e=M[i+1]??end;const inB=L.filter(n=>n.t>=s-1e-3&&n.t<e-1e-3);if(!inB.length)return;const first=Math.min(...inB.map(n=>n.t));const len=e-first;
      const half=len>=3.9&&inB.some(n=>Math.abs(n.t-(s+len/2))<.05);const pts=half?[first,s+len/2]:[first];
      pts.forEach((p,k)=>{const near=inB.filter(n=>n.t>=p-1e-3&&n.t<p+.3);if(!near.length)return;lh.push({m:Math.min(...near.map(n=>n.m)),t:p,d:((pts[k+1]??e)-p)*.97,h:'L'})})})}
  else{let last=-9;grp(L).forEach(g=>{const n=g.reduce((a,b)=>b.m<a.m?b:a);if(n.t-last>=.98){lh.push({...n,f:undefined});last=n.t}});lh.forEach((n,i)=>{const nx=lh[i+1];n.d=Math.max(n.d,Math.min(2,(nx?nx.t:n.t+n.d)-n.t)*.97)})}
  return [...rh,...lh].sort((a,b)=>a.t-b.t||a.m-b.m)}
function libTopLine(R){const g=new Map();R.forEach(n=>{const k=Math.round(n.t*96);const c=g.get(k);if(!c||n.m>c.m)g.set(k,n)});const out=[...g.values()].sort((a,b)=>a.t-b.t).filter(n=>n.d>=.12);
  return out.map((n,i)=>({...n,h:'R',d:Math.min(n.d,(out[i+1]?out[i+1].t-n.t:n.d)+.001)}))}
function estLv(ns,bpm){if(!ns.length)return 1;const sp=60/bpm,on=[...new Set(ns.map(n=>Math.round(n.t*96)))].sort((a,b)=>a-b).map(x=>x/96*sp),dur=Math.max(1,(ns[ns.length-1].t)*sp);
  const c=[];let j=0;on.forEach((t,i)=>{while(t-on[j]>4)j++;c.push(i-j+1)});c.sort((a,b)=>a-b);const nps=c[Math.floor(c.length*.8)]/4;
  const g=new Map();ns.forEach(n=>{const k=n.h+Math.round(n.t*96);g.set(k,(g.get(k)||0)+1)});const ch3=[...g.values()].filter(x=>x>=3).length/g.size;const two=ns.some(n=>n.h==='L');
  const s=.62*Math.min(nps,14)+.25*Math.min(on.length/dur,10)+2.2*ch3+(two?1.3:-1);return 1+[3.2,5.2,8.2,12.5].filter(x=>s>x).length}
async function playLib(id,v,opt){const stay=opt&&opt.stay;if(id.startsWith('demo:')){if(!stay)location.hash='#studio';await loadDemo(id.slice(5));SONG.lib={id,v:'full'};return}
  if(!stay)location.hash='#studio';msg('أجهّز النوتات…',8000);let r;try{r=await libNotes(id)}catch(e){msg('ما قدرت أحمّل النوتات. تأكد من الاتصال وجرّب مرة ثانية',5000);return}
  const it=LIBX.byId[id];v=v||'full';const H=await humData(it);const pm=perfMode(it,H);if(pm[0]==='h'&&H&&H.own)r=ownNotes(H.own,r.bpm);
  let ns=verNotes(r.notes,r.meas,v);if(v!=='full')ns=ns.map(n=>({...n,simp:1}));const keepRate=SONG.rate;let E;
  if(pm[0]==='h'&&H&&H.p[+pm.slice(1)])E=expressHuman(ns,r.meas,H.p[+pm.slice(1)],it);
  else if(pm==='model')E=expressModel(ns,r.meas,r.bpm,it);
  else{const sb=60/r.bpm;E={notes:ns.map(n=>({...n,t:n.t*sb,d:Math.max(.06,n.d*sb*.95),v:.7})),meas:r.meas.map(b=>b*sb),ped:[]}}
  if(r.tm&&!(pm[0]==='h'&&H&&H.p[+pm.slice(1)]))E=libTempoWarp(E,r.tm,r.bpm);
  const t0=Math.min(...E.notes.map(n=>n.t)),off=1-Math.min(t0,E.meas[0]??t0);
  {const km=(it.k||'').match(/^([A-G])(#|b)?/);if(km){const pc=({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[km[1]]+(km[2]==='#'?1:km[2]==='b'?-1:0)+12)%12;SONG._keyHint=/الصغير/.test(it.k)?(pc+3)%12:pc}}
  SONG._meas=E.meas.map(b=>b+off);SONG._ped=(E.ped||[]).map(p=>({...p,t:p.t+off}));SONG._soft=(E.soft||[]).map(p=>({...p,t:p.t+off}));SONG._perf={mode:pm,human:H?H.p.map(p=>p.who):[]};SONG._lib={id,v};
  setSong(E.notes.map(n=>({m:n.m,t:n.t+off,d:n.d,h:n.h,f:n.f,v:n.v})),(it.ar||it.t)+(v!=='full'?' · '+VERS[v]:''));
  if(SONG.lib&&SONG.lib.id===id&&keepRate)SONG.rate=keepRate;
  DEMOS[id]={name:it.ar||it.t,bpm:r.bpm,n:r.notes.map(n=>[n.m,n.t,n.d,n.h,n.f]),meas:r.meas,lib:1};
  const rec=(store.get('libRecent',[])||[]).filter(x=>x.id!==id);rec.unshift({id,n:it.ar||it.t,v,at:Date.now()});store.set('libRecent',rec.slice(0,15));fillSongSel();
  const sel=$('#stSong');let o=sel.querySelector('option[value="lib@cur"]');if(!o){o=document.createElement('option');o.value='lib@cur';sel.insertBefore(o,sel.children[1])}o.textContent='الحين: '+(it.ar||it.t)+(v!=='full'?' · '+VERS[v]:'');sel.value='lib@cur';
  updVerUI(it,r)}
window.playLib=playLib;
/* recordings whose repeats differ from the library score bring their own score notes */
/* a score that changes tempo (a slow introduction, then the Allegro): the expression is made on one steady clock, then every time
   is moved onto the score's own tempo map, so each part plays at its written speed. Before, the whole piece ran at its first tempo. */
function libTempoWarp(E,tm,bpm){const sb=60/bpm,S=[];let s=0;tm.forEach(([q,b],k)=>{if(k)s+=(q-tm[k-1][0])*60/tm[k-1][1];S.push(s)});
  const sec=x=>{const b=x/sb;let k=0;while(k+1<tm.length&&tm[k+1][0]<=b)k++;if(b<tm[0][0])return b*60/tm[0][1];return S[k]+(b-tm[k][0])*60/tm[k][1]};
  const mv=a=>(a||[]).map(p=>({...p,t:sec(p.t)}));
  return {...E,notes:E.notes.map(n=>{const t=sec(n.t);return {...n,t,d:Math.max(.04,sec(n.t+n.d)-t)}}),meas:(E.meas||[]).map(sec),ped:mv(E.ped),soft:mv(E.soft)}}
function ownNotes(o,bpm){const e=o.e,notes=[];let t=0;for(let i=0;i<e.length;i+=4){t+=e[i];notes.push({m:e[i+2],t:t/48,d:e[i+1]/48,h:e[i+3]>=8?'L':'R',i:notes.length})}return {notes,meas:o.m.map(x=>x/48),bpm}}
/* how the piece is played back: a real pianist, the expression model, or flat */
function perfMode(it,H){const all=store.get('perfMode',{});let m=all[it.id]||store.get('perfDef','auto');if(m==='auto')m=H&&H.p.length?'h0':'model';if(m[0]==='h'&&!(H&&H.p[+m.slice(1)]))m='model';return m}
function updPerfUI(){const w=$('#sgPerfW');const P=SONG.perf;if(!SONG.lib||!P){w.hidden=true;return}w.hidden=false;
  $('#sgPerf').innerHTML=P.human.map((who,i)=>`<option value="h${i}">عزف بشري ${P.human.length>1?(i+1)+' ':''}(${esc(who.replace(/\d+M?$/,''))})</option>`).join('')+'<option value="model">تعبيري (محسوب)</option><option value="flat">آلي (بدون تعبير)</option>';$('#sgPerf').value=P.mode}
$('#sgPerf').onchange=e=>{if(!SONG.lib)return;const all=store.get('perfMode',{});all[SONG.lib.id]=e.target.value;store.set('perfMode',all);playLib(SONG.lib.id,SONG.lib.v)};
function updVerUI(it,r){updPerfUI();const w=$('#sgVerW');if(!it||!SONG.lib){w.hidden=true;return}const two=it.h===2||(r&&r.notes.some(n=>n.h==='L'));const vs=two?['mel','easy','mid','full']:['mel','full'];
  w.hidden=false;/* a simpler version is rated against the piece's own level (how many steps easier than the original), so it is never shown
     harder than the original or on a different scale from the library */
  const lvF=r?estLv(verNotes(r.notes,r.meas,'full'),r.bpm):0;$('#sgVer').innerHTML=vs.map(k=>{const e=r?estLv(verNotes(r.notes,r.meas,k),r.bpm):0;const lv=!e?'':k==='full'?it.lv||e:it.lv?Math.max(1,Math.min(it.lv,it.lv-(lvF-e))):e;return `<option value="${k}">${VERS[k]}${lv?' · '+LVN[lv]:''}</option>`}).join('');$('#sgVer').value=SONG.lib.v}
$('#sgVer').onchange=e=>{if(SONG.lib)playLib(SONG.lib.id,e.target.value)};
async function libCoachRefs(){await libLoad().catch(()=>{});const ids=new Set((store.get('libRecent',[])||[]).map(x=>x.id));Object.entries(store.get('libStatus',{})).forEach(([k,v])=>{if(v>0)ids.add(k)});
  for(const id of [...ids].slice(0,20)){if(DEMOS[id]||id.startsWith('demo:'))continue;try{const r=await libNotes(id);const it=LIBX.byId[id];DEMOS[id]={name:it.ar||it.t,bpm:r.bpm,n:r.notes.map(n=>[n.m,n.t,n.d,n.h,n.f]),meas:r.meas,lib:1}}catch(e){}}}
window.libCoachRefs=libCoachRefs;

/* ---------- generated technique exercises (scales, arpeggios, progressions, Hanon) ---------- */
const KEYS12=['C','G','D','A','E','B','F#','Db','Ab','Eb','Bb','F'],PCN={C:0,'C#':1,Db:1,D:2,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,Ab:8,A:9,Bb:10,B:11};
const MAJ=[0,2,4,5,7,9,11,12],HMIN=[0,2,3,5,7,8,11,12];
const FING={C:[[1,2,3,1,2,3,4,5],[5,4,3,2,1,3,2,1]],G:[[1,2,3,1,2,3,4,5],[5,4,3,2,1,3,2,1]],D:[[1,2,3,1,2,3,4,5],[5,4,3,2,1,3,2,1]],A:[[1,2,3,1,2,3,4,5],[5,4,3,2,1,3,2,1]],E:[[1,2,3,1,2,3,4,5],[5,4,3,2,1,3,2,1]],F:[[1,2,3,4,1,2,3,4],[5,4,3,2,1,3,2,1]]};
function scaleNotes(root,steps,oct,fing){const b=48+root;const up=[];for(let o=0;o<oct;o++)steps.slice(0,7).forEach(s=>up.push(b+12*o+s));up.push(b+12*oct);const path=[...up,...up.slice(0,-1).reverse()];const ns=[];
  path.forEach((m,i)=>{const fr=fing?fing[0][(i<up.length?i:path.length-1-i)%7]:undefined,fl=fing?fing[1][(i<up.length?i:path.length-1-i)%7]:undefined;ns.push({m:m+12,t:i*.5,d:.48,h:'R',f:(i===up.length-1&&fing)?(oct>1?5:fing[0][7]):fr});ns.push({m,t:i*.5,d:.48,h:'L',f:(i===0||i===path.length-1)&&fing?5:fl})});return ns}
function arpNotes(root,minor,oct){const b=48+root,ch=[0,minor?3:4,7];const up=[];for(let o=0;o<oct;o++)ch.forEach(s=>up.push(b+12*o+s));up.push(b+12*oct);const path=[...up,...up.slice(0,-1).reverse()];
  return path.flatMap((m,i)=>[{m:m+12,t:i*.5,d:.48,h:'R'},{m,t:i*.5,d:.48,h:'L'}])}
function progNotes(root){const deg=[[0,4,7],[7,11,14],[9,12,16],[5,9,12]],ns=[];let t=0;for(let r=0;r<2;r++)deg.forEach(c=>{const bass=36+root+c[0]%12;ns.push({m:bass,t,d:3.9,h:'L'});
    const tri=c.map(x=>60+((root+x)%12));tri.sort((a,b)=>a-b);[0,1,2,3].forEach(k=>tri.forEach(m=>ns.push({m,t:t+k,d:.9,h:'R'})));t+=4});return ns}
function fiveNotes(root){const b=60+root,st=[0,2,4,5,7],seq=[0,1,2,3,4,3,2,1,0],ns=[];seq.forEach((k,i)=>{ns.push({m:b+st[k],t:i,d:.95,h:'R',f:k+1});ns.push({m:b-12+st[k],t:i,d:.95,h:'L',f:5-k})});return ns}
function hanon1(){const ns=[];const W=[0,2,4,5,7,9,11];const wm=i=>48+12*Math.floor(i/7)+W[((i%7)+7)%7];let t=0;
  for(let s=0;s<14;s++){[0,2,3,4,5,4,3,2].forEach((o,k)=>{const m=wm(s+o);ns.push({m:m+12,t,d:.24,h:'R',f:[1,2,3,4,5,4,3,2][k]});ns.push({m,t,d:.24,h:'L',f:[5,4,3,2,1,2,3,4][k]});t+=.25})}
  for(let s=18;s>=4;s--){[0,-2,-3,-4,-5,-4,-3,-2].forEach((o,k)=>{const m=wm(s+o);ns.push({m:m+12,t,d:.24,h:'R'});ns.push({m,t,d:.24,h:'L'});t+=.25})}
  ns.push({m:60,t,d:2,h:'R',f:1},{m:48,t,d:2,h:'L',f:5});return ns}
function albertiNotes(root){const ns=[];const prog=[[0,4,7],[5,9,12],[7,11,14],[0,4,7]];let t=0;prog.forEach(c=>{for(let r=0;r<2;r++){[0,2,1,2].forEach((k,i)=>ns.push({m:48+root%12+c[k],t:t+i*.5,d:.48,h:'L',f:[5,1,3,1][i]}));ns.push({m:72+root%12+c[2]%12,t,d:1.9,h:'R'});t+=2}});return ns}
const gx=(id,t,ar,lv,sk,d,tips,fn,bpm)=>({id:'gx-'+id,t,ar,by:'تمرين',ty:'e',lv,sk,d,tips,lib:3,h:2,bpm,gen:()=>{const n=fn();const end=Math.max(...n.map(x=>x.t+x.d));return {notes:n,meas:[...Array(Math.ceil(end/4))].map((_,i)=>i*4),bpm}}});
const GENEX=[gx('hanon1','Hanon No. 1','هانون رقم 1',2,['spd','ind'],'التمرين الأول من هانون: نفس النمط يطلع درجة درجة ويرجع. يقوي الإصبع الرابع والخامس.',['ارفع الأصابع شوي وانزل بوزن متساوي، لا تضغط بقوة.','ابدأ 60 وارفعها 4 كل يوم.'],hanon1,72)];
KEYS12.forEach((k,i)=>{const r=PCN[k];
  GENEX.push(gx('five-'+k,`Five-finger position: ${k}`,`وضعية الخمس أصابع في ${k}`,1,['rh','lh','ind'],`كل إصبع على نوتة من خمس نوتات ${k} الكبير، يطلع وينزل باليدين مع بعض.`,['اليدين يتحركون مرايا: إبهام اليمين مع خنصر اليسار.'],()=>fiveNotes(r),80));
  GENEX.push(gx('maj-'+k,`${k} major scale, 2 octaves`,`سلّم ${k} الكبير (أوكتافين)`,['C','G','F'].includes(k)?2:3,['scl','spd'],`سلّم ${k} الكبير باليدين مع بعض، أوكتافين طلوع ونزول.`,[FING[k]?'أرقام الأصابع مكتوبة على النوتات.':'انتبه لمكان مرور الإبهام تحت، وخله ناعم.','ابدأ كل يد لحالها.'],()=>scaleNotes(r,MAJ,2,FING[k]),80));
  GENEX.push(gx('min-'+k,`${k} harmonic minor scale`,`سلّم ${k} الصغير الهارموني`,3,['scl','spd'],`سلّم ${k} الصغير الهارموني: الدرجة السابعة مرفوعة نص تون فتطلع مسافة تون ونص قبل الأخيرة.`,['انتبه للمسافة الكبيرة بين الدرجة السادسة والسابعة.'],()=>scaleNotes(r,HMIN,2,null),76));
  GENEX.push(gx('arp-'+k,`${k} major arpeggio`,`أربيجيو ${k} الكبير`,3,['arp','jmp'],`نوتات كورد ${k} الكبير وحدة وحدة على أوكتافين.`,['حرّك الرسغ مع الاتجاه بدل ما تمد الأصابع.'],()=>arpNotes(r,false,2),72));
  GENEX.push(gx('arpm-'+k,`${k} minor arpeggio`,`أربيجيو ${k} الصغير`,3,['arp','jmp'],`نوتات كورد ${k} الصغير وحدة وحدة على أوكتافين.`,['نفس حركة الرسغ، وخل الإبهام يمر خفيف.'],()=>arpNotes(r,true,2),72));
  GENEX.push(gx('prog-'+k,`I–V–vi–IV in ${k}`,`تسلسل I–V–vi–IV في ${k}`,2,['chd','rhy'],`أشهر تسلسل كوردات بالأغاني في مقام ${k}: اليسار الجذر، واليمين الكورد بأربع ضربات.`,['خلّ اليمين تتحرك لأقرب وضعية للكورد الجاي (تقليبات) بدل القفز.'],()=>progNotes(r),84));
  GENEX.push(gx('alb-'+k,`Alberti bass in ${k}`,`باص ألبرتي في ${k}`,2,['lh','ind'],`نمط اليسار المشهور عند موتسارت (تحت، فوق، وسط، فوق) مع نوتات طويلة باليمين.`,['اليسار ناعم وخفيف، واللحن اللي فوق هو الأوضح.'],()=>albertiNotes(r),92))});

/* ---------- pieces page ---------- */
const LF={q:'',lv:0,ty:'',by:'',sk:new Set(),mine:'',notes:false,hum:false,sheet:false,sort:'feat',shown:30};
let libStatus=store.get('libStatus',{});
/* MuseScore: the free community versions only (type=non-official), solo, most relevant first; complexity 1-3 = easy/medium/hard.
   Names in Latin letters only (MuseScore doesn't know «بيتهوفن»). A chosen version (it.ms) goes first when we have one. */
const msQ=(it,lvl)=>{const t=it.t.replace(/\(.*?\)|«|»/g,'').trim(),by=/[a-z]/i.test(it.by||'')&&!t.toLowerCase().includes((it.by||'').toLowerCase())?' '+it.by:'';
  return 'https://musescore.com/sheetmusic?text='+encodeURIComponent((t+by).trim()+' piano')+'&type=non-official&instrumentation=114'+(lvl?'&complexity='+lvl:'')};
const msRow=it=>it.ty==='e'?'':`<div class="acts msr"><span class="note">نوتة من ميوز سكور:</span>${it.ms?`<a href="${esc(it.ms)}" target="_blank" rel="noopener" class="best">النسخة المختارة</a>`:''}<a href="${msQ(it)}" target="_blank" rel="noopener">الأشهر</a><a href="${msQ(it,1)}" target="_blank" rel="noopener">سهل</a><a href="${msQ(it,2)}" target="_blank" rel="noopener">متوسط</a><a href="${msQ(it,3)}" target="_blank" rel="noopener">متقدم</a></div>`;
const ytQ=(it,lvl)=>'https://www.youtube.com/results?search_query='+encodeURIComponent(it.t.replace(/\(.*?\)|«|»/g,'')+' '+(it.ty==='e'?'':'')+(lvl==='e'?' easy piano tutorial':lvl==='m'?' piano tutorial':' piano advanced sheet music'));
function fmtDur(s){if(!s)return '';const m=Math.floor(s/60),x=Math.round(s%60);return m+':'+String(x).padStart(2,'0')}
/* search also in English: composer names and keys ("bach g minor" finds باخ / G الصغير), every word may sit anywhere */
const LIB_EN={'باخ':'bach','بيتهوفن':'beethoven','شوبان':'chopin','موتسارت':'mozart','غريغ':'grieg','سكارلاتي':'scarlatti','سكوت جوبلن':'scott joplin','ليست':'liszt','هايدن':'haydn','شومان':'schumann','ميدتنر':'medtner','شوبرت':'schubert','تشايكوفسكي':'tchaikovsky','دفورجاك':'dvorak','كوبران':'couperin','ديبوسي':'debussy','هاندل':'handel','رخمانينوف':'rachmaninoff','رافيل':'ravel','بيتزولد':'petzold bach','باخلبل':'pachelbel','ساتي':'satie','برامز':'brahms','سكريابين':'scriabin','بالاكيريف':'balakirev','غلينكا':'glinka','بروكوفييف':'prokofiev','تراثي':'traditional folk'};
function libHayOk(it,q){if(!it._hay){const k=it.k||'';it._hay=(it.t+' '+(it.ar||'')+' '+(it.by||'')+' '+k+' '+(LIB_EN[it.by]||'')+' '+k.replace('الصغير','minor').replace('الكبير','major')).toLowerCase()}const h=it._hay;return h.includes(q)||q.split(/\s+/).every(w=>h.includes(w))}
function libFiltered(){const q=LF.q.trim().toLowerCase();let L=LIBX.items.filter(it=>(!LF.lv||it.lv===LF.lv)&&(!LF.ty||it.ty===LF.ty)&&(!LF.by||it.by===LF.by)&&(!LF.notes||it.lib)&&(!LF.hum||it.hp!=null)&&(!LF.sheet||it.sp!=null)&&[...LF.sk].every(s=>(it.sk||[]).includes(s))&&
    (!LF.mine||String(libStatus[it.id]||0)===LF.mine)&&(!q||libHayOk(it,q)));
  const rk=it=>it.lib===2||it.why?0:it.id.startsWith('mt-')?1:it.cur?2:it.ty==='e'?3:it.ty==='c'||it.ty==='r'?4:5;const S2={feat:(a,b)=>rk(a)-rk(b)||a.lv-b.lv||(a.sc||0)-(b.sc||0),easy:(a,b)=>a.lv-b.lv||(a.sc||0)-(b.sc||0),hard:(a,b)=>b.lv-a.lv||(b.sc||0)-(a.sc||0),short:(a,b)=>(a.dur||9e9)-(b.dur||9e9),name:(a,b)=>a.t.localeCompare(b.t),by:(a,b)=>(a.by||'').localeCompare(b.by||'','ar')||a.lv-b.lv};
  return L.sort(S2[LF.sort])}
function pieceCard(it){const st=libStatus[it.id]||0,two=it.h===2;const vers=it.lib?(two&&it.ty!=='e'?['mel','easy','mid','full']:['full']):[];
  return `<article class="pc" data-id="${esc(it.id)}"><div class="tags"><span class="lv lv${Math.min(3,Math.ceil(it.lv*3/5))}">${LVN[it.lv]||''}</span><span class="tag">${TY[it.ty]||''}</span>${it.k?`<span class="tag">${esc(it.k)}</span>`:''}${it.dur?`<span class="tag ltr">${fmtDur(it.dur)}</span>`:''}${it.lib?'<span class="tag full">نوتات للتدريب</span>':''}${it.hp!=null?`<span class="tag hum" title="تسجيل عازف حقيقي: قوة كل ضغطة والدواسة">عزف بشري${it.hn>1?' ×'+it.hn:''}</span>`:''}${it.sp!=null?'<span class="tag">شيت</span>':''}</div>
  <h3 class="${/[a-z]/i.test(it.t[0])?'ltr':''}" style="text-align:start">${esc(it.t)}</h3><div class="by">${esc(it.ar&&it.ar!==it.t?it.ar+' · ':'')}${esc(it.by||'')}</div>
  <p>${esc(it.why||it.d||'')}</p>${it.why&&it.d?`<p class="note" style="margin:0">${esc(it.d)}</p>`:''}${(it.tips||[]).length?`<details><summary>نصايح للتمرين</summary><ul>${it.tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>`:''}
  <div class="tags">${(it.sk||[]).map(s=>`<span class="tag">${SKILLS[s]||s}</span>`).join('')}</div>${it.lib&&window.plActs?plActs('lib:'+it.id,1):''}
  ${vers.length?`<div class="vers"><span class="note">تدرّب:</span>${vers.map(v=>`<button data-play="${v}" class="${v==='full'?'pri':''}">${VERS[v]}</button>`).join('')}</div>`:(()=>{const w=window.libSlot&&libSlot(it);return w&&w.n&&w.fn?`<div class="vers"><span class="tag full">جاهزة ✓ · ${w.n} نوتة</span><button class="pri" data-wplay="${esc(w.id)}">▶ اعزفها</button><button data-mid="1">بدّل الملف</button></div>${window.plActs?plActs('wish:'+w.id,1):''}`:`<div class="vers"><button data-mid="1">عندك ملف MIDI أو MusicXML لها؟ حطه وينحفظ</button></div>`})()}
  <div class="acts"><button class="st s${st}" data-st="1">${['＋ أتعلمها','أتعلمها','خلصتها'][st]}</button><span class="note">شرح يوتيوب:</span><a href="${ytQ(it,'e')}" target="_blank" rel="noopener">سهل</a><a href="${ytQ(it,'m')}" target="_blank" rel="noopener">متوسط</a><a href="${ytQ(it,'a')}" target="_blank" rel="noopener">متقدم</a>${it.lic?`<span class="note" title="${esc(it.lic)}" style="margin-inline-start:auto;font-size:12px">المصدر</span>`:''}</div>${msRow(it)}</article>`}
function renderLib(more){const L=libFiltered();$('#pcCount').textContent=`${L.length} معزوفة وتمرين`;if(!more)LF.shown=30;
  if(!L.length){$('#pcGrid').innerHTML='<div class="empty">ما فيه شي بهالفلاتر. جرّب تشيل مهارة أو تغيّر المستوى.</div>';$('#pcMore').hidden=true;return}
  $('#pcGrid').innerHTML=L.slice(0,LF.shown).map(pieceCard).join('');$('#pcMore').hidden=L.length<=LF.shown;$('#pcMore').textContent=`اعرض ${Math.min(30,L.length-LF.shown)} زيادة`}
function libFiltersUI(){const ch=(arr,k)=>arr.map(([v,l])=>`<button class="chipb" data-${k}="${v}">${l}</button>`).join('');
  $('#fLevel').innerHTML='<span>المستوى</span>'+ch([[0,'الكل'],...Object.entries(LVN)],'flv');$('#fType').innerHTML='<span>النوع</span>'+ch([['','الكل'],...Object.entries(TY)],'fty');
  $('#fSkill').innerHTML='<span>المهارة</span>'+ch(Object.entries(SKILLS),'fsk');$('#fMine').innerHTML='<span>قائمتي</span>'+ch([['','الكل'],['1','أتعلمها'],['2','خلصتها']],'fmi');
  const comps=[...new Set(LIBX.items.map(x=>x.by).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));$('#pcBy').innerHTML='<option value="">كل الملحنين</option>'+comps.map(c=>`<option>${esc(c)}</option>`).join('');upChips()}
function upChips(){$$('[data-flv]').forEach(b=>b.classList.toggle('sel',+b.dataset.flv===LF.lv));$$('[data-fty]').forEach(b=>b.classList.toggle('sel',b.dataset.fty===LF.ty));$$('[data-fsk]').forEach(b=>b.classList.toggle('sel',LF.sk.has(b.dataset.fsk)));$$('[data-fmi]').forEach(b=>b.classList.toggle('sel',b.dataset.fmi===LF.mine));$('#pcNotes').classList.toggle('sel',LF.notes);$('#pcHum').classList.toggle('sel',LF.hum);$('#pcSheet').classList.toggle('sel',LF.sheet)}
let libUIReady=false;async function openPieces(){if(libUIReady)return;$('#pcCount').textContent='أحمّل المكتبة…';try{await libLoad()}catch(e){$('#pcCount').textContent='ما قدرت أحمّل المكتبة. تأكد من الاتصال';return}libUIReady=true;libFiltersUI();renderLib()}
$('#pieces').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;const card=b.closest('.pc'),id=card&&card.dataset.id;
  if(d.flv!=null){LF.lv=+d.flv}else if(d.fty!=null){LF.ty=d.fty}else if(d.fsk!=null){LF.sk.has(d.fsk)?LF.sk.delete(d.fsk):LF.sk.add(d.fsk)}else if(d.fmi!=null){LF.mine=d.fmi}
  else if(b.id==='pcNotes'){LF.notes=!LF.notes}else if(b.id==='pcHum'){LF.hum=!LF.hum}else if(b.id==='pcSheet'){LF.sheet=!LF.sheet}else if(b.id==='pcMore'){LF.shown+=30;renderLib(true);return}
  else if(d.st&&id){libStatus[id]=((libStatus[id]||0)+1)%3;store.set('libStatus',libStatus);b.className='st s'+libStatus[id];b.textContent=['＋ أتعلمها','أتعلمها','خلصتها'][libStatus[id]];return}
  else if(d.play&&id){playLib(id,d.play);return}else if(d.mid){if(window.libAttach)libAttach(id);else{location.hash='#studio';setTimeout(()=>$('#stMidFile').click(),80)}return}else if(d.wplay){const w=window.__wish&&__wish.WISH.find(x=>x.id===d.wplay);if(w)wishPlay(w);return}else return;upChips();renderLib()});
$('#pcSearch').addEventListener('input',e=>{LF.q=e.target.value;clearTimeout(LF.tm);LF.tm=setTimeout(()=>renderLib(),150)});
$('#pcBy').onchange=e=>{LF.by=e.target.value;renderLib()};$('#pcSort').onchange=e=>{LF.sort=e.target.value;renderLib()};
new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)&&!$('#pcMore').hidden&&$('#pieces').classList.contains('show')){LF.shown+=30;renderLib(true)}},{rootMargin:'600px'}).observe($('#pcMore'));
document.addEventListener('page',e=>{if(e.detail==='pieces')openPieces()});if(location.hash==='#pieces')openPieces();
window.verNotesX=verNotes;
window.LIBXd=LIBX;
window.libNotesX=libNotes;
