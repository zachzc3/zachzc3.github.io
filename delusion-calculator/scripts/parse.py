"""Cut the raw Census and CDC files down to the columns the calculator uses.
usage: parse.py RAWDIR OUTDIR   (see README for the downloads)"""
import sys, zipfile, os, struct
import numpy as np, pandas as pd
from multiprocessing import Pool
RAW, OUT = sys.argv[1:3]
CPI = {2022: 292.655, 2023: 304.702, 2024: 313.689}   # CPI-U annual averages
INC = ['WAGP', 'SEMP', 'INTP']                         # the big top-coded parts of income

def pums(a):
    y, part = a
    cols = ['SERIALNO','PUMA','STATE','ADJINC','PWGTP','AGEP','MAR','RELSHIPP','SCHL','SEX','ESR','HISP','PINCP','RAC1P','SFR','SFN','OCCP','FOD1P','MIL'] + INC
    dt = {c: 'float32' for c in cols}; dt.update(SERIALNO=str, PINCP='float64', PUMA='int32', STATE='int16', PWGTP='int32', AGEP='int16', ADJINC='float64', WAGP='float64', SEMP='float64', INTP='float64')
    with zipfile.ZipFile(f'{RAW}/pus{y}.zip') as z, z.open(f'psam_pus{part}.csv') as f:
        d = pd.read_csv(f, usecols=lambda c: c in cols or c == 'ST', dtype={**dt, 'ST': 'int16'}).rename(columns={'ST': 'STATE'})   # ST before 2023
    with zipfile.ZipFile(f'{RAW}/hus{y}.zip') as z, z.open(f'psam_hus{part}.csv') as f:
        t = pd.read_csv(f, usecols=['SERIALNO', 'TEN'], dtype={'SERIALNO': str, 'TEN': 'float32'})
    owned = d.SERIALNO.isin(set(t.SERIALNO[t.TEN <= 2])).values
    h = pd.factorize(d.SERIALNO)[0]; n = h.max() + 1
    rel, age = d.RELSHIPP.values, d.AGEP.values
    flag = lambda m: np.bincount(h, m, n)[h] > 0
    kid = np.isin(rel, [25, 26, 27]) & (age < 18)
    kids_hh, partner_hh = flag(kid), flag(np.isin(rel, [22, 24]))
    head = rel == 20
    couple = np.isin(rel, [21, 22, 23, 24])
    # parents inside a subfamily (e.g. a daughter with her own child at her parents' home)
    sfkey = h.astype('int64') * 10 + np.nan_to_num(d.SFN.values).astype(int)
    k = pd.factorize(sfkey)[0]
    sfkid = (np.bincount(k, (d.SFR.values == 4) & (age < 18)) > 0)[k] & np.isin(d.SFR.values, [2, 3, 5])
    d['kids'] = ((head | couple) & kids_hh) | sfkid
    d['own'] = owned & (head | couple)                   # lives in a home they or their partner own
    d['vet'] = d.MIL.values == 2                         # served on active duty in the past
    f = d.FOD1P.fillna(0).values // 100                  # field of a bachelor's degree, 0 for no degree
    d['major'] = np.select([f == 0, f == 62, np.isin(f, [14, 24, 25]), np.isin(f, [20, 21]), np.isin(f, [11, 13, 36, 37, 50, 51]), f == 61, f == 23,
        np.isin(f, [52, 54]) & (d.FOD1P.values != 5401) , np.isin(f, [15, 55, 64]) | (d.FOD1P.values == 5401), np.isin(f, [26, 33, 34, 35, 48, 49]), f == 19, f == 60], range(12), 12)
    d['parents'] = np.isin(rel, [25, 26, 27])
    mar = d.MAR.values
    partnered = np.isin(rel, [22, 24]) | (head & partner_hh)
    d['status'] = np.select([np.isin(mar, [1, 4]), partnered, mar == 5], [3, 2, 0], 1)
    d['hhinc'] = np.bincount(h, d.PINCP.fillna(0) * d.ADJINC / 1e6, n)[h]
    d = d[(d.AGEP >= 18) & (d.RELSHIPP != 37)].copy()     # 37: prisons, nursing homes
    s = d.SCHL.values
    d['edu'] = np.select([s < 16, s < 18, s < 21, s < 22], [0, 1, 2, 3], 4)
    r = d.RAC1P.values
    d['race'] = np.select([d.HISP.values > 1, r == 1, r == 2, r == 6], [2, 0, 1, 3], 4)
    d['emp'] = np.isin(d.ESR.values, [1, 2, 4, 5])
    # Current job in 15 groups; 0 is no job. Ranges are Census 2018 occupation codes.
    o = d.OCCP.fillna(0).values
    occ = np.select([o <= 750, o <= 960, o <= 1240, o <= 1980, (o >= 2100) & (o <= 2180), o <= 2555, o <= 2920, np.isin(o, [3010, 3090, 3100]),
                     o <= 3655, o <= 3960, o <= 4655, o <= 4965, o <= 5940, o <= 7640, o <= 9760], range(1, 16), 10)   # 9800+: military
    d['occ'] = np.where(d.emp, occ, 0)
    d['year'] = y
    return d[['year','STATE','PUMA','ADJINC','PWGTP','AGEP','SEX','status','kids','parents','edu','race','occ','own','vet','major','hhinc','PINCP'] + INC]

