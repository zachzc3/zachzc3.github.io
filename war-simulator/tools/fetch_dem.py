"""Fetch real elevation (AWS Terrain Tiles, Terrarium encoding) for each battle box
and save a compact grid (meters) as JSON for the game. Usage: python3 fetch_dem.py OUTDIR"""
import math, io, json, sys, os, urllib.request
import numpy as np
from PIL import Image

BATTLES = {
  # name: (lat_min, lat_max, lon_min, lon_max, zoom, cell_m)
  "gettysburg": (39.788, 39.828, -77.258, -77.222, 14, 20),
  "waterloo":   (50.655, 50.698, 4.375, 4.455, 14, 25),
  "austerlitz": (49.088, 49.188, 16.690, 16.805, 13, 50),
  "cannae": (41.282, 41.332, 16.094, 16.162, 14, 25),
  "gaugamela": (36.535, 36.589, 43.415, 43.482, 14, 25),
  "hastings": (50.895, 50.930, 0.462, 0.512, 14, 20),
  "crecy": (50.238, 50.278, 1.865, 1.925, 14, 20),
  "agincourt": (50.445, 50.485, 2.112, 2.162, 14, 20),
  "blenheim": (48.620, 48.675, 10.560, 10.660, 14, 30),
  "borodino": (55.492, 55.548, 35.770, 35.880, 13, 40),
  "antietam": (39.443, 39.497, -77.772, -77.722, 14, 25),
  "fredericksburg": (38.283, 38.315, -77.487, -77.448, 14, 20),
  "bullrun": (38.798, 38.848, -77.548, -77.498, 14, 25),
}
ONLY = None
CACHE = "/tmp/dem"
# The Lion's Mound at Waterloo was built in 1824-26 from soil of the ridge; flatten it.
FLATTEN = {"waterloo": [(50.6787, 4.4047, 140)]}

def tile(z, x, y):
    p = f"{CACHE}/{z}_{x}_{y}.png"
    if not os.path.exists(p):
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
        with urllib.request.urlopen(url, timeout=30) as r: open(p, "wb").write(r.read())
    a = np.asarray(Image.open(p).convert("RGB")).astype(np.float64)
    return a[:,:,0]*256 + a[:,:,1] + a[:,:,2]/256 - 32768

def ll2px(lat, lon, z):
    n = 2**z * 256
    x = (lon + 180) / 360 * n
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1+s)/(1-s)) / (4*math.pi)) * n
    return x, y

def build(name, la0, la1, lo0, lo1, z, cell):
    lat_c = (la0+la1)/2
    mx = 111320*math.cos(math.radians(lat_c)); my = 110950
    W = (lo1-lo0)*mx; H = (la1-la0)*my
    nx, ny = int(W//cell)+1, int(H//cell)+1
    x0, y0 = ll2px(la1, lo0, z); x1, y1 = ll2px(la0, lo1, z)
    tx0, ty0, tx1, ty1 = int(x0//256), int(y0//256), int(x1//256), int(y1//256)
    mosaic = np.zeros(((ty1-ty0+1)*256, (tx1-tx0+1)*256))
    for ty in range(ty0, ty1+1):
        for tx in range(tx0, tx1+1):
            mosaic[(ty-ty0)*256:(ty-ty0+1)*256, (tx-tx0)*256:(tx-tx0+1)*256] = tile(z, tx, ty)
    grid = np.zeros((ny, nx))
    for j in range(ny):
        lat = la1 - (j*cell)/my
        for i in range(nx):
            lon = lo0 + (i*cell)/mx
            px, py = ll2px(lat, lon, z)
            px -= tx0*256; py -= ty0*256
            ix, iy = int(px), int(py); fx, fy = px-ix, py-iy
            v = (mosaic[iy,ix]*(1-fx)*(1-fy) + mosaic[iy,ix+1]*fx*(1-fy) +
                 mosaic[iy+1,ix]*(1-fx)*fy + mosaic[iy+1,ix+1]*fx*fy)
            grid[j,i] = v
    # Remove modern earthworks that did not exist at the time of the battle
    for (flat_lat, flat_lon, r) in FLATTEN.get(name, []):
        cx = (flat_lon-lo0)*mx; cy = (la1-flat_lat)*my
        yy, xx = np.mgrid[0:ny, 0:nx]
        dist = np.hypot(xx*cell-cx, yy*cell-cy)
        ring = grid[(dist > r) & (dist < r+40)].mean()
        grid[dist <= r] = ring
    base = float(np.floor(grid.min()))
    vals = np.round((grid - base)*2).astype(int)  # half-meter steps
    return dict(name=name, bbox=[la0, la1, lo0, lo1], cell=cell, nx=nx, ny=ny,
                width=round(nx*cell), height=round(ny*cell), base=base, scale=0.5,
                data=vals.flatten().tolist()), grid

if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    only = sys.argv[2].split(",") if len(sys.argv) > 2 else None
    for k, v in BATTLES.items():
        if only and k not in only: continue
        d, g = build(k, *v)
        json.dump(d, open(f"{out}/{k}.json", "w"), separators=(",", ":"))
        im = ((g-g.min())/(g.max()-g.min())*255).astype(np.uint8)
        Image.fromarray(im).save(f"{out}/{k}_preview.png")
        print(k, d["nx"], d["ny"], "min", round(g.min()), "max", round(g.max()))
