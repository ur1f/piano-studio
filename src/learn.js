/* ---------- staff drawing ---------- */
const PCL=[[0,0],[0,1],[1,0],[1,1],[2,0],[3,0],[3,1],[4,0],[4,1],[5,0],[5,1],[6,0]];
const WHITE=[0,2,4,5,7,9,11];
const stepOf=m=>{const o=Math.floor(m/12)-1,[li,acc]=PCL[m%12];return {step:o*7+li,acc}};
const midiOfStep=s=>{const o=Math.floor(s/7),li=((s%7)+7)%7;return (o+1)*12+WHITE[li]};
const CLEF={t:{base:30,glyph:'𝄞',gy:128,gs:70},b:{base:18,glyph:'𝄢',gy:96,gs:58}};
function staffSVG(clef,notes,o={}){const W=o.w||520,bot=120,sp=6,c=CLEF[clef],y=s=>bot-(s-c.base)*sp;let s='';
  for(let i=0;i<5;i++)s+=`<line x1="10" x2="${W-10}" y1="${bot-i*12}" y2="${bot-i*12}" stroke="#222" stroke-width="1.2"/>`;
  s+=`<text x="18" y="${c.gy}" font-family="'Noto Music','Segoe UI Symbol','Apple Symbols',serif" font-size="${c.gs}" fill="#111">${c.glyph}</text>`;
  notes.forEach((n,i)=>{const x=n.x??(o.x||(110+i*44)),st=n.step??stepOf(n.m).step,acc=n.acc??stepOf(n.m).acc,col=n.c||'#111';
    for(let l=c.base-2;l>=st;l-=2)s+=`<line x1="${x-14}" x2="${x+14}" y1="${y(l)}" y2="${y(l)}" stroke="#222" stroke-width="1.2"/>`;
    for(let l=c.base+10;l<=st;l+=2)s+=`<line x1="${x-14}" x2="${x+14}" y1="${y(l)}" y2="${y(l)}" stroke="#222" stroke-width="1.2"/>`;
    if(acc)s+=`<text x="${x-24}" y="${y(st)+6}" font-size="20" fill="${col}" text-anchor="middle">♯</text>`;
    s+=`<ellipse cx="${x}" cy="${y(st)}" rx="8.2" ry="6" transform="rotate(-20 ${x} ${y(st)})" fill="${col}"/>`;
    if(!n.nostem)s+=`<line x1="${st>=c.base+4?x-7.6:x+7.6}" x2="${st>=c.base+4?x-7.6:x+7.6}" y1="${y(st)}" y2="${st>=c.base+4?y(st)+40:y(st)-40}" stroke="${col}" stroke-width="1.6"/>`});
  return `<svg viewBox="0 0 ${W} 170" style="width:100%;height:auto;display:block;direction:ltr" role="img" aria-label="مدرج موسيقي">${s}</svg>`}

/* ---------- home + basics ---------- */
makeKb('kbHero',innerWidth<600?60:48,innerWidth<600?8:22);makeKb('kbBasicsHero',48,15);makeKb('kbSteps',60,8);makeKb('kbBuild',48,22);makeKb('kbCmp',60,8);makeKb('kbProg',55,14);
const step=n=>{mark('kbSteps',[60,60+n]);tone(60,0,1.1);tone(60+n,.6,1.3)};
$('#halfB').onclick=()=>step(1);$('#wholeB').onclick=()=>step(2);mark('kbSteps',[60,61]);

