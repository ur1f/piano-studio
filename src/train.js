/* ---------- ear training ---------- */
const EAR=[['maj','ميجر'],['min','ماينور'],['dim','مُنقَص'],['aug','زائد'],['7','سابع'],['maj7','ميجر 7'],['m7','ماينور 7']];
let eSet=2,eCur=null,eR=0,eT=0,eDone=true;
const drawEarBtns=()=>{$('#qBtns').innerHTML=EAR.slice(0,eSet).map(([k,l])=>`<button data-g="${k}">${l}</button>`).join('')};drawEarBtns();
$$('[data-eset]').forEach(b=>b.onclick=()=>{eSet=+b.dataset.eset;$$('[data-eset]').forEach(x=>x.classList.toggle('sel',x===b));drawEarBtns();eCur=null;$('#qFb').textContent=''});
const eFb=$('#qFb');
$('#qNew').onclick=()=>{const k=EAR[Math.floor(Math.random()*eSet)][0],r=Math.floor(Math.random()*12),c=CHORDS.find(c=>c[0]===k);eCur={k,r,ns:c[1].map(i=>48+r+i+(Math.random()<.5?12:0))};eDone=false;eFb.textContent='وش رأيك؟';eFb.className='fb';chordPlay(eCur.ns)};
$('#qRep').onclick=()=>{if(!eCur){eFb.textContent='اضغط "شغّل كورد جديد" أول';eFb.className='fb no';return}chordPlay(eCur.ns)};
$('#qArp').onclick=()=>{if(!eCur){eFb.textContent='اضغط "شغّل كورد جديد" أول';eFb.className='fb no';return}chordPlay(eCur.ns,true,.35)};
$('#qBtns').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;if(!eCur){eFb.textContent='اضغط "شغّل كورد جديد" أول';eFb.className='fb no';return}if(eDone){eFb.textContent='شغّل كورد جديد عشان تجاوب مرة ثانية';eFb.className='fb';return}
  eDone=true;eT++;{const ES=store.get('earStats',{l:[]});ES.l.push(b.dataset.g===eCur.k?1:0);ES.l=ES.l.slice(-10);store.set('earStats',ES)}const c=CHORDS.find(c=>c[0]===eCur.k),nm=chordName(eCur.ns);if(b.dataset.g===eCur.k){eR++;eFb.textContent='صح! كان '+nm;eFb.className='fb ok'}else{eFb.textContent=`لا، كان ${nm} (${c[3]})`;eFb.className='fb no'}
  $('#qScore').textContent=`النتيجة: ${eR} من ${eT}`};

/* ---------- reading game ---------- */
makeKb('kbRGame',36,29);
const RG={clef:'t',acc:0,mode:'name',on:false,ok:0,bad:0,left:60,cur:null,tim:null,best:store.get('readBest',0)};
const drawRNames=()=>{const pcs=RG.acc?[...Array(12).keys()]:WHITE;$('#rNames').style.gridTemplateColumns=`repeat(${RG.acc?6:7},minmax(0,1fr))`;$('#rNames').innerHTML=pcs.map(pc=>`<button data-rn="${pc}">${N[pc]}<br><small style="font-weight:400">${SOL[pc]}</small></button>`).join('')};drawRNames();
const rBest=()=>$('#rBest').textContent=RG.best?`أفضل نتيجة لك: ${RG.best} في دقيقة`:'';rBest();
const rangeFor=cl=>cl==='t'?[60,81]:[40,60];
function rNext(){const cl=RG.clef==='tb'?(Math.random()<.5?'t':'b'):RG.clef,[lo,hi]=rangeFor(cl);let m;do{m=lo+Math.floor(Math.random()*(hi-lo+1))}while((!RG.acc&&isBlack(m))||(RG.cur&&m===RG.cur.m));
  RG.cur={m,cl};$('#rStaff').innerHTML=staffSVG(cl,[{m,x:260,c:'#111'}],{w:400})}
