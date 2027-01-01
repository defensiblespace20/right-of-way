// Assists: optional automation for players who want to play at the strategy level.
// Each assist rewrites some of the levers from the start-of-quarter levers (s.levers) and the forecast,
// so running it again gives the same answer. The player's other levers are left alone.
(function (RW) {
  var E = RW.engine, D = RW.data;
  var LIST = [
    { id: 'yield', name: 'Auto yield management', short: 'yield', describe: 'Sets each route\'s fare (and long-distance sleeper fares) from next quarter\'s forecast load: up where trains sell out, down where seats go empty.' },
    { id: 'inventory', name: 'Auto inventory management', short: 'inventory', describe: 'Lengthens trains that will sell out and shortens trains that will run empty, within the cars each fleet pool has spare. It fills trains to about 90% before leaving riders behind, and never takes cars from another route.' },
    { id: 'crews', name: 'Auto crew hiring', short: 'crews', describe: 'Hires each craft enough to replace attrition and close any gap with what the timetable needs, allowing for the qualification lag.' },
    { id: 'maint', name: 'Auto maintenance', short: 'maintenance', describe: 'Sets fleet overhauls by condition: high where a pool is wearing out (condition below 90), normal otherwise.' }
  ];

  // add and shed: loads above which a longer train is tried, below which a shorter one. Above "full", a car is added even
  // if it loses a little, up to "loss" $M a quarter on that route, so riders aren't left behind. cars, coaches, sleepers:
  // how long trains may grow (the longest platforms and yards commonly used; est), or a few cars over the starting length
  var INV = { add: 0.75, shed: 0.75, full: 0.9, loss: 0.25, cars: 10, coaches: 8, sleepers: 5, parts: null };
  // lv.mine holds the fields the player has set by hand this quarter ('fare:ner', 'cars:ner', 'hiring:engineers',
  // 'overhaul:amfleet1' ...); assists leave those alone
  function mine(lv, k) { return !!(lv.mine && lv.mine[k]) || carLocked(lv, k); }
  // lv.carLock holds the routes whose cars the player has locked; it carries over from quarter to quarter
  function carLocked(lv, k) { var i = k.indexOf(':'), L = lv.carLock; return !!L && /^(cars|coaches|sleepers|extra)$/.test(k.slice(0, i)) && !!L[k.slice(i + 1)]; }
  function on(s, id) { return !!(s.assists && s.assists[id]); }
  function any(s) { return LIST.some(function (a) { return on(s, a.id); }); }
  function fixedCars(r) { return r.pools[0] === 'acela' || r.pools[0] === 'airo'; }
  function live(r) { return r.active && !r.suspended; }
  function load(seg) { return seg && seg.cap > 0 ? seg.demand / seg.cap : null; }

  // move a fare by a step without pulling a fare the player set outside the assist's range back into it
  function fareMove(cur, d, lo, hi) { cur = +cur || 0; if (d > 0) return Math.min(cur + d, Math.max(hi, cur)); if (d < 0) return Math.max(cur + d, Math.min(lo, cur)); return cur; }
  // load targets for the inventory assist (percent): add a car above the target, drop one below target - 10
  function target(lv, k) { var t = lv.loadTarget || {}; return (k === 'sleepers' ? +t.sleeper || 75 : +t.seat || 75) / 100; }
  // fare step from a load: bigger moves when far from the sweet spot
  function fareStep(l) { return l === null ? 0 : l > 0.95 ? 5 : l > 0.85 ? 3 : l < 0.4 ? -5 : l < 0.5 ? -3 : 0; }

  // pools a route's train draws on, from the pool check
  function poolsOf(pc, id) { return Object.keys(pc).filter(function (p) { return pc[p].routes.some(function (q) { return q.id === id; }); }); }

  // One change: try it, keep it only if no pool it touches drops below full cover (or gets worse if already short).
  function tryAdd(s, lv, id, fn, undo) {
    var before = E.poolCheck(s, lv);
    fn();
    var after = E.poolCheck(s, lv), bad = poolsOf(after, id).some(function (p) { return after[p].cover < 1 && after[p].cover < (before[p] ? before[p].cover : 9) - 1e-9; });
    if (bad) undo();
    return !bad;
  }

  function inventory(s, lv, base) {
    var moves = [];
    s.routes.forEach(function (r) {
      if (!live(r)) return;
      var x = lv.routes[r.id], b = base.routes[r.id] || x;
      if (r.line === 'LD') { if (!mine(lv, 'coaches:' + r.id)) x.coaches = b.coaches; if (!mine(lv, 'sleepers:' + r.id)) x.sleepers = b.sleepers; }
      else if (RW.engine.corrOpts(r)) { if (!mine(lv, 'extra:' + r.id)) x.extra = b.extra || 0; }
      else if (!fixedCars(r) && !mine(lv, 'cars:' + r.id)) x.cars = b.cars;
    });
    var fc = E.forecast(s, lv);
    s.routes.forEach(function (r) {
      if (!live(r)) return;
      var x = lv.routes[r.id], f = fc[r.id]; if (!f || !f.cap) return;
      if (INV.parts && INV.parts.indexOf(r.line === 'LD' ? 'ld' : RW.engine.corrOpts(r) ? 'extra' : 'cars') < 0) return;
      if (r.line === 'LD') {
        var lc = load(f.seg.coach), ls = load(f.seg.sleeper);
        if (lc !== null) moves.push({ r: r, l: lc, k: 'coaches', lo: Math.max(1, r.coaches0 - 2), hi: Math.min(12, Math.max(INV.coaches, r.coaches0 + 2)) });
        if (ls !== null && r.sleepers0 > 0) moves.push({ r: r, l: ls, k: 'sleepers', lo: Math.max(1, r.sleepers0 - 1), hi: Math.min(10, Math.max(INV.sleepers, r.sleepers0 + 2)) });
      } else if (RW.engine.corrOpts(r)) {
        var le = f.demand / f.cap;
        moves.push({ r: r, l: le, k: 'extra', lo: 0, hi: D.corridorEquip.max });
      } else if (!fixedCars(r)) {
        var l = f.demand / f.cap;
        moves.push({ r: r, l: l, k: 'cars', lo: Math.max(2, r.cars0 - 2), hi: Math.min(20, Math.max(INV.cars, r.cars0 + 3)) });
      }
    });
    // each move is a one-car step, kept only if the forecast says the route's result improves:
    // shorten trains first, so the cars are free for the busiest ones, then lengthen the fullest trains. A train that is
    // nearly full gets its car even at a small loss
    function net(id) { var f = E.forecast(s, lv)[id]; return f ? f.net : 0; }
    moves = moves.filter(function (m) { return !mine(lv, m.k + ':' + m.r.id); });
    function step(m, d) {
      var x = lv.routes[m.r.id], v = +x[m.k] || 0;
      if (v + d < m.lo || v + d > m.hi) return;
      var before = net(m.r.id);
      var ok = d > 0 ? tryAdd(s, lv, m.r.id, function () { x[m.k] = v + d; }, function () { x[m.k] = v; }) : (x[m.k] = v + d, true);
      var least = d > 0 && m.l > Math.max(INV.full, addAt(m)) ? -INV.loss : 0.05;
      if (ok && net(m.r.id) <= before + least) x[m.k] = v;
    }
    var custom = !!lv.loadTarget;
    function addAt(m) { return custom ? target(lv, m.k) : INV.add; }
    function shedAt(m) { return custom ? target(lv, m.k) - 0.10 : INV.shed; }
    moves.filter(function (m) { return m.l < shedAt(m); }).sort(function (a, b) { return a.l - b.l; }).forEach(function (m) { step(m, -1); });
    moves.filter(function (m) { return m.l > addAt(m); }).sort(function (a, b) { return b.l - a.l; }).forEach(function (m) { step(m, 1); });
  }

  function yieldMgmt(s, lv, base) {
    s.routes.forEach(function (r) { if (!live(r)) return; var x = lv.routes[r.id], b = base.routes[r.id] || x; if (!mine(lv, 'fare:' + r.id)) x.fare = b.fare || 0; if (r.line === 'LD' && !mine(lv, 'slFare:' + r.id)) x.slFare = b.slFare || 0; });
    var fc = E.forecast(s, lv), P = D.params;
    s.routes.forEach(function (r) {
      if (!live(r)) return;
      var x = lv.routes[r.id], f = fc[r.id]; if (!f || !f.cap) return;
      if (r.line === 'LD') {
        if (!mine(lv, 'fare:' + r.id)) x.fare = fareMove(x.fare, fareStep(load(f.seg.coach)), -10, 20);
        if (r.sleepers0 > 0 && f.seg.sleeper && !mine(lv, 'slFare:' + r.id)) x.slFare = fareMove(x.slFare, fareStep(load(f.seg.sleeper)), Math.max(-15, D.sleeper.fareMin), Math.min(30, D.sleeper.fareMax));
      } else if (!mine(lv, 'fare:' + r.id)) x.fare = fareMove(x.fare, fareStep(f.demand / f.cap), Math.max(-10, P.fareMin), Math.min(20, P.fareMax));
    });
  }

  // hire to replace attrition, plus half the gap the staff will have once today's trainees qualify
  function crews(s, lv) {
    var W = D.params.workforce;
    Object.keys(s.crafts).forEach(function (id) {
      if (mine(lv, 'hiring:' + id)) return;
      var c = s.crafts[id];
      var inPipe = E.sum(c.pipeline, function (q) { return q.n; }) * W.graduateRate;
      var proj = c.staff + inPipe - c.staff * W.attritionQ * c.lag;
      var need = c.required * 1.02 - proj;
      lv.hiring[id] = E.clamp(Math.round((c.staff * W.attritionQ + 0.5 * need) / W.graduateRate), 0, E.hireCap(s, id));
    });
  }

  function maint(s, lv) {
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id]; if (pl.stateOwned || mine(lv, 'overhaul:' + id)) return;
      var c = pl.condition === undefined ? 1 : pl.condition;
      lv.overhaul[id] = c < 0.9 ? 'high' : 'normal';
    });
  }

  // Apply every assist that is on. Returns the levers it changed, for the UI to mark them.
  // opts.light skips inventory, the slow one (it tries each car change against the forecast)
  function apply(s, lv, opts) {
    if (!any(s)) return lv;
    opts = opts || {};
    var base = s.levers;
    if (on(s, 'maint')) maint(s, lv);
    if (on(s, 'crews')) crews(s, lv);
    if (on(s, 'inventory') && !opts.light) inventory(s, lv, base);
    if (on(s, 'yield')) yieldMgmt(s, lv, base);
    return lv;
  }

  // What the assists are setting this quarter, against the levers the quarter started with. Fields the player set
  // by hand are left out. Returns [{assist, key, label, from, to}].
  function changes(s, lv) {
    var out = [], base = s.levers;
    function add(a, key, label, from, to, always) { if (on(s, a) && !mine(lv, key) && (always || String(from) !== String(to))) out.push({ assist: a, key: key, label: label, from: from, to: to }); }
    s.routes.forEach(function (r) {
      if (!live(r)) return;
      var x = lv.routes[r.id], b = base.routes[r.id]; if (!x || !b) return;
      add('yield', 'fare:' + r.id, r.name + ' fare', (b.fare || 0) + '%', (x.fare || 0) + '%');
      if (r.line === 'LD') {
        add('yield', 'slFare:' + r.id, r.name + ' sleeper fare', (b.slFare || 0) + '%', (x.slFare || 0) + '%');
        add('inventory', 'coaches:' + r.id, r.name + ' coaches', b.coaches, x.coaches);
        add('inventory', 'sleepers:' + r.id, r.name + ' sleepers', b.sleepers, x.sleepers);
      } else if (RW.engine.corrOpts(r)) add('inventory', 'extra:' + r.id, r.name + ' added Amtrak cars', b.extra || 0, x.extra || 0);
      else if (!fixedCars(r)) add('inventory', 'cars:' + r.id, r.name + ' cars', b.cars, x.cars);
    });
    Object.keys(s.crafts).forEach(function (id) { add('crews', 'hiring:' + id, s.crafts[id].name + ' hires', base.hiring[id], lv.hiring[id], true); });
    Object.keys(s.pools).forEach(function (id) { add('maint', 'overhaul:' + id, s.pools[id].name + ' overhauls', base.overhaul[id], lv.overhaul[id]); });
    return out;
  }

  function difficulty(s) { return E.difficultyOf(s); }

  RW.assists = { INV: INV, changes: changes, mine: mine, carLocked: carLocked, list: LIST, apply: apply, on: on, any: any, difficulty: difficulty };
})(RW);
