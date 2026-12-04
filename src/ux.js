/* ---------- friendlier app: recording dialog, quick settings, "!" explanations, welcome, local account, share ---------- */
const HELP={
 aSrc:['مصدر الصوت في التسجيل','«صوت البرنامج» يسجّل البيانو الداخلي بجودة استوديو. «صوت الجهاز» يسجّل كل اللي يطلع من الكمبيوتر، وهذا اللي يجيب صوت نوار من Kontakt. «جهاز خارجي» يسجّل من مايك أو كرت صوت تختاره.'],
 q:['جودة الرسم','«عادي» أخف على الجهاز. «عالي» أوضح. «أقصى» يرسم الصورة بدقة أكبر من الشاشة ثم يصغّرها، فتطلع الحواف ناعمة جدًا، بس يحتاج كرت شاشة قوي.'],
 aspect:['أبعاد الفيديو','16:9 لليوتيوب والشاشات. 9:16 للريلز والتيك توك والستوري. 1:1 للإنستقرام. «حسب الشاشة» ياخذ شكل نافذتك.'],
 extLat:['تأخير صوت نوار','Kontakt يحتاج وقت قليل عشان يطلع الصوت. هنا تأخّر الرسم بنفس الوقت، عشان النوتة تلمس الخط بنفس اللحظة اللي تسمعها. لو تشوف النوتة توصل قبل الصوت، ارفعه.'],
 mem:['ذاكرة الصوت','كم من الرام ينحجز لعينات البيانو الأصلية. 2 جيجا كافية لأغلب العزف، و3 جيجا تخلي كل الطبقات جاهزة من أول ضغطة.'],
 width:['عرض الستيريو','0% يخلي الصوت مونو في النص. 100% زي ما انسجل بالمايكين. فوق 100% يوسّع الصوت أكثر من الطبيعي.'],
 bal:['التوازن يمين ويسار','حرّكه لليمين يطلع الصوت من اليمين بس، ولليسار من اليسار بس، والنص للثنين بالتساوي.'],
 res:['رنين الأوتار','لما ترفع إصبعك عن مفتاح، الأوتار الثانية تهتز شوي مثل البيانو الحقيقي. هنا تتحكم بقوته.'],
 loud:['مستوى الملفات','LUFS هو مقياس العلو اللي تستخدمه يوتيوب وسبوتيفاي. ‎-14 يخلي فيديوك بنفس علو باقي الفيديوهات بدون ما المنصة تخفّضه.'],
 perf:['الأداء','«عزف بشري» تسمع تسجيل عازف حقيقي بقوة كل ضغطة ودواسته. «تعبيري» البرنامج يعزف بتعبير محسوب. «آلي» كل النوتات بنفس القوة، مفيد لما تبي تسمع النوتات بوضوح.'],
 ped:['مين يدوس الدواسة','«تلقائي»: البرنامج يدوس عنك إلا إذا كنت تعزف باليدين. «أنا»: أنت تدوس، واللمبة تقول لك متى تدوس ومتى تفك. «البرنامج»: هو يدوس دايم.'],
 dyn:['تدريب القوة','لون النوتة يقول لك قوتها: الأفتح أقوى. ولما تفعّل التدريب، يطلع فوق كل نوتة تضغطها «أقوى» أو «أخف» أو ✓.'],
 sheet:['الشيت','نوتة المعزوفة الحقيقية، والمازورة اللي تنعزف تتلوّن ويمشي معها خط ذهبي. اضغط أي مازورة وتبدأ منها.']};
function helpPop(key,btn){const h=HELP[key];if(!h)return;let p=$('#hlpPop');if(!p){p=document.createElement('div');p.id='hlpPop';p.className='hlpPop';p.setAttribute('role','dialog');document.body.appendChild(p);addEventListener('pointerdown',e=>{if(!e.target.closest('#hlpPop,.hlp'))p.hidden=true},true)}
  p.innerHTML=`<b>${esc(h[0])}</b><p>${esc(h[1])}</p><div class="hlpDemo" data-demo="${key}"><i></i><i></i><i></i></div>`;p.hidden=false;const r=btn.getBoundingClientRect();p.style.top=Math.min(innerHeight-200,r.bottom+8)+'px';p.style.left=Math.max(10,Math.min(innerWidth-330,r.left-150))+'px'}
