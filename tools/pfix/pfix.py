"""pfix: find the wrong presses in a recorded take and clean them, with Badr's approval.

  python3 pfix.py analyze TAKE [--ref LIB_ID|score.mid|score.mxl] [--out DIR]
      TAKE = the app's «نسخة احتياطية» (.piano.json) or a .mid
      -> DIR/report.json, DIR/case_*.png (pictures of each group of suspects), DIR/summary.txt
  python3 pfix.py apply DIR [--only 1,2,5] [--skip 3,4] [--add]
      -> DIR/<name> (نظيف).piano.json  +  .mid   (deletes / fixes the approved cases)

Nothing is changed in the take until `apply`, and `apply` only does the cases it is told to.
"""
import argparse, json, math, os, sys, time, pickle
from collections import defaultdict
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import lib as LIB

NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
def nname(m): return f'{NAMES[m % 12]}{m // 12 - 1}'

# ------------------------------------------------------------------ reading a take
def read_take(path):
    """-> dict(notes=[{id,t,off,m,v}], ped=[(t,val)], rec=original rec or None, kind)"""
    if path.lower().endswith('.json'):
        d = json.load(open(path, encoding='utf-8'))
        if d.get('type') != 'piano-recording':
            raise SystemExit('this json is not a «نسخة احتياطية» of a recording')
        rec = d['rec']
        open_, notes, ped = {}, [], []
        for k, (t, ty, a, v) in enumerate(rec['ev']):
            if ty == 1:
                if a in open_:                     # re-struck before release: close the old one
                    n = open_.pop(a); n['off'] = t / 1000; n['eoff'] = None; notes.append(n)
                open_[a] = dict(t=t / 1000, m=a, v=v, eon=k)
            elif ty == 0 and a in open_:
                n = open_.pop(a); n['off'] = t / 1000; n['eoff'] = k; notes.append(n)
            elif ty == 2:
                ped.append((t / 1000, a))
        for n in open_.values():
            n['off'] = rec['dur'] / 1000; n['eoff'] = None; notes.append(n)
        kind = 'json'
    else:
        import mido
        mf = mido.MidiFile(path); t = 0; open_, notes, ped = {}, [], []
        for msg in mf:
            t += msg.time
            if msg.type == 'note_on' and msg.velocity > 0:
                if msg.note in open_:
                    n = open_.pop(msg.note); n['off'] = t; notes.append(n)
                open_[msg.note] = dict(t=t, m=msg.note, v=msg.velocity)
            elif msg.type in ('note_off', 'note_on') and msg.note in open_:
                n = open_.pop(msg.note); n['off'] = t; notes.append(n)
            elif msg.type == 'control_change' and msg.control == 64:
                ped.append((t, 1 if msg.value >= 64 else 0))
        for n in open_.values():
            n['off'] = t; notes.append(n)
        rec, kind = None, 'mid'
    notes.sort(key=lambda n: (n['t'], n['m']))
    for i, n in enumerate(notes):
        n['id'] = i; n['d'] = max(0.0, n['off'] - n['t'])
    return dict(notes=notes, ped=ped, rec=rec, kind=kind, path=path)


def read_score(path):
    """a reference the user gives (MusicXML/MIDI from MuseScore): notes in beats"""
    if path.lower().endswith(('.mid', '.midi')):
        import mido
        mf = mido.MidiFile(path); tpb = mf.ticks_per_beat; out = []
        for tr in mf.tracks:
            t = 0; op = {}
            for msg in tr:
                t += msg.time
                if msg.type == 'note_on' and msg.velocity > 0:
                    op[(msg.channel, msg.note)] = t
                elif msg.type in ('note_off', 'note_on') and (msg.channel, msg.note) in op:
                    s = op.pop((msg.channel, msg.note))
                    out.append(dict(b=s / tpb, d=(t - s) / tpb, m=msg.note, h='R' if msg.note >= 60 else 'L'))
        out.sort(key=lambda n: (n['b'], n['m']))
        return dict(id=os.path.basename(path), t=os.path.basename(path), notes=out)
    import music21
    s = music21.converter.parse(path)
    out = []
    parts = list(s.parts)
    for pi, p in enumerate(parts):
        for n in p.flatten().stripTies().notes:
            for pt in (n.pitches if n.isChord else [n.pitch]):
                out.append(dict(b=float(n.offset), d=float(n.quarterLength), m=pt.midi,
                                h='R' if (pi == 0 and len(parts) > 1) or (len(parts) == 1 and pt.midi >= 60) else 'L'))
    out.sort(key=lambda n: (n['b'], n['m']))
    return dict(id=os.path.basename(path), t=os.path.basename(path), notes=out)