let root=0,qual='maj',inv=0;
$('#roots').innerHTML=N.map((n,i)=>`<button data-r="${i}">${n}</button>`).join('');
$('#qualities').innerHTML=CHORDS.slice(0,11).map(c=>`<button data-q="${c[0]}">${c[3]}</button>`).join('');
const chordNotes=()=>{const c=CHORDS.find(c=>c[0]===qual);let ns=c[1].map(i=>60+root+i);for(let k=0;k<inv&&k<ns.length-1;k++){ns.push(ns.shift()+12)}return ns};
function renderChord(){const ns=chordNotes(),c=CHORDS.find(c=>c[0]===qual),minor=isMinQ(qual),cls=minor?'mn':'ma';
  $$('#roots button').forEach(b=>b.classList.toggle('sel',+b.dataset.r===root));$$('#qualities button').forEach(b=>b.classList.toggle('sel',b.dataset.q===qual));
  $$('[data-inv]').forEach(b=>b.classList.toggle('sel',+b.dataset.inv===inv));
  const rn=rootName(root,minor),nm=rn+c[2];$('#cName').textContent=chordName(ns)||nm;
  let h='';ns.forEach((m,i)=>{if(i)h+=`<span class="gap">${m-ns[i-1]} نصف →</span>`;h+=`<span class="chip ${cls}">${spellIv(rn,m-60-root,qual)}</span>`});$('#cChips').innerHTML=h;
  const fg=ns.length===3?(inv===0?'1-3-5':inv===1?'1-2-5':'1-3-5'):ns.length===4?'1-2-3-5':'1-5';
  $('#cFing').textContent=`أصابع اليد اليمين: ${fg}  ·  ${c[3]}: ${c[1].join(' · ')} أنصاف تون من الجذر`;
  mark('kbBuild',ns,minor?'mi':'on');const fm={};const fa=fg.split('-');ns.forEach((m,i)=>fm[m]=fa[i]);fingers('kbBuild',fm)}
$('#roots').onclick=e=>{const b=e.target.closest('button');if(!b)return;root=+b.dataset.r;renderChord();chordPlay(chordNotes())};
$('#qualities').onclick=e=>{const b=e.target.closest('button');if(!b)return;qual=b.dataset.q;renderChord();chordPlay(chordNotes())};
$$('[data-inv]').forEach(b=>b.onclick=()=>{inv=+b.dataset.inv;renderChord();chordPlay(chordNotes())});
$('#playBlock').onclick=()=>chordPlay(chordNotes());$('#playArp').onclick=()=>chordPlay(chordNotes(),true);
renderChord();
BUS.on((t)=>{if(t!=='on'&&t!=='off')return;const el=$('#liveChord');if(!el)return;const h=[...BUS.held.keys()];el.textContent=h.length?(chordName(h)||h.map(m=>nn(m)).join(' ')):'—'});

const cmp=i=>{const ns=i?[60,63,67]:[60,64,67];mark('kbCmp',ns,i?'mi':'on');chordPlay(ns)};
$$('[data-cmp]').forEach(b=>b.onclick=()=>cmp(+b.dataset.cmp));$('#flip').onclick=()=>{cmp(0);setTimeout(()=>cmp(1),1500)};mark('kbCmp',[60,64,67]);

const PV=[[['C',[60,64,67],'on'],['G',[67,71,74],'on'],['Am',[69,72,76],'mi'],['F',[65,69,72],'on']],[['C',[60,64,67],'on'],['G/B',[59,62,67],'on'],['Am',[60,64,69],'mi'],['F/C',[60,65,69],'on']]];
let voicing=0;const pb=$('#progBtns');
const drawProg=()=>{pb.innerHTML=PV[voicing].map((p,i)=>`<button data-p="${i}">${p[0]}</button>`).join('');mark('kbProg',PV[voicing][0][1]);pb.firstChild.classList.add('now')};
const playP=i=>{const p=PV[voicing][i];mark('kbProg',p[1],p[2]);chordPlay(p[1]);$$('button',pb).forEach((b,j)=>b.classList.toggle('now',j===i))};
pb.onclick=e=>{const b=e.target.closest('button');if(b)playP(+b.dataset.p)};
$$('[data-voicing]').forEach(b=>b.onclick=()=>{voicing=+b.dataset.voicing;$$('[data-voicing]').forEach(x=>x.classList.toggle('sel',x===b));drawProg()});
let ptim=[];$('#progAll').onclick=()=>{ptim.forEach(clearTimeout);ptim=[0,1,2,3].map(i=>setTimeout(()=>playP(i),i*1300))};drawProg();

