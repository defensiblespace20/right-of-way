// Balance harness: plays many seeds with several play styles and prints the spread of endings.
// Usage: node tools/balance.js [seeds=40] [strategies=all|passive,operator,...] [verbose]
// Strategies:
//   passive   default levers, first choice on every card (a player who only presses End quarter)
//   random    default levers, random card choices
//   operator  an attentive player: uses the forecast to set cars and fares, hires crews to cover need,
//             hires executives, runs high-value programs, buys capacity where trains sell out
//   austerity cuts service and raises fares to chase the bottom line
//   spender   enhanced service everywhere, fares down, every program it can afford
//   careless  raises fares 20%, hires no one, defers overhauls
//   builder   the operator, who also puts all the money and political capital it can into megaprojects: a government
//             affairs executive and spending, ambitious grant requests, a large bridges and tunnels share, extra NEC
//             money, proposed megaprojects (cheapest first) and new routes
//   assisted  first choice on every card, with every assist on (env ASSISTS=yield,inventory,... to pick some)
// Env DIFF=relaxed|standard|hard sets the difficulty for every strategy. ENDLESS=60 plays endless mode up to 60 quarters
// (56 reaches the end of 2040) and adds a line on megaprojects: "most" is more than half of all of them.
// FROM=20 starts at seed 20, so a long run can be split into parts that run side by side.
var vm = require('vm'), fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');
var ctx = { console: console, Math: Math, JSON: JSON };
vm.createContext(ctx);
['js/data/sources.js', 'js/data/routes.js', 'js/data/newroutes.js', 'js/data/nec.js', 'js/data/baseline.js', 'js/data/params.js', 'js/data/commercial.js', 'js/data/descriptions.js', 'js/data/operations.js', 'js/data/specials.js', 'js/data/buses.js', 'js/data/map.js', 'js/data/politics.js', 'js/data/travel.js', 'js/data/network-rules.js', 'js/data/network.js', 'js/data/through.js', 'js/engine/sim.js', 'js/engine/events.js', 'js/engine/buses.js', 'js/engine/assists.js', 'js/engine/politics.js', 'js/engine/network.js', 'js/engine/through.js'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});
var RW = ctx.RW, E = RW.engine, D = RW.data;
if (process.env.INVADD) RW.assists.INV.add = +process.env.INVADD;
if (process.env.INVSHED) RW.assists.INV.shed = +process.env.INVSHED;
if (process.env.INVPARTS) RW.assists.INV.parts = process.env.INVPARTS.split(',');
// RELK=0 PROJPC=0 turn off the lift to appropriators or the political capital from finished projects
if (process.env.RELK !== undefined && D.params.projectPc) D.params.projectPc.relK = +process.env.RELK;
if (process.env.PROJPC !== undefined && D.params.projectPc) D.params.projectPc.max = +process.env.PROJPC;
// NONET=1 turns off connections and overlap between routes; TRIP=1 plays the trip model beta
if (process.env.NONET) RW.network = null;
var n = +(process.argv[2] || 40);
var all = ['passive', 'random', 'operator', 'austerity', 'spender', 'careless', 'assisted', 'builder'];
var strats = !process.argv[3] || process.argv[3] === 'all' ? all : process.argv[3].split(',');
var verbose = process.argv.indexOf('verbose') >= 0;

function canQueue(s, lv, it) {
  var pc = E.sum(lv.initiatives.concat([it]), function (i) { return E.initPc(s, i); });
  if (lv.initiatives.length >= E.initSlots(s) || pc > s.pc) return false;
  lv.initiatives.push(it);
  if (E.validateLevers(s, lv).length) { lv.initiatives.pop(); return false; }
  return true;
}
function fixedCars(r) { return r.pools[0] === 'acela' || r.pools[0] === 'airo'; }

