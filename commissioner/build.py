#!/usr/bin/env python3
"""Build world.js (map, cities) and leagues/*-real.js for The Commissioner.

  python3 build.py <state-migration folder> <NBA sim folder> <NFL sim folder>

The sim folders need teams.json, seasons.json and champions.json.

U.S. populations: State Atlas history.json (Census counts by county, summed to 2020 metro areas).
Canadian populations: Statistics Canada census metropolitan areas, rounded, as defined at each census.
Map outline and NBA/NFL/MLB/NHL teams by city and year: ../city-title-rafters/index.html.
"""
import json, re, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sm, nba, nfl = (Path(a) for a in sys.argv[1:4])
YEARS = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2024]

raf = (HERE.parent / 'city-title-rafters/index.html').read_text(encoding='utf-8')
MAP = json.loads(re.search(r'window\.__MAP__=(\{.*?\});</script>', raf, re.S).group(1))
RD = json.loads(re.search(r'window\.__DATA__=(\{.*?\});</script>', raf, re.S).group(1))
H = json.loads((sm / 'history.json').read_text())
IX = [H['years'].index(y) for y in YEARS]
metro = {m['n']: m['p'] for m in H['metros']}

# key, short code, lon, lat, metro name starts (summed) or county codes
C = '''New York|NYC|-74.0|40.7|New York-
Los Angeles|LA|-118.25|34.05|Los Angeles-
Chicago|CHI|-87.65|41.85|Chicago-
Dallas|DAL|-96.9|32.8|Dallas-
Houston|HOU|-95.4|29.75|Houston-
Washington|WAS|-77.0|38.9|Washington-
Miami|MIA|-80.2|25.8|Miami-
Philadelphia|PHI|-75.15|39.95|Philadelphia-
Atlanta|ATL|-84.4|33.75|Atlanta-
Boston|BOS|-71.05|42.35|Boston-
Phoenix|PHX|-112.07|33.45|Phoenix-
Bay Area|SF|-122.4|37.75|San Francisco-;San Jose-
Detroit|DET|-83.05|42.35|Detroit-
Seattle|SEA|-122.3|47.6|Seattle-
Minneapolis|MIN|-93.25|44.95|Minneapolis-
San Diego|SD|-117.15|32.75|San Diego-
Tampa Bay|TB|-82.45|27.95|Tampa-
Denver|DEN|-105.0|39.75|Denver-
St. Louis|STL|-90.2|38.6|St. Louis
Baltimore|BAL|-76.6|39.3|Baltimore-
Charlotte|CHA|-80.85|35.2|Charlotte-
Orlando|ORL|-81.4|28.5|Orlando-
San Antonio|SA|-98.5|29.4|San Antonio-
Portland|POR|-122.65|45.5|Portland-Vancouver
Sacramento|SAC|-121.5|38.6|Sacramento-
Pittsburgh|PIT|-80.0|40.45|Pittsburgh
Las Vegas|LV|-115.15|36.15|Las Vegas-
Cincinnati|CIN|-84.5|39.1|Cincinnati
Kansas City|KC|-94.6|39.1|Kansas City
Columbus|COL|-83.0|39.95|Columbus
Indianapolis|IND|-86.15|39.75|Indianapolis-
Cleveland|CLE|-81.7|41.5|Cleveland-
Nashville|NSH|-86.8|36.15|Nashville-
Norfolk|NOR|-76.3|36.85|Virginia Beach-
Providence|PRO|-71.4|41.8|Providence-
Milwaukee|MIL|-87.9|43.05|Milwaukee-
Green Bay|GB|-88.0|44.5|55009,55061,55083
Jacksonville|JAX|-81.65|30.35|Jacksonville
Oklahoma City|OKC|-97.5|35.45|Oklahoma City
Raleigh|RAL|-78.65|35.8|Raleigh-;Durham-
Memphis|MEM|-90.05|35.15|Memphis
Richmond|RIC|-77.45|37.55|Richmond
Louisville|LOU|-85.75|38.25|Louisville
New Orleans|NO|-90.1|29.95|New Orleans-
Salt Lake City|SLC|-111.9|40.75|Salt Lake City;Ogden-;Provo-
Hartford|HFD|-72.7|41.75|Hartford-
Buffalo|BUF|-78.85|42.9|Buffalo-
Birmingham|BIR|-86.8|33.5|Birmingham-
Rochester|ROC|-77.6|43.15|Rochester
Tulsa|TUL|-96.0|36.15|Tulsa
Albuquerque|ABQ|-106.65|35.1|Albuquerque
Omaha|OMA|-95.95|41.25|Omaha-
Syracuse|SYR|-76.15|43.05|Syracuse
Austin|AUS|-97.75|30.25|Austin-
El Paso|ELP|-106.45|31.8|El Paso
Fort Wayne|FTW|-85.15|41.1|18003,18183
Tri-Cities|TRI|-90.5|41.5|17161,17073,17131,19163
Sheboygan|SHE|-87.75|43.75|55117
Waterloo|WAT|-92.35|42.5|19013,19017,19075
Anderson|AND|-85.7|40.1|18095'''
CA = {'Toronto': ('TOR', -79.4, 43.7, [1210, 1820, 2630, 3000, 3890, 4680, 5580, 6200, 6800]),
      'Montreal': ('MTL', -73.6, 45.5, [1470, 2110, 2740, 2830, 3130, 3430, 3820, 4290, 4500]),
      'Vancouver': ('VAN', -123.1, 49.25, [560, 790, 1080, 1270, 1600, 1990, 2310, 2640, 3000])}
