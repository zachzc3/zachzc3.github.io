"""Add politics and religion to people/meta.json: how likely each kind of person is to hold each
religion and party together, plus an adjustment for every place.
usage: views.py CUTDIR VIEWSDIR DATADIR     (run after build.py; see README for VIEWSDIR)"""
import sys, json, re, os
import numpy as np, pandas as pd
CUT, V, OUT = sys.argv[1:4]
REL = ['Protestant', 'Catholic', 'Latter-day Saint', 'Jewish', 'Muslim', 'Hindu', 'Buddhist', 'Other', 'None']
SHAPE = (2, 4, 5, 4, 4)                       # sex, age 18-29/30-49/50-64/65+, race, education, status
AGE = [30, 50, 65]
sm = lambda e: (lambda x: x / x.sum(-1, keepdims=True))(np.exp(e - e.max(-1, keepdims=True)))

def pew(slug):                                # the 2023-24 row of every table on one Pew page
    out = {}
    for h, b in re.findall(r'^### (.+?)\n(.*?)(?=^### |\Z)', open(f'{V}/pew/{slug}.md').read(), re.M | re.S):
        L = [[x.strip() for x in l.strip('|').split('|')] for l in b.split('\n') if l.startswith('|')]
        for r in L[2:]:
            if r[0] == '2023-24':
                out[re.sub(r' among .*', '', h)] = {k: .4 if v[0] == '<' else float(v.strip('%').replace(',', '')) for k, v in zip(L[0][1:], r[1:]) if re.match(r'<?[\d,.]+%?$', v)}
    return out

# --- everyone in the Census, by kind of person and place ---
d = pd.read_pickle(f'{CUT}/people.pkl')
cell = np.ravel_multi_index((d.SEX.values.astype(int) - 1, np.searchsorted(AGE, d.AGEP.values, 'right'), d.race.values.astype(int),
                             np.maximum(d.edu.values.astype(int) - 1, 0), d.status.values.astype(int)), SHAPE)
NC = int(np.prod(SHAPE)); ix = np.array(np.unravel_index(np.arange(NC), SHAPE))
nat = np.bincount(cell, d.w.values, NC); nat /= nat.sum()

# --- starting point: General Social Survey 2018-2024, which shows how traits combine ---
g = pd.read_pickle(f'{V}/gss.pkl').dropna(subset=['age', 'sex', 'degree', 'marital', 'partyid', 'relig', 'race'])
g = g[g.partyid <= 6]
g['p'] = np.select([g.partyid <= 2, g.partyid == 3], [0, 1], 2)
g['r'] = g.relig.map({1: 0, 11: 0, 13: 0, 2: 1, 4: 2}).fillna(3).astype(int)      # Protestant, Catholic, none, all other
race = np.select([g.hispanic > 1, g.racecen1.between(4, 10), g.race == 1, g.race == 2], [2, 3, 0, 1], 4)
status = np.where(g.marital.isin([1, 4]), 3, np.where(g.posslq.eq(2) | g.posslqy.eq(2), 2, np.where(g.marital == 5, 0, 1)))
G = np.array([g.sex.astype(int) - 1, np.searchsorted(AGE, g.age, 'right'), race, np.maximum(g.degree.astype(int) - 1, 0), status])
PAIRS = [(0, 1), (0, 2), (0, 3), (0, 4), (1, 2), (1, 3), (2, 3)]
def design(c, r=None):
    hot = [np.eye(n)[x] for x, n in zip(c, SHAPE)]
    X = [np.ones((c.shape[1], 1))] + hot; pen = [np.full(1, .01)] + [np.full(n, 1.) for n in SHAPE]
    if r is not None:
        R = np.eye(4)[r]; X.append(R); pen.append(np.full(4, 1.))
        for k in (0, 1, 2, 3): Z = (R[:, :, None] * hot[k][:, None]).reshape(len(R), -1); X.append(Z); pen.append(np.full(Z.shape[1], 12.))
    for a, b in PAIRS: Z = (hot[a][:, :, None] * hot[b][:, None]).reshape(c.shape[1], -1); X.append(Z); pen.append(np.full(Z.shape[1], 12.))
    return np.hstack(X), np.concatenate(pen)