# ------------------------------------------------------------------ grouping
def take_groups(notes, win=0.035):
    G = []
    for n in sorted(notes, key=lambda n: (n['t'], n['m'])):
        if G and n['t'] - G[-1]['t0'] < win:
            G[-1]['n'].append(n)
        else:
            G.append(dict(t0=n['t'], n=[n]))
    for g in G:
        g['t'] = float(np.mean([n['t'] for n in g['n']]))
        g['ps'] = sorted({n['m'] for n in g['n']})
    return G


def ref_groups(notes):
    G = []
    for n in notes:
        if G and abs(n['b'] - G[-1]['b']) < 1e-6:
            G[-1]['n'].append(n)
        else:
            G.append(dict(b=n['b'], n=[n]))
    for g in G:
        g['ps'] = sorted({n['m'] for n in g['n']})
    return G

# ------------------------------------------------------------------ identification
IDX = '/home/claude/pfix/ngram.pkl'
def _melody(groups):
    return [max(g['ps']) for g in groups]

def _grams(mel, kind):
    if kind == 'abs':
        return {tuple(mel[i:i + 4]) for i in range(len(mel) - 3)}
    iv = [b - a for a, b in zip(mel, mel[1:])]
    return {tuple(iv[i:i + 5]) for i in range(len(iv) - 4)}

def _bass(groups):
    return [min(g['ps']) for g in groups]

def build_index(L):
    if os.path.exists(IDX) and os.path.getmtime(IDX) > os.path.getmtime(LIB.CACHE):
        return pickle.load(open(IDX, 'rb'))
    inv = {'abs': defaultdict(set), 'int': defaultdict(set), 'bas': defaultdict(set)}
    for pid, it in L.items():
        G = ref_groups(it['notes'])
        rh = ref_groups([n for n in it['notes'] if n['h'] == 'R']) or G
        mel = _melody(rh)
        for g in _grams(mel, 'abs'): inv['abs'][g].add(pid)
        for g in _grams(mel, 'int'): inv['int'][g].add(pid)
        for g in _grams(_melody(G), 'abs'): inv['abs'][g].add(pid)
        for g in _grams(_bass(G), 'abs'): inv['bas'][g].add(pid)
    inv = {k: dict(v) for k, v in inv.items()}
    pickle.dump(inv, open(IDX, 'wb'))
    return inv

def identify(take, L, top=5):
    inv = build_index(L)
    G = take_groups(take['notes'])
    N = len(L)
    sc = defaultdict(float)
    tot = 0.0
    for kind, src in (('abs', _melody(G)), ('int', _melody(G)), ('bas', _bass(G))):
        for g in _grams(src, 'abs' if kind == 'bas' else kind):
            ps = inv[kind].get(g)
            w = math.log(N / (1 + len(ps))) if ps else math.log(N)
            w = max(w, 0.0) * (0.6 if kind == 'int' else 1.0)
            tot += w
            if ps:
                for p in ps: sc[p] += w
    best = sorted(sc.items(), key=lambda x: -x[1])[:top * 3]
    return [(p, s / max(tot, 1e-9)) for p, s in best]

# ------------------------------------------------------------------ alignment
def _vecs(groups):
    V = np.zeros((len(groups), 128), np.float32)
    for i, g in enumerate(groups):
        V[i, g['ps']] = 1
    return V

def _cost(A, B):
    inter = A @ B.T
    sa = A.sum(1)[:, None]; sb = B.sum(1)[None, :]
    return 1 - 2 * inter / np.maximum(sa + sb, 1)

def _sdtw(C):
    """subsequence DTW, steps (1,1) (1,2) (2,1) (1,0)*; free start/end in the reference"""
    n, m = C.shape
    INF = 1e9
    D = np.full((n, m), INF, np.float64); L = np.ones((n, m))
    P = np.zeros((n, m), np.int8)
    D[0] = C[0]
    for i in range(1, n):
        cand = np.full((4, m), INF); ln = np.ones((4, m))
        cand[0, 1:] = D[i - 1, :-1]; ln[0, 1:] = L[i - 1, :-1]
        cand[1, 2:] = D[i - 1, :-2] + C[i, 1:-1]; ln[1, 2:] = L[i - 1, :-2] + 1
        if i >= 2:
            cand[2, 1:] = D[i - 2, :-1] + C[i - 1, 1:]; ln[2, 1:] = L[i - 2, :-1] + 1
        cand[3] = D[i - 1] + 0.3; ln[3] = L[i - 1]
        k = np.argmin(cand / ln, 0)
        D[i] = cand[k, np.arange(m)] + C[i]; L[i] = ln[k, np.arange(m)] + 1; P[i] = k
    j = int(np.argmin(D[-1] / L[-1]))
    cost = D[-1, j] / L[-1, j]
    path = {}; i = n - 1
    while i >= 0:
        path[i] = j
        if i == 0: break
        k = P[i, j]
        if k == 0: i, j = i - 1, j - 1
        elif k == 1: i, j = i - 1, j - 2
        elif k == 2: path[i - 1] = j - 1 if j >= 1 else j; i, j = i - 2, j - 1
        else: i = i - 1
        j = max(j, 0)
    return path, cost

