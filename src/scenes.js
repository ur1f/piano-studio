/* ---------- painted animated scenes behind the piano (drawn here, sharp at any resolution) ---------- */
const SCNX={cache:{},drops:[],petals:[],shoot:null};
/* scenes are composed for the part you actually see: above the keyboard (or the whole picture when saved as an image) */
function sceneVH(){const v=(typeof S2X!=='undefined'&&S2X.vh)||(G&&G.kbTop>0?G.kbTop+Math.round((CH-G.kbTop)*.12):0)||CH*.82;return Math.round(Math.min(CH,v))}
function scnLayer(key,draw,clear){const VH=sceneVH(),k=key+CW+'x'+CH+'v'+VH;if(SCNX.cache[key]&&SCNX.cache[key]._k===k)return SCNX.cache[key];const o=document.createElement('canvas');o.width=CW;o.height=CH;const c=o.getContext('2d');if(!clear){c.fillStyle='#05050a';c.fillRect(0,0,CW,CH)}draw(c,CW,VH);o._k=k;SCNX.cache[key]=o;return o}
function srnd(seed){let s=seed;return ()=>(s=(s*16807)%2147483647)/2147483647}
function ridge(c,W,H,y0,amp,col,seed,rough){const r=srnd(seed);c.fillStyle=col;c.beginPath();c.moveTo(0,H);let y=y0;const pts=[];for(let x=0;x<=W+20;x+=W/90){y+=(r()-.5)*amp*rough;y=Math.max(y0-amp,Math.min(y0+amp*.4,y));pts.push([x,y])}
  pts.forEach(([x,yy],i)=>i?c.lineTo(x,yy):c.lineTo(0,yy));c.lineTo(W,H);c.closePath();c.fill()}
