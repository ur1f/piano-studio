/* ================= AI COACH ================= */
let SAMPLE=null;(async()=>{try{if(window.claude&&claude.use)SAMPLE=await claude.use('sample')}catch(e){SAMPLE=null}})();
const CO={perf:null,metrics:null,chat:[],live:null,liveT0:0,tim:null};
function coFill(){$('#coRec').innerHTML=RECS.length?RECS.map(r=>`<option value="${esc(r.id)}">${esc(r.name)} (${fmtT(r.dur)})</option>`).join(''):'<option value="">ما فيه تسجيلات</option>';
  $('#coSrc').innerHTML=`<button class="pri" id="coGoRec" ${RECS.length?'':'disabled'}>حلّل التسجيل المختار</button><button id="coGoSong" ${SONG.log.length?'':'disabled'}>آخر تمرين أغنية${SONG.name?': '+esc(SONG.name):''}</button>`;
  $('#coGoRec').onclick=()=>{const r=RECS.find(x=>x.id===$('#coRec').value);if(r){CO.recId=r.id;runCoach(perfFromRec(r),r.name)}};$('#coGoSong').onclick=()=>{CO.recId=null;runCoach(perfFromSong(),SONG.name)}}
document.addEventListener('page',e=>{if(e.detail==='coach'){coFill();if(CO.pendingSong){CO.pendingSong=false;if(SONG.log.length){CO.recId=null;runCoach(perfFromSong(),SONG.name)}}}});
document.addEventListener('click',e=>{if(e.target.closest('[data-coach="song"]'))CO.pendingSong=true},true);
const perfFromEv=ev=>{const open=new Map(),notes=[],ped=[];ev.forEach(([t,k,a,v])=>{const s=t/1000;if(k===1){if(open.has(a)){const n=open.get(a);n.d=Math.max(.03,s-n.t);notes.push(n)}open.set(a,{m:a,t:s,v:v/127})}else if(k===0&&open.has(a)){const n=open.get(a);n.d=Math.max(.03,s-n.t);notes.push(n);open.delete(a)}else if(k===2)ped.push([s,!!a])});
  open.forEach(n=>{n.d=.3;notes.push(n)});notes.forEach(n=>n.h=n.m<S.split?'L':'R');return {notes:notes.sort((a,b)=>a.t-b.t),ped,midi:true}};
const perfFromRec=r=>perfFromEv(r.ev);
function perfFromSong(){const played=SONG.log.filter(l=>l.ok).map(l=>({m:l.m,t:l.exp+(l.dt||0),d:.2,v:l.v,h:l.h}));return {notes:played,ped:SONG.log.filter(l=>l.ped!=null).map(l=>[l.at,!!l.ped]),midi:true,song:{name:SONG.name,log:SONG.log.slice(),wait:SONG.wait,hand:SONG.hand}}}
$('#coUp').onclick=()=>$('#coFile').click();
$('#coFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('#coInfo').textContent='أقرا الملف…';
  try{if(/\.midi?$/i.test(f.name)){const ns=parseMidi(await f.arrayBuffer()).map(n=>({...n,t:n.t-1}));runCoach({notes:ns,ped:[],midi:true},f.name);return}
    if(!window.BPitch){$('#coInfo').textContent='أحمّل نموذج السماع…';await loadScript('bp.js')}const dc=new OfflineAudioContext(1,1,44100);const buf=await dc.decodeAudioData(await f.arrayBuffer());const y=await resampleMono(buf,22050,300);
    const ns=await BPitch.transcribe(y,p=>$('#coInfo').textContent=`المدرب يسمع عزفك… ${Math.round(p*100)}%`);runCoach({notes:ns.map(n=>({m:n.m,t:n.t,d:n.d,v:Math.min(1,.25+n.v*.75),h:n.m<S.split?'L':'R'})),ped:[],midi:false},f.name)}
  catch(err){console.error(err);$('#coInfo').textContent='ما قدرنا نقرا الملف. جرّب MP3 أو WAV أو MIDI.'}};
$('#coLive').onclick=()=>{eng();if(CO.live){clearInterval(CO.tim);const ev=CO.live;CO.live=null;$('#coLive').textContent='● سجّل عزفي الحين';$('#coLiveT').textContent='';
    const dur=Math.round(performance.now()-CO.liveT0);if(ev.filter(x=>x[1]===1).length<8){toast('اعزف أكثر شوي (8 نوتات على الأقل)');return}
    const id='r'+Date.now();const rec={id,name:'تمرين مع المدرب '+new Date().toLocaleTimeString('ar-SA-u-nu-latn',{hour:'2-digit',minute:'2-digit'}),dur,ev,inst:settingsSound.inst};RECS.unshift(rec);saveRecs();renderRecs();CO.recId=rec.id;runCoach(perfFromEv(ev),rec.name);return}
  CO.live=[];CO.liveT0=performance.now();$('#coLive').textContent='■ خلّصت، حلّل';CO.tim=setInterval(()=>$('#coLiveT').textContent='يسجل… '+fmtT(performance.now()-CO.liveT0),300)};
