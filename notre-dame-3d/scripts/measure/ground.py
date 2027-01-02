import numpy as np,cv2,json,math
from scipy import ndimage as ni
import roofs as R
o=np.load('ortho.npy');n=np.load('nir.npy'); ox,oy,s=-620,520,4
# data pixel (u,v) -> source pixel
M=np.array([[(1-.00163),0,((ox*(1-.00163)+.974)-ox)*s],[0,1.00333,(oy-(oy*1.00333-.779))*s]]); f=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP
O=cv2.warpAffine(o,M,(5280,5120),flags=f); N=cv2.warpAffine(n,M,(5280,5120),flags=f); np.save('ortho_d.npy',O)
q=2; W,H=2640,2560; o2=cv2.resize(O,(W,H),interpolation=cv2.INTER_AREA).astype('f4'); n2=cv2.resize(N,(W,H),interpolation=cv2.INTER_AREA).astype('f4')
nd=(n2-o2[...,0])/(n2+o2[...,0]+6); br=o2.mean(2)
pt=lambda c:np.array([[(x-ox)*q,(oy-y)*q] for x,y in c]); ip=lambda c:np.round(pt(c)*16).astype(np.int32)
# heights
F=R.F;G=R.G; c0,r0=((G[:,0]-ox)*1).astype(int).clip(0,1319),((oy-G[:,1])*1).astype(int).clip(0,1279); dt=np.full((1280,1320),np.nan); order=np.argsort(-G[:,2]); dt[r0[order],c0[order]]=G[order,2]
i=ni.distance_transform_edt(np.isnan(dt),return_distances=False,return_indices=True); dt=ni.median_filter(dt[tuple(i)],5)
hag=F[:,2]-dt[((oy-F[:,1])).astype(int).clip(0,1279),(F[:,0]-ox).astype(int).clip(0,1319)]
bm=np.zeros((H,W),'u1')
for b in R.D['b']: cv2.fillPoly(bm,[ip(b['o'])],255,shift=4)
bd=cv2.dilate(bm,np.ones((5,5),'u1'))
# ---- trees
g=.5; CW,CH=2640,2560; ch=np.zeros((CH,CW),'f4'); m=(hag>2)&(hag<34)&(F[:,3]!=2)&(F[:,5]>=1); u=((F[:,0]-ox)/g).astype(int).clip(0,CW-1); v=((oy-F[:,1])/g).astype(int).clip(0,CH-1)
np.maximum.at(ch,(v[m],u[m]),hag[m]); ch[bd>0]=0; occ=(ch>0).astype('f4'); dens=ni.gaussian_filter(occ,2.2); cs=ni.gaussian_filter(ch,2.0)/np.maximum(ni.gaussian_filter(occ,2.0),.05); cs[dens<.12]=0
k=np.array([[a*a+b*b<=25 for a in range(-5,6)] for b in range(-5,6)]); pk=(cs==ni.maximum_filter(cs,footprint=k))&(cs>3.2); ys,xs=np.nonzero(pk)
lb,_=ni.label(pk); from scipy.spatial import cKDTree
tp=np.c_[xs,ys]; mm=np.argwhere((ch>1.5)&(dens>.12)); t=cKDTree(tp); d,own=t.query(np.c_[mm[:,1],mm[:,0]]); ok=d<16; area=np.bincount(own[ok],minlength=len(tp)); q90=np.zeros(len(tp)); rd=np.zeros(len(tp))
so=np.argsort(own[ok]); oo=own[ok][so]; dd=d[ok][so]; zz=ch[mm[ok][:,0],mm[ok][:,1]][so]; sp=np.searchsorted(oo,np.arange(len(tp)+1))
for a in range(len(tp)):
    if sp[a+1]-sp[a]>=5: q90[a]=np.percentile(zz[sp[a]:sp[a+1]],95); rd[a]=np.percentile(dd[sp[a]:sp[a+1]],82)*g
GT=cKDTree(G[:,:2]); AT=cKDTree(F[:,:2]); tr=[]
for a,(x,y) in enumerate(tp):
    X_,Y_=ox+x*g+.25,oy-y*g-.25
    if q90[a]<3.5 or rd[a]<.9: continue
    r=max(1.5,rd[a]*.75); gn=len(GT.query_ball_point([X_,Y_],r)); al=max(1,len(AT.query_ball_point([X_,Y_],r))); w=int(r*q*.7)+1; gg=nd[max(0,y-w):y+w+1,max(0,x-w):x+w+1]; con=int(gn/al<.3 and np.median(gg)>.12)
    tr.append([round(float(X_),1),round(float(Y_),1),round(float(q90[a]),1),round(float(min(rd[a]*1.12,9)),1),con])