const rSet=(attr,key)=>$$(`[data-${attr}]`).forEach(b=>b.onclick=()=>{RG[key]=isNaN(+b.dataset[attr.replace(/-./g,x=>x[1].toUpperCase())])?b.dataset[attr]:+b.dataset[attr];$$(`[data-${attr}]`).forEach(x=>x.classList.toggle('sel',x===b));if(!RG.on)rNext()});
$$('[data-rclef]').forEach(b=>b.onclick=()=>{RG.clef=b.dataset.rclef;$$('[data-rclef]').forEach(x=>x.classList.toggle('sel',x===b));rNext()});
$$('[data-racc]').forEach(b=>b.onclick=()=>{RG.acc=+b.dataset.racc;$$('[data-racc]').forEach(x=>x.classList.toggle('sel',x===b));drawRNames();rNext()});
$$('[data-rmode]').forEach(b=>b.onclick=()=>{RG.mode=b.dataset.rmode;$$('[data-rmode]').forEach(x=>x.classList.toggle('sel',x===b))});
rNext();
function rAnswer(m,byName){if(!RG.cur)return;const ok=byName?m%12===RG.cur.m%12:(RG.mode==='exact'?m===RG.cur.m:m%12===RG.cur.m%12);
  const fb=$('#rFb');if(ok){RG.ok++;fb.textContent='صح ✓ '+nn(RG.cur.m);fb.className='fb ok';flash('kbRGame',RG.cur.m,'ok',500);rNext()}else{RG.bad++;fb.textContent='لا، جرّب مرة ثانية';fb.className='fb no';if(!byName)flash('kbRGame',m,'bad',500)}
  $('#rOk').textContent=RG.ok;$('#rBad').textContent=RG.bad}
$('#rNames').onclick=e=>{const b=e.target.closest('[data-rn]');if(b)rAnswer(+b.dataset.rn,true)};
BUS.on((t,a,b,src)=>{if(t==='on'&&src!=='play'&&$('#train.show')&&$('#readgame').getBoundingClientRect().top<innerHeight)rAnswer(a,false)});
$('#rStart').onclick=()=>{clearInterval(RG.tim);RG.on=true;RG.ok=RG.bad=0;RG.left=60;$('#rOk').textContent=0;$('#rBad').textContent=0;rNext();$('#rStart').textContent='من جديد';
  RG.tim=setInterval(()=>{RG.left--;$('#rTime').textContent=RG.left;if(RG.left<=0){clearInterval(RG.tim);RG.on=false;$('#rFb').textContent=`خلص الوقت! ${RG.ok} صح`;$('#rFb').className='fb ok';if(RG.ok>RG.best){RG.best=RG.ok;store.set('readBest',RG.best);rBest()}$('#rStart').textContent='ابدأ 60 ثانية'}},1000)};

/* ---------- metronome ---------- */
const MET={bpm:80,beats:4,on:false,next:0,beat:0,tim:null,taps:[]};
$('#mDots').innerHTML='';const mDots=()=>{$('#mDots').innerHTML=Array.from({length:MET.beats},(_,i)=>`<i class="${i?'':'acc'}"></i>`).join('')};mDots();
const term=b=>b<60?'Largo':b<76?'Adagio':b<108?'Andante':b<120?'Moderato':b<168?'Allegro':'Presto';
const setBpm=b=>{MET.bpm=Math.max(30,Math.min(240,Math.round(b)));$('#mBpm').textContent=MET.bpm;$('#mSlider').value=MET.bpm;$('#mTerm').textContent=term(MET.bpm)};setBpm(80);
function mSched(){const e=eng();while(MET.next<AC.currentTime+.12){const i=MET.beat%MET.beats,t=MET.next;click(t,i===0);const d=Math.max(0,(t-AC.currentTime)*1000);setTimeout(()=>{$$('#mDots i').forEach((x,k)=>x.classList.toggle('on',k===i))},d);MET.next+=60/MET.bpm*(MET.beats===6?.5:1);MET.beat++}}
$('#mGo').onclick=()=>{eng();MET.on=!MET.on;$('#mGo').textContent=MET.on?'وقّف':'ابدأ';clearInterval(MET.tim);if(MET.on){MET.next=AC.currentTime+.05;MET.beat=0;MET.tim=setInterval(mSched,25)}else $$('#mDots i').forEach(x=>x.classList.remove('on'))};
$('#mSlider').oninput=e=>setBpm(+e.target.value);$('#mMinus').onclick=()=>setBpm(MET.bpm-5);$('#mPlus').onclick=()=>setBpm(MET.bpm+5);
$('#mTap').onclick=()=>{const t=performance.now();MET.taps=MET.taps.filter(x=>t-x<2500);MET.taps.push(t);if(MET.taps.length>=3){const d=(MET.taps[MET.taps.length-1]-MET.taps[0])/(MET.taps.length-1);setBpm(60000/d)}};
$$('[data-mb]').forEach(b=>b.onclick=()=>{MET.beats=+b.dataset.mb;$$('[data-mb]').forEach(x=>x.classList.toggle('sel',x===b));mDots()});