function addHelp(sel,key){const el=typeof sel==='string'?$(sel):sel;if(!el||el.querySelector(':scope > .hlp')||el.nextElementSibling&&el.nextElementSibling.classList&&el.nextElementSibling.classList.contains('hlp'))return;const b=document.createElement('button');b.type='button';b.className='hlp';b.textContent='!';b.setAttribute('aria-label','شرح: '+HELP[key][0]);b.onclick=e=>{e.stopPropagation();helpPop(key,b)};el.insertAdjacentElement('afterend',b)}
setTimeout(()=>{[['#stASrc','aSrc'],['#stQ','q'],['#stAspect','aspect'],['label[for="extLat"]','extLat'],['label[for="hqMem"]','mem'],['label[for="tnWidth"]','width'],['label[for="tnRes"]','res'],['label[for="stLoud"]','loud'],['#sgPerf','perf'],['#sgPed','ped'],['#sgDyn','dyn'],['#stSheet','sheet']].forEach(([s,k])=>{try{addHelp(s,k)}catch(e){}})},400);

/* ----- recording dialog ----- */
function recDialog(){let d=$('#recDlg');if(!d){d=document.createElement('dialog');d.id='recDlg';d.className='dlg';document.body.appendChild(d)}
  const seg=(name,opts,cur)=>`<div class="seg" data-seg="${name}">${opts.map(([v,l,sub])=>`<button type="button" data-v="${v}" class="${String(cur)===String(v)?'sel':''}"><b>${l}</b>${sub?`<small>${sub}</small>`:''}</button>`).join('')}</div>`;
  const pres=Object.entries(NPRESETS).map(([k,p])=>`<option value="${k}" ${S.preset===k?'selected':''}>${esc(p.n)}</option>`).join('');
  d.innerHTML=`<form method="dialog" class="dlgIn"><header><h2>تسجيل جديد</h2><button value="x" class="dlgX" aria-label="إغلاق">×</button></header>
    <section><h3>وش تسجّل؟</h3>${seg('vid',[[1,'فيديو وصوت','للنشر والمشاركة'],[0,'صوت وميدي بس','أخف، وتقدر تطلع فيديو بعدين']],S.vid?1:0)}</section>
    <section><h3>الصوت <button type="button" class="hlp" data-h="aSrc">!</button></h3>${seg('aSrc',[['internal','صوت البرنامج','بيانو الاستوديو'],['system','صوت الجهاز','يشمل نوار'],['device','جهاز إدخال','مثل Sonar Stream'],['both','الاثنين','البرنامج + جهاز']],S.aSrc)}
      <label class="devOnly" style="display:block;margin-top:10px">جهاز الإدخال <select name="dev" id="dlgDev"><option value="">…</option></select></label>
      <div class="dlgLvl"><span class="lvlBar"><i></i></span><b id="dlgLvlT">—</b></div>
      <p class="dlgWarn" id="dlgWarn" hidden>نوار شغّال، فصوت البرنامج ساكت والفيديو بيطلع بدون صوت. اختر «جهاز إدخال» وحدد <b>SteelSeries Sonar – Stream</b> (أو القناة اللي فيها نوار)، وتأكد إن المؤشر يتحرك وأنت تعزف.</p></section>
    <section class="vidOnly"><h3>الصورة <button type="button" class="hlp" data-h="aspect">!</button></h3>${seg('aspect',[['auto','حسب الشاشة'],['16:9','يوتيوب 16:9'],['9:16','ريلز وتيك توك 9:16'],['1:1','مربع 1:1']],S.aspect)}
      <div class="dlgRow"><label>الدقة ${seg('res',[[720,'720p'],[1080,'1080p'],[1440,'1440p'],[2160,'4K']],S.res)}</label><label>الفريمات ${seg('fps',[[30,'30'],[60,'60'],[120,'120']],S.fps)}</label></div>
      <div class="dlgRow"><label>الشكل <select name="preset"><option value="">الشكل الحالي</option>${pres}</select></label><label>العنوان على الفيديو <input name="title" value="${esc(S.title||'')}" placeholder="مثلاً: ضوء القمر · بدر"></label></div></section>
    <section><h3>البداية</h3><div class="dlgRow"><label class="tg"><input type="checkbox" name="full" ${S.recFull!==false?'checked':''}> ملء الشاشة وجاهز للتصوير</label><label class="tg"><input type="checkbox" name="cd" ${S.recCd!==false?'checked':''}> عد تنازلي 3 ثواني</label></div></section>
    <div class="dlgFoot"><button value="x" class="ghost">إلغاء</button><button value="go" class="recGo">● ابدأ التسجيل</button></div></form>`;
  const vidOnly=()=>d.querySelectorAll('.vidOnly').forEach(x=>x.hidden=!S.vid);vidOnly();
  const devOnly=()=>d.querySelectorAll('.devOnly').forEach(x=>x.hidden=!(S.aSrc==='device'||S.aSrc==='both'));devOnly();
  const fillDev=async()=>{try{if(!AUD.extStream&&(S.aSrc==='device'||S.aSrc==='both'))await openExternal('device');const ds=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audioinput');const sel=d.querySelector('#dlgDev');
    sel.innerHTML=ds.map((x,i)=>`<option value="${esc(x.deviceId)}">${esc(x.label||'جهاز إدخال '+(i+1))}</option>`).join('')||'<option value="">ما فيه أجهزة</option>';const cur=AUD.extStream&&AUD.extStream.getAudioTracks()[0];const id=S.dev||(cur&&cur.getSettings().deviceId)||'';if(id)sel.value=id}catch(e){}};
  try{lvlArm()}catch(e){}fillDev();
  d.querySelector('#dlgDev').onchange=async e=>{const v=e.target.value;const m=$('#stDev');if(m){if(![...m.options].some(o=>o.value===v)){const o=document.createElement('option');o.value=v;o.textContent=e.target.selectedOptions[0].textContent;m.appendChild(o)}m.value=v;m.dispatchEvent(new Event('change'))}else{S.dev=v;saveS();await openExternal('device')}};
  d.querySelectorAll('.seg').forEach(g=>g.onclick=e=>{const b=e.target.closest('button[data-v]');if(!b)return;g.querySelectorAll('button').forEach(x=>x.classList.toggle('sel',x===b));const k=g.dataset.seg,v=b.dataset.v;
    if(k==='vid'){const c=$('#stVid');c.checked=v==='1';c.dispatchEvent(new Event('change'));vidOnly()}else{const tb=$(`#st${k==='aSrc'?'ASrc':k==='aspect'?'Aspect':k==='res'?'Res':'Fps'} [data-v="${v}"]`);if(tb)tb.click();if(k==='aSrc'){devOnly();setTimeout(fillDev,400)}}});
  d.querySelectorAll('[data-h]').forEach(b=>b.onclick=e=>{e.preventDefault();helpPop(b.dataset.h,b)});
  d.onclose=async()=>{if(d.returnValue!=='go')return;const f=d.querySelector('form');const pr=f.preset.value;if(pr)applyPreset(pr);if(f.title.value!==(S.title||'')){$('#stTitle').value=f.title.value;$('#stTitle').dispatchEvent(new Event('input'));const to=$('#stTitleOn');if(to&&!!f.title.value!==to.checked){to.checked=!!f.title.value;to.dispatchEvent(new Event('change'))}}
    S.recFull=f.full.checked;S.recCd=f.cd.checked;saveS();if(S.recFull)recModeOn();
    if(S.recCd){REC.cd=performance.now()+3000;try{hudSync()}catch(e){}countdown(3,async()=>{REC.cd=0;await startRec();try{hudSync()}catch(e){}})}else{await startRec();try{hudSync()}catch(e){}}};
  d.showModal()}
