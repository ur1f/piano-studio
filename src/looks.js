/* ---------- creative looks: new note shapes, new hit effects, "touches" (piano-like fade, width by touch, melody line,
   bar lines, downbeat pulse, ambient light), colour modes, and look tools (surprise me, colours from your background,
   save/share your own look). Nothing here changes a setting by itself; every new option starts off. ---------- */
const frac=x=>x-Math.floor(x),hsh=(a,b=0)=>frac(Math.sin(a*12.9898+b*78.233)*43758.5453);
const LKS={spd:170,song:false,st:0};
const NSHAPES={};window.NSHAPES=NSHAPES;
function gemPath(c,x,y,w,h,ch){const cx=x+w/2;c.beginPath();c.moveTo(cx,y);c.lineTo(x+w,y+ch);c.lineTo(x+w,y+h-ch);c.lineTo(cx,y+h);c.lineTo(x,y+h-ch);c.lineTo(x,y+ch);c.closePath()}
function star4(c,x,y,r,col){if(r<=.5)return;c.fillStyle=col;c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r);c.fill()}
/* جوهرة: faceted gem that catches the light, with a sparkle that comes and goes */
NSHAPES.gem=(c,bx,y,bw,h,col,o)=>{const k=o.sc,ch=Math.min(bw*.5,h*.32),cx=bx+bw/2,iw=bw*.2;
  if(o.glow>0){c.save();c.globalAlpha*=.32*o.glow;c.fillStyle=col;gemPath(c,bx-3*k,y-3*k,bw+6*k,h+6*k,ch+3*k);c.fill();c.restore()}
  c.fillStyle=shade(col,.32);c.beginPath();c.moveTo(cx,y);c.lineTo(bx,y+ch);c.lineTo(bx,y+h-ch);c.lineTo(cx,y+h);c.closePath();c.fill();
  c.fillStyle=shade(col,-.28);c.beginPath();c.moveTo(cx,y);c.lineTo(bx+bw,y+ch);c.lineTo(bx+bw,y+h-ch);c.lineTo(cx,y+h);c.closePath();c.fill();
  if(h>ch*2.2){c.fillStyle=col;c.beginPath();c.moveTo(cx,y+ch*.55);c.lineTo(cx+iw,y+ch*1.15);c.lineTo(cx+iw,y+h-ch*1.15);c.lineTo(cx,y+h-ch*.55);c.lineTo(cx-iw,y+h-ch*1.15);c.lineTo(cx-iw,y+ch*1.15);c.closePath();c.fill()}
  c.fillStyle=hexA(shade(col,.65),.8);c.beginPath();c.moveTo(cx,y);c.lineTo(bx,y+ch);c.lineTo(cx-iw,y+ch*1.15);c.lineTo(cx,y+ch*.55);c.closePath();c.fill();
  c.fillStyle=hexA(shade(col,-.5),.55);c.beginPath();c.moveTo(cx,y+h);c.lineTo(bx+bw,y+h-ch);c.lineTo(cx+iw,y+h-ch*1.15);c.lineTo(cx,y+h-ch*.55);c.closePath();c.fill();
  c.strokeStyle=hexA(shade(col,.7),.85);c.lineWidth=1*k;gemPath(c,bx,y,bw,h,ch);c.stroke();
  const tw=(Math.sin(T()*2.6+(o.m||0)*1.7)+1)/2;if(h>bw*1.1&&tw>.5)star4(c,bx+bw*.3,y+ch*1.2,bw*.34*(tw-.5)*2,'rgba(255,255,255,.95)')};
/* موجة الصوت: the note drawn as its own sound wave: higher notes ripple faster, loud notes swing wider, and it dies away like a real string */
NSHAPES.wave=(c,bx,y,bw,h,col,o)=>{if(o.up&&!o._f){c.save();c.translate(0,2*y+h);c.scale(1,-1);NSHAPES.wave(c,bx,y,bw,h,col,{...o,_f:1});c.restore();return}const k=o.sc,cx=bx+bw/2,m=o.m??60,v=o.v??.7,yb=y+h,A0=bw*.5*(.45+.55*Math.min(1,v/.85)),cyc=(.45+(m-21)/87*1.6)/(26*k),ph=T()*7,step=Math.max(1.5,2*k),tau=h*.9+40*k;
  const env=yy=>A0*Math.exp(-(yb-yy)/tau);c.save();
  const g=c.createLinearGradient(0,yb,0,y);g.addColorStop(0,hexA(col,.3));g.addColorStop(1,hexA(col,.03));c.fillStyle=g;c.beginPath();
  for(let yy=yb;yy>=y;yy-=step)c.lineTo(cx-env(yy),yy);for(let yy=y;yy<=yb;yy+=step)c.lineTo(cx+env(yy),yy);c.closePath();c.fill();
  c.globalCompositeOperation=o.light?'source-over':'lighter';c.lineJoin='round';c.beginPath();
  for(let yy=yb;yy>=y;yy-=step){const xx=cx+env(yy)*Math.sin((yb-yy)*cyc*6.283+ph);yy===yb?c.moveTo(xx,yy):c.lineTo(xx,yy)}
  if(o.glow>0){c.lineWidth=Math.max(2,5*k);c.strokeStyle=hexA(col,.2*o.glow);c.stroke()}
  c.lineWidth=Math.max(1,1.6*k);c.strokeStyle=hexA(o.light?shade(col,-.35):shade(col,.4),.95);c.stroke();
  c.globalCompositeOperation='source-over';c.fillStyle=hexA(col,.45);c.fillRect(cx-.5*k,y,1*k,h);c.restore()};