def align(TG, RG, W=40, step=20):
    """each take group -> (ref group index, local cost). Done in overlapping windows so repeats,
    skips and restarts are fine."""
    A, B = _vecs(TG), _vecs(RG)
    C = _cost(A, B)
    n = len(TG)
    best = {}
    starts = list(range(0, max(1, n - W + 1), step))
    if starts[-1] + W < n: starts.append(max(0, n - W))
    for s in starts:
        e = min(n, s + W)
        path, cost = _sdtw(C[s:e])
        for i, j in path.items():
            gi = s + i
            centr = abs(i - (e - s) / 2)
            if gi not in best or (cost, centr) < (best[gi][1], best[gi][2]):
                best[gi] = (j, cost, centr)
    return {i: (j, c) for i, (j, c, _) in best.items()}, C

# ------------------------------------------------------------------ matching + classifying
def analyze(take, ref):
    for n in take['notes']:
        n.pop('ref', None); n.pop('rj', None)
    TG, RG = take_groups(take['notes']), ref_groups(ref['notes'])
    amap, C = align(TG, RG)
    for i, g in enumerate(TG):
        g['j'], g['wc'] = amap.get(i, (None, 1))
        g['lc'] = float(C[i, g['j']]) if g['j'] is not None else 1
    # local reliability: mean local cost over ±6 groups
    lcs = np.array([g['lc'] for g in TG])
    for i, g in enumerate(TG):
        g['rel'] = float(1 - lcs[max(0, i - 6):i + 7].mean())
    # the take in "passes": stretches where the place in the score moves forward. A jump back (a repeat,
    # a restart) or far forward (a skip) starts a new pass; each pass is matched on its own, so playing a
    # section twice is not a mistake.
    passes, cur = [], []
    for i, g in enumerate(TG):
        if g['j'] is None: continue
        if cur:
            pj = TG[cur[-1]]['j']
            if g['j'] < pj - 4 or g['j'] > pj + 30:
                if len(cur) >= 1: passes.append(cur)
                cur = []
        cur.append(i)
    if cur: passes.append(cur)
    # tiny passes (one or two stray groups mapped elsewhere) join the previous one
    merged = []
    for p in passes:
        if merged and len(p) < 4: merged[-1] += p
        else: merged.append(p)
    passes = merged
    vmed_all = float(np.median([n['v'] for n in take['notes']])) if take['notes'] else 64
    byid = {n['id']: n for n in take['notes']}

    def make_map(pairs):
        if len(pairs) < 2:
            return None
        P = np.array(sorted(pairs))
        bs, tt = P[:, 0], P[:, 1]
        def f(b):
            k = int(np.searchsorted(bs, b))
            lo, hi = max(0, k - 8), min(len(bs), k + 8)
            x, y = bs[lo:hi], tt[lo:hi]
            if np.ptp(x) < 1e-6: return float(np.median(y))
            for _ in range(2):
                a1, c1 = np.polyfit(x, y, 1)
                r = np.abs(y - (a1 * x + c1)); keep = r < max(0.12, np.median(r) * 3)
                if keep.sum() < 3 or keep.all(): break
                x, y = x[keep], y[keep]
            return float(a1 * b + c1)
        return f

    missed = []
    maps = []
    for P in passes:
        js = [TG[i]['j'] for i in P]
        j0, j1 = max(0, min(js) - 1), min(len(RG) - 1, max(js) + 1)
        pn = [n for i in P for n in TG[i]['n']]
        used = set()
        # pass 1: exact group, then neighbours ±1..±3
        for radius in (0, 1, 2, 3):
            for i in P:
                g = TG[i]
                for n in g['n']:
                    if 'ref' in n: continue
                    for dj in (-radius, radius) if radius else (0,):
                        j = g['j'] + dj
                        if not 0 <= j < len(RG): continue
                        hit = next((r for r in RG[j]['n'] if r['m'] == n['m'] and id(r) not in used), None)
                        if hit:
                            used.add(id(hit)); n['ref'] = hit; n['rj'] = j; break
        first = {(id(n['ref']), n['id']) for n in pn if 'ref' in n}
        f = make_map([(n['ref']['b'], n['t']) for n in pn if 'ref' in n])
        for n in pn:
            n.pop('ref', None); n.pop('rj', None)
        if not f: continue
        maps.append((min(n['t'] for n in pn), max(n['t'] for n in pn), f))
        # pass 2: each written note gets its expected time; closest pairs first
        by_m = defaultdict(list)
        for n in pn: by_m[n['m']].append(n)
        cand = []
        te_of = {}
        for j in range(j0, j1 + 1):
            for r in RG[j]['n']:
                te = f(r['b']); te_of[id(r)] = te
                for n in by_m.get(r['m'], ()):
                    dt = abs(n['t'] - te)
                    if dt < 0.35:
                        pen = 0.04 if (n['d'] < 0.09 and n['v'] < 0.6 * vmed_all) else 0
                        bonus = 0.12 if (id(r), n['id']) in first else 0
                        cand.append((dt + pen - bonus, id(r), n['id'], r, j))
        cand.sort(key=lambda c: c[0])
        used, takenn = set(), set()
        for dt, rid, nid, r, j in cand:
            if rid in used or nid in takenn: continue
            used.add(rid); takenn.add(nid); n = byid[nid]; n['ref'] = r; n['rj'] = j
        tA, tB = min(n['t'] for n in pn) - 0.1, max(n['t'] for n in pn) + 0.1
        allr = [(te_of[id(r)], r['h'], id(r) in used) for j in range(j0, j1 + 1) for r in RG[j]['n']]
        for j in range(j0, j1 + 1):
            for r in RG[j]['n']:
                if id(r) in used: continue
                te = te_of[id(r)]
                if not tA <= te <= tB: continue
                # a written note he left out is only a slip when the rest of that hand around it was played as
                # written; when a whole stretch of a hand differs, it's his own arrangement, not a mistake
                sameh = [u for t2, h2, u in allr if h2 == r['h'] and abs(t2 - te) < 2.0]
                frac = sum(sameh) / max(1, len(sameh))
                missed.append(dict(m=r['m'], b=r['b'], d=r['d'], h=r['h'], t=te, j=j, arr=frac < 0.8))

    def t_of_b(b):
        return maps[0][2](b) if maps else None
    covered = sorted({n['rj'] for n in take['notes'] if 'ref' in n})
    # neighbours in time for each take note
    notes = take['notes']
    ts = np.array([n['t'] for n in notes])
    vmed = float(np.median([n['v'] for n in notes])) if notes else 64
    extras = [n for n in notes if 'ref' not in n]
    gof = {n['id']: g for g in TG for n in g['n']}
    cases = []
    for n in extras:
        lo, hi = np.searchsorted(ts, n['t'] - 0.08), np.searchsorted(ts, n['t'] + 0.08)
        near = [notes[k] for k in range(lo, hi) if notes[k] is not n]
        near_ok = [x for x in near if 'ref' in x]
        g = gof[n['id']]
        reasons, score, fix = [], 0, None
        # substitution: a missed ref note close in time and within 2 semitones
        sub = None
        for mm in missed:
            if mm.get('used') or mm['t'] is None: continue
            if abs(mm['m'] - n['m']) <= 2 and abs(mm['t'] - n['t']) < 0.18:
                if sub is None or abs(mm['t'] - n['t']) < abs(sub['t'] - n['t']): sub = mm
        if sub:
            reasons.append('sub'); score += 3; fix = ('replace', sub['m']); sub['used'] = n['id']
        if any(abs(x['m'] - n['m']) in (1, 2) for x in near_ok):
            reasons.append('neighbour'); score += 2
        if any(x['m'] == n['m'] for x in notes if 0 < n['t'] - x['t'] < 0.15):
            reasons.append('double'); score += 2
        if n['d'] < 0.09: reasons.append('short'); score += 1
        if n['v'] < 0.6 * vmed: reasons.append('soft'); score += 1
        oct_ = any(abs(x['m'] - n['m']) == 12 for x in near_ok)
        if oct_: reasons.append('octave')
        lo2, hi2 = np.searchsorted(ts, n['t'] - 2.0), np.searchsorted(ts, n['t'] + 2.0)
        loc = [notes[k] for k in range(lo2, hi2) if notes[k] is not n]
        frac = sum(1 for x in loc if 'ref' in x) / max(1, len(loc))
        if frac >= 0.85 and score < 2:
            reasons.append('alone'); score = 2
        if g['rel'] < 0.45: reasons.append('unsure')
        conf = 'high' if score >= 3 and g['rel'] >= 0.45 and frac >= 0.6 else 'mid' if score >= 2 else 'low'
        if oct_ and not sub and score < 3: conf = 'low'
        cases.append(dict(kind='extra', note=n['id'], m=n['m'], name=nname(n['m']), t=round(n['t'], 3),
                          d=round(n['d'], 3), v=n['v'], reasons=reasons, conf=conf,
                          fix=fix and {'do': fix[0], 'm': fix[1], 'name': nname(fix[1])} or {'do': 'delete'}))
    subs_by_g = defaultdict(list)
    for c in cases:
        if 'sub' in c['reasons']: subs_by_g[id(gof[c['note']])].append(c)
    for cs in subs_by_g.values():
        if len(cs) >= 3:
            for c in cs:
                c['conf'] = 'mid'; c['reasons'].append('chord')
    tfirst, tlast = notes[0]['t'] - 0.1, notes[-1]['t'] + 0.1
    for mm in missed:
        if mm.get('used') or mm['t'] is None: continue
        if not tfirst <= mm['t'] <= tlast: continue
        if mm['arr']: continue
        cases.append(dict(kind='missed', m=mm['m'], name=nname(mm['m']), t=round(mm['t'], 3), b=mm['b'],
                          d=mm['d'], h=mm['h'], conf='info', fix={'do': 'add'}))
    cases.sort(key=lambda c: c['t'])
    matched = sum(1 for n in notes if 'ref' in n)
    span = covered and (RG[covered[0]]['b'], RG[covered[-1]]['b'])
    return dict(cases=cases, matched=matched, total=len(notes), span=span, t_of_b=t_of_b, TG=TG)


