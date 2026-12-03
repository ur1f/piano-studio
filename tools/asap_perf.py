# human performances (ASAP, CC BY-NC-SA 4.0) mapped onto the library's own score notes:
# per score note: performed onset (ms), held time (ms), key velocity; plus beat warp and pedal curves
import json,os,glob,re,sys,bisect,mido,subprocess
from multiprocessing import Pool
ASAP='/tmp/asap';ITEMS='/tmp/lib/items';OUT='/tmp/human'
TPQ=48
def tempo_map(mf):
    ev=[];t=0
    for msg in mido.merge_tracks(mf.tracks):
        t+=msg.time
        if msg.type=='set_tempo':ev.append((t,msg.tempo))
    if not ev or ev[0][0]>0:ev.insert(0,(0,500000))
    ppq=mf.ticks_per_beat;segs=[];sec=0
    for i,(tk,tp) in enumerate(ev):
        segs.append((tk,sec,tp));nx=ev[i+1][0] if i+1<len(ev) else None
        if nx is not None:sec+=(nx-tk)/ppq*tp/1e6
    def s2q(s):
        k=max(i for i,(tk,sc,tp) in enumerate(segs) if sc<=s+1e-9)
        tk,sc,tp=segs[k];return (tk+(s-sc)*1e6/tp*ppq)/ppq
    return s2q
def perf_notes(path):
    mf=mido.MidiFile(path);t=0;on={};N=[];P=[];S=[]
    for msg in mido.merge_tracks(mf.tracks):
        t+=mido.tick2second(msg.time,mf.ticks_per_beat,500000) if False else 0
    # mido's iteration over a MidiFile yields seconds
    t=0
    for msg in mf:
        t+=msg.time
        if msg.type=='note_on' and msg.velocity>0:on.setdefault(msg.note,[]).append((t,msg.velocity))
        elif msg.type in('note_off','note_on'):
            if on.get(msg.note):s,v=on[msg.note].pop(0);N.append([s,t-s,msg.note,v])
        elif msg.type=='control_change' and msg.control==64:P.append((t,msg.value))
        elif msg.type=='control_change' and msg.control==67:S.append((t,msg.value))
    N.sort();return N,P,S
def beats(path):
    out=[]
    for ln in open(path):
        p=ln.strip().split('\t')
        if len(p)>=3:out.append((float(p[0]),p[2].split(',')[0]))
    return out
def decim(P,step=6):
    out=[];last=-99
    for t,v in P:
        if abs(v-last)>=step or (v in(0,127) and v!=last) or (last>=64)!=(v>=64):out.append([round(t*1000),v]);last=v
    return out
def work(arg):
    cid,rel=arg if isinstance(arg,tuple) else (arg,None)
    try:
        d=json.load(open(f'{ITEMS}/{cid}.json'));rel=rel or d['rel'];fold=f'{ASAP}/{rel}'
        ns=sorted(d['n'],key=lambda n:(n[1],n[0]))
        # same rounding as the packs
        sn=[(round(n[1]*TPQ)/TPQ,n[0]) for n in ns]
        msf=mido.MidiFile(f'{fold}/midi_score.mid');s2q=tempo_map(msf)
        sb=beats(f'{fold}/midi_score_annotations.txt');sbq=[s2q(t) for t,_ in sb]
        # align our score with the ASAP score midi: test a few constant shifts
        mn,_,_=perf_notes(f'{fold}/midi_score.mid');mq={}
        for s,du,p,v in mn:mq.setdefault(p,[]).append(s2q(s))
        for p in mq:mq[p].sort()
        def fit(shift):
            ok=0
            for q,p in sn[::max(1,len(sn)//400)]:
                L=mq.get(p,[]);i=bisect.bisect_left(L,q+shift-.06)
                if i<len(L) and L[i]<=q+shift+.06:ok+=1
            return ok/len(sn[::max(1,len(sn)//400)])
        best=max(((fit(s),s) for s in [0,-1,1,-2,2,-3,3,-4,4,-.5,.5]),key=lambda x:x[0])
        if best[0]<.8:return (cid,'misaligned %.2f'%best[0])
        shift=best[1]
        perfs=sorted(f for f in glob.glob(f'{fold}/*.mid') if not f.endswith('midi_score.mid'))
        res=[]
        for pf in perfs:
            ann=pf[:-4]+'_annotations.txt'
            if not os.path.exists(ann):continue
            pb=beats(ann)
            if len(pb)!=len(sb):continue
            W=[(q,t) for q,(t,_) in zip(sbq,pb)]
            # keep strictly increasing pairs
            Wc=[];
            for q,t in W:
                if not Wc or (q>Wc[-1][0]+1e-6 and t>Wc[-1][1]):Wc.append((q,t))
            if len(Wc)<4:continue
            Q=[q for q,_ in Wc];T=[t for _,t in Wc]
            def warp(q):
                i=bisect.bisect_right(Q,q)-1
                if i<0:i=0
                if i>=len(Q)-1:i=len(Q)-2
                return T[i]+(q-Q[i])*(T[i+1]-T[i])/(Q[i+1]-Q[i])
            N,P,S=perf_notes(pf);byp={}
            for k,(s,du,p,v) in enumerate(N):byp.setdefault(p,[]).append(k)
            used=set();out=[];hit=0
            for q,p in sn:
                et=warp(q+shift);best_k=None;bd=.3
                for k in byp.get(p,[]):
                    if k in used:continue
                    dd=abs(N[k][0]-et)
                    if dd<bd:bd=dd;best_k=k
                if best_k is None:out.append([round(et*1000),-1,-1]);continue
                used.add(best_k);hit+=1;s,du,pp,v=N[best_k];out.append([round(s*1000),round(du*1000),v])
            rate=hit/len(sn)
            if rate<.75:continue
            res.append(dict(who=os.path.basename(pf)[:-4],hit=round(rate,3),w=[[round(q-shift,3),round(t*1000)] for q,t in Wc],n=out,pd=decim(P),sf=decim(S,16)))
        if not res:return (cid,'no good performance')
        res.sort(key=lambda r:-r['hit'])
        json.dump(dict(id=cid,shift=shift,perf=res[:3]),open(f'{OUT}/{cid}.json','w'),separators=(',',':'))
        return (cid,'ok',len(res),res[0]['hit'])
    except Exception as e:
        import traceback;return (cid,'err '+repr(e)[:120])
if __name__=='__main__':
    cat=json.loads(subprocess.check_output(['node','-e',"global.window={};require('/home/claude/piano-redesign/libcat.js');console.log(JSON.stringify(window.LIBCAT.items.map(x=>x.id)))"]))
    ids=[c for c in cat if c.startswith('asap-')]
    if len(sys.argv)>1 and sys.argv[1]=='sonatas':
        ids=[]
        for c in cat:
            m=re.match(r'(lvb|wam)-(\d+)-(\d+)$',c)
            if not m:continue
            base=('Beethoven' if m[1]=='lvb' else 'Mozart')+'/Piano_Sonatas/'+str(int(m[2]))+'-'+str(int(m[3]))
            for suf in ['','_no_repeat']:
                if os.path.isdir(f'{ASAP}/{base}{suf}'):ids.append((c,base+suf))
    elif len(sys.argv)>1:ids=ids[:int(sys.argv[1])]
    with Pool(4) as p:
        for r in p.imap_unordered(work,ids):print(*r,flush=True)