function countdown(n,done){let o=$('#cdOverlay');if(!o){o=document.createElement('div');o.id='cdOverlay';o.className='cdOverlay';(stage||document.body).appendChild(o)}o.hidden=false;let k=n;const tick=()=>{if(k===0){o.hidden=true;done();return}o.textContent=k;o.classList.remove('pop');void o.offsetWidth;o.classList.add('pop');k--;setTimeout(tick,1000)};tick()}
$('#stRec').onclick=()=>{eng();if(REC.on){stopRec();try{hudSync()}catch(e){}return}recDialog()};

/* ----- welcome with date and time ----- */
function greet(){const el=$('#welcome');if(!el)return;const d=new Date(),h=d.getHours();const nm=(store.get('profile',{})||{}).name;const g=h<5?'سهرانين':h<12?'صباح الخير':h<17?'يا هلا':'مساء الخير';
  let hij='';try{hij=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(d)}catch(e){}
  const greg=new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d);const tm=new Intl.DateTimeFormat('ar-SA-u-nu-latn',{hour:'numeric',minute:'2-digit'}).format(d);
  el.innerHTML=`<b>${g}${nm?' يا '+esc(nm):''}</b><span>${greg}${hij?' · '+hij:''}</span><span class="ltr clk">${tm}</span>`}
