/* ---------- challenges: quick competitive games with shareable challenge codes ---------- */
const GAMES={
 read:{n:'سباق قراءة النوتات',d:'تطلع نوتة على المدرج، اضغطها على البيانو بأسرع ما تقدر. 60 ثانية.',sec:60},
 find:{n:'لاقِ المفتاح',d:'يطلع اسم نوتة (مثل F#)، اضغطها بأي أوكتاف. 45 ثانية.',sec:45},
 ear:{n:'أذن ذهبية',d:'أعزف لك مسافة بين نوتتين، وأنت تعرف وش هي. 3 أغلاط وتنتهي.',lives:3},
 chord:{n:'نوع الكورد',d:'كبير، صغير، مخفّض، أو زايد؟ اسمعه واختر. 3 أغلاط وتنتهي.',lives:3}};
const GM={on:null,rnd:null,score:0,streak:0,lives:0,t0:0,q:null,code:'',tim:null};
const IVN=['','نص تون','تون','ثالثة صغيرة','ثالثة كبيرة','رابعة','تريتون','خامسة','سادسة صغيرة','سادسة كبيرة','سابعة صغيرة','سابعة كبيرة','أوكتاف'];
const CHN={maj:['كبير',[0,4,7]],min:['صغير',[0,3,7]],dim:['مخفّض',[0,3,6]],aug:['زايد',[0,4,8]]};
function gRng(code){let s=0;for(const ch of code)s=(s*31+ch.charCodeAt(0))>>>0;s=s||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)%100000)/100000}}
function newCode(){return Math.random().toString(36).slice(2,8).toUpperCase()}
function gamesHome(){const best=store.get('gameBest',{});$('#games').innerHTML=Object.entries(GAMES).map(([k,g])=>`<div class="game"><b>${g.n}</b><span>${g.d}</span><em>أعلى نتيجة: ${best[k]||0}</em><div class="row" style="margin:0"><button class="pri" data-gstart="${k}">العب</button><button data-gcode="${k}">عندي كود تحدي</button></div></div>`).join('')}
function gStart(k,code){GM.on=k;GM.code=code||newCode();GM.rnd=gRng(k+GM.code);GM.score=0;GM.streak=0;GM.lives=GAMES[k].lives||0;GM.t0=performance.now();clearInterval(GM.tim);const st=$('#gameStage');st.hidden=false;st.scrollIntoView({behavior:'smooth',block:'center'});eng();gNext();
  if(GAMES[k].sec)GM.tim=setInterval(()=>{const left=GAMES[k].sec-(performance.now()-GM.t0)/1000;if(left<=0)gEnd();else{const h=$('#gTime');if(h)h.textContent=Math.ceil(left)+'ث'}},200)}
function gHud(){return `<div class="hud"><span>النتيجة: <b>${GM.score}</b></span><span>التتابع: <b>${GM.streak}</b></span>${GAMES[GM.on].sec?`<span id="gTime">${GAMES[GM.on].sec}ث</span>`:`<span>${'♥'.repeat(GM.lives)}${'♡'.repeat(GAMES[GM.on].lives-GM.lives)}</span>`}<span class="note">كود التحدي: <b class="ltr">${GM.code}</b></span></div>`}
function gNext(){const k=GM.on,r=GM.rnd,st=$('#gameStage');
  if(k==='read'){const clef=r()<.5?'t':'b';const W=[0,2,4,5,7,9,11];const base=clef==='t'?60:43;const m=base+12*Math.floor(r()*2)+W[Math.floor(r()*7)];GM.q={m,any:false};st.innerHTML=gHud()+`<div class="gStaff">${staffSVG(clef,[{m,x:150}],{w:300})}</div><p class="note">اضغط النوتة نفسها (بنفس الأوكتاف)</p>`}
  else if(k==='find'){const pc=Math.floor(r()*12);GM.q={pc,any:true};st.innerHTML=gHud()+`<div class="big ltr">${N[pc]}</div><p class="note">اضغطها بأي أوكتاف</p>`}
  else if(k==='ear'){const iv=1+Math.floor(r()*12),lo=55+Math.floor(r()*8);GM.q={iv,lo};const opts=new Set([iv]);while(opts.size<4)opts.add(1+Math.floor(r()*12));const L=[...opts].sort((a,b)=>a-b);
    st.innerHTML=gHud()+`<div class="big">؟</div><button data-gplay>▶ اسمع مرة ثانية</button><div class="opts">${L.map(x=>`<button data-gans="${x}">${IVN[x]}</button>`).join('')}</div>`;gPlay()}
  else if(k==='chord'){const keys=Object.keys(CHN),q=keys[Math.floor(r()*4)],root=55+Math.floor(r()*7);GM.q={q,root};st.innerHTML=gHud()+`<div class="big">؟</div><button data-gplay>▶ اسمع مرة ثانية</button><div class="opts">${keys.map(x=>`<button data-gans="${x}">${CHN[x][0]}</button>`).join('')}</div>`;gPlay()}}
