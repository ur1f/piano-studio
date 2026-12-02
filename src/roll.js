/* ================= PIANO ROLL ================= */
const RL={notes:[],ped:[],bpm:100,g:.25,x0:0,pps:120,ytop:84,rowH:14,tool:'select',undo:[],redo:[],name:'جديد',play:null,loop:false,metro:false,cursor:0,stamp:'',scale:-1,scaleMin:false,clip:null};
const rlCv=$('#rlCv'),rlC=rlCv.getContext('2d');let RD=1;
const beat=()=>60/RL.bpm;
const TOOLS=[['select','تحديد'],['draw','رسم'],['paint','فرشاة'],['slice','سكين'],['erase','ممحاة'],['hand','يد']];
$('#rlTools').innerHTML=TOOLS.map(([k,l])=>`<button data-tool="${k}" class="${k==='select'?'sel':''}">${l}</button>`).join('');
$('#rlTools').onclick=e=>{const b=e.target.closest('[data-tool]');if(!b)return;RL.tool=b.dataset.tool;$$('#rlTools button').forEach(x=>x.classList.toggle('sel',x===b));rlCv.style.cursor={draw:'crosshair',paint:'crosshair',slice:'col-resize',erase:'not-allowed',hand:'grab'}[RL.tool]||'default'};
$('#rlStamp').insertAdjacentHTML('beforeend',CHORDS.slice(0,12).map(c=>`<option value="${c[0]}">${c[3]}</option>`).join(''));$('#rlStamp').onchange=e=>RL.stamp=e.target.value;
$('#rlScale').innerHTML='<option value="-1">بدون</option>'+N.map((n,i)=>`<option value="${i}">${n} ميجر</option>`).join('')+N.map((n,i)=>`<option value="m${i}">${n} ماينور</option>`).join('');
$('#rlScale').onchange=e=>{const v=e.target.value;RL.scaleMin=v[0]==='m';RL.scale=parseInt(v.replace('m',''));rlDraw()};
$('#rlGrid').onchange=e=>{RL.g=+e.target.value;rlDraw()};$('#rlBpm').onchange=e=>{RL.bpm=Math.max(30,Math.min(300,+e.target.value||100));rlDraw()};
const KW=()=>64*RD,RUL=()=>26*RD,VEL=()=>96*RD;
const tx=t=>KW()+(t-RL.x0)*RL.pps*RD,xt=x=>RL.x0+(x-KW())/(RL.pps*RD);
const my=m=>RUL()+(RL.ytop-m)*RL.rowH*RD,ym=y=>RL.ytop-Math.floor((y-RUL())/(RL.rowH*RD));
const snapT=(t,force)=>{const g=RL.g*beat();return (RL.g&&!force)?Math.round(t/g)*g:t};
const gridLen=()=>(RL.g||.25)*beat();
function rlSnap(){RL.undo.push(JSON.stringify(RL.notes));if(RL.undo.length>60)RL.undo.shift();RL.redo=[]}
function rlResize(){const r=rlCv.getBoundingClientRect();RD=devicePixelRatio||1;rlCv.width=Math.max(1,r.width*RD);rlCv.height=Math.max(1,r.height*RD);rlDraw()}
new ResizeObserver(()=>{if(curETab()==='roll')rlResize()}).observe(rlCv);
const inScale=m=>{if(RL.scale<0)return true;const iv=RL.scaleMin?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];return iv.includes((m-RL.scale+120)%12)};
const velCol=v=>`hsl(${165-v*150},75%,${42+v*18}%)`;
function rlDraw(){const c=rlC,W=rlCv.width,H=rlCv.height,kw=KW(),ru=RUL(),vh=VEL(),gh=H-vh,rh=RL.rowH*RD;c.fillStyle='#0d0d11';c.fillRect(0,0,W,H);
  const mTop=RL.ytop,mBot=ym(gh-1);
  for(let m=mTop;m>=Math.max(0,mBot);m--){const y=my(m);c.fillStyle=isBlack(m)?'#121218':'#17171e';if(!inScale(m))c.fillStyle='#0f0f13';else if(RL.scale>=0&&(m-RL.scale+120)%12===0)c.fillStyle='#1c2621';c.fillRect(kw,y,W-kw,rh);if(m%12===0){c.fillStyle='rgba(255,255,255,.09)';c.fillRect(kw,y+rh-1,W-kw,1)}}
  const b=beat(),bar=b*4,t0=RL.x0,t1=xt(W);const gl=gridLen();if(RL.g&&gl*RL.pps*RD>5)for(let t=Math.floor(t0/gl)*gl;t<t1;t+=gl){const x=tx(t);c.fillStyle='rgba(255,255,255,.035)';c.fillRect(x,ru,1,gh-ru)}
  for(let t=Math.floor(t0/b)*b;t<t1;t+=b){const x=tx(t),isBar=Math.abs(t/bar-Math.round(t/bar))<1e-6;c.fillStyle=isBar?'rgba(255,255,255,.2)':'rgba(255,255,255,.08)';c.fillRect(x,ru,1,H-ru)}
  if(RL.loopA!=null&&RL.loop){c.fillStyle='rgba(143,125,255,.08)';c.fillRect(tx(RL.loopA),ru,tx(RL.loopB)-tx(RL.loopA),gh-ru)}
  /* notes */
  c.font=`600 ${Math.min(11*RD,rh*.75)}px sans-serif`;c.textBaseline='middle';
  for(const n of RL.notes){const x=tx(n.t),w=Math.max(2,n.d*RL.pps*RD),y=my(n.m);if(x>W||x+w<kw||y>gh||y+rh<ru)continue;c.fillStyle=velCol(n.v);c.fillRect(x,y+1,w,rh-2);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+w-3*RD,y+1,3*RD,rh-2);
    if(n.s){c.strokeStyle='#fff';c.lineWidth=2*RD;c.strokeRect(x+1,y+1,w-2,rh-2)}if(w>28*RD&&rh>9*RD){c.fillStyle='rgba(0,0,0,.7)';c.fillText(nn(n.m),x+4*RD,y+rh/2)}}
  if(RL.box){const {x1,y1,x2,y2}=RL.box;c.fillStyle='rgba(143,125,255,.15)';c.strokeStyle='#8f7dff';c.lineWidth=1;c.fillRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));c.strokeRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1))}
  /* velocity lane */
  c.fillStyle='#101015';c.fillRect(kw,gh,W-kw,vh);c.fillStyle='#2a2a32';c.fillRect(kw,gh,W-kw,1);
  for(const n of RL.notes){const x=tx(n.t);if(x<kw||x>W)continue;const h=n.v*(vh-10*RD);c.fillStyle=n.s?'#fff':velCol(n.v);c.fillRect(x,H-h-2*RD,Math.max(2*RD,Math.min(6*RD,n.d*RL.pps*RD)),h);c.beginPath();c.arc(x+1*RD,H-h-2*RD,3*RD,0,6.283);c.fill()}
  /* keys */
  for(let m=mTop;m>=Math.max(0,mBot);m--){const y=my(m);c.fillStyle=isBlack(m)?'#1b1b20':'#ecebe4';c.fillRect(0,y,isBlack(m)?kw*.62:kw,rh-.5);if(!isBlack(m)){c.fillStyle='#c9c6bb';c.fillRect(0,y+rh-1,kw,1)}
    if(BUS.held.has(m)){c.fillStyle='#d4ad62';c.fillRect(0,y,kw,rh-.5)}if(m%12===0){c.fillStyle='#555';c.font=`600 ${Math.min(10*RD,rh*.8)}px sans-serif`;c.textAlign='right';c.fillText(nn(m),kw-4*RD,y+rh/2);c.textAlign='left'}}
  c.fillStyle='#8a8990';c.font=`${10*RD}px sans-serif`;c.fillText('Vel',6*RD,gh+14*RD);
  /* ruler */
  c.fillStyle='#15151b';c.fillRect(kw,0,W-kw,ru);c.fillStyle='#8a8990';c.font=`${11*RD}px sans-serif`;for(let t=Math.floor(t0/bar)*bar;t<t1;t+=bar){const x=tx(t);c.fillText(String(Math.round(t/bar)+1),x+3*RD,ru/2)}
  c.fillStyle='#0d0d11';c.fillRect(0,0,kw,ru);
  const ph=RL.play?rlPos():RL.cursor;const px=tx(ph);if(px>=kw){c.fillStyle='#fff';c.fillRect(px,0,1.5*RD,H);c.beginPath();c.moveTo(px-5*RD,0);c.lineTo(px+6*RD,0);c.lineTo(px+.75*RD,7*RD);c.fill()}
  const bb=ph/b;$('#rlTime').textContent=`${Math.floor(bb/4)+1}.${Math.floor(bb%4)+1}.${String(Math.floor((bb%1)*100)).padStart(2,'0')}`;
  $('#rlInfo').textContent=`${RL.name} · ${RL.notes.length} نوتة · ${RL.notes.filter(n=>n.s).length} محددة`}
