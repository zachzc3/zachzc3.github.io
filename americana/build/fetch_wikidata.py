import sys,json,urllib.request,urllib.parse
q=open(sys.argv[1],encoding='utf8').read()
r=urllib.request.Request('https://query.wikidata.org/sparql',data=urllib.parse.urlencode({'query':q}).encode(),headers={'Accept':'application/json','User-Agent':'static-site data build'})
d=json.load(urllib.request.urlopen(r,timeout=90))
rows=[{k:v['value'] for k,v in b.items()} for b in d['results']['bindings']]
json.dump(rows,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False)
print(len(rows))
for x in rows[:int(sys.argv[3])]:print(x)
