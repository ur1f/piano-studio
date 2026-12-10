import json,os,sys,glob,re,signal,warnings,traceback
warnings.filterwarnings('ignore')
from multiprocessing import Pool
OUT='/tmp/lib/items'
def items():
    L=[]
    MT='/tmp/scores/mt/scores/'
    skip=re.compile(r'Mariage|Spring_Waltz|Bella_Ciao|Happy_Birthday_To_You_Piano|Canon_in_D_3|moonlight_sonata_3rd|Fur_Elise\.mxl|Fur_Elise_Easy|Clair_de_lune_-_|Prlude_No._4|Nocturne_in_E-flat_Major_Op._9_No._2_Easy')
    for f in sorted(os.listdir(MT)):
        if skip.search(f):continue
        L.append(dict(id='mt-'+re.sub(r'[^a-z0-9]+','-',f[:-4].lower()).strip('-')[:40],path=MT+f,src='mt',file=f))
    for f in sorted(glob.glob('/tmp/scores/beethoven-piano-sonatas/kern/*.krn')):L.append(dict(id='lvb-'+os.path.basename(f)[6:-4],path=f,src='lvb'))
    for f in sorted(glob.glob('/tmp/scores/mozart-piano-sonatas/kern/*.krn')):L.append(dict(id='wam-'+os.path.basename(f)[6:-4],path=f,src='wam'))
    for f in sorted(glob.glob('/tmp/scores/chopin-preludes/kern/*.krn')):L.append(dict(id='chp-'+os.path.basename(f)[10:-4],path=f,src='chp'))
    for f in sorted(glob.glob('/tmp/scores/joplin/kern/*.krn')):L.append(dict(id='jop-'+os.path.basename(f)[:-4],path=f,src='jop'))
    for f in sorted(glob.glob('/tmp/scores/chopin-mazurkas/kern/*.krn')):L.append(dict(id='maz-'+re.sub(r'^mazurka-?','',os.path.basename(f)[:-4]),path=f,src='maz'))  # was [8:-4], which turned op. 30, 50 into the same id (18 mazurkas overwritten)
    for f in sorted(glob.glob('/tmp/scores/scarlatti-keyboard-sonatas/kern/*.krn')):L.append(dict(id='scl-'+os.path.basename(f)[:-4].lower(),path=f,src='scl'))
    for f in sorted(glob.glob('/tmp/scores/haydn-piano-sonatas/kern/*.krn')):L.append(dict(id='hay-'+os.path.basename(f)[6:-4],path=f,src='hay'))
    for f in sorted(glob.glob('/tmp/scores/asap-dataset/**/xml_score.musicxml',recursive=True)):
        rel=f.split('asap-dataset/')[1].rsplit('/',1)[0]
        if re.search(r'Beethoven|Mozart/Piano_Sonatas|repeat|no_trio',rel):continue
        L.append(dict(id='asap-'+re.sub(r'[^a-z0-9]+','-',rel.lower()).strip('-')[:46],path=f,src='asap',rel=rel))
    from music21 import corpus
    ch=list(corpus.chorales.Iterator(returnType='filename'))[:90]
    for c in ch:L.append(dict(id='bch-'+re.sub(r'[^a-z0-9]+','-',str(c).lower())[-20:].strip('-'),path=str(c),src='bch',corpus=1))
    for book in ['airdsAirs/book1.abc','airdsAirs/book2.abc','essenFolksong/kinder.abc','essenFolksong/altdeu10.abc']:
        L.append(dict(id='folk:'+book,path=book,src='folk',corpus=1,opus=1))
    return L