const SCENES={
 mountains(c,t){const o=scnLayer('mtn',(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#141b3a');g.addColorStop(.42,'#3d2f5c');g.addColorStop(.62,'#c06a6a');g.addColorStop(.75,'#f2b27a');g.addColorStop(1,'#2a1e33');c.fillStyle=g;c.fillRect(0,0,W,H);
    const sun=c.createRadialGradient(W*.62,H*.66,0,W*.62,H*.66,H*.32);sun.addColorStop(0,'rgba(255,226,170,.95)');sun.addColorStop(.12,'rgba(255,200,140,.55)');sun.addColorStop(1,'rgba(255,170,120,0)');c.fillStyle=sun;c.fillRect(0,0,W,H);
    [['rgba(92,62,110,.75)',.56,.1,3],['rgba(62,42,86,.85)',.62,.09,11],['rgba(40,28,62,.92)',.69,.08,23],['rgba(24,17,38,1)',.77,.07,41]].forEach(([col,y,a,s])=>ridge(c,W,H,H*y,H*a,col,s,.9));
    for(let i=0;i<3;i++){const m=c.createLinearGradient(0,H*(.6+i*.06),0,H*(.66+i*.06));m.addColorStop(0,'rgba(255,220,220,0)');m.addColorStop(.5,'rgba(255,225,225,.10)');m.addColorStop(1,'rgba(255,220,220,0)');c.fillStyle=m;c.fillRect(0,H*(.6+i*.06),W,H*.06)}});
  c.drawImage(o,0,0);const x=((t*12*DPR)%(CW*1.4))-CW*.2;const m=c.createLinearGradient(x,0,x+CW*.5,0);m.addColorStop(0,'rgba(255,230,230,0)');m.addColorStop(.5,'rgba(255,230,235,.07)');m.addColorStop(1,'rgba(255,230,230,0)');c.fillStyle=m;c.fillRect(0,CH*.58,CW,CH*.16)},
 rain(c,t){const o=scnLayer('rain',(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b1220');g.addColorStop(.7,'#16233a');g.addColorStop(1,'#0c1018');c.fillStyle=g;c.fillRect(0,0,W,H);const r=srnd(5);
    /* blurred city lights */
    for(let i=0;i<90;i++){const x=r()*W,y=H*(.45+r()*.4),rad=(8+r()*36)*DPR,hue=[38,200,330,48][i%4];const gl=c.createRadialGradient(x,y,0,x,y,rad);gl.addColorStop(0,`hsla(${hue},90%,70%,${.18+r()*.25})`);gl.addColorStop(1,`hsla(${hue},90%,60%,0)`);c.fillStyle=gl;c.fillRect(x-rad,y-rad,rad*2,rad*2)}
    ridge(c,W,H,H*.8,H*.06,'rgba(6,9,16,.9)',9,2.2)});
  c.drawImage(o,0,0);if(SCNX.drops.length<220){const r=Math.random;for(let i=0;i<220;i++)SCNX.drops.push({x:r(),y:r(),l:.02+r()*.05,s:.55+r()*.6,a:.08+r()*.22})}
  c.lineCap='round';SCNX.drops.forEach(d=>{const y=((d.y+t*d.s)%1.1)-.05,x=(d.x+y*.08)%1;c.strokeStyle=`rgba(200,220,255,${d.a})`;c.lineWidth=1.1*DPR;c.beginPath();c.moveTo(x*CW,y*CH);c.lineTo((x+.01)*CW,(y+d.l)*CH);c.stroke()})},
 stars(c,t){const o=scnLayer('stars',(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#03040c');g.addColorStop(.7,'#0b1030');g.addColorStop(1,'#151432');c.fillStyle=g;c.fillRect(0,0,W,H);const r=srnd(13);
    c.save();c.translate(W*.5,H*.45);c.rotate(-.5);for(let i=0;i<1600;i++){const x=(r()-.5)*W*1.6,y=(r()-.5)*H*.22*(1+Math.abs(x)/W);c.fillStyle=`rgba(${200+r()*55|0},${200+r()*40|0},255,${r()*.5})`;c.fillRect(x,y,DPR*(r()<.05?1.6:.8),DPR*(r()<.05?1.6:.8))}
    const band=c.createLinearGradient(0,-H*.16,0,H*.16);band.addColorStop(0,'rgba(120,110,200,0)');band.addColorStop(.5,'rgba(170,150,230,.16)');band.addColorStop(1,'rgba(120,110,200,0)');c.fillStyle=band;c.fillRect(-W,-H*.16,W*2,H*.32);c.restore();
    for(let i=0;i<500;i++){c.fillStyle=`rgba(255,255,255,${.2+r()*.7})`;c.beginPath();c.arc(r()*W,r()*H*.85,(r()*1.1+.2)*DPR,0,6.283);c.fill()}
    ridge(c,W,H,H*.86,H*.05,'#05060c',31,1.6)});
  c.drawImage(o,0,0);if(!SCNX.shoot||t>SCNX.shoot.t+1.2){if(Math.random()<.004)SCNX.shoot={t,x:Math.random()*.7+.1,y:Math.random()*.3}}else{const p=(t-SCNX.shoot.t)/1.2,x=(SCNX.shoot.x+p*.25)*CW,y=(SCNX.shoot.y+p*.12)*CH;const g=c.createLinearGradient(x,y,x-CW*.08,y-CH*.04);g.addColorStop(0,`rgba(255,255,255,${.9*(1-p)})`);g.addColorStop(1,'rgba(255,255,255,0)');c.strokeStyle=g;c.lineWidth=2*DPR;c.beginPath();c.moveTo(x,y);c.lineTo(x-CW*.08,y-CH*.04);c.stroke()}},
 sakura(c,t){const o=scnLayer('sakura',(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#2b2a5e');g.addColorStop(.45,'#7a5b9a');g.addColorStop(.75,'#f0a6b8');g.addColorStop(1,'#ffd9c9');c.fillStyle=g;c.fillRect(0,0,W,H);
    const sun=c.createRadialGradient(W*.25,H*.72,0,W*.25,H*.72,H*.4);sun.addColorStop(0,'rgba(255,245,230,.9)');sun.addColorStop(.15,'rgba(255,220,210,.4)');sun.addColorStop(1,'rgba(255,200,200,0)');c.fillStyle=sun;c.fillRect(0,0,W,H);
    ridge(c,W,H,H*.8,H*.05,'rgba(90,60,110,.55)',3,1.2);ridge(c,W,H,H*.87,H*.04,'rgba(50,34,70,.85)',8,1.4);
    /* a branch of blossoms from the corner */
    const r=srnd(21);c.strokeStyle='#2a1d2e';c.lineWidth=10*DPR;c.lineCap='round';c.beginPath();c.moveTo(W*1.02,H*.05);c.quadraticCurveTo(W*.8,H*.12,W*.62,H*.08);c.stroke();c.lineWidth=5*DPR;c.beginPath();c.moveTo(W*.8,H*.11);c.quadraticCurveTo(W*.74,H*.22,W*.68,H*.25);c.stroke();
    for(let i=0;i<260;i++){const a=r(),x=W*(.6+.42*a)+(r()-.5)*W*.06,y=H*(.04+.2*r()*(1-a*.4));c.fillStyle=`rgba(255,${180+r()*40|0},${205+r()*30|0},${.5+r()*.45})`;c.beginPath();c.arc(x,y,(3+r()*5)*DPR,0,6.283);c.fill()}});
  c.drawImage(o,0,0);if(SCNX.petals.length<70){const r=Math.random;for(let i=0;i<70;i++)SCNX.petals.push({x:.55+r()*.5,y:r(),s:.04+r()*.06,w:r()*6.28,z:.6+r()*.8})}
  SCNX.petals.forEach(p=>{const y=((p.y+t*p.s)%1.1)-.05,x=((p.x-t*p.s*.9+Math.sin(t*.8+p.w)*.03)%1+1)%1;c.save();c.translate(x*CW,y*CH);c.rotate(t*.9+p.w);c.fillStyle='rgba(255,198,214,.85)';c.beginPath();c.ellipse(0,0,4.5*DPR*p.z,2.6*DPR*p.z,0,0,6.283);c.fill();c.restore()})}};
