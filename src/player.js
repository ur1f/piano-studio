/* ================= PLAYER: listen to pieces and songs, likes, favourites, playlists =================
   items are keys: 'lib:<id>' for library pieces, 'wish:<id>' for the user's own song files */
const PL={like:new Set(store.get('plLike',[])),fav:new Set(store.get('plFav',[])),lists:store.get('plLists',[]),recent:store.get('plRecent',[]),
  q:[],i:-1,cur:null,shuf:store.get('plShuf',true),radio:store.get('plRadio',true),rep:store.get('plRep','all'),tab:store.get('plTab','foryou'),loading:false};
const plSave=()=>{store.set('plLike',[...PL.like]);store.set('plFav',[...PL.fav]);store.set('plLists',PL.lists)};
function plInfo(k){if(!k)return null;if(k.startsWith('lib:')){const it=LIBX.byId&&LIBX.byId[k.slice(4)];if(it)return {k,t:it.ar&&/[؀-ۿ]/.test(it.ar)?it.ar:it.t,by:it.by||'',ok:!!it.lib};const r=PL.recent.find(x=>x.k===k);return r?{k,t:r.t,by:r.by||'',ok:true}:null}
  if(k.startsWith('wish:')){const w=(window.__wish?__wish.WISH:[]).find(x=>x.id===k.slice(5));return w?{k,t:w.t,by:w.a||'',ok:!!(w.n&&w.fn)}:null}return null}
/* playback keeps running while you browse other pages */
window.__plBg=false;
async function plLoad(k){const inf=plInfo(k);if(!inf||!inf.ok){toast('هذي ما لها نوتات للتشغيل للحين');return false}PL.loading=true;plBar();
  try{if(k.startsWith('lib:'))await playLib(k.slice(4),'full',{stay:true});else{const w=__wish.WISH.find(x=>x.id===k.slice(5));await wishPlay(w,{stay:true})}}catch(e){PL.loading=false;toast('ما قدرت أشغّلها');plBar();return false}
  PL.loading=false;if(!SONG.notes.length){plBar();return false}tsHit(k,'play');
  SONG.hand='both';SONG.wait=false;songReset(SONG.notes[0]?Math.max(0,Math.min(...SONG.notes.map(n=>n.t))-.6):0);eng();SONG.playing=true;window.__plBg=true;PL.cur=k;updSongUI();
  PL.recent=[{k,t:inf.t,by:inf.by,at:Date.now()},...PL.recent.filter(x=>x.k!==k)].slice(0,40);store.set('plRecent',PL.recent);plBar();plRender();return true}
function plStart(keys,start){PL.q=keys.slice();if(PL.shuf){const f=keys[start||0];const rest=tsShuffle(PL.q.filter((x,i)=>i!==(start||0)));PL.q=[f,...rest];PL.i=0}else PL.i=start||0;plLoad(PL.q[PL.i])}
async function plNext(d=1,auto){if(!PL.q.length)return;if(PL.cur&&SONG.end){const t0=SONG.notes[0]?SONG.notes[0].t:0,fr=(SONG.time-t0)/Math.max(1,SONG.end-t0);if(auto)tsHit(PL.cur,'full');else if(d>0&&fr<.3)tsHit(PL.cur,'skip')}
  if(PL.i+d>=PL.q.length&&PL.radio&&!(auto&&PL.rep==='one')&&PL.rep!=='all'){const more=tsRecommend(10,{exclude:[...PL.q,...PL.recent.slice(0,8).map(x=>x.k)]}).map(x=>x.k);if(more.length){PL.q.push(...more);toast('أكمّل لك بمعزوفات تشبه ذوقك ✨')}}if(auto&&PL.rep==='one'){songReset(SONG.notes.length?Math.max(0,Math.min(...SONG.notes.map(n=>n.t))-.6):0);SONG.playing=true;updSongUI();return}
  let i=PL.i+d;if(i>=PL.q.length){if(PL.rep==='all'||!auto)i=0;else{PL.cur=PL.cur;window.__plBg=false;plBar();return}}if(i<0)i=PL.q.length-1;PL.i=i;
  for(let n=0;n<PL.q.length;n++){if(await plLoad(PL.q[PL.i]))return;PL.i=(PL.i+1)%PL.q.length}}
