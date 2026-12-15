"""Make realistic takes with planted mistakes, run pfix, score it.
Real human timing/velocity (ASAP performances in libh*.js) where the piece has one; otherwise a steady
tempo with rubato and jitter."""
import json, random, sys, os, glob, subprocess
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import lib as LIB

SRC = LIB.SRC
def human():
    H = {}
    for f in sorted(glob.glob(f'{SRC}/libh*.js')):
        H.update(LIB._obj(f))
    return H

def make_take(it, H, rnd, secs=60, start_frac=None, err_rate=0.04, transpose=0, arr=False):
    notes = it['notes']
    if arr:   # his own simpler left hand: lowest bass note on each beat, doubled an octave down
        low = {}
        for n in notes:
            if n['h'] == 'L' and abs(n['b'] - round(n['b'])) < 1e-6:
                k = round(n['b'])
                if k not in low or n['m'] < low[k]['m']: low[k] = n
        keep = {id(n) for n in low.values()}
        notes = [n for n in notes if n['h'] == 'R' or id(n) in keep]
        notes = notes + [dict(n, m=n['m'] - 12, i=n['i'], oct=1) for n in low.values() if n['m'] - 12 >= 21]
    hp = H.get(it['id'])
    seq = []
    if hp and not hp.get('own') and hp['p']:
        P = hp['p'][0]['n']
        for n in notes:
            r = P[n['i']] if n['i'] < len(P) else None
            if r and r[2] >= 0:
                seq.append(dict(t=r[0] / 1000, d=max(.05, r[1] / 1000), m=n['m'] + transpose, v=r[2]))
    else:
        bpm = it['bpm'] or 100; sb = 60 / bpm
        drift = 0
        for n in notes:
            drift += rnd.gauss(0, .002)
            seq.append(dict(t=n['b'] * sb * (1 + .03 * np.sin(n['b'] / 7)) + rnd.gauss(0, .012), d=max(.06, n['d'] * sb * .9),
                            m=n['m'] + transpose, v=int(np.clip(rnd.gauss(70 if n['h'] == 'R' else 55, 10), 20, 120))))
    seq.sort(key=lambda n: n['t'])
    if not seq: return None
    total = seq[-1]['t']
    t0 = 0 if start_frac is None else total * start_frac
    seq = [n for n in seq if t0 <= n['t'] < t0 + secs]
    if len(seq) < 40: return None
    base = seq[0]['t'] - 0.5
    for n in seq: n['t'] -= base
    truth = []
    out = []
    for n in seq:
        r = rnd.random()
        if r < err_rate * .25:            # slip: soft short neighbour together with the real one
            out.append(n)
            out.append(dict(t=n['t'] + rnd.uniform(-.02, .03), d=rnd.uniform(.04, .15), m=n['m'] + rnd.choice([-1, 1, 2, -2]),
                            v=max(8, int(n['v'] * rnd.uniform(.3, .6))), bad='slip'))
        elif r < err_rate * .5:           # wrong key instead of the right one
            out.append(dict(n, m=n['m'] + rnd.choice([-1, 1, -2, 2]), bad='sub', want=n['m']))
        elif r < err_rate * .65:          # double strike
            out.append(n)
            out.append(dict(t=n['t'] + n['d'] + rnd.uniform(.02, .07), d=rnd.uniform(.04, .1), m=n['m'], v=int(n['v'] * .6), bad='double'))
            n['d'] = min(n['d'], .1)
        elif r < err_rate * .85:          # left out
            truth.append(dict(kind='missed', t=n['t'], m=n['m']))
        elif r < err_rate:                # stray press somewhere near
            out.append(n)
            out.append(dict(t=n['t'] + rnd.uniform(.05, .2), d=rnd.uniform(.05, .3), m=n['m'] + rnd.choice([-5, -3, 3, 4, 7]),
                            v=int(n['v'] * rnd.uniform(.5, 1)), bad='stray'))
        else:
            out.append(n)
    ev = []
    out.sort(key=lambda n: n['t'])
    for k, n in enumerate(out):
        n['t'] = max(0, n['t'])
        ev.append([round(n['t'] * 1000), 1, n['m'], int(np.clip(n['v'], 1, 127)), k])
        ev.append([round((n['t'] + n['d']) * 1000), 0, n['m'], 0, k])
        if n.get('bad'): truth.append(dict(kind=n['bad'], t=n['t'], m=n['m'], want=n.get('want')))
    ev.sort(key=lambda e: (e[0], e[1]))
    # same key overlapping: drop the off that would cut the later note too early (as a real keyboard would)
    ev2, held = [], {}
    for e in ev:
        if e[1] == 1:
            if e[2] in held: ev2.append([e[0], 0, e[2], 0])
            held[e[2]] = e[4]; ev2.append(e[:4])
        else:
            if held.get(e[2]) == e[4]: del held[e[2]]; ev2.append(e[:4])
    dur = ev2[-1][0] + 300
    rec = dict(id='rtest', name='test', dur=dur, ev=ev2, inst='piano', hasVid=False, hasWav=False, lat=0)
    return dict(type='piano-recording', v=1, rec=rec), truth

