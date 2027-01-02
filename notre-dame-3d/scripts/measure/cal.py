import numpy as np,json,math,shapely,sys
from shapely.geometry import Polygon
import roofs as R
def off(poly):
    c=poly.centroid; r=max(math.hypot(x-c.x,y-c.y) for x,y in poly.exterior.coords)+9; q=R.F[np.array(R.FT.query_ball_point([c.x,c.y],r))]; hi=np.where(q[:,2]>R.ground(poly)+2.5,1.,-1.); ins=poly.buffer(-.2); best=(-1e9,)
    for dx in np.arange(-5,5.1,.5):
        for dy in np.arange(-5,5.1,.5):
            s=(hi*shapely.contains_xy(ins,q[:,0]-dx,q[:,1]-dy)).sum()
            if s>best[0]: best=(s,dx,dy)
    return best[1:]
T=[]
for b in R.D['b']:
    if b['c'] in('near','smc','fut') or b['A']<900 or b['k']!='bld' or not(-560<b['x']<640 and -700<b['y']<460) or (b['yr'] or 0)>2016: continue
    T.append((b['x'],b['y'],*off(Polygon(b['o']).buffer(0))))
T=np.array(T); 
for ax,nm in((0,'x'),(1,'y')):
    a=T[:,ax];d=T[:,2+ax]; m=np.ones(len(a),bool)
    for _ in range(5): c=np.polyfit(a[m],d[m],1); r=d-np.polyval(c,a); m=np.abs(r)<max(1.,1.5*np.std(r[m]))
    print(nm,c,m.sum(),len(a),np.std(r[m]))
