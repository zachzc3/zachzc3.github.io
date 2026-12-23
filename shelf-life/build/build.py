#!/usr/bin/env python3
"""Build site/data.json from build/data/*.txt. Usage: python3 build/build.py"""
import json, re, os, sys, collections, unicodedata
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'site', 'data.json')
GENRES = ["Literary","Classic","Fantasy","Science fiction","Mystery & thriller","Horror","Romance","Young adult","Children's","Historical","Nonfiction","Poetry & drama"]
W = dict(M=25,T=25,G=25,L=20,P=20,K=20,N=20,H=15,E=15,Y=15,C=15)
ALIAS = {}  # author spelling fixes, filled below
def key(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii','ignore').decode().lower()
    s = re.sub(r'^(the|a|an) ', '', s)
    return re.sub(r'[^a-z0-9]', '', s)
def num(x):
    x = x.strip()
    try: return float(x) if x else None
    except ValueError: return None
def akey(n):
    return key(n.replace('.', '').replace(' ', ''))

books, seen = [], {}
for fn in sorted(os.listdir(D)):
    if not re.match(r'\d\d-.*\.txt$', fn): continue
    for ln, line in enumerate(open(os.path.join(D, fn), encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line.strip(): continue
        f = [x.strip() for x in line.split(' | ')]
        if len(f) != 12: print('skip', fn, ln, len(f), file=sys.stderr); continue
        title, author, year, genre, sold, gr, grk, lists, hs, setting, film, wiki = f
        if genre not in GENRES: print('genre?', fn, ln, genre, file=sys.stderr); continue
        k = key(title) + '|' + akey(author)
        if k in seen: continue
        seen[k] = 1
        places = []
        for p in [x.strip() for x in setting.split(' ; ') if x.strip()]:
            parts = p.split('@')
            if parts[0] == 'World' and len(parts) > 1:
                places.append({'w': parts[1]}); continue
            if len(parts) < 2: continue
            m = re.match(r'\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)', parts[1])
            if not m: continue
            y0 = y1 = None
            if len(parts) > 2 and parts[2].strip():
                ym = re.match(r'\s*(-?\d+)(?:\s*[-–]\s*(-?\d+))?', parts[2])
                if ym:
                    y0 = int(ym.group(1)); y1 = int(ym.group(2)) if ym.group(2) else y0
                    if ym.group(2) and y1 < y0 and y0 < 0: pass
            places.append({'n': parts[0].strip(), 'la': round(float(m.group(1)), 2), 'lo': round(float(m.group(2)), 2), 'y0': y0, 'y1': y1})
        films = []
        for p in [x.strip() for x in film.split(' ; ') if x.strip()]:
            parts = p.split('@')
            if len(parts) >= 3 and num(parts[1]) and num(parts[2]):
                films.append({'t': parts[0].strip(), 'y': int(num(parts[1])), 'r': num(parts[2])})
        lists = re.sub(r'[^MTGLPKNHEYC]', '', lists)
        b = {'t': title, 'a': author, 'y': int(num(year)), 'g': GENRES.index(genre)}
        if num(sold) is not None: b['s'] = num(sold)
        if num(gr) is not None: b['r'] = round(num(gr), 2)
        if num(grk) is not None: b['n'] = int(num(grk))
        if lists: b['l'] = ''.join(sorted(set(lists), key='MTGLPKNHEYC'.index)); b['c'] = min(100, sum(W[c] for c in b['l']))
        if hs in ('1', '2'): b['h'] = int(hs)
        if places: b['p'] = places
        if films: b['f'] = films
        if wiki: b['w'] = wiki
        books.append(b)

# widely reported sales from Wikipedia's List of best-selling books override compiled figures
SW = {}
for line in open(os.path.join(D, 'sales-wiki.txt'), encoding='utf-8'):
    f = [x.strip() for x in line.split(' | ')]
    if len(f) == 3: SW[key(f[0]) + '|' + akey(f[1])] = float(f[2])
for b in books:
    v = SW.get(key(b['t']) + '|' + akey(b['a']))
    if v is not None: b['s'] = v; b['sw'] = 1
# Letterboxd averages (out of 5) read from each film's Letterboxd page: build/lb/films-N.txt + lb-N.txt, same line order
LB = {}
LBD = os.path.join(os.path.dirname(D), 'lb')
if os.path.isdir(LBD):
    for fn in sorted(os.listdir(LBD)):
        m = re.match(r'films-(\d+)\.txt$', fn)
        if not m or not os.path.exists(os.path.join(LBD, 'lb-%s.txt' % m.group(1))): continue
        fl = [l.rstrip('\n').split(' | ') for l in open(os.path.join(LBD, fn), encoding='utf-8') if l.strip()]
        ll = [l.rstrip('\n').split(' | ') for l in open(os.path.join(LBD, 'lb-%s.txt' % m.group(1)), encoding='utf-8') if l.strip()]
        for f, l in zip(fl, ll):
            if len(l) >= 3 and num(l[2]) is not None and l[0].strip() == f[0].strip():
                LB[(f[0].strip(), int(f[2]), f[3].strip())] = round(num(l[2]), 2)
    rt, ro = os.path.join(LBD, 'retry.txt'), os.path.join(LBD, 'retry-out.txt')
    if os.path.exists(rt) and os.path.exists(ro):
        for f, l in zip([l.split(' | ') for l in open(rt, encoding='utf-8') if l.strip()], [l.rstrip('\n').split(' | ') for l in open(ro, encoding='utf-8') if l.strip()]):
            if len(l) >= 3 and num(l[2]) is not None and l[0].strip() == f[0].strip():
                LB[(f[0].strip(), int(f[1]), f[2].strip())] = round(num(l[2]), 2)
for b in books:
    for k, f in enumerate(b.get('f', [])):
        v = LB.get((b['t'], k, f['t']))
        if v is not None: f['lb'] = v
# authors
authors = {}
for line in open(os.path.join(D, 'authors.txt'), encoding='utf-8'):
    f = [x.strip() for x in line.rstrip('\n').split(' | ')]
    if len(f) < 7: continue
    name, born, died, country, sold, wiki, note = f[:7]
    a = {'n': name}
    if num(born) is not None: a['b'] = int(num(born))
    if num(died) is not None: a['d'] = int(num(died))
    if country: a['co'] = country
    if num(sold) is not None: a['s'] = num(sold)
    if wiki: a['w'] = wiki
    if note: a['x'] = note
    authors[akey(name)] = a
# best-sellers
bs = []
for line in open(os.path.join(D, 'bestsellers.txt'), encoding='utf-8'):
    f = [x.strip() for x in line.rstrip('\n').split(' | ')]
    if len(f) < 4 or not num(f[0]): continue
    bs.append([int(num(f[0])), int(num(f[1])), f[2], f[3]])
# unify author spellings: map book/bestseller authors to authors.txt names when keys match
def canon(n):
    k = akey(n)
    return authors[k]['n'] if k in authors else n
for b in books: b['a'] = canon(b['a'])
for r in bs: r[3] = canon(r[3])
used = {b['a'] for b in books} | {r[3] for r in bs}
missing = sorted({b['a'] for b in books} - {a['n'] for a in authors.values()})
for n in missing: authors[akey(n)] = {'n': n}
# link best-sellers to books
bk = {key(b['t']) + '|' + akey(b['a']): i for i, b in enumerate(books)}
bt = collections.defaultdict(list)
for i, b in enumerate(books): bt[key(b['t'])].append(i)
for r in bs:
    i = bk.get(key(r[2]) + '|' + akey(r[3]))
    if i is None and len(bt.get(key(r[2]), [])) == 1 and books[bt[key(r[2])][0]]['a'] == r[3]: i = bt[key(r[2])][0]
    r.append(i if i is not None else -1)
books.sort(key=lambda b: (b['y'], b['t']))
idx = {id(b): i for i, b in enumerate(books)}
# re-link after sort
bk = {key(b['t']) + '|' + akey(b['a']): i for i, b in enumerate(books)}
for r in bs: r[4] = bk.get(key(r[2]) + '|' + akey(r[3]), -1)
al = sorted(authors.values(), key=lambda a: a['n'])
out = {'genres': GENRES, 'books': books, 'authors': [a for a in al if a['n'] in used or a.get('s')], 'best': bs}
json.dump(out, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(books), 'books', len(out['authors']), 'authors', len(bs), 'best-seller rows', sum(1 for r in bs if r[4] >= 0), 'linked', file=sys.stderr)
print('authors not in authors.txt:', len(missing), file=sys.stderr)
