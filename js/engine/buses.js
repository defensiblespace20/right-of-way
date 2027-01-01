// Right of Way: connecting buses. Each bus route feeds a train route; a state pays the net cost of its routes
// (Section 209 pass-through) and Amtrak pays for its own long-distance connections. Today's train ridership
// already includes today's bus riders, so buses change train riders only when the bus network changes.
// Money: state routes pass their net cost to the state; Amtrak's own connections, and any state overrun Amtrak
// covers, change the ancillary line (where Amtrak books Thruway) against the January 2027 network.
(function (RW) {
  var E = function () { return RW.engine; };
  var B = function () { return RW.data.buses; };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function defOf(id) { var D = B(); return D.routes.filter(function (d) { return d.id === id; })[0] || D.candidates.filter(function (d) { return d.id === id; })[0]; }
  function vmtOf(d) { return d.vmt || d.miles * 2 * d.rt * 365; }
  function contractedRate() { var R = B().rates; return R.contracted * (1 + R.mgmtFee); }
  function trainRoute(s, id) { return s.routes.filter(function (r) { return r.id === id; })[0]; }
  // 'Route 7: Martinez–Arcata' reads as 'Route 7 (Martinez–Arcata)' inside a sentence
  function lab(b) { return b.name.replace(/^(Route [0-9A-Z]+): (.*)$/, '$1 ($2)'); }
  function stateName(k) { return k === 'amtrak' ? 'Amtrak' : (B().states[k] || { name: k }).name; }

  // a bus route as the game keeps it
  function makeRoute(d, isNew) {
    var vmt = vmtOf(d), cost = d.cost !== undefined ? d.cost : null;
    if (cost === null) cost = d.contract === 'contracted' ? vmt * contractedRate() / 1e6 : d.contract === 'interline' ? vmt * B().rates.interline / 1e6 : d.contract === 'transit' ? vmt * contractedRate() * B().rates.transitShare / 1e6 : 0;
    // tk: connecting train fares per $1 of bus fare on this route
    var share = d.busShare || 1 / (1 + B().trainFareK), tk = (1 - share) / share;
    var fare0 = d.rev !== undefined ? d.rev * 1e6 * share / d.riders : d.farebox !== undefined ? d.farebox * cost * 1e6 / d.riders : 20;
    return { id: d.id, name: d.name, feeds: d.feeds, at: d.at, funder: d.funder, contract: d.contract, contract0: d.contract,
      rt0: d.rt, rt: d.rt, vmt0: vmt, riders0: d.riders, cpm0: vmt > 0 ? cost * 1e6 / vmt : 0, cost0: cost, fare0: Math.round(fare0 * 100) / 100, tk: Math.round(tk * 1000) / 1000,
      loss: d.loss, transit: !!d.transit, rural: !!d.rural, busOnly: d.funder === 'CA' && d.contract !== 'ticketing' && ['gr1', 'gr3', 'gr6', 'gr99', 'cc99'].indexOf(d.id) < 0,
      status: isNew ? 'procure' : 'open', isNew: !!isNew, opened: null, k: 1, guarantee: false, suspendUntil: null, busOnly0: false };
  }
  // cost per bus-mile under the route's current contract
  function cpm(b) {
    var R = B().rates;
    if (b.contract === 'ticketing') return 0;
    if (b.contract === b.contract0) return b.cpm0;
    if (b.contract === 'interline') return b.guarantee ? R.interlineGuarantee : R.interline;
    var c = b.contract0 === 'contracted' ? b.cpm0 : contractedRate();
    return b.contract === 'transit' ? c * R.transitShare : c;
  }
  // what it costs to run the bus, whoever pays: an interline carrier meets most of it from the fares it keeps
  function runCost(b, busMiles, cost, ci) { return b.contract === 'interline' ? Math.max(cost, busMiles * B().carrierCpm * ci / 1e6) : cost; }
  function funderKeepsFares(b) { return b.contract === 'contracted' || b.contract === 'transit'; }

  // games started before the fare split by route: take the corrected fares and frequencies, and move each state's
  // budget by the change in its net cost, so that the correction leaves no state over budget
  function fixFares(s) {
    var bs = s.bus; bs.v = 2;
    bs.order.forEach(function (id) { if (bs.routes[id].tk === undefined) bs.routes[id].tk = B().trainFareK; });
    var was = calc(s, null, true);
    bs.order.forEach(function (id) {
      var b = bs.routes[id], d = defOf(id); if (!d) return;
      var x = makeRoute(d, b.isNew), old = b.rt0;
      b.fare0 = x.fare0; b.tk = x.tk;
      if (x.rt0 !== old && !b.isNew) {
        b.rt0 = x.rt0; b.vmt0 = x.vmt0; b.cpm0 = x.cpm0;
        if (b.rt === old) { b.rt = x.rt0; bs.floor[id] = x.rt0; bs.rtFix = bs.rtFix || {}; bs.rtFix[id] = [old, x.rt0]; }
      }
    });
    var now = calc(s, null, true);
    Object.keys(bs.budgets).forEach(function (k) {
      if (now.states[k] && was.states[k]) bs.budgets[k] = Math.round(Math.max(0.05, bs.budgets[k] + 4 * (now.states[k].net - was.states[k].net) * (1 + B().budgetHeadroom) * bs.ci0 / s.costIndex) * 100) / 100;
    });
  }

  function ensure(s, lv) {
    if (!s.routes) return;
    if (!s.bus) {
      var b = { v: 2, ci0: s.costIndex, fi0: s.fareIndex, di0: s.demandIndex, costK: 1, routes: {}, order: [], budgets: {}, floor: {}, retry: {}, pending: [], last: null };
      B().routes.forEach(function (d) { var x = makeRoute(d, false); x.busOnly0 = x.busOnly; b.routes[d.id] = x; b.order.push(d.id); b.floor[d.id] = d.rt; });
      s.bus = b;
      var c0 = calc(s, null, true);
      Object.keys(c0.states).forEach(function (k) { if (k !== 'amtrak') b.budgets[k] = Math.round(4 * Math.max(0.05, c0.states[k].net) * (1 + B().budgetHeadroom) * 100) / 100; });
      b.amtrakNet0 = c0.amtrakNet;
    }
    if (s.bus.v === 1) fixFares(s);
    // on a ticketing deal the bus company sets the schedule, so the round trips stay as they are
    s.bus.order.forEach(function (id) { var b = s.bus.routes[id]; if (b.contract === 'ticketing' && b.status !== 'ended') { b.rt = b.rt0; s.bus.floor[id] = b.rt0; } });
    if (lv) {
      // levers saved before a frequency correction (fixFares) still hold the old number
      if (lv.bus && lv.busV !== 2 && s.bus.rtFix) Object.keys(s.bus.rtFix).forEach(function (id) { if (lv.bus[id] === s.bus.rtFix[id][0]) lv.bus[id] = s.bus.rtFix[id][1]; });
      lv.busV = 2;
      lv.bus = lv.bus || {};
      s.bus.order.forEach(function (id) { if (lv.bus[id] === undefined || s.bus.routes[id].contract === 'ticketing') lv.bus[id] = s.bus.routes[id].rt; });
    }
  }

  // health of the train route a bus feeds, from last quarter: buses carry fewer riders when the trains do
  function health(s, b) {
    var r = trainRoute(s, b.feeds);
    if (!r || !r.active || r.suspended) return 0;
    if (!r.q || !r.B0 || s.turn < 1) return 1;
    var fq = E().turnInfo(s.turn - 1).fq, Sr = r.season ? r.season[fq - 1] : RW.data.params.seasonRiders[fq - 1];
    return Math.pow(clamp(r.q.riders / Math.max(1, r.B0 * Sr), 0.5, 1.5), B().healthElast);
  }
  function rampK(s, b) {
    if ((!b.isNew && !b.back) || b.opened === null) return 1;
    var X = B(), q = s.turn - b.opened;
    return q >= X.rampQ ? 1 : X.ramp0 + (1 - X.ramp0) * q / X.rampQ;
  }

  // the bus network for a quarter at levers lv (null: as it stands); pure, no random draws
  function calc(s, lv, atStart) {
    var X = B(), bs = s.bus, out = { routes: {}, states: {}, lift: {}, amtrakNet: 0, riders: 0, cost: 0, fares: 0, trainDelta: 0 };
    var ci = s.costIndex / bs.ci0 * bs.costK, fi = s.fareIndex / bs.fi0, di = s.demandIndex / bs.di0;
    bs.order.forEach(function (id) {
      var b = bs.routes[id];
      var rt = lv && lv.bus && lv.bus[id] !== undefined ? clamp(Math.round(+lv.bus[id] || 0), 0, X.maxRt(b.rt0)) : b.rt;
      var running = b.status === 'open' && rt > 0 && !(b.suspendUntil !== null && b.suspendUntil > s.turn);
      var h = atStart ? 1 : health(s, b);
      // bus-only tickets add riders who do not ride a train; routes that already sold them in January 2027 have them in their riders
      var bOnly = b.busOnly && !b.busOnly0 ? 1 + X.busOnlyLift : 1;
      var riders = running ? b.riders0 / 4 * Math.pow(rt / b.rt0, X.freqElast) * h * di * bOnly * rampK(s, b) * b.k : 0;
      var base = b.isNew ? 0 : b.riders0 / 4 * h * di;
      var trainRiding = riders / bOnly;
      var busMiles = running ? b.vmt0 / 4 * rt / b.rt0 : 0;
      var cost = busMiles * cpm(b) * ci / 1e6;
      var fares = riders * b.fare0 * fi / 1e6, trainFares = trainRiding * b.fare0 * b.tk * fi / 1e6;
      var net = cost - (funderKeepsFares(b) ? fares : 0);
      var full = runCost(b, busMiles, cost, ci);
      var dTrain = b.status === 'procure' && b.isNew ? 0 : (trainRiding - base) * b.loss;
      out.routes[id] = { rt: rt, running: running, riders: riders, cost: cost, fares: fares, trainFares: trainFares, net: net, runCost: full, cover: cost > 0 ? (fares + trainFares) / full : null, dTrain: dTrain, busMiles: busMiles };
      var st = out.states[b.funder] = out.states[b.funder] || { cost: 0, fares: 0, net: 0, riders: 0, routes: 0, covering: 0 };
      st.cost += cost; st.fares += fares; st.net += net; st.riders += riders; if (running) { st.routes++; if (cost <= 0 || (fares + trainFares) >= full) st.covering++; }
      out.riders += riders; out.cost += cost; out.fares += fares; out.trainDelta += dTrain;
      var r = trainRoute(s, b.feeds);
      if (r && r.B0 && dTrain) out.lift[r.id] = (out.lift[r.id] || 0) + dTrain / (r.B0 / 4);
    });
    // a state pays its routes' net cost up to its budget; Amtrak covers an overrun
    Object.keys(out.states).forEach(function (k) {
      var st = out.states[k];
      if (k === 'amtrak') { out.amtrakNet -= st.net; st.amtrakPays = st.net; st.statePays = 0; return; }
      var budQ = bs.budgets[k] !== undefined ? bs.budgets[k] / 4 * s.costIndex / bs.ci0 : Infinity;
      st.budgetQ = budQ; st.over = Math.max(0, st.net - budQ); st.statePays = st.net - st.over; st.amtrakPays = st.over;
      out.amtrakNet -= st.over;
    });
    return out;
  }

  // the quarter: open routes a carrier has been found for, then the network at this quarter's levers
  function quarter(s, lv, R) {
    ensure(s, lv);
    var bs = s.bus;
    // the buses that stand in for trains during Long Bridge construction end when it opens; Virginia keeps the money
    if (s.turn > RW.data.virginia2030.openTurn) bs.order.filter(function (id) { return (defOf(id) || {}).until === 'longBridge'; }).forEach(function (id) {
      var b = bs.routes[id], net = Math.max(0, (calc(s, null).routes[id] || {}).net || 0) * 4 * bs.ci0 / s.costIndex;
      if (b.status !== 'ended') R.notes.push('Long Bridge is open, so the temporary ' + lab(b) + ' bus has ended.');
      bs.budgets[b.funder] = Math.max(0.05, Math.round((bs.budgets[b.funder] - net * (1 + B().budgetHeadroom)) * 100) / 100);
      bs.order.splice(bs.order.indexOf(id), 1); delete bs.routes[id]; delete bs.floor[id]; delete lv.bus[id];
    });
    bs.order.forEach(function (id) { var b = bs.routes[id]; if (lv.bus[id] !== undefined) b.rt = clamp(Math.round(+lv.bus[id] || 0), 0, B().maxRt(b.rt0)); });
    bs.pending = bs.pending.filter(function (p) {
      if (s.turn < p.turn) return true;
      var b = bs.routes[p.id]; if (!b) return false;
      if (b.rural && E().rand(s) < B().talks.newRoute.noBid) {
        R.notes.push('No carrier bid to run the ' + (b.back ? 'restored ' : 'new ') + lab(b) + ' bus. The route waits; you can try again on the Connecting buses tab, or let it go.');
        b.status = 'nobid'; return false;
      }
      b.status = 'open'; b.opened = s.turn;
      if (b.back) { R.notes.push('The ' + lab(b) + ' bus is running again. Riders come back over the first year.'); return false; }
      var sp = B().talks.newRoute.forecastSpread; b.k = 1 - sp + 2 * sp * E().rand(s);
      R.notes.push('The new ' + lab(b) + ' bus starts running this quarter. Riders build up over the first year.');
      return false;
    });
    var c = calc(s, lv);
    Object.keys(c.states).forEach(function (k) {
      var st = c.states[k];
      if (st.over > 0.005) R.notes.push(stateName(k) + '\'s bus routes cost ' + money(st.net) + ' this quarter, more than its ' + money(st.budgetQ) + ' budget. Amtrak paid the ' + money(st.over) + ' difference. Ask for a bigger budget or trim service on the Connecting buses tab.');
    });
    var amtrakDelta = c.amtrakNet - bs.amtrakNet0 * s.costIndex / bs.ci0;
    bs.last = { turn: s.turn, calc: c, amtrakDelta: amtrakDelta };
    return { lift: c.lift, amtrakDelta: amtrakDelta, calc: c };
  }
  function money(v) { return '$' + (Math.abs(v) < 1 ? Math.round(v * 1000) + 'K' : v.toFixed(1) + 'M'); }

  // lever checks: Section 209 for buses. Adding service on a state route is fine while the state's net cost stays
  // within its budget; any cut below what the state has agreed to needs its agreement.
  function validate(s, lv) {
    ensure(s, lv);
    var errs = [], bs = s.bus, c = calc(s, lv), c0 = calc(s, null), asked = {};
    // a cut the player is asking the state for this quarter can be entered now; if the state says no, it is undone
    (lv.initiatives || []).forEach(function (it) { if (it.type === 'bus_cut') asked[it.route] = Math.min(asked[it.route] === undefined ? 99 : asked[it.route], +it.to); });
    bs.order.forEach(function (id) {
      var b = bs.routes[id], v = +lv.bus[id];
      if (b.status === 'ended') return;
      if (asked[id] !== undefined && v >= asked[id]) return;
      if (!(v >= 0) || v > B().maxRt(b.rt0) || Math.round(v) !== v) errs.push(b.name + ': set 0 to ' + B().maxRt(b.rt0) + ' round trips a day.');
      if (b.funder !== 'amtrak' && v < (bs.floor[id] !== undefined ? bs.floor[id] : b.rt0) && v < b.rt) errs.push(b.name + ': ' + stateName(b.funder) + ' pays for this bus, so cuts need its agreement. Ask it on the Connecting buses tab.');
    });
    Object.keys(c.states).forEach(function (k) {
      if (k === 'amtrak') return;
      var st = c.states[k], st0 = c0.states[k] || { net: 0 };
      if (st.net > st.budgetQ + 1e-6 && st.net > st0.net + 1e-6) errs.push(stateName(k) + '\'s bus routes would cost ' + money(st.net) + ' a quarter, above its ' + money(st.budgetQ) + ' budget. Ask for a bigger budget on the Connecting buses tab, or add fewer trips.');
    });
    return errs;
  }

  // ---------- talks with states ----------
  function meter(s) { return s.meters.states === undefined ? 50 : s.meters.states; }
  function lastCalc(s) { return s.bus.last ? s.bus.last.calc : calc(s, null); }
  function retryKey(type, x) { return type + ':' + x; }
  function blocked(s, type, x) { var t = s.bus.retry[retryKey(type, x)]; return t !== undefined && s.turn < t ? t : null; }
  function stateCover(s, k) { var st = lastCalc(s).states[k]; return st && st.routes ? st.covering / st.routes : 0.5; }
  function chance(s, type, it) {
    var T = B().talks, X = T[type], bs = s.bus, b = it.route ? bs.routes[it.route] : null, c = lastCalc(s), v;
    if (type === 'budget') v = X.base + X.perMeter * (meter(s) - 50) + X.coverK * (stateCover(s, it.state) - 0.5) - (s.flags['busSqueeze_' + it.state] > s.turn ? 0.2 : 0);
    else if (type === 'cut') { var cv = (c.routes[b.id] || {}).cover; v = X.base + X.weakK * (1 - Math.min(1, cv === null || cv === undefined ? 1 : cv)) + X.perMeter * (meter(s) - 50); }
    else if (type === 'interline') v = Math.min(X.max, X.base + X.perRiders * b.riders0 + (it.guarantee ? X.guarantee : 0));
    else if (type === 'transit') v = X.base + X.perMeter * (meter(s) - 50);
    else if (type === 'busOnly') v = (b.funder === 'CA' ? X.ca : X.other) + (s.flags['busExit_' + b.id] ? X.exitBonus : 0);
    else if (type === 'handover') { var cv2 = (c.routes[b.id] || {}).cover; v = X.base + X.perMeter * (meter(s) - 50) + (cv2 !== null && cv2 >= 1 ? X.coverBonus : 0); }
    else if (type === 'newRoute') { var d = defOf(it.cand); if (d.funder === 'amtrak') return 1; var f = forecast(s, d, +it.rt || d.rt); v = X.base + X.perMeter * (meter(s) - 50) + X.coverK * (Math.min(1.5, f.cover) - 1); }
    else if (type === 'restore') { var rc = restored(s, b.id).cover; v = X.base + X.perMeter * (meter(s) - 50) + X.coverK * (Math.min(1.5, rc === null ? 1 : rc) - 1); }
    return clamp(v, T.min, T.max);
  }
  // what a route a state has ended would do if it came back at its original round trips: its own figures, and by how
  // much its state would then be over budget
  function restored(s, id) {
    var bs = s.bus, b = {}, s2 = {}, bs2 = {}, rs = {};
    Object.keys(bs.routes[id]).forEach(function (k) { b[k] = bs.routes[id][k]; });
    b.status = 'open'; b.rt = b.rt0; b.suspendUntil = null; b.opened = null;
    Object.keys(bs.routes).forEach(function (k) { rs[k] = bs.routes[k]; }); rs[id] = b;
    Object.keys(bs).forEach(function (k) { bs2[k] = bs[k]; }); bs2.routes = rs;
    Object.keys(s).forEach(function (k) { s2[k] = s[k]; }); s2.bus = bs2;
    var c = calc(s2, null), q = c.routes[id], gone = calc(s, null).routes[id];
    return { rt: b.rt0, riders: q.riders, cost: q.cost, net: q.net, cover: q.cover, train: q.dTrain - gone.dTrain, over: (c.states[b.funder] || {}).over || 0 };
  }
  // what a talk could be asked about this quarter (null if it cannot), and why not
  function canTalk(s, type, it) {
    var bs = s.bus, b = it.route ? bs.routes[it.route] : null;
    if (type === 'restore') {
      if (!b || b.status !== 'ended') return 'The route has not ended.';
      var tr = trainRoute(s, b.feeds); if (!tr || !tr.active || tr.suspended) return 'The train it met is not running.';
    } else if (b && b.status === 'ended') return 'The route has ended.';
    var bl = blocked(s, type, it.route || it.state || it.cand); if (bl) return 'Refused recently; you can ask again ' + E().turnInfo(bl).label + '.';
    if (type === 'budget') return bs.budgets[it.state] === undefined ? 'That state funds no buses yet.' : null;
    if (type === 'cut') return b.funder === 'amtrak' ? 'Amtrak pays for this bus: set its round trips directly.' : null;
    if (type === 'interline') return b.contract === 'interline' || b.contract === 'ticketing' ? 'Already run for the fares.' : null;
    if (type === 'transit') return !b.transit ? 'No local transit agency runs in this corridor.' : b.contract === 'transit' ? 'Already a transit partnership.' : null;
    if (type === 'busOnly') return b.busOnly ? 'Bus-only tickets are already sold.' : b.funder === 'amtrak' && b.contract !== 'ticketing' ? 'Federal law (49 U.S.C. 24305) limits Amtrak-funded buses to train passengers.' : b.contract === 'ticketing' ? 'The carrier already sells its own tickets.' : null;
    if (type === 'handover') return b.funder !== 'amtrak' ? 'A state already pays for this bus.' : b.contract === 'ticketing' ? 'It costs Amtrak nothing already.' : null;
    if (type === 'newRoute') { var d = defOf(it.cand); if (!d) return 'Unknown route.'; if (bs.routes[d.id] && bs.routes[d.id].status !== 'nobid') return 'Already proposed.'; return null; }
    return null;
  }
  function bump(s, n) { s.meters.states = clamp(meter(s) + n, 0, 100); }
  function talk(s, type, it, R) {
    var why = canTalk(s, type, it); if (why) { R.notes.push('Bus talks skipped: ' + why); return; }
    var T = B().talks, X = T[type], bs = s.bus, b = it.route ? bs.routes[it.route] : null, p = chance(s, type, it), ok = E().rand(s) < p;
    var key = retryKey(type, it.route || it.state || it.cand);
    if (!ok) bs.retry[key] = s.turn + X.retryQ;
    if (type === 'budget') {
      if (ok) { bs.budgets[it.state] = Math.round(bs.budgets[it.state] * (1 + X.raise) * 100) / 100; bump(s, X.okMeter); R.notes.push(stateName(it.state) + ' agreed to raise its bus budget ' + Math.round(100 * X.raise) + '%, to ' + money(bs.budgets[it.state]) + ' a year.'); }
      else { bump(s, X.failMeter); R.notes.push(stateName(it.state) + ' turned down a bigger bus budget.'); }
    } else if (type === 'cut') {
      var to = clamp(Math.round(+it.to || 0), 0, b.rt), cv = (lastCalc(s).routes[b.id] || {}).cover, weak = cv !== null && cv !== undefined && cv < 1;
      if (ok) {
        bs.floor[b.id] = to; b.rt = to; if (s.levers && s.levers.bus) s.levers.bus[b.id] = to;
        if (to === 0) b.status = 'ended';
        bump(s, weak ? X.weakMeter : X.strongMeter);
        R.notes.push(stateName(b.funder) + ' agreed to ' + (to === 0 ? 'end the ' + lab(b) + ' bus' : 'cut the ' + lab(b) + ' bus to ' + to + ' round trip' + (to === 1 ? '' : 's') + ' a day') + '.' + (weak ? '' : ' The route covered its cost, so the state was not happy about it.'));
      } else {
        if (s.levers && s.levers.bus) s.levers.bus[b.id] = Math.max(+s.levers.bus[b.id] || 0, bs.floor[b.id] !== undefined ? Math.min(bs.floor[b.id], b.rt) : b.rt);
        R.notes.push(stateName(b.funder) + ' refused to cut the ' + lab(b) + ' bus, so it keeps running as before.');
      }
    } else if (type === 'interline') {
      if (ok) { b.contract = 'interline'; b.guarantee = !!it.guarantee; R.notes.push('A private carrier will run the ' + lab(b) + ' bus for the fares' + (b.guarantee ? ', with a minimum-revenue promise' : '') + ', from this quarter.'); }
      else R.notes.push('No private carrier would run the ' + lab(b) + ' bus for the fares.');
    } else if (type === 'transit') {
      if (ok) { b.contract = 'transit'; bump(s, 1); R.notes.push('A local transit agency will carry ' + lab(b) + ' riders and share the cost, from this quarter.'); }
      else R.notes.push('The local transit agency turned down a partnership on the ' + lab(b) + ' bus.');
    } else if (type === 'busOnly') {
      if (ok) { b.busOnly = true; R.notes.push('Bus-only tickets go on sale on the ' + lab(b) + ' bus.'); }
      else R.notes.push(b.funder === 'CA' ? 'California held off bus-only tickets on the ' + lab(b) + ' bus: private carriers on the corridor objected.' : stateName(b.funder) + '\'s legislature did not pass the law bus-only tickets on the ' + lab(b) + ' bus would need.');
    } else if (type === 'handover') {
      var st = it.state && B().states[it.state] ? it.state : null;
      if (ok && st) {
        var net = Math.max(0, (lastCalc(s).routes[b.id] || {}).net || 0) * 4 * bs.ci0 / s.costIndex;
        b.funder = st; bs.floor[b.id] = b.rt; bs.budgets[st] = Math.round(((bs.budgets[st] || 0) + net * (1 + B().budgetHeadroom)) * 100) / 100;
        R.notes.push(stateName(st) + ' agreed to take over the ' + lab(b) + ' bus and its cost.');
      } else R.notes.push((st ? stateName(st) : 'The state') + ' declined to take over the ' + lab(b) + ' bus.');
    } else if (type === 'restore') {
      if (ok) {
        var over = restored(s, b.id).over;
        b.back = true; b.status = 'procure'; b.rt = b.rt0; b.opened = null; b.suspendUntil = null; bs.floor[b.id] = b.rt0;
        if (s.levers && s.levers.bus) s.levers.bus[b.id] = b.rt0;
        if (over > 0) bs.budgets[b.funder] = Math.round((bs.budgets[b.funder] + over * 4 * bs.ci0 / s.costIndex * (1 + B().budgetHeadroom)) * 100) / 100;
        bs.pending.push({ id: b.id, turn: s.turn + 1 }); bump(s, 1);
        R.notes.push(stateName(b.funder) + ' agreed to bring back the ' + lab(b) + ' bus. Amtrak is hiring a carrier; it should start next quarter.');
      } else R.notes.push(stateName(b.funder) + ' turned down bringing back the ' + lab(b) + ' bus.');
    } else if (type === 'newRoute') {
      var d = defOf(it.cand), rt = clamp(Math.round(+it.rt || d.rt), 1, B().maxRt(d.rt));
      if (ok) {
        var nb = makeRoute(d, true); nb.rt = rt; nb.contract = it.contract && ['contracted', 'interline', 'transit'].indexOf(it.contract) >= 0 ? it.contract : d.contract;
        if (nb.contract === 'transit' && !nb.transit) nb.contract = d.contract;
        if (nb.contract === 'ticketing') rt = nb.rt = nb.rt0;
        bs.routes[d.id] = nb; if (bs.order.indexOf(d.id) < 0) bs.order.push(d.id); bs.floor[d.id] = rt;
        if (s.levers && s.levers.bus) s.levers.bus[d.id] = rt;
        if (d.funder !== 'amtrak') {
          var f = forecast(s, d, rt, nb.contract);
          bs.budgets[d.funder] = Math.round(((bs.budgets[d.funder] || 0) + Math.max(0, f.net) * 4 * bs.ci0 / s.costIndex * (1 + B().budgetHeadroom)) * 100) / 100;
          bump(s, 1);
        }
        bs.pending.push({ id: d.id, turn: s.turn + 1 });
        R.notes.push((d.funder === 'amtrak' ? 'Amtrak will pay for' : stateName(d.funder) + ' agreed to pay for') + ' a new ' + d.name + ' bus. Amtrak is hiring a carrier; it should start next quarter.');
      } else R.notes.push(stateName(d.funder) + ' turned down a new ' + d.name + ' bus.');
    }
    if (!ok) R.notes[R.notes.length - 1] += E().refused(s, X.pc);
  }
  // the forecast for a candidate route at rt round trips: riders a year, cost and net to the funder, train riders
  // gained, and whether bus plus train fares would cover the cost
  function forecast(s, d, rt, contract) {
    var X = B(), b = makeRoute(d, true); b.rt = rt; if (contract) b.contract = contract;
    var ci = s.costIndex / s.bus.ci0 * s.bus.costK, fi = s.fareIndex / s.bus.fi0, di = s.demandIndex / s.bus.di0;
    var riders = b.riders0 * Math.pow(rt / b.rt0, X.freqElast) * di, cost = b.vmt0 * rt / b.rt0 * cpm(b) * ci / 1e6;
    var fares = riders * b.fare0 * fi / 1e6, trainFares = riders * b.fare0 * b.tk * fi / 1e6;
    var net = cost - (funderKeepsFares(b) ? fares : 0);
    var sp = X.talks.newRoute.forecastSpread;
    return { riders: riders, lo: riders * (1 - sp), hi: riders * (1 + sp), cost: cost, fares: fares, net: net / 4, netYear: net, cover: cost > 0 ? (fares + trainFares) / runCost(b, b.vmt0 * rt / b.rt0, cost, ci) : 9, train: riders * b.loss, miles: d.miles };
  }
  // a new route whose carrier search drew no bids can be tried again
  function retryCarrier(s, id) { var b = s.bus.routes[id]; if (b && b.status === 'nobid') { b.status = 'procure'; s.bus.pending.push({ id: id, turn: s.turn + 1 }); } }

  RW.buses = { lab: lab, ensure: ensure, calc: calc, quarter: quarter, validate: validate, chance: chance, canTalk: canTalk, talk: talk, forecast: forecast, restored: restored, defOf: defOf, stateName: stateName, cpm: cpm, retryCarrier: retryCarrier, money: money };

  // ---------- initiatives ----------
  var I = RW.initiatives, T = RW.data.buses.talks;
  function reg(type, name, describe) {
    I['bus_' + type] = { name: name, pc: T[type].pc, group: 'Connecting buses', describe: describe,
      apply: function (s, it, R) { ensure(s, s.levers); talk(s, type, it, R); } };
  }
  reg('budget', 'Ask a state for a bigger bus budget', 'Ask a state to raise what it will pay for its connecting buses by 15%. Odds follow your standing with the states and how many of its routes cover their cost (bus and train fares together).');
  reg('cut', 'Ask a state to cut a bus route', 'Section 209: a state pays for its buses, so cuts need its agreement. States often agree to cut routes that do not cover their cost, since that saves them money; the riders lost still count against you.');
  reg('interline', 'Move a bus route to a private carrier (interline)', 'A private carrier runs the bus for the fares plus a share of the train fare, and the funder pays only a small top-up. A minimum-revenue promise makes a carrier likelier to agree but doubles the top-up.');
  reg('transit', 'Bring in local transit on a bus route', 'A local transit agency carries Amtrak passengers along with its own riders and pays part of the cost.');
  reg('busOnly', 'Open bus-only tickets on a bus route', 'Sell seats to people who are not riding a train. Allowed only on state-funded buses (49 U.S.C. 24305). California allows it since SB 742 (2019); other states need a law first.');
  reg('handover', 'Ask a state to take over an Amtrak bus connection', 'A state takes over the cost of one of Amtrak\'s own bus connections. States rarely say yes unless the route serves their own towns well.');
  reg('newRoute', 'Propose a new bus route', 'Ask the state to pay for a new bus route from the menu (routes Amtrak pays for need no talks). Amtrak then hires a carrier, which takes a quarter; rural routes may draw no bids. Riders build up over a year and can beat or miss the forecast.');

  reg('restore', 'Ask a state to bring back a bus route', 'Ask a state to pay again for a connecting bus route it ended. Odds follow your standing with the states and how well the route covered its cost. Amtrak then hires a carrier, which takes a quarter, and riders come back over a year.');

  I.bus_retry = { name: 'Look again for a bus carrier', pc: 0, group: 'Connecting buses', describe: 'Ask carriers again to bid for a new bus route that drew no bids.',
    apply: function (s, it, R) { ensure(s, s.levers); retryCarrier(s, it.route); R.notes.push('Amtrak is asking carriers again to bid on the ' + ((s.bus.routes[it.route] || {}).name || 'new') + ' bus.'); } };

  // ---------- events ----------
  var DECK = RW.events.DECK;
  function openRoutes(s, f) { return s.bus ? s.bus.order.map(function (id) { return s.bus.routes[id]; }).filter(function (b) { return b.status === 'open' && b.rt > 0 && (!f || f(b)); }) : []; }
  function pick(s, arr) { return arr[Math.floor(E().rand(s) * arr.length)]; }
  DECK.push({ id: 'busDrivers', weight: function (s) { return s.bus ? 0.04 : 0; },
    card: function () { return { title: 'Bus carriers can\'t find drivers',
      body: 'Amtrak\'s bus contractors say a shortage of coach drivers, and higher insurance, mean they need more money at renewal.',
      choices: [{ label: 'Pay the higher rates', detail: 'Connecting bus costs +6% from now on.' }, { label: 'Rebid the contracts', detail: 'Half the chance of only +2%; otherwise +8% and a quarter of shaky service (riders −2).' }] }; },
    effects: [function (s) { s.bus.costK *= 1.06; return {}; },
      function (s) { if (E().rand(s) < 0.5) { s.bus.costK *= 1.02; return { note: 'The rebid held bus cost increases to 2%.' }; } s.bus.costK *= 1.08; return { rel: { riders: -2 }, note: 'The rebid went badly: bus costs rose 8%.' }; }] });
  DECK.push({ id: 'busCarrier', weight: function (s) { return openRoutes(s, function (b) { return b.contract === 'contracted'; }).length ? 0.04 : 0; },
    setup: function (s) { var b = pick(s, openRoutes(s, function (x) { return x.contract === 'contracted'; })); return { id: b.id, name: lab(b) }; },
    card: function (s, ctx) { return { title: 'A bus carrier has gone under',
      body: 'The company running the ' + ctx.name + ' bus has shut down without notice.',
      choices: [{ label: 'Hire an emergency replacement', detail: '$0.3M now; the buses keep running.' }, { label: 'Let the route lapse for a quarter', detail: 'No buses next quarter while Amtrak rebids it. States −2.' }] }; },
    effects: [function () { return { opCost: 0.3 }; }, function (s, ctx) { var b = s.bus.routes[ctx.id]; if (b) b.suspendUntil = s.turn + 1; return { rel: { states: -2 } }; }] });
  DECK.push({ id: 'busSqueeze', weight: function (s) { return s.bus && Object.keys(s.bus.budgets).length ? 0.05 : 0; },
    setup: function (s) { var ks = Object.keys(s.bus.budgets); var k = E().rand(s) < 0.5 ? 'CA' : pick(s, ks); var c = lastCalc(s), weak = openRoutes(s, function (b) { return b.funder === k && c.routes[b.id] && c.routes[b.id].cover !== null && c.routes[b.id].cover < 1; }).sort(function (a, b2) { return c.routes[a.id].cover - c.routes[b2.id].cover; })[0]; return { state: k, route: weak ? weak.id : null, rname: weak ? weak.name : null }; },
    card: function (s, ctx) { var n = stateName(ctx.state); return { title: n + ' is squeezing its transit budget',
      body: n + '\'s transportation money is short' + (ctx.state === 'CA' ? ' (the Public Transportation Account, which pays for the buses, depends on diesel taxes that keep falling)' : '') + '. It wants to spend less on connecting buses' + (ctx.rname ? ', starting with the ' + ctx.rname + ' bus, which does not cover its cost.' : '.'),
      choices: ctx.route ? [{ label: 'Agree to end that route', detail: 'The ' + ctx.rname + ' bus ends next quarter. States +2.' }, { label: 'Push back', detail: n + '\'s bus budget falls 10%. States −3.' }] : [{ label: 'Accept a smaller budget', detail: n + '\'s bus budget falls 10%.' }] }; },
    effects: [function (s, ctx) { if (ctx.route) { var b = s.bus.routes[ctx.route]; if (b) { b.status = 'ended'; s.bus.floor[b.id] = 0; b.rt = 0; if (s.levers && s.levers.bus) s.levers.bus[b.id] = 0; } return { rel: { states: 2 } }; } s.bus.budgets[ctx.state] *= 0.9; return {}; },
      function (s, ctx) { s.bus.budgets[ctx.state] *= 0.9; var f = {}; f['busSqueeze_' + ctx.state] = s.turn + 4; return { rel: { states: -3 }, flags: f }; }] });
  DECK.push({ id: 'busClosure', weight: function (s, fq) { return s.bus && (fq === 4 || fq === 1) ? 0.04 : 0; },
    setup: function (s) { var b = pick(s, openRoutes(s, function (x) { return x.rural; }).concat(openRoutes(s, function (x) { return x.id === 'gr15'; }))) || pick(s, openRoutes(s)); return { id: b.id, name: lab(b) }; },
    card: function (s, ctx) { return { title: 'Road closed on a bus route', body: 'A wildfire and a highway closure have cut the road used by the ' + ctx.name + ' bus.', choices: [{ label: 'Suspend it until the road reopens', detail: 'No buses on the route next quarter.' }] }; },
    effects: [function (s, ctx) { var b = s.bus.routes[ctx.id]; if (b) b.suspendUntil = s.turn + 1; return {}; }] });
  DECK.push({ id: 'busExit', weight: function (s) { return openRoutes(s, function (b) { return !b.busOnly && b.funder !== 'amtrak'; }).length ? 0.03 : 0; },
    setup: function (s) { var b = pick(s, openRoutes(s, function (x) { return !x.busOnly && x.funder !== 'amtrak'; })); return { id: b.id, name: lab(b) }; },
    card: function (s, ctx) { return { title: 'A private bus company quits a corridor', body: 'The only private intercity bus along the ' + ctx.name + ' route has stopped running. The state may now let Amtrak sell bus-only tickets there.', choices: [{ label: 'Noted', detail: 'Better odds for bus-only tickets on this route.' }] }; },
    effects: [function (s, ctx) { var f = {}; f['busExit_' + ctx.id] = true; return { flags: f }; }] });
  DECK.push({ id: 'busTransitOffer', weight: function (s) { return openRoutes(s, function (b) { return b.transit && b.contract === 'contracted'; }).length ? 0.03 : 0; },
    setup: function (s) { var b = pick(s, openRoutes(s, function (x) { return x.transit && x.contract === 'contracted'; })); return { id: b.id, name: lab(b) }; },
    card: function (s, ctx) { return { title: 'A transit agency offers to carry Amtrak riders', body: 'The local transit agency along the ' + ctx.name + ' route offers to carry Amtrak passengers on its own buses and share the cost.', choices: [{ label: 'Accept', detail: 'The route becomes a transit partnership (cost about 45% lower). States +1.' }, { label: 'Decline', detail: 'Nothing changes.' }] }; },
    effects: [function (s, ctx) { var b = s.bus.routes[ctx.id]; if (b) b.contract = 'transit'; return { rel: { states: 1 } }; }, function () { return {}; }] });
})(RW);