const hitNote=(x,y)=>{for(let i=RL.notes.length-1;i>=0;i--){const n=RL.notes[i],nx=tx(n.t),w=Math.max(4,n.d*RL.pps*RD),ny=my(n.m);if(x>=nx&&x<=nx+w&&y>=ny&&y<ny+RL.rowH*RD)return {n,edge:x>nx+w-7*RD&&w>10*RD}}return null};
let RDG=null;
const pt=e=>{const r=rlCv.getBoundingClientRect();return {x:(e.clientX-r.left)*RD,y:(e.clientY-r.top)*RD}};
function addNotesAt(t,m,d){const v=+$('#rlVel').value/127;const iv=RL.stamp?CHORDS.find(c=>c[0]===RL.stamp)[1]:[0];const ns=iv.map(i=>({m:m+i,t,d,v}));ns.forEach(n=>{if(n.m<=127)RL.notes.push(n)});return ns}
rlCv.addEventListener('pointerdown',e=>{rlCv.focus();eng();const {x,y}=pt(e),H=rlCv.height,gh=H-VEL();rlCv.setPointerCapture(e.pointerId);
  if(x<KW()){if(y>RUL()&&y<gh){const m=ym(y);tone(m,0,.6);RDG={k:'none'}}return}
  if(y<RUL()){RL.cursor=Math.max(0,xt(x));if(RL.play){rlStop();rlPlay()}RDG={k:'seek'};rlDraw();return}
  if(y>gh){rlSnap();RDG={k:'vel'};rlVelAt(x,y);return}
  const t=Math.max(0,xt(x)),m=ym(y),h=hitNote(x,y);
  if(RL.tool==='hand'||e.button===1){RDG={k:'pan',x,y,x0:RL.x0,yt:RL.ytop};return}
  if(RL.tool==='erase'){rlSnap();if(h)RL.notes.splice(RL.notes.indexOf(h.n),1);RDG={k:'erase'};rlDraw();return}
  if(RL.tool==='slice'){if(h){rlSnap();const st=snapT(t);if(st>h.n.t+.01&&st<h.n.t+h.n.d-.01){const nd={...h.n,t:st,d:h.n.t+h.n.d-st,s:false};h.n.d=st-h.n.t;RL.notes.push(nd)}}rlDraw();return}
  if(RL.tool==='draw'||RL.tool==='paint'){if(h&&RL.tool==='draw'){rlSnap();RL.notes.splice(RL.notes.indexOf(h.n),1);rlDraw();return}rlSnap();RL.notes.forEach(n=>n.s=false);const st=RL.g?Math.floor(t/gridLen())*gridLen():t;const ns=addNotesAt(st,m,RL.lastLen||gridLen());ns.forEach(n=>n.s=true);tone(m,0,.35,.7);RDG={k:RL.tool==='draw'?'len':'paint',ns,st,last:st};rlDraw();return}
  /* select tool */
  if(h){if(!h.n.s){if(!e.shiftKey)RL.notes.forEach(n=>n.s=false);h.n.s=true}else if(e.shiftKey){h.n.s=false;rlDraw();return}rlSnap();const sel=RL.notes.filter(n=>n.s);
    RDG={k:h.edge?'resize':'move',x,y,t,m,h:h.n,orig:sel.map(n=>({n,t:n.t,m:n.m,d:n.d})),dup:e.altKey};if(!h.edge)tone(h.n.m,0,.3,h.n.v);rlDraw();return}
  if(!e.shiftKey)RL.notes.forEach(n=>n.s=false);RL.cursor=snapT(t);RDG={k:'box',x1:x,y1:y};RL.box={x1:x,y1:y,x2:x,y2:y};rlDraw()});
