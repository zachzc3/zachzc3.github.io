import json,re,time,urllib.request,urllib.parse
SUF=[('NP & PRES','National Park and Preserve'),('NM & PRES','National Monument and Preserve'),('NM & HS','National Monument and Historic Shrine'),('NHP & PRES','National Historical Park and Preserve'),('NHP & EPRES','National Historical Park and Ecological Preserve'),('MEM PKWY','Memorial Parkway'),('S&RR','Scenic and Recreational River'),('W&SR','Wild and Scenic River'),('NRRA','National River and Recreation Area'),('NRR','National Recreational River'),('NRES','National Reserve'),('NPRES','National Preserve'),('NMEM','National Memorial'),('NHS','National Historic Site'),('NHP','National Historical Park'),('NMP','National Military Park'),('NBP','National Battlefield Park'),('NBS','National Battlefield Site'),('NB','National Battlefield'),('NRA','National Recreation Area'),('NSR','National Scenic Riverways'),('NST','National Scenic Trail'),('NS','National Seashore'),('NL','National Lakeshore'),('NM','National Monument'),('NP','National Park'),('NR','National River'),('WR','Wild River'),('IHS','International Historic Site'),('PKWY','Parkway'),('MEM','Memorial'),('EHP','Ecological and Historic Preserve')]
OV={'World War I MEM':'National World War I Memorial (Washington, D.C.)','World War II MEM':'World War II Memorial','Thomas Jefferson MEM':'Jefferson Memorial','Martin Luther King, Jr. MEM':'Martin Luther King Jr. Memorial','Martin Luther King, Jr. NHP':'Martin Luther King Jr. National Historical Park','Klondike Gold Rush NHP Alaska':'Klondike Gold Rush National Historical Park','Klondike Gold Rush NHP Seattle':'Klondike Gold Rush National Historical Park – Seattle Unit','National Capital Parks Central':'National Mall and Memorial Parks','National Capital Parks East':'National Capital Parks-East','LBJ Memorial Grove on the Potomac':'Lyndon Baines Johnson Memorial Grove on the Potomac','Arlington House The R.E. Lee MEM':'Arlington House, The Robert E. Lee Memorial',"President's Park":"President's Park",'General Grant NMEM':"Grant's Tomb","Perry's Victory & Intl. Peace MEM":"Perry's Victory and International Peace Memorial",'President W.J. Clinton Birthplace Home NHS':'President William Jefferson Clinton Birthplace Home National Historic Site',"Longfellow House Washington's HQ NHS":"Longfellow House–Washington's Headquarters National Historic Site",'Rosie The Riveter WWII Home Front NHP':'Rosie the Riveter/World War II Home Front National Historical Park','Kaloko Honokohau NHP':'Kaloko-Honokōhau National Historical Park','Timucuan EHP':'Timucuan Ecological and Historic Preserve','Wolf Trap NP for the Performing Arts':'Wolf Trap National Park for the Performing Arts'}
def title(n):
    if n in OV:return OV[n]
    for s,f in SUF:
        if n.endswith(' '+s):return n[:-len(s)].replace('&','and').replace('Saint Croix','Saint Croix')+f
    return n
def api(ts):
    q={'action':'query','format':'json','formatversion':2,'redirects':1,'titles':'|'.join(ts),'prop':'coordinates|pageprops|description','ppprop':'wikibase_item|disambiguation','colimit':'max','coprimary':'primary'}
    r=urllib.request.Request('https://en.wikipedia.org/w/api.php',data=urllib.parse.urlencode(q).encode(),headers={'User-Agent':'static-site data build'})
    d=json.load(urllib.request.urlopen(r,timeout=40))['query'];m={}
    for k in('normalized','redirects'):
        for x in d.get(k,[]):m[x['from']]=x['to']
    pg={p['title']:p for p in d['pages']}
    for t in ts:
        u=t
        for _ in range(4):u=m.get(u,u)
        yield t,pg.get(u)
if __name__=='__main__':
    names=[]
    for l in open('rank2025.txt',encoding='utf8'):
        m=re.match(r'^\s*(.+?)\s{2,}(\d+)\s+([\d,]+)\s+[\d.]+%',l)
        if m:names.append(m[1].strip())
    ts=[title(n) for n in names];res={}
    for i in range(0,len(ts),50):
        res.update(dict(api(ts[i:i+50])));time.sleep(.5)
    out={}
    for n,t in zip(names,ts):
        p=res.get(t);c=(p or {}).get('coordinates')
        out[n]=dict(t=(p or {}).get('title'),q=(p or {}).get('pageprops',{}).get('wikibase_item'),c=[c[0]['lat'],c[0]['lon']] if c else None,d=(p or {}).get('description'))
        if not p or p.get('missing') or not c or 'disambiguation' in p.get('pageprops',{}):print('PROBLEM',n,'|',t,'->',(p or {}).get('title'),'missing' if (p or {}).get('missing') else '')
        elif p['title']!=t:print('redir',t,'->',p['title'])
    json.dump(out,open('npsm.json','w',encoding='utf8'),ensure_ascii=False)
