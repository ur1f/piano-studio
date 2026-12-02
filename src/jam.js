/* ================= ONLINE JAM ================= */
const JAM={on:false,mode:null,code:'',me:{name:store.get('jamName',''),col:store.get('jamCol','#ffb347')},peers:new Map(),send:null,leave:null,ping:{},room:null,peer:null,conns:[]};
const REMOTE_COL=new Map();let ROOM=null;(async()=>{try{if(window.claude&&claude.use)ROOM=await claude.use('room')}catch(e){ROOM=null}jamUI()})();
const myId=Math.random().toString(36).slice(2,9);
function jamUI(){const via=ROOM?'من خلال رابط الموقع (خويك لازم تشارك معه الموقع من صفحته في claude.ai وتعطيه صلاحية مشاركة أو تعديل)':'اتصال مباشر بينكم (P2P). خويك يحتاج التطبيق أو نسخة الكمبيوتر، والنت يكون شغال.';
  $('#jamVia').textContent='الاتصال: '+via}
const jamStatus=s=>$('#jamStatus').textContent=s;
function jamPeersUI(){const arr=[{id:myId,name:JAM.me.name||'أنا',col:JAM.me.col,me:1},...JAM.peers.values()];
  $('#jamPeers').innerHTML=arr.map(p=>`<div class="r" style="border-inline-start:4px solid ${/^#[0-9a-f]{6}$/i.test(p.col)?p.col:'#888'}"><b>${esc(p.name||'ضيف')}${p.me?' (أنت)':''}</b><span class="note ltr">${p.me?'':(p.rtt!=null?Math.round(p.rtt/2)+' ms تأخير':'…')}</span></div>`).join('')}
