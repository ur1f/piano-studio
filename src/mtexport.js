/* ================= MONTAGE: fast export on the graphics card =================
   Every frame is drawn at its exact time and encoded with WebCodecs into an MP4, so the export runs faster than
   real time, never drops a frame, and the window can be in the background.
   Video sources: MP4/MOV files are decoded straight from the file (only the samples a frame needs are read from
   disk, so a big gameplay clip never sits in RAM). Any other format falls back to seeking a video element per frame.
   Sound: the whole mix is rendered offline at 48 kHz through the master rack, then encoded and muxed in sync. */

/* MP4 sample table without loading the file: walk the top-level boxes, hand only ftyp+moov to mp4box */
async function mp4Index(blob){
  const rd=async(o,n)=>new Uint8Array(await blob.slice(o,o+n).arrayBuffer());
  let off=0,ftyp=null,moov=null;
  while(off+8<=blob.size){
    const h=await rd(off,16),dv=new DataView(h.buffer,h.byteOffset,h.byteLength);
    let sz=dv.getUint32(0),hs=8;const ty=String.fromCharCode(h[4],h[5],h[6],h[7]);
    if(sz===1){sz=Number(dv.getBigUint64(8));hs=16}else if(sz===0)sz=blob.size-off;
    if(sz<hs)return null;
    if(ty==='ftyp')ftyp=[off,sz];else if(ty==='moov')moov=[off,sz];else if(ty==='moof')return null;/* fragmented MP4: use the fallback */
    off+=sz}
  if(!moov||moov[1]>256e6)return null;
  await loadScript('mp4box.js');
  const f=MP4Box.createFile();let info=null;f.onReady=i=>info=i;f.onError=()=>{};
  for(const b of [ftyp,moov]){if(!b)continue;const ab=await blob.slice(b[0],b[0]+b[1]).arrayBuffer();ab.fileStart=b[0];f.appendBuffer(ab)}
  f.flush();
  if(!info||!info.videoTracks.length)return null;
  const vt=info.videoTracks[0],e=f.getTrackById(vt.id).mdia.minf.stbl.stsd.entries[0];
  const box=e.avcC||e.hvcC||e.vpcC||e.av1C;let desc;
  if(box){const ds=new DataStream(undefined,0,DataStream.BIG_ENDIAN);box.write(ds);desc=new Uint8Array(ds.buffer,8)}
  const samples=f.getTrackSamplesInfo(vt.id).map(s=>({o:s.offset,n:s.size,t:s.cts/s.timescale,d:s.duration/s.timescale,k:!!s.is_sync}));
  if(!samples.length)return null;
  return {codec:vt.codec,w:vt.video.width,h:vt.video.height,desc,samples}}

/* decodes one clip's frames in order; frameAt(t) returns the frame shown at source time t */
class MP4Reader{
  constructor(blob,ix){this.blob=blob;this.ix=ix;this.q=[];this.cur=null;this.err=null;this.next=0;this.done=false;this.lastT=-1;this.wake=null}
  async open(){const ix=this.ix;
    for(const hw of ['prefer-hardware','no-preference']){const cfg={codec:ix.codec,codedWidth:ix.w,codedHeight:ix.h,hardwareAcceleration:hw};if(ix.desc)cfg.description=ix.desc;
      try{if((await VideoDecoder.isConfigSupported(cfg)).supported){this.cfg=cfg;break}}catch(e){}}
    if(!this.cfg)throw new Error('decoder');
    this.dec=new VideoDecoder({output:f=>{this.q.push(f);if(this.wake){const w=this.wake;this.wake=null;w()}},error:e=>{this.err=e;if(this.wake)this.wake()}});
    this.dec.configure(this.cfg);return this}
  seek(t){const S=this.ix.samples;let k=0;for(let i=0;i<S.length;i++){if(S[i].k&&S[i].t<=t+1e-4)k=i;if(S[i].t>t+5)break}
    this.q.forEach(f=>f.close());this.q=[];if(this.dec.state==='configured')this.dec.reset();this.dec.configure(this.cfg);this.next=k;this.done=false}
  async feed(){const S=this.ix.samples;let n=0;
    while(this.next<S.length&&n<8&&this.dec.decodeQueueSize<12){const s=S[this.next++];
      const data=new Uint8Array(await this.blob.slice(s.o,s.o+s.n).arrayBuffer());
      this.dec.decode(new EncodedVideoChunk({type:s.k?'key':'delta',timestamp:Math.round(s.t*1e6),duration:Math.round(s.d*1e6),data}));n++}
    if(this.next>=S.length&&!this.done){this.done=true;await this.dec.flush()}}
  async frameAt(t){if(this.err)throw this.err;
    /* jump when going backwards or far ahead; otherwise keep decoding forward */
    if(this.lastT<0||t<this.lastT-1e-3||t>this.lastT+2)this.seek(t);this.lastT=t;
    const us=t*1e6+500;
    for(let guard=0;guard<100000;guard++){if(this.err)throw this.err;
      if(this.q.some(f=>f.timestamp>us)||(this.done&&this.dec.decodeQueueSize===0))break;
      if(!this.done)await this.feed();
      if(!this.q.some(f=>f.timestamp>us)&&!(this.done&&this.dec.decodeQueueSize===0))await new Promise(r=>{this.wake=r;setTimeout(r,15)})}
    this.q.sort((a,b)=>a.timestamp-b.timestamp);
    let pick=-1;for(let i=0;i<this.q.length;i++)if(this.q[i].timestamp<=us)pick=i;
    if(pick>=0){if(this.cur)this.cur.close();this.cur=this.q[pick];this.q.slice(0,pick).forEach(f=>f.close());this.q=this.q.slice(pick+1)}
    else if(!this.cur&&this.q.length){this.cur=this.q.shift()}
    return this.cur}
  close(){try{this.q.forEach(f=>f.close());if(this.cur)this.cur.close();if(this.dec&&this.dec.state!=='closed')this.dec.close()}catch(e){}}}