Object.assign(BGS,{mountains:['جبال وقت الغروب','linear-gradient(#141b3a,#3d2f5c 40%,#c06a6a 62%,#f2b27a)'],rain:['مطر الليل','linear-gradient(#0b1220,#16233a)'],stars:['درب التبانة','radial-gradient(#151432,#03040c)'],sakura:['ساكورا (أنمي)','linear-gradient(#2b2a5e,#7a5b9a 45%,#f0a6b8 75%,#ffd9c9)']});
window.SCENES=SCENES;
Object.assign(NPRESETS,{
 dusk:{n:'غروب الجبال',noteStyle:'glass',c1:'#ffd29a',c2:'#d9a7ff',colorMode:'hands',bg:'mountains',glow:true,glowI:50,hitFx:'beam',parts:true,round:8,noteW:78,fadeTop:true,reflect:true},
 rainy:{n:'ليلة مطر',noteStyle:'soft',c1:'#9fd3ff',c2:'#ffc98a',colorMode:'hands',bg:'rain',glow:true,glowI:60,hitFx:'ring',parts:false,round:6,noteW:72,fadeTop:true,reflect:true},
 galaxy:{n:'درب التبانة',noteStyle:'crystal',c1:'#c9d6ff',c2:'#ffb7e6',colorMode:'pitch',bg:'stars',glow:true,glowI:70,hitFx:'spark',parts:true,round:6,noteW:74,fadeTop:true},
 sakura:{n:'ساكورا',noteStyle:'capsule',c1:'#ffb3c7',c2:'#b7a6ff',colorMode:'hands',bg:'sakura',glow:true,glowI:35,hitFx:'flash',parts:true,round:18,noteW:70,fadeTop:false,kbStyle:'sketch'}});
try{drawBgBtns();drawNoteUI&&drawNoteUI()}catch(e){}
