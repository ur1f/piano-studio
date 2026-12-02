/* ================= COACH: identify + note-by-note comparison ================= */
const groupsOf=(notes,win=.06)=>{const s=[...notes].sort((a,b)=>a.t-b.t||a.m-b.m),g=[];s.forEach(n=>{const l=g[g.length-1];if(l&&n.t-l.t<win){l.n.push(n)}else g.push({t:n.t,n:[n]})});g.forEach(x=>{x.ps=[...new Set(x.n.map(n=>n.m))];x.pc=new Set(x.ps.map(m=>m%12))});return g};
function gcost(a,b){let hit=0;a.ps.forEach(m=>{if(b.ps.includes(m))hit+=1;else if(b.pc.has(m%12))hit+=.6});const u=a.ps.length+b.ps.length-hit;return 1-hit/Math.max(1,u)}
function alignSeq(P,R,sub){const n=P.length,m=R.length,INS=.75,DEL=.75,W=m+1;const D=new Float32Array((n+1)*W),B=new Uint8Array((n+1)*W);
  for(let j=1;j<=m;j++){D[j]=sub?0:j*DEL;B[j]=2}for(let i=1;i<=n;i++){D[i*W]=i*INS;B[i*W]=1}
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const c=gcost(P[i-1],R[j-1]),a=D[(i-1)*W+j-1]+c,b=D[(i-1)*W+j]+INS,d=D[i*W+j-1]+DEL;let v=a,k=0;if(b<v){v=b;k=1}if(d<v){v=d;k=2}D[i*W+j]=v;B[i*W+j]=k}
  let j=m;if(sub){let best=D[n*W+m];for(let x=1;x<=m;x++)if(D[n*W+x]<best){best=D[n*W+x];j=x}}const cost=D[n*W+j];
  const path=[];let i=n;while(i>0||j>0){if(sub&&i===0)break;const k=i===0?2:j===0?1:B[i*W+j];if(k===0){path.push([i-1,j-1]);i--;j--}else if(k===1){path.push([i-1,-1]);i--}else{path.push([-1,j-1]);j--}}path.reverse();return {cost,path,norm:cost/Math.max(1,n)}}
async function coachRefs(excludeId){const refs=[];const add=(id,name,notes,kind)=>{if(notes&&notes.length>=6)refs.push({id,name,kind,notes:notes.map(n=>({m:n.m,t:n.t,d:n.d||.3,v:n.v??.7}))})};
  Object.entries(DEMOS).forEach(([k,d])=>{const sb=60/d.bpm;add('demo:'+k,d.name,d.n.map(([m,t,dur])=>({m,t:t*sb,d:dur*sb})),'أغنية تعليمية')});
  if(SONG.notes.length)add('studio',SONG.name||'أغنية الاستوديو',SONG.notes,'الاستوديو');
  if(CO.refFile)add('file',CO.refFile.name,CO.refFile.notes,'ملف MIDI');
  for(const s of SONGS){const d=await IDB.get('songdata:'+s.id);if(d&&d.notes)add('song:'+s.id,s.name,d.notes.filter(n=>n.v>.25),'أغنية حللتها')}
  RECS.forEach(r=>{if(r.id!==excludeId)add('rec:'+r.id,r.name,perfFromEv(r.ev).notes,'تسجيل')});return refs}
async function identify(perfNotes,excludeId){const P=groupsOf(perfNotes).slice(0,400),refs=await coachRefs(excludeId);const res=[];
  for(const r of refs){const R=groupsOf(r.notes).slice(0,1500);const a=alignSeq(P,R,true);res.push({r,score:Math.max(0,1-a.norm)})}res.sort((a,b)=>b.score-a.score);return res}