/* ---------- hands ---------- */
(function(){const hand=(cx,mirror)=>{const L=[[-62,46,'1'],[-34,92,'2'],[-8,104,'3'],[18,96,'4'],[42,74,'5']];let s='';const d=mirror?-1:1;
  s+=`<rect x="${cx-48}" y="120" width="96" height="70" rx="26" fill="#e9d6c4" stroke="#b89a80"/>`;
  L.forEach(([dx,len,n],i)=>{const x=cx+dx*d,isT=i===0,y0=isT?150:124,y1=y0-len,col=i===0||i===4?'#0f8a66':'#5a4bd6';
    s+=`<line x1="${x}" y1="${y0}" x2="${x+(isT?-14*d:0)}" y2="${y1}" stroke="#e9d6c4" stroke-width="22" stroke-linecap="round"/><line x1="${x}" y1="${y0}" x2="${x+(isT?-14*d:0)}" y2="${y1}" stroke="#b89a80" stroke-width="1" stroke-linecap="round" opacity=".0"/>`;
    s+=`<circle cx="${x+(isT?-14*d:0)}" cy="${y1}" r="13" fill="${col}"/><text x="${x+(isT?-14*d:0)}" y="${y1+5}" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${n}</text>`});return s};
  $('#handL').innerHTML=hand(140,true)+`<text x="140" y="198" text-anchor="middle" font-size="14" fill="currentColor"></text>`;
  $('#handR').innerHTML=hand(380,false);
  const t=document.createElementNS('http://www.w3.org/2000/svg','text');})();
document.querySelector('svg.ill[aria-label^="اليدين"]').insertAdjacentHTML('beforeend','<text x="140" y="214" text-anchor="middle" font-size="15" fill="currentColor">اليد اليسار</text><text x="380" y="214" text-anchor="middle" font-size="15" fill="currentColor">اليد اليمين</text>');

makeKb('kbFingers',48,15);
const fiveMap={48:5,50:4,52:3,53:2,55:1,60:1,62:2,64:3,65:4,67:5};fingers('kbFingers',fiveMap);mark('kbFingers',[48,50,52,53,55],'mi');
$$('#kbFingers [data-m]').forEach(g=>{if([60,62,64,65,67].includes(+g.dataset.m))g.classList.add('on')});
const playSeq=(id,seq,gap=.32,cls='tg')=>{seq.forEach((m,i)=>{setTimeout(()=>{flash(id,m,cls,gap*900);tone(m,0,gap*1.5)},i*gap*1000)})};
$('#fiveR').onclick=()=>playSeq('kbFingers',[60,62,64,65,67,65,64,62,60]);
$('#fiveL').onclick=()=>playSeq('kbFingers',[48,50,52,53,55,53,52,50,48]);
$('#fivePlay').onclick=()=>{playSeq('kbFingers',[60,62,64,65,67,65,64,62,60]);[48,50,52,53,55,53,52,50,48].forEach((m,i)=>setTimeout(()=>tone(m,0,.5,.55),i*320))};

/* ---------- reading ---------- */
makeKb('kbRead',36,29);
let rclef='t';const drawStaffPlay=(m)=>{const n=m!=null?[{m,c:'#5a4bd6',x:280}]:[];$('#staffPlay').innerHTML=staffSVG(rclef,n)};drawStaffPlay();
$$('[data-clef]').forEach(b=>b.onclick=()=>{rclef=b.dataset.clef;$$('[data-clef]').forEach(x=>x.classList.toggle('sel',x===b));drawStaffPlay()});
const showRead=m=>{drawStaffPlay(m);mark('kbRead',[m],'tg');$('#staffName').textContent=`${nn(m)}  ·  ${SOL[m%12]}`};
$('#staffPlay').addEventListener('pointerdown',e=>{const svg=$('svg',e.currentTarget),r=svg.getBoundingClientRect(),y=(e.clientY-r.top)*170/r.height;
  const st=Math.round(CLEF[rclef].base+(120-y)/6);const m=midiOfStep(st);if(m<21||m>108)return;showRead(m);tone(m)});
