// Right of Way: the network map on the Briefing tab. Display only: it reads the current timetable, route projects and
// buses, which are set on the other tabs. RW.map.services() and net() hold the logic and need no page; mount() draws.
(function (RW) {
  var D = function () { return RW.data; }, M = function () { return RW.data.map; };
  var NS = 'http://www.w3.org/2000/svg';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function byId(s, id) { return s.routes.filter(function (r) { return r.id === id; })[0]; }

  // ---------- what runs where ----------
  // the stretch of a corridor's line between two of its nodes
  function stretch(key, from, to) {
    var c = M().corr[key], L = c.line.split(' '), a = L.indexOf(c.at[from]), b = L.indexOf(c.at[to]);
    return a === b ? null : L.slice(Math.min(a, b), Math.max(a, b) + 1).join(' ');
  }
  // a route's pieces of line, each with its round trips a day
  function pieces(s, lv, r) {
    var E = RW.engine, m = M(), out = [], n = +(lv.routes[r.id] || {}).rt || 0;
    function add(p, k) { if (p && k > 0) out.push({ p: p, n: k }); }
    var own = E.CORR().filter(function (C) { return C.products.indexOf(r.id) >= 0; })[0];
    if (own) {
      var x = E.cLv(lv, own);
      own.patterns[r.id].forEach(function (pt) {
        var k = x && x[r.id] ? +x[r.id][pt.id] || 0 : pt.start;
        add(stretch(own.key || 'nec', pt.from, pt.to), k);
        if (pt.off) add(m.corr.nec.off[pt.id], k);
      });
      return out;
    }
    (m.paths[r.id] || []).forEach(function (p) { add(p, n); });
    // trains that share a corridor: their ends there come from its timetable
    E.routeCorrs(r.id).forEach(function (rc) {
      var alt = m.alt[r.id];
      E.branchAlloc(s, lv, rc.b).forEach(function (a) {
        var o = rc.b.opts[a.opt];
        if (o.path) add(alt && alt[a.opt], a.n); else add(stretch(rc.C.key || 'nec', o.span[0], o.span[1]), a.n);
      });
      if (alt && alt.rest && rc.b.rest) add(alt.rest, E.restTrains(s, lv, rc.b));
    });
    // extensions that have opened
    D().newRoutes.forEach(function (pj) {
      if (pj.kind === 'extend' && pj.target === r.id && s.projects && s.projects[pj.id] && s.projects[pj.id].open) (m.paths[pj.id] || []).forEach(function (p) { add(p, n); });
    });
    return out;
  }
  // everything the map can show: trains, connecting buses, and lines being built
  function services(s, lv) {
    var m = M(), out = { trains: [], buses: [], works: [], suspended: [] };
    s.routes.forEach(function (r) {
      if (!r.active) return;
      var n = +(lv.routes[r.id] || {}).rt || 0;
      if (r.suspended || n <= 0) { out.suspended.push(r.name); return; }
      out.trains.push({ id: r.id, name: r.name, kind: r.line, n: n, pay: r.sponsor || 'Amtrak', miles: r.miles, pieces: pieces(s, lv, r), opened: r.openedTurn });
    });
    D().newRoutes.forEach(function (pj) {
      var st = s.projects && s.projects[pj.id];
      if (!st || st.open || st.buildEnd === null || st.buildEnd === undefined || !(m.paths[pj.id] || []).length) return;
      out.works.push({ id: pj.id, name: pj.name, end: st.buildEnd, pay: pj.sponsor, pieces: m.paths[pj.id].map(function (p) { return { p: p, n: 1 }; }) });
    });
    // the S-Line's path depends on its timetable, so while it is being built show the new line itself
    var sl = s.projects && s.projects['s-line'];
    if (sl && !sl.open && sl.buildEnd) out.works.push({ id: 's-line', name: 'S-Line', end: sl.buildEnd, pay: 'Virginia and North Carolina', pieces: [{ p: m.alt['s-line'].S, n: 1 }] });
    out.works.sort(function (a, b) { return a.end - b.end; });
    if (s.bus) s.bus.order.forEach(function (id) {
      var b = s.bus.routes[id], n = lv.bus && lv.bus[id] !== undefined ? +lv.bus[id] : b.rt;
      if (b.status !== 'open' || !(n > 0) || (b.suspendUntil !== null && b.suspendUntil > s.turn) || !m.buses[id]) return;
      out.buses.push({ id: id, name: b.name, n: n, feeds: b.feeds, pay: RW.buses.stateName(b.funder), pieces: m.buses[id].map(function (p) { return { p: p, n: n }; }) });
    });
    return out;
  }

  // one curve for each pair of neighboring stations, shared by every route that uses it
  var EDGE = {};
  function legs(p, bus) {
    var X = M().stations, share = 1, c = p.split(' ').map(function (t) { var a = t.split(':'); if (a[1]) share = +a[1]; return [a[0], share]; });
    function tan(i) { var a = X[c[Math.max(0, i - 1)][0]], b = X[c[Math.min(c.length - 1, i + 1)][0]], l = Math.sqrt((b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])) || 1; return [(b[1] - a[1]) / l, (b[2] - a[2]) / l]; }
    var out = [];
    for (var i = 1; i < c.length; i++) {
      var a = c[i - 1][0], b = c[i][0], k = (bus ? 'bus-' : '') + (a < b ? a + '-' + b : b + '-' + a);
      if (!EDGE[k]) {
        var A = X[a], Z = X[b], l = Math.sqrt((Z[1] - A[1]) * (Z[1] - A[1]) + (Z[2] - A[2]) * (Z[2] - A[2])) / 3, u = tan(i - 1), v = tan(i), q = 0.22;
        if (c.length === 2) { u = [u[0] - u[1] * q, u[1] + u[0] * q]; v = [v[0] + v[1] * q, v[1] - v[0] * q]; }
        EDGE[k] = { a: a, b: b, d: 'M' + A[1] + ' ' + A[2] + 'C' + [A[1] + u[0] * l, A[2] + u[1] * l, Z[1] - v[0] * l, Z[2] - v[1] * l].map(function (z) { return z.toFixed(1); }).join(' ') + ' ' + Z[1] + ' ' + Z[2] };
      }
      out.push([k, c[i - 1][1]]);
    }
    return out;
  }
  // round trips a day on each section of line, by kind of service and by route
  function net(list, bus) {
    var e = {};
    list.forEach(function (t) {
      t.pieces.forEach(function (pc) {
        legs(pc.p, bus).forEach(function (g) {
          var o = e[g[0]] = e[g[0]] || { n: 0, by: {}, ids: {} }, v = pc.n < 1 ? pc.n : Math.max(1, Math.round(pc.n * g[1]));
          o.n += v; o.by[t.kind || 'BUS'] = (o.by[t.kind || 'BUS'] || 0) + v; o.ids[t.id] = (o.ids[t.id] || 0) + v;
        });
      });
    });
    return e;
  }

  // ---------- drawing ----------
  var opt = { col: 'type', NEC: true, SS: true, LD: true, BUS: false, WORKS: true }, sel = null, reg = 0, view = null, shown = null, watch = null;
  var KIND = { NEC: 'Northeast Corridor', SS: 'State routes', LD: 'Long-distance', BUS: 'Connecting buses', WORKS: 'Under construction' };
  var REG = [['Whole country'], ['Northeast', 'BOS WAS BUF POR', 18], ['Southeast', 'WAS MIA NOL', 18], ['Midwest', 'CHI MSP KCY STL DET CIN', 18], ['Texas and Oklahoma', 'OKC HOS SAS ELP NOL', 18], ['California', 'SAC SAN SFC LVS', 22], ['Pacific Northwest', 'VAC EUG SPK', 22]];
  function width(n) { return 1.3 + 1.35 * Math.sqrt(n); }
  function busWidth(n) { return 1.4 + 0.7 * Math.sqrt(n); }
  function band(n) { return n < 1 ? 1 : n < 3 ? 2 : n < 9 ? 3 : n < 25 ? 4 : 5; }
  function trips(n) {
    if (n < 0.95) return Math.round(n * 7) + ' round trips a week';
    var k = Math.round(n); return k + ' round trip' + (k === 1 ? '' : 's') + ' a day';
  }

  // the card's frame; app.js puts it in the page and calls mount() once it is there
  function html(open) {
    var box = function (k) { return '<label><input type="checkbox" data-maplay="' + k + '"' + (opt[k] ? ' checked' : '') + '> ' + KIND[k] + '</label>'; };
    return '<details class="segbox netmap" data-keep="briefMap"' + (open ? ' open' : '') + '><summary><strong>Network map</strong><span class="small muted">Trains and buses on the current timetable</span></summary>' +
      '<div class="mapbar"><select id="map-region" aria-label="Jump to a region">' + REG.map(function (r, i) { return '<option value="' + i + '"' + (i === reg ? ' selected' : '') + '>' + r[0] + '</option>'; }).join('') + '</select>' +
      '<select id="map-color" aria-label="Color lines by"><option value="type"' + (opt.col === 'type' ? ' selected' : '') + '>Color by service</option><option value="freq"' + (opt.col === 'freq' ? ' selected' : '') + '>Color by frequency</option></select>' +
      ['NEC', 'SS', 'LD', 'BUS', 'WORKS'].map(box).join('') + '</div>' +
      '<div class="mapgrid"><div><div class="mapbox"><svg role="img" aria-label="Map of the network. Every route and its round trips are also listed on the National timetable tab."></svg>' +
      '<div class="mapzoom"><button data-mapzoom="1" aria-label="Zoom in">+</button><button data-mapzoom="-1" aria-label="Zoom out">−</button></div><div class="maptip" hidden></div></div><div class="mapkey small muted"></div></div><div class="mapinfo" aria-live="polite"></div></div></details>';
  }

  function mount(root, s, lv, go) {
    var m = M(), X = m.stations, sv = services(s, lv), svg = root.querySelector('svg'), tip = root.querySelector('.maptip'), N, B, nodes = [], base = 1, T = {}, U = {}, K = {};
    sv.trains.forEach(function (t) { T[t.id] = t; }); sv.buses.forEach(function (b) { U[b.id] = b; }); sv.works.forEach(function (w) { K[w.id] = w; });
    function mk(t, a, p) { var e = document.createElementNS(NS, t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); p.appendChild(e); return e; }
    var g = mk('g', {}, svg); mk('path', { d: m.land, 'class': 'land' }, g); mk('path', { d: m.borders, 'class': 'bord' }, g);
    var L = {}; ['bus', 'hl', 'line', 'works', 'hit'].forEach(function (k) { L[k] = mk('g', {}, g); }); L.st = mk('g', {}, svg); L.lab = mk('g', {}, svg);
    // a selection from an earlier quarter may be gone
    if (sel && ((sel.r && !T[sel.r]) || (sel.b && !U[sel.b]) || (sel.w && !K[sel.w]))) sel = null;

    function selected() {
      if (!sel) return [];
      if (sel.e) return [sel.e];
      var o = sel.r ? T[sel.r] : sel.b ? U[sel.b] : sel.w ? K[sel.w] : null, k = [];
      if (o) o.pieces.forEach(function (pc) { legs(pc.p, !!sel.b).forEach(function (l) { k.push(l[0]); }); });
      return k;
    }
    function draw() {
      var nd = {}, on = {}, hit = [], out = [], picked = selected(), still = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
      N = net(sv.trains.filter(function (t) { return opt[t.kind]; })); B = opt.BUS ? net(sv.buses, true) : {};
      picked.forEach(function (k) { on[k] = 1; });
      function stop(k) { nd[EDGE[k].a] = nd[EDGE[k].b] = 1; }
      Object.keys(N).sort(function (a, b) { return N[a].n - N[b].n; }).forEach(function (k) {
        var o = N[k], ty = Object.keys(o.by).sort(function (a, b) { return o.by[b] - o.by[a]; })[0]; stop(k);
        out.push('<path class="ln' + (on[k] ? ' sel' : '') + '"' + (shown && !shown[k] ? ' data-fresh="1"' : '') + ' d="' + EDGE[k].d + '" style="stroke:var(--map-' + (opt.col === 'type' ? ty : 'f' + band(o.n)) + ');stroke-width:' + width(o.n).toFixed(1) + '"/>');
        hit.push('<path class="hit" data-e="' + k + '" d="' + EDGE[k].d + '"/>');
      });
      L.line.innerHTML = out.join('');
      shown = shown || {}; Object.keys(net(sv.trains)).forEach(function (k) { shown[k] = 1; });
      L.bus.innerHTML = Object.keys(B).map(function (k) { stop(k); hit.unshift('<path class="hit" data-b="' + Object.keys(B[k].ids)[0] + '" d="' + EDGE[k].d + '"/>'); return '<path class="ln bus' + (on[k] ? ' sel' : '') + '" d="' + EDGE[k].d + '" style="stroke-width:' + busWidth(B[k].n).toFixed(1) + '"/>'; }).join('');
      L.works.innerHTML = !opt.WORKS ? '' : sv.works.map(function (w) {
        return w.pieces.map(function (pc) { return legs(pc.p).map(function (l) { stop(l[0]); hit.unshift('<path class="hit" data-w="' + w.id + '" d="' + EDGE[l[0]].d + '"/>'); return '<path class="ln works' + (on[l[0]] ? ' sel' : '') + '" d="' + EDGE[l[0]].d + '"/>'; }).join(''); }).join('');
      }).join('');
      L.hit.innerHTML = hit.join('');
      picked.forEach(stop);
      L.hl.innerHTML = Object.keys(on).map(function (k) { return '<path class="hl" d="' + EDGE[k].d + '" style="stroke-width:' + ((N[k] ? width(N[k].n) : B[k] ? busWidth(B[k].n) : 1.5) + 7).toFixed(1) + '"/>'; }).join('');
      svg.classList.toggle('dim', !!(sel && (sel.r || sel.b || sel.w)));
      nodes = Object.keys(nd).map(function (c) { return { c: c, x: X[c][1], y: X[c][2], t: X[c][3] }; }).sort(function (a, b) { return a.t - b.t; });
      if (!still) L.line.querySelectorAll('[data-fresh]').forEach(function (p) {
        p.setAttribute('pathLength', 1);
        p.animate([{ strokeDasharray: '0 1.1' }, { strokeDasharray: '1 1.1' }], { duration: 1200, easing: 'ease-out' }).onfinish = function () { p.removeAttribute('pathLength'); };
      });
      place(); key(); info();
    }
    // stations and labels stay the same size at every zoom; a label is dropped where it would cover another
    function place() {
      var W = svg.clientWidth, H = svg.clientHeight; if (!W || !view) return;
      var k = base * view.k, near = view.k * Math.min(1, W / 900), lim = near > 3.2 ? 3 : near > 1.5 ? 2 : 1, box = [], out = '', on = {};
      g.setAttribute('transform', 'translate(' + view.x + ' ' + view.y + ') scale(' + k + ')');
      svg.style.touchAction = view.k > 1.15 ? 'none' : 'pan-y';
      if (sel && !sel.s) selected().forEach(function (e) { on[EDGE[e].a] = on[EDGE[e].b] = 1; });
      if (sel && sel.s) on[sel.s] = 1;
      var vis = nodes.map(function (n) { return { c: n.c, t: n.t, x: n.x * k + view.x, y: n.y * k + view.y }; }).filter(function (n) { return n.x > -20 && n.y > -20 && n.x < W + 20 && n.y < H + 20; });
      L.st.innerHTML = vis.filter(function (n) { return near > 0.75 || n.t <= lim || on[n.c]; }).map(function (n) {
        var r = n.t === 1 ? 4 : view.k > 2 ? 3.4 : n.t === 2 ? 2.8 : 2;
        if (n.t <= lim) box.push([n.x - r - 1, n.y - r - 1, n.x + r + 1, n.y + r + 1, n.c]);
        return '<circle class="st" data-s="' + n.c + '" cx="' + n.x.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" r="' + r + '" stroke-width="' + (n.t === 1 ? 1.8 : 1.2) + '"/>';
      }).join('');
      vis.filter(function (n) { return n.t <= lim || (sel && sel.s === n.c) || (on[n.c] && view.k > 1.4); }).forEach(function (n) {
        var nm = X[n.c][0], w = nm.length * 6.7 + 4;
        [[8, 4, 'start'], [-8, 4, 'end'], [0, -9, 'middle'], [0, 18, 'middle']].some(function (a) {
          var x0 = a[2] === 'start' ? n.x + a[0] : a[2] === 'end' ? n.x + a[0] - w : n.x - w / 2, b = [x0, n.y + a[1] - 12, x0 + w, n.y + a[1] + 3];
          if (b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - 2) return false;
          if (box.some(function (q) { return q[4] !== n.c && q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]; })) return false;
          box.push(b.concat('#')); out += '<text class="lab' + (n.t === 1 ? ' big' : '') + '" x="' + (n.x + a[0]).toFixed(1) + '" y="' + (n.y + a[1]).toFixed(1) + '" text-anchor="' + a[2] + '">' + esc(nm) + '</text>';
          return true;
        });
      });
      L.lab.innerHTML = out;
    }
    function key() {
      function sw(c, w, t) { return '<span><i style="height:' + Math.round(w) + 'px;background:var(--map-' + c + ')"></i>' + t + '</span>'; }
      root.querySelector('.mapkey').innerHTML = (opt.col === 'type' ? sw('NEC', 5, 'Northeast Corridor') + sw('SS', 5, 'State route') + sw('LD', 5, 'Long-distance') + '<span>Round trips a day: ' + [1, 5, 15, 40].map(function (n) { return '<i style="height:' + Math.round(width(n)) + 'px;background:var(--muted)"></i>' + n; }).join(' ') + '</span>'
        : sw('f1', 2, 'Less than daily') + sw('f2', width(2), '1 to 2 round trips a day') + sw('f3', width(6), '3 to 8') + sw('f4', width(15), '9 to 24') + sw('f5', width(45), '25 or more')) +
        (opt.BUS ? '<span><i class="dash" style="border-top:3px dotted var(--map-BUS)"></i>Connecting bus</span>' : '') + (opt.WORKS && sv.works.length ? '<span><i class="dash" style="border-top:2px dashed var(--map-works)"></i>Under construction</span>' : '');
    }
    function dot(k) { return '<i class="mapdot" style="background:var(--map-' + k + ')"></i>'; }
    function row(id, n) { return '<button data-mapr="' + id + '"><span>' + dot(T[id].kind) + esc(T[id].name) + '</span><span class="muted">' + trips(n).replace(/ round trips?/, '') + '</span></button>'; }
    function rows(list) { return '<div class="maprows">' + list.join('') + '</div>'; }
    function many(o) { return rows(Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).map(function (id) { return row(id, o[id]); })); }
    function date(t) { return RW.engine.turnInfo(t).label; }
    function to(t, txt) { return '<p><button class="ghost small" data-mapgo="' + t + '">' + txt + '</button></p>'; }
    function info() {
      var h = '', o;
      if (!sel) {
        var top = Object.keys(N).sort(function (a, b) { return N[b].n - N[a].n; })[0], fresh = sv.trains.filter(function (t) { return t.opened !== undefined && t.opened !== null && t.opened <= s.turn && t.opened >= s.turn - 1; }), done = RW.engine.recentWorks(s);
        h = '<dl><dt>Train routes running</dt><dd>' + sv.trains.length + '</dd><dt>Connecting bus routes</dt><dd>' + sv.buses.length + '</dd>' + (top ? '<dt>Busiest section</dt><dd>' + esc(X[EDGE[top].a][0]) + '–' + esc(X[EDGE[top].b][0]) + ', about ' + trips(N[top].n) + '</dd>' : '') + '</dl>';
        if (fresh.length) h += '<h4>Opened or extended in the last two quarters</h4>' + rows(fresh.map(function (t) { return row(t.id, t.n); }));
        if (done.length) h += '<h4>Track work finished in the last two quarters</h4>' + rows(done.map(function (x) { return '<button data-mapgo="capital"><span>' + esc(x.name) + '</span><span class="muted">' + date(x.turn) + '</span></button>'; }));
        if (sv.works.length) h += '<h4>Under construction</h4>' + rows(sv.works.map(function (w) { return '<button data-mapw="' + w.id + '"><span>' + esc(w.name) + '</span><span class="muted">' + date(w.end) + '</span></button>'; }));
        if (sv.suspended.length) h += '<h4>Suspended</h4><p class="small">' + esc(sv.suspended.join(', ')) + '</p>';
        h += '<p class="small muted">Pick a line or station to see its trains. The map shows what you set on the other tabs.</p>';
      } else if (sel.r) {
        o = T[sel.r]; var q = byId(s, sel.r).q, nec = RW.engine.isProduct(o.id);
        h = '<h3>' + dot(o.kind) + esc(o.name) + '</h3><p>' + trips(o.n) + '</p><dl><dt>Paid for by</dt><dd>' + esc(o.pay) + '</dd><dt>Route miles</dt><dd>' + Math.round(o.miles).toLocaleString() + '</dd>' + (q && s.last ? '<dt>Riders last quarter</dt><dd>' + Math.round(q.riders).toLocaleString() + '</dd>' : '') + '</dl>' +
          to(nec ? 'nec' : 'network', nec ? 'Open the corridor timetables' : 'Open the National timetable');
      } else if (sel.b) {
        o = U[sel.b]; h = '<h3>' + dot('BUS') + esc(o.name) + '</h3><p>Connecting bus, ' + trips(o.n) + ', paid for by ' + esc(o.pay) + '.</p>' + (T[o.feeds] ? '<h4>Feeds</h4>' + rows([row(o.feeds, T[o.feeds].n)]) : '') + to('buses', 'Open Connecting buses');
      } else if (sel.w) {
        o = K[sel.w]; h = '<h3>' + esc(o.name) + '</h3><p>Under construction; due to open in ' + date(o.end) + '.</p>' + to('newroutes', 'Open New routes');
      } else if (sel.e) {
        o = N[sel.e]; h = '<h3>' + esc(X[EDGE[sel.e].a][0]) + '–' + esc(X[EDGE[sel.e].b][0]) + '</h3>' + (o ? '<p>About ' + trips(o.n) + '.</p>' + many(o.ids) : '<p>No trains on the layers shown.</p>');
      } else {
        var ids = {}; Object.keys(N).forEach(function (k) { if (EDGE[k].a === sel.s || EDGE[k].b === sel.s) Object.keys(N[k].ids).forEach(function (id) { ids[id] = Math.max(ids[id] || 0, N[k].ids[id]); }); });
        h = '<h3>' + esc(X[sel.s][0]) + '</h3>' + (Object.keys(ids).length ? '<p class="small muted">Routes through this point; some trains may pass without stopping.</p>' + many(ids) : '<p>No trains on the layers shown.</p>');
      }
      root.querySelector('.mapinfo').innerHTML = h + (sel ? '<p><button class="small" data-mapclear="1">Back to the summary</button></p>' : '');
    }
    function pick(x) { sel = x; if (x && x.r) opt[T[x.r].kind] = true; if (x && x.b) opt.BUS = true; if (x && x.w) opt.WORKS = true; boxes(); draw(); }
    function boxes() { root.querySelectorAll('[data-maplay]').forEach(function (e) { e.checked = !!opt[e.dataset.maplay]; }); }

    // ---------- view ----------
    function scale() { base = Math.min(svg.clientWidth / m.W, svg.clientHeight / m.H); }
    function fit() {
      var r = REG[reg], b = [-6, -26, m.W + 6, m.H];
      if (r[1]) { var a = r[1].split(' ').map(function (c) { return X[c]; }), xs = a.map(function (q) { return q[1]; }), ys = a.map(function (q) { return q[2]; }); b = [Math.min.apply(0, xs) - r[2], Math.min.apply(0, ys) - r[2], Math.max.apply(0, xs) + r[2], Math.max.apply(0, ys) + r[2]]; }
      var W = svg.clientWidth, H = svg.clientHeight, k = Math.min(W / (b[2] - b[0]), H / (b[3] - b[1])); scale();
      view = { k: k / base, x: W / 2 - (b[0] + b[2]) / 2 * k, y: H / 2 - (b[1] + b[3]) / 2 * k, W: W, H: H };
    }
    function hold() { var k = base * view.k, e = 80; view.x = Math.min(svg.clientWidth - e, Math.max(e - m.W * k, view.x)); view.y = Math.min(svg.clientHeight - e, Math.max(e - m.H * k, view.y)); }
    function zoom(f, cx, cy) { var k = Math.min(28, Math.max(0.8, view.k * f)); f = k / view.k; view.x = cx - (cx - view.x) * f; view.y = cy - (cy - view.y) * f; view.k = k; hold(); place(); }
    if (watch) watch.disconnect();
    watch = new ResizeObserver(function () {
      var W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
      if (!view || view.W !== W || view.H !== H) fit(); else scale();
      place();
    });
    watch.observe(svg);

    // ---------- controls ----------
    root.querySelector('#map-region').onchange = function () { reg = +this.value; fit(); place(); };
    root.querySelector('#map-color').onchange = function () { opt.col = this.value; draw(); };
    root.querySelectorAll('[data-maplay]').forEach(function (e) { e.onchange = function () { opt[e.dataset.maplay] = e.checked; draw(); }; });
    root.querySelectorAll('[data-mapzoom]').forEach(function (e) { e.onclick = function () { zoom(e.dataset.mapzoom === '1' ? 1.6 : 1 / 1.6, svg.clientWidth / 2, svg.clientHeight / 2); }; });
    root.querySelector('.mapinfo').onclick = function (ev) {
      var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
      if (d.mapr) pick({ r: d.mapr }); else if (d.mapw) pick({ w: d.mapw }); else if (d.mapclear) pick(null); else if (d.mapgo) go(d.mapgo);
    };
    function pt(e) { var r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    // the wheel scrolls the page until the map has been clicked, so that it does not catch someone reading down the tab
    var active = false, fing = {}, moved = 0;
    svg.addEventListener('wheel', function (e) {
      if (!active && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault(); var p = pt(e); zoom(Math.exp(-Math.max(-80, Math.min(80, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.004)), p[0], p[1]);
    }, { passive: false });
    svg.addEventListener('pointerleave', function () { active = false; tip.hidden = true; });
    svg.addEventListener('pointerdown', function (e) { if (!Object.keys(fing).length) moved = 0; active = true; fing[e.pointerId] = pt(e); try { svg.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ } });
    svg.addEventListener('pointermove', function (e) {
      var o = fing[e.pointerId], ids = Object.keys(fing), p = pt(e);
      if (!o) { if (e.pointerType !== 'touch') hover(e.target.dataset, p); return; }
      if (ids.length === 1) {
        moved += Math.abs(p[0] - o[0]) + Math.abs(p[1] - o[1]);
        if (moved > 5) { svg.classList.add('drag'); tip.hidden = true; view.x += p[0] - o[0]; view.y += p[1] - o[1]; hold(); place(); fing[e.pointerId] = p; }
        return;
      }
      var z = fing[ids.filter(function (i) { return i !== String(e.pointerId); })[0]], d0 = Math.sqrt(Math.pow(o[0] - z[0], 2) + Math.pow(o[1] - z[1], 2)), d1 = Math.sqrt(Math.pow(p[0] - z[0], 2) + Math.pow(p[1] - z[1], 2));
      moved = 99; fing[e.pointerId] = p; if (d0 > 5) zoom(d1 / d0, z[0], z[1]);
    });
    function up(e) {
      if (!fing[e.pointerId]) return; delete fing[e.pointerId]; svg.classList.remove('drag');
      if (e.type !== 'pointerup' || Object.keys(fing).length || moved > 5) return;
      var el = document.elementFromPoint(e.clientX, e.clientY), d = el && svg.contains(el) ? el.dataset : {}, ids;
      if (d.s) pick({ s: d.s });
      else if (d.e) { ids = Object.keys(N[d.e].ids); pick(ids.length === 1 ? { r: ids[0] } : { e: d.e }); }
      else if (d.b) pick({ b: d.b }); else if (d.w) pick({ w: d.w }); else if (sel) pick(null);
    }
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    function hover(d, p) {
      var h = '';
      if (d.s) h = '<strong>' + esc(X[d.s][0]) + '</strong>';
      else if (d.e && N[d.e]) { var ids = Object.keys(N[d.e].ids); h = '<strong>About ' + trips(N[d.e].n) + '</strong><br>' + ids.slice(0, 6).map(function (i) { return esc(T[i].name); }).join('<br>') + (ids.length > 6 ? '<br>and ' + (ids.length - 6) + ' more' : ''); }
      else if (d.b) h = '<strong>' + esc(U[d.b].name) + '</strong><br>Connecting bus, ' + trips(U[d.b].n);
      else if (d.w) h = '<strong>' + esc(K[d.w].name) + '</strong><br>Opens in ' + date(K[d.w].end);
      tip.hidden = !h; if (!h) return;
      tip.innerHTML = h;
      tip.style.left = Math.max(4, Math.min(p[0] + 14, svg.clientWidth - tip.offsetWidth - 6)) + 'px'; tip.style.top = Math.max(4, Math.min(p[1] + 14, svg.clientHeight - tip.offsetHeight - 6)) + 'px';
    }
    draw();
  }
  // a new or resumed game starts with a clean map
  function reset() { sel = null; shown = null; view = null; reg = 0; }

  RW.map = { services: services, net: net, legs: legs, html: html, mount: mount, reset: reset };
})(RW);