rlCv.addEventListener('pointermove',e=>{if(!RDG)return;const {x,y}=pt(e);const t=Math.max(0,xt(x));
  if(RDG.k==='pan'){RL.x0=Math.max(0,RDG.x0-(x-RDG.x)/(RL.pps*RD));RL.ytop=Math.max(20,Math.min(127,RDG.yt+Math.round((y-RDG.y)/(RL.rowH*RD))));rlDraw();return}
  if(RDG.k==='vel'){rlVelAt(x,y);return}if(RDG.k==='seek'){RL.cursor=Math.max(0,xt(x));rlDraw();return}
  if(RDG.k==='erase'){const h=hitNote(x,y);if(h){RL.notes.splice(RL.notes.indexOf(h.n),1);rlDraw()}return}
  if(RDG.k==='len'){const end=Math.max(RDG.st+gridLen()*.25,RL.g?Math.ceil(t/gridLen())*gridLen():t);RDG.ns.forEach(n=>n.d=end-RDG.st);RL.lastLen=end-RDG.st;rlDraw();return}
  if(RDG.k==='paint'){const gl=gridLen(),cell=Math.floor(t/gl)*gl;if(cell>RDG.last+1e-6){RDG.last=cell;const ns=addNotesAt(cell,ym(y),RL.lastLen||gl);ns.forEach(n=>n.s=true);tone(ym(y),0,.25,.6);rlDraw()}return}
  if(RDG.k==='box'){RL.box.x2=x;RL.box.y2=y;const a=xt(Math.min(RL.box.x1,x)),b2=xt(Math.max(RL.box.x1,x)),mt=ym(Math.min(RL.box.y1,y)),mb=ym(Math.max(RL.box.y1,y));RL.notes.forEach(n=>{if(!e.shiftKey)n.s=false;if(n.t<b2&&n.t+n.d>a&&n.m<=mt&&n.m>=mb)n.s=true});rlDraw();return}
  if(RDG.k==='move'){if(RDG.dup&&!RDG.duped){RDG.duped=true;RDG.orig.forEach(o=>RL.notes.push({...o.n,s:false}))}let dt=t-RDG.t;const nt=snapT(RDG.h.t+dt);dt=nt-RDG.orig.find(o=>o.n===RDG.h).t;const dm=ym(y)-RDG.m;
    RDG.orig.forEach(o=>{o.n.t=Math.max(0,o.t+dt);o.n.m=Math.max(0,Math.min(127,o.m+dm))});if(dm!==RDG.lastDm){RDG.lastDm=dm;tone(RDG.h.m,0,.2,.6)}rlDraw();return}
  if(RDG.k==='resize'){const o=RDG.orig.find(o=>o.n===RDG.h);const end=snapT(o.t+o.d+(t-RDG.t));const dd=Math.max(gridLen()*.25,end-o.t)-o.d;RDG.orig.forEach(q=>q.n.d=Math.max(.02,q.d+dd));RL.lastLen=RDG.h.d;rlDraw()}});