def fit(X, pen, y, K, w):                     # ridge-penalized multinomial logit, Newton steps
    B = np.zeros((X.shape[1], K)); Y = np.eye(K)[y]
    for _ in range(25):
        P = sm(X @ B); D = np.zeros_like(B)
        for k in range(K):
            H = (X * (w * P[:, k] * (1 - P[:, k]))[:, None]).T @ X + np.diag(pen)
            D[:, k] = np.linalg.solve(H, X.T @ (w * (Y[:, k] - P[:, k])) - pen * B[:, k])
        B += .7 * D
    print('fit: largest last step', round(float(np.abs(D).max()), 4))
    return B
w = g.wtssps.values
Br = fit(*design(G), g.r.values, 4, w); Bp = fit(*design(G, g.r.values), g.p.values, 3, w)
pr = sm(design(ix)[0] @ Br)
T = np.zeros((NC, 9, 3))
nr = {a: b for a, _, L in json.load(open(f'{V}/social.json'))['rel']['us'] for a, b in L}
SRC = [['Evangelical Protestant', 'Mainline Protestant', 'Historically Black Protestant'], ['Catholic'], ['Latter-day Saint (Mormon)'], ['Jewish'], ['Muslim'], ['Hindu'], ['Buddhist']]
def shares(L):                                # Pew's list for a place -> our nine groups
    x = {a: b for _, _, S in L for a, b in S}; tot = sum(x.values())
    s = [sum(x.get(a, 0) for a in A) for A in SRC]; none = sum(b for k, _, S in L if k == 'No religion' for _, b in S)
    return np.array(s + [tot - sum(s) - none, none]) / tot
usr = json.load(open(f'{V}/social.json'))['rel']; share = shares(usr['us'])
for r in range(9):
    k = {0: 0, 1: 1, 2: 0, 8: 2}.get(r, 3)
    pp = sm(design(ix, np.full(NC, k))[0] @ Bp)
    T[:, r] = (pr[:, k] if k < 3 else share[r])[:, None] * pp if k < 3 else share[r] * pp
T *= nat[:, None, None] / T.sum((1, 2), keepdims=True)
start = T.copy()

# --- pull it to Pew's Religious Landscape Study 2023-24 (36,908 adults) ---
SLUG = [['evangelical-protestant', 'mainline-protestant', 'historically-black-protestant'], ['catholic'], ['latter-day-saint-mormon'], ['jewish'], ['muslim'], ['hindu'], ['buddhist'], None, ['religiously-unaffiliated-religious-nones']]
LV = {'Gender composition': (0, ['Man', 'Woman']), 'Age distribution': (1, ['18-29', '30-49', '50-64', '65+']), 'Racial and ethnic composition': (2, ['White', 'Black', 'Hispanic', 'Asian', 'Other/Multiracial']),
      'Educational distribution': (3, ['High school or less', 'Some college', 'College graduate', 'Postgraduate']), 'Marital status': (4, ['Never married', ('Divorced/Separated', 'Widowed'), 'Living with a partner', 'Married'])}
def comp(t, name):
    x = np.array([sum(t[name].get(a, .2) for a in (l if isinstance(l, tuple) else (l,))) for l in LV[name][1]]); return x / x.sum()
PK = ['Dem/lean Dem', 'No lean', 'Rep/lean Rep']
rp = {}; rc = {}                              # party and make-up of each religion
for r, sl in enumerate(SLUG):
    if not sl: continue
    P = [pew('religious-tradition_' + s) for s in sl]; ww = [nr[a] for a in SRC[r]] if r < 7 else [1]
    if all('Party affiliation' in t for t in P): rp[r] = sum(a * np.array([t['Party affiliation'][k] for k in PK]) / 100 for a, t in zip(ww, P)) / sum(ww); rp[r] /= rp[r].sum()
    for n in LV:
        if all(n in t for t in P): rc[r, n] = sum(a * comp(t, n) for a, t in zip(ww, P)) / sum(ww)
known = sum(share[r] * rp[r] for r in rp); party = known / known.sum()
pc = {(k, n): comp(pew('party-affiliation_' + s), n) for k, s in ((0, 'dem-lean-dem'), (2, 'rep-lean-rep')) for n in LV}
print('national party', dict(zip(PK, party.round(3))))
def scale(cur, want): return np.where(cur > 0, want / np.maximum(cur, 1e-12), 1)
# Pew's mix of ages, education and so on differs a little from the Census. Settle each target table
# first so its rows match Pew's totals and its columns the Census; groups Pew doesn't break out start from the GSS.
def settle(src, tot, tab, n):
    lev = ix[LV[n][0]]; m = np.bincount(lev, nat)
    M = np.array([src[j, n] if (j, n) in src else np.bincount(lev, tab[:, j], len(m)) / tab[:, j].sum() for j in range(len(tot))]) * tot[:, None]
    for _ in range(200): M *= (m / M.sum(0))[None]; M *= (tot / M.sum(1))[:, None]
    return M
