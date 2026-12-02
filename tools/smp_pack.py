import json,subprocess,os,re,base64,sys
from concurrent.futures import ThreadPoolExecutor
DS='/tmp/ds';OUT='/home/claude/piano-redesign'
NT={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(x):
    if isinstance(x,int):return x
    if str(x).isdigit():return int(x)
    m=re.match(r'([A-Ga-g])([#b]?)(-?\d)',str(x));n=NT[m[1].upper()]+(1 if m[2]=='#' else -1 if m[2]=='b' else 0);return (int(m[3])+1)*12+n
INS={'rhodes':('audio/jlearman/rhodes-mki/jrhodes3dmono.websfz.json','audio/jlearman/rhodes-mki/',6),
 'upright':('audio/vcsl/Zithers/upright-piano-yamaha.websfz.json','audio/vcsl/',9),
 'harpsi':('audio/vcsl/Zithers/harpsichord-flemish-8.websfz.json','audio/vcsl/',5),
 'organ':('audio/vcsl/Edge-blown Aerophones/pipe-organ-quiet.websfz.json','audio/vcsl/',7),
 'harp':('audio/vcsl/Composite Chordophones/concert-harp.websfz.json','audio/vcsl/',6),
 'vibes':('audio/vcsl/Struck Idiophones/vibraphone-soft-mallets.websfz.json','audio/vcsl/',6)}
def git(*a):return subprocess.run(['git','-C',DS,*a],capture_output=True,check=True).stdout
for key,(jp,base,cap) in INS.items():
    j=json.loads(git('show','HEAD:'+jp));meta=j['meta'];bu=meta.get('baseUrl','')
    rel=bu.split('danigb.github.io/samples/')[1] if 'danigb.github.io/samples/' in bu else ''
    tree=git('ls-tree','-r','--name-only','HEAD','audio/'+rel).decode().splitlines();lut={}
    for t in tree:
        if t.endswith('.ogg'):lut.setdefault(t.rsplit('/',1)[1][:-4],t)
    regs=[]
    for g in j['groups']:
        for r in g['regions']:
            lv=int(r.get('lovel',g.get('lovel',1)));hv=int(r.get('hivel',g.get('hivel',127)))
            kc=midi(r.get('pitch_keycenter',r.get('key')));lo=midi(r.get('lokey',r.get('key',kc)));hi=midi(r.get('hikey',r.get('key',kc)))
            regs.append(dict(s=r['sample'],lo=lo,hi=hi,kc=kc,lv=lv,hv=hv))
    # keep at most 6 velocity bands to stay light
    print(key,len(regs),'regions',meta.get('license'),flush=True)
    def enc(r):
        src=lut.get(r['s'].rsplit('/',1)[-1]) or ('audio/'+rel+r['s']+'.ogg');out=f"/tmp/smp/{key}-{re.sub(r'[^A-Za-z0-9_]','_',r['s'])}.ogg"
        if not os.path.exists(out):
            data=git('show','HEAD:'+src);tmp=out+'.src.ogg';open(tmp,'wb').write(data)
            subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-ac','1','-af',f'silenceremove=start_periods=1:start_threshold=-60dB:start_silence=0.002,atrim=0:{cap},afade=t=out:st={cap-0.5}:d=0.5','-c:a','libopus','-b:a','80k',out],check=True);os.remove(tmp)
        r['b']=base64.b64encode(open(out,'rb').read()).decode();return r
    with ThreadPoolExecutor(4) as ex:regs=list(ex.map(enc,regs))
    open(f'{OUT}/smp_{key}.js','w').write(f'(window.SMPI=window.SMPI||{{}}).{key}='+json.dumps({'lic':meta.get('license'),'src':meta.get('source'),'r':[{k:v for k,v in r.items() if k!='s'} for r in regs]},separators=(',',':'))+';')
    print(key,'MB',round(os.path.getsize(f'{OUT}/smp_{key}.js')/1e6,1),flush=True)