rlCv.addEventListener('pointerup',()=>{if(RDG&&RDG.k==='box'){RL.box=null;rlDraw()}if(RDG&&(RDG.k==='move'||RDG.k==='resize')&&RDG.orig.length===1)RL.lastLen=RDG.orig[0].n.d;RDG=null});
function rlVelAt(x,y){const H=rlCv.height,vh=VEL(),v=Math.max(.01,Math.min(1,(H-y-2*RD)/(vh-10*RD)));const sel=RL.notes.filter(n=>n.s);const near=RL.notes.filter(n=>Math.abs(tx(n.t)-x)<5*RD);(near.length?near:[]).forEach(n=>{if(!sel.length||n.s)n.v=v});rlDraw()}
rlCv.addEventListener('wheel',e=>{e.preventDefault();const {x}=pt(e);if(e.ctrlKey||e.metaKey){const at=xt(x),f=e.deltaY>0?.82:1.22;RL.pps=Math.max(8,Math.min(1200,RL.pps*f));RL.x0=Math.max(0,at-(x-KW())/(RL.pps*RD))}
  else if(e.altKey){RL.rowH=Math.max(6,Math.min(30,RL.rowH*(e.deltaY>0?.9:1.1)))}else if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)){RL.x0=Math.max(0,RL.x0+(e.deltaX||e.deltaY)/(RL.pps*RD)*1.2)}else{RL.ytop=Math.max(20,Math.min(127,RL.ytop+(e.deltaY>0?-2:2)))}rlDraw()},{passive:false});
