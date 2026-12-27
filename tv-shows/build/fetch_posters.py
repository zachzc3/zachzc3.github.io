"""Fetch verified vertical poster URLs from TVMaze (https://api.tvmaze.com)
for all shows in tv-shows/data.json and write tv-shows/posters.json.

Usage:
    python3 build/fetch_posters.py [--cache /path/to/cache.json]
"""
import argparse, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PREFIX = 'https://static.tvmaze.com/uploads/images/medium_portrait/'

COUNTRY_MAP = {
    'UK': 'GB', 'US': 'US', 'CA': 'CA', 'AU': 'AU', 'JP': 'JP', 'KR': 'KR',
    'ES': 'ES', 'DE': 'DE', 'DK': 'DK', 'SE': 'SE', 'FR': 'FR', 'IT': 'IT',
    'MX': 'MX', 'IN': 'IN', 'NZ': 'NZ', 'IE': 'IE', 'IL': 'IL',
}

# Manual overrides for titles whose TVMaze name or year differs slightly
MANUAL_QUERY = {
    'Chappelle\'s Show': ('Chappelle\'s Show', 2003),
    'The X-Files': ('The X-Files', 1993),
    'M*A*S*H': ('M*A*S*H', 1972),
    'Law & Order: SVU': ('Law & Order: Special Victims Unit', 1999),
    'CSI: Crime Scene Investigation': ('CSI: Crime Scene Investigation', 2000),
    'Star Trek: The Original Series': ('Star Trek', 1966),
    'Doctor Who (classic)': ('Doctor Who', 1963),
    'Doctor Who (2005)': ('Doctor Who', 2005),
    'Avatar: The Last Airbender': ('Avatar: The Last Airbender', 2005),
    'Formula 1: Drive to Survive': ('Formula 1: Drive to Survive', 2019),
    'Monster: The Jeffrey Dahmer Story': ('DAHMER', 2022),
    'Dahmer': ('DAHMER', 2022),
    'The Haunting of Hill House': ('The Haunting of Hill House', 2018),
    'American Crime Story': ('American Crime Story', 2016),
    'Love, Death & Robots': ('Love, Death + Robots', 2019),
    'Neon Genesis Evangelion': ('Neon Genesis Evangelion', 1995),
    'Attack on Titan': ('Attack on Titan', 2013),
    'Fullmetal Alchemist: Brotherhood': ('Fullmetal Alchemist: Brotherhood', 2009),
    'Hunter x Hunter': ('Hunter x Hunter', 2011),
    'Demon Slayer': ('Demon Slayer', 2019),
    'Demon Slayer: Kimetsu no Yaiba': ('Demon Slayer', 2019),
    'Spy × Family': ('Spy x Family', 2022),
    'Goblin': ('Guardian: The Lonely and Great God', 2016),
    'The Chosen': ('The Chosen', 2017),
    'Twin Peaks: The Return': ('Twin Peaks', 1990),
    'The People v. O. J. Simpson: American Crime Story': ('American Crime Story', 2016),
    'The Assassination of Gianni Versace: American Crime Story': ('American Crime Story', 2016),
    'Cosmos: A Spacetime Odyssey': ('Cosmos', 1980),
    'The Killing': ('Forbrydelsen', 2007),
    'Gomorrah': ('Gomorra: La Serie', 2014),
    'Call My Agent!': ('Dix pour cent', 2015),
    'X-Men: The Animated Series': ('X-Men', 1992),
    'Scooby-Doo, Where Are You!': ('Scooby-Doo, Where Are You!', 1978),
    'Jujutsu Kaisen': ('Jujutsu Kaisen', 2020),
    'Cowboy Bebop': ('Cowboy Bebop', 1998),
    'Death Note': ('Death Note', 2006),
    'One Piece (anime)': ('One Piece', 1999),
    'Dragon Ball Z': ('Dragon Ball Z', 1989),
    'My Hero Academia': ('My Hero Academia', 2016),
    'The Late Show with Stephen Colbert': ('The Late Show with Stephen Colbert', 2015),
    'Late Night with David Letterman': ('Late Night with David Letterman', 1982),
    'Late Show with David Letterman': ('Late Show with David Letterman', 1993),
    'The Tonight Show Starring Johnny Carson': ('The Tonight Show Starring Johnny Carson', 1962),
    'The Daily Show': ('The Daily Show', 1996),
    'Last Week Tonight with John Oliver': ('Last Week Tonight with John Oliver', 2014),
    'Jeopardy!': ('Jeopardy!', 1984),
    'Wheel of Fortune': ('Wheel of Fortune', 1975),
    'Who Wants to Be a Millionaire': ('Who Wants to Be a Millionaire', 1999),
    '60 Minutes': ('60 Minutes', 1968),
    'Saturday Night Live': ('Saturday Night Live', 1975),
    'The Twilight Zone': ('The Twilight Zone', 1959),
    'The Twilight Zone (1959)': ('The Twilight Zone', 1959),
    'Monty Python\'s Flying Circus': ('Monty Python\'s Flying Circus', 1969),
    'Fawlty Towers': ('Fawlty Towers', 1975),
    'The Office (UK)': ('The Office', 2001),
    'The Office (US)': ('The Office', 2005),
    'Shameless (UK)': ('Shameless', 2004),
    'Shameless (US)': ('Shameless', 2011),
    'House of Cards (UK)': ('House of Cards', 1990),
    'House of Cards (US)': ('House of Cards', 2013),
    'Battlestar Galactica (2004)': ('Battlestar Galactica', 2004),
    'Battlestar Galactica': ('Battlestar Galactica', 2004),
    'Skins': ('Skins', 2007),
    'Ghosts (UK)': ('Ghosts', 2019),
    'Ghosts (US)': ('Ghosts', 2021),
    'Queer as Folk (UK)': ('Queer as Folk', 1999),
    'Queer as Folk (US)': ('Queer as Folk', 2000),
    'Utopia (UK)': ('Utopia', 2013),
    'Wilfred (US)': ('Wilfred', 2011),
    'The Killing (US)': ('The Killing', 2011),
    'The Killing (DK)': ('Forbrydelsen', 2007),
    'The Bridge': ('Bron/Broen', 2011),
    'Money Heist': ('La Casa de Papel', 2017),
    'All of Us Are Dead': ('All of Us Are Dead', 2022),
    'Squid Game': ('Squid Game', 2021),
    'Kingdom': ('Kingdom', 2019),
    'Crash Landing on You': ('Crash Landing on You', 2019),
    'Sacred Games': ('Sacred Games', 2018),
    'Panchayat': ('Panchayat', 2020),
    'Mirzapur': ('Mirzapur', 2018),
    'Scam 1992': ('Scam 1992', 2020),
    'Kota Factory': ('Kota Factory', 2019),
    'Babylon Berlin': ('Babylon Berlin', 2017),
    'Dark': ('Dark', 2017),
    'Lupin': ('Lupin', 2021),
    'Fauda': ('Fauda', 2015),
    'Tehran': ('Tehran', 2020),
    'Borgen': ('Borgen', 2010),
    'Narcos: Mexico': ('Narcos: Mexico', 2018),
    'Club de Cuervos': ('Club de Cuervos', 2015),
    'Derry Girls': ('Derry Girls', 2018),
    'Father Ted': ('Father Ted', 1995),
    'Bluey': ('Bluey', 2018),
    'Mr Inbetween': ('Mr Inbetween', 2018),
    'Flight of the Conchords': ('Flight of the Conchords', 2007),
    'Schitt\'s Creek': ('Schitt\'s Creek', 2015),
    'Letterkenny': ('Letterkenny', 2016),
    'Trailer Park Boys': ('Trailer Park Boys', 2001),
    'Degrassi: The Next Generation': ('Degrassi: The Next Generation', 2001),
    'Orphan Black': ('Orphan Black', 2013),
    'Kim\'s Convenience': ('Kim\'s Convenience', 2016),
    'Corner Gas': ('Corner Gas', 2004),
}


