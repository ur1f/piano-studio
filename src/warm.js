/* ---------- «دافي»: warm sunset look. Amber and cream capsules with the letter inside, silver keys that light up, a glowing fire line, painted sunset with embers ---------- */
const WARM={emb:[],bgEmb:[],GLOW:'#ff5a14',FONT:'"Arial Rounded MT Bold","Segoe UI","IBM Plex Sans Arabic",Arial,sans-serif'};window.WARM=WARM;

/* notes: soft pill, warm halo for every colour, letter at the bottom with a dark rim */
NSTYLES.ember='كبسولة دافية';
/* the capsule body and its letter are drawn once into a small picture and reused every frame (a falling note keeps its size and
   colour): busy passages used to build two gradients, measure and stroke text for every note on every frame, and the frame rate
   dropped. The picture is kept per size and colour, within a memory budget. */
WARM.spr=new Map();WARM.sprPx=0;
WARM.sprGet=function(key,w,h,draw){let s=WARM.spr.get(key);if(s){WARM.spr.delete(key);WARM.spr.set(key,s);return s}
  const cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil(w));cv.height=Math.max(1,Math.ceil(h));draw(cv.getContext('2d'));s={cv};WARM.spr.set(key,s);WARM.sprPx+=cv.width*cv.height;
  while(WARM.sprPx>12e6&&WARM.spr.size>1){const [k0,v0]=WARM.spr.entries().next().value;WARM.spr.delete(k0);WARM.sprPx-=v0.cv.width*v0.cv.height}return s};
WARM.body=function(c,bx,y0,bw,H,R,col,k){const g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,shade(col,-.1));g.addColorStop(.45,shade(col,.1));g.addColorStop(1,shade(col,-.14));c.fillStyle=g;rr(c,bx,y0,bw,H,R);c.fill();
  if(H>bw*1.3){const v=c.createLinearGradient(0,y0,0,y0+H);v.addColorStop(0,'rgba(255,255,255,.10)');v.addColorStop(.18,'rgba(255,255,255,0)');v.addColorStop(.82,'rgba(255,240,210,0)');v.addColorStop(1,'rgba(255,240,210,.16)');c.fillStyle=v;c.fill()}
  c.strokeStyle=hexA(shade(col,-.4),.5);c.lineWidth=Math.max(.6,.7*k);c.stroke()};
NSHAPES.ember=function(c,bx,y,bw,h,col,o){const k=o.sc,H=Math.max(h,bw*1.2),y0=y+h-H,R=Math.min(bw*.44,H/2),A=o.a??1;
  if(o.glow>0&&!o.light){const gc=mix(col,WARM.GLOW,.72),bl=Math.max(3,bw*(.32+.38*Math.min(1,o.glow)));c.globalAlpha=Math.min(1,.35+o.glow*.75)*A;WARM.glow(c,bx,y0,bw,H,R,gc,bl);c.globalAlpha=A}
  if(H>2600||WARM.noSpr){WARM.body(c,bx,y0,bw,H,R,col,k);return}
  const fx=bx-Math.floor(bx),bwq=Math.round(bw*4)/4,Hq=Math.round(H),Rq=Math.min(bwq*.44,Hq/2),key='b'+bwq+'|'+Hq+'|'+col+'|'+Math.round(k*10)+'|'+Math.round(fx*4);
  const s=WARM.sprGet(key,bwq+fx+3,Hq+3,q=>WARM.body(q,1+Math.round(fx*4)/4,1,bwq,Hq,Rq,col,k));c.drawImage(s.cv,Math.floor(bx)-1,y0-1)};