def score(rep, truth):
    cases = rep['cases']
    bad = [x for x in truth if x['kind'] != 'missed']
    found, fp = 0, 0
    used = set()
    for c in cases:
        if c['kind'] != 'extra' or c['conf'] != 'high': continue
        hit = next((k for k, x in enumerate(bad) if k not in used and x['m'] == c['m'] and abs(x['t'] - c['t']) < .01), None)
        if hit is None: fp += 1
        else:
            used.add(hit); found += 1
    any_found = sum(1 for k, x in enumerate(bad) if any(c['kind'] == 'extra' and c['m'] == x['m'] and abs(x['t'] - c['t']) < .01 for c in cases))
    subs = [x for x in bad if x['kind'] == 'sub']
    subfix = sum(1 for x in subs if any(c['kind'] == 'extra' and c['m'] == x['m'] and abs(x['t'] - c['t']) < .01 and c['fix'].get('m') == x['want'] for c in cases))
    return dict(bad=len(bad), high_hits=found, high_fp=fp, any_flag=any_found, subs=len(subs), subfix=subfix,
                by={k: sum(1 for x in bad if x['kind'] == k) for k in ('slip', 'sub', 'double', 'stray')},
                hit_by={k: sum(1 for kk, x in enumerate(bad) if kk in used and x['kind'] == k) for k in ('slip', 'sub', 'double', 'stray')})

EXTRA = []
if __name__ == '__main__':
    EXTRA = sys.argv[3:]
    rnd = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 12
    L = LIB.load(); H = human()
    ids = sorted(L)
    hum = [i for i in ids if i in H]
    pool = rnd.sample(hum, n // 2) + rnd.sample(ids, n - n // 2)
    agg = dict(ident=0, n=0)
    rows = []
    os.makedirs('/tmp/pft', exist_ok=True)
    for pid in pool:
        r = make_take(L[pid], H, rnd, secs=rnd.choice([30, 60, 90]), start_frac=rnd.choice([None, .2, .5]))
        if not r: continue
        doc, truth = r
        f = f'/tmp/pft/{pid}.piano.json'; json.dump(doc, open(f, 'w'))
        p = subprocess.run(['python3', os.path.join(os.path.dirname(__file__), 'pfix.py'), 'analyze', f, '--out', f'/tmp/pft/o_{pid}'] + EXTRA, capture_output=True, text=True)
        if p.returncode: print(pid, p.stderr[-800:]); continue
        rep = json.load(open(f'/tmp/pft/o_{pid}/report.json'))
        s = score(rep, truth)
        ok = (rep['ref'] and rep['ref']['id'] == pid) or '--noref' in EXTRA
        agg['n'] += 1; agg['ident'] += bool(ok)
        for k, v in s.items():
            if isinstance(v, int): agg[k] = agg.get(k, 0) + v
        rows.append((pid[:40], ok, rep['fit'], s['bad'], s['high_hits'], s['high_fp'], s['any_flag'], s['subfix'], s['subs']))
        print(rows[-1], flush=True)
    print(agg)
