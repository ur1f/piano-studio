/* ================= COACH: identify + note-by-note comparison ================= */
const groupsOf=(notes,win=.06)=>{const s=[...notes].sort((a,b)=>a.t-b.t||a.m-b.m),g=[];s.forEach(n=>{const l=g[g.length-1];if(l&&n.t-l.t<win){l.n.push(n)}else g.push({t:n.t,n:[n]})});g.forEach(x=>{x.ps=[...new Set(x.n.map(n=>n.m))];x.pc=new Set(x.ps.map(m=>m%12))});return g};
function gcost(a,b){let hit=0;a.ps.forEach(m=>{if(b.ps.includes(m))hit+=1;else if(b.pc.has(m%12))hit+=.6});const u=a.ps.length+b.ps.length-hit;return 1-hit/Math.max(1,u)}
function alignSeq(P,R,sub){const n=P.length,m=R.length,INS=.75,DEL=.75,W=m+1;const D=new Float32Array((n+1)*W),B=new Uint8Array((n+1)*W);
  for(let j=1;j<=m;j++){D[j]=sub?0:j*DEL;B[j]=2}for(let i=1;i<=n;i++){D[i*W]=i*INS;B[i*W]=1}
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const c=gcost(P[i-1],R[j-1]),a=D[(i-1)*W+j-1]+c,b=D[(i-1)*W+j]+INS,d=D[i*W+j-1]+DEL;let v=a,k=0;if(b<v){v=b;k=1}if(d<v){v=d;k=2}D[i*W+j]=v;B[i*W+j]=k}
  let j=m;if(sub){let best=D[n*W+m];for(let x=1;x<=m;x++)if(D[n*W+x]<best){best=D[n*W+x];j=x}}const cost=D[n*W+j];
  const path=[];let i=n;while(i>0||j>0){if(sub&&i===0)break;const k=i===0?2:j===0?1:B[i*W+j];if(k===0){path.push([i-1,j-1]);i--;j--}else if(k===1){path.push([i-1,-1]);i--}else{path.push([-1,j-1]);j--}}path.reverse();return {cost,path,norm:cost/Math.max(1,n)}}
async function coachRefs(excludeId){try{await ensureScores()}catch(e){}const refs=[];const add=(id,name,notes,kind)=>{if(notes&&notes.length>=6)refs.push({id,name,kind,notes:notes.map(n=>({m:n.m,t:n.t,d:n.d||.3,v:n.v??.7}))})};
  Object.entries(DEMOS).forEach(([k,d])=>{const sb=60/d.bpm;add('demo:'+k,d.name,d.n.map(([m,t,dur])=>({m,t:t*sb,d:dur*sb})),d.lib?'من المكتبة':'أغنية تعليمية')});
  if(SONG.notes.length)add('studio',SONG.name||'أغنية الاستوديو',SONG.notes,'الاستوديو');
  if(CO.refFile)add('file',CO.refFile.name,CO.refFile.notes,'ملف MIDI');
  for(const s of SONGS){const d=await IDB.get('songdata:'+s.id);if(d&&d.notes)add('song:'+s.id,s.name,d.notes.filter(n=>n.v>.25),'أغنية حللتها')}
  RECS.forEach(r=>{if(r.id!==excludeId)add('rec:'+r.id,r.name,perfFromEv(r.ev).notes,'تسجيل')});return refs}
/* recognition, step 1: melodic fingerprints (transposition-proof interval 4-grams, weighted by rarity) over the whole library
   step 2: strict note-by-note alignment on the best dozen; final confidence blends both */
const FP={idx:null,df:null,N:0,p:null};
function topLine(notes){const g=new Map();notes.forEach(n=>{const k=Math.round(n.t*20);const c=g.get(k);if(!c||n.m>c.m)g.set(k,n)});return [...g.values()].sort((a,b)=>a.t-b.t).map(n=>n.m)}
function grams(ms){const out=[];for(let i=0;i+4<ms.length;i++){const iv=[];let ok=true;for(let k=0;k<4;k++){const d=ms[i+k+1]-ms[i+k];if(d===0){ok=false;break}iv.push(Math.max(-12,Math.min(12,d)))}if(ok)out.push(iv.join(','))}return out}
async function fpBuild(prog){if(FP.idx)return;if(FP.p)return FP.p;return FP.p=(async()=>{await libLoad();const n=LIBCAT.packs;for(let i=0;i<n;i++){await libPack(i);prog&&prog(i+1,n)}
  const idx=[],df=new Map();for(const it of LIBX.items){if(it.lib!==1||it.gen)continue;const b=LIBP[it.id];if(!b)continue;const q=LIBCAT.tpq,e=b.e,ns=[];let t=0;for(let i=0;i<e.length&&ns.length<2400;i+=4){t+=e[i];ns.push({m:e[i+2],t:t/q*60/it.bpm,d:e[i+1]/q*60/it.bpm,h:e[i+3]>=8?'L':'R'})}
    const set=new Set(grams(topLine(ns.filter(n=>n.h==='R').length>ns.length*.25?ns.filter(n=>n.h==='R'):ns)));const set2=new Set(grams(topLine(ns)));set2.forEach(x=>set.add(x));set.forEach(x=>df.set(x,(df.get(x)||0)+1));idx.push({it,set,ns})}
  FP.idx=idx;FP.df=df;FP.N=idx.length})()}
function fpScore(qg,set){let hit=0,tot=0;const seen=new Set();for(const g of qg){if(seen.has(g))continue;seen.add(g);const w=Math.log(1+FP.N/(1+(FP.df.get(g)||0)));tot+=w;if(set.has(g))hit+=w}return tot?hit/tot:0}
function strictCost(a,b){let hit=0;a.ps.forEach(m=>{if(b.ps.includes(m))hit+=1});const u=a.ps.length+b.ps.length-hit;return 1-hit/Math.max(1,u)}
async function identify(perfNotes,excludeId){const prog=(i,n)=>{const el=$('#cmpRes');if(el&&i%4===0)el.textContent=`أدوّر في المكتبة كاملة… ${Math.round(i/n*100)}%`};
  try{await fpBuild(prog)}catch(e){}
  const P=groupsOf(perfNotes).slice(0,400),qg=grams(topLine(perfNotes)),others=await coachRefs(excludeId);const cand=[];
  if(FP.idx&&qg.length>=3){const sc=FP.idx.map(x=>({x,f:fpScore(qg,x.set)})).sort((a,b)=>b.f-a.f).slice(0,14);
    for(const {x,f} of sc){if(f<.12)continue;const id='demo:'+x.it.id;if(others.some(r=>r.id===id))continue;cand.push({r:{id,name:x.it.ar&&x.it.ar!==x.it.t?`${x.it.t} (${x.it.ar})`:x.it.t,kind:(x.it.by||'المكتبة'),notes:x.ns,lib:x.it.id},f})}}
  others.forEach(r=>{const rg=grams(topLine(r.notes));const set=new Set(rg);let hit=0;const uq=[...new Set(qg)];uq.forEach(g=>{if(set.has(g))hit++});cand.push({r,f:uq.length?hit/uq.length:0})});
  const res=[];for(const c of cand){const R=groupsOf(c.r.notes).slice(0,1600);const a=alignSeq(P,R,true);let ok=0;a.path.forEach(([i,j])=>{if(i>=0&&j>=0&&strictCost(P[i],R[j])<.5)ok++});const cov=ok/Math.max(1,P.length);
    const d=Math.max(0,1-a.norm);const score=Math.max(0,Math.min(1,Math.pow(c.f,.75)*(.35+.45*cov+.2*d)));res.push({r:c.r,score,f:c.f,cov})}
  res.sort((a,b)=>b.score-a.score);return res}