WARM.labelDraw=function(c,txt,cx,cy,fs,col){c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=Math.max(1,fs*.17);c.strokeStyle='rgba(52,30,14,.82)';c.strokeText(txt,cx,cy);c.fillStyle=mix(col,'#ffffff',.3);c.fillText(txt,cx,cy)};
NSHAPES.ember.label=function(c,txt,cx,yTop,yBot,bw,h,col,k){const H=Math.max(h,bw*1.2),bwq=Math.round(bw*2)/2,key='l'+txt+'|'+bwq+'|'+col;
  const L=WARM.spr.get(key)||(()=>{const q0=document.createElement('canvas').getContext('2d');q0.direction='ltr';let fs=bwq*.66;q0.font=`800 ${fs}px ${WARM.FONT}`;const tw=q0.measureText(txt).width;if(tw>bwq*.8){fs*=bwq*.8/tw}
    const pad=Math.ceil(fs*.2)+2,w=Math.ceil(Math.min(tw,bwq*.8)+pad*2+fs*.2),hh=Math.ceil(fs*1.5+pad*2);
    const s=WARM.sprGet(key,w,hh,q=>{q.direction='ltr';q.font=`800 ${fs}px ${WARM.FONT}`;WARM.labelDraw(q,txt,w/2,hh/2,fs,col)});s.fs=fs;s.w=w;s.hh=hh;return s})();
  const fs=L.fs,cy=(H<bw*1.9?yBot-H/2:yBot-bw*.62)+fs*.04;c.drawImage(L.cv,cx-L.w/2,cy-L.hh/2)};

/* keyboard: silver keys under warm light, lit in the note's colour, fire line on top */
KBS.warm='دافي فضّي';
WARM.kbCase=function(c){const {kbTop:T0,kbH:H,sc}=G;c.fillStyle='#0b0806';c.fillRect(0,T0,CW,H+(S.reflect?0:G.handH));
  /* a smooth warm haze over the line: many stops so no bands show */
  const gh=Math.max(H*.18,G.ww*1.4,14*sc),top=T0-gh,g=c.createLinearGradient(0,top,0,T0);for(let i=0;i<=14;i++){const u=i/14,a=Math.pow(u,2.4);g.addColorStop(u,`rgba(255,${Math.round(80+120*a)},${Math.round(10+30*a)},${(.68*a).toFixed(3)})`)}c.fillStyle=g;c.fillRect(0,top,CW,gh)};
WARM.lw=()=>Math.max(3,G.ww*.11);
WARM.line=function(c){const {kbTop:T0}=G,lw=WARM.lw(),h=lw*2.6,g=c.createLinearGradient(0,T0-h,0,T0);
  g.addColorStop(0,'rgba(255,80,15,0)');g.addColorStop(.25,'rgba(255,92,18,.45)');g.addColorStop(.5,'rgba(255,150,30,.92)');g.addColorStop(.7,'#ffbc2e');g.addColorStop(.86,'#ffd84c');g.addColorStop(.95,'#ffe68a');g.addColorStop(1,'#ffcf55');c.fillStyle=g;c.fillRect(0,T0-h,CW,h)};
WARM.white=function(c,m,col,need){const {kbTop:T0,kbH:H,x,ww,sc}=G,X=x[m]+.5,W=ww-1,cc=col&&col[0]==='#'?col:col?S.c1:null;c.fillStyle='#0b0806';c.fillRect(X-.5,T0,ww,H);
  const g=c.createLinearGradient(0,T0,0,T0+H);if(cc){g.addColorStop(0,mix(cc,'#ffffff',.75));g.addColorStop(.3,mix(cc,'#ffffff',.3));g.addColorStop(1,cc)}else{g.addColorStop(0,'#4d4944');g.addColorStop(.07,'#7d7872');g.addColorStop(.45,'#9b968f');g.addColorStop(.92,'#a9a49c');g.addColorStop(1,'#827d76')}
  c.fillStyle=g;rr(c,X,T0,W-.5,H-1.5*sc,1.6*sc);c.fill();c.fillStyle='rgba(0,0,0,.18)';c.fillRect(X+W-1.2,T0,1,H-2*sc);
  if(cc){c.save();c.globalCompositeOperation='lighter';const r=c.createRadialGradient(X+W/2,T0+H*.2,0,X+W/2,T0+H*.2,H*.75);r.addColorStop(0,hexA(mix(cc,'#ffffff',.5),.55));r.addColorStop(1,hexA(cc,0));c.fillStyle=r;rr(c,X,T0,W-.5,H-1.5*sc,1.6*sc);c.fill();c.restore()}
  if(need){c.fillStyle='rgba(255,215,80,.55)';rr(c,X,T0,W-.5,H-1.5*sc,1.6*sc);c.fill()}if(S.names!=='none')kbLab(c,m,col,T0+H-6*sc)};