/* ---------- practice tracking + routine ---------- */
const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let PR=store.get('practice',{days:{}});
const addMin=m=>{const k=dayKey();PR.days[k]=(PR.days[k]||0)+m;store.set('practice',PR);drawStats()};
function drawStats(){const today=PR.days[dayKey()]||0;let streak=0;const d=new Date();if(!PR.days[dayKey(d)])d.setDate(d.getDate()-1);while(PR.days[dayKey(d)]>0){streak++;d.setDate(d.getDate()-1)}
  $('#stDays').textContent=streak;$('#stMins').textContent=Math.round(Object.values(PR.days).reduce((a,b)=>a+b,0));$('#stToday').textContent=Math.round(today);
  const days=[...Array(7)].map((_,i)=>{const x=new Date();x.setDate(x.getDate()-6+i);return [x,PR.days[dayKey(x)]||0]}),mx=Math.max(20,...days.map(d=>d[1]));
  $('#weekBars').innerHTML=days.map(([x,v])=>`<div style="display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><span style="font-size:12px;color:var(--mute)">${Math.round(v)}</span><div style="width:100%;height:${Math.max(3,v/mx*80)}%;background:${v>=20?'var(--maj)':'var(--line)'};border-radius:6px"></div><span style="font-size:12px;color:var(--mute)">${x.toLocaleDateString('ar-SA-u-nu-latn',{weekday:'short'})}</span></div>`).join('')}
drawStats();
let lastPlay=0;BUS.on((t,a,b,src)=>{if(t==='on'&&src!=='play')lastPlay=Date.now()});
setInterval(()=>{if(Date.now()-lastPlay<15000&&!RT.on)addMin(.25)},15000);
const ROUT=[['إحماء: تمرين الخمس أصابع',2],['السلالم (مقام اليوم)',4],['الأربيجيو',3],['الكوردات والتنقل بينها',3],['المعزوفة اللي تتعلمها',6],['عزف حر أو قراءة نوتة',2]];
const RT={on:false,i:0,left:ROUT[0][1]*60,tim:null};
const drawRT=()=>{$('#rtList').innerHTML=ROUT.map(([n,m],i)=>`<div class="${i<RT.i?'done':i===RT.i?'now':''}"><span>${n}</span><span class="ltr">${m} د</span></div>`).join('');$('#rtTime').textContent=String(Math.floor(RT.left/60)).padStart(2,'0')+':'+String(RT.left%60).padStart(2,'0')};drawRT();
const rtNext=()=>{RT.i++;if(RT.i>=ROUT.length){clearInterval(RT.tim);RT.on=false;$('#rtGo').textContent='ابدأ';toast('خلّصت تمرين اليوم!');RT.i=ROUT.length;RT.left=0}else{RT.left=ROUT[RT.i][1]*60;tone(84,0,.4)}drawRT()};
$('#rtGo').onclick=()=>{eng();if(RT.i>=ROUT.length){RT.i=0;RT.left=ROUT[0][1]*60}RT.on=!RT.on;$('#rtGo').textContent=RT.on?'وقّف مؤقت':'كمّل';clearInterval(RT.tim);if(RT.on)RT.tim=setInterval(()=>{RT.left--;if(RT.left%60===0)addMin(1);if(RT.left<=0)rtNext();else drawRT()},1000)};
$('#rtSkip').onclick=rtNext;$('#rtReset').onclick=()=>{clearInterval(RT.tim);RT.on=false;RT.i=0;RT.left=ROUT[0][1]*60;$('#rtGo').textContent='ابدأ';drawRT()};

