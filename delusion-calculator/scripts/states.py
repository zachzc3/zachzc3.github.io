"""Make states.json, the outlines for the map, from us-atlas (npm us-atlas@3, states-albers-10m.json).
usage: states.py states-albers-10m.json states.json"""
import json, sys
t = json.load(open(sys.argv[1])); sx, sy = t['transform']['scale']; tx, ty = t['transform']['translate']
def thin(p, tol):                             # Douglas-Peucker; per shared border, so neighbours still meet
    if len(p) < 3: return p
    (ax, ay), (bx, by) = p[0], p[-1]; dx, dy = bx - ax, by - ay; L = (dx * dx + dy * dy) ** .5; best, at = 0, 0
    for i, (x, y) in enumerate(p[1:-1], 1):
        d = abs(dx * (ay - y) - dy * (ax - x)) / L if L else ((x - ax)**2 + (y - ay)**2) ** .5
        if d > best: best, at = d, i
    return [p[0], p[-1]] if best < tol else thin(p[:at + 1], tol)[:-1] + thin(p[at:], tol)
arcs = []
for a in t['arcs']:
    x = y = 0; p = []
    for dx, dy in a: x += dx; y += dy; p.append((x * sx + tx, y * sy + ty))
    arcs.append(thin(p, .45))
out = {}
for g in t['objects']['states']['geometries']:
    if int(g['id']) > 56: continue
    d = ''; polys = [g['arcs']] if g['type'] == 'Polygon' else g['arcs']; rings = []
    for poly in polys:
        for ring in poly:
            p = []
            for i in ring: q = arcs[i] if i >= 0 else arcs[~i][::-1]; p += q[1:] if p else q
            rings.append((abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))) / 2, p))
    rings.sort(key=lambda r: -r[0])
    for k, (area, p) in enumerate(rings):
        if k and area < 3: continue           # specks of island
        d += 'M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in p[:-1]) + 'Z'
    out['s' + g['id']] = d
assert len(out) == 51
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'), indent=0)