BUS.on((t,a)=>{if(t==='on'&&$('#lessons.show')&&$('#staffPlay')){const want=a>=60?'t':'b';if(want!==rclef){rclef=want;$$('[data-clef]').forEach(x=>x.classList.toggle('sel',x.dataset.clef===rclef))}showRead(a)}});

/* ---------- rhythm ---------- */
const noteIcon=(fill,stem,flags,dot)=>`<svg viewBox="0 0 40 50" width="34" height="42" aria-hidden="true"><ellipse cx="14" cy="38" rx="8" ry="6" transform="rotate(-20 14 38)" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="2"/>${stem?'<line x1="21.5" y1="37" x2="21.5" y2="6" stroke="currentColor" stroke-width="2"/>':''}${flags>0?'<path d="M21.5 6 q10 8 6 18" fill="none" stroke="currentColor" stroke-width="2.4"/>':''}${flags>1?'<path d="M21.5 14 q10 8 6 18" fill="none" stroke="currentColor" stroke-width="2.4"/>':''}${dot?'<circle cx="30" cy="38" r="2.6" fill="currentColor"/>':''}</svg>`;
const RH=[['كاملة (Whole)',0,0,0,0,'4 ضربات',4],['نصفية (Half)',0,1,0,0,'ضربتين',2],['نصفية بنقطة',0,1,0,1,'3 ضربات',3],['ربع (Quarter)',1,1,0,0,'ضربة وحدة',1],['ثُمن (Eighth)',1,1,1,0,'نص ضربة',.5],['سُدس عشر (16th)',1,1,2,0,'ربع ضربة',.25]];
$('#rhythmRows').innerHTML=RH.map((r,i)=>`<tr><td data-l="الشكل">${noteIcon(r[1],r[2],r[3],r[4])}</td><td data-l="الاسم">${r[0]}</td><td data-l="المدة">${r[5]}</td><td data-l="اسمع"><button data-rh="${i}" style="min-height:40px">▶</button></td></tr>`).join('');
const playRhythm=(dur,beats=4,bpm=80)=>{const e=eng(),t0=e.now()+.1,sb=60/bpm;for(let b=0;b<beats;b++)click(t0+b*sb,b===0);
  for(let t=0;t<beats-1e-6;t+=dur){const tt=t0+t*sb;e.noteOn(72,.7,tt);e.noteOff(72,tt+dur*sb*.92)}};
$('#rhythmRows').onclick=e=>{const b=e.target.closest('[data-rh]');if(b)playRhythm(RH[+b.dataset.rh][6])};
$$('[data-ts]').forEach(b=>b.onclick=()=>{const n=+b.dataset.ts,e=eng(),t0=e.now()+.1,sb=.5;for(let bar=0;bar<3;bar++)for(let i=0;i<n;i++){const t=t0+(bar*n+i)*sb;click(t,i===0);if(i===0){e.noteOn(48,.7,t);e.noteOff(48,t+sb*.9)}else{[64,67].forEach(m=>{e.noteOn(m,.45,t);e.noteOff(m,t+sb*.6)})}}});

/* ---------- scales ---------- */
makeKb('kbScale',60,15);
const SC={maj:[0,2,4,5,7,9,11,12],min:[0,2,3,5,7,8,10,12],hmin:[0,2,3,5,7,8,11,12],pent:[0,2,4,7,9,12]};
const SCI={maj:'نمطه: تون تون نص تون تون تون نص.',min:'نمطه: تون نص تون تون نص تون تون. صوته حزين.',hmin:'مثل الماينور بس السابعة مرفوعة نص تون. صوته شرقي شوي.',pent:'خمس نوتات بس. سهل للارتجال وما فيه نوتة "تنشز".'};
let scR=0,scQ='maj';$('#scRoots').innerHTML=N.map((n,i)=>`<button data-sr="${i}">${n}</button>`).join('');
const scNotes=()=>SC[scQ].map(i=>60+scR+i);
const drawScale=()=>{$$('#scRoots button').forEach(b=>b.classList.toggle('sel',+b.dataset.sr===scR));$$('[data-sq]').forEach(b=>b.classList.toggle('sel',b.dataset.sq===scQ));
  const ns=scNotes();mark('kbScale',ns,scQ==='maj'||scQ==='pent'?'on':'mi');
  const fm={};if(scR===0&&scQ==='maj')[1,2,3,1,2,3,4,5].forEach((f,i)=>fm[ns[i]]=f);if(scR===9&&scQ==='min')[1,2,3,1,2,3,4,5].forEach((f,i)=>fm[ns[i]]=f);fingers('kbScale',fm);
  $('#scInfo').textContent=SCI[scQ]+' النوتات: '+ns.map(m=>(scQ==='maj'?N:NF)[m%12]).join(' ')};
