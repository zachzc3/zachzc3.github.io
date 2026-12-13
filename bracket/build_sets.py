"""Builds sets.js (ready-made team sets) from the sports sites' own data.

Run from anywhere:  python build_sets.py
Reads the sibling project folders in ../../ and checks every local logo exists.
"""
import json, os, re, sys, collections

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))  # Websites/
J = lambda *p: json.load(open(os.path.join(ROOT, *p), encoding='utf8'))
ESPN = 'https://a.espncdn.com/i/teamlogos/%s/500/%s.png'

teams = {}   # id -> [name, color, img, short]
groups = []  # [group label, [[set name, [ids]], ...]]
missing = []


def local(site, rel):
    if not os.path.exists(os.path.join(ROOT, site, rel)):
        missing.append(site + '/' + rel)
        return None
    return '../%s/%s' % (site, rel)


def add(id_, name, color, img, short=None):
    teams[id_] = [name, color or '#777777', img or '', short or '']
    return id_


# ---------- NFL / NBA / CFB: keep the data the page already had ----------
old = open(os.path.join(HERE, 'legacy_sets.json'), encoding='utf8').read()
OLD = json.loads(old)
nfl = [add('nfl:' + k, n, c, local('nfl-cross-era-sim', 'logos/%s.png' % k), n.split(' ')[-1]) for k, n, c in OLD['nfl']]
NBA_ESPN = {'GSW': 'gs', 'NOP': 'no', 'NYK': 'ny', 'SAS': 'sa', 'UTA': 'utah', 'WAS': 'wsh'}
nba = [add('nba:' + k, n, c, ESPN % ('nba', NBA_ESPN.get(k, k.lower())), n.split(' ')[-1]) for k, n, c in OLD['nba']]

# ---------- MLB (from mlb-cross-era-sim) ----------
MLB_ESPN = {'OAK': 'ath', 'KCR': 'kc', 'ANA': 'laa', 'FLA': 'mia', 'SDP': 'sd', 'SFG': 'sf', 'TBD': 'tb', 'WSN': 'wsh', 'CHW': 'chw'}
MLB_NAME = {'ANA': 'Los Angeles Angels'}
MLB_AL = {'OAK', 'BAL', 'BOS', 'CHW', 'CLE', 'DET', 'HOU', 'KCR', 'ANA', 'MIN', 'NYY', 'SEA', 'TBD', 'TEX', 'TOR'}
mlb, al, nl = [], [], []
for t in J('mlb-cross-era-sim', 'teams.json'):
    if not t.get('active'):
        continue
    n = MLB_NAME.get(t['id'], t['nm'])
    i = add('mlb:' + t['id'], n, t.get('c1'), ESPN % ('mlb', MLB_ESPN.get(t['id'], t['id'].lower())), 'Athletics' if n == 'Athletics' else n.split(' ')[-1] if not n.endswith('Sox') and not n.endswith('Jays') else ' '.join(n.split(' ')[-2:]))
    mlb.append(i)
    (al if t['id'] in MLB_AL else nl).append(i)

# ---------- NHL (ESPN logos) ----------
NHL = [('ana', 'Anaheim Ducks', '#f47a38'), ('bos', 'Boston Bruins', '#ffb81c'), ('buf', 'Buffalo Sabres', '#003087'), ('cgy', 'Calgary Flames', '#c8102e'),
       ('car', 'Carolina Hurricanes', '#cc0000'), ('chi', 'Chicago Blackhawks', '#cf0a2c'), ('col', 'Colorado Avalanche', '#6f263d'), ('cbj', 'Columbus Blue Jackets', '#002654'),
       ('dal', 'Dallas Stars', '#006847'), ('det', 'Detroit Red Wings', '#ce1126'), ('edm', 'Edmonton Oilers', '#fc4c02'), ('fla', 'Florida Panthers', '#c8102e'),
       ('la', 'Los Angeles Kings', '#111111'), ('min', 'Minnesota Wild', '#154734'), ('mtl', 'Montreal Canadiens', '#af1e2d'), ('nsh', 'Nashville Predators', '#ffb81c'),
       ('nj', 'New Jersey Devils', '#ce1126'), ('nyi', 'New York Islanders', '#00539b'), ('nyr', 'New York Rangers', '#0038a8'), ('ott', 'Ottawa Senators', '#c52032'),
       ('phi', 'Philadelphia Flyers', '#f74902'), ('pit', 'Pittsburgh Penguins', '#fcb514'), ('sj', 'San Jose Sharks', '#006d75'), ('sea', 'Seattle Kraken', '#001628'),
       ('stl', 'St. Louis Blues', '#002f87'), ('tb', 'Tampa Bay Lightning', '#002868'), ('tor', 'Toronto Maple Leafs', '#00205b'), ('utah', 'Utah Mammoth', '#6cace4'),
       ('van', 'Vancouver Canucks', '#00205b'), ('vgk', 'Vegas Golden Knights', '#b4975a'), ('wsh', 'Washington Capitals', '#c8102e'), ('wpg', 'Winnipeg Jets', '#041e42')]