setInterval(greet,15000);setTimeout(greet,50);

/* ----- quick settings drawer ----- */
function qsOpen(){let d=$('#qs');if(!d){d=document.createElement('aside');d.id='qs';d.className='qs';d.setAttribute('aria-label','الإعدادات السريعة');document.body.appendChild(d)}const TN=settingsSound.tone;TN.bal??=0;
  const instOpts=[...document.querySelectorAll('#stInst button')].map(b=>`<option value="${esc(b.dataset.v)}" ${settingsSound.inst===b.dataset.v?'selected':''}>${esc(b.textContent)}</option>`).join('');
  const P=store.get('profile',{})||{};
  d.innerHTML=`<header><h2>الإعدادات</h2><button class="dlgX" data-qs="close" aria-label="إغلاق">×</button></header>
  <div class="qsProf"><i style="background:${esc(P.col||'#d4ad62')}">${esc((P.name||'؟').slice(0,1))}</i><div><b>${esc(P.name||'حسابك')}</b><span>${P.name?(P.lock?'محمي بكلمة مرور':'حساب محلي على هالجهاز'):'سوّ حسابك'}</span></div><a href="#account" data-qs="close">${P.name?'إدارة':'سجّل'}</a></div>
  <section><h3>الصوت</h3>
   <label>الآلة<select data-k="inst">${instOpts}</select></label>
   <label>مستوى الصوت<input type="range" data-k="vol" min="0" max="100" value="${Math.round(settingsSound.vol*100)}"></label>
   <label>التوازن <button type="button" class="hlp" data-h="bal">!</button><span class="qsBal"><small>يسار</small><input type="range" data-k="bal" min="-100" max="100" step="5" value="${Math.round(TN.bal*100)}"><small>يمين</small></span></label>
   <label class="tg"><input type="checkbox" data-k="ext" ${EXT.on?'checked':''}> صوت نوار (Kontakt)</label></section>
  <section><h3>الميترونوم</h3><div class="qsMet"><button type="button" data-qs="met" class="${MET.on?'pri':''}">${MET.on?'وقّف':'شغّل'}</button><button type="button" data-qs="m-">−</button><b class="ltr" id="qsBpm">${MET.bpm}</b><button type="button" data-qs="m+">+</button><select data-k="beats">${[2,3,4,6].map(n=>`<option ${MET.beats===n?'selected':''}>${n}</option>`).join('')}</select><button type="button" data-qs="song" title="خذ السرعة من المعزوفة الحالية">من المعزوفة</button></div></section>
  <section><h3>الشكل</h3><label>شكل البرنامج<select data-k="look">${[['lacquer','ورنيش وعاج'],['velvet','مخمل'],['paper','ورق'],['night','ليل'],['desert','ليل الصحراء'],['emerald','زمرّد'],['sakura','ساكورا'],['oled','أسود تام']].map(([v,l])=>`<option value="${v}" ${(localStorage.getItem('pianoLook')||'lacquer')===v?'selected':''}>${l}</option>`).join('')}</select></label>
   <label>شكل النوتات والخلفية<select data-k="preset"><option value="">—</option>${Object.entries(NPRESETS).map(([k,p])=>`<option value="${k}" ${S.preset===k?'selected':''}>${esc(p.n)}</option>`).join('')}</select></label></section>
  <section><h3>التدريب</h3><label>الدواسة <button type="button" class="hlp" data-h="ped">!</button><select data-k="pedWho">${[['auto','تلقائي'],['app','البرنامج'],['me','أنا']].map(([v,l])=>`<option value="${v}" ${(S.pedWho||'auto')===v?'selected':''}>${l}</option>`).join('')}</select></label>
   <label class="tg"><input type="checkbox" data-k="dyn" ${S.dynCoach?'checked':''}> درّبني على قوة الضغط</label><label class="tg"><input type="checkbox" data-k="sheet" ${SHEET.on?'checked':''}> الشيت فوق النوتات</label></section>
  <details class="qsAdv"><summary>إعدادات متقدمة</summary>
   <label>تأخير صوت نوار <button type="button" class="hlp" data-h="extLat">!</button><input type="range" data-k="extLat" min="0" max="250" step="5" value="${S.extLat??60}"><output>${S.extLat??60}ms</output></label>
   <label>عرض الستيريو <button type="button" class="hlp" data-h="width">!</button><input type="range" data-k="width" min="0" max="160" value="${Math.round((TN.width??1)*100)}"></label>
   <label>رنين الأوتار <button type="button" class="hlp" data-h="res">!</button><input type="range" data-k="res" min="0" max="200" value="${Math.round((TN.res??1)*100)}"></label>
   <label>السطوع<input type="range" data-k="bright" min="40" max="160" value="${Math.round(TN.bright*100)}"></label>
   <label>ذاكرة الصوت <button type="button" class="hlp" data-h="mem">!</button><select data-k="mem">${[1,2,3].map(n=>`<option value="${n}" ${(settingsSound.mem||2)===n?'selected':''}>${n} جيجا</option>`).join('')}</select></label>
   <label>جودة الرسم <button type="button" class="hlp" data-h="q">!</button><select data-k="q">${[['auto','عادي'],['high','عالي'],['max','أقصى']].map(([v,l])=>`<option value="${v}" ${S.q===v?'selected':''}>${l}</option>`).join('')}</select></label>
   <label>مستوى الملفات <button type="button" class="hlp" data-h="loud">!</button><select data-k="loud">${[['peak','أعلى مستوى'],['-14','‎-14 LUFS'],['-16','‎-16 LUFS'],['-18','‎-18 LUFS']].map(([v,l])=>`<option value="${v}" ${(S.loud||'peak')===v?'selected':''}>${l}</option>`).join('')}</select></label>
   <a href="#studio" data-qs="close" class="qsMore" onclick="setTimeout(()=>document.querySelector('[data-tab=sound]')?.click(),200)">كل إعدادات الصوت والأجهزة ←</a></details>
  <section><button type="button" class="qsShare" data-qs="share">↗ شارك البرنامج</button></section>`;
  d.classList.add('open');document.body.classList.add('qsOn')}