/* مذنّب: a bright head that lands on the key and a glowing tail behind it */
NSHAPES.comet=(c,bx,y,bw,h,col,o)=>{if(o.up&&!o._f){c.save();c.translate(0,2*y+h);c.scale(1,-1);NSHAPES.comet(c,bx,y,bw,h,col,{...o,_f:1});c.restore();return}const k=o.sc,cx=bx+bw/2,yb=y+h,v=o.v??.7,R=bw*.5*(.75+.4*Math.min(1,v/.85)),m=o.m||0;c.save();c.globalCompositeOperation=o.light?'source-over':'lighter';
  const g=c.createLinearGradient(0,yb,0,y);g.addColorStop(0,hexA(col,.85));g.addColorStop(.35,hexA(col,.32));g.addColorStop(1,hexA(col,0));c.fillStyle=g;
  c.beginPath();c.moveTo(cx-R*.9,yb-R*.35);c.quadraticCurveTo(cx-R*.25,y+h*.45,cx,y);c.quadraticCurveTo(cx+R*.25,y+h*.45,cx+R*.9,yb-R*.35);c.closePath();c.fill();
  if(h>R*2){const g2=c.createLinearGradient(0,yb,0,y+h*.3);g2.addColorStop(0,'rgba(255,255,255,.85)');g2.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g2;c.fillRect(cx-R*.1,y+h*.3,R*.2,h*.7)}
  const hy=yb-R*.45,hg=c.createRadialGradient(cx,hy,0,cx,hy,R*1.5);hg.addColorStop(0,'rgba(255,255,255,1)');hg.addColorStop(.22,hexA(shade(col,.5),.95));hg.addColorStop(.6,hexA(col,.3));hg.addColorStop(1,hexA(col,0));c.fillStyle=hg;c.beginPath();c.arc(cx,hy,R*1.5,0,6.283);c.fill();
  if(h>R*3)for(let i=0;i<4;i++){const f=hsh(m,i),yy=yb-h*(.18+.7*f),xx=cx+(hsh(m+9,i)-.5)*R*.9,tw=(Math.sin(T()*9+i*2+m)+1)/2;c.fillStyle=`rgba(255,255,255,${.2+.6*tw})`;c.beginPath();c.arc(xx,yy,(.7+1.2*tw)*k,0,6.283);c.fill()}
  c.restore()};
/* زخرفة: an eight-point star lattice inside the note, framed in gold, the pattern travels with the note */
const ZPAT=new Map();
function zTile(c,col,s){const S2=Math.max(8,Math.round(s)),key=col+'|'+S2;let p=ZPAT.get(key);if(p)return p;const t=document.createElement('canvas');t.width=t.height=S2;const g=t.getContext('2d');
  g.fillStyle=col;g.fillRect(0,0,S2,S2);const line=hexA(shade(col,.6),.9),dark=hexA(shade(col,-.38),.6);
  const star=(x,y,r)=>{g.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8-Math.PI/2,rr=i%2?r*.56:r;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath()};
  g.lineWidth=Math.max(1,S2/20);g.strokeStyle=line;star(S2/2,S2/2,S2*.34);g.fillStyle=dark;g.fill();g.stroke();
  [[0,0],[S2,0],[0,S2],[S2,S2]].forEach(([x,y])=>{star(x,y,S2*.2);g.fillStyle=hexA(shade(col,.25),.6);g.fill();g.stroke()});
  g.beginPath();g.moveTo(S2/2,0);g.lineTo(S2/2,S2*.16);g.moveTo(S2/2,S2);g.lineTo(S2/2,S2*.84);g.moveTo(0,S2/2);g.lineTo(S2*.16,S2/2);g.moveTo(S2,S2/2);g.lineTo(S2*.84,S2/2);g.stroke();
  p=c.createPattern(t,'repeat');ZPAT.set(key,p);if(ZPAT.size>80)ZPAT.delete(ZPAT.keys().next().value);return p}
NSHAPES.zellige=(c,bx,y,bw,h,col,o)=>{const k=o.sc,r=Math.min(o.r,bw/2),s=Math.max(9,bw*.92),p=zTile(c,col,s);try{p.setTransform(new DOMMatrix([1,0,0,1,bx+bw/2-s/2,y+h]))}catch(e){}
  if(o.glow>0){c.save();c.globalAlpha*=.3*o.glow;c.fillStyle=col;rr(c,bx-3*k,y-3*k,bw+6*k,h+6*k,r+3*k);c.fill();c.restore()}
  c.fillStyle=p;rr(c,bx,y,bw,h,r);c.fill();const gold=o.light?shade(col,-.5):mix(shade(col,.45),'#f3d48a',.6);c.strokeStyle=gold;c.lineWidth=1.6*k;c.stroke();
  if(h>9*k&&bw>9*k){c.strokeStyle=hexA(gold,.5);c.lineWidth=.8*k;rr(c,bx+2.6*k,y+2.6*k,bw-5.2*k,h-5.2*k,Math.max(0,r-2*k));c.stroke()}};
/* بكسل: an 8-bit block with stepped corners, a lit edge and a shaded edge */
NSHAPES.pixel=(c,bx,y,bw,h,col,o)=>{const P=Math.max(2,Math.round(bw/5)),x0=Math.round(bx),y0=Math.round(y),W=Math.max(3*P,Math.round(bw)),H=Math.max(3*P,Math.round(h));
  if(o.glow>0){c.save();c.globalAlpha*=.25*o.glow;c.fillStyle=col;c.fillRect(x0-P,y0-P,W+2*P,H+2*P);c.restore()}
  c.fillStyle=shade(col,-.6);c.fillRect(x0+P,y0,W-2*P,H);c.fillRect(x0,y0+P,W,H-2*P);
  c.fillStyle=col;c.fillRect(x0+P,y0+P,W-2*P,H-2*P);
  c.fillStyle=shade(col,.5);c.fillRect(x0+P,y0+P,P,H-2*P);c.fillRect(x0+P,y0+P,W-2*P,P);
  c.fillStyle=shade(col,-.28);c.fillRect(x0+W-2*P,y0+2*P,P,H-3*P);c.fillRect(x0+2*P,y0+H-2*P,W-3*P,P);
  /* brick rows like an old console sprite, anchored to the note so they ride down with it */
  c.fillStyle=hexA(shade(col,-.45),.55);for(let yy=y0+H-2*P;yy>y0+2*P;yy-=2*P)c.fillRect(x0+2*P,yy,W-4*P,Math.max(1,P*.34));
  if(H>8*P){c.fillStyle=hexA(shade(col,-.25),.8);for(let r=0;r<2;r++){const yy=y0+H-(3+r*2)*P;for(let xx=x0+2*P+(r&1?P:0);xx<x0+W-2*P;xx+=2*P)c.fillRect(xx,yy,P*.6,P*.6)}}};