/* ---------- global init ---------- */
$('#midiDot').onclick=async()=>{const ok=await MIDI.connect();if(!ok)toast(MIDI.state==='unsupported'?'المتصفح هذا ما يدعم الميدي. استخدم Chrome أو Edge على الكمبيوتر.':'المتصفح منع الميدي هنا. نزّل نسخة الكمبيوتر وافتحها بـ Chrome.');else toast(MIDI.inputs.length?'متصل: '+MIDI.inputs.map(i=>i.name).join('، '):'ما لقينا بيانو، تأكد من الكيبل')};
document.addEventListener('click',e=>{if(e.target.closest('[data-offline]'))downloadOffline()});
if(navigator.permissions&&navigator.requestMIDIAccess){navigator.permissions.query({name:'midi'}).then(p=>{if(p.state==='granted')MIDI.connect()}).catch(()=>{})}
route();

/* desktop app integration */
(async()=>{const A=window.pianoApp;if(!A)return;$('#appBox').hidden=false;try{const v=await A.version();$('#appVer').textContent=`إصدار التطبيق ${v.app} · إصدار الموقع داخله ${v.web}`;$('#appRepo').value=await A.getRepo()||''}catch(e){}
  $('#appRepoSave').onclick=async()=>{const r=$('#appRepo').value.trim();if(r&&!/^[\w.-]+\/[\w.-]+$/.test(r)){$('#appMsg').textContent='اكتبه كذا: اسم-المستخدم/piano-studio';return}await A.setRepo(r);$('#appMsg').textContent='انحفظ ✓'};
  $('#appCheck').onclick=async()=>{$('#appMsg').textContent='أتحقق…';try{const r=await A.check();$('#appMsg').textContent=r.updated?`نزل تحديث ${r.version} ✓ يتطبق الحين…`:r.error?('ما قدرنا نتحقق: '+r.error):'عندك آخر إصدار ✓'}catch(e){$('#appMsg').textContent='ما قدرنا نتحقق'}};
  if(A.onUpdated)A.onUpdated(v=>toast('نزل تحديث جديد ('+v+') ويتطبق الحين'))})();