WARM.black=function(c,m,col,need){const {kbTop:T0,kbH:H,x,w,sc}=G,X=x[m],W=w[m],BH=H*.62,cc=col&&col[0]==='#'?col:col?S.c1:null;
  const sh=c.createLinearGradient(0,T0+BH-2*sc,0,T0+BH+H*.04);sh.addColorStop(0,'rgba(0,0,0,.4)');sh.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=sh;rr(c,X-W*.05,T0+BH-2*sc,W*1.14,H*.04+2*sc,W*.3);c.fill();
  const g=c.createLinearGradient(X,0,X+W,0);if(cc){g.addColorStop(0,shade(cc,-.14));g.addColorStop(.5,mix(cc,'#ffffff',.45));g.addColorStop(1,shade(cc,-.18))}else{g.addColorStop(0,'#050505');g.addColorStop(.5,'#1d1c1b');g.addColorStop(1,'#060606')}
  c.fillStyle=g;rr(c,X,T0,W,BH,2*sc);c.fill();const lip=c.createLinearGradient(0,T0+BH*.86,0,T0+BH);lip.addColorStop(0,'rgba(255,255,255,0)');lip.addColorStop(1,cc?'rgba(255,255,255,.35)':'rgba(255,255,255,.13)');c.fillStyle=lip;rr(c,X+W*.1,T0+BH*.86,W*.8,BH*.13,1.5*sc);c.fill();
  if(need){c.fillStyle='rgba(255,215,80,.8)';rr(c,X,T0,W,BH,2*sc);c.fill()}};
WARM.topShade=function(c){const {kbTop:T0,kbH:H}=G,sh=c.createLinearGradient(0,T0,0,T0+H*.07);sh.addColorStop(0,'rgba(0,0,0,.5)');sh.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=sh;c.fillRect(0,T0,CW,H*.07);WARM.line(c)};

/* smooth glow: a real gaussian halo made once per width and colour, then stretched in three slices (no visible steps) */
WARM.gs=new Map();
WARM.glow=function(c,bx,y0,bw,H,R,gc,bl){const key=Math.round(bw*4)+'|'+gc+'|'+Math.round(bl*2);let s=WARM.gs.get(key);
  if(!s){if(WARM.gs.size>320)WARM.gs.clear();const pad=Math.ceil(bl*2.4),w=Math.ceil(bw)+pad*2,hh=Math.ceil(R*2+4)+pad*2,cv=document.createElement('canvas');cv.width=w;cv.height=hh;const q=cv.getContext('2d');
    q.shadowColor=gc;q.shadowBlur=bl;q.shadowOffsetX=w*2;q.fillStyle='#000';rr(q,pad-w*2,pad,bw,hh-pad*2,R);q.fill();s={cv,pad,w,hh,cap:pad+Math.ceil(R)+1};WARM.gs.set(key,s)}
  const {cv,pad,w,hh,cap}=s,x=bx-pad,y=y0-pad,Ht=H+pad*2;
  if(Ht<cap*2+1){c.drawImage(cv,x,y,w,Ht);return}
  c.drawImage(cv,0,0,w,cap,x,y,w,cap);c.drawImage(cv,0,cap,w,1,x,y+cap,w,Ht-cap*2);c.drawImage(cv,0,hh-cap,w,cap,x,y+Ht-cap,w,cap)};
