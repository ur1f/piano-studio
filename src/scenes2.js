/* ---------- more painted scenes, drawn in code at the screen's own resolution (sharp on 4K, nothing downloaded) ----------
   desert night, aurora over a lake, underwater light, 80s synthwave, nebula, fireflies in a pine forest, sky lanterns,
   a concert stage, a snowy night, and a chalkboard. Each has a cached still layer and a light animated layer on top. */
const S2X={sprites:{},ff:null,lan:null,bub:null,snow:null,motes:null,tw:{},sand:null};
function vnoise1(x,seed){const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return hsh(i,seed)*(1-u)+hsh(i+1,seed)*u}
function fbm1(x,seed,o=4){let a=0,amp=.5,fr=1;for(let i=0;i<o;i++){a+=amp*vnoise1(x*fr,seed+i*17);fr*=2;amp*=.5}return a}
function vnoise2(x,y,seed){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);const a=hsh(ix+iy*57,seed),b=hsh(ix+1+iy*57,seed),c=hsh(ix+(iy+1)*57,seed),d=hsh(ix+1+(iy+1)*57,seed);return (a*(1-ux)+b*ux)*(1-uy)+(c*(1-ux)+d*ux)*uy}
function skyG(c,W,H,stops){const g=c.createLinearGradient(0,0,0,H);stops.forEach(([p,col])=>g.addColorStop(p,col));c.fillStyle=g;c.fillRect(0,0,W,H)}
function starField(c,W,H,n,seed,maxY,big=.04){const r=srnd(seed);for(let i=0;i<n;i++){const x=r()*W,y=r()*H*maxY,b=r()<big,s=(b?1.3+r()*.9:.45+r()*.7)*DPR;c.fillStyle=`rgba(${225+r()*30|0},${225+r()*30|0},255,${b?.75+r()*.25:.18+r()*.55})`;c.beginPath();c.arc(x,y,s,0,6.283);c.fill()}}
function ridgeN(c,W,H,y0,amp,seed,col,freq=3,o=5){c.fillStyle=col;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W+8;x+=Math.max(2,W/420))c.lineTo(x,y0-(fbm1(x/W*freq,seed,o)-.5)*2*amp);c.lineTo(W,H);c.closePath();c.fill()}
function sprite(key,rgb,size=64){if(S2X.sprites[key])return S2X.sprites[key];const o=document.createElement('canvas');o.width=o.height=size;const g=o.getContext('2d'),gr=g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
  gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(.18,`rgba(${rgb},.65)`);gr.addColorStop(.5,`rgba(${rgb},.16)`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(0,0,size,size);return S2X.sprites[key]=o}
function twinkles(c,key,n,seed,maxY,t){let a=S2X.tw[key];if(!a){const r=srnd(seed);a=S2X.tw[key]=[...Array(n)].map(()=>({x:r(),y:r()*maxY,s:.6+r()*1.2,p:r()*6.3,f:.6+r()*2}))}
  a.forEach(s=>{const v=(Math.sin(t*s.f+s.p)+1)/2;if(v<.35)return;c.fillStyle=`rgba(255,255,255,${(v-.35)*1.3})`;c.beginPath();c.arc(s.x*CW,s.y*CH,s.s*DPR*(.6+v*.6),0,6.283);c.fill()})}
function shootingStar(c,t,key){const st=S2X[key]||(S2X[key]={t:-9});if(t>st.t+1.3){if(Math.random()<.003)Object.assign(st,{t,x:Math.random()*.6+.15,y:Math.random()*.28+.04})}else{const p=(t-st.t)/1.3,x=(st.x+p*.22)*CW,y=(st.y+p*.1)*CH,g=c.createLinearGradient(x,y,x-CW*.07,y-CH*.032);g.addColorStop(0,`rgba(255,255,255,${.9*(1-p)})`);g.addColorStop(1,'rgba(255,255,255,0)');c.strokeStyle=g;c.lineWidth=1.8*DPR;c.beginPath();c.moveTo(x,y);c.lineTo(x-CW*.07,y-CH*.032);c.stroke()}}
function crescent(c,x,y,R,rot){const o=document.createElement('canvas'),S=Math.ceil(R*2.6);o.width=o.height=S;const g=o.getContext('2d');g.translate(S/2,S/2);g.rotate(rot);g.fillStyle='#fff4d6';g.beginPath();g.arc(0,0,R,0,6.283);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(R*.42,-R*.18,R*.9,0,6.283);g.fill();
  const gl=c.createRadialGradient(x,y,0,x,y,R*5);gl.addColorStop(0,'rgba(255,236,200,.28)');gl.addColorStop(1,'rgba(255,236,200,0)');c.fillStyle=gl;c.fillRect(x-R*5,y-R*5,R*10,R*10);c.drawImage(o,x-S/2,y-S/2)}
function pine(c,x,yb,h,col,snow){const w=h*.42;c.fillStyle=col;for(let i=0;i<4;i++){const ty=yb-h*(.25+i*.24),bw=w*(1-i*.2);c.beginPath();c.moveTo(x,ty-h*.3);c.lineTo(x+bw/2,ty+h*.08);c.lineTo(x-bw/2,ty+h*.08);c.closePath();c.fill();if(snow){c.fillStyle=snow;c.beginPath();c.moveTo(x,ty-h*.3);c.lineTo(x+bw*.18,ty-h*.16);c.lineTo(x-bw*.18,ty-h*.16);c.closePath();c.fill();c.fillStyle=col}}c.fillRect(x-h*.03,yb-h*.2,h*.06,h*.2)}
/* silhouettes for the desert: a camel (facing left, an optional rider) and a date palm */
function camelS(c,x,yb,s,col,rider){c.save();c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineWidth=s*.11;
  [[-.62,-.06],[-.42,.05],[.42,-.05],[.62,.06]].forEach(([dx,sw])=>{c.beginPath();c.moveTo(x+dx*s,yb-.95*s);c.lineTo(x+(dx+sw)*s,yb);c.stroke()});
  c.beginPath();c.ellipse(x,yb-1.1*s,.85*s,.34*s,0,0,6.283);c.fill();c.beginPath();c.ellipse(x+.05*s,yb-1.32*s,.44*s,.38*s,0,Math.PI,6.283);c.fill();
  c.lineWidth=s*.2;c.beginPath();c.moveTo(x-.7*s,yb-1.18*s);c.quadraticCurveTo(x-1.2*s,yb-1.15*s,x-1.26*s,yb-1.74*s);c.stroke();
  c.beginPath();c.ellipse(x-1.4*s,yb-1.8*s,.25*s,.1*s,-.22,0,6.283);c.fill();
  c.lineWidth=s*.05;c.beginPath();c.moveTo(x+.84*s,yb-1.14*s);c.quadraticCurveTo(x+.98*s,yb-.95*s,x+.92*s,yb-.78*s);c.stroke();
  if(rider){c.beginPath();c.ellipse(x+.05*s,yb-1.98*s,.14*s,.32*s,0,0,6.283);c.fill();c.beginPath();c.arc(x+.05*s,yb-2.36*s,.12*s,0,6.283);c.fill()}c.restore()}
function palmS(c,x,yb,h,col,lean){c.save();c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';const tx=x+lean*h,ty=yb-h;
  c.beginPath();c.moveTo(x-h*.035,yb);c.quadraticCurveTo(x+lean*h*.3-h*.02,yb-h*.5,tx-h*.014,ty);c.lineTo(tx+h*.014,ty);c.quadraticCurveTo(x+lean*h*.3+h*.02,yb-h*.5,x+h*.035,yb);c.closePath();c.fill();
  for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*.37+(hsh(i,x)-.5)*.2,len=h*(.36+.12*hsh(i+3,x)),ex=tx+Math.cos(a)*len,ey=ty+Math.sin(a)*len*.55+len*.42*Math.abs(Math.cos(a)),cx=tx+Math.cos(a)*len*.55,cy=ty+Math.sin(a)*len*.6-len*.12;
    c.lineWidth=h*.018;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(cx,cy,ex,ey);c.stroke();c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(cx,cy-len*.09,ex,ey);c.quadraticCurveTo(cx,cy+len*.11,tx,ty);c.fill()}c.restore()}