async function libRefFor(id){const r=await libNotes(id);const it=LIBX.byId[id];DEMOS[id]={name:it.ar||it.t,bpm:r.bpm,n:r.notes.map(n=>[n.m,n.t,n.d,n.h,n.f]),meas:r.meas,lib:1};
  /* the reference carries real touch and pedal: a recorded pianist when we have one, the expression model otherwise */
  let E=null,human=false;try{const H=await humData(it);if(H&&H.p.length){const rr=H.own?ownNotes(H.own,r.bpm):r;E=expressHuman(rr.notes,rr.meas,H.p[0],it);human=true}else E=expressModel(r.notes,r.meas,r.bpm,it)}catch(e){console.warn('libRefFor: expression failed',e&&e.message)}
  if(!E){const sb=60/r.bpm;E={notes:r.notes.map(n=>({...n,t:n.t*sb,d:n.d*sb,v:.7})),meas:r.meas.map(b=>b*sb),ped:[]}}
  const t0=Math.min(...E.notes.map(n=>n.t));
  return {id:'demo:'+id,name:it.ar||it.t,kind:(it.by||'المكتبة')+(human?' · عزف بشري':''),human,notes:E.notes.map(n=>({m:n.m,t:n.t-t0,d:n.d,v:n.v,h:n.h})),meas:E.meas.map(x=>x-t0),ped:(E.ped||[]).map(p=>({t:p.t-t0,on:p.on}))}}
/* touch and pedal against the reference, measure by measure */
function compareTouch(c,perf){const ref=c.ref;if(!ref||!c.pnotes)return;const M=ref.meas&&ref.meas.length?ref.meas:null;const mOf=t=>{if(!M)return Math.floor(t/2);let i=0;while(i+1<M.length&&M[i+1]<=t+1e-3)i++;return i};
  const okN=c.pnotes.filter(n=>n.st==='ok'||n.st==='late'||n.st==='early');const pairs=[];
  okN.forEach(n=>{const near=c.rnotes.filter(r=>r.m===n.m&&r.v!=null).sort((a,b)=>Math.abs(a.t-n.wt)-Math.abs(b.t-n.wt))[0];if(near&&Math.abs(near.t-n.wt)<.4&&n.v!=null)pairs.push({pv:n.v,rv:near.v,rt:near.t,t:n.t,m:n.m})});
  if(pairs.length>=8){const bias=pairs.reduce((a,p)=>a+p.pv-p.rv,0)/pairs.length;const byM=new Map();pairs.forEach(p=>{const k=mOf(p.rt);const a=byM.get(k)||{p:0,r:0,n:0};a.p+=p.pv;a.r+=p.rv;a.n++;byM.set(k,a)});
    const rows=[...byM.entries()].filter(([k,a])=>a.n>=2).map(([k,a])=>({bar:k+1,p:a.p/a.n-bias,r:a.r/a.n}));let corr=null;
    if(rows.length>=4){const mp=rows.reduce((s,x)=>s+x.p,0)/rows.length,mr=rows.reduce((s,x)=>s+x.r,0)/rows.length;let sxy=0,sxx=0,syy=0;rows.forEach(x=>{sxy+=(x.p-mp)*(x.r-mr);sxx+=(x.p-mp)**2;syy+=(x.r-mr)**2});corr=sxx&&syy?sxy/Math.sqrt(sxx*syy):null}
    /* melody over accompaniment: inside chords, is the top note the loudest like in the reference? */
    const loud=rows.filter(x=>x.p-x.r>.09).sort((a,b)=>(b.p-b.r)-(a.p-a.r)).slice(0,6),soft=rows.filter(x=>x.r-x.p>.09).sort((a,b)=>(b.r-b.p)-(a.r-a.p)).slice(0,6);
    c.dyn={n:pairs.length,bias,corr,loud,soft,mad:pairs.reduce((a,p)=>a+Math.abs(p.pv-bias-p.rv),0)/pairs.length,rows}}
  /* pedal: every change in the reference, mapped to your timeline, should have a matching change of yours */
  const rp=(ref.ped||[]).filter((p,i,a)=>i===0||p.on!==a[i-1].on),up=(perf&&perf.ped||[]).map(([t,on])=>({t,on:!!on}));
  if(rp.length>=2&&c.pairs&&c.pairs.length>=4){const pr=c.pairs.slice().sort((a,b)=>a[1]-b[1]);const inv=rt=>{if(rt<=pr[0][1])return pr[0][0]+(rt-pr[0][1]);for(let k=1;k<pr.length;k++)if(rt<=pr[k][1]){const [p0,r0]=pr[k-1],[p1,r1]=pr[k];return p0+(rt-r0)*(p1-p0)/((r1-r0)||1)}return pr[pr.length-1][0]+(rt-pr[pr.length-1][1])};
    const lo=pr[0][1]-.5,hi=pr[pr.length-1][1]+.5;const want=rp.filter(p=>p.t>=lo&&p.t<=hi);let hit=0,late=0,early=0;const used=new Set();const missBars=new Map();
    want.forEach(p=>{const pt=inv(p.t);let best=-1,bd=9;up.forEach((u,k)=>{if(used.has(k)||u.on!==p.on)return;const dd=u.t-pt;if(Math.abs(dd)<Math.abs(bd)){bd=dd;best=k}});if(best>=0&&Math.abs(bd)<=.4){used.add(best);hit++;if(bd>.15)late++;else if(bd<-.15)early++}else{const b=mOf(p.t)+1;missBars.set(b,(missBars.get(b)||0)+1)}});
    c.ped={want:want.length,hit,late,early,none:!up.length,bars:[...missBars.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0])}}}
