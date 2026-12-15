"""Reference-free features for each note of a take (mirrored 1:1 in src/fixeng.js -> FIXE.feats).
A wrong press is recognised by its shape: soft and short next to a louder neighbour key, a quick re-strike, a pitch the
music around it doesn't use, and above all — the take repeats itself: when the same passage comes back and this note
isn't there in the other times, it's suspect."""
import numpy as np

# Krumhansl-Kessler key profiles
MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
NAMES = ['dur', 'lvel', 'vgrp', 'nb', 'nbv', 'nbdt', 'regap', 'reon', 'pcsup', 'keyfit', 'gsize', 'gpos', 'gint',
         'repn', 'rephas', 'dens', 'ldur', 'clash', 'pcnew']

def groups(T, win=0.035):
    """indices grouped by onset (same rule as FIXE.takeGroups: within 35 ms of the group's first note)"""
    G, cur, t0 = [], [], None
    for i, t in enumerate(T):
        if cur and t - t0 < win: cur.append(i)
        else:
            if cur: G.append(cur)
            cur, t0 = [i], t
    if cur: G.append(cur)
    return G

def feats(notes):
    """notes: list of dicts with t, d, m, v, sorted by (t, m). Returns (N, len(NAMES)) float32."""
    n = len(notes)
    T = np.array([x['t'] for x in notes]); D = np.array([x['d'] for x in notes]); M = np.array([x['m'] for x in notes]); V = np.array([float(x['v']) for x in notes])
    OFF = T + D
    F = np.zeros((n, len(NAMES)), np.float32)
    G = groups(T); gof = np.zeros(n, int)
    for gi, g in enumerate(G):
        for i in g: gof[i] = gi
    top = [max(M[g]) for g in G]
    # repeat contexts: the top notes of the 3 groups before and after
    ctx = {}
    keys = []
    for gi in range(len(G)):
        if gi >= 3 and gi + 3 < len(G):
            k = tuple(top[gi - 3:gi] + top[gi + 1:gi + 4]); keys.append(k); ctx.setdefault(k, []).append(gi)
        else: keys.append(None)
    gsets = [set(M[g].tolist()) for g in G]
    last_on = {}; last_off = {}
    for i in range(n):
        t, m, v, d = T[i], M[i], V[i], D[i]
        lo, hi = np.searchsorted(T, t - 1.5), np.searchsorted(T, t + 1.5)
        idx = [k for k in range(lo, hi) if k != i]
        vm = np.median(V[idx]) if idx else v
        dm = np.median(D[idx]) if idx else d
        F[i, 0] = min(d, 2.0)
        F[i, 1] = np.log((v + 1) / (vm + 1))
        g = G[gof[i]]
        others = [k for k in g if k != i]
        F[i, 2] = v / max(V[g].max(), 1)
        lo2, hi2 = np.searchsorted(T, t - 0.06), np.searchsorted(T, t + 0.06)
        nb = [k for k in range(lo2, hi2) if k != i and abs(M[k] - m) in (1, 2) and V[k] >= v]
        if nb:
            k = min(nb, key=lambda k: abs(T[k] - t))
            F[i, 3] = 1; F[i, 4] = v / max(V[k], 1); F[i, 5] = abs(T[k] - t)
        else:
            F[i, 4] = 1; F[i, 5] = 0.1
        F[i, 6] = min(1.0, t - last_off[m]) if m in last_off else 1.0
        F[i, 7] = min(1.0, t - last_on[m]) if m in last_on else 1.0
        last_on[m] = t; last_off[m] = OFF[i]
        lo3, hi3 = np.searchsorted(T, t - 3), np.searchsorted(T, t + 3)
        w = [k for k in range(lo3, hi3) if k != i]
        if w:
            h = np.zeros(12)
            for k in w: h[M[k] % 12] += min(D[k], 1.0) + 0.1
            F[i, 8] = h[m % 12] / h.sum()
            best, bk = -2, (0, 0)
            for r in range(12):
                for mode, P in ((0, MAJ), (1, MIN)):
                    c = np.corrcoef(h, np.roll(P, r))[0, 1]
                    if c > best: best, bk = c, (r, mode)
            P = np.roll(MAJ if bk[1] == 0 else MIN, bk[0])
            F[i, 9] = (P[m % 12] - P.min()) / (P.max() - P.min())
            F[i, 18] = 1.0 if h[m % 12] < 1e-9 else 0.0
        else:
            F[i, 8] = 0; F[i, 9] = .5; F[i, 18] = 0
        F[i, 10] = len(g)
        ps = sorted(M[g].tolist())
        F[i, 11] = 0.5 if len(ps) == 1 else ps.index(m) / (len(ps) - 1)
        F[i, 12] = min([abs(M[k] - m) for k in others] + [12]) if others else 12
        k_ = keys[gof[i]]
        if k_ is not None:
            reps = [gj for gj in ctx[k_] if abs(gj - gof[i]) > 3]
            F[i, 13] = min(len(reps), 5)
            F[i, 14] = (sum(1 for gj in reps if m in gsets[gj]) / len(reps)) if reps else 0.5
        else:
            F[i, 13] = 0; F[i, 14] = 0.5
        lo4, hi4 = np.searchsorted(T, t - 1), np.searchsorted(T, t + 1)
        F[i, 15] = (hi4 - lo4) / 2.0
        F[i, 16] = np.log((d + .02) / (dm + .02))
        lo5 = np.searchsorted(T, t - 4)
        cl = 0
        for k in range(lo5, i):
            if OFF[k] > t + 0.03 and (M[k] - m) % 12 in (1, 11) and V[k] >= v * 0.8: cl += 1
        F[i, 17] = min(cl, 3)
    return F
