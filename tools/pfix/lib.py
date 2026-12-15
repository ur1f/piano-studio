"""Library access for the MIDI clean-up tool: the app's own catalogue (libcat.js + libp*.js),
decoded the same way src/library.js does it (notes in beats), cached as a pickle."""
import json, os, pickle, glob

SRC = '/home/claude/piano-redesign'
CACHE = '/home/claude/pfix/lib.pkl'


def _obj(path):
    s = open(path, encoding='utf-8').read()
    i = s.index('{', s.index('Object.assign'))
    return json.loads(s[i:s.rindex('})') + 1])


def _decode(b, q):
    """same as libNotes(): e = [dt, dur, midi, handflag] * n, ticks of 1/q beat"""
    e, out, t = b['e'], [], 0
    for i in range(0, len(e), 4):
        t += e[i]
        hf = e[i + 3]
        out.append((t, e[i + 1], e[i + 2], 'L' if hf >= 8 else 'R', i // 4))
    # libDedupe: same tick + same key -> keep the longer
    by = {}
    for n in out:
        k = (n[0], n[2])
        if k not in by or n[1] > by[k][1]:
            by[k] = n
    out = sorted(by.values())
    return [dict(b=t / q, d=d / q, m=m, h=h, i=i) for t, d, m, h, i in out]


def load():
    if os.path.exists(CACHE) and os.path.getmtime(CACHE) > os.path.getmtime(f'{SRC}/libcat.js'):
        return pickle.load(open(CACHE, 'rb'))
    s = open(f'{SRC}/libcat.js', encoding='utf-8').read()
    cat = json.loads(s[s.index('{'):s.rindex('}') + 1])
    q = cat['tpq']
    packs = {}
    for f in sorted(glob.glob(f'{SRC}/libp*.js')):
        packs.update(_obj(f))
    lib = {}
    for it in cat['items']:
        b = packs.get(it['id'])
        if not b:
            continue
        lib[it['id']] = dict(id=it['id'], t=it.get('t'), ar=it.get('ar'), by=it.get('by'), k=it.get('k'),
                             bpm=it.get('bpm'), notes=_decode(b, q), meas=[x / q for x in b.get('m', [])])
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    pickle.dump(lib, open(CACHE, 'wb'))
    return lib


if __name__ == '__main__':
    L = load()
    print(len(L), sum(len(v['notes']) for v in L.values()))
