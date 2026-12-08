/* ---------- colour picker: a colour map, a hue strip, the #hex number, swatches, recent colours and an eyedropper.
   It takes over every <input type="color"> in the app (also ones made later), so all colour choices look and work the same. ---------- */
const CPK={el:null,inp:null,h:0,s:0,v:0,orig:'',hex:'#000000'};
const cpkClamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function cpkRgb(h){h=String(h||'').trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(h))h=h.split('').map(c=>c+c).join('');if(!/^[0-9a-f]{6}$/i.test(h))return null;const n=parseInt(h,16);return [n>>16&255,n>>8&255,n&255]}
const cpkHex=(r,g,b)=>'#'+[r,g,b].map(x=>Math.round(cpkClamp(x,0,255)).toString(16).padStart(2,'0')).join('');
function cpkToHsv(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return [h,mx?d/mx:0,mx]}
function cpkFromHsv(h,s,v){const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return [(r+m)*255,(g+m)*255,(b+m)*255]}
const CPK_SW=['#ffb21e','#f5e3cc','#d4ad62','#ff7a1a','#e8453c','#ff5fa2','#b05cff','#5b7cff','#2fb4ff','#20c9a6','#5fd35b','#f4e04d','#ffffff','#9a948c','#3b3632','#000000'];
function cpkBuild(){if(CPK.el)return CPK.el;const el=document.createElement('div');el.className='cpk';el.dir='ltr';el.setAttribute('role','dialog');el.setAttribute('aria-label','اختيار لون');
  el.innerHTML=`<div class="cpkMap" tabindex="0" role="slider" aria-label="الدرجة والإضاءة"><i class="cpkDot"></i></div>
    <div class="cpkHue" tabindex="0" role="slider" aria-label="اللون" aria-valuemin="0" aria-valuemax="360"><i></i></div>
    <div class="cpkRow"><span class="cpkPrev" title="القديم ← الجديد"><b class="o"></b><b class="n"></b></span><input class="cpkHexIn" maxlength="7" spellcheck="false" autocomplete="off" aria-label="رقم اللون">${window.EyeDropper?'<button type="button" class="cpkEye" title="خذ لون من أي مكان في الشاشة" aria-label="قطّارة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5l5 5M17 2.5l4.5 4.5-3 3-4.5-4.5zM15 8l-9.5 9.5L4 21l3.5-1.5L17 10"/></svg></button>':''}</div>
    <div class="cpkSw" aria-label="ألوان جاهزة"></div><div class="cpkRec" aria-label="آخر ألوانك"></div>
    <div class="cpkFoot" dir="rtl"><button type="button" class="cpkCancel">رجّع</button><button type="button" class="cpkOk">تم</button></div>`;
  const map=el.querySelector('.cpkMap'),hue=el.querySelector('.cpkHue'),hexIn=el.querySelector('.cpkHexIn');
  const drag=(node,fn)=>{node.addEventListener('pointerdown',e=>{e.preventDefault();node.setPointerCapture(e.pointerId);node.focus();fn(e);const mv=ev=>fn(ev),up=()=>{node.removeEventListener('pointermove',mv);node.removeEventListener('pointerup',up);node.removeEventListener('pointercancel',up)};node.addEventListener('pointermove',mv);node.addEventListener('pointerup',up);node.addEventListener('pointercancel',up)})};
  drag(map,e=>{const r=map.getBoundingClientRect();CPK.s=cpkClamp((e.clientX-r.left)/r.width,0,1);CPK.v=1-cpkClamp((e.clientY-r.top)/r.height,0,1);cpkSet()});
  drag(hue,e=>{const r=hue.getBoundingClientRect();CPK.h=cpkClamp((e.clientX-r.left)/r.width,0,.9999)*360;cpkSet()});
  map.addEventListener('keydown',e=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!k)return;e.preventDefault();const st=e.shiftKey?.1:.02;CPK.s=cpkClamp(CPK.s+k[0]*st,0,1);CPK.v=cpkClamp(CPK.v+k[1]*st,0,1);cpkSet()});
  hue.addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1}[e.key];if(!k)return;e.preventDefault();CPK.h=(CPK.h+k*(e.shiftKey?15:2)+360)%360;cpkSet()});
  hexIn.addEventListener('input',()=>{const c=cpkRgb(hexIn.value);if(c){[CPK.h,CPK.s,CPK.v]=cpkToHsv(...c);cpkSet(true)}hexIn.classList.toggle('bad',!c&&hexIn.value.replace('#','').length>=3)});
  hexIn.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();cpkClose(true)}});
  hexIn.addEventListener('blur',()=>{hexIn.value=CPK.hex;hexIn.classList.remove('bad')});
  el.addEventListener('click',e=>{const sw=e.target.closest('[data-cpk]');if(sw){const c=cpkRgb(sw.dataset.cpk);if(c){[CPK.h,CPK.s,CPK.v]=cpkToHsv(...c);cpkSet()}}});
  el.querySelector('.cpkOk').onclick=()=>cpkClose(true);el.querySelector('.cpkCancel').onclick=()=>{const c=cpkRgb(CPK.orig);if(c){[CPK.h,CPK.s,CPK.v]=cpkToHsv(...c);cpkSet()}cpkClose(false)};
  const eye=el.querySelector('.cpkEye');if(eye)eye.onclick=async()=>{try{const r=await new EyeDropper().open();const c=cpkRgb(r.sRGBHex);if(c){[CPK.h,CPK.s,CPK.v]=cpkToHsv(...c);cpkSet()}}catch(e){}};
  el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();el.querySelector('.cpkCancel').click()}});
  CPK.el=el;return el}