/* طباشير: chalk dust on a board, rough hand-drawn edges */
let CHALK=null;const CHP=new Map();
function chalkTex(){if(CHALK)return CHALK;const t=document.createElement('canvas');t.width=t.height=96;const g=t.getContext('2d'),id=g.createImageData(96,96);let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<id.data.length;i+=4){const q=r();id.data[i]=id.data[i+1]=id.data[i+2]=255;id.data[i+3]=q<.55?150+r()*105:q<.82?r()*120:0}g.putImageData(id,0,0);CHALK=t;return t}
function chalkPat(c,col){let p=CHP.get(col);if(p)return p;const t=document.createElement('canvas');t.width=t.height=96;const g=t.getContext('2d');g.drawImage(chalkTex(),0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,96,96);p=c.createPattern(t,'repeat');CHP.set(col,p);if(CHP.size>48)CHP.delete(CHP.keys().next().value);return p}
NSHAPES.chalk=(c,bx,y,bw,h,col,o)=>{const k=o.sc,cc=o.light?shade(col,-.25):mix(col,'#ffffff',.38),p=chalkPat(c,cc),m=o.m||0;try{p.setTransform(new DOMMatrix([1,0,0,1,bx,y+h]))}catch(e){}
  c.fillStyle=p;rr(c,bx,y,bw,h,Math.min(o.r,bw/2));c.fill();c.strokeStyle=hexA(cc,.85);c.lineWidth=1.3*k;c.lineJoin='round';
  const st=Math.max(7*k,9),j=i=>(hsh(m,i)-.5)*1.8*k;let i=0;c.beginPath();c.moveTo(bx+j(i++),y+h);for(let yy=y+h-st;yy>y;yy-=st)c.lineTo(bx+j(i++),yy);c.lineTo(bx+j(i++),y);c.lineTo(bx+bw+j(i++),y);
  for(let yy=y+st;yy<y+h;yy+=st)c.lineTo(bx+bw+j(i++),yy);c.lineTo(bx+bw+j(i++),y+h);c.closePath();c.stroke()};
/* هولوغرام: see-through light with moving scanlines, a split colour edge, a flicker and a rare glitch */
const HSCAN=new Map();
function scanPat(c,col,k){const s=Math.max(3,Math.round(3*k)),key=col+'|'+s;let p=HSCAN.get(key);if(p)return p;const t=document.createElement('canvas');t.width=2;t.height=s;const g=t.getContext('2d');g.fillStyle=hexA(col,.36);g.fillRect(0,0,2,Math.max(1,Math.round(s/2)));p=c.createPattern(t,'repeat');HSCAN.set(key,p);return p}
NSHAPES.holo=(c,bx,y,bw,h,col,o)=>{const k=o.sc,r=Math.min(o.r,bw/2),t=T(),m=o.m||0,fl=.84+.16*Math.sin(t*23+m*3.1),gl=hsh(Math.floor(t*8),m)>.965?(hsh(t*50,m)-.5)*6*k:0,X=bx+gl;
  c.save();c.globalAlpha*=fl;c.fillStyle=hexA(col,.16);rr(c,X,y,bw,h,r);c.fill();const p=scanPat(c,col,k);try{p.setTransform(new DOMMatrix([1,0,0,1,0,(t*30*k)%(6*k)]))}catch(e){}c.fillStyle=p;c.fill();
  c.globalCompositeOperation=o.light?'source-over':'lighter';c.lineWidth=1.3*k;c.strokeStyle='rgba(0,255,255,.5)';rr(c,X-1.5*k,y,bw,h,r);c.stroke();c.strokeStyle='rgba(255,0,200,.45)';rr(c,X+1.5*k,y,bw,h,r);c.stroke();
  c.strokeStyle=hexA(shade(col,.6),.95);c.lineWidth=1*k;rr(c,X,y,bw,h,r);c.stroke();const e=Math.min(h,9*k),g=c.createLinearGradient(0,y+h-e,0,y+h);g.addColorStop(0,hexA(col,0));g.addColorStop(1,'rgba(255,255,255,.6)');c.fillStyle=g;c.fillRect(X,y+h-e,bw,e);c.restore()};
/* سائل: a living drop with wobbling sides and a drip at the bottom */
NSHAPES.liquid=(c,bx,y,bw,h,col,o)=>{const k=o.sc,t=T(),m=o.m||0,cx=bx+bw/2,hw=bw/2,yb=y+h;c.save();
  const g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,shade(col,-.25));g.addColorStop(.35,shade(col,.28));g.addColorStop(1,shade(col,-.38));c.fillStyle=g;
  if(h<bw*1.4){c.beginPath();c.ellipse(cx,yb-h/2,hw,Math.max(hw*.6,h/2),0,0,6.283);if(o.glow>0){c.strokeStyle=hexA(col,.22*o.glow);c.lineWidth=7*k;c.stroke()}c.fill();c.restore();return}
  const st=Math.max(4*k,6),wob=yy=>Math.sin((yb-yy)/(14*k)+t*3+m)*bw*.07+Math.sin((yb-yy)/(5*k)-t*5+m*2)*bw*.02,dr=hw*.3*(1+.25*Math.sin(t*2+m));
  c.beginPath();c.moveTo(cx-hw*.8,y+hw*.6);for(let yy=y+hw*.6;yy<yb-hw*.5;yy+=st)c.lineTo(cx-hw+wob(yy),yy);
  c.quadraticCurveTo(cx-hw*1.02,yb,cx-hw*.25,yb);c.quadraticCurveTo(cx,yb+dr*1.6,cx+hw*.25,yb);c.quadraticCurveTo(cx+hw*1.02,yb,cx+hw+wob(yb-hw*.5),yb-hw*.5);
  for(let yy=yb-hw*.5;yy>y+hw*.6;yy-=st)c.lineTo(cx+hw+wob(yy),yy);c.quadraticCurveTo(cx+hw*.8,y,cx,y);c.quadraticCurveTo(cx-hw*.8,y,cx-hw*.8,y+hw*.6);c.closePath();
  if(o.glow>0){c.strokeStyle=hexA(col,.22*o.glow);c.lineWidth=8*k;c.stroke()}c.fill();
  c.strokeStyle='rgba(255,255,255,.42)';c.lineWidth=Math.max(1,bw*.09);c.lineCap='round';c.beginPath();let f=true;for(let yy=y+hw;yy<yb-hw;yy+=st){const xx=cx-hw*.45+wob(yy)*.6;f?c.moveTo(xx,yy):c.lineTo(xx,yy);f=false}c.stroke();c.restore()};
