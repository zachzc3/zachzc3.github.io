# Rebuild real roof shapes from the USGS laser scan: fit planes to the points over each footprint, cut the footprint
# along the lines where planes meet or step, and give every piece the plane that explains its points best.
import json,sys,math,numpy as np,warnings; warnings.filterwarnings('ignore')
from scipy.spatial import cKDTree
from scipy import ndimage as ni
import shapely, shapely.affinity as aff
from shapely.geometry import Polygon,LineString,MultiPolygon,Point
from shapely.ops import polygonize,unary_union
import os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','')
D=json.load(open(ROOT+'data.json')); P=np.load('p17.npy'); P=P.astype('f8'); P[:,0]=(P[:,0]-.974)/(1-.00163); P[:,1]=(P[:,1]+.779)/(1+.00333); P=P[~((np.hypot(P[:,0]-.45,P[:,1]-5.)<9.6)&(P[:,2]>248.3))]; P=P[(P[:,2]>200)&(P[:,2]<310)&(P[:,3]!=7)&(P[:,3]!=18)]
G=P[P[:,3]==2]; GT=cKDTree(G[:,:2]); F=P[P[:,4]==1]; FT=cKDTree(F[:,:2])
def ground(poly):
    xy=np.array(poly.buffer(2.5).exterior.coords); d,i=GT.query(xy,k=6); return float(np.percentile(G[i.ravel(),2],30))
def fit(p,w=None):
    c=p.mean(0); u,s,v=np.linalg.svd(p-c,full_matrices=False); n=v[2]; n=n if n[2]>0 else -n
    if n[2]<.2: return None
    return np.array([-n[0]/n[2],-n[1]/n[2],c[2]+(n[0]*c[0]+n[1]*c[1])/n[2]])
ev=lambda pl,xy: pl[...,0]*xy[:,0]+pl[...,1]*xy[:,1]+pl[...,2]
def segment(p,rng,ang):
    """greedy RANSAC on local neighbourhoods, then refit with directions snapped to the building's own axes"""
    left=np.ones(len(p),bool); T=cKDTree(p[:,:2]); planes=[]; minpts=max(13,int(min(.005*len(p),45)))
    for _ in range(40):
        idx=np.flatnonzero(left)
        if len(idx)<minpts: break
        best=None
        for s in rng.choice(idx,min(130,len(idx)),replace=False):
            nb=[j for j in T.query_ball_point(p[s,:2],2.4) if left[j]]
            if len(nb)<7: continue
            pl=fit(p[nb]); 
            if pl is None: continue
            r=np.abs(ev(pl,p)-p[:,2]); inl=left&(r<.17)
            n=inl.sum()
            if best is None or n>best[0]: best=(n,pl,inl)
        if best is None or best[0]<minpts: break
        pl,inl=best[1],best[2]
        for _ in range(3):
            q=fit(p[inl]); 
            if q is None: break
            pl=snap(q,p[inl],ang); inl=left&(np.abs(ev(pl,p)-p[:,2])<.22)
            if inl.sum()<minpts: break
        if inl.sum()<minpts: left[best[2]]=False; continue
        # keep the largest connected clump; stray in-plane points elsewhere stay available
        I=np.flatnonzero(inl); t=cKDTree(p[I,:2]); lab=-np.ones(len(I),int); c=0; sizes=[]
        for a in range(len(I)):
            if lab[a]>=0: continue
            st=[a]; lab[a]=c; n=0
            while st:
                b=st.pop(); n+=1
                for d in t.query_ball_point(p[I[b],:2],1.7):
                    if lab[d]<0: lab[d]=c; st.append(d)
            sizes.append(n); c+=1
        keep=[i for i in range(c) if sizes[i]>=minpts]
        if not keep: left[I[lab==int(np.argmax(sizes))]]=False; continue
        for i in keep: J=I[lab==i]; planes.append((pl,J)); left[J]=False
    return planes
