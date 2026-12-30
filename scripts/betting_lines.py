#!/usr/bin/env python3
"""Save a snapshot of ESPN's current lines for upcoming games to betting-guide/history.json.

Runs on a schedule in GitHub Actions. A point is added only when a game's spread or
total changed since the last saved point. Games are dropped 3 days after they start.
"""
import json
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else 'betting-guide/history.json')
API = 'https://site.api.espn.com/apis/site/v2/sports/'
SPORTS = {'football/nfl': (7, ''), 'football/college-football': (7, '&groups=80'),
          'basketball/nba': (3, ''), 'hockey/nhl': (3, ''),
          'basketball/mens-college-basketball': (3, '&groups=50')}


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'betting-guide-lines/1.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def num(v):
    try:
        return float(str(v).lstrip('ou'))
    except (TypeError, ValueError):
        return None


def line(od):
    ps, tot = od.get('pointSpread') or {}, od.get('total') or {}
    hs = num(((ps.get('home') or {}).get('close') or {}).get('line'))
    if hs is None:
        hs = num(od.get('spread'))
    t = num(((tot.get('over') or {}).get('close') or {}).get('line'))
    if t is None:
        t = num(od.get('overUnder'))
    return hs, t


def main():
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    games = old.get('games', {})
    starts = old.get('starts', {})
    now = datetime.now(timezone.utc)
    ts = int(time.time() * 1000)
    for path, (days, qs) in SPORTS.items():
        for i in range(days):
            day = (now + timedelta(days=i)).strftime('%Y%m%d')
            try:
                data = get(f'{API}{path}/scoreboard?dates={day}&limit=300{qs}')
            except Exception as e:
                print(f'{path} {day}: {e}', file=sys.stderr)
                continue
            for ev in data.get('events', []):
                comp = (ev.get('competitions') or [{}])[0]
                if (ev.get('status') or {}).get('type', {}).get('state') != 'pre':
                    continue
                odds = (comp.get('odds') or [None])[0]
                if not odds:
                    continue
                hs, t = line(odds)
                if hs is None and t is None:
                    continue
                pts = games.setdefault(str(ev['id']), [])
                starts[str(ev['id'])] = ev.get('date')
                if not pts or pts[-1][1] != hs or pts[-1][2] != t:
                    pts.append([ts, hs, t])
    cutoff = now - timedelta(days=3)
    for gid in list(games):
        st = starts.get(gid)
        try:
            if st and datetime.fromisoformat(st.replace('Z', '+00:00')) < cutoff:
                games.pop(gid, None)
                starts.pop(gid, None)
        except ValueError:
            pass
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({'updated': now.strftime('%Y-%m-%dT%H:%M:%SZ'), 'games': games, 'starts': starts},
                              separators=(',', ':')))
    print(f'{len(games)} games tracked')


main()