$('#scRoots').onclick=e=>{const b=e.target.closest('button');if(!b)return;scR=+b.dataset.sr;drawScale()};
$$('[data-sq]').forEach(b=>b.onclick=()=>{scQ=b.dataset.sq;drawScale()});
$('#scBpm').oninput=e=>$('#scBpmV').textContent=e.target.value+' BPM';
$('#scPlay').onclick=()=>{const ns=scNotes(),seq=[...ns,...ns.slice(0,-1).reverse()],g=60/+$('#scBpm').value;playSeq('kbScale',seq,g)};drawScale();

/* ---------- arpeggios ---------- */
makeKb('kbArp',48,22);
const AQ={maj:[0,4,7],min:[0,3,7],maj7:[0,4,7,11],m7:[0,3,7,10]};
let arR=0,arQ='maj',arP='up',arLoopOn=false,arTim=null;$('#arRoots').innerHTML=N.map((n,i)=>`<button data-ar="${i}">${n}</button>`).join('');
const arSeq=()=>{const t=AQ[arQ],b=60+arR,tri=AQ[arQ].slice(0,3);
  switch(arP){case 'up':return [...t.map(i=>b+i),b+12];
    case 'updown':{const u=[...t.map(i=>b+i),b+12];return [...u,...u.slice(1,-1).reverse()]}
    case 'alberti':{const lo=b-12;return [lo,lo+tri[2],lo+tri[1],lo+tri[2],lo,lo+tri[2],lo+tri[1],lo+tri[2]]}
    case 'broken':{const lo=b-12;return [lo,lo+7,lo+12,lo+12+tri[1],lo+12,lo+7]}
    default:{const u=[...t.map(i=>b+i),...t.map(i=>b+12+i),b+24];return [...u,...u.slice(0,-1).reverse()]}}};
const ARI={up:'نوتات الكورد من تحت لفوق.',updown:'تطلع وتنزل بدون ما تكرر الأطراف.',alberti:'لليد اليسار: تحت، فوق، وسط، فوق. تسمعه كثير عند موتسارت.',broken:'لليد اليسار: الجذر، الخامسة، الأوكتاف، الثالثة. مشهور بالأغاني الهادية.',two:'أوكتافين طلوع ونزول. هنا الإبهام يمر تحت.'};
const drawArp=()=>{$$('#arRoots button').forEach(b=>b.classList.toggle('sel',+b.dataset.ar===arR));$$('[data-aq]').forEach(b=>b.classList.toggle('sel',b.dataset.aq===arQ));$$('[data-ap]').forEach(b=>b.classList.toggle('sel',b.dataset.ap===arP));
  const s=arSeq();mark('kbArp',[...new Set(s)],isMinQ(arQ)?'mi':'on');
  const fm={};if(arR===0&&arQ==='maj'){if(arP==='up'||arP==='updown')[1,2,3,5].forEach((f,i)=>fm[[60,64,67,72][i]]=f);if(arP==='two')[1,2,3,1,2,3,5].forEach((f,i)=>fm[[60,64,67,72,76,79,84][i]]=f);if(arP==='alberti')Object.assign(fm,{48:5,52:3,55:1});if(arP==='broken')Object.assign(fm,{48:5,55:2,60:1,64:1})}fingers('kbArp',fm);
  $('#arInfo').textContent=ARI[arP]+(Object.keys(fm).length?' الأرقام على المفاتيح = الأصابع.':' اختر C ميجر عشان تشوف أرقام الأصابع.')};
