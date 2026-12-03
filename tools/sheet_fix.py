import json,os,sys,re,gzip,zipfile,io,subprocess,signal
sys.path.insert(0,'/home/claude/tools')
from lib_build import items
OUT='/tmp/sheets'
cat=json.loads(subprocess.check_output(['node','-e',"global.window={};require('/home/claude/piano-redesign/libcat.js');console.log(JSON.stringify(window.LIBCAT.items.map(x=>x.id)))"]))
M={it['id']:it for it in items()}
miss=[c for c in cat if not os.path.exists(f'{OUT}/{c}.xml.gz')]
print('missing',len(miss))
def raw_xml(path):
    if path.endswith('.mxl'):
        z=zipfile.ZipFile(path);name=[n for n in z.namelist() if n.endswith('.xml') and not n.startswith('META')][0];return z.read(name)
    return open(path,'rb').read()
for c in miss:
    it=M.get(c)
    if not it or it.get('corpus'):print('skip',c);continue
    p=it['path']
    try:
        d=json.load(open(f'/tmp/lib/items/{c}.json'));nm=len(d.get('meas',[]))
        x=raw_xml(p) if p.endswith(('.mxl','.musicxml','.xml')) else None
        if x is None:print('nonxml',c);continue
        n_meas=len(re.findall(rb'<measure[ >]',x))
        # count only the first part's measures
        first=x.split(b'</part>')[0];n1=len(re.findall(rb'<measure[ >]',first))
        if abs(n1-nm)<=1:
            open(f'{OUT}/{c}.xml.gz','wb').write(gzip.compress(x,9));print('orig',c,n1,nm)
        else:print('repeats',c,n1,nm)
    except Exception as e:print('err',c,e)
