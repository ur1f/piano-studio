/* ---------- iPad screen: the desktop app shows the studio on an iPad over home Wi-Fi ---------- */
/* QR code (byte mode, level M, versions 1-10) */
const QR=(()=>{
  const ECC=[0,10,16,26,18,24,16,18,22,22,26],BLK=[0,1,1,1,2,2,4,4,4,5,5];
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
  const rawMods=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
  const dataCap=v=>Math.floor(rawMods(v)/8)-ECC[v]*BLK[v];
  const div=d=>{const r=new Array(d).fill(0);r[d-1]=1;let root=1;for(let i=0;i<d;i++){for(let j=0;j<r.length;j++){r[j]=mul(r[j],root);if(j+1<r.length)r[j]^=r[j+1]}root=mul(root,2)}return r};
  const rem=(data,dv)=>{const r=dv.map(()=>0);for(const b of data){const f=b^r.shift();r.push(0);dv.forEach((c,i)=>r[i]^=mul(c,f))}return r};
  const align=v=>{if(v===1)return [];const n=Math.floor(v/7)+2,step=Math.ceil((v*4+4)/(n*2-2))*2,out=[6];for(let p=v*4+17-7;out.length<n;p-=step)out.splice(1,0,p);return out};
  function make(text){
    const bytes=[...new TextEncoder().encode(text)];let v=1;while(v<=10&&dataCap(v)<bytes.length+2+(v>=10?1:0))v++;if(v>10)throw new Error('too long');
    const bits=[];const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};
    put(4,4);put(bytes.length,v>=10?16:8);bytes.forEach(b=>put(b,8));const cap=dataCap(v)*8;put(0,Math.min(4,cap-bits.length));while(bits.length%8)bits.push(0);
    const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));for(let p=0xEC;data.length<dataCap(v);p^=0xEC^0x11)data.push(p);
    const nb=BLK[v],el=ECC[v],raw=Math.floor(rawMods(v)/8),ns=nb-raw%nb,sl=Math.floor(raw/nb),dv=div(el),blocks=[];
    for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+sl-el+(i<ns?0:1));k+=d.length;const e=rem(d,dv);if(i<ns)d.push(0);blocks.push(d.concat(e))}
    const cw=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-el||j>=ns)cw.push(b[i])});
    const N=v*4+17,M=[...Array(N)].map(()=>new Array(N).fill(0)),F=[...Array(N)].map(()=>new Array(N).fill(false));
    const set=(x,y,d)=>{M[y][x]=d?1:0;F[y][x]=true};
    for(let i=0;i<N;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
    [[3,3],[N-4,3],[3,N-4]].forEach(([cx,cy])=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<N&&y>=0&&y<N)set(x,y,d!==2&&d!==4)}});
    const ap=align(v),L=ap.length-1;ap.forEach((ax,i)=>ap.forEach((ay,j)=>{if(i===0&&j===0||i===0&&j===L||i===L&&j===0)return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(ax+dx,ay+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
    const fmt=mask=>{const d=0<<3|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=(d<<10|r)^0x5412,g=i=>(b>>>i)&1;
      for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
      for(let i=0;i<8;i++)set(N-1-i,8,g(i));for(let i=8;i<15;i++)set(8,N-15+i,g(i));set(8,N-8,1)};
    fmt(0);
    if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=v<<12|r;for(let i=0;i<18;i++){const bit=(b>>>i)&1,a=N-11+i%3,c=Math.floor(i/3);set(a,c,bit);set(c,a,bit)}}
    let i=0;for(let right=N-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<N;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?N-1-vert:vert;if(!F[y][x]&&i<cw.length*8){M[y][x]=(cw[i>>>3]>>>(7-(i&7)))&1;i++}}}
    const MK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,x=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
    const apply=m=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!F[y][x]&&MK[m](x,y))M[y][x]^=1};
    const pen=()=>{let p=0,dark=0;const line=get=>{let run=1,prev=get(0),s='';for(let k=0;k<N;k++)s+=get(k);for(let k=1;k<N;k++){const c=get(k);if(c===prev){run++;if(run===5)p+=3;else if(run>5)p++}else{run=1;prev=c}}
        for(const pat of ['10111010000','00001011101']){let at=s.indexOf(pat);while(at>=0){p+=40;at=s.indexOf(pat,at+1)}}};
      for(let y=0;y<N;y++)line(k=>M[y][k]);for(let x=0;x<N;x++)line(k=>M[k][x]);
      for(let y=0;y<N-1;y++)for(let x=0;x<N-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
      for(let y=0;y<N;y++)for(let x=0;x<N;x++)dark+=M[y][x];p+=Math.floor(Math.abs(dark*20-N*N*10)/(N*N))*10;return p};
    let best=0,bp=1e9;for(let m=0;m<8;m++){apply(m);fmt(m);const p=pen();if(p<bp){bp=p;best=m}apply(m)}
    apply(best);fmt(best);return M;
  }
  function svg(text,px){const M=make(text),N=M.length,q=4,S=N+q*2;let d='';for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(M[y][x])d+=`M${x+q} ${y+q}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="كود QR"><rect width="${S}" height="${S}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
  return {make,svg};
})();

const CAST={on:false,info:null,st:{viewers:0,fps:0},off:null,rt:0,rect:'',since:0,tab:'screen',vids:null};
const castApi=()=>window.pianoApp&&window.pianoApp.cast;
function castRect(){const st=$('#studio'),el=$('#stage');if(!st||!st.classList.contains('show')||!el)return null;const r=el.getBoundingClientRect(),W=innerWidth,H=innerHeight;if(r.width<80||r.height<80)return null;
  const x=Math.max(0,r.left)/W,y=Math.max(0,r.top)/H,w=(Math.min(W,r.right)-Math.max(0,r.left))/W,h=(Math.min(H,r.bottom)-Math.max(0,r.top))/H;return w>.05&&h>.05?{x,y,w,h}:null}
function castSync(force){const a=castApi();if(!a||!CAST.on)return;const r=castRect(),k=JSON.stringify([S.castMode||'stage',S.castQ||'hi',r,S.castView||'draw']);if(!force&&k===CAST.rect)return;CAST.rect=k;a.opt({mode:S.castMode||'stage',q:S.castQ||'hi',rect:r,view:S.castView||'draw'})}
function castLive(){const b=$('#stCast');if(!b)return;const n=CAST.on&&CAST.st.viewers>0;b.classList.toggle('sel',CAST.on);b.classList.toggle('castLive',n);b.title=n?'الآيباد يشوف الحين':CAST.on?'شاشة الآيباد شغالة: افتح الرابط في الآيباد':'اعرض الاستوديو على الآيباد'}
function castWire(){const a=castApi();if(!a||CAST.off)return;CAST.off=a.onState(st=>{CAST.st=st;castLive();castPaint(false)});CAST.rt=setInterval(()=>castSync(false),700)}
function castUnwire(){if(CAST.off){try{CAST.off()}catch(e){}CAST.off=null}clearInterval(CAST.rt);CAST.rt=0;CAST.rect=''}
async function castBoot(){const a=castApi();if(!a)return;try{const i=await a.info();if(i&&i.on){CAST.on=true;CAST.info=i;CAST.since=Date.now();castWire();castSync(true)}}catch(e){}castLive()}
function castPaint(full){const d=$('#castDlg');if(!d||!d.open)return;const a=castApi(),body=d.querySelector('.castBody');
  if(full===false){const s=d.querySelector('#castSt');if(s)s.innerHTML=castStTxt();const h=d.querySelector('#castHelp');if(h)h.hidden=!(CAST.on&&!CAST.st.viewers&&Date.now()-CAST.since>25000);return}
  if(!window.pianoApp){body.innerHTML=`<section><p>هذي الميزة تشتغل من <b>تطبيق الكمبيوتر</b> (بيانو · ورنيش): يعرض الاستوديو على الآيباد، ويخليك تنزّل مقاطعك على جوالك، عن طريق الواي فاي اللي في البيت، بدون سيرفرات وبدون فلوس.</p><p class="note">افتح التطبيق على الكمبيوتر واضغط زر «الآيباد» فوق الاستوديو.</p></section>`;return}
  if(!a){body.innerHTML=`<section><p>تطبيق الكمبيوتر عندك قديم شوي. الميزة تحتاج <b>نسخة التطبيق 2.2.0</b> أو أحدث.</p></section>`;return}
  if(!CAST.on){body.innerHTML=`<section><p><b>شاشة الآيباد:</b> تشوف الاستوديو على الآيباد وأنت تعزف.<br><b>مقاطعي على الجوال:</b> كل فيديو تسجله أو تصدّره من التطبيق تلقاه في جوالك وتنزّله.<br>كله عن طريق الواي فاي اللي في البيت، بدون سيرفرات وبدون فلوس، وما يطلع شي برا البيت.</p>
      <ul class="castTips"><li>الجوال أو الآيباد لازم يكون على <b>نفس شبكة البيت</b> (الكمبيوتر عادي يكون على سلك).</li><li>أول مرة ويندوز بيسألك عن <b>جدار الحماية</b>: خل «الشبكات الخاصة» محددة واضغط <b>سماح</b>.</li></ul>
      <p class="note" id="castErr"></p></section><div class="dlgFoot"><button type="button" class="pri" id="castGo">شغّلها</button></div>`;
    d.querySelector('#castGo').onclick=castStart;return}
  const i=CAST.info||{urls:[]},u=i.urls[0],tabs=`<div class="seg castTabs" role="tablist">${[['screen','شاشة الآيباد'],['vids','مقاطعي على الجوال']].map(([v,l])=>`<button type="button" role="tab" data-ctab="${v}" class="${CAST.tab===v?'sel':''}" aria-selected="${CAST.tab===v}">${l}</button>`).join('')}</div>`;
  if(CAST.tab==='vids'){const V=CAST.vids||{list:[]},n=V.pick?V.list.filter(x=>x.ph).length:V.list.length,old=typeof RECS!=='undefined'?RECS.filter(r=>r.hasVid&&!r.vMoved).length:0;
    body.innerHTML=tabs+`<section class="castMain"><div class="castQR">${u&&u.vids?QR.svg(u.vids,200):''}</div><div class="castSide">
      <h3>صوّر الكود بكاميرا جوالك</h3><p class="castUrl ltr">${u&&u.vids?esc(u.vids):u?'حدّث تطبيق الكمبيوتر (2.3.0) عشان تشتغل هذي':'ما لقيت شبكة: تأكد إن الكمبيوتر متصل بالواي فاي أو بالكيبل'}</p>
      <div class="row"><button type="button" id="castCopyV">انسخ الرابط</button><button type="button" id="castOpenDir">افتح المجلد</button></div>
      <p class="castSt">${n?`فيه <b>${n}</b> ${n>=3&&n<=10?'مقاطع':'مقطع'} ${V.pick?'في جوالك':'جاهز للتنزيل'}`:V.pick?'ما اخترت مقاطع للجوال':'ما فيه مقاطع للحين'}</p>
      <p class="note">${V.pick?'كل فيديو تسجله أو تصدّره ينحفظ في مجلد <b>Piano Studio</b> داخل «الفيديوهات». يطلع في جوالك بس اللي تختاره تحت.':'كل فيديو تسجله أو تصدّره ينحفظ تلقائي في مجلد <b>Piano Studio</b> داخل «الفيديوهات»، ويطلع في الصفحة هذي.'}</p></div></section>
    ${V.pick?`<section><h3>وش يطلع في الجوال؟</h3>${V.list.length?`<div class="castPick">${V.list.slice(0,60).map(x=>`<label class="castPickRow"><input type="checkbox" data-vph="${esc(x.n)}" ${x.ph?'checked':''}><span class="castPickN">${esc(x.n)}</span><small>${(x.s/1048576).toFixed(x.s>1e8?0:1)} MB · ${new Date(x.t).toLocaleDateString('ar-SA-u-nu-latn',{day:'numeric',month:'short'})}</small></label>`).join('')}</div>`:'<p class="note">ما فيه مقاطع في المجلد للحين.</p>'}</section>`:''}
    ${old?`<section><h3>تسجيلات قديمة فيها فيديو</h3><p class="note">عندك ${old} تسجيل قديم محفوظ داخل التطبيق بس. انقلها للمجلد عشان تطلع في جوالك.</p><div class="row"><button type="button" id="castMoveOld">انقلها</button></div></section>`:''}
    <section><h3>في الآيفون</h3><p class="note">اضغط «تنزيل»، وبعدها افتح تطبيق <b>الملفات</b> ← <b>التنزيلات</b> ← المقطع ← زر المشاركة ← <b>حفظ الفيديو</b>، ويصير في الصور.</p></section>
    <div class="dlgFoot"><button type="button" id="castStop">وقّف الاثنين</button></div>`;
    castTabWire(d,a);d.querySelector('#castCopyV').onclick=async()=>{try{await navigator.clipboard.writeText(u.vids);toast('انسخ الرابط ✓')}catch(e){}};
    d.querySelector('#castOpenDir').onclick=()=>{try{window.pianoApp.vids.open()}catch(e){}};
    const mv=d.querySelector('#castMoveOld');if(mv)mv.onclick=()=>vidsMoveOld(mv);
    d.querySelectorAll('[data-vph]').forEach(cb=>cb.onchange=async()=>{try{await window.pianoApp.vids.share(cb.dataset.vph,cb.checked);const x=V.list.find(v=>v.n===cb.dataset.vph);if(x)x.ph=cb.checked;
      const st=d.querySelector('.castSt'),k=V.list.filter(v=>v.ph).length;if(st)st.innerHTML=k?`فيه <b>${k}</b> ${k>=3&&k<=10?'مقاطع':'مقطع'} في جوالك`:'ما اخترت مقاطع للجوال'}catch(e){toast('ما قدرت أغيّرها')}});
    d.querySelector('#castStop').onclick=async()=>{try{await a.stop()}catch(e){}CAST.on=false;castUnwire();castLive();castPaint()};return}
  body.innerHTML=tabs+`<section class="castMain"><div class="castQR">${u?QR.svg(u.url,200):''}</div><div class="castSide">
      <h3>صوّر الكود بكاميرا الآيباد</h3><p class="castUrl ltr">${u?esc(u.url):'ما لقيت شبكة: تأكد إن الكمبيوتر متصل بالواي فاي أو بالكيبل'}</p>
      <div class="row"><button type="button" id="castCopy">انسخ الرابط</button><button type="button" id="castNew" title="الرابط القديم يوقف">رابط جديد</button></div>
      <p class="castSt" id="castSt">${castStTxt()}</p>
      <p class="note">${i.local?'أول مرة بس: صوّر الكود. الصفحة تنتقل لحالها للعنوان الثابت <span class="ltr">piano.local</span>. بعدها من Safari: زر المشاركة ← <b>إضافة إلى الشاشة الرئيسية</b>. من بعدها تفتحه بضغطة، حتى لو تغيّر عنوان الكمبيوتر.':'من Safari: زر المشاركة ← <b>إضافة إلى الشاشة الرئيسية</b>، وتصير مثل تطبيق وتفتح على طول.'}</p></div></section>
    <section><h3>طريقة العرض</h3><div class="seg" data-cseg="castView">${[['draw','الآيباد يرسمه بنفسه','أوضح وأسرع، الاستوديو بس'],['mirror','صورة من الشاشة','أي شي على الشاشة']].map(([v,l,s])=>`<button type="button" data-v="${v}" class="${(S.castView||'draw')===v?'sel':''}"><b>${l}</b><small>${s}</small></button>`).join('')}</div>
      <p class="note">${(S.castView||'draw')==='draw'?'الآيباد يشغّل الاستوديو عنده بدقته الكاملة وسرعته (60 فريم أو أكثر)، والكمبيوتر يرسل له بس النوتات ووين وصلت الأغنية. لو الآيباد فاتح الصفحة قبل، حدّثها.':'الكمبيوتر يصوّر الشاشة ويرسل صور. ينفع لو تبي تعرض شي غير الاستوديو.'}</p></section>
    ${(S.castView||'draw')==='mirror'?`<section><h3>وش يطلع على الآيباد؟</h3><div class="seg" data-cseg="castMode">${[['stage','الاستوديو بس','النوتات والبيانو واليدين'],['window','التطبيق كامل','كل اللي على الشاشة']].map(([v,l,s])=>`<button type="button" data-v="${v}" class="${(S.castMode||'stage')===v?'sel':''}"><b>${l}</b><small>${s}</small></button>`).join('')}</div></section>
    <section><h3>الجودة</h3><div class="seg" data-cseg="castQ">${[['lo','خفيفة','لو الواي فاي ضعيف'],['hi','عالية','الأنسب'],['max','أعلى','واي فاي قوي']].map(([v,l,s])=>`<button type="button" data-v="${v}" class="${(S.castQ||'hi')===v?'sel':''}"><b>${l}</b><small>${s}</small></button>`).join('')}</div></section>`:''}
    <section id="castHelp" hidden><h3>الآيباد ما فتح؟</h3><ul class="castTips"><li>تأكد إن الاثنين على نفس الواي فاي (مو شبكة الضيوف).</li><li>ويندوز: إعدادات الشبكة خلها <b>خاصة (Private)</b>، وإذا رفضت جدار الحماية قبل، اسمح للتطبيق من «السماح لتطبيق عبر جدار الحماية».</li>${i.urls.length>1?`<li>جرّب عنوان ثاني: ${i.urls.slice(1,4).map(x=>`<span class="ltr">${esc(x.url)}</span>`).join(' · ')}</li>`:''}</ul></section>
    <div class="dlgFoot"><button type="button" id="castStop">وقّفها</button></div>`;
  castTabWire(d,a);d.querySelector('#castCopy').onclick=async()=>{try{await navigator.clipboard.writeText(u.url);toast('انسخ الرابط ✓')}catch(e){}};
  d.querySelector('#castNew').onclick=async()=>{try{CAST.info=await a.newLink();castPaint()}catch(e){}};
  d.querySelector('#castStop').onclick=async()=>{try{await a.stop()}catch(e){}CAST.on=false;castUnwire();castLive();castPaint()};
  d.querySelectorAll('[data-cseg]').forEach(g=>g.onclick=e=>{const b=e.target.closest('button[data-v]');if(!b)return;g.querySelectorAll('button').forEach(x=>x.classList.toggle('sel',x===b));S[g.dataset.cseg]=b.dataset.v;saveS();castSync(true);if(g.dataset.cseg==='castView'){castPaint();if(typeof LIVE!=='undefined'&&LIVE.all)LIVE.all()}});
}
function castStTxt(){if(!CAST.on)return '';const s=CAST.st||{};return s.live?'<span class="castDot"></span> الآيباد يرسم الاستوديو بنفسه الحين':s.viewers?`<span class="castDot"></span> الآيباد يشوف الحين · <span class="ltr">${s.fps||0} fps</span>`:'<span class="castDot off"></span> تنتظر الآيباد يفتح الرابط…'}
async function castStart(){const a=castApi();if(!a)return;const b=$('#castGo');if(b){b.disabled=true;b.textContent='أشغّلها…'}
  try{const i=await a.start();if(!i||!i.on)throw new Error(i&&i.error||'');CAST.on=true;CAST.info=i;CAST.since=Date.now();castWire();castSync(true);castLive();castPaint()}
  catch(e){const m=$('#castErr');if(m)m.textContent='ما اشتغلت: '+(e.message||'خطأ');if(b){b.disabled=false;b.textContent='شغّلها'}}}
async function castDialog(tab){if(tab)CAST.tab=tab;let d=$('#castDlg');if(!d){d=document.createElement('dialog');d.id='castDlg';d.className='dlg';d.innerHTML=`<form method="dialog" class="dlgIn"><header><h2>الآيباد والجوال</h2><button value="x" class="dlgX" aria-label="إغلاق">×</button></header><div class="castBody"></div></form>`;document.body.appendChild(d)}
  const a=castApi();if(a&&CAST.on){try{CAST.info=await a.info();if(!CAST.info.on){CAST.on=false;castUnwire()}}catch(e){}}
  if(!d.open)d.showModal();await vidsRefresh();castPaint();clearInterval(CAST.pt);CAST.pt=setInterval(()=>{if(!d.open)return clearInterval(CAST.pt);castPaint(false)},2000)}
function castTabWire(d,a){d.querySelectorAll('[data-ctab]').forEach(b=>b.onclick=async()=>{CAST.tab=b.dataset.ctab;if(CAST.tab==='vids')await vidsRefresh();castPaint()})}
async function vidsRefresh(){const V=window.pianoApp&&window.pianoApp.vids;if(!V)return;try{CAST.vids=await V.list()}catch(e){}}
async function vidsMoveOld(btn){const todo=RECS.filter(r=>r.hasVid&&!r.vMoved);btn.disabled=true;let n=0;
  for(const r of todo){try{const v=await IDB.get(r.id+':v');if(v){await saveFile(r.name.replace(/[\\/:*?"<>|]/g,'-')+(v.type.includes('mp4')?'.mp4':'.webm'),v);n++}r.vMoved=true}catch(e){}btn.textContent=`أنقل… ${n}/${todo.length}`;await new Promise(z=>setTimeout(z,400))}
  saveRecs();toast(`انتقل ${n} مقطع ✓`);setTimeout(async()=>{await vidsRefresh();castPaint()},800)}
(()=>{const b=$('#stCast');if(b)b.onclick=()=>castDialog('screen');const v=$('#stVidsPhone');if(v)v.onclick=()=>castDialog('vids');castBoot();
  const V=window.pianoApp&&window.pianoApp.vids;if(V&&V.onSaved)V.onSaved(x=>{if(!x||!x.ok)return;toast(CAST.vids&&CAST.vids.pick?'انحفظ في مجلد Piano Studio ✓ عشان يطلع في جوالك، علّمه من «المقاطع على الجوال»':CAST.on?'انحفظ في «مقاطعي» ✓ تقدر تنزله على جوالك':'انحفظ في مجلد Piano Studio ✓');vidsRefresh().then(()=>{const d=$('#castDlg');if(d&&d.open&&CAST.tab==='vids')castPaint()})})})();