BUS.on((type,a,b,src)=>{if(!CO.live||src==='play'||src==='silent')return;const t=Math.round(performance.now()-CO.liveT0);CO.live.push([t,type==='on'?1:type==='off'?0:2,type==='pedal'?(a?1:0):a,type==='on'?Math.round(b*127):0])});

const med=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))};
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
function analyze(p){const ns=p.notes,M={};M.notes=ns.length;M.dur=ns.length?+(ns[ns.length-1].t+ns[ns.length-1].d-ns[0].t).toFixed(1):0;M.nps=+(M.notes/Math.max(1,M.dur)).toFixed(1);
  const vel=ns.map(n=>n.v*127),byH=h=>ns.filter(n=>n.h===h);M.vel={avg:Math.round(mean(vel)),sd:Math.round(sd(vel)),loudPct:Math.round(100*vel.filter(v=>v>=110).length/Math.max(1,vel.length)),softPct:Math.round(100*vel.filter(v=>v<35).length/Math.max(1,vel.length)),
    rh:Math.round(mean(byH('R').map(n=>n.v*127))),lh:Math.round(mean(byH('L').map(n=>n.v*127)))};
  const local=[];['L','R'].forEach(h=>{const a=byH(h);for(let i=1;i<a.length;i++)if(a[i].t-a[i-1].t<.6)local.push(Math.abs(a[i].v-a[i-1].v)*127)});M.vel.jump=Math.round(mean(local));
  const cl=[];ns.forEach(n=>{const c=cl[cl.length-1];if(c&&n.t-c.t<.06){c.n.push(n);c.last=n.t}else cl.push({t:n.t,last:n.t,n:[n]})});M.clusters=cl.length;
  const ch=cl.filter(c=>c.n.length>=2),spread=ch.map(c=>(c.last-c.t)*1000);M.chords={count:ch.length,spreadMs:Math.round(mean(spread)),rolledPct:Math.round(100*spread.filter(s=>s>30).length/Math.max(1,spread.length))};
  const both=ch.filter(c=>c.n.some(n=>n.h==='L')&&c.n.some(n=>n.h==='R')).map(c=>{const l=Math.min(...c.n.filter(n=>n.h==='L').map(n=>n.t)),r=Math.min(...c.n.filter(n=>n.h==='R').map(n=>n.t));return (r-l)*1000});
  M.hands={together:both.length,rhLateMs:Math.round(mean(both))};
  const ioi=[];for(let i=1;i<cl.length;i++)ioi.push(cl[i].t-cl[i-1].t);const pairs=[];for(let i=1;i<ioi.length;i++){const r=ioi[i]/ioi[i-1];if(r>.78&&r<1.28&&ioi[i]<1.2)pairs.push(Math.abs(ioi[i]-ioi[i-1])/((ioi[i]+ioi[i-1])/2))}
  M.timing={unevenPct:Math.round(mean(pairs)*100),samples:pairs.length};const third=Math.floor(ioi.length/3);if(third>=4){const a=med(ioi.slice(0,third).filter(x=>x<1.2)),b=med(ioi.slice(-third).filter(x=>x<1.2));M.timing.drift=a&&b?Math.round((a/b-1)*100):0}
  M.timing.beatGuessBpm=ioi.length?Math.round(60/Math.max(.15,med(ioi.filter(x=>x>.12&&x<1.5)))):0;while(M.timing.beatGuessBpm>200)M.timing.beatGuessBpm/=2;while(M.timing.beatGuessBpm&&M.timing.beatGuessBpm<50)M.timing.beatGuessBpm*=2;
  const hes=[];for(let i=0;i<ioi.length;i++){const loc=med(ioi.slice(Math.max(0,i-6),i+6));if(ioi[i]>Math.max(.6,loc*2.6)&&i>2&&i<ioi.length-2)hes.push(+cl[i].t.toFixed(1))}M.hesitations={count:hes.length,at:hes.slice(0,8)};
  const gaps=[];['L','R'].forEach(h=>{const a=byH(h);for(let i=1;i<a.length;i++){const g=a[i].t-(a[i-1].t+a[i-1].d);if(a[i].t-a[i-1].t<.7)gaps.push(g)}});M.legato={choppyPct:Math.round(100*gaps.filter(g=>g>.08).length/Math.max(1,gaps.length)),overlapPct:Math.round(100*gaps.filter(g=>g<-.06).length/Math.max(1,gaps.length))};
  if(p.ped&&p.ped.length){let downT=0,last=null,muddy=0,early=0;const ivs=[];p.ped.forEach(([t,on])=>{if(on&&last==null)last=t;if(!on&&last!=null){ivs.push([last,t]);downT+=t-last;last=null}});if(last!=null)ivs.push([last,M.dur+ns[0].t]);
    ivs.forEach(([a,b])=>{const pcs=new Set(ns.filter(n=>n.t>=a&&n.t<b).map(n=>n.m%12));if(pcs.size>=8)muddy++});
    ivs.forEach(([a])=>{const c=cl.find(c=>Math.abs(c.t-a)<.4);if(c&&a<c.t-.02)early++});M.pedal={downPct:Math.round(100*downT/Math.max(.1,M.dur)),presses:ivs.length,muddy,beforeChord:early}}else M.pedal=null;
  if(p.song){const L=p.song.log,hit=L.filter(l=>l.ok),miss=L.filter(l=>l.miss),wrong=L.filter(l=>l.ok===0);const dts=hit.filter(l=>l.dt!=null).map(l=>l.dt*1000);
    const fingerErr={};miss.forEach(l=>{if(l.f)fingerErr[l.f]=(fingerErr[l.f]||0)+1});const handErr={L:miss.filter(l=>l.h==='L').length,R:miss.filter(l=>l.h==='R').length};
    const near=wrong.map(w=>{const want=w.want&&w.want.length?w.want:p.song&&SONG.notes.filter(n=>Math.abs(n.t-w.at)<.4).map(n=>n.m);if(!want||!want.length)return null;const d=want.map(x=>w.m-x).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];return d}).filter(x=>x!=null);
    M.song={name:p.song.name,mode:p.song.wait?'انتظار':'عادي',hands:p.song.hand,accuracy:Math.round(100*hit.length/Math.max(1,hit.length+miss.length+wrong.length)),hits:hit.length,missed:miss.length,wrong:wrong.length,
      timingMs:dts.length?{avg:Math.round(mean(dts)),sd:Math.round(sd(dts)),earlyPct:Math.round(100*dts.filter(x=>x<-60).length/dts.length),latePct:Math.round(100*dts.filter(x=>x>60).length/dts.length)}:null,
      wrongBySemitones:{neighbor:near.filter(d=>Math.abs(d)<=2).length,octave:near.filter(d=>Math.abs(d)===12).length,other:near.filter(d=>Math.abs(d)>2&&Math.abs(d)!==12).length},missedByFinger:fingerErr,missedByHand:handErr}}
  M.scores={rhythm:clamp(100-M.timing.unevenPct*3.2),dynamics:clamp(100-Math.max(0,M.vel.jump-6)*3-Math.max(0,M.vel.loudPct-15)),sync:M.chords.count?clamp(100-Math.max(0,M.chords.spreadMs-12)*1.6):null,
    flow:clamp(100-M.hesitations.count*9),pedal:M.pedal?clamp(100-M.pedal.muddy*12-M.pedal.beforeChord*6):null,accuracy:M.song?M.song.accuracy:null};
  if(p.song&&M.song.timingMs)M.scores.rhythm=clamp(100-Math.max(0,M.song.timingMs.sd-25)*1.2-Math.abs(M.song.timingMs.avg)*.4);
  return M}
