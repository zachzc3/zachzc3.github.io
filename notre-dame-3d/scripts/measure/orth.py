# 25 cm aerial photo + near-infrared for the whole core, in tiles
import numpy as np,concurrent.futures as cf,urllib.parse,urllib.request,io,math
from PIL import Image
from look import S,X,Y,k
x0,y1,px=-620,520,4; W,H=1320,1280; T=330
def g(a):
    i,j,bands=a; u=S+'exportImage?'+urllib.parse.urlencode(dict(bbox=f'{X+(x0+i*T)*k},{Y+(y1-(j+1)*T)*k},{X+(x0+(i+1)*T)*k},{Y+(y1-j*T)*k}',bboxSR=3857,imageSR=3857,size=f'{T*px},{T*px}',format='png',f='image',bandIds=bands))
    for t in range(3):
        try: return a,np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u,timeout=70).read())).convert('RGB'))
        except Exception as e: err=e
    print(a,err); return a,np.zeros((T*px,T*px,3),'u1')
jobs=[(i,j,b) for i in range(4) for j in range(4) for b in('0,1,2','3,0,1')]
A={b:np.zeros((4*T*px,4*T*px,3),'u1') for b in('0,1,2','3,0,1')}
with cf.ThreadPoolExecutor(8) as ex:
    for (i,j,b),im in ex.map(g,jobs): A[b][j*T*px:(j+1)*T*px,i*T*px:(i+1)*T*px]=im
np.save('ortho.npy',A['0,1,2'][:H*px]); np.save('nir.npy',A['3,0,1'][:H*px,:,0]); print(A['0,1,2'].mean((0,1)),A['3,0,1'].mean((0,1)))