nhl = [add('nhl:' + k.upper(), n, c, ESPN % ('nhl', k), ' '.join(n.split(' ')[-2:]) if n.split(' ')[-2] in ('Red', 'Blue', 'Maple', 'Golden') else n.split(' ')[-1]) for k, n, c in NHL]

groups.append(['US pro leagues', [['NFL teams (32)', nfl], ['NBA teams (30)', nba], ['MLB teams (30)', mlb], ['MLB: American League (15)', al], ['MLB: National League (15)', nl], ['NHL teams (32)', nhl]]])

# ---------- Soccer clubs (from soccer-cross-era-sim) ----------
CL = J('soccer-cross-era-sim', 'clubs.json')
T = CL['teams']
yr = max(r[1] for r in CL['seasons'])
cur = collections.defaultdict(list)
for r in CL['seasons']:
    if r[1] == yr:
        cur[T[r[0]]['lg']].append((r[2], r[0]))
LG = [('eng', 'Premier League'), ('esp', 'La Liga'), ('ita', 'Serie A'), ('ger', 'Bundesliga'), ('fra', 'Ligue 1')]
SHORT = {'Manchester City': 'Man City', 'Manchester United': 'Man United', 'Brighton & Hove Albion': 'Brighton', 'Wolverhampton Wanderers': 'Wolves',
         'Tottenham Hotspur': 'Spurs', 'Nottingham Forest': "Nott'm Forest", 'West Ham United': 'West Ham', 'Newcastle United': 'Newcastle',
         'Borussia Mönchengladbach': "M'gladbach", 'Bayer Leverkusen': 'Leverkusen', 'Borussia Dortmund': 'Dortmund'}
soc_sets, allc = [], []
for k, nm in LG:
    ids = []
    for _, i in sorted(cur[k]):
        t = T[i]
        ids.append(add('soc:' + t['id'], t['nm'], t.get('c1'), local('soccer-cross-era-sim', 'logos/%s.png' % t['id']), SHORT.get(t['nm'])))
    soc_sets.append(['%s (%d)' % (nm, len(ids)), ids])
    allc += ids
soc_sets.append(['Big 5 leagues: every club (%d)' % len(allc), allc])
groups.append(['Soccer clubs (current season, by table)', soc_sets])

# ---------- National teams (from national-soccer-cross-era-sim) ----------
NA = J('national-soccer-cross-era-sim', 'nations.json')['names']
TO = J('national-soccer-cross-era-sim', 'tournaments.json')['comps']
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace('ç', 'c').replace('é', 'e').replace('ã', 'a').replace('í', 'i')).strip('-')
NATC = {'Argentina': '#6cace4', 'Brazil': '#009c3b', 'France': '#002395', 'England': '#cf081f', 'Germany': '#000000', 'Spain': '#c60b1e', 'Portugal': '#006600',
        'Netherlands': '#ff6600', 'Belgium': '#e30613', 'Italy': '#0066b3', 'Croatia': '#e2001a', 'Uruguay': '#55b5e5', 'Colombia': '#fcd116', 'Mexico': '#006847',
        'United States': '#0a3161', 'Canada': '#d80621', 'Japan': '#000080', 'South Korea': '#c60c30', 'Morocco': '#c1272d', 'Senegal': '#00853f', 'Switzerland': '#d52b1e',
        'Denmark': '#c60c30', 'Austria': '#ed2939', 'Turkey': '#e30a17', 'Norway': '#ba0c2f', 'Sweden': '#006aa7', 'Scotland': '#005eb8', 'Wales': '#c8102e',
        'Australia': '#ffcd00', 'Ecuador': '#ffdd00', 'Paraguay': '#d52b1e', 'Chile': '#d52b1e', 'Peru': '#d91023', 'Iran': '#239f40', 'Saudi Arabia': '#006c35',
        'Qatar': '#8a1538', 'Egypt': '#ce1126', 'Algeria': '#006233', 'Tunisia': '#e70013', 'Ghana': '#006b3f', 'Ivory Coast': '#f77f00', 'Nigeria': '#008751',
        'Cameroon': '#007a5e', 'South Africa': '#007749', 'Cape Verde': '#003893', 'DR Congo': '#007fff', 'Czech Republic': '#11457e', 'Poland': '#dc143c',
        'Serbia': '#c6363c', 'Hungary': '#436f4d', 'Ukraine': '#0057b7', 'Romania': '#002b7f', 'Slovakia': '#0b4ea2', 'Slovenia': '#005da4', 'Albania': '#e41e20',
        'Georgia': '#da291c', 'Bosnia and Herzegovina': '#002395', 'Panama': '#da121a', 'Haiti': '#00209f', 'Curaçao': '#002b7f', 'Jordan': '#007a3d', 'Iraq': '#007a3d',
        'Uzbekistan': '#1eb53a', 'New Zealand': '#000000', 'Venezuela': '#7b1e2a', 'Bolivia': '#007934', 'Costa Rica': '#002b7f', 'Jamaica': '#009b3a',
        'Honduras': '#0073cf', 'Mali': '#14b53a', 'Burkina Faso': '#009e49', 'Zambia': '#198a00', 'Angola': '#cc092f', 'Equatorial Guinea': '#3e9a00',
        'Guinea': '#ce1126', 'Mauritania': '#00a95c', 'Gabon': '#009e60', 'Mozambique': '#007168', 'Tanzania': '#1eb53a', 'Sudan': '#d21034',
        'Comoros': '#3a75c4', 'Benin': '#008751', 'Botswana': '#75aadb', 'Uganda': '#fcdc04', 'Zimbabwe': '#319208', 'Kenya': '#006600', 'Libya': '#239e46'}
