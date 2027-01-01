// Right of Way: the network. Riders who change trains, and riders who can choose between trains that serve the same places.
//   normal game: small tables worked out ahead of time (RW.data.network, built by tools/build-network.js) say how many people
//     change between two routes, and what share of a route's riders another route would draw away. Today's ridership already
//     includes today's connections and overlaps, so only changes from the starting network count.
//   beta (s.tripModel): the whole choice model runs each quarter. Every pair of places has an amount of travel (RW.data.travel);
//     each train, or pair of connecting trains, that serves it takes a share. It is tied to each route's real ridership.
(function (RW) {
  var D = RW.data;
  function P() { return D.networkRules; }
  function E() { return RW.engine; }

  // ---- the lines: every place a route's trains reach, in order, with the shared corridors written out ----
  var NECS = 'NYP NWK TRE PHL WIL BAL WAS', EMP = 'NYP POU ALB', MAIN = 'WAS LOR FBG RVR PTB RMT WLN SEL RGH';
  var LINES = {   // routes whose map path leaves out a shared corridor
    acela: ['WAS BAL WIL PHL TRE NWK NYP STM NHV NLC PVD BOS'], ner: ['WAS BAL WIL PHL TRE NWK NYP STM NHV NLC PVD BOS', 'NHV HFD SPG'],
    'empire-south': [EMP], vermonter: ['SAB MPR WRJ BRA NHT SPG HFD NHV STM NYP NWK TRE PHL WIL BAL WAS'],
    keystone: ['HAR LNC PHL TRE NWK NYP'], pennsylvanian: ['PGH JST ALT HAR LNC PHL TRE NWK NYP'],
    carolinian: ['NYP NWK TRE PHL WIL BAL ' + MAIN + ' GRO SAL CLT'], 's-line': ['WAS LOR FBG RVR RGH GRO SAL CLT'],
    floridian: ['CHI SOB TOL CLE PGH CUM ' + MAIN + ' HAM CLB SAV JAX SFA ORL LAK SBG WPB MIA', 'LAK TPA'],
    'lake-shore': ['NYP POU ALB SDY UCA SYR ROC BUF ERI CLE TOL SOB CHI', 'BOS WOR SPG PIT ALB'],
    'hiawatha-west': ['CHI MKE MDS'], 'green-bay': ['CHI MKE APP GBW'], 'nc-kings-mountain': ['RGH GRO SAL CLT GAS KMT'], reading: ['NYP NWK TRE PHL RDG']
  };
  var VIA = {};   // trunk put in front of a map path that starts at its far end
  'va-newport-news va-norfolk va-richmond va-roanoke crescent cardinal silver-meteor palmetto silver-star nrv'.split(' ').forEach(function (id) { VIA[id] = NECS; });
  'empire-west maple-leaf adirondack ethan-allen berkshire-flyer green-mountain'.split(' ').forEach(function (id) { VIA[id] = EMP; });
  var SAME = [   // places whose shared trains the corridor timetables already divide between routes
    'WAS BAL WIL PHL TRE NWK NYP STM NHV NLC PVD BOS HFD SPG', EMP, MAIN + ' GRO SAL CLT'].map(function (x) { var o = {}; x.split(' ').forEach(function (c) { o[c] = 1; }); return o; });
  function same(a, b) { return SAME.some(function (o) { return o[a] && o[b]; }); }

  function split(x) { return x.split(' ').map(function (c) { return c.split(':')[0]; }); }
  function join(a, b) {   // two lines that meet end to end, or b leaving a partway
    var i = a.indexOf(b[0]), j = a.indexOf(b[b.length - 1]);
    if (i >= 0) return i === 0 && a.length > 1 && b.length > 1 ? a.slice().reverse().concat(b.slice(1)) : a.slice(0, i + 1).concat(b.slice(1));
    if (j >= 0) return j === a.length - 1 ? a.concat(b.slice(0, -1).reverse()) : b.slice(0, -1).concat(a.slice(j));
    return null;
  }
  function linesOf(id) {
    var raw = LINES[id] || (D.map.paths[id] || []), ls = raw.map(split), out = [];
    if (!ls.length) return out;
    if (id === 'silver-star') ls[0] = split(MAIN).concat(ls[0].slice(1));
    if (VIA[id]) { var v = split(VIA[id]); if (ls[0][0] === v[v.length - 1]) ls[0] = v.concat(ls[0].slice(1)); }
    out.push(ls[0]);
    ls.slice(1).forEach(function (l) { var x = join(ls[0], l); out.push(x || l); });
    return out;
  }

  // ---- travel between places, distance and time ----
  function pt(c) { return D.map.stations[c]; }
  function miles(a, b) { var p = pt(a), q = pt(b); return Math.sqrt((p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2])) * P().milesPerUnit; }
  function travel(a, b) {
    var T = D.travel, x = T.zone[a], y = T.zone[b]; if (!x || !y) return 0;
    var i = Math.min(x[0], y[0]), j = Math.max(x[0], y[0]), c = T.m.charCodeAt(i * T.n - i * (i - 1) / 2 + j - i);
    var q = (c > 92 ? c - 1 : c) - 35;
    return q ? T.lo * Math.exp(T.k * (q - 1)) * x[1] * y[1] : 0;
  }
  function away(d) { return Math.min(d * 1.18 / 55, 3.5 + d / 450); }   // hours by car or by air, whichever is less

  // the routes the model knows: today's, restorable and new ones, and the longer lines that extensions make (ids 'x:project')
  function defs() {
    var o = [], add = function (id, r, k) { if (P().skip.indexOf(id) < 0) o.push({ id: id, line: r.line, rt0: r.rt0 || r.rt, riders: (D.riders26 && D.riders26[id]) || r.riders25, kind: k, lines: linesOf(id) }); };
    D.routes.forEach(function (r) { add(r.id, r, r.opensWith ? 'new' : 'now'); });
    // the two trains that replace the Floridian: worked out in a network that has them and not it
    D.restorable.forEach(function (r) { add(r.id, r, 'split'); });
    (D.newRoutes || []).forEach(function (p) { if (p.kind === 'new') add(p.id, p.route, 'new'); });
    var by = {}; o.forEach(function (x) { by[x.id] = x; });
    (D.newRoutes || []).forEach(function (p) {
      if (p.kind !== 'extend' || !by[p.target] || !D.map.paths[p.id]) return;
      var t = by[p.target], prev = p.requires ? [].concat(p.requires).map(function (q) { return by['x:' + q]; }).filter(Boolean)[0] : null;
      var had = {}; t.lines.concat(prev ? prev.lines : []).forEach(function (l) { l.forEach(function (c) { had[c] = 1; }); });
      var full = (LINES[p.id] ? [split(LINES[p.id][0])] : D.map.paths[p.id].map(function (l) { var b = (prev || t).lines.concat(t.lines), x = null; b.some(function (a) { x = join(a, split(l)); return x; }); return x || split(l); }));
      var nw = {}; full.forEach(function (l) { l.forEach(function (c) { if (!had[c]) nw[c] = 1; }); });
      if (Object.keys(nw).length) { var e = { id: 'x:' + p.id, line: t.line, rt0: t.rt0, riders: 0, kind: 'ext', target: p.target, lines: full, only: nw }; o.push(e); by[e.id] = e; }
    });
    return o;
  }

  // every way to make each trip: v is its pull at today's or the planned number of trains, before each route's own appeal
  function build() {
    var R = defs(), X = P(), ods = {}, nOd = 0, T = [], O = { a: [], b: [], v: [], od: [], hub: [], ma: [], mb: [] }, names = [], el = [];
    function od(key, d, e, nm) { if (ods[key] === undefined) { ods[key] = nOd++; T.push(d); names.push(nm); } return ods[key]; }
    function put(i, j, v, k, h) { O.a.push(i); O.b.push(j); O.v.push(v); O.od.push(k); O.hub.push(h); }
    function hrs(r, m) { return m * 1.18 / X.mph[r.line]; }
    R.forEach(function (r, i) {
      r.i = i; r.at = {}; r.pos = [];
      r.lines.forEach(function (l, li) { var m = 0; l.forEach(function (c, k) { if (k) m += miles(l[k - 1], c); (r.at[c] = r.at[c] || {})[li] = m; }); });
      r.seen = {};
      r.lines.forEach(function (l, li) {
        for (var x = 0; x < l.length; x++) for (var y = x + 1; y < l.length; y++) {
          var a = l[x] < l[y] ? l[x] : l[y], b = a === l[x] ? l[y] : l[x], key = a + b;
          if (r.seen[key]) continue; r.seen[key] = 1;
          if (r.only && !r.only[a] && !r.only[b]) continue;
          var d = travel(a, b); if (d <= 0) continue;
          var g = miles(a, b), h = hrs(r, Math.abs(r.at[l[y]][li] - r.at[l[x]][li]));
          var inside = same(a, b);
          put(i, -1, r.rt0 * Math.pow(Math.max(g, 20) / 200, X.dist[r.line]) * Math.exp(-X.hour[r.line] * (h - away(g))), od(inside ? key + ':' + r.id : key, d, 0, [a, b]), null);
        }
      });
    });
    for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
      var p = R[i], q = R[j];
      if (p.target === q.id || q.target === p.id || (p.target && p.target === q.target) || (p.kind === 'ext' && q.kind === 'ext')) continue;
      var hubs = Object.keys(p.at).filter(function (c) { return q.at[c]; }); if (!hubs.length) continue;
      var best = {}, wait = 1 + X.wait / Math.max(p.rt0, q.rt0), f = Math.min(p.rt0, q.rt0), hr = (X.hour[p.line] + X.hour[q.line]) / 2, ds = (X.dist[p.line] + X.dist[q.line]) / 2;
      hubs.forEach(function (c) {
        Object.keys(p.at[c]).forEach(function (l1) {
          Object.keys(q.at[c]).forEach(function (l2) {
            p.lines[l1].forEach(function (a) {
              if (a === c || q.at[a]) return;
              if (p.only && !p.only[a] && !p.only[c]) return;
              var m1 = Math.abs(p.at[a][l1] - p.at[c][l1]);
              q.lines[l2].forEach(function (b) {
                if (b === c || b === a || p.at[b] || (q.only && !q.only[b] && !q.only[c]) || same(a, b)) return;
                var g = miles(a, b), m2 = Math.abs(q.at[b][l2] - q.at[c][l2]); if (m1 + m2 > X.detour * g) return;
                var d = travel(a, b); if (d <= 0) return;
                var h = hrs(p, m1) + hrs(q, m2) + wait, v = f * Math.pow(Math.max(g, 20) / 200, ds) * Math.exp(-hr * (h - away(g))), k = a < b ? a + b : b + a;
                if (!best[k] || v > best[k][0]) best[k] = [v, c, d, a < b ? [a, b] : [b, a]];
              });
            });
          });
        });
      });
      Object.keys(best).forEach(function (k) { put(i, j, best[k][0], od(k, best[k][2], 0, best[k][3]), best[k][1]); });
    }
    return { R: R, O: O, T: T, n: O.v.length, names: names };
  }
  function cls(x, y) { return [x, y].sort().join('-'); }

  // who rides what. A: each route's appeal; M: how readily people change trains, by kind of train; g: each route's pull now (0: not running)
  function evaluate(N, A, M, g, want) {
    var O = N.O, n = N.n, V = N.V || (N.V = new Float64Array(N.T.length)), W = N.W || (N.W = new Float64Array(N.T.length)), vv = N.vv || (N.vv = new Float64Array(n)), k, i, j, v;
    var F = P().freq, K = P().nest, e = N.R.map(function (r) { return F[r.line]; });
    V.fill(0);
    if (!N.m || N.mM !== M) { N.mM = M; N.m = new Float64Array(n); for (k = 0; k < n; k++) N.m[k] = O.b[k] < 0 ? 1 : M[cls(N.R[O.a[k]].line, N.R[O.b[k]].line)] || 0; }
    // alone, a way of going takes a share that grows as pull^freq; together, the ways share a somewhat larger total
    for (k = 0; k < n; k++) {
      i = O.a[k]; j = O.b[k];
      v = j < 0 ? O.v[k] * A[i] * g[i] : g[i] && g[j] ? O.v[k] * N.m[k] * Math.sqrt(A[i] * A[j] * g[i] * g[j]) : 0;
      if (v) { v = Math.pow(v, (j < 0 ? e[i] : (e[i] + e[j]) / 2) / K); V[O.od[k]] += v; }
      vv[k] = v;
    }
    var rid = new Float64Array(N.R.length), con = new Float64Array(N.R.length), pairs = want ? {} : null, by = want ? new Float64Array(n) : null;
    W.fill(-1);
    for (k = 0; k < n; k++) {
      v = vv[k]; if (!v) continue;
      var o = O.od[k]; if (W[o] < 0) { var sh = Math.pow(V[o], K); W[o] = N.T[o] * sh / (1 + sh) / V[o]; }
      var x = W[o] * v; i = O.a[k]; j = O.b[k];
      rid[i] += x; if (j >= 0) { rid[j] += x; con[i] += x; con[j] += x; if (want) { var q = i * 1000 + j; pairs[q] = (pairs[q] || 0) + x; } }
      if (want) by[k] = x;
    }
    return { rid: rid, con: con, pairs: pairs, by: by };
  }

  // ---- in the game ----
  function route(s, id) { return s.routes.filter(function (r) { return r.id === id; })[0]; }
  function runs(r) { return !!r && r.active && !r.suspended && r.rt > 0; }
  function restored(s) { return s.routes.some(function (r) { return r.restorable && r.active; }); }
  // The starting riders of every other route already count one train a day over the Chicago to Washington and Washington to Florida
  // lines, so their starting network is whichever is running: the Floridian, or the Capitol Limited and Silver Star. A Floridian
  // that runs alongside those two is an added train. The Floridian's own riders are always measured against the network without them.
  function ramp(s, opened) { if (opened === undefined || opened === null) return 1; var X = D.newRouteRules; return X.ramp0 + (1 - X.ramp0) * Math.max(0, Math.min(1, (s.turn - opened + 1) / X.rampQ)); }
  // each route as its neighbors see it: trains against the starting (or planned) number, how far it has built up, and last quarter's reliability
  function look(s) {
    var o = {}, back = restored(s);
    s.routes.forEach(function (r) {
      if (P().skip.indexOf(r.id) >= 0) return;
      var otp = r.q && r.q.otp ? r.q.otp : r.otp0;
      o[r.id] = { r: r, f: runs(r) ? r.rt / r.rt0 : 0, ramp: r.newRoute ? ramp(s, r.openedTurn) : 1, late: otp - r.otp0, start: r.newRoute || r.opensWith || (r.id === 'floridian' ? back : r.restorable && !back) ? 0 : r.rtStart / r.rt0 };
    });
    (D.newRoutes || []).forEach(function (p) {
      var st = p.kind === 'extend' && s.projects && s.projects[p.id], t = st && st.open && o[p.target];
      if (t) o['x:' + p.id] = { r: t.r, f: t.f, ramp: ramp(s, st.openedTurn), late: t.late, start: 0 };
    });
    return o;
  }
  function meet(x) { return x && x.f ? Math.pow(x.f, P().meetFreq) * (x.ramp === undefined ? 1 : x.ramp) * Math.max(0.3, 1 + P().meetOtp * x.late) : 0; }
  function floStart(id, x) { return id === 'floridian' ? (x.r.id === 'floridian' ? 1 : x.r.restorable ? 0 : x.start) : x.start; }
  function meet0(x, id) { var v = x ? floStart(id, x) : 0; return v ? Math.pow(v, P().meetFreq) : 0; }

  // the tables by route: who it trades connecting riders with
  var NEAR = null;
  function near() {
    if (NEAR) return NEAR; NEAR = {};
    var C = D.network.change; Object.keys(C).forEach(function (k) { var u = k.split('|'); (NEAR[u[0]] = NEAR[u[0]] || []).push([u[1], C[k]]); (NEAR[u[1]] = NEAR[u[1]] || []).push([u[0], C[k]]); });
    return NEAR;
  }
  function target(id) { return id.slice(0, 2) === 'x:' ? D.newRoutes.filter(function (p) { return p.id === id.slice(2); })[0].target : id; }
  function tables(s, L) {
    var out = {}, W = D.network.draw;
    Object.keys(L).forEach(function (id) {
      var x = L[id], r = x.r; if (!x.f || !r.R0) return;
      var t = target(id), c = 0, k = 1;
      (near()[id] || []).forEach(function (n) { var q = L[n[0]]; if (q) c += n[1] * (meet(q) - meet0(q, id)) * (id === t ? 1 : x.ramp); });
      if (id === t) Object.keys(W[id] || {}).forEach(function (q) { var y = L[q]; if (!y) return; var f = function (v) { return 1 - W[id][q] * (v < 1 ? Math.pow(v, 0.8) : Math.pow(v, 0.25)); }; k *= f(y.f * (y.ramp === undefined ? 1 : y.ramp)) / f(floStart(id, y)); });
      var o = out[t] = out[t] || { join: 0, draw: 0 }; o.join += c / r.R0; o.draw += k - 1;
    });
    return out;
  }

  // ---- the trip model (beta) ----
  var MOD = null, REF = {};
  function model() {
    if (!MOD) { MOD = build(); MOD.A = MOD.R.map(function (r) { return D.network.appeal[r.id] || 0; }); MOD.M = D.network.m; MOD.at = {}; MOD.R.forEach(function (r, i) { MOD.at[r.id] = i; }); }
    return MOD;
  }
  function own(x) {   // what a route's own trains, fares and reliability do to its riders with no other train to choose from
    var r = x.r, e = D.params.elasticity, fk = r.id === 'acela' ? 'acela' : r.line;
    return Math.pow(x.f, e.freq[r.line]) * Math.pow(1 + (r.fare || 0) / 100, e.fare[fk]) * Math.max(0.3, 1 + e.otpPerPoint * x.late) * (x.ramp === undefined ? 1 : x.ramp);
  }
  function pulls(N, L) {
    var g = new Float64Array(N.R.length);
    Object.keys(L).forEach(function (id) { var i = N.at[id]; if (i !== undefined && L[id].f) g[i] = Math.pow(own(L[id]), 1 / P().freq[L[id].r.line]); });
    return g;
  }
  function starting(N, s, L, plus, id) {   // riders in the starting network, with one planned route added if it was not there
    var key = (plus || '') + '|' + (id === 'floridian' || !restored(s) ? 'floridian' : 'split'); if (REF[key]) return REF[key];
    var g = new Float64Array(N.R.length); Object.keys(L).forEach(function (k) { var x = L[k], i = N.at[k], v = floStart(id, x); if (i !== undefined && v) g[i] = Math.pow(v, D.params.elasticity.freq[x.r.line] / P().freq[x.r.line]); });
    if (plus) g[N.at[plus]] = 1;
    return (REF[key] = evaluate(N, N.A, N.M, g));
  }
  function trips(s, L) {
    var N = model(), g = pulls(N, L), y = evaluate(N, N.A, N.M, g), out = {};
    Object.keys(L).forEach(function (id) {
      var x = L[id], i = N.at[id]; if (!x.f || i === undefined || id !== target(id)) return;
      var x0 = floStart(id, x), ref = starting(N, s, L, x0 ? null : id, id), f0 = x0 ? Math.pow(x0, D.params.elasticity.freq[x.r.line]) : 1, k = Math.max(1, ref.rid[i]);
      var solo = own(x) / f0;
      out[id] = { join: (y.con[i] / solo - ref.con[i]) / k, draw: ((y.rid[i] - y.con[i]) / solo - (ref.rid[i] - ref.con[i])) / k };
    });
    // an extension's own new riders are in its rider gain; the riders it brings by connection belong to the route it extends
    Object.keys(L).forEach(function (id) { var t = target(id), i = N.at[id]; if (t !== id && out[t] && i !== undefined) out[t].join += y.con[i] / Math.max(1, starting(N, s, L, L[t].start ? null : t).rid[N.at[t]]) / Math.max(0.2, own(L[t])); });
    return out;
  }
  function parts(s, L) {
    var o = s.tripModel ? trips(s, L) : tables(s, L), X = P();
    Object.keys(o).forEach(function (id) { o[id].join = Math.max(-X.maxLoss, Math.min(X.maxGain, o[id].join)); o[id].draw = Math.max(-X.maxLoss, Math.min(X.maxGain, o[id].draw)); });
    return o;
  }
  function quarter(s) {
    var o = parts(s, look(s)), lift = {};
    Object.keys(o).forEach(function (id) { lift[id] = Math.max(-0.6, o[id].join + o[id].draw); });
    return { lift: lift, parts: o, connect: connecting(s) };
  }
  // people a year who change between trains, now and in the network as it started. Each one rides two trains, so the
  // routes' counts are halved
  function connecting(s) {
    var L = look(s), now = 0, was = 0, N, y;
    if (s.tripModel) {
      N = model(); y = evaluate(N, N.A, N.M, pulls(N, L));
      Object.keys(L).forEach(function (id) { var i = N.at[id]; if (i !== undefined && L[id].f) now += y.con[i]; });
      y = starting(N, s, L); Object.keys(L).forEach(function (id) { var i = N.at[id]; if (i !== undefined) was += y.con[i]; });
    } else Object.keys(L).forEach(function (id) {
      var x = L[id];
      (near()[id] || []).forEach(function (n) { var q = L[n[0]]; if (!q) return; if (x.f) now += n[1] * meet(q) * own(x); if (floStart(id, x)) was += n[1] * meet0(q, id); });
    });
    return { now: Math.round(now / 2), was: Math.round(was / 2) };
  }
  // what opening a project would do to the trains running now, once it has built up: [{ id, n }] riders a year, gains and losses apart
  function outlook(s, pj) {
    var key = pj.kind === 'extend' ? 'x:' + pj.id : pj.id; if (pj.kind !== 'extend' && pj.kind !== 'new' || P().skip.indexOf(pj.id) >= 0) return null;
    var L = look(s), was = parts(s, L), r = route(s, pj.kind === 'extend' ? pj.target : pj.id); if (!r) return null;
    if (pj.kind === 'extend' && !runs(r)) return null;
    L[key] = { r: r, f: pj.kind === 'extend' ? r.rt / r.rt0 : 1, ramp: 1, late: 0, start: 0 };
    var now = parts(s, L), out = { gain: [], lose: [], up: 0, down: 0 };
    s.routes.forEach(function (q) {
      if (q.id === pj.id || !was[q.id] || !now[q.id] || !runs(q)) return;
      var e = own({ r: q, f: q.rt / q.rt0, late: 0 });
      var up = (now[q.id].join - was[q.id].join) * q.R0 * e, dn = (now[q.id].draw - was[q.id].draw) * q.R0 * e;
      if (up >= 500) { out.gain.push({ id: q.id, name: q.name, n: up }); out.up += up; }
      if (dn <= -500) { out.lose.push({ id: q.id, name: q.name, n: -dn }); out.down -= dn; }
    });
    ['gain', 'lose'].forEach(function (k) { out[k].sort(function (a, b) { return b.n - a.n; }); });
    return out;
  }
  // the beta's view of where a route's riders are going: the busiest pairs of places, a year
  function pairs(s, id, n) {
    var N = model(), i = N.at[id], L = look(s); if (i === undefined || !L[id] || !L[id].f) return null;
    var y = evaluate(N, N.A, N.M, pulls(N, L), true), o = {}, O = N.O, k, all = 0, chg = 0;
    for (k = 0; k < N.n; k++) if (y.by[k] && (O.a[k] === i || O.b[k] === i)) {
      var q = O.od[k], x = o[q] = o[q] || { a: N.names[q][0], b: N.names[q][1], n: 0, change: 0, travel: N.T[q] }; x.n += y.by[k]; all += y.by[k];
      if (O.b[k] >= 0) { x.change += y.by[k]; chg += y.by[k]; }
    }
    return { list: Object.keys(o).map(function (q) { var x = o[q]; return { a: x.a, b: x.b, aName: pt(x.a)[0], bName: pt(x.b)[0], n: x.n, change: x.change, travel: x.travel }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, n || 12), total: all, change: chg };
  }

  RW.network = { build: build, evaluate: evaluate, defs: defs, cls: cls, linesOf: linesOf, miles: miles, travel: travel, quarter: quarter, outlook: outlook, pairs: pairs };
})(typeof RW === 'undefined' ? (this.RW = {}) : RW);