const SCN={rhythm:'الإيقاع',dynamics:'تساوي القوة',sync:'تزامن الكوردات',flow:'السلاسة',pedal:'البيدال',accuracy:'الدقة'};
async function runCoach(p,name){if(!p.notes.length&&!(p.song&&p.song.log.length)){toast('ما فيه نوتات أحللها');return}CO.perf=p;const M=analyze(p);CO.metrics=M;CO.name=name;CO.chat=[];
  $('#coOut').hidden=false;$('#coInfo').textContent=`حلّلت: ${name} · ${M.notes} نوتة خلال ${M.dur} ثانية${p.midi?'':' (من الصوت، القوة تقريبية)'}`;
  /* every score says what it measured, in plain words, and whether that's good */
  const G=v=>v>=85?['ممتاز','var(--maj)']:v>=70?['زين','var(--maj)']:v>=55?['يحتاج شغل','var(--warn)']:['ضعيف','var(--bad)'];
  const why={rhythm:M.song&&M.song.timingMs?`ضرباتك تبعد عن وقتها الصحيح ${Math.abs(M.song.timingMs.avg)}ms بالمتوسط وتتذبذب ${M.song.timingMs.sd}ms`:`المسافة بين نوتاتك تختلف ${M.timing.unevenPct}% بين ضربة واللي بعدها${M.timing.drift?` و${M.timing.drift>0?'سرّعت':'بطّأت'} ${Math.abs(M.timing.drift)}% مع الوقت`:''}`,
    dynamics:`قوة الضغط تتغير ${M.vel.jump} درجة (من 127) بين نوتة واللي بعدها${M.vel.loudPct>15?`، و${M.vel.loudPct}% من النوتات قوية جدًا`:''}`,
    sync:`النوتات اللي المفروض تنضرب مع بعض بينها ${M.chords.spreadMs}ms`,flow:M.hesitations.count?`وقفت أو تلعثمت ${M.hesitations.count} مرة (عند ${M.hesitations.at.join('، ')} ث)`:'ما وقفت ولا مرة في النص',
    pedal:M.pedal?`نزّلت البيدال ${M.pedal.presses} مرة${M.pedal.muddy?`، و${M.pedal.muddy} مرة خلط الصوت (نوتات كثيرة تحت بيدال واحد)`:'، وما خلط الصوت'}`:'',accuracy:M.song?`صح ${M.song.hits}، فاتتك ${M.song.missed}، غلط ${M.song.wrong}`:''};
  const show=Object.entries(M.scores).filter(([k,v])=>v!=null&&!(k==='sync'&&M.chords.count<4)&&!(k==='pedal'&&(!M.pedal||M.pedal.presses<2)));
  $('#coScores').innerHTML=show.map(([k,v])=>{const [g,col]=G(v);return `<div class="sc"><span class="sct">${SCN[k]}</span><b style="color:${col}">${Math.round(v)}<small>/100</small></b><em style="color:${col}">${g}</em><p>${esc(why[k]||'')}</p></div>`}).join('');
  const good=show.filter(([k,v])=>v>=80).map(([k])=>SCN[k]),bad=show.filter(([k,v])=>v<65).sort((a,b)=>a[1]-b[1]).map(([k])=>SCN[k]);
  $('#coSum').innerHTML=`<b>الخلاصة:</b> ${good.length?`زين في ${good.join(' و')}`:'ما فيه جانب قوي واضح بهالمرة'}${bad.length?`، وركّز على ${bad.join(' و')}`:'، وما فيه شي ضعيف'}.${M.notes<30?' <span class="note">(العينة قصيرة، الأرقام تقريبية. اعزف دقيقة على الأقل لنتيجة أدق)</span>':''}`;
  const rows=[['عدد النوتات',M.notes],['المدة',M.dur+' ث'],['متوسط القوة (من 127)',M.vel.avg],['القوة: اليمين / اليسار',M.vel.rh+' / '+M.vel.lh],['نوتات قوية جدًا',M.vel.loudPct+'%'],['تغيّر القوة بين نوتة ونوتة',M.vel.jump],['عدم انتظام الإيقاع',M.timing.unevenPct+'%'],['تسارع/تباطؤ',(M.timing.drift||0)+'%'],['توقفات',M.hesitations.count+(M.hesitations.at.length?' عند '+M.hesitations.at.join('، ')+' ث':'')],['تفرّق نوتات الكورد',M.chords.spreadMs+' ms'],['تقطّع (غير متصل)',M.legato.choppyPct+'%']];
  if(M.pedal)rows.push(['البيدال نازل',M.pedal.downPct+'%'],['بيدال مخربط',M.pedal.muddy]);if(M.song){rows.push(['الدقة',M.song.accuracy+'%'],['صح / فاتك / غلط',`${M.song.hits} / ${M.song.missed} / ${M.song.wrong}`]);if(M.song.timingMs)rows.push(['متوسط التوقيت',M.song.timingMs.avg+' ms (سالب = مبكر)'],['تذبذب التوقيت',M.song.timingMs.sd+' ms'])}
  $('#coTable').innerHTML=rows.map(r=>`<tr><td data-l="المقياس">${r[0]}</td><td data-l="القيمة" class="ltr" style="text-align:start">${esc(r[1])}</td></tr>`).join('');
  drawCoCharts();$('#coOut').scrollIntoView({behavior:'smooth'});$('#coText').textContent='أقارن عزفك بالأصل…';CO.cmp=null;try{await runCompare()}catch(e){console.warn(e)}coFeedback()}
