# all campus buildings -> roofs3d.json (+ contact sheet numbers)
import json,math,sys,numpy as np,shapely,warnings; warnings.filterwarnings('ignore')
from concurrent.futures import ProcessPoolExecutor
from shapely.geometry import Polygon,LineString,MultiPolygon
import shapely.affinity as aff
import roofs as R
from PIL import Image
SKIP={'r287545','r16075175','r16108939','r16108956','r16109833','w1185999646'}
OR=np.load('ortho_d.npy'); OX,OY,OS=-620,520,4 # 4 px/m
def register(poly):
    c=poly.centroid; r=max(math.hypot(x-c.x,y-c.y) for x,y in poly.exterior.coords)+8; I=np.array(R.FT.query_ball_point([c.x,c.y],r)); 
    if len(I)<50: return 0,0
    q=R.F[I]; z0=R.ground(poly); hi=np.where(q[:,2]>z0+2.5,1.,-1.); ins=poly.buffer(-.2); best=(-1e9,0,0)
    sh=[(dx,dy) for dx in np.arange(-2,2.1,.5) for dy in np.arange(-2,2.1,.5)]
    for dx,dy in sh:
        s=(hi*shapely.contains_xy(ins,q[:,0]-dx,q[:,1]-dy)).sum()-.004*len(q)*math.hypot(dx,dy)
        if s>best[0]: best=(s,dx,dy)
    return best[1],best[2]
def px(poly):
    if poly.is_empty: return None
    x0,y0,x1,y1=poly.bounds; X=np.arange(x0,x1,.5); Y=np.arange(y0,y1,.5)
    if not len(X) or not len(Y): return None
    gx,gy=np.meshgrid(X,Y); m=shapely.contains_xy(poly,gx,gy); 
    if m.sum()<4: return None
    u=((gx[m]-OX)*OS).astype(int).clip(0,OR.shape[1]-1); v=((OY-gy[m])*OS).astype(int).clip(0,OR.shape[0]-1); return OR[v,u]