tr = {n: settle(rc, share, start.sum(2), n) for n in LV}; tp = {n: settle(pc, party, start.sum(1), n) for n in LV}
J = np.array([share[r] * rp.get(r, party) for r in range(9)])
for _ in range(200): J *= (party / J.sum(0))[None]; J *= (share / J.sum(1))[:, None]
for it in range(200):
    for n, (ax, _) in LV.items():
        lev = ix[ax]; k = len(np.bincount(lev))
        T *= scale(np.array([np.bincount(lev, T[:, j].sum(1), k) for j in range(9)]), tr[n])[:, lev].T[:, :, None]
        T *= scale(np.array([np.bincount(lev, T[:, :, j].sum(1), k) for j in range(3)]), tp[n])[:, lev].T[:, None, :]
    T *= scale(T.sum(0), J)[None]
    T *= nat[:, None, None] / T.sum((1, 2), keepdims=True)
gap = max(max(np.abs(np.bincount(ix[LV[n][0]], T.sum(2)[:, j]) - tr[n][j]).max() for j in range(9)) for n in LV)
print('worst gap: any religion by trait %.4f, religion by party %.4f' % (gap, np.abs(T.sum(0) - J).max()))
print('worst change made to Pew mixes', max(round(float(np.abs(tp[n][k] / party[k] - pc[k, n]).max()), 3) for k, n in pc))
def show(t, m, nm): x = t[m].sum(0); x = x / x.sum(); print(f'{nm:34s}', 'Dem', x[:, 0].sum().round(2), 'Rep', x[:, 2].sum().round(2), 'none', x[8].sum().round(2), 'Cath', x[1].sum().round(2))
s, a, ra, e, st = ix
for nm, m in [('men 18-29', (s == 0) & (a == 0)), ('women 18-29', (s == 1) & (a == 0)), ('single men 18-29', (s == 0) & (a == 0) & (st == 0)), ('single women 18-29', (s == 1) & (a == 0) & (st == 0)), ('white men, no degree', (s == 0) & (ra == 0) & (e < 2)), ('white women, degree', (s == 1) & (ra == 0) & (e >= 2)), ('Black women', (s == 1) & (ra == 1)), ('Black men', (s == 0) & (ra == 1)), ('Hispanic men', (s == 0) & (ra == 2)), ('Asian', ra == 3)]:
    show(start, m, nm + ' (GSS)'); show(T, m, nm + ' (final)')

# --- places ---
meta = json.load(open(f'{OUT}/meta.json')); vote = json.load(open(f'{V}/results.json'))
q = T / nat[:, None, None].clip(1e-15)
slugs = sorted(f[11:-3] for f in os.listdir(f'{V}/pew') if f.startswith('metro-area_'))
mt = dict(zip(slugs, usr['mt'].values())); assert len(slugs) == len(usr['mt']) == 34
first = lambda x: re.split(r'[-,]', x.lower().replace('.', '').replace('st louis', 'stlouis').replace('st-louis', 'stlouis').replace(' ', '-').replace('new-york', 'newyork').replace('los-angeles', 'losangeles').replace('las-vegas', 'lasvegas').replace('san-', 'san').replace('urban-', ''))[0]
pm = {}
for sl in slugs:
    c = [p for p in meta['places'] if p['kind'] == 'metro' and first(p['name']) == first(sl) and p['name'].split(', ')[1][:2].lower() in sl[-6:]]
    assert len(c) == 1, (sl, [x['name'] for x in c]); pm[c[0]['id']] = sl
name_slug = lambda n: 'state_' + n.lower().replace(' ', '-')
def dem(v): return v['D'] / (v['D'] + v['R'])
states = {p['id']: p for p in meta['places'] if p['kind'] == 'state'}
obs = {}                                      # places Pew surveyed: party, sample size, religion
for id, p in states.items():
    f = name_slug(p['name']); f = f if os.path.exists(f'{V}/pew/{f}.md') else 'state_washington-dc'
    t = pew(f)['Party affiliation']; obs[id] = (np.array([t[k] for k in PK]) / 100, t['Unweighted sample size'], shares(usr['st'][id[1:]]), dem(vote['states'][id[1:]]))