function qsClose(){const d=$('#qs');if(d)d.classList.remove('open');document.body.classList.remove('qsOn')}
document.addEventListener('input',e=>{const el=e.target.closest&&e.target.closest('#qs [data-k]');if(!el)return;const k=el.dataset.k,v=el.type==='checkbox'?el.checked:el.value,TN=settingsSound.tone;
  if(k==='vol'){settingsSound.vol=v/100;if(ENG)ENG.out.gain.value=settingsSound.vol;store.set('sound',settingsSound);const sv=$('#stVol');if(sv){sv.value=v;sv.dispatchEvent(new Event('input'))}}
  else if(k==='bal'||k==='width'||k==='res'||k==='bright'){TN[k]=v/100;store.set('sound',settingsSound);if(ENG){ENG.tone=TN;ENG.setStereo()}}
  else if(k==='extLat'){S.extLat=+v;saveS();el.nextElementSibling.textContent=v+'ms';const x=$('#extLat');if(x){x.value=v;$('#extLatV').textContent=v+'ms'}}});
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('#qs [data-k]');if(!el)return;const k=el.dataset.k,v=el.type==='checkbox'?el.checked:el.value;
  if(k==='inst'){const b=$(`#stInst [data-v="${v}"]`);if(b)b.click()}else if(k==='ext'){if(v)$('#extGo').click();else $('#extOff').click()}
  else if(k==='beats'){const b=$(`[data-mb="${v}"]`);if(b)b.click();else MET.beats=+v}else if(k==='look'){try{setLook(v)}catch(e){document.documentElement.dataset.look=v;localStorage.setItem('pianoLook',v)}}
  else if(k==='preset'&&v)applyPreset(v);else if(k==='pedWho'){S.pedWho=v;saveS();pedReset(SONG.time);try{$('#sgPed').textContent='الدواسة: '+{auto:'تلقائي',app:'البرنامج',me:'أنا'}[v]}catch(x){}}
  else if(k==='dyn'){if(!!S.dynCoach!==v)$('#sgDyn').click()}else if(k==='sheet'){if(SHEET.on!==v)$('#stSheet').click()}
  else if(k==='mem'){const m=$('#hqMem');m.value=v;m.dispatchEvent(new Event('change'))}else if(k==='q'){const b=$(`#stQ [data-v="${v}"]`);if(b)b.click()}else if(k==='loud'){const m=$('#stLoud');m.value=v;m.dispatchEvent(new Event('change'))}});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#qs [data-qs],#qs [data-h]');if(!b)return;if(b.dataset.h){e.preventDefault();helpPop(b.dataset.h,b);return}const a=b.dataset.qs;
  if(a==='close')qsClose();else if(a==='met'){$('#mGo').click();b.textContent=MET.on?'وقّف':'شغّل';b.classList.toggle('pri',MET.on)}else if(a==='m-'||a==='m+'){$(a==='m-'?'#mMinus':'#mPlus').click();$('#qsBpm').textContent=MET.bpm}
  else if(a==='song'){const bpm=SONG.lib&&LIBX.byId[SONG.lib.id]?LIBX.byId[SONG.lib.id].bpm:null;if(bpm){const sl=$('#mSlider');sl.value=Math.round(bpm*SONG.rate);sl.dispatchEvent(new Event('input'));$('#qsBpm').textContent=MET.bpm;toast('الميترونوم على سرعة المعزوفة')}else toast('افتح معزوفة من المكتبة أول')}
  else if(a==='share')shareApp()});