MODEL = None
def model_p(take):
    """the trained wrong-press model's probability for every note (feats.py + fit_model.py)"""
    global MODEL
    if MODEL is None:
        MODEL = pickle.load(open('/home/claude/pfix/model.pkl', 'rb'))
    from feats import feats
    N = take['notes']
    if not N: return
    P = MODEL.predict_proba(feats(N))[:, 1]
    for n, p in zip(N, P): n['p'] = float(p)

def model_cases(take):
    """no reference: the model alone"""
    model_p(take); cases = []
    for n in take['notes']:
        p = n['p']
        if p < .5: continue
        reasons = ['model']
        cases.append(dict(kind='extra', note=n['id'], m=n['m'], name=nname(n['m']), t=round(n['t'], 3), d=round(n['d'], 3), v=n['v'],
                          reasons=reasons, p=round(p, 3), conf='high' if p >= .9 else 'mid', fix={'do': 'delete'}))
    return dict(cases=cases, matched=None, total=len(take['notes']), span=None, t_of_b=None)

def model_adjust(take, res):
    """with a reference: a weak case the model believes in becomes a question (never a silent fix on the model alone)"""
    model_p(take); byid = {n['id']: n for n in take['notes']}
    for c in res['cases']:
        if c['kind'] != 'extra': continue
        p = byid[c['note']]['p']; c['p'] = round(p, 3)
        if c['conf'] == 'low' and p >= .6: c['conf'] = 'mid'; c['reasons'].append('model')

