/* ---------- «راجع عزفتي»: your take plays in the studio with its slips marked. The sure ones are fixed as it passes them; at a
   doubtful one it stops and asks (you can hear it as you played it and as it would be fixed). At the end: a clean copy of the
   recording, ready for «اصنع فيديو» so the external piano plays it again clean. The engine is FIXE (fixeng.js). ---------- */
const FX={on:false,r:null,take:null,cases:[],ref:'',mode:'',timer:null,ask:null,aud:[],OFF:1,summary:false};
const fxDesc=c=>{if(c.kind==='pedal')return c.what==='tap'?'دعسة بدال سريعة جدًا، غالبًا بالغلط. أشيلها؟':'البدال ماسك والكورد تغيّر، فالصوت يتداخل. أرفع البدال وأرجعه هنا؟';
  if(c.kind==='missed')return `فيه نوتة مكتوبة هنا (${c.name}) ما عزفتها. أضيفها؟`;
  if(c.fix.do==='replace')return `عزفت ${c.name} والمكتوب ${c.fix.name}. أصلّحها؟`;
  if(c.reasons.includes('double'))return `ضغطت ${c.name} مرتين ورا بعض. أشيل الثانية؟`;
  if(c.reasons.includes('neighbour'))return `لمست ${c.name} مع المفتاح اللي جنبه. أشيلها؟`;
  if(c.reasons.includes('shape'))return `نوتة ${c.name} شكلها ضغطة بالغلط (خفيفة وقصيرة وما تشبه اللي حولها). أشيلها؟`;
  return `نوتة ${c.name} زايدة، مو في النوتة. أشيلها؟`};
const fxShort=c=>c.kind==='pedal'?(c.what==='tap'?'دعسة بدال بالغلط':'رفعة بدال'):c.kind==='missed'?`نوتة ناقصة ${c.name}`:c.fix.do==='replace'?`${c.name} ← ${c.fix.name}`:`${c.name} زايدة`;
const fxTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
/* reference: the song that was open when you recorded, your «أغانيي» scores, then the library */
async function fxRefs(take,r){const out=[];try{const s=await IDB.get(r.id+':ref');if(s&&s.n&&s.n.length)out.push({name:s.name||'الأغنية اللي كانت مفتوحة',notes:s.n.map(([t,m,d,h])=>({b:t,m,d,h}))})}catch(e){}
  try{if(typeof WISH!=='undefined'){const q=FIXE.takeGrams(take),sc=[];for(const w of WISH){const vs=typeof wishVers==='function'?wishVers(w):[];const k=vs[0]?vs[0].k:(w.fn?'wish:'+w.id:null);if(!k)continue;
      try{let N=FX.wcache&&FX.wcache.get(k);if(!N){const d=await IDB.get(k);if(!d||!d.buf)continue;const p=await wishParse(d.name,d.buf);N=p.notes.map(n=>({b:n.t,m:n.m,d:n.d,h:n.h||(n.m<60?'L':'R')})).sort((a,b)=>a.b-b.b||a.m-b.m);(FX.wcache||(FX.wcache=new Map())).set(k,N)}
        const g=FIXE.takeGrams({notes:N.map((n,i)=>({id:i,t:n.b,m:n.m,v:64,d:n.d,off:n.b+n.d}))});let hit=0;q.forEach(x=>{if(g.has(x))hit++});sc.push({ws:hit/Math.max(1,q.size),name:w.t,notes:N})}catch(e){}}
    sc.sort((a,b)=>b.ws-a.ws).slice(0,2).filter(x=>x.ws>.12).forEach(x=>out.push(x))}}catch(e){console.warn('fx wish',e)}
  try{await loadScript('libidx.js');if(!FX.idx){const X=window.LIBIDX,b=s=>{const r=atob(s),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u.buffer};FX.idx={ids:X.ids,g:new Uint16Array(b(X.g)),off:new Uint32Array(b(X.off))}}
    const g=FIXE.identify(take,FX.idx,5);for(const x of g){try{const L=await libNotes(x.id),it=LIBX.byId[x.id];out.push({name:it?(it.ar||it.t):x.id,id:x.id,s:x.s,notes:L.notes.map(n=>({b:n.t,m:n.m,d:n.d,h:n.h})).sort((a,b)=>a.b-b.b||a.m-b.m)})}catch(e){}}}catch(e){console.warn('fx lib',e)}
  return out}