Object.assign(NSTYLES,{gem:'جوهرة',wave:'موجة الصوت',comet:'مذنّب',zellige:'زخرفة',pixel:'بكسل 8-بت',chalk:'طباشير',holo:'هولوغرام',liquid:'سائل'});

/* ---------- touches ---------- */
Object.entries({decay:0,velW:false,melLine:false,barLines:false,pulse:false,ambient:0}).forEach(([k,v])=>{DEF[k]=v;if(S[k]===undefined)S[k]=v});
const NO_DECAY=new Set(['comet','wave','ribbon','neon','holo','glass']);
const LKA={r:0,g:0,b:0,i:0,x:.5};
function songPulse(t){const M=SONG.meas;if(!M||M.length<2)return 0;let lo=0,hi=M.length-1;if(t<M[0])return 0;while(lo<hi){const md=(lo+hi+1)>>1;if(M[md]<=t)lo=md;else hi=md-1}return Math.exp(-(t-M[lo])*5.5)}
window.LK={
  afterBg(c,now,dt,light){LKS.st=SONG.time-avLag();LKP.v=S.pulse&&SONG.notes.length&&SONG.playing?songPulse(LKS.st):0;if(!(S.ambient>0)||light)return;
    let r=0,g=0,b=0,n=0,xs=0;const add=(m,col)=>{if(!col||col[0]!=='#'||m<G.lo||m>G.hi)return;const v=parseInt(col.slice(1),16);r+=v>>16;g+=v>>8&255;b+=v&255;xs+=G.x[m];n++};
    live.forEach((v,m)=>add(m,v.col));SONG.sounding.forEach((v,m)=>songLit(m)&&add(m,colOf(m,.7,SONG.keyH&&SONG.keyH.get(m))));
    const k=Math.min(1,dt*5);LKA.i+=((n?Math.min(1,n/5):0)-LKA.i)*k;if(n){LKA.r+=(r/n-LKA.r)*k;LKA.g+=(g/n-LKA.g)*k;LKA.b+=(b/n-LKA.b)*k;LKA.x+=(xs/n/CW-LKA.x)*k}
    if(LKA.i<.01)return;const a=.34*LKA.i*S.ambient/100,cx=LKA.x*CW,gr=c.createRadialGradient(cx,G.kbTop,0,cx,G.kbTop,CW*.6);const rgb=`${LKA.r|0},${LKA.g|0},${LKA.b|0}`;
    gr.addColorStop(0,`rgba(${rgb},${a})`);gr.addColorStop(.45,`rgba(${rgb},${a*.35})`);gr.addColorStop(1,`rgba(${rgb},0)`);c.save();c.globalCompositeOperation='lighter';c.fillStyle=gr;c.fillRect(0,0,CW,G.kbTop);c.restore()},
  beforeNotes(c,song,spd,light){LKS.spd=spd;LKS.song=song;if(!(S.barLines&&song&&SONG.meas&&SONG.meas.length))return;const {kbTop,sc}=G,st=LKS.st,M=SONG.meas;
    c.save();c.font=`600 ${Math.max(10,11*sc*1.4)}px "IBM Plex Sans Arabic",sans-serif`;c.textBaseline='bottom';c.textAlign='left';
    for(let i=0;i<M.length;i++){const y=kbTop-(M[i]-st)*spd;if(y>kbTop+2)continue;if(y<-20)break;c.fillStyle=light?'rgba(0,0,0,.14)':'rgba(255,255,255,.12)';c.fillRect(0,y,CW,Math.max(1,sc));c.fillStyle=light?'rgba(0,0,0,.45)':'rgba(255,255,255,.5)';c.fillText(String(i+1),6*sc,y-2*sc)}c.restore()},
  afterNotes(c,song,spd,light){if(!(S.melLine&&song))return;const {kbTop,x,w,ww,sc}=G,st=LKS.st,end=st+kbTop/spd,N=SONG.notes;let lo=0,hi=N.length;while(lo<hi){const md=(lo+hi)>>1;if(N[md].t<st-.4)lo=md+1;else hi=md}
    const grp=new Map();let anyR=false;for(let i=lo;i<N.length&&N[i].t<=end;i++){if(N[i].h==='R'){anyR=true;break}}
    for(let i=lo;i<N.length&&N[i].t<=end;i++){const n=N[i];if(anyR&&n.h!=='R')continue;if(n.m<G.lo||n.m>G.hi)continue;const kk=Math.round(n.t*16),cur=grp.get(kk);if(!cur||n.m>cur.m)grp.set(kk,n)}
    const pts=[...grp.values()].sort((a,b)=>a.t-b.t).map(n=>[x[n.m]+(isBlack(n.m)?w[n.m]:ww)/2,kbTop-(n.t-st)*spd]);if(pts.length<2)return;
    c.save();c.beginPath();c.rect(0,0,CW,kbTop);c.clip();c.globalCompositeOperation=light?'source-over':'lighter';const col=light?shade(S.c1,-.3):mix(S.c1,'#ffffff',.45);
    const path=()=>{c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length-1;i++){const mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;c.quadraticCurveTo(pts[i][0],pts[i][1],mx,my)}const l=pts[pts.length-1];c.lineTo(l[0],l[1])};
    path();c.lineJoin=c.lineCap='round';c.strokeStyle=hexA(col,.16);c.lineWidth=9*sc;c.stroke();c.strokeStyle=hexA(col,.8);c.lineWidth=2.2*sc;c.stroke();
    c.fillStyle=hexA(col,.95);pts.forEach(([px,py])=>{if(py>0&&py<kbTop){c.beginPath();c.arc(px,py,3*sc,0,6.283);c.fill()}});c.restore()},
  decay(c,bx,y,bw,h,r,light){if(NO_DECAY.has(S.noteStyle)||h<6)return;const dur=h/Math.max(1,LKS.spd),top=Math.min(.86,S.decay/100*.86*(1-Math.exp(-dur/1.3)));if(top<.02)return;
    const base=light?'244,241,234':'0,0,0',g=LKS.song?c.createLinearGradient(0,y+h,0,y):c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,`rgba(${base},0)`);g.addColorStop(.4,`rgba(${base},${top*.45})`);g.addColorStop(1,`rgba(${base},${top})`);
    c.save();rr(c,bx,y,bw,h,Math.min(r,bw/2));c.clip();c.fillStyle=g;c.fillRect(bx-1,y-1,bw+2,h+2);c.restore()},
  fx(c,now,dt,light){if(!LKFX.length)return;const {kbTop,sc}=G;c.save();c.globalCompositeOperation=light?'source-over':'lighter';
    for(let i=LKFX.length-1;i>=0;i--){const p=LKFX[i],age=now-p.t0;if(age<0)continue;if(age>p.life||p.m<G.lo||p.m>G.hi){LKFX.splice(i,1);continue}HFX[p.k].draw(c,p,age,sc,kbTop,light)}c.restore()}};