function compare(perfNotes,refNotes,bpm){const P=groupsOf(perfNotes),R=groupsOf(refNotes);const al=alignSeq(P,R,true);const out={ok:0,wrong:[],missing:[],extra:[],pairs:[],segs:[],P,R,path:al.path};
  al.path.forEach(([i,j])=>{if(i>=0&&j>=0){const p=P[i],r=R[j];const good=p.ps.filter(m=>r.ps.includes(m)),bad=p.ps.filter(m=>!r.ps.includes(m)),miss=r.ps.filter(m=>!p.ps.includes(m));out.ok+=good.length;out.pairs.push([p.t,r.t]);
      bad.forEach(m=>{const near=miss.length?miss.map(x=>x).sort((a,b)=>Math.abs(a-m)-Math.abs(b-m))[0]:null;out.wrong.push({t:p.t,rt:r.t,m,want:near,d:near!=null?m-near:null})});miss.filter(x=>!out.wrong.some(w=>w.rt===r.t&&w.want===x)).forEach(m=>out.missing.push({rt:r.t,m}));
      out.segs.push({rt:r.t,st:bad.length||miss.length?(good.length?'part':'bad'):'ok'})}
    else if(j>=0){R[j].ps.forEach(m=>out.missing.push({rt:R[j].t,m}));out.segs.push({rt:R[j].t,st:'miss'})}else if(i>=0){P[i].ps.forEach(m=>out.extra.push({t:P[i].t,m}))}});
  const pr=out.pairs;if(pr.length>=4){const n=pr.length,mx=pr.reduce((s,p)=>s+p[1],0)/n,my=pr.reduce((s,p)=>s+p[0],0)/n;let sxy=0,sxx=0;pr.forEach(([y,x])=>{sxy+=(x-mx)*(y-my);sxx+=(x-mx)**2});const a=sxx?sxy/sxx:1,b=my-a*mx;
    out.tempo=a;const res=pr.map(([y,x])=>(y-(a*x+b))*1000);out.timingSd=Math.round(sd(res));out.drag=[];for(let k=0;k<pr.length;k++){if(Math.abs(res[k])>180)out.drag.push({t:pr[k][0],ms:Math.round(res[k])})}}
  const prs=out.pairs.slice().sort((x,y)=>x[0]-y[0]);out.warp=t=>{if(!prs.length)return t;if(t<=prs[0][0])return prs[0][1]+(t-prs[0][0])*(out.tempo?1/out.tempo:1);for(let k=1;k<prs.length;k++)if(t<=prs[k][0]){const [a0,b0]=prs[k-1],[a1,b1]=prs[k];return b0+(t-a0)/((a1-a0)||1e-6)*(b1-b0)}const l=prs[prs.length-1];return l[1]+(t-l[0])*(out.tempo?1/out.tempo:1)};
  out.pnotes=[];out.rnotes=refNotes.map(n=>({...n,st:'miss'}));const rIdx=new Map();R.forEach((g,j)=>g.n.forEach(n=>rIdx.set(n,j)));const refByG=R.map(g=>g.n.map(n=>out.rnotes[refNotes.indexOf(n)]));
  al.path.forEach(([i,j])=>{if(i<0)return;const g=P[i];g.n.forEach(n=>{let st='extra';if(j>=0){const rg=refByG[j],hit=rg.find(r=>r.m===n.m);if(hit){st='ok';hit.st='ok'}else st='wrong'}const wt=out.warp(n.t);out.pnotes.push({...n,wt,wd:out.warp(n.t+n.d)-wt,st})})});
  if(out.tempo){const fit=pr.length>=4;out.pnotes.forEach(n=>{if(n.st!=='ok'||!fit)return;const exp=n.wt;const near=out.rnotes.filter(r=>r.m===n.m).sort((a,b)=>Math.abs(a.t-exp)-Math.abs(b.t-exp))[0];if(near){n.dt=(n.wt-near.t);if(Math.abs(n.dt)>.12)n.st='late'}})}
  const totalRef=out.ok+out.missing.length+out.wrong.filter(w=>w.want!=null).length;out.acc=Math.round(100*out.ok/Math.max(1,totalRef+out.extra.length*.5));out.refSpan=[R[0]?.t||0,R[R.length-1]?.t||0];out.bpm=bpm;return out}
const DESC=d=>d==null?'':Math.abs(d)===12?'(نفس النوتة بس أوكتاف ثاني)':Math.abs(d)<=2?`(${Math.abs(d)===1?'نص تون':'تون'} ${d>0?'فوق':'تحت'}، غالبًا إصبعك انزلق على المفتاح اللي جنبه)`:`(${Math.abs(d)} أنصاف ${d>0?'فوق':'تحت'})`;
async function runCompare(){const p=CO.perf;if(!p||p.notes.length<6)return;$('#cmpBox').hidden=false;$('#cmpRes').textContent='أدوّر على الأغنية في مكتبتك…';
  let ref=null,score=0;const pick=$('#cmpRef').value;const refs=await coachRefs(CO.recId);fillCmpRefs(refs);
  if(pick&&pick!=='auto'){ref=refs.find(r=>r.id===pick);if(ref)score=1-alignSeq(groupsOf(p.notes).slice(0,400),groupsOf(ref.notes).slice(0,1500),true).norm;if(ref)return doCompare(ref,score)}
  const all=await identify(p.notes,CO.recId);const ids=all.filter(x=>x.score>=.28).slice(0,5);CO.cands=ids;
  const top=ids[0],sure=window.coachSure?coachSure(ids):top&&top.score>=.55&&(!ids[1]||top.score-ids[1].score>=.08);
  const pct=x=>Math.round(x.score*100);
  $('#cmpRes').innerHTML=`<div class="ask">${top?`<p style="margin:0 0 8px;font-size:18px">${sure?'شكلك عزفت':'يمكن عزفت'}: <b>${esc(top.r.name)}</b> <span class="note">(${esc(top.r.kind)} · ثقة ${pct(top)}%)</span></p>
      <p class="note" style="margin:0 0 10px">${sure?'صح؟ أقارن عزفك فيها؟':'مو متأكد. اختار الصح من القائمة أو دوّرها بنفسك.'}</p>`:'<p style="margin:0 0 8px;font-size:18px">ما عرفت المعزوفة</p><p class="note" style="margin:0 0 10px">دوّرها بالاسم تحت وأقارن عزفك فيها.</p>'}
    <div class="cands">${ids.map((c,k)=>`<button class="${k===0&&sure?'pri':''}" data-cand="${k}"><b>${esc(c.r.name)}</b><span>${esc(c.r.kind)}</span><i style="--p:${pct(c)}%"></i><em>${pct(c)}%</em></button>`).join('')}</div>
    <div class="row" style="margin-top:12px"><input type="search" id="candQ" placeholder="مو موجودة؟ اكتب اسمها: إليزه، Moonlight، Chopin…" style="flex:1 1 240px"></div><div class="cands" id="candHits"></div></div>`;
  const qIn=$('#candQ');qIn.oninput=async()=>{await libLoad().catch(()=>{});const q=qIn.value.trim().toLowerCase();if(q.length<2){$('#candHits').innerHTML='';return}
    const hits=LIBX.items.filter(it=>it.lib===1&&!it.gen&&(it.t+' '+(it.ar||'')+' '+(it.by||'')).toLowerCase().includes(q)).slice(0,8);$('#candHits').innerHTML=hits.map(it=>`<button data-lib="${esc(it.id)}"><b>${esc(it.t)}</b><span>${esc((it.ar&&it.ar!==it.t?it.ar+' · ':'')+(it.by||''))}</span></button>`).join('')||'';$('#candHits').insertAdjacentHTML('beforeend',coachLookHTML(qIn.value.trim(),hits.length))};
  if(!top)$('#cmpRes .ask').insertAdjacentHTML('beforeend',coachLookHTML('',0));
  $('#cmpRes').onclick=async e=>{const lk=e.target.closest('button[data-mslook]');if(lk){const q=(lk.dataset.mslook||$('#candQ').value||'').trim();if(q.length<2){$('#candQ').focus();toast('اكتب اسم المعزوفة أول');return}coachLookup(q);lk.textContent='فتحت البحث. نزّل الملف وأنا أنتظره…';return}
    const b=e.target.closest('[data-cand],[data-lib]');if(!b)return;if(b.dataset.lib){$('#cmpRes').textContent='أجهّز النوتات…';try{const ref=await libRefFor(b.dataset.lib);const sc=1-alignSeq(groupsOf(p.notes).slice(0,400),groupsOf(ref.notes).slice(0,1600),true).norm;doCompare(ref,sc)}catch(err){$('#cmpRes').textContent='ما قدرت أحمّل النوتات'}return}
    const c=CO.cands[+b.dataset.cand];if(c.r.lib){try{const ref=await libRefFor(c.r.lib);doCompare(ref,c.score)}catch(err){doCompare(c.r,c.score)}return}doCompare(c.r,c.score)};CO.cmp=null;
  /* very sure (80%+, no other piece close): compare straight away; «مو هذي الأغنية؟» on the result brings the list back */
  const auto=sure&&top.score>=.8&&!CO.noAuto;CO.noAuto=false;if(auto){const b=$('#cmpRes [data-cand="0"]');if(b)b.click()}}