/* ---------- intervals ---------- */
{const IV=[[1,'نص تون (m2)'],[2,'تون (M2)'],[3,'ثالثة صغيرة'],[4,'ثالثة كبيرة'],[5,'رابعة'],[6,'تراي تون'],[7,'خامسة'],[8,'سادسة صغيرة'],[9,'سادسة كبيرة'],[10,'سابعة صغيرة'],[11,'سابعة كبيرة'],[12,'أوكتاف']];
 const SONGS={3:'بداية Greensleeves',4:'بداية When the Saints',5:'بداية Here Comes the Bride',7:'بداية Twinkle Twinkle',12:'بداية Somewhere Over the Rainbow',2:'بداية Happy Birthday'};
 let set='a',dir='up',cur=null,R=0,T=0,done=true;const basic=[2,3,4,5,7,12];
 const pool=()=>set==='a'?IV.filter(x=>basic.includes(x[0])):IV;
 const draw=()=>{$('#ivBtns').innerHTML=pool().map(([k,l])=>`<button data-iv="${k}">${l}</button>`).join('')};draw();
 const play=()=>{if(!cur)return;eng();if(cur.dir==='har'){tone(cur.a,0,1.4);tone(cur.b,0,1.4)}else{tone(cur.a,0,.8);tone(cur.b,.75,1.2)}};
 $$('[data-ivset]').forEach(b=>b.onclick=()=>{set=b.dataset.ivset;$$('[data-ivset]').forEach(x=>x.classList.toggle('sel',x===b));draw();cur=null});
 $$('[data-ivdir]').forEach(b=>b.onclick=()=>{dir=b.dataset.ivdir;$$('[data-ivdir]').forEach(x=>x.classList.toggle('sel',x===b))});
 const fb=$('#ivFb');
 $('#ivNew').onclick=()=>{const p=pool(),k=p[Math.floor(Math.random()*p.length)][0],a=53+Math.floor(Math.random()*14),d=dir==='mix'?(Math.random()<.5?'up':'down'):dir;cur={k,a,b:d==='down'?a-k:a+k,dir:d};done=false;fb.textContent='وش المسافة؟';fb.className='fb';play()};
 $('#ivRep').onclick=()=>{if(!cur){fb.textContent='اضغط "شغّل مسافة جديدة" أول';fb.className='fb no';return}play()};
 $('#ivBtns').onclick=e=>{const b=e.target.closest('[data-iv]');if(!b||!cur||done)return;done=true;T++;const nm=IV.find(x=>x[0]===cur.k)[1],hint=SONGS[cur.k]?` · تذكّرها: ${SONGS[cur.k]}`:'';
   {const IS=store.get('ivStats',{l:[]});IS.l.push(+b.dataset.iv===cur.k?1:0);IS.l=IS.l.slice(-10);store.set('ivStats',IS)}if(+b.dataset.iv===cur.k){R++;fb.textContent='صح! '+nm+hint;fb.className='fb ok'}else{fb.textContent=`لا، كانت ${nm}${hint}`;fb.className='fb no'}$('#ivScore').textContent=`النتيجة: ${R} من ${T}`}}

/* ---------- echo: hear it, play it back ---------- */
{const EC={mode:'w',len:3,seq:null,pos:0,best:store.get('echoBest',0),wait:false};const fb=$('#ecFb');const W=[60,62,64,65,67,69,71,72];
 const best=()=>$('#ecBest').textContent=EC.best?`أطول جملة رجّعتها: ${EC.best} نوتات`:'';best();
 $$('[data-echo]').forEach(b=>b.onclick=()=>{EC.mode=b.dataset.echo;$$('[data-echo]').forEach(x=>x.classList.toggle('sel',x===b))});
 const gen=n=>{const a=[];let m=W[Math.floor(Math.random()*5)];for(let i=0;i<n;i++){if(i){const step=[-2,-1,1,2,3,-3][Math.floor(Math.random()*6)];if(EC.mode==='w'){let j=W.indexOf(m);j=Math.max(0,Math.min(W.length-1,j+step));m=W[j]}else m=Math.max(55,Math.min(79,m+step+(Math.random()<.3?Math.sign(step):0)))}a.push(m)}return a};
 const play=()=>{if(!EC.seq)return;eng();EC.wait=false;EC.seq.forEach((m,i)=>tone(m,i*.5,.45));setTimeout(()=>{EC.wait=true;EC.pos=0;fb.textContent='دورك، اعزفها';fb.className='fb'},EC.seq.length*500+150)};
 $('#ecGo').onclick=()=>{EC.len=3;EC.seq=gen(EC.len);play()};$('#ecRep').onclick=()=>{if(EC.seq)play()};
 BUS.on((t,m,v,src)=>{if(t!=='on'||src==='play'||!EC.wait||!EC.seq||!document.getElementById('train').classList.contains('show'))return;
   if(m===EC.seq[EC.pos]){EC.pos++;if(EC.pos===EC.seq.length){EC.wait=false;if(EC.len>EC.best){EC.best=EC.len;store.set('echoBest',EC.best);best()}fb.textContent=`ممتاز! ${EC.len} نوتات صح. الجاية أطول بنوتة`;fb.className='fb ok';EC.len++;EC.seq=gen(EC.len);setTimeout(play,1300)}}
   else{EC.wait=false;fb.textContent=`النوتة رقم ${EC.pos+1} كانت ${nn(EC.seq[EC.pos])} وأنت عزفت ${nn(m)}. اسمعها مرة ثانية`;fb.className='fb no';setTimeout(play,1600)}})}

