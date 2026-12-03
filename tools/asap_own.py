# for pieces whose library score doesn't line up with ASAP (different repeats/edition), carry ASAP's own score notes with the performance
import json,os,glob,re,sys,bisect,mido,subprocess
sys.path.insert(0,'/home/claude/tools')
from asap_perf import tempo_map,perf_notes,beats,decim,ASAP
from multiprocessing import Pool
OUT='/tmp/human'
def score_notes(path,s2q):
    mf=mido.MidiFile(path);res=[]
    for ti,tr in enumerate(mf.tracks):
        t=0;on={}
        for msg in tr:
            t+=msg.time
            if msg.type=='note_on' and msg.velocity>0:on.setdefault(msg.note,[]).append(t)
            elif msg.type in('note_off','note_on') and on.get(msg.note):
                s=on[msg.note].pop(0);res.append([s/mf.ticks_per_beat,(t-s)/mf.ticks_per_beat,msg.note,ti])
    tracks=sorted(set(r[3] for r in res))
    # hand per track: the track with the higher average pitch is the right hand
    avg={k:sum(r[2] for r in res if r[3]==k)/max(1,sum(1 for r in res if r[3]==k)) for k in tracks}
    hand={}
    if len(tracks)>=2:
        o=sorted(tracks,key=lambda k:-avg[k]);
        for i,k in enumerate(o):hand[k]='R' if i<len(o)/2 else 'L'
    res.sort(key=lambda r:(round(r[0]*48),r[2]))
    out=[]
    for q,d,m,k in res:out.append([round(q*48)/48,max(1,round(d*48))/48,m,hand.get(k,'R' if m>=60 else 'L')])
    return out
def work(arg):
    cid,rel=arg;fold=f'{ASAP}/{rel}'
    try:
        msf=mido.MidiFile(f'{fold}/midi_score.mid');s2q=tempo_map(msf)
        sb=beats(f'{fold}/midi_score_annotations.txt');sbq=[s2q(t) for t,_ in sb]
        meas=[round(s2q(t)*48)/48 for t,k in sb if k=='db']
        sn=score_notes(f'{fold}/midi_score.mid',s2q)
        perfs=sorted(f for f in glob.glob(f'{fold}/*.mid') if not f.endswith('midi_score.mid'));res=[]
        for pf in perfs:
            ann=pf[:-4]+'_annotations.txt'
            if not os.path.exists(ann):continue
            pb=beats(ann)
            if len(pb)!=len(sb):continue
            Wc=[]
            for q,(t,_) in zip(sbq,pb):
                if not Wc or (q>Wc[-1][0]+1e-6 and t>Wc[-1][1]):Wc.append((q,t))
            Q=[q for q,_ in Wc];T=[t for _,t in Wc]
            def warp(q):
                i=max(0,min(len(Q)-2,bisect.bisect_right(Q,q)-1));return T[i]+(q-Q[i])*(T[i+1]-T[i])/(Q[i+1]-Q[i])
            N,P,S=perf_notes(pf);byp={}
            for k,(s,du,p,v) in enumerate(N):byp.setdefault(p,[]).append(k)
            used=set();out=[];hit=0
            for q,d,p,h in sn:
                et=warp(q);bk=None;bd=.3
                for k in byp.get(p,[]):
                    if k in used:continue
                    dd=abs(N[k][0]-et)
                    if dd<bd:bd=dd;bk=k
                if bk is None:out.append([round(et*1000),-1,-1]);continue
                used.add(bk);hit+=1;s,du,pp,v=N[bk];out.append([round(s*1000),round(du*1000),v])
            rate=hit/max(1,len(sn))
            if rate<.8:continue
            res.append(dict(who=os.path.basename(pf)[:-4],hit=round(rate,3),w=[[round(q,3),round(t*1000)] for q,t in Wc],n=out,pd=decim(P),sf=decim(S,16)))
        if not res:return (cid,'no perf')
        res.sort(key=lambda r:-r['hit'])
        sn_enc=[];last=0
        for q,d,m,h in sn:o=round(q*48);sn_enc+=[o-last,round(d*48),m,8 if h=='L' else 0];last=o
        json.dump(dict(id=cid,own=dict(e=sn_enc,m=[round(x*48) for x in meas]),perf=res[:3]),open(f'{OUT}/{cid}.json','w'),separators=(',',':'))
        return (cid,'ok',len(res),res[0]['hit'],len(sn))
    except Exception as e:return (cid,'err '+repr(e)[:100])
if __name__=='__main__':
    todo=[]
    for ln in open('/tmp/human/log.txt'):
        p=ln.split()
        if len(p)>=2 and p[1]=='misaligned':todo.append(p[0])
    have={os.path.basename(f)[:-5] for f in glob.glob(OUT+'/*.json')}
    args=[]
    for cid in todo:
        if cid in have:continue
        d=json.load(open(f'/tmp/lib/items/{cid}.json'));args.append((cid,d['rel']))
    # sonatas that failed the simple mapping
    cat=json.loads(subprocess.check_output(['node','-e',"global.window={};require('/home/claude/piano-redesign/libcat.js');console.log(JSON.stringify(window.LIBCAT.items.map(x=>x.id)))"]))
    for c in cat:
        m=re.match(r'(lvb|wam)-(\d+)-(\d+)$',c)
        if not m or c in have:continue
        base=('Beethoven' if m[1]=='lvb' else 'Mozart')+'/Piano_Sonatas/'+str(int(m[2]))+'-'+str(int(m[3]))
        if os.path.isdir(f'{ASAP}/{base}'):args.append((c,base))
    print('todo',len(args),flush=True)
    with Pool(4) as p:
        for r in p.imap_unordered(work,args):print(*r,flush=True)
