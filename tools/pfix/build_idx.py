"""libidx.js: per library piece, the sorted unique 16-bit hashes of its melody and bass 4-grams (same hash as FIXE.h16).
Lets «راجع عزفتي» name the piece a free take came from."""
import sys, os, json, base64, struct
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import lib as LIB, pfix

def h16(tag, a):
    h = (2166136261 ^ tag) & 0xffffffff
    for x in a:
        h ^= x
        h = (h * 16777619) & 0xffffffff
    return ((h >> 16) ^ h) & 0xffff

def grams(it):
    G = pfix.ref_groups(it['notes'])
    rh = pfix.ref_groups([n for n in it['notes'] if n['h'] == 'R']) or G
    out = set()
    for mel in (pfix._melody(rh), pfix._melody(G)):
        for i in range(len(mel) - 3): out.add(h16(1, mel[i:i + 4]))
    bas = pfix._bass(G)
    for i in range(len(bas) - 3): out.add(h16(2, bas[i:i + 4]))
    return sorted(out)

if __name__ == '__main__':
    L = LIB.load()
    ids, off, g = [], [0], []
    for pid, it in L.items():
        gs = grams(it); ids.append(pid); g += gs; off.append(len(g))
    gb = base64.b64encode(np.array(g, np.uint16).tobytes()).decode()
    ob = base64.b64encode(np.array(off, np.uint32).tobytes()).decode()
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(LIB.SRC, 'libidx.js')
    open(out, 'w').write('window.LIBIDX=' + json.dumps(dict(ids=ids, off=ob, g=gb)) + ';\n')
    print(out, len(ids), len(g), os.path.getsize(out))