/* in words, why the model thinks so (for the question) */
function fxWhy(n,take){const out=[],T=take.notes;if(T.some(x=>x!==n&&Math.abs(x.t-n.t)<.06&&[1,2].includes(Math.abs(x.m-n.m))&&x.v>=n.v))out.push('neighbour');
  if(T.some(x=>x!==n&&x.m===n.m&&n.t-x.t>0&&n.t-x.t<.25))out.push('double');return out.length?out:['shape']}
async function fxStart(r,opt={}){if(REC.on||EXP.on)return;if(FX.on)fxExit();const take=FIXE.fromRec(r);if(take.notes.length<8){toast('العزفة قصيرة، ما فيها شي أراجعه');return}
  toast('أدوّر وش المعزوفة وأقارن…');await new Promise(res=>setTimeout(res,30));
  const skip=opt.skip||new Set();const refs=opt.free?[]:(await fxRefs(take,r)).filter(x=>!skip.has(x.name));const tried=[];
  for(const ref of refs){await new Promise(res=>setTimeout(res,0));tried.push({ref,fit:FIXE.analyze(take,ref).fit})}
  tried.sort((a,b)=>b.fit-a.fit);
  for(const x of tried.slice(0,2)){await new Promise(res=>setTimeout(res,0));const sh=k=>({notes:x.ref.notes.map(n=>({...n,m:n.m+k}))});x.decoy=Math.max(FIXE.analyze(take,sh(1)).fit,FIXE.analyze(take,sh(-1)).fit);x.margin=x.fit-x.decoy}
  const best=tried.slice(0,2).sort((a,b)=>b.margin-a.margin)[0];
  let res,who;const lib=refs.filter(x=>x.s!=null),other=lib.find(x=>x!==(best&&best.ref));const sure=!!best&&best.ref.s!=null&&best.ref.s>.08&&best.ref.s>3*(other?other.s:0);
  if(best&&best.margin>=(sure?.2:.3)&&best.fit>=(sure?.3:.45)){res=FIXE.analyze(take,best.ref);who=best.ref.name;FX.mode='ref'}
  else{res=null;who='';FX.mode='free'}
  FX.skip=skip;FX.tried=tried.map(x=>x.ref.name);
  /* the trained model (fixmodel.js): with no reference it decides alone; with one, a weak case it believes in becomes a question */
  let MD=null;try{await loadScript('fixmodel.js');MD=window.FIXMODEL}catch(e){}
  if(MD){const N=FIXE.scoreNotes(take,MD),P=new Map(N.map(n=>[n.id,n.p]));
    if(!res)res={cases:N.filter(n=>n.p>=.5).map(n=>({kind:'extra',note:n.id,m:n.m,name:FIXE.nname(n.m),t:n.t,d:n.d,v:n.v,p:n.p,reasons:fxWhy(n,take),conf:n.p>=.9?'high':'mid',fix:{do:'delete'}})),matched:null,total:take.notes.length,fit:null};
    else res.cases.forEach(c=>{if(c.kind!=='extra')return;c.p=P.get(c.note);if(c.conf==='low'&&c.p>=.6){c.conf='mid';c.reasons.push('model')}})}
  if(!res)res=FIXE.heuristic(take);
  const cases0=res.cases.concat(take.ped.length?FIXE.pedal(take):[]).filter(c=>c.conf!=='low').sort((a,b)=>a.t-b.t);
  /* the same question twice in a row (same kind, same moment) is asked once */
  const cases=cases0.filter((c,i)=>!cases0.slice(0,i).some(x=>x.kind===c.kind&&x.kind!=='extra'&&Math.abs(x.t-c.t)<.1));
  cases.forEach((c,i)=>{c.i=i;c.state=c.kind==='missed'?'no':null;c.passed=false});
  Object.assign(FX,{held:null,editing:false,prevT:-FX.OFF,on:true,r,take,cases,ref:who,fit:res.fit,summary:false,ask:null,sel:null,undo:[],edits:0});
  const mk=new Map();cases.forEach(c=>{if(c.kind==='extra')mk.set(c.note,c.conf==='high'?'bad':'ask')});
  const notes=take.notes.map(n=>({m:n.m,t:n.t+FX.OFF,d:Math.max(.06,n.d),v:n.v/127,rh:n.ref?n.ref.h:null,mk:mk.get(n.id),fxid:n.id}));handsFor(notes);notes.forEach(n=>{if(n.rh)n.h=n.rh;delete n.rh});
  SONG._ped=take.ped.map(([t,on])=>({t:t+FX.OFF,on:!!on,val:on?127:0}));SONG._lib=null;
  setSong(notes,'مراجعة: '+r.name);SONG._fx=true;location.hash='#studio';fxPanel();
  const hi=cases.filter(c=>c.conf==='high').length,mid=cases.filter(c=>c.conf==='mid').length;
  msg(cases.length?`لقيت ${hi} غلطة أكيدة و${mid} مشكوك فيها. اضغط شغّل`:'ما لقيت أغلاط واضحة 👌',5000);
  clearInterval(FX.timer);FX.timer=setInterval(fxTick,50)}