function compare(perfNotes,refNotes,bpm){const P=groupsOf(perfNotes),R=groupsOf(refNotes);const al=alignSeq(P,R,true);const out={ok:0,wrong:[],missing:[],extra:[],pairs:[],segs:[]};
  al.path.forEach(([i,j])=>{if(i>=0&&j>=0){const p=P[i],r=R[j];const good=p.ps.filter(m=>r.ps.includes(m)),bad=p.ps.filter(m=>!r.ps.includes(m)),miss=r.ps.filter(m=>!p.ps.includes(m));out.ok+=good.length;out.pairs.push([p.t,r.t]);
      bad.forEach(m=>{const near=miss.length?miss.map(x=>x).sort((a,b)=>Math.abs(a-m)-Math.abs(b-m))[0]:null;out.wrong.push({t:p.t,rt:r.t,m,want:near,d:near!=null?m-near:null})});miss.filter(x=>!out.wrong.some(w=>w.rt===r.t&&w.want===x)).forEach(m=>out.missing.push({rt:r.t,m}));
      out.segs.push({rt:r.t,st:bad.length||miss.length?(good.length?'part':'bad'):'ok'})}
    else if(j>=0){R[j].ps.forEach(m=>out.missing.push({rt:R[j].t,m}));out.segs.push({rt:R[j].t,st:'miss'})}else if(i>=0){P[i].ps.forEach(m=>out.extra.push({t:P[i].t,m}))}});
  const pr=out.pairs;if(pr.length>=4){const n=pr.length,mx=pr.reduce((s,p)=>s+p[1],0)/n,my=pr.reduce((s,p)=>s+p[0],0)/n;let sxy=0,sxx=0;pr.forEach(([y,x])=>{sxy+=(x-mx)*(y-my);sxx+=(x-mx)**2});const a=sxx?sxy/sxx:1,b=my-a*mx;
    out.tempo=a;const res=pr.map(([y,x])=>(y-(a*x+b))*1000);out.timingSd=Math.round(sd(res));out.drag=[];for(let k=0;k<pr.length;k++){if(Math.abs(res[k])>180)out.drag.push({t:pr[k][0],ms:Math.round(res[k])})}}
  const totalRef=out.ok+out.missing.length+out.wrong.filter(w=>w.want!=null).length;out.acc=Math.round(100*out.ok/Math.max(1,totalRef+out.extra.length*.5));out.refSpan=[R[0]?.t||0,R[R.length-1]?.t||0];out.bpm=bpm;return out}
const DESC=d=>d==null?'':Math.abs(d)===12?'(نفس النوتة بس أوكتاف ثاني)':Math.abs(d)<=2?`(${Math.abs(d)===1?'نص تون':'تون'} ${d>0?'فوق':'تحت'}، غالبًا إصبعك انزلق على المفتاح اللي جنبه)`:`(${Math.abs(d)} أنصاف ${d>0?'فوق':'تحت'})`;
async function runCompare(){const p=CO.perf;if(!p||p.notes.length<6)return;$('#cmpBox').hidden=false;$('#cmpRes').textContent='أدوّر على الأغنية في مكتبتك…';
  let ref=null,score=0;const pick=$('#cmpRef').value;const refs=await coachRefs(CO.recId);fillCmpRefs(refs);
  if(pick&&pick!=='auto'){ref=refs.find(r=>r.id===pick);if(ref)score=1-alignSeq(groupsOf(p.notes).slice(0,400),groupsOf(ref.notes).slice(0,1500),true).norm}
  else{const ids=await identify(p.notes,CO.recId);if(ids.length){ref=ids[0].r;score=ids[0].score}}
  if(!ref||score<.35){$('#cmpRes').innerHTML='ما عرفت الأغنية من مكتبتك. ارفع الأصلية كملف MIDI تحت، أو حللها في صفحة "حلّل أغنية" وارجع.';CO.cmp=null;return}
  const bpm=ref.id.startsWith('demo:')?DEMOS[ref.id.slice(5)].bpm:null;let rn=ref.notes,handNote='';const lo=Math.min(...p.notes.map(n=>n.m)),hi=Math.max(...p.notes.map(n=>n.m));
  const below=rn.filter(n=>n.m<lo-4).length/rn.length,above=rn.filter(n=>n.m>hi+4).length/rn.length;if(lo>=S.split-2&&below>.12){rn=rn.filter(n=>n.m>=lo-4);handNote='قارنت باليد اليمين بس، لأنك عزفتها لحالها.'}else if(hi<S.split+2&&above>.12){rn=rn.filter(n=>n.m<=hi+4);handNote='قارنت باليد اليسار بس، لأنك عزفتها لحالها.'}
  const c=compare(p.notes,rn,bpm);c.ref=ref;c.score=score;c.handNote=handNote;CO.cmp=c;renderCompare()}
