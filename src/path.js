/* ================= learning path: levels -> units -> steps, with automatic progress ================= */
const L_=(t,href,note)=>({k:'lesson',t,href,note}),P_=(id,v,t,acc=85)=>({k:'piece',id,v,t,acc}),X_=(id,t)=>({k:'piece',id:'gx-'+id,v:'full',t,acc:85,ex:1}),D_=(d,goal,t)=>({k:'drill',d,goal,t});
const PATH=[
 {n:'البداية',goal:'تعرف المفاتيح، وتعزف لحن بسيط باليدين، وتسمع الفرق بين الميجر والماينور.',units:[
  {t:'تعرّف على البيانو',s:[L_('طريقة التعلم الصح','#how'),L_('أسماء المفاتيح وكيف تلقى C','#keys'),L_('الجلسة وأرقام الأصابع','#fingers'),X_('five-C','وضعية الخمس أصابع في C'),D_('read',8,'اقرأ 8 نوتات صح في دقيقة'),P_('demo:ode','full','نشيد الفرح')]},
  {t:'أول كوردات',s:[L_('الكوردات وكيف تبنيها','#chords'),L_('الميجر والماينور','#majmin'),D_('ear',8,'ميز الميجر من الماينور: 8 من آخر 10'),X_('prog-C','تسلسل I–V–vi–IV في C'),P_('demo:twinkle','full','نجمة صغيرة')]},
  {t:'اليدين مع بعض',s:[L_('الإيقاع والعد','#rhythm'),X_('five-G','وضعية الخمس أصابع في G'),X_('five-F','وضعية الخمس أصابع في F'),D_('rhythm',70,'ثبات الإيقاع: أقل من 70ms'),P_('mt-greensleeves-for-piano-easy-and-beautifu','easy','غرين سليفز (سهلة)'),P_('mt-bach-minuet-in-g-major-bwv-anh-114','mel','مينويت صول (اللحن)')]}]},
 {n:'بعد البداية',goal:'سلالم أوكتافين، قراءة باليدين، وأول معزوفات كلاسيكية كاملة.',units:[
  {t:'السلالم الأولى',s:[L_('السلالم وأصابعها','#scales'),X_('maj-C','سلّم C الكبير'),X_('maj-G','سلّم G الكبير'),X_('maj-F','سلّم F الكبير'),D_('iv',7,'المسافات: 7 من آخر 10')]},
  {t:'قراءة النوتة',s:[L_('قراءة النوتة على السطرين','#reading'),D_('read',15,'اقرأ 15 نوتة صح في دقيقة'),P_('mt-fur-elise-beethoven-for-beginner-piano','full','من أجل إليزه (للمبتدئ)'),P_('mt-happy-birthday-to-you-c-major','easy','سنة حلوة (سهلة)')]},
  {t:'أول معزوفات كاملة',s:[X_('alb-C','باص ألبرتي في C'),P_('mt-bach-minuet-in-g-major-bwv-anh-114','easy','مينويت صول (سهلة)'),P_('mt-erik-satie-gymnopedie-no-1','easy','جيمنوبيدي (سهلة)'),P_('mt-the-entertainer-scott-joplin-1902','mel','The Entertainer (اللحن)'),P_('mt-bach-minuet-in-g-major-bwv-anh-114','full','مينويت صول (الأصلية)')]}]},
 {n:'متوسط',goal:'أربيجيو، استقلالية اليدين، والبيدال والتعبير.',units:[
  {t:'الأربيجيو',s:[L_('الأربيجيو والكوردات السريعة','#arps'),X_('arp-C','أربيجيو C الكبير'),X_('arpm-A','أربيجيو A الصغير'),P_('mt-prelude-i-in-c-major-bwv-846-well-temper','mid','مقدمة باخ في C (متوسطة)'),P_('mt-prelude-i-in-c-major-bwv-846-well-temper','full','مقدمة باخ في C (الأصلية)')]},
  {t:'استقلالية اليدين',s:[X_('alb-G','باص ألبرتي في G'),X_('hanon1','هانون رقم 1'),D_('echo',6,'اسمع وارجع: جملة من 6 نوتات'),P_('mt-fur-elise-fingered','mid','من أجل إليزه (متوسطة)'),P_('mt-waltz-in-a-minorchopin','mid','فالس شوبان في A الصغير (متوسطة)')]},
  {t:'البيدال والتعبير',s:[L_('البيدال','#pedal'),P_('lvb-14-1','easy','ضوء القمر، الحركة 1 (سهلة)'),P_('chp-04','full','مقدمة شوبان في E الصغير'),P_('mt-erik-satie-gymnopedie-no-1','full','جيمنوبيدي (الأصلية)'),P_('mt-fur-elise-fingered','full','من أجل إليزه (الأصلية)')]}]},
 {n:'متوسط متقدم',goal:'سلالم صغيرة، سرعة وانتظام، ومعزوفات بطول كامل.',units:[
  {t:'السلالم الصغيرة',s:[X_('min-A','سلّم A الصغير الهارموني'),X_('min-E','سلّم E الصغير الهارموني'),X_('maj-D','سلّم D الكبير'),X_('arp-G','أربيجيو G الكبير'),D_('rhythm',40,'ثبات الإيقاع: أقل من 40ms')]},
  {t:'السرعة والانتظام',s:[P_('mt-wa-mozart-marche-turque-turkish-march-fi','mid','المارش التركي (متوسطة)'),P_('wam-16-1','mid','سوناتا K. 545 (متوسطة)'),P_('mt-the-entertainer-scott-joplin-1902','full','The Entertainer (الأصلية)')]},
  {t:'الغناء بالأصابع',s:[P_('lvb-14-1','full','ضوء القمر، الحركة 1 (الأصلية)'),P_('mt-chopin-nocturne-op-9-no-2-e-flat-major','mid','نوكتورن Op. 9 رقم 2 (متوسطة)'),P_('mt-clair-de-lune-debussy','mid','ضوء القمر لديبوسي (متوسطة)')]}]},
 {n:'متقدم',goal:'قطع كبيرة كاملة بسرعتها الأصلية.',units:[
  {t:'الكلاسيك الكبير',s:[P_('wam-16-1','full','سوناتا K. 545 (الأصلية)'),P_('mt-wa-mozart-marche-turque-turkish-march-fi','full','المارش التركي (الأصلية)'),P_('mt-prelude-no-2-bwv-847-in-c-minor','full','مقدمة باخ في C الصغير')]},
  {t:'الرومانسي',s:[P_('mt-chopin-nocturne-op-9-no-2-e-flat-major','full','نوكتورن Op. 9 رقم 2 (الأصلية)'),P_('mt-clair-de-lune-debussy','full','ضوء القمر لديبوسي (الأصلية)'),P_('mt-liebestraum-no-3-in-a-major','full','حلم الحب رقم 3')]},
  {t:'التحدي',s:[P_('jop-mapleleaf','full','Maple Leaf Rag'),P_('lvb-14-3','full','ضوء القمر، الحركة 3'),P_('asap-chopin-etudes-op-10-3','full','دراسة شوبان Op. 10 رقم 3')]}]}];