function fxPanel(){let p=$('#fxBar');if(!p){p=document.createElement('div');p.id='fxBar';p.className='fxBar';$('#stage').appendChild(p)}
  p.innerHTML=`<div class="fxTop"><b>مراجعة عزفتك</b><span class="note">${FX.mode==='ref'?'مقارنة بـ «<bdi dir="auto">'+esc(FX.ref)+'</bdi>»':'ما عرفت المعزوفة: أعلّم الغلط من شكله بس'}</span>${FX.mode==='ref'?'<button type="button" data-fx="notit" class="fxNot" title="قارن بغيرها أو بدون مقارنة">مو هي؟</button>':''}<button type="button" data-fx="x" aria-label="اطلع من المراجعة">×</button></div>
    <div class="fxLine" dir="ltr">${FX.cases.map(c=>`<i data-fxc="${c.i}" style="left:${(c.t+FX.OFF)/Math.max(1,SONG.end)*100}%" title="${fxTime(c.t)} ${esc(fxShort(c))}"></i>`).join('')}<b class="fxNow"></b></div>
    <div class="fxRow"><button type="button" data-fx="play" class="fxMain">▶ شغّل</button><button type="button" data-fx="back">⏪ ٣ ثواني</button><span class="fxCnt"></span><button type="button" data-fx="edit" title="اضغط على أي نوتة وعدّلها بنفسك">✎ عدّل نوتة</button><span style="flex:1"></span><button type="button" data-fx="all">وافق على الكل</button><button type="button" data-fx="done">خلّصت</button></div>
    <div class="fxAsk" hidden></div>`;fxPaint()}
function fxPaint(){const p=$('#fxBar');if(!p)return;FX.cases.forEach(c=>{const el=p.querySelector(`[data-fxc="${c.i}"]`);if(!el)return;el.className='fx-'+(c.kind==='pedal'?'ped':c.kind==='missed'?'mis':c.conf)+(c.state==='yes'?' ok':c.state==='no'?' no':'')});
  const yes=FX.cases.filter(c=>c.state==='yes').length,left=FX.cases.filter(c=>c.state==null).length;
  p.querySelector('.fxCnt').textContent=`صلّحت ${yes}${left?` · باقي ${left}`:''}`;p.querySelector('[data-fx="play"]').textContent=SONG.playing?'⏸ وقّف':'▶ شغّل'}