function coCanvas(id){const cv=$(id),r=cv.parentElement.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;const c=cv.getContext('2d');c.scale(d,d);return {c,W:r.width,H:r.height}}
function drawCoCharts(){const p=CO.perf,M=CO.metrics;if(!p)return;const ink=getComputedStyle(document.body).color,line=getComputedStyle(document.documentElement).getPropertyValue('--line');
  {const {c,W,H}=coCanvas('#coVel');const ns=p.notes;if(ns.length){const t0=ns[0].t,t1=ns[ns.length-1].t+.01;c.strokeStyle=line;c.beginPath();[32,64,96,127].forEach(v=>{const y=H-14-(v/127)*(H-24);c.moveTo(28,y);c.lineTo(W,y)});c.stroke();
    c.fillStyle=ink;c.font='11px sans-serif';c.textAlign='right';[64,127].forEach(v=>c.fillText(v,24,H-10-(v/127)*(H-24)));
    const yv=v=>H-14-v*(H-24);const avg=mean(ns.map(n=>n.v)),dev=sd(ns.map(n=>n.v));c.fillStyle='rgba(24,167,124,.10)';c.fillRect(28,yv(Math.min(1,avg+dev)),W-28,yv(Math.max(0,avg-dev))-yv(Math.min(1,avg+dev)));
    c.strokeStyle='rgba(24,167,124,.6)';c.setLineDash([4,4]);c.beginPath();c.moveTo(28,yv(avg));c.lineTo(W,yv(avg));c.stroke();c.setLineDash([]);
    c.fillStyle=ink;c.globalAlpha=.6;c.font='11px "IBM Plex Sans Arabic",sans-serif';c.textAlign='left';c.fillText('قوي',2,yv(.95)+4);c.fillText('خفيف',2,yv(.12)+4);c.textAlign='right';c.fillText('الوقت ←',W-4,H-2);c.globalAlpha=1;
    ns.forEach(n=>{const x=28+(n.t-t0)/(t1-t0)*(W-34),y=yv(n.v);c.fillStyle=n.h==='L'?'#8f7dff':'#18a77c';c.globalAlpha=.85;c.beginPath();c.arc(x,y,3,0,6.283);c.fill()});c.globalAlpha=1}
    $('#coVelN').textContent=`كل نقطة نوتة: فوق = ضغطتها قوي، تحت = خفيف. أخضر = اليمين، بنفسجي = اليسار. الخط المتقطع = متوسط قوتك، والشريط حوله = مدى تذبذبك. الأحسن: نقاط اللحن (اليمين) فوق اليسار شوي، وما تكون مبعثرة.`}
  {const {c,W,H}=coCanvas('#coTim');const mid=H/2;c.fillStyle='rgba(63,207,159,.15)';
    if(M.song&&M.song.timingMs){const L=p.song.log.filter(l=>l.ok&&l.dt!=null),sc=(H/2-10)/200;c.fillRect(0,mid-50*sc,W,100*sc);L.forEach((l,i)=>{const x=6+i/(Math.max(1,L.length-1))*(W-12),y=mid-Math.max(-200,Math.min(200,l.dt*1000))*sc;c.fillStyle=Math.abs(l.dt)<.05?'#18a77c':l.dt<0?'#e0a030':'#e25c50';c.beginPath();c.arc(x,y,3,0,6.283);c.fill()});
      $('#coTimN').textContent='كل نقطة نوتة من الأغنية: داخل الشريط الأخضر = في وقتها (أقل من 50ms فرق). فوق = ضغطت بدري، تحت = ضغطت متأخر.'}
    else{const cl=[];p.notes.forEach(n=>{const l=cl[cl.length-1];if(l&&n.t-l<.06)return;cl.push(n.t)});const ioi=cl.slice(1).map((t,i)=>t-cl[i]);const dev=ioi.map((v,i)=>{const loc=med(ioi.slice(Math.max(0,i-5),i+5));return loc?(v/loc-1):0});
      c.fillRect(0,mid-(H/2-10)*.15,W,(H/2-10)*.3);dev.forEach((d,i)=>{const x=6+i/(Math.max(1,dev.length-1))*(W-12),y=mid-Math.max(-1,Math.min(1,d))*(H/2-10);c.fillStyle=Math.abs(d)<.15?'#18a77c':'#e0a030';c.beginPath();c.arc(x,y,3,0,6.283);c.fill()});
      c.fillStyle=getComputedStyle(document.body).color;c.globalAlpha=.6;c.font='11px "IBM Plex Sans Arabic",sans-serif';c.textAlign='left';c.fillText('تأخرت',2,14);c.fillText('استعجلت',2,H-4);c.textAlign='right';c.fillText('الوقت ←',W-4,mid-4);c.globalAlpha=1;
      $('#coTimN').textContent='كل نقطة ضربة: إذا جات داخل الشريط الأخضر فهي في وقتها بالنسبة للنبض اللي حولها. فوق الشريط = ضربة جات متأخرة (وقفة)، تحت = جات بدري (استعجال). الأحسن: كل النقاط داخل الشريط.'}
    c.strokeStyle=ink;c.globalAlpha=.3;c.beginPath();c.moveTo(0,mid);c.lineTo(W,mid);c.stroke();c.globalAlpha=1}}
