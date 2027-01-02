# every roof-face edge must be met by a wall, a step or another face at the same height; list what is open
import json,sys,math
from shapely.geometry import Polygon,Point
R=json.load(open(sys.argv[1])); tot=0
for id,r in R.items():
    F=[]
    for rings,p,c in r['f']:
        P=[list(zip(a[::2],a[1::2])) for a in rings]; F.append((Polygon(P[0],P[1:]),p,P))
    S=[(w[:4],w[4:6],w[6:8]) for w in r['s']]; W=[(w[:4],(0,0),w[6:8]) for w in r['w']]; bad=[]
    def cover(x,y,z):
        for (a,b,c,d),lo,hi in S+W:
            L=math.hypot(c-a,d-b)
            if L<.02: continue
            t=((x-a)*(c-a)+(y-b)*(d-b))/L/L
            if -.05<=t<=1.05 and abs((x-a)*(d-b)-(y-b)*(c-a))/L<.12 and hi[0]+(hi[1]-hi[0])*t>z-.4: return True
    for G,p,P in F:
        for ring in P:
            for (x0,y0),(x1,y1) in zip(ring,ring[1:]+ring[:1]):
                L=math.hypot(x1-x0,y1-y0)
                if L<.6: continue
                x,y=(x0+x1)/2,(y0+y1)/2; z=p[0]*x+p[1]*y+p[2]; nx,ny=(y1-y0)/L,-(x1-x0)/L; o=Point(x+nx*.08,y+ny*.08)
                if G.contains(o): o=Point(x-nx*.08,y-ny*.08)
                q=[k for k in F if k[0].contains(o)]; zo=max((k[1][0]*x+k[1][1]*y+k[1][2] for k in q),default=-1)
                if z-zo>.5 and not cover(x,y,z): bad.append((round(L,1),round(z-zo,1),round(x,1),round(y,1)))
    if bad: tot+=len(bad); print(r['n'] or id,len(bad),sorted(bad,reverse=True)[:5])
print('open edges',tot)