function fxPause(){if(SONG.playing){SONG.playing=false;songAllOff();updSongUI()}}
function fxPlay(){eng();if(FX.sel||FX.editing){fxUnsel()}if(FX.ask)return;if(SONG.time>=SONG.end)songReset(0);SONG.playing=true;updSongUI()}
function fxTick(){if(!FX.on)return;const p=$('#fxBar');if(!p||!$('#stage').contains(p)){fxExit();return}
  const now=p.querySelector('.fxNow');if(now)now.style.left=Math.min(100,SONG.time/Math.max(1,SONG.end)*100)+'%';
  const st=SONG.time-FX.OFF,prev=FX.prevT==null?st:FX.prevT;FX.prevT=st;
  /* a seek (the timeline, ⏪, a marker): what you jump over waits in the summary; what you go back over asks again */
  if(st>prev+.5)FX.cases.forEach(c=>{if(!c.passed&&c.t<st-.02)c.passed=true});else if(st<prev-.05)FX.cases.forEach(c=>{if(c.t>st+.02)c.passed=false});
  /* while a question (or an edit) is open, don't ask again: re-drawing the card every tick ate real, slower clicks */
  if(!FX.ask&&!FX.held&&!FX.sel&&!FX.editing)for(const c of FX.cases){if(c.passed||c.t>st+.02)continue;
    if(c.state!=null||c.conf==='high'){if(c.state==null){c.state='yes';msg('✓ '+fxShort(c),1400)}c.passed=true;continue}
    fxPause();fxAsk(c);break}
  fxPaint();if(!SONG.playing&&!FX.ask&&!FX.summary&&SONG.time>=SONG.end-.05&&FX.cases.every(c=>c.passed))fxSummary()}
function fxAsk(c){FX.ask=c;const a=$('#fxBar .fxAsk');a.hidden=false;
  a.innerHTML=`<p><b>${fxTime(c.t)}</b> · ${esc(fxDesc(c))}</p><div class="row"><button type="button" data-fx="hearA">🔊 كذا عزفتها</button><button type="button" data-fx="hearB">🔊 كذا بعد التصحيح</button></div>
    <div class="row"><button type="button" data-fx="yes" class="fxYes">غلط، صلّحها</button><button type="button" data-fx="no">صح، خلّها</button><button type="button" data-fx="back">⏪ ٣ ثواني</button></div>`}
function fxAnswer(v){const c=FX.ask;if(!c)return;c.state=v;c.passed=true;FX.ask=null;$('#fxBar .fxAsk').hidden=true;msg(v==='yes'?'✓ صلّحتها':'✓ خلّيتها مثل ما هي',1200);
  if(c.kind==='extra'){const n=SONG.notes.find(x=>x.fxid===c.note);if(n)n.mk=v==='yes'?'bad':null}fxPaint();fxPlay()}
/* hear a few seconds as played, or as it would be with this one fix */
function fxHear(fixed){fxAudStop();const c=FX.ask;if(!c)return;const ev=fixed?FIXE.applyCases(FX.take,[c]):FX.r.ev,t0=Math.max(0,c.t-1.6)*1000,t1=(c.t+1.4)*1000;
  let ped=false;ev.forEach(([t,k,a])=>{if(k===2&&t<t0)ped=!!a});if(ped)BUS.emit('pedal',true,1,'play');
  ev.forEach(([t,k,a,v])=>{if(t<t0||t>t1)return;FX.aud.push(setTimeout(()=>{if(k===1)BUS.emit('on',a,v/127,'play');else if(k===0)BUS.emit('off',a,0,'play');else BUS.emit('pedal',!!a,0,'play')},t-t0+60))});
  FX.aud.push(setTimeout(fxAudStop,t1-t0+300))}
function fxAudStop(){FX.aud.forEach(clearTimeout);FX.aud=[];[...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'play'));BUS.emit('pedal',false,0,'play')}
function fxBack(){fxAudStop();const t=Math.max(0,SONG.time-3);if(FX.ask){FX.ask.passed=false;FX.ask=null;$('#fxBar .fxAsk').hidden=true}
  FX.cases.forEach(c=>{if(c.t+FX.OFF>t-.02)c.passed=false});songReset(t);FX.prevT=t-FX.OFF;fxPlay()}
function fxSummary(){FX.summary=true;fxPause();const a=$('#fxBar .fxAsk');a.hidden=false;const mis=FX.cases.filter(c=>c.kind==='missed');
  const rows=FX.cases.filter(c=>c.kind!=='missed').map(c=>`<label class="fxRowc"><input type="checkbox" data-fxs="${c.i}" ${c.state==='yes'?'checked':''}> <b>${fxTime(c.t)}</b> ${esc(fxShort(c))}</label>`).join('');
  a.innerHTML=`<p><b>خلصت المراجعة.</b> علّم اللي تبي يتصلّح وشيل الصح عن اللي تبيه يبقى.</p><div class="fxList">${rows||'<p class="note">ما فيه شي يتصلّح.</p>'}</div>
    ${mis.length?`<label class="fxRowc"><input type="checkbox" data-fxmis ${mis.every(c=>c.state==='yes')?'checked':''}> ضيف النوتات المكتوبة اللي ما عزفتها (${mis.length})</label>`:''}
    <div class="row"><button type="button" data-fx="save" class="fxYes">احفظ نسخة نظيفة</button><button type="button" data-fx="again">راجعها من البداية</button></div>`}
