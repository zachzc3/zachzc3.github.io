"""Build tv-shows/data.json from build/data/*.txt (hand-compiled list).
Needs numpy and scikit-learn (for the map layout)."""
import glob, json, math, os, re, sys
from collections import Counter, defaultdict
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FIELDS = 'title start end net ctry type seasons eps fam genres creators cast imdb votes emmy tags wiki'.split()
CNAME = {'UK': 'England', 'JP': 'Japan', 'KR': 'South Korea', 'ES': 'Spain', 'DE': 'Germany', 'IN': 'India', 'IE': 'Ireland', 'IL': 'Israel', 'MX': 'Mexico', 'AU': 'Australia', 'CA': 'Toronto', 'DK': 'Copenhagen', 'SE': 'Stockholm', 'FR': 'Paris', 'IT': 'Rome'}
FAMS = ['comedy', 'drama', 'crime', 'scifi', 'horror', 'action', 'anim', 'kids', 'reality', 'talk']
NETFIX = {'Fox': 'FOX', 'Fox Kids': 'Fox Kids', 'HBO Max': 'HBO Max', 'Sci Fi': 'Syfy'}
rows, errs, seen = [], [], set()
for path in sorted(glob.glob(os.path.join(HERE, 'data', '*.txt'))):
    for ln, line in enumerate(open(path, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line.strip() or line.startswith('#') or 'placeholder|' in line:
            continue
        p = line.split('|')
        if len(p) != len(FIELDS):
            errs.append(f'{os.path.basename(path)}:{ln} has {len(p)} fields: {line[:60]}'); continue
        d = dict(zip(FIELDS, p))
        try:
            s = {'t': d['title'], 'y': int(d['start']), 'e': int(d['end']) if d['end'] else None,
                 'n': [NETFIX.get(x.strip(), x.strip()) for x in d['net'].split('/')],
                 'c': d['ctry'], 'm': d['type'] == 'M', 'S': int(d['seasons']), 'E': int(d['eps']),
                 'f': d['fam'], 'g': [x for x in d['genres'].split(';') if x],
                 'cr': [x for x in d['creators'].split(';') if x], 'a': [x for x in d['cast'].split(';') if x and x != 'Various'],
                 'i': float(d['imdb']), 'v': int(d['votes']),
                 'w': d['emmy'].split() if d['emmy'] else [],
                 'k': [x for x in d['tags'].split(';') if x]}
        except ValueError as ex:
            errs.append(f'{os.path.basename(path)}:{ln} {ex}: {line[:60]}'); continue
        if d['wiki']:
            s['wk'] = d['wiki']
        if s['f'] not in FAMS: errs.append(f'bad family {s["f"]} in {s["t"]}')
        if s['e'] and s['e'] < s['y']: errs.append(f'end before start: {s["t"]}')
        if not (1 <= s['i'] <= 10): errs.append(f'bad rating {s["t"]}')
        for w in s['w']:
            if not re.fullmatch(r'[DCL](19|20)\d\d', w): errs.append(f'bad emmy {w} {s["t"]}')
        key = s['t'].lower()
        if key in seen: errs.append(f'duplicate {s["t"]}')
        seen.add(key); rows.append(s)
if errs:
    print('\n'.join(errs)); sys.exit(1)
# Emmy check: one winner per category per year
ew = defaultdict(list)
for s in rows:
    for w in s['w']: ew[w].append(s['t'])
dups = {k: v for k, v in ew.items() if len(v) > 1}
if dups: print('emmy clash', dups); sys.exit(1)
print(len(rows), 'shows')
bykey = {r['t']: r for r in rows}
# extra cast
for line in open(os.path.join(HERE, 'cast-extra.txt'), encoding='utf-8'):
    line = line.rstrip('\n')
    if not line or line.startswith('#'): continue
    t, extra = line.split('|', 1)
    if t not in bykey: print('cast-extra: unknown show', t); sys.exit(1)
    for a in [x.strip() for x in extra.split(';') if x.strip()]:
        if a not in bykey[t]['a']: bykey[t]['a'].append(a)
# places and settings
PL = {}
for line in open(os.path.join(HERE, 'places.txt'), encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    n, la, lo = line.rstrip('\n').split('|'); PL[n] = (float(la), float(lo))
DEC = {'1950s': (1950, 1959), '1960s': (1960, 1969), '1970s': (1970, 1979), '1980s': (1980, 1989), '1990s': (1990, 1999), '1920s': (1920, 1929), '1910s': (1910, 1919), '1880s': (1880, 1889), '1860s': (1860, 1869), '1600s': (1600, 1610)}
OV = {}
for line in open(os.path.join(HERE, 'settings.txt'), encoding='utf-8'):
    line = line.rstrip('\n')
    if not line or line.startswith('#'): continue
    t, segs = line.split('|', 1)
    if t not in bykey: print('settings: unknown show', t); sys.exit(1)
    OV[t] = segs
def yrs_of(seg_years, s):
    if seg_years is None: return [s['y'], s['e'] or 2025]
    if '..' in seg_years:
        a, b = seg_years.split('..'); return [int(a), int(b)]
    return [int(seg_years), int(seg_years)]
unm = 0
for s in rows:
    pl, wo = [], []
    if s['t'] in OV:
        for seg in OV[s['t']].split(';'):
            seg = seg.strip()
            if seg == '-' or not seg: continue
            if seg.startswith('~'): wo.append(seg[1:]); continue
            name, _, yy = seg.partition('@')
            if name not in PL: print('unknown place', name, 'in', s['t']); sys.exit(1)
            a, b = yrs_of(yy or None, s)
            pl.append([PL[name][0], PL[name][1], a, b, name])
    else:
        span = None
        for k in s['k']:
            if k in DEC: span = DEC[k]
        a, b = span if span else (s['y'], s['e'] or 2025)
        for k in s['k']:
            if k in PL: pl.append([PL[k][0], PL[k][1], a, b, k])
        if s['c'] != 'US' and not pl and CNAME.get(s['c']) in PL:
            n = CNAME[s['c']]; pl.append([PL[n][0], PL[n][1], a, b, n])
    if pl: s['pl'] = pl
    if wo: s['wo'] = wo
    if not pl and not wo: unm += 1
print('unmapped', unm)

# ---- similarity features
def feats(s):
    out = {}
    out['F:' + s['f']] = 1.5
    for g in s['g']: out['G:' + g.lower()] = 1.0
    for k in s['k']: out['K:' + k.lower()] = 1.0
    for c in s['cr']: out['C:' + c] = 1.2
    for a in s['a']: out['A:' + a] = 0.8
    out['N:' + s['n'][0]] = 0.6
    out['O:' + s['c']] = 0.5
    out['D:' + str(s['y'] // 10)] = 0.5
    if s['m']: out['M'] = 0.4
    return out
F = [feats(s) for s in rows]
df = Counter(k for f in F for k in f)
N = len(rows)
vocab = {k: i for i, k in enumerate(df)}
X = np.zeros((N, len(vocab)))
for r, f in enumerate(F):
    for k, w in f.items():
        X[r, vocab[k]] = w * math.log(1 + N / df[k])
X /= np.linalg.norm(X, axis=1, keepdims=True)
sim = X @ X.T
np.fill_diagonal(sim, 0)
# 8 most similar for each show
for r, s in enumerate(rows):
    idx = np.argsort(-sim[r])[:8]
    s['sim'] = [int(i) for i in idx]
from sklearn.manifold import TSNE
dist = np.clip(1 - (X @ X.T), 0, 2)
np.fill_diagonal(dist, 0)
xy = TSNE(n_components=2, metric='precomputed', init='random', perplexity=25, random_state=7, max_iter=2000).fit_transform(dist)
xy -= xy.min(0); xy /= xy.max(0)
for r, s in enumerate(rows):
    s['x'] = round(float(xy[r, 0]), 4); s['yy'] = round(float(xy[r, 1]), 4)
rows_out = rows
nielsen = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else []
out = {'shows': rows_out, 'no1': [[x['season'], x['show'], x['network'], x['rating']] for x in nielsen]}
dest = os.path.join(HERE, '..', 'data.json')
json.dump(out, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('wrote', dest, os.path.getsize(dest))