/* a soft round light, used for sparks, embers and flames */
WARM.dot=(()=>{const n=64,cv=document.createElement('canvas');cv.width=cv.height=n;const q=cv.getContext('2d'),g=q.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.85)');g.addColorStop(.3,'rgba(255,255,255,.32)');g.addColorStop(.6,'rgba(255,255,255,.08)');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,n,n);return cv})();
WARM.tint=new Map();
WARM.dotOf=function(col){let t=WARM.tint.get(col);if(t)return t;const n=64;t=document.createElement('canvas');t.width=t.height=n;const q=t.getContext('2d');q.drawImage(WARM.dot,0,0);q.globalCompositeOperation='source-in';q.fillStyle=col;q.fillRect(0,0,n,n);if(WARM.tint.size>64)WARM.tint.clear();WARM.tint.set(col,t);return t};
/* spark colour cools as it lives: white-yellow, orange, deep red */
WARM.heat=h=>h>.66?mix('#ffd77a','#fff4d6',(h-.66)/.34):h>.33?mix('#ff8a24','#ffd77a',(h-.33)/.33):mix('#a8240a','#ff8a24',h/.33);

/* the hit, collected while notes are drawn; everything is painted after the keyboard so it sits on the line */
WARM.cur=new Map();WARM.prev=new Map();
WARM.hit=function(c,n,cx,col){WARM.cur.set(n.m,{cx,col})};
WARM.spark=function(x,y,burst){const {sc,ww}=G,a=-Math.PI/2+(Math.random()-.5)*(burst?1.5:.7),sp=(burst?150+Math.random()*210:80+Math.random()*120)*sc;
  WARM.emb.push({x,y,px:x,py:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,age:0,max:.9+Math.random()*1.5,r:(1.2+Math.random()*1.3)*sc,ph:Math.random()*6.28,wob:.6+Math.random()*1.4})};
WARM.fx=function(c,dt){const {sc,kbTop:T0,ww}=G,t=T(),lw=WARM.lw()/2.2,cur=WARM.cur;dt=Math.min(dt,.05);c.save();c.globalCompositeOperation='lighter';
  /* faint smoke drifting along the whole line */
  for(let i=0;i<12;i++){const u=(t*.07+i*.37)%1,x=((i*.618+t*.008*((i%3)-1))%1+1)%1*CW,yy=T0-ww*(.4+2.2*u),r=ww*(2.6+(i%4)*.8),al=.055*Math.sin(Math.PI*u);c.globalAlpha=al;c.drawImage(WARM.dotOf('#ff9a3a'),x-r,yy-r,r*2,r*2)}
  /* many keys at once: fewer flame tongues per key, so a busy chord doesn't multiply the large glowing sprites */
  const nF=Math.max(2,Math.min(6,Math.round(36/Math.max(1,cur.size)))),nS=Math.max(2,Math.min(5,Math.round(30/Math.max(1,cur.size))));
  cur.forEach((v,m)=>{const {cx,col}=v,seed=(m*.6180339)%1,hot=mix(col,'#ffc22a',.7);
    /* the line heats up around the note: wide, flat and smooth */
    c.globalAlpha=.5;c.drawImage(WARM.dotOf(hot),cx-ww*4.2,T0-lw*1.4-ww*.75,ww*8.4,ww*1.5);
    c.globalAlpha=.45;c.drawImage(WARM.dotOf('#ffe08a'),cx-ww*1.3,T0-lw*1.5-ww*.22,ww*2.6,ww*.44);
    /* flames: soft tall tongues that rise, sway and fade */
    for(let j=0;j<nF;j++){const ph=(t*.8+j/nF+seed)%1,ease=ph*ph*(3-2*ph),y=T0-lw-ease*ww*5.5,x=cx+Math.sin(t*2.1+j*1.9+m)*ww*.7*ph+(j-2.5)*ww*.42,rx=ww*(.7+.5*ph),ry=ww*(1+1.8*ph),al=.3*Math.pow(1-ph,1.5)*Math.min(1,ph/.08);
      if(al<.01)continue;c.globalAlpha=al;c.drawImage(WARM.dotOf(ph<.4?'#f4dc4c':ph<.75?'#e0b432':'#ff8a2a'),x-rx,y-ry,rx*2,ry*2)}
    for(let j=0;j<nS;j++){const ph=(t*1.25+j/nS+seed*1.7)%1,y=T0-lw-ph*ww*3.4,x=cx+(j-2)*ww*.5+Math.sin(t*3.3+j*2.7+m)*ww*.25,rx=ww*(.13+.08*(1-ph)),ry=ww*(.6+.9*ph),al=.42*Math.pow(1-ph,1.3)*Math.min(1,ph/.1);
      if(al<.01)continue;c.globalAlpha=al;c.drawImage(WARM.dotOf('#ffe680'),x-rx,y-ry,rx*2,ry*2)}
  });
  /* sparks: fly up fast, slow down in the air, drift and flutter, cool from white to red */
  for(let i=WARM.emb.length-1;i>=0;i--){const p=WARM.emb[i];p.age+=dt;const life=p.age/p.max;if(life>=1||p.y<-20){WARM.emb.splice(i,1);continue}
    const drag=Math.exp(-1.6*dt);p.vx=p.vx*drag+Math.sin(t*3*p.wob+p.ph)*40*sc*dt;p.vy=p.vy*drag-38*sc*dt;p.px=p.x;p.py=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;
    const h=1-life,col=WARM.heat(h),fade=Math.min(1,p.age/.05)*(life>.75?(1-life)/.25:1),fl=.85+.15*Math.sin(t*14+p.ph*7);
    const tx=p.x-p.vx*.045,ty=p.y-p.vy*.045,g=c.createLinearGradient(tx,ty,p.x,p.y);g.addColorStop(0,hexA(col,0));g.addColorStop(1,hexA(col,.9*fade*fl));c.globalAlpha=1;c.strokeStyle=g;c.lineWidth=p.r*1.2;c.lineCap='round';c.beginPath();c.moveTo(tx,ty);c.lineTo(p.x,p.y);c.stroke();
    const gr=p.r*(5+3*h);c.globalAlpha=fade*fl*(.55+.45*h);c.drawImage(WARM.dotOf(col),p.x-gr,p.y-gr,gr*2,gr*2)}
  c.restore();WARM.prev=cur;WARM.cur=new Map()};
(()=>{const f=window.LK&&LK.fx;if(!f)return;LK.fx=function(c,now,dt,light){f.call(LK,c,now,dt,light);if(S.hitFx==='warm'&&!light)WARM.fx(c,dt)}})();

/* background: a sunset over a field, painted here (no photo), with embers drifting up */
SCENES.warm=function(c,t){const o=scnLayer('warm',(c,W,H)=>{
    const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#140a05');g.addColorStop(.22,'#24120a');g.addColorStop(.42,'#3d1d0c');g.addColorStop(.56,'#6e320e');g.addColorStop(.6,'#8a4313');g.addColorStop(.66,'#4b220b');g.addColorStop(.85,'#1a0d06');g.addColorStop(1,'#0a0503');c.fillStyle=g;c.fillRect(0,0,W,CH);
    const sx=W*.6,sy=H*.585,sun=c.createRadialGradient(sx,sy,0,sx,sy,H*.62);sun.addColorStop(0,'rgba(255,214,150,.95)');sun.addColorStop(.05,'rgba(255,180,100,.7)');sun.addColorStop(.18,'rgba(240,120,40,.32)');sun.addColorStop(.5,'rgba(170,70,20,.12)');sun.addColorStop(1,'rgba(120,40,10,0)');c.fillStyle=sun;c.fillRect(0,0,W,CH);
    const hz=c.createLinearGradient(0,sy-H*.03,0,sy+H*.03);hz.addColorStop(0,'rgba(255,190,120,0)');hz.addColorStop(.5,'rgba(255,190,120,.22)');hz.addColorStop(1,'rgba(255,190,120,0)');c.fillStyle=hz;c.fillRect(0,sy-H*.03,W,H*.06);
    /* grass: drawn sharp on a layer, then softened like a shallow depth of field */
    const gl=document.createElement('canvas');gl.width=W;gl.height=CH;const q=gl.getContext('2d'),r=srnd(29);q.lineCap='round';ridge(q,W,CH,H*.6,H*.025,'rgba(48,20,8,.75)',17,1.1);
    for(let i=0;i<300;i++){const bx=r()*W,by=H*(.62+r()*.45),len=H*(.06+r()*.3)*(by/H),lean=(r()-.5)*len*.7,wd=(1+r()*2.6)*DPR;q.strokeStyle=`rgba(${8+r()*10|0},${4+r()*5|0},2,${.6+r()*.4})`;q.lineWidth=wd;
      q.beginPath();q.moveTo(bx,by);q.quadraticCurveTo(bx+lean*.2,by-len*.6,bx+lean,by-len);q.stroke();if(r()<.12){q.fillStyle=q.strokeStyle;q.beginPath();q.ellipse(bx+lean,by-len,wd*1.6,wd*4,lean/len,0,6.283);q.fill()}}
    for(let i=0;i<9;i++){const bx=W*(.05+r()*.9),by=H*1.02,len=H*(.35+r()*.3),lean=(r()-.5)*len*.5;q.strokeStyle='rgba(6,3,2,.85)';q.lineWidth=(2+r()*2)*DPR;q.beginPath();q.moveTo(bx,by);q.quadraticCurveTo(bx+lean*.3,by-len*.5,bx+lean,by-len);q.stroke();
      for(let s=0;s<7;s++){const f=.55+s*.06,px=bx+lean*f*f,py=by-len*f;q.beginPath();q.moveTo(px,py);q.lineTo(px+(r()-.3)*len*.12,py-len*.05);q.stroke()}}
    try{c.filter=`blur(${Math.max(2,5*DPR)}px)`}catch(e){}c.drawImage(gl,0,0);try{c.filter='none'}catch(e){}
    for(let i=0;i<7;i++){const bx=W*(.15+r()*.75),by=H*(.3+r()*.4),rad=(14+r()*38)*DPR,blue=i===2;const b=c.createRadialGradient(bx,by,0,bx,by,rad);b.addColorStop(0,blue?'rgba(150,180,235,.32)':'rgba(255,175,95,.2)');b.addColorStop(.7,blue?'rgba(150,180,235,.12)':'rgba(255,175,95,.07)');b.addColorStop(1,'rgba(255,175,95,0)');c.fillStyle=b;c.fillRect(bx-rad,by-rad,rad*2,rad*2)}
    const top=c.createLinearGradient(0,0,0,H*.3);top.addColorStop(0,'rgba(0,0,0,.35)');top.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=top;c.fillRect(0,0,W,H*.3);
    const v=c.createRadialGradient(W/2,H*.55,H*.2,W/2,H*.55,Math.max(W,H)*.8);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=v;c.fillRect(0,0,W,CH);
    c.fillStyle='rgba(0,0,0,.1)';c.fillRect(0,0,W,CH)});
  c.drawImage(o,0,0);const VH=sceneVH();if(WARM.bgEmb.length<60){for(let i=0;i<60;i++){const z=Math.random();WARM.bgEmb.push({x:Math.random(),y:Math.random(),s:.01+z*.03,z,w:Math.random()*6.28,blur:z<.18})}}
  /* embers in the air: drift up slowly on the warm air, sway, glow softly (no blinking); a few big soft ones out of focus */
  c.save();c.globalCompositeOperation='lighter';WARM.bgEmb.forEach(p=>{const y=1-(((1-p.y)+t*p.s)%1),x=(p.x+Math.sin(t*.35+p.w)*.025+Math.sin(t*.9+p.w*3)*.006+1)%1,tw=.8+.2*Math.sin(t*1.3+p.w*5),edge=Math.min(1,y*4)*Math.min(1,(1-y)*5);
    const col=p.blur?'#ff9a4a':y<.4?'#ffb25a':'#ff8a2e',r=(p.blur?9+14*p.z:1.6+2.4*p.z)*DPR,a=(p.blur?.09:.35+.35*p.z)*tw*edge;if(a<.01)return;c.globalAlpha=a;c.drawImage(WARM.dotOf(col),x*CW-r,y*VH-r,r*2,r*2)});
  const sx=((t*.012)%1.6-.3)*CW;c.globalAlpha=.05;c.drawImage(WARM.dotOf('#ff8c3c'),sx-VH*.45,VH*.05,VH*.9,VH*.9);c.restore()};
BGS.warm=['غروب دافي','linear-gradient(#0b0604,#30160a 42%,#8a4313 60%,#1a0d06 85%)'];

/* the whole look as one preset */
NPRESETS.warm={n:'دافي (مثل المقطع)',noteStyle:'ember',noteLabel:'name',names:'none',c1:'#ffb21e',c2:'#f5e3cc',colorMode:'hands',bg:'warm',glow:true,glowI:70,hitFx:'warm',parts:false,round:20,noteW:96,fadeTop:false,kbStyle:'warm',range:88,kbSize:135,velShade:false,titleStyle:'serif',kbLift:.3,noteTop:.28,decay:0,ambient:0,chord:false,grid:false};
(()=>{const el=$('#stHitFx');if(el&&!el.querySelector('[data-v="warm"]')){const b=el.querySelector('[data-v="none"]');const h='<button data-v="warm">دخان ونار دافي</button>';if(b)b.insertAdjacentHTML('beforebegin',h);else el.insertAdjacentHTML('beforeend',h);el.querySelector('[data-v="warm"]').classList.toggle('sel',S.hitFx==='warm')}
  try{drawNoteUI();drawKbStyles();drawBgBtns()}catch(e){}})();