def heuristic(take):
    """no reference: only the clear slips (a soft/short touch on the key next to a real note, doubles)"""
    notes = take['notes']; ts = np.array([n['t'] for n in notes])
    vmed = float(np.median([n['v'] for n in notes])) if notes else 64
    cases = []
    for n in notes:
        lo, hi = np.searchsorted(ts, n['t'] - 0.06), np.searchsorted(ts, n['t'] + 0.06)
        near = [notes[k] for k in range(lo, hi) if notes[k] is not n]
        nb = [x for x in near if abs(x['m'] - n['m']) in (1, 2) and x['v'] > n['v'] * 1.4]
        reasons, score = [], 0
        if nb: reasons.append('neighbour'); score += 2
        if n['d'] < 0.09: reasons.append('short'); score += 1
        if n['v'] < 0.55 * vmed: reasons.append('soft'); score += 1
        if any(x['m'] == n['m'] for x in notes if 0 < n['t'] - x['t'] < 0.08): reasons.append('double'); score += 2
        if score >= 3:
            strong = nb and n['d'] < 0.07 and n['v'] < 0.4 * max(x['v'] for x in nb)
            cases.append(dict(kind='extra', note=n['id'], m=n['m'], name=nname(n['m']), t=round(n['t'], 3),
                              d=round(n['d'], 3), v=n['v'], reasons=reasons, conf='high' if strong else 'mid',
                              fix={'do': 'delete'}))
    return dict(cases=cases, matched=None, total=len(notes), span=None, t_of_b=None)