async function doCompare(ref,score){const p=CO.perf;$('#cmpRes').onclick=null;
  const bpm=ref.id.startsWith('demo:')?DEMOS[ref.id.slice(5)].bpm:null;let rn=ref.notes,handNote='';const lo=Math.min(...p.notes.map(n=>n.m)),hi=Math.max(...p.notes.map(n=>n.m));
  /* one hand only? judge it in the key you played (a melody a tone or an octave up must not lose its own low notes) */
  let ks=0;try{ks=window.__coach3?__coach3.keyShift([...p.notes].sort((a,b)=>a.t-b.t),rn):0}catch(e){console.warn(e)}const lo2=lo-ks,hi2=hi-ks,sp=S.split-ks;
  const below=rn.filter(n=>n.m<lo2-4).length/rn.length,above=rn.filter(n=>n.m>hi2+4).length/rn.length;if(lo2>=sp-2&&below>.12){rn=rn.filter(n=>n.m>=lo2-4);handNote='قارنت باليد اليمين بس، لأنك عزفتها لحالها.'}else if(hi2<sp+2&&above>.12){rn=rn.filter(n=>n.m<=hi2+4);handNote='قارنت باليد اليسار بس، لأنك عزفتها لحالها.'}
  const c=compare(p.notes,rn,bpm);c.ref=ref;c.score=score;c.handNote=handNote;try{compareTouch(c,p)}catch(e){console.warn(e)}CO.cmp=c;renderCompare();coFeedback()}
