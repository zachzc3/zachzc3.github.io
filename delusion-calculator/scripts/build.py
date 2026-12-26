"""Turn the cut-down files into data/: packed files of people, several places to a file, plus meta.json.
usage: build.py RAWDIR CUTDIR DATADIR"""
import sys, json, base64, os, shutil, math
import numpy as np, pandas as pd
RAW, CUT, OUT = sys.argv[1:4]
STEPS = [0,10,20,25,30,35,40,45,50,55,60,65,70,75,80,90,100,110,125,140,150,175,200,225,250,300,350,400,500,750,1000]  # $K
BANDS = [18,25,30,35,40,45,50,55,65,75]
CAP, CAP_US = 30000, 200000
wavg = lambda x, w: float((x * w).sum() / w.sum())
sig = lambda x: 1 / (1 + np.exp(-x))
def dummies(cols):   # [(codes, n)] -> design matrix, first level of each dropped, plus intercept
    X = [np.ones((len(cols[0][0]), 1), 'f4')]
    for c, n in cols:
        Z = np.zeros((len(c), n), 'f4'); Z[np.arange(len(c)), c] = 1; X.append(Z[:, 1:])
    return np.hstack(X)
def split(b, ns):
    out, i = [], 1
    for n in ns: out.append([0.] + [float(v) for v in b[i:i + n - 1]]); i += n - 1
    return float(b[0]), out

d = pd.read_pickle(f'{CUT}/people.pkl')
d['sex'] = d.SEX.astype(int) - 1
d['age'] = np.minimum(d.AGEP, 80)
d['band'] = np.searchsorted(BANDS, d.age, 'right') - 1
d['ib'] = np.searchsorted(np.array(STEPS) * 1000, np.maximum(d.inc, 0), 'right') - 1

# --- body and smoking: CDC state survey, per sex ---
HH = [35, 50, 75, 100, 150, 200]
b = pd.read_pickle(f'{CUT}/brfss.pkl')
b = b[(b._STATE < 57) & (b._EDUCAG <= 4) & (b.MARITAL <= 6)].copy()
b['sex'] = b._SEX.astype(int) - 1
b['band'] = np.searchsorted(BANDS, b._AGE80, 'right') - 1
b['race'] = b._IMPRACE.map({1: 0, 2: 1, 5: 2, 3: 3, 4: 4, 6: 4}).astype(int)
b['edu'] = b._EDUCAG.astype(int) - 1
b['status'] = b.MARITAL.map({1: 3, 4: 3, 2: 1, 3: 1, 5: 0, 6: 2}).astype(int)
b['hh'] = b.INCOME3.fillna(99).map(lambda v: 0 if v <= 5 else int(v) - 5 if v <= 11 else 7).astype(int)
states = sorted(d.STATE.unique()); si = {s: i for i, s in enumerate(states)}
b['st'] = b._STATE.astype(int).map(si)
d['st'] = d.STATE.map(si)
d['hh'] = np.searchsorted(np.array(HH) * 1000, d.hhinc, 'right')
d['e4'] = np.minimum(d.edu, 3)
LEGAL = [2, 4, 6, 8, 9, 10, 11, 17, 23, 24, 25, 26, 27, 29, 30, 32, 34, 35, 36, 39, 41, 44, 50, 51, 53]   # recreational marijuana legal by 2024
NS = [len(BANDS), 5, 4, 4, 8, len(states)]; F = ['band', 'race', 'edu', 'status', 'hh', 'st']

nh = pd.concat([pd.read_pickle(f'{CUT}/nhanes_{k}.pkl') for k in 'LP'])
nh['sex'] = nh.RIAGENDR.astype(int) - 1
nh = nh[(nh.RIDAGEYR >= 18) & (nh.RIDEXPRG != 1)].copy()
nh['race'] = nh.RIDRETH3.map({1: 2, 2: 2, 3: 0, 4: 1, 6: 3, 7: 4}).astype(int)
nh['ha'] = np.searchsorted([40, 60, 75], nh.RIDAGEYR, 'right')
nh['edu'] = nh.DMDEDUC2.map({1: 0, 2: 0, 3: 1, 4: 2, 5: 3}).fillna(1.).astype(int)