window.__plEnd=()=>{if(window.__plBg&&PL.cur)setTimeout(()=>plNext(1,true),900)};
function plToggle(){if(!PL.cur){const ks=plKeys(PL.tab);if(ks.length)plStart(ks,0);return}if(!SONG.notes.length)return;$('#stPlay').click();window.__plBg=SONG.playing||window.__plBg;plBar()}
function plStop(){if(SONG.playing)$('#stPlay').click();window.__plBg=false;PL.cur=null;PL.q=[];plBar();plRender()}
/* ---------- marks ---------- */
function plMark(kind,k){const s=PL[kind];if(s.has(k))s.delete(k);else s.add(k);plSave();PL._rec=null;plSync();plRender();plBar();toast(kind==='like'?(s.has(k)?'♥ أعجبك':'شلت الإعجاب'):(s.has(k)?'★ انضافت للمفضلة':'انشالت من المفضلة'))}
function plKeys(tab){if(tab==='foryou'){PL._rec=PL._rec||tsRecommend(30);return PL._rec.map(x=>x.k)}if(tab==='fav')return [...PL.fav].reverse();if(tab==='like')return [...PL.like].reverse();if(tab==='recent')return PL.recent.map(x=>x.k);const l=PL.lists.find(x=>x.id===tab);return l?l.items.slice():[]}
function plSync(){document.querySelectorAll('[data-pk]').forEach(el=>{const k=el.dataset.pk;const L=el.querySelector('[data-pa="like"]'),F=el.querySelector('[data-pa="fav"]');if(L){L.classList.toggle('on',PL.like.has(k));L.textContent=PL.like.has(k)?'♥':'♡'}if(F){F.classList.toggle('on',PL.fav.has(k));F.textContent=PL.fav.has(k)?'★':'☆'}})}
const plActs=(k,full)=>`<div class="plAct" data-pk="${esc(k)}"><button data-pa="listen" title="استمع لها">▶${full?' استمع':''}</button><button data-pa="like" class="${PL.like.has(k)?'on':''}" title="أعجبني" aria-label="أعجبني">${PL.like.has(k)?'♥':'♡'}</button><button data-pa="fav" class="${PL.fav.has(k)?'on':''}" title="المفضلة" aria-label="المفضلة">${PL.fav.has(k)?'★':'☆'}</button><button data-pa="add" title="أضفها لقائمة">＋${full?' قائمة':''}</button></div>`;
/* add-to-playlist menu */
function plAddMenu(k,anchor){let d=$('#plMenu');if(!d){d=document.createElement('dialog');d.id='plMenu';d.className='plMenu';document.body.appendChild(d)}
  const inf=plInfo(k);d.innerHTML=`<form method="dialog"><b>أضف «${esc(inf?inf.t:'')}» إلى:</b><div class="plMl">${PL.lists.map(l=>`<label><input type="checkbox" data-l="${l.id}" ${l.items.includes(k)?'checked':''}> ${esc(l.name)} <span class="note">${l.items.length}</span></label>`).join('')||'<p class="note">ما عندك قوائم للحين.</p>'}</div>
    <div class="row" style="margin:10px 0 0"><input id="plNewN" placeholder="اسم قائمة جديدة" dir="auto" style="flex:1"><button type="button" id="plNewB">أنشئ</button></div><div class="row" style="justify-content:flex-end;margin:10px 0 0"><button value="x" class="pri">تم</button></div></form>`;
  d.querySelectorAll('[data-l]').forEach(c=>c.onchange=()=>{const l=PL.lists.find(x=>x.id===c.dataset.l);if(!l)return;if(c.checked){if(!l.items.includes(k))l.items.push(k)}else l.items=l.items.filter(x=>x!==k);plSave();plRender()});
  const mk=()=>{const n=d.querySelector('#plNewN').value.trim();if(!n)return;PL.lists.push({id:'L'+Date.now().toString(36),name:n,items:[k]});plSave();plRender();plAddMenu(k)};d.querySelector('#plNewB').onclick=mk;d.querySelector('#plNewN').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();mk()}};
  if(!d.open)d.showModal()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-pa]');if(!b)return;const k=b.closest('[data-pk]').dataset.pk,a=b.dataset.pa;e.preventDefault();e.stopPropagation();
  if(a==='like'||a==='fav')plMark(a,k);else if(a==='add')plAddMenu(k,b);else if(a==='listen'){const ks=plKeys(PL.tab);const i=ks.indexOf(k);if(b.closest('#listen')&&i>=0)plStart(ks,i);else plStart([k],0)}
  else if(a==='rm'){const l=PL.lists.find(x=>x.id===PL.tab);if(l){l.items=l.items.filter(x=>x!==k);plSave();plRender()}}},true);