def snap(pl,pts,ang):
    s=math.hypot(pl[0],pl[1])
    if s<.055: a=b=0
    else:
        d=math.atan2(pl[1],pl[0]); rel=(d-ang)/(math.pi/4); k=round(rel); near=abs(rel-k)*45
        if near<(9 if k%2==0 else 6): d=ang+k*math.pi/4
        a,b=s*math.cos(d),s*math.sin(d)
    return np.array([a,b,np.median(pts[:,2]-a*pts[:,0]-b*pts[:,1])])
def mainaxis(poly):
    c=np.array(poly.exterior.coords); d=np.diff(c,axis=0); L=np.hypot(*d.T); a=np.arctan2(d[:,1],d[:,0]); z=(L*np.exp(4j*a)).sum(); return np.angle(z)/4
def longline(p,d): d=np.asarray(d)/np.hypot(*d); return LineString([p-d*400,p+d*400])
def rebuild(poly,seed=0,detail=1.):
    rng=np.random.default_rng(seed); ang=mainaxis(poly); z0=ground(poly)
    c=poly.centroid; R=max(math.hypot(x-c.x,y-c.y) for x,y in poly.exterior.coords)
    I=np.array(FT.query_ball_point([c.x,c.y],R+1)); 
    if len(I)<25: return None
    q=F[I]; m=shapely.contains_xy(poly.buffer(-.25),q[:,0],q[:,1])&(q[:,2]>z0+2); p=q[m][:,:3].astype(float); 
    if len(p)<25: return None
    p[:,2]-=z0; org=np.array([c.x,c.y,0]); p-=org; poly0=aff.translate(poly,-c.x,-c.y)
    planes=segment(p,rng,ang)
    if not planes: return None
    # merge near-identical planes
    pls=[]; 
    for pl,J in sorted(planes,key=lambda t:-len(t[1])):
        for r in pls:
            if np.hypot(*(r[0][:2]-pl[:2]))<.06 and np.abs(ev(r[0],p[J])-p[J,2]).mean()<.3: r[1]=np.r_[r[1],J]; break
        else: pls.append([pl,J])
    PL=np.array([r[0] for r in pls]); lab=-np.ones(len(p),int)
    for i,r in enumerate(pls): lab[r[1]]=i
    A=np.flatnonzero(lab>=0); T=cKDTree(p[A,:2]); d,nb=T.query(p[A,:2],k=min(9,len(A)))
    pairs={}
    for a in range(len(A)):
        for b in nb[a,1:]:
            i,j=lab[A[a]],lab[A[b]]
            if i<j and np.hypot(*(p[A[a],:2]-p[A[b],:2]))<2.2: pairs.setdefault((i,j),[]).append((p[A[a],:2]+p[A[b],:2])/2)
    lines=[]; ux=np.array([math.cos(ang),math.sin(ang)]); uy=np.array([-ux[1],ux[0]])
    for (i,j),M in pairs.items():
        if len(M)<5: continue
        M=np.array(M); dn=PL[i,:2]-PL[j,:2]; dc=PL[i,2]-PL[j,2]; s=np.hypot(*dn); ok=False
        if s>.12:
            dist=(M@dn+dc)/s
            if np.median(np.abs(dist))<1.1: lines.append((len(M)*1.6,-dc*dn/s**2,np.array([-dn[1],dn[0]]))); ok=True
        if not ok or np.median(np.abs(dist))>.7:
            for u,v in((ux,uy),(uy,ux)): # step edge: straight runs along either building axis
                h=M@v; o=np.sort(h); k=0
                while k<len(o):
                    e=np.searchsorted(o,o[k]+1.3); g=(h>=o[k])&(h<=o[k]+1.3)
                    if g.sum()>=5 and np.ptp(M[g]@u)>2.2: lines.append((g.sum(),v*np.median(h[g]),u)); k=e
                    else: k+=1
    for a,b in zip(poly0.exterior.coords[:-1],poly0.exterior.coords[1:]): # inward re-entrant corners usually carry on as roof lines
        pass
    lines.sort(key=lambda t:-t[0]); use=[]
    for w,pt,dr in lines:
        dr=dr/np.hypot(*dr)
        if any(abs(dr@d2)>.995 and abs((pt-p2)@np.array([-d2[1],d2[0]]))<.55 for p2,d2 in use): continue
        use.append((pt,dr)); 
        if len(use)>=int(46*detail): break
    parts=[poly0.boundary]+[longline(pt,dr).intersection(poly0.buffer(.05)) for pt,dr in use]
    cells=[g for g in polygonize(unary_union(parts)) if poly0.contains(g.representative_point()) and g.area>.02]
    if not cells: return None
    # score each cell against each plane on its own points
    E=np.abs(np.stack([ev(pl,p)-p[:,2] for pl in PL])); E=np.minimum(E,1.2); tr=shapely.STRtree(cells); own=np.full(len(p),-1); a,b=tr.query(shapely.points(p[:,:2]),predicate='within'); own[a]=b
    n,kp=len(cells),len(PL); C=np.zeros((n,kp)); cnt=np.zeros(n)
    for t in range(n):
        m=own==t; cnt[t]=m.sum()
        if m.any(): C[t]=E[:,m].sum(1)
        else: C[t]=0
    low=np.stack([ev(pl,np.array([[g.representative_point().x,g.representative_point().y] for g in cells])) for pl in PL],1); C+=np.where((low<1.8)|(low>p[:,2].max()+1.),50,0)
    nbr=[[] for _ in range(n)]; a,b=tr.query(cells,predicate='intersects')
    for i,j in zip(a,b):
        if i<j:
            L=cells[i].boundary.intersection(cells[j].boundary).length
            if L>.05: nbr[i].append((j,L)); nbr[j].append((i,L))
    near=cKDTree(p[A,:2]); L0=lab[A][near.query([[g.representative_point().x,g.representative_point().y] for g in cells])[1]]; X=np.where(cnt>2,C.argmin(1),L0)
    for _ in range(12):
        ch=0
        for i in np.argsort(-cnt):
            s=C[i].copy()
            for j,L in nbr[i]: s+=.34*L; s[X[j]]-=.34*L
            k=int(s.argmin()); ch+=k!=X[i]; X[i]=k
        if not ch: break
    for _ in range(4): # slivers and specks join the neighbour they share most edge with
        ch=0
        for k in set(X):
            I=[i for i in range(n) if X[i]==k]; u=unary_union([cells[i].buffer(1e-4,join_style=2) for i in I])
            for g in (u.geoms if u.geom_type=='MultiPolygon' else [u]):
                if g.area>3.5 and not g.buffer(-.55).is_empty: continue
                J=[i for i in I if g.contains(cells[i].representative_point())]; sc={}
                for i in J:
                    for j,L in nbr[i]:
                        if X[j]!=k: sc[X[j]]=sc.get(X[j],0)+L
                if sc: v=max(sc,key=sc.get); X[J]=v; ch+=1
        if not ch: break
    res=[]
    for k in set(X):
        u=unary_union([cells[i].buffer(1e-4,join_style=2) for i in range(n) if X[i]==k])
        for g in (u.geoms if u.geom_type=='MultiPolygon' else [u]):
            res.append((g,PL[k]))
    # what the planes do not explain: chimneys and rooftop units, as small boxes
    h=p[:,2].copy(); hit=own>=0; r=np.zeros(len(p)); r[hit]=p[hit,2]-np.array([ev(PL[X[own[i]]],p[i:i+1])[0] for i in np.flatnonzero(hit)])
    err=np.median(np.abs(r[hit])); rms=float(np.mean(np.minimum(np.abs(r[hit]),1.)))
    bx=[]; U=np.flatnonzero((r>.55)&(r<9)); 
    if len(U)>2:
        t=cKDTree(p[U,:2]); seen=np.zeros(len(U),bool)
        for a in range(len(U)):
            if seen[a]: continue
            st=[a]; seen[a]=True; g=[]
            while st:
                b=st.pop(); g.append(b)
                for d in t.query_ball_point(p[U[b],:2],1.05):
                    if not seen[d]: seen[d]=True; st.append(d)
            if len(g)<3: continue
            q=p[U[g]]; a1,a2=q[:,:2]@ux,q[:,:2]@uy; w1,w2=np.ptp(a1)+.5,np.ptp(a2)+.5
            if max(w1,w2)>16 or len(g)/(w1*w2)<.9: continue
            ce=ux*(a1.max()+a1.min())/2+uy*(a2.max()+a2.min())/2; top=np.percentile(q[:,2],80); bx.append([ce[0],ce[1],w1,w2,top-np.median(r[U[g]])-.3 if 0 else float(q[:,2].mean()-r[U[g]].mean()),top])
    return dict(faces=res,org=(c.x,c.y),z0=z0,ang=ang,boxes=bx,err=err,rms=rms,np=len(p),planes=kp,lines=len(use),pts=p,lab=lab)
