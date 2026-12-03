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
def bpm_of(txt):
    t=(txt or '').lower()
    for k,v in TEMPO[::-1]:
        if k in t:return v
    return 96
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
        for r in rows:
            if r.get('gracenote'):continue
            on=q(r['quarterbeats']);du=q(r['duration_qb']) if r.get('duration_qb') else None
            if on is None or du is None:continue
            midi=int(r['midi']);h='R' if r['staff']=='1' else 'L';tied=r.get('tied','')
            key=(midi,h)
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
        it=dict(n=sorted(notes,key=lambda n:(n[1],n[0])),bpm=bpm_of(title+' '+(m.get('movementTitle') or '')),ts=ts,meas=meas,title=(work+' — '+title if work and work not in title else title),movement='',composer=comp,id=cid,src='dcm',ar=ar,repo=repo)
        json.dump(it,open(f'{OUT}/{cid}.json','w'));n_ok+=1
print('dcml items',n_ok)