def xpt(path, want):
    rd = pd.read_sas(path, format='xport', iterator=True, encoding=None)
    f = {x['name'].decode() if isinstance(x['name'], bytes) else x['name']: x for x in rd.fields}
    n, L, start = rd.nobs, rd.record_length, rd.record_start; rd.close()
    m = np.memmap(path, 'u1', 'r', start, (n, L)); o = {}
    for w in want:
        if w not in f: print('missing', w, path); continue
        p, l = f[w]['npos'], f[w]['field_length']
        b = np.zeros((n, 8), 'u1'); b[:, :l] = m[:, p:p + l]
        v = b.reshape(-1).view('>u8').astype('u8')
        frac = (v & 0x00ffffffffffffff).astype('f8') / 2**56
        x = np.where(v >> 63, -1, 1) * frac * 16.0 ** (((v >> 56) & 127).astype(int) - 64)
        x[(b[:, 1:] == 0).all(1) & (b[:, 0] != 0)] = np.nan
        o[w] = x
    return pd.DataFrame(o)

def brfss(y):
    with zipfile.ZipFile(f'{RAW}/brfss{y}.zip') as z:
        n = z.namelist()[0]; p = f'{OUT}/brfss{y}.xpt'
        with z.open(n) as s, open(p, 'wb') as t:
            while b := s.read(1 << 24): t.write(b)
    d = xpt(p, ['_STATE','_LLCPWT','_AGE80','_IMPRACE','_EDUCAG','INCOME3','MARITAL','_BMI5','HTM4','SEXVAR','_SEX','_SMOKER3','_RFBING6','_TOTINDA','MARIJAN1']); os.remove(p)
    d['year'] = y
    return d

def job(a):   # finished pieces are kept, so a re-run picks up where it stopped
    p = f'{OUT}/part_{a[0]}_{a[1]}.pkl'
    if not os.path.exists(p): (brfss(a[1]) if a[0] == 'b' else pums(a[1])).to_pickle(p)
    return a, pd.read_pickle(p)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    jobs = [('p', (y, p)) for y in CPI for p in 'ab'] + [('b', 2024), ('b', 2025)]
    with Pool(4) as pool: res = pool.map(job, jobs, 1)
    d = pd.concat([r for a, r in res if a[0] == 'p'], ignore_index=True)
    # The Census replaces each state's highest earnings with their mean. Spread them back
    # out on the Pareto tail that has that mean, so $500K+ thresholds aren't all-or-nothing.
    rng = np.random.default_rng(1)
    for c in INC:
        v = d[c].fillna(0).values.copy(); new = v.copy()
        for _, ix in d.groupby(['year', 'STATE']).indices.items():
            u = np.unique(v[ix])[-2:]
            t, m = u; top = ix[v[ix] == m]
            if t <= 0 or m < 1.05 * t or len(top) < 5: continue
            alpha = m / (m - t)
            q = (rng.permutation(len(top)) + .5) / len(top)
            new[top] = t * q ** (-1 / alpha)
        d['PINCP'] += new - v
        print(c, 'spread', (new != v).sum())
    d['inc'] = d.PINCP.fillna(0) * d.ADJINC / 1e6 * CPI[2024] / d.year.map(CPI)
    d['w'] = d.PWGTP / len(CPI)
    d.drop(columns=INC + ['ADJINC', 'PWGTP', 'PINCP']).to_pickle(f'{OUT}/people.pkl')
    pd.concat([r for a, r in res if a[0] == 'b']).to_pickle(f'{OUT}/brfss.pkl')
    for k, b, m, w in [('L', 'BMX_L', 'DEMO_L', 'WTMEC2YR'), ('P', 'P_BMX', 'P_DEMO', 'WTMECPRP')]:
        x = pd.read_sas(f'{RAW}/{b}.xpt').merge(pd.read_sas(f'{RAW}/{m}.xpt'), on='SEQN')
        x['w'] = x[w] / x[w].sum()
        x[['w','BMXHT','BMXBMI','RIAGENDR','RIDAGEYR','RIDRETH3','DMDEDUC2','RIDEXPRG']].to_pickle(f'{OUT}/nhanes_{k}.pkl')
    # Marijuana in the past month, and cocaine, heroin or meth in the past year (NHANES 2015-2018, ages 18-69)
    out = []
    for c in 'IJ':
        x = pd.read_sas(f'{RAW}/DUQ_{c}.xpt').merge(pd.read_sas(f'{RAW}/DEMO_{c}.xpt'), on='SEQN')
        ago = lambda k: x[k + 'Q'].where(x[k + 'Q'] < 700) * x[k + 'U'].map({1: 1, 2: 7, 3: 30.4, 4: 365})
        x = x[x.DUQ240.isin([1, 2])].assign(weed=ago('DUQ220') <= 30.4, hard=(ago('DUQ270') <= 365) | (ago('DUQ310') <= 365) | (ago('DUQ350') <= 365))
        out.append(x[['weed','hard','RIAGENDR','RIDAGEYR','RIDRETH3','DMDEDUC2','DMDMARTL','WTMEC2YR']])
    pd.concat(out).to_pickle(f'{OUT}/drugs.pkl')
