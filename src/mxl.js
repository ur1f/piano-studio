/* ---------- MusicXML reader v2: play the score the way MuseScore plays it ----------
   Before this the reader went through the bars once, top to bottom, with one tempo and every note at the same loudness.
   Now: repeats, 1st/2nd endings, D.C. / D.S. / To Coda / Fine are followed; every tempo change counts; written dynamics
   (pp…ff, crescendo/diminuendo, accents, sfz) set the loudness; the written pedal is used; staccato is short and tenuto full;
   tremolos repeat; grace notes come just before their note; rolled chords roll; fermatas hold. Two voices that share one
   notehead (the same key at the same moment) are played once, so nothing is struck twice and practice mode never asks for a
   key twice. Everything is returned in seconds (from 1 s, like before) plus a quarter-note map for the expression model. */
const MXL_DYN={pppp:.2,ppp:.26,pp:.33,p:.42,mp:.5,mf:.58,f:.68,ff:.78,fff:.86,ffff:.92};
/* names MuseScore and friends leave in an untitled score: never show these as the song name */
const MXL_PLACEHOLDER=/^\s*(untitled( score)?|title|score|partitura( sin t[ií]tulo)?|sans titre|ohne titel|senza titolo|titolo|sem t[ií]tulo|composition|new score)\s*$/i;
function mxlTitle(doc){const pick=s=>{const x=(s||'').trim();return x&&!MXL_PLACEHOLDER.test(x)?x:''};
  let t=pick(doc.querySelector('work>work-title')?.textContent)||pick(doc.querySelector('movement-title')?.textContent);if(t)return t;
  const cr=[...doc.querySelectorAll('credit')];const typed=cr.find(c=>/title/i.test(c.querySelector('credit-type')?.textContent||''));if(typed)t=pick(typed.querySelector('credit-words')?.textContent);if(t)return t;
  /* the biggest words on the first page are the title */
  let best='',size=0;for(const c of cr){for(const w of c.querySelectorAll('credit-words')){const s=parseFloat(w.getAttribute('font-size')||'0'),x=pick(w.textContent);if(x&&x.length<80&&s>size){size=s;best=x}}}
  if(best)return best;const first=cr.map(c=>pick(c.querySelector('credit-words')?.textContent)).find(x=>x&&x.length<80);return first||''}
/* a written chord symbol (<harmony>) as a name: root, kind, and the bass after a slash (G/B) */
function mxlChordName(el){const st=el.querySelector('root>root-step');if(!st)return null;const al=+(el.querySelector('root>root-alter')?.textContent||0);
  const acc=a=>a>0?'#'.repeat(a):a<0?'b'.repeat(-a):'';const kd=el.querySelector('kind');const kind=(kd?.textContent||'major').trim();
  const K={'major':'','minor':'m','augmented':'aug','diminished':'dim','dominant':'7','major-seventh':'maj7','minor-seventh':'m7','diminished-seventh':'dim7','augmented-seventh':'aug7',
    'half-diminished':'m7b5','major-minor':'m(maj7)','major-sixth':'6','minor-sixth':'m6','dominant-ninth':'9','major-ninth':'maj9','minor-ninth':'m9','dominant-11th':'11','minor-11th':'m11',
    'dominant-13th':'13','suspended-second':'sus2','suspended-fourth':'sus4','power':'5','none':''};
  let sfx=K[kind]??'';const tx=kd?.getAttribute('text');if(tx!=null&&tx!==''){sfx=tx.replace(/^M(?=\d)/,'maj').replace(/^Maj/,'maj').replace(/^min/,'m').replace(/^-/,'m')}
  const bs=el.querySelector('bass>bass-step');const ba=bs?'/'+bs.textContent.trim()+acc(+(el.querySelector('bass>bass-alter')?.textContent||0)):'';
  return st.textContent.trim()+acc(al)+sfx+ba}