/* ---------- new hit effects, spawned on every note that starts ---------- */
const LKFX=[];const keyX=m=>G.x[m]+(isBlack(m)?G.w[m]:G.ww)/2;let lastFw=0;const recentOn=[];
const HFX={
  shatter:{n:'تكسّر زجاج',spawn(m,v,t0,col){const a=[];for(let i=0;i<9;i++)a.push({k:'shatter',m,t0,life:.75,col,vx:(Math.random()-.5)*5,vy:-(2+Math.random()*4.5)*(0.6+v*.6),rot:Math.random()*6,vr:(Math.random()-.5)*12,s:3+Math.random()*7,ox:(Math.random()-.5)});return a},
    draw(c,p,a,sc,kb){const k=sc*1.5,f=a/p.life,x=keyX(p.m)+p.ox*G.ww+p.vx*a*60*k,y=kb+p.vy*a*60*k+30*a*a*60*k;c.globalAlpha=1-f;c.save();c.translate(x,y);c.rotate(p.rot+p.vr*a);c.fillStyle=hexA(p.col,.85);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=.8*k;
      c.beginPath();c.moveTo(0,-p.s*k);c.lineTo(p.s*.7*k,p.s*.5*k);c.lineTo(-p.s*.6*k,p.s*.3*k);c.closePath();c.fill();c.stroke();c.restore();c.globalAlpha=1}},
  ripple:{n:'تموّج ماء',spawn(m,v,t0,col){return [{k:'ripple',m,t0,life:1.1,col,v}]},
    draw(c,p,a,sc,kb){const cx=keyX(p.m);for(let j=0;j<3;j++){const aa=a-j*.14;if(aa<0)continue;const f=aa/(p.life-.28);if(f>1)continue;const r=G.ww*(.5+f*3.6*(.6+p.v*.6));c.strokeStyle=hexA(p.col,.75*(1-f));c.lineWidth=(2.2-j*.5)*sc*1.4;c.beginPath();c.ellipse(cx,kb,r,r*.32,0,Math.PI,2*Math.PI);c.stroke()}}},
  petals:{n:'بتلات ساكورا',spawn(m,v,t0,col){const a=[];const pc=mix(col,'#ffc6d6',.6);for(let i=0;i<6;i++)a.push({k:'petals',m,t0,life:1.6,col:pc,vx:(Math.random()-.5)*1.8,vy:-(1.2+Math.random()*2.2),w:Math.random()*6.28,z:.6+Math.random()*.7});return a},
    draw(c,p,a,sc,kb){const k=sc*1.5,f=a/p.life,x=keyX(p.m)+p.vx*a*60*k+Math.sin(a*4+p.w)*10*k,y=kb+p.vy*a*60*k+8*a*a*60*k;c.globalAlpha=1-f;c.save();c.translate(x,y);c.rotate(a*3+p.w);c.fillStyle=p.col;c.beginPath();c.ellipse(0,0,5*k*p.z,2.8*k*p.z,0,0,6.283);c.fill();c.restore();c.globalAlpha=1}},
  fireworks:{n:'ألعاب نارية (للكوردات)',spawn(m,v,t0,col){const now=t0;recentOn.push({m,t:now,col});while(recentOn.length&&now-recentOn[0].t>.07)recentOn.shift();
      if(recentOn.length>=3&&now-lastFw>.25){lastFw=now;const ms=recentOn.map(r=>r.m),mid=ms.reduce((a,b)=>a+b,0)/ms.length;const sp=[];for(let i=0;i<38;i++){const an=i/38*6.283+Math.random()*.2,s=2+Math.random()*2.6;sp.push([Math.cos(an)*s,Math.sin(an)*s])}
        return [{k:'fireworks',m:Math.round(mid),t0,life:1.9,col:mix(col,'#ffffff',.25),h:.35+Math.random()*.3,sp,big:1}]}
      const sp=[];for(let i=0;i<7;i++){const an=-Math.PI*(.15+.7*Math.random());sp.push([Math.cos(an)*1.6,Math.sin(an)*2.2])}return [{k:'fireworks',m,t0,life:.6,col,sp,big:0}]},
    draw(c,p,a,sc,kb){const k=sc*1.5,cx=keyX(p.m);if(!p.big){const f=a/p.life;c.fillStyle=hexA(p.col,1-f);p.sp.forEach(([vx,vy])=>{c.beginPath();c.arc(cx+vx*a*60*k,kb+vy*a*60*k+20*a*a*60*k,1.6*k,0,6.283);c.fill()});return}
      const up=.45,ey=kb-kb*p.h;if(a<up){const f=a/up,y=kb-(kb-ey)*(1-(1-f)*(1-f));c.fillStyle='rgba(255,240,210,.95)';c.beginPath();c.arc(cx,y,2.4*k,0,6.283);c.fill();const g=c.createLinearGradient(0,y,0,y+40*k);g.addColorStop(0,'rgba(255,220,170,.6)');g.addColorStop(1,'rgba(255,220,170,0)');c.fillStyle=g;c.fillRect(cx-1.2*k,y,2.4*k,40*k);return}
      const tt=a-up,f=tt/(p.life-up);if(tt<.12){const g=c.createRadialGradient(cx,ey,0,cx,ey,60*k);g.addColorStop(0,hexA(p.col,.5*(1-tt/.12)));g.addColorStop(1,hexA(p.col,0));c.fillStyle=g;c.fillRect(cx-60*k,ey-60*k,120*k,120*k)}
      p.sp.forEach(([vx,vy],i)=>{const x=cx+vx*tt*55*k,y=ey+vy*tt*55*k+16*tt*tt*60*k;c.fillStyle=hexA(i%5?p.col:'#ffffff',Math.max(0,1-f)*(.6+.4*Math.sin(tt*30+i)));c.beginPath();c.arc(x,y,(1.9-f)*k,0,6.283);c.fill()})}},
  glyphs:{n:'نوتات طايرة ♪',spawn(m,v,t0,col){return [{k:'glyphs',m,t0,life:1.5,col,g:'♪♫♩♬'[Math.random()*4|0],w:Math.random()*6.28,s:.8+v*.6}]},
    draw(c,p,a,sc,kb){const k=sc*1.5,f=a/p.life,x=keyX(p.m)+Math.sin(a*3+p.w)*12*k,y=kb-10*k-a*90*k;c.globalAlpha=Math.min(1,(1-f)*1.4);c.fillStyle=p.col;c.font=`700 ${22*k*p.s}px "Segoe UI Symbol","Noto Music",serif`;c.textAlign='center';c.fillText(p.g,x,y);c.globalAlpha=1}},
  pixels:{n:'بكسلات',spawn(m,v,t0,col){const a=[];for(let i=0;i<10;i++)a.push({k:'pixels',m,t0,life:.7,col:i%3?col:shade(col,.5),vx:(Math.random()-.5)*4,vy:-(2+Math.random()*3.5)});return a},
    draw(c,p,a,sc,kb){const k=sc*1.5,P=Math.max(2,Math.round(3.5*k)),x=Math.round((keyX(p.m)+p.vx*a*60*k)/P)*P,y=Math.round((kb+p.vy*a*60*k+28*a*a*60*k)/P)*P;c.fillStyle=hexA(p.col,1-a/p.life);c.fillRect(x,y,P,P)}},
  bolt:{n:'برق (للضربات القوية)',spawn(m,v,t0,col){return [{k:'bolt',m,t0,life:v>=.72?.32:.18,col,big:v>=.72,seed:Math.random()*99}]},
    draw(c,p,a,sc,kb){const k=sc*1.5,cx=keyX(p.m),f=a/p.life;if(!p.big){c.fillStyle=hexA(p.col,.7*(1-f));c.beginPath();c.arc(cx,kb,6*k*(1+f),Math.PI,0);c.fill();return}
      const top=kb*.15,seg=14,fr=Math.floor(a*40);c.strokeStyle=`rgba(255,255,255,${1-f})`;c.lineWidth=2.2*k;c.beginPath();let x=cx;c.moveTo(x,kb);for(let i=1;i<=seg;i++){x+=(hsh(p.seed+fr,i)-.5)*26*k;c.lineTo(x,kb-(kb-top)*i/seg)}c.stroke();c.strokeStyle=hexA(p.col,.45*(1-f));c.lineWidth=7*k;c.stroke();
      const g=c.createRadialGradient(cx,kb,0,cx,kb,90*k);g.addColorStop(0,hexA(p.col,.45*(1-f)));g.addColorStop(1,hexA(p.col,0));c.fillStyle=g;c.fillRect(cx-90*k,kb-90*k,180*k,90*k)}}};