async function fxSave(){const acc=FX.cases.filter(c=>c.state==='yes'&&!(c.kind==='extra'&&FX.take.notes[c.note]&&FX.take.notes[c.note].del));const ev=FIXE.applyCases(FX.take,acc),r=FX.r;
  const id='r'+Date.now(),rec={id,name:r.name+' (نظيف)',dur:Math.max(r.dur,ev.length?ev[ev.length-1][0]+300:0),ev,inst:r.inst||'piano',hasVid:false,hasWav:false,lat:r.lat||0,cleanOf:r.id,fixed:acc.length,edited:FX.edits};
  try{const s=await IDB.get(r.id+':ref');if(s)await IDB.put(id+':ref',s)}catch(e){}
  RECS.unshift(rec);saveRecs();renderRecs();
  const a=$('#fxBar .fxAsk');a.innerHTML=`<p><b>انحفظت «${esc(rec.name)}» ✓</b> (${acc.length} تصحيح${FX.edits?` و${FX.edits} تعديل منك`:''}). الحين خلّ البيانو الخارجي يعزفها من جديد عشان يطلع صوت وفيديو نظيفين:</p>
    <div class="row"><button type="button" data-fx="video" class="fxYes">اصنع فيديو بالصوت النظيف</button><button type="button" data-fx="listen">اسمعها</button><button type="button" data-fx="x">اطلع</button></div>`;FX.saved=rec}
function fxExit(){FX.sel=null;FX.on=false;clearInterval(FX.timer);fxAudStop();FX.ask=null;const p=$('#fxBar');if(p)p.remove();SONG._fx=false;SONG.notes.forEach(n=>{delete n.mk})}
document.addEventListener('click',e=>{const b=e.target.closest('[data-fx],[data-fxc]');if(!b||!b.closest('#fxBar'))return;
  if(b.dataset.fxc!=null){const c=FX.cases[+b.dataset.fxc];if(!c||FX.ask)return;fxPause();FX.cases.forEach(x=>{if(x.t>=c.t-1.5)x.passed=false});songReset(Math.max(0,c.t+FX.OFF-1.5));FX.prevT=c.t-1.5;fxPaint();return}
  const a=b.dataset.fx;
  if(a==='play'){if(SONG.playing)fxPause();else fxPlay();fxPaint()}else if(a==='back')fxBack();
  else if(a==='yes'||a==='no')fxAnswer(a);else if(a==='hearA')fxHear(false);else if(a==='hearB')fxHear(true);
  else if(a==='all'){FX.cases.forEach(c=>{if(c.state==null&&c.kind!=='missed')c.state='yes'});SONG.notes.forEach(n=>{if(n.mk==='ask')n.mk='bad'});if(FX.ask){FX.ask=null;$('#fxBar .fxAsk').hidden=true}FX.cases.forEach(c=>c.passed=true);fxSummary()}
  else if(a==='done'){FX.cases.forEach(c=>c.passed=true);FX.ask=null;fxSummary()}
  else if(a==='again'){FX.summary=false;$('#fxBar .fxAsk').hidden=true;FX.cases.forEach(c=>c.passed=false);songReset(0);FX.prevT=-FX.OFF;fxPlay()}
  else if(a==='save')fxSave();else if(a==='video'){const r=FX.saved;fxExit();if(r)makeVideo(r)}else if(a==='listen'){if(FX.saved)replay(FX.saved)}
  else if(a==='edit'){fxPause();fxAskAside();FX.summary=false;FX.editing=true;const ask=$('#fxBar .fxAsk');ask.hidden=false;ask.innerHTML=`<p>اضغط على أي نوتة في الشاشة عشان تعدّلها: تطولها، تقصرها، تغيّر قوتها، أو تحذفها.</p><div class="row"><button type="button" data-fe="ok" class="fxYes">رجوع</button></div>`}
  else if(a==='notit'){const r=FX.r,sk=new Set(FX.skip||[]);sk.add(FX.ref);fxStart(r,{skip:sk})}
  else if(a==='x')fxExit()});
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('#fxBar'))return;
  if(t.dataset.fxs!=null){const c=FX.cases[+t.dataset.fxs];if(c)c.state=t.checked?'yes':'no'}else if(t.hasAttribute('data-fxmis'))FX.cases.forEach(c=>{if(c.kind==='missed')c.state=t.checked?'yes':'no'})});