Object.assign(SCENES,{
 desert(c,t){const o=scnLayer('desert',(c,W,H)=>{skyG(c,W,H,[[0,'#060920'],[.38,'#111a47'],[.56,'#2f2658'],[.66,'#694466'],[.72,'#b8705a'],[1,'#3a2238']]);starField(c,W,H,1100,7,.6);
    crescent(c,W*.78,H*.19,Math.min(W,H)*.045,-.5);
    /* dunes with a gentle rise and a steep slip face; faces turned to the moon catch its light, the others sink into shade */
    const lit=S2X.dLit||(S2X.dLit=(()=>{const mk=rgb=>{const q=document.createElement('canvas');q.width=1;q.height=128;const g=q.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(0,0,1,128);return q};return {w:mk('255,206,170'),s:mk('12,4,22')}})());
    const dune=(u,sd,fq)=>{const v=u*fq+hsh(sd,1)*3,i=Math.floor(v),q=v-i,amp=.5+.5*hsh(i,sd),r=.6+.18*hsh(i,sd+5);return (q<r?(1-Math.cos(Math.PI*q/r))/2:(1+Math.cos(Math.PI*(q-r)/(1-r)))/2)*amp+(fbm1(u*9,sd,3)-.5)*.1};
    const L=[[.71,.06,'#4b3355','#2b1d36',11,2.1,.35],[.78,.075,'#5e3d55','#2e1c30',23,1.6,.55],[.86,.085,'#71475a','#241521',31,1.25,.8],[.955,.07,'#3b2230','#120a10',43,1.05,1]];
    L.forEach(([y0,a,top,bot,sd,fq,k],li)=>{const st=Math.max(2,W/560),ys=[];for(let x=0;x<=W+st;x+=st)ys.push([x,H*y0-H*a*dune(x/W,sd,fq)]);
      const g=c.createLinearGradient(0,H*(y0-a*1.2),0,H);g.addColorStop(0,top);g.addColorStop(1,bot);c.fillStyle=g;c.beginPath();c.moveTo(0,H);ys.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(W,H);c.closePath();c.fill();
      const dep=H*a*1.6;ys.forEach(([x,y],i)=>{const n=ys[Math.min(ys.length-1,i+1)],p=ys[Math.max(0,i-1)],v=Math.max(-1,Math.min(1,(n[1]-p[1])/((n[0]-p[0])||1)*3.2));if(Math.abs(v)<.02)return;
        c.globalAlpha=v>0?.38*v*k:.42*-v*k;c.drawImage(v>0?lit.w:lit.s,x,y,st+1,dep)});c.globalAlpha=1;
      c.lineWidth=1.3*DPR;for(let i=1;i<ys.length;i++){const sl=(ys[i][1]-ys[i-1][1])/st;if(sl<=.02)continue;c.strokeStyle=`rgba(255,222,196,${Math.min(.5,sl*1.4)*k})`;c.beginPath();c.moveTo(ys[i-1][0],ys[i-1][1]);c.lineTo(ys[i][0],ys[i][1]);c.stroke()}
      const yAt=x=>ys[Math.max(0,Math.min(ys.length-1,Math.round(x/st)))][1];
      /* a small caravan on the second ridge, palms of an oasis on the third */
      if(li===1){const seg=ys.filter(([x])=>x>W*.14&&x<W*.36),top2=seg.reduce((a,b)=>b[1]<a[1]?b:a,seg[0]),sz=H*.014;[0,1,2,3].forEach(q=>{const x=top2[0]-W*.025+q*sz*3;camelS(c,x,yAt(x)+sz*.08,sz,'#170b1e',q===0)})}
      if(li===2)[[.06,.12,-.07],[.098,.092,.05],[.128,.072,-.03],[.9,.1,.06]].forEach(([u,hh,ln])=>{const x=W*u;palmS(c,x,yAt(x)+H*.006,H*hh,'#130818',ln)})})});
  c.drawImage(o,0,0);twinkles(c,'desert',140,9,.6,t);shootingStar(c,t,'dsh');
  if(!S2X.sand){const r=srnd(3);S2X.sand=[...Array(40)].map(()=>({x:r(),y:.83+r()*.12,s:.02+r()*.05,a:.08+r()*.18}))}const VHs=sceneVH();c.fillStyle='rgba(255,220,190,.5)';S2X.sand.forEach(p=>{const x=((p.x+t*p.s)%1)*CW;c.globalAlpha=p.a;c.fillRect(x,p.y*VHs+Math.sin(t*2+p.x*9)*3*DPR,1.6*DPR,.8*DPR)});c.globalAlpha=1},
 aurora2(c,t){const back=scnLayer('aur2b',(c,W,H)=>{skyG(c,W,H,[[0,'#01040c'],[.45,'#03142a'],[.7,'#08283a'],[1,'#030c14']]);starField(c,W,H,900,21,.7)});
  const front=scnLayer('aur2f',(c,W,H)=>{const hz=H*.72;
    /* sharp peaks with snow on top and an aurora-green rim, low hills on the shore, then the lake with the peaks mirrored in it */
    const st=Math.max(2,W/600),ys=[];for(let x=0;x<=W+st;x+=st){const u=x/W,rn=1-Math.abs(2*fbm1(u*4.6,5,6)-1),env=.35+.65*fbm1(u*1.4,8,2);ys.push([x,hz-H*.025-H*.24*env*Math.pow(rn,1.35)])}
    const mpath=()=>{c.beginPath();c.moveTo(0,hz);ys.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(W,hz);c.closePath()};
    mpath();const mg=c.createLinearGradient(0,hz-H*.22,0,hz);mg.addColorStop(0,'#0d2333');mg.addColorStop(1,'#06111a');c.fillStyle=mg;c.fill();
    c.save();mpath();c.clip();const sg=c.createLinearGradient(0,hz-H*.24,0,hz-H*.1);sg.addColorStop(0,'rgba(215,255,240,.5)');sg.addColorStop(1,'rgba(215,255,240,0)');c.fillStyle=sg;c.fillRect(0,hz-H*.26,W,H*.16);c.restore();
    c.strokeStyle='rgba(140,255,205,.3)';c.lineWidth=1.2*DPR;c.beginPath();ys.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
    ridgeN(c,W,H,hz-H*.008,H*.03,9,'#040c13',4);c.fillStyle='#030b12';c.fillRect(0,hz,W,H-hz);
    c.save();c.translate(0,hz*2);c.scale(1,-1);c.globalAlpha=.32;mpath();c.fillStyle='#0c2232';c.fill();c.globalAlpha=.12;c.strokeStyle='#8cffcd';c.stroke();c.restore();
    const g=c.createLinearGradient(0,hz,0,H);g.addColorStop(0,'rgba(120,200,220,.06)');g.addColorStop(1,'rgba(0,0,0,.35)');c.fillStyle=g;c.fillRect(0,hz,W,H-hz);c.fillStyle='#030b12';c.fillRect(0,H,W,CH-H)},true);
  c.drawImage(back,0,0);twinkles(c,'aur',90,4,.55,t);
  if(!S2X.aurStrip){const s=document.createElement('canvas');s.width=1;s.height=128;const g=s.getContext('2d'),gr=g.createLinearGradient(0,128,0,0);gr.addColorStop(0,'rgba(90,255,170,.0)');gr.addColorStop(.06,'rgba(90,255,170,.85)');gr.addColorStop(.35,'rgba(60,220,170,.45)');gr.addColorStop(.75,'rgba(150,90,255,.22)');gr.addColorStop(1,'rgba(150,90,255,0)');g.fillStyle=gr;g.fillRect(0,0,1,128);S2X.aurStrip=s}
  /* the curtains are soft, so they are drawn into a small buffer (at most 640 px wide) and scaled up: same look, a fraction of the work on a
     phone at 3x pixels. The buffer also gives the lake its reflection, instead of reading the whole screen back every frame. */
  const VH=sceneVH(),hz=VH*.72,bw=Math.min(CW,640),bh=Math.max(1,Math.round(VH*bw/CW));let B=S2X.aurBuf;if(!B||B.width!==bw||B.height!==bh){B=S2X.aurBuf=document.createElement('canvas');B.width=bw;B.height=bh}
  const b=B.getContext("2d"),st=4;b.clearRect(0,0,bw,bh);b.globalCompositeOperation='lighter';[[0,.5],[2.1,.35],[4.2,.28]].forEach(([ph,al])=>{b.globalAlpha=al;for(let x=0;x<bw;x+=st){const u=x/bw,y=bh*(.36+.07*Math.sin(u*5.2+t*.22+ph)+.035*Math.sin(u*13-t*.37+ph*2)),L=bh*(.16+.09*Math.sin(u*7+t*.3+ph*1.7)+.05*Math.sin(u*21+t*.6));b.drawImage(S2X.aurStrip,x,y-L,st+.6,L)}});b.globalAlpha=1;b.globalCompositeOperation='source-over';
  c.save();c.globalCompositeOperation='lighter';c.drawImage(B,0,0,CW,VH);c.restore();
  c.drawImage(front,0,0);c.save();c.globalAlpha=.2;c.globalCompositeOperation='lighter';c.translate(0,hz*2);c.scale(1,-1);c.drawImage(B,0,bh*.12,bw,bh*.6,0,VH*.12+(hz-VH*.12)*.45,CW,(hz-VH*.12)*.55);c.restore();
  /* light ripples on the lake, catching the green */
  if(!S2X.rip){const r=srnd(12);S2X.rip=[...Array(70)].map(()=>({x:r(),y:r(),w:.015+r()*.05,a:.05+r()*.12,f:.15+r()*.4,p:r()*6.3}))}
  c.fillStyle='rgb(150,255,215)';S2X.rip.forEach(q=>{const y=hz+(VH-hz)*(.04+q.y*.94),x=((q.x+Math.sin(t*q.f+q.p)*.012)%1+1)%1*CW;c.globalAlpha=q.a*(.55+.45*Math.sin(t*q.f*2.3+q.p));c.fillRect(x,y,q.w*CW*(.4+q.y),Math.max(1,1.1*DPR))});c.globalAlpha=1},
 underwater(c,t){const o=scnLayer('uw',(c,W,H)=>{skyG(c,W,H,[[0,'#0d5a78'],[.3,'#08405e'],[.7,'#04233a'],[1,'#02111e']]);
    const r=srnd(17);c.fillStyle='#02121c';c.beginPath();c.moveTo(0,H);for(let x=0;x<=W+8;x+=W/240)c.lineTo(x,H*.9-(fbm1(x/W*5,4,4)-.5)*H*.08);c.lineTo(W,H);c.closePath();c.fill();
    for(let i=0;i<14;i++){const x=r()*W,h=H*(.06+r()*.12);c.strokeStyle=`rgba(${120+r()*80|0},${40+r()*40|0},${80+r()*40|0},.55)`;c.lineWidth=(3+r()*4)*DPR;c.lineCap='round';for(let j=0;j<4;j++){c.beginPath();c.moveTo(x,H*.92);c.quadraticCurveTo(x+(r()-.5)*h*.6,H*.92-h*.5,x+(r()-.5)*h*.8,H*.92-h*(.7+r()*.4));c.stroke()}}});
  c.drawImage(o,0,0);c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<7;i++){const x=CW*(.08+i*.14)+Math.sin(t*.25+i*1.7)*CW*.04,w0=CW*.025,w1=CW*(.07+.03*Math.sin(t*.4+i)),g=c.createLinearGradient(0,0,0,CH*.85);g.addColorStop(0,`rgba(190,240,255,${.13+.05*Math.sin(t*.7+i)})`);g.addColorStop(1,'rgba(190,240,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(x-w0,0);c.lineTo(x+w0,0);c.lineTo(x+w1+CW*.06,CH*.85);c.lineTo(x-w1+CW*.06,CH*.85);c.closePath();c.fill()}
  c.strokeStyle='rgba(210,250,255,.12)';c.lineWidth=1.5*DPR;for(let j=0;j<5;j++){c.beginPath();for(let x=0;x<=CW;x+=CW/80){const y=CH*(.02+j*.022)+Math.sin(x/CW*18+t*1.4+j)*4*DPR+Math.sin(x/CW*41-t*2+j*3)*2*DPR;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}c.restore();
  if(!S2X.kelp){const r=srnd(8);S2X.kelp=[...Array(9)].map(()=>({x:r(),h:.18+r()*.22,p:r()*6,w:(4+r()*4)}))}c.lineCap='round';S2X.kelp.forEach(k=>{const VH=sceneVH(),x=k.x*CW,yb=VH*.95,h=k.h*VH;c.strokeStyle='rgba(10,70,50,.85)';c.lineWidth=k.w*DPR;c.beginPath();c.moveTo(x,yb);c.quadraticCurveTo(x+Math.sin(t*.8+k.p)*h*.18,yb-h*.5,x+Math.sin(t*.6+k.p+1)*h*.28,yb-h);c.stroke()});
  if(!S2X.bub){const r=srnd(12);S2X.bub=[...Array(36)].map(()=>({x:r(),y:r(),s:.03+r()*.05,r:1.5+r()*4,p:r()*6}))}S2X.bub.forEach(b=>{const y=1.05-((b.y+t*b.s)%1.1),x=b.x*CW+Math.sin(t*1.6+b.p)*6*DPR,R=b.r*DPR;c.strokeStyle='rgba(220,250,255,.5)';c.lineWidth=1*DPR;c.beginPath();c.arc(x,y*CH,R,0,6.283);c.stroke();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.arc(x-R*.35,y*CH-R*.35,R*.28,0,6.283);c.fill()})},
 synthwave(c,t){const hz=sceneVH()*.62,o=scnLayer('syn',(c,W,H)=>{const hz=H*.62;skyG(c,W,H,[[0,'#090120'],[.35,'#24093f'],[.55,'#6d1a63'],[.62,'#ff5f8f'],[.621,'#16031f'],[1,'#0a0112']]);starField(c,W,H,500,33,.5,.02);
    const R=H*.2,sx=W/2,sy=H*.5,s=document.createElement('canvas');s.width=s.height=Math.ceil(R*2+4);const g=s.getContext('2d'),gr=g.createLinearGradient(0,0,0,R*2);gr.addColorStop(0,'#ffe66d');gr.addColorStop(.55,'#ff8a5b');gr.addColorStop(1,'#ff3d9a');g.fillStyle=gr;g.beginPath();g.arc(R+2,R+2,R,0,6.283);g.fill();
    g.globalCompositeOperation='destination-out';for(let i=0;i<7;i++){const y=R*1.05+i*R*.14,h=R*(.025+i*.012);g.fillRect(0,y,R*2+4,h)}const gl=c.createRadialGradient(sx,sy,R*.6,sx,sy,R*2.2);gl.addColorStop(0,'rgba(255,90,160,.35)');gl.addColorStop(1,'rgba(255,90,160,0)');c.fillStyle=gl;c.fillRect(0,0,W,hz);c.drawImage(s,sx-R-2,sy-R-2);
    c.save();c.beginPath();c.rect(0,0,W,hz);c.clip();const r=srnd(4);[[.0,.42],[.58,1.0]].forEach(([a,b])=>{let x=W*a;c.beginPath();c.moveTo(x,hz);while(x<W*b){const w=W*(.04+r()*.07),h=H*(.05+r()*.11);c.lineTo(x+w/2,hz-h);c.lineTo(x+w,hz);x+=w*.7}c.fillStyle='#1c0730';c.fill();c.strokeStyle='rgba(255,80,220,.75)';c.lineWidth=1.6*DPR;c.stroke()});c.restore();c.fillStyle='rgba(255,95,143,.9)';c.fillRect(0,hz-1*DPR,W,2*DPR)});
  c.drawImage(o,0,0);c.save();c.beginPath();c.rect(0,hz,CW,CH-hz);c.clip();const cx=CW/2,lw=Math.max(1,1.4*DPR);
  const line=(x1,y1,x2,y2)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()};c.lineCap='round';
  [[6*DPR,'rgba(255,60,200,.18)'],[lw,'rgba(255,120,230,.9)']].forEach(([w,col])=>{c.lineWidth=w;c.strokeStyle=col;for(let i=-14;i<=14;i++)line(cx+i*CW*.018,hz,cx+i*CW*.16,CH);const N=14,ph=(t*.55)%1;for(let j=0;j<N;j++){const d=(j+ph)/N,y=hz+(CH-hz)*Math.pow(d,2.3);line(0,y,CW,y)}});c.restore()},
 nebula(c,t){const o=scnLayer('neb',(c,W,H)=>{c.fillStyle='#03030b';c.fillRect(0,0,W,H);const w=Math.ceil(W/4),h=Math.ceil(H/4),s=document.createElement('canvas');s.width=w;s.height=h;const g=s.getContext('2d'),id=g.createImageData(w,h),d=id.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w*3.2,v=y/h*1.8;let n=0,a=.5,f=1;for(let k=0;k<5;k++){n+=a*vnoise2(u*f+11,v*f+3,5+k);f*=2;a*=.5}let m=0;a=.5;f=1;for(let k=0;k<4;k++){m+=a*vnoise2(u*f*1.3+40,v*f*1.3,30+k);f*=2;a*=.5}
      const band=Math.exp(-Math.pow((v/1.8-.45-(u/3.2-.5)*.35)*3.2,2)),A=Math.max(0,n-.42)*2.4*band,B=Math.max(0,m-.48)*2.6*band,i=(y*w+x)*4;
      d[i]=Math.min(255,8+A*190+B*40);d[i+1]=Math.min(255,6+A*40+B*150);d[i+2]=Math.min(255,20+A*170+B*190);d[i+3]=255}
    g.putImageData(id,0,0);c.imageSmoothingQuality='high';c.drawImage(s,0,0,W,H);starField(c,W,H,1400,61,1,.05);
    const r=srnd(9);for(let i=0;i<7;i++){const x=r()*W,y=r()*H*.8,R=(10+r()*14)*DPR;star4(c,x,y,R,'rgba(255,255,255,.8)');const gl=c.createRadialGradient(x,y,0,x,y,R*1.6);gl.addColorStop(0,'rgba(200,220,255,.5)');gl.addColorStop(1,'rgba(200,220,255,0)');c.fillStyle=gl;c.fillRect(x-R*2,y-R*2,R*4,R*4)}});
  c.drawImage(o,0,0);twinkles(c,'neb',160,14,.95,t)},
 forest(c,t){const o=scnLayer('for',(c,W,H)=>{skyG(c,W,H,[[0,'#020a12'],[.45,'#08202b'],[.7,'#123238'],[1,'#071216']]);starField(c,W,H,500,71,.45);const mg=c.createRadialGradient(W*.25,H*.2,0,W*.25,H*.2,H*.3);mg.addColorStop(0,'rgba(230,240,255,.25)');mg.addColorStop(1,'rgba(230,240,255,0)');c.fillStyle=mg;c.fillRect(0,0,W,H);c.fillStyle='#e8f0ff';c.beginPath();c.arc(W*.25,H*.2,H*.035,0,6.283);c.fill();
    const r=srnd(5);[[.62,.2,'#0b2228',36],[.72,.24,'#071a1f',30],[.84,.3,'#030d10',22]].forEach(([yb,h,col,n],li)=>{for(let i=0;i<n;i++){const x=(i+r()*.8)/n*W*1.05-W*.02;pine(c,x,H*yb+r()*H*.03,H*h*(.7+r()*.5),col)}c.fillStyle=col;c.fillRect(0,H*yb,W,H);
      const fg=c.createLinearGradient(0,H*(yb-.06),0,H*(yb+.02));fg.addColorStop(0,'rgba(170,210,210,0)');fg.addColorStop(.6,'rgba(170,210,210,.09)');fg.addColorStop(1,'rgba(170,210,210,0)');c.fillStyle=fg;c.fillRect(0,H*(yb-.06),W,H*.08)})});
  c.drawImage(o,0,0);const sp=sprite('ff','215,255,120');if(!S2X.ff){const r=srnd(19);S2X.ff=[...Array(46)].map(()=>({x:r(),y:.45+r()*.45,a:.02+r()*.05,b:.02+r()*.04,f:.2+r()*.5,p:r()*6.3,bl:1.5+r()*3}))}
  c.save();c.globalCompositeOperation='lighter';S2X.ff.forEach(f=>{const x=(f.x+Math.sin(t*f.f+f.p)*f.a)*CW,y=(f.y+Math.sin(t*f.f*1.3+f.p*2)*f.b)*CH,on=Math.max(0,Math.sin(t*f.bl+f.p*3)),s=(10+on*12)*DPR;c.globalAlpha=.25+on*.75;c.drawImage(sp,x-s,y-s,s*2,s*2)});c.restore()},
 lanterns(c,t){const hz=sceneVH()*.7,o=scnLayer('lan',(c,W,H)=>{const hz=H*.7;skyG(c,W,H,[[0,'#140c2e'],[.35,'#3a1d50'],[.58,'#8f3f5f'],[.7,'#ee9a5e'],[.7001,'#2a1630'],[1,'#0d0712']]);starField(c,W,H,300,5,.35,.02);
    ridgeN(c,W,H,hz,H*.04,12,'#2b1531',2);const g=c.createLinearGradient(0,hz,0,H);g.addColorStop(0,'rgba(238,154,94,.35)');g.addColorStop(.25,'rgba(143,63,95,.18)');g.addColorStop(1,'rgba(10,6,14,0)');c.fillStyle=g;c.fillRect(0,hz,W,H-hz);
    c.strokeStyle='rgba(255,200,160,.08)';c.lineWidth=1*DPR;for(let i=0;i<40;i++){const y=hz+(H-hz)*Math.pow(i/40,1.6);c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}});
  /* one lantern body painted once and reused (a gradient per lantern per frame was most of this scene's cost on phones); sorted once, far to near */
  c.drawImage(o,0,0);const sp=sprite('lan','255,170,80');if(!S2X.lan){const r=srnd(27);S2X.lan=[...Array(38)].map(()=>({x:r(),y:r(),z:.35+r()*.75,p:r()*6.3})).sort((a,b)=>a.z-b.z)}
  if(!S2X.lanBody){const q=document.createElement('canvas'),S=64;q.width=S;q.height=S;const g=q.getContext('2d'),s0=46,cx=S/2,cy=S/2+2.3,gr=g.createLinearGradient(0,cy-s0,0,cy+s0);gr.addColorStop(0,'#ffe0a0');gr.addColorStop(1,'#ff8a3d');g.fillStyle=gr;
    g.beginPath();g.moveTo(cx-s0*.45,cy-s0*.7);g.lineTo(cx+s0*.45,cy-s0*.7);g.lineTo(cx+s0*.6,cy+s0*.6);g.lineTo(cx-s0*.6,cy+s0*.6);g.closePath();g.fill();g.fillStyle='rgba(255,255,220,.9)';g.fillRect(cx-s0*.18,cy+s0*.35,s0*.36,s0*.18);S2X.lanBody={q,u:1/46,cx:32,cy:34.3}}
  const LB=S2X.lanBody;S2X.lan.forEach(L=>{const sp2=.012*L.z,y=hz-((L.y+t*sp2)%1)*hz*1.05,x=(L.x+Math.sin(t*.3+L.p)*.01)*CW,s=(9+L.z*12)*DPR;if(y<-s)return;
    c.globalCompositeOperation='lighter';c.globalAlpha=.5+L.z*.4;c.drawImage(sp,x-s*2.2,y-s*2.2,s*4.4,s*4.4);c.globalCompositeOperation='source-over';c.globalAlpha=1;
    const k=s*LB.u;c.drawImage(LB.q,x-LB.cx*k,y-LB.cy*k,64*k,64*k);
    const ry=hz+(hz-y)*.3;if(ry<CH){c.globalCompositeOperation='lighter';c.globalAlpha=.18*L.z;c.fillStyle='#ffb060';c.fillRect(x-s*.3,ry,s*.6,s*2.2);c.globalCompositeOperation='source-over';c.globalAlpha=1}})},
 stage(c,t){const o=scnLayer('stg',(c,W,H)=>{skyG(c,W,H,[[0,'#07040a'],[.7,'#120a10'],[.78,'#1c120c'],[1,'#0b0705']]);
    const fl=H*.78;for(let i=0;i<14;i++){c.fillStyle=`rgba(255,220,180,${.025+(i%3)*.01})`;c.fillRect(0,fl+(H-fl)*Math.pow(i/14,1.5),W,1*DPR)}
    const cur=(x0,x1,dir)=>{const n=9,w=(x1-x0)/n;for(let i=0;i<n;i++){const x=x0+i*w,g=c.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'#2a0408');g.addColorStop(.5,i%2?'#6a0f1a':'#5a0c16');g.addColorStop(1,'#220307');c.fillStyle=g;c.beginPath();c.moveTo(x,0);c.lineTo(x+w,0);c.lineTo(x+w+(dir*w*.3),fl);c.lineTo(x+(dir*w*.3),fl);c.closePath();c.fill()}};cur(0,W*.16,1);cur(W*.84,W,-1);
    c.fillStyle='#3c060d';c.beginPath();c.moveTo(0,0);c.lineTo(W,0);c.lineTo(W,H*.07);for(let i=12;i>=0;i--){const x=i/12*W;c.quadraticCurveTo(x+W/24,H*.115,x,H*.07)}c.closePath();c.fill();c.fillStyle='rgba(212,173,98,.5)';c.fillRect(0,H*.068,W,1.5*DPR)});
  c.drawImage(o,0,0);c.save();c.globalCompositeOperation='lighter';const fl=sceneVH()*.78;
  const cones=[[.3,.6,.9],[.5,.4,1.3],[.7,.7,.7]].map(([bx,sp,ph])=>{const tx=CW*(bx+.08*Math.sin(t*.35*sp+ph)),sx=CW*bx;return [sx,tx]});
  cones.forEach(([sx,tx])=>{const g=c.createLinearGradient(0,0,0,fl);g.addColorStop(0,'rgba(255,236,200,.18)');g.addColorStop(1,'rgba(255,236,200,.03)');c.fillStyle=g;c.beginPath();c.moveTo(sx-CW*.01,0);c.lineTo(sx+CW*.01,0);c.lineTo(tx+CW*.09,fl);c.lineTo(tx-CW*.09,fl);c.closePath();c.fill();
    const p=c.createRadialGradient(tx,fl,0,tx,fl,CW*.11);p.addColorStop(0,'rgba(255,236,200,.22)');p.addColorStop(1,'rgba(255,236,200,0)');c.save();c.translate(tx,fl);c.scale(1,.22);c.translate(-tx,-fl);c.fillStyle=p;c.beginPath();c.arc(tx,fl,CW*.11,0,6.283);c.fill();c.restore()});
  if(!S2X.motes){const r=srnd(44);S2X.motes=[...Array(70)].map(()=>({x:r(),y:r()*.78,s:.004+r()*.01,p:r()*6.3}))}c.fillStyle='rgba(255,240,210,.7)';S2X.motes.forEach(m=>{const x=(m.x+Math.sin(t*.2+m.p)*.01)*CW,y=((m.y+t*m.s)%.78)*sceneVH();const near=cones.some(([sx,tx])=>{const f=Math.min(1,y/fl),cxx=sx+(tx-sx)*f;return Math.abs(x-cxx)<CW*(.01+.08*f)});if(!near)return;c.globalAlpha=.5+.5*Math.sin(t*3+m.p);c.fillRect(x,y,1.4*DPR,1.4*DPR)});c.restore()},
 snow(c,t){const o=scnLayer('snw',(c,W,H)=>{skyG(c,W,H,[[0,'#08101f'],[.5,'#18284a'],[.72,'#2d4066'],[1,'#1a2438']]);starField(c,W,H,400,15,.5);crescent(c,W*.2,H*.17,Math.min(W,H)*.035,.6);
    [[.74,.05,'#a9bad6',8],[.8,.05,'#c8d5ea',14],[.9,.04,'#e2eaf6',21]].forEach(([y0,a,col,sd],i)=>{ridgeN(c,W,H,H*y0,H*a,sd,col,2.2,3);if(i===1){const r=srnd(sd);for(let k=0;k<22;k++)pine(c,r()*W,H*(y0+.01),H*(.08+r()*.07),'#0d1b29','rgba(235,242,255,.9)')}});
    const cx=W*.68,cy=H*.81;c.fillStyle='#2a1d1a';c.fillRect(cx,cy-H*.05,W*.07,H*.05);c.fillStyle='#e9eef8';c.beginPath();c.moveTo(cx-W*.008,cy-H*.05);c.lineTo(cx+W*.035,cy-H*.09);c.lineTo(cx+W*.078,cy-H*.05);c.closePath();c.fill();
    [[.012,.022],[.045,.022]].forEach(([dx,dy])=>{const x=cx+W*dx,y=cy-H*dy,w=W*.012,h=H*.014;const gl=c.createRadialGradient(x+w/2,y+h/2,0,x+w/2,y+h/2,w*3);gl.addColorStop(0,'rgba(255,200,110,.45)');gl.addColorStop(1,'rgba(255,200,110,0)');c.fillStyle=gl;c.fillRect(x-w*3,y-w*3,w*7,w*7);c.fillStyle='#ffcf7a';c.fillRect(x,y,w,h)})});
  c.drawImage(o,0,0);if(!S2X.snow){const r=srnd(31);S2X.snow=[...Array(240)].map(()=>({x:r(),y:r(),z:.3+r()*.9,p:r()*6.3}))}
  c.fillStyle='rgba(255,255,255,.85)';S2X.snow.forEach(f=>{const y=(f.y+t*.03*f.z)%1.05,x=((f.x+Math.sin(t*.5*f.z+f.p)*.015+t*.004)%1+1)%1;c.globalAlpha=.35+.55*f.z;c.beginPath();c.arc(x*CW,y*CH,(.8+f.z*1.8)*DPR,0,6.283);c.fill()});c.globalAlpha=1},
 board(c,t){const o=scnLayer('brd',(c,W,H)=>{skyG(c,W,H,[[0,'#1b3027'],[1,'#13241d']]);const r=srnd(3);c.lineCap='round';
    for(let i=0;i<60;i++){c.strokeStyle=`rgba(255,255,255,${.012+r()*.02})`;c.lineWidth=(20+r()*60)*DPR;const x=r()*W,y=r()*H;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+(r()-.5)*W*.2,y+(r()-.5)*H*.1,x+(r()-.5)*W*.3,y+(r()-.5)*H*.1);c.stroke()}
    c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=1.4*DPR;for(let s=0;s<2;s++)for(let l=0;l<5;l++){const y=H*(.1+s*.16)+l*H*.018;c.beginPath();for(let x=W*.06;x<=W*.94;x+=W/90)c.lineTo(x,y+(r()-.5)*1.2*DPR);c.stroke()}
    c.font=`${H*.09}px serif`;c.fillStyle='rgba(255,255,255,.18)';c.fillText('𝄞',W*.065,H*.19);c.fillText('𝄢',W*.065,H*.35)});c.drawImage(o,0,0)}});