addEventListener('resize',()=>{if(CO.perf&&$('#coach.show'))drawCoCharts()});
function sampleNotes(p){const cl=[];p.notes.forEach(n=>{const l=cl[cl.length-1];if(l&&n.t-l.t<.06){l.n.push(n)}else cl.push({t:n.t,n:[n]})});return cl.slice(0,140).map(c=>`${c.t.toFixed(2)}:${c.n.map(n=>nn(n.m)+'('+n.h+Math.round(n.v*127)+')').join('+')}`).join(' ')}
function coPrompt(){const M=CO.metrics,p=CO.perf;return `أنت مدرب بيانو محترف ولطيف. الطالب سعودي، مستواه متوسط (يعزف Experience لإيناودي و The Winner Takes It All). اكتب بالعربي باللهجة السعودية، مختصر وواضح.
حلّل عزفه من البيانات تحت بس، ولا تخترع شي مو موجود فيها. إذا البيانات من الصوت مو من الميدي، قل إن القوة تقريبية.
الشكل المطلوب (نص عادي، بدون جداول):
اللي سويته زين: نقطة أو نقطتين محددة بالأرقام.
أهم 3 ملاحظات بالترتيب حسب الأهمية. كل وحدة بعنوان قصير، وتحته أربع أسطر:
  وش صار: بالضبط وين (المازورة أو الثانية، والنوتة الصح واللي عزفها) وبكم (الرقم من البيانات).
  ليش غالبًا: السبب الأرجح (جسدي: وضعية اليد، إصبع ضعيف، شد. أو ذهني: ما انحفظ، يستعجل، يدوّر على النوتة)، ولو فيه سببين محتملين قل كيف يفرق بينهم.
  وش تسوي: 3 خطوات مرقمة واضحة، فيها سرعة المترونوم أو نسبة السرعة وعدد التكرار، وأي أداة في البرنامج تساعد (تكرار A–B، وضع الانتظار، يد لحالها).
  تعرف إنها انحلت لما: علامة قابلة للقياس.
بعدها: خطة تمرين اليوم (15 دقيقة مقسومة على الملاحظات)، وهدف الجلسة الجاية بجملة وحدة قابلة للقياس.
لا تتجاوز 450 كلمة، وكل جملة قصيرة وواضحة.
معنى الأرقام: velocity من 127. unevenPct = عدم انتظام الإيقاع بين ضربات المفروض متساوية. spreadMs = كم تتفرق نوتات الكورد الواحد. rhLateMs موجب = اليمين متأخر عن اليسار. drift موجب = تسارع. choppyPct = فراغات بين النوتات. timingMs سالب = مبكر. missedByFinger = النوتات اللي فاتته حسب رقم الإصبع المقترح.
اسم العزف: ${CO.name}
الأرقام: ${JSON.stringify(M)}
مقتطف (الوقت بالثواني: النوتة(اليد+القوة)): ${sampleNotes(p)}${cmpSummary()}
إذا فيه مقارنة مع الأصل، خلّ أهم الملاحظات عن الأغلاط المحددة فيها (اذكر الوقت والنوتة الصح) وفسّر سببها المحتمل (مثلاً انزلاق إصبع، تغيير وضعية اليد، ما حفظ المقطع).`}
/* every remark the same way: what happened (with the numbers), why it most likely happens, what to do step by step, and how you'll know it's fixed */
function fbItem(o){if(typeof o==='string')return o;const steps=(o.fix||[]).map((x,i)=>`   ${i+1}) ${x}`).join('\n');
  return `${o.title}\n   وش صار: ${o.what}\n   ليش غالبًا: ${o.why}\n   وش تسوي:\n${steps}${o.check?`\n   تعرف إنها انحلت لما: ${o.check}`:''}`}