for id, sl in pm.items():
    t = pew('metro-area_' + sl)['Party affiliation']; obs[id] = (np.array([t[k] for k in PK]) / 100, t['Unweighted sample size'], shares(mt[sl]), dem(vote['metros'][id[1:]]))
lg = lambda x: np.log(x / (1 - x)); n = np.array([o[1] for o in obs.values()]); y = np.array([lg(o[0][0] / (o[0][0] + o[0][2])) for o in obs.values()]); x = np.array([lg(o[3]) for o in obs.values()])
b1, b0 = np.polyfit(x, y, 1, w=np.sqrt(n)); res = y - b0 - b1 * x
noise = 1.6 * 4 / n; tau2 = max(.002, np.average(res**2 - noise, weights=n))   # 1.6: Pew's design effect
print('Pew party vs 2024 vote: slope %.2f, correlation %.2f, spread beyond sampling %.3f' % (b1, np.corrcoef(x, y)[0, 1], tau2**.5))
def solve(c, rel, pty):                       # adjustments that make this place's people add up to its targets
    o, h = np.zeros(9), np.zeros(3)
    for _ in range(60):
        z = q * np.exp(o)[None, :, None] * np.exp(h)[None, None]; z *= (c / z.sum((1, 2)).clip(1e-15))[:, None, None]
        o += np.log(rel / z.sum((0, 2))); h += np.log(pty / z.sum((0, 1)))
    return o - o[8], h - h[0]
st_code = d.STATE.values; order = sorted(set(st_code)); by_state = {k: np.bincount(cell[st_code == k], d.w.values[st_code == k], NC) for k in order}
metro_cells = pd.read_pickle(f'{CUT}/metro_cells.pkl')
adj = {}; rt = {}
def target(id, c, kind, p):
    prior = (q * c[:, None, None]).sum((0, 2))
    if id in obs: k = obs[id][1]; r = np.maximum((k * obs[id][2] + 30 * prior) / (k + 30), np.minimum(prior, .003))   # Pew prints under 1% as 0
    else: r = sum(v * rt[f's{order[int(i)]:02d}'] for i, v in p['st'].items()); r = r / r.sum()
    v = vote['states' if kind == 'state' else 'metros'].get(id[1:]); pred = b0 + b1 * lg(dem(v)); mid = .08
    if id in obs:
        o = obs[id]; own = lg(o[0][0] / (o[0][0] + o[0][2])); k = tau2 / (tau2 + 1.6 * 4 / o[1]); pred += k * (own - pred); mid = (o[1] * o[0][1] + 300 * party[1]) / (o[1] + 300)
    else: mid = party[1]
    D = 1 / (1 + np.exp(-pred)); return r / r.sum(), np.array([D * (1 - mid), mid, (1 - D) * (1 - mid)])
miss = []
for p in meta['places']:
    if p['kind'] == 'us': continue
    c = by_state[int(p['id'][1:])] if p['kind'] == 'state' else np.bincount(metro_cells[p['id'][1:]][0], metro_cells[p['id'][1:]][1], NC)
    c = c / c.sum()
    if p['kind'] == 'metro' and p['id'][1:] not in vote['metros']: miss.append(p['name']); continue
    r, pt = target(p['id'], c, p['kind'], p); rt[p['id']] = r
    o, h = solve(c, r, pt); adj[p['id']] = [np.round(o, 3).tolist(), np.round(h, 3).tolist()]
print('no vote data:', miss)
for nm in ('Utah', 'New York', 'Wyoming', 'District of Columbia', 'California'): i = next(k for k, p in states.items() if p['name'] == nm); print(nm, dict(zip(REL, rt[i].round(3))))
# q as whole numbers per 100,000 people of each kind; race and other cells with nobody still get a row
t = np.round(np.where(nat[:, None, None] > 0, q, share[:, None] * party[None])[:] * 1e5).astype(int)
meta['views'] = dict(rel=REL, t=t.reshape(-1).tolist(), adj=adj, pew=sorted(obs))
json.dump(meta, open(f'{OUT}/meta.json', 'w'), separators=(',', ':'))