# Hard drugs are rare, so men and women share one small model, with an extra step for people who use marijuana.
dr = pd.read_pickle(f'{CUT}/drugs.pkl'); dr = dr[dr.RIDAGEYR >= 18]
DB = np.array([0, 1, 1, 2, 2, 2, 2, 3, 3, 3])                 # ten age bands -> 18-24, 25-34, 35-54, 55+
dc = [(DB[np.searchsorted(BANDS, dr.RIDAGEYR, 'right') - 1], 4), (dr.RIDRETH3.map({1: 2, 2: 2, 3: 0, 4: 1, 6: 3, 7: 4}).values.astype(int), 5),
      (dr.DMDEDUC2.map({1: 0, 2: 0, 3: 1, 4: 2, 5: 3}).fillna(1).values.astype(int), 4), (dr.DMDMARTL.map({1: 3, 4: 3, 2: 1, 3: 1, 5: 0, 6: 2}).fillna(0).values.astype(int), 4),
      (dr.RIAGENDR.values.astype(int) - 1, 2), (dr.weed.values.astype(int), 2)]
X = dummies(dc).astype('f8'); Y = dr.hard.values.astype(float); w = (dr.WTMEC2YR / dr.WTMEC2YR.mean()).values; bh = np.zeros(X.shape[1]); R = np.eye(len(bh)) * 2; R[0, 0] = .01
for _ in range(12): p = sig(X @ bh); bh += np.linalg.solve((X * (w * p * (1 - p))[:, None]).T @ X + R, X.T @ (w * (Y - p)) - R @ bh)
hc, (ha_, hr, he_, hs, hx, hw) = split(bh, [4, 5, 4, 4, 2, 2])
print('hard drugs: n', len(Y), 'users', int(Y.sum()), 'rate', round(wavg(Y, w), 4), 'model', round(wavg(sig(X @ bh), w), 4), ' marijuana', round(wavg(dr.weed, w), 3), 'log-odds step', round(hw[1], 2))
model = {'bands': BANDS, 'sex': []}
for s in (0, 1):
    bs, ds, ns = b[b.sex == s], d[d.sex == s], nh[nh.sex == s]
    M = {}
    for name, ok, y in [('bmi25', bs._BMI5 > 0, bs._BMI5 < 2500), ('bmi30', bs._BMI5 > 0, bs._BMI5 < 3000), ('nosmoke', bs._SMOKER3 <= 4, bs._SMOKER3 >= 3),
                        ('nobinge', bs._RFBING6 <= 2, bs._RFBING6 == 1), ('active', bs._TOTINDA <= 2, bs._TOTINDA == 1),
                        ('weed', (bs.MARIJAN1 <= 30) | (bs.MARIJAN1 == 88), bs.MARIJAN1 <= 30)]:
        q = bs[ok]; Y = y[ok].values.astype('f4'); w = (q._LLCPWT / q._LLCPWT.mean()).values.astype('f4')
        X = dummies([(q[f].values, n) for f, n in zip(F, NS)])
        beta = np.zeros(X.shape[1])
        for _ in range(6):
            p = sig(X @ beta); W = w * p * (1 - p)
            H = (X * W[:, None].astype('f4')).T @ X + np.eye(len(beta)) * 1.0
            beta += np.linalg.solve(H, X.T @ (w * (Y - p)) - beta)
        c, (ab, ra, ed, stt, hh, st) = split(beta, NS)
        if name == 'weed':   # half the states didn't ask: give them the average of asked states with the same law
            pop = np.bincount(ds.st, ds.w, len(states)); asked = np.bincount(q.st, minlength=len(states)) >= 500; st = np.array(st)
            legal = np.isin(states, LEGAL)
            print('  asked in', asked.sum(), 'states')
            for L in (True, False): k = asked & (legal == L); a = (st[k] * pop[k]).sum() / pop[k].sum(); print('  legal' if L else '  not legal', round(a, 2)); st[~asked & (legal == L)] = a
            model['weedStates'] = np.flatnonzero(asked).tolist()
        # Household income is not a filter, so carry its average effect by personal income and status.
        he = np.array(hh)[ds.hh]
        g = pd.DataFrame({'s': ds.status, 'i': np.minimum(ds.ib, 26), 'x': he * ds.w, 'w': ds.w}).groupby(['s', 'i']).sum()
        inc = (g.x / g.w).unstack().reindex(columns=range(27)).ffill(axis=1).values
        eta = c + np.array(ab)[ds.band] + np.array(ra)[ds.race] + np.array(ed)[ds.e4] + np.array(stt)[ds.status] + inc[ds.status, np.minimum(ds.ib, 26)] + np.array(st)[ds.st]
        raw = wavg(sig(eta), ds.w); shift = 0.
        if name[:3] == 'bmi':   # people under-report weight; match the CDC's measured rate
            m = ns[ns.BMXBMI > 0]; target = wavg(m.BMXBMI < int(name[3:]), m.w)
            lo, hi = -3, 3
            for _ in range(40):
                shift = (lo + hi) / 2
                if wavg(sig(eta + shift), ds.w) < target: lo = shift
                else: hi = shift
        print(s, name, 'survey', round(wavg(Y, w), 3), 'on census', round(raw, 3), 'final', round(wavg(sig(eta + shift), ds.w), 3))
        rd = lambda v: np.round(v, 3).tolist()
        M[name] = dict(c=round(c + shift, 3), age=rd(ab), race=rd(ra), edu=rd(ed + ed[-1:]), inc=rd(inc + np.array(stt)[:, None]), st=rd(st))
    M['hard'] = dict(c=round(hc + hx[s], 3), age=np.round([ha_[i] for i in DB[:9]] + [ha_[3] - 2], 3).tolist(), race=np.round(hr, 3).tolist(), edu=np.round(he_ + he_[-1:], 3).tolist(), inc=np.round(np.repeat(np.array(hs)[:, None], 27, 1), 3).tolist(), weed=round(hw[1], 3))
    h = ns[ns.BMXHT > 0]; X = dummies([(h.race.values, 5), (h.ha.values, 4), (h.edu.values, 4)]); w = h.w.values
    beta = np.linalg.solve((X * w[:, None]).T @ X, X.T @ (w * h.BMXHT.values / 2.54))
    r = h.BMXHT.values / 2.54 - X @ beta; sd = math.sqrt(wavg(r**2, w)); c, (ra, ha, ed) = split(beta, [5, 4, 4])
    M['ht'] = dict(c=round(c, 3), race=np.round(ra, 3).tolist(), age=np.round(ha, 3).tolist(), edu=np.round(ed + ed[-1:], 3).tolist(), sd=round(sd, 3))
    from math import erf
    for t in (66, 70, 72, 74):
        pr = np.array([.5 * (1 - erf((t - m) / sd / 2**.5)) for m in X @ beta])
        print('  height >=', t, 'measured', round(wavg(h.BMXHT.values / 2.54 >= t, w), 4), 'model', round(wavg(pr, w), 4))
    model['sex'].append(M)