$('#arRoots').onclick=e=>{const b=e.target.closest('button');if(!b)return;arR=+b.dataset.ar;drawArp()};
$$('[data-aq]').forEach(b=>b.onclick=()=>{arQ=b.dataset.aq;drawArp()});$$('[data-ap]').forEach(b=>b.onclick=()=>{arP=b.dataset.ap;drawArp()});
$('#arBpm').oninput=e=>$('#arBpmV').textContent=e.target.value+' BPM';
const arRun=()=>{const s=arSeq(),g=60/+$('#arBpm').value/2;playSeq('kbArp',s,g);if(arLoopOn)arTim=setTimeout(arRun,s.length*g*1000)};
$('#arPlay').onclick=()=>{clearTimeout(arTim);arRun()};
$('#arLoop').onclick=e=>{arLoopOn=!arLoopOn;e.target.classList.toggle('sel',arLoopOn);e.target.textContent=arLoopOn?'وقّف التكرار':'تكرار';clearTimeout(arTim);if(arLoopOn)arRun()};drawArp();

/* ---------- inversions ---------- */
makeKb('kbInv',60,10);const INV=[[60,64,67],[64,67,72],[67,72,76]],INVF=['1-3-5','1-2-5','1-3-5'];
const showInv=i=>{$$('[data-ci]').forEach(b=>b.classList.toggle('sel',+b.dataset.ci===i));mark('kbInv',INV[i]);const fm={};INVF[i].split('-').forEach((f,k)=>fm[INV[i][k]]=f);fingers('kbInv',fm);$('#ciInfo').textContent='الأصابع لليمين: '+INVF[i]+(i?' · نفس النوتات C وE وG بس بترتيب ثاني':'');chordPlay(INV[i])};
$$('[data-ci]').forEach(b=>b.onclick=()=>showInv(+b.dataset.ci));mark('kbInv',INV[0]);fingers('kbInv',{60:1,64:3,67:5});

/* ---------- terms ---------- */
const TERMS=[['pp · p','بيانيسيمو · بيانو: هادي جدًا · هادي'],['mp · mf','متزو بيانو · متزو فورتي: متوسط الهدوء · متوسط القوة'],['f · ff','فورتي · فورتيسيمو: قوي · قوي جدًا'],['cresc. أو <','كريشندو: علّ الصوت بالتدريج'],['dim. أو >','ديمينويندو: نزّل الصوت بالتدريج'],['Legato','متصل: النوتات تمسك ببعض بدون فراغ (قوس فوق النوتات)'],['Staccato','متقطع: نقطة فوق النوتة، اضغط وارفع بسرعة'],['Accent >','تأكيد: اضرب النوتة أقوى من اللي حولها'],['Fermata 𝄐','وقفة: طوّل النوتة على راحتك'],['Largo · Adagio','بطيء جدًا · بطيء (تقريبًا 40–70)'],['Andante · Moderato','سرعة مشي · متوسط (تقريبًا 76–110)'],['Allegro · Presto','سريع · سريع جدًا (تقريبًا 120–200)'],['rit. · rall.','ريتاردندو: بطّئ بالتدريج'],['a tempo','ارجع للسرعة الأصلية'],['𝄆 𝄇','علامة إعادة: ارجع وأعد المقطع'],['D.C. · Fine','ارجع لأول القطعة · ووقّف عند Fine'],['8va','اعزف أعلى بأوكتاف'],['Ped. · *','دوس البيدال · ارفعه']];
$('#termRows').innerHTML=TERMS.map(t=>`<tr><td data-l="المصطلح" class="ltr" style="text-align:start;font-weight:600">${t[0]}</td><td data-l="المعنى">${t[1]}</td></tr>`).join('');
