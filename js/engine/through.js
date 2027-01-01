// Right of Way: through cars and trains that split (data: js/data/through.js).
// Today's riders, cars and costs already include today's through cars, so only changes from January 2027 count.
//   section: the route's coach and sleeper markets divide between the two ends, each with its own cars. With no choice made,
//     cars are shared as they are today and nothing changes.
//   join: riders who no longer have to change trains are added to both trains; the cars add seats to both, and their cost
//     (car-miles past the train's own, and switching) goes to the train they start on.
(function (RW) {
  var D = RW.data;
  function X() { return D.through; }
  function E() { return RW.engine; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function def(id) { return X().pairs.filter(function (p) { return p.id === id; })[0]; }
  function route(s, id) { return s.routes.filter(function (r) { return r.id === id; })[0]; }
  function runs(r) { return !!r && r.active && !r.suspended && r.rt > 0; }
  function whole(v, a, b) { return clamp(Math.round(+v || 0), a, b); }

  function ensure(s, lv) {
    if (!s.routes) return;
    if (!s.through) {
      s.through = {};
      X().pairs.forEach(function (p) {
        if (p.kind === 'section') s.through[p.id] = { on: true, c: null, s: null };
        else if (p.today) s.through[p.id] = { on: true, c: p.coach0, s: p.sleeper0 };
      });
      // a save from before this: its spare equipment already covered today's through cars, so take them out of the overhead
      if (s.pools) Object.keys(s.pools).forEach(function (id) { var pl = s.pools[id]; if (pl.overhead) pl.overhead = Math.max(1e-6, pl.overhead - demand(s, id)); });
    }
    if (lv) {
      lv.through = lv.through || {};
      Object.keys(s.through).forEach(function (id) { var t = s.through[id]; if (!lv.through[id]) lv.through[id] = { c: t.c, s: t.s }; });
    }
  }

  // the train a join's cars start on: the first in its list that runs
  function mainOf(s, p) { return p.kind === 'section' ? route(s, p.main) : p.main.map(function (id) { return route(s, id); }).filter(runs)[0] || null; }
  function get(rs, r) { return rs ? rs.filter(function (q) { return q.id === r.id; })[0] || r : r; }
  // why a join cannot run now ('' if it can). rs: the routes at the settings being tried
  function blocked(s, p, rs) {
    var a = mainOf(s, p), b = p.kind === 'join' ? route(s, p.other) : null;
    if (!a || !runs(a)) return 'Needs the ' + (p.kind === 'section' ? route(s, p.main).name : p.main.map(function (id) { var r = route(s, id); return r ? r.name : id; }).join(' or ')) + ' running.';
    if (p.kind === 'section') return '';
    var no = p.not && route(s, p.not); if (runs(no)) return 'The ' + no.name + ' already makes this trip in one train.';
    if (!runs(b)) { var q = b || (D.newRoutes.filter(function (n) { return n.id === p.other; })[0] || {}).route; return 'Needs the ' + (q ? q.name : p.other) + ' route open.'; }
    a = get(rs, a); b = get(rs, b);
    if (b.line === 'LD' && a.family !== b.family) return 'Both trains need the same kind of cars, single-level or Superliner.';
    if (b.line !== 'LD' && a.family !== 'single') return 'The ' + (a.name || 'train') + ' needs single-level cars, like the ' + b.name + '.';
    return '';
  }

  function trains(p, a, b) { return Math.min(a.rt, b.rt); }
  // the cars set for a join: what it runs now, or what the settings being tried ask for
  function cars(s, p, lv) {
    var t = s.through && s.through[p.id]; if (!t || !t.on || (t.open !== undefined && s.turn < t.open)) return null;
    var x = lv && lv.through && lv.through[p.id] || t;
    return { c: whole(x.c, 0, X().maxCars), s: whole(x.s, 0, X().maxCars) };
  }
  // cars in service that through cars tie up, in the pool's own units (each set of cars times its cycle in days)
  function demand(s, poolId, lv, rs) {
    var d = 0; if (!s.through) return 0;
    X().pairs.forEach(function (p) {
      if (p.kind !== 'join') return;
      var n = cars(s, p, lv); if (!n || !(n.c + n.s) || blocked(s, p, rs)) return;
      var a = get(rs, mainOf(s, p)), b = get(rs, route(s, p.other)), f = D.families[a.family];
      var k = poolId === f.coach ? n.c : poolId === f.sleeper ? n.s : 0;
      if (k) d += k * trains(p, a, b) * E().cycleDays(a, p.milesA + p.milesB);
    });
    return d;
  }

  // people a year who would make the trip with no change of trains, at f trains a day
  function market(s, p, a, b) {
    if (p.market) return p.market;
    var C = D.network ? D.network.change : {}, k = p.change.split('|');
    return Math.max((C[p.change] || C[k[1] + '|' + k[0]] || 0) / (1 - X().changeLoss), X().minMarket * b.R0);
  }
  // what a join does in a year at n cars and the two trains' settings: riders gained, seats added (in the train's own cars), cost, lateness
  function effect(s, p, a, b, n, base) {
    var o = { c: 0, s: 0, eqA: 0, eqAs: 0, eqB: 0, eqBs: 0, cost: 0, otpA: 0, otpB: 0 }; if (!(n.c + n.s)) return o;
    var K = X(), P = D.params, rtA = base ? a.rt0 : a.rt, rtB = base ? b.rt0 : b.rt, f = Math.min(rtA, rtB), fam = D.families[a.family], f0 = Math.min(1, Math.min(a.rt0, b.rt0));
    var M = market(s, p, a, b) * Math.pow(f / f0, K.freqElast) * (base ? 1 : E().rampMult(s, b)), Ms = M * K.sleeperShare, Mc = M - Ms;
    var fill = function (m, seats) { return m > 0 && seats > 0 ? E().servedShare(seats * f * 730 / m, P.demandCv.LD) : 0; };
    o.c = K.changeLoss * Mc * fill(Mc, n.c * fam.coachSeats); o.s = K.changeLoss * Ms * fill(Ms, n.s * fam.sleeperBerths);
    // seats, as cars on each trip of the train, for the part of its run the cars make
    var pa = f / rtA * Math.min(1, p.milesA / a.miles), pb = f / rtB * Math.min(1, p.milesB / b.miles);
    o.eqA = n.c * pa; o.eqAs = n.s * pa; o.eqB = n.c * pb; o.eqBs = n.s * pb;
    var carMile = a.cost0 * (1 - P.fixedCostShare) * P.carCostShare / a.carsEq0 / (a.rt0 * a.miles);   // $M a year for one car on one daily trip, per mile
    o.cost = f * (carMile * (n.c + 1.5 * n.s) * (p.milesA + p.milesB) + K.switchCost);
    // each train waits for the other's cars
    var late = function (r) { var t = base || !r.q || !r.q.otp ? r.otp0 : r.q.otp; return Math.max(0, 100 - t - K.otpSlack); };
    o.otpA = -K.otpLink * f / rtA * late(b); o.otpB = -K.otpLink * f / rtB * late(a);
    return o;
  }

  // everything a quarter needs, by route, against January 2027
  function quarter(s) {
    var out = {}, K = X(); if (!s.through) return out;
    function at(id) { return out[id] = out[id] || { c: 0, s: 0, carC: 0, carS: 0, cost: 0, otp: 0, sect: null }; }
    K.pairs.forEach(function (p) {
      if (p.kind === 'section') {
        var r = route(s, p.main), t = s.through[p.id]; if (!runs(r) || !t || t.c === null) return;
        var q = at(p.main); q.sect = { share: p.share, coach: t.c, sleeper: t.s, coach0: p.coach0, sleeper0: p.sleeper0 };
        if (!(t.c + t.s)) { q.otp += K.sectionOtp; q.cost -= K.switchCost * r.rt; }
        return;
      }
      var n = cars(s, p), a = mainOf(s, p) || (p.today && route(s, p.main[0])), b = route(s, p.other); if (!a || !b) return;
      if (n && blocked(s, p)) n = null;
      if (!n && !p.today) return;
      if (!runs(a) && !runs(b)) return;
      var x = runs(a) && runs(b) && n ? effect(s, p, a, b, n) : effect(s, p, a, b, { c: 0, s: 0 }), y = p.today ? effect(s, p, a, b, { c: p.coach0, s: p.sleeper0 }, true) : effect(s, p, a, b, { c: 0, s: 0 });
      var A = at(a.id), B = at(b.id);
      A.c += x.c - y.c; A.s += x.s - y.s; B.c += x.c - y.c; B.s += x.s - y.s;
      A.carC += x.eqA - y.eqA; A.carS += x.eqAs - y.eqAs; B.carC += x.eqB - y.eqB; B.carS += x.eqBs - y.eqBs;
      A.cost += x.cost - y.cost; A.otp += x.otpA - y.otpA; B.otp += x.otpB - y.otpB;
    });
    return out;
  }
  // a route's market k with through riders added: { d: riders multiplied, cars: added cars, y: yield multiplied }
  function lift(q, r, g) {
    if (!q || !r.R0) return { d: 1, cars: 0, y: 1 };
    if (g.k === 'coach') return { d: Math.max(0.05, 1 + q.c / (r.R0 * g.share)), cars: q.carC, y: 1 };
    if (g.k === 'sleeper') return { d: Math.max(0.05, 1 + q.s / (r.R0 * g.share)), cars: q.carS, y: 1 };
    var d = Math.max(0.05, 1 + (q.c + q.s) / r.R0);
    return { d: d, cars: q.carC + 0.6 * q.carS, y: 1 + q.s / r.R0 * (X().sleeperYield - 1) / d };
  }
  // riders a dividing train can carry: each end's demand against its own cars. served(cap/demand) gives the share carried
  function sectionServe(q, r, g, d, cap, served) {
    var t = q && q.sect, k = g.k; if (!t || (k !== 'coach' && k !== 'sleeper')) return null;
    var n = k === 'coach' ? r.coaches : r.sleepers, b0 = k === 'coach' ? t.coach0 : t.sleeper0, b = Math.min(n, k === 'coach' ? t.coach : t.sleeper), h = t.share, T = X().sharedTrips;
    if (!(d > 0) || !(cap > 0) || !(n > 0)) return { demand: d, riders: 0 };
    // riders past the split need seats in their own cars; riders on the shared part of the trip can use any seat left over
    var part = function (dd, cc) { return dd > 0 && cc > 0 ? dd * served(cc / dd) : 0; };
    var carry = function (m) { var x = part(d * h * (1 - T), cap * m / n), y = part(d * (1 - h) * (1 - T), cap * (n - m) / n); return x + y + part(d * T, cap - x - y); };
    // no cars to that end (none of either kind, or none of this kind): its riders change trains
    var whole0 = d * served(cap / d), base = Math.max(1e-9, carry(Math.min(n, n * b0 / g.cars0)));
    if (!(b > 0)) { var dm = d * (1 - h * X().changeLoss); return { demand: dm, riders: dm * served(cap / dm) }; }
    return { demand: d, riders: Math.min(d, whole0 * carry(b) / base) };
  }

  // a section's cars when they are shared as in January 2027, in whole cars
  function today(r, p, y) {
    var cs = r.segs[0], sl = r.segs[1];
    return { c: Math.min(Math.max(0, y.coaches - 1), Math.max(1, Math.round(p.coach0 * y.coaches / cs.cars0))), s: sl ? Math.min(+y.sleepers, Math.round(p.sleeper0 * y.sleepers / sl.cars0)) : 0 };
  }

  // the quarter's settings: sections and joins take their new cars; ending today's through cars costs standing
  function apply(s, lv, R) {
    ensure(s, lv);
    Object.keys(s.through).forEach(function (id) {
      var p = def(id), t = s.through[id], x = lv.through[id]; if (!p || !x) return;
      var had = t.c === null || t.c + t.s > 0, r = p.kind === 'section' ? route(s, p.main) : null;
      if (p.kind === 'section' && (x.c === null || x.c === undefined)) { t.c = t.s = null; }
      else {
        t.c = whole(x.c, 0, r ? Math.max(0, r.coaches - 1) : X().maxCars); t.s = whole(x.s, 0, r ? r.sleepers : X().maxCars); x.c = t.c; x.s = t.s;
      }
      var has = t.c === null || t.c + t.s > 0;
      if (had === has) return;
      if (p.kind === 'section' || p.today) {
        var m = has ? X().backMeter : X().endMeter; Object.keys(m).forEach(function (k) { if (s.meters[k] !== undefined) s.meters[k] = clamp(s.meters[k] + m[k], 0, 100); });
        R.notes.push(has ? 'Through cars to ' + p.to + ' are back.' : 'Riders to ' + p.to + ' now change trains at ' + p.at + '. Members of Congress from there are not pleased.');
      } else R.notes.push(has ? 'Through cars from ' + p.from + ' to ' + p.to + ' are running again.' : 'The through cars from ' + p.from + ' to ' + p.to + ' have stopped.');
    });
  }
  function validate(s, lv) {
    var errs = [];
    if (!lv.through || !s.through) return errs;
    var tot = {};
    X().pairs.forEach(function (p) {
      var x = lv.through[p.id], t = s.through[p.id]; if (!x || !t) return;
      if (p.kind === 'section') {
        var r = route(s, p.main), y = lv.routes[p.main]; if (!runs(r) || x.c === null || x.c === undefined) return;
        if (x.c > y.coaches - 1 || x.s > y.sleepers) errs.push(r.name + ': the ' + p.to + ' section has more cars than the train can give it. Leave at least one coach for ' + p.rest + '.');
      } else { var a = mainOf(s, p); if (a && x.c + x.s > 0 && !blocked(s, p)) { tot[a.id] = (tot[a.id] || 0) + x.c + x.s; } }
    });
    Object.keys(tot).forEach(function (id) { var r = route(s, id), y = lv.routes[id], n = +y.coaches + +y.sleepers + r.support + tot[id]; if (n > X().maxTrain) errs.push(r.name + ': ' + n + ' cars with its through cars is more than the ' + X().maxTrain + ' it can run. Take some off.'); });
    return errs;
  }

  // ---------- starting a new one ----------
  function needsState(s, p) { var b = route(s, p.other); return !!b && b.line === 'SS'; }
  function chance(s, p) { var A = X().ask; return needsState(s, p) ? clamp(A.base + A.perMeter * (s.meters.states - 50), A.min, A.max) : 1; }
  function canStart(s, id) {
    var p = def(id), t = s.through && s.through[id]; if (!p || p.kind !== 'join') return 'Unknown through cars.';
    if (t && t.on) return 'Already set up.';
    if (t && t.retry > s.turn) return 'Refused recently; you can ask again ' + E().turnInfo(t.retry).label + '.';
    return blocked(s, p);
  }
  // a preview for the timetable: riders, cost and money a year at n cars
  function outlook(s, p, n) {
    var a = mainOf(s, p), b = route(s, p.other); if (!a || !runs(b)) return null;
    var x = effect(s, p, a, b, n), z = X(), ya = function (k) { var g = a.segs.filter(function (h) { return h.k === k; })[0]; return g ? g.y0 : a.y0; }, yb = function (k) { var g = b.segs.filter(function (h) { return h.k === k; })[0]; return g ? g.y0 : b.y0 * (k === 'sleeper' ? z.sleeperYield : 1); };
    return { riders: x.c + x.s, rev: (x.c * (ya('coach') + yb('coach')) + x.s * (ya('sleeper') + yb('sleeper'))) * s.fareIndex / 1e6, cost: x.cost * s.costIndex, otpA: x.otpA, otpB: x.otpB, a: a, b: b };
  }
  if (RW.initiatives) RW.initiatives.thru_start = { name: 'Start through cars', pc: X().ask.pc, apply: function (s, it, R) {
    var p = def(it.pair), why = canStart(s, it.pair); if (s.forecastMode) return;
    if (why) { R.notes.push('Through cars skipped: ' + why); return; }
    var b = route(s, p.other), ok = E().rand(s) < chance(s, p);
    if (!ok) { s.through[p.id] = { on: false, c: 0, s: 0, retry: s.turn + X().ask.retryQ }; R.notes.push((b.sponsor || 'The state') + ' turned down through cars to ' + p.to + ' on the ' + b.name + '.' + E().refused(s, X().ask.pc)); return; }
    s.through[p.id] = { on: true, c: p.coach0, s: p.sleeper0, open: s.turn + 1 };
    if (s.levers) { s.levers.through = s.levers.through || {}; s.levers.through[p.id] = { c: p.coach0, s: p.sleeper0 }; }
    E().chargeCapital(s, p.setup * s.costIndex, false);
    R.notes.push('Through cars from ' + p.from + ' to ' + p.to + ' start next quarter' + (needsState(s, p) ? ', with ' + b.sponsor + '\'s agreement' : '') + '.');
  } };

  RW.through = { ensure: ensure, def: def, demand: demand, quarter: quarter, lift: lift, sectionServe: sectionServe, apply: apply, validate: validate, blocked: blocked, canStart: canStart, chance: chance, needsState: needsState, outlook: outlook, today: today, mainOf: mainOf, cars: cars, effect: effect };
})(typeof RW === 'undefined' ? (this.RW = {}) : RW);
