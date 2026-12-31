"""Refresh the guide's daily forecasts. Run with a writable data directory."""
import csv, gzip, json, math, random, statistics, sys, time, urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from pathlib import Path

root = Path(sys.argv[1])
root.mkdir(exist_ok=True, parents=True)
now = datetime.now(timezone.utc)
today = now.date()
paths = dict(NFL='football/nfl', CFB='football/college-football', NBA='basketball/nba',
             NHL='hockey/nhl', CBB='basketball/mens-college-basketball')
def get(url):
    with urllib.request.urlopen(url, timeout=20) as response:
        raw = response.read()
    return (gzip.decompress(raw) if raw.startswith(b'\x1f\x8b') else raw).decode('utf-8-sig')

def read(name):
    file = root/name
    return json.loads(file.read_text()) if file.exists() else {}

def write(name, data):
    (root/name).write_text(json.dumps(data, separators=(',', ':'), allow_nan=False))

def day(job):
    sport, date = job
    query = {'CFB':'&groups=80','CBB':'&groups=50'}.get(sport,'')
    url = f'https://site.api.espn.com/apis/site/v2/sports/{paths[sport]}/scoreboard?dates={date:%Y%m%d}&limit=300{query}'
    for attempt in range(2):
        try:
            rows = {}
            for e in json.loads(get(url))['events']:
                c = e['competitions'][0]
                teams = {t['homeAway']:t for t in c['competitors']}
                if e.get('season',{}).get('type')==1: continue
                if len(teams)!=2 or e['status']['type']['state'] == 'in': continue
                final = e['status']['type']['completed']
                def team(side):
                    t = teams[side]
                    a = t['team']
                    stats = {x['name']:x.get('displayValue') for x in t.get('statistics',[])}
                    return [a['id'],a.get('abbreviation'),a.get('displayName'),int(t['score']) if final else None,
                            [stats.get(k) for k in ('fieldGoalsMade','fieldGoalsAttempted','threePointFieldGoalsMade')],a.get('location')]
                rows[e['id']] = [sport,e['date'],team('away'),team('home'),bool(c.get('neutralSite'))]
            return rows
        except Exception as exc:
            if attempt: print(job,exc,flush=True)
            time.sleep(0.5)
    return {}

def collect():
    data = read('scores.json')
    jobs = []
    for s in paths:
        for i in range(-6, 5 if data else (133 if s in ('NFL','CFB') else 75)):
            d = today-timedelta(days=i)
            if i>4 and s=='NFL' and d.weekday() not in (0,3,5,6): continue
            jobs.append((s,d))
    with ThreadPoolExecutor(5) as pool:
        for batch in pool.map(day,jobs): data.update(batch)
    data = {k:v for k,v in data.items() if v[1][:10]>=str(today-timedelta(days=145))}
    write('scores.json',data)
    return data

if __name__=='__main__' and '--offline' not in sys.argv:
    collect()

def sources():
    urls = {
        'NFL':'https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv',
        'NHL':'https://api-web.nhle.com/v1/standings/now',
        'CBB':f'https://barttorvik.com/{today.year+(today.month>=8)}_team_results.json'}
    extras = defaultdict(dict)
    for sport,url in urls.items():
        try:
            if sport=='NHL':
                import subprocess
                raw=subprocess.check_output(['curl','-fsSL','--max-time','20',url],text=True)
            else:
                raw = get(url)
            if sport=='NFL':
                for x in csv.DictReader(raw.splitlines()):
                    if x['espn'] and x['spread_line'] and x['total_line']:
                        extras[sport][x['espn']] = [float(x['spread_line']),float(x['total_line'])]
            elif sport=='NHL':
                for x in json.loads(raw)['standings']:
                    extras[sport][x['teamAbbrev']['default']] = round(x['pointPctg']*100,1)
            else:
                for x in json.loads(raw):
                    extras[sport][x[1]] = [round(x[4],1),round(x[6],1)]
        except Exception as exc:
            print(sport,exc)
    return extras

mean = statistics.mean