const pkey=s=>s.k==='piece'?'p:'+s.id+':'+s.v:s.k==='drill'?'d:'+s.d+':'+s.goal:'l:'+s.href;
let PDONE=store.get('pathDone',{});
function drillOk(s){if(s.d==='read')return store.get('readBest',0)>=s.goal;if(s.d==='echo')return store.get('echoBest',0)>=s.goal;
  if(s.d==='ear'||s.d==='iv'){const l=(store.get(s.d==='ear'?'earStats':'ivStats',{l:[]}).l||[]);return l.length>=10&&l.reduce((a,b)=>a+b,0)>=s.goal}
  if(s.d==='rhythm')return (store.get('rhythmHist',[])||[]).some(h=>h.mean<=s.goal);return false}
const isDone=s=>s.k==='drill'?drillOk(s):!!PDONE[pkey(s)]&&!PDONE[pkey(s)].part;
const allSteps=()=>PATH.flatMap((L,li)=>L.units.flatMap((u,ui)=>u.s.map((s,si)=>({...s,li,ui,si}))));
function curLevel(){const S=allSteps();const f=S.find(s=>!isDone(s));return f?f.li:PATH.length-1}
function stepAction(s){if(s.k==='lesson')return `<a class="btn" href="${s.href}">اقرأ</a><button data-pdone="${esc(pkey(s))}">${PDONE[pkey(s)]?'رجّعها':'خلصته'}</button>`;
  if(s.k==='drill')return `<a class="btn" href="#${{read:'readgame',ear:'ear',iv:'intervals',echo:'echo',rhythm:'steady'}[s.d]}">افتح الاختبار</a>`;
  return `<button class="pri" data-pplay="${esc(s.id)}" data-pv="${s.v}">تدرّب</button>`}
function stepMeta(s){if(s.k==='lesson')return 'درس';if(s.k==='drill')return 'اختبار';const b=PDONE[pkey(s)];return (s.ex?'تمرين تقني':'معزوفة')+` · الهدف ${s.acc}% بسرعة 80% أو أكثر، وأنت تعزف "الاثنين"`+(b?` · أفضل نتيجة ${b.acc}%`:'')}
function renderPath(){PDONE=store.get('pathDone',{});const S=allSteps(),done=S.filter(isDone).length,cl=curLevel();
  $('#pathSum').textContent=`خلصت ${done} من ${S.length} خطوة · أنت في المستوى ${cl+1}: ${PATH[cl].n}`;$('#pathBar').style.width=Math.round(done/S.length*100)+'%';
  const next=S.filter(s=>!isDone(s)).slice(0,3);const rev=Object.entries(PDONE).filter(([k,v])=>k.startsWith('p:')&&v.acc<93).sort((a,b)=>a[1].acc-b[1].acc)[0];
  const weakDrill=['rhythm','read','ear'].map(d=>S.find(s=>s.k==='drill'&&s.d===d&&!isDone(s))).filter(Boolean)[0];
  $('#pathToday').innerHTML=`<h3>خطة اليوم</h3><ol class="plist">${next.map(s=>stepRow(s,true)).join('')}${rev?`<li><span class="pst r"></span><div><b>مراجعة: ${esc(rev[1].t||'')}</b><span class="note">آخر دقة ${rev[1].acc}%. ارجع لها وخلها فوق 93%.</span></div><div class="pact"><button data-pplay="${esc(rev[0].split(':')[1])}" data-pv="${rev[0].split(':')[2]}">راجعها</button></div></li>`:''}${weakDrill&&!next.includes(weakDrill)?stepRow(weakDrill,true):''}</ol>`;
  $('#pathLevels').innerHTML=PATH.map((L,li)=>{const ls=S.filter(s=>s.li===li),ld=ls.filter(isDone).length;
    return `<details class="plevel" ${li===cl?'open':''}><summary><span class="pnum">${li+1}</span><span><b>${L.n}</b><small>${L.goal}</small></span><span class="pprog"><i style="width:${Math.round(ld/ls.length*100)}%"></i></span><span class="note ltr">${ld}/${ls.length}</span></summary>
      ${L.units.map((u,ui)=>`<div class="punit"><h4>${u.t}</h4><ol class="plist">${u.s.map((s,si)=>stepRow({...s,li,ui,si})).join('')}</ol></div>`).join('')}</details>`}).join('')}