addEventListener('keydown',e=>{if(e.key==='Escape')qsClose()},true);addEventListener('hashchange',()=>qsClose());
async function shareApp(){const url='https://claude.ai/artifact/Fxn9uqwCddsybeL7iMNadT';const text='بيانو: تعلّم واعزف وسجّل. فيه عزف بشري حقيقي، وشيت يمشي معك، ومدرب يقارن كل ضغطة.';
  try{if(navigator.share){await navigator.share({title:'بيانو',text,url});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+'\n'+url);toast('نسخت الرابط. ملاحظة: الرابط يشتغل لصديقك بعد ما تفعّل المشاركة من زر Share في صفحة البرنامج على claude.ai')}catch(e){toast(url)}}

/* ----- local account: name, colour, optional password lock, remember this device ----- */
async function sha(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function acctRender(){const P=store.get('profile',{})||{};const el=$('#acctBox');if(!el)return;
  el.innerHTML=`<div class="acctCard"><i style="background:${esc(P.col||'#d4ad62')}">${esc((P.name||'؟').slice(0,1))}</i><div><b>${esc(P.name||'ما سويت حساب بعد')}</b><span>${P.name?(P.lock?'محمي بكلمة مرور'+(P.remember?' · هالجهاز محفوظ':''):'بدون كلمة مرور'):''}</span></div></div>
   <form id="acctForm" class="acctForm"><label>اسم المستخدم<input name="name" required maxlength="24" value="${esc(P.name||'')}" autocomplete="username"></label>
    <label>لونك<input type="color" name="col" value="${esc(P.col||'#d4ad62')}"></label>
    <label>${P.lock?'كلمة مرور جديدة (اتركها فاضية إذا ما تبي تغيّرها)':'كلمة مرور (اختياري)'}<input type="password" name="pw" minlength="4" autocomplete="new-password"></label>
    ${P.lock?'<label>كلمة المرور الحالية<input type="password" name="old" autocomplete="current-password"></label>':''}
    <label class="tg"><input type="checkbox" name="remember" ${P.remember!==false?'checked':''}> تذكّر هالجهاز (ما يسألك كلمة المرور كل مرة)</label>
    <div class="row"><button class="pri">احفظ</button>${P.lock?'<button type="button" id="acctLockNow">اقفل الحين</button><button type="button" id="acctNoPw">شيل كلمة المرور</button>':''}</div></form>`;
  $('#acctForm').onsubmit=async e=>{e.preventDefault();const f=e.target,Q={...P};if(P.lock&&(f.pw.value||false)){if(await sha(f.old.value)!==P.lock){toast('كلمة المرور الحالية غلط');return}}
    Q.name=f.name.value.trim();Q.col=f.col.value;Q.remember=f.remember.checked;if(f.pw.value){Q.lock=await sha(f.pw.value)}store.set('profile',Q);if(Q.remember)localStorage.setItem('pianoTrust','1');toast('انحفظ حسابك ✓');acctRender();greet()};
  const ln=$('#acctLockNow');if(ln)ln.onclick=()=>{localStorage.removeItem('pianoTrust');lockScreen()};const np=$('#acctNoPw');if(np)np.onclick=async()=>{const o=prompt('اكتب كلمة المرور الحالية');if(o==null)return;if(await sha(o)!==P.lock){toast('غلط');return}delete P.lock;store.set('profile',P);acctRender()}}
function lockScreen(){const P=store.get('profile',{})||{};if(!P.lock)return;let l=$('#lockScr');if(!l){l=document.createElement('div');l.id='lockScr';l.className='lockScr';document.body.appendChild(l)}
  l.innerHTML=`<form><i style="background:${esc(P.col||'#d4ad62')}">${esc((P.name||'؟').slice(0,1))}</i><h2>هلا ${esc(P.name||'')}</h2><input type="password" placeholder="كلمة المرور" autocomplete="current-password" autofocus><label class="tg"><input type="checkbox" checked> تذكّر هالجهاز</label><button class="pri">دخول</button><p class="note"></p></form>`;l.hidden=false;
  l.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.target;if(await sha(f.querySelector('input[type=password]').value)===P.lock){if(f.querySelector('input[type=checkbox]').checked)localStorage.setItem('pianoTrust','1');l.hidden=true}else f.querySelector('.note').textContent='كلمة المرور غلط'}}
setTimeout(()=>{const P=store.get('profile',{})||{};if(P.lock&&!localStorage.getItem('pianoTrust'))lockScreen()},200);
addEventListener('hashchange',()=>{if(location.hash==='#account')acctRender()});setTimeout(()=>{if(location.hash==='#account')acctRender()},300);
(()=>{const b=document.createElement('button');b.className='qsFab';b.type='button';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg><span>الإعدادات</span>';b.onclick=()=>{$('#qs.open')?qsClose():qsOpen()};
  const slot=$('#qsSlot');if(slot)slot.replaceWith(b);else document.body.appendChild(b)})();
