# public-domain piano works from the DCML corpora (CC BY-NC-SA 4.0): note tables -> library items
import csv,json,os,re,subprocess,sys
from fractions import Fraction
REPOS={'tchaikovsky_seasons':('tchaikovsky','الفصول'),'schumann_kinderszenen':('schumann','مشاهد من الطفولة'),'grieg_lyric_pieces':('grieg','قطع غنائية'),
 'debussy_suite_bergamasque':('debussy','متتالية برغماسك'),'liszt_pelerinage':('liszt','سنوات الحج'),'dvorak_silhouettes':('dvorak','صور ظلية'),'medtner_tales':('medtner','حكايات'),
 'couperin_clavecin':('couperin','قطع الهاربسيكورد'),'bach_en_fr_suites':('bach','المتتاليات الإنجليزية والفرنسية'),'handel_keyboard':('handel','قطع الكيبورد'),'schubert_dances':('schubert','رقصات'),'kozeluch_sonatas':('kozeluch','سوناتات')}
OUT='/tmp/lib/items';os.makedirs(OUT,exist_ok=True)
def q(x):
    try:return float(Fraction(x))
    except Exception:return None
TEMPO=[('grave',44),('largo',50),('lento',56),('adagio',62),('andante',80),('moderato',100),('allegretto',112),('allegro',132),('vivace',150),('presto',168)]
TEMPO+=[('langsam',56),('getragen',60),('innig',66),('ruhig',72),('gemächlich',80),('mässig',92),('massig',92),('einfach',88),('lebhaft',132),('munter',132),('rasch',144),('schnell',152),('tranquillo',72),('maestoso',84),('vivo',156)]
def bpm_of(txt,dflt=96):
    t=(txt or '').lower()
    for k,v in sorted(TEMPO,key=lambda kv:-len(kv[0])):
        if k in t:return v
    return dflt
def bpm_score(d,piece,title):
    # the tempo written in the score itself (its metronome mark, else its tempo word), before guessing from the title;
    # most pieces used to fall back to 96, which made their speed, and so their level, a guess
    f=f'{d}/MS3/{piece}.mscx'
    if os.path.exists(f):
        t=open(f,errors='ignore').read()
        m=re.search(r'<Tempo>(.*?)</Tempo>',t,re.S)
        if m:
            v=re.search(r'<tempo>([\d.]+)</tempo>',m.group(1))
            if v and 20<=float(v.group(1))*60<=320:return round(float(v.group(1))*60)
            tx=re.sub(r'<[^>]+>','',m.group(1))
            if bpm_of(tx,0):return bpm_of(tx)
        for st in re.findall(r'<(?:StaffText|SystemText|Expression)>.*?<text>(.*?)</text>',t,re.S)[:6]:
            v=bpm_of(re.sub(r'<[^>]+>','',st),0)
            if v:return v
    return bpm_of(title)
n_ok=0
for repo,(comp,ar) in REPOS.items():
    d=f'/tmp/scores/{repo}'
    if not os.path.isdir(d):subprocess.run(['git','clone','-q','--depth','1',f'https://github.com/DCMLab/{repo}',d],timeout=300)
    if not os.path.isdir(d+'/notes'):print('skip',repo);continue
    meta={r['piece']:r for r in csv.DictReader(open(d+'/metadata.tsv'),delimiter='\t')}
    for f in sorted(os.listdir(d+'/notes')):
        if not f.endswith('.notes.tsv'):continue
        piece=f[:-10];m=meta.get(piece,{})
        rows=list(csv.DictReader(open(f'{d}/notes/{f}'),delimiter='\t'))
        notes=[];open_ties={}
        # the two main staves are the hands (higher one right), any other staff goes note by note to the nearer hand (Gondoliera is on staves 3 and 4, so
        # «staff 1 is the right hand» made the whole piece left hand)
        stv={}
        for r in rows:
            try:stv.setdefault(r['staff'],[]).append(int(r['midi']))
            except Exception:pass
        so=sorted(stv,key=lambda k:-sum(stv[k])/len(stv[k]));SH={}
        if len(so)==1:SH[so[0]]='R'
        else:
            big=sorted(sorted(stv,key=lambda k:-len(stv[k]))[:2],key=lambda k:-sum(stv[k])/len(stv[k]))
            SH[big[0]]='R';SH[big[1]]='L';mid=(sum(stv[big[0]])/len(stv[big[0]])+sum(stv[big[1]])/len(stv[big[1]]))/2
            for k in so:
                if k not in big:SH[k]=mid
        for r in rows:
            if r.get('gracenote'):continue
            on=q(r['quarterbeats']);du=q(r['duration_qb']) if r.get('duration_qb') else None
            if on is None or du is None:continue
            midi=int(r['midi']);h=SH.get(r['staff'],'L');h=h if isinstance(h,str) else ('R' if midi>=h else 'L');tied=r.get('tied','')
            key=(midi,r['staff'])
            if tied in ('0','-1') and key in open_ties:
                open_ties[key][2]+=du
                if tied=='-1':open_ties.pop(key)
                continue
            n=[midi,round(on,4),round(du,4),h,0];notes.append(n)
            if tied=='1':open_ties[key]=n
        if len(notes)<30:continue
        meas=[];mt=f'{d}/measures/{piece}.measures.tsv'
        if os.path.exists(mt):
            for r in csv.DictReader(open(mt),delimiter='\t'):
                v=q(r['quarterbeats'])
                if v is not None and (not meas or v>meas[-1]):meas.append(round(v,4))
        ts=(rows[0].get('timesig') or '4/4')
        mv=(m.get('movementTitle') or '').strip();tt=(m.get('title_text') or '').replace('\n',' ').strip();work0=(m.get('workTitle') or '').strip()
        title=mv or (tt if tt and tt!=work0 else '') or ' '.join(w.capitalize() for w in re.split(r'[_-]+',piece) if not re.match(r'^(l?\d+|op\d+\w*|suite)$',w,re.I)) or tt or piece
        work=(m.get('workTitle') or '').strip()
        cid='dcm-'+re.sub(r'[^a-z0-9]+','-',(repo.split('_')[0]+'-'+piece).lower()).strip('-')
        it=dict(key=(m.get('annotated_key') or '').strip(),n=sorted(notes,key=lambda n:(n[1],n[0])),bpm=bpm_score(d,piece,title+' '+(m.get('movementTitle') or '')),ts=ts,meas=meas,title=(work+' — '+title if work and work not in title else title),movement='',composer=comp,id=cid,src='dcm',ar=ar,repo=repo)
        json.dump(it,open(f'{OUT}/{cid}.json','w'));n_ok+=1
print('dcml items',n_ok)