def norm(s):
    s = s.replace('×', ' x ')
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode('ascii')
    s = s.lower().replace('&', ' and ').replace('+', ' and ')
    s = re.sub(r'[^a-z0-9]+', ' ', s).strip()
    return s


def clean_query(title):
    return re.sub(r'\s*\((UK|US|DK|AU|CA|anime|classic|\d{4})\)$', '', title).strip()


def fetch_json(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'PrimeTime-TVShows/1.0 (https://zachzc3.github.io/tv-shows/)'})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = 2.0 * (attempt + 1)
                time.sleep(wait)
                continue
            if e.code == 404:
                return []
            raise
        except Exception:
            if attempt < 4:
                time.sleep(1.5 * (attempt + 1))
                continue
            raise
    return []


def score_candidate(item, show, q_title, target_year):
    sh = item.get('show') or {}
    img = (sh.get('image') or {}).get('medium')
    if not img:
        return -1000
    name = sh.get('name') or ''
    nt, nq = norm(name), norm(q_title)
    prem = sh.get('premiered') or ''
    py = int(prem[:4]) if len(prem) >= 4 and prem[:4].isdigit() else None

    score = 0.0
    if nt == nq:
        score += 100
    elif nt.startswith(nq) or nq.startswith(nt):
        score += 65
    elif nq in nt or nt in nq:
        score += 45
    else:
        # token overlap
        t1, t2 = set(nt.split()), set(nq.split())
        if t1 and t2:
            jacc = len(t1 & t2) / len(t1 | t2)
            score += jacc * 50

    if py is not None:
        diff = abs(py - target_year)
        if diff == 0:
            score += 60
        elif diff == 1:
            score += 42
        elif diff == 2:
            score += 20
        elif diff <= 5:
            score -= 10
        else:
            score -= 60
    else:
        score -= 25

    ctry = ((sh.get('network') or {}).get('country') or (sh.get('webChannel') or {}).get('country') or {}).get('code')
    want_c = COUNTRY_MAP.get(show['c'])
    if ctry and want_c:
        if ctry == want_c:
            score += 18
        elif want_c in ('GB', 'JP', 'KR', 'DE', 'FR', 'ES', 'DK', 'SE', 'IT', 'IN', 'IL', 'MX'):
            score -= 12

    score += min(10.0, (sh.get('weight') or 0) / 10.0)
    return score


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache', default=os.path.join(os.path.expanduser('~'), '.cache', 'prime-time-tvmaze.json'))
    args = ap.parse_args()

    data = json.load(open(os.path.join(ROOT, 'data.json'), encoding='utf-8'))
    shows = data['shows']

    cache = {}
    if os.path.exists(args.cache):
        cache = json.load(open(args.cache, encoding='utf-8'))
    os.makedirs(os.path.dirname(os.path.abspath(args.cache)), exist_ok=True)

    posters = {}
    missed = []
    fuzzy = []
    fetched = 0

    for idx, s in enumerate(shows, 1):
        title = s['t']
        if title in MANUAL_QUERY:
            q_title, target_year = MANUAL_QUERY[title]
        else:
            q_title, target_year = clean_query(title), s['y']

        ckey = q_title.lower()
        if ckey not in cache:
            url = 'https://api.tvmaze.com/search/shows?q=' + urllib.parse.quote(q_title)
            cache[ckey] = fetch_json(url)
            fetched += 1
            if fetched % 15 == 0:
                json.dump(cache, open(args.cache, 'w', encoding='utf-8'))
            time.sleep(0.35)

        cands = cache[ckey]
        best, best_sc = None, -999
        for item in cands:
            sc = score_candidate(item, s, q_title, target_year)
            if sc > best_sc:
                best_sc = sc
                best = item['show']

        if best and best_sc >= 95:
            img = best['image']['medium']
            posters[title] = img[len(PREFIX):] if img.startswith(PREFIX) else img
            if best_sc < 140:
                fuzzy.append((best_sc, title, s['y'], best['name'], (best.get('premiered') or '')[:4]))
        else:
            missed.append((title, s['y'], s['c'], best['name'] if best else None, (best.get('premiered') or '')[:4] if best else None, round(best_sc, 1)))

        if idx % 100 == 0 or idx == len(shows):
            print(f'[{idx}/{len(shows)}] matched={len(posters)} missed={len(missed)} fetched_now={fetched}', flush=True)

    json.dump(cache, open(args.cache, 'w', encoding='utf-8'))

    dest = os.path.join(ROOT, 'posters.json')
    json.dump({'base': PREFIX, 'p': posters}, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'Wrote {dest}: {len(posters)}/{len(shows)} shows ({len(posters)/len(shows)*100:.1f}%), size={os.path.getsize(dest)} bytes')

    if fuzzy:
        print(f'\n--- Lower-confidence matches ({len(fuzzy)}) ---')
        for row in sorted(fuzzy)[:40]:
            print(' ', row)
    if missed:
        print(f'\n--- Missed ({len(missed)}) ---')
        for row in missed:
            print(' ', row)


if __name__ == '__main__':
    main()