function fillCmpRefs(refs){const sel=$('#cmpRef'),cur=sel.value;sel.innerHTML='<option value="auto">تعرّف تلقائي</option>'+refs.map(r=>`<option value="${esc(r.id)}">${esc(r.name)} · ${r.kind}</option>`).join('');if([...sel.options].some(o=>o.value===cur))sel.value=cur}
function renderCompare(){const c=CO.cmp;if(!c)return;const tm=t=>fmtMs(t).replace(/\.\d+$/,'');const dk=c.ref.id.startsWith('demo:')?c.ref.id.slice(5):null,dm=c.ref.meas&&c.ref.meas.length?c.ref.meas:dk&&DEMOS[dk]&&DEMOS[dk].meas?DEMOS[dk].meas.map(b=>b*60/DEMOS[dk].bpm):null;const mOf=t=>{if(!dm)return null;let i=0;while(i+1<dm.length&&dm[i+1]<=t+1e-3)i++;return i+1};const bar=t=>dm?` (مازورة ${mOf(t)})`:c.bpm?` (مازورة ${Math.floor(t/(60/c.bpm)/4)+1})`:'';
  const tempoTxt=c.tempo?(c.tempo>1.08?`أبطأ من الأصل بـ ${Math.round((c.tempo-1)*100)}%`:c.tempo<.92?`أسرع من الأصل بـ ${Math.round((1-c.tempo)*100)}%`:'نفس سرعة الأصل تقريبًا'):'';
  const list=[...c.wrong.map(w=>({t:w.t,s:`عند ${tm(w.t)}${bar(w.rt)}: ضغطت ${nn(w.m)}${w.want!=null?` بدل ${nn(w.want)} ${DESC(w.d)}`:' زيادة'}`})),...c.missing.filter(x=>!c.wrong.some(w=>w.want===x.m&&Math.abs(w.rt-x.rt)<.01)).slice(0,40).map(x=>({t:null,rt:x.rt,s:`في الأصل عند ${tm(x.rt)}${bar(x.rt)}: فاتتك ${nn(x.m)}`}))].sort((a,b)=>(a.t??a.rt)-(b.t??b.rt));
  $('#cmpRes').innerHTML=`<b>${esc(c.ref.name)}</b> <span class="note">· ${c.ref.kind} · تطابق ${Math.round(c.score*100)}%</span>${CO.cands&&CO.cands.length>1?' <button class="ghost" id="cmpNotThis" style="padding:3px 10px;font-size:13px">مو هذي الأغنية؟</button>':''}<div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))"><div><b>${c.acc}%</b><span>الدقة</span></div><div><b>${c.wrong.length}</b><span>نوتات غلط</span></div><div><b>${c.missing.length}</b><span>فاتتك</span></div><div><b>${c.extra.length}</b><span>زيادة</span></div>${c.timingSd!=null?`<div><b>${c.timingSd}ms</b><span>تذبذب الإيقاع</span></div>`:''}${c.dyn&&c.dyn.corr!=null?`<div><b>${Math.max(0,Math.round(c.dyn.corr*100))}%</b><span>تتبع الديناميكية</span></div>`:''}${c.ped&&!c.ped.none?`<div><b>${Math.round(100*c.ped.hit/Math.max(1,c.ped.want))}%</b><span>الدواسة</span></div>`:''}</div>${touchHTML(c)}
    <p class="note" style="margin-top:10px">${c.handNote?c.handNote+' · ':''}${tempoTxt}${c.drag&&c.drag.length?` · تأخرت أو استعجلت بشكل واضح ${c.drag.length} مرات`:''}</p>
    <canvas id="cmpBar" style="width:100%;height:44px;display:block;border-radius:8px;margin:8px 0;cursor:pointer" aria-label="شريط المقارنة: أخضر صح، أصفر جزئي، أحمر غلط، رمادي فاتك"></canvas><p class="note">أخضر صح، أصفر نص صح، أحمر غلط، رمادي فاتك. اضغط على الشريط تسمع الأصل من هناك.</p>
    <h4 style="margin:16px 0 6px">الأصلية وعزفك فوق بعض</h4>
    <div class="row" style="margin:6px 0"><button data-cr="ref">▶ الأصلية</button><button data-cr="me">▶ عزفي</button><button data-cr="both">▶ الاثنين</button><button data-cr="stop">■</button><button data-cr="zin">تكبير +</button><button data-cr="zout">تصغير −</button><button data-cr="mid">نزّلها MIDI (مسارين)</button><button data-cr="edit">افتح عزفي في محرر الميدي</button></div>
    <div class="cmproll"><canvas id="cmpRoll" aria-label="رول ميدي يقارن الأصلية بعزفك"></canvas></div>
    <p class="note"><span class="lg" style="border:2px dashed #9a99a0"></span> الأصلية (اللي فاتتك تطلع منقطة) · <span class="lg" style="background:#18a77c"></span> صح · <span class="lg" style="background:#e0a030"></span> صح بس متأخر أو مبكر · <span class="lg" style="background:#e25c50"></span> نوتة غلط أو زيادة. اسحب الرول يمين ويسار، واضغط على أي نوتة تسمعها.</p>
    <div style="max-height:260px;overflow:auto;margin-top:8px">${list.slice(0,60).map(x=>`<div style="padding:4px 0;border-bottom:1px solid var(--line)">${esc(x.s)}</div>`).join('')||'<p>ما فيه أغلاط واضحة، ممتاز!</p>'}</div>`;
  {const nt=$('#cmpNotThis');if(nt)nt.onclick=()=>{CO.noAuto=true;runCompare()}}
  /* weak bars -> one-tap practice, and progress on this piece */
  {const box=document.createElement('div');box.className='panel';box.style.marginTop='16px';let html='';
   if(dm){const cnt={};c.segs.forEach(sg=>{if(sg.st!=='ok'){const m=mOf(sg.rt);cnt[m]=(cnt[m]||0)+(sg.st==='part'?.5:1)}});
     const ranked=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>+x[0]).sort((a,b)=>a-b),grp=[];ranked.forEach(m=>{const g=grp[grp.length-1];if(g&&m-g[1]<=2)g[1]=m;else grp.push([m,m])});
     const rg=grp.slice(0,3).map(([a,b])=>[Math.max(1,a-1),Math.min(dm.length,b+1)]);
     html+=rg.length?`<h4 style="margin:0 0 6px">أضعف المقاطع عندك</h4><p class="note" style="margin:0 0 8px">تفتح بالاستوديو بتكرار، وسرعة تبدأ 60% وتزيد لما تعزفها نظيفة.</p><div class="row" style="margin:0">${rg.map(([a,b])=>`<button class="pri" data-wk="${a}-${b}">تمرّن على المازورات ${a} إلى ${b}</button>`).join('')}</div>`:'<h4 style="margin:0">ما فيه مقطع ضعيف واضح. جرّب سرعة أعلى.</h4>'}
   const H=store.get('coachHist',{}),key=c.ref.id,arr=(H[key]||[]);if(!c.saved){arr.push({d:Date.now(),acc:c.acc,sd:c.timingSd??null});H[key]=arr.slice(-20);store.set('coachHist',H);c.saved=1}
   if(arr.length>1){const prev=arr[arr.length-2],dlt=c.acc-prev.acc;html+=`<h4 style="margin:${dm?'16px':'0'} 0 6px">تطورك في هالمعزوفة</h4><p style="margin:0">${dlt>0?`الدقة زادت ${dlt}% عن آخر مرة`:dlt<0?`الدقة نزلت ${-dlt}% عن آخر مرة، عادي يصير، ركّز على المقاطع الضعيفة`:'نفس دقة آخر مرة'}</p><div class="row ltr" style="margin:8px 0 0;justify-content:flex-end;gap:4px">${arr.slice(-10).map(x=>`<span class="tag" title="${new Date(x.d).toLocaleDateString('ar')}">${x.acc}%</span>`).join('')}</div>`}
   {/* deeper read of the take: dynamics, chord/hand sync, steadiness -> a short ordered plan */
    const P=c.P||[],ok=c.pnotes.filter(n=>n.st==='ok'||n.st==='late');const vs=ok.map(n=>n.v).filter(v=>v!=null);
    const spreads=P.filter(g=>g.n.length>=2).map(g=>(Math.max(...g.n.map(n=>n.t))-Math.min(...g.n.map(n=>n.t)))*1000);const spread=spreads.length>=4?Math.round(spreads.reduce((a,b)=>a+b,0)/spreads.length):null;
    let melBal=null;{const gs=P.filter(g=>g.n.length>=2&&g.n.every(n=>n.v!=null));if(gs.length>=6){melBal=gs.reduce((a,g)=>{const top=g.n.reduce((x,y)=>y.m>x.m?y:x);const rest=g.n.filter(n=>n!==top);return a+(top.v-rest.reduce((s,n)=>s+n.v,0)/rest.length)},0)/gs.length}}
    const vsd=vs.length>=8?sd(vs):null;const plan=[];
    if(c.acc<70&&dk&&LIBX.byId[dk]&&LIBX.byId[dk].lib===1)plan.push(['الدقة أقل من 70%. انزل نسخة أسهل وارجع لها بعد يومين.',`<button data-easy="${esc(dk)}">افتح النسخة السهلة</button>`]);
    if(c.timingSd!=null&&c.timingSd>70)plan.push([`الإيقاع يتذبذب (${c.timingSd}ms). العب مع المترونوم على سرعة أبطأ، وجرّب اختبار ثبات الإيقاع.`,'<a class="btn" href="#steady">اختبار الإيقاع</a>']);
    if(c.tempo&&c.tempo<.85)plan.push([`عزفك أسرع من الأصل بـ ${Math.round((1-c.tempo)*100)}%. السرعة تجي بعد الدقة: نزّلها وخلها نظيفة.`,'']);
    if(spread!=null&&spread>45)plan.push([`النوتات اللي المفروض تنضرب مع بعض فيها فرق ${spread}ms بالمتوسط. تمرّن على الكوردات ضربة وحدة، وكل يد لحالها قبل.`,dk?`<button data-hand1="${esc(dk)}">تمرّن باليمين بس</button>`:'']);
    if(vsd!=null&&vsd>.17)plan.push(['قوة ضغطك متذبذبة كثير بين نوتة ونوتة. العب السلّم أو المقطع بصوت متوسط ثابت وركز إن كل النوتات بنفس القوة.','']);
    if(melBal!=null&&melBal<.03)plan.push(['اللحن ما يطلع فوق المرافقة. خلّ الإصبع اللي عليه اللحن أثقل شوي، والباقي أخف.','']);
    if(!plan.length)plan.push(['عزف نظيف. ارفع السرعة 10% أو انتقل للنسخة الأصعب.',dk&&LIBX.byId[dk]&&LIBX.byId[dk].lib===1?`<button data-full="${esc(dk)}">افتح الأصلية</button>`:'']);
    html+=`<h4 style="margin:18px 0 6px">خطة التمرين الجاية</h4><ol class="plist">${plan.map(([t,a],i)=>`<li><span class="pst">${i+1}</span><div>${esc(t).replace(/&lt;/g,'<')}</div><div class="pact">${a}</div></li>`).join('')}</ol>
      <p class="note" style="margin-top:8px">${[vsd!=null?`تذبذب القوة ${Math.round(vsd*100)}%`:'',spread!=null?`فرق الضربات المتزامنة ${spread}ms`:'',melBal!=null?`اللحن أقوى من المرافقة بـ ${Math.round(melBal*100)}%`:''].filter(Boolean).join(' · ')}</p>`}
   if(html){box.innerHTML=html;$('#cmpRes').appendChild(box);box.onclick=e=>{const ez=e.target.closest('[data-easy],[data-full],[data-hand1]');if(ez){const d=ez.dataset;if(d.easy)playLib(d.easy,'easy');else if(d.full)playLib(d.full,'full');else practiceBars(d.hand1,1,Math.min(8,(dm||[0,0]).length),'اليمين');return}const b=e.target.closest('[data-wk]');if(!b)return;const[a,z]=b.dataset.wk.split('-').map(Number);practiceBars(dk,a,z,c.handNote)}}}
  const cv=$('#cmpBar'),r=cv.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;const x=cv.getContext('2d'),[a,b]=c.refSpan,L=Math.max(.1,b-a);x.fillStyle='#202026';x.fillRect(0,0,cv.width,cv.height);
  const COL={ok:'#18a77c',part:'#e0a030',bad:'#e25c50',miss:'#6b6a70'};c.segs.forEach(s=>{x.fillStyle=COL[s.st];x.fillRect((s.rt-a)/L*cv.width,0,Math.max(2*d,cv.width/c.segs.length*.8),cv.height)});
  cv.onclick=e=>{const rr2=cv.getBoundingClientRect(),t=a+(e.clientX-rr2.left)/rr2.width*L;eng();c.ref.notes.filter(n=>n.t>=t-.05&&n.t<t+4).forEach(n=>tone(n.m,n.t-t+.05,Math.min(n.d,1.5),n.v));CR.x0=Math.max(0,t-1);drawCmpRoll()};
  CR.x0=Math.max(0,a-.5);CR.pps=90;CR.play=null;drawCmpRoll()}