# --- metros from PUMAs (areas of 100K+ people) ---
t = pd.read_csv(f'{RAW}/tp.txt', encoding='utf-8-sig'); t = t[t.STATEFP <= 56]
c = pd.read_csv(f'{RAW}/cen.txt', encoding='utf-8-sig').drop(columns=['LATITUDE', 'LONGITUDE'])
t = t.merge(c, on=['STATEFP', 'COUNTYFP', 'TRACTCE'], how='left'); assert t.POPULATION.isna().mean() < .01
l = pd.read_excel(f'{RAW}/list1.xlsx', skiprows=2, dtype=str).dropna(subset=['FIPS State Code'])
l = l[l['Metropolitan/Micropolitan Statistical Area'].str.startswith('Metro')]
name = dict(zip(l['CBSA Code'], l['CBSA Title']))
cb = {(int(a), int(b)): k for a, b, k in zip(l['FIPS State Code'], l['FIPS County Code'], l['CBSA Code'])}
by = {v: k for k, v in name.items()}
ct = lambda s: next(k for v, k in by.items() if v.startswith(s) and v.endswith('CT'))
for cty, m in {1: 'Bridgeport', 3: 'Hartford', 7: 'Hartford', 13: 'Hartford', 9: 'New Haven', 11: 'Norwich'}.items(): cb[(9, cty)] = ct(m)  # CT: old counties
t['cbsa'] = [cb.get(k, '') for k in zip(t.STATEFP, t.COUNTYFP)]
g = t.groupby(['STATEFP', 'PUMA5CE', 'cbsa']).POPULATION.sum().reset_index()
true = g.groupby('cbsa').POPULATION.sum()
top = g.sort_values('POPULATION').groupby(['STATEFP', 'PUMA5CE']).tail(1)
tot = g.groupby(['STATEFP', 'PUMA5CE']).POPULATION.sum()
top = top.assign(tot=[tot[k] for k in zip(top.STATEFP, top.PUMA5CE)])
q = top.groupby('cbsa').agg(inside=('POPULATION', 'sum'), tot=('tot', 'sum'))
q['miss'] = 1 - q.inside / true; q['extra'] = 1 - q.inside / q.tot; q['pop'] = true
q = q[(q.index != '') & (q['pop'] >= 250000)]
good = q[(q.miss <= .25) & (q.extra <= .2)]
print('metros', len(good), 'dropped:', [(name[k], round(r.miss, 2), round(r.extra, 2)) for k, r in q.drop(good.index).iterrows()])
pc = {(a, p): k for a, p, k in zip(top.STATEFP, top.PUMA5CE, top.cbsa)}
u = d[['STATE', 'PUMA']].drop_duplicates(); u['cbsa'] = [pc[k] for k in zip(u.STATE, u.PUMA)]
d = d.merge(u, on=['STATE', 'PUMA'])
vc = np.ravel_multi_index((d.sex.values, np.searchsorted([30, 50, 65], d.AGEP.values, 'right'), d.race.values.astype(int), d.e4.values.clip(1) - 1, d.status.values.astype(int)), (2, 4, 5, 4, 4))
pd.to_pickle({k: (vc[i], d.w.values[i]) for k, i in d.groupby('cbsa').indices.items() if k in good.index}, f'{CUT}/metro_cells.pkl')   # for views.py

