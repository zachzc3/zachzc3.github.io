"""Looks up map locations for fun.txt and saves funco.json. Run in the scratch folder, with this folder's fun.txt as the argument."""
import json,sys,time
from fetch_nps import api
T=sorted({q for q in (l.split('|')[3].lstrip('~') for l in open(sys.argv[1],encoding='utf8') if l.strip() and l[0]!='#') if q[0] not in '*@'});r={}
for i in range(0,len(T),50):r.update(dict(api(T[i:i+50])));time.sleep(3)
json.dump({t:[p['title'],p['coordinates'][0]['lat'],p['coordinates'][0]['lon']] for t,p in r.items() if p and p.get('coordinates')},open('funco.json','w',encoding='utf8'),ensure_ascii=False)
