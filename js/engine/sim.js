// Right of Way: simulation engine. Pure functions over a plain state object, so it runs in the
// browser and in Node (tools/run-sim.js). All randomness comes from a seeded generator kept in state.
var RW = (typeof RW !== 'undefined') ? RW : {};

(function (RW) {
  'use strict';
  var D = RW.data;
  var P = function () { return RW.data.params; };

  // ---------- seeded random ----------
  function rand(s) {
    // mulberry32, state kept in s.rng
    var t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function randn(s) {
    if (s.forecastMode) return 0;
    var u = Math.max(1e-9, rand(s)), v = rand(s);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function hashSeed(str) {
    var h = 2166136261;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h | 0;
  }

  // ---------- helpers ----------
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function sum(arr, f) { var t = 0; for (var i = 0; i < arr.length; i++) t += f ? f(arr[i]) : arr[i]; return t; }
  var DAYS_Q = 91.25;

  function turnInfo(turn) {
    var fq = ((turn + 1) % 4) + 1;               // turn 0 = FY Q2
    var fy = 2027 + Math.floor((turn + 1) / 4);
    var months = ['Oct to Dec', 'Jan to Mar', 'Apr to Jun', 'Jul to Sep'][fq - 1];
    var calYear = fq === 1 ? fy - 1 : fy;
    return { turn: turn, fq: fq, fy: fy, label: 'Q' + fq + ' FY' + String(fy).slice(2), months: months + ' ' + calYear };
  }

  function seasonDelay(fq) {
    var sd = P().seasonDelay, m = sum(sd) / 4;
    return sd[fq - 1] / m;
  }

  // Share of mean demand that can be carried when capacity is C and demand varies day to day and
  // train to train with coefficient of variation cv (expected value of min(D, C) for normal D).
  function servedShare(capOverDemand, cv) {
    var z = (capOverDemand - 1) / cv;
    var phi = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
    var Phi = 0.5 * (1 + erf(z / Math.SQRT2));
    var loss = phi - z * (1 - Phi);
    return clamp(1 - cv * loss, 0, Math.min(1, capOverDemand));
  }
  function erf(x) {
    var sgn = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return sgn * y;
  }

  // ---------- new game ----------
  function difficultyOf(s) { return D.difficulty[s.difficulty || 'standard'] || D.difficulty.standard; }
  function newGame(seed, opts) {
    var p = P();
    opts = opts || {};
    var dif = D.difficulty[opts.difficulty] ? opts.difficulty : 'standard', DF = D.difficulty[dif];
    var s = {
      version: 5,
      seed: String(seed),
      rng: hashSeed(seed),
      turn: 0,
      over: null,
      log: [],
      history: [],
      inbox: [],
      shocks: [],
      flags: {},
      routes: [],
      pools: {},
      crafts: {},
      hosts: {},
      meters: {},
      megaprojects: clone(D.megaprojects),
      sogr: D.infrastructure.sogr,
      ada: D.infrastructure.ada,
      safety: p.safetyStart,
      bc: DF.bcStart,
      difficulty: dif,
      endless: !!opts.endless,
      assists: clone(opts.assists || {}),
      assistsUsed: {},
      pc: 20,
      // the data describe the FY26 average (centered on April 2026); the first quarter played is centered on
      // February 2027, so demand, costs and fares start that far along their trends
      demandIndex: 1.03 * Math.pow(1 + p.trendGrowthAnnual, p.startLagYears),
      costIndex: Math.pow(1 + p.costInflationAnnual, p.startLagYears),
      fareIndex: Math.pow(1 + p.fareIndexAnnual, p.startLagYears),
      grants: { nec: D.funding.necGrantAnnual, nn: D.funding.nnGrantAnnual, basis: 'Continuing resolution at the FY26 rate' },
      money: { nec: 0, nn: 0, iija: D.funding.iijaCarryover, rrif: 0, reserve: D.funding.reserve, locked: {} },
      debts: [], rrifApps: [], reprogramOwed: 0, reprogramPending: null, property: {},
      plan: { riders: D.boardPlan.fy27.riders * DF.plan0.riders, result: D.boardPlan.fy27.result + DF.plan0.result, otp: D.boardPlan.fy27.otp + DF.plan0.otp },
      fyAcc: { riders: 0, result: 0, otpRiders: 0, quarters: 0 },
      lowBcStreak: 0,
      negReserveStreak: 0,
      crises: {},
      stb: {},
      restoreAt: null,
      teething: 0,
      capGrowth: 1,
      programs: [], programTried: {}, negotiations: [], slotCap: {}, capRetry: {},
      stopgapSeq: 0, storedStock: D.stopgap.kinds.reactivate.stock,
      ldCuts: {}, ldRestore: {}, execs: {}, lifeExt: {}, lineExpand: {}, domes: {}, phaseOut: null, acelaConv: null, excursions: {}, hsr: {}, hsrPending: [], upgrades: {}, upgPending: [], nightSleeper: null, rideAlong: null, naming: {}, orders: [], labor: { status: 'closed' }, incidents: []
    };
    D.funding.lockedGrants.forEach(function (g) { s.money.locked[g.id] = g.amount; });
    D.stakeholders.forEach(function (m) { s.meters[m.id] = m.start; });

    // routes
    var all = D.routes.map(function (r) { var x = clone(r); x.active = true; return x; });
    D.restorable.forEach(function (r) { var x = clone(r); x.active = false; x.restorable = true; all.push(x); });
    // routes that new-route projects can open (RW.data.newRoutes), calibrated now so they can join later
    (D.newRoutes || []).forEach(function (pj) { if (pj.kind !== 'new') return; var x = clone(pj.route); x.active = false; x.newRoute = true; x.project = pj.id; all.push(x); });
    all.forEach(function (r) {
      r.svc = 0; r.slFare = 0; r.fare = 0; r.ownPools = r.pools.slice(); r.extra = 0; if (D.corridorOptions[r.id]) r.extraType = D.corridorOptions[r.id][0];
      if (r.line === 'LD') { r.support = r.cars - r.coaches - r.sleepers; r.pools = routePools(r); r.ownPools = r.pools.slice(); }
      if (D.cabCars && D.cabCars.routes[r.id]) { r.cab = D.cabCars.routes[r.id]; r.cabK = 1; r.pools = cabPools(r.pools, r.cab); }
    });
    var ep = p.elasticity;
    // base annual riders at the levers in force at game start
    var rawTotal = 0;
    all.forEach(function (r) {
      var base = r.annualOverride || (D.riders26 && D.riders26[r.id]) || r.riders25;
      r.freqAdj0 = Math.pow(r.rt / r.rt0, ep.freq[r.line]);
      r.rawRiders = base * (r.active ? r.freqAdj0 : 1);
      if (r.active && !r.annualOverride) rawTotal += r.rawRiders;
    });
    var fixedTotal = sum(all.filter(function (r) { return r.active && r.annualOverride; }), function (r) { return r.rawRiders; });
    var scale = (D.scenario.fy26Riders - fixedTotal) / rawTotal;
    s.riderScale = scale;
    all.forEach(function (r) {
      var k = r.annualOverride ? 1 : scale;
      r.R0 = (r.annualOverride || (D.riders26 && D.riders26[r.id]) || r.riders25) * k;      // annual riders at rt0
      r.B0 = r.R0 * (r.active ? r.freqAdj0 : 1);        // annual riders at starting levers
      r.otp0 = (r.otp26[0] + r.otp26[1]) / 2;
      r.pad = 0; r.cars0 = r.cars; r.rtStart = r.rt;
      r.coaches0 = r.coaches; r.sleepers0 = r.sleepers; r.family0 = r.family; r.carsEq0 = carsEq(r);
      r.trainMiles0 = r.rt * 2 * r.miles * 365;          // annual
      var mix = p.delayMix[r.line];
      var hostShare = 0; Object.keys(r.hosts).forEach(function (h) { if (h !== 'AMTK') hostShare += r.hosts[h]; });
      // routes mostly on Amtrak track carry less host delay
      var hostW = mix.host * (r.line === 'NEC' ? 1 : hostShare / 0.9);
      hostW = clamp(hostW, 0.05, 0.75);
      var rest = 1 - hostW;
      r.mix = { host: hostW, amtrak: rest * mix.amtrak / (mix.amtrak + mix.third), third: rest * mix.third / (mix.amtrak + mix.third) };
    });

    // yields (all-in revenue per rider, $), calibrated to FY26 line revenue
    var L = D.lines;
    var nec = all.filter(function (r) { return r.line === 'NEC'; });
    var acela = nec.filter(function (r) { return r.id === 'acela'; })[0], ner = nec.filter(function (r) { return r.id === 'ner'; })[0];
    var yN = L.NEC.revenue * 1e6 / (D.yields.acelaToNerRatio * acela.B0 + ner.B0);
    ner.y0 = yN; acela.y0 = yN * D.yields.acelaToNerRatio;
    ['SS', 'LD'].forEach(function (line) {
      var rs = all.filter(function (r) { return r.line === line; });
      var target = (line === 'SS' ? L.SS.revenue - L.SS.statePayments : L.LD.revenue) * 1e6;
      rs.forEach(function (r) { r.yw = Math.sqrt(r.miles) * (r.id === 'auto-train' ? D.yields.autoTrainFactor : 1); });
      var act = rs.filter(function (r) { return r.active; });
      var k = target / sum(act, function (r) { return r.B0 * r.yw; });
      rs.forEach(function (r) { r.y0 = k * r.yw; });
    });

    // segments: long-distance routes split into coach and sleeper markets, calibrated so the line
    // carries the sleeper share of riders and revenue in RW.data.sleeper; other routes are one market
    var SL = D.sleeper;
    var rho = (SL.revenueShareLD / SL.riderShareLD) / ((1 - SL.revenueShareLD) / (1 - SL.riderShareLD));
    var ldAct = all.filter(function (r) { return r.line === 'LD' && r.active; });
    all.forEach(function (r) {
      if (r.line !== 'LD') return;
      var f = D.families[r.family];
      r.berthRaw = r.sleepers * f.sleeperBerths / (r.sleepers * f.sleeperBerths + r.coaches * f.coachSeats);
    });
    var kS = SL.riderShareLD * sum(ldAct, function (r) { return r.B0; }) / sum(ldAct, function (r) { return r.B0 * r.berthRaw; });
    all.forEach(function (r) {
      var fareKey = r.id === 'acela' ? 'acela' : r.line;
      var head = p.capacityHeadroom[fareKey] || p.capacityHeadroom[r.line];
      if (r.line !== 'LD') { r.segs = [{ k: 'all', share: 1, y0: r.y0, head: head, cv: p.demandCv[r.line] }]; }
      else {
        var f = D.families[r.family], sig = Math.min(0.6, kS * r.berthRaw);
        var yc = r.y0 / (1 - sig + sig * rho);
        r.segs = [{ k: 'coach', share: 1 - sig, y0: yc, head: head, cv: p.demandCv.LD, cars0: r.coaches, perCar0: f.coachSeats }];
        if (r.sleepers > 0) r.segs.push({ k: 'sleeper', share: sig, y0: yc * rho, head: SL.headroom, cv: SL.cv, cars0: r.sleepers, perCar0: f.sleeperBerths });
      }
      // observed riders are what was carried; scale demand up by the spill the baseline already had
      var seas = r.season || p.seasonRiders, peak = Math.max.apply(null, seas);
      // averaged over quarter-to-quarter demand luck (three-point Gauss-Hermite rule)
      r.segs.forEach(function (g) {
        var sd = g.k === 'sleeper' ? p.demandNoiseSd.sleeper : p.demandNoiseSd[r.line], k3 = Math.sqrt(3) * sd;
        g.dScale = 1 / sum(seas.map(function (sq) {
          return sq * sum([[-k3, 1 / 6], [0, 2 / 3], [k3, 1 / 6]], function (z) { return z[1] * (1 + z[0]) * servedShare(g.head * peak / (sq * (1 + z[0])), g.cv); });
        }));
      });
    });

    // costs ($M annual), split by train-miles within each line
    ['NEC', 'SS', 'LD'].forEach(function (line) {
      var rs = all.filter(function (r) { return r.line === line; });
      var act = rs.filter(function (r) { return r.active; });
      var tm = sum(act, function (r) { return r.trainMiles0; });
      var perTm = L[line].expense / tm;                  // $M per train-mile
      rs.forEach(function (r) { r.cpm = perTm; r.cost0 = perTm * r.trainMiles0; });
    });
    // Section 209 state share of net cost, calibrated to about $300M a year
    var ss = all.filter(function (r) { return r.line === 'SS' && r.active; });
    var net = sum(ss, function (r) { return Math.max(0, r.cost0 - r.B0 * r.y0 / 1e6); });
    s.stateShare0 = L.SS.statePayments / net;
    s.routes = all;
    all.forEach(function (r) { s.slotCap[r.id] = slotCeiling(r); });
    ensureSlotGroups(s);
    initProjects(s);

    // fleet
    D.fleet.forEach(function (pool) {
      var x = clone(pool);
      x.condition = 1; x.overhaul = 'normal'; x.cannibal = false;
      x.parts.forEach(function (pt) { pt.avail0 = pt.avail; });
      s.pools[x.id] = x;
    });
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id];
      pl.supply0 = poolSupply(pl, 'units');
      pl.seats0 = poolSupply(pl, 'seats');
      if (pl.group) { pl.demand0 = 0; return; }
      var d0 = poolDemand(s, id, true);
      pl.overhead = Math.max(1e-6, pl.supply0 - d0);
      pl.demand0 = d0 + pl.overhead;
    });
    s.fleetModel = 2;
    s.groups = {};
    updateGroups(s, true);
    s.acela1Sched = s.pools.acela1.parts[0].units;

    // workforce
    D.workforce.forEach(function (c) {
      var x = clone(c); x.staff0 = c.staff; x.required0 = c.required; x.pipeline = []; x.ot = 0;
      x.ot0 = Math.max(0, 1 - c.staff / c.required);
      s.crafts[x.id] = x;
    });
    ['UP', 'BNSF', 'CSX', 'NS', 'CN', 'CPKC'].forEach(function (h) { s.hosts[h] = { stb: null, stbWon: false }; });

    s.levers = defaultLevers(s);
    necEnsure(s); necLevers(s, s.levers);
    // trainees already in the pipeline at game start, at the default hiring rate
    Object.keys(s.crafts).forEach(function (id) {
      var c = s.crafts[id];
      for (var k = 0; k < c.lag; k++) c.pipeline.push({ ready: k, n: s.levers.hiring[id] });
    });
    s.info = turnInfo(0);
    drawForecastErrors(s);
    // opening inbox
    RW.events.queueScheduled(s);
    s.last = null;
    s.baselineRevenueAnnual = sum(s.routes.filter(function (r) { return r.active; }), function (r) { return r.B0 * r.y0 / 1e6; });
    return s;
  }

  function defaultLevers(s) {
    var lv = { routes: {}, hiring: {}, otCap: 0.08,
      overhaul: {}, cannibal: {}, acceptPace: 'standard', outage: 'standard', capitalPace: 'balanced',
      capitalSplit: { bt: 30, sogr: 25, fleet: 18, stations: 10, ada: 5, other: 12 },
      megaPace: {}, incentives: {}, trueUp: 'phase', initiatives: [], acela1Keep: 0, keepOld: {},
      playbook: 'hold', wageOffer: D.labor.baseWage, workRules: 'none', charter: D.specials.charter['default'] };
    s.routes.forEach(function (r) { lv.routes[r.id] = routeLever(r); });
    Object.keys(s.crafts).forEach(function (id) {
      var c = s.crafts[id];
      lv.hiring[id] = Math.round(c.staff0 * P().workforce.attritionQ / P().workforce.graduateRate) + (c.staff < c.required ? 10 : 0);
    });
    Object.keys(s.pools).forEach(function (id) { lv.overhaul[id] = 'normal'; lv.cannibal[id] = false; });
    s.megaprojects.forEach(function (m) { lv.megaPace[m.id] = 'fund'; });
    Object.keys(s.hosts).forEach(function (h) { lv.incentives[h] = 0; });
    return lv;
  }

  // ---------- fleet helpers ----------
  function partUnits(pt) { return pt.units * (pt.unitsPerSet || 1); }
  function poolSupply(pl, kind) {
    var cond = pl.condition === undefined ? 1 : pl.condition;
    return sum(pl.parts, function (pt) {
      var a = pt.avail0 * (0.6 + 0.4 * cond);
      if (pl.mechFactor !== undefined) a *= pl.mechFactor;
      if (pl.cannibal) a += P().fleet.cannibalAvail;
      a = clamp(a, 0.3, 0.98);
      pt.availNow = a;
      var u = partUnits(pt) * a;
      if (kind === 'seats') u *= (pt.seats ? pt.seats / 300 : 1) * (pt.seatsFactor || 1);
      return u;
    });
  }
  // trainsets a route keeps busy per round trip a day: its cycle in days
  function cycleDays(r, miles) {
    var C = P().fleet.cycle, m = miles === undefined ? r.miles : miles;
    if (!C) return m;
    return (2 * m / C.mph[r.line] + 2 * C.turnH[r.line]) / 24;
  }
  // what a pool's timetable ties up, in cars in service: each route's trainsets (cycle days times cars per
  // train) plus a fixed overhead set at game start for protect cars, seasonal extras and the like, so one
  // more car per train takes about one car per trainset (with spares added once, by the availability)
  function poolDemand(s, poolId, raw) {
    var d = 0;
    s.routes.forEach(function (r) {
      if (!r.active || r.pools.indexOf(poolId) < 0) return;
      d += r.rt * cycleDays(r) * carsFrom(r, poolId);
    });
    // stopgap cars in a pool are extra supply; they add no demand
    var pl = s.pools && s.pools[poolId];
    return raw || !pl || !pl.overhead ? d : Math.max(0.01, d + pl.overhead);
  }
  // saves from before the trainset-cycle model measured demand in car-miles: rebase each pool so the
  // shortage or surplus it had carries over unchanged
  function fleetModel(s) {
    if (s.fleetModel === 2) return;
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id];
      if (pl.group || !pl.demand0) return;
      var old = 0;
      s.routes.forEach(function (r) { if (r.active && r.pools.indexOf(id) >= 0) old += r.rt * r.miles * carsFrom(r, id); });
      var ratio = old / pl.demand0, d = poolDemand(s, id, true);
      pl.demand0 = pl.supply0; pl.overhead = pl.supply0 * ratio - d;
      if (!pl.overhead) pl.overhead = 1e-6;
    });
    s.fleetModel = 2;
  }
  // How full each fleet pool would be under a set of levers, at this quarter's availability. Used by the
  // interface to warn before a longer train takes cars from other routes. cover < 1 means the timetable asks
  // for more cars than the pool can supply, so every train drawing on the pool runs about (1 - cover) shorter.
  function poolCheck(s, lv) {
    fleetModel(s);
    var rs = s.routes.filter(function (r) { return r.active && !r.suspended; }).map(function (r) {
      var x = lv.routes[r.id] || {}, q = { id: r.id, name: r.name, line: r.line, miles: r.miles, rt: +x.rt, cars: +x.cars || r.cars,
        support: r.support, family: x.family || r.family, extra: +x.extra || 0, extraType: x.extraType || r.extraType, active: true };
      if (r.line === 'LD') { q.coaches = +x.coaches; q.sleepers = +x.sleepers; q.cars = q.coaches + q.sleepers + q.support; q.pools = routePools(q); }
      else { if (r.cab) { q.cab = D.cabCars.options[x.cab] ? x.cab : r.cab; q.cabK = r.cabK; } q.pools = elecPools(s, r, D.baseEquip[r.id] && D.baseEquip[r.id][x.baseEq] ? D.baseEquip[r.id][x.baseEq].pools.slice() : r.ownPools ? r.ownPools.slice() : r.pools.slice()); if (q.extra > 0 && extraPool(q)) q.pools.push(extraPool(q)); if (q.cab) q.pools = cabPools(q.pools, q.cab); }
      return q;
    });
    var out = {};
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id];
      if (pl.group || !pl.demand0) return;
      var users = rs.filter(function (q) { return q.pools.indexOf(id) >= 0 && q.rt > 0; });
      var dr = sum(users, function (q) { return q.rt * cycleDays(q) * carsFrom(q, id); }), d = dr > 0 ? dr + (pl.overhead || 0) : 0;
      var cover = d > 0 ? ((pl.seats || pl.seats0) / pl.seats0) / (d / pl.demand0) * P().fleet.spareRatio : 9;
      // the same check in whole units: what is in service this quarter, what the timetable needs (with the
      // usual maintenance spares), and how many units one more car on each train of a route takes
      var inService = pl.supply !== undefined ? pl.supply : pl.supply0, needed = cover < 9 ? inService / cover : 0;
      out[id] = { id: id, name: pl.name, unitLabel: pl.unitLabel, cover: cover, inService: inService, needed: needed, spare: inService - needed, perSetDay: d > 0 ? needed / d : 0,
        routes: users.map(function (q) { return { id: q.id, name: q.name, cars: carsFrom(q, id), rt: q.rt, perCar: d > 0 ? needed * q.rt * cycleDays(q) / d : 0 }; }) };
    });
    return out;
  }
  // ---------- cab cars on push-pull corridors ----------
  var CAB_POOLS = ['cabMetro', 'cabUnit'];
  function cabOpt(r) { return r.cab && D.cabCars ? D.cabCars.options[r.cab] : null; }
  function cabPools(arr, cab) {
    var o = D.cabCars && D.cabCars.options[cab], out = arr.filter(function (id) { return CAB_POOLS.indexOf(id) < 0; });
    if (o && o.pool) out.push(o.pool);
    return out;
  }
  // share of eastern-corridor trains still made up of Amfleet I cars: Airo sets bring their own cab cars
  function cabShare(s) {
    var pl = s.pools && s.pools.amfleet1; if (!pl) return 1;
    var am = sum(pl.parts.filter(function (pt) { return pt.id === 'amfleet'; }), function (pt) { return pt.units; }), tot = sum(pl.parts, function (pt) { return pt.units; });
    return tot > 0 ? clamp(am / tot, 0, 1) : 1;
  }
  // a save from before cab cars: add the pools and set each push-pull route to what it runs today
  function cabEnsure(s) {
    if (!D.cabCars || !s.pools || s.pools.cabMetro) return;
    s.routes.forEach(function (r) { if (D.cabCars.routes[r.id]) { r.cab = D.cabCars.routes[r.id]; r.cabK = cabShare(s); r.pools = cabPools(r.pools, r.cab); } });
    D.fleet.filter(function (pool) { return CAB_POOLS.indexOf(pool.id) >= 0; }).forEach(function (pool) {
      var x = clone(pool); x.condition = 1; x.overhaul = 'normal'; x.cannibal = false;
      x.parts.forEach(function (pt) { pt.avail0 = pt.avail; });
      s.pools[x.id] = x;
      x.supply0 = poolSupply(x, 'units'); x.seats0 = poolSupply(x, 'seats');
      var d0 = poolDemand(s, x.id, true); x.overhead = Math.max(1e-6, x.supply0 - d0); x.demand0 = d0 + x.overhead;
    });
    if (s.levers && s.levers.routes) s.routes.forEach(function (r) { if (r.cab && s.levers.routes[r.id]) s.levers.routes[r.id].cab = r.cab; });
  }
  function cabConvBlocked(s, k) {
    var C = D.cabCars.conv[k]; if (!C) return 'Unknown.';
    var done = sum((s.cabConv || []).filter(function (c) { return c.kind === k; }), function (c) { return c.n; });
    if (done >= C.max) return 'All ' + C.max + ' are converted or under way.';
    if (C.fromPool) { var pt = s.pools[C.fromPool].parts.filter(function (q) { return q.id === C.fromPart; })[0]; if (!pt || pt.units < 1) return 'No P42s left to convert.'; }
    return '';
  }
  function cabConvApply(s, k, R) {
    if (cabConvBlocked(s, k)) return;
    var C = D.cabCars.conv[k], done = sum((s.cabConv || []).filter(function (c) { return c.kind === k; }), function (c) { return c.n; });
    var n = Math.min(C.batch, C.max - done);
    if (C.fromPool) { var pt = s.pools[C.fromPool].parts.filter(function (q) { return q.id === C.fromPart; })[0]; n = Math.min(n, pt.units); pt.units -= n; }
    chargeCapital(s, n * C.cost * s.costIndex);
    s.cabConv = (s.cabConv || []).concat([{ kind: k, n: n, at: s.turn + 1 + C.lagQ, done: false }]);
    R.notes.push(C.name + ': ' + n + ' under way for ' + fmtM(n * C.cost * s.costIndex) + ', in service ' + turnInfo(s.turn + 1 + C.lagQ).label + '.');
  }
  function cabStep(s, R) {
    (s.cabConv || []).forEach(function (c) {
      if (c.done || s.turn + 1 < c.at) return;
      var C = D.cabCars.conv[c.kind], pl = s.pools.cabUnit, pt = pl && pl.parts.filter(function (q) { return q.id === C.part; })[0];
      if (!pt) return;
      pt.units += c.n; c.done = true;
      R.notes.push(c.n + ' newly converted cab units entered service.');
    });
  }
  // cars (or sets, or locomotives) a route's train takes from one pool
  function carsFrom(r, poolId) {
    if (poolId === 'acela' || poolId === 'airo') return 1;
    var ck = r.cabK !== undefined ? r.cabK : 1;
    if (CAB_POOLS.indexOf(poolId) >= 0) return ck;
    if (poolId === 'dieselLoco' || poolId === 'elecLoco') return r.line === 'LD' ? 2 : r.cab === 'loco' ? 1 + ck : 1;
    if (r.cab === 'metro' && poolId === 'amfleet1') return Math.max(1, r.cars - ck);
    if (r.extra && poolId === extraPool(r)) return r.extra;
    var pl = D.fleet.filter(function (x) { return x.id === poolId; })[0];
    if (r.line === 'LD' && pl && pl.carType) return pl.carType === 'coach' ? r.coaches : pl.carType === 'sleeper' ? r.sleepers : r.support;
    return r.cars;
  }
  function extraPool(r) { return r.extraType ? D.corridorEquip[r.extraType].pool : null; }
  function routePools(r) {
    if (r.line !== 'LD' || !r.family) return r.pools;
    var f = D.families[r.family], ps = [f.coach];
    if (r.sleepers > 0) ps.push(f.sleeper);
    ps.push(f.support, 'dieselLoco');
    return ps;
  }
  // cost-weighted consist length: sleepers carry attendants
  function carsEq(r) {
    if (r.pools[0] === 'acela' || r.pools[0] === 'airo') return 1;
    return r.line === 'LD' ? r.coaches + 1.5 * r.sleepers + r.support : r.cars + (r.extra || 0);
  }
  function routeLever(r) {
    var x = { rt: r.rt, pad: r.pad || 0, cars: r.cars, svc: r.svc || 0, fare: r.fare || 0 };
    if (r.line === 'LD') { x.coaches = r.coaches; x.sleepers = r.sleepers; x.family = r.family; x.slFare = r.slFare || 0; }
    if (D.corridorOptions[r.id]) { x.extra = r.extra || 0; x.extraType = r.extraType; }
    if (D.baseEquip[r.id]) x.baseEq = r.baseEq || Object.keys(D.baseEquip[r.id])[0];
    if (r.cab) x.cab = r.cab;
    return x;
  }

  // ---------- track capacity ----------
  function restrictiveOwners(r) {
    var C = D.capacity;
    var freight = Object.keys(r.hosts).filter(function (h) { return h !== 'AMTK' && h !== 'COMM' && C.owner[h] && r.hosts[h] >= C.freightTrigger; });
    return { freight: freight, comm: (r.hosts.COMM || 0) >= C.freightTrigger, amtk: (r.hosts.AMTK || 0) >= 0.5 };
  }
  // round trips a route can run without a new capacity agreement
  // the ceiling a route draws on: its own, or its slot group's
  function slotGroupOf(r) { var id = typeof r === 'string' ? r : r.id; return Object.keys(D.slotGroups).filter(function (g) { return D.slotGroups[g].routes.indexOf(id) >= 0; })[0] || null; }
  // every non-NEC route needs a ceiling: routes added to an old save after it began (second-round, long-distance
  // network and event routes) came without one, which showed as n/a and broke capacity talks
  function capRepair(s) {
    if (!s.slotCap) s.slotCap = {};
    (s.routes || []).forEach(function (r) {
      if (r.line === 'NEC') return;
      var ck = capKey(r);
      if (ck === r.id && !isFinite(s.slotCap[ck])) s.slotCap[ck] = slotCeiling(r);
      // a line whose agreement allows more trains than an older save recorded
      var x = routeExtra(r);
      if (ck === r.id && x.slotCap0 > (s.slotCap[ck] || 0)) s.slotCap[ck] = x.slotCap0;
    });
  }
  // fields a new route's data carries beyond the route itself (kept in the data, so older saves pick them up)
  function routeExtra(r) { var pj = (D.newRoutes || []).filter(function (p) { return p.kind === 'new' && p.id === r.id; })[0]; return (pj && pj.route) || r; }
  function capKey(r) { return slotGroupOf(r) || r.id; }
  function capName(s, key) { var g = necSeg(key); return g ? 'NEC ' + g.name : D.slotGroups[key] ? D.slotGroups[key].name : routeOf(s, key).name; }
  function capDealRoute(s, key) {
    var g = necSeg(key);
    if (g) return { id: g.id, name: 'NEC ' + g.name, line: 'NEC', hosts: g.hosts, miles: g.miles, rt: s.slotCap[g.id] || g.cap0 };
    return routeOf(s, D.slotGroups[key] ? D.slotGroups[key].dealRoute : key);
  }
  function routeOf(s, id) { return s.routes.filter(function (x) { return x.id === id; })[0]; }
  // round trips scheduled against a ceiling (all routes in a group count)
  function capUsed(s, key, lv) {
    if (necSeg(key)) return necUse(s, lv || s.levers)[key].total;
    var ids = D.slotGroups[key] ? D.slotGroups[key].routes : [key];
    return sum(ids, function (id) { var r = routeOf(s, id); return r && r.active ? +(lv ? lv.routes[id].rt : r.rt) : 0; });
  }
  // older saves kept a ceiling per route; fold grouped routes into one shared ceiling
  function ensureSlotGroups(s) {
    Object.keys(D.slotGroups).forEach(function (g) {
      if (s.slotCap[g] !== undefined) return;
      s.slotCap[g] = sum(D.slotGroups[g].routes, function (id) { return s.slotCap[id] || 0; });
      D.slotGroups[g].routes.forEach(function (id) { delete s.slotCap[id]; delete s.capRetry[id]; });
    });
  }
  function slotCeiling(r) {
    var x0 = routeExtra(r); if (x0.slotCap0 > 0) return Math.max(r.rt, x0.slotCap0);   // a line whose agreement already allows more trains
    var o = restrictiveOwners(r), C = D.capacity;
    if (o.freight.length || r.rt < 1) return r.rt;
    var k = o.comm ? C.ceiling.COMM : C.ceiling.AMTK;
    return r.rt + Math.max(1, Math.round(r.rt * k));
  }
  function capacityDeal(s, r, add) {
    var C = D.capacity, o = restrictiveOwners(r), chance = 1, lag = 0, cost = 0, who = [];
    o.freight.forEach(function (h) {
      var x = C.owner[h], c = x.chance + C.meterSlope * (s.meters[h] - 50);
      if (s.hosts[h].stbWon) c += C.stbWonBonus;
      if (s.hosts[h].stb && !s.hosts[h].stb.done) c -= C.stbPendingPenalty;
      if (s.flags.mergerConditions && (h === 'UP' || h === 'NS')) c += C.mergerBonus;
      chance *= clamp(c, 0.05, 0.95); lag = Math.max(lag, x.lagQ);
      var hm = r.hosts[h] * r.miles;
      cost += add * (C.freightCostPerMile * Math.min(hm, 150) + C.freightCostPerMileBeyond * Math.max(0, hm - 150));
      who.push(h);
    });
    ['COMM', 'AMTK'].forEach(function (k) {
      if (!(r.hosts[k] > 0)) return;
      if (k === 'AMTK' && (o.freight.length || o.comm)) { cost += add * C.owner.AMTK.costPerMile * r.hosts.AMTK * r.miles; return; }
      // a small commuter-owned share (under the trigger) adds cost but no say of its own
      if (k === 'COMM' && !o.comm) { cost += add * C.owner.COMM.costPerMile * r.hosts.COMM * r.miles; return; }
      var x = C.owner[k], c = x.chance + C.meterSlope * (s.meters[x.meter] - 50);
      chance *= clamp(c, 0.05, 0.97); lag = Math.max(lag, x.lagQ);
      cost += add * x.costPerMile * r.hosts[k] * r.miles;
      who.push(k === 'COMM' ? 'commuter and state track owners' : 'NEC commuter partners');
    });
    chance = clamp(chance * (1 - C.extraTripPenalty * Math.max(0, Math.ceil(add) - 1)), 0.02, 0.97);
    var stateShare = r.line === 'SS' && s.meters.states >= 45 ? C.stateCofund : 0;
    return { who: who, chance: chance, lag: Math.max(1, lag), cost: cost, amtrakCost: cost * (1 - stateShare), stateShare: stateShare };
  }


  // ---------- the NEC spine: four segments, service patterns and branch-train ends ----------
  // what a segment's tracks, tunnels and stations can physically take: deals stop here; projects raise it
  function necLimit(s, id) {
    var g = necSeg(id); if (!g || !(g.limit > 0)) return Infinity;
    var add = sum(s.megaprojects || [], function (m) { if (!m.done || D.nec.megaSeg[m.id] !== id) return 0; var d = D.megaprojects.filter(function (x) { return x.id === m.id; })[0] || m; return d.benefit.necSlots || 0; });
    add += sum(D.nec.capProjects || [], function (p) { return p.seg === id && s.necProjects && s.necProjects[p.id] && s.necProjects[p.id].done ? p.add : 0; });
    return g.limit + add;
  }
  // round trips a deal can still add on a segment (counting talks already open)
  function necRoom(s, id) {
    var open = sum(s.negotiations.filter(function (n) { return n.route === id; }), function (n) { return n.add; });
    return Math.max(0, necLimit(s, id) - (s.slotCap[id] || 0) - open);
  }
  function necProjectDef(id) { return (D.nec.capProjects || []).filter(function (p) { return p.id === id; })[0]; }
  // '' if the project can start now, otherwise why not
  function necProjectBlocked(s, id) {
    var p = necProjectDef(id); if (!p) return 'Unknown project.';
    if (s.necProjects && s.necProjects[id]) return s.necProjects[id].done ? 'Built.' : 'Under way.';
    if (p.needs) { var m = (s.megaprojects || []).filter(function (x) { return x.id === p.needs; })[0]; if (m && !m.done) return 'Needs the ' + m.name + ' first.'; }
    return '';
  }
  function necProjectStep(s, R) {
    var now = s.turn + 1;
    Object.keys(s.necProjects || {}).forEach(function (id) {
      var x = s.necProjects[id], p = necProjectDef(id); if (!p || x.done) return;
      if (x.paidQ < p.buildQ) { chargeCapital(s, x.total / p.buildQ); x.paidQ++; }
      if (now >= x.end) {
        x.done = true;
        if (s.slotCap[p.seg] !== undefined) s.slotCap[p.seg] += p.add;
        R.notes.push(p.name + ' is complete. ' + necSeg(p.seg).name + ' can take ' + p.add + ' more round trips a day, and its limit rises to ' + fmtRt(necLimit(s, p.seg)) + '.');
      }
    });
  }
  function necSeg(id) { return D.nec && D.nec.segments.filter(function (g) { return g.id === id; })[0]; }
  function nIdx(n) { return D.nec.nodes.indexOf(n); }
  function spanMiles(a, b) { return Math.abs(D.nec.mp[b] - D.nec.mp[a]); }
  function spanSegIds(a, b) { var i = nIdx(a), j = nIdx(b), lo = Math.min(i, j), hi = Math.max(i, j); return D.nec.segments.slice(lo, hi).map(function (g) { return g.id; }); }
  function covers(a, b, x, y) { var lo = Math.min(nIdx(a), nIdx(b)), hi = Math.max(nIdx(a), nIdx(b)); return nIdx(x) >= lo && nIdx(x) <= hi && nIdx(y) >= lo && nIdx(y) <= hi && lo !== hi; }
  function patMiles(pt) { return spanMiles(pt.from, pt.to) + (pt.off || 0); }
  function branchDef(id) { return D.nec.branches.filter(function (b) { return b.route === id; })[0]; }
  // the starting NEC levers; an older save's Acela and Regional trips are spread over the starting patterns
  function necStart(prod, total) {
    var ps = D.nec.patterns[prod], t0 = sum(ps, function (pt) { return pt.start; }), o = {}, acc = 0;
    ps.forEach(function (pt) { o[pt.id] = Math.floor(pt.start * total / t0); acc += o[pt.id]; });
    var k = 0; while (acc < Math.round(total) && k < 50) { var pt = ps[k % ps.length]; if (pt.start > 0) { o[pt.id] += 1; acc += 1; } k++; }
    return o;
  }
  function necLevers(s, lv) {
    if (!D.nec || !lv || !lv.routes) return;
    var x = lv.nec;
    if (!x) {
      x = lv.nec = { acela: necStart('acela', +(lv.routes.acela || {}).rt || 16), ner: necStart('ner', +(lv.routes.ner || {}).rt || 24), alloc: {} };
    }
    if (!x.alloc) x.alloc = {};
    ['acela', 'ner'].forEach(function (prod) { D.nec.patterns[prod].forEach(function (pt) { x[prod][pt.id] = clamp(Math.round(+x[prod][pt.id] || 0), 0, 40); }); });
    D.nec.branches.forEach(function (b) {
      var rr = lv.routes[b.route], n = branchTrains(b, rr ? +rr.rt : 0);
      x.alloc[b.route] = fitAlloc(b, allocOf(b, x, n), n);
    });
    delete x.ends; delete x.split;
    // Acela and the Regional run as many trains as their patterns add up to
    ['acela', 'ner'].forEach(function (prod) { if (lv.routes[prod]) lv.routes[prod].rt = sum(Object.keys(x[prod]), function (k) { return x[prod][k]; }); });
    return x;
  }
  // the trains of a branch route that use the NEC (the Carolinian is one of the Carolinian and Piedmont's trains)
  function branchTrains(b, rt) { rt = +rt > 0 ? Math.max(1, Math.round(+rt)) : 0; return Math.max(0, b.trains ? Math.min(rt, b.trains) : rt); }
  // a branch route's trains by NEC end, { opt: n }; reads the older one-end ('ends') and Keystone ('split') forms
  function allocOf(b, x, n) {
    if (x.alloc && x.alloc[b.route]) return clone(x.alloc[b.route]);
    var o = {};
    if (x.split && x.split[b.route] !== undefined) { o.N = Math.min(n, +x.split[b.route] || 0); o.P = n - o.N; return o; }
    if (x.ends && x.ends[b.route]) { o[x.ends[b.route]] = n; return o; }
    return startAlloc(b, n);
  }
  function startAlloc(b, n) {
    var o = {};
    if (b.start) { var tot = sum(Object.keys(b.start), function (k) { return b.start[k]; }), acc = 0; Object.keys(b.start).forEach(function (k) { o[k] = Math.floor(b.start[k] * n / tot); acc += o[k]; }); o[b.def] = (o[b.def] || 0) + n - acc; }
    else o[b.def] = n;
    return o;
  }
  // order in which options gain added trains (the route's default end first) and lose cut ones (shortest first)
  function optsByK(b) { return Object.keys(b.opts).sort(function (a, c) { return b.opts[a].k - b.opts[c].k; }); }
  function fitAlloc(b, o, n) {
    var out = {}, tot = 0;
    Object.keys(b.opts).forEach(function (k) { out[k] = Math.max(0, Math.round(+o[k] || 0)); tot += out[k]; });
    var add = b.addTo || b.def;
    if (tot < n) out[add] += n - tot;
    else optsByK(b).forEach(function (k) { var c = Math.min(out[k], tot - n); out[k] -= c; tot -= c; });
    return out;
  }
  // set one end's count; the difference comes from or goes to the other ends (the default end first)
  function setAlloc(s, lv, route, opt, v) {
    var b = branchDef(route); if (!b || !lv.nec) return;
    var n = branchTrains(b, (lv.routes[route] || {}).rt), o = fitAlloc(b, allocOf(b, lv.nec, n), n);
    v = clamp(Math.round(+v || 0), 0, n); var d = v - o[opt]; o[opt] = v;
    var others = [b.def].concat(optsByK(b)).filter(function (k, i, a) { return k !== opt && a.indexOf(k) === i; });
    others.forEach(function (k) { if (d > 0) { var c = Math.min(o[k], d); o[k] -= c; d -= c; } else if (d < 0) { o[k] -= d; d = 0; } });
    lv.nec.alloc[route] = o;
  }
  function allocK(b, o) { var n = 0, k = 0; Object.keys(o || {}).forEach(function (j) { if (b.opts[j]) { n += o[j]; k += o[j] * b.opts[j].k; } }); return n > 0 ? k / n : null; }
  // a save from before the Hudson Tunnel Project was added gains it at its scheduled state
  function megaEnsure(s) {
    if (!s.megaprojects) return;
    D.megaprojects.forEach(function (d) { if (!s.megaprojects.some(function (m) { return m.id === d.id; })) s.megaprojects.push(clone(d)); });
  }
  function necEnsure(s) {
    megaEnsure(s); cabEnsure(s);
    // saves from before state trains counted nearly in full re-base their starting frequencies the same way
    if (D.nec && s.necSeg && s.necBase && s.necBase.wv !== 2) necBaseFreq(s);
    if (!D.nec || s.necSeg) return;
    // an older save had one shared NEC ceiling; what it gained from deals and megaprojects goes to every segment
    var gained = s.slotCap.nec !== undefined ? Math.max(0, s.slotCap.nec - 46) : 0;   // the shared ceiling started at 46 (Acela 16 + Regional 24, plus headroom)
    D.nec.segments.forEach(function (g) { if (s.slotCap[g.id] === undefined) s.slotCap[g.id] = g.cap0 + gained; });
    delete s.slotCap.nec; delete s.capRetry.nec;
    s.necBase = { f0: {}, k0: {} };
    var lv0 = necBaseFreq(s);
    D.nec.branches.forEach(function (b) { var r = routeOf(s, b.route); if (r) s.necBase.k0[b.route] = branchK(s, lv0, b, r.rtStart || 1); });
    s.necEnds = clone(lv0.nec);
    s.necSeg = true;
  }
  function necAvg(x, prod) { var ps = D.nec.patterns[prod], n = sum(ps, function (pt) { return x[prod][pt.id] || 0; }); return n > 0 ? sum(ps, function (pt) { return (x[prod][pt.id] || 0) * patMiles(pt); }) / n : 0; }
  // how a branch route's trains split among its NEC ends: [{ opt, n }]
  function branchAlloc(s, lv, b, rtOverride) {
    var r = routeOf(s, b.route), x = lv.routes[b.route];
    if (!r || !x) return [];
    var rt = rtOverride !== undefined ? rtOverride : (r.active && !r.suspended ? +x.rt : 0);
    if (!(rt > 0)) return [];
    var n = b.trains ? Math.min(rt, b.trains) : rt, nr = branchTrains(b, rt);
    var o = rtOverride !== undefined ? startAlloc(b, nr) : fitAlloc(b, allocOf(b, lv.nec, nr), nr);
    // fractional round trips (a train a few days a week) scale the whole-train split
    return Object.keys(o).filter(function (k) { return o[k] > 0; }).map(function (k) { return { opt: k, n: nr > 0 ? o[k] * n / nr : 0 }; });
  }
  function branchK(s, lv, b, rt) {
    var al = branchAlloc(s, lv, b, rt), n = sum(al, function (a) { return a.n; });
    return n > 0 ? sum(al, function (a) { return a.n * b.opts[a.opt].k; }) / n : 1;
  }
  // trains a day on each segment, by kind
  function necUse(s, lv) {
    var out = {};
    D.nec.segments.forEach(function (g) { out[g.id] = { acela: 0, ner: 0, state: 0, ld: 0, total: 0 }; });
    if (!lv || !lv.nec) return out;
    ['acela', 'ner'].forEach(function (prod) {
      var r = routeOf(s, prod); if (!r || !r.active) return;
      D.nec.patterns[prod].forEach(function (pt) { var n = lv.nec[prod][pt.id] || 0; spanSegIds(pt.from, pt.to).forEach(function (id) { out[id][prod] += n; out[id].total += n; }); });
    });
    D.nec.branches.forEach(function (b) {
      branchAlloc(s, lv, b).forEach(function (a) { var sp = b.opts[a.opt].span; spanSegIds(sp[0], sp[1]).forEach(function (id) { out[id][b.kind] += a.n; out[id].total += a.n; }); });
    });
    return out;
  }
  function necErrors(s, lv) {
    if (!D.nec || !lv.nec) return [];
    var u = necUse(s, lv), errs = [];
    D.nec.segments.forEach(function (g) {
      if (u[g.id].total > s.slotCap[g.id] + 1e-6) errs.push('NEC ' + g.name + ': ' + fmtRt(u[g.id].total) + ' trains a day is above the ' + fmtRt(s.slotCap[g.id]) + ' the owners have agreed to. Move trains between services on the NEC timetable or negotiate more capacity.');
    });
    return errs;
  }
  // state trains (Virginia, Keystone, Vermonter) are Regionals in all but name on the NEC and count nearly in full
  // in Regional markets; long-distance trains, with few reservable coach seats on the corridor, count at part weight
  function stateWeight() { return D.nec.stateWeight !== undefined ? D.nec.stateWeight : D.nec.branchWeight; }
  function branchW(b) { return b.kind === 'ld' ? D.nec.branchWeight : stateWeight(); }
  function necBaseFreq(s) {
    var lv0 = { routes: {}, nec: null };
    s.routes.forEach(function (r) { lv0.routes[r.id] = { rt: r.rtStart }; });
    necLevers(s, lv0);
    ['acela', 'ner'].forEach(function (prod) { s.necBase.f0[prod] = necFreq(s, lv0, prod); s.necBase[prod] = necAvg(lv0.nec, prod); });
    s.necBase.wv = 2;
    return lv0;
  }
  // riders turned away from a full Acela or Regional take spare seats on the other, or on state trains that run
  // on the corridor; they are counted (and pay) as Regional or Acela riders
  function necSpill(s, lv, lines, push) {
    var X = D.nec.spill, ac = routeOf(s, 'acela'), ne = routeOf(s, 'ner');
    if (!X || !ac || !ne || !ac.q || !ne.q || !ac.active || !ne.active) return;
    function spare(r) { return Math.max(0, r.q.cap * X.usable - r.q.riders); }
    function turned(r) { return Math.max(0, r.q.demand - r.q.riders); }
    function add(r, n) {
      if (!(n > 0)) return;
      var per = r.q.rev / Math.max(1, r.q.riders);
      r.q.riders += n; r.q.rev += n * per; r.q.result += n * per; r.q.spill = (r.q.spill || 0) + n; r.q.spillRev = (r.q.spillRev || 0) + n * per;
      lines.NEC.riders += n; lines.NEC.rev += n * per; lines.NEC.otpW += n * r.q.otp; push.capacity += n;
    }
    // sell-outs the starting timetable would have had are already in the calibrated ridership: only riders turned
    // away beyond what that many trains would have turned away look for another train
    function excess(r) {
      var capB = r.q.cap * Math.max(0.01, r.rtStart) / Math.max(0.01, r.rt), d = r.q.demand;
      var baseTurned = d > 0 ? d * (1 - servedShare(capB / d, r.segs[0].cv)) : 0;
      return Math.max(0, turned(r) - baseTurned);
    }
    var tA = excess(ac), tN = excess(ne);
    var toN = Math.min(tA * X.acelaToNer, spare(ne));
    var toA = Math.min(tN * X.nerToAcela, spare(ac));
    add(ne, toN); add(ac, toA);
    // Regional riders still turned away can ride state trains through the corridor, on the seats those trains
    // have spare on the trips that run on the NEC
    var left = Math.max(0, tN - toA) * X.nerToState, room = 0, rooms = [];
    D.nec.branches.forEach(function (b) {
      if (b.kind === 'ld') return;
      var r = routeOf(s, b.route); if (!r || !r.active || !r.q || !lv.routes[r.id] || !(+lv.routes[r.id].rt > 0)) return;
      var al = branchAlloc(s, lv, b), n = sum(al, function (a) { return a.n; });
      var onNec = sum(al, function (a) { var sp = b.opts[a.opt].span; return sp[0] !== sp[1] ? a.n : 0; });
      var x = n > 0 ? spare(r) * onNec / n : 0;
      if (x > 0) { rooms.push(x); room += x; }
    });
    var toS = Math.min(left, room);
    add(ne, toS);
    // a state or long-distance train run past its usual end (a Virginia train on to Boston) adds seats on the
    // new leg that its own riders barely use: Regional riders shut out of the city pairs that leg serves can
    // take them. These seats were not in the starting timetable, so every rider turned away counts here.
    var M = D.nec.markets.ner, mTot = sum(Object.keys(M), function (m) { return M[m]; });
    var pool = Math.max(0, turned(ne) - toA - toS) * X.nerToState, legRoom = 0;
    if (pool > 0 && X.legFree) D.nec.branches.forEach(function (b) {
      var r = routeOf(s, b.route); if (!r || !r.active || !r.q || !lv.routes[r.id] || !(+lv.routes[r.id].rt > 0)) return;
      var d = b.opts[b.def].span, perTrip = r.q.cap / Math.max(0.01, +lv.routes[r.id].rt), wt = b.kind === 'ld' ? D.nec.branchWeight : 1;
      branchAlloc(s, lv, b).forEach(function (al) {
        var sp = b.opts[al.opt].span; if (al.opt === b.def || !(al.n > 0) || spanMiles(sp[0], sp[1]) <= spanMiles(d[0], d[1])) return;
        // the share of Regional riders whose trip the new leg serves and the usual end did not
        var nNew = spanSegIds(sp[0], sp[1]).length - (d[0] !== d[1] ? spanSegIds(d[0], d[1]).length : 0);
        var w = sum(Object.keys(M), function (m) {
          if (m === 'local') return M[m] * nNew / D.nec.segments.length;
          return covers(sp[0], sp[1], m[0], m[1]) && !(d[0] !== d[1] && covers(d[0], d[1], m[0], m[1])) ? M[m] : 0;
        }) / mTot;
        legRoom += Math.min(pool * w, perTrip * al.n * X.legFree * wt);
      });
    });
    add(ne, Math.min(pool, legRoom));
  }
  // trains serving each city pair; branch and long-distance trains count at part weight in Regional markets
  function necFreq(s, lv, prod) {
    var f = {}, nodes = D.nec.nodes;
    Object.keys(D.nec.markets[prod]).forEach(function (m) {
      var tot = 0;
      if (m === 'local') {
        var u = necUse(s, lv);
        tot = sum(D.nec.segments, function (g) { return u[g.id][prod] + (prod === 'ner' ? stateWeight() * u[g.id].state + D.nec.branchWeight * u[g.id].ld : 0); }) / D.nec.segments.length;
      } else {
        var a = m[0], b2 = m[1];
        D.nec.patterns[prod].forEach(function (pt) { if (covers(pt.from, pt.to, a, b2)) tot += lv.nec[prod][pt.id] || 0; });
        if (prod === 'ner') D.nec.branches.forEach(function (b) { branchAlloc(s, lv, b).forEach(function (al) { var sp = b.opts[al.opt].span; if (covers(sp[0], sp[1], a, b2)) tot += branchW(b) * al.n; }); });
      }
      f[m] = tot;
    });
    return f;
  }
  // riders against the starting timetable, market by market (the NEC frequency elasticity applies to each)
  function necMarketK(s, lv, prod) {
    var M = D.nec.markets[prod], f = necFreq(s, lv, prod), f0 = s.necBase.f0[prod], e = P().elasticity.freq.NEC, k = 0, w = 0;
    Object.keys(M).forEach(function (m) {
      if (!(M[m] > 0) || !(f0[m] > 0)) return;
      w += M[m]; k += M[m] * (f[m] > 0 ? Math.pow(f[m] / f0[m], e) : 0);
    });
    return w > 0 ? k / w : 1;
  }
  // effective miles: a route's miles change by the spine miles its trains gain or lose
  function setMilesDelta(r, d) { r.miles = r.miles - (r.necDelta || 0) + d; r.necDelta = d; }
  function necMilesDelta(s, lv, r) {
    if (r.id === 'acela' || r.id === 'ner') {
      var a = necAvg(lv.nec, r.id), a0 = s.necBase[r.id];
      return a0 > 0 && a > 0 ? (r.miles - (r.necDelta || 0)) * (a / a0 - 1) : 0;
    }
    var b = branchDef(r.id); if (!b) return 0;
    var al = branchAlloc(s, lv, b), x = lv.routes[r.id], rt = +x.rt;
    if (!(rt > 0)) return 0;
    var st = b.start || {}; if (!b.start) st[b.def] = 1;
    var stN = sum(Object.keys(st), function (k) { return st[k]; }), m0 = sum(Object.keys(st), function (k) { var sp = b.opts[k].span; return st[k] * spanMiles(sp[0], sp[1]); }) / stN;
    var tot = sum(al, function (a) { var sp = b.opts[a.opt].span; return a.n * spanMiles(sp[0], sp[1]); });
    var share = b.trains ? Math.min(rt, b.trains) / rt : 1;
    var d = share * (tot / Math.max(1e-6, sum(al, function (a) { return a.n; })) - m0);
    // the Virginia routes' miles count only the Virginia part, so a cut-back saves no NEC miles (none were counted)
    return b.necOff ? Math.max(0, d) : d;
  }
  function necApply(s, lv, R) {
    if (!D.nec || !lv.nec) return;
    necLevers(s, lv);
    ['acela', 'ner'].forEach(function (prod) { var r = routeOf(s, prod); if (r) { r.rt = lv.routes[prod].rt; } });
    var lost = 0;
    s.routes.forEach(function (r) {
      if (r.id !== 'acela' && r.id !== 'ner' && !branchDef(r.id)) return;
      setMilesDelta(r, necMilesDelta(s, lv, r));
      if (r.id === 'acela' || r.id === 'ner') return;
      var b = branchDef(r.id), k0 = s.necBase.k0[r.id] || 1;
      r.necK = r.active && +lv.routes[r.id].rt > 0 ? branchK(s, lv, b) / k0 : 1;
      if (r.necK < 1 && r.active) lost += r.B0 * (1 - r.necK);
    });
    var ac = routeOf(s, 'acela'), ne = routeOf(s, 'ner');
    if (ac) ac.necMarket = necMarketK(s, lv, 'acela');
    if (ne) ne.necMarket = necMarketK(s, lv, 'ner') + D.nec.recapture * lost / Math.max(1, ne.B0);
    // cutting a state train back costs standing with the states; a long-distance train cut to Washington, with authorizers
    var prev = s.necEnds || lv.nec;
    D.nec.branches.forEach(function (b) {
      var r = routeOf(s, b.route); if (!r || !r.active) return;
      var n = branchTrains(b, lv.routes[b.route].rt), now = allocK(b, lv.nec.alloc[b.route]), was = allocK(b, allocOf(b, prev, n));
      if (now === null || was === null || now >= was - 1e-9) return;
      var o = lv.nec.alloc[b.route], desc = optsByK(b).reverse().filter(function (k) { return o[k] > 0; }).map(function (k) { return o[k] + ' to ' + b.opts[k].name; }).join(', ');
      if (b.kind === 'state') { bumpMetersNec(s, { states: D.nec.stateCutMeter }); R.notes.push((b.label || r.name) + ' trains now run ' + desc + '. ' + (r.sponsor || 'The state') + ' is not pleased.'); }
      else { bumpMetersNec(s, { authorizers: D.nec.ldCutMeter }); R.notes.push((b.label || r.name) + ' now runs ' + desc + '.'); }
    });
    s.necEnds = clone(lv.nec);
  }
  function bumpMetersNec(s, ms) { Object.keys(ms).forEach(function (k) { if (s.meters[k] !== undefined) s.meters[k] = clamp(s.meters[k] + ms[k], 0, 100); }); }

  // ---------- money helpers ----------
  // capital outlays outside the capital program: grant accounts first, then IIJA carryover, then the reserve
  function chargeCapital(s, amt) {
    ['nn', 'nec', 'iija', 'rrif', 'reserve'].forEach(function (k) {
      if (amt <= 0) return;
      var t = k === 'reserve' ? amt : Math.min(amt, Math.max(0, s.money[k] || 0));
      s.money[k] -= t; amt -= t;
      if (s.capOut && t > 0) s.capOut[k] = (s.capOut[k] || 0) + t;
    });
  }

  // ---------- marketing programs ----------
  function programValue(pg, turn) {
    var d = programDef(pg.id), a = turn - pg.start - d.lagQ;
    if (a < 0) return 0;
    var v = Math.min(1, (a + 1) / d.rampQ);
    var past = a + 1 - d.rampQ - d.holdQ;
    if (past > 0 && d.halfLifeQ) v *= Math.pow(0.5, past / d.halfLifeQ);
    return v * (pg.mult || 1);
  }
  function programDef(id) { return D.programs.filter(function (x) { return x.id === id; })[0]; }
  function programEffect(s, r, segK) {
    var out = { riders: 0, yield: 0 };
    // several runs of the same program do not stack past full strength: strengths combine as 1 - (1-a)(1-b)...
    var byId = {};
    s.programs.forEach(function (pg) { var v = Math.min(1, programValue(pg, s.turn)); if (v > 0.001) byId[pg.id] = 1 - (1 - (byId[pg.id] || 0)) * (1 - v); });
    Object.keys(byId).forEach(function (id) {
      var v = byId[id];
      programDef(id).effects.forEach(function (e) {
        if (!(e.all || (e.lines && e.lines.indexOf(r.line) >= 0) || (e.routes && e.routes.indexOf(r.id) >= 0))) return;
        if (e.segment && e.segment !== segK) return;
        out.riders += v * (e.riders || 0); out.yield += v * (e.yield || 0);
      });
    });
    return out;
  }
  // why a program cannot be started now, or ''
  function programBlocked(s, id) {
    var d = programDef(id), R = D.programRules;
    if (d.once && s.programs.some(function (pg) { return pg.id === id; })) return 'Already running.';
    if (s.programTried[id] !== undefined && s.turn < s.programTried[id] + R.retryWaitQ) return 'Turned down; can try again in ' + E_label(s.programTried[id] + R.retryWaitQ) + '.';
    return '';
  }
  function E_label(t) { return turnInfo(t).label; }
  // programs the player keeps running: renewed at full cost once a renewal would bring them back to full
  // strength (after the repeat window and the hold), without an initiative slot
  function renewQ(d) { return Math.max(D.programRules.repeatWindowQ, d.lagQ + d.rampQ + d.holdQ); }
  function renewPrograms(s, lv, R) {
    Object.keys(lv.programKeep || {}).forEach(function (id) {
      if (!lv.programKeep[id]) return;
      var d = programDef(id); if (!d || !d.halfLifeQ) return;
      var runs = s.programs.filter(function (pg) { return pg.id === id; }); if (!runs.length) return;
      var last = runs[runs.length - 1];
      if (s.turn - last.start < renewQ(d)) return;
      if (d.kind === 'op') s.programOpCost = (s.programOpCost || 0) + d.cost; else chargeCapital(s, d.cost);
      s.programs.push({ id: id, start: s.turn, mult: 1, renewed: true });
      R.notes.push(d.name + ': renewed automatically ($' + d.cost + 'M).');
    });
  }

  function poolObj(s, id) { return s.pools[id] || s.groups[id]; }
  // Pools that share one service (Acela I and II) are combined into a group the routes draw on.
  function updateGroups(s, init) {
    var groups = {};
    Object.keys(s.pools).forEach(function (id) { var g = s.pools[id].group; if (g) (groups[g] = groups[g] || []).push(s.pools[id]); });
    Object.keys(groups).forEach(function (g) {
      var mem = groups[g], x = s.groups[g] || { id: g };
      x.parts = []; mem.forEach(function (pl) { x.parts = x.parts.concat(pl.parts); });
      x.supply = sum(mem, function (pl) { return pl.supply !== undefined ? pl.supply : poolSupply(pl, 'units'); });
      x.seats = sum(mem, function (pl) { return pl.seats !== undefined ? pl.seats : poolSupply(pl, 'seats'); });
      x.demand = poolDemand(s, g);
      if (init) { x.supply0 = x.supply; x.seats0 = x.seats; x.demand0 = x.demand; }
      x.ratio = (x.supply / x.supply0) / Math.max(0.01, x.demand / x.demand0);
      x.seatRatio = (x.seats / x.seats0) / Math.max(0.01, x.demand / x.demand0);
      x.factor = Math.min(1, (x.supply / x.supply0) * P().fleet.spareRatio);
      x.availability = x.supply / Math.max(1, sum(x.parts, partUnits));
      x.condition = sum(mem, function (pl) { return pl.condition * sum(pl.parts, partUnits); }) / Math.max(1, sum(x.parts, partUnits));
      s.groups[g] = x;
    });
  }

  // ---------- validation of levers ----------
  function validateLevers(s, lv) {
    ensureSlotGroups(s); necEnsure(s); necLevers(s, lv);
    var errs = [];
    var used = lv.initiatives.length;
    if (used > P().initiativeSlots) errs.push('Only ' + P().initiativeSlots + ' initiatives a quarter.');
    var pcNeed = sum(lv.initiatives, function (i) { return RW.initiatives[i.type].pc || 0; });
    if (pcNeed > 0 && pcNeed > s.pc) errs.push('Initiatives need ' + pcNeed + ' political capital; you have ' + Math.floor(s.pc) + '.');
    var split = lv.capitalSplit, tot = 0; Object.keys(split).forEach(function (k) { tot += +split[k]; });
    if (Math.abs(tot - 100) > 0.5) errs.push('Capital split must add to 100% (now ' + tot + '%).');
    s.routes.forEach(function (r) {
      if (!r.active) return;
      var x = lv.routes[r.id];
      if (r.line === 'SS' && x.rt < r.rtStart && !s.flags['stateCut_' + r.id]) {
        // Section 209: Amtrak cannot cut a state route on its own
        errs.push(r.name + ': Section 209 routes are bought by the state; frequency cuts need the state\'s agreement.');
      }
      if (x.extra && (!D.corridorOptions[r.id] || D.corridorOptions[r.id].indexOf(x.extraType) < 0)) errs.push(r.name + ': those Amtrak cars cannot run on this route.');
      if (x.extra && (x.extra < 0 || x.extra > D.corridorEquip.max)) errs.push(r.name + ': add 0 to ' + D.corridorEquip.max + ' Amtrak cars.');
      var ck = capKey(r);
      if (r.line !== 'NEC' && ck === r.id && +x.rt > s.slotCap[ck] + 1e-6) errs.push(r.name + ': ' + x.rt + ' round trips is above the ' + fmtRt(s.slotCap[ck]) + ' the track owners have agreed to. Negotiate more capacity on the Initiatives tab.');
      if (ck !== r.id && D.slotGroups[ck].routes[0] === r.id && capUsed(s, ck, lv) > s.slotCap[ck] + 1e-6) errs.push(D.slotGroups[ck].name + ': ' + fmtRt(capUsed(s, ck, lv)) + ' round trips in all is above the ' + fmtRt(s.slotCap[ck]) + ' the corridor\'s owners have agreed to. Move trips between the services or negotiate more capacity on the Initiatives tab.');
      if (r.line === 'LD') {
        if (r.suspended && +x.rt > 0 && !s.ldRestore[r.id]) errs.push(r.name + ' is suspended. Restore it on the Initiatives tab first.');
        if (!r.suspended && +x.rt < r.rt - 1e-6 && !s.ldCuts[r.id]) errs.push(r.name + ': cutting long-distance service needs 180 days\' notice. Use "Cut or suspend a long-distance route" on the Initiatives tab.');
        if (x.family && r.families.indexOf(x.family) < 0) errs.push(r.name + ': ' + D.families[x.family].name + ' equipment cannot run on this route (see the compatibility table on the Fleet tab).');
        if (+x.sleepers > 0 && r.segs.length < 2) errs.push(r.name + ': this route has no sleeper market to serve.');
      }
    });
    errs = errs.concat(necErrors(s, lv));
    s.inbox.forEach(function (e) { if (e.choice === undefined && e.choices && e.choices.length) errs.push('Decide: ' + e.title); });
    return errs;
  }

  // ---------- the turn ----------
  function resolveTurn(s0, lv) {
    var s = clone(s0);
    lv = clone(lv);
    var p = P();
    fleetModel(s);
    // the money table counts from the quarter's start; capital outlays outside the capital program (orders,
    // deals, initiatives) are tallied by the account that paid them
    var flowStart = { nec: s.money.nec, nn: s.money.nn, reserve: s.money.reserve }; s.capOut = {};
    // separate random streams per phase, so a choice that draws one extra number this quarter
    // does not reshuffle incidents, demand luck or next quarter's events
    function stream(tag) { if (!s.forecastMode) s.rng = hashSeed(s.seed + '|' + tag + '|' + s.turn); }
    stream('levers');
    ensureSlotGroups(s); necEnsure(s); necLevers(s, lv);
    var info = turnInfo(s.turn);
    var fq = info.fq;
    var R = { info: info, pushes: {}, notes: [], events: [] };
    s.levers = lv;
    if (!s.forecastMode && s.assists) { s.assistsUsed = s.assistsUsed || {}; Object.keys(s.assists).forEach(function (k) { if (s.assists[k]) s.assistsUsed[k] = 1; }); }

    // 0. apply event choices from the inbox, then initiatives
    s.inbox.forEach(function (e) { if (e.choice !== undefined) { RW.events.applyChoice(s, e, R); } });
    s.inbox = [];
    lv.initiatives.forEach(function (it) { stream('init|' + JSON.stringify(it)); RW.initiatives[it.type].apply(s, it, R); s.pc -= RW.initiatives[it.type].pc || 0; });
    lv.initiatives = [];
    renewPrograms(s, lv, R);
    stream('operations');

    // route levers
    s.routes.forEach(function (r) {
      var x = lv.routes[r.id];
      if (!x) return;
      r.rt = clamp(+x.rt, 0, 40); r.pad = clamp(+x.pad, -5, p.paddingMax);
      r.svc = clamp(Math.round(+x.svc || 0), -1, 1);
      r.fare = clamp(+x.fare || 0, p.fareMin, p.fareMax);
      r.switching = false;
      if (r.line === 'LD') {
        if (x.family && x.family !== r.family && r.families.indexOf(x.family) >= 0) {
          r.family = x.family; r.switching = r.active;
          if (r.active) R.notes.push(r.name + ' is switching to ' + D.families[r.family].name.toLowerCase() + ' equipment this quarter; expect some cancellations.');
        }
        r.coaches = clamp(Math.round(+x.coaches), 1, 12);
        r.sleepers = r.segs.length > 1 ? clamp(Math.round(+x.sleepers), 0, 10) : 0;
        r.slFare = clamp(+x.slFare || 0, D.sleeper.fareMin, D.sleeper.fareMax);
        r.cars = r.coaches + r.sleepers + r.support; x.cars = r.cars;
        r.pools = routePools(r);
      } else {
        r.cars = clamp(+x.cars, 2, 20);
        var BE = D.baseEquip[r.id];
        if (BE) {
          var be = BE[x.baseEq] ? x.baseEq : Object.keys(BE)[0];
          if (r.active && be !== (r.baseEq || Object.keys(BE)[0])) R.notes.push(r.name + ' now runs on ' + BE[be].name + '.');
          r.baseEq = be; r.ownPools = BE[be].pools.slice(); r.pools = r.ownPools.slice();
        }
        var opts = D.corridorOptions[r.id];
        if (opts) {
          var ex = Math.round(clamp(+x.extra || 0, 0, D.corridorEquip.max)), et = opts.indexOf(x.extraType) >= 0 ? x.extraType : opts[0];
          if (r.active && ex > 0 && (!r.extra || et !== r.extraType)) R.notes.push(r.name + ' adds ' + ex + ' Amtrak ' + D.corridorEquip[et].name + ' car' + (ex === 1 ? '' : 's') + ' behind the state cars.');
          r.extra = ex; r.extraType = et;
          r.pools = r.ownPools.slice(); if (ex > 0 && r.pools.indexOf(extraPool(r)) < 0) r.pools.push(extraPool(r));
        }
        if (upgDone(s, r.id, 'electrify')) { r.ownPools = elecPools(s, r, r.ownPools || r.pools); r.pools = elecPools(s, r, r.pools); }
        if (r.cab) {
          var cb = D.cabCars.options[x.cab] ? x.cab : r.cab;
          if (r.active && cb !== r.cab) R.notes.push(r.name + ' now runs with ' + (cb === 'loco' ? 'a second locomotive at the far end' : cb === 'turn' ? 'trains turned at each end' : D.cabCars.options[cb].name.toLowerCase() + 's') + '.');
          r.cab = cb; r.cabK = cabShare(s); r.pools = cabPools(r.pools, r.cab);
        }
      }
    });

    // long-distance cuts and restorations that take effect this quarter
    Object.keys(s.ldCuts).forEach(function (id) {
      var c = s.ldCuts[id], r = routeOf(s, id);
      if (s.turn < c.effTurn) return;
      r.rt = c.target; lv.routes[id].rt = c.target;
      if (c.target === 0) { r.suspended = true; r.suspendedTurn = s.turn; }
      R.notes.push(r.name + (c.target === 0 ? ' is suspended.' : ' now runs three days a week.'));
      delete s.ldCuts[id];
    });
    Object.keys(s.ldRestore).forEach(function (id) {
      if (s.turn < s.ldRestore[id]) return;
      var r = routeOf(s, id);
      r.suspended = false; r.rt = r.rtNormal || r.rtStart; lv.routes[id].rt = r.rt;
      R.notes.push(r.name + ' is back in service.');
      delete s.ldRestore[id];
    });
    // the NEC timetable: patterns set Acela and Regional trips and miles; branch trains take their ends
    necApply(s, lv, R);

    // executives
    var execCost = 0;
    Object.keys(s.execs).forEach(function (id) {
      var x = s.execs[id];
      execCost += D.execRules.salaryQ;
      var d = execDef(id);
      if (d.costCutQ && s.turn > x.hired && s.turn <= x.hired + d.costQuarters) s.costIndex *= 1 - d.costCutQ;
      if (s.turn > x.hired + 2 && rand(s) < D.execRules.poachChanceQ) {
        R.notes.push('Your ' + d.title + ', ' + x.name + ', left for a job elsewhere. The post is open again.');
        delete s.execs[id];
      }
    });

    // labor bargaining
    laborRound(s, lv, R);

    // capacity negotiations that conclude this quarter
    s.negotiations = s.negotiations.filter(function (n) {
      if (s.turn < n.resolveTurn) return true;
      var key = n.route, nm = capName(s, key);
      if (D.slotGroups[n.route] === undefined && slotGroupOf(n.route)) key = slotGroupOf(n.route);
      if (!isFinite(s.slotCap[key])) capRepair(s);
      if (rand(s) < n.chance) {
        var lim = necSeg(key) ? Math.max(necLimit(s, key), s.slotCap[key]) : Infinity;
        s.slotCap[key] = Math.round(Math.min(lim, s.slotCap[key] + n.add) * 100) / 100;
        chargeCapital(s, n.amtrakCost);
        R.notes.push('Capacity deal for the ' + nm + ': ' + n.who.join(' and ') + ' agreed to ' + fmtRt(n.add) + ' more round trips for ' + fmtM(n.amtrakCost) + (n.stateShare ? ' (the state paid ' + Math.round(n.stateShare * 100) + '%)' : '') + '. The ceiling is now ' + fmtRt(s.slotCap[key]) + '.');
        n.who.forEach(function (h) { if (s.meters[h] !== undefined) s.meters[h] = clamp(s.meters[h] + 2, 0, 100); });
      } else {
        s.capRetry[key] = s.turn + D.capacity.retryWaitQ;
        n.who.forEach(function (h) { if (s.meters[h] !== undefined) s.meters[h] = clamp(s.meters[h] + D.capacity.failMeter, 0, 100); });
        R.notes.push('Capacity talks for the ' + nm + ' failed. You can try again from ' + turnInfo(s.capRetry[key]).label + '.');
      }
      return false;
    });

    // stopgap cars arrive and leave
    (s.stopgapOrders || []).forEach(function (o) {
      if (o.done || s.turn < o.arriveTurn) return;
      var k = D.stopgap.kinds[o.kind];
      s.pools[o.pool].parts.push({ id: 'sg' + (++s.stopgapSeq), name: k.name + ' (' + o.cars + ')', units: o.cars, age: o.kind === 'lease' ? 20 : 40,
        avail: k.avail, avail0: k.avail, stopgap: true, kind: o.kind, yieldPenalty: k.yieldPenalty, perCarQ: k.perCarQ, expires: k.lifeQ ? s.turn + k.lifeQ : null });
      o.done = true;
      R.notes.push(o.cars + ' stopgap cars (' + k.name.toLowerCase() + ') entered service.');
    });
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id];
      pl.parts = pl.parts.filter(function (pt) {
        if (pt.stopgap && pt.expires !== null && s.turn >= pt.expires) { R.notes.push(pt.units + ' stopgap cars left service (' + (pt.kind === 'lease' ? 'lease ended' : 'worn out') + ').'); return false; }
        return true;
      });
    });
    var leaseCost = 0;
    Object.keys(s.pools).forEach(function (id) { s.pools[id].parts.forEach(function (pt) { if (pt.stopgap) leaseCost += pt.perCarQ * pt.units; }); });

    // 1. funding arrives (the flow record feeds the "Where the money went" table)
    var flow = { start: flowStart, grant: { nec: s.grants.nec / 4, nn: s.grants.nn / 4 } };
    s.money.nec += s.grants.nec / 4;
    s.money.nn += s.grants.nn / 4;
    // reprogrammed grant money already paid into working capital is taken back from new grant payments
    if (s.reprogramOwed > 0) {
      var hold = Math.min(s.reprogramOwed, D.workingCapital.reprogram.holdShare * s.grants.nn / 4);
      s.money.nn -= hold; s.reprogramOwed -= hold;
    }

    // 2. workforce
    var trainMilesPlan = sum(s.routes.filter(function (r) { return r.active; }), function (r) { return r.rt * 2 * r.miles * DAYS_Q; });
    var trainMiles0 = sum(s.routes.filter(function (r) { return r.active && !r.restorable && !r.newRoute; }), function (r) { return r.trainMiles0 / 4; });
    var fleetUnits = sum(Object.keys(s.pools), function (id) { return s.pools[id].stateOwned ? 0 : sum(s.pools[id].parts, partUnits); });
    if (!s.fleetUnits0) s.fleetUnits0 = fleetUnits;
    var wfCost = 0;
    var actR = s.routes.filter(function (r) { return r.active; });
    var onboardK = 1 + D.service.onboardCrewPerLevel * sum(actR, function (r) { return r.rt * r.miles * (r.svc || 0) * D.service.weight[r.line]; }) / Math.max(1, sum(actR, function (r) { return r.rt * r.miles * D.service.weight[r.line]; }));
    Object.keys(s.crafts).forEach(function (id) {
      var c = s.crafts[id];
      var hires = clamp(Math.round(+lv.hiring[id] || 0), 0, hireCap(s, id));
      c.pipeline.push({ ready: s.turn + c.lag, n: hires });
      var grads = 0;
      c.pipeline = c.pipeline.filter(function (q) { if (q.ready <= s.turn) { grads += q.n * p.workforce.graduateRate; return false; } return true; });
      var trainees = sum(c.pipeline, function (q) { return q.n; });
      var attr = (p.workforce.attritionQ + p.workforce.otAttritionPer5 * Math.max(0, (c.ot - 0.05) / 0.05)) * laborAttrMult(s);
      c.lastAttrition = c.staff * attr; c.lastGrads = grads;
      c.staff = c.staff * (1 - attr) + grads;
      c.required = id === 'mechanical' ? c.required0 * fleetUnits / s.fleetUnits0 : c.required0 * trainMilesPlan / trainMiles0;
      if (id === 'onboard') c.required *= onboardK;
      if (id !== 'mechanical' && s.labor.status === 'settled') c.required *= 1 - D.labor.workRules[s.labor.rules].crewCut;
      var cov = c.staff / c.required;
      c.ot = Math.min(lv.otCap, Math.max(0, 1 - cov));
      c.eff = Math.min(1, cov + c.ot);
      c.cov = cov;
      wfCost += (c.staff - c.staff0) * c.costPerHeadQ / 1000 + trainees * p.workforce.traineeCostQ / 1000;
    });
    var crewFactor = Math.min(s.crafts.engineers.eff, s.crafts.conductors.eff);
    var otExcess = (sum(Object.keys(s.crafts), function (id) { return s.crafts[id].ot - s.crafts[id].ot0; })) / 4;

    // 3. fleet: deliveries, condition, availability
    var paceK = p.fleet.pace[lv.acceptPace];
    var deliveries = [];
    // old equipment held past retirement goes as soon as the player stops keeping it
    s.keptOld = s.keptOld || {};
    // the player sets how many units of each retiring type to keep (older saves stored true for "all")
    function keepCap(id) { var v = lv.keepOld ? lv.keepOld[id] : 0; return v === true ? 1e9 : Math.max(0, Math.round(+v || 0)); }
    Object.keys(s.keptOld).forEach(function (id) {
      var over = s.keptOld[id] - keepCap(id);
      if (over <= 0) return;
      var K = D.orderRules.keepOld[id], pt = s.pools[id].parts.filter(function (q) { return q.id === K.part; })[0], n = Math.min(over, pt ? pt.units : 0);
      if (pt && n > 0) { pt.units -= n; deliveries.push('retired ' + n + ' kept ' + K.label); }
      s.keptOld[id] -= over;
      if (s.keptOld[id] <= 0) delete s.keptOld[id];
    });
    // surplus cars the player retires (oldest first); a pool no route uses can go entirely. When a
    // Superliner phase-out ends, Superliner pools no route still uses are retired automatically.
    var retireNow = {}, PCr = null;
    Object.keys(lv.retire || {}).forEach(function (id) { var n = Math.round(+lv.retire[id] || 0); if (n > 0) retireNow[id] = n; });
    if (s.phaseOut && !s.phaseOut.retired && s.turn >= s.phaseOut.until) {
      s.phaseOut.retired = true;
      PCr = poolCheck(s, lv);
      D.phaseOut.pools.forEach(function (id) { if (s.pools[id] && !(PCr[id] && PCr[id].routes.length)) retireNow[id] = 1e9; });
    }
    Object.keys(retireNow).forEach(function (id) {
      var pl = s.pools[id];
      if (!pl || pl.group || id === 'acela1') return;
      PCr = PCr || poolCheck(s, lv);
      var x = PCr[id], total = sum(pl.parts, function (pt) { return pt.units; });
      var can = Math.min(retireNow[id], x && x.routes.length ? Math.max(0, Math.floor(x.spare / Math.max(0.01, pl.availability || 1) + 1e-6)) : total), done = 0;
      pl.parts.slice().sort(function (a, b) { return b.age - a.age; }).forEach(function (pt) {
        if (can <= 0 || pt.stopgap) return;
        var k = Math.min(can, Math.floor(pt.units / (pt.unitsPerSet || 1)) * (pt.unitsPerSet || 1));
        if (k <= 0) return;
        pt.units -= k; if (pt.target) pt.target = Math.max(pt.units, pt.target - k);
        can -= k; done += k;
      });
      if (done > 0) deliveries.push('retired ' + done + ' surplus ' + pl.name);
    });
    lv.retire = {};
    function retireOld(pl, part, n, floor) {
      var mine = D.orderRules.keepOld[pl.id] && D.orderRules.keepOld[pl.id].part === part.id, held = mine ? (s.keptOld[pl.id] || 0) : 0;
      var can = Math.max(0, Math.min(n, part.units - held - (floor || 0)));
      if (can <= 0) return;
      if (mine) { var room = Math.max(0, keepCap(pl.id) - held), k = Math.min(room, can); if (k > 0) s.keptOld[pl.id] = held + k; can -= k; }
      part.units -= can;
    }
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id];
      pl.parts.forEach(function (pt) {
        if (pt.target && pt.units < pt.target && s.turn >= (pt.startTurn || 0)) {
          var slip = s.flags['delay_' + pt.id] && s.flags['delay_' + pt.id] > s.turn ? 0.5 : 1;
          var add = pt.perQuarter * paceK * slip * lineMult(s, pt);
          pt.frac = (pt.frac || 0) + add;
          var whole = Math.floor(pt.frac); pt.frac -= whole;
          whole = Math.min(whole, pt.target - pt.units);
          if (whole > 0) {
            if (pt.id === 'airoNec') {
              // funded from the locked trainset grant, then fleet capital
              var cost = whole * 27;
              var fromLocked = Math.min(cost, s.money.locked.trainsets || 0);
              s.money.locked.trainsets -= fromLocked;
              s.pendingFleetCharge = (s.pendingFleetCharge || 0) + (cost - fromLocked);
              // retire Amfleet I cars as sets arrive
              retireOld(pl, pl.parts[0], whole * pt.unitsPerSet, 60);
            }
            pt.units += whole;
            deliveries.push(whole + ' ' + pt.name);
            if (pt.id === 'nextgen' || pt.id === 'airoNec') s.teething = Math.max(s.teething, p.fleet.teething[lv.acceptPace]);
            if (pt.id === 'alc42') retireOld(pl, pl.parts[1], whole, 10);
            if (pt.costPer) chargeCapital(s, whole * pt.costPer * (1 - D.orderRules.depositShare));
            if (pt.retires) { var rp = pl.parts.filter(function (q) { return q.id === pt.retires.part; })[0]; if (rp) retireOld(pl, rp, whole * pt.retires.per, pt.retires.floor || 0); }
            if (pt.orderKind === 'acelaOption' || pt.orderKind === 'airoOption' || pt.id === 'nextgenOpt' || pt.id === 'airoOpt') s.teething = Math.max(s.teething, p.fleet.teething[lv.acceptPace]);
          }
        }
        if (pt.retireWhen) {
          var m = /(\w+)>=(\d+)/.exec(pt.retireWhen);
          var other = pl.parts.filter(function (q) { return q.id === m[1]; })[0];
          if (other && other.units >= +m[2] && pt.units - ((s.keptOld[pl.id] && D.orderRules.keepOld[pl.id].part === pt.id) ? s.keptOld[pl.id] : 0) > 0) retireOld(pl, pt, 1, 0);
        }
      });
      var old = sum(pl.parts, function (pt) { return pt.age * partUnits(pt); }) / Math.max(1, sum(pl.parts, partUnits));
      pl.parts.forEach(function (pt) { pt.age += 0.25; });
      pl.avgAge = old;
      var decay = old > 35 ? p.fleet.conditionDecayOld : p.fleet.conditionDecayNew;
      if (id === 'acela1') {
        var a1 = pl.parts[0], ng = s.pools.acela2.parts[0];
        if (ng.units >= p.fleet.acela1.retireAt && s.acela1Sched > 0) s.acela1Sched -= 1;
        var keep = clamp(Math.round(+lv.acela1Keep || 0), 0, 5);
        var floor = Math.max(s.acela1Sched, keep);
        if (a1.units > floor) { a1.units -= 1; deliveries.push('retired 1 Acela I set'); }
        s.acela1Kept = Math.max(0, a1.units - s.acela1Sched);
        decay = a1.units > 0 ? p.fleet.acela1.conditionDecay : 0;
      }
      var le = s.lifeExt[id];
      if (le && s.turn >= le.shopUntil && s.turn < le.until) decay *= D.lifeExt.decayFactor;
      if (le && s.turn === le.shopUntil) { pl.condition = Math.min(1.1, pl.condition + D.lifeExt.conditionGain); R.notes.push('The ' + pl.name + ' life-extension program finished its heavy overhauls.'); }
      var oh = p.fleet.overhaul[lv.overhaul[id] || 'normal'] * (execOn(s, 'cmo') ? execDef('cmo').overhaul : 1);
      pl.overhaul = lv.overhaul[id]; pl.cannibal = !!lv.cannibal[id];
      pl.ohFunded = pl.ohFunded === undefined ? 1 : pl.ohFunded;  // set by last quarter's capital
      pl.condition = clamp(pl.condition - decay + oh * pl.ohFunded - (pl.cannibal ? p.fleet.cannibalDecay : 0) + (old < 35 ? 0.002 : 0), 0.3, 1.1);
      pl.mechFactor = id === 'state' ? 1 : clamp(s.crafts.mechanical.eff + 0.03, 0.7, 1.0);
      if (le && s.turn < le.shopUntil) pl.mechFactor *= 1 - D.lifeExt.shopAvailCut;
      pl.supply = poolSupply(pl, 'units');
      pl.seats = poolSupply(pl, 'seats');
      // cars lent to excursion trains in season and to the overnight NEC sleeper
      var held = heldCars(s, id, fq);
      if (held > 0 && pl.supply > 0) { var perCar = pl.seats / pl.supply; pl.supply = Math.max(0, pl.supply - held); pl.seats = Math.max(0, pl.seats - held * perCar); }
      var sgU = sum(pl.parts.filter(function (pt) { return pt.stopgap; }), function (pt) { return partUnits(pt) * pt.availNow; });
      pl.sgShare = pl.supply > 0 ? sgU / pl.supply : 0;
      pl.sgPenalty = sgU > 0 ? sum(pl.parts.filter(function (pt) { return pt.stopgap; }), function (pt) { return partUnits(pt) * pt.availNow * pt.yieldPenalty; }) / sgU : 0;
      pl.demand = pl.group ? 0 : poolDemand(s, id);
      if (pl.group) { pl.ratio = pl.seatRatio = 1; pl.factor = 1; }
      else {
        pl.ratio = (pl.supply / pl.supply0) / Math.max(0.01, pl.demand / pl.demand0);
        pl.seatRatio = (pl.seats / pl.seats0) / Math.max(0.01, pl.demand / pl.demand0);
        // trips are lost only when cars are out of service (availability), not when the timetable asks for
        // more cars than the pool holds: then trains run short, which seatRatio already captures
        pl.factor = Math.min(1, (pl.supply / pl.supply0) * p.fleet.spareRatio);
      }
      pl.availability = pl.supply / Math.max(1, sum(pl.parts, partUnits));
    });
    updateGroups(s, false);
    if (deliveries.length) R.notes.push('Fleet: ' + deliveries.join(', ') + '.');
    s.teething = Math.max(0, s.teething - 0.02);

    // incidents during the quarter, handled by the disruption playbook
    stream('incidents');
    var incidentCost = drawIncidents(s, lv, R, fq);
    stream('demand');

    // 4-7. per route: service, OTP, riders, revenue, cost
    var sd = seasonDelay(fq);
    var nec = necEffects(s, lv);
    var hostMult = {};
    Object.keys(s.hosts).forEach(function (h) {
      var inc = +lv.incentives[h] || 0;
      var cut = p.hostIncentiveMaxCut * (1 - Math.exp(-inc / p.hostIncentiveScale));
      var m = 1 - cut - (s.hosts[h].stbWon ? p.stbWinCut : 0) + (50 - s.meters[h]) / 250;
      m *= shockMult(s, 'hostDelay', h);
      hostMult[h] = clamp(m, 0.4, 1.6);
    });
    var fy = info.fy, Sq = p.seasonRiders[fq - 1];
    var lines = { NEC: z(), SS: z(), LD: z() };
    function z() { return { riders: 0, rev: 0, cost: 0, statePay: 0, otpW: 0, demand: 0, push: { host: 0, amtrak: 0, third: 0, pad: 0, noise: 0 } }; }
    var stateShare = s.stateShare0 + p.stateShareSwing[lv.trueUp];
    var otMult = 1 + p.workforce.laborShareOfCost * p.workforce.otPremium * Math.max(0, otExcess);
    var riderPush = { trend: 0, fares: 0, freq: 0, otp: 0, time: 0, capacity: 0, service: 0, onboard: 0, marketing: 0, shocks: 0 };
    var SV = D.service;

    s.routes.forEach(function (r) {
      if (!r.active) { r.q = null; return; }
      if (r.suspended) {
        var strand = s.turn - r.suspendedTurn < 4 ? D.ldCut.strandedShare : 0;
        var sc = (r.cost0 / 4) * s.costIndex * p.fixedCostShare * strand;
        r.q = { otp: 0, riders: 0, demand: 0, cap: 0, rev: 0, cost: sc, statePay: 0, delivered: 0, result: -sc, fleetF: 1, seg: {}, stopgapPenalty: 0, suspended: true };
        lines[r.line].cost += sc;
        return;
      }
      var ep = p.elasticity;
      var pools = (r.extra ? r.ownPools : r.pools).map(function (id) { return poolObj(s, id); });
      var fleetF = Math.min.apply(null, pools.map(function (pl) { return pl.factor; }));
      var cancelShock = shockSum(s, 'cancel', r);
      var delivered = clamp(crewFactor * (1 - 0.3 * (1 - fleetF)) * (1 - cancelShock) * (r.switching ? 1 - D.familySwitch.deliveredDip : 1), 0, 1);

      // OTP
      var hm = 0, hostW = 0;
      Object.keys(r.hosts).forEach(function (h) {
        if (h === 'AMTK') return;
        var mult = hostMult[h] || (h === 'COMM' ? 1 : 1);
        hm += r.hosts[h] * mult; hostW += r.hosts[h];
      });
      var Mhost = hostW > 0 ? hm / hostW : 1;
      var ufx = upgFx(s, r); Mhost *= 1 - ufx.hostCut;
      var cabO = cabOpt(r) || {};
      var lostAvail = sum(pools, function (pl) { return Math.max(0, 1 - pl.availability / avail0(pl)); }) / pools.length;
      var Mamtrak = 1 + p.fleet.lostAvailDelay * lostAvail + 0.5 * (1 - crewFactor) + (r.pools.indexOf('acela') >= 0 || r.pools.indexOf('amfleet1') >= 0 ? s.teething : 0);
      var onNec = r.line === 'NEC' || r.id === 'keystone' || r.id.indexOf('va-') === 0 || r.id === 'vermonter' || r.id === 'carolinian-piedmont' || r.id === 'pennsylvanian' || r.id === 'hartford';
      if (onNec) Mamtrak += (r.line === 'NEC' ? 1 : 0.4) * nec.delay;
      if (r.pools.indexOf('acela') >= 0) {
        // Acela I sets kept in service are older and fail more often
        var a1p = s.pools.acela1, g = s.groups.acela;
        var share = a1p.seats / Math.max(1, g.seats);
        if (s.acela1Share0 === undefined) s.acela1Share0 = share;
        Mamtrak += p.fleet.acela1.delayPerShare * (share * (1.2 - a1p.condition) - s.acela1Share0 * 0.2);
      }
      if (execOn(s, 'coo')) Mamtrak *= execDef('coo').amtrakDelay;
      var Mthird = sd * shockMult(s, 'weather', r.line);
      var late0 = 100 - r.otp0;
      var lateHost = late0 * r.mix.host * Mhost, lateAm = late0 * r.mix.amtrak * Mamtrak, lateTh = late0 * r.mix.third * Mthird;
      var padGain = p.paddingOtpPerPoint * r.pad * (r.pad > 6 ? 0.8 : 1);
      var noise = randn(s) * p.otpNoiseSd;
      var otpShock = shockSum(s, 'otp', r) + (r.line === 'LD' ? charterLevel(lv).otp : 0);
      var otp = clamp(100 - lateHost - lateAm - lateTh + padGain + noise + otpShock + ufx.otp + (cabO.otp || 0), 5, 99);
      var Lx = lines[r.line];
      var w = r.B0;
      Lx.push.host += w * (-(lateHost - late0 * r.mix.host));
      Lx.push.amtrak += w * (-(lateAm - late0 * r.mix.amtrak));
      Lx.push.third += w * (-(lateTh - late0 * r.mix.third));
      Lx.push.pad += w * padGain;
      Lx.push.noise += w * (noise + otpShock);
      // riders
      var fareKey = r.id === 'acela' ? 'acela' : r.line;
      var fare = (r.fare || 0) / 100;
      var tFreq = r.necMarket !== undefined && (r.id === 'acela' || r.id === 'ner') ? r.necMarket * r.freqAdj0 : Math.pow(Math.max(0.01, r.rt / r.rt0), ep.freq[r.line]);
      if (r.necK !== undefined) tFreq *= r.necK;
      var tFare = Math.pow(1 + fare, ep.fare[fareKey]);
      var tOtp = 1 + ep.otpPerPoint * (otp - r.otp0);
      var timeChange = r.pad / 100 + (onNec && r.line === 'NEC' ? nec.tripTime : 0) - Math.max(hsrSpeedup(s, r), ufx.speed) - ufx.time + (cabO.time || 0);
      var tTime = 1 - ep.tripTime[r.line] * timeChange;
      var tShock = 1 + shockSum(s, 'riders', r);
      var Sr = r.season ? r.season[fq - 1] : Sq;
      var peak = Math.max.apply(null, r.season || [Sq]);
      var fam = r.family ? D.families[r.family] : null;
      var fixedSets = r.pools[0] === 'acela' || r.pools[0] === 'airo';
      // stopgap cars in the route's pools earn less per rider
      var sgPen = 0; pools.forEach(function (pl) { sgPen = Math.max(sgPen, (pl.sgShare || 0) * (pl.sgPenalty || 0)); });
      var riders = 0, demand = 0, cap = 0, rev = 0, segQ = {}, wFare = 0, wSvc = 0, wMkt = 0;
      r.segs.forEach(function (g) {
        var fareG = g.k === 'sleeper' ? r.slFare / 100 : fare;
        var tFareG = g.k === 'sleeper' ? Math.pow(1 + fareG, D.sleeper.fareElasticity) : tFare;
        var svcK = g.k === 'all' ? SV.riders[r.line] : SV.riders[g.k];
        var tSvc = 1 + (r.svc || 0) * svcK;
        var mk = programEffect(s, r, g.k);
        var noiseG = s.forecastMode ? 0 : randn(s) * (g.k === 'sleeper' ? p.demandNoiseSd.sleeper : p.demandNoiseSd[r.line]);
        var dG = r.R0 * g.share * g.dScale * Sr * (s.demandIndex / 1.03) * tFreq * tFareG * tOtp * tTime * tShock * tSvc * (1 + mk.riders) * rampMult(s, r) * equipLift(s, r) * delivered * domeLift(s, r) * (1 + ufx.sat) * Math.max(0.5, 1 + noiseG);
        var carsK, seatPools;
        if (g.k === 'all') {
          carsK = fixedSets ? 1 : r.cars / r.cars0;
          seatPools = (r.extra ? r.ownPools : r.pools).filter(function (id) { return id !== 'dieselLoco' && id !== 'elecLoco'; });
          if (r.extra) {
            // added Amtrak cars count at their own pool's availability, relative to the state cars'
            var sOwn = Math.min.apply(null, seatPools.map(function (id) { return poolObj(s, id).seatRatio * p.fleet.spareRatio; }).concat([1.6]));
            var sX = Math.min(1.6, poolObj(s, extraPool(r)).seatRatio * p.fleet.spareRatio);
            carsK += r.extra * sX / Math.max(0.05, sOwn) / r.cars0;
          }
        } else {
          var nCars = g.k === 'coach' ? r.coaches : r.sleepers, per = g.k === 'coach' ? fam.coachSeats : fam.sleeperBerths;
          carsK = nCars * per / (g.cars0 * g.perCar0);
          seatPools = nCars > 0 ? [fam[g.k]] : [];
        }
        var seatR = Math.min.apply(null, seatPools.map(function (id) { return poolObj(s, id).seatRatio * p.fleet.spareRatio; }).concat([1.6]));
        var cG = r.B0 * g.share * peak * g.head * (r.rt / Math.max(0.01, r.rtStart)) * carsK * seatR * delivered * s.capGrowth;
        var rG = dG > 0 && cG > 0 ? dG * servedShare(cG / dG, g.cv) : 0;
        var util = dG / Math.max(1, cG);
        var scMax = g.k === 'sleeper' ? D.sleeper.scarcityYieldMax : p.scarcityYieldMax;
        var scarcity = util > 0.9 ? Math.min(scMax, (g.k === 'sleeper' ? 0.6 : 0.3) * (util - 0.9)) : 0;
        var revG = rG * g.y0 * s.fareIndex * (1 + fareG) * (1 + scarcity) * (1 + shockSum(s, 'yield', r)) * (1 + mk.yield + (execOn(s, 'cco') ? execDef('cco').yield : 0)) * (1 - sgPen) / 1e6;
        segQ[g.k] = { riders: rG, demand: dG, cap: cG, rev: revG };
        riders += rG; demand += dG; cap += cG; rev += revG;
        wFare += g.share * (tFareG - 1); wSvc += g.share * (tSvc - 1); wMkt += g.share * mk.riders;
      });
      // cost
      var tmQ = r.rt * 2 * r.miles * DAYS_Q * delivered;
      var condF = sum(pools, function (pl) { return pl.condition; }) / pools.length;
      // bill only the cars that can actually run: when a pool is over-committed, trains run short
      var carPools = (r.extra ? r.ownPools : r.pools).filter(function (id) { return id !== 'dieselLoco' && id !== 'elecLoco'; });
      var carRun = carPools.length ? Math.min(1, Math.min.apply(null, carPools.map(function (id) { return poolObj(s, id).seatRatio * p.fleet.spareRatio; }))) : 1;
      var consistF = 1 - p.carCostShare + p.carCostShare * carsEq(r) / r.carsEq0 * carRun;
      var svcCost = 1 + SV.costShare[r.line] * ((r.svc || 0) > 0 ? r.svc * SV.costPerLevel.up : (r.svc || 0) * SV.costPerLevel.down);
      var cost = (r.cost0 / 4) * s.costIndex * (p.fixedCostShare + (1 - p.fixedCostShare) * tmQ / (r.trainMiles0 / 4) * consistF) * svcCost * otMult * (1 + 0.1 * Math.max(0, 1 - condF)) * (1 + shockSum(s, 'cost', r)) * (1 - ufx.cost) * (1 + (cabO.cost || 0));
      if (r.switching) cost += D.familySwitch.costOnce;
      if (domeOn(s, r)) cost += D.domes.perRoute * D.domes.upkeepQ * s.costIndex;
      var statePay = r.line === 'SS' ? Math.max(0, cost - rev) * stateShare : 0;
      if (r.line === 'SS' && s.flags['stateBalk_' + r.id] && s.flags['stateBalk_' + r.id] > s.turn) statePay *= 0.5;
      r.q = { otp: otp, riders: riders, demand: demand, cap: cap, rev: rev, cost: cost, statePay: statePay, delivered: delivered, result: rev + statePay - cost, fleetF: fleetF, seg: segQ, stopgapPenalty: sgPen };
      r.otpHist = (r.otpHist || []).concat([otp]).slice(-8);
      Lx.riders += riders; Lx.rev += rev; Lx.cost += cost; Lx.statePay += statePay; Lx.otpW += otp * riders; Lx.demand += demand;
      // rider pushes, in riders vs. the same quarter at baseline
      var base = r.B0 * Sr;
      riderPush.trend += base * (s.demandIndex - 1);
      riderPush.fares += base * wFare;
      riderPush.freq += base * (tFreq / r.freqAdj0 - 1);
      riderPush.otp += base * (tOtp - 1);
      riderPush.time += base * (tTime - 1);
      riderPush.shocks += base * (tShock - 1);
      riderPush.service += base * (delivered - 1);
      riderPush.onboard += base * wSvc;
      riderPush.marketing += base * wMkt;
      riderPush.capacity += riders - demand;
    });
    if (D.nec && lv.nec) necSpill(s, lv, lines, riderPush);

    // corporate lines
    var L = D.lines;
    var growth = s.demandIndex / 1.03;
    var access = { rev: L.ACCESS.revenue / 4 * (0.95 + 0.1 * s.meters.necPartners / 100) * s.fareIndex, cost: L.ACCESS.expense / 4 * s.costIndex };
    var progAnc = sum(s.programs, function (pg) { return programValue(pg, s.turn) * (programDef(pg.id).ancillaryQ || 0); });
    var ancillary = { rev: L.ANCILLARY.revenue / 4 * growth * s.fareIndex + progAnc + realEstateIncome(s) + specialsMoney(s, lv, fq).rev, cost: L.ANCILLARY.expense / 4 * s.costIndex + specialsMoney(s, lv, fq).cost };
    var incentives = sum(Object.keys(lv.incentives), function (h) { return +lv.incentives[h] || 0; });
    var acelaKeepCost = (s.acela1Kept || 0) * p.fleet.acela1.keepCostQ;
    var leaseCostQ = equipLeaseCost(s);
    wfCost += acelaKeepCost + keptOldCost(s) + leaseCostQ;
    if (s.flags.restructureUntil !== undefined) {
      if (s.turn < s.flags.restructureUntil) s.eventOpCost = (s.eventOpCost || 0) + s.flags.restructureCost;
      if (s.turn === s.flags.restructureUntil) {
        if (s.flags.restructure === 'full' && rand(s) < 0.33) { s.flags.restructureSaving = 0.003; R.notes.push('The reorganization ran into trouble; most of the promised savings did not appear.'); }
        s.costIndex *= (1 - s.flags.restructureSaving); R.notes.push('The reorganization is complete; operating costs fall ' + (s.flags.restructureSaving * 100).toFixed(1) + '%.'); }
    }
    var programCost = s.programOpCost || 0; s.programOpCost = 0;
    var eventCost = (s.eventOpCost || 0) + programCost + leaseCost + execCost + incidentCost; s.eventOpCost = 0;
    var lineRes = {};
    ['NEC', 'SS', 'LD'].forEach(function (k) {
      var x = lines[k];
      x.otp = x.riders > 0 ? x.otpW / x.riders : 0;
      x.result = x.rev + x.statePay - x.cost;
      lineRes[k] = x.result;
    });
    var accessRes = access.rev - access.cost, ancRes = ancillary.rev - ancillary.cost;
    var opResult = lineRes.NEC + lineRes.SS + lineRes.LD + accessRes + ancRes - wfCost - incentives - eventCost;
    var totRiders = lines.NEC.riders + lines.SS.riders + lines.LD.riders;
    var sysOtp = (lines.NEC.otpW + lines.SS.otpW + lines.LD.otpW) / Math.max(1, totRiders);

    // 8. money
    flow.ops = { nec: lineRes.NEC + accessRes, nn: lineRes.SS + lineRes.LD + ancRes - wfCost - incentives - eventCost };
    s.money.nec += lineRes.NEC + accessRes;
    s.money.nn += lineRes.SS + lineRes.LD + ancRes - wfCost - incentives - eventCost;
    flow.toReserve = { nec: 0, nn: 0 };
    ['nec', 'nn'].forEach(function (k) { if (s.money[k] < 0) { flow.toReserve[k] = s.money[k]; s.money.reserve += s.money[k]; s.money[k] = 0; } });
    var preCap = { nec: s.money.nec, nn: s.money.nn };
    var cap = allocateCapital(s, lv, R);
    flow.capital = { nec: preCap.nec - s.money.nec, nn: preCap.nn - s.money.nn, total: cap.total, spent: cap.spent };
    var debtSvc = debtService(s, R);

    // 9. infrastructure
    var outEff = p.outageEfficiency[lv.outage] * (s.flags.trackWindowsUntil > s.turn ? 1.3 : 1);
    s.sogr = clamp(s.sogr - p.sogrDecayQ + p.sogrPerMillion * cap.spent.sogr * outEff + 0.0005 * cap.btLeftover * outEff, 0, 100);
    s.ada = clamp(s.ada + cap.spent.ada / 20, 0, 100);
    var otAvg = sum(Object.keys(s.crafts), function (id) { return s.crafts[id].ot; }) / 4;
    var avgCond = sum(Object.keys(s.pools), function (id) { return s.pools[id].condition; }) / Object.keys(s.pools).length;
    s.safety = clamp(s.safety - 1 + (execOn(s, 'cso') ? execDef('cso').safetyQ : 0) + cap.spent.other / 40 - 20 * Math.max(0, otAvg - 0.06) - 3 * Math.max(0, 0.85 - avgCond) + 0.05 * (s.sogr - 50) * 0.2, 0, 100);

    // 10. stakeholders and board
    var m = s.meters;
    Object.keys(m).forEach(function (k) { if (k !== 'board') m[k] += p.meterReversion * (50 - m[k]); });
    Object.keys(s.hosts).forEach(function (h) {
      m[h] += Math.min(5, 0.8 * (+lv.incentives[h] || 0));
      if (s.hosts[h].stb && !s.hosts[h].stb.done) m[h] -= 2;
    });
    m.states += { full: -2, phase: -0.5, absorb: 1 }[lv.trueUp] + 0.2 * (lines.SS.otp - 75);
    m.necPartners += { light: 1, standard: -0.5, heavy: -3 }[lv.outage] * (s.flags.trackWindowsUntil > s.turn && lv.outage !== 'light' ? 0.5 : 1) + 0.2 * (lines.NEC.otp - 75);
    var hiringUp = sum(Object.keys(s.crafts), function (id) { return s.crafts[id].staff - s.crafts[id].staff0; });
    m.labor += clamp(hiringUp / 150, -2, 2) - 0.5 * Math.max(0, otAvg * 100 - 8);
    var avgFare = sum(actR, function (r) { return (r.fare || 0) * r.B0; }) / Math.max(1, sum(actR, function (r) { return r.B0; }));
    m.riders += 0.3 * (sysOtp - 75) - 0.3 * avgFare;
    m.usdot += 0.2 * (sysOtp - 75);
    var svcScore = sum(actR, function (r) { return (r.svc || 0) * D.service.weight[r.line]; });
    m.approps += D.service.approps * svcScore;
    m.riders += D.service.riders_meter * svcScore;
    m.riders += D.domes.ridersQ * actR.filter(function (r) { return domeOn(s, r); }).length;
    var chM = charterLevel(lv).meters; Object.keys(chM).forEach(function (k) { m[k] += chM[k]; });
    if (s.nightSleeper && s.turn >= s.nightSleeper.from) s.sogr = clamp(s.sogr + D.specials.nightSleeper.sogrQ, 0, 100);
    var sgSeat = Math.max.apply(null, D.stopgap.pools.map(function (id) { return s.pools[id].sgShare || 0; }));
    m.riders -= D.stopgap.opinionPerShare * sgSeat;
    var planQRiders = s.plan.riders * Sq;
    var riderGap = totRiders / planQRiders - 1;
    m.approps += 10 * riderGap;
    m.authorizers += 5 * riderGap;
    Object.keys(m).forEach(function (k) { m[k] = clamp(m[k], 0, 100); });

    // crises
    var crisesBefore = clone(s.crises);
    updateCrises(s, lines, sysOtp);
    var nCrises = Object.keys(s.crises).filter(function (k) { return s.crises[k]; }).length;
    m.oversight = clamp(m.oversight - 1.5 * nCrises, 0, 100);

    var baselineSeasonAdj = s.baselineRevenueAnnual * (Sq - 0.25) * (s.demandIndex / 1.03) + p.planResultSeason[fq - 1];
    var planQResult = s.plan.result / 4 + baselineSeasonAdj;
    var otpTerm = clamp(0.5 * (sysOtp - s.plan.otp), -5, 5);
    var finTerm = clamp((opResult - planQResult) / 10, -6, 6);
    var ridTerm = clamp(40 * riderGap, -4, 4);
    var crisisTerm = -1.5 * nCrises;
    var dotTerm = 0.03 * (m.usdot - 50);
    var revert = p.meterReversion * (difficultyOf(s).reversionTo - s.bc);
    var bcDelta = otpTerm + finTerm + ridTerm + crisisTerm + dotTerm + revert;
    s.bc = clamp(s.bc + bcDelta + (s.bcEventDelta || 0), 0, 100);
    s.bcEventDelta = 0;
    m.board = s.bc;
    s.pc = Math.min(p.politicalCapitalMax, s.pc + p.politicalCapitalPerQ + (execOn(s, 'gov') ? execDef('gov').pcQ : 0));
    // labor contract cost: wage growth above the baseline already in cost inflation
    if (s.labor.status === 'settled' && s.turn < s.labor.settledTurn + D.labor.contractQ) s.costIndex *= 1 + p.workforce.laborShareOfCost * (s.labor.wage - D.labor.baseWage) / 4;

    // trend, prices and inflation
    // past the first five years (endless mode only) the post-pandemic rebound fades toward long-run growth
    var past = Math.max(0, s.turn + 1 - D.scenario.turns), g = p.trendGrowthLongRun + (p.trendGrowthAnnual - p.trendGrowthLongRun) * Math.pow(0.5, past / 4 / p.trendFadeHalfLifeYears);
    s.demandIndex *= Math.pow(1 + g, 0.25) * (1 + shockSum(s, 'trend', null));
    s.costIndex *= Math.pow(1 + p.costInflationAnnual, 0.25);
    s.fareIndex *= Math.pow(1 + p.fareIndexAnnual, 0.25);

    // fiscal-year accumulators and board review
    s.fyAcc.riders += totRiders; s.fyAcc.result += opResult; s.fyAcc.otpRiders += sysOtp * totRiders; s.fyAcc.quarters += 1;

    // STB cases
    Object.keys(s.hosts).forEach(function (h) {
      var c = s.hosts[h].stb;
      if (c && !c.done && s.turn >= c.resolveTurn) {
        c.done = true;
        var win = rand(s) < c.winChance;
        s.hosts[h].stbWon = win;
        R.notes.push(win ? 'The STB ruled for Amtrak against ' + h + ': host delay on its routes falls by 30%.' : 'The STB ruled against Amtrak in the ' + h + ' case.');
        m[h] = clamp(m[h] + (win ? 5 : -5), 0, 100);
      }
    });
    // new-route projects
    projectStep(s, R, fq);
    specialsStep(s, R, fq);
    upgStep(s, R);
    necProjectStep(s, R);
    cabStep(s, R);

    // restoration
    if (s.restoreAt !== null && s.turn + 1 >= s.restoreAt) {
      s.routes.forEach(function (r) {
        if (r.restorable) { r.active = true; s.levers.routes[r.id] = routeLever(r); }
        if (r.id === 'floridian') { r.active = false; s.levers.routes[r.id].rt = 0; }
      });
      s.restoreAt = null;
      R.notes.push('The Capitol Limited and Silver Star are back on the timetable; the Floridian is retired.');
    }

    // shocks expire
    s.shocks = s.shocks.filter(function (x) { return x.until > s.turn + 1; });

    // record
    var rec = {
      turn: s.turn, label: info.label, months: info.months,
      riders: totRiders, otp: sysOtp, result: opResult,
      lines: { NEC: pick(lines.NEC), SS: pick(lines.SS), LD: pick(lines.LD) },
      execCost: execCost, incidentCost: incidentCost, incidents: s.incidents, labor: clone(s.labor),
      access: accessRes, ancillary: ancRes, wfCost: wfCost, debtService: debtSvc, equipLease: leaseCostQ, incentives: incentives, eventCost: eventCost, programCost: programCost, leaseCost: leaseCost, programAncillary: progAnc,
      capital: cap, flow: (flow.outlays = clone(s.capOut || {}), flow), sogr: s.sogr, safety: s.safety, ada: s.ada, bc: s.bc, bcDelta: bcDelta,
      bcTerms: { otp: otpTerm, finance: finTerm, riders: ridTerm, crises: crisisTerm, usdot: dotTerm, reversion: revert },
      plan: { riders: planQRiders, result: planQResult, otp: s.plan.otp },
      money: clone(s.money), grants: clone(s.grants),
      crews: Object.keys(s.crafts).map(function (id) { var c = s.crafts[id]; return { id: id, staff: c.staff, required: c.required, cov: c.cov, ot: c.ot }; }),
      fleet: Object.keys(s.pools).map(function (id) { var pl = s.pools[id]; return { id: id, availability: pl.availability, condition: pl.condition, factor: pl.factor, seatRatio: pl.seatRatio }; }),
      crises: clone(s.crises), newCrises: Object.keys(s.crises).filter(function (k) { return s.crises[k] && !crisesBefore[k]; }),
      clearedCrises: Object.keys(crisesBefore).filter(function (k) { return crisesBefore[k] && !s.crises[k]; }),
      otpPush: {}, riderPush: riderPush, notes: R.notes
    };
    ['NEC', 'SS', 'LD'].forEach(function (k) {
      var x = lines[k], W = sum(s.routes.filter(function (r) { return r.active && r.line === k; }), function (r) { return r.B0; });
      rec.otpPush[k] = {}; Object.keys(x.push).forEach(function (j) { rec.otpPush[k][j] = x.push[j] / W; });
    });
    s.history.push(rec);
    s.last = rec;

    // end conditions
    s.lowBcStreak = s.bc < 25 ? s.lowBcStreak + 1 : 0;
    s.negReserveStreak = s.money.reserve < 0 ? s.negReserveStreak + 1 : 0;
    if (s.lowBcStreak >= 2) s.over = { reason: 'fired', text: 'The board removed you after two straight quarters of confidence below 25.' };
    if (s.negReserveStreak >= 2) s.over = { reason: 'takeover', text: 'Working capital stayed negative for two quarters. Congress imposed conditions that end management\'s autonomy.' };
    if (s.flags.fatalWithLowSafety) s.over = { reason: 'fired', text: 'A fatal accident was traced to deferred safety work. The board removed you.' };

    // advance time
    s.turn += 1;
    s.info = turnInfo(s.turn);
    if (!s.forecastMode) drawForecastErrors(s);
    if (s.info.fq === 2 && s.turn > 0) { /* new calendar year: nothing */ }
    if (info.fq === 1) boardReview(s, R);              // end of Q1: annual results land
    if (info.fq === 4) newFiscalYear(s, R);           // after Q4: plan for the next FY
    if (!s.over && !s.endless && s.turn >= D.scenario.turns) endOfTerm(s);
    if (!s.over && s.endless && s.turn > 0 && s.turn % D.scenario.turns === 0) termMilestone(s, R);
    if (!s.over) { stream('deck'); RW.events.queueScheduled(s); RW.events.drawRandom(s); }
    return s;
  }

  function fmtRt(x) { return x < 1 ? (Math.round(x * 7)) + ' a week' : (Math.round(x * 100) / 100).toString(); }
  function fmtM(x) { return '$' + Math.round(x) + 'M'; }
  function routeOf(s, id) { return s.routes.filter(function (r) { return r.id === id; })[0]; }
  function execDef(id) { return D.executives.filter(function (x) { return x.id === id; })[0]; }
  function execOn(s, id) { var x = s.execs && s.execs[id]; return !!x && s.turn > x.hired + D.execRules.rampQ - 1; }
  // most new hires a craft's training programs can take in a quarter: grows with the craft
  function hireCap(s, id) {
    var W = P().workforce, c = s.crafts[id];
    if (!c) return W.hireCapMin || 600;
    return Math.max(W.hireCapMin || 600, Math.ceil((W.hireCapShare || 0.06) * Math.max(c.staff || 0, c.required || 0) / 5) * 5);
  }
  function laborAttrMult(s) {
    if (!s.labor || s.labor.status !== 'settled') return 1;
    return clamp(1 - D.labor.attrPerPoint * (s.labor.wage - D.labor.baseWage) * 100, 0.5, 1.5);
  }
  function laborChance(s, offer, rules) {
    var L = D.labor;
    return clamp(L.baseChance + L.gapSlope * (offer - s.labor.ask) + L.workRules[rules].chance + L.meterSlope * (s.meters.labor - 50), 0.03, 0.92);
  }
  function laborRound(s, lv, R) {
    var L = D.labor, lab = s.labor;
    if (lab.status === 'closed' && s.turn >= L.openTurn) {
      lab.status = 'open'; lab.ask = L.unionAsk; lab.quarters = 0; lab.openedTurn = s.turn;
      R.notes.push('Contract talks with the operating and shop crafts opened. The unions want ' + (100 * L.unionAsk).toFixed(1) + '% a year.');
      return;
    }
    if (lab.status === 'settled' && s.turn >= lab.settledTurn + L.contractQ) {
      lab.status = 'open'; lab.ask = L.unionAsk; lab.quarters = 0; lab.openedTurn = s.turn;
      R.notes.push('The five-year labor contract expired and talks reopened. The unions want ' + (100 * L.unionAsk).toFixed(1) + '% a year.');
      return;
    }
    if (lab.status !== 'open') return;
    var offer = clamp(+lv.wageOffer || L.baseWage, 0, 0.08), rules = L.workRules[lv.workRules] ? lv.workRules : 'none';
    lab.lastOffer = offer; lab.lastRules = rules; lab.lastChance = laborChance(s, offer, rules);
    if (rand(s) < lab.lastChance) settle(offer, rules, 'Agreement reached');
    else {
      lab.quarters += 1;
      s.meters.labor = clamp(s.meters.labor + L.impasseMeterQ, 0, 100);
      if (lab.quarters >= L.pebAfterQ) settle((offer + lab.ask) / 2, 'none', 'A Presidential Emergency Board recommended terms, which both sides accepted');
      else R.notes.push('No contract yet (' + lab.quarters + ' quarter' + (lab.quarters > 1 ? 's' : '') + ' of talks). Labor relations slip.');
    }
    function settle(w, rk, how) {
      lab.status = 'settled'; lab.wage = w; lab.rules = rk; lab.settledTurn = s.turn;
      var mtr = (w >= lab.ask - 0.0025 ? 4 : -200 * (lab.ask - w)) + L.workRules[rk].meter;
      s.meters.labor = clamp(s.meters.labor + mtr, 0, 100);
      R.notes.push(how + ': ' + (100 * w).toFixed(1) + '% a year for five years' + (rk !== 'none' ? ', with ' + L.workRules[rk].name.split(':')[0].toLowerCase() + ' work-rule changes' : '') + '.');
    }
  }
  // Incidents during the quarter. FY26 OTP already contains a normal run of incidents handled by
  // holding trains, so each route is credited the expected "hold" effect and only the luck of the
  // draw and the playbook's difference from "hold" move results.
  function drawIncidents(s, lv, R, fq) {
    s.incidents = [];
    if (s.forecastMode) return 0;
    var PB = D.playbook, opt = PB.options[lv.playbook] || PB.options.hold, hold = PB.options.hold;
    var lam = PB.incidentsPerQ * seasonDelay(fq) * (1 + Math.max(0, 50 - s.sogr) / 50);
    var lam0 = PB.incidentsPerQ * seasonDelay(fq);
    var live = s.routes.filter(function (r) { return r.active && !r.suspended && r.rt > 0; });
    function fac(r) { return Math.min(3, PB.routeFactorTrips / (2 * r.rt)); }
    live.forEach(function (r) {
      var nLine = live.filter(function (x) { return x.line === r.line; }).length;
      var e = lam0 * PB.lineWeights[r.line] / nLine * 2 * fac(r);
      s.shocks.push({ type: 'otp', value: -hold.otp * e, routes: [r.id], until: s.turn + 1 });
      s.shocks.push({ type: 'riders', value: -hold.riders * e, routes: [r.id], until: s.turn + 1 });
    });
    var n = 0, L = Math.exp(-lam), pr = 1;
    do { n++; pr *= rand(s); } while (pr > L); n -= 1;
    var cost = 0;
    for (var i = 0; i < n; i++) {
      var u = rand(s), line = u < PB.lineWeights.NEC ? 'NEC' : u < PB.lineWeights.NEC + PB.lineWeights.SS ? 'SS' : 'LD';
      var cand = live.filter(function (r) { return r.line === line; });
      if (!cand.length) continue;
      var r = cand[Math.floor(rand(s) * cand.length)], sev = 1 + Math.floor(rand(s) * 3), f = fac(r);
      var types = PB.types[line], type = types[Math.floor(rand(s) * types.length)];
      s.shocks.push({ type: 'otp', value: opt.otp * sev * f, routes: [r.id], until: s.turn + 1 });
      if (opt.cancel) s.shocks.push({ type: 'cancel', value: opt.cancel * sev * f, routes: [r.id], until: s.turn + 1 });
      s.shocks.push({ type: 'riders', value: opt.riders * sev * f, routes: [r.id], until: s.turn + 1 });
      cost += opt.costPer * sev * f;
      s.meters.riders = clamp(s.meters.riders + opt.meter * sev / 3, 0, 100);
      s.incidents.push({ route: r.name, type: type, severity: ['minor', 'serious', 'severe'][sev - 1] });
    }
    if (s.incidents.length) R.notes.push('Incidents (' + opt.name.toLowerCase() + '): ' + s.incidents.map(function (x) { return x.type + ' on the ' + x.route + ' (' + x.severity + ')'; }).join('; ') + '.');
    return cost;
  }

  // the planning department's error for the coming quarter, fixed for the quarter so the forecast
  // does not move while you change levers
  function drawForecastErrors(s) {
    var p = P(); s.fcErr = {};
    s.routes.forEach(function (r) {
      s.fcErr[r.id] = randn(s) * p.forecastErrorSd[r.line];
      s.fcErr[r.id + ':sleeper'] = randn(s) * p.forecastErrorSd.sleeper;
    });
  }
  // next-quarter forecast by route at the levers given: plays the quarter on a copy with no luck,
  // then adds the forecaster's error. Chance-based initiatives are left out.
  function forecast(s0, lv0) {
    var s = clone(s0);
    s.forecastMode = true;
    s.rng = hashSeed(s.seed + '|forecast|' + s.turn);
    var lv = clone(lv0);
    lv.initiatives = lv.initiatives.filter(function (it) { var d = RW.initiatives[it.type]; return it.type !== 'capacity' && it.type !== 'stb' && !(d.program && programDef(d.program).chance !== undefined); });
    s.inbox.forEach(function (e) { if (e.choice === undefined) e.choice = 0; });
    var n = resolveTurn(s, lv), out = {};
    n.routes.forEach(function (r) {
      if (!r.q) return;
      var f = { otp: r.q.otp, seg: {} }, dem = 0, rid = 0, cap = 0;
      Object.keys(r.q.seg).forEach(function (k) {
        var g = r.q.seg[k], err = s0.fcErr ? s0.fcErr[k === 'sleeper' ? r.id + ':sleeper' : r.id] || 0 : 0;
        var d = g.demand * (1 + err), cv = k === 'sleeper' ? D.sleeper.cv : P().demandCv[r.line];
        var ri = d > 0 && g.cap > 0 ? d * servedShare(g.cap / d, cv) : 0;
        f.seg[k] = { demand: d, cap: g.cap, riders: ri, rev: g.riders > 0 ? g.rev * ri / g.riders : 0 };
        dem += d; rid += ri; cap += g.cap;
      });
      f.demand = dem; f.riders = rid; f.cap = cap;
      f.rev = sum(Object.keys(f.seg), function (k) { return f.seg[k].rev; });
      // NEC riders who found a seat on another train when theirs was full
      if (r.q.spill > 0) { f.spill = r.q.spill; f.riders += r.q.spill; f.rev += r.q.spillRev || 0; }
      f.net = f.rev + (r.q.statePay || 0) - r.q.cost;   // route result at the forecast riders
      out[r.id] = f;
    });
    return out;
  }
  function pick(x) { return { riders: x.riders, rev: x.rev, cost: x.cost, statePay: x.statePay, result: x.result, otp: x.otp, demand: x.demand }; }
  function avail0(pl) { return sum(pl.parts, function (pt) { return pt.avail0 * partUnits(pt); }) / Math.max(1, sum(pl.parts, partUnits)); }

  function necEffects(s, lv) {
    var p = P();
    var done = s.megaprojects.filter(function (m) { return m.done; });
    var part = s.megaprojects.filter(function (m) { return m.phase1Done && m.benefit1; });
    var delay = p.sogrNecDelayPerPoint * (50 - s.sogr) + p.outageNecDelay[lv.outage] - sum(done, function (m) { return m.benefit.necDelay || 0; }) - sum(part, function (m) { return m.benefit1.necDelay || 0; });
    var trip = sum(done, function (m) { return m.benefit.necTripTime || 0; });
    return { delay: delay, tripTime: trip };
  }

  function shockSum(s, type, r) {
    return sum(s.shocks.filter(function (x) { return x.type === type && matches(x, r); }), function (x) { return x.value; });
  }
  function shockMult(s, type, key) {
    var m = 1;
    s.shocks.forEach(function (x) { if (x.type === type && (!x.key || x.key === key)) m *= x.value; });
    return m;
  }
  function matches(x, r) {
    if (!r) return true;
    if (x.routes && x.routes.indexOf(r.id) < 0) return false;
    if (x.lines && x.lines.indexOf(r.line) < 0) return false;
    if (x.host && !(r.hosts[x.host] > 0)) return false;
    return true;
  }

  function allocateCapital(s, lv, R) {
    var p = P();
    var paceK = { aggressive: 1.0, balanced: 0.85, conserve: 0.6 }[lv.capitalPace] || 0.85;
    var iijaAvail = Math.min(s.money.iija, D.funding.iijaQuarterlyDrawCap);
    var pool = s.money.nec + s.money.nn + iijaAvail + (s.money.rrif || 0);
    var total = Math.min(p.deliveryCapQ, pool) * paceK;
    var want = {}; Object.keys(lv.capitalSplit).forEach(function (k) { want[k] = total * lv.capitalSplit[k] / 100; });
    // ADA work stops drawing money once every station is compliant (each $20M buys a point); the rest stays in the accounts
    want.ada = Math.min(want.ada || 0, Math.max(0, (100 - s.ada) * 20));
    var spent = { bt: 0, sogr: 0, fleet: 0, stations: 0, ada: 0, other: 0 };
    function draw(amount, sources) {
      var got = 0;
      sources.forEach(function (src) {
        var need = amount - got; if (need <= 0) return;
        if (src === 'iija') { var t = Math.min(need, iijaAvail); iijaAvail -= t; s.money.iija -= t; got += t; }
        else { var u = Math.min(need, Math.max(0, s.money[src] || 0)); s.money[src] -= u; got += u; }
      });
      return got;
    }
    spent.bt = draw(want.bt, ['nec', 'iija', 'rrif']);
    spent.sogr = draw(want.sogr, ['nec', 'iija', 'rrif']);
    ['fleet', 'stations', 'ada', 'other'].forEach(function (k) { spent[k] = draw(want[k], ['nn', 'nec', 'iija', 'rrif']); });
    // locked station grants
    ['wus', 'nyp'].forEach(function (g) { var t = Math.min(25, s.money.locked[g] || 0); s.money.locked[g] -= t; spent.stations += t; });
    // fleet: overhauls first, then any Airo charge beyond the locked grant
    var ohNeed = 0, ohByPool = {};
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id]; if (pl.stateOwned) { pl.ohFunded = 1; return; }
      var c = p.fleet.overhaulCostPerUnitQ[lv.overhaul[id] || 'normal'] * sum(pl.parts, partUnits);
      ohByPool[id] = c; ohNeed += c;
    });
    var charge = s.pendingFleetCharge || 0; s.pendingFleetCharge = 0;
    var fleetLeft = spent.fleet - charge;
    var ohFrac = ohNeed > 0 ? clamp(fleetLeft / ohNeed, 0, 1) : 1;
    Object.keys(ohByPool).forEach(function (id) { s.pools[id].ohFunded = ohFrac; });
    if (ohFrac < 1) R.notes.push('Fleet capital covered only ' + Math.round(ohFrac * 100) + '% of planned overhauls.');
    // megaprojects
    var paceF = { fund: 1, slow: 0.5, defer: 0 };
    var reqs = s.megaprojects.filter(function (m) { return !m.done; }).map(function (m) { return { m: m, need: m.quarterNeed * paceF[lv.megaPace[m.id] || 'fund'] }; });
    var needT = sum(reqs, function (x) { return x.need; });
    var k = needT > 0 ? Math.min(1, spent.bt / needT) : 0;
    reqs.forEach(function (x) {
      var m = x.m, got = x.need * k;
      var short = 1 - got / m.quarterNeed;
      m.budget += (m.budget - m.spent) * p.megaprojectDeferralPenaltyQ * Math.max(0, short);
      m.spent += got; m.lastFunding = got;
      if (m.partner) { partnerStep(s, m, got, R); return; }
      if (m.spent >= m.budget) {
        m.done = true; s.sogr = clamp(s.sogr + m.benefit.sogr, 0, 100);
        var add = (D.megaprojects.filter(function (d) { return d.id === m.id; })[0] || m).benefit.necSlots || 0;
        var sg = D.nec.megaSeg[m.id];
        if (add && sg && s.slotCap[sg] !== undefined) s.slotCap[sg] += add;
        R.notes.push(m.name + ' is complete.' + (add && sg ? ' ' + necSeg(sg).name + ' can take ' + add + ' more round trip' + (add > 1 ? 's' : '') + ' a day.' : ''));
      }
    });
    var btLeftover = Math.max(0, spent.bt - needT * k);
    function partnerStep(s, m, got, R) {
      // short funding slips the schedule: a quarter's slip for each two quarters funded at nothing
      var short = clamp(1 - got / m.quarterNeed, 0, 1);
      m.slipAcc = (m.slipAcc || 0) + (short > 0.5 ? short / 2 : 0);
      if (m.slipAcc >= 1) {
        var q = Math.floor(m.slipAcc); m.slipAcc -= q;
        if (!m.phase1Done) m.phase1 += q;
        m.phase2 += q;
        R.notes.push(m.name + ': Amtrak\'s share is short, and the partners have pushed the schedule back ' + q + ' quarter' + (q > 1 ? 's' : '') + '. ' + (m.phase1Done ? 'The' : 'The new tunnel now opens ' + turnInfo(m.phase1).label + '; the') + ' rebuilt old tunnel reopens ' + turnInfo(m.phase2).label + '.');
      }
      var now = s.turn + 1;
      if (!m.phase1Done && now >= m.phase1) {
        m.phase1Done = true;
        R.notes.push('The new Hudson River tunnel is in service. Trains between Newark and New York no longer depend on the damaged 1910 tubes, which now close one at a time for rebuilding. Tunnel delays fall; capacity rises once the old tunnel reopens, ' + turnInfo(m.phase2).label + '.');
      }
      if (!m.done && now >= m.phase2) {
        m.done = true; s.sogr = clamp(s.sogr + m.benefit.sogr, 0, 100);
        var add = m.benefit.necSlots || 0, sg = D.nec.megaSeg[m.id];
        if (add && sg && s.slotCap[sg] !== undefined) s.slotCap[sg] += add;
        R.notes.push('The rebuilt North River Tunnel has reopened beside the new tunnel: four tracks under the Hudson. ' + (sg ? necSeg(sg).name + ' can take ' + add + ' more round trips a day.' : ''));
      }
    }
    return { spent: spent, total: sum(Object.keys(spent), function (k2) { return spent[k2]; }), btLeftover: btLeftover, ohFrac: ohFrac };
  }

  var CRISES = {
    ldOtp: { name: 'Long-distance OTP collapse', start: function (s, L) { return L.LD.otp < 55; }, clear: function (s, L) { return L.LD.otp >= 60; }, measure: function (s, L) { return 'Long-distance OTP ' + L.LD.otp.toFixed(0) + '%, clears at 60%'; } },
    necOtp: { name: 'NEC reliability crisis', start: function (s, L) { return L.NEC.otp < 70; }, clear: function (s, L) { return L.NEC.otp >= 75; }, measure: function (s, L) { return 'NEC OTP ' + L.NEC.otp.toFixed(0) + '%, clears at 75%'; } },
    crew: { name: 'Crew shortage', start: function (s) { return Math.min(s.crafts.engineers.cov, s.crafts.conductors.cov) < 0.95; }, clear: function (s) { return Math.min(s.crafts.engineers.cov, s.crafts.conductors.cov) >= 0.98; }, measure: function (s) { return 'Crew coverage ' + (100 * Math.min(s.crafts.engineers.cov, s.crafts.conductors.cov)).toFixed(0) + '% before overtime, clears at 98%'; } },
    fleet: { name: 'Fleet availability crisis', start: function (s) { return minAvail(s) < 0.75; }, clear: function (s) { return minAvail(s) >= 0.8; }, measure: function (s) { return 'Lowest pool availability ' + (100 * minAvail(s)).toFixed(0) + '%, clears at 80%'; } },
    cash: { name: 'Cash crunch', start: function (s) { return s.money.reserve < 300; }, clear: function (s) { return s.money.reserve > 500; }, measure: function (s) { return 'Working capital $' + Math.round(s.money.reserve) + 'M, clears above $500M'; } },
    backlog: { name: 'NEC backlog emergency', start: function (s) { return s.sogr < 40; }, clear: function (s) { return s.sogr >= 45; }, measure: function (s) { return 'NEC SOGR ' + s.sogr.toFixed(1) + ', clears at 45'; } }
  };
  // availability measured against need: a pool with cars to spare counts as better off than its raw availability,
  // and pools under an announced phase-out are left out
  function minAvail(s) {
    var ids = Object.keys(s.pools).filter(function (id) { var pl = s.pools[id]; return !pl.surge && !pl.minor && sum(pl.parts, partUnits) > 0 && pl.availability !== undefined && !phasedOut(s, id); });
    if (!ids.length) return 1;
    return Math.min.apply(null, ids.map(function (id) { var pl = s.pools[id]; return Math.min(1, pl.availability * Math.max(1, pl.ratio || 1)); }));
  }
  function acelaShort(s) { return sum(s.pools.acela2.parts.filter(function (pt) { return /^nextgen/.test(pt.id) && pt.id !== 'nextgen12'; }), function (pt) { return pt.units; }); }
  function phasedOut(s, id) { var P = s.phaseOut; return !!P && s.turn < P.until && D.phaseOut.pools.indexOf(id) >= 0; }
  function updateCrises(s, L, sysOtp) {
    s.crisisText = {};
    Object.keys(CRISES).forEach(function (k) {
      var c = CRISES[k];
      if (s.crises[k]) { if (c.clear(s, L)) s.crises[k] = false; }
      else if (c.start(s, L)) s.crises[k] = true;
      s.crisisText[k] = c.measure(s, L);
    });
  }

  function boardReview(s, R) {
    var a = s.fyAcc;
    var otp = a.otpRiders / Math.max(1, a.riders);
    var note = 'Board review of FY' + String(s.info.fy - 1).slice(2) + ' results.';
    s.flags.lastReview = { fy: s.info.fy - 1, riders: a.riders, result: a.result, otp: otp, quarters: a.quarters };
    s.log.push(note);
  }
  function newFiscalYear(s, R) {
    var a = s.fyAcc;
    var scaleQ = 4 / Math.max(1, a.quarters);
    var otp = a.otpRiders / Math.max(1, a.riders);
    var fyRiders = a.quarters === 4 ? a.riders : a.riders / (1 - D.params.seasonRiders[0]);
    var fyResult = a.result * scaleQ;
    s.lastFY = { fy: s.info.fy - 1, riders: fyRiders, result: fyResult, otp: otp };
    s.prevPlan = s.plan;
    var DF = difficultyOf(s);
    s.plan = { riders: fyRiders * DF.riderGrowth, result: fyResult + DF.resultStep, otp: Math.max(DF.otpFloor, Math.round(otp) + 1) };
    s.fyAcc = { riders: 0, result: 0, otpRiders: 0, quarters: 0 };
    RW.events.newFiscalYearFunding(s);
  }
  // Endless mode: every five years the board would have reviewed the contract. Nothing ends; the review is noted,
  // with a snapshot of the report card, so the player can see how each term went.
  function termMilestone(s, R) {
    var n = s.turn / D.scenario.turns, ok = s.bc >= difficultyOf(s).renew;
    s.terms = s.terms || [];
    s.terms.push({ n: n, turn: s.turn, bc: s.bc, renewed: ok, card: reportCard(s) });
    s.pendingTerm = { id: 'termReview', kind: 'info', title: 'End of term ' + n,
      body: 'You have served ' + (5 * n) + ' years. With board confidence at ' + s.bc.toFixed(0) + ', a standard game would ' + (ok ? 'have renewed your contract here.' : 'have ended here without renewal.') + ' In endless mode you carry on until the board fires you, Congress takes over, or you retire. The term\'s report card is on the History tab.', choices: [{ label: 'Noted', detail: 'Keep going.' }], ctx: {} };
  }
  // A player in endless mode can step down at any time and see the report card.
  function retire(s) {
    s = clone(s);
    s.over = { reason: 'retired', text: 'You retired after ' + s.turn + ' quarters (' + (s.turn / 4).toFixed(1).replace(/\.0$/, '') + ' years) as President and CEO, with board confidence at ' + s.bc.toFixed(0) + '.' };
    return s;
  }
  // After a renewed standard game, keep playing in endless mode.
  function continueEndless(s) {
    s = clone(s);
    if (!s.over || s.over.reason !== 'renewed') return s;
    s.over = null; s.endless = true;
    s.terms = [{ n: 1, turn: s.turn, bc: s.bc, renewed: true, card: reportCard(s) }];
    RW.events.queueScheduled(s); RW.events.drawRandom(s);
    return s;
  }
  function endOfTerm(s) {
    var renewed = s.bc >= difficultyOf(s).renew;
    s.over = { reason: renewed ? 'renewed' : 'notRenewed', text: renewed ? 'The board renewed your contract.' : 'The board thanked you for your service and chose not to renew.' };
  }

  function reportCard(s) {
    var h = s.history; if (!h.length) return [];
    var first = h[0], lastFour = h.slice(-4);
    var ridersYear = sum(lastFour, function (x) { return x.riders; }) * 4 / lastFour.length;
    var resultYear = sum(lastFour, function (x) { return x.result; }) * 4 / lastFour.length;
    var otp = sum(lastFour, function (x) { return x.otp; }) / lastFour.length;
    function grade(v, cuts) { var g = ['F', 'D', 'C', 'B', 'A']; var i = 0; while (i < cuts.length && v >= cuts[i]) i++; return g[i]; }
    var meters = s.meters;
    var partner = (meters.states + meters.necPartners + meters.UP + meters.BNSF + meters.CSX + meters.NS + meters.CN + meters.CPKC + meters.labor) / 9;
    var active = s.routes.filter(function (r) { return r.active; }).length;
    return [
      { name: 'Ridership', value: (ridersYear / 1e6).toFixed(1) + 'M a year', grade: grade(ridersYear / 37.1e6, [0.95, 1.05, 1.15, 1.25]) },
      { name: 'Finances', value: '$' + Math.round(resultYear) + 'M adjusted result', grade: grade(resultYear, [-700, -450, -250, 0]) },
      { name: 'Reliability', value: otp.toFixed(1) + '% customer OTP', grade: grade(otp, [68, 73, 78, 83]) },
      { name: 'Safety', value: 'index ' + s.safety.toFixed(0), grade: grade(s.safety, [45, 55, 65, 75]) },
      { name: 'State of good repair', value: 'NEC index ' + s.sogr.toFixed(0), grade: grade(s.sogr, [40, 46, 52, 58]) },
      { name: 'Network reach', value: active + ' routes', grade: grade(active, [42, 44, 45, 46]) },
      { name: 'Partner relationships', value: 'average ' + partner.toFixed(0), grade: grade(partner, [35, 45, 55, 65]) }
    ];
  }


  // ---------- financing ----------
  function debtOutstanding(s) { return sum(s.debts || [], function (d) { return d.balance; }); }
  function bondRate(s) {
    var B = D.finance.bond;
    return B.rate + B.ratePerBillion * debtOutstanding(s) / 1000 + (s.bc < 50 ? B.lowBoardRate : 0);
  }
  function rrifChance(s) { var X = D.finance.rrif; return clamp(X.chance + X.usdotSlope * (s.meters.usdot - 50), X.min, X.max); }
  function debtRoom(s) { return Math.max(0, D.finance.debtCap - debtOutstanding(s) - sum(s.rrifApps || [], function (a) { return a.amount; })); }
  // the payment due next quarter on a new loan: principal installment plus interest on the full balance
  function firstPayment(amount, rate, termQ) { return amount / termQ + amount * rate / 4; }
  function addDebt(s, kind, amount, rate, termQ) {
    s.debts = s.debts || [];
    s.debts.push({ kind: kind, amount: amount, balance: amount, rate: rate, termQ: termQ, start: s.turn });
  }
  // interest and principal, paid from working capital (outside the adjusted operating result)
  function debtService(s, R) {
    var paid = { interest: 0, principal: 0 };
    (s.debts || []).forEach(function (d) {
      if (d.balance <= 0) return;
      var i = d.balance * d.rate / 4, pr = Math.min(d.balance, d.amount / d.termQ);
      d.balance -= pr; paid.interest += i; paid.principal += pr;
    });
    s.debts = (s.debts || []).filter(function (d) { return d.balance > 0.01; });
    s.money.reserve -= paid.interest + paid.principal;
    // RRIF applications that conclude this quarter
    var X = D.finance.rrif;
    s.rrifApps = (s.rrifApps || []).filter(function (a) {
      if (s.turn + 1 < a.resolveTurn) return true;
      if (rand(s) < a.chance) {
        addDebt(s, 'rrif', a.amount, X.rate, X.termQ);
        s.money.rrif = (s.money.rrif || 0) + a.amount;
        Object.keys(X.okMeters).forEach(function (k) { s.meters[k] = clamp(s.meters[k] + X.okMeters[k], 0, 100); });
        R.notes.push('FRA approved a $' + a.amount + 'M RRIF loan at ' + (X.rate * 100).toFixed(1) + '%. The money is for capital work only.');
      } else {
        s.flags.rrifRetry = s.turn + 1 + X.retryQ;
        R.notes.push('FRA turned down the $' + a.amount + 'M RRIF loan application.');
      }
      return false;
    });
    // grant reprogramming requests that conclude this quarter
    var P = s.reprogramPending, RP = D.workingCapital.reprogram;
    if (P && s.turn + 1 >= P.resolveTurn) {
      s.reprogramPending = null;
      if (rand(s) < P.chance) {
        s.money.reserve += P.amount; s.reprogramOwed = (s.reprogramOwed || 0) + P.amount;
        Object.keys(RP.okMeters).forEach(function (k) { s.meters[k] = clamp(s.meters[k] + RP.okMeters[k], 0, 100); });
        R.notes.push('Appropriators let $' + P.amount + 'M of coming grants count as working capital. It is in working capital now; half of each grant payment is held back until it is covered.');
      } else {
        s.flags.reprogramRetry = s.turn + 1 + RP.retryQ;
        R.notes.push('Appropriators turned down the request to use $' + P.amount + 'M of grant money as working capital.');
      }
    }
    return paid;
  }
  // income from leased property ($M a quarter)
  function realEstateIncome(s) {
    var P0 = D.workingCapital.properties;
    return sum(Object.keys(s.property || {}), function (id) { var x = s.property[id], d = P0.filter(function (q) { return q.id === id; })[0]; return x.deal === 'lease' && s.turn >= x.from && d ? d.leaseQ * s.costIndex : 0; });
  }
  function reprogramChance(s) { var X = D.workingCapital.reprogram; return clamp(X.chance + X.apropsSlope * (s.meters.approps - 50), X.min, X.max); }
  // operating-lease payments on delivered leased units ($M a quarter)
  function equipLeaseCost(s) {
    return sum(Object.keys(s.pools), function (id) { return sum(s.pools[id].parts, function (pt) { return pt.leaseQ ? pt.units * pt.leaseQ : 0; }); });
  }

  // ---------- equipment orders ----------
  // the quarterly cost of old units kept past retirement ($M)
  function keptOldCost(s) { return sum(Object.keys(s.keptOld || {}), function (id) { return s.keptOld[id] * D.orderRules.keepOld[id].costQ; }); }
  // an order still delivering blocks another of the same kind
  // ---------- special initiatives ----------
  var SP = function () { return D.specials; };
  function excursionDef(id) { return SP().excursion.trains.filter(function (x) { return x.id === id; })[0]; }
  function excursionRunning(s, id, fq) { var x = (s.excursions || {})[id], d = excursionDef(id); return !!x && !!d && s.turn >= x.from && d.fq === fq; }
  function heldCars(s, poolId, fq) {
    var n = 0;
    Object.keys(s.excursions || {}).forEach(function (id) { var d = excursionDef(id); if (d && d.pool === poolId && excursionRunning(s, id, fq)) n += d.cars; });
    var ns = SP().nightSleeper;
    if (s.nightSleeper && s.turn >= s.nightSleeper.from && ns.pool === poolId) n += ns.cars;
    // NextGen Acela sets in the shop for lengthening this quarter
    var ac = s.acelaConv;
    if (poolId === 'acela2' && ac && s.turn >= ac.start && ac.done < ac.target) n += Math.min(ac.perQ, ac.target - ac.done, acelaShort(s));
    return n;
  }
  function charterLevel(lv) { var L = SP().charter.levels; return L[(lv && lv.charter) || SP().charter['default']] || L.standard; }
  // ---------- corridor upgrades (sidings, additional main track, 110 mph, electrification) ----------
  function UPG() { return D.upgrades; }
  function upgKey(id, kind) { return id + ':' + kind; }
  function upgDone(s, id, kind) { var u = (s.upgrades || {})[upgKey(id, kind)]; return !!u && u.done; }
  function upgFx(s, r) {
    var fx = { rt: 0, hostCut: 0, time: 0, speed: 0, otp: 0, sat: 0, cost: 0 };
    if (!s.upgrades || !UPG()) return fx;
    Object.keys(UPG().kinds).forEach(function (k) {
      if (!upgDone(s, r.id, k)) return;
      var f = UPG().kinds[k].fx;
      fx.rt += f.rt; fx.hostCut = 1 - (1 - fx.hostCut) * (1 - f.hostCut); fx.otp += f.otp; fx.sat += f.sat; fx.cost += f.cost;
      if (k === 'speed') fx.speed += f.time; else fx.time += f.time;
    });
    return fx;
  }
  function upgCost(s, r, kind) {
    var K = UPG().kinds[kind];
    var c = K.perSiding ? K.perSiding * Math.max(1, Math.round(r.miles / K.every)) : K.perMile * K.share * r.miles;
    var sh = upgShared(s, r, kind);
    if (sh) c = Math.max(c * (UPG().sharedFloor || 0), c - K.perMile * K.share * sh.miles);
    return Math.round(c * s.costIndex);
  }
  // a stretch this route shares with another whose same upgrade is built or under way (its cost is already paid)
  function upgShared(s, r, kind) {
    return (UPG().shared || []).filter(function (g) {
      return g.kinds.indexOf(kind) >= 0 && g.routes.indexOf(r.id) >= 0 && g.routes.some(function (id) { return id !== r.id && (s.upgrades || {})[upgKey(id, kind)]; });
    })[0] || null;
  }
  function upgStateShare(s, r) { var X = UPG(); return r.line === 'SS' ? clamp(X.stateShare0 + X.stateSlope * (s.meters.states - 50), 0, X.stateMax) : 0; }
  function upgOwners(r) { return restrictiveOwners(r).freight; }
  function upgChance(s, r) {
    var X = UPG(), C = D.capacity, fr = upgOwners(r);
    if (!fr.length) return 1;
    return Math.min.apply(null, fr.map(function (h) { return clamp(C.owner[h].chance + X.hostBonus + C.meterSlope * ((s.meters[h] || 50) - 50), 0.05, 0.95); }));
  }
  function upgLag(r) { var fr = upgOwners(r); return fr.length ? Math.max.apply(null, fr.map(function (h) { return D.capacity.owner[h].lagQ; })) : 1; }
  function upgElectric(r) { return (r.ownPools || r.pools).indexOf('elecLoco') >= 0 || r.id === 'keystone'; }
  // '' if the player may start this upgrade now, otherwise the reason
  function upgBlocked(s, r, kind) {
    var X = UPG(), K = X && X.kinds[kind];
    if (!K || !r) return 'Unknown upgrade.';
    if (r.line === 'NEC') return 'NEC track is improved through the megaprojects.';
    if (!r.active) return 'The route is not running.';
    if (K.ssOnly && r.line !== 'SS') return 'Only on state corridors.';
    var xr = routeExtra(r); if (xr.noUpg && xr.noUpg[kind]) return xr.noUpgWhy || 'Not needed on this route.';
    if (K.elecOnly) { if (upgElectric(r)) return 'Already electrified.'; if (X.electrifiable.indexOf(r.id) < 0) return 'No electrification plan for this route.'; }
    var u = (s.upgrades || {})[upgKey(r.id, kind)];
    if (u) return u.done ? 'Done.' : 'Under construction until ' + turnInfo(u.buildEnd).label + '.';
    if ((s.upgPending || []).some(function (a) { return a.route === r.id && a.kind === kind; })) return 'Waiting for the track owner.';
    if (s.flags['upgRetry_' + upgKey(r.id, kind)] > s.turn) return 'Turned down; you can ask again in ' + turnInfo(s.flags['upgRetry_' + upgKey(r.id, kind)]).label + '.';
    return '';
  }
  function upgApply(s, it, R) {
    var r = routeOf(s, it.route), kind = it.kind;
    if (upgBlocked(s, r, kind)) return;
    var K = UPG().kinds[kind];
    s.upgPending = (s.upgPending || []).concat([{ route: r.id, kind: kind, resolveTurn: s.turn + upgLag(r), chance: upgChance(s, r) }]);
    var fr = upgOwners(r);
    R.notes.push(K.name + ' on the ' + r.name + ': ' + (fr.length ? 'asked ' + fr.join(' and ') + ' to allow the work; an answer is due ' + turnInfo(s.turn + upgLag(r)).label + '.' : 'the owners have agreed; work starts next quarter.'));
  }
  function upgStep(s, R) {
    if (!UPG()) return;
    var X = UPG(), now = s.turn + 1;
    s.upgrades = s.upgrades || {};
    s.upgPending = (s.upgPending || []).filter(function (a) {
      if (now < a.resolveTurn) return true;
      var r = routeOf(s, a.route), K = X.kinds[a.kind], key = upgKey(a.route, a.kind);
      if (!r) return false;
      if (rand(s) < a.chance) {
        var total = upgCost(s, r, a.kind), st = upgStateShare(s, r);
        s.upgrades[key] = { route: a.route, kind: a.kind, start: now, buildEnd: now + K.buildQ, total: total, statePay: Math.round(total * st), amtrak: Math.round(total * (1 - st)), paid: 0, done: false };
        upgOwners(r).forEach(function (h) { if (s.meters[h] !== undefined) s.meters[h] = clamp(s.meters[h] + X.hostMeter, 0, 100); });
        if (r.line === 'SS') s.meters.states = clamp(s.meters.states + X.statesMeter, 0, 100);
        R.notes.push(K.name + ' on the ' + r.name + ' is under way: ' + fmtM(total) + (st > 0 ? ', of which ' + r.sponsor + ' pays ' + Math.round(st * 100) + '%' : '') + '. Done ' + turnInfo(now + K.buildQ).label + '.');
      } else {
        s.flags['upgRetry_' + key] = now + X.retryQ;
        upgOwners(r).forEach(function (h) { if (s.meters[h] !== undefined) s.meters[h] = clamp(s.meters[h] - 1, 0, 100); });
        R.notes.push(upgOwners(r).join(' and ') + ' turned down ' + K.name.toLowerCase() + ' on the ' + r.name + '. You can ask again in ' + turnInfo(now + X.retryQ).label + '.');
      }
      return false;
    });
    Object.keys(s.upgrades).forEach(function (key) {
      var u = s.upgrades[key], r = routeOf(s, u.route), K = X.kinds[u.kind];
      if (u.done || !r) return;
      // Amtrak pays its share as the work goes on
      var q = Math.min(u.amtrak - u.paid, u.amtrak / K.buildQ);
      if (q > 0) { chargeCapital(s, q); u.paid += q; }
      if (now >= u.buildEnd) {
        u.done = true;
        var add = K.fx.rt, ck = capKey(r);
        if (add && s.slotCap[ck] !== undefined) s.slotCap[ck] = Math.round((s.slotCap[ck] + add) * 100) / 100;
        s.meters.riders = clamp(s.meters.riders + 1, 0, 100);
        R.notes.push(K.name + ' on the ' + r.name + ' is finished.' + (add ? ' The ceiling rises by ' + add + ' round trip' + (add > 1 ? 's' : '') + ' a day.' : '') + (u.kind === 'electrify' ? ' Amtrak trains on the route now use electric locomotives.' : ''));
      }
    });
  }
  // an electrified route's Amtrak trains draw electric locomotives instead of diesels
  function elecPools(s, r, arr) { return upgDone(s, r.id, 'electrify') ? arr.map(function (id) { return id === 'dieselLoco' ? 'elecLoco' : id; }).filter(function (id, i, a) { return a.indexOf(id) === i; }) : arr; }
  function hsrSeg(id) { return SP().hsr.segments.filter(function (x) { return x.id === id; })[0]; }
  function hsrSpeedup(s, r) {
    return sum(Object.keys(s.hsr || {}), function (id) { var x = s.hsr[id], d = hsrSeg(id); return d && d.route === r.id && x.buildEnd !== null && s.turn >= x.buildEnd ? d.speedup : 0; });
  }
  function hsrChance(s, d) {
    var X = SP().hsr;
    if (d.chance !== undefined) return d.chance;
    return clamp(X.baseChance + X.relSlope * ((s.meters[d.host] || 50) - 50), 0.1, 0.8);
  }
  // money from excursions, the overnight sleeper and charters this quarter ($M)
  function specialsMoney(s, lv, fq) {
    var rev = 0, cost = 0;
    Object.keys(s.excursions || {}).forEach(function (id) { var d = excursionDef(id); if (d && excursionRunning(s, id, fq)) { rev += d.revQ * s.fareIndex; cost += d.costQ * s.costIndex; } });
    var ns = SP().nightSleeper;
    if (s.nightSleeper && s.turn >= s.nightSleeper.from) { rev += ns.revQ * s.fareIndex; cost += ns.costQ * s.costIndex; }
    var ch = charterLevel(lv); rev += ch.revQ * s.fareIndex; cost += ch.costQ * s.costIndex;
    return { rev: rev, cost: cost };
  }
  // end of quarter: ride-alongs, 110 mph approvals, excursion season notes, Acela lengthening
  function specialsStep(s, R, fq) {
    var X = SP();
    var ac = s.acelaConv;
    if (ac && s.turn >= ac.start && ac.done < ac.target) {
      var n = Math.min(ac.perQ, ac.target - ac.done), pl = s.pools.acela2, A = D.acelaLengthen, moved = 0;
      var long = pl.parts.filter(function (pt) { return pt.id === 'nextgen12'; })[0];
      if (!long) { long = { id: 'nextgen12', name: 'NextGen Acela lengthened to 12 cars', units: 0, seats: A.seats, age: 1, avail: 0.85, avail0: 0.85 }; pl.parts.push(long); }
      pl.parts.forEach(function (pt) { if (moved >= n || pt === long || !/^nextgen/.test(pt.id)) return; var k = Math.min(n - moved, pt.units - 0); if (pt.target) k = Math.min(k, pt.units); if (k <= 0) return; pt.units -= k; if (pt.target) pt.target -= k; long.units += k; long.age = pt.age; moved += k; });
      if (moved > 0) { chargeCapital(s, moved * A.costPer * s.costIndex); ac.done += moved; R.notes.push('Lengthened ' + moved + ' NextGen Acela set' + (moved > 1 ? 's' : '') + ' to 12 cars (' + ac.done + ' of ' + ac.target + ').'); }
      else if (!s.pools.acela2.parts.some(function (pt) { return /^nextgen/.test(pt.id) && pt.target && pt.units < pt.target; })) ac.target = ac.done;
    }
    Object.keys(s.excursions || {}).forEach(function (id) {
      var d = excursionDef(id);
      if (d && excursionRunning(s, id, fq)) { Object.keys(d.meters).forEach(function (k) { s.meters[k] = clamp(s.meters[k] + d.meters[k], 0, 100); }); R.notes.push('The ' + d.name + ' ran this season.'); }
    });
    var ra = s.rideAlong;
    if (ra && ra.turn === s.turn) {
      var r = s.routes.filter(function (q) { return q.id === ra.route; })[0], otp = r && r.q ? r.q.otp : 75, eff, msg;
      if (rand(s) < otp / 100) { eff = X.rideAlong.onTime; msg = 'The congressional ride on the ' + r.name + ' arrived on time. The members came away impressed.'; }
      else if (rand(s) < X.rideAlong.stuckShare) { eff = X.rideAlong.stuck; msg = 'The congressional ride on the ' + r.name + ' sat for hours behind a freight train. It made the news.'; }
      else { eff = X.rideAlong.late; msg = 'The congressional ride on the ' + r.name + ' ran late. The members noticed.'; }
      Object.keys(eff).forEach(function (k) { if (k === 'board') s.bcEventDelta = (s.bcEventDelta || 0) + eff[k]; else s.meters[k] = clamp(s.meters[k] + eff[k], 0, 100); });
      R.notes.push(msg);
      s.rideAlong = null;
    }
    s.hsrPending = (s.hsrPending || []).filter(function (a) {
      if (s.turn + 1 < a.resolveTurn) return true;
      var d = hsrSeg(a.id);
      if (rand(s) < a.chance) {
        var c = d.cost * X.hsr.amtrakShare * s.costIndex;
        chargeCapital(s, c);
        s.hsr[a.id] = { turn: s.turn, buildEnd: s.turn + 1 + X.hsr.buildQ };
        Object.keys(X.hsr.meters).forEach(function (k) { s.meters[k] = clamp(s.meters[k] + X.hsr.meters[k], 0, 100); });
        R.notes.push('The track owner agreed to faster trains: ' + d.name + '. Amtrak pays $' + Math.round(c) + 'M, the state the rest; faster schedules from ' + turnInfo(s.turn + 1 + X.hsr.buildQ).label + '.');
      } else {
        s.flags['hsrRetry_' + a.id] = s.turn + 1 + X.hsr.retryQ;
        R.notes.push('The track owner turned down faster trains: ' + d.name + '.');
      }
      return false;
    });
  }
  // historic dome cars on a long-distance route
  function domeOn(s, r) { var d = (s.domes || {})[r.id]; return !!d && s.turn >= d.from && r.active && !r.suspended; }
  function domeLift(s, r) { return domeOn(s, r) ? 1 + D.domes.riderLift : 1; }
  function domesLeft(s) { return D.domes.stock - D.domes.perRoute * Object.keys(s.domes || {}).length; }
  // production lines: the line a part is built on, and the speed-up once an expansion is done
  function lineOf(pt) {
    var L = D.orderRules.lines;
    return Object.keys(L).filter(function (k) { return (pt.orderKind && L[k].kinds.indexOf(pt.orderKind) >= 0) || L[k].parts.indexOf(pt.id) >= 0; })[0];
  }
  function lineMult(s, pt) { var k = lineOf(pt), x = k && (s.lineExpand || {})[k]; return x && s.turn >= x.from ? D.orderRules.lines[k].mult : 1; }
  function lineForKind(kind) { var L = D.orderRules.lines; return Object.keys(L).filter(function (k) { return L[k].kinds.indexOf(kind) >= 0; })[0]; }
  // quarters until every undelivered unit of this kind of order is in (0 when nothing is on order)
  function orderLeftQ(s, kind) {
    var q = 0;
    s.orders.forEach(function (o) {
      if (o.kind !== kind || !o.parts) return;
      o.parts.forEach(function (x) {
        var pt = s.pools[x.pool].parts.filter(function (p) { return p.id === x.id; })[0];
        if (!pt || pt.units >= pt.target) return;
        var rate = pt.perQuarter * lineMult(s, pt);
        q = Math.max(q, Math.max(0, (pt.startTurn || 0) - s.turn) + Math.ceil((pt.target - pt.units - (pt.frac || 0)) / rate));
      });
    });
    return q;
  }
  // a new order of this kind waits until the current one is nearly done
  function orderBlocked(s, kind) { return orderLeftQ(s, kind) > D.orderRules.followOnQ; }
  function orderOpen(s, kind) {
    return s.orders.some(function (o) {
      if (o.kind !== kind) return false;
      if (!o.parts) return true;
      return o.parts.some(function (x) { var pt = s.pools[x.pool].parts.filter(function (q) { return q.id === x.id; })[0]; return pt && pt.units < pt.target; });
    });
  }
  // an order's delivery lines. Orders with a car-type mix (the long-distance car orders) take the player's mix
  // per tranche, in steps, summing to the tranche size; anything else falls back to the order's set lines
  function orderMix(kind, mix) {
    var O = D.orders[kind], X = O && O.mix; if (!X || !mix) return null;
    var m = {}, tot = 0;
    X.types.forEach(function (t) { var v = mix && mix[t.k] !== undefined ? Math.max(0, Math.round(+mix[t.k] / X.step) * X.step) : t.def; m[t.k] = v; tot += v; });
    if (tot !== X.total) { m = {}; X.types.forEach(function (t) { m[t.k] = t.def; }); }
    return m;
  }
  function orderLines(kind, mix) {
    var O = D.orders[kind], X = O.mix;
    var m = orderMix(kind, mix);
    if (m) {
      return X.types.filter(function (t) { return m[t.k] > 0; }).map(function (t) {
        return { pool: t.pool, part: { id: t.id, name: t.name, avail: 0.92 }, units: m[t.k], perQ: m[t.k] * X.perCarQ, word: t.word };
      });
    }
    return O.multi || [{ pool: O.pool, part: O.part, units: O.units, perQ: O.perQ, word: O.unitWord }];
  }
  function orderUnitsText(O, n, kind, mix) {
    var lines = kind ? orderLines(kind, mix) : (O.multi || [{ units: O.units, word: O.unitWord }]);
    var ws = lines.map(function (l) { return n * l.units + ' ' + (l.word || O.unitWord || 'units'); });
    return ws.length > 1 ? ws.slice(0, -1).join(', ') + ' and ' + ws[ws.length - 1] : ws[0];
  }
  function orderLabel(kind, n, mix) { var O = D.orders[kind]; n = n || 1; return O.name + ': ' + orderUnitsText(O, n, kind, mix) + (n > 1 ? ' (' + n + ' tranches)' : ''); }
  function orderTotal(kind, n, mix) { var O = D.orders[kind]; return n * sum(orderLines(kind, mix), function (l) { return l.units; }) * O.costPer; }
  // the open order of this kind still being delivered (the one an extension adds to)
  function orderOpenOf(s, kind) {
    return s.orders.filter(function (x) { return x.kind === kind && x.parts; }).filter(function (x) { return x.parts.some(function (p) { var pt = s.pools[p.pool].parts.filter(function (q) { return q.id === p.id; })[0]; return pt && pt.units < pt.target; }); })[0] || null;
  }
  // what an order holds now, car type by car type (an extension can change the mix)
  function orderHeldLabel(s, o) {
    var O = D.orders[o.kind], n = o.tranches || 1;
    if (!o.parts || !O.mix) return orderLabel(o.kind, n, o.mix);
    var words = {}, order = [];
    o.parts.forEach(function (p) {
      var pt = s.pools[p.pool].parts.filter(function (q) { return q.id === p.id; })[0]; if (!pt) return;
      var b = p.id.replace(/-\d+$/, ''), t = O.mix.types.filter(function (x) { return x.id === b; })[0], m = (O.multi || []).filter(function (x) { return x.part.id === b; })[0];
      var w = t ? t.word : m ? m.word : (O.unitWord || 'cars');
      if (words[w] === undefined) { words[w] = 0; order.push(w); } words[w] += pt.target;
    });
    var ws = order.filter(function (w) { return words[w] > 0; }).map(function (w) { return words[w] + ' ' + w; });
    if (!ws.length) return orderLabel(o.kind, n, o.mix);
    return O.name + ': ' + (ws.length > 1 ? ws.slice(0, -1).join(', ') + ' and ' + ws[ws.length - 1] : ws[0]) + (n > 1 ? ' (' + n + ' tranches)' : '');
  }
  function orderRate(n) { var R = D.orderRules; return Math.min(R.rateMax, 1 + R.rateStep * (n - 1)); }

  // ---------- new routes (Connects US and Corridor ID projects) ----------
  function NR() { return D.newRouteRules; }
  function projectDef(id) { return (D.newRoutes || []).filter(function (x) { return x.id === id; })[0]; }
  function projectState(s, pj) {
    var st = { gates: { plan: false, host: false, fund: false }, buildEnd: null, open: false, pending: {}, retry: {}, planUntil: null, share: 0, paid: 0 };
    pj.done.forEach(function (g) { st.gates[g] = true; });
    if (pj.opens !== undefined) st.buildEnd = pj.opens;
    // routes Corridor ID passed over wait for a second round
    if (pj.round2 && !(s.corridor && s.corridor.round2 && s.corridor.round2.open)) st.dormant = true;
    // the long-distance study routes wait for Congress to fund the network
    if (pj.ldNet && !(s.corridor && s.corridor.ldNet && s.corridor.ldNet.open)) st.dormant = true;
    // projects an event unlocks wait for its flag
    if (pj.unlockFlag && !(s.flags && s.flags[pj.unlockFlag])) st.dormant = true;
    // a save from before new routes (or before this project) has no route object to open
    if (pj.kind === 'new' && !routeOf(s, pj.id)) st.na = true;
    if (pj.kind !== 'new' && !routeOf(s, pj.target)) st.na = true;
    return st;
  }
  function initProjects(s) {
    s.projects = {};
    s.corridor = { paused: !!(NR() && NR().paused), round2: { open: false, pending: null, retry: 0 }, ldNet: { open: false, pending: null, retry: 0 } };
    (D.newRoutes || []).forEach(function (pj) { s.projects[pj.id] = projectState(s, pj); });
  }
  function ensureProjects(s) {
    if (!s.projects) { initProjects(s); return; }
    s.corridor.round2 = s.corridor.round2 || { open: false, pending: null, retry: 0 };
    s.corridor.ldNet = s.corridor.ldNet || { open: false, pending: null, retry: 0 };
    // a save from before the second-round routes were added has no route objects for them: rebuild the
    // game's starting state from the same seed (route calibration depends only on today's network) and take them
    var miss = (D.newRoutes || []).filter(function (pj) { return (pj.round2 || pj.ldNet || pj.unlockFlag) && pj.kind === 'new' && !routeOf(s, pj.id); });
    if (miss.length && s.routes && s.levers) {
      var fresh = newGame(s.seed, { difficulty: s.difficulty });
      miss.forEach(function (pj) { var r = routeOf(fresh, pj.id); if (r) s.routes.push(clone(r)); });
    }
    capRepair(s);
    (D.newRoutes || []).forEach(function (pj) {
      var st = s.projects[pj.id];
      if (!st) s.projects[pj.id] = projectState(s, pj);
      else if ((pj.round2 || pj.ldNet || pj.unlockFlag) && st.na && routeOf(s, pj.kind === 'new' ? pj.id : pj.target)) delete st.na;
    });
  }
  // ---- unlock rounds: a second Corridor ID round (Connects US routes FRA passed over), and Congress funding the
  // FRA long-distance study network. Each wakes the projects flagged with its key.
  var ROUND_TEXT = {
    round2: { asking: 'Amtrak is pressing FRA and Congress for a second Corridor ID round for the Connects US routes passed over in 2023.',
      wait: 'Waiting for Congress and FRA', isOpen: 'The second round is open.',
      ok: function (n, wasPaused) { return 'Congress directed FRA to open a second Corridor ID round' + (wasPaused ? ', and the program is running again' : '') + '. ' + n + ' Connects US routes passed over in 2023 can now be planned, negotiated and funded on the New routes tab.'; },
      no: 'Congress and FRA declined to open a second Corridor ID round for now.' },
    ldNet: { asking: 'Amtrak is asking Congress to fund the network of new daily long-distance trains in FRA\'s 2025 study.',
      wait: 'Waiting for Congress', isOpen: 'Congress has funded the network.',
      ok: function (n) { return 'Congress funded FRA\'s long-distance study network. ' + n + ' new long-distance routes can now be negotiated with their hosts and funded on the New routes tab. They will need cars from the Equipment tab.'; },
      no: 'Congress declined to fund the long-distance study network this year.' }
  };
  function roundChance(s, key) {
    var X = NR()[key], m = s.meters;
    return clamp(X.base + X.usdot * (m.usdot - 50) + X.approps * (m.approps - 50) + X.authorizers * (m.authorizers - 50) - (s.corridor.paused ? X.pausedPenalty : 0), X.min, X.max);
  }
  function roundBlocked(s, key) {
    ensureProjects(s);
    var r2 = s.corridor[key], T = ROUND_TEXT[key];
    if (r2.open) return T.isOpen;
    if (r2.pending) return T.wait + ' (' + turnInfo(r2.pending.resolveTurn).label + ').';
    if (r2.retry > s.turn) return 'Turned down; you can try again in ' + turnInfo(r2.retry).label + '.';
    return '';
  }
  function roundApply(s, key, R) {
    if (roundBlocked(s, key)) return;
    var X = NR()[key];
    s.corridor[key].pending = { resolveTurn: s.turn + X.lagQ, chance: roundChance(s, key) };
    R.notes.push(ROUND_TEXT[key].asking + ' An answer is due ' + turnInfo(s.corridor[key].pending.resolveTurn).label + '.');
  }
  function roundStep(s, key, R, now) {
    var r2 = s.corridor[key], X = NR()[key], pd = r2.pending;
    if (!pd || now < pd.resolveTurn) return;
    r2.pending = null;
    if (rand(s) < pd.chance) {
      r2.open = true; r2.openedTurn = now;
      bumpMeters(s, X.okMeters);
      var n = 0;
      (D.newRoutes || []).forEach(function (pj) { var st = s.projects[pj.id]; if (pj[key] && st && st.dormant) { delete st.dormant; n++; } });
      var wasPaused = s.corridor.paused;
      if (key === 'round2') s.corridor.paused = false;
      R.notes.push(ROUND_TEXT[key].ok(n, wasPaused));
    } else {
      r2.retry = now + X.retryQ;
      bumpMeters(s, X.failMeters);
      R.notes.push(ROUND_TEXT[key].no + ' You can try again in ' + turnInfo(r2.retry).label + '.');
    }
  }
  function round2Chance(s) { return roundChance(s, 'round2'); }
  function round2Blocked(s) { return roundBlocked(s, 'round2'); }
  function round2Apply(s, it, R) { roundApply(s, 'round2', R); }
  // ridership builds after opening; an extension's added riders build the same way
  // riders drawn by new or larger trains that entered service around the start (D.newEquipLift)
  function equipLift(s, r) { var x = D.newEquipLift && D.newEquipLift[r.id]; return x ? 1 + x.gain * clamp((s.turn + 1) / x.rampQ, 0, 1) : 1; }
  function rampMult(s, r) {
    if (r.openedTurn === undefined) return 1;
    var X = NR(), f = clamp((s.turn - r.openedTurn + 1) / X.rampQ, 0, 1), k = X.ramp0 + (1 - X.ramp0) * f;
    if (r.newRoute) return k;
    if (r.extGain) return 1 + r.extGain * k;
    return 1;
  }
  function projectRoute(s, pj) { return routeOf(s, pj.kind === 'new' ? pj.id : pj.target); }
  function projectMiles(s, pj) { return pj.kind === 'extend' ? pj.addMiles : projectRoute(s, pj).miles; }
  // the owner a host agreement is negotiated with: the biggest freight railroad on the line, if it owns
  // a fifth or more, otherwise the biggest owner of any kind
  function projectHost(s, pj) {
    var r = projectRoute(s, pj), hosts = pj.kind === 'new' ? pj.route.hosts : r.hosts, C = D.capacity, X = NR().host;
    var ks = Object.keys(hosts).filter(function (h) { return h !== 'AMTK'; }).sort(function (a, b) { return hosts[b] - hosts[a]; });
    var fr = ks.filter(function (h) { return h !== 'COMM' && h !== 'SHORT' && hosts[h] >= C.freightTrigger; });
    var h = fr[0] || ks[0] || 'COMM', o = C.owner[h] && h !== 'AMTK' ? C.owner[h] : X.other;
    var meter = o.meter || (s.meters[h] !== undefined ? h : X.other.meter);
    var name = pj.hostName || (h === 'COMM' ? 'the commuter or state owner' : h === 'SHORT' ? 'the short-line owner' : h);
    return { code: h, name: name, chance: o.chance, lag: o.lagQ || X.other.lagQ, meter: meter };
  }
  function hostOfferCost(s, pj) { return Math.round(D.capacity.freightCostPerMile * NR().host.offerShare * projectMiles(s, pj)); }
  function hostChance(s, pj, offer) {
    var X = NR().host, h = projectHost(s, pj);
    return clamp(h.chance + X.meterSlope * (s.meters[h.meter] - 50) + (offer ? X.offerBonus : 0), X.min, X.max);
  }
  function fundChance(s, pj, share) {
    var F = NR().fund, m = s.meters, paused = s.corridor && s.corridor.paused;
    return clamp(F.base + F.usdot * (m.usdot - 50) + F.approps * (m.approps - 50) + F.states * (m.states - 50) - (paused ? NR().pausedFundPenalty : 0) + F.shareK * (share || 0) + (pj && pj.ldNet ? F.ldNetBonus || 0 : 0), F.min, F.max);
  }
  function planCost(pj) { return pj.planCost || 4; }
  // what the player may start on a project now ('' if allowed, otherwise the reason)
  function projectBlocked(s, pj, kind) {
    ensureProjects(s);
    var st = s.projects[pj.id];
    if (!st || st.na) return 'Start a new game to use this project.';
    if (st.open) return 'Open.';
    if (st.dormant) return pj.dormantWhy || (pj.ldNet ? 'Needs Congress to fund the long-distance study network first.' : 'Needs a second Corridor ID round first.');
    if (pj.requires && !(s.projects[pj.requires] && s.projects[pj.requires].open)) return 'Waits for ' + projectDef(pj.requires).name + ' to open.';
    if (st.gates[kind]) return 'Done.';
    if (kind === 'plan') return st.planUntil !== null ? 'Plan under way, done ' + turnInfo(st.planUntil).label + '.' : '';
    if (!st.gates.plan) return 'Needs a finished service plan first.';
    if (st.pending[kind]) return 'Waiting for an answer (' + turnInfo(st.pending[kind].resolveTurn).label + ').';
    if (st.retry[kind] > s.turn) return 'Turned down; you can try again in ' + turnInfo(st.retry[kind]).label + '.';
    return '';
  }
  // initiative: it = { type: 'nrPlan' | 'nrHost' | 'nrFund', project, offer, share }
  function projectApply(s, it, R) {
    ensureProjects(s);
    var pj = projectDef(it.project), kind = { nrPlan: 'plan', nrHost: 'host', nrFund: 'fund' }[it.type];
    if (!pj || !kind || projectBlocked(s, pj, kind)) return;
    var st = s.projects[pj.id], X = NR();
    if (kind === 'plan') {
      chargeCapital(s, planCost(pj));
      st.planUntil = s.turn + X.plan.q;
      R.notes.push(pj.name + ': Amtrak is paying for the service development plan ($' + planCost(pj) + 'M); it will be finished in ' + turnInfo(st.planUntil).label + '.');
    } else if (kind === 'host') {
      var h = projectHost(s, pj), offer = it.offer ? 1 : 0;
      st.pending.host = { resolveTurn: s.turn + h.lag, chance: hostChance(s, pj, offer), offer: offer, cost: offer ? hostOfferCost(s, pj) : 0 };
      s.eventOpCost = (s.eventOpCost || 0) + D.capacity.studyCost;
      R.notes.push(pj.name + ': opened talks with ' + h.name + (offer ? ', offering $' + st.pending.host.cost + 'M toward track work' : '') + '. An answer is due ' + turnInfo(st.pending.host.resolveTurn).label + '.');
    } else {
      var share = X.fund.shares.indexOf(+it.share) >= 0 ? +it.share : 0;
      st.pending.fund = { resolveTurn: s.turn + X.fund.lagQ, chance: fundChance(s, pj, share), share: share };
      R.notes.push(pj.name + ': applied for $' + pj.capital + 'M in construction funding' + (share ? ', with Amtrak paying ' + Math.round(share * 100) + '%' : '') + '. A decision is due ' + turnInfo(st.pending.fund.resolveTurn).label + '.');
    }
  }
  function bumpMeters(s, ms) { Object.keys(ms).forEach(function (k) { if (s.meters[k] !== undefined) s.meters[k] = clamp(s.meters[k] + ms[k], 0, 100); }); }
  function projectStep(s, R, fq) {
    ensureProjects(s);
    var X = NR(), saved = s.rng, now = s.turn + 1;
    if (!s.forecastMode) s.rng = hashSeed(s.seed + '|newroutes|' + s.turn);
    if (s.corridor.paused && rand(s) < (fq === 1 ? X.resumeChanceFyStart : X.resumeChanceQ)) {
      s.corridor.paused = false;
      R.notes.push('FRA has restarted the Corridor ID program: service plans move faster and federal grants are easier to win.');
    }
    roundStep(s, 'round2', R, now);
    roundStep(s, 'ldNet', R, now);
    // event-unlocked projects wake when their flag is set (a game where the flag was set before this project existed included)
    (D.newRoutes || []).forEach(function (pj) { var st = s.projects[pj.id]; if (pj.unlockFlag && st && st.dormant && s.flags[pj.unlockFlag]) { delete st.dormant; R.notes.push(pj.name + ': ' + pj.status); } });
    (D.newRoutes || []).forEach(function (pj) {
      var st = s.projects[pj.id];
      if (!st || st.na || st.open || st.dormant) return;
      if (pj.requires && !(s.projects[pj.requires] && s.projects[pj.requires].open)) return;
      var pace = pj.pace || {};
      // talks and applications that conclude this quarter
      ['host', 'fund'].forEach(function (k) {
        var pd = st.pending[k];
        if (!pd || now < pd.resolveTurn) return;
        delete st.pending[k];
        var ok = rand(s) < pd.chance;
        if (k === 'host') {
          var h = projectHost(s, pj);
          if (ok) {
            st.gates.host = true; bumpMeters(s, (function () { var o = {}; o[h.meter] = X.host.okMeter; return o; })());
            if (pd.cost) chargeCapital(s, pd.cost);
            R.notes.push(pj.name + ': ' + h.name + ' signed a track-access agreement' + (pd.cost ? ' ($' + pd.cost + 'M from Amtrak for track work)' : '') + '.');
          } else {
            st.retry.host = now + X.host.retryQ; bumpMeters(s, (function () { var o = {}; o[h.meter] = X.host.failMeter; return o; })());
            R.notes.push(pj.name + ': ' + h.name + ' turned down a track-access agreement for now.');
          }
        } else if (ok) {
          st.gates.fund = true; st.share = pd.share;
          R.notes.push(pj.name + ': construction funding won' + (pd.share ? '; Amtrak pays ' + Math.round(pd.share * 100) + '% as it is built' : '') + '.');
        } else {
          st.retry.fund = now + X.fund.retryQ;
          R.notes.push(pj.name + ': the funding application was turned down.');
        }
      });
      if (st.planUntil !== null && now >= st.planUntil) { st.gates.plan = true; st.planUntil = null; R.notes.push(pj.name + ': the service development plan is finished.'); }
      // the sponsor's own progress
      if (!st.gates.plan && st.planUntil === null && pace.plan && rand(s) < pace.plan * (s.corridor.paused ? X.pausedPlanPace : 1)) {
        st.gates.plan = true; R.notes.push(pj.name + ': the sponsor finished its service development plan.');
      }
      if (st.gates.plan && !st.gates.host && !st.pending.host && pace.host && rand(s) < pace.host) {
        st.gates.host = true; R.notes.push(pj.name + ': the sponsor reached a track-access agreement with ' + projectHost(s, pj).name + '.');
      }
      if (st.gates.plan && !st.gates.fund && !st.pending.fund && pace.fund && rand(s) < pace.fund * (s.corridor.paused ? 0.7 : 1)) {
        st.gates.fund = true; R.notes.push(pj.name + ': the sponsor found the construction money.');
      }
      // construction
      if (st.buildEnd === null && st.gates.plan && st.gates.host && st.gates.fund) {
        st.buildEnd = now + pj.build;
        R.notes.push(pj.name + ': construction starts; opening due ' + turnInfo(st.buildEnd).label + '.');
        return;
      }
      if (st.buildEnd === null) return;
      if (now < st.buildEnd) {
        if (st.share && pj.build) { var c = st.share * pj.capital / pj.build; chargeCapital(s, c); st.paid += c; }
        if (rand(s) < X.slipChanceQ) { st.buildEnd += 1; R.notes.push(pj.name + ': construction slipped a quarter; opening now due ' + turnInfo(st.buildEnd).label + '.'); }
        return;
      }
      projectOpen(s, pj, st, R, now);
    });
    s.rng = saved;
  }
  // sponsor-bought equipment: enough units that the pools are as well covered as before
  function addSponsorCars(s, pj, r, miles) {
    if (pj.equip !== 'sponsor') return;
    r.pools.forEach(function (id) {
      var pl = s.pools[id];
      if (!pl || pl.group || !pl.demand0) return;
      var u = Math.ceil(pl.supply0 * (r.rt * (miles === r.miles ? cycleDays(r) : 2 * miles / P().fleet.cycle.mph[r.line] / 24) * carsFrom(r, id)) / pl.demand0 / 0.92);
      if (u <= 0) return;
      pl.parts.push({ id: 'nr-' + pj.id, name: (id === 'dieselLoco' ? 'Locomotives' : 'Cars') + ' bought for ' + pj.name, units: u, age: 0, avail: 0.92, avail0: 0.92 });
    });
  }
  // cars a sponsor buys for n added round trips on a route (Virginia's trains after Long Bridge)
  function addTripCars(s, r, n, label) {
    r.pools.forEach(function (id) {
      var pl = s.pools[id];
      if (!pl || pl.group || !pl.demand0) return;
      var u = Math.ceil(pl.supply0 * n * cycleDays(r) * carsFrom(r, id) / pl.demand0 / 0.92);
      if (u > 0) pl.parts.push({ id: 'trips-' + r.id, name: (id === 'dieselLoco' ? 'Locomotives' : 'Cars') + ' bought for ' + label, units: u, age: 0, avail: 0.92, avail0: 0.92 });
    });
  }
  function projectOpen(s, pj, st, R, now) {
    var X = NR(), r = projectRoute(s, pj);
    st.open = true; st.openedTurn = now;
    if (pj.kind === 'new') {
      r.active = true; r.openedTurn = now;
      if (!isFinite(s.slotCap[capKey(r)])) s.slotCap[capKey(r)] = slotCeiling(r);
      s.levers.routes[r.id] = routeLever(r);
      addSponsorCars(s, pj, r, r.miles);
      R.notes.push('New route: the ' + r.name + ' opens with ' + fmtRt(r.rt) + ' round trip' + (r.rt === 1 ? '' : 's') + ' a day. Riders will build over about a year and a half.');
    } else if (pj.kind === 'extend') {
      r.miles += pj.addMiles; r.extGain = pj.riderGain; r.openedTurn = now;
      addSponsorCars(s, pj, r, pj.addMiles);
      R.notes.push(pj.name + ' opens: the ' + r.name + ' now runs ' + pj.addMiles + ' miles farther.');
    } else {
      r.rtNormal = pj.rt;
      var ck = capKey(r); s.slotCap[ck] = Math.max(s.slotCap[ck] || 0, pj.rt);
      if (!r.suspended && !s.ldCuts[r.id]) s.levers.routes[r.id].rt = pj.rt;
      R.notes.push('The ' + r.name + ' runs daily from ' + turnInfo(now).label + '.' + (pj.equip === 'none' ? ' Its extra cars come from Amtrak\'s own pools: check the Fleet tab.' : ''));
    }
    bumpMeters(s, r.line === 'LD' ? X.openMetersLD : X.openMeters);
  }

  RW.engine = {
    newGame: newGame, resolveTurn: resolveTurn, validateLevers: validateLevers, defaultLevers: defaultLevers,
    cabShare: cabShare, cabConvBlocked: cabConvBlocked, cabConvApply: cabConvApply, cabEnsure: cabEnsure, carsFrom: carsFrom,
    upgFx: upgFx, upgCost: upgCost, upgStateShare: upgStateShare, upgOwners: upgOwners, upgChance: upgChance, upgLag: upgLag, upgBlocked: upgBlocked, upgApply: upgApply, upgDone: upgDone, upgElectric: upgElectric,
    turnInfo: turnInfo, reportCard: reportCard, rand: rand, randn: randn, clamp: clamp, clone: clone, sum: sum,
    CRISES: CRISES, capacityDeal: capacityDeal, chargeCapital: chargeCapital, programValue: programValue, programDef: programDef,
    programBlocked: programBlocked, routeLever: routeLever, fmtRt: fmtRt, forecast: forecast,
    execDef: execDef, execOn: execOn, laborChance: laborChance,
    difficultyOf: difficultyOf, retire: retire, continueEndless: continueEndless, poolCheck: poolCheck, capKey: capKey, cycleDays: cycleDays, addTripCars: addTripCars, capName: capName, capDealRoute: capDealRoute, capUsed: capUsed, slotGroupOf: slotGroupOf, ensureSlotGroups: ensureSlotGroups,
    keptOldCost: keptOldCost, debtOutstanding: debtOutstanding, bondRate: bondRate, rrifChance: rrifChance, debtRoom: debtRoom, firstPayment: firstPayment, addDebt: addDebt, realEstateIncome: realEstateIncome, reprogramChance: reprogramChance, equipLeaseCost: equipLeaseCost, domeOn: domeOn, domesLeft: domesLeft, phasedOut: phasedOut, renewQ: renewQ, excursionDef: excursionDef, hsrSeg: hsrSeg, hsrChance: hsrChance, charterLevel: charterLevel, specialsMoney: specialsMoney, orderOpen: orderOpen, orderLeftQ: orderLeftQ, orderBlocked: orderBlocked, lineForKind: lineForKind, orderLabel: orderLabel, orderLines: orderLines, necLimit: necLimit, necRoom: necRoom, necProjectDef: necProjectDef, necProjectBlocked: necProjectBlocked, upgShared: upgShared, orderOpenOf: orderOpenOf, orderHeldLabel: orderHeldLabel, orderMix: orderMix, orderTotal: orderTotal, orderRate: orderRate,
    hireCap: hireCap, necSeg: necSeg, necUse: necUse, necLevers: necLevers, necEnsure: necEnsure, setAlloc: setAlloc, branchTrains: branchTrains, necAvg: necAvg, necMarketK: necMarketK, branchDef: branchDef, branchAlloc: branchAlloc, spanMiles: spanMiles, patMiles: patMiles, projectDef: projectDef, projectBlocked: projectBlocked, projectApply: projectApply, projectHost: projectHost, hostChance: hostChance, fundChance: fundChance,
    hostOfferCost: hostOfferCost, planCost: planCost, ensureProjects: ensureProjects, rampMult: rampMult, equipLift: equipLift, round2Chance: round2Chance, round2Blocked: round2Blocked, round2Apply: round2Apply, roundChance: roundChance, roundBlocked: roundBlocked, roundApply: roundApply
  };
})(RW);

if (typeof module !== 'undefined') module.exports = RW;