function jamRecv(msg,from){if(!msg||typeof msg!=='object')return;const p=JAM.peers.get(from)||{id:from};
  if(msg.k==='hi'){p.name=String(msg.name||'ضيف').slice(0,24);p.col=/^#[0-9a-f]{6}$/i.test(msg.col)?msg.col:'#ffb347';JAM.peers.set(from,p);jamPeersUI();if(!msg.re)jamSend({k:'hi',name:JAM.me.name,col:JAM.me.col,re:1});jamChat('',`${p.name} دخل الغرفة`);return}
  if(msg.k==='bye'){const n=JAM.peers.get(from);JAM.peers.delete(from);jamPeersUI();if(n)jamChat('',`${n.name} طلع`);return}
  if(msg.k==='ping'){jamSend({k:'pong',t:msg.t,to:from});return}
  if(msg.k==='pong'){if(msg.to===myId){p.rtt=performance.now()-msg.t;JAM.peers.set(from,p);jamPeersUI()}return}
  if(msg.k==='chat'){jamChat(p.name||'ضيف',String(msg.text||'').slice(0,300));return}
  const m=msg.m|0;if(m<0||m>127)return;if(msg.k==='on'){REMOTE_COL.set(m,p.col||'#ffb347');BUS.emit('on',m,Math.max(.05,Math.min(1,+msg.v||.7)),'remote')}else if(msg.k==='off')BUS.emit('off',m,0,'remote');else if(msg.k==='ped')BUS.emit('pedal',!!msg.v,0,'remote')}
function jamSend(o){if(JAM.send)try{JAM.send({...o,from:myId})}catch(e){}}
BUS.on((type,a,b,src)=>{if(!JAM.on||src==='remote'||src==='silent'||src==='play')return;if(type==='on')jamSend({k:'on',m:a,v:+b.toFixed(2)});else if(type==='off')jamSend({k:'off',m:a});else if(type==='pedal')jamSend({k:'ped',v:a?1:0})});
function jamChat(who,text){const el=$('#jamChat');const d=document.createElement('div');d.className='note';d.style.margin='2px 0';d.textContent=who?`${who}: ${text}`:`— ${text}`;el.appendChild(d);el.scrollTop=el.scrollHeight}
async function jamJoin(code,host){if(JAM.on)jamLeave();JAM.code=code.toUpperCase();JAM.peers.clear();jamStatus('أتصل…');
  if(ROOM){try{const r=await ROOM.join('piano-'+JAM.code);JAM.room=r;r.on('n',(d,meta)=>{if(d&&d.from!==myId)jamRecv(d,d.from)});JAM.send=o=>r.emit('n',o);JAM.on=true;jamSend({k:'hi',name:JAM.me.name,col:JAM.me.col});jamOk();return}
    catch(e){jamStatus('ما قدرنا ندخل الغرفة: '+(e&&e.message||'تأكد من الصلاحيات'));return}}
  try{if(!window.Peer)await loadScript('peer.js')}catch(e){try{await loadScript('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js')}catch(e2){jamStatus('ما قدرنا نحمل مكتبة الاتصال');return}}
  const Peer=window.Peer||(window.peerjs&&window.peerjs.Peer);const pid='pianoar-'+JAM.code;
  const wire=conn=>{conn.on('open',()=>{JAM.conns.push(conn);conn.send({k:'hi',name:JAM.me.name,col:JAM.me.col,from:myId})});
    conn.on('data',d=>{if(!d||!d.from)return;conn._pid=d.from;if(host&&!d.to)JAM.conns.forEach(c=>{if(c!==conn&&c.open)c.send(d)});jamRecv(d,d.from)});
    conn.on('close',()=>{JAM.conns=JAM.conns.filter(c=>c!==conn);if(conn._pid){const n=JAM.peers.get(conn._pid);JAM.peers.delete(conn._pid);jamPeersUI();if(n)jamChat('',`${n.name} طلع`)}})};
  JAM.send=o=>JAM.conns.forEach(c=>{if(c.open)c.send(o)});
  const peer=host?new Peer(pid):new Peer();JAM.peer=peer;
  peer.on('error',e=>{if(e.type==='unavailable-id'){jamStatus('الكود مستخدم، جرّب كود ثاني');}else if(e.type==='peer-unavailable'){jamStatus('ما لقينا غرفة بهالكود. تأكد إن خويك سوّاها وهو فاتح.')}else jamStatus('مشكلة اتصال: '+e.type)});
  peer.on('open',()=>{if(host){peer.on('connection',wire);JAM.on=true;jamOk()}else{const c=peer.connect(pid,{reliable:true,serialization:'json'});wire(c);c.on('open',()=>{JAM.on=true;jamOk()})}})}
function jamOk(){jamStatus(`متصل بالغرفة ${JAM.code}. اعزف وخويك يسمعك.`);$('#jamCode').value=JAM.code;$('#jamLeave').hidden=false;jamPeersUI();clearInterval(JAM.pt);JAM.pt=setInterval(()=>jamSend({k:'ping',t:performance.now()}),3000)}
function jamLeave(){if(!JAM.on&&!JAM.peer&&!JAM.room)return;jamSend({k:'bye'});JAM.on=false;clearInterval(JAM.pt);try{JAM.room&&JAM.room.leave()}catch(e){}try{JAM.peer&&JAM.peer.destroy()}catch(e){}JAM.room=null;JAM.peer=null;JAM.conns=[];JAM.peers.clear();
  [...BUS.held.entries()].forEach(([m])=>{if(REMOTE_COL.has(m))BUS.emit('off',m,0,'remote')});jamStatus('طلعت من الغرفة');$('#jamLeave').hidden=true;jamPeersUI()}
$('#jamName').value=JAM.me.name;$('#jamColor').value=JAM.me.col;
$('#jamName').oninput=e=>{JAM.me.name=e.target.value.slice(0,24);store.set('jamName',JAM.me.name)};$('#jamColor').oninput=e=>{JAM.me.col=e.target.value;store.set('jamCol',JAM.me.col)};
const needName=()=>{if(!JAM.me.name.trim()){$('#jamName').focus();jamStatus('اكتب اسمك أول');return true}return false};
$('#jamNew').onclick=()=>{if(needName())return;eng();const code=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');jamJoin(code,true)};
$('#jamGo').onclick=()=>{if(needName())return;eng();const c=$('#jamCode').value.trim();if(c.length<4){jamStatus('اكتب كود الغرفة');return}jamJoin(c,!ROOM?false:false)};
$('#jamLeave').onclick=jamLeave;$('#jamCopy').onclick=async()=>{try{await navigator.clipboard.writeText(JAM.code||$('#jamCode').value);toast('انسخ الكود ✓')}catch(e){toast('انسخه يدوي: '+(JAM.code||''))}};
const jamSay=()=>{const t=$('#jamMsg').value.trim();if(!t||!JAM.on)return;jamSend({k:'chat',text:t});jamChat(JAM.me.name||'أنا',t);$('#jamMsg').value=''};$('#jamSend').onclick=jamSay;$('#jamMsg').onkeydown=e=>{if(e.key==='Enter')jamSay()};
addEventListener('beforeunload',()=>{if(JAM.on)jamSend({k:'bye'})});
jamPeersUI();