print('trees',len(tr),'evergreen',sum(t[4] for t in tr),'h',np.percentile([t[2] for t in tr],[10,50,90]),'r',np.percentile([t[3] for t in tr],[10,50,90])); json.dump(tr,open('trees.json','w'),separators=(',',':'))
# ---- paving: no living plants under it. bare trees blur it, so fill with the map's own paths
veg=ni.median_filter(nd,5); tall=cv2.dilate((cs>3).astype('u1'),np.ones((3,3),'u1'))>0
osw=np.zeros((H,W),'u1')
for a in R.D['lines']['foot']+R.D['lines']['road']: cv2.polylines(osw,[ip(a['p'])],0,255,int((9 if a in R.D['lines']['road'] else 5)*q),shift=4)
pa=np.zeros((H,W),'u1')
for a in R.D['areas']['pave']: cv2.fillPoly(pa,[ip(a['o'])],255,shift=4)
pv=((veg<.055)&((br>64)|((osw>0)&(br>30))|((pa>0)&(br>30)))).astype('u1'); rough=ni.generic_gradient_magnitude(br,ni.sobel); tx=ni.uniform_filter(np.abs(br-ni.uniform_filter(br,5)),7)
sand=(o2[...,0]-o2[...,2])/(br+4); mulch=(sand>.30)&(veg<.1); pv[mulch]=0
pv=cv2.morphologyEx(pv,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(3,3))); pv=cv2.morphologyEx(pv,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(5,5)))
osm=np.zeros((H,W),'u1'); print({k:(len(v),v[0].keys()) for k,v in R.D['lines'].items() if v})
for a in R.D['lines'].get('path',[])+R.D['lines'].get('foot',[]): cv2.polylines(osm,[ip(a['p'])],0,255,int(2.2*q),shift=4,lineType=cv2.LINE_AA)
# drop dark leaf-litter blobs: paving must be bright for its surroundings or connect to a mapped path/road
lab,nn=ni.label(pv); sz=np.bincount(lab.ravel()); mean=ni.mean(br,lab,np.arange(nn+1)); link=np.zeros(nn+1,bool); link[np.unique(lab[osm>0])]=True; keep=((sz>60)&link)|((sz>240)&(mean>75)); keep[0]=False; pv=keep[lab]
pv=pv|(osm>100); nb=ni.distance_transform_edt(bd>0,return_distances=False,return_indices=True); pv=np.where(bd>0,pv[tuple(nb)],pv)
wa=np.zeros((H,W),'u1')
for a in R.D['areas']['water']: cv2.fillPoly(wa,[ip(a['o'])],255,shift=4)
S=cv2.GaussianBlur(pv.astype('f4')*255,(0,0),1.1)
asph=cv2.GaussianBlur(((br/ (1e-3+1))*1.0).astype('f4'),(0,0),5); con=np.clip((cv2.GaussianBlur(np.where(pv,sand,0).astype('f4'),(0,0),3)/np.maximum(cv2.GaussianBlur(pv.astype('f4'),(0,0),3),.05)-.05)/.13,0,1)
bed=cv2.GaussianBlur((mulch&(wa==0)&(bm==0)).astype('f4'),(0,0),1.2)*255
skip=wa.copy()
for a in R.D['areas']['sport']: cv2.fillPoly(skip,[ip(a['o'])],255,shift=4)
skip[:3]=skip[-3:]=255; skip[:,:3]=skip[:,-3:]=255
from PIL import Image
Image.fromarray(np.dstack([bed.clip(0,255),con*255,S]).astype('u1')).save('ground.webp',quality=82,method=6); Image.fromarray(skip).resize((1320,1280)).save('skip.webp',quality=70)
v=np.dstack([bed*.4,S*.7,S]).clip(0,255).astype('u1')
for t in tr: cv2.circle(v,(int((t[0]-ox)*q),int((oy-t[1])*q)),max(2,int(t[3]*q)),(255,200,0) if t[4] else (0,200,0),1)
a=np.clip(o2[...,::-1]*1.4,0,255).astype('u1'); w=(slice(980,1880),slice(900,1900)); cv2.imwrite('g.jpg',np.hstack([a[w],v[w]]))
