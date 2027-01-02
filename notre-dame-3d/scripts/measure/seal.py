# Close every roof edge: wherever a roof face stands above its neighbour (or above open ground), put a wall there.
# usage: seal.py roofs3d.json   (rewrites the step walls 's' in place; outer walls 'w' keep their window spacing)
import json,sys,math
from shapely.geometry import Polygon,Point,LineString
from shapely.strtree import STRtree
R=json.load(open(sys.argv[1])); n=0
for id,r in R.items():
    F=[]
    for rings,p,c in r['f']:
        P=[list(zip(a[::2],a[1::2])) for a in rings]; G=Polygon(P[0],P[1:]).buffer(0); F.append((G,G.buffer(.14,join_style=2),p,P))
    tree=STRtree([f[1] for f in F]); wl=[w for w in r['w'] if math.hypot(w[2]-w[0],w[3]-w[1])>.02]; out=[]
    for i,(G,_,p,P) in enumerate(F):
        zf=lambda x,y:p[0]*x+p[1]*y+p[2]
        for ring in P:
            for A,B in zip(ring,ring[1:]+ring[:1]):
                L=math.hypot(B[0]-A[0],B[1]-A[1])
                if L<.03: continue
                ux,uy=(B[0]-A[0])/L,(B[1]-A[1])/L
                if G.contains(Point((A[0]+B[0])/2+uy*.01,(A[1]+B[1])/2-ux*.01)): A,B=B,A; ux,uy=-ux,-uy
                at=lambda t:(A[0]+ux*t,A[1]+uy*t)
                e=LineString([(A[0]+uy*.02,A[1]-ux*.02),(B[0]+uy*.02,B[1]-ux*.02)]); cand=[j for j in tree.query(e) if j!=i]
                cuts={0.,L}; 
                for j in cand:
                    g=e.intersection(F[j][1])
                    for q in getattr(g,'geoms',[g]):
                        if q.length>.01:
                            for c in (q.coords[0],q.coords[-1]): cuts.add(min(L,max(0,(c[0]-A[0])*ux+(c[1]-A[1])*uy)))
                for a,b,c,d,*o in wl:
                    l=math.hypot(c-a,d-b); m=((a+c)/2,(b+d)/2)
                    for x,y in((a,b),(c,d)):
                        t=(x-A[0])*ux+(y-A[1])*uy
                        if 0<t<L and abs((x-A[0])*uy-(y-A[1])*ux)<.2: cuts.add(t)
                cs=sorted(cuts)
                for s,t in zip(cs,cs[1:]):
                    if t-s<.03: continue
                    x,y=at((s+t)/2); o=Point(x+uy*.02,y-ux*.02); js=[j for j in cand if F[j][1].contains(o)]; X,Y=at(s),at(t); z0,z1=zf(*X),zf(*Y)
                    real=[j for j in js if F[j][0].contains(Point(x+uy*.1,y-ux*.1))] or js
                    if real:
                        q=max(real,key=lambda j:F[j][2][0]*x+F[j][2][1]*y+F[j][2][2]); qf=F[q][2]; l0,l1=(qf[0]*k[0]+qf[1]*k[1]+qf[2] for k in(X,Y)); d0,d1=z0-l0,z1-l1
                        if d0<.06 and d1<.06: continue
                        if d0<0 or d1<0:
                            k=d0/(d0-d1); M=(X[0]+(Y[0]-X[0])*k,X[1]+(Y[1]-X[1])*k); zm=zf(*M)
                            if d0<0: X,z0,l0=M,zm,zm
                            else: Y,z1,l1=M,zm,zm
                    else:
                        hit=False
                        for a,b,c,d,_,_,ta,tb,*o2 in wl: # already an outer wall here?
                            l=math.hypot(c-a,d-b); u=((x-a)*(c-a)+(y-b)*(d-b))/l
                            if -.1<=u<=l+.1 and abs((x-a)*(d-b)-(y-b)*(c-a))/l<.25 and ta+(tb-ta)*u/l>(z0+z1)/2-.3: hit=True;break
                        if hit: continue
                        l0=l1=0
                    out.append([round(v,2) for v in (*X,*Y,l0,l1,z0,z1)])
    r['s']=out; n+=len(out)
json.dump(R,open(sys.argv[1],'w'),separators=(',',':')); print('step walls',n)