// --- the attentive player ---
var OFF = (process.env.OFF || '').split(','), ON = process.env.ON ? process.env.ON.split(',') : null;
function off(k) { return ON ? ON.indexOf(k) < 0 : OFF.indexOf(k) >= 0; }
function operator(s, lv) {
  var fc = E.forecast(s, lv);
  s.routes.forEach(function (r) {
    if (!r.active || r.suspended) return;
    var x = lv.routes[r.id], f = fc[r.id];
    if (!f || !f.cap) return;
    var load = f.demand / f.cap;
    if (r.line !== 'LD' && !fixedCars(r) && !off('cars')) {
      var pool = s.pools[r.pools[0]] || s.groups[r.pools[0]], room = pool && pool.ratio > 1.0;
      if (load > 0.85 && room && x.cars < r.cars0 + 3) x.cars += 1;
      else if (load < 0.5 && x.cars > Math.max(2, r.cars0 - 2)) x.cars -= 1;
      if (E.corrOpts(r)) { x.extra = load > 0.9 && s.pools.amfleet1.ratio > 1.0 ? Math.min(D.corridorEquip.max, (x.extra || 0) + 1) : load < 0.6 ? Math.max(0, (x.extra || 0) - 1) : x.extra || 0; }
    }
    if (off('fares')) return;
    if (r.line === 'LD' && r.segs) {
      var sl = f.seg.sleeper, co = f.seg.coach;
      if (sl && sl.cap && sl.demand / sl.cap > 0.9 && x.slFare < 20) x.slFare = Math.min(20, x.slFare + 5);
      if (co && co.cap && co.demand / co.cap > 0.9 && x.fare < 10) x.fare += 3;
      else if (co && co.cap && co.demand / co.cap < 0.55 && x.fare > -10) x.fare -= 3;
    } else {
      if (load > 0.85 && x.fare < 15) x.fare += 3;
      else if (load < 0.5 && x.fare > -10) x.fare -= 3;
    }
  });
  // crews: hire to cover the gap within two quarters
  if (!off('crews')) Object.keys(s.crafts).forEach(function (id) {
    var c = s.crafts[id], base = Math.round(c.staff0 * D.params.workforce.attritionQ / D.params.workforce.graduateRate);
    lv.hiring[id] = base + Math.max(0, Math.round((c.required * 1.01 - c.staff) * 0.6));
  });
  if (!off('overhaul')) Object.keys(s.pools).forEach(function (id) { if ((s.pools[id].condition || 1) < 0.7) lv.overhaul[id] = 'high'; });
  if (!off('labor') && s.labor.status === 'open') { lv.wageOffer = s.labor.quarters >= 2 ? 0.04 : 0.035; lv.workRules = 'modest'; }
  // executives first, then programs, then capacity where it sells out
  if (!off('execs')) (process.env.EXECS ? process.env.EXECS.split(',') : ['coo', 'cco', 'cmo', 'cfo']).forEach(function (role) { if (!s.execs[role]) canQueue(s, lv, { type: 'hire', role: role }); });
  if (!off('progs')) (process.env.PROGS ? process.env.PROGS.split(',') : ['rmSystem', 'corporate', 'adBusiness', 'loyalty']).forEach(function (id) {
    var d = RW.initiatives['prog_' + id];
    if (d && !E.programBlocked(s, id)) canQueue(s, lv, { type: 'prog_' + id });
  });
  if (!off('capacity')) ['acela', 'ner'].forEach(function (rid) {
    var f = fc[rid], r = s.routes.filter(function (x) { return x.id === rid; })[0];
    if (f && f.cap && f.demand / f.cap > 0.85 && !s.negotiations.some(function (g) { return g.route === rid; })) canQueue(s, lv, { type: 'capacity', route: rid, add: 1 });
  });
}
function austerity(s, lv) {
  s.routes.forEach(function (r) { if (!r.active) return; var x = lv.routes[r.id]; x.svc = -1; x.fare = 10; if (r.line === 'LD') x.slFare = 10; });
  lv.capitalPace = 'conserve';
  ['cfo'].forEach(function (role) { if (!s.execs[role]) canQueue(s, lv, { type: 'hire', role: role }); });
  if (s.turn === 1) ['sunset-limited', 'cardinal'].forEach(function (rid) { canQueue(s, lv, { type: 'ldCut', route: rid, option: 'triweekly' }); });
  if (s.labor.status === 'open') { lv.wageOffer = 0.03; lv.workRules = 'major'; }
}
function spender(s, lv) {
  s.routes.forEach(function (r) { if (!r.active) return; var x = lv.routes[r.id]; x.svc = 1; x.fare = -10; });
  Object.keys(D.programs || {}).forEach(function () {});
  RW.data.programs.forEach(function (p) { if (!E.programBlocked(s, p.id)) canQueue(s, lv, { type: 'prog_' + p.id }); });
  if (s.labor.status === 'open') { lv.wageOffer = 0.045; lv.workRules = 'none'; }
}
function careless(s, lv) {
  s.routes.forEach(function (r) { if (!r.active) return; lv.routes[r.id].fare = 20; });
  Object.keys(s.crafts).forEach(function (id) { lv.hiring[id] = 0; });
  Object.keys(s.pools).forEach(function (id) { lv.overhaul[id] = 'low'; });
  if (s.labor.status === 'open') { lv.wageOffer = 0.02; lv.workRules = 'major'; }
}
// the operator, plus megaprojects as fast as money and political capital allow
var BT = +(process.env.BT || 60);   // the most of the capital program the builder puts into bridges and tunnels, percent
function builder(s, lv) {
  if (!s.execs.gov) canQueue(s, lv, { type: 'hire', role: 'gov' });
  lv.govSpend = s.money.reserve > 500 ? 6 : 2; lv.govFocus = 'congress';
  lv.capitalPace = 'aggressive';
  var live = s.megaprojects.filter(function (m) { return !m.done && !E.megaIdle(m); });
  var need = E.sum(live, function (m) { return m.quarterNeed; });
  var cap = s.last ? s.last.capital.total : 900, room = cap * BT / 100 + 100;
  s.megaprojects.filter(E.megaIdle).sort(function (a, b) { return a.budget - b.budget; }).forEach(function (m) {
    if (need + m.quarterNeed <= room && canQueue(s, lv, { type: 'startMega', id: m.id })) need += m.quarterNeed;
  });
  var bt = Math.max(5, Math.min(BT, Math.ceil(100 * need / Math.max(1, cap)))), k = (100 - bt) / 70, sp = { sogr: 25, fleet: 18, stations: 10, ada: 5, other: 12 };
  Object.keys(sp).forEach(function (x) { lv.capitalSplit[x] = sp[x] * k; }); lv.capitalSplit.bt = bt;
  lv.necExtra = { amt: Math.max(0, Math.min(D.params.necExtra.maxQ, Math.round(s.money.nec))), use: 'mega' };
  operator(s, lv);
  // then new routes: whatever is nearest to construction first
  (D.newRoutes || []).forEach(function (pj) {
    ['fund', 'host', 'plan'].forEach(function (g) {
      if (s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); }) < 15) return;   // keep some for grant requests
      if (!E.projectBlocked(s, pj, g)) canQueue(s, lv, { type: { plan: 'nrPlan', host: 'nrHost', fund: 'nrFund' }[g], project: pj.id, share: 0 });
    });
  });
}
// cards the builder answers with something other than the first choice: more federal money when it can pay for it
function builderCard(s, e) { return e.id === 'grantRequest' && s.pc >= 12 ? 2 : e.id === 'reauth' && s.pc < 20 ? 1 : 0; }
var BOTS = { builder: builder, operator: operator, austerity: austerity, spender: spender, careless: careless };