/* functions */
const selN=()=>{const s=RL.notes.filter(n=>n.s);return s.length?s:RL.notes};
const RLOPS={
 undo(){if(!RL.undo.length)return;RL.redo.push(JSON.stringify(RL.notes));RL.notes=JSON.parse(RL.undo.pop())},redo(){if(!RL.redo.length)return;RL.undo.push(JSON.stringify(RL.notes));RL.notes=JSON.parse(RL.redo.pop())},
 zin(){RL.pps=Math.min(1200,RL.pps*1.4)},zout(){RL.pps=Math.max(8,RL.pps/1.4)},
 fit(){if(!RL.notes.length)return;const a=Math.min(...RL.notes.map(n=>n.t)),b=Math.max(...RL.notes.map(n=>n.t+n.d)),W=rlCv.width/RD-64;RL.x0=Math.max(0,a-.2);RL.pps=Math.max(8,W/(b-a+.6));const hi=Math.max(...RL.notes.map(n=>n.m)),lo=Math.min(...RL.notes.map(n=>n.m));const rows=(rlCv.height/RD-26-96)/RL.rowH;RL.ytop=Math.min(127,Math.max(hi+2,Math.round((hi+lo)/2+rows/2)))},
 all(){RL.notes.forEach(n=>n.s=true)},none(){RL.notes.forEach(n=>n.s=false)},rh(){RL.notes.forEach(n=>n.s=n.m>=60)},lh(){RL.notes.forEach(n=>n.s=n.m<60)},
 del(){rlSnap();RL.notes=RL.notes.filter(n=>!n.s)},
 dup(){const s=RL.notes.filter(n=>n.s);if(!s.length)return;rlSnap();const a=Math.min(...s.map(n=>n.t)),b=Math.max(...s.map(n=>n.t+n.d)),off=RL.g?Math.ceil((b-a)/(gridLen()*4))*gridLen()*4||b-a:b-a;s.forEach(n=>{n.s=false;RL.notes.push({...n,t:n.t+off,s:true})})},
 quant(){rlSnap();const k=+$('#rlQs').value/100;selN().forEach(n=>{n.t=Math.max(0,n.t+(snapT(n.t)-n.t)*k)})},
 quantEnd(){rlSnap();const g=gridLen();selN().forEach(n=>{n.d=Math.max(g,Math.round(n.d/g)*g)})},
 legato(){rlSnap();const s=selN().sort((a,b)=>a.t-b.t);s.forEach(n=>{const nx=s.find(o=>o.t>n.t+.01);if(nx)n.d=nx.t-n.t})},
 chop(){rlSnap();const g=gridLen(),add=[];selN().forEach(n=>{if(n.d<=g*1.01)return;const cnt=Math.floor(n.d/g+1e-6);for(let i=1;i<cnt;i++)add.push({...n,t:n.t+i*g,d:g});n.d=g});RL.notes.push(...add)},
 up1(){rlSnap();selN().forEach(n=>n.m=Math.min(127,n.m+1))},dn1(){rlSnap();selN().forEach(n=>n.m=Math.max(0,n.m-1))},up12(){rlSnap();selN().forEach(n=>n.m=Math.min(127,n.m+12))},dn12(){rlSnap();selN().forEach(n=>n.m=Math.max(0,n.m-12))},
 x2(){rlSnap();const s=selN(),a=Math.min(...s.map(n=>n.t));s.forEach(n=>{n.t=a+(n.t-a)*2;n.d*=2})},h2(){rlSnap();const s=selN(),a=Math.min(...s.map(n=>n.t));s.forEach(n=>{n.t=a+(n.t-a)/2;n.d/=2})},
 strum(){rlSnap();const s=selN().sort((a,b)=>a.t-b.t||a.m-b.m);let grp=[];const flush=()=>{grp.sort((a,b)=>a.m-b.m).forEach((n,i)=>{n.t+=i*.028;n.d=Math.max(.05,n.d-i*.028)});grp=[]};s.forEach(n=>{if(grp.length&&n.t-grp[0].t>.04)flush();grp.push(n)});flush()},
 human(){rlSnap();selN().forEach(n=>{n.t=Math.max(0,n.t+(Math.random()-.5)*.024);n.v=Math.max(.05,Math.min(1,n.v+(Math.random()-.5)*.12))})},
 arp(){const s=selN().sort((a,b)=>a.t-b.t||a.m-b.m);if(!s.length)return;rlSnap();const g=gridLen(),out=[];let grp=[];const flush=()=>{if(grp.length<2){out.push(...grp);grp=[];return}const t0=grp[0].t,end=Math.max(...grp.map(n=>n.t+n.d)),ps=grp.map(n=>n.m).sort((a,b)=>a-b),seq=[...ps,...ps.slice(1,-1).reverse()];let i=0;for(let t=t0;t<end-1e-6;t+=g){out.push({m:seq[i%seq.length],t,d:g*.95,v:grp[0].v,s:true});i++}grp=[]};
   s.forEach(n=>{if(grp.length&&n.t-grp[0].t>.04)flush();grp.push(n)});flush();RL.notes=RL.notes.filter(n=>!s.includes(n)).concat(out)},
 vset(){rlSnap();const v=+$('#rlVel').value/127;selN().forEach(n=>n.v=v)},vup(){rlSnap();selN().forEach(n=>n.v=Math.min(1,n.v*1.1))},vdn(){rlSnap();selN().forEach(n=>n.v=Math.max(.02,n.v*.9))},
 veven(){rlSnap();const s=selN(),m=s.reduce((a,n)=>a+n.v,0)/s.length;s.forEach(n=>n.v=n.v+(m-n.v)*.5)},
 vramp(){rlSnap();const s=selN().sort((a,b)=>a.t-b.t);if(s.length<2)return;const a=s[0].t,b=s[s.length-1].t,lo=.35,hi=.95;s.forEach(n=>n.v=lo+(hi-lo)*((n.t-a)/(b-a||1)))}};
