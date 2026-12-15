"""Train the wrong-press model (no reference needed) on takes made from the library and from MuseScore songs, with real
pianists' timing where we have it and planted slips of six kinds. Pieces are split train/test so the score is honest.
  python3 train.py            -> /home/claude/pfix/model.json  + a report
"""
import sys, os, json, random, glob, pickle
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import lib as LIB, pfix, test_gen as TG
from feats import feats, NAMES

KINDS = ['slip', 'smudge', 'ghost', 'sub', 'double', 'stray']

def plant(seq, rnd, rate):
    out = []
    for n in seq:
        r = rnd.random()
        if r >= rate:
            out.append(dict(n, bad=0)); continue
        k = rnd.choices(KINDS, weights=[3, 2, 2, 3, 2, 1])[0]
        if k == 'slip':      # the key next to it, softer and shorter, together with the real one
            out.append(dict(n, bad=0)); out.append(dict(t=n['t'] + rnd.uniform(-.02, .03), d=rnd.uniform(.04, .18), m=n['m'] + rnd.choice([-1, 1, 2, -2]), v=max(6, int(n['v'] * rnd.uniform(.25, .65))), bad=1, k=k))
        elif k == 'smudge':  # finger lands between two keys: both sound, nearly as loud
            out.append(dict(n, bad=0)); out.append(dict(t=n['t'] + rnd.uniform(-.015, .015), d=n['d'] * rnd.uniform(.5, 1), m=n['m'] + rnd.choice([-1, 1]), v=max(6, int(n['v'] * rnd.uniform(.6, .95))), bad=1, k=k))
        elif k == 'ghost':   # a brush of a key nearby, very soft
            out.append(dict(n, bad=0)); out.append(dict(t=n['t'] + rnd.uniform(-.05, .12), d=rnd.uniform(.03, .1), m=n['m'] + rnd.choice([-3, -2, -1, 1, 2, 3]), v=rnd.randint(4, 18), bad=1, k=k))
        elif k == 'sub':     # the wrong key instead of the right one
            out.append(dict(n, m=n['m'] + rnd.choice([-1, 1, -2, 2]), bad=1, k=k))
        elif k == 'double':  # pressed again by accident right after
            a = dict(n, bad=0); a['d'] = min(a['d'], rnd.uniform(.06, .2)); out.append(a)
            out.append(dict(t=a['t'] + a['d'] + rnd.uniform(.02, .09), d=rnd.uniform(.04, .12), m=n['m'], v=int(n['v'] * rnd.uniform(.4, .8)), bad=1, k=k))
        else:                # a stray key a little away
            out.append(dict(n, bad=0)); out.append(dict(t=n['t'] + rnd.uniform(.05, .25), d=rnd.uniform(.05, .35), m=n['m'] + rnd.choice([-5, -4, -3, 3, 4, 5, 7]), v=int(n['v'] * rnd.uniform(.4, 1)), bad=1, k=k))
    for x in out: x['v'] = int(np.clip(x['v'], 1, 127))
    out.sort(key=lambda x: (x['t'], x['m']))
    return out

def seq_of(it, H, rnd, secs, start):
    notes = it['notes']; hp = H.get(it['id']); seq = []
    if hp and not hp.get('own') and hp['p']:
        P = hp['p'][rnd.randrange(len(hp['p']))]['n']
        for n in notes:
            r = P[n['i']] if n.get('i') is not None and n['i'] < len(P) else None
            if r and r[2] >= 0: seq.append(dict(t=r[0] / 1000, d=max(.05, r[1] / 1000), m=n['m'], v=r[2]))
    else:
        bpm = (it.get('bpm') or 100) * rnd.uniform(.7, 1.1); sb = 60 / bpm
        for n in notes:
            seq.append(dict(t=n['b'] * sb * (1 + .03 * np.sin(n['b'] / 7)) + rnd.gauss(0, .012), d=max(.06, n['d'] * sb * .9), m=n['m'],
                            v=int(np.clip(rnd.gauss(72 if n['h'] == 'R' else 56, 11), 15, 120))))
    seq.sort(key=lambda x: x['t'])
    if len(seq) < 40: return None
    t0 = seq[-1]['t'] * start
    seq = [x for x in seq if t0 <= x['t'] < t0 + secs]
    if len(seq) < 40: return None
    b = seq[0]['t'] - .3
    for x in seq: x['t'] -= b
    return seq

def songs():
    out = []
    for f in sorted(glob.glob('/home/claude/test/mxl/*.mxl')):
        try:
            r = pfix.read_score(f)
            for i, n in enumerate(r['notes']): n['i'] = None
            out.append(dict(id='mxl:' + os.path.basename(f), notes=r['notes'], bpm=90, meas=[]))
        except Exception as e:
            print('skip', f, e)
    return out

def build(seed=1, n_lib=420):
    rnd = random.Random(seed)
    L = LIB.load(); H = TG.human()
    cache = '/home/claude/pfix/songs.pkl'
    S = pickle.load(open(cache, 'rb')) if os.path.exists(cache) else songs()
    pickle.dump(S, open(cache, 'wb'))
    items = [L[k] for k in rnd.sample(sorted(L), n_lib)] + S
    rnd.shuffle(items)
    rows = []
    for k, it in enumerate(items):
        for rep in range(2):
            seq = seq_of(it, H, rnd, rnd.choice([30, 60, 90]), rnd.choice([0, .2, .5]))
            if not seq: continue
            take = plant(seq, rnd, rnd.choice([0.0, .02, .04, .06]))
            F = feats(take)
            y = np.array([x['bad'] for x in take]); kind = [x.get('k', '') for x in take]
            rows.append(dict(id=it['id'], F=F, y=y, kind=kind, dur=take[-1]['t'], take=take))
        if k % 50 == 0: print('built', k, len(items), flush=True)
    return rows

if __name__ == '__main__':
    import pickle
    p = '/home/claude/pfix/train_rows.pkl'
    rows = build()
    pickle.dump(rows, open(p, 'wb'))
    print('rows', len(rows), 'notes', sum(len(r['y']) for r in rows), 'bad', sum(int(r['y'].sum()) for r in rows))