BUS.on((type,m,v,src,at)=>{if(type!=='on'||src==='silent'||!HFX[S.hitFx])return;if(!$('#studio.show')&&!(typeof REC!=='undefined'&&REC.on))return;const t0=at!=null&&VCLK==null?at:T();const col=colOf(m,v||.7,keyHand(m,src));
  LKFX.push(...HFX[S.hitFx].spawn(m,v||.7,t0,col&&col[0]==='#'?col:S.c1));if(LKFX.length>700)LKFX.splice(0,LKFX.length-700)});

/* ---------- colour modes ---------- */
const SCRIABIN=['#ff2020','#9b4dff','#ffe600','#b86b8c','#a8d8ff','#c4142e','#4a7dff','#ff8c3a','#c44dff','#3ad13a','#8a8fb0','#8fb4ff'];
{const base=colOf;colOf=function(m,vel,hand){if(S.colorMode==='fifths')return hsl2hex(((m%12)*7%12)*30,78,63);if(S.colorMode==='scriabin')return SCRIABIN[m%12];return base(m,vel,hand)}}

/* ---------- presets that show the new things off ---------- */
Object.assign(NPRESETS,{
 jewel:{n:'جواهر الليل',noteStyle:'gem',c1:'#7fe7ff',c2:'#d49bff',colorMode:'hands',bg:'nebula',glow:true,glowI:55,hitFx:'shatter',parts:false,round:4,noteW:80,fadeTop:false,ambient:45},
 soundwave:{n:'موجة الصوت',noteStyle:'wave',c1:'#7cf7d4',c2:'#ff8fd1',colorMode:'fifths',bg:'black',glow:true,glowI:70,hitFx:'ripple',parts:false,round:6,noteW:90,fadeTop:false,melLine:false},
 comets:{n:'مذنّبات',noteStyle:'comet',c1:'#ffd59a',c2:'#9ad0ff',colorMode:'hands',bg:'stars',glow:true,glowI:80,hitFx:'fireworks',parts:false,round:6,noteW:84,fadeTop:false,ambient:40},
 arabesque:{n:'زخرفة ذهبية',noteStyle:'zellige',c1:'#1f6f8b',c2:'#8b2f4a',colorMode:'hands',bg:'desert',glow:true,glowI:35,hitFx:'flash',parts:false,round:5,noteW:84,fadeTop:false,decay:35},
 retro:{n:'ريترو 8-بت',noteStyle:'pixel',c1:'#ff5cf2',c2:'#4de8ff',colorMode:'hands',bg:'synthwave',glow:true,glowI:45,hitFx:'pixels',parts:false,round:0,noteW:84,fadeTop:false,barLines:true},
 board:{n:'سبورة وطباشير',noteStyle:'chalk',c1:'#ffffff',c2:'#ffe08a',colorMode:'hands',bg:'board',glow:false,glowI:0,hitFx:'glyphs',parts:false,round:3,noteW:80,fadeTop:false,barLines:true},
 hologram:{n:'هولوغرام',noteStyle:'holo',c1:'#5ef7ff',c2:'#ff6bd6',colorMode:'hands',bg:'underwater',glow:true,glowI:60,hitFx:'bolt',parts:false,round:6,noteW:82,fadeTop:true,pulse:true},
 honey:{n:'عسل وفوانيس',noteStyle:'liquid',c1:'#ffc75a',c2:'#ff8a5c',colorMode:'hands',bg:'lanterns',glow:true,glowI:45,hitFx:'ripple',parts:false,round:20,noteW:74,fadeTop:false,ambient:55},
 fifths:{n:'دائرة الخماسيات',noteStyle:'capsule',c1:'#ffffff',c2:'#ffffff',colorMode:'fifths',bg:'aurora2',glow:true,glowI:45,hitFx:'petals',parts:false,round:20,noteW:72,fadeTop:false,melLine:true}});
{const base=applyPreset;applyPreset=function(k){Object.assign(S,{decay:0,velW:false,melLine:false,barLines:false,pulse:false,ambient:0});return base(k)};}

