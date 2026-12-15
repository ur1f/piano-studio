import json,random,sys,os
sys.path.insert(0,'.')
import test_gen as T,lib
L=lib.load();H=T.human()
for seed in (7,21):
  rnd=random.Random(seed);ids=sorted(L);hum=[i for i in ids if i in H]
  pool=rnd.sample(hum,12)+rnd.sample(ids,12)
  for pid in pool:
    r=T.make_take(L[pid],H,rnd,secs=rnd.choice([30,60,90]),start_frac=rnd.choice([None,.2,.5]),arr=rnd.random()<.3)
    if not r: continue
    doc,truth=r
    json.dump(dict(doc=doc,truth=truth,pid=pid,ref=[dict(b=n['b'],d=n['d'],m=n['m'],h=n['h']) for n in L[pid]['notes']]),open(f'/tmp/jst/{seed}_{pid}.json','w'))
print(len(os.listdir('/tmp/jst')))