function stepRow(s,brief){const d=isDone(s);return `<li class="${d?'done':''}"><span class="pst">${d?'<svg viewBox="0 0 24 24" class="ic"><path d="M5 12.5l4.5 4.5L19 7"/></svg>':''}</span><div><b>${esc(s.t)}</b><span class="note">${stepMeta(s)}${brief?` · المستوى ${s.li+1}`:''}</span></div><div class="pact">${stepAction(s)}</div></li>`}
$('#path').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.pdone){const k=b.dataset.pdone;if(PDONE[k])delete PDONE[k];else PDONE[k]={at:Date.now()};store.set('pathDone',PDONE);renderPath()}
  else if(b.dataset.pplay){const id=b.dataset.pplay,v=b.dataset.pv;SONG._pathKey='p:'+id+':'+v;playLib(id,v).then(()=>{if(id.startsWith('demo:'))SONG.lib={id,v:'full'};const hb=$('#songBar [data-hand="all"]');if(hb)hb.click();msg('اختار "أنا الاثنين" وعزف لين النهاية. لو جبت الهدف تنعلّم الخطوة لحالها',6000)})}});
/* a finished run counts toward the path and the piece's history */
{const _ss=showScore;showScore=function(final){_ss(final);if(!final||!SONG.notes.length)return;const tot=SONG.hits+SONG.miss+SONG.wrong;if(tot<10)return;const acc=Math.round(100*SONG.hits/tot);
  const lib=SONG.lib||null;if(!lib)return;const key='p:'+lib.id+':'+lib.v;const H=store.get('libRuns',{});(H[key]=H[key]||[]).push({at:Date.now(),acc,rate:SONG.rate,hand:SONG.hand,wait:SONG.wait});H[key]=H[key].slice(-20);store.set('libRuns',H);
  const step=allSteps().find(s=>s.k==='piece'&&pkey(s)===key);const both=SONG.hand==='all'||(lib.v==='mel'&&SONG.hand==='R');
  if(step&&both&&!SONG.wait){const prev=PDONE[key];if(!prev||acc>(prev.acc||0)){PDONE[key]={at:Date.now(),acc,t:step.t};if(acc<step.acc||SONG.rate<.8)PDONE[key].part=1}
    if(acc>=step.acc&&SONG.rate>=.8){delete PDONE[key].part;toast(`خلصت خطوة بالمسار: ${step.t} (${acc}%)`)}else toast(`الدقة ${acc}% بسرعة ${Math.round(SONG.rate*100)}%. الهدف ${step.acc}% بسرعة 80%`);store.set('pathDone',PDONE)}}}
document.addEventListener('page',e=>{if(e.detail==='path'){libLoad().catch(()=>{});renderPath()}});if(location.hash==='#path')renderPath();

function renderResume(){const S=allSteps(),next=S.filter(s=>!isDone(s)).slice(0,2),rec=(store.get('libRecent',[])||[]).slice(0,2);if(!rec.length&&!Object.keys(PDONE).length){$('#homeResume').hidden=true;return}
  $('#homeResume').hidden=false;$('#homeResumeL').innerHTML=next.map(s=>stepRow(s,true)).join('')+rec.map(r=>`<li><span class="pst r"></span><div><b>${esc(r.n)}</b><span class="note">آخر معزوفة تدربت عليها${r.v&&r.v!=='full'?' · '+VERS[r.v]:''}</span></div><div class="pact"><button data-pplay="${esc(r.id)}" data-pv="${r.v||'full'}">كمّل</button></div></li>`).join('')}
$('#homeResume').addEventListener('click',e=>{const b=e.target.closest('[data-pplay]');if(b){playLib(b.dataset.pplay,b.dataset.pv)}});
document.addEventListener('page',e=>{if(e.detail==='home'){PDONE=store.get('pathDone',{});renderResume()}});if(!location.hash||location.hash==='#home')renderResume();