function cpkSet(fromHex){const el=CPK.el,[r,g,b]=cpkFromHsv(CPK.h,CPK.s,CPK.v),hex=cpkHex(r,g,b);CPK.hex=hex;
  el.querySelector('.cpkMap').style.setProperty('--hue',`hsl(${CPK.h.toFixed(1)} 100% 50%)`);const dot=el.querySelector('.cpkDot');dot.style.left=CPK.s*100+'%';dot.style.top=(1-CPK.v)*100+'%';dot.style.background=hex;
  el.querySelector('.cpkHue i').style.left=CPK.h/360*100+'%';el.querySelector('.cpkHue').setAttribute('aria-valuenow',Math.round(CPK.h));el.querySelector('.cpkMap').setAttribute('aria-valuetext',hex);
  el.querySelector('.cpkPrev .n').style.background=hex;if(!fromHex)el.querySelector('.cpkHexIn').value=hex;
  if(CPK.inp&&CPK.inp.value!==hex){CPK.inp.value=hex;CPK.inp.dispatchEvent(new Event('input',{bubbles:true}))}}
function cpkRecent(){try{return (store.get('cpkRecent',[])||[]).filter(c=>cpkRgb(c)).slice(0,8)}catch(e){return []}}
function cpkOpen(inp){const el=cpkBuild();if(CPK.inp&&CPK.inp!==inp)cpkClose(true);CPK.inp=inp;CPK.orig=inp.value||'#000000';const c=cpkRgb(CPK.orig)||[0,0,0];[CPK.h,CPK.s,CPK.v]=cpkToHsv(...c);
  el.querySelector('.cpkPrev .o').style.background=CPK.orig;
  el.querySelector('.cpkSw').innerHTML=CPK_SW.map(c=>`<button type="button" data-cpk="${c}" style="background:${c}" aria-label="${c}"></button>`).join('');
  const rec=cpkRecent();el.querySelector('.cpkRec').innerHTML=rec.length?'<span>آخر ألوانك</span>'+rec.map(c=>`<button type="button" data-cpk="${c}" style="background:${c}" aria-label="${c}"></button>`).join(''):'';
  const host=inp.closest('dialog[open]')||document.body;if(el.parentNode!==host)host.appendChild(el);el.hidden=false;
  try{if(el.popover!==undefined&&!el.matches(':popover-open')){el.setAttribute('popover','manual');el.showPopover()}}catch(e){}
  cpkSet();const r=inp.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;let x=r.left+r.width/2-w/2,y=r.bottom+8;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-8);x=cpkClamp(x,8,innerWidth-w-8);el.style.left=x+'px';el.style.top=y+'px';
  setTimeout(()=>el.querySelector('.cpkMap').focus(),0)}
function cpkClose(keep){const el=CPK.el,inp=CPK.inp;if(!el||!inp)return;CPK.inp=null;try{if(el.matches(':popover-open'))el.hidePopover()}catch(e){}el.hidden=true;
  if(inp.value!==CPK.orig){inp.dispatchEvent(new Event('change',{bubbles:true}));if(keep){const rec=[inp.value,...cpkRecent().filter(c=>c.toLowerCase()!==inp.value.toLowerCase())].slice(0,8);try{store.set('cpkRecent',rec)}catch(e){}}}
  try{inp.focus({preventScroll:true})}catch(e){}}
document.addEventListener('click',e=>{const inp=e.target.closest&&e.target.closest('input[type="color"]');if(!inp||inp.disabled)return;e.preventDefault();if(CPK.inp===inp)cpkClose(true);else cpkOpen(inp)},true);
document.addEventListener('pointerdown',e=>{if(!CPK.inp||!CPK.el)return;if(CPK.el.contains(e.target)||e.target===CPK.inp)return;cpkClose(true)},true);
addEventListener('resize',()=>{if(CPK.inp)cpkClose(true)});