# --- pack: a second byte per group holds major (4 bits), veteran and homeowner. In the main number,
# the low 25 bits describe the person, high 7 bits the log of how many people they stand for ---
d['key'] = sum(v.values.astype('i8') << at for v, at in [(d.age - 18, 0), (d.status, 6), (d.edu, 8), (d.race, 11), (d.kids, 14), (d.parents, 15), (d.occ, 16), (d.ib, 20), (d.major, 25), (d.vet, 29), (d.own, 30)])
rng = np.random.default_rng(2)
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
packed = {}
def pack(x, id, cap):
    pops = []
    for s in (0, 1):
        y = x[x.sex.values == s]; k, inv = np.unique(y.key.values, return_inverse=True); w = np.bincount(inv, y.w.values)
        full = w.sum()
        if len(k) > cap:     # keep every big group, sample small ones in proportion to size
            # Order by relationship, income, age and education first, so the evenly spaced picks below cover those evenly.
            o = np.lexsort((k, k >> 11 & 7, k >> 8 & 7, k & 63, k >> 20 & 31, k >> 6 & 3)); k, w = k[o], w[o]
            lo, hi = 0, w.max() * 10
            for _ in range(60):
                T = (lo + hi) / 2
                if np.minimum(1, w / T).sum() > cap: lo = T
                else: hi = T
            z = np.cumsum(np.minimum(1, w / T)) + rng.random()
            keep = np.floor(z) > np.floor(np.r_[z[0] - min(1, w[0] / T), z[:-1]])
            k, w = k[keep], np.maximum(w[keep], T)
        w *= full / w.sum()
        lo = np.clip(np.floor(np.log(w / .3) / .1), 0, 126); a, b = .3 * np.exp(lo * .1), .3 * np.exp((lo + 1) * .1)
        code = (lo + (rng.random(len(w)) < (w - a) / (b - a))).astype('u4')     # round up or down at random so totals stay unbiased
        a = ((k & 0x1ffffff).astype('u4') | code << 25).astype('<u4'); x8 = (k >> 25).astype('u1')
        packed[id, s] = [base64.b64encode(a.tobytes()).decode(), base64.b64encode(x8.tobytes()).decode()]
        pops.append(round(full))
    return pops