# ------------------------------------------------------------------ pedal
def pedal_cases(take):
    """two kinds of noise: the pedal flutters (up and down again within a blink), and the pedal stays down
    through a change of harmony so the old notes keep ringing into the new chord (a semitone clash)."""
    ped = sorted(take['ped'])
    notes = sorted(take['notes'], key=lambda n: n['t'])
    spans, down = [], None
    for t, v in ped:
        if v and down is None: down = t
        elif not v and down is not None: spans.append([down, t]); down = None
    if down is not None: spans.append([down, notes[-1]['off'] if notes else down + 1])
    cases = []
    for a, b in spans:
        if b - a < 0.05:
            cases.append(dict(kind='pedal', what='tap', t=round(a, 3), conf='mid', fix={'do': 'drop', 'down': a, 'up': b}))
    G = take_groups(notes)
    for a, b in spans:
        last = a; bass = None
        for g in G:
            if not a + 0.12 < g['t'] < b - 0.08: continue
            lo = min(g['ps'])
            if bass is None:
                bass = lo; continue
            if lo >= 60 or lo % 12 == bass % 12:
                continue
            # what still rings only because of the pedal: notes already released before this chord
            rel = [n for n in notes if last - 0.02 <= n['t'] < g['t'] - 0.05 and n['off'] < g['t'] - 0.03]
            old = {n['m'] % 12 for n in rel}
            oldbass = {n['m'] % 12 for n in rel if n['m'] < 60 and n['m'] <= bass + 7}
            new = {n['m'] % 12 for n in notes if g['t'] - 0.02 <= n['t'] < g['t'] + 0.3}
            clash = sum(1 for x in old for y in new if (x - y) % 12 in (1, 11))
            bclash = any((x - lo) % 12 in (1, 11, 2, 10) for x in oldbass)
            if bclash and clash >= 2 and g['t'] - last > 1.0 and len(new) >= 2:
                first_off = min(n['off'] for n in g['n'])
                dn = max(g['t'] + .03, min(g['t'] + .06, first_off - .02))
                cases.append(dict(kind='pedal', what='blur', t=round(g['t'], 3), clash=clash, conf='mid',
                                  fix={'do': 'repedal', 'up': round(g['t'] - 0.005, 3), 'down': round(dn, 3)}))
                last = g['t']
            bass = lo
    return sorted(cases, key=lambda c: c['t'])

# ------------------------------------------------------------------ pictures
def pictures(take, res, out, ref=None, win=8.0):
    import matplotlib; matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    from matplotlib.patches import Rectangle
    show = [c for c in res['cases'] if 'num' in c]
    pages, cur = [], None
    for c in show:
        if cur is None or c['t'] > cur[0] + win - 1.0:
            cur = [max(0.0, c['t'] - 1.0), []]; pages.append(cur)
        cur[1].append(c)
    files = []
    num = 0
    for pi, (t0, cs) in enumerate(pages):
        t1 = t0 + win
        ns = [n for n in take['notes'] if n['t'] < t1 and n['off'] > t0]
        ms = [c for c in cs if c['kind'] == 'missed']
        ps = [n['m'] for n in ns] + [c['m'] for c in ms] or [60]
        lo, hi = min(ps) - 2, max(ps) + 2
        fig, ax = plt.subplots(figsize=(10, max(3.2, min(7, (hi - lo) * 0.16))), dpi=110)
        for m in range(lo, hi + 1):
            if m % 12 in (1, 3, 6, 8, 10):
                ax.axhspan(m - .5, m + .5, color='#f1f1f1', zorder=0)
        flag = {c['note']: c for c in cs if c['kind'] == 'extra'}
        for a_, v_ in take['ped']:
            pass
        downs = [t for t, v in sorted(take['ped']) if v]; ups = [t for t, v in sorted(take['ped']) if not v]
        for t_, v_ in sorted(take['ped']):
            if v_:
                e_ = next((u for u in ups if u > t_), t1)
                if e_ > t0 and t_ < t1:
                    ax.add_patch(Rectangle((t_, lo - .45), e_ - t_, .35, color='#c9b3dd', zorder=1))
        for n in ns:
            c = flag.get(n['id'])
            col = '#d62728' if c else ('#4a78c2' if 'ref' not in n or n['ref']['h'] == 'R' else '#e08a2e')
            if not c and 'ref' not in n and res['matched'] is not None: col = '#9a9a9a'
            ax.add_patch(Rectangle((n['t'], n['m'] - .4), max(n['d'], .03), .8, color=col, zorder=2))
        for c in cs:
            num = c['num']
            if c['kind'] == 'pedal':
                ax.axvline(c['t'], color='#8e44ad', lw=1.4, ls=':', zorder=3)
                ax.text(c['t'], hi - .2, f"{num} P", color='#8e44ad', fontsize=9, fontweight='bold', zorder=4)
                continue
            if c['kind'] == 'missed':
                ax.add_patch(Rectangle((c['t'], c['m'] - .4), max(0.12, (c.get('d') or .25) * 0.4), .8, fill=False,
                                       ec='#2ca02c', lw=1.6, ls='--', zorder=3))
                ax.text(c['t'], c['m'] + .75, str(num), color='#2ca02c', fontsize=9, fontweight='bold', zorder=4)
            else:
                ax.text(c['t'], c['m'] + .75, str(num), color='white', fontsize=9, fontweight='bold', zorder=4,
                        bbox=dict(boxstyle='round,pad=0.15', fc='#d62728', ec='none'))
                if c['fix']['do'] == 'replace':
                    ax.annotate('', xy=(c['t'] + .05, c['fix']['m']), xytext=(c['t'] + .05, c['m']),
                                arrowprops=dict(arrowstyle='->', color='#2ca02c', lw=1.4), zorder=4)
        ax.set_xlim(t0, t1); ax.set_ylim(lo - .5, hi + .5)
        ax.set_yticks(range(lo, hi + 1)); ax.set_yticklabels([nname(m) if m % 12 in (0, 2, 4, 5, 7, 9, 11) else '' for m in range(lo, hi + 1)], fontsize=7)
        xt = np.arange(math.ceil(t0), t1 + .01, 1)
        ax.set_xticks(xt); ax.set_xticklabels([f'{int(x // 60)}:{int(x % 60):02d}' for x in xt], fontsize=8)
        ax.grid(axis='x', color='#ddd', lw=.6)
        ax.set_title(f'{pi + 1}/{len(pages)}   red = suspect   green dashed = written note you did not play', fontsize=9)
        f = os.path.join(out, f'case_{pi + 1:02d}.png')
        fig.tight_layout(); fig.savefig(f); plt.close(fig); files.append(f)
    return files