nat_ids = {}


def nat(i):
    n = NA[i]
    if n not in nat_ids:
        s = slug(n)
        nat_ids[n] = add('nat:' + s, n, NATC.get(n, '#5a6070'), local('national-soccer-cross-era-sim', 'flags/%s.png' % s))
    return nat_ids[n]


def field(k, y=None):
    c = next(c for c in TO if c['k'] == k)
    e = c['eds'][-1] if y is None else next(e for e in c['eds'] if e['y'] == y)
    s = set()
    for g in e['games']:
        s.add(g[1]); s.add(g[2])
    return e, sorted((nat(i) for i in s), key=lambda x: teams[x][0])


nat_sets = []
for k, lab in [('wc', 'World Cup'), ('eu', 'Euros'), ('ca', 'Copa América'), ('af', 'Africa Cup of Nations'), ('as', 'Asian Cup'), ('gc', 'Gold Cup')]:
    e, ids = field(k)
    nat_sets.append(['%s %s (%d)' % (lab, e['lab'], len(ids)), ids])
groups.append(['National teams (tournament fields)', nat_sets])

# ---------- College football (kept) ----------
cfb = []
for k, n, c, cf, l in OLD['cfb']:
    i = add('cfb:' + k, n, c, local('cfb-cross-era-sim', 'logos/%s.png' % k) if l else None)
    teams[i].append(cf)
    cfb.append(i)
P4 = ['SEC', 'Big Ten', 'ACC', 'Big 12']
cfb_sets = [['College football: top 25 by power rating', cfb[:25]],
            ['College football: Power 4 + Notre Dame', [i for i in cfb if teams[i][4] in P4 or i == 'cfb:87']]]
cfb_sets += [['College football: ' + c, [i for i in cfb if teams[i][4] == c]] for c in P4]
cfb_sets.append(['College football: all FBS', cfb])
groups.append(['College football', cfb_sets])

# ---------- College basketball (from cbb-cross-era-sim) ----------
cbb = [t for t in J('cbb-cross-era-sim', 'teams.json') if t.get('active')]
by = collections.defaultdict(list)
for t in sorted(cbb, key=lambda t: t['nm']):
    i = add('cbb:' + t['id'], t['nm'], t.get('c1'), local('cbb-cross-era-sim', t['logo']) if t.get('logo') else None)
    by[t['cf']].append(i)
cbb_sets = [['College basketball: power conferences', [i for c in ['ACC', 'Big East', 'Big Ten', 'Big 12', 'SEC'] for i in by[c]]]]
cbb_sets += [['College basketball: %s (%d)' % (c, len(by[c])), by[c]] for c in ['ACC', 'Big East', 'Big Ten', 'Big 12', 'SEC']]
cbb_sets.append(['College basketball: all Division I (%d)' % sum(map(len, by.values())), [i for c in sorted(by) for i in by[c]]])
groups.append(['College basketball', cbb_sets])

for t in teams.values():
    del t[4:]
out = 'window.BB_DATA=' + json.dumps({'teams': teams, 'groups': groups}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(HERE, 'sets.js'), 'w', encoding='utf8').write(out)
print('teams', len(teams), 'sets', sum(len(g[1]) for g in groups), 'bytes', len(out.encode()))
for g, ss in groups:
    for n, ids in ss:
        print('  ', g, '|', n, len(ids))
if missing:
    print('MISSING LOGOS', len(missing), missing[:20])