places = []
def add(id, nm, kind, x, cap):
    share = x.groupby('st').w.sum(); share /= share.sum()
    places.append(dict(id=id, name=nm, kind=kind, pop=pack(x, id, cap), n=len(x), st={int(k): round(float(v), 3) for k, v in share.items()} if kind != 'us' else {}))
NAMES = dict(zip([1,2,4,5,6,8,9,10,11,12,13,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,44,45,46,47,48,49,50,51,53,54,55,56], 'Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming'.split(',')))
cols = ['key', 'sex', 'w', 'st']
add('us', 'United States', 'us', d[cols], CAP_US)
for s, x in d.groupby('STATE'): add(f's{s:02d}', NAMES[s], 'state', x[cols], CAP)
for k, x in d[d.cbsa.isin(good.index)].groupby('cbsa'): add(f'm{k}', name[k], 'metro', x[cols], CAP)
# Bundle neighbours in the list into files of about 600 KB; a place's `f` names its bundle.
f = -1; size = 1e9; kind = ''
bundles = {}
for p in places:
    b = max(len(packed[p['id'], s][0]) * 5 // 4 for s in (0, 1))
    if size + b > 6e5 or p['kind'] != kind: f += 1; size = 0; kind = p['kind']
    size += b; p['f'] = f
    for s in (0, 1): bundles.setdefault((f, s), {})[p['id']] = packed[p['id'], s]
for (f, s), v in bundles.items(): json.dump(v, open(f'{OUT}/{"mw"[s]}{f}.json', 'w'), indent=0)
# The US file has no state, so give it the average state effect.
for s, M in enumerate(model['sex']):
    sh = d[d.sex == s].groupby('st').w.sum()
    for n in ('bmi25', 'bmi30', 'nosmoke', 'nobinge', 'active', 'weed'): M[n]['us'] = round(wavg(np.array(M[n]['st']), sh.values), 3)
json.dump(dict(steps=STEPS, model=model, places=places), open(f'{OUT}/meta.json', 'w'), separators=(',', ':'))
# Exact answers from every record, for test.cjs to hold the page's arithmetic to.
chk = []
for id, m in [('us', d.w > 0), ('s06', d.STATE == 6), ('m35620', d.cbsa == '35620'), ('m12420', d.cbsa == '12420')]:
    for s, f in [(0, (d.age.between(28, 40)) & (d.status < 2) & (d.inc >= 1e5)), (1, d.age.between(25, 35) & (d.status == 0) & (d.edu >= 3) & ~d.kids), (0, d.age.between(30, 45) & (d.status < 3) & (d.race == 0) & (d.inc >= 2e5)), (1, d.age.between(25, 40) & (d.status < 2) & d.occ.isin([8, 9])),
                 (0, d.age.between(30, 50) & (d.status < 2) & d.own & d.vet), (1, d.age.between(25, 40) & (d.status < 2) & d.major.isin([1, 5]) & ~d.vet)]:
        x = d[m & (d.sex == s)]; chk.append([id, s, float(x.w[f[x.index]].sum() / x.w.sum())])
json.dump(chk, open(f'{CUT}/exact.json', 'w'))