def train(sport,events,extra):
    scale,base = dict(NFL=(14,22),CFB=(18,28),NBA=(14,114),CBB=(13,73),NHL=(2.2,3))[sport]
    history = defaultdict(list)
    elo = defaultdict(lambda:1500.)
    weights = [.28,.26,.26,.1,.12]
    misses, tests, forecasts = [],[],{}
    def metrics(team):
        rows = history[team]
        def avg(i,prior,subset):
            return (sum(r[i] for r in subset)+4*prior)/(4+len(subset))
        return [elo[team],avg(0,base,rows),avg(1,base,rows),avg(2,0,rows[-5:])]
    def profile(team):
        k,abbr,name = team[:3]
        m = metrics(k)
        out = dict(name=name,abbr=abbr,n=len(history[k]),values=[round(v,1) for v in m])
        peers = [metrics(i) for i in history if len(history[i])>=4]
        out['rank'] = [1+sum((p[j]-v)*(-1 if j==2 else 1)>0 for p in peers) for j,v in enumerate(m)]
        out['peers']=len(peers)
        shots = [r[3] for r in history[k] if all(r[3])]
        if shots:
            made,att,three = [sum(map(float,col)) for col in zip(*shots)]
            if att: out['efg']=round(100*(made+.5*three)/att,1)
        if sport=='NHL': out['points']=extra.get({'LA':'LAK','SJ':'SJS','TB':'TBL','NJ':'NJD'}.get(abbr,abbr))
        if sport=='CBB':
            if len(team)>5: out['rating']=extra.get(team[5])
        return out

    # Freeze every forecast for a UTC day before learning any of its results.
    snapshots = {}
    for key,(_,date,a,h,neutral) in sorted(events,key=lambda item:item[1][1]):
        if date[:10] not in snapshots:
            snapshots = {date[:10]:(weights[:],len(misses),statistics.stdev(misses) if len(misses)>30 else scale,
                                    {k:metrics(k) for k in history})}
        frozen,count,sd,ratings = snapshots[date[:10]]
        i,j = a[0],h[0]
        final = a[3] is not None
        if not final and date<=now.strftime('%Y-%m-%dT%H:%MZ'): continue
        away,home = [metrics(i),metrics(j)] if not final else [ratings.get(k,[1500,base,base,0]) for k in (i,j)]
        x = [(home[0]-away[0])/175,(home[1]-away[1])/scale,
             (away[2]-home[2])/scale,(home[3]-away[3])/scale,int(not neutral)]
        parts = [w*v*scale for w,v in zip(frozen if final else weights,x)]
        margin = sum(parts)
        total = sum(home[1:3]+away[1:3])/2
        ready = min(len(history[i]),len(history[j]))>=4
        sigma = max(.6*scale,sd)
        p = statistics.NormalDist().cdf(margin/sigma)
        if not final:
            if not ready: continue
            rng = random.Random(key)
            sims = sorted(rng.gauss(margin,sigma) for _ in range(10000))
            forecasts[key] = dict(sport=sport,date=date,away=profile(a),home=profile(h),
                margin=round(margin,2),total=round(total,2),p=round(p,4),
                interval=[round(sims[n],1) for n in (1000,8999)],parts=[round(v,2) for v in parts])
            continue
        diff = h[3]-a[3]
        if ready:
            misses.append(diff-margin)
            if diff:
                tests.append([round(p,4),int(diff>0),round(abs(margin-diff),2),round(abs(total-h[3]-a[3]),2),
                              abs(extra[key][0]-diff) if sport=='NFL' and key in extra else None])
            error = max(-2,min(2,(diff-margin)/scale))
            weights = [w+.025*error*v/(1+sum(z*z for z in x)) for w,v in zip(weights,x)]
        change = 24*((1 if diff>0 else 0 if diff<0 else .5)-1/(1+10**((away[0]-home[0])/400)))
        elo[j]+=change
        elo[i]-=change
        history[i].append((a[3],h[3],-diff,a[4]))
        history[j].append((h[3],a[3],diff,h[4]))
    return forecasts,report(tests)

def report(rows):
    if not rows: return {'n':0}
    def avg(fn,group=rows): return round(mean(map(fn,group)),4) if group else None
    market=[r for r in rows if r[4]!=None]
    bins=[]
    for lo in (0,.2,.4,.6,.8):
        sample=[r for r in rows if lo<=r[0]<lo+.2 or (lo==.8 and r[0]==1)]
        if sample: bins.append([len(sample),avg(lambda r:r[0],sample),avg(lambda r:r[1],sample)])
    return dict(n=len(rows),accuracy=avg(lambda r:(r[0]>=.5)==r[1]),brier=avg(lambda r:(r[0]-r[1])**2),
                margin=avg(lambda r:r[2]),total=avg(lambda r:r[3]),bins=bins,
                market=[len(market),avg(lambda r:r[2],market),avg(lambda r:r[4],market)])

def main():
    data = read('scores.json')
    output = {'games':{},'reports':{},'published':{}}
    extras = sources()
    for s in paths:
        events=[(k,v) for k,v in data.items() if v[0]==s]
        games,reporting=train(s,events,extras[s])
        output['games'].update(games)
        output['reports'][s]=reporting
        print(s,len(games),reporting['n'],len(extras[s]))
    archive = read('forecasts.json')
    timestamp = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    output['updated']=timestamp
    for key,g in output['games'].items():
        if key not in archive and g['date'][:16]>timestamp[:16]:
            archive[key]={k:g[k] for k in ('sport','date','p','margin','total')}
            archive[key].update(stamped=timestamp,teams=g['away']['abbr']+' @ '+g['home']['abbr'])
    for key,f in archive.items():
        if key in data:
            _,date,a,h,_ = data[key]
            if a[3]!=None and f['stamped'][:16]<date[:16]:
                f['score']=[a[3],h[3]]
    for s in paths:
        rows=[]
        for f in archive.values():
            if f['sport']!=s or 'score' not in f: continue
            a,h=f['score']
            if a!=h: rows.append([f['p'],int(h>a),abs(h-a-f['margin']),abs(h+a-f['total']),None])
        output['published'][s]=report(rows)
    write('forecasts.json',archive)
    write('models.json',output)

if __name__=='__main__': main()
