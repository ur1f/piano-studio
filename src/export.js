/* ---------- studio-quality video export: every frame drawn at its exact time and encoded on the graphics card (WebCodecs + MP4) ----------
   no dropped frames, constant frame rate, sound rendered offline at 48 kHz and muxed in perfect sync */
async function exportMp4(r,opt={}){if(REC.on||EXP.on)return;if(!window.VideoEncoder||!window.VideoFrame){msg('هالنسخة ما تدعم التصدير السريع، استخدم "اصنع فيديو"');return}
  eng();EXP.on=true;const bar=$('#stExpBar');bar.hidden=false;const prog=f=>{$('i',bar).style.width=Math.round(f*100)+'%'};let fail=null;
  try{await loadScript('mp4mux.js');msg('أجهّز الصوت بجودة الاستوديو…',4000);
    const abuf=await renderRecBuffer(r);
    REC.capRes=S.aspect==='auto';layout();const W=CW&~1,H=CH&~1,fps=S.fps||60;
    const vbr=S.mbps?S.mbps*1e6:Math.round((BITRATE[S.res]||24e6)*1.6*(fps>=120?1.6:fps<=30?.7:1));
    const pick=async()=>{for(const codec of ['avc1.640034','avc1.640033','avc1.640028','avc1.4d0028']){for(const hw of ['prefer-hardware','no-preference']){const c={codec,width:W,height:H,bitrate:vbr,framerate:fps,hardwareAcceleration:hw,bitrateMode:'variable',avc:{format:'avc'}};try{const s=await VideoEncoder.isConfigSupported(c);if(s.supported)return c}catch(e){}}}return null};
    const vcfg=await pick();if(!vcfg)throw new Error('codec');
    let acfg={codec:'mp4a.40.2',sampleRate:abuf.sampleRate,numberOfChannels:2,bitrate:320000},acodec='aac';
    try{if(!(await AudioEncoder.isConfigSupported(acfg)).supported){acfg={codec:'opus',sampleRate:48000,numberOfChannels:2,bitrate:510000};acodec='opus'}}catch(e){acfg={codec:'opus',sampleRate:48000,numberOfChannels:2,bitrate:510000};acodec='opus'}
    const {Muxer,ArrayBufferTarget}=Mp4Muxer;const target=new ArrayBufferTarget();
    const mux=new Muxer({target,video:{codec:'avc',width:W,height:H,frameRate:fps},audio:{codec:acodec,sampleRate:acfg.sampleRate,numberOfChannels:2},fastStart:'in-memory',firstTimestampBehavior:'offset'});
    const venc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>fail=e});venc.configure(vcfg);
    /* drive the studio with a virtual clock; the live engine stays silent, the sound comes from the offline render */
    window.__mute=true;const base=1000;VCLK=base;lastT=base;[...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'silent'));
    const ev=r.ev.slice().sort((a,b)=>a[0]-b[0]);let ei=0;const lead=.05,total=r.dur/1000+lead+1.6,N=Math.ceil(total*fps);
    for(let i=0;i<N;i++){if(fail)throw fail;const t=i/fps;VCLK=base+t;
      while(ei<ev.length&&ev[ei][0]/1000+lead<=t+1e-6){const [et,k,a,v]=ev[ei++];if(k===1)BUS.emit('on',a,v/127,'play');else if(k===0)BUS.emit('off',a,0,'play');else BUS.emit('pedal',!!a,0,'play')}
      frameBody();const vf=new VideoFrame(cv,{timestamp:Math.round(t*1e6),duration:Math.round(1e6/fps)});venc.encode(vf,{keyFrame:i%(fps*2)===0});vf.close();
      while(venc.encodeQueueSize>6){await new Promise(r=>setTimeout(r,1))}
      if(i%15===0){prog(i/N*.92);await new Promise(r=>setTimeout(r,0))}}
    [...BUS.held.keys()].forEach(m=>BUS.emit('off',m,0,'play'));BUS.emit('pedal',false,0,'play');await venc.flush();venc.close();
    /* sound */
    const aenc=new AudioEncoder({output:(c,m)=>mux.addAudioChunk(c,m),error:e=>fail=e});aenc.configure(acfg);
    const L=abuf.getChannelData(0),R=abuf.getChannelData(1),sr=abuf.sampleRate,step=4096,alen=Math.min(L.length,Math.ceil(total*sr));
    for(let p=0;p<alen;p+=step){const n=Math.min(step,alen-p);const d=new Float32Array(n*2);d.set(L.subarray(p,p+n),0);d.set(R.subarray(p,p+n),n);
      const ad=new AudioData({format:'f32-planar',sampleRate:sr,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(p/sr*1e6),data:d});aenc.encode(ad);ad.close();if(p%(step*40)===0){prog(.92+.07*p/alen);await new Promise(r=>setTimeout(r,0))}}
    await aenc.flush();aenc.close();if(fail)throw fail;mux.finalize();prog(1);
    const blob=new Blob([target.buffer],{type:'video/mp4'});await IDB.put(r.id+':v',blob);r.hasVid=true;saveRecs();renderRecs();
    saveFile(r.name.replace(/[\\/:*?"<>|]/g,'-')+'.mp4',blob);msg(`الفيديو جاهز ✓ ${W}×${H}، ${fps} إطار ثابت، ${(blob.size/1048576).toFixed(1)} ميقا`,5000)}
  catch(e){console.warn(e);msg(e&&e.message==='codec'?'كرت الشاشة ما يدعم هالدقة، جرّب دقة أقل':'ما قدرت أكمل التصدير: '+(e&&e.message||e),6000)}
  finally{VCLK=null;lastT=T();window.__mute=false;EXP.on=false;bar.hidden=true;if(REC.capRes){REC.capRes=false;setTimeout(layout,50)}}}
window.exportMp4=exportMp4;
