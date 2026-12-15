import json,sys,random,os
ARR=len(sys.argv)>1
sys.path.insert(0,'.')
import test_gen as T, lib as LIB
L=LIB.load();H=T.human()
from collections import Counter
tot=Counter();hit=Counter();conf=Counter();fps=[]
for seed in range(2,6):
  rnd=random.Random(seed)
  for pid in rnd.sample(sorted(L),4):
    r=T.make_take(L[pid],H,rnd,secs=60,start_frac=.2,arr=ARR)
    if not r: continue
    doc,truth=r;f=f'/tmp/pft/d_{pid}.piano.json';json.dump(doc,open(f,'w'))
    os.system(f'python3 pfix.py analyze {f} --out /tmp/pft/od_{pid} >/dev/null 2>&1')
    rep=json.load(open(f'/tmp/pft/od_{pid}/report.json'))
    if not rep['ref'] or rep['ref']['id']!=pid: print('IDENT FAIL',pid,rep['guesses'][:2],rep['fit']);continue
    for x in truth:
      if x['kind']=='missed': continue
      tot[x['kind']]+=1
      c=next((c for c in rep['cases'] if c['kind']=='extra' and c['m']==x['m'] and abs(c['t']-x['t'])<.01),None)
      conf[(x['kind'],c and c['conf'],c and ','.join(c['reasons']))]+=1
    for c in rep['cases']:
      if c['kind']=='extra' and c['conf']=='high' and not any(x['kind']!='missed' and x['m']==c['m'] and abs(c['t']-x['t'])<.01 for x in truth): fps.append((pid,c['name'],c['t'],c['reasons']))
    # missed accuracy
    mt=[x for x in truth if x['kind']=='missed'];mc=[c for c in rep['cases'] if c['kind']=='missed']
    good=sum(1 for c in mc if any(x['m']==c['m'] and abs(x['t']-c['t'])<.25 for x in mt))
    print(pid,'missed truth',len(mt),'reported',len(mc),'correct',good)
print(tot)
for k,v in sorted(conf.items(),key=lambda x:-x[1]):print(v,k)
print('FP',len(fps));[print(x) for x in fps[:20]]
