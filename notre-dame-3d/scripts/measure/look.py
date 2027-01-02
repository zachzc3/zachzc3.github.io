import numpy as np,json,math,urllib.request,urllib.parse,io
from PIL import Image
S='https://di-ingov.img.arcgis.com/arcgis/rest/services/DynamicWebMercator/Indiana_Current_Imagery/ImageServer/'
k=1/math.cos(math.radians(41.703)); R=6378137; X=R*math.radians(-86.239); Y=R*math.log(math.tan(math.pi/4+math.radians(41.703)/2))
def orth(x0,y0,x1,y1,w,h,f):
    u=S+'exportImage?'+urllib.parse.urlencode(dict(bbox=f'{X+x0*k},{Y+y0*k},{X+x1*k},{Y+y1*k}',bboxSR=3857,imageSR=3857,size=f'{w},{h}',format='jpgpng',f='image',interpolation='RSP_BilinearInterpolation'))
    d=urllib.request.urlopen(u,timeout=60).read(); open(f,'wb').write(d); return Image.open(f).convert('RGB')
if __name__=='__main__':
    b=(-75,-55,85,65); a=orth(*b,1280,960,'o_main.png')
    P=np.load('p17.npy'); g=0.5; W=int((b[2]-b[0])/g); H=int((b[3]-b[1])/g); D=np.full((H,W),np.nan)
    m=(P[:,0]>b[0])&(P[:,0]<b[2])&(P[:,1]>b[1])&(P[:,1]<b[3])&(P[:,4]==1)&(P[:,2]<300)&(P[:,2]>200); q=P[m]; q=q[np.argsort(q[:,2])]
    D[((b[3]-q[:,1])/g).astype(int).clip(0,H-1),((q[:,0]-b[0])/g).astype(int).clip(0,W-1)]=q[:,2]
    from scipy import ndimage as ni; bad=np.isnan(D); i=ni.distance_transform_edt(bad,return_distances=False,return_indices=True); D=D[tuple(i)]
    gy,gx=np.gradient(D,g); sh=(0.6-gx*.5+gy*.5)/np.sqrt(1+gx**2+gy**2); c=np.clip((D-222)/45,0,1); im=np.clip(np.stack([sh*(.4+c),sh*(.5+.5*c),sh*(1-.5*c)],-1),0,1)
    d=Image.fromarray((im*255).astype('u1')).resize((1280,960),0); o=Image.new('RGB',(1280,1920)); o.paste(a,(0,0)); o.paste(d,(0,960)); o.save('main.jpg',quality=85); print('fill',1-bad.mean())