# ------------------------------------------------------------------ apply
def apply(dirn, only=None, skip=(), add=False):
    R = json.load(open(os.path.join(dirn, 'report.json'), encoding='utf-8'))
    take = read_take(R['take'])
    pick = []
    for c in R['cases']:
        if 'num' not in c: continue
        if only is not None and c['num'] not in only: continue
        if c['num'] in skip: continue
        if only is None and c['conf'] not in ('high',) and not (add and c['kind'] == 'missed'): continue
        if c['kind'] == 'missed' and not (add or (only and c['num'] in only)): continue
        pick.append(c)
    byid = {n['id']: n for n in take['notes']}
    dele, repl, adds = set(), {}, []
    for c in pick:
        if c['kind'] == 'pedal': continue
        if c['kind'] == 'extra':
            if c['fix']['do'] == 'replace': repl[c['note']] = c['fix']['m']
            else: dele.add(c['note'])
        else:
            adds.append(c)
    # rebuild notes, then events
    notes = []
    for n in take['notes']:
        if n['id'] in dele: continue
        m = repl.get(n['id'], n['m'])
        notes.append(dict(t=n['t'], off=n['off'], m=m, v=n['v']))
    for c in adds:
        near = [n['v'] for n in take['notes'] if abs(n['t'] - c['t']) < 1.5] or [64]
        dur = max(0.12, min(1.5, (c.get('d') or 0.5) * 0.45))
        notes.append(dict(t=c['t'], off=c['t'] + dur, m=c['m'], v=int(np.median(near))))
    ev = []
    for n in notes:
        ev.append([round(n['t'] * 1000), 1, n['m'], int(n['v'])])
        ev.append([round(n['off'] * 1000), 0, n['m'], 0])
    ped = sorted(take['ped'])
    for c in pick:
        if c['kind'] != 'pedal': continue
        fx = c['fix']
        if fx['do'] == 'repedal':
            P0 = sorted(take['ped']); down_at = lambda t: ([v for tt, v in P0 if tt <= t] or [0])[-1]
            between = any(fx['up'] < tt <= fx['down'] + .05 for tt, v in P0)
            if down_at(fx['up']) and not between: ped += [(fx['up'], 0), (fx['down'], 1)]
            elif down_at(fx['up']): ped += [(fx['up'], 0)]
        elif fx['do'] == 'drop':
            ped = [p for p in ped if not (abs(p[0] - fx['down']) < 1e-4 and p[1]) and not (abs(p[0] - fx['up']) < 1e-4 and not p[1])]
    for t, v in sorted(ped):
        ev.append([round(t * 1000), 2, v, 0])
    ev.sort(key=lambda e: (e[0], 0 if e[1] == 0 else 1 if e[1] == 2 else 2))
    # a key can't be pressed twice without a release in between: if a replaced note now overlaps
    # another of the same key, cut the earlier one just before
    held = {}
    clean = []
    for e in ev:
        if e[1] == 1:
            if e[2] in held: clean.append([e[0] - 1, 0, e[2], 0])
            held[e[2]] = 1
        elif e[1] == 0:
            if e[2] not in held: continue
            del held[e[2]]
        clean.append(e)
    clean.sort(key=lambda e: e[0])
    base = R['name'] + ' (نظيف)'
    rec = dict(take['rec'] or {})
    rec.update(id='r' + str(int(time.time() * 1000)), name=base, ev=clean,
               dur=max([e[0] for e in clean] + [rec.get('dur', 0)]), hasVid=False, hasWav=False)
    rec.setdefault('inst', 'piano'); rec.setdefault('lat', 0)
    safe = base.replace('/', '-')
    pj = os.path.join(dirn, safe + '.piano.json')
    json.dump(dict(type='piano-recording', v=1, rec=rec), open(pj, 'w', encoding='utf-8'), ensure_ascii=False)
    import mido
    mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr)
    tr.append(mido.MetaMessage('set_tempo', tempo=500000))
    last = 0
    for t, ty, a, v in clean:
        tick = round(t / 1000 * 960); dt = max(0, tick - last); last = max(last, tick)
        if ty == 1: tr.append(mido.Message('note_on', note=a, velocity=max(1, v), time=dt))
        elif ty == 0: tr.append(mido.Message('note_off', note=a, velocity=0, time=dt))
        else: tr.append(mido.Message('control_change', control=64, value=127 if a else 0, time=dt))
    pm = os.path.join(dirn, safe + '.mid'); mf.save(pm)
    return dict(json=pj, mid=pm, deleted=len(dele), replaced=len(repl), added=len(adds))

