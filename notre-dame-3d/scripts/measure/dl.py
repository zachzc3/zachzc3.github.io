# fetch every ept tile over campus. data frame: x east, y north in metres from 41.703,-86.239
import json,math,sys,io,urllib.request,concurrent.futures as cf,numpy as np,laspy
name,out,maxd=sys.argv[1],sys.argv[2],int(sys.argv[3]); base=f'https://usgs-lidar-public.s3.amazonaws.com/{name}/'
lat,lon=41.703,-86.239; R=6378137; X=R*math.radians(lon); Y=R*math.log(math.tan(math.pi/4+math.radians(lat)/2)); k=1/math.cos(math.radians(lat))
box=(-620,-760,700,520); q=(X+box[0]*k,Y+box[1]*k,X+box[2]*k,Y+box[3]*k)
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(base+u,timeout=40).read()
        except Exception as e: err=e
    raise err
ep=json.loads(get('ept.json')); B=ep['bounds']; W=B[3]-B[0]
def hit(key):
    d,x,y,z=map(int,key.split('-')); s=W/2**d; x0=B[0]+x*s; y0=B[1]+y*s; return x0<q[2] and x0+s>q[0] and y0<q[3] and y0+s>q[1]
keys=[]; seen=set()
def walk(root):
    todo=[root]
    while todo:
        new=[]
        with cf.ThreadPoolExecutor(16) as ex:
            for h in ex.map(lambda r:json.loads(get(f'ept-hierarchy/{r}.json')),todo):
                for a,n in h.items():
                    if not hit(a) or int(a.split('-')[0])>maxd: continue
                    if n==-1:
                        if a not in seen: seen.add(a); new.append(a)
                    elif n>0: keys.append(a)
        todo=new
walk('0-0-0-0'); keys=sorted(set(keys)); print(name,'tiles',len(keys),'maxdepth',max(int(a.split('-')[0]) for a in keys),flush=True)
def tile(a):
    l=laspy.read(io.BytesIO(get(f'ept-data/{a}.laz'))); x,y,z=np.asarray(l.x),np.asarray(l.y),np.asarray(l.z); m=(x>=q[0])&(x<=q[2])&(y>=q[1])&(y<=q[3])
    return np.c_[(x[m]-X)/k,(y[m]-Y)/k,z[m],np.asarray(l.classification)[m],np.asarray(l.return_number)[m],np.asarray(l.number_of_returns)[m]].astype('f4')
with cf.ThreadPoolExecutor(24) as ex: P=np.concatenate(list(ex.map(tile,keys)))
np.save(out,P); a=(box[2]-box[0])*(box[3]-box[1]); print(name,P.shape,'pts/m2',len(P)/a,'z',P[:,2].min(),np.median(P[:,2]),P[:,2].max()); u,c=np.unique(P[:,3],return_counts=True); print(dict(zip(u,c)))