/* comparison piano roll */
const CR={x0:0,pps:90,play:null,t:null};
function drawCmpRoll(){const c=CO.cmp,cv=$('#cmpRoll');if(!c||!cv)return;const r=cv.getBoundingClientRect(),d=devicePixelRatio||1;cv.width=r.width*d;cv.height=r.height*d;const x=cv.getContext('2d'),W=cv.width,H=cv.height,KW=44*d;
  const all=[...c.rnotes.map(n=>n.m),...c.pnotes.map(n=>n.m)];const hi=Math.max(...all)+2,lo=Math.min(...all)-2,rows=hi-lo+1,rh=H/rows;
  x.fillStyle='#101014';x.fillRect(0,0,W,H);for(let m=lo;m<=hi;m++){const y=(hi-m)*rh;x.fillStyle=isBlack(m)?'#0c0c10':'#15151b';x.fillRect(KW,y,W-KW,rh);if(m%12===0){x.fillStyle='rgba(255,255,255,.08)';x.fillRect(KW,y+rh-1,W-KW,1)}}
  const tx=t=>KW+(t-CR.x0)*CR.pps*d;const step=CR.pps>60?1:CR.pps>20?5:10;x.fillStyle='#6b6a70';x.font=`${10*d}px sans-serif`;for(let t=Math.ceil(CR.x0/step)*step;tx(t)<W;t+=step){const X=tx(t);x.fillRect(X,0,1,H);x.fillText(fmtMs(t).replace(/\.\d+$/,''),X+3*d,11*d)}
  c.rnotes.forEach(n=>{const X=tx(n.t),w=Math.max(3*d,n.d*CR.pps*d),y=(hi-n.m)*rh;if(X>W||X+w<KW)return;x.setLineDash(n.st==='miss'?[4*d,3*d]:[]);x.strokeStyle=n.st==='miss'?'#c9c8c2':'#7d7c84';x.lineWidth=1.5*d;x.strokeRect(X+.5,y+1,w,rh-2);x.fillStyle=n.st==='miss'?'rgba(200,200,200,.12)':'rgba(255,255,255,.06)';x.fillRect(X,y+1,w,rh-2)});x.setLineDash([]);
  const COL={ok:'#18a77c',late:'#e0a030',wrong:'#e25c50',extra:'#e25c50'};c.pnotes.forEach(n=>{const X=tx(n.wt),w=Math.max(3*d,n.wd*CR.pps*d),y=(hi-n.m)*rh;if(X>W||X+w<KW)return;x.fillStyle=COL[n.st];x.globalAlpha=.88;x.fillRect(X,y+rh*.18,w,rh*.64);x.globalAlpha=1;if(w>26*d&&rh>11*d){x.fillStyle='#fff';x.font=`600 ${Math.min(10*d,rh*.6)}px sans-serif`;x.fillText(nn(n.m),X+3*d,y+rh*.68)}});
  for(let m=lo;m<=hi;m++){const y=(hi-m)*rh;x.fillStyle=isBlack(m)?'#1b1b20':'#ecebe4';x.fillRect(0,y,KW,rh-.5);if(m%12===0){x.fillStyle='#555';x.font=`600 ${Math.min(9*d,rh*.8)}px sans-serif`;x.fillText(nn(m),3*d,y+rh*.75)}}
  if(CR.t!=null){const X=tx(CR.t);x.fillStyle='#fff';x.fillRect(X,0,1.5*d,H)}}