/* ---------- look tools ---------- */
const LOOK_KEYS=['noteStyle','c1','c2','colorMode','bg','bgC','bgC2','glow','glowI','hitFx','parts','round','noteW','noteA','fadeTop','kbStyle','grid','noteLabel','chord','reflect','decay','velW','melLine','barLines','pulse','ambient'];
const lookOf=()=>Object.fromEntries(LOOK_KEYS.map(k=>[k,S[k]]));
function lookApply(cfg,name){Object.assign(S,cfg,{preset:'',bgImg:false});saveS();bgCache=null;geom();try{drawKbStyles&&drawKbStyles()}catch(e){}syncLookUI();drawNoteUI();lkSync();if(name)msg(name)}
const HUEN=[[15,'أحمر'],[40,'برتقالي'],[62,'ذهبي'],[160,'أخضر'],[195,'فيروزي'],[250,'أزرق'],[290,'بنفسجي'],[340,'وردي'],[361,'أحمر']],MOOD=['حلم','سحر','بريق','همس','نسيم','ضوء','وهج','سرّ'];
function surprise(){const pick=a=>a[Math.random()*a.length|0],h=Math.random()*360,sch=pick([180,40,120,150,-40]),s=70+Math.random()*20,l=60+Math.random()*12;
  const styles=Object.keys(NSTYLES).filter(k=>k!=='ink'),bgs=Object.keys(BGS).filter(k=>!['green','custom','paper','graphite'].includes(k)),fx=Object.keys(HFX).concat(['beam','flash','ring','spark']);
  const st=pick(styles),cfg={noteStyle:st,c1:hsl2hex(h,s,l),c2:hsl2hex((h+sch+360)%360,s,l),colorMode:pick(['hands','hands','grad','fifths','pitch']),bg:st==='chalk'?'board':pick(bgs),glow:Math.random()<.8,glowI:30+Math.random()*55|0,hitFx:pick(fx),parts:Math.random()<.3,
    round:st==='capsule'||st==='liquid'?20:st==='pixel'?0:2+Math.random()*10|0,noteW:68+Math.random()*22|0,noteA:100,fadeTop:Math.random()<.35,decay:Math.random()<.4?30+Math.random()*40|0:0,velW:Math.random()<.3,melLine:Math.random()<.25,barLines:false,pulse:Math.random()<.3,ambient:Math.random()<.5?30+Math.random()*50|0:0};
  const hn=HUEN.find(([x])=>h<x)[1];lookApply(cfg,'🎲 '+pick(MOOD)+' '+hn)}
/* colours from your background: sample it small, find the two most vivid distinct colours, lift them so they show on top */
function bgPalette(){const W=96,H=54,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  try{if(S.bgImg&&(bgImg||bgVid))g.drawImage(bgVid||bgImg,0,0,W,H);else{const sv=[CW,CH,DPR];try{CW=480;CH=270;DPR=.3;const o=document.createElement('canvas');o.width=480;o.height=270;drawBgInto(o.getContext('2d'),S.bg,T());g.drawImage(o,0,0,W,H)}finally{[CW,CH,DPR]=sv;for(const k in SCNX.cache)delete SCNX.cache[k]}}}catch(e){return null}
  const d=g.getImageData(0,0,W,H).data,px=[];for(let i=0;i<d.length;i+=4){const r=d[i],gg=d[i+1],b=d[i+2],mx=Math.max(r,gg,b),mn=Math.min(r,gg,b);if(mx<25)continue;px.push([r,gg,b,(mx-mn)/mx*(mx/255)])}if(px.length<20)return null;
  const toH=([r,g2,b])=>{const mx=Math.max(r,g2,b),mn=Math.min(r,g2,b),d2=mx-mn;if(!d2)return 0;let h=mx===r?((g2-b)/d2)%6:mx===g2?(b-r)/d2+2:(r-g2)/d2+4;return (h*60+360)%360};
  const bins=new Array(12).fill(0).map(()=>({w:0,r:0,g:0,b:0}));px.forEach(p=>{const bn=bins[Math.floor(toH(p)/30)%12];bn.w+=p[3];bn.r+=p[0]*p[3];bn.g+=p[1]*p[3];bn.b+=p[2]*p[3]});
  const top=bins.map((b,i)=>({...b,i})).filter(b=>b.w>0).sort((a,b)=>b.w-a.w);if(!top.length)return null;const a=top[0],b=top.find(x=>Math.min(Math.abs(x.i-a.i),12-Math.abs(x.i-a.i))>=2)||top[1]||a;
  const lift=x=>{const h=x.i*30+15;return hsl2hex(h,78,68)};return [lift(a),lift(b)]}
