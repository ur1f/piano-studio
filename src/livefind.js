/* ---------- «يعرف وش تعزف»: play freely in the studio, pause for a breath, and the app names the piece and offers to open it ----------
   Uses the coach's fingerprints over the library and your own songs. It only asks when it's fairly sure, at most once every
   25 seconds, never while a song is loaded or being recorded, and you can switch it off from the bubble itself. */
const LFX={notes:[],last:0,asked:-1e9,busy:false,dismissed:new Set()};
function lfOn(){return store.get('liveFind',true)}
BUS.on((type,m,v,src)=>{if(type!=='on'||!(src==='midi'||src==='key'||src==='mouse'))return;if(!lfOn()||!$('#studio.show')||SONG.notes.length)return;try{if(REC&&REC.on)return}catch(e){}
  const now=performance.now()/1000;if(now-LFX.last>6)LFX.notes=[];LFX.last=now;LFX.notes.push({m,t:now,d:.3,v:v||.7,h:m<S.split?'L':'R'});if(LFX.notes.length>90)LFX.notes.shift();
});
setInterval(async()=>{if(LFX.busy||!lfOn()||!$('#studio.show')||SONG.notes.length)return;const now=performance.now()/1000;if(LFX.notes.length<12||now-LFX.last<1.4||now-LFX.asked<25)return;
  /* the library index is built at your first pause, never while you're playing (it costs a moment of CPU) */
  LFX.busy=true;LFX.asked=now;try{if(!FP.idx){await fpBuild();if(performance.now()/1000-LFX.last<1.4)return}const ns=LFX.notes.slice(-60);const t0=ns[0].t;const res=await identify(ns.map(n=>({...n,t:n.t-t0})),null);const base=x=>x.r.name.replace(/\(.*?\)/g,'').replace(/beginner|easy|simplified|intro|version \d+|المقدمة|للمبتدئ|سهلة/gi,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase();
    /* versions of the same piece (easy, intro, original) don't count as rivals */
    const gs=x=>x.r._gs||(x.r._gs=new Set(grams(topLine(x.r.notes||[]).slice(0,400))));const fam=(a,b)=>{if(base(a)===base(b))return true;const A=gs(a),B=gs(b);if(!A.size||!B.size)return false;let n=0;A.forEach(g=>{if(B.has(g))n++});return n/Math.min(A.size,B.size)>.35};
    const top=res[0],second=top&&res.find(x=>x!==top&&!fam(x,top));if(top&&top.score>=.6&&(!second||top.score-second.score>=.12)&&!LFX.dismissed.has(top.r.id))lfBubble(top)}catch(e){console.warn('livefind',e)}finally{LFX.busy=false}},700);
function lfBubble(c){let b=$('#lfBub');if(!b){b=document.createElement('div');b.id='lfBub';b.className='lfbub';$('#stage').appendChild(b)}
  b.innerHTML=`<span>🎵 شكلك تعزف <b>${esc(c.r.name)}</b></span><button class="pri" data-lf="open">افتحها</button><button data-lf="no">لا</button><button class="ghost" data-lf="off" title="لا تسألني مرة ثانية">✕</button>`;b.hidden=false;clearTimeout(b._t);b._t=setTimeout(()=>b.hidden=true,12000);
  b.onclick=async e=>{const x=e.target.closest('[data-lf]');if(!x)return;b.hidden=true;const k=x.dataset.lf;
    if(k==='open'){LFX.notes=[];const r=c.r;try{if(r.lib)await playLib(r.lib,'full',{stay:true});else if(r.id.startsWith('wish:')){const key=r.id.slice(5);const w=WISH.find(w=>wishVers(w).some(v=>v.k===key));if(w)await wishPlay(w,{stay:true,v:key})}else if(r.id.startsWith('demo:'))await loadDemo(r.id.slice(5));toast('فتحتها لك. اضغط ▶ أو اعزف مع النوتات')}catch(err){toast('ما قدرت أفتحها')}}
    else if(k==='no')LFX.dismissed.add(c.r.id);else{store.set('liveFind',false);toast('وقّفته. ترجّعه من «الصوت والأجهزة» لو تبيه')}}}
(()=>{const box=$('#lfTog');if(box){box.checked=lfOn();box.onchange=()=>store.set('liveFind',box.checked)}})();
window.__lf={LFX,lfBubble};