let crDrag=null;document.addEventListener('pointerdown',e=>{const cv=e.target.closest&&e.target.closest('#cmpRoll');if(!cv)return;crDrag={x:e.clientX,x0:CR.x0,moved:false};cv.setPointerCapture(e.pointerId)});
document.addEventListener('pointermove',e=>{if(!crDrag)return;const dx=e.clientX-crDrag.x;if(Math.abs(dx)>4)crDrag.moved=true;CR.x0=Math.max(0,crDrag.x0-dx/CR.pps);drawCmpRoll()});
document.addEventListener('pointerup',e=>{if(!crDrag)return;const was=crDrag;crDrag=null;if(was.moved||!CO.cmp)return;const cv=$('#cmpRoll'),r=cv.getBoundingClientRect(),c=CO.cmp,d=devicePixelRatio||1;const t=CR.x0+(e.clientX-r.left-44)/CR.pps;
  const all=[...c.rnotes.map(n=>n.m),...c.pnotes.map(n=>n.m)],hi=Math.max(...all)+2,lo=Math.min(...all)-2,m=hi-Math.floor((e.clientY-r.top)/r.height*(hi-lo+1));const n=c.pnotes.find(n=>n.m===m&&t>=n.wt&&t<=n.wt+n.wd)||c.rnotes.find(n=>n.m===m&&t>=n.t&&t<=n.t+n.d);if(n){eng();tone(n.m,0,.6,n.v||.7)}});
function crStop(){if(CR.play){CR.play.tims.forEach(clearTimeout);cancelAnimationFrame(CR.play.raf);CR.play=null;CR.t=null;drawCmpRoll()}}
function crPlay(which){crStop();const c=CO.cmp;if(!c)return;eng();const from=CR.x0,tims=[],t0=performance.now();const sched=(list,tf,vol)=>list.forEach(n=>{const t=tf(n);if(t<from)return;tims.push(setTimeout(()=>tone(n.m,0,Math.min(2,n.wd??n.d),(n.v||.7)*vol),(t-from)*1000))});
  if(which!=='me')sched(c.rnotes,n=>n.t,which==='both'?.6:1);if(which!=='ref')sched(c.pnotes,n=>n.wt,1);const end=Math.max(...c.rnotes.map(n=>n.t+n.d),...c.pnotes.map(n=>n.wt+n.wd));
  CR.play={tims,raf:0};const tick=()=>{if(!CR.play)return;CR.t=from+(performance.now()-t0)/1000;const cv=$('#cmpRoll');if(cv){const vis=(cv.width/(devicePixelRatio||1)-44)/CR.pps;if(CR.t>CR.x0+vis*.85)CR.x0=CR.t-vis*.15}drawCmpRoll();if(CR.t>end+.5){crStop();return}CR.play.raf=requestAnimationFrame(tick)};tick()}
function midi2(tracks){const vlq=n=>{const s=[n&127];while(n>>=7)s.unshift((n&127)|128);return s};const tk=ms=>Math.round(ms*480/500);const out=[0x4d,0x54,0x68,0x64,0,0,0,6,0,1,0,tracks.length,1,0xe0];
  tracks.forEach(({name,notes,ch})=>{const ev=[];notes.forEach(n=>{ev.push([tk(n.t*1000),[0x90|ch,n.m,Math.max(1,Math.round((n.v||.7)*127))]],[tk((n.t+n.d)*1000),[0x80|ch,n.m,0]])});ev.sort((a,b)=>a[0]-b[0]||(a[1][0]&0xf0)-(b[1][0]&0xf0));
    const nm=[...new TextEncoder().encode(name)];const b=[0,0xff,0x03,...vlq(nm.length),...nm];if(!out.includes(0x51)){}b.push(0,0xff,0x51,3,0x07,0xa1,0x20);let last=0;ev.forEach(([t,e])=>{b.push(...vlq(t-last),...e);last=t});b.push(0,0xff,0x2f,0);out.push(0x4d,0x54,0x72,0x6b,(b.length>>>24)&255,(b.length>>16)&255,(b.length>>8)&255,b.length&255,...b)});return new Uint8Array(out)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cr]');if(!b||!CO.cmp)return;const k=b.dataset.cr,c=CO.cmp;
  if(k==='ref'||k==='me'||k==='both')crPlay(k);else if(k==='stop')crStop();else if(k==='zin'){CR.pps=Math.min(400,CR.pps*1.4);drawCmpRoll()}else if(k==='zout'){CR.pps=Math.max(8,CR.pps/1.4);drawCmpRoll()}
  else if(k==='mid')saveFile(`${c.ref.name} - مقارنة.mid`,midi2([{name:'الأصلية',notes:c.rnotes,ch:0},{name:'عزفي',notes:c.pnotes.map(n=>({...n,t:n.wt,d:n.wd})),ch:1}]),'audio/midi');
  else if(k==='edit'){rlLoad(CO.perf.notes.map(n=>({...n})),CO.name||'عزفي');location.hash='#edit';setTimeout(()=>$('[data-etab="roll"]').click(),60)}});
