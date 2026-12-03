/* ================= TASTE: learns what you like so playback isn't random =================
   signals per piece: like, favourite, in a playlist, played to the end, replayed, skipped early.
   each piece is described by features (composer/artist, type, level, major/minor, length, skills, category);
   a profile adds up the features of what you liked minus what you skipped, then every candidate is scored
   against it, with a little exploration so you still discover new things */
const TS={st:store.get('tsStats',{})};const tsSave=()=>store.set('tsStats',TS.st);
function tsHit(k,kind){const s=TS.st[k]||(TS.st[k]={p:0,f:0,s:0,last:0});if(kind==='play'){s.p++;s.last=Date.now()}else if(kind==='full')s.f++;else if(kind==='skip')s.s++;tsSave()}
const TS_LEN=d=>!d?'':d<90?'len:short':d<240?'len:mid':'len:long';
function tsFeat(k){const f=[];if(k.startsWith('lib:')){const it=LIBX.byId[k.slice(4)];if(!it)return f;if(it.by)f.push('by:'+it.by);if(it.ty)f.push('ty:'+it.ty);if(it.lv)f.push('lv:'+Math.min(3,Math.ceil(it.lv*3/5)));
    if(it.k)f.push(/الصغير|minor|m$/i.test(it.k)?'mode:minor':'mode:major');const L=TS_LEN(it.dur);if(L)f.push(L);(it.sk||[]).forEach(s=>f.push('sk:'+s));if(it.hp!=null)f.push('human')}
  else if(k.startsWith('wish:')){const w=(window.__wish?__wish.WISH:[]).find(x=>x.id===k.slice(5));if(!w)return f;if(w.a)f.push('by:'+w.a.replace(/\s*\(.*\)\s*/,'').trim().toLowerCase());if(w.g)f.push('g:'+w.g);f.push('mine')}return f}
/* how much each piece says about your taste */
function tsWeight(k){const s=TS.st[k]||{p:0,f:0,s:0};let w=0;if(PL.like.has(k))w+=3;if(PL.fav.has(k))w+=4;if(PL.lists.some(l=>l.items.includes(k)))w+=2;
  w+=Math.min(3,s.f*1.2)+Math.min(2,Math.max(0,s.p-1)*.5)-Math.min(4,s.s*1.5);return w}
function tsProfile(){const P={},keys=new Set([...PL.like,...PL.fav,...Object.keys(TS.st),...PL.lists.flatMap(l=>l.items)]);let tot=0;
  keys.forEach(k=>{const w=tsWeight(k);if(!w)return;const fs=tsFeat(k);fs.forEach(f=>P[f]=(P[f]||0)+w/Math.sqrt(fs.length||1));tot+=Math.abs(w)});P.__n=tot;return P}
function tsScore(k,P){const fs=tsFeat(k);if(!fs.length)return {s:0,why:''};let s=0,best=null,bv=0;fs.forEach(f=>{const v=P[f]||0;s+=v;if(v>bv){bv=v;best=f}});s/=Math.sqrt(fs.length);
  const st=TS.st[k];if(st&&st.last){const h=(Date.now()-st.last)/36e5;if(h<2)s-=3;else if(h<24)s-=1}if(st&&st.s>=2&&!PL.like.has(k))s-=2;
  return {s,why:best?tsWhy(best):''}}
function tsWhy(f){const [a,b]=[f.slice(0,f.indexOf(':')),f.slice(f.indexOf(':')+1)];return a==='by'?'لأنك تحب '+b:a==='ty'?'من نوع يعجبك':a==='mode'?(b==='minor'?'لأنك تميل للحزين (صغير)':'لأنك تميل للمبهج (كبير)'):a==='len'?'بطول يناسبك':a==='lv'?'بمستوى يناسبك':a==='g'?'من نفس الذوق':f==='human'?'عزف بشري مثل اللي تحبه':'تشبه اللي يعجبك'}
/* listening suggestions are music only: technical exercises and the reading chorales stay out */
const tsMusic=it=>it.lib&&it.ty!=='e'&&it.ty!=='h'&&it.by!=='تمرين'&&!/^(أربيجيو|سلم|تسلسل|تمرين)/.test(it.t||'');
function tsPool(){const lib=LIBX.items.filter(tsMusic).map(it=>'lib:'+it.id);const mine=(window.__wish?__wish.WISH:[]).filter(w=>w.n&&w.fn).map(w=>'wish:'+w.id);return [...lib,...mine]}
/* top picks; explore adds a bit of randomness so it doesn't play the same ten pieces forever */
function tsRecommend(n=20,{exclude=[],explore=.35}={}){const P=tsProfile(),ex=new Set(exclude),cold=P.__n<3;
  const out=tsPool().filter(k=>!ex.has(k)).map(k=>{const r=tsScore(k,P);return {k,s:r.s+(cold?Math.random()*2:(Math.random()-.5)*explore*2),why:cold?'جرّبها: لسا أتعرّف على ذوقك':r.why}});
  out.sort((a,b)=>b.s-a.s);
  /* variety: no composer/artist takes more than ~40% of the picks, and about one in five is a discovery from outside your usual taste */
  if(cold)return out.slice(0,n);const cap=Math.max(2,Math.ceil(n*.4)),cnt={},pick=[],used=new Set(),nDisc=Math.round(n*.2);
  for(const x of out){if(pick.length>=n-nDisc)break;const by=(tsFeat(x.k).find(f=>f.startsWith('by:'))||'by:?');if((cnt[by]||0)>=cap)continue;cnt[by]=(cnt[by]||0)+1;pick.push(x);used.add(x.k)}
  const rest=out.filter(x=>!used.has(x.k)&&x.s>-2);for(let i=0;i<nDisc&&rest.length;i++){const j=Math.floor(Math.random()*Math.min(rest.length,200));const x=rest.splice(j,1)[0];pick.splice(Math.min(pick.length,2+i*4),0,{...x,why:'اكتشاف جديد لك'})}
  return pick.slice(0,n)}
/* smart shuffle: weighted by taste instead of pure chance */
function tsShuffle(keys){const P=tsProfile();const left=keys.map(k=>({k,w:Math.exp(Math.max(-3,Math.min(3,tsScore(k,P).s))*.6)}));const out=[];
  while(left.length){const tot=left.reduce((a,b)=>a+b.w,0);let r=Math.random()*tot,i=0;for(;i<left.length-1;i++){r-=left[i].w;if(r<=0)break}out.push(left.splice(i,1)[0].k)}return out}
window.__taste={TS,tsProfile,tsRecommend,tsShuffle,tsFeat,LIBX};