RAF = {'Dallas': 'Dallas\u2013Fort Worth', 'Minneapolis': 'Minneapolis\u2013St. Paul', 'Tri-Cities': 'Quad Cities'}

# Place cities the rafters map lacks by fitting its projection to the ones it has
pos = next(v for v in MAP.values() if isinstance(v, dict) and 'St. Louis' in v)
rows = [l.split('|') for l in C.split('\n')]
geo = {r[0]: (float(r[2]), float(r[3])) for r in rows} | {k: (v[1], v[2]) for k, v in CA.items()}
import numpy as np
def feat(lon, lat):
    a, b = (lon + 96) / 20, (lat - 38) / 10
    return [1, a, b, a*a, a*b, b*b, a**3, a*a*b, a*b*b, b**3]
known = [k for k in geo if RAF.get(k, k) in pos]
A = np.array([feat(*geo[k]) for k in known]); B = np.array([pos[RAF.get(k, k)][:2] for k in known])
fit = np.linalg.lstsq(A, B, rcond=None)[0]
print('map fit: worst miss', round(float(np.abs(A @ fit - B).max()), 1), 'of 960; placed by fit:', [k for k in geo if k not in known])

cities = {}
for k, code, lon, lat, src in rows:
    if src[0].isdigit():
        p = [sum((H['c'][f][i] or 0) for f in src.split(',')) for i in IX]
    else:
        p = [0] * len(IX)
        for pre in src.split(';'):
            hit = [n for n in metro if n.startswith(pre)]
            assert len(hit) == 1, (k, pre, hit)
            p = [a + (metro[hit[0]][i] or 0) for a, i in zip(p, IX)]
    cities[k] = {'a': code, 'p': [round(x / 1000) for x in p]}
for k, v in CA.items():
    cities[k] = {'a': v[0], 'p': v[3], 'ca': 1}
for k, c in cities.items():
    xy = pos[RAF.get(k, k)][:2] if k in known else (np.array(feat(*geo[k])) @ fit).tolist()
    c['x'], c['y'] = round(xy[0], 1), round(xy[1], 1)

# For each league, how many teams from the other three each city had, as [first year, count] steps
back = {RAF.get(k, k): k for k in cities}
seen = {}
for r in RD['rows']:  # metro, sport, season, team, ...
    k = back.get(RD['metros'][r[0]])
    for lg in ('nba', 'nfl', 'mlb', 'nhl'):
        if k and RD['sports'][r[1]] != lg.upper() and r[2] >= 1949:
            seen.setdefault((k, lg), {}).setdefault(r[2], set()).add((r[1], r[3]))
end = max(max(v) for v in seen.values())
for (k, lg), byyear in sorted(seen.items()):
    steps, last = [], 0
    for y in range(1949, end):
        n = max(len(byyear.get(y, ())), min(len(byyear.get(y - 1, ())), len(byyear.get(y + 1, ()))))  # skip lost seasons
        if n != last:
            steps.append([y, n]); last = n
    cities[k].setdefault('o', {})[lg] = steps

ca = next((v for k, v in MAP.items() if k in ('ca', 'can', 'canada')), [])
world = {'years': YEARS, 'w': MAP['w'], 'h': MAP['h'], 'us': MAP['us'], 'ca': ca, 'cities': cities}
(HERE / 'world.js').write_text('// Built by build.py\nconst WORLD=' + json.dumps(world, separators=(',', ':'), ensure_ascii=False) + ';\nif(typeof module!=="undefined")module.exports=WORLD;\n', encoding='utf-8')