def handler(s,f):raise TimeoutError()
def notes_of(sc):
    from music21 import chord,articulations,tempo,meter
    try: sc=sc.expandRepeats()
    except Exception: pass
    parts=list(sc.parts) or [sc]
    pinfo=[]
    for p in parts:
        ns=[]
        for el in p.flatten().notes:
            if el.duration.isGrace:continue
            ps=el.pitches if isinstance(el,chord.Chord) else [el.pitch]
            fs=[a.fingerNumber for a in el.articulations if isinstance(a,articulations.Fingering)]
            for i,pt in enumerate(ps):
                tie=(el.getTie(pt) if isinstance(el,chord.Chord) else el.tie)
                ns.append([int(pt.midi),float(el.offset),float(el.duration.quarterLength),(fs[i] if i<len(fs) and isinstance(fs[i],int) and 1<=fs[i]<=5 else 0),tie.type if tie is not None else ''])
        if ns:pinfo.append((sum(n[0] for n in ns)/len(ns),ns))
    if not pinfo:return None
    order=sorted(range(len(pinfo)),key=lambda i:-pinfo[i][0])
    hands={}
    if len(pinfo)==1:hands[order[0]]='R'
    elif len(pinfo)==2:hands[order[0]]='R';hands[order[1]]='L'
    else:
        # three or more staves (a small extra staff on top, a melody on a middle staff): the two main staves are the hands (higher
        # one right), any other staff goes note by note to the nearer hand. Before, only the top staff was the right hand, so the real right hand
        # (often the middle staff) was all marked left.
        big=sorted(sorted(range(len(pinfo)),key=lambda i:-len(pinfo[i][1]))[:2],key=lambda i:-pinfo[i][0])
        hands[big[0]]='R';hands[big[1]]='L';mid=(pinfo[big[0]][0]+pinfo[big[1]][0])/2
        for i in order:
            if i not in big:hands[i]=('split',mid)
    out=[]
    for i,(avg,ns) in enumerate(pinfo):
        hh=hands[i];last={}
        for m,t,d,f,tie in sorted(ns,key=lambda n:(n[1],n[0])):
            h=hh if isinstance(hh,str) else ('R' if m>=hh[1] else 'L')
            if tie in('continue','stop'):
                pr=last.get(m)
                if pr and abs(pr[1]+pr[2]-t)<1e-3:pr[2]+=d;continue
            n=[m,t,d,h,f];out.append(n);last[m]=n
    out.sort(key=lambda n:(n[1],n[0]))
    fl=parts[0].flatten()
    bpm=None;tm=[]
    # every tempo change (a slow introduction then the Allegro): the first one alone made the Pathétique play at Grave throughout
    for p in parts:
        for mm in p.flatten().getElementsByClass(tempo.MetronomeMark):
            try:
                q=mm.getQuarterBPM()
                if q:tm.append((round(float(mm.offset),4),round(float(q),2)))
            except Exception:pass
    tm=sorted(set(tm));tmc=[]
    for o,q in tm:
        if tmc and abs(tmc[-1][0]-o)<1e-3:tmc[-1]=[o,q];continue
        if not tmc or tmc[-1][1]!=q:tmc.append([o,q])
    if tmc:bpm=tmc[0][1]
    ts=fl.getElementsByClass(meter.TimeSignature);tsr=ts[0].ratioString if ts else '4/4'
    meas=[float(m.offset) for m in parts[0].getElementsByClass('Measure')]
    return dict(n=out,bpm=bpm,ts=tsr,meas=meas,tm=tmc if len(tmc)>1 else None)
def meta_text(sc):
    md=sc.metadata
    g=lambda a:(getattr(md,a,None) or '') if md else ''
    return dict(title=str(g('title') or ''),movement=str(g('movementName') or ''),composer=str(g('composer') or ''))
def work(it):
    signal.signal(signal.SIGALRM,handler);signal.alarm(150)
    try:
        from music21 import converter,corpus
        if it.get('opus'):
            op=corpus.parse(it['path'])
            res=[]
            scs=list(op.scores) if hasattr(op,'scores') else [op]
            for k,sc in enumerate(scs[:40]):
                try:
                    d=notes_of(sc)
                    if not d or len(d['n'])<16:continue
                    d.update(meta_text(sc));d['id']='fol-'+re.sub(r'[^a-z0-9]+','-',it['path'].lower().split('/')[-1][:-4])+'-'+str(k);d['src']='folk';d['book']=it['path']
                    json.dump(d,open(f"{OUT}/{d['id']}.json",'w'))
                    res.append(d['id'])
                except Exception:pass
            return (it['id'],'ok',len(res))
        sc=corpus.parse(it['path']) if it.get('corpus') else converter.parse(it['path'])
        d=notes_of(sc)
        if not d:return (it['id'],'empty',0)
        d.update(meta_text(sc));d.update({k:v for k,v in it.items() if k not in('path',)})
        json.dump(d,open(f"{OUT}/{it['id']}.json",'w'))
        return (it['id'],'ok',len(d['n']))
    except TimeoutError:return (it['id'],'timeout',0)
    except Exception as e:return (it['id'],'err '+str(e)[:80],0)
    finally:signal.alarm(0)
if __name__=='__main__':
    L=items();todo=[it for it in L if not os.path.exists(f"{OUT}/{it['id']}.json")]
    print('total',len(L),'todo',len(todo),flush=True)
    with Pool(2,maxtasksperchild=8) as p:
        for i,r in enumerate(p.imap_unordered(work,todo)):print(i,*r,flush=True)