var SEEN = {};
function play(seed, strat) {
  var as = {}; if (strat === 'assisted') (process.env.ASSISTS || 'yield,inventory,crews,maint').split(',').forEach(function (k) { as[k] = 1; });
  var s = E.newGame(seed, { tripModel: !!process.env.TRIP, difficulty: process.env.DIFF, assists: as, endless: !!process.env.ENDLESS });
  var maxQ = +(process.env.ENDLESS || 0) || 999;
  while (!s.over && s.turn < maxQ) {
    var lv = E.clone(s.levers);
    lv.initiatives = [];
    s.inbox.forEach(function (e) { var k = e.choices.length; e.choice = strat === 'random' ? Math.floor(E.rand(s) * k) : strat === 'builder' ? builderCard(s, e) : 0;
      if (process.env.CARD && e.id === process.env.CARD) { e.choice = Math.min(k - 1, +process.env.OPT); SEEN[seed] = 1; } });
    if (BOTS[strat]) BOTS[strat](s, lv);
    RW.assists.apply(s, lv);
    var errs = E.validateLevers(s, lv);
    if (errs.length) { if (verbose) console.log(strat, seed, 'turn', s.turn, errs); lv.initiatives = []; errs = E.validateLevers(s, lv); }
    if (errs.length) { console.log('stuck', strat, seed, errs); s.over = { reason: 'stuck' }; break; }
    s = E.resolveTurn(s, lv);
  }
  if (!s.over) s.over = { reason: 'survived' + s.turn };
  return s;
}