function ruleFeedback(){const M=CO.metrics,good=[],bad=[];const S_=M.scores;
  if(S_.rhythm>=80)good.push(`إيقاعك ثابت (عدم الانتظام ${M.timing.unevenPct}% بس).`);if(S_.dynamics>=80)good.push('قوة ضغطك متساوية ومتحكم فيها.');if(S_.sync!=null&&S_.sync>=80)good.push('نوتات الكوردات تطلع مع بعض بشكل نظيف.');if(M.song&&M.song.accuracy>=90)good.push(`دقتك ممتازة ${M.song.accuracy}%.`);
  const C=CO.cmp;
  if(C){if(C.acc>=90)good.push(`عزفت ${C.ref.name} بدقة ${C.acc}%.`);const slips=C.wrong.filter(w=>w.d!=null&&Math.abs(w.d)<=2);
    if(C.missing.length>=4)bad.push({title:'نوتات فاتتك',what:`فاتتك ${C.missing.length} نوتة من الأصل، أولها عند ${C.missing[0].rt.toFixed(1)} ث (${nn(C.missing[0].m)}).`,why:'غالبًا مقطع ما انحفظ كامل فتختصره، أو تعزف اللحن وتسقط النوتات اللي بالنص في الكوردات.',fix:['افتح المقطع في الاستوديو وحط عليه تكرار A–B.','وضع الانتظار على 60%، يد يد.','اعزف كل كورد ضربة وحدة وتأكد إن كل الأصابع نزلت.'],check:'تعزف المقطع 3 مرات ورا بعض بدون ما تفوتك نوتة.'});
    if(slips.length>=2)bad.push({title:'تضغط النوتة اللي جنب الصح',what:`${slips.length} مرات ضغطت اللي جنبها، مثلًا عند ${slips[0].t.toFixed(1)} ث ضغطت ${nn(slips[0].m)} بدل ${nn(slips[0].want)}.`,why:'هذا مو نسيان، هذا يد: الإصبع ينزل قبل ما تتأكد من مكانه، أو وضعية اليد تتغير متأخر.',fix:['ثبّت أرقام الأصابع للمقطع: نفس الإصبع لنفس النوتة كل مرة.','قبل كل نقلة، طالع النوتة الجاية بعينك قبل ما تنزل.','تكرار A–B على المكان ببطء 10 مرات.'],check:'ثلاث مرات نظيفة ورا بعض على 80% من السرعة.'});
    if(C.tempo&&C.tempo>1.15)bad.push({title:'أبطأ من الأصل',what:`عزفك أبطأ من الأصل ${Math.round((C.tempo-1)*100)}%.`,why:'طبيعي وأنت تتعلم: المخ للحين يقرا ويفكر قبل كل حركة.',fix:['ثبّت النظافة أول على سرعتك الحالية.','ارفع 5% كل ما صارت 3 مرات نظيفة.'],check:'توصل لسرعة الأصل بنفس الدقة.'})}
  if(M.vel.loudPct>20)bad.push({title:'تضغط بقوة زايدة',what:`${M.vel.loudPct}% من نوتاتك فوق 110 من 127.`,why:'غالبًا شد بالكتف أو الذراع، أو إنك تدفع بالأصابع بدل ما تنزّل وزن اليد.',fix:['قبل ما تبدأ، نزّل كتوفك وارخِ الرسغ.','سلّم C بصوت هادي (p) على 70 BPM، وكل نوتة بوزن اليد بس.','بعدين اعزف القطعة وخلّ العالي من وزن اليد مو من الدفع.'],check:'النوتات فوق 110 تصير أقل من 10%.'});
  if(M.vel.jump>14)bad.push({title:'القوة تتنطط بين نوتة ونوتة',what:`الفرق بين قوة نوتة واللي بعدها بالعادة ${M.vel.jump} من 127.`,why:'غالبًا بعض الأصابع (4 و5) أضعف من الباقي، فتطلع نوتاتها أهدى، والإبهام يطلع أقوى.',fix:['خمس أصابع (C D E F G) ببطء، وكل نوتة بنفس القوة، وراقب الرسم.','ركّز على 4 و5: خلهم مقوسين وانزل من المفصل.','بعدين اعزف المقطع وانتبه للنوتات اللي على 4 و5.'],check:'الرقم ينزل تحت 10.'});
  if(Math.abs(M.vel.rh-M.vel.lh)<4&&M.notes>30)bad.push({title:'اللحن ما يبان',what:`اليدين بنفس القوة تقريبًا (اليمين ${M.vel.rh} واليسار ${M.vel.lh}).`,why:'لما المرافقة بنفس قوة اللحن، الأذن ما تعرف وش تتبع، فيطلع العزف مسطّح.',fix:['اعزف اليسار لحالها هادية (p) لين تتعود عليها.','اليمين: اللحن بوزن اليد، وأطراف الأصابع للمرافقة لو فيه.','اعزف اليدين وخلّ اللحن أعلى بشوي.'],check:'اللحن أعلى من المرافقة بـ 8 أو أكثر.'});
  if(M.timing.unevenPct>12)bad.push({title:'الإيقاع مو ثابت',what:`الضربات اللي المفروض متساوية تختلف ${M.timing.unevenPct}% بينها.`,why:'غالبًا تسرّع في السهل وتبطّئ في الصعب، وتمشي على الأصابع بدل العد.',fix:['المترونوم أبطأ بـ 20% من سرعتك.','عدّ بصوت عالي وكل ضربة مع التكّة.','زد 5 لما يصير نظيف 3 مرات.'],check:'عدم الانتظام تحت 8%.'});
  if(M.timing.drift>8)bad.push({title:'تسارعت خلال العزف',what:`سرعتك زادت ${M.timing.drift}% من البداية للنهاية.`,why:'عادةً من الحماس أو التوتر، أو لأن آخر القطعة تعرفه أكثر.',fix:['حط المترونوم من أول القطعة لآخرها.','في آخر ثلث، ركّز إنك "تمسك" السرعة مو "تخلص".'],check:'الفرق بين البداية والنهاية تحت 4%.'});
  if(M.hesitations.count>=2)bad.push({title:'وقفات في نص العزف',what:`وقفت ${M.hesitations.count} مرات (عند ${M.hesitations.at.join('، ')} ث).`,why:'هذي غالبًا أماكن ما انحفظت أو فيها تغيير وضعية اليد، فالمخ يوقف يدوّر وش بعده.',fix:['خذ كل وقفة لحالها: آخر نوتتين قبلها وأول نوتتين بعدها، 10 مرات.','تكرار A–B على المقطع كامل.','اعزف كاملة أبطأ بدون ما توقف حتى لو غلطت.'],check:'ولا وقفة في العزف الجاي.'});
  if(M.chords.spreadMs>35)bad.push({title:'نوتات الكورد ما تنزل مع بعض',what:`نوتات الكورد تتفرق ${M.chords.spreadMs}ms.`,why:'شكل الكورد ما يكون جاهز قبل ما توصل، فالأصابع تنزل وحدة وحدة.',fix:['شكّل يدك فوق المفاتيح قبل الكورد بلحظة.','انزل بوزن اليد مرة وحدة والأصابع ثابتة.','كل كورد 4 مرات ورا بعض ببطء.'],check:'التفريق تحت 25ms.'});
  if(M.pedal&&M.pedal.muddy)bad.push({title:'الدواسة تخلط الصوت',what:`الصوت تخربط ${M.pedal.muddy} مرات لأن الدواسة كانت نازلة على كوردين مختلفين.`,why:'الدواسة ما تتغير مع تغيير الكورد، أو تتغير بنفس لحظة الكورد بدل بعده.',fix:['«بيدال متأخر»: اضغط الكورد الجديد، وبعدها على طول ارفع ونزّل الدواسة.','تمرين: C ثم F ثم G ببطء مع تغيير الدواسة بعد كل كورد.'],check:'ما يطلع تخربط في التسجيل الجاي.'});
  if(M.song&&M.song.missed>3){const f=Object.entries(M.song.missedByFinger).sort((a,b)=>b[1]-a[1])[0];bad.push({title:'نوتات فاتتك',what:`فاتتك ${M.song.missed} نوتة${f?`، أغلبها على الإصبع ${f[0]}`:''}.`,why:f?`الإصبع ${f[0]} غالبًا أضعف أو ما يوصل مكانه بالوقت.`:'المقطع ما انحفظ كامل.',fix:['شغّل وضع الانتظار واليدين الرسومية.','تمرّن بسرعة 60%.'+(f?` ركّز على النوتات اللي على الإصبع ${f[0]}.`:''),'ارفع السرعة لما تصير 3 مرات نظيفة.'],check:'ما يفوتك أكثر من نوتتين.'})}
  if(M.song&&M.song.timingMs&&Math.abs(M.song.timingMs.avg)>50){const early=M.song.timingMs.avg<0;bad.push({title:early?'تسبق النوتات':'تتأخر عن النوتات',what:`بمتوسط ${Math.abs(M.song.timingMs.avg)}ms ${early?'قبل':'بعد'} وقتها.`,why:early?'تستعجل لأنك تعرف النوتة الجاية، فما تستنى وقتها.':'تدوّر على النوتة الجاية بعد ما تخلص اللي قبلها.',fix:[early?'استنى النوتة توصل الخط، وعدّ بصوت عالي.':'طالع قدّام وجهّز أصابعك قبل وقتها.','مع المترونوم أبطأ بـ 15%.'],check:'المتوسط تحت 30ms.'})}
  if(!good.length)good.push('كمّلت العزف، وهذا أهم شي. نشتغل على التفاصيل.');
  const top=bad.slice(0,3);
  return `اللي سويته زين:\n${good.map(x=>'• '+x).join('\n')}\n\n${top.length?`أهم الملاحظات:\n${top.map((x,i)=>`${i+1}. ${fbItem(x)}`).join('\n\n')}`:'ما لقيت مشاكل واضحة. الخطوة الجاية: زد السرعة 5 BPM أو جرّب قطعة أصعب.'}\n\nهدفك الجاي: ${M.song?`ارفع الدقة لـ ${Math.min(100,M.song.accuracy+5)}%`:`خلّ عدم انتظام الإيقاع تحت ${Math.max(6,M.timing.unevenPct-4)}%`}.`}