function parseMusicXML(txt){
  const doc=new DOMParser().parseFromString(txt,'application/xml');if(doc.querySelector('parsererror'))throw new Error('الملف مو MusicXML صحيح');
  let parts=[...doc.querySelectorAll('part')];if(!parts.length)throw new Error('ما فيه أجزاء');
  const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11},txtOf=(el,s)=>el.querySelector(s)?.textContent;
  /* which parts are the piano: grand-staff parts if there are any, otherwise everything except a sung line; two at most */
  const pname=new Map([...doc.querySelectorAll('score-part')].map(sp=>[sp.getAttribute('id'),sp.querySelector('part-name')?.textContent||'']));
  const nStaves=p=>Math.max(1,...[...p.querySelectorAll('attributes>staves')].map(x=>+x.textContent||1));
  const grand=parts.filter(p=>nStaves(p)>=2);
  if(grand.length)parts=grand;else{const nv=parts.filter(p=>!/voice|vocal|sopran|singer|vox|chant|canto|lyric/i.test(pname.get(p.getAttribute('id'))||''));if(nv.length)parts=nv}
  parts=parts.slice(0,2);const twoStaff=parts.some(p=>nStaves(p)>=2);
  const MM=[],EV=[],NT=[],HM=[];
  parts.forEach((part,pi)=>{let div=1,beats=4,btype=4;
    [...part.querySelectorAll(':scope>measure')].forEach((meas,mi)=>{
      const R=MM[mi]||(MM[mi]={num:meas.getAttribute('number')||String(mi+1),len:0,ts:null});let cur=0,maxc=0,last=0;const segE=[];
      const at=el=>{const o=el.querySelector(':scope>offset');return (cur+(o&&o.getAttribute('sound')==='yes'?(+o.textContent||0):0))/div};
      for(const el of meas.children){const tg=el.tagName;
        if(tg==='attributes'){const d=el.querySelector('divisions');if(d)div=+d.textContent||div;const tb=el.querySelector('time>beats'),tt=el.querySelector('time>beat-type');
          if(tb&&tt){beats=tb.textContent.split('+').reduce((a,b)=>a+(+b||0),0)||beats;btype=+tt.textContent||btype}}
        else if(tg==='backup'){segE.push(cur);cur-=+(txtOf(el,'duration')||0)}
        else if(tg==='forward'){cur+=+(txtOf(el,'duration')||0);maxc=Math.max(maxc,cur)}
        else if(tg==='barline'){const rp=el.querySelector('repeat'),en=el.querySelector('ending');if(pi!==0)continue;
          if(rp){if(rp.getAttribute('direction')==='forward')R.repF=1;else{R.repB=1;R.times=Math.max(2,+(rp.getAttribute('times')||2)||2)}}
          if(en){if(en.getAttribute('type')==='start')R.endS=(en.getAttribute('number')||'1').split(/[^0-9]+/).map(Number).filter(x=>x>0);else R.endE=1}}
        else if(tg==='harmony'){const nm=mxlChordName(el);if(nm&&!HM.some(h=>h.mi===mi&&Math.abs(h.q-at(el))<1e-3))HM.push({mi,q:at(el),name:nm})}
        else if(tg==='direction'||tg==='sound'){const q=at(el),snds=tg==='sound'?[el]:[...el.querySelectorAll('sound')];
          const mt0=tg==='direction'&&el.querySelector('metronome'),pm0=mt0&&parseFloat(txtOf(mt0,'per-minute')),mm0=pm0>0?pm0*({whole:4,half:2,quarter:1,eighth:.5,'16th':.25}[(txtOf(mt0,'beat-unit')||'quarter').trim()]||1)*(mt0.querySelector('beat-unit-dot')?1.5:1):0,dt0=!!(mt0&&mt0.querySelector('beat-unit-dot')),pmr=pm0||0;
          for(const s of snds){const tp=parseFloat(s.getAttribute('tempo'));if(tp>0)EV.push({mi,q,k:'tempo',v:tp,mm:mm0,dot:dt0,pm:pmr});
            if(s.getAttribute('segno'))R.segno=1;if(s.getAttribute('coda'))R.coda=1;if(s.getAttribute('dacapo')==='yes')R.dc=1;if(s.getAttribute('dalsegno'))R.ds=1;if(s.getAttribute('tocoda'))R.toc=1;if(s.getAttribute('fine'))R.fine=1;
            const dp=s.getAttribute('damper-pedal');if(dp&&!el.querySelector('direction-type>pedal'))EV.push({mi,q,k:'ped',v:dp==='no'?'stop':'start'})}
          if(tg!=='direction')continue;
          if(!snds.some(s=>parseFloat(s.getAttribute('tempo'))>0)){const mt=el.querySelector('metronome');const pm=mt&&parseFloat(txtOf(mt,'per-minute'));
            if(pm>0){const u={whole:4,half:2,quarter:1,eighth:.5,'16th':.25}[(txtOf(mt,'beat-unit')||'quarter').trim()]||1;EV.push({mi,q,k:'tempo',v:pm*u*(mt.querySelector('beat-unit-dot')?1.5:1)})}}
          for(const dy of el.querySelectorAll('direction-type>dynamics>*')){const k=dy.tagName==='other-dynamics'?(dy.textContent||'').trim():dy.tagName;
            if(MXL_DYN[k]!=null)EV.push({mi,q,k:'dyn',v:MXL_DYN[k]});else if(/^(sfz|sf|sffz|fz|rfz|rf|sfp|sfpp|fp|fz)$/.test(k)){EV.push({mi,q,k:'acc',v:.14});if(/p+$/.test(k))EV.push({mi,q:q+.001,k:'dyn',v:k.endsWith('pp')?MXL_DYN.pp:MXL_DYN.p})}}
          const wd=el.querySelector('direction-type>wedge');if(wd)EV.push({mi,q,k:'wedge',v:wd.getAttribute('type')});
          for(const w of el.querySelectorAll('direction-type>words')){const x=(w.textContent||'').trim();
            if(/^cresc/i.test(x))EV.push({mi,q,k:'wedge',v:'crescendo',soft:1});else if(/^(dim|decresc)/i.test(x))EV.push({mi,q,k:'wedge',v:'diminuendo',soft:1});
            if(/\bD\.\s?C\.|da capo/i.test(x))R.dcw=1;if(/\bD\.\s?S\.|dal segno/i.test(x))R.dsw=1;if(/to coda/i.test(x))R.tocw=1;if(/^fine$/i.test(x))R.finew=1}
          if(el.querySelector('direction-type>segno'))R.segno=1;if(el.querySelector('direction-type>coda'))R.codaSign=1;
          const pd=el.querySelector('direction-type>pedal');if(pd){const ty=pd.getAttribute('type');EV.push({mi,q,k:'ped',v:ty==='resume'?'start':ty==='discontinue'?'stop':ty})}}
        else if(tg==='note'){const grace=el.querySelector(':scope>grace'),cue=el.querySelector(':scope>cue'),dur=+(txtOf(el,':scope>duration')||0),isCh=!!el.querySelector(':scope>chord');
          const st=isCh?last:cur;if(!isCh&&!grace){last=cur;cur+=dur;maxc=Math.max(maxc,cur)}
          const no=el.querySelector(':scope>notations'),ferm=!!(no&&no.querySelector('fermata'));const pt=el.querySelector(':scope>pitch');
          if(!pt||cue){if(ferm&&!isCh&&!grace)NT.push({mi,q:st/div,dq:dur/div,rest:1,ferm:1});continue}
          const m=12*(+txtOf(pt,'octave')+1)+STEP[(txtOf(pt,'step')||'C').trim()]+Math.round(+(txtOf(pt,'alter')||0));
          const staff=+(txtOf(el,':scope>staff')||1),voice=txtOf(el,':scope>voice')||'1',h=parts.length>1&&!twoStaff?(pi?'L':'R'):(staff>=2?'L':'R');
          const ar=no&&no.querySelector('articulations'),orn=no&&no.querySelector('ornaments'),tr=orn&&orn.querySelector('tremolo'),arp=no&&no.querySelector('arpeggiate'),fg=+(txtOf(el,'fingering')||0)||undefined;
          NT.push({mi,pi,q:(grace?cur:st)/div,dq:dur/div,m,h,staff,voice,ties:[...el.querySelectorAll(':scope>tie')].map(t=>t.getAttribute('type')),
            stac:ar?(ar.querySelector('staccatissimo')?.3:ar.querySelector('spiccato')?.35:ar.querySelector('staccato')?.45:0):0,ten:!!(ar&&ar.querySelector('tenuto')),
            acc:ar?(ar.querySelector('strong-accent')?.14:ar.querySelector('accent')?.09:0):0,ferm,grace:grace?{slash:grace.getAttribute('slash')==='yes'}:null,
            trem:tr?{type:tr.getAttribute('type')||'single',n:Math.max(1,Math.min(4,+(tr.textContent||3)||3))}:null,arp:arp?(arp.getAttribute('direction')==='down'?-1:1):0,arpN:arp?(arp.getAttribute('number')||'')+'|'+(parts.length>1&&!twoStaff?pi:''):'',f:fg&&fg<=5?fg:undefined})}}
      /* a voice that runs a little past the bar line while another voice fills the bar exactly (sloppy files, often converted from
         MIDI): the bar keeps its written length and the extra note spills over, instead of the whole bar stretching and the beat stumbling */
      segE.push(cur);{const nom=beats*4/btype*div;if(maxc>nom+.5&&maxc<=nom*1.15&&segE.some(e=>Math.abs(e-nom)<=.5))maxc=nom}
      R.len=Math.max(R.len,maxc/div);if(pi===0&&!R.ts){R.ts=beats+'/'+btype;R.tsQ=beats*4/btype}})});
  if(!NT.some(n=>!n.rest))throw new Error('ما لقيت نوتات');
  const nM=MM.length;MM.forEach(R=>{if(!(R.len>0))R.len=R.tsQ||4});
  /* tremolos become the notes they stand for */
  {const out=[],used=new Set();const val=n=>.5/2**(n-1);
    NT.forEach((n,i)=>{if(used.has(i))return;const T=n.trem;if(!T||n.grace||n.rest){out.push(n);return}
      if(T.type==='single'){const v=val(T.n),c=Math.max(1,Math.round(n.dq/v));for(let k=0;k<c;k++)out.push({...n,q:n.q+k*v,dq:n.dq/c,ties:k===0?n.ties.filter(t=>t==='stop'):k===c-1?n.ties.filter(t=>t==='start'):[],trem:null});return}
      if(T.type==='start'){const A=NT.map((x,j)=>j).filter(j=>!used.has(j)&&NT[j].mi===n.mi&&NT[j].voice===n.voice&&NT[j].staff===n.staff&&Math.abs(NT[j].q-n.q)<1e-6&&NT[j].trem&&NT[j].trem.type==='start');
        const q2=n.q+n.dq,B=NT.map((x,j)=>j).filter(j=>!used.has(j)&&NT[j].mi===n.mi&&NT[j].voice===n.voice&&NT[j].staff===n.staff&&Math.abs(NT[j].q-q2)<1e-6&&NT[j].trem&&NT[j].trem.type==='stop');
        if(!B.length){out.push({...n,trem:null});return}A.forEach(j=>used.add(j));B.forEach(j=>used.add(j));const tot=n.dq+NT[B[0]].dq,v=val(T.n),c=Math.max(2,Math.round(tot/v));
        for(let k=0;k<c;k++)for(const j of (k%2?B:A))out.push({...NT[j],q:n.q+k*tot/c,dq:tot/c,ties:[],trem:null});return}
      out.push({...n,trem:null})});NT.length=0;NT.push(...out)}
  /* the order the bars are played in */
  const segnoI=MM.findIndex(R=>R.segno),tocI=MM.findIndex(R=>R.toc||R.tocw);let codaT=MM.findIndex(R=>R.coda);
  if(codaT<0)for(let i=nM-1;i>Math.max(0,tocI);i--)if(MM[i].codaSign){codaT=i;break}
  const repStart=i0=>{for(let j=i0;j>=0;j--){if(MM[j].repF)return j;if(j<i0&&MM[j].repB)return j+1}return 0};
  /* an ending bracket runs to its own end mark, or to the repeat barline it closes with, or up to the next bracket */
  const blockEnd=i0=>{let j=i0;while(j<nM-1&&!MM[j].endE&&!MM[j].repB&&!(MM[j+1]&&MM[j+1].endS))j++;return j};
  const order=[];{let i=0,pass=1,jumped=false,guard=0;const done=new Map();
    while(i<nM&&guard++<nM*8){const R=MM[i];
      if(R.endS){const e=blockEnd(i),nx=MM[e+1],lastOfGroup=!(nx&&nx.endS);const take=jumped?lastOfGroup:R.endS.includes(pass);if(!take){i=e+1;continue}}
      order.push(i);
      if(R.repB&&!jumped){const n=done.get(i)||1;if(n<R.times){done.set(i,n+1);pass=n+1;i=repStart(i);continue}done.delete(i);pass=1}
      else if(R.endE&&!jumped)pass=1;
      if(jumped&&(R.fine||R.finew))break;
      if(jumped&&(R.toc||R.tocw)&&codaT>i){i=codaT;continue}
      if(!jumped&&(R.ds||R.dsw)&&segnoI>=0){jumped=true;pass=1;i=segnoI;continue}
      if(!jumped&&(R.dc||R.dcw)&&!(R.ds||R.dsw)){jumped=true;pass=1;i=0;continue}
      i++}}
  if(!order.length)for(let i=0;i<nM;i++)order.push(i);
  /* score positions (bars in written order) carry tempo and loudness; played positions carry time */
  const Ps=[];{let p=0;MM.forEach((R,i)=>{Ps[i]=p;p+=R.len})}
  const occ=[];{let Q=0;for(const mi of order){occ.push({mi,Q});Q+=MM[mi].len}}const Qend=occ.length?occ[occ.length-1].Q+MM[order[order.length-1]].len:0;
  const evAt=k=>EV.filter(e=>e.k===k).map(e=>({...e,P:Ps[e.mi]+e.q})).sort((a,b)=>a.P-b.P);
  /* in 6/8, 9/8 or 12/8 the beat is a dotted quarter. When the other marks of a piece are dotted («♩. = 78, 80, 84… 96») and one has
     lost its dot with a number in the same range («♩ = 90»), it plays 1.5 times slower for those bars by mistake (Nuvole Bianche
     bars 76–79): it is read as dotted, like the others */
  {const T=EV.filter(e=>e.k==='tempo'&&e.pm>0),D=T.filter(e=>e.dot),U=T.filter(e=>!e.dot&&Math.abs(e.v-e.mm)<.5);
    if(D.length>=2&&U.length&&D.length>U.length&&MM.some(R=>R.ts&&/^(6|9|12)\/8$/.test(R.ts))){const lo=Math.min(...D.map(e=>e.pm)),hi=Math.max(...D.map(e=>e.pm));
      U.forEach(e=>{if(e.pm>=lo*.85&&e.pm<=hi*1.15)e.v*=1.5})}}
  const TEMPO=evAt('tempo'),DYN=evAt('dyn'),ACC=evAt('acc'),WED=evAt('wedge');
  const tempoAt=P=>{let v=TEMPO.length&&TEMPO[0].P<=1e-6?TEMPO[0].v:120;for(const e of TEMPO){if(e.P<=P+1e-6)v=e.v;else break}return Math.max(20,Math.min(400,v))};
  /* quarter → seconds over the played order, with every tempo change and the fermata holds */
  const brk=[];{let sec=0;for(const o of occ){const R=MM[o.mi],p0=Ps[o.mi];const inner=TEMPO.filter(e=>e.P>p0+1e-6&&e.P<p0+R.len-1e-6).map(e=>e.P-p0);let qa=0,bpm=tempoAt(p0);brk.push([o.Q,sec,bpm]);
      for(const qi of [...inner,R.len]){sec+=(qi-qa)*60/bpm;qa=qi;if(qi<R.len){bpm=tempoAt(p0+qi);brk.push([o.Q+qi,sec,bpm])}}}brk.push([Qend,sec,brk.length?brk[brk.length-1][2]:120])}
  const secRaw=Q=>{let lo=0,hi=brk.length-1;if(Q<=brk[0][0])return brk[0][1]+(Q-brk[0][0])*60/brk[0][2];if(Q>=brk[hi][0])return brk[hi][1]+(Q-brk[hi][0])*60/brk[hi][2];while(hi-lo>1){const m=(lo+hi)>>1;if(brk[m][0]<=Q)lo=m;else hi=m}return brk[lo][1]+(Q-brk[lo][0])*60/brk[lo][2]};
  /* every note at its played position */
  const byM=new Map();NT.forEach((n,i)=>{n._i=i;(byM.get(n.mi)||byM.set(n.mi,[]).get(n.mi)).push(n)});
  const all=[];occ.forEach((o,k)=>{for(const n of byM.get(o.mi)||[])all.push({...n,Q:o.Q+n.q,P:Ps[o.mi]+n.q,occ:k})});
  all.sort((a,b)=>a.Q-b.Q||a._i-b._i);
  /* a fermata stretches its own note (smoothly, so nothing slips across the hold): extra time spread over the held note */
  const holds=new Map();all.forEach(n=>{if(!n.ferm||n.grace||!(n.dq>0))return;const e=n.Q+n.dq,raw=secRaw(e)-secRaw(n.Q),x=n.rest?Math.max(.3,Math.min(1.2,raw*.6)):Math.max(.35,Math.min(1.6,raw*.8));
    const k=Math.round(e*1000),o=holds.get(k);holds.set(k,{s:Math.max(o?o.s:-1e9,n.Q),e,x:Math.max(o?o.x:0,x)})});
  const HQ=[...holds.values()].sort((a,b)=>a.s-b.s);
  const sec=Q=>{let s=secRaw(Q);for(const h of HQ){if(h.s>=Q)break;s+=h.x*Math.min(1,(Q-h.s)/Math.max(1e-6,h.e-h.s))}return s+1};
  /* the map the expression model uses to put its quarters back onto this score's own clock */
  const qmap=[...new Set([...brk.map(b=>b[0]),...HQ.flatMap(h=>[h.s,h.e])].map(q=>Math.round(q*1e6)/1e6))].sort((a,b)=>a-b).map(q=>[q,sec(q)]);
  /* ties, in the order things are heard */
  const open=new Map(),notes=[];
  for(const n of all){if(n.rest)continue;if(n.grace){notes.push(n);continue}const key=n.m+n.h;
    if(n.ties.includes('stop')){const L=open.get(key)||[];const j=L.findIndex(p=>Math.abs(p.Q+p.dq-n.Q)<1e-3);if(j>=0){const p=L[j];p.dq+=n.dq;p.ferm=p.ferm||n.ferm;if(!n.ties.includes('start'))L.splice(j,1);continue}}
    notes.push(n);if(n.ties.includes('start'))(open.get(key)||open.set(key,[]).get(key)).push(n)}
  /* loudness from the written dynamics: the last marking, ramped through crescendo/diminuendo */
  const baseAt=P=>{let v=null;for(const e of DYN){if(e.P<=P+1e-6)v=e.v;else break}return v};
  /* before the first marking a score plays at a plain mezzo-forte, like MuseScore does */
  const firstDyn=.6;
  const wedges=[];{let st=null;for(const w of WED){if(w.v==='crescendo'||w.v==='diminuendo'){if(st&&st.soft)wedges.push({P1:st.P,P2:w.P,dir:st.v});st=w}else if(w.v==='stop'&&st){wedges.push({P1:st.P,P2:Math.max(w.P,st.P+.5),dir:st.v});st=null}}
    if(st)wedges.push({P1:st.P,P2:st.P+4,dir:st.v})}
  wedges.forEach(w=>{if(w.P2-w.P1<.25)w.P2=w.P1+.25;const nx=DYN.find(e=>e.P>=w.P2-1e-3&&e.P<=w.P2+8);const b=baseAt(w.P1)??firstDyn;w.b=b;w.tgt=nx?nx.v:Math.max(.2,Math.min(.92,b+(w.dir==='crescendo'?.1:-.1)))});
  const levelAt=P=>{let v=baseAt(P)??firstDyn;for(let i=wedges.length-1;i>=0;i--){const w=wedges[i];if(w.P1>P+1e-6)continue;if(DYN.some(e=>e.P>w.P1+1e-3&&e.P<=P+1e-6))break;
      v=P<=w.P2?w.b+(w.tgt-w.b)*(P-w.P1)/(w.P2-w.P1):w.tgt;break}return v};
  const accAt=P=>{let a=0;for(const e of ACC){if(Math.abs(e.P-P)<1e-3)a=Math.max(a,e.v);if(e.P>P+.01)break}return a};
  const hasDyn=DYN.length>0||wedges.length>0;
  let out=notes.filter(n=>!n.grace).map(n=>{const t=sec(n.Q),fullEnd=sec(n.Q+n.dq);const frac=n.stac||(n.ten?1:.95);let d=n.stac?sec(n.Q+n.dq*frac)-t:(fullEnd-t)*frac;
    const v=Math.max(.12,Math.min(.97,(hasDyn?levelAt(n.P):.7)+(hasDyn?n.acc+accAt(n.P):0)));return {m:n.m,t,d:Math.max(.05,d),h:n.h,f:n.f,v,q:n.Q,dq:n.dq*frac,arp:n.arp,arpN:n.arpN,staff:n.staff,voice:n.voice,occ:n.occ}});
  /* the same key written twice at the same moment (two voices sharing a notehead) sounds once: the longer one stays */
  {const g=new Map();out.forEach(n=>{const k=Math.round(n.t*1000)+'|'+n.m;const o=g.get(k);if(!o||n.d>o.d)g.set(k,n)});out=[...g.values()]}
  /* grace notes just before their note */
  {const gr=new Map();notes.filter(n=>n.grace).forEach(n=>{const k=n.occ+'|'+n.staff+'|'+n.voice+'|'+n.Q.toFixed(4);(gr.get(k)||gr.set(k,[]).get(k)).push(n)});
    gr.forEach(L=>{const t0=sec(L[0].Q),spq=Math.max(.05,sec(L[0].Q+.25)-t0)/.25,g=Math.min(L.every(n=>n.grace.slash)?.06:.09,.3/L.length);
      L.forEach((n,i)=>{const back=(L.length-i)*g;out.push({m:n.m,t:t0-back,d:g*.95,h:n.h,f:n.f,v:Math.max(.12,(hasDyn?levelAt(n.P):.7)*.85),q:n.Q-back/spq,dq:g/spq,grace:1})})})}
  /* rolled chords: lowest first (or highest, if the roll goes down) */
  {const ag=new Map();out.forEach(n=>{if(!n.arp)return;const k=Math.round(n.t*1000)+'|'+n.arpN;(ag.get(k)||ag.set(k,[]).get(k)).push(n)});
    ag.forEach(L=>{if(L.length<2)return;L.sort((a,b)=>(a.m-b.m)*L[0].arp);const s=Math.min(.035,.24/(L.length-1)),spq=Math.max(.05,sec(L[0].q+.25)-L[0].t)/.25;L.forEach((n,i)=>{const o=i*s;n.t+=o;n.d=Math.max(.05,n.d-o);n.q+=o/spq})})}
  out.sort((a,b)=>a.t-b.t||a.m-b.m);out.forEach(n=>{delete n.arp;delete n.arpN;delete n.staff;delete n.voice;delete n.occ});
  if(!out.some(n=>n.h==='L'))out.forEach(n=>n.h=n.m<60?'L':'R');
  /* the written pedal: a stop and a start at the same moment is a change, made just after the new notes sound */
  const ped=[];{const evs=[];occ.forEach(o=>{for(const e of EV)if(e.k==='ped'&&e.mi===o.mi)evs.push({Q:o.Q+e.q,v:e.v})});evs.sort((a,b)=>a.Q-b.Q);
    /* «resume» starts the pedal again and «discontinue» lifts it (MuseScore writes these): they used to be skipped, so a whole song could play dry */
    const byQ=new Map();evs.forEach(e=>{const v=e.v==='resume'?'start':e.v==='discontinue'?'stop':e.v;const k=Math.round(e.Q*1000);(byQ.get(k)||byQ.set(k,new Set()).get(k)).add(v)});let down=false;
    [...byQ.entries()].sort((a,b)=>a[0]-b[0]).forEach(([k,S])=>{const Q=k/1000,t=sec(Q);
      if(S.has('change')||(S.has('stop')&&S.has('start'))||(S.has('start')&&down)){if(down)ped.push({t:t+.01,on:false,q:Q});ped.push({t:t+.09,on:true,q:Q+.01});down=true}
      else if(S.has('start')){ped.push({t:t+.02,on:true,q:Q});down=true}else if(S.has('stop')&&down){ped.push({t,on:false,q:Q});down=false}});
    if(down)ped.push({t:sec(Qend)+.3,on:false,q:Qend})}
  out.ped=ped;out.dyn=hasDyn;
  const tsCount=new Map();order.forEach(mi=>{const t=MM[mi].ts||'4/4';tsCount.set(t,(tsCount.get(t)||0)+MM[mi].len)});const ts=[...tsCount.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||'4/4';
  /* the chord symbols written in the score, at each played bar (k) and how far into it (f), so they follow any timing put on the bars */
  const chords=[];occ.forEach((o,k)=>{const L=MM[o.mi].len||1;HM.filter(h=>h.mi===o.mi).sort((a,b)=>a.q-b.q).forEach(h=>chords.push({k,f:Math.max(0,Math.min(1,h.q/L)),name:h.name}))});
  const kf=doc.querySelector('part>measure attributes>key>fifths');
  return {notes:out,chords,keyMaj:kf?((+kf.textContent||0)*7%12+12)%12:null,meas:occ.map(o=>sec(o.Q)),measQ:occ.map(o=>o.Q),measMap:order.slice(),measNum:order.map(i=>MM[i].num),qmap,ts,name:mxlTitle(doc),tempo:tempoAt(0),noTempo:!TEMPO.length,
    unrolled:order.length!==nM||order.some((x,i)=>x!==i)}}
/* quarter (on the score's played clock) → seconds, from the reader's map */
function qmapF(qmap){return q=>{let lo=0,hi=qmap.length-1;if(q<=qmap[0][0]){const [a,b]=[qmap[0],qmap[Math.min(1,hi)]];return a[1]+(q-a[0])*((b[1]-a[1])/((b[0]-a[0])||1))}
  if(q>=qmap[hi][0]){const a=qmap[hi-1]||qmap[hi],b=qmap[hi];return b[1]+(q-b[0])*((b[1]-a[1])/((b[0]-a[0])||1))}
  while(hi-lo>1){const m=(lo+hi)>>1;if(qmap[m][0]<=q)lo=m;else hi=m}const a=qmap[lo],b=qmap[hi];return a[1]+(q-a[0])*(b[1]-a[1])/((b[0]-a[0])||1)}}
