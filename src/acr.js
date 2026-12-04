/* ---------- ACRCloud: test the keys in one press, and connect a recognised song to your own notes ----------
   Facts behind the texts here (checked Dec 2026): ACRCloud gives a 14-day free trial with full API access and no card, then you pay
   per recognition. A project of type "Recorded Audio" suits a microphone; the bucket is "ACRCloud Music"; the three values are host,
   access key and access secret. Error codes: 1001 nothing found, 2004 couldn't fingerprint, 3000 network or wrong host,
   3001 wrong access key, 3003 limit reached, 3014 wrong secret (signature), 3015 too many per second. */
const ACRX={};
function acrSlice(buf,from,sec){const sr=buf.sampleRate,a=Math.max(0,Math.floor(from*sr)),n=Math.min(buf.length-a,Math.floor(sec*sr));const o=new AudioBuffer({length:Math.max(1,n),numberOfChannels:1,sampleRate:sr});const d=o.getChannelData(0);
  for(let ch=0;ch<buf.numberOfChannels;ch++){const s=buf.getChannelData(ch);for(let i=0;i<n;i++)d[i]+=s[a+i]/buf.numberOfChannels}return o}
const ACR_MSG={0:'شغّال ✓',1001:'المفاتيح صحيحة ✓ (ما لقى أغنية في صوت التجربة، وهذا طبيعي)',2004:'المفاتيح صحيحة ✓ (صوت التجربة ما فيه بصمة، وهذا طبيعي)',3000:'ما وصلت للخدمة: تأكد من الـ Host ومن الإنترنت',3001:'الـ Access Key غلط',3002:'الطلب ما وصل صح، جرّب مرة ثانية',3003:'خلص حد الاستخدام (التجربة المجانية أو باقتك)',3014:'الـ Access Secret غلط (التوقيع ما طابق)',3015:'طلبات كثيرة ورا بعض، انتظر ثانية وجرّب'};
/* When a call fails, a page can't see why (a blocked reply and a wrong host look the same), so look closer once:
   1) the desktop bridge exists → it's the host or the internet;  2) the page itself forbids outside calls (CSP) → say so;
   3) a no-cors call gets through → the service is reachable but refuses direct calls from pages (CORS) → the desktop app
   needs its small update;  4) nothing gets through → host or internet. The no-cors probe sends no keys and no audio. */
