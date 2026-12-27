"""Builds ../data/places.json and ../data/map.json. Run fetch.py first. See ../README.md."""
import json,re,sys,math,unicodedata,datetime
from pathlib import Path
RAW=Path(sys.argv[1]); HERE=Path(__file__).parent; OUT=HERE.parent/'data'
L=lambda f:json.load(open(RAW/f,encoding='utf8'))
# ---- map: states, projection (same Albers USA map as the national-parks page)
T=L('states.json');sc,tr=T['transform']['scale'],T['transform']['translate'];ARC=[]
for a in T['arcs']:
    x=y=0;o=[]
    for dx,dy in a:x+=dx;y+=dy;o.append((x*sc[0]+tr[0],y*sc[1]+tr[1]))
    ARC.append(o)
def ring(r):
    o=[]
    for i in r:
        a=ARC[i] if i>=0 else ARC[~i][::-1];o+=a[1:] if o else a
    return o
ST={}
for g in T['objects']['states']['geometries']:
    polys=[g['arcs']] if g['type']=='Polygon' else g['arcs'];ST[g['id']]=[ring(p[0]) for p in polys]
AB={'01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT','10':'DE','11':'DC','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL','18':'IN','19':'IA','20':'KS','21':'KY','22':'LA','23':'ME','24':'MD','25':'MA','26':'MI','27':'MN','28':'MS','29':'MO','30':'MT','31':'NE','32':'NV','33':'NH','34':'NJ','35':'NM','36':'NY','37':'NC','38':'ND','39':'OH','40':'OK','41':'OR','42':'PA','44':'RI','45':'SC','46':'SD','47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA','54':'WV','55':'WI','56':'WY','60':'AS','66':'GU','69':'MP','72':'PR','78':'VI'}
def inside(x,y,r):
    c=False;j=len(r)-1
    for i in range(len(r)):
        xi,yi=r[i];xj,yj=r[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi:c=not c
        j=i
    return c
def state(lat,lon):
    if lon>0 and lat>50:lon-=360
    for f,rs in ST.items():
        if any(inside(lon,lat,r) for r in rs):return AB[f]
    b=min((((lon-x)*math.cos(math.radians(lat)))**2+(lat-y)**2,f) for f,rs in ST.items() for r in rs for x,y in r)
    return AB[b[1]] if b[0]**.5<1.2 else None
def conic(lon0,clon,lat0,p1,p2,k,tx,ty):  # clon: d3's center offset
    r=math.radians;s1,s2=math.sin(r(p1)),math.sin(r(p2));n=(s1+s2)/2;c=1+s1*(2*n-s1)
    rho=lambda la:math.sqrt(c-2*n*math.sin(r(la)))/n
    def f(lat,lon):
        d=(lon-lon0+180)%360-180;q=rho(lat);t=n*r(d);return k*q*math.sin(t),k*q*math.cos(t)
    cx,cy=f(lat0,lon0+clon)
    def g(lat,lon):
        x,y=f(lat,lon);return tx+x-cx,ty+y-cy
    return g
K=1300;X0,Y0=487.5,305
LOW=conic(-96,-.6,38.7,29.5,45.5,K,X0,Y0)
AK=conic(-154,-2,58.5,55,65,K*.35,X0-.307*K,Y0+.201*K)
HI=conic(-157,-3,19.9,8,18,K,X0-.205*K,Y0+.212*K)
def proj(lat,lon,s):
    if s=='AK':return AK(lat,lon)
    if s=='HI':return HI(lat,lon)
    if s in('PR','VI'):return 852+(lon+67.4)*30,592-(lat-18.0)*30     # inset 846-958
    if s=='AS':return 232+(lon+170.0)*8,600-(lat+14.2)*8
    if s in('GU','MP'):return 412+(lon-145)*12,606-(lat-14)*7
    return LOW(lat,lon)
# ---- NPS
SUF={'NP & PRES':'National Park and Preserve','NM & PRES':'National Monument and Preserve','NM & HS':'National Monument and Historic Shrine','NHP & PRES':'National Historical Park and Preserve','NHP & EPRES':'National Historical Park and Ecological Preserve','MEM PKWY':'Memorial Parkway','S&RR':'Scenic and Recreational River','W&SR':'Wild and Scenic River','NRRA':'National River and Recreation Area','NRR':'National Recreational River','NRES':'National Reserve','NPRES':'National Preserve','NMEM':'National Memorial','NHS':'National Historic Site','NHP':'National Historical Park','NMP':'National Military Park','NBP':'National Battlefield Park','NBS':'National Battlefield Site','NB':'National Battlefield','NRA':'National Recreation Area','NSR':'National Scenic Riverway','NST':'National Scenic Trail','NS':'National Seashore','NL':'National Lakeshore','NM':'National Monument','NP':'National Park','NR':'National River','WR':'Wild River','IHS':'International Historic Site','PKWY':'Parkway','MEM':'Memorial','EHP':'Ecological and Historic Preserve'}
FULL={'Ozark NSR':'Ozark National Scenic Riverways','Niobrara NSR':'Niobrara National Scenic River','Bluestone NSR':'Bluestone National Scenic River','Hawaii Volcanoes NP':'Hawaiʻi Volcanoes National Park','Haleakala NP':'Haleakalā National Park','Wrangell-St. Elias NP & PRES':'Wrangell–St. Elias National Park and Preserve','LBJ Memorial Grove on the Potomac':'LBJ Memorial Grove on the Potomac','Klondike Gold Rush NHP Alaska':'Klondike Gold Rush National Historical Park (Alaska)','Klondike Gold Rush NHP Seattle':'Klondike Gold Rush National Historical Park (Seattle)',"Perry's Victory & Intl. Peace MEM":"Perry's Victory and International Peace Memorial",'President W.J. Clinton Birthplace Home NHS':'President William Jefferson Clinton Birthplace Home National Historic Site',"Longfellow House Washington's HQ NHS":"Longfellow House–Washington's Headquarters National Historic Site",'Arlington House The R.E. Lee MEM':'Arlington House, The Robert E. Lee Memorial','General Grant NMEM':"General Grant National Memorial (Grant's Tomb)",'Harry S Truman NHS':'Harry S. Truman National Historic Site','Rosie The Riveter WWII Home Front NHP':'Rosie the Riveter World War II Home Front National Historical Park','Chiricahua NM':'Chiricahua National Park','Saratoga NHP':'Saratoga National Battlefield Park'}
NOTE={'Chiricahua NM':'Became the 64th national park on October 20, 2026. Its visits were counted while it was a national monument.','Saratoga NHP':'Renamed from National Historical Park in 2026.'}
FIX={'Blue Ridge PKWY':(36.52,-80.94),'Natchez Trace PKWY':(33.56,-89.07),'George Washington MEM PKWY':(38.93,-77.12),'Appalachian NST':(40.0,-77.3),'Saint Croix NSR':(45.41,-92.65),'Klondike Gold Rush NHP Seattle':(47.6,-122.3317),'Niobrara NSR':(42.8,-100.0),'Bluestone NSR':(37.57,-80.95),'Charles Young Buffalo Soldiers NM':(39.7073,-83.8903)}
LONG={'Blue Ridge PKWY','Natchez Trace PKWY','George Washington MEM PKWY','Appalachian NST','Saint Croix NSR','Niobrara NSR','Bluestone NSR','Ice Age NST','Nez Perce NHP','Chesapeake & Ohio Canal NHP','Missouri NRR','Rio Grande W&SR'}
WARMEM={'Vietnam Veterans MEM':'vietnam','World War II MEM':'ww2','Korean War Veterans MEM':'korea','World War I MEM':'ww1','Pearl Harbor NMEM':'ww2','Port Chicago Naval Magazine NMEM':'ww2',"Perry's Victory & Intl. Peace MEM":'1812'}
WARTAG={'rev':"Minute Man NHP|Valley Forge NHP|Morristown NHP|Saratoga NHP|Colonial NHP|Guilford Courthouse NMP|Kings Mountain NMP|Cowpens NB|Moores Creek NB|Ninety Six NHS|George Rogers Clark NHP|Fort Stanwix NM|Boston NHP|Thaddeus Kosciuszko NMEM|Springfield Armory NHS|Independence NHP|Saint Paul's Church NHS|Longfellow House Washington's HQ NHS",
'1812':'Fort McHenry NM & HS|River Raisin NBP|Horseshoe Bend NMP|Castle Clinton NM','colonial':'Fort Necessity NB','mexican':'Palo Alto Battlefield NHP',
'indian':'Big Hole NB|Little Bighorn Battlefield NM|Washita Battlefield NHS|Sand Creek Massacre NHS|Nez Perce NHP|Fort Larned NHS|Fort Davis NHS|Fort Bowie NHS|Fort Laramie NHS|Whitman Mission NHS|Lava Beds NM',
'civil':"Gettysburg NMP|Antietam NB|Vicksburg NMP|Shiloh NMP|Chickamauga & Chattanooga NMP|Fredericksburg & Spotsylvania NMP|Petersburg NB|Richmond NBP|Manassas NBP|Stones River NB|Wilson's Creek NB|Pea Ridge NMP|Fort Donelson NB|Kennesaw Mountain NBP|Monocacy NB|Fort Sumter and Fort Moultrie NHP|Fort Pulaski NM|Appomattox Court House NHP|Andersonville NHS|Harpers Ferry NHP|Mill Springs Battlefield NM|Camp Nelson NM|General Grant NMEM|Fort Scott NHS|Lincoln MEM|Fort Union NM|Arlington House The R.E. Lee MEM",
'ww2':'War in the Pacific NHP|Manzanar NHS|Minidoka NHS|Tule Lake NM|Amache NHS|Manhattan Project NHP|Rosie The Riveter WWII Home Front NHP|Tuskegee Airmen NHS|Dwight D. Eisenhower MEM|Eisenhower NHS','cold':'Minuteman Missile NHS','terror':'Flight 93 NMEM'}
WT={n:k for k,v in WARTAG.items() for n in v.split('|')};WT.update(WARMEM)
def rank(y):
    o={}
    for l in open(RAW/f'rank{y}.txt',encoding='utf8'):
        m=re.match(r'^\s*(.+?)\s{2,}(\d+)\s+([\d,]+)\s+[\d.]+%',l)
        if m:o[m[1].strip()]=int(m[3].replace(',',''))
    return o
R=rank(2025);R24=rank(2024);R15=rank(2015)
for n in('Fort Sumter and Fort Moultrie NHP',):pass
npsm=L('npsm.json');src=open(HERE.parent.parent/'national-parks'/'index.html',encoding='utf8').read()
D=json.JSONDecoder().raw_decode(src[src.index('const D=')+8:])[0]
fold=lambda s:re.sub(r'[^a-z]','',unicodedata.normalize('NFD',s.lower()))
PK={fold(p['n']):p for p in D['parks']}
P=[];ids=set();titles=set()
def slug(n):
    s=re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',n).encode('ascii','ignore').decode().lower()).strip('-');b=s;i=2
    while s in ids:s=f'{b}-{i}';i+=1
    ids.add(s);return s
def add(n,c,k,lat,lon,w,**x):
    s=x.pop('s',None) or state(lat,lon)
    if not s:print('outside US, dropped:',n,lat,lon);return
    a,b=proj(lat,lon,s.split('/')[0]);P.append({k2:v for k2,v in dict(id=slug(n),n=n,c=c,k=k,s=s,la=round(lat,4),lo=round(lon,4),x=round(a,1),y=round(b,1),w=None if w==n else w,**x).items() if v is not None});titles.add(w)
bad=0
for n,v in R.items():
    m=npsm[n];d=next((s for s in SUF if n.endswith(' '+s)),None)
    nm=FULL.get(n) or (n[:-len(d)].replace(' & ',' and ')+SUF[d] if d else n)
    kind=SUF.get(d,'National Park Service site');isp='National Park of American Samoa'==n or d in('NP','NP & PRES') or n=='Chiricahua NM'
    s=None;pc=None;lat,lon=FIX.get(n) or m['c'] or (None,None)
    if isp:
        kind='National Park'
        if n!='Chiricahua NM':
            f=fold(re.sub(r' NP( & PRES)?$','',n).replace('National Park of ',''));p=PK.get(f)
            if not p:print('NO PARK MATCH',n,f)
            else:
                s=p['s'];pc=p['c']
                if p['a'][-1]!=v:print('VISIT MISMATCH',n,v,p['a'][-1])
                if lat is None or n=='Glacier NP':lat,lon=p['lat'],p['lon']
                got=state(lat,lon)
                if got not in s:print('STATE?',n,s,got)
                P0=(p['x'],p['y'])
    if n=='Saratoga NHP':kind='National Battlefield Park'
    c='np' if isp else 'war' if n in WARMEM or d in('NB','NBP','NBS','NMP') or n=='Saratoga NHP' else 'nm' if d in('NM','NM & PRES','NM & HS') else 'out' if d in('NS','NL','NRA','PKWY','MEM PKWY','NST','NRRA','NRR','NSR','NR','WR','W&SR','S&RR','NPRES','NRES') or n in('Rock Creek Park','Catoctin Mountain Park','Prince William Forest Park','Greenbelt Park','Piscataway Park','Fort Washington Park','Wolf Trap NP for the Performing Arts','Theodore Roosevelt Island') else 'hist'
    if lat is None:print('NO LOCATION',n);bad+=1;continue
    b,b15=R24.get(n),R15.get(n)
    add(nm,c,kind,lat,lon,m['t'] or nm,v=v,v24=b,v15=b15,g=WT.get(n),pc=pc,s=s,nt=NOTE.get(n) or ('A long route or several sites: the pin marks one point along it.' if n in LONG else None),nps=1)
    if pc and max(abs(P[-1]['x']-P0[0]),abs(P[-1]['y']-P0[1]))>12:print('PIN MOVED',n,P0,P[-1]['x'],P[-1]['y'])
npsn=len(P)
# ---- picks
for r in L('picks.json'):
    if r['t'] in titles:print('dup pick',r['t']);continue
    nm=re.sub(r' \((Arlington National Cemetery|BB-\d+|1854|Wyoming|Washington, D\.C\.|Manhattan|Boston|Cleveland|Indianapolis|Baltimore|Chicago|New Mexico|Austin, Texas|Salem, Oregon)\)$','',r['q']);tail=re.search(r'\((Manhattan|Boston|Cleveland|Indianapolis|Baltimore|Chicago|New Mexico|Austin, Texas|Salem, Oregon)\)$',r['q'])
    add(nm+(f' ({tail[1]})' if tail else ''),r['c'],r['k'],r['lat'],r['lon'],r['t'],g=r['g'] or None)
pickn=len(P)-npsn
ty={r['i']:r.get('ty','') for r in L('st.json')};seen=set()
for f in('wm.json','mon.json'):
    for r in L(f):
        if 'United States national cemetery' in ty.get(r['i'],'') and r['i'] not in seen and r['w'] not in titles:
            seen.add(r['i']);lo,la=map(float,re.findall(r'-?[\d.]+(?:E-?\d+)?',r['co']));add(re.sub(r' \((?!Illinois|Kentucky|Virginia|Louisiana).*\)$','',r['w']),'war','National cemetery',la,lo,r['w'])
cemn=len(P)-npsn-pickn
# ---- Pure Americana (fun.txt), locations from funco.json
CO=L('funco.json');near=[]
NS={v:k for k,v in re.findall(r"([A-Z]{2}):'([^']+)'",open(HERE.parent/'index.html',encoding='utf8').read())}  # state name -> code
FL=[l for l in open(HERE/'fun.txt',encoding='utf8') if l.strip() and l[0]!='#'];TH=list(dict.fromkeys(l.split('|')[0] for l in FL))
for l in sorted(FL,key=lambda l:TH.index(l.split('|')[0])):
    if not l.strip() or l[0]=='#':continue
    t,n,pl,q,w,b=l.rstrip('\n').split('|');ap=q[0]=='~';q=q.lstrip('~')
    if q[0]=='*':la,lo=map(float,q[1:].split(','));ap=True
    elif q[0]=='@':la,lo=map(float,q[1:].split(','))
    elif q in CO:_,la,lo=CO[q]
    else:print('NO LOCATION',n,q);continue
    if ap:  # fan pins for the same town out in a small ring
        k=near.count((la,lo));near.append((la,lo))
        if k:la,lo=la+.018*k**.5*math.sin(k*2.4),lo+.022*k**.5*math.cos(k*2.4)
    add(n,'fun',t,la,lo,w,b=b,pl=pl,t=t,nt='The pin marks the town, not the exact spot.' if ap else None)
    if ap:P[-1]['s']=NS[pl.split(', ')[-1]]  # border towns: trust the written state
funn=len(P)-npsn-pickn-cemn
gone={r['i'] for r in L('spend.json')};n0=len(P)
for r in L('sp.json'):
    if r['i'] in gone or r['w'] in titles or re.search(r'\b(former|proposed|defunct)\b',r.get('de',''),re.I):continue
    lo,la=map(float,re.findall(r'-?[\d.]+(?:E-?\d+)?',r['co']));e=r.get('es','');e=int(e[:4]) if re.match(r'\d{4}',e) and 1800<int(e[:4])<=2026 else None
    add(re.sub(r' \([^)]*\)$','',r['w']),'sp','State park',la,lo,r['w'],e=e)
print(dict(fun=funn,nps=npsn,picks=pickn,cemeteries=cemn,state_parks=len(P)-n0,total=len(P),missing=bad,visits=sum(p.get('v',0) for p in P)))
import collections;print(collections.Counter(p['c'] for p in P));print(collections.Counter(p.get('g') for p in P));sc_=collections.Counter(p['s'] for p in P if p['c']=='sp');print(sc_)
json.dump({'built':str(datetime.date.today()),'places':P},open(OUT/'places.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
json.dump({'nation':D['nation'],'borders':D['borders']},open(OUT/'map.json','w'),separators=(',',':'))
