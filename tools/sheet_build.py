# export an unrolled MusicXML sheet for every library item (same timeline as the practice notes)
import json,os,sys,re,signal,gzip,warnings,traceback
warnings.filterwarnings('ignore')
sys.path.insert(0,'/home/claude/tools')
from multiprocessing import Pool
from lib_build import items
OUT='/tmp/sheets'
def handler(s,f):raise TimeoutError()
def src_map():
    M={}
    for it in items():
        M[it['id']]=it
    return M
def work(args):
    cid,it=args
    signal.signal(signal.SIGALRM,handler);signal.alarm(300)
    try:
        from music21 import converter,corpus,stream
        if cid.startswith('fol-'):
            book,k=it['path'],int(cid.rsplit('-',1)[1])
            op=corpus.parse(book);scs=list(op.scores) if hasattr(op,'scores') else [op];sc=scs[k]
        else:
            sc=corpus.parse(it['path']) if it.get('corpus') else converter.parse(it['path'])
        try: sc=sc.expandRepeats()
        except Exception: pass
        # drop lyrics and layout noise that slow the renderer
        for n in sc.recurse().notes:
            try:n.lyrics=[]
            except Exception:pass
        fp=sc.write('musicxml',fp=f'/tmp/sheets/{cid}.musicxml')
        x=open(fp,'rb').read();os.remove(fp)
        open(f'{OUT}/{cid}.xml.gz','wb').write(gzip.compress(x,9))
        meas=len(sc.parts[0].getElementsByClass('Measure')) if sc.parts else 0
        return (cid,'ok',len(x),meas)
    except TimeoutError:return (cid,'timeout',0,0)
    except Exception as e:return (cid,'err '+str(e)[:90],0,0)
    finally:signal.alarm(0)
if __name__=='__main__':
    import subprocess
    cat=json.loads(subprocess.check_output(['node','-e',"global.window={};require('/home/claude/piano-redesign/libcat.js');console.log(JSON.stringify(window.LIBCAT.items.map(x=>x.id)))"]))
    M=src_map()
    # folk items come from opus books: rebuild their book path from the item json
    todo=[]
    for cid in cat:
        if os.path.exists(f'{OUT}/{cid}.xml.gz'):continue
        if cid.startswith('fol-'):
            d=json.load(open(f'/tmp/lib/items/{cid}.json'));todo.append((cid,{'path':d['book']}))
        elif cid in M:todo.append((cid,M[cid]))
        else:print('nosrc',cid)
    print('todo',len(todo),flush=True)
    with Pool(4,maxtasksperchild=6) as p:
        for i,r in enumerate(p.imap_unordered(work,todo)):print(i,*r,flush=True)
