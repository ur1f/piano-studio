import json,glob,os,re
OUT='/home/claude/piano-redesign';H='/tmp/human'
cat=open(f'{OUT}/libcat.js').read();C=json.loads(cat[len('window.LIBCAT='):-1])
by={it['id']:it for it in C['items']}
packs=[];cur={};sz=0
for f in sorted(glob.glob(H+'/*.json')):
    d=json.load(open(f));i=d['id']
    if i not in by:continue
    blob={'p':[{'who':p['who'],'w':p['w'],'n':p['n'],'pd':p['pd'],'sf':p['sf']} for p in d['perf']]}
    if d.get('own'):blob['own']=d['own']
    s=len(json.dumps(blob,separators=(',',':')))
    if sz+s>3_500_000 and cur:packs.append(cur);cur={};sz=0
    cur[i]=blob;sz+=s;by[i]['hp']=len(packs);by[i]['hn']=len(blob['p'])
if cur:packs.append(cur)
for f in glob.glob(OUT+'/libh*.js'):os.remove(f)
for k,p in enumerate(packs):open(f'{OUT}/libh{k:02d}.js','w').write('(window.LIBH=window.LIBH||{});Object.assign(LIBH,'+json.dumps(p,separators=(',',':'))+');')
open(f'{OUT}/libcat.js','w').write('window.LIBCAT='+json.dumps(C,ensure_ascii=False,separators=(',',':'))+';')
print('human items',sum(1 for it in C['items'] if 'hp' in it),'packs',len(packs),'MB',round(sum(os.path.getsize(f) for f in glob.glob(OUT+'/libh*.js'))/1e6,1))