function gPlay(){const q=GM.q;if(GM.on==='ear'){tone(q.lo,0,.9,.7);tone(q.lo+q.iv,.7,1.1,.7)}else if(GM.on==='chord'){CHN[q.q][1].forEach((x,i)=>tone(q.root+x,i*.04,1.6,.6))}}
function gAnswer(ok){if(ok){GM.streak++;GM.score+=1+Math.floor(GM.streak/5);try{tone(84,0,.12,.4)}catch(e){}}else{GM.streak=0;if(GAMES[GM.on].lives){GM.lives--;if(GM.lives<=0){gEnd();return}}try{tone(40,0,.2,.5)}catch(e){}}
  const st=$('#gameStage');st.classList.remove('ok','no');void st.offsetWidth;st.classList.add(ok?'ok':'no');setTimeout(gNext,ok?120:500)}
BUS.on((type,a,b,src)=>{if(type!=='on'||src==='play'||!GM.on||!GM.q||!$('#play.show'))return;const q=GM.q;if(GM.on==='read')gAnswer(a===q.m);else if(GM.on==='find')gAnswer(a%12===q.pc)});
function gEnd(){clearInterval(GM.tim);const k=GM.on;GM.on=null;const best=store.get('gameBest',{});const rec=GM.score>(best[k]||0);if(rec){best[k]=GM.score;store.set('gameBest',best)}
  const hist=store.get('gameHist',[]);hist.unshift({k,s:GM.score,code:GM.code,at:Date.now()});store.set('gameHist',hist.slice(0,60));
  $('#gameStage').innerHTML=`<div class="big">${GM.score}</div><p>${rec?'رقم قياسي جديد 🎉':'نتيجتك'} في «${GAMES[k].n}»</p><p class="note">أرسل الكود لصديقك عشان يلعب نفس الأسئلة بالضبط: <b class="ltr">${k.toUpperCase()}-${GM.code}</b></p><div class="row" style="justify-content:center"><button class="pri" data-gstart="${k}">العب مرة ثانية</button><button data-gcopy="${k.toUpperCase()}-${GM.code}">انسخ كود التحدي</button></div>`;gamesHome()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-gstart],[data-gcode],[data-gans],[data-gplay],[data-gcopy]');if(!b)return;
  if(b.dataset.gstart)gStart(b.dataset.gstart);else if(b.dataset.gcode){const c=prompt('الصق كود التحدي (مثل EAR-K3X9QZ)');if(!c)return;const m=c.trim().toUpperCase().match(/^([A-Z]+)-([A-Z0-9]{4,})$/);const k=m&&m[1].toLowerCase();if(!m||!GAMES[k]){toast('الكود مو صحيح');return}gStart(k,m[2])}
  else if(b.dataset.gplay!=null)gPlay();else if(b.dataset.gans!=null){const q=GM.q;gAnswer(GM.on==='ear'?+b.dataset.gans===q.iv:b.dataset.gans===q.q)}
  else if(b.dataset.gcopy){navigator.clipboard.writeText('تحداك '+((store.get('profile',{})||{}).name||'صديقك')+' في تطبيق بيانو! الكود: '+b.dataset.gcopy).then(()=>toast('نسخت الكود'))}});
addEventListener('hashchange',()=>{if(location.hash==='#play')gamesHome();else if(GM.on){clearInterval(GM.tim);GM.on=null}});setTimeout(()=>{if(location.hash==='#play')gamesHome()},300);