def one(i):
    b=R.D['b'][i]; poly=Polygon(b['o'],b.get('hl') or []).buffer(0)
    if poly.geom_type!='Polygon': poly=max(poly.geoms,key=lambda g:g.area)
    poly=poly.simplify(.12); dx,dy=register(poly); poly=aff.translate(poly,dx,dy); best=None
    for s in range(3):
        r=R.rebuild(poly,s)
        if r:
            sc=r['rms']+.0012*len(r['faces'])
            if best is None or sc<best[0]: best=(sc,r)
    if not best: return i,None
    r=best[1]; ox,oy=r['org']; faces=[]
    fl=[(g.simplify(.04),pl) for g,pl in r['faces'] if g.area>.4]
    flat=[];slope=[]
    for g,pl in fl:
        q=px(aff.translate(g.buffer(-.6),ox,oy)); s=math.hypot(pl[0],pl[1]); c=np.median(q,0) if q is not None and len(q) else None
        if c is not None: (flat if s<.06 else slope).append((g.area,c,g,pl))
    sc=None
    if slope:
        sun=[t for t in slope if t[0]>6]or slope; C=np.array([t[1] for t in sun]); w=np.array([t[0] for t in sun]); L=C.mean(1); k=L>=np.average(L,weights=w)*.95; sc=np.average(C[k],axis=0,weights=w[k])
    fa=sum(t[0] for t in flat) or 1; fc=np.sum([t[0]*t[1] for t in flat],0)/fa if flat else None
    out=[]
    for g,pl in fl:
        rings=[[round(v,2) for p in list(rg.coords)[:-1] for v in (p[0]+ox,p[1]+oy)] for rg in [shapely.geometry.polygon.orient(g).exterior]+list(shapely.geometry.polygon.orient(g).interiors)]
        q=px(aff.translate(g.buffer(-.6),ox,oy)); col=None
        if math.hypot(*pl[:2])<.06 and q is not None and g.area>25: 
            m=np.median(q,0); col=[int(v) for v in m]
        out.append([rings,[round(float(pl[0]),4),round(float(pl[1]),4),round(float(pl[2]-pl[0]*ox-pl[1]*oy),3)],col])
    # walls: every stretch of boundary, with the height of the roof on each side
    ht=lambda pl,p:pl[0]*p[0]+pl[1]*p[1]+pl[2]
    P0=aff.translate(poly,-ox,-oy); W=[]; tr=shapely.STRtree([g for g,_ in fl]); near=lambda p:None
    for ri,ring in enumerate([P0.exterior]+list(P0.interiors)):
        cs=list(ring.coords)
        if (ri==0)!=ring.is_ccw: cs=cs[::-1]
        for a,bb in zip(cs[:-1],cs[1:]):
            L=math.dist(a,bb)
            if L<.05: continue
            d=((bb[0]-a[0])/L,(bb[1]-a[1])/L); nrm=(-d[1],d[0]); seg=LineString([(a[0]+nrm[0]*.06,a[1]+nrm[1]*.06),(bb[0]+nrm[0]*.06,bb[1]+nrm[1]*.06)]); iv=[]
            for k in tr.query(seg):
                I=fl[k][0].intersection(seg)
                for s in getattr(I,'geoms',[I]):
                    if s.geom_type!='LineString' or s.length<.03: continue
                    t=sorted(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]) for p in s.coords); iv.append([max(0,t[0]),min(L,t[-1]),k])
            iv.sort()
            if not iv: continue
            iv[0][0]=0; iv[-1][1]=L
            for u,v in zip(iv,iv[1:]): m=(u[1]+v[0])/2; u[1]=v[0]=m
            for t0,t1,k in iv:
                if t1-t0<.02: continue
                p,q=[(a[0]+d[0]*t,a[1]+d[1]*t) for t in(t0,t1)]; W.append([round(p[0]+ox,2),round(p[1]+oy,2),round(q[0]+ox,2),round(q[1]+oy,2),0,0,round(float(ht(fl[k][1],p)),2),round(float(ht(fl[k][1],q)),2),round(t0,2),round(L,2)])
    S=[]
    for k,(g,pl) in enumerate(fl):
        for j in tr.query(g,predicate='intersects'):
            if j<=k: continue
            h,pj=fl[j]; I=g.boundary.intersection(h.boundary.buffer(.05))
            for s in getattr(shapely.ops.linemerge(I) if I.geom_type=='MultiLineString' else I,'geoms',[I]):
                if s.geom_type!='LineString': continue
                for a,bb in zip(list(s.coords)[:-1],list(s.coords)[1:]):
                    L=math.dist(a,bb)
                    if L<.12: continue
                    A=[ht(pl,a),ht(pl,bb)];B_=[ht(pj,a),ht(pj,bb)]; dd=[A[0]-B_[0],A[1]-B_[1]]
                    if max(map(abs,dd))<.12: continue
                    ts=[0,1]
                    if dd[0]*dd[1]<0: ts=[0,dd[0]/(dd[0]-dd[1]),1]
                    for t0,t1 in zip(ts,ts[1:]):
                        f=lambda V,t:V[0]+(V[1]-V[0])*t; p,q=[(a[0]+(bb[0]-a[0])*t,a[1]+(bb[1]-a[1])*t) for t in(t0,t1)]; tm=(t0+t1)/2; up=f(A,tm)>f(B_,tm); hi,lo=(A,B_) if up else (B_,A); gh=g if up else h
                        d=((q[0]-p[0]),(q[1]-p[1])); m=((p[0]+q[0])/2-d[1]/max(L,1e-6)*.1,(p[1]+q[1])/2+d[0]/max(L,1e-6)*.1); e=(t0,t1)
                        if not gh.contains(shapely.Point(m)): p,q=q,p; e=(t1,t0)
                        S.append([round(p[0]+ox,2),round(p[1]+oy,2),round(q[0]+ox,2),round(q[1]+oy,2),round(float(f(lo,e[0])),2),round(float(f(lo,e[1])),2),round(float(max(f(hi,e[0]),f(lo,e[0]))),2),round(float(max(f(hi,e[1]),f(lo,e[1]))),2)])
    bx=[]
    for cx,cy,w,d,z,t in r['boxes']:
        k=[j for j in tr.query(shapely.Point(cx,cy)) if fl[j][0].contains(shapely.Point(cx,cy))]
        if not k: continue
        pl=fl[k[0]][1]; st=math.hypot(pl[0],pl[1])
        if not P0.buffer(-.2 if st>.2 else -1.).contains(shapely.Point(cx,cy)): continue
        if st>.2 and (w*d>34 or t-ht(pl,(cx,cy))<.6): continue
        bx.append([round(cx+ox,2),round(cy+oy,2),round(w,2),round(d,2),round(float(ht(pl,(cx,cy))),2),round(float(t),2),round(float(pl[0]),3),round(float(pl[1]),3)])
    ci=lambda c:None if c is None else [int(v) for v in c]
    return i,dict(id=b['id'],ang=round(float(r['ang']),4),f=out,w=W,s=S,b=bx,sc=ci(sc),fc=ci(fc),z0=round(r['z0'],2),rms=round(r['rms'],3),d=[float(dx),float(dy)],h=round(float(np.percentile(r['pts'][:,2],98)),1),n=b['n'],st=1 if b['n'] in('Main Building','Washington Hall') else 0)
if __name__=='__main__':
    ids=[i for i,b in enumerate(R.D['b']) if b['c'] not in('near','smc','fut') and b['id'] not in SKIP and -610<min(p[0] for p in b['o']) and max(p[0] for p in b['o'])<690 and -750<min(p[1] for p in b['o']) and max(p[1] for p in b['o'])<510 and (b['yr'] or 0)<2017 and b['k']=='bld' and not b['con']]
    print(len(ids)); res={}
    with ProcessPoolExecutor(4) as ex:
        for i,r in ex.map(one,ids,chunksize=2):
            b=R.D['b'][i]
            if r is None: print('none',b['n'],b['A']); continue
            res[r.pop('id')]=r
    bad=sorted(res.values(),key=lambda r:-r['rms']); print('worst',[(r['n'],r['rms']) for r in bad[:14]]); print('median rms',np.median([r['rms'] for r in res.values()]),'faces',sum(len(r['f']) for r in res.values()),'boxes',sum(len(r['b']) for r in res.values())); print('shifts',[(r['n'][:12],r['d']) for r in res.values() if math.hypot(*r['d'])>1.6][:20])
    json.dump(res,open('roofs3d.json','w'),separators=(',',':')); import os; print(os.path.getsize('roofs3d.json')/1e3,'KB',len(res))