function lkSync(){const el=$('#lkBox');if(!el)return;$('#lkDecay').value=S.decay;$('#lkDecayV').textContent=S.decay?S.decay+'%':'مطفي';$('#lkAmb').value=S.ambient;$('#lkAmbV').textContent=S.ambient?S.ambient+'%':'مطفي';['velW','melLine','barLines','pulse'].forEach(k=>{const c=$('#lk_'+k);if(c)c.checked=!!S[k]})}
function myLooksUI(){const box=$('#lkMine');if(!box)return;const L=store.get('myLooks',[]);box.innerHTML=L.length?L.map((x,i)=>`<button data-ml="${i}"><canvas></canvas><span>${esc(x.n)}</span><i data-mld="${i}" title="احذفه" aria-label="احذف ${esc(x.n)}">✕</i></button>`).join(''):'<p class="note" style="margin:0">ما حفظت شكل للحين. سوّ شكلك من فوق واحفظه هنا.</p>';
  $$('#lkMine button').forEach(b=>{const x=L[+b.dataset.ml];if(x)previewNotes($('canvas',b),{...S,...x.cfg})})}
(()=>{if(!$('#lkBox'))return;
  const extHit=[['spark','شرارة مرسومة'],['beam','عمود ضوء'],['flash','وميض'],['ring','حلقة'],...Object.entries(HFX).map(([k,v])=>[k,v.n]),['none','بدون']];
  const el=$('#stHitFx');el.innerHTML=extHit.map(([v,l])=>`<button data-v="${v}">${l}</button>`).join('');const updH=()=>$$('button',el).forEach(b=>b.classList.toggle('sel',b.dataset.v===S.hitFx));el.onclick=e=>{const b=e.target.closest('button');if(!b)return;S.hitFx=b.dataset.v;S.preset='';saveS();updH()};updH();
  const cm=$('#stColorMode');if(cm&&!cm.querySelector('[data-v="fifths"]')){cm.insertAdjacentHTML('beforeend','<button data-v="fifths">دائرة الخماسيات</button><button data-v="scriabin">ألوان سكريابين</button>');try{updCM()}catch(e){}}
  const rngK=(id,key)=>{$(id).oninput=e=>{S[key]=+e.target.value;S.preset='';saveS();lkSync()}};rngK('#lkDecay','decay');rngK('#lkAmb','ambient');
  ['velW','melLine','barLines','pulse'].forEach(k=>{const c=$('#lk_'+k);if(c)c.onchange=()=>{S[k]=c.checked;S.preset='';saveS()}});
  $('#lkSurprise').onclick=surprise;
  $('#lkFromBg').onclick=()=>{const p=bgPalette();if(!p){toast('ما قدرت أقرا ألوان الخلفية');return}S.c1=p[0];S.c2=p[1];if(S.colorMode==='one'||S.colorMode==='rainbow'||S.colorMode==='pastel')S.colorMode='hands';S.preset='';saveS();syncLookUI();drawNoteUI();toast('أخذت ألوان النوتات من خلفيتك')};
  $('#lkSave').onclick=()=>{const n=($('#lkName').value||'').trim()||('شكلي '+(store.get('myLooks',[]).length+1));const L=store.get('myLooks',[]);L.unshift({n,cfg:lookOf()});store.set('myLooks',L.slice(0,24));$('#lkName').value='';myLooksUI();toast('انحفظ «'+n+'» في أشكالي')};
  $('#lkMine').onclick=e=>{const d=e.target.closest('[data-mld]');const L=store.get('myLooks',[]);if(d){e.stopPropagation();const i=+d.dataset.mld;const nm=L[i]&&L[i].n;L.splice(i,1);store.set('myLooks',L);myLooksUI();toast('انحذف «'+nm+'»');return}const b=e.target.closest('[data-ml]');if(b){const x=L[+b.dataset.ml];if(x)lookApply(x.cfg,'شكلك: '+x.n)}};
  $('#lkCopy').onclick=()=>{const code='PL1:'+btoa(unescape(encodeURIComponent(JSON.stringify(lookOf()))));navigator.clipboard.writeText(code).then(()=>toast('نسخت كود شكلك. أرسله لأي أحد يحطه عنده'),()=>{$('#lkCode').value=code;toast('انسخ الكود من الخانة')})};
  $('#lkPaste').onclick=()=>{const v=($('#lkCode').value||'').trim();try{if(!v.startsWith('PL1:'))throw 0;const cfg=JSON.parse(decodeURIComponent(escape(atob(v.slice(4)))));const clean={};LOOK_KEYS.forEach(k=>{if(k in cfg)clean[k]=cfg[k]});lookApply(clean,'طبّقت الشكل من الكود');$('#lkCode').value=''}catch(e){toast('الكود مو صحيح. لازم يبدأ بـ PL1:')}};
  lkSync();myLooksUI();document.addEventListener('page',e=>{if(e.detail==='studio')setTimeout(()=>{lkSync();myLooksUI()},120)})})();
window.__looks={NSHAPES,HFX,surprise,bgPalette,lookOf,apply:lookApply,get S(){return S}};
