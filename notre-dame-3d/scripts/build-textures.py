"""Bakes the photo textures in tex/ from CC0 scans. Needs Pillow and numpy.

Usage: python3 build-textures.py SRC OUT
SRC/src holds 1k JPGs from polyhaven.com: brick_wall_11, roof_slates_03, asphalt_04,
concrete_floor_worn_001, japanese_zelkova_bark (diff, and nor_gl where used below).
SRC/leafs holds unzipped 1K-JPG sets from ambientcg.com: Grass004, LeafSet010, 016, 019, 024, 028.

"Detail" maps are divided by their own average and stored at half scale, so the page can
multiply them by any wall or ground colour (0.5 grey = no change).
Leaf maps are packed as R = brightness, G = opacity, B = per-leaf random.
"""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
random.seed(7)
ph = lambda n: Image.open(f'{SRC}/src/{n}.jpg').convert('RGB')
acg = lambda n, k: Image.open(f'{SRC}/leafs/{n}/{n}_1K-JPG_{k}.jpg')

def detail(im, size, sat=1.0, flatten=0, contrast=1.0):
    a = np.asarray(im.resize((size, size), Image.LANCZOS)).astype(float) / 255
    a = a ** 2.2
    if flatten:  # remove large stains that would show as a repeating pattern
        t = np.tile(a, (3, 3, 1))
        b = np.asarray(Image.fromarray((np.clip(t, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(flatten)))[size:2*size, size:2*size] / 255
        a = a / np.maximum(b, 0.01) * a.mean((0, 1))
    a = a / a.mean((0, 1))
    g = a.mean(2, keepdims=True)
    a = g + (a - g) * sat
    a = 1 + (a - 1) * contrast
    return Image.fromarray((np.clip(a * 0.5, 0, 1) * 255).astype('uint8'))

def save(im, name, q=82):
    im.save(f'{OUT}/{name}.webp', quality=q, method=6)

save(detail(ph('brick_wall_11_diff'), 1024, 0.7, 90), 'brick')
save(ph('brick_wall_11_nor_gl'), 'brick_n', 80)
box = (0, 72, 1024, 72 + 36 * 24)
save(detail(ph('roof_slates_03_diff').crop(box), 1024, 0.8, 120), 'slate', 78)
save(ph('roof_slates_03_nor_gl').crop(box).resize((512, 512), Image.LANCZOS), 'slate_n', 80)
save(detail(ph('asphalt_04_diff'), 512, 0.4, 40), 'asphalt')
save(detail(ph('concrete_floor_worn_001_diff'), 512, 0.5, 60, 1.3), 'concrete')
save(detail(ph('japanese_zelkova_bark_diff'), 512, 0.45, 60), 'bark')
save(ph('japanese_zelkova_bark_nor_gl').resize((512, 512), Image.LANCZOS), 'bark_n', 80)
save(detail(acg('Grass004', 'Color').convert('RGB'), 1024, 0.35, 60, 0.75), 'grass', 76)
save(acg('Grass004', 'NormalGL').convert('RGB').resize((512, 512), Image.LANCZOS), 'grass_n', 76)

def cut(name, cols, rows):
    """split a leaf sheet into (brightness, opacity) cutouts, all pointing up"""
    c = np.asarray(acg(name, 'Color').convert('RGB')).astype(float).max(2)
    o = acg(name, 'Opacity').convert('L')
    out = []
    w, h = o.size[0] // cols, o.size[1] // rows
    for j in range(rows):
        for i in range(cols):
            b = (i * w, j * h, (i + 1) * w, (j + 1) * h)
            op = o.crop(b)
            m = np.asarray(op) > 128
            if m.mean() < 0.04: continue
            g = c[b[1]:b[3], b[0]:b[2]]
            g = np.clip(g / max(1, g[m].mean()) * 190, 0, 255)
            bb = op.point(lambda v: 255 * (v > 100)).getbbox()
            out.append((Image.fromarray(g.astype('uint8')).crop(bb), op.crop(bb)))
    return out

def spray(leaves, size, n, leaf, rad=0.46, twigs=7):
    """a dense, irregular clump of real leaves on thin twigs"""
    R = Image.new('L', (size, size), 150); G = Image.new('L', (size, size), 0); B = Image.new('L', (size, size), 128)
    dr, dg = ImageDraw.Draw(R), ImageDraw.Draw(G)
    c = size / 2
    ends = []
    for k in range(twigs):
        a = k / twigs * 6.283 + random.uniform(-.35, .35); L = size * random.uniform(.25, .43)
        p = (c, c); q = (c + math.cos(a) * L, c + math.sin(a) * L)
        dr.line([p, q], fill=60, width=3); dg.line([p, q], fill=255, width=3); ends.append((a, L))
    for i in range(n):
        f = i / n
        a, L = random.choice(ends)
        r = L * math.sqrt(random.random()) * 1.12; a += random.gauss(0, .13)
        x, y = c + math.cos(a) * r, c + math.sin(a) * r
        if math.hypot(x - c, y - c) > size * rad - leaf * .5: continue
        g, o = random.choice(leaves)
        s = leaf * random.uniform(.75, 1.2) / max(g.size)
        # foreshorten some leaves so they don't all face the viewer
        sz = (max(3, int(g.size[0] * s * random.uniform(.5, 1))), max(3, int(g.size[1] * s)))
        rot = -math.degrees(a) - 90 + random.gauss(0, 45)
        g2 = g.resize(sz, Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC)
        o2 = o.resize(sz, Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC)
        k = (.40 + .75 * f) * random.uniform(.8, 1.2)  # lower layers sit in shade
        g2 = g2.point(lambda v: min(255, int(v * k)))
        at = (int(x - g2.size[0] / 2), int(y - g2.size[1] / 2))
        R.paste(g2, at, o2); G.paste(255, at, o2); B.paste(random.randrange(256), at, o2)
    return R, G, B

def atlas(cells, n, size):
    im = Image.new('RGB', (n * size, n * size))
    for i, ch in enumerate(cells): im.paste(Image.merge('RGB', ch), (i % n * size, i // n * size))
    return im

maple, oak, beech = cut('LeafSet010', 2, 2), cut('LeafSet016', 3, 2), cut('LeafSet024', 3, 3)
save(atlas([spray(maple, 512, 620, 36, twigs=9), spray(maple, 512, 520, 40, twigs=8), spray(beech, 512, 700, 30, twigs=10), spray(oak, 512, 600, 36, twigs=9)], 2, 512), 'leaves', 84)

# evergreen sprays: the three scanned twigs laid out in a flat fan
con = cut('LeafSet019', 1, 3)
def fan(size):
    R = Image.new('L', (size, size), 90); G = Image.new('L', (size, size), 0); B = Image.new('L', (size, size), 128)
    for i in range(34):
        f = i / 34; g, o = random.choice(con)
        L = size * random.uniform(.30, .44); s = L / g.size[0]
        sz = (int(L), max(4, int(g.size[1] * s)))
        side = random.choice([-1, 1]); deg = random.uniform(15, 65) * side
        y = size * (.98 - .84 * random.random())
        # twigs in the scan point left; turn them to grow up and out from the middle stem
        rot = -90 - deg
        g2 = g.resize(sz, Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC); o2 = o.resize(sz, Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC)
        cx = size / 2 + math.sin(math.radians(deg)) * L * .5; cy = y - math.cos(math.radians(deg)) * L * .5
        k = .5 + .6 * f; g2 = g2.point(lambda v: min(255, int(v * k)))
        at = (int(cx - g2.size[0] / 2), int(cy - g2.size[1] / 2))
        R.paste(g2, at, o2); G.paste(255, at, o2); B.paste(random.randrange(256), at, o2)
    return R, G, B
save(atlas([fan(512)], 1, 512), 'needles', 84)

# single fallen maple leaves in full colour
o = acg('LeafSet028', 'Opacity').convert('L'); col = acg('LeafSet028', 'Color').convert('RGB')
m = Image.merge('RGBA', (*col.split(), o)).resize((512, 512), Image.LANCZOS)
m.save(f'{OUT}/fallen.webp', quality=82, method=6, exact=True)

# clouds lifted out of a sky panorama (polyhaven kloofendal_48d_partly_cloudy_puresky, tonemapped JPG as src/sky.jpg):
# R = cloud brightness, G = cloud opacity. Blue sky is where blue far outweighs red. Only the upper half is kept.
Image.MAX_IMAGE_PIXELS = None
s = Image.open(f'{SRC}/src/sky.jpg').convert('RGB'); s = s.resize((4096, 2048), Image.LANCZOS).crop((0, 0, 4096, 1024))
a = (np.asarray(s).astype(float) / 255) ** 2.2
ratio = a[..., 0] / np.maximum(a[..., 2], 1e-3)
row = np.percentile(ratio, 12, axis=1)[:, None]  # clear-sky ratio at this height
op = np.clip((ratio - row * 1.12) / np.maximum(0.72 - row * 1.12, 0.12), 0, 1); op = op * op * (3 - 2 * op)
lum = a.mean(2); lum = np.clip((lum / 0.95), 0, 1) ** (1 / 2.2)
sy, sx = np.unravel_index(np.asarray(s.convert('L').filter(ImageFilter.GaussianBlur(12))).argmax(), (1024, 4096))
print('sun at u', sx / 4096, 'elevation', 90 - sy / 1024 * 90)
save(Image.fromarray((np.dstack([lum, op, op * 0]) * 255).astype('uint8')), 'clouds', 86)