document.querySelector('[data-ep="roll"]').addEventListener('click',e=>{const b=e.target.closest('[data-rl]');if(!b)return;RLOPS[b.dataset.rl]();rlDraw()});
$('#rlQs').oninput=e=>$('#rlQsV').textContent=e.target.value+'%';$('#rlVel').oninput=e=>$('#rlVelV').textContent=e.target.value;
addEventListener('keydown',e=>{if(curETab()!=='roll'||e.target.closest('input,select,textarea'))return;const k=e.key,mod=e.ctrlKey||e.metaKey;let done=true;
  if(k===' '){e.preventDefault();rlPlay()}else if(k==='Delete'||k==='Backspace')RLOPS.del();else if(mod&&k.toLowerCase()==='z')e.shiftKey?RLOPS.redo():RLOPS.undo();else if(mod&&k.toLowerCase()==='y')RLOPS.redo();else if(mod&&k.toLowerCase()==='a')RLOPS.all();else if(mod&&k.toLowerCase()==='d')RLOPS.dup();
  else if(mod&&k.toLowerCase()==='c'){const s=RL.notes.filter(n=>n.s);if(s.length){const a=Math.min(...s.map(n=>n.t));RL.clip=s.map(n=>({...n,t:n.t-a,s:false}));toast('انسخ '+s.length+' نوتة')}}
  else if(mod&&k.toLowerCase()==='v'){if(RL.clip){rlSnap();RL.notes.forEach(n=>n.s=false);RL.clip.forEach(n=>RL.notes.push({...n,t:n.t+RL.cursor,s:true}))}}
  else if(k==='ArrowUp'){rlSnap();selN().forEach(n=>n.m=Math.min(127,n.m+(e.shiftKey?12:1)))}else if(k==='ArrowDown'){rlSnap();selN().forEach(n=>n.m=Math.max(0,n.m-(e.shiftKey?12:1)))}
  else if(k==='ArrowRight'||k==='ArrowLeft'){rlSnap();const d=(k==='ArrowRight'?1:-1)*gridLen();RL.notes.filter(n=>n.s).forEach(n=>n.t=Math.max(0,n.t+d))}
  else{const t=TOOLS.find(t=>({b:'draw',p:'paint',s:'select',c:'slice',d:'erase',h:'hand'})[k.toLowerCase()]===t[0]);if(t&&!mod)$(`[data-tool="${t[0]}"]`).click();else done=false}
  if(done){e.preventDefault();rlDraw()}});