/* fallback for formats WebCodecs can't read straight from the file (WebM, MKV, fragmented MP4): seek per frame */
class ElReader{
  constructor(m){this.el=document.createElement('video');this.el.muted=true;this.el.preload='auto';this.el.src=m.url}
  async open(){await new Promise(r=>{this.el.onloadeddata=r;this.el.onerror=r;setTimeout(r,8000)});return this}
  async frameAt(t){const el=this.el;if(Math.abs(el.currentTime-t)>1e-3){el.currentTime=t;await new Promise(r=>{el.onseeked=r;setTimeout(r,3000)})}return el.readyState>=2?el:null}
  close(){this.el.removeAttribute('src');this.el.load()}}

const MTIX=new Map();/* media id → MP4 index (null when the file needs the fallback) */
async function mtReader(m){
  if(!MTIX.has(m.id)){let ix=null;try{ix=await mp4Index(m.blob)}catch(e){console.warn('mp4 index',e)}MTIX.set(m.id,ix)}
  const ix=MTIX.get(m.id);
  if(ix&&window.VideoDecoder){try{return await new MP4Reader(m.blob,ix).open()}catch(e){console.warn('decoder fallback',e)}}
  return new ElReader(m).open()}

/* the whole mix, rendered offline: per-clip volume, fades, speed, then the master rack and level */
const MTAB=new Map();
async function mtMediaAudio(m){if(MTAB.has(m.id))return MTAB.get(m.id);let b=null;
  try{b=await new OfflineAudioContext(2,1,48000).decodeAudioData(await m.blob.arrayBuffer())}catch(e){}/* a video with no sound track */
  MTAB.set(m.id,b);return b}
async function mtMix(dur){const sr=48000,oac=new OfflineAudioContext(2,Math.max(1,Math.ceil(dur*sr)),sr);
  const rack=await buildRack(oac,MT.chain),mg=oac.createGain();mg.gain.value=MT.vol;rack.output.connect(mg);mg.connect(oac.destination);
  for(const c of MT.clips){if(c.track==='T'||c.mute)continue;const m=medOf(c);if(!m||m.kind==='image')continue;const ab=await mtMediaAudio(m);if(!ab)continue;
    const s=oac.createBufferSource(),g=oac.createGain(),L=clen(c),v=c.vol??1;s.buffer=ab;s.playbackRate.value=c.speed||1;
    g.gain.setValueAtTime(c.fi>0?0:v,c.start);if(c.fi>0)g.gain.linearRampToValueAtTime(v,c.start+c.fi);
    if(c.fo>0){g.gain.setValueAtTime(v,Math.max(c.start,c.start+L-c.fo));g.gain.linearRampToValueAtTime(0,c.start+L)}
    s.connect(g);g.connect(rack.input);s.start(c.start,c.in,Math.max(0,c.out-c.in))}
  return oac.startRendering()}

async function mtPickCodec(W,H,fps,br){
  for(const codec of ['avc1.640034','avc1.640033','avc1.640032','avc1.640028']){for(const hw of ['prefer-hardware','no-preference']){
    const c={codec,width:W,height:H,bitrate:br,framerate:fps,hardwareAcceleration:hw,bitrateMode:'variable',avc:{format:'avc'}};
    try{if((await VideoEncoder.isConfigSupported(c)).supported)return c}catch(e){}}}return null}