# ------------------------------------------------------------------ main
def main():
    ap = argparse.ArgumentParser()
    sp = ap.add_subparsers(dest='cmd', required=True)
    a = sp.add_parser('analyze'); a.add_argument('take'); a.add_argument('--ref'); a.add_argument('--out')
    a.add_argument('--top', type=int, default=5); a.add_argument('--noref', action='store_true'); a.add_argument('--nomodel', action='store_true')
    b = sp.add_parser('apply'); b.add_argument('dir'); b.add_argument('--only'); b.add_argument('--skip', default='')
    b.add_argument('--add', action='store_true')
    o = ap.parse_args()
    if o.cmd == 'apply':
        only = [int(x) for x in o.only.split(',')] if o.only else None
        skip = [int(x) for x in o.skip.split(',') if x]
        print(json.dumps(apply(o.dir, only, skip, o.add), ensure_ascii=False, indent=1)); return
    take = read_take(o.take)
    name = (take['rec'] or {}).get('name') or os.path.splitext(os.path.basename(o.take))[0].replace('.piano', '')
    out = o.out or os.path.join('/home/claude/pfix/work', name.replace('/', '-'))
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.startswith('case_'): os.remove(os.path.join(out, f))
    L = LIB.load()
    guesses = identify(take, L, o.top)
    cand = []
    if o.ref:
        ref = L.get(o.ref) or read_score(o.ref)
        cand = [(ref, None)]
    else:
        cand = [(L[p], s) for p, s in guesses[:max(o.top, 5)]]
    tried = []
    for ref, s in cand:
        r = analyze(take, ref)
        tried.append([ref, r, r['matched'] / max(1, r['total']), s, 0.0])
    tried.sort(key=lambda x: -x[2])
    # a different piece in the same key can match half the notes by chance: the right one has to beat its own copy moved a semitone
    for x in tried[:2]:
        sh = lambda k: dict(x[0], notes=[dict(n, m=n['m'] + k) for n in x[0]['notes']])
        dec = max(analyze(take, sh(k))['matched'] / max(1, len(take['notes'])) for k in (1, -1))
        x[4] = x[2] - dec
    ref, res, fit, s, margin = max(tried[:2], key=lambda x: x[4])
    sure_id = len(guesses) > 0 and guesses[0][1] > 0.08 and (len(guesses) < 2 or guesses[0][1] > 3 * guesses[1][1]) and ref['id'] == guesses[0][0]
    if o.noref or (not o.ref and (margin < (0.2 if sure_id else 0.3) or fit < (0.3 if sure_id else 0.45))):
        res = model_cases(take); ref = None
    else:
        res = analyze(take, ref)      # the notes carry the links of the last candidate tried: redo the best
        if not o.nomodel: model_adjust(take, res)
    if take['ped']:
        res['cases'] = sorted(res['cases'] + pedal_cases(take), key=lambda c: c['t'])
    k = 0
    for c in res['cases']:
        if c['conf'] in ('high', 'mid', 'info'):
            k += 1; c['num'] = k
    files = pictures(take, res, out, ref)
    rep = dict(take=os.path.abspath(o.take), name=name, ref=ref and dict(id=ref['id'], t=ref.get('t'), ar=ref.get('ar'), by=ref.get('by')),
               fit=round(fit, 3), guesses=[dict(id=p, t=L[p]['t'], ar=L[p].get('ar'), by=L[p].get('by'), s=round(sc, 3)) for p, sc in guesses[:o.top]],
               notes=res['total'], matched=res['matched'], cases=res['cases'], pictures=files)
    json.dump(rep, open(os.path.join(out, 'report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    hi = [c for c in res['cases'] if c['conf'] == 'high']
    mid = [c for c in res['cases'] if c['conf'] == 'mid']
    mis = [c for c in res['cases'] if c['kind'] == 'missed']
    ped = [c for c in res['cases'] if c['kind'] == 'pedal']
    print(json.dumps(dict(out=out, ref=rep['ref'], fit=rep['fit'], notes=rep['notes'], high=len(hi), mid=len(mid), pedal=len(ped),
                          missed=len(mis), pictures=len(files), guesses=rep['guesses'][:3]), ensure_ascii=False, indent=1))

if __name__ == '__main__':
    main()