addEventListener('resize',()=>{if(CO.cmp&&$('#coach.show'))drawCmpRoll()});
function cmpSummary(){const c=CO.cmp;if(!c)return '';return `\nمقارنة مع الأصل "${c.ref.name}" (تطابق ${Math.round(c.score*100)}%): الدقة ${c.acc}%، غلط ${c.wrong.length}، فاتته ${c.missing.length}، زيادة ${c.extra.length}، نسبة السرعة للأصل ${c.tempo?c.tempo.toFixed(2):'؟'} (أكبر من 1 = أبطأ)، تذبذب التوقيت ${c.timingSd??'؟'}ms.
أمثلة الأغلاط (الوقت بالثواني: ضغط بدل المفروض، الفرق بأنصاف التون): ${c.wrong.slice(0,25).map(w=>`${w.t.toFixed(1)}:${nn(w.m)}→${w.want!=null?nn(w.want):'زيادة'}(${w.d??''})`).join(' ')}
نوتات فاتته (وقت الأصل): ${c.missing.slice(0,20).map(m=>`${m.rt.toFixed(1)}:${nn(m.m)}`).join(' ')}
أماكن تأخر/استعجال واضح (ms): ${(c.drag||[]).slice(0,10).map(d=>`${d.t.toFixed(1)}:${d.ms}`).join(' ')}`}
$('#cmpGo').onclick=()=>runCompare();
$('#cmpUp').onclick=()=>$('#cmpFile').click();
$('#cmpFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const ns=parseMidi(await f.arrayBuffer());const a=Math.min(...ns.map(n=>n.t));CO.refFile={name:f.name.replace(/\.midi?$/i,''),notes:ns.map(n=>({...n,t:n.t-a}))};const refs=await coachRefs(CO.recId);fillCmpRefs(refs);$('#cmpRef').value='file';runCompare()}catch(err){toast('ما قدرنا نقرا الملف')}};

async function practiceBars(id,a,b,handNote){location.hash='#studio';await new Promise(r=>setTimeout(r,80));await loadDemo(id);
  const hand=/اليمين/.test(handNote||'')?'R':/اليسار/.test(handNote||'')?'L':'both';const hb=document.querySelector(`#songBar [data-hand="${hand}"]`);if(hb)hb.click();
  $('#sgM1').value=a;$('#sgM2').value=b;if(!$('#sgClimb').classList.contains('sel'))$('#sgClimb').click();$('#sgMGo').click()}

function touchHTML(c){const out=[];const d=c.dyn,p=c.ped;
  if(d){const lvl=Math.abs(d.bias)<.06?'مستوى قوتك العام قريب من الأصل.':d.bias>0?`تعزف أقوى من الأصل بشكل عام (تقريبًا ${Math.round(d.bias*127)} درجة من 127). خفّف وزن اليد.`:`تعزف أخف من الأصل بشكل عام (تقريبًا ${Math.round(-d.bias*127)} درجة من 127). أعط النوتات وزن أكثر.`;
    const cr=d.corr==null?'':d.corr>.6?'وتتبع ارتفاع ونزول الصوت مثل الأصل، ممتاز.':d.corr>.3?'تتبع التدرج في القوة شوي، بس الفروق عندك أصغر من الأصل: كبّر الفرق بين الهادي والقوي.':'القوة عندك شبه ثابتة والأصل يتغير: اسمع وين يعلى ووين يهدى وقلّده.';
    out.push(`<h4 style="margin:16px 0 6px">قوة الضغط</h4><p style="margin:0">${lvl} ${cr}</p>`+(d.loud.length?`<p class="note" style="margin:6px 0 0">أقوى من اللازم في المازورات: ${d.loud.map(x=>x.bar).join('، ')}</p>`:'')+(d.soft.length?`<p class="note" style="margin:4px 0 0">أخف من اللازم في المازورات: ${d.soft.map(x=>x.bar).join('، ')}</p>`:''))}
  if(p){out.push(`<h4 style="margin:16px 0 6px">الدواسة</h4><p style="margin:0">`+(p.none?`الأصل يغيّر الدواسة ${p.want} مرة هنا، وأنت ما دست الدواسة أبدًا. شغّل "الدواسة: أنا" في الاستوديو وتابع اللمبة.`:`غيّرت الدواسة صح ${p.hit} من ${p.want} مرة`+(p.late?`، متأخر ${p.late} مرة`:'')+(p.early?`، بدري ${p.early} مرة`:'')+'.'+(p.bars.length?` فاتتك التغييرات في المازورات: ${p.bars.join('، ')}.`:''))+'</p>'+(p.late>p.early&&p.late>1?'<p class="note" style="margin:4px 0 0">نصيحة: الدواسة الصح تتغير بعد ما تضغط الكورد الجديد مباشرة: ارفع وانزل بسرعة مع نزول الأصابع.</p>':''))}
  return out.join('')}
window.__coach={compare,compareTouch,libRefFor,touchHTML};

/* a piece that isn't in the library or in your songs: look it up on MuseScore, and when its file arrives (the desktop app brings new
   scores in from Downloads by itself, or you add it to «أغانيي») your take is compared with it straight away */
function coachLookHTML(q,n){return `<div class="panel" style="margin-top:10px"><p style="margin:0 0 8px">${n?'مو بينها؟':'مو موجودة عندك؟'} دوّرها في MuseScore ونزّل ملفها (MusicXML أو MIDI). أول ما يوصل الملف أقارن عزفك فيه لحالي.</p>
  <button class="pri" data-mslook="${esc(q)}">دوّر «${esc(q||'اسمها')}» في MuseScore ↗</button>${window.pianoApp?'':'<p class="note" style="margin:8px 0 0">في المتصفح: بعد ما تنزّله، حطه في «أغانيي» وأنا أكمل المقارنة.</p>'}</div>`}
function coachWishKeys(){const s=new Set();try{WISH.forEach(w=>{try{wishVers(w).forEach(v=>s.add(v.k))}catch(e){}})}catch(e){}return s}
function coachLookup(q){CO.waitFor={q,keys:coachWishKeys(),rec:CO.recId,perf:CO.perf,t0:Date.now()};try{window.open('https://musescore.com/sheetmusic?text='+encodeURIComponent(q),'_blank','noopener')}catch(e){}
  try{window.pianoApp&&pianoApp.scoresWatch&&pianoApp.scoresWatch(true)}catch(e){}}
async function coachWaitTick(){const W=CO.waitFor;if(!W||W.busy||!W.perf)return;if(Date.now()-W.t0>40*60e3){CO.waitFor=null;try{window.pianoApp&&pianoApp.scoresWatch&&pianoApp.scoresWatch(false)}catch(e){}return}
  const now=coachWishKeys(),fresh=[...now].filter(k=>!W.keys.has(k));if(!fresh.length)return;W.busy=1;
  try{const refs=(await coachRefs(W.rec)).filter(r=>fresh.some(k=>r.id==='wish:'+k));let best=null;
    for(const r of refs){const sc=1-alignSeq(groupsOf(W.perf.notes).slice(0,400),groupsOf(r.notes).slice(0,1600),true).norm;if(!best||sc>best.sc)best={r,sc}}
    if(best&&best.sc>=.25){CO.waitFor=null;try{window.pianoApp&&pianoApp.scoresWatch&&pianoApp.scoresWatch(false)}catch(e){}CO.perf=W.perf;CO.recId=W.rec;if(location.hash!=='#coach')location.hash='#coach';
      $('#cmpBox').hidden=false;toast(`وصلت «${best.r.name}». أقارن عزفك فيها…`);await doCompare(best.r,best.sc)}else W.keys=now}
  catch(e){console.warn('coach wait',e)}finally{if(CO.waitFor)CO.waitFor.busy=0}}
setInterval(()=>{coachWaitTick()},2500);
window.__coachLook={coachLookup,coachWaitTick,coachLookHTML,get CO(){return CO}};