/* ---------- page ---------- */
const PL_T={foryou:'✨ لك',fav:'★ المفضلة',like:'♥ أعجبني',recent:'آخر اللي سمعته'};
function plRender(){const box=$('#plList');if(!box)return;const tabs=[...Object.entries(PL_T),...PL.lists.map(l=>[l.id,'≡ '+l.name])];
  if(!tabs.some(([k])=>k===PL.tab))PL.tab='fav';$('#plTabs').innerHTML=tabs.map(([k,v])=>`<button class="wchip${k===PL.tab?' sel':''}" data-pt="${esc(k)}">${esc(v)} <span class="note">${plKeys(k).length}</span></button>`).join('');
  const ks=plKeys(PL.tab),isList=PL.lists.some(l=>l.id===PL.tab);$('#plListTools').hidden=!isList;
  box.innerHTML=ks.length?ks.map((k,i)=>{const f=plInfo(k);if(!f)return '';return `<div class="plRow${PL.cur===k?' now':''}" data-pk="${esc(k)}"><span class="plN">${PL.cur===k&&SONG.playing?'♪':i+1}</span><div class="plT"><b dir="auto">${esc(f.t)}</b><span dir="auto">${esc(f.by)}${f.ok?'':' · ما لها نوتات'}${PL.tab==='foryou'&&PL._rec?(()=>{const r=PL._rec.find(x=>x.k===k);return r&&r.why?' · <i>'+esc(r.why)+'</i>':''})():''}</span></div>${plActs(k).replace('</div>',isList?'<button data-pa="rm" title="شيلها من القائمة">✕</button></div>':'</div>')}</div>`}).join('')
    :`<p class="note">${PL.tab==='fav'?'ما عندك مفضلة للحين. اضغط ☆ على أي معزوفة في صفحة المعزوفات.':PL.tab==='like'?'اضغط ♡ على أي معزوفة عجبتك.':PL.tab==='recent'?'اللي تسمعه يطلع هنا.':'القائمة فاضية. أضف لها من زر ＋ جنب أي معزوفة.'}</p>`}
function plBar(){const b=$('#plBar');if(!b)return;const inf=plInfo(PL.cur);b.hidden=!PL.cur&&!PL.loading;if(b.hidden)return;
  $('#plbT').textContent=PL.loading?'أجهّز…':inf?inf.t:'';$('#plbBy').textContent=inf?inf.by:'';$('#plbPlay').textContent=SONG.playing?'⏸':'▶';
  $('#plbShuf').classList.toggle('sel',PL.shuf);$('#plbShuf').title=PL.shuf?'خلط ذكي حسب ذوقك (شغّال)':'خلط ذكي حسب ذوقك';$('#plbRadio').classList.toggle('sel',PL.radio);$('#plbRep').textContent=PL.rep==='one'?'🔂':'🔁';$('#plbRep').classList.toggle('sel',PL.rep!=='off');
  const w=$('#plbAct');if(PL.cur&&w.dataset.k!==PL.cur){w.dataset.k=PL.cur;w.innerHTML=plActs(PL.cur).replace('<button data-pa="listen" title="استمع لها">▶</button>','')}plSync()}
