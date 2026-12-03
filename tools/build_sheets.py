import json,glob,os,base64
OUT='/home/claude/piano-redesign';SH='/tmp/sheets'
C=json.loads(open(f'{OUT}/libcat.js').read()[len('window.LIBCAT='):-1])
packs=[];cur={};sz=0
for it in C['items']:
    it.pop('sp',None);f=f"{SH}/{it['id']}.xml.gz"
    if not os.path.exists(f):continue
    b=base64.b64encode(open(f,'rb').read()).decode()
    if sz+len(b)>6_000_000 and cur:packs.append(cur);cur={};sz=0
    cur[it['id']]=b;sz+=len(b);it['sp']=len(packs)
if cur:packs.append(cur)
for f in glob.glob(OUT+'/shp*.js'):os.remove(f)
for k,p in enumerate(packs):open(f'{OUT}/shp{k:02d}.js','w').write('(window.SHP=window.SHP||{});Object.assign(SHP,'+json.dumps(p,separators=(',',':'))+');')
open(f'{OUT}/libcat.js','w').write('window.LIBCAT='+json.dumps(C,ensure_ascii=False,separators=(',',':'))+';')
print('sheets',sum(1 for it in C['items'] if 'sp' in it),'packs',len(packs),'MB',round(sum(os.path.getsize(f) for f in glob.glob(OUT+'/shp*.js'))/1e6,1))