function summarize(strat) {
  var MET = {};
  var ends = {}, bc = [], rid = [], res = [], otp = [], minBc = [], fy = [], megas = [], routes = [], pcs = [], from = +(process.env.FROM || 0);
  for (var i = 0; i < n; i++) {
    var s = play('bal-' + (i + from), strat), h = s.history, yr = h.slice(-4);
    ends[s.over.reason] = (ends[s.over.reason] || 0) + 1;
    Object.keys(s.meters).forEach(function (k) { MET[k] = (MET[k] || 0) + s.meters[k] / n; });
    if (process.env.PERSEED) console.log('SEED', i + from, s.over.reason, s.bc.toFixed(1), SEEN['bal-' + (i + from)] ? 1 : 0);
    var mg = s.megaprojects.filter(function (m) { return m.done; }).length;
    megas.push(mg); routes.push(Object.keys(s.projects || {}).filter(function (k) { return s.projects[k].open; }).length); pcs.push(E.pcIncome(s, s.levers).total);
    var ends13 = s.megaprojects.filter(function (m) { return m.done; }).map(function (m) { return m.doneTurn; }).sort(function (a, b) { return a - b; })[Math.floor(D.megaprojects.length / 2)];
    if (process.env.ENDLESS) console.log('GAME', strat, i + from, 'turns', s.turn, s.over.reason, 'megaprojects', mg, 'most by', ends13 === undefined ? 'never' : E.turnInfo(ends13).label, 'routes', routes[i], 'pc/q', pcs[i].toFixed(1), 'cap', E.pcCap ? E.pcCap(s) : 60, 'approps', s.meters.approps.toFixed(0), 'grants', s.grants.nec + s.grants.nn, 'bc', s.bc.toFixed(0), 'reserve', Math.round(s.money.reserve));
    bc.push(s.bc); minBc.push(Math.min.apply(null, h.map(function (x) { return x.bc; })));
    rid.push(E.sum(yr, function (x) { return x.riders; }) * 4 / yr.length / 1e6);
    res.push(E.sum(yr, function (x) { return x.result; }) * 4 / yr.length);
    otp.push(E.sum(yr, function (x) { return x.otp; }) / yr.length);
    var y1 = h.slice(0, 3);
    fy.push({ riders: E.sum(y1, function (x) { return x.riders; }), result: E.sum(y1, function (x) { return x.result; }), otp: E.sum(y1, function (x) { return x.otp; }) / 3 });
  }
  function avg(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  if (process.env.ENDLESS) {
    var all24 = D.megaprojects.length, most = Math.floor(all24 / 2) + 1;
    console.log((strat + '          ').slice(0, 10), 'finished most megaprojects (' + most + ' or more of ' + all24 + ') in ' + megas.filter(function (x) { return x >= most; }).length + ' of ' + n + ' games; average ' + avg(megas).toFixed(1) + ' megaprojects,', avg(routes).toFixed(1), 'routes, political capital', avg(pcs).toFixed(1), 'a quarter');
  }
  var renew = ((ends.renewed || 0) / n * 100).toFixed(0);
  console.log((strat + '          ').slice(0, 10), 'renewed ' + renew + '%', JSON.stringify(ends), '| final bc', avg(bc).toFixed(0), '| last-yr riders', avg(rid).toFixed(1) + 'M', 'result $' + Math.round(avg(res)) + 'M', 'otp', avg(otp).toFixed(1),
    '| meters ' + ['authorizers', 'approps', 'usdot', 'riders', 'labor', 'states'].map(function (k) { return k.slice(0, 5) + ' ' + Math.round(MET[k]); }).join(' '), '| FY27 Q2-Q4 riders', (avg(fy.map(function (x) { return x.riders; })) / 1e6).toFixed(1) + 'M', 'result $' + Math.round(avg(fy.map(function (x) { return x.result; }))) + 'M');
}
strats.forEach(summarize);