/* playback */
function rlPos(){const p=RL.play;const el=(performance.now()-p.w0)/1000;return p.loop?p.a+(el%Math.max(.01,p.b-p.a)):p.start+el}
function rlPlay(){if(RL.play){RL.cursor=rlPos();rlStop();return}eng();const sel=RL.notes.filter(n=>n.s);let a=RL.cursor,b=Math.max(0,...RL.notes.map(n=>n.t+n.d))+.3,loop=false;
  if(RL.loop){if(sel.length>0){a=Math.min(...sel.map(n=>n.t));b=Math.max(...sel.map(n=>n.t+n.d))}else{a=0}loop=true;const bar=beat()*4;a=Math.floor(a/bar)*bar;b=Math.ceil(b/bar)*bar;RL.loopA=a;RL.loopB=b}
  RL.play={start:a,w0:performance.now(),a,b,loop,next:a,ons:new Map(),tim:null};$('#rlPlay').textContent='⏸';
  RL.play.wNext=RL.play.w0/1000;
  const sched=()=>{const p=RL.play;if(!p)return;const nowW=performance.now()/1000,hor=nowW+.12;
    const play=(n,dly)=>{setTimeout(()=>{if(RL.play!==p)return;BUS.emit('on',n.m,n.v,'play');const k=Symbol();p.ons.set(k,n.m);setTimeout(()=>{p.ons.delete(k);BUS.emit('off',n.m,0,'play')},Math.max(30,n.d*1000))},Math.max(0,dly*1000))};
    let guard=0;while(p.wNext<hor-1e-6&&guard++<8){const segEnd=p.loop?p.b:Infinity,chunk=Math.min(hor-p.wNext,segEnd-p.next);if(chunk<=0){if(p.loop){p.next=p.a;continue}break}
      const from=p.next,to=from+chunk,wf=p.wNext;RL.notes.forEach(n=>{if(n.t>=from&&n.t<to)play(n,wf+(n.t-from)-nowW)});
      if(RL.metro){const bb=beat();for(let bt=Math.ceil(from/bb-1e-9)*bb;bt<to;bt+=bb){const acc=Math.round(bt/bb)%4===0;setTimeout(()=>{if(RL.play===p)click(AC.currentTime+.005,acc)},Math.max(0,(wf+(bt-from)-nowW)*1000))}}
      p.next=to;p.wNext+=chunk;if(p.loop&&p.next>=p.b-1e-9)p.next=p.a}
    if(!p.loop&&rlPos()>p.b){rlStop();RL.cursor=0;rlDraw();return}p.tim=setTimeout(sched,25)};sched();
  const tick=()=>{if(!RL.play)return;rlDraw();const t=rlPos(),W=rlCv.width;if(tx(t)>W*.92||tx(t)<KW())RL.x0=Math.max(0,t-(W*.1)/(RL.pps*RD));requestAnimationFrame(tick)};tick()}
