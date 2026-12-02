import sys,json,warnings
warnings.filterwarnings('ignore')
from music21 import converter,tempo,meter,articulations,note,chord
def conv(path,maxq=None):
    s=converter.parse(path)
    try: s=s.expandRepeats()
    except Exception as e: pass
    parts=s.parts
    out=[];fing=0
    # hands: by part, if single part with 2 staves music21 makes 2 parts (PartStaff)
    hands=['R','L'] if len(parts)>=2 else ['R']
    for pi,p in enumerate(parts[:2]):
        h=hands[pi] if pi<len(hands) else 'L'
        for el in p.flatten().notes:
            if el.duration.isGrace: continue
            t=float(el.getOffsetInHierarchy(s)) if False else float(el.offset)
            ps=el.pitches if isinstance(el,chord.Chord) else [el.pitch]
            f=[a.fingerNumber for a in el.articulations if isinstance(a,articulations.Fingering)]
            tie=el.tie
            for i,pt in enumerate(ps):
                n=[int(pt.midi),round(t,4),round(float(el.duration.quarterLength),4),h]
                if isinstance(el,chord.Chord):
                    tt=el.getTie(pt) if hasattr(el,'getTie') else None
                else: tt=tie
                if tt is not None and tt.type in('continue','stop'): n.append('tie')
                ff=f[i] if i<len(f) else None
                if isinstance(ff,int): n.append(ff);fing+=1
                out.append(n)
    # merge ties
    out.sort(key=lambda n:(n[1],n[0]))
    res=[];last={}
    for n in out:
        if 'tie' in n:
            k=(n[0],n[3]);prev=last.get(k)
            if prev and abs(prev[1]+prev[2]-n[1])<1e-3: prev[2]=round(prev[2]+n[2],4);continue
            n=[x for x in n if x!='tie']
        res.append(n);last[(n[0],n[3])]=n
    fl=s.parts[0].flatten()
    mm=[t for t in fl.getElementsByClass(tempo.MetronomeMark)]
    bpm=float(mm[0].getQuarterBPM()) if mm and mm[0].getQuarterBPM() else None
    ts=fl.getElementsByClass(meter.TimeSignature)
    tsr=ts[0].ratioString if ts else '4/4'
    meas=[round(float(m.offset),4) for m in s.parts[0].getElementsByClass('Measure')]
    if maxq: res=[n for n in res if n[1]<maxq]; meas=[m for m in meas if m<maxq]
    return dict(n=res,bpm=bpm,ts=tsr,meas=meas,fing=fing)
if __name__=='__main__':
    d=conv(sys.argv[1]);print(len(d['n']),d['bpm'],d['ts'],len(d['meas']),'fing',d['fing']);print(d['n'][:12])