async function acrWhy(e,humming){if(e&&e.message==='nokey')return 'حط الثلاث قيم أول (Host و Access Key و Access Secret).';
  const c=FIND.cfg||{},host=String((humming&&c.hhost?c.hhost:c.host)||'').replace(/^https?:\/\//,'').replace(/\/.*$/,'').trim(),app=!!window.pianoApp;
  if(app&&window.pianoApp.httpForm)return 'ما وصلت للخدمة: تأكد من الـ Host ومن الإنترنت.';
  if(e&&e.name&&e.name!=='TypeError')return 'الخدمة ردّت بشي ما فهمته. تأكد إن الـ Host هو حق مشروعك نفسه.';
  if(!/^[\w.-]+\.acrcloud\.(com|cn)$/i.test(host))return 'الـ Host شكله غلط. ينسخ من صفحة المشروع، مثل: identify-eu-west-1.acrcloud.com';
  let csp=false,reached=false;const onV=ev=>{if(/connect-src|default-src/.test((ev.effectiveDirective||ev.violatedDirective||'')))csp=true};
  document.addEventListener('securitypolicyviolation',onV);
  try{await fetch('https://'+host+'/v1/identify',{method:'POST',mode:'no-cors',body:new FormData()});reached=true}catch(_){}
  await new Promise(r=>setTimeout(r,60));document.removeEventListener('securitypolicyviolation',onV);ACRX.why=csp?'csp':reached?'cors':'net';
  if(csp)return app?'البرنامج منع الاتصال بالخدمة. يحتاج تحديث صغير (شوف «الجديد»).':'صفحة الويب هذي ما تسمح بالاتصال بخدمات برّا. جرّبها من برنامج الويندوز.';
  if(reached)return app?'الخدمة توصل، بس ترفض الاتصال المباشر من داخل البرنامج. يحتاج برنامج الويندوز تحديث صغير يوصل لها (شوف «الجديد»).':'الخدمة توصل، بس ترفض الاتصال المباشر من المتصفح. برنامج الويندوز يوصل لها بعد تحديث صغير (شوف «الجديد»).';
  return 'ما وصلت للخدمة: تأكد من الـ Host ومن الإنترنت.'}
async function acrTest(){const out=$('#acrTestR');if(!out)return;const c=FIND.cfg;if(!c.host||!c.key||!c.secret){out.textContent='حط الثلاث قيم فوق أول (Host و Access Key و Access Secret).';return}
  out.textContent='أجرّب المفاتيح…';try{const sr=8000,n=sr*3,o=new AudioBuffer({length:n,numberOfChannels:1,sampleRate:sr}),d=o.getChannelData(0);for(let i=0;i<n;i++)d[i]=.2*Math.sin(i/sr*2*Math.PI*440)*(i%4000<2000?1:.3);
    const wav=await toWav8k(o,3);const j=await acrIdentify(wav,false);const code=j&&j.status?j.status.code:-1;out.textContent=(ACR_MSG[code]||('رد غريب من الخدمة: '+(j&&j.status?j.status.msg:'?')));out.dataset.ok=[0,1001,2004].includes(code)?'1':'0'}
  catch(e){out.dataset.ok='0';out.textContent='أشوف وش السبب…';out.textContent=await acrWhy(e,false)}}
/* after recognition: is it already one of your songs, or in the library? */
function acrLinks(title,artist){const out=[];try{const w=typeof wishMatch==='function'?wishMatch(title):null;if(w){const ready=w.fn||(w.vs&&w.vs.length);out.push(ready?`<button class="pri" data-acrw="${esc(w.id)}">افتح نوتاتها من أغانيي</button>`:`<button data-acrw="${esc(w.id)}">موجودة في أغانيي، حط ملفها</button>`)}else out.push(`<button data-acradd="${esc(title)}" data-acra="${esc(artist)}">أضفها لأغانيي</button>`)}catch(e){}
  try{const q=(title||'').toLowerCase();const it=window.LIBXd&&q.length>2?LIBXd.items.find(x=>x.lib===1&&(x.t||'').toLowerCase()===q):null;if(it)out.push(`<button data-acrlib="${esc(it.id)}">افتحها من المكتبة</button>`)}catch(e){}return out.join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-acrw],[data-acradd],[data-acrlib]');if(!b)return;
  if(b.dataset.acrlib){if(window.playLib)playLib(b.dataset.acrlib,'full');return}
  if(b.dataset.acrw){const w=WISH.find(x=>x.id===b.dataset.acrw);if(!w)return;if(w.fn||(w.vs&&w.vs.length)){wishPlay(w);return}location.hash='#pieces';setTimeout(()=>{const q=$('#wishQ');if(q){q.value=w.t;q.dispatchEvent(new Event('input'))}},250);toast('هذي هي، حط ملفها من الزر اللي جنبها');return}
  if(b.dataset.acradd){const t=b.dataset.acradd,a=b.dataset.acra||'';if(!WISH.some(x=>x.t===t)){WISH.unshift({id:'w'+Date.now().toString(36),t,a,req:1,g:'pop'});const sn=store.get('wishSeen',[]);sn.push(t);store.set('wishSeen',sn);saveWish();try{wishRender()}catch(err){}}b.outerHTML='<span class="tag">انضافت لأغانيي ✓</span>';toast('انضافت لأغانيي. نزّل ملفها من ميوز سكور وحطه عليها')}});
{const base=acrHTML;acrHTML=function(j){let h=base(j);try{const st=j&&j.status;if(st&&st.code===0){const L=[...(j.metadata.music||[]),...(j.metadata.humming||[])].slice(0,5);let i=0;
    h=h.replace(/<div class="row" style="margin:6px 0 0">/g,m=>{const x=L[i++];return x?m+acrLinks(x.title||'',(x.artists||[]).map(a=>a.name).join('، ')):m})}}catch(e){}return h}}
/* "حلّل أغنية": name the song you loaded, so you can use its real notes instead of the guessed ones */
async function msName(){const out=$('#msAcrR');if(!out)return;if(!MS.buf){out.textContent='افتح ملف أغنية أول.';return}const c=FIND.cfg;if(!c.host||!c.key||!c.secret){out.innerHTML='يحتاج مفاتيح ACRCloud. حطها من صفحة <a href="#find">وش هاللحن؟</a> تحت «الإعداد».';return}
  out.textContent='أسأل ACRCloud عن اسمها…';try{const from=Math.max(0,Math.min(MS.buf.duration-12,MS.buf.duration*.3));const wav=await toWav8k(acrSlice(MS.buf,from,12),12);const j=await acrIdentify(wav,false);const st=j&&j.status;
    if(!st||st.code!==0){out.textContent=st&&ACR_MSG[st.code]&&st.code!==1001?ACR_MSG[st.code]:'ما عرفتها. يمكن نسخة عزف أو ريمكس مو موجودة عندهم.';return}
    const m=(j.metadata.music||[])[0];const t=m.title||'',a=(m.artists||[]).map(x=>x.name).join('، ');
    out.innerHTML=`<b>هذي «${esc(t)}»</b> لـ ${esc(a)}. التحليل الآلي تقريبي، والأدق تعزفها من نوتاتها الحقيقية: <span class="row" style="display:inline-flex;margin:6px 0 0">${acrLinks(t,a)}<a class="btn ghost" target="_blank" rel="noopener" href="https://musescore.com/sheetmusic?text=${encodeURIComponent(t+' '+a)}">دوّرها في ميوز سكور</a></span>`;
    if(MS.name&&!MS.named){MS.named=t}}catch(e){out.textContent=await acrWhy(e,false)}}
(()=>{const t=$('#acrTest');if(t)t.onclick=acrTest;const m=$('#msAcr');if(m)m.onclick=msName})();
window.__acr={acrTest,msName,acrLinks,acrWhy,ACR_MSG,ACRX,html:j=>acrHTML(j)};