setInterval(()=>{if(!PL.cur)return;const p=$('#plbProg');if(p&&SONG.end){const t0=SONG.notes.length?Math.min(...[SONG.notes[0].t]):0;p.style.width=Math.max(0,Math.min(100,(SONG.time-t0)/Math.max(1,SONG.end-t0)*100))+'%';$('#plbTime').textContent=fmtS(Math.max(0,SONG.time-t0))+' / '+fmtS(Math.max(0,SONG.end-t0))}const pb=$('#plbPlay');if(pb)pb.textContent=SONG.playing?'⏸':'▶'},400);
(()=>{const bar=document.createElement('div');bar.id='plBar';bar.className='plBar';bar.hidden=true;
  bar.innerHTML=`<div class="plbProgW" id="plbSeek"><i id="plbProg"></i></div><div class="plbIn"><div class="plbT"><b id="plbT" dir="auto"></b><span id="plbBy" dir="auto"></span></div>
    <div class="plbC"><button id="plbShuf" title="عشوائي">🔀</button><button id="plbPrev" title="السابقة">⏮</button><button id="plbPlay" class="pri" title="تشغيل / إيقاف">▶</button><button id="plbNext" title="التالية">⏭</button><button id="plbRep" title="تكرار">🔁</button><button id="plbRadio" title="لما تخلص القائمة، كمّل بمعزوفات تشبه ذوقك">✨</button></div>
    <span class="note ltr" id="plbTime"></span><span id="plbAct" data-k=""></span><button id="plbSee" title="شوف النوتات في الاستوديو">👁 شوفها</button><button id="plbX" title="سكّر المشغّل">✕</button></div>`;document.body.appendChild(bar);
  $('#plbPlay').onclick=plToggle;$('#plbNext').onclick=()=>plNext(1);$('#plbPrev').onclick=()=>{if(SONG.time-(SONG.notes[0]?SONG.notes[0].t:0)>4){songReset(Math.max(0,SONG.notes[0].t-.6));SONG.playing=true;updSongUI()}else plNext(-1)};
  $('#plbShuf').onclick=()=>{PL.shuf=!PL.shuf;store.set('plShuf',PL.shuf);plBar()};$('#plbRep').onclick=()=>{PL.rep={all:'one',one:'off',off:'all'}[PL.rep];store.set('plRep',PL.rep);plBar();toast({all:'تكرار القائمة',one:'تكرار الأغنية',off:'بدون تكرار'}[PL.rep])};
  $('#plbRadio').onclick=()=>{PL.radio=!PL.radio;store.set('plRadio',PL.radio);plBar();toast(PL.radio?'✨ بعد ما تخلص القائمة أكمّل لك بمعزوفات تشبه ذوقك':'وقّفت التكملة التلقائية')};
  $('#plbSee').onclick=()=>{location.hash='#studio'};$('#plbX').onclick=plStop;
  $('#plbSeek').onclick=e=>{if(!SONG.end)return;const r=e.currentTarget.getBoundingClientRect();let f=(e.clientX-r.left)/r.width;const t0=SONG.notes[0]?SONG.notes[0].t:0;const was=SONG.playing;songReset(t0+f*(SONG.end-t0));SONG.playing=was;updSongUI()};
  const tb=$('#plTabs');if(tb)tb.onclick=e=>{const b=e.target.closest('[data-pt]');if(!b)return;PL.tab=b.dataset.pt;store.set('plTab',PL.tab);if(PL.tab==='foryou')PL._rec=null;plRender()};
  const pa=$('#plPlayAll');if(pa)pa.onclick=()=>{const ks=plKeys(PL.tab).filter(k=>{const f=plInfo(k);return f&&f.ok});if(!ks.length){toast('ما فيه شي يتشغّل هنا');return}plStart(ks,0)};
  const nl=()=>{const n=$('#plNewList').value.trim();if(!n)return;const id='L'+Date.now().toString(36);PL.lists.push({id,name:n,items:[]});plSave();$('#plNewList').value='';PL.tab=id;store.set('plTab',id);plRender()};
  if($('#plNewListB')){$('#plNewListB').onclick=nl;$('#plNewList').onkeydown=e=>{if(e.key==='Enter')nl()}}
  const ren=$('#plRen');if(ren)ren.onclick=()=>{const l=PL.lists.find(x=>x.id===PL.tab);if(!l)return;const n=prompt('اسم القائمة',l.name);if(n&&n.trim()){l.name=n.trim();plSave();plRender()}};
  const del=$('#plDel');if(del)del.onclick=()=>{if(!del.dataset.sure){del.dataset.sure=1;del.textContent='متأكد؟ اضغط مرة ثانية';setTimeout(()=>{delete del.dataset.sure;del.textContent='احذف القائمة'},3500);return}PL.lists=PL.lists.filter(x=>x.id!==PL.tab);plSave();PL.tab='fav';plRender()};
  const plShow=()=>{if(location.hash!=='#listen')return;plRender();libLoad().then(()=>{if(PL.tab==='foryou'&&(!PL._rec||!PL._rec.length))PL._rec=null;plRender()})};addEventListener('hashchange',plShow);plShow()})();
window.__pl=PL;window.plActs=plActs;try{renderLib()}catch(e){}try{wishRender()}catch(e){}