/* ---------- rhythm steadiness ---------- */
{const RY={on:false,taps:[],beats:[],bpm:90};const fb=$('#ryFb');
 const draw=()=>{const cv=$('#ryCv'),r=cv.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;const x=cv.getContext('2d'),W=cv.width,H=cv.height,mid=H/2;
   const cs=getComputedStyle(document.documentElement);x.strokeStyle=cs.getPropertyValue('--line');x.lineWidth=d;x.beginPath();x.moveTo(0,mid);x.lineTo(W,mid);x.stroke();
   const n=16,step=W/(n+1);x.fillStyle=cs.getPropertyValue('--mute');x.font=`${11*d}px "IBM Plex Sans Arabic"`;x.textAlign='center';x.fillText('مبكر',W-24*d,14*d);x.fillText('متأخر',W-24*d,H-6*d);
   RY.dev&&RY.dev.forEach((ms,i)=>{const X=W-(i+1)*step,Y=mid+Math.max(-1,Math.min(1,ms/120))*(mid-10*d);x.fillStyle=Math.abs(ms)<25?cs.getPropertyValue('--maj'):Math.abs(ms)<60?cs.getPropertyValue('--gold'):cs.getPropertyValue('--bad');x.beginPath();x.arc(X,Y,5*d,0,6.283);x.fill()})};
 const tap=()=>{if(!RY.on)return;RY.taps.push(AC.currentTime);if(RY.taps.length>=16)finish()};
 const finish=()=>{RY.on=false;const sp=60/RY.bpm,t0=RY.start;RY.dev=RY.taps.map(t=>{const k=Math.round((t-t0)/sp);return ((t-t0)-k*sp)*1000});
   const ab=RY.dev.map(Math.abs),mean=Math.round(ab.reduce((a,b)=>a+b,0)/ab.length),bias=Math.round(RY.dev.reduce((a,b)=>a+b,0)/RY.dev.length),half=RY.dev.slice(8).reduce((a,b)=>a+b,0)/8-RY.dev.slice(0,8).reduce((a,b)=>a+b,0)/8;
   fb.className='fb '+(mean<30?'ok':mean<60?'':'no');fb.textContent=`متوسط البعد عن النبض ${mean}ms · ${Math.abs(bias)<12?'لا تستعجل ولا تتأخر':bias<0?`تستعجل بمتوسط ${-bias}ms`:`تتأخر بمتوسط ${bias}ms`}${Math.abs(half)>25?(half<0?' · وكل ما مشيت تسرّع':' · وكل ما مشيت تبطّئ'):''}. ${mean<25?'ثبات ممتاز!':mean<45?'زين، كرّره بدون مترونوم':'شغّل المترونوم وتمرّن على نبضة وحدة'}`;
   const H=store.get('rhythmHist',[]);H.push({d:Date.now(),bpm:RY.bpm,mean,bias});store.set('rhythmHist',H.slice(-30));draw()};
 $('#ryGo').onclick=()=>{const e=eng();RY.bpm=Math.max(40,Math.min(200,+$('#ryBpm').value||90));const sp=60/RY.bpm,t=AC.currentTime+.3;RY.start=t+4*sp;RY.taps=[];RY.dev=null;
   const keep=$('#ryClick').checked;for(let i=0;i<(keep?20:4);i++)click(t+i*sp,i%4===0);fb.className='fb';fb.textContent='اسمع 4 نبضات، وبعدين اضرب مع النبض 16 مرة';setTimeout(()=>{RY.on=true},(4*sp-.25)*1000+300);draw()};
 BUS.on((t,m,v,src)=>{if(t==='on'&&src!=='play'&&RY.on&&document.getElementById('train').classList.contains('show'))tap()});
 addEventListener('keydown',e=>{if(e.code==='Space'&&RY.on&&!e.repeat&&document.getElementById('train').classList.contains('show')&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();tap()}});
 document.addEventListener('look',draw);requestAnimationFrame(draw)}
