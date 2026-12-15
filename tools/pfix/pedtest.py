import sys,json;sys.path.insert(0,'.')
import pfix,lib,test_gen as T
from collections import Counter
L=lib.load();H=T.human()
ids=[k for k in H if not H[k].get("own") and H[k]["p"] and H[k]["p"][0].get("pd") and "bach" not in k][:16]
for pid in ids:
  P=H[pid]['p'][0]
  take={'notes':[],'ped':[]}
  for n in L[pid]['notes']:
    r=P['n'][n['i']] if n['i']<len(P['n']) else None
    if r and r[2]>=0: take['notes'].append(dict(t=r[0]/1000,off=(r[0]+r[1])/1000,d=r[1]/1000,m=n['m'],v=r[2]))
  take['notes'].sort(key=lambda n:n['t'])
  for i,n in enumerate(take['notes']): n['id']=i
  st=False
  for ms,v in P.get('pd',[]):
    on=v>=64
    if on!=st: take['ped'].append((ms/1000,1 if on else 0)); st=on
  good=pfix.pedal_cases(take);dur=take['notes'][-1]['t']
  # sloppy: hold the pedal down in 8 s blocks
  bad=dict(take);bad['ped']=[]
  t=0
  while t<dur: bad['ped']+= [(t,1),(t+7.95,0)]; t+=8
  b=pfix.pedal_cases(bad)
  print(f"{pid[:38]:38} {round(dur/60,1)}min master={len([x for x in good if x['what']=='blur'])} sloppy={len([x for x in b if x['what']=='blur'])}")
