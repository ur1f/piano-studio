"""Fit the wrong-press model on train_rows.pkl, split by piece; report precision/recall at thresholds, false alarms per
minute on clean takes, and export the trees as JSON for the app (FIXE.model)."""
import pickle, json, sys, numpy as np, random
from sklearn.ensemble import GradientBoostingClassifier
sys.path.insert(0, '/home/claude/tools/pfix')
from feats import NAMES
rows = pickle.load(open('/home/claude/pfix/train_rows.pkl', 'rb'))
ids = sorted({r['id'] for r in rows}); random.Random(3).shuffle(ids)
test_ids = set(ids[:len(ids) // 4])
tr = [r for r in rows if r['id'] not in test_ids]; te = [r for r in rows if r['id'] in test_ids]
X = np.concatenate([r['F'] for r in tr]); y = np.concatenate([r['y'] for r in tr])
print('train notes', len(y), 'bad', int(y.sum()), 'test takes', len(te))
clf = GradientBoostingClassifier(n_estimators=220, max_depth=4, learning_rate=.1, subsample=.8, random_state=0)
clf.fit(X, y)
imp = sorted(zip(clf.feature_importances_, NAMES), reverse=True); print('importance', [(n, round(v, 3)) for v, n in imp[:10]])
Xt = np.concatenate([r['F'] for r in te]); yt = np.concatenate([r['y'] for r in te]); kt = sum([r['kind'] for r in te], [])
p = clf.predict_proba(Xt)[:, 1]
mins = sum(r['dur'] for r in te) / 60; clean_mins = sum(r['dur'] for r in te if r['y'].sum() == 0) / 60
cleanmask = np.concatenate([np.full(len(r['y']), r['y'].sum() == 0) for r in te])
for th in (.3, .5, .7, .8, .9):
    pred = p >= th; tp = (pred & (yt == 1)).sum(); fp = (pred & (yt == 0)).sum(); fn = ((~pred) & (yt == 1)).sum()
    byk = {k: round(float(np.mean([pp >= th for pp, kk in zip(p, kt) if kk == k])), 2) for k in ('slip', 'smudge', 'ghost', 'sub', 'double', 'stray')}
    print(f'th {th}: precision {tp / max(1, tp + fp):.3f} recall {tp / max(1, tp + fn):.3f}  false alarms/min (clean takes) {(pred & cleanmask).sum() / max(clean_mins, 1e-9):.2f}  by kind {byk}')
# export
trees = []
for est in clf.estimators_[:, 0]:
    t = est.tree_
    trees.append([[int(t.feature[i]), round(float(t.threshold[i]), 5), int(t.children_left[i]), int(t.children_right[i]), round(float(t.value[i][0][0]), 5)] for i in range(t.node_count)])
init = float(clf._raw_predict_init(X[:1])[0][0])
json.dump(dict(names=NAMES, init=init, lr=clf.learning_rate, trees=trees), open('/home/claude/pfix/model.json', 'w'), separators=(',', ':'))
pickle.dump(clf, open('/home/claude/pfix/model.pkl', 'wb'))
print('exported', len(trees), 'trees')
