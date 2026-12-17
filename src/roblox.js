/* ---------- «العزف في روبلوكس»: the notes you play on the piano become key presses in the Roblox piano layout (desktop app). ----------
   Roblox Virtual Piano: 61 keys C2–C7; white keys are 1234567890qwertyuiopasdfghjklzxcvbnm, a black key is Shift + the white key under it. */
const RBX={song:store.get('rbxSong',false),on:false,oct:+store.get('rbxOct',0),ped:store.get('rbxPed',false),soft:store.get('rbxSoft',true),any:store.get('rbxAny',false),held:new Map(),front:null};
const RBX_W='1234567890qwertyuiopasdfghjklzxcvbnm',RBX_BLK=new Set([1,3,6,8,10]);
/* note -> [virtual key, shift] (exported for the test) */
function rbxKey(m){m+=12*RBX.oct;while(m<36)m+=12;while(m>96)m-=12;const blk=RBX_BLK.has(m%12),base=blk?m-1:m;
  let wi=0;for(let k=36;k<base;k++)if(!RBX_BLK.has(k%12))wi++;const ch=RBX_W[wi];if(!ch)return null;return [ch.toUpperCase().charCodeAt(0),blk?1:0]}
function rbxUI(){const go=$('#rbxGo');if(!go)return;go.textContent=RBX.on?'وقّف وضع روبلوكس':'شغّل وضع روبلوكس';go.classList.toggle('on',RBX.on);
  const st=$('#rbxSt');if(!st)return;if(!RBX.on){st.textContent='';return}
  let t=RBX.any?'شغّال في أي نافذة':RBX.front===true?'✓ روبلوكس قدّام، اعزف':'افتح روبلوكس وخلّ نافذته قدّام';
  if(RBX.sent!=null)t+=` · ضغط ${RBX.sent} زر`;if(RBX.err)t+=' · ويندوز رفض: '+RBX.err;st.textContent=t}
async function rbxSet(on){const A=window.pianoApp&&window.pianoApp.roblox;if(!A)return;
  if(on){$('#rbxSt').textContent='أجهّزه… (أول مرة تاخذ ثواني)';const r=await A.set(true,RBX.any);if(!r||!r.ok){RBX.on=false;rbxUI();$('#rbxSt').textContent='ما اشتغل: '+((r&&r.err)||'');return}RBX.on=true;rbxPoll()}
  else{RBX.held.clear();await A.set(false);RBX.on=false}rbxUI()}
async function rbxPoll(){const A=window.pianoApp&&window.pianoApp.roblox;while(RBX.on&&A){const p=await A.ping();
    /* app 2.8.1+ answers {front, sent, err}: how many presses Windows took, and why it refused */
    if(p&&typeof p==='object'){RBX.front=p.front;RBX.sent=p.sent;RBX.err=p.err}else{RBX.front=p;RBX.sent=null;RBX.err=''}rbxUI();await new Promise(r=>setTimeout(r,1000))}}
/* your own playing always; the song the app is playing (library, your songs) too when «المعزوفات بعد» is on */
BUS.on((type,a,b,src)=>{if(!RBX.on||!(src==='midi'||(src==='play'&&RBX.song)))return;const A=window.pianoApp&&window.pianoApp.roblox;if(!A)return;const key=src+':'+a;
  if(type==='on'){if(src==='midi'&&RBX.soft&&b<.08)return;const k=rbxKey(a);if(!k)return;RBX.held.set(key,k[0]);A.cmd('d '+k[0]+' '+k[1])}
  else if(type==='off'){const vk=RBX.held.get(key);if(vk==null)return;RBX.held.delete(key);if(![...RBX.held.values()].includes(vk))A.cmd('u '+vk)}
  else if(type==='pedal'&&RBX.ped)A.cmd(a?'d 32 0':'u 32')});
(function(){const A=window.pianoApp&&window.pianoApp.roblox;if(!$('#rbxBox'))return;
  if(!A){const w=$('#rbxWeb');w.hidden=false;if(window.pianoApp)w.textContent='يحتاج تحديث تطبيق الكمبيوتر (2.8.0 أو أحدث).';$('#rbxCtl').hidden=true;return}
  $('#rbxOct').value=String(RBX.oct);$('#rbxPed').checked=RBX.ped;$('#rbxSoft').checked=RBX.soft;$('#rbxAny').checked=RBX.any;$('#rbxSong').checked=RBX.song;
  $('#rbxSong').onchange=e=>{RBX.song=e.target.checked;store.set('rbxSong',RBX.song);if(!RBX.song&&RBX.on){[...RBX.held.keys()].filter(k=>k.startsWith('play:')).forEach(k=>{const vk=RBX.held.get(k);RBX.held.delete(k);if(![...RBX.held.values()].includes(vk))A.cmd('u '+vk)})}};
  $('#rbxGo').onclick=()=>rbxSet(!RBX.on);
  $('#rbxOct').onchange=e=>{if(RBX.on)A.cmd('x');RBX.held.clear();RBX.oct=+e.target.value;store.set('rbxOct',RBX.oct)};
  $('#rbxPed').onchange=e=>{RBX.ped=e.target.checked;store.set('rbxPed',RBX.ped);if(!RBX.ped&&RBX.on)A.cmd('u 32')};
  $('#rbxSoft').onchange=e=>{RBX.soft=e.target.checked;store.set('rbxSoft',RBX.soft)};
  $('#rbxAny').onchange=e=>{RBX.any=e.target.checked;store.set('rbxAny',RBX.any);if(RBX.on)A.cmd('any '+(RBX.any?1:0));rbxUI()};
  A.onState(st=>{if(!st.on&&RBX.on){RBX.on=false;RBX.held.clear();rbxUI()}if(st.err)$('#rbxSt').textContent='مشكلة: '+st.err})})();
window.rbxKey=rbxKey;window.__rbx=RBX;

/* the pause settings («الإيقاف» in the piano settings) */
(function(){const a=$('#softStopOn'),b=$('#stopPhraseOn');if(!a)return;a.checked=store.get('softStop',true)!==false;b.checked=!!store.get('stopPhrase',false);
  a.onchange=()=>store.set('softStop',a.checked);b.onchange=()=>{store.set('stopPhrase',b.checked);if(!b.checked&&SONG.stopAt!=null){SONG.stopAt=null;updSongUI()}}})();