async function mtExportFast(){
  if(!MT.clips.length){toast('أضف مقاطع أول');return}
  if(!window.VideoEncoder||!window.VideoFrame||!window.AudioEncoder)return mtExport();/* old real-time export */
  if(MT.exp)return;mtPause();
  const W=MT.W&~1,H=MT.H&~1,fps=MT.fps,dur=mtEnd(),N=Math.ceil(dur*fps);
  const br=Math.round(Math.min(80e6,Math.max(8e6,W*H*fps*.11)));
  const vcfg=await mtPickCodec(W,H,fps,br);if(!vcfg){toast('كرت الشاشة ما يدعم هالدقة، جرب دقة أو فريمات أقل');return}
  const bar=$('#mtBar'),info=$('#mtExpInfo'),prog=f=>{$('i',bar).style.width=Math.round(f*100)+'%'};
  const job={cancel:false};MT.exp=job;bar.hidden=false;$('#mtCancel').hidden=false;$('#mtExport').disabled=true;prog(0);
  const t0=performance.now(),RD=new Map();let fail=null;
  try{
    await loadScript('mp4mux.js');
    info.textContent='أجهّز الصوت…';const abuf=await mtMix(dur);
    let acfg={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:320000},acodec='aac';
    try{if(!(await AudioEncoder.isConfigSupported(acfg)).supported)throw 0}catch(e){acfg={codec:'opus',sampleRate:48000,numberOfChannels:2,bitrate:256000};acodec='opus'}
    const {Muxer,ArrayBufferTarget}=Mp4Muxer,target=new ArrayBufferTarget();
    const mux=new Muxer({target,video:{codec:'avc',width:W,height:H,frameRate:fps},audio:{codec:acodec,sampleRate:48000,numberOfChannels:2},fastStart:'in-memory',firstTimestampBehavior:'offset'});
    const venc=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>fail=e});venc.configure(vcfg);
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d',{alpha:false});
    info.textContent=`أصدّر ${W}×${H} · ${fps} فريم بكرت الشاشة…`;
    for(let i=0;i<N;i++){if(fail)throw fail;if(job.cancel)throw new Error('cancel');
      const t=i/fps,act=activeAt(t),frames=new Map();
      for(const c of act){const m=medOf(c);if(!m||m.kind!=='video'||c.track==='T')continue;
        let r=RD.get(c.id);if(!r){r=await mtReader(m);RD.set(c.id,r)}
        const f=await r.frameAt(c.in+(t-c.start)*(c.speed||1));
        if(f)frames.set(c.id,{img:f,w:f.displayWidth||f.videoWidth,h:f.displayHeight||f.videoHeight})}
      for(const [id,r] of RD){const c=MT.clips.find(c=>c.id===id);if(!c||t>=c.start+clen(c)){r.close();RD.delete(id)}}
      mtDrawTo(x,W,H,t,c=>frames.get(c.id));
      const vf=new VideoFrame(cv,{timestamp:Math.round(t*1e6),duration:Math.round(1e6/fps)});venc.encode(vf,{keyFrame:i%(fps*2)===0});vf.close();
      while(venc.encodeQueueSize>8)await new Promise(r=>setTimeout(r,1));
      if(i%10===0){prog(i/N*.95);const sp=(t/((performance.now()-t0)/1000));info.textContent=`أصدّر ${W}×${H} · ${fps} فريم · ${fmtMs(t).replace(/\.\d+$/,'')} من ${fmtMs(dur).replace(/\.\d+$/,'')}${sp>0?` · أسرع من الوقت الحقيقي ×${sp.toFixed(1)}`:''}`;await new Promise(r=>setTimeout(r,0))}}
    await venc.flush();venc.close();
    const aenc=new AudioEncoder({output:(c,m)=>mux.addAudioChunk(c,m),error:e=>fail=e});aenc.configure(acfg);
    const L=abuf.getChannelData(0),R=abuf.getChannelData(1),step=4096,alen=Math.min(L.length,Math.ceil(dur*48000));
    for(let p=0;p<alen;p+=step){const n=Math.min(step,alen-p),d=new Float32Array(n*2);d.set(L.subarray(p,p+n),0);d.set(R.subarray(p,p+n),n);
      const ad=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(p/48000*1e6),data:d});aenc.encode(ad);ad.close()}
    await aenc.flush();aenc.close();if(fail)throw fail;mux.finalize();prog(1);
    const blob=new Blob([target.buffer],{type:'video/mp4'}),secs=(performance.now()-t0)/1000;
    info.textContent=`خلص ✓ ${(blob.size/1048576).toFixed(1)} ميقا · أخذ ${secs<60?Math.round(secs)+' ثانية':fmtMs(secs).replace(/\.\d+$/,'')} لفيديو مدته ${fmtMs(dur).replace(/\.\d+$/,'')}`;
    saveFile('مونتاج-'+new Date().toISOString().slice(0,10)+'.mp4',blob);mtAddBlob(blob,'المونتاج المصدّر','video')}
  catch(e){console.warn(e);info.textContent=e&&e.message==='cancel'?'انلغى التصدير':'ما قدرت أكمل التصدير: '+(e&&e.message||e)}
  finally{RD.forEach(r=>r.close());MT.exp=null;bar.hidden=true;$('#mtCancel').hidden=true;$('#mtExport').disabled=false;mtSeek()}}
$('#mtExport').onclick=mtExportFast;
$('#mtCancel').onclick=()=>{if(!MT.exp)return;if(MT.exp.mr){MT.exp.cancel=true;mtPause();mtExpDone()}else MT.exp.cancel=true};