function rlStop(){const p=RL.play;if(!p)return;RL.play=null;clearTimeout(p.tim);p.ons.forEach(m=>BUS.emit('off',m,0,'play'));$('#rlPlay').textContent='▶';rlDraw()}
$('#rlPlay').onclick=rlPlay;$('#rlStop').onclick=()=>{rlStop();RL.cursor=0;rlDraw()};$('#rlLoop').onclick=e=>{RL.loop=!RL.loop;e.target.classList.toggle('sel',RL.loop);if(RL.play){rlStop();rlPlay()}rlDraw()};$('#rlMetro').onclick=e=>{RL.metro=!RL.metro;e.target.classList.toggle('sel',RL.metro)};
/* record from MIDI into roll at cursor while playing */
BUS.on((type,a,b,src)=>{if(curETab()==='roll'&&(type==='on'||type==='off'))rlDraw()});
/* load/save */
function rlLoad(notes,name,ped,bpm){rlStop();RL.notes=notes.map(n=>({m:n.m,t:Math.max(0,n.t),d:Math.max(.02,n.d),v:Math.max(.02,Math.min(1,n.v??.7))}));RL.ped=ped||[];RL.name=name;RL.undo=[];RL.redo=[];RL.cursor=0;if(bpm){RL.bpm=bpm;$('#rlBpm').value=bpm}RLOPS.fit();rlResize()}
$('#rlOpen').onclick=()=>$('#rlFile').click();
$('#rlFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const ns=parseMidi(await f.arrayBuffer());const a=Math.min(...ns.map(n=>n.t));rlLoad(ns.map(n=>({...n,t:n.t-a})),f.name.replace(/\.midi?$/i,''))}catch(err){toast('ما قدرنا نقرا الملف')}};
$('#rlFromRec').onclick=()=>{const r=RECS.find(x=>x.id===$('#rlRec').value);if(!r)return;const p=perfFromEv(r.ev);rlLoad(p.notes,r.name,r.ev.filter(e=>e[1]===2))};
$('#rlFromSong').onclick=()=>{if(!SONG.notes.length){toast('افتح أغنية في الاستوديو أول');return}const a=Math.min(...SONG.notes.map(n=>n.t));rlLoad(SONG.notes.map(n=>({m:n.m,t:n.t-a,d:n.d,v:n.v})),SONG.name)};
$('#rlNew').onclick=()=>{rlLoad([],'جديد');RL.pps=120;RL.ytop=84;rlDraw();$('[data-tool="draw"]').click()};
function rlToRec(name){const ev=[];RL.notes.forEach(n=>{ev.push([Math.round(n.t*1000),1,n.m,Math.max(1,Math.round(n.v*127))],[Math.round((n.t+n.d)*1000),0,n.m,0])});(RL.ped||[]).forEach(p=>ev.push(p));ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const dur=ev.length?ev[ev.length-1][0]+300:0;return {id:'r'+Date.now(),name,dur,ev,inst:settingsSound.inst}}
$('#rlSave').onclick=()=>{if(!RL.notes.length){toast('ما فيه نوتات');return}const r=rlToRec(RL.name.replace(/ \(معدّل\)$/,'')+' (معدّل)');RECS.unshift(r);saveRecs();renderRecs();fillRecSelects();toast('انحفظ في تسجيلاتي ✓')};
$('#rlMid').onclick=()=>{if(!RL.notes.length)return;saveFile(RL.name+'.mid',makeMidi(rlToRec(RL.name)),'audio/midi')};
$('#rlStudio').onclick=()=>{if(!RL.notes.length)return;const ns=RL.notes.map(n=>({m:n.m,t:n.t+1,d:n.d,v:n.v,h:n.m<S.split?'L':'R'}));location.hash='#studio';setTimeout(()=>setSong(ns,RL.name),60)};
$('#rlWav').onclick=async()=>{if(!RL.notes.length)return;toast('أطلع الصوت…');const buf=await renderRecBuffer(rlToRec(RL.name));await aeLoadBuf(buf,RL.name);$('[data-etab="aud"]').click()};
document.addEventListener('etab',e=>{if(e.detail==='roll')setTimeout(rlResize,20)});
