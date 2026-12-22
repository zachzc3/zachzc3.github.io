import sys,json;sys.path.insert(0,'.')
from fetch_nps import api
rows=[l.rstrip('\n').split('|') for l in open(sys.argv[1],encoding='utf8') if l.strip() and l[0]!='#'];rows=[r for r in rows if r[1]!='skip']
res={}
for i in range(0,len(rows),50):res.update(dict(api([r[0] for r in rows[i:i+50]])))
import re,urllib.request
WD={r['w']:r['co'] for f in('mon.json','wm.json') for r in json.load(open(f,encoding='utf8'))}
def wd(p):
    q=(p or {}).get('pageprops',{}).get('wikibase_item')
    if not q:return None
    import time;time.sleep(3)
    e=json.load(urllib.request.urlopen(urllib.request.Request(f'https://www.wikidata.org/w/api.php?action=wbgetclaims&entity={q}&property=P625&format=json',headers={'User-Agent':'static-site data build'}),timeout=30))
    c=e.get('claims',{}).get('P625')
    return [dict(lat=c[0]['mainsnak']['datavalue']['value']['latitude'],lon=c[0]['mainsnak']['datavalue']['value']['longitude'])] if c else None
out=[]
for r in rows:
    p=res.get(r[0]);c=(p or {}).get('coordinates')
    if r[0] in WD:lo,la=map(float,re.findall(r'-?[\d.]+',WD[r[0]])[:2]);c=[dict(lat=la,lon=lo)]
    elif p and not p.get('missing') and not c:c=wd(p)
    if not p or p.get('missing') or not c or 'disambiguation' in p.get('pageprops',{}):print('PROBLEM',r[0],'->',(p or {}).get('title'),p and p.get('description'));continue
    if p['title']!=r[0]:print('redir',r[0],'->',p['title'])
    out.append(dict(q=r[0],t=p['title'],c=r[1],k=r[2],g=r[3],lat=c[0]['lat'],lon=c[0]['lon']))
json.dump(out,open('picks.json','w',encoding='utf8'),ensure_ascii=False);print(len(out))
