/* ---------- Noire / Kontakt health check: what reaches Kontakt, from whom, twice or once, and how late ----------
   Badr's report: straight from the keyboard Noire is clean; through the app it gets muffled and breaks up, worst on heavy chords.
   The usual causes, in order of how often they bite:
   1) every note arriving twice (Kontakt listens to the keyboard AND to loopMIDI while the app passes the keyboard on),
   2) two hands on one pedal (the song's pedal lifting while your foot holds it),
   3) the song re-striking or releasing a key you are holding,
   4) the browser handing MIDI to us late when a frame is busy (uneven timing, smeared chords),
   5) Kontakt itself: voice limit, CPU overload protection, buffer, a hot master channel.
   This panel measures 1-4 live and walks through 5. */
const NOIRE={log:[],n:{you:0,app:0,dup:0,kept:0,pedHeld:0},last:new Map(),t0:performance.now(),ui:null,
  sent(b,who,lag){const s=b[0]&0xf0,now=performance.now();this.n[who==='you'?'you':'app']++;
    if(s===0x90&&b[2]>0){const p=this.last.get(b[1]);if(p&&now-p.t<25&&p.who!==who)this.n.dup++;this.last.set(b[1],{t:now,who})}
    this.log.push([now,who,b[0],b[1],b[2],lag??null]);if(this.log.length>160)this.log.shift();this.dirty=true},
  count(k){this.n[k]=(this.n[k]||0)+1;this.dirty=true},
  reset(){this.log=[];this.n={you:0,app:0,dup:0,kept:0,pedHeld:0};this.last.clear();EXT.lagS=[];this.t0=performance.now();this.dirty=true},
  lag(){const L=EXT.lagS;if(!L.length)return null;const q=[...L].sort((a,b)=>a-b);return {avg:q.reduce((a,b)=>a+b,0)/q.length,p90:q[Math.floor(q.length*.9)],max:q[q.length-1],n:q.length}}};