# The real NBA (and ABA): who played where, and each season's average scoring margin
CITY = {'Tri-Cities': 'Tri-Cities', 'Minnesota': 'Minneapolis', 'Capital Bullets': 'Washington', 'Golden State': 'Bay Area', 'San Francisco': 'Bay Area',
        'Oakland': 'Bay Area', 'New Jersey': 'New York', 'Brooklyn': 'New York', 'Fort Wayne': 'Fort Wayne', 'Indiana ': 'Indianapolis',
        'Utah': 'Salt Lake City', 'Texas': 'Dallas', 'Anaheim': 'Los Angeles', 'Kentucky': 'Louisville', 'Carolina': 'Charlotte',
        'Virginia': 'Norfolk', 'The Floridians': 'Miami', 'Spirits': 'St. Louis', 'New Orleans/': 'New Orleans', 'Kansas City': 'Kansas City'}
def city_of(name):
    for k, v in CITY.items():
        if name.startswith(k): return v
    hit = [k for k in cities if name.startswith(k)]
    assert hit, name
    return max(hit, key=len)
T = json.loads((nba / 'teams.json').read_text())
S = json.loads((nba / 'seasons.json').read_text())
CH = json.loads((nba / 'champions.json').read_text())
teams = {}
for t in T:
    if t['last'] < 1950: continue
    eras = []
    for a, b, n in t['names']:
        n = n.replace('New Orleans/Oklahoma City Hornets', 'New Orleans Hornets')
        if eras and eras[-1][2] == n: eras[-1][1] = b
        else: eras.append([a, b, n, city_of(n)])
    lg = {x['s']: x['lg'] for x in S if x['id'] == t['id']}
    teams[t['id']] = {'c1': t['c1'], 'c2': t['c2'], 'eras': eras, 'joined': min([s for s, l in lg.items() if l == 'NBA'], default=None), 'last': t['last'],
                      'm': {x['s']: round((x['pf'] - x['pa']) / x['g'], 1) for x in S if x['id'] == t['id'] and x['s'] >= 1950 and x['g'] >= 40}}
real = {'teams': teams, 'champs': {c['s']: c['w'] for c in CH if c['lg'] == 'NBA'}}
(HERE / 'leagues/nba-real.js').write_text('// Built by build.py from the NBA sim\nconst NBA_REAL=' + json.dumps(real, separators=(',', ':'), ensure_ascii=False) + ';\nif(typeof module!=="undefined")module.exports=NBA_REAL;\n', encoding='utf-8')
print(len(cities), 'cities,', len(teams), 'NBA and ABA franchises')

# The real NFL, AFL and the three teams that came in from the AAFC. Every id here is three letters
ID = {'GB': 'GNB', 'KC': 'KAN', 'NE': 'NWE', 'NO': 'NOR', 'SF': 'SFO', 'TB': 'TAM'}
CITY = {'Oakland': 'Bay Area', 'San Francisco': 'Bay Area', 'New England': 'Boston', 'Tennessee': 'Nashville', 'Arizona': 'Phoenix', 'Carolina': 'Charlotte', 'Minnesota': 'Minneapolis'}
T, S, CH = (json.loads((nfl / f).read_text()) for f in ('teams.json', 'seasons.json', 'champions.json'))
teams = {}
for t in T:
    if t['last'] < 1950: continue
    mine = [x for x in S if x['id'] == t['id']]
    eras = [[a, b, n, city_of(n)] for a, b, n in t['names'] if b >= 1949]
    if t['id'] == 'CLE':  # Cleveland had no team from 1996 to 1998
        eras = [[1946, 1995, 'Cleveland Browns', 'Cleveland'], [1999, t['last'], 'Cleveland Browns', 'Cleveland']]
    joined = min([x['s'] for x in mine if x['lg'] == 'NFL'], default=None)
    if t['id'] in ('CLE', 'SF', 'BCL'): joined = 1949  # the merger with the AAFC was agreed in December 1949
    teams[ID.get(t['id'], t['id'])] = {'c1': t['c1'], 'c2': t['c2'], 'eras': eras, 'joined': joined, 'last': t['last'],
        'm': {x['s']: round((x['pf'] - x['pa']) / x['g'], 1) for x in mine if x['s'] >= 1950 and x['g'] >= 8}}
champs = {c['s']: ID.get(c['w'], c['w']) for lg in ('NFL', 'SB') for c in CH if c['lg'] == lg and c['s'] >= 1949}  # the Super Bowl winner once there is one
(HERE / 'leagues/nfl-real.js').write_text('// Built by build.py from the NFL sim\nconst NFL_REAL=' + json.dumps({'teams': teams, 'champs': champs}, separators=(',', ':'), ensure_ascii=False) + ';\nif(typeof module!=="undefined")module.exports=NFL_REAL;\n', encoding='utf-8')
print(len(teams), 'NFL and AFL franchises')