/* ---- edit a note yourself: tap it (while paused), drag its top end to make it longer or shorter, drag it to move it,
   or use the card: length, strength, a semitone up or down, delete, hear it, undo. ---- */
const fxTake=n=>FX.take.notes[n.fxid];
function fxSnap(n){const t=fxTake(n);FX.undo.push({n,t:n.t,d:n.d,m:n.m,v:n.v,tk:t&&{t:t.t,off:t.off,m:t.m,v:t.v,del:!!t.del},gone:!SONG.notes.includes(n)});if(FX.undo.length>200)FX.undo.shift()}
function fxSync(n){const t=fxTake(n);if(!t)return;t.t=n.t-FX.OFF;t.off=t.t+n.d;t.d=n.d;t.m=n.m;t.v=Math.max(1,Math.min(127,Math.round(n.v*127)))}
function fxSel(n){FX.sel=n;fxEditCard();try{const p=$('#fxBar'),st=$('#stage').getBoundingClientRect(),r=cv.getBoundingClientRect(),k=cv.width/r.width,kw=isBlack(n.m)?G.w[n.m]:G.ww,nx=r.left+(G.x[n.m]+kw/2)/k-st.left;
    /* the card moves to the other side so it never hides the note you're editing */p.classList.toggle('fxL',nx>st.width/2)}catch(e){}}
function fxUnsel(){FX.sel=null;FX.editing=false;if(FX.held){const c=FX.held;FX.held=null;fxAsk(c);return}if(!FX.ask&&!FX.summary){const a=$('#fxBar .fxAsk');if(a)a.hidden=true}}
/* a waiting question steps aside while you edit, and comes back after «تم» */
function fxAskAside(){if(FX.ask){FX.held=FX.ask;FX.ask=null}}
function fxEditCard(){const n=FX.sel,a=$('#fxBar .fxAsk');if(!a)return;if(!n){a.hidden=true;return}a.hidden=false;const pct=Math.round(n.v*100);
  a.innerHTML=`<p><b>${FIXE.nname(n.m)}</b> · <b>${fxTime(n.t-FX.OFF)}</b> · الطول ${n.d.toFixed(2)} ثانية</p>
    <p class="note" style="margin:-4px 0 8px">اسحب طرف النوتة الفوق عشان تطولها أو تقصرها، واسحبها كلها عشان تقدّمها أو تأخرها.</p>
    <div class="row"><button type="button" data-fe="short">أقصر</button><button type="button" data-fe="long">أطول</button><button type="button" data-fe="down">▼ نص درجة</button><button type="button" data-fe="up">▲ نص درجة</button></div>
    <div class="row fxVel"><span>القوة</span><small>خفيفة</small><input type="range" min="5" max="127" value="${Math.round(n.v*127)}" data-fe="vel" aria-label="قوة النوتة"><small>قوية</small><output>${pct}٪</output></div>
    <div class="row"><button type="button" data-fe="hear">🔊 اسمعها</button><button type="button" data-fe="del" class="fxDel">احذفها</button><button type="button" data-fe="undo" ${FX.undo.length?'':'disabled'}>تراجع</button><button type="button" data-fe="ok" class="fxYes">تم</button></div>`}