async function coFeedback(){const out=$('#coText');if(SAMPLE){$('#coAiNote').textContent='الملاحظات من Claude بناءً على أرقام عزفك.';$('#coAskRow').hidden=false;out.textContent='المدرب يكتب…';
    const msgs=[{role:'user',content:coPrompt()}];try{const r=await SAMPLE(msgs,{onText:({text})=>{out.textContent=text},modelTier:'default'});out.textContent=r.text;CO.chat=[...msgs,{role:'assistant',content:r.text}];return}
    catch(e){if(e&&e.code==='not_granted')SAMPLE=null;$('#coAiNote').textContent='ما قدرت أوصل للذكاء الاصطناعي الحين، هذي ملاحظات تلقائية من الأرقام.'}}
  else{$('#coAiNote').textContent='ملاحظات تلقائية من الأرقام. داخل Claude يكتبها لك الذكاء الاصطناعي وتقدر تسأله.';$('#coAskRow').hidden=true}out.textContent=ruleFeedback()}
const coAsk=async()=>{const q=$('#coAsk').value.trim();if(!q||!SAMPLE||!CO.chat.length)return;$('#coAsk').value='';const out=$('#coText');const base=out.textContent+'\n\nسؤالك: '+q+'\n';out.textContent=base+'…';
  const msgs=[...CO.chat,{role:'user',content:q+'\n(جاوب باللهجة السعودية باختصار وبناءً على بيانات عزفه)'}];try{const r=await SAMPLE(msgs,{onText:({text})=>{out.textContent=base+text},cache:false});CO.chat=[...msgs,{role:'assistant',content:r.text}]}catch(e){out.textContent=base+'ما قدرت أجاوب الحين، جرّب بعد شوي.'}};
$('#coAskB').onclick=coAsk;$('#coAsk').onkeydown=e=>{if(e.key==='Enter')coAsk()};