function fillCmpRefs(refs){const sel=$('#cmpRef'),cur=sel.value;sel.innerHTML='<option value="auto">تعرّف تلقائي</option>'+refs.map(r=>`<option value="${esc(r.id)}">${esc(r.name)} · ${r.kind}</option>`).join('');if([...sel.options].some(o=>o.value===cur))sel.value=cur}
function renderCompare(){const c=CO.cmp;if(!c)return;const tm=t=>fmtMs(t).replace(/\.\d+$/,'');const bar=t=>c.bpm?` (مازورة ${Math.floor(t/(60/c.bpm)/4)+1})`:'';
  const tempoTxt=c.tempo?(c.tempo>1.08?`أبطأ من الأصل بـ ${Math.round((c.tempo-1)*100)}%`:c.tempo<.92?`أسرع من الأصل بـ ${Math.round((1-c.tempo)*100)}%`:'نفس سرعة الأصل تقريبًا'):'';
  const list=[...c.wrong.map(w=>({t:w.t,s:`عند ${tm(w.t)}${bar(w.rt)}: ضغطت ${nn(w.m)}${w.want!=null?` بدل ${nn(w.want)} ${DESC(w.d)}`:' زيادة'}`})),...c.missing.filter(x=>!c.wrong.some(w=>w.want===x.m&&Math.abs(w.rt-x.rt)<.01)).slice(0,40).map(x=>({t:null,rt:x.rt,s:`في الأصل عند ${tm(x.rt)}${bar(x.rt)}: فاتتك ${nn(x.m)}`}))].sort((a,b)=>(a.t??a.rt)-(b.t??b.rt));
  $('#cmpRes').innerHTML=`<b>${esc(c.ref.name)}</b> <span class="note">· ${c.ref.kind} · تطابق ${Math.round(c.score*100)}%</span><div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))"><div><b>${c.acc}%</b><span>الدقة</span></div><div><b>${c.wrong.length}</b><span>نوتات غلط</span></div><div><b>${c.missing.length}</b><span>فاتتك</span></div><div><b>${c.extra.length}</b><span>زيادة</span></div>${c.timingSd!=null?`<div><b>${c.timingSd}ms</b><span>تذبذب الإيقاع</span></div>`:''}</div>
    <p class="note" style="margin-top:10px">${c.handNote?c.handNote+' · ':''}${tempoTxt}${c.drag&&c.drag.length?` · تأخرت أو استعجلت بشكل واضح ${c.drag.length} مرات`:''}</p>
    <canvas id="cmpBar" style="width:100%;height:44px;display:block;border-radius:8px;margin:8px 0;cursor:pointer" aria-label="شريط المقارنة: أخضر صح، أصفر جزئي، أحمر غلط، رمادي فاتك"></canvas><p class="note">أخضر صح، أصفر نص صح، أحمر غلط، رمادي فاتك. اضغط على الشريط تسمع الأصل من هناك.</p>
    <div style="max-height:260px;overflow:auto;margin-top:8px">${list.slice(0,60).map(x=>`<div style="padding:4px 0;border-bottom:1px solid var(--line)">${esc(x.s)}</div>`).join('')||'<p>ما فيه أغلاط واضحة، ممتاز!</p>'}</div>`;
  const cv=$('#cmpBar'),r=cv.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;const x=cv.getContext('2d'),[a,b]=c.refSpan,L=Math.max(.1,b-a);x.fillStyle='#202026';x.fillRect(0,0,cv.width,cv.height);
  const COL={ok:'#18a77c',part:'#e0a030',bad:'#e25c50',miss:'#6b6a70'};c.segs.forEach(s=>{x.fillStyle=COL[s.st];x.fillRect((s.rt-a)/L*cv.width,0,Math.max(2*d,cv.width/c.segs.length*.8),cv.height)});
  cv.onclick=e=>{const rr2=cv.getBoundingClientRect(),t=a+(e.clientX-rr2.left)/rr2.width*L;eng();c.ref.notes.filter(n=>n.t>=t-.05&&n.t<t+4).forEach(n=>tone(n.m,n.t-t+.05,Math.min(n.d,1.5),n.v))}}
function cmpSummary(){const c=CO.cmp;if(!c)return '';return `\nمقارنة مع الأصل "${c.ref.name}" (تطابق ${Math.round(c.score*100)}%): الدقة ${c.acc}%، غلط ${c.wrong.length}، فاتته ${c.missing.length}، زيادة ${c.extra.length}، نسبة السرعة للأصل ${c.tempo?c.tempo.toFixed(2):'؟'} (أكبر من 1 = أبطأ)، تذبذب التوقيت ${c.timingSd??'؟'}ms.
أمثلة الأغلاط (الوقت بالثواني: ضغط بدل المفروض، الفرق بأنصاف التون): ${c.wrong.slice(0,25).map(w=>`${w.t.toFixed(1)}:${nn(w.m)}→${w.want!=null?nn(w.want):'زيادة'}(${w.d??''})`).join(' ')}
نوتات فاتته (وقت الأصل): ${c.missing.slice(0,20).map(m=>`${m.rt.toFixed(1)}:${nn(m.m)}`).join(' ')}
أماكن تأخر/استعجال واضح (ms): ${(c.drag||[]).slice(0,10).map(d=>`${d.t.toFixed(1)}:${d.ms}`).join(' ')}`}
$('#cmpGo').onclick=()=>runCompare();
$('#cmpUp').onclick=()=>$('#cmpFile').click();
$('#cmpFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const ns=parseMidi(await f.arrayBuffer());const a=Math.min(...ns.map(n=>n.t));CO.refFile={name:f.name.replace(/\.midi?$/i,''),notes:ns.map(n=>({...n,t:n.t-a}))};const refs=await coachRefs(CO.recId);fillCmpRefs(refs);$('#cmpRef').value='file';runCompare()}catch(err){toast('ما قدرنا نقرا الملف')}};