window.NOIRE=NOIRE;
/* while Kontakt plays, draw at ~60 fps (not 144/165): the browser and Kontakt share the CPU, and the piano comes first */
setInterval(()=>{let rec=false;try{rec=!!(REC&&REC.on)}catch(e){}const want=EXT.on&&!!EXT.out()&&!rec&&store.get('noireLite',true)?1000/60:0;if((window.__fpsCapMs||0)!==want)window.__fpsCapMs=want||undefined},1000);
(()=>{const box=$('#nxBox');if(!box)return;
  const modeNote={thru:'البرنامج ياخذ عزفك من البيانو ويوصّله لنوار. هنا لازم يكون كيبوردك <b>مطفي</b> داخل Kontakt (Options ← MIDI)، وloopMIDI بس شغّال، وإلا توصل كل نوتة مرتين.',
    direct:'البيانو موصول بنوار مباشرة، والبرنامج يسمع ويرسم ويعلّم بس، وما يرسل عزفك. هنا فعّل كيبوردك داخل Kontakt على <b>Port A</b>، وخلّ loopMIDI شغّال بعد عشان الأغاني اللي يعزفها البرنامج توصل. هذا أصفى صوت وأسرع.'};
  const upd=()=>{$$('#extMode button').forEach(b=>b.classList.toggle('sel',b.dataset.v===EXT.mode));$('#extModeNote').innerHTML=modeNote[EXT.mode]};
  $('#extMode').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;EXT.mode=b.dataset.v;store.set('extMode',EXT.mode);upd();
    toast(EXT.mode==='direct'?'تمام: نوار ياخذ من البيانو مباشرة. تأكد إن كيبوردك شغّال في Kontakt':'تمام: البرنامج يوصّل عزفك. طفّ كيبوردك داخل Kontakt عشان ما يتكرر')};upd();
  /* the double test: stop passing notes on for a few seconds; if Noire still sounds, Kontakt hears the keyboard itself */
  $('#nxDup').onclick=()=>{if(!EXT.on||!EXT.out()){toast('شغّل صوت نوار أول من فوق');return}const keep=EXT.mode;EXT.mode='direct';const q=$('#nxDupQ');q.hidden=false;let left=8;
    const tick=()=>{$('#nxDupT').textContent=left>0?`اعزف أي نوتات الحين (${left})… سمعت صوت من نوار؟`:'سمعت صوت من نوار وأنت تعزف؟';if(left-->0)q._t=setTimeout(tick,1000)};tick();
    const done=heard=>{clearTimeout(q._t);EXT.mode=keep;q.hidden=true;
      if(heard){$('#nxDupR').innerHTML='<b>لقيت السبب غالبًا:</b> Kontakt يسمع البيانو بنفسه، والبرنامج كان يوصّل نفس النوتات مرة ثانية، فكل نوتة تنعزف مرتين. هذا اللي يكتم الصوت ويخربه بالكوردات الثقيلة. الحل: <button class="pri" id="nxFix">خلّها مباشرة</button> (البرنامج يسمع بس، ونوار ياخذ من البيانو).';
        $('#nxFix').onclick=()=>{EXT.mode='direct';store.set('extMode','direct');upd();$('#nxDupR').textContent='صار مباشر ✓ جرّب الحين وقل لي إذا انحل.'}}
      else $('#nxDupR').textContent=EXT.mode==='thru'?'تمام: Kontakt ما يسمع البيانو إلا من البرنامج، فما فيه تكرار من هالجهة.':'Kontakt ما يسمع البيانو مباشرة. في الوضع المباشر لازم تفعّل كيبوردك داخل Kontakt على Port A، أو ارجع لـ«البرنامج يوصّله».'};
    $('#nxYes').onclick=()=>done(true);$('#nxNo').onclick=()=>done(false)};
  $('#nxReset').onclick=()=>{NOIRE.reset();paint()};
  const lite=$('#nxLite');if(lite){lite.checked=store.get('noireLite',true);lite.onchange=()=>store.set('noireLite',lite.checked)}
  const typ=(s,d1,d2)=>{const c=s&0xf0;if(c===0x90&&d2>0)return ['نوتة',nn(d1),d2];if(c===0x80||c===0x90)return ['رفع',nn(d1),''];if(c===0xb0){const nm={64:'الدواسة',66:'سوستينوتو',67:'الدواسة الناعمة',123:'إيقاف الكل',120:'إسكات'}[d1]||('CC'+d1);return [nm,'',d2]}return ['أخرى','','']};
  function paint(){if(box.closest('[hidden]')||!$('#nxDiag').open)return;NOIRE.dirty=false;const n=NOIRE.n,L=NOIRE.lag(),warn=[];
    if(n.dup>2)warn.push(`وصلت ${n.dup} نوتة مرتين ورا بعض. اضغط «فحص التكرار» تحت.`);
    if(L&&L.n>30&&L.p90>12)warn.push(`المتصفح يتأخر في تسليم عزفك (أغلب الوقت ${Math.round(L.p90)}ms). البرنامج يثبّت التوقيت، بس الأصفى إن البيانو يروح لنوار مباشرة.`);
    if(n.twin)warn.push(`عزفك كان يوصل مرتين من نفس البيانو، وشلت النسخة الثانية ${n.twin} مرة. كذا كل نوتة تنعزف مرة وحدة.`);
    if(n.pedHeld)warn.push(`البرنامج سكت عن دواسته ${n.pedHeld} مرة لأن رجلك كانت على الدواسة. ممتاز، كذا ما يتضاربون.`);
    $('#nxStats').innerHTML=[['عزفك اللي وصل',n.you],['نوتات البرنامج',n.app],['تكرار',n.dup],['نوتات حميتها لك',n.kept],['تأخير المتصفح',L&&L.n>8?`${L.avg.toFixed(1)} / ${Math.round(L.max)}ms`:'—'],['تثبيت التوقيت',EXT.mode==='thru'?EXT.leadMs.toFixed(1)+'ms':'مباشر']].map(([k,v])=>`<div><b>${esc(String(v))}</b><span>${k}</span></div>`).join('');
    $('#nxWarn').innerHTML=warn.map(w=>`<p class="note" style="margin:4px 0">• ${esc(w)}</p>`).join('');
    $('#nxLog').innerHTML=NOIRE.log.slice(-28).reverse().map(([t,who,s,d1,d2,lag])=>{const [ty,nt,v]=typ(s,d1,d2);return `<tr><td class="ltr">${((t-NOIRE.t0)/1000).toFixed(2)}</td><td>${who==='you'?'أنت':'البرنامج'}</td><td>${ty}</td><td class="ltr">${nt}</td><td class="ltr">${v}</td><td class="ltr">${lag!=null?lag.toFixed(1):''}</td></tr>`}).join('')}
  NOIRE.ui=paint;$('#nxDiag').addEventListener('toggle',paint);setInterval(()=>{if(NOIRE.dirty)paint()},400)})();
