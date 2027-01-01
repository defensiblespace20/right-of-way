// Works out js/data/network.js: how readily people choose each route and change trains, tied to each route's real ridership and
// to the connections Amtrak reported for FY25, and from those the tables the normal game uses. Run it again after changing
// js/data/travel.js, network-rules.js, the map's paths, or a route's riders or trains.   Usage: node tools/build-network.js
var vm = require('vm'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
var ctx = { console: console, Math: Math, JSON: JSON }; vm.createContext(ctx);
['routes', 'newroutes', 'nec', 'params', 'map', 'travel', 'network-rules'].forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(root, 'js/data/' + f + '.js'), 'utf8').replace(/^/, 'var RW = this.RW || (this.RW = { data: {} });'), ctx, { filename: f }); });
vm.runInContext(fs.readFileSync(path.join(root, 'js/engine/network.js'), 'utf8'), ctx);
var RW = ctx.RW, NW = RW.network, N = NW.build(), R = N.R;
// connecting trips a year between kinds of train, FY25 (FRA, FY26 Q1 public benefits report, connectivity metric; trips on one booking)
var SEEN = { 'LD-LD': 66048, 'LD-SS': 364716, 'LD-NEC': 54030, 'SS-SS': 490510, 'NEC-SS': 231607 };
var fit = true, A = R.map(function () { return 0.01; }), M = {}; Object.keys(SEEN).forEach(function (k) { M[k] = 0.1; });
var now = R.map(function (r) { return r.kind === 'now' ? 1 : 0; }), byId = {}; R.forEach(function (r) { byId[r.id] = r; });
var ev = function (g, want) { if (fit) N.m = null; return NW.evaluate(N, A, M, g, want); };
function split(x) { var c = {}; Object.keys(SEEN).forEach(function (k) { c[k] = 0; }); Object.keys(x.pairs).forEach(function (q) { c[NW.cls(R[Math.floor(q / 1000)].line, R[q % 1000].line)] += x.pairs[q]; }); return c; }
var x, c, it;
for (it = 0; it < 80; it++) {
  x = ev(now, true); c = split(x);
  R.forEach(function (r, i) { if (now[i]) A[i] *= Math.min(5, Math.max(0.2, Math.pow(r.riders / Math.max(1, x.rid[i]), 1.3))); });
  Object.keys(SEEN).forEach(function (k) { M[k] *= Math.min(3, Math.max(0.3, SEEN[k] / Math.max(1, c[k]))); });
}
x = ev(now, true); c = split(x);
var base = x; N.m = null; ev(now); fit = false;
console.log('worst miss', Math.max.apply(null, R.map(function (r, i) { return now[i] ? Math.abs(x.rid[i] / r.riders - 1) : 0; })).toExponential(1), 'connecting trips', JSON.stringify(c, function (k, v) { return typeof v === 'number' ? Math.round(v) : v; }), 'M', JSON.stringify(M));
R.forEach(function (r, i) {
  if (r.kind === 'now' || r.kind === 'ext' || r.kind === 'split') return;
  var g = now.slice(); g[i] = 1; A[i] = 0.01;
  for (var t = 0; t < 40; t++) { var y = ev(g); A[i] *= Math.min(5, Math.max(0.2, Math.pow(r.riders / Math.max(1, y.rid[i]), 1.3))); }
});
// the Capitol Limited and Silver Star, together, in a network without the Floridian
var duo = R.filter(function (r) { return r.kind === 'split'; }), flo = byId.floridian.i, now2 = now.slice(); now2[flo] = 0; duo.forEach(function (r) { now2[r.i] = 1; A[r.i] = 0.01; });
for (it = 0; it < 60; it++) { var y0 = ev(now2); duo.forEach(function (r) { A[r.i] *= Math.min(5, Math.max(0.2, Math.pow(r.riders / Math.max(1, y0.rid[r.i]), 1.3))); }); }
R.forEach(function (r, i) { if (r.kind === 'ext') A[i] = A[byId[r.target].i]; });
// tables: change[a|b] = people a year who change between the two; draw[r][q] = share of r's own riders who would use q instead
var change = {}, draw = {}, MINC = 300, MIND = 0.002;
function dirRid(y, i) { return y.rid[i] - y.con[i]; }
function pair(y, i, j) { return y.pairs[Math.min(i, j) * 1000 + Math.max(i, j)] || 0; }
R.forEach(function (r, i) {
  if (r.kind === 'split') return;
  var g = now.slice(), y, z; g[i] = 1; y = r.kind === 'now' ? base : ev(g, true); var h = g.slice(); h[i] = 0; z = r.kind === 'now' ? ev(h, true) : base;
  R.forEach(function (q, j) {
    if (!now[j] || i === j) return;
    var ch = pair(y, i, j); if (ch >= MINC && (r.kind !== 'now' || i < j)) change[r.id + '|' + q.id] = ch;
    if (r.kind === 'ext') return;
    var d = 1 - dirRid(y, j) / Math.max(1, dirRid(z, j)); if (d > MIND) (draw[q.id] = draw[q.id] || {})[r.id] = d;
    if (r.kind !== 'now') { var g2 = g.slice(); g2[j] = 0; }
  });
});
// the same for the two trains that replace the Floridian, and for the Floridian beside them
(function () {
  var base2 = ev(now2, true), all3 = now2.slice(); all3[flo] = 1;
  var share = function (y, z, i) { return 1 - dirRid(y, i) / Math.max(1, dirRid(z, i)); }, put = function (q, r, d) { if (d > MIND) (draw[q] = draw[q] || {})[r] = d; };
  var less = function (g, i) { var h = g.slice(); h[i] = 0; return ev(h); };
  duo.forEach(function (r) {
    var z = less(now2, r.i);
    R.forEach(function (q) { if (!now2[q.i] || q === r) return; var ch = pair(base2, r.i, q.i); if (ch >= MINC) change[r.i < q.i ? r.id + '|' + q.id : q.id + '|' + r.id] = ch; put(q.id, r.id, share(base2, z, q.i)); });
  });
  R.forEach(function (q) { if (!now2[q.i] || q.kind === 'split') return; var z = less(now2, q.i); duo.forEach(function (r) { put(r.id, q.id, share(base2, z, r.i)); }); });
  var y3 = ev(all3); duo.forEach(function (r) { put('floridian', r.id, share(y3, less(all3, r.i), flo)); put(r.id, 'floridian', share(y3, base2, r.i)); });
  R.forEach(function (r) {
    if (r.kind !== 'new' && r.kind !== 'ext') return;
    var g = now2.slice(); g[r.i] = 1; var y = ev(g, true);
    duo.forEach(function (q) { var ch = pair(y, r.i, q.i); if (ch >= MINC) change[r.id + '|' + q.id] = Math.min(ch, 0.3 * q.riders); if (r.kind === 'new') put(q.id, r.id, share(y, base2, q.i)); });
  });
})();
var off = R.filter(function (r) { return !now[r.i] && r.kind !== 'split'; });
off.forEach(function (r, a) {
  off.slice(a + 1).forEach(function (q) {
    var hub = Object.keys(r.at).some(function (k) { return q.at[k]; }); if (!hub || r.target === q.id || q.target === r.id) return;
    var g = now.slice(); g[r.i] = g[q.i] = 1; var y = ev(g, true), ch = pair(y, r.i, q.i); if (ch >= MINC) change[r.id + '|' + q.id] = ch;
    if (r.kind === 'ext' || q.kind === 'ext') return;
    [[r, q], [q, r]].forEach(function (u) { var h = now.slice(); h[u[0].i] = 1; var z = ev(h), d = 1 - dirRid(y, u[0].i) / Math.max(1, dirRid(z, u[0].i)); if (d > MIND) (draw[u[0].id] = draw[u[0].id] || {})[u[1].id] = d; });
  });
});
// no route gains more than 30% of today's riders from one new neighbor
Object.keys(change).forEach(function (k) { var u = k.split('|').map(function (q) { return byId[q]; }); if (!now[u[0].i] && now[u[1].i]) change[k] = Math.min(change[k], 0.3 * u[1].riders); });
// a new route's connections stay within a quarter of its own planned riders, and two new routes' within a fifth of the smaller
off.forEach(function (r) {
  var ks = Object.keys(change).filter(function (k) { return k.split('|')[0] === r.id && now[byId[k.split('|')[1]].i]; }), t = ks.reduce(function (a, k) { return a + change[k]; }, 0), own = r.riders || byId[r.target].riders * 0.2, f = Math.min(1, 0.25 * own / Math.max(1, t));
  ks.forEach(function (k) { change[k] *= f; });
});
Object.keys(change).forEach(function (k) { var u = k.split('|').map(function (q) { return byId[q]; }); if (!now[u[0].i] && !now[u[1].i]) change[k] = Math.min(change[k], 0.2 * Math.min(u[0].riders || byId[u[0].target].riders * 0.2, u[1].riders || byId[u[1].target].riders * 0.2)); });
var rnd = function (v, d) { var k = Math.pow(10, d); return Math.round(v * k) / k; };
var out = { m: {}, appeal: {}, change: {}, draw: {} };
Object.keys(M).forEach(function (k) { out.m[k] = +M[k].toPrecision(5); }); R.forEach(function (r, i) { out.appeal[r.id] = +A[i].toPrecision(5); });
Object.keys(change).forEach(function (k) { out.change[k] = Math.round(change[k] / 100) * 100; });
Object.keys(draw).forEach(function (k) { out.draw[k] = {}; Object.keys(draw[k]).forEach(function (q) { out.draw[k][q] = rnd(draw[k][q], 3); }); });
fs.writeFileSync(path.join(root, 'js/data/network.js'), '// Right of Way: network tables. Made by tools/build-network.js; do not edit by hand.\n' +
  '// m: how readily people change trains, by kind of train; appeal: each route\'s pull, set so the model carries its real riders.\n' +
  '// change: people a year who change between two routes at their starting (or planned) trains. draw: the share of the first route\'s\n' +
  '// own riders who would take the second instead. All estimates, tied to FY25 connections and FY26 riders.\nRW.data.network = ' +
  JSON.stringify(out, null, 0).replace(/"(change|draw|appeal|m)":/g, '\n  "$1": ').replace(/\}$/, '\n};\n'));
// a look at the results
var s = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); };
console.log('top changes', s(out.change).slice(0, 14).join('  '));
off.filter(function (r) { return r.kind !== 'ext'; }).forEach(function (r) {
  var add = 0, lose = 0; R.forEach(function (q, j) { if (!now[j]) return; add += out.change[r.id + '|' + q.id] || 0; lose += (out.draw[q.id] || {})[r.id] * q.riders || 0; });
  console.log(r.id, r.riders, 'connects', add, (100 * add / r.riders).toFixed(0) + '%', 'draws from others', Math.round(lose), (100 * lose / r.riders).toFixed(0) + '%');
});