function fxEdit(op,val){const n=FX.sel;if(!n&&op!=='undo')return;
  if(op==='undo'){const u=FX.undo.pop();if(!u)return;Object.assign(u.n,{t:u.t,d:u.d,m:u.m,v:u.v});const t=fxTake(u.n);if(t&&u.tk)Object.assign(t,u.tk);if(!SONG.notes.includes(u.n)&&!(t&&t.del))SONG.notes.push(u.n);
    FX.edits=Math.max(0,FX.edits-1);fxResort();FX.sel=u.n;fxEditCard();return}
  fxSnap(n);FX.edits++;
  if(op==='long')n.d=Math.min(12,n.d+.1);else if(op==='short')n.d=Math.max(.05,n.d-.1);else if(op==='up')n.m=Math.min(108,n.m+1);else if(op==='down')n.m=Math.max(21,n.m-1);
  else if(op==='vel')n.v=val/127;
  else if(op==='del'){const t=fxTake(n);if(t)t.del=true;SONG.notes=SONG.notes.filter(x=>x!==n);fxResort();FX.sel=null;const a=$('#fxBar .fxAsk');a.hidden=false;a.innerHTML=`<p>انحذفت <b>${FIXE.nname(n.m)}</b>.</p><div class="row"><button type="button" data-fe="undo">تراجع</button><button type="button" data-fe="ok" class="fxYes">تم</button></div>`;return}
  fxSync(n);if(op==='up'||op==='down'||op==='long'||op==='short')fxHearNote(n);fxResort();fxEditCard()}
function fxResort(){SONG.notes.sort((a,b)=>a.t-b.t||a.m-b.m);SONG.end=SONG.notes.reduce((e,n)=>Math.max(e,n.t+n.d),0);const t=SONG.time;songReset(t)}
function fxHearNote(n){fxAudStop();BUS.emit('on',n.m,n.v,'play');FX.aud.push(setTimeout(()=>BUS.emit('off',n.m,0,'play'),Math.min(3000,n.d*1000)))}
let FXD=null;
cv.addEventListener('pointerdown',e=>{if(!FX.on||SONG.playing||FX.summary)return;const h=songNoteAt(e.clientX,e.clientY);if(!h){if(FX.sel){fxUnsel();}return}
  fxAskAside();
  e.stopImmediatePropagation();e.preventDefault();cv.setPointerCapture(e.pointerId);fxSel(h.n);FXD={id:e.pointerId,n:h.n,edge:h.edge,y0:e.clientY,t0:h.n.t,d0:h.n.d,k:h.k,spd:h.spd,moved:false}},true);
cv.addEventListener('pointermove',e=>{if(FXD&&e.pointerId===FXD.id){const dy=(e.clientY-FXD.y0)*FXD.k/FXD.spd;if(!FXD.moved&&Math.abs(e.clientY-FXD.y0)<4)return;
    if(!FXD.moved){fxSnap(FXD.n);FX.edits++;FXD.moved=true}const n=FXD.n;if(FXD.edge==='top')n.d=Math.max(.05,FXD.d0-dy);else n.t=Math.max(FX.OFF*.2,FXD.t0-dy);fxSync(n);fxEditCard();e.stopImmediatePropagation();return}
  if(FX.on&&!SONG.playing&&!FX.summary){const h=songNoteAt(e.clientX,e.clientY);cv.style.cursor=h?(h.edge==='top'?'ns-resize':'grab'):''}},true);
const fxUp=e=>{if(!FXD||e.pointerId!==FXD.id)return;if(FXD.moved){fxResort();fxHearNote(FXD.n)}FXD=null;e.stopImmediatePropagation()};
cv.addEventListener('pointerup',fxUp,true);cv.addEventListener('pointercancel',fxUp,true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-fe]');if(!b||!b.closest('#fxBar')||b.type==='range')return;const op=b.dataset.fe;
  if(op==='ok'){fxUnsel();return}if(op==='hear'){if(FX.sel)fxHearNote(FX.sel);return}fxEdit(op)});
document.addEventListener('input',e=>{const t=e.target;if(!t.closest||!t.closest('#fxBar')||t.dataset.fe!=='vel'||!FX.sel)return;const n=FX.sel;
  if(!t._snap){fxSnap(n);FX.edits++;t._snap=1}n.v=+t.value/127;fxSync(n);const o=t.parentElement.querySelector('output');if(o)o.textContent=Math.round(n.v*100)+'٪'});
document.addEventListener('change',e=>{const t=e.target;if(t.closest&&t.closest('#fxBar')&&t.dataset.fe==='vel'&&FX.sel){t._snap=0;fxHearNote(FX.sel)}});
window.__fx=FX;window.fxStart=fxStart;
