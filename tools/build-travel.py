#!/usr/bin/env python3
"""Makes js/data/travel.js: how many people travel between each pair of places, by every means of travel.

Usage: python3 tools/build-travel.py WORKDIR   (needs pandas, numpy, pyshp, shapely, pyproj)
WORKDIR holds these, unzipped:
  from https://nhts.ornl.gov/od/assets/data/   2022_Passenger_OD_Annual.zip, NextGen_OD_Zone_ESRI_11152022.zip
  from https://www.fhwa.dot.gov/policyinformation/analysisframework/docs/   2008Rail.zip 2008Air.zip 2008Bus.zip 2008Autobiz.zip 2008Autononbiz.zip
  counties-10m.json from the npm package us-atlas 3.0.0
Then run tools/build-network.js.
"""
import json, math, os, re, sys
import numpy as np, pandas as pd, shapefile
from pyproj import Proj
from shapely.geometry import Point, Polygon, shape
from shapely.strtree import STRtree

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
work = sys.argv[1]
def find(name): return next(os.path.join(d, name) for d, _, fs in os.walk(work, followlinks=True) if name in fs)
CANADA = {'MTR', 'TOR', 'VAC', 'WDS', 'SHB', 'SRN', 'LON', 'KIT'}

# stations: the map's equal-area positions back to longitude and latitude, using eight stations with known positions
stations = {m[0]: (m[1], float(m[2]), float(m[3]), int(m[4])) for m in re.findall(r'"([A-Z]{3})": \["([^"]*)",([\d.]+),([\d.]+),(\d)\]', open(os.path.join(root, 'js/data/map.js')).read())}
known = dict(BOS=(-71.06, 42.35), WAS=(-77.01, 38.90), MIA=(-80.26, 25.85), CHI=(-87.64, 41.88), NOL=(-90.08, 29.95), DEN=(-105.00, 39.75), SEA=(-122.33, 47.60), LAX=(-118.24, 34.06))
pr = Proj('+proj=aea +lat_1=29.5 +lat_2=45.5 +lon_0=-96 +lat_0=37 +R=6371000')
B = np.array([[stations[c][1], stations[c][2], 1] for c in known]); A = np.array([pr(*known[c]) for c in known])
M = np.linalg.lstsq(B, A, rcond=None)[0]
where = {c: pr(*(np.array([v[1], v[2], 1]) @ M), inverse=True) for c, v in stations.items()}

# zones: a metro area is one place even when a state line splits it
r = shapefile.Reader(find('NextGen_Zone_0825.shp')); ids, shapes = [], []
for s in r.shapeRecords(): ids.append(s.record['zone_id']); shapes.append(shape(s.shape.__geo_interface__).buffer(0))
tree = STRtree(shapes)
def place(z): return z if z.startswith('R') else z[:5]
def zone(lon, lat, far):
    p = Point(lon, lat); hit = [k for k in tree.query(p) if shapes[k].contains(p)]; k = hit[0] if hit else tree.nearest(p)
    return place(ids[k]) if shapes[k].distance(p) <= far else None
at = {c: zone(*where[c], .15) for c in stations if c not in CANADA}
at = {c: z for c, z in at.items() if z}

# counties to zones, by a point inside each county
j = json.load(open(find('counties-10m.json'))); sc, tr = j['transform']['scale'], j['transform']['translate']; arcs = []
for a in j['arcs']:
    x = y = 0; o = []
    for dx, dy in a: x += dx; y += dy; o.append((x * sc[0] + tr[0], y * sc[1] + tr[1]))
    arcs.append(o)
def ring(ix):
    o = []
    for i in ix: a = arcs[i] if i >= 0 else arcs[~i][::-1]; o += a if not o else a[1:]
    return o
county, middle = {}, {}
for g in j['objects']['counties']['geometries']:
    rings = [ring(p[0]) for p in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs'])]; polys = [Polygon(x).buffer(0) for x in rings if len(x) > 3]
    if not polys: continue
    q = max(polys, key=lambda p: p.area).representative_point(); z = zone(q.x, q.y, .3)
    if z: county[int(g['id'])] = z; middle[int(g['id'])] = (q.x, q.y)

# travel between places a year: 2022 trips of 50 miles or more, and 2008 trips by every mode
def pairs(o, d, v):
    q = pd.DataFrame({'o': o, 'd': d, 'v': np.asarray(v, float)}).dropna(); q = pd.concat([q, q.rename(columns={'o': 'd', 'd': 'o'})]); q = q[q.o <= q.d].copy()
    q.loc[q.o == q.d, 'v'] /= 2
    return q.groupby(['o', 'd']).v.sum().to_dict()
far = ['distance_50_75', 'distance_75_100', 'distance_100_150', 'distance_150_300', 'distance_gt300']
n = pd.read_csv(find('2022_Passenger_OD_Annual_Data.csv'), usecols=['origin_zone_id', 'destination_zone_id'] + far)
N = pairs(n.origin_zone_id.map(place), n.destination_zone_id.map(place), n[far].sum(axis=1)); T, size = {}, {}
for f in ('2008Rail', '2008Air', '2008Bus', '2008AutoBiz', '2008AutoNonbiz'):
    d = pd.read_csv(find(f + '.csv'), header=None, names=['o', 'd', 't'])
    if 'Auto' in f:
        for k, v in d.groupby('o').t.sum().items(): size[int(k)] = size.get(int(k), 0) + v
    for k, v in pairs(d.o.map(county), d.d.map(county), d.t).items(): T[k] = T.get(k, 0) + v

# each station's share of its place: by map importance in a metro area, by nearby counties in a rural zone
share, by = {}, {}
for c, z in at.items(): by.setdefault(z, []).append(c)
for z, cs in by.items():
    if not z.startswith('R'):
        w = {c: {1: 10, 2: 3}.get(stations[c][3], 1) for c in cs}; t = sum(w.values()); share.update({c: w[c] / t for c in cs}); continue
    total = sum(size.get(k, 0) for k, v in county.items() if v == z) or 1; share.update({c: .02 for c in cs}); used = set()
    for k, v in county.items():
        if v != z: continue
        d, c = min((math.hypot((middle[k][0] - where[c][0]) * 53, (middle[k][1] - where[c][1]) * 69), c) for c in cs)
        if d < 40: share[c] += size.get(k, 0) / total; used.add(k)
    for c in cs:   # in the big western counties the middle can be further off: a station always has its nearest county
        k = min((k for k in county if county[k] == z), key=lambda k: math.hypot((middle[k][0] - where[c][0]) * 53, (middle[k][1] - where[c][1]) * 69))
        if k not in used: share[c] += size.get(k, 0) / total; used.add(k)

K, places = .14, sorted(by); ix = {z: i for i, z in enumerate(places)}; out = []
for i, a in enumerate(places):
    for b in places[i:]:
        x, y = N.get((a, b), 0), T.get((a, b), 0); v = math.sqrt(x * y) if x and y else max(x, y) * .5
        c = 35 + (0 if v < 30 else min(91, 1 + round(math.log(v / 30) / K))); out.append(chr(c if c < 92 else c + 1))   # skip the backslash
p = os.path.join(root, 'js/data/travel.js'); head = open(p).read().split('RW.data.travel')[0]
open(p, 'w').write(head + 'RW.data.travel = {\n  n: %d, k: %s, lo: 30,\n  zone: %s,\n  m: "%s"\n};\n' % (len(places), K, json.dumps({c: [ix[at[c]], round(share[c], 3)] for c in at}, separators=(',', ':')), ''.join(out)))
print(len(at), 'stations in', len(places), 'places')