if __name__=='__main__':
    import cv2
    ids=[int(a) for a in sys.argv[1].split(',')]
    from look import orth as _o
    orth=lambda x0,y0,x1,y1,*a:_o(x0*(1-.00163)+.974,y0*1.00333-.779,x1*(1-.00163)+.974,y1*1.00333-.779,*a)
    rows=[]
    for i in ids:
        b=D['b'][i]; poly=Polygon(b['o'],b.get('hl') or []).buffer(0); r=rebuild(poly); print(i,b['n'],b['h'],'->',r and (round(r['err'],3),round(r['rms'],3),r['np'],r['planes'],r['lines'],len(r['faces']),len(r['boxes'])))
        if not r: continue
        x0,y0,x1,y1=poly.buffer(4).bounds; s=700/max(x1-x0,y1-y0); w,h=int((x1-x0)*s),int((y1-y0)*s); o=cv2.cvtColor(np.array(orth(x0,y0,x1,y1,w,h,'t.png')),cv2.COLOR_RGB2BGR); o2=o.copy(); m=np.full_like(o,40)
        f=lambda c:np.array([[(x+r['org'][0]-x0)*s,(y1-y-r['org'][1])*s] for x,y in c],np.int32)
        H=max(pl[2] for _,pl in r['faces'])
        for g,pl in r['faces']:
            sh=.75+.45*(-pl[0]*-.6+-pl[1]*.5)/math.hypot(1,*pl[:2]); z=ev(pl,np.array([[g.centroid.x,g.centroid.y]]))[0]; col=np.clip(np.array([235-z*2,120+z*3.4,70+z*6])*sh,0,255); cv2.fillPoly(m,[f(g.exterior.coords)]+[f(q.coords) for q in g.interiors],col.tolist()); cv2.polylines(o2,[f(g.exterior.coords)],1,(0,230,255),1); cv2.polylines(m,[f(g.exterior.coords)],1,(255,255,255),1)
        for cx,cy,a,b_,z,t in r['boxes']:
            u=np.array([math.cos(r['ang']),math.sin(r['ang'])]);v=np.array([-u[1],u[0]]); cv2.polylines(o2,[f([np.array([cx,cy])+u*a/2*i1+v*b_/2*i2 for i1,i2 in((-1,-1),(1,-1),(1,1),(-1,1))])],1,(80,80,255),1)
        c=np.zeros((720,1410,3),np.uint8); c[:h,:w]=o2[:720]; c[:h,705:705+w]=m[:720]; rows.append(c)
    R=[np.hstack(rows[i:i+2]) if i+1<len(rows) else np.hstack([rows[i],rows[i]*0]) for i in range(0,len(rows),2)]; im=np.vstack(R); cv2.imwrite('r.jpg',cv2.resize(im,None,fx=.68,fy=.68,interpolation=cv2.INTER_AREA))