Object.assign(BGS,{desert:['ليل الصحراء','linear-gradient(#060920,#111a47 38%,#6c4466 68%,#b8705a 74%,#3a2238)'],aurora2:['شفق فوق البحيرة','linear-gradient(#01040c,#03142a 45%,#0f5a4a 60%,#030c14)'],underwater:['تحت الماء','linear-gradient(#0d5a78,#04233a 70%,#02111e)'],
  synthwave:['ريترو الثمانينات','linear-gradient(#090120,#6d1a63 55%,#ff5f8f 62%,#16031f 62%)'],nebula:['سديم','radial-gradient(#3a1d5c,#0b2a3a 50%,#03030b)'],forest:['يراعات الغابة','linear-gradient(#020a12,#123238 70%,#071216)'],
  lanterns:['فوانيس السما','linear-gradient(#140c2e,#8f3f5f 58%,#ee9a5e 70%,#2a1630 70%)'],stage:['مسرح الحفلة','linear-gradient(90deg,#5a0c16 12%,#120a10 12% 88%,#5a0c16 88%)'],snow:['ليلة ثلج','linear-gradient(#08101f,#2d4066 72%,#e2eaf6 88%)'],board:['سبورة','linear-gradient(#1b3027,#13241d)']});
/* save the current background as a 4K picture (also nice as a desktop or phone wallpaper) */
function bgTo4K(){const W=3840,H=2160,sv=[CW,CH,DPR],cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  try{CW=W;CH=H;DPR=2;S2X.vh=H;if(S.bgImg&&(bgImg||bgVid)){const src=bgVid||bgImg,iw=bgVid?bgVid.videoWidth:bgImg.naturalWidth,ih=bgVid?bgVid.videoHeight:bgImg.naturalHeight,s=Math.max(W/iw,H/ih);g.drawImage(src,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s)}else drawBgInto(g,S.bg,T())}
  finally{[CW,CH,DPR]=sv;S2X.vh=0;for(const k in SCNX.cache)delete SCNX.cache[k];bgCache=null}
  cv.toBlob(b=>{if(!b){toast('ما قدرت أحفظ الصورة');return}const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`خلفية ${(BGS[S.bg]||['مخصصة'])[0]} 4K.png`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast('حفظت الخلفية صورة 4K')},'image/png')}
window.bgTo4K=bgTo4K;
(()=>{const b=$('#stBg4K');if(b)b.onclick=bgTo4K})();
try{drawBgBtns()}catch(e){}
