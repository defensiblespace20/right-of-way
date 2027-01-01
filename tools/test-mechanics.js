// Checks the operations mechanics one at a time against the same seed with default levers.
// Usage: node tools/test-mechanics.js
var vm = require('vm'), fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');
var ctx = { console: console, Math: Math, JSON: JSON };
vm.createContext(ctx);
['js/data/sources.js', 'js/data/routes.js', 'js/data/newroutes.js', 'js/data/nec.js', 'js/data/baseline.js', 'js/data/params.js', 'js/data/commercial.js', 'js/data/descriptions.js', 'js/data/operations.js', 'js/data/specials.js', 'js/data/buses.js', 'js/data/map.js', 'js/data/politics.js', 'js/data/travel.js', 'js/data/network-rules.js', 'js/data/network.js', 'js/data/through.js', 'js/data/map.js', 'js/engine/sim.js', 'js/engine/events.js', 'js/engine/buses.js', 'js/engine/assists.js', 'js/engine/politics.js', 'js/engine/network.js', 'js/engine/through.js', 'js/ui/map.js'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});
var RW = ctx.RW, E = RW.engine;
var fails = 0;
function check(name, ok, detail) { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail ? '  ' + detail : '')); if (!ok) fails++; }

// play n quarters; tweak(s, lv, turn) edits levers before each quarter
function run(n, tweak, seed) {
  var s = E.newGame(seed || 'mech');
  for (var t = 0; t < n && !s.over; t++) {
    var lv = E.clone(s.levers);
    s.inbox.forEach(function (e) { e.choice = 0; });
    if (tweak) tweak(s, lv, t);
    var errs = E.validateLevers(s, lv);
    if (errs.length) return { s: s, errs: errs };
    s = E.resolveTurn(s, lv);
  }
  return { s: s, errs: [] };
}
function route(s, id) { return s.routes.filter(function (r) { return r.id === id; })[0]; }
function sumH(s, f) { return s.history.reduce(function (a, h) { return a + f(h); }, 0); }

var base = run(4);
var s0 = E.newGame('mech');

// 1. sleeper calibration
var ld = s0.routes.filter(function (r) { return r.line === 'LD' && r.active; });
var slR = ld.reduce(function (a, r) { return a + r.B0 * (r.segs[1] ? r.segs[1].share : 0); }, 0), allR = ld.reduce(function (a, r) { return a + r.B0; }, 0);
var slRev = ld.reduce(function (a, r) { return a + r.B0 * (r.segs[1] ? r.segs[1].share * r.segs[1].y0 : 0); }, 0), allRev = ld.reduce(function (a, r) { return a + r.B0 * r.y0; }, 0);
check('LD sleeper share of riders is 18% (2024)', Math.abs(slR / allR - 0.181) < 0.005, (100 * slR / allR).toFixed(1) + '%');
check('LD sleeper share of revenue is 58% (2024)', Math.abs(slRev / allRev - 0.58) < 0.015, (100 * slRev / allRev).toFixed(1) + '%');
var eb = route(base.s, 'empire-builder');
console.log('     Empire Builder last quarter: coach', Math.round(eb.q.seg.coach.riders), 'of', Math.round(eb.q.seg.coach.demand), '| sleeper', Math.round(eb.q.seg.sleeper.riders), 'of', Math.round(eb.q.seg.sleeper.demand));

// 2. sleeper fare: +20% on all LD sleepers raises sleeper revenue per rider, cuts sleeper riders
var hi = run(4, function (s, lv) { ld.forEach(function (r) { if (lv.routes[r.id].sleepers > 0) lv.routes[r.id].slFare = 20; }); });
var slRid = function (x) { return x.s.routes.filter(function (r) { return r.q && r.q.seg.sleeper; }).reduce(function (a, r) { return a + r.q.seg.sleeper.riders; }, 0); };
var slRv = function (x) { return x.s.routes.filter(function (r) { return r.q && r.q.seg.sleeper; }).reduce(function (a, r) { return a + r.q.seg.sleeper.rev; }, 0); };
check('Sleeper fare +20% cuts sleeper riders', slRid(hi) < slRid(base), Math.round(slRid(base)) + ' -> ' + Math.round(slRid(hi)));
console.log('     sleeper revenue last quarter $' + slRv(base).toFixed(1) + 'M -> $' + slRv(hi).toFixed(1) + 'M');

// 3. an extra sleeper on the Empire Builder in summer carries more sleeper riders; pool coverage falls
var more = run(3, function (s, lv) { lv.routes['empire-builder'].sleepers = 5; });
var b3 = run(3);
check('Extra Empire Builder sleeper carries more sleeper riders', route(more.s, 'empire-builder').q.seg.sleeper.riders > route(b3.s, 'empire-builder').q.seg.sleeper.riders,
  Math.round(route(b3.s, 'empire-builder').q.seg.sleeper.riders) + ' -> ' + Math.round(route(more.s, 'empire-builder').q.seg.sleeper.riders));
check('Superliner sleeper pool coverage falls', more.s.pools.slSleeper.ratio < b3.s.pools.slSleeper.ratio, b3.s.pools.slSleeper.ratio.toFixed(3) + ' -> ' + more.s.pools.slSleeper.ratio.toFixed(3));

// 4. compatibility
var bad = run(1, function (s, lv) { lv.routes['lake-shore'].family = 'bilevel'; });
check('Superliners refused on the Lake Shore Limited', bad.errs.length > 0, bad.errs[0]);
var sw = run(2, function (s, lv, t) { if (t === 0) lv.routes['floridian'].family = 'bilevel'; });
var fl = route(sw.s, 'floridian');
check('Floridian switches to Superliners', fl.family === 'bilevel' && fl.pools.indexOf('slCoach') >= 0, fl.pools.join(','));
var swh = run(1, function (s, lv) { lv.routes['floridian'].family = 'bilevel'; });
check('Switch quarter cancels some trains', route(swh.s, 'floridian').q.delivered < route(run(1).s, 'floridian').q.delivered, route(swh.s, 'floridian').q.delivered.toFixed(3));

// 5. slot ceilings
var c1 = run(1, function (s, lv) { lv.routes['lincoln'].rt = 5; });
check('Lincoln Service (UP) cannot add a train without a deal', c1.errs.length > 0, c1.errs[0]);
var c2 = run(1, function (s, lv) { lv.routes['ner'].rt = 26; });
check('Northeast Regional can add 2 round trips on Amtrak track', c2.errs.length === 0, 'NEC ceiling ' + s0.slotCap.nec);
var d1 = E.capacityDeal(s0, route(s0, 'lincoln'), 1), d2 = E.capacityDeal(s0, route(s0, 'empire-builder'), 1), d3 = E.capacityDeal(s0, route(s0, 'acela'), 2), d4 = E.capacityDeal(s0, route(s0, 'mardi-gras'), 2);
[['Lincoln +1', d1], ['Empire Builder +1', d2], ['Acela +2', d3], ['Mardi Gras +2', d4]].forEach(function (x) {
  console.log('     ' + x[0] + ': chance ' + (100 * x[1].chance).toFixed(0) + '%, cost $' + Math.round(x[1].cost) + 'M (Amtrak $' + Math.round(x[1].amtrakCost) + 'M), ' + x[1].lag + ' quarters, with ' + x[1].who.join(', '));
});
check('NEC deal is likelier and cheaper than a freight deal', d3.chance > d2.chance && d3.cost < d2.cost);
var wins = 0, tries = 0;
for (var k = 0; k < 30; k++) {
  var g = run(6, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'capacity', route: 'lincoln', add: 1 }); }, 'cap' + k);
  tries++; if (g.s.slotCap.lincoln > 4) wins++;
}
check('Lincoln talks succeed sometimes but not always', wins > 0 && wins < tries, wins + ' of ' + tries);

// 6. stopgap cars
var sg = run(4, function (s, lv, t) {
  if (t === 0) lv.initiatives.push({ type: 'stopgap', pool: 'amfleet1', kind: 'lease', cars: 40 });
  if (t >= 1) ['ner', 'downeaster', 'keystone'].forEach(function (id) { lv.routes[id].cars += 1; });
});
var sgShare = sg.s.pools.amfleet1.sgShare;
check('Leased cars join the Amfleet pool', sgShare > 0, (100 * sgShare).toFixed(1) + '% of pool supply');
check('Lease costs show up', sg.s.last.leaseCost > 0, '$' + sg.s.last.leaseCost.toFixed(1) + 'M a quarter');
check('Stopgap cars cut yield on corridor routes', route(sg.s, 'ner').q.stopgapPenalty > 0, (100 * route(sg.s, 'ner').q.stopgapPenalty).toFixed(2) + '%');
check('Riders meter lower with stopgap cars', sg.s.meters.riders < base.s.meters.riders, base.s.meters.riders.toFixed(1) + ' -> ' + sg.s.meters.riders.toFixed(1));
var nerB = route(base.s, 'ner').q, nerS = route(sg.s, 'ner').q;
console.log('     NER last quarter riders', Math.round(nerB.riders), '->', Math.round(nerS.riders), '; revenue $' + nerB.rev.toFixed(1) + 'M -> $' + nerS.rev.toFixed(1) + 'M');

// 7. on-board service
var up = run(4, function (s, lv) { Object.keys(lv.routes).forEach(function (id) { if (route(s, id).line === 'LD') lv.routes[id].svc = 1; }); });
var dn = run(4, function (s, lv) { Object.keys(lv.routes).forEach(function (id) { if (route(s, id).line === 'LD') lv.routes[id].svc = -1; }); });
var LDr = function (x) { return x.s.last.lines.LD; };
check('Enhanced LD service: more riders, more cost', LDr(up).riders > LDr(base).riders && LDr(up).cost > LDr(base).cost,
  'riders ' + Math.round(LDr(base).riders) + ' -> ' + Math.round(LDr(up).riders) + ', cost $' + LDr(base).cost.toFixed(0) + 'M -> $' + LDr(up).cost.toFixed(0) + 'M');
check('Reduced LD service: fewer riders, less cost', LDr(dn).riders < LDr(base).riders && LDr(dn).cost < LDr(base).cost,
  'riders -> ' + Math.round(LDr(dn).riders) + ', cost -> $' + LDr(dn).cost.toFixed(0) + 'M');
check('Appropriators dislike enhancement, like reduction', up.s.meters.approps < base.s.meters.approps && dn.s.meters.approps > base.s.meters.approps,
  up.s.meters.approps.toFixed(1) + ' / ' + base.s.meters.approps.toFixed(1) + ' / ' + dn.s.meters.approps.toFixed(1));
check('Riders meter likes enhancement', up.s.meters.riders > base.s.meters.riders);
console.log('     LD result last quarter: enhanced $' + LDr(up).result.toFixed(1) + 'M, standard $' + LDr(base).result.toFixed(1) + 'M, reduced $' + LDr(dn).result.toFixed(1) + 'M');

// 8. marketing programs
var ad = run(4, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'prog_adLeisure' }); });
var adQ = ad.s.history.map(function (h) { return h.lines.LD.riders; }), bQ = base.s.history.map(function (h) { return h.lines.LD.riders; });
check('Leisure campaign lifts LD riders, then fades', adQ[0] > bQ[0] && (adQ[3] / bQ[3]) < (adQ[0] / bQ[0]),
  adQ.map(function (x, i) { return '+' + (100 * (x / bQ[i] - 1)).toFixed(1) + '%'; }).join(' '));
check('Campaign cost charged', ad.s.history[0].programCost === 15);
var rm = run(8, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'prog_rmSystem' }); });
var b8 = run(8);
check('Revenue management system lifts revenue after it is built', rm.s.history[1].lines.NEC.rev === b8.s.history[1].lines.NEC.rev && rm.s.history[6].lines.NEC.rev > b8.s.history[6].lines.NEC.rev,
  'NEC revenue Q7 $' + b8.s.history[6].lines.NEC.rev.toFixed(1) + 'M -> $' + rm.s.history[6].lines.NEC.rev.toFixed(1) + 'M');
var uw = 0; for (var j = 0; j < 30; j++) { var u = run(1, function (s, lv) { lv.initiatives.push({ type: 'prog_unitedEwr' }); }, 'ua' + j); if (u.s.programs.length) uw++; }
check('United codeshare is not guaranteed', uw > 5 && uw < 28, uw + ' of 30 signed');

// 9. forecasts: close but not exact
var errs = [], g = E.newGame('fc');
for (var t = 0; t < 8; t++) {
  var lvf = E.clone(g.levers); g.inbox.forEach(function (e) { e.choice = 0; });
  var f = E.forecast(g, lvf);
  g = E.resolveTurn(g, lvf);
  g.routes.forEach(function (r) { if (r.q && f[r.id] && r.q.riders > 20000) errs.push(f[r.id].riders / r.q.riders - 1); });
}
var mae = errs.reduce(function (a, x) { return a + Math.abs(x); }, 0) / errs.length;
var bias = errs.reduce(function (a, x) { return a + x; }, 0) / errs.length;
check('Route forecasts miss by a few percent on average', mae > 0.015 && mae < 0.08, 'mean absolute error ' + (100 * mae).toFixed(1) + '%, bias ' + (100 * bias).toFixed(1) + '%');
var fz = E.newGame('fz'), lz = E.clone(fz.levers);
var f1 = E.forecast(fz, lz); lz.routes.acela.fare = 10; var f2 = E.forecast(fz, lz);
check('Forecast responds to a route fare change', f2.acela.demand < f1.acela.demand && f2.ner.demand === f1.ner.demand, Math.round(f1.acela.demand) + ' -> ' + Math.round(f2.acela.demand));
check('Forecast is stable while levers are unchanged', E.forecast(fz, fz.levers).acela.demand === E.forecast(fz, fz.levers).acela.demand);

// 10. long-distance cuts
var cut1 = run(1, function (s, lv) { lv.routes.cardinal.rt = 0; });
check('Cutting a long-distance train directly is refused', cut1.errs.length > 0, cut1.errs[0]);
var cutS = run(4, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'ldCut', route: 'cardinal', option: 'suspend' }); });
var card = route(cutS.s, 'cardinal');
check('Suspension takes effect after notice', card.suspended && cutS.s.history[1].lines.LD.riders > 0 && card.q.riders === 0, 'Cardinal riders last quarter ' + card.q.riders);
check('Suspension saves money and costs goodwill', card.q.cost < route(base.s, 'cardinal').q.cost && cutS.s.meters.authorizers < base.s.meters.authorizers,
  'cost $' + route(base.s, 'cardinal').q.cost.toFixed(1) + 'M -> $' + card.q.cost.toFixed(1) + 'M; authorizers ' + base.s.meters.authorizers.toFixed(0) + ' -> ' + cutS.s.meters.authorizers.toFixed(0));

// 11. extra Amtrak cars on a state corridor
var ce = run(2, function (s, lv, t) { if (t === 0) { lv.routes.lincoln.extra = 2; lv.routes.lincoln.extraType = 'amfleet'; } });
var lb = route(run(2).s, 'lincoln'), lc = route(ce.s, 'lincoln');
check('Lincoln Service keeps its state cars and adds 2 Amfleet I cars', lc.pools[0] === 'state' && lc.pools.indexOf('amfleet1') >= 0 && ce.s.pools.amfleet1.ratio < run(2).s.pools.amfleet1.ratio, lc.pools.join(','));
check('Added cars raise Lincoln Service seats', lc.q.cap > lb.q.cap * 1.2, Math.round(lb.q.cap / 1000) + 'k -> ' + Math.round(lc.q.cap / 1000) + 'k seats');

// 12. orders and life extension
var od = run(9, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'order', kind: 'airoOption' }); });
var opt = od.s.pools.amfleet1.parts.filter(function (p) { return p.id === 'airoOpt'; })[0];
check('Airo option sets arrive after six quarters', opt && opt.units > 0 && od.s.history[5] && od.s.orders.filter(function (o) { return o.kind === 'airoOption'; }).length === 1, opt ? opt.units + ' sets by quarter 9' : 'none');
var le = run(5, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'lifeExt', pool: 'slSleeper' }); });
var b5 = run(5);
check('Life extension raises Superliner sleeper condition', le.s.pools.slSleeper.condition > b5.s.pools.slSleeper.condition, b5.s.pools.slSleeper.condition.toFixed(3) + ' -> ' + le.s.pools.slSleeper.condition.toFixed(3));

// 13. executives
var otpC = 0, otpB = 0;
for (var q = 0; q < 40; q++) {
  var a = run(4, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'hire', role: 'coo' }); }, 'ex' + q), b = run(4, null, 'ex' + q);
  otpC += a.s.last.lines.NEC.otp; otpB += b.s.last.lines.NEC.otp;
}
check('A Chief Operating Officer lifts NEC OTP', otpC > otpB, 'average NEC OTP ' + (otpB / 40).toFixed(1) + ' -> ' + (otpC / 40).toFixed(1));

// 14. labor bargaining
function settleTurn(offer, seed) { var g = run(12, function (s, lv) { lv.wageOffer = offer; }, seed); return g.s.labor.status === 'settled' ? g.s.labor.settledTurn : 99; }
var hiT = 0, loT = 0; for (var k2 = 0; k2 < 15; k2++) { hiT += settleTurn(0.05, 'lb' + k2); loT += settleTurn(0.02, 'lb' + k2); }
check('A higher wage offer settles sooner', hiT < loT, 'average settlement quarter ' + (loT / 15).toFixed(1) + ' at 2% vs ' + (hiT / 15).toFixed(1) + ' at 5%');

// 15. disruption playbook
var oH = 0, oC = 0, cB = 0;
for (var k3 = 0; k3 < 15; k3++) {
  var h = run(4, function (s, lv) { lv.playbook = 'hold'; }, 'pb' + k3), c = run(4, function (s, lv) { lv.playbook = 'cancel'; }, 'pb' + k3), bb = run(4, function (s, lv) { lv.playbook = 'bridge'; }, 'pb' + k3);
  oH += sumH(h.s, function (x) { return x.otp; }); oC += sumH(c.s, function (x) { return x.otp; }); cB += sumH(bb.s, function (x) { return x.incidentCost; });
}
check('Cancelling early gives better OTP than holding', oC > oH, 'average OTP ' + (oH / 60).toFixed(2) + ' -> ' + (oC / 60).toFixed(2));
check('Bus bridges cost money', cB > 0, '$' + (cB / 60).toFixed(1) + 'M a quarter');

// 16. balance: random streams, program stacking, car billing
var sA = run(4), sB = run(4, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'hire', role: 'cso' }); });
check('An extra random draw does not reshuffle later incidents or events',
  JSON.stringify(sA.s.incidents) === JSON.stringify(sB.s.incidents) && sA.s.inbox.map(function (e) { return e.id; }).join() === sB.s.inbox.map(function (e) { return e.id; }).join(),
  sA.s.inbox.map(function (e) { return e.id; }).join(',') || 'empty inbox');
var adOnce = run(4, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'prog_corporate' }); });
var adEach = run(4, function (s, lv, t) { lv.initiatives.push({ type: 'prog_corporate' }); });
var aO = route(adOnce.s, 'acela').q.riders, aE = route(adEach.s, 'acela').q.riders;
check('Buying a program every quarter does not stack past full strength', aE < aO * 1.03, 'Acela riders once ' + Math.round(aO / 1000) + 'k, every quarter ' + Math.round(aE / 1000) + 'k');
var over = run(2, function (s, lv, t) { ['ner', 'keystone', 'va-norfolk', 'va-roanoke', 'pennsylvanian'].forEach(function (id) { lv.routes[id].cars += 3; }); });
var b2 = run(2);
check('Cars the pool cannot supply are not billed', route(over.s, 'ner').q.cost < route(b2.s, 'ner').q.cost * (1 + 0.5 * 3 / 8) && over.s.pools.amfleet1.ratio < 0.9,
  'Amfleet I ratio ' + over.s.pools.amfleet1.ratio.toFixed(2) + '; NER cost $' + route(b2.s, 'ner').q.cost.toFixed(1) + 'M -> $' + route(over.s, 'ner').q.cost.toFixed(1) + 'M');

// 17. the NEC timetable: four segments, service patterns, branch-train ends
var g0 = E.newGame('mech'); g0.inbox.forEach(function (e) { e.choice = 0; });
check('A new game starts at today\'s NEC timetable', Math.abs(E.necMarketK(g0, g0.levers, 'ner') - 1) < 1e-9 && Math.abs(E.necMarketK(g0, g0.levers, 'acela') - 1) < 1e-9 && g0.levers.routes.acela.rt === 16 && g0.levers.routes.ner.rt === 24);
var lvS = E.clone(g0.levers); lvS.nec.acela.NW += 2; lvS.nec.ner.NW -= 2;
var lvO = E.clone(g0.levers); lvO.nec.ner.NW += 6;
check('Trips can move between Acela and the Regional within the segment ceilings', E.validateLevers(g0, lvS).filter(function (e) { return e.indexOf('Decide') !== 0; }).length === 0 && E.validateLevers(g0, lvO).some(function (e) { return /Philadelphia/.test(e); }),
  (E.validateLevers(g0, lvO).filter(function (e) { return e.indexOf('Decide') !== 0; })[0] || 'not refused'));
check('Pattern totals set Acela and Regional round trips', E.validateLevers(g0, lvS) && lvS.routes.acela.rt === 18 && lvS.routes.ner.rt === 22);
var necDeal = 0;
for (var k2 = 0; k2 < 12 && !necDeal; k2++) {
  var gd = run(4, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'capacity', route: 'nec-pn', add: 2 }); }, 'nec' + k2);
  if (gd.s.slotCap['nec-pn'] > g0.slotCap['nec-pn']) necDeal = gd.s.slotCap['nec-pn'];
}
check('A segment capacity deal raises that segment\'s ceiling', necDeal === g0.slotCap['nec-pn'] + 2, g0.slotCap['nec-pn'] + ' -> ' + necDeal);
var mp = E.newGame('mega'); mp.megaprojects.forEach(function (m) { if (m.id === 'susquehanna') { m.phase2 = 1; m.spent = m.budget - 1; } }); mp.inbox.forEach(function (e) { e.choice = 0; });
var mp1 = E.resolveTurn(mp, E.clone(mp.levers));
check('The Susquehanna bridge adds two round trips to Washington–Philadelphia', mp1.slotCap['nec-wp'] === mp.slotCap['nec-wp'] + 2 && mp1.slotCap['nec-pn'] === mp.slotCap['nec-pn']);
check('Portal North starts finished, with nothing left to add', mp.megaprojects.some(function (m) { return m.id === 'portal' && m.done; }) && E.projectPc(mp) === 0);
var ks = E.newGame('ks'); ks.inbox.forEach(function (e) { e.choice = 0; });
var lvK = E.clone(ks.levers); E.setAlloc(ks, lvK, 'keystone', 'N', 4); var uK = E.necUse(ks, lvK), u0 = E.necUse(ks, ks.levers);
var fK = E.forecast(ks, lvK), f0 = E.forecast(ks, ks.levers), ks1 = E.resolveTurn(ks, lvK), ks0 = E.resolveTurn(ks, E.clone(ks.levers));
check('Cutting Keystones back to Philadelphia frees slots, loses riders, barely moves the Regional and costs with the states',
  Math.abs(uK['nec-pn'].total - (u0['nec-pn'].total - 5)) < 1e-6 && fK.keystone.riders < f0.keystone.riders * 0.8 && Math.abs(fK.ner.riders / f0.ner.riders - 1) < 0.002 && ks1.meters.states < ks0.meters.states,
  'Keystone ' + Math.round(f0.keystone.riders / 1000) + 'k -> ' + Math.round(fK.keystone.riders / 1000) + 'k, NER ' + Math.round(f0.ner.riders / 1000) + 'k -> ' + Math.round(fK.ner.riders / 1000) + 'k');
var lvC = E.clone(ks.levers); E.setAlloc(ks, lvC, 'crescent', 'B', 1); var uC = E.necUse(ks, lvC), fC = E.forecast(ks, lvC), ksC = E.resolveTurn(ks, lvC);
check('Extending the Crescent to Boston uses New York–Boston slots and adds riders and miles',
  uC['nec-hb'].ld === 1 && uC['nec-nh'].ld === 1 && fC.crescent.riders > f0.crescent.riders && route(ksC, 'crescent').miles === route(ks0, 'crescent').miles + 231);
var lvA = E.clone(ks.levers); lvA.nec.acela.BW -= 4; lvA.nec.acela.NW += 4; var ksA = E.resolveTurn(ks, lvA);
check('Shorter Acela patterns cost less and lose Boston riders', route(ksA, 'acela').q.cost < route(ks0, 'acela').q.cost && E.forecast(ks, lvA).acela.riders < f0.acela.riders);
// an older save with one shared NEC ceiling
var os = E.newGame('oldnec'); delete os.necSeg; delete os.necBase; ['nec-wp', 'nec-pn', 'nec-nh', 'nec-hb'].forEach(function (k) { delete os.slotCap[k]; }); os.slotCap.nec = 48; delete os.levers.nec;
os.inbox.forEach(function (e) { e.choice = 0; }); var os1 = E.resolveTurn(os, E.clone(os.levers));
check('Old saves split the shared NEC ceiling into segments', os1.slotCap['nec-wp'] === 62 && os1.slotCap.nec === undefined && os1.levers.nec && os1.levers.routes.acela.rt === 16);
var lvN = E.clone(ks.levers); E.setAlloc(ks, lvN, 'va-norfolk', 'N', 1); E.setAlloc(ks, lvN, 'va-norfolk', 'W', 1); var uN = E.necUse(ks, lvN);
check('A route\'s trains can be split among NEC ends', JSON.stringify(lvN.nec.alloc['va-norfolk']) === JSON.stringify({ B: 0, N: 1, W: 1 }) && Math.abs(uN['nec-hb'].state - u0['nec-hb'].state + 2) < 1e-6 && Math.abs(uN['nec-wp'].state - u0['nec-wp'].state + 1) < 1e-6, JSON.stringify(lvN.nec.alloc['va-norfolk']));
var lvR = E.clone(ks.levers); lvR.routes.keystone.rt = 16; E.necLevers(ks, lvR); var lvR2 = E.clone(ks.levers); lvR2.routes.keystone.rt = 10; E.necLevers(ks, lvR2);
check('Added Keystones end at Philadelphia; cut ones come from Philadelphia first', lvR.nec.alloc.keystone.N === 9 && lvR.nec.alloc.keystone.P === 7 && lvR2.nec.alloc.keystone.N === 9 && lvR2.nec.alloc.keystone.P === 1, JSON.stringify([lvR.nec.alloc.keystone, lvR2.nec.alloc.keystone]));
var ol = E.clone(ks.levers); ol.nec.split = { keystone: 9 }; ol.nec.ends = { crescent: 'W' }; delete ol.nec.alloc; E.necLevers(ks, ol);
check('Older saves keep their NEC ends', ol.nec.alloc.keystone.N === 9 && ol.nec.alloc.keystone.P === 4 && ol.nec.alloc.crescent.W === 1 && !ol.nec.split);
// Virginia after Long Bridge
var vb = run(1, null, 'lb').s; vb.inbox = [RW.events.make(vb, 'longBridge')]; vb.inbox[0].choice = 0; var vb1 = E.resolveTurn(vb, E.clone(vb.levers));
check('Long Bridge adds Virginia trains without breaking the NEC ceilings', vb1.levers.routes['va-richmond'].rt === 4 && vb1.levers.routes['va-newport-news'].rt === 3 && route(vb1, 'va-richmond').active && E.validateLevers(vb1, E.clone(vb1.levers)).filter(function (e) { return /NEC/.test(e); }).length === 0, 'Richmond ' + JSON.stringify(vb1.levers.nec.alloc['va-richmond']) + ', Newport News ' + vb1.levers.routes['va-newport-news'].rt);
var bp = E.projectDef('va-bristol'), bs = E.newGame('br');
check('The Bristol extension waits for Christiansburg', /Christiansburg|New River/.test(E.projectBlocked(bs, bp, 'plan')));

// 18. the pool check behind the car warning
var pcS = E.newGame('mech'), pcL = E.defaultLevers(pcS);
var pc0 = E.poolCheck(pcS, pcL).amfleet1.cover; pcL.routes.ner.cars += 2; var pc1 = E.poolCheck(pcS, pcL).amfleet1.cover;
check('Two more Northeast Regional cars overdraw the Amfleet I pool, and the check sees it', pc0 >= 1 && pc1 < 1, 'cover ' + pc0.toFixed(3) + ' -> ' + pc1.toFixed(3));

// 19. full games still run
var full = run(20, null, 'full');
check('A full default game finishes', !!full.s.over, full.s.over && full.s.over.reason);

// --- spare equipment count ---
(function () {
  var s = E.newGame('spare'), lv = E.clone(s.levers), a = E.poolCheck(s, lv).amfleet1;
  var ner = a.routes.filter(function (r) { return r.id === 'ner'; })[0];
  lv.routes.ner.cars += 1; var b = E.poolCheck(s, lv).amfleet1;
  check('Spare cars fall by what one more car per train takes', Math.abs((a.spare - b.spare) - ner.perCar) < 0.5 && a.spare > 0, a.spare.toFixed(1) + ' -> ' + b.spare.toFixed(1) + ', per car ' + ner.perCar.toFixed(1));
  check('A pool is short exactly when its spare count is negative', (b.spare < 0) === (b.cover < 1));
})();

// --- endless mode ---
(function () {
  function play(s, n) { for (var i = 0; i < n && !s.over; i++) { var lv = E.clone(s.levers); lv.initiatives = []; s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, lv); } return s; }
  var en = play(E.newGame('endless', { endless: true }), 21);
  check('Endless mode plays past 20 quarters', !en.over && en.turn === 21, 'turn ' + en.turn);
  check('Endless mode notes the end of the first term', en.terms && en.terms.length === 1 && en.terms[0].card.length > 0);
  var st = play(E.newGame('endless'), 20);
  check('A standard game still ends after 20 quarters', !!st.over && st.turn === 20);
  var en2 = play(E.newGame('endless', { endless: true }), 20);
  check('The term review card reaches the inbox', en2.inbox.some(function (e) { return e.id === 'termReview'; }));
  check('Grant requests keep coming every year', en2.inbox.some(function (e) { return e.id === 'grantRequest'; }));
  var rt = E.retire(en);
  check('Retiring ends the game', rt.over && rt.over.reason === 'retired' && !en.over);
  var fake = E.clone(st); fake.over = { reason: 'renewed', text: '' };
  var ce = E.continueEndless(fake);
  check('A renewed game can carry on in endless mode', !ce.over && ce.endless && ce.inbox.length > 0);
  var lab = E.clone(en); lab.labor = { status: 'settled', wage: 0.03, rules: 'none', settledTurn: lab.turn - 20 };
  var after = play(lab, 1);
  check('An expired labor contract reopens talks', after.labor.status === 'open');
})();

// --- assists and difficulty ---
(function () {
  var A = RW.assists, s = E.newGame('assist', { assists: { yield: 1, inventory: 1, crews: 1, maint: 1 } });
  var lv = E.clone(s.levers); A.apply(s, lv);
  var lv2 = E.clone(lv); A.apply(s, lv2);
  check('Assists give the same levers when run twice', JSON.stringify(lv) === JSON.stringify(lv2));
  var pcB = E.poolCheck(s, s.levers), pcA = E.poolCheck(s, lv);
  check('Auto inventory never leaves a pool shorter than it was', Object.keys(pcA).every(function (p) { return pcA[p].cover >= Math.min(1, pcB[p].cover) - 1e-9; }));
  var fc = E.forecast(s, s.levers), ok = true;
  s.routes.forEach(function (r) { if (!r.active || r.suspended || !fc[r.id]) return; var l = fc[r.id].demand / fc[r.id].cap, d = lv.routes[r.id].fare - s.levers.routes[r.id].fare;
    if (r.line !== 'LD' && ((l > 0.85 && d < 0) || (l < 0.5 && d > 0))) ok = false; });
  check('Auto yield raises fares on full trains and cuts them on empty ones', ok);
  var fA = E.forecast(s, lv), nB = 0, nA = 0; s.routes.forEach(function (r) { if (fc[r.id] && fA[r.id]) { nB += fc[r.id].net; nA += fA[r.id].net; } });
  check('Assisted levers forecast a better route result', nA > nB, Math.round(nB) + ' -> ' + Math.round(nA));
  var short = E.newGame('assist'); short.crafts.engineers.staff -= 200;
  var lh = E.clone(short.levers); short.assists = { crews: 1 }; A.apply(short, lh);
  check('Auto crew hiring hires more when a craft is short', lh.hiring.engineers > short.levers.hiring.engineers, short.levers.hiring.engineers + ' -> ' + lh.hiring.engineers);
  var worn = E.newGame('assist'); worn.pools.amfleet1.condition = 0.8; worn.assists = { maint: 1 };
  var lm = E.clone(worn.levers); A.apply(worn, lm);
  check('Auto maintenance runs high overhauls on a worn pool', lm.overhaul.amfleet1 === 'high' && lm.overhaul.slCoach === 'normal');
  var g = run(2, null, 'assist'); check('A game with no assists records none', !Object.keys(g.s.assistsUsed || {}).length);
  var ga = E.newGame('assist', { assists: { yield: 1 } }); var lva = E.clone(ga.levers); ga.inbox.forEach(function (e) { e.choice = 0; }); A.apply(ga, lva); ga = E.resolveTurn(ga, lva);
  check('Assists used are recorded for the report', ga.assistsUsed.yield === 1 && !ga.assistsUsed.inventory);
  var so = E.newGame('assist', { assists: { yield: 1, inventory: 1, crews: 1, maint: 1 } }), lo = E.clone(so.levers);
  lo.routes.ner.fare = -7; lo.routes.ner.cars = 9; lo.hiring.engineers = 11; lo.mine = { 'fare:ner': 1, 'cars:ner': 1, 'hiring:engineers': 1 };
  A.apply(so, lo);
  check('Assists leave settings the player made by hand alone', lo.routes.ner.fare === -7 && lo.routes.ner.cars === 9 && lo.hiring.engineers === 11);
  var chs = A.changes(so, lo);
  check('The change list covers assisted settings and skips the player\'s', chs.length > 0 && !chs.some(function (c) { return c.key === 'fare:ner' || c.key === 'hiring:engineers'; }) && chs.some(function (c) { return c.key === 'hiring:conductors'; }), chs.length + ' changes');
  var rx = E.newGame('d', { difficulty: 'relaxed' }), hd = E.newGame('d', { difficulty: 'hard' }), sd = E.newGame('d');
  check('Difficulty sets starting confidence and plan', rx.bc > sd.bc && hd.bc < sd.bc && rx.plan.result < sd.plan.result && hd.plan.result > sd.plan.result);
  check('Unknown difficulty falls back to Standard', E.newGame('d', { difficulty: 'nope' }).difficulty === 'standard');
})();

// new routes (Connects US and Corridor ID projects)
(function () {
  var s0 = E.newGame('nr');
  check('Every new-route project has state, and new routes start inactive', RW.data.newRoutes.every(function (pj) { return s0.projects[pj.id] && !s0.projects[pj.id].na; }) &&
    RW.data.newRoutes.filter(function (pj) { return pj.kind === 'new'; }).every(function (pj) { var r = route(s0, pj.id); return r && !r.active && r.R0 > 0 && r.y0 > 0 && r.cost0 > 0; }));
  check('Every project cites known sources', RW.data.newRoutes.every(function (pj) { return pj.src.every(function (k) { return k === 'est' || RW.data.sources[k]; }); }));
  // the Christiansburg extension is under construction and opens on schedule (it can slip a quarter or two)
  var r1 = run(6, null, 'nr').s, roa = route(r1, 'va-roanoke');
  check('The New River Valley extension opens and lengthens the route', r1.projects.nrv.open && roa.miles === 245 + 38 && roa.extGain > 0, 'opened ' + r1.projects.nrv.openedTurn);
  // the starting quarters carry no new route
  var b4 = run(4, null, 'nr').s;
  check('No new route runs in the first year without action', b4.routes.filter(function (r) { return r.newRoute && r.active; }).length === 0);
  // paying for a plan finishes it in three quarters
  var rp = run(4, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'nrPlan', project: 'scranton' }); }, 'nr').s;
  check('A paid service plan finishes in three quarters', rp.projects.scranton.gates.plan);
  // host talks need a finished plan
  var rh = run(3, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'nrHost', project: 'phx-tucson' }); }, 'nr').s;
  check('Host talks cannot start before the plan is done', !rh.projects['phx-tucson'].pending.host && !rh.projects['phx-tucson'].gates.host);
  // offering money raises the odds; an Amtrak share raises funding odds; a paused Corridor ID lowers them
  var pjq = E.projectDef('quad-cities'), pjb = E.projectDef('br-nola');
  check('Offering track money raises host odds', E.hostChance(s0, pjq, 1) > E.hostChance(s0, pjq, 0));
  var f0 = E.fundChance(s0, pjb, 0), f5 = E.fundChance(s0, pjb, 0.5);
  s0.corridor.paused = false; var fOn = E.fundChance(s0, pjb, 0); s0.corridor.paused = true;
  check('An Amtrak share raises funding odds; the Corridor ID pause lowers them', f5 > f0 && fOn > f0);
  // force a project through: all gates passed, it builds, opens, ramps up and gets sponsor cars
  var s = E.newGame('nr2');
  s.projects['br-nola'].gates.fund = true;
  for (var t = 0; t < 14 && !s.over; t++) { var lv = E.clone(s.levers); s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, lv); }
  var br = route(s, 'br-nola'), bought = s.pools.amfleet1.parts.filter(function (pt) { return pt.id === 'nr-br-nola'; })[0];
  check('A fully funded project builds and opens', s.projects['br-nola'].open && br.active && br.q && br.q.riders > 0, 'opened ' + s.projects['br-nola'].openedTurn + ', riders ' + (br.q ? Math.round(br.q.riders) : 0));
  check('The sponsor buys cars for its new route', bought && bought.units > 0, bought ? bought.units + ' car-equivalents' : 'none');
  check('Riders build up after opening', E.rampMult({ turn: br.openedTurn }, br) < E.rampMult({ turn: br.openedTurn + 8 }, br) && E.rampMult({ turn: br.openedTurn + 8 }, br) === 1);
  // a daily long-distance project raises the ceiling and the timetable
  var sd = E.newGame('nr3');
  sd.projects['daily-cardinal'].gates.host = true;
  for (var t2 = 0; t2 < 6; t2++) { var lv2 = E.clone(sd.levers); sd.inbox.forEach(function (e) { e.choice = 0; }); sd = E.resolveTurn(sd, lv2); }
  check('The daily Cardinal runs daily once open', sd.projects['daily-cardinal'].open && route(sd, 'cardinal').rt === 1 && E.validateLevers(sd, E.clone(sd.levers)).filter(function (e) { return e.indexOf('Decide') !== 0; }).length === 0);
  // a second Corridor ID round: passed-over Connects US routes wait for it, then use the same gates
  var r2d = RW.data.newRoutes.filter(function (pj) { return pj.round2; });
  check('Passed-over routes start dormant and cannot be planned', r2d.length >= 8 && r2d.every(function (pj) { return s0.projects[pj.id].dormant && E.projectBlocked(s0, pj, 'plan'); }));
  var rz = run(8, null, 'r2a').s;
  check('Without lobbying, passed-over routes stay dormant', r2d.every(function (pj) { return rz.projects[pj.id].dormant && !rz.projects[pj.id].gates.plan; }));
  var rq = run(1, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'cidRound2' }); }, 'r2b').s;
  check('Lobbying for a second round waits for an answer', rq.corridor.round2.pending && !rq.corridor.round2.open);
  var sm = E.newGame('r2c'); sm.meters.usdot = 80; sm.meters.approps = 80; sm.meters.authorizers = 80; var cHi = E.round2Chance(sm);
  sm.meters.usdot = 30; sm.meters.approps = 30; sm.meters.authorizers = 30;
  check('Better relations raise second-round odds', cHi > E.round2Chance(sm) + 0.2, E.round2Chance(sm).toFixed(2) + ' to ' + cHi.toFixed(2));
  var so = E.newGame('r2d'); so.corridor.round2.pending = { resolveTurn: 1, chance: 1 };
  var lvo = E.clone(so.levers); so.inbox.forEach(function (e) { e.choice = 0; }); so = E.resolveTurn(so, lvo);
  check('A successful round wakes the passed-over routes and restarts the program', so.corridor.round2.open && !so.corridor.paused && r2d.every(function (pj) { return !so.projects[pj.id].dormant; }) && !E.projectBlocked(so, E.projectDef('allentown'), 'plan'));
  var sf = E.newGame('r2e'); sf.corridor.round2.pending = { resolveTurn: 1, chance: 0 }; var au = sf.meters.authorizers;
  var lvf = E.clone(sf.levers); sf.inbox.forEach(function (e) { e.choice = 0; }); sf = E.resolveTurn(sf, lvf);
  check('A refusal makes you wait and costs with authorizers', !sf.corridor.round2.open && E.round2Blocked(sf) && sf.corridor.round2.retry > sf.turn && sf.meters.authorizers < au + 3);
  // once open, a passed-over route goes through plan, host and funding like any other
  so.projects['allentown'].gates = { plan: true, host: true, fund: true };
  for (var t3 = 0; t3 < 14 && !so.over; t3++) { var lv3 = E.clone(so.levers); so.inbox.forEach(function (e) { e.choice = 0; }); so = E.resolveTurn(so, lv3); }
  check('A passed-over route opens through the usual gates', so.projects.allentown.open && route(so, 'allentown').active, 'opened ' + so.projects.allentown.openedTurn);
  // a save from before the second round gains the new projects (marked unusable, as no route object exists)
  var old = E.newGame('r2f'); RW.data.newRoutes.filter(function (pj) { return pj.round2; }).forEach(function (pj) { delete old.projects[pj.id]; }); delete old.corridor.round2;
  old.routes = old.routes.filter(function (r) { return r.id !== 'la-vegas'; }); E.ensureProjects(old);
  var lvRef = route(E.newGame('r2f'), 'la-vegas');
  check('Old saves gain second-round routes and projects', old.corridor.round2 && !old.projects['la-vegas'].na && old.projects['la-vegas'].dormant && route(old, 'la-vegas') && route(old, 'la-vegas').y0 === lvRef.y0 && !route(old, 'la-vegas').active);
  var old2 = E.newGame('r2g'); old2.routes = old2.routes.filter(function (r) { return r.id !== 'allentown'; }); old2.projects.allentown.na = true; E.ensureProjects(old2);
  check('Saves opened during the first release are repaired too', !old2.projects.allentown.na && route(old2, 'allentown'));
})();

// equipment orders in tranches, and keeping old equipment
(function () {
  function units(s, pool, id) { return s.pools[pool].parts.filter(function (p) { return p.id === id; }).reduce(function (a, p) { return a + p.units; }, 0); }
  function play(n, tweak) { return run(n, tweak, 'ord').s; }
  var one = play(1, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'order', kind: 'airoOption', tranches: 1 }); });
  var three = play(1, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'order', kind: 'airoOption', tranches: 3 }); });
  var p1 = one.pools.amfleet1.parts.filter(function (p) { return p.orderKind === 'airoOption'; })[0], p3 = three.pools.amfleet1.parts.filter(function (p) { return p.orderKind === 'airoOption'; })[0];
  check('An order can be placed in several tranches', p1.target === 10 && p3.target === 30 && three.orders[0].total === 3 * one.orders[0].total, p1.target + ' vs ' + p3.target + ' sets');
  check('Bigger orders deliver faster, up to twice the rate', p3.perQuarter === 2 * p1.perQuarter);
  check('Tranches beyond the limit are capped', play(1, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'order', kind: 'acelaOption', tranches: 9 }); }).pools.acela2.parts.filter(function (p) { return p.orderKind === 'acelaOption'; })[0].target === 20);
  check('A second order of the same kind waits until the first is delivered', E.orderOpen(one, 'airoOption') && one.orders.length === 1);
  // cars for the state-owned pool, co-funded or bought outright
  var sco = play(1, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'stateCarsCo', tranches: 2 }); });
  var sfu = play(1, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'stateCarsFull', tranches: 2 }); });
  var pco = sco.pools.state.parts.filter(function (p) { return p.orderKind === 'stateCars'; })[0], pfu = sfu.pools.state.parts.filter(function (p) { return p.orderKind === 'stateCars'; })[0];
  check('State cars can be ordered co-funded or outright', pco && pfu && pco.target === 20 && pfu.target === 20, (pco ? pco.target : 0) + ' and ' + (pfu ? pfu.target : 0) + ' cars');
  check('Co-funding halves Amtrak\'s cost and costs political capital; buying outright costs none', sco.orders[0].total * 2 === sfu.orders[0].total && RW.initiatives.stateCarsCo.pc > 0 && RW.initiatives.stateCarsFull.pc === 0, '$' + sco.orders[0].total + 'M vs $' + sfu.orders[0].total + 'M');
  var sdel = play(14, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'stateCarsFull', tranches: 1 }); });
  check('Ordered state cars arrive, shared among the states\' fleets', ['state', 'stateCA'].every(function (id) { return sdel.pools[id].parts.filter(function (p) { return p.orderKind === 'stateCars'; })[0].units === 10; }));
  var poor = E.newGame('ord'); poor.meters.states = 30; var lvp = E.clone(poor.levers); lvp.initiatives.push({ type: 'stateCarsCo', tranches: 1 }); poor.inbox.forEach(function (e) { e.choice = 0; });
  check('States on poor terms will not co-fund', E.resolveTurn(poor, lvp).orders.length === 0);
  // keep old Amfleet I cars as Airo sets arrive
  var kept = play(14, function (s, lv) { lv.keepOld = { amfleet1: 1000, dieselLoco: 1000 }; });
  var norm = play(14);
  check('Keeping old equipment stops the retirements', units(kept, 'amfleet1', 'amfleet') > units(norm, 'amfleet1', 'amfleet') && kept.keptOld.amfleet1 > 0 && units(kept, 'dieselLoco', 'p42') > units(norm, 'dieselLoco', 'p42'),
    'Amfleet I ' + units(kept, 'amfleet1', 'amfleet') + ' vs ' + units(norm, 'amfleet1', 'amfleet') + ', P42 ' + units(kept, 'dieselLoco', 'p42') + ' vs ' + units(norm, 'dieselLoco', 'p42'));
  var capped = play(14, function (s, lv) { lv.keepOld = { amfleet1: 50 }; });
  check('Keeping a set number holds exactly that many', capped.keptOld.amfleet1 === 50 && units(capped, 'amfleet1', 'amfleet') === units(norm, 'amfleet1', 'amfleet') + 50, 'kept ' + capped.keptOld.amfleet1);
  var lower = E.clone(kept), lvl = E.clone(lower.levers); lvl.keepOld = { amfleet1: 20, dieselLoco: 1000 }; lower.inbox.forEach(function (e) { e.choice = 0; });
  lower = E.resolveTurn(lower, lvl);
  check('Lowering the number retires the extra units', lower.keptOld.amfleet1 === 20, 'kept ' + lower.keptOld.amfleet1);
  check('Kept old equipment costs money each quarter', E.keptOldCost(kept) > 0, '$' + E.keptOldCost(kept).toFixed(1) + 'M a quarter');
  var back = E.clone(kept), lvb = E.clone(back.levers); lvb.keepOld = {}; back.inbox.forEach(function (e) { e.choice = 0; });
  back = E.resolveTurn(back, lvb);
  check('Keeping none retires the kept units', !back.keptOld.amfleet1 && units(back, 'amfleet1', 'amfleet') <= units(norm, 'amfleet1', 'amfleet') + 1, 'Amfleet I ' + units(back, 'amfleet1', 'amfleet'));
})();

// financing: bonds, RRIF loans and operating leases
(function () {
  function step(s, its) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  var a0 = E.newGame('fin'), b0 = E.clone(a0);
  var a1 = step(a0), b1 = step(b0, [{ type: 'bond', amount: 500 }]);
  check('Bonds add cash to working capital and leave the operating result alone', b1.money.reserve > a1.money.reserve + 450 && Math.abs(b1.history[0].result - a1.history[0].result) < 1e-6 && b1.debts.length === 1,
    'reserve ' + Math.round(a1.money.reserve) + ' -> ' + Math.round(b1.money.reserve));
  var a2 = step(a1), b2 = step(b1);
  check('Bond payments come out of working capital each quarter', b2.history[1].debtService.principal > 12 && b2.history[1].debtService.interest > 5 && b2.debts[0].balance < 500,
    'paid ' + (b2.history[1].debtService.principal + b2.history[1].debtService.interest).toFixed(1));
  check('Bonds sour appropriators', b1.meters.approps < a1.meters.approps);
  var big = E.newGame('fin'); E.addDebt(big, 'bond', 3900, 0.05, 40);
  check('Borrowing stops at the debt limit', step(big, [{ type: 'bond', amount: 250 }]).debts.length === 1);
  check('Rates rise with debt already owed', E.bondRate(big) > E.bondRate(E.newGame('fin')));
  // RRIF: decided after two quarters; capital only
  var r = E.newGame('fin'); r.meters.usdot = 100;
  r = step(r, [{ type: 'rrif', amount: 1000 }]); r = step(r);
  check('An approved RRIF loan becomes capital-only money', (r.debts.length === 1 && r.debts[0].kind === 'rrif') || r.flags.rrifRetry > 0, r.debts.length ? 'approved, RRIF money ' + Math.round(r.money.rrif) : 'refused');
  // leases: small payment now, quarterly cost once units arrive
  var c = E.newGame('fin'), l = E.clone(c);
  c = step(c, [{ type: 'order', kind: 'alc42Option', tranches: 1 }]); l = step(l, [{ type: 'order', kind: 'alc42Option', tranches: 1, finance: 'lease' }]);
  check('A leased order costs less up front', l.money.reserve + l.money.nn + l.money.nec + l.money.iija > c.money.reserve + c.money.nn + c.money.nec + c.money.iija);
  for (var t = 0; t < 7; t++) l = step(l);
  check('Leased units carry a quarterly lease payment in operating costs', l.history[l.history.length - 1].equipLease > 0 && E.equipLeaseCost(l) > 0, '$' + E.equipLeaseCost(l).toFixed(1) + 'M a quarter');
})();

// working capital: grant reprogramming and real estate
(function () {
  function step(s, its) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  var a = E.newGame('wc'), b = E.clone(a); b.meters.approps = 100;
  a = step(a); b = step(b, [{ type: 'reprogram', amount: 500 }]);
  var ok = b.reprogramOwed > 0;
  check('A reprogramming request is answered by the end of the quarter', !b.reprogramPending && (ok || b.flags.reprogramRetry > 0));
  check('Approved reprogramming adds working capital at once', !ok || b.money.reserve > a.money.reserve + 400, ok ? 'reserve ' + Math.round(a.money.reserve) + ' -> ' + Math.round(b.money.reserve) : 'refused (chance ' + b.flags.reprogramRetry + ')');
  var owed = b.reprogramOwed; b = step(b);
  check('Reprogrammed money is taken back from later grants', !ok || b.reprogramOwed < owed, ok ? 'owed ' + Math.round(owed) + ' -> ' + Math.round(b.reprogramOwed) : '');
  var sl = E.newGame('wc'), ls = E.clone(sl);
  var s1 = step(sl, [{ type: 'realEstate', property: 'sunnyside', deal: 'sell' }]), s0 = step(E.clone(ls));
  check('Selling property puts cash in working capital', s1.money.reserve > s0.money.reserve + 350 && s1.property.sunnyside.deal === 'sell');
  check('A property can be used only once', step(s1, [{ type: 'realEstate', property: 'sunnyside', deal: 'lease' }]).property.sunnyside.deal === 'sell');
  var le = step(E.newGame('wc'), [{ type: 'realEstate', property: 'cus', deal: 'lease' }]);
  check('A lease pays nothing at first', E.realEstateIncome(le) === 0);
  le = step(step(le));
  check('A lease then pays every quarter', E.realEstateIncome(le) > 4, '$' + E.realEstateIncome(le).toFixed(1) + 'M a quarter');
})();

// new orders and baseline fixes from player feedback
(function () {
  function step(s, its) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  var s = step(E.newGame('ord2'), [{ type: 'order', kind: 'ldSupport', tranches: 1 }, { type: 'order', kind: 'acs64Option', tranches: 1 }, { type: 'order', kind: 'ldSleeper', tranches: 2 }]);
  check('Long-distance diner and baggage cars can be ordered', E.orderOpen(s, 'ldSupport'));
  check('Viewliner sleepers can be ordered', E.orderOpen(s, 'ldSleeper'));
  check('More ACS-64 locomotives can be ordered', E.orderOpen(s, 'acs64Option'));
  var mp = RW.data.megaprojects.filter(function (m) { return m.benefit && m.benefit.necSlots; }).map(function (m) { return m.id; });
  // follow-on orders and production lines
  var f = step(E.newGame('fo'), [{ type: 'order', kind: 'alc42Option', tranches: 1 }]);
  var f2 = step(E.clone(f), [{ type: 'order', kind: 'alc42Option', tranches: 1 }]);
  check('A follow-on order waits until the current one is nearly done', f2.orders.filter(function (o) { return o.kind === 'alc42Option'; }).length === 1, E.orderLeftQ(f, 'alc42Option') + ' quarters left');
  var g = f; for (var i = 0; i < 9 && E.orderBlocked(g, 'alc42Option'); i++) g = step(g);
  var left = E.orderLeftQ(g, 'alc42Option');
  g = step(g, [{ type: 'order', kind: 'alc42Option', tranches: 1 }]);
  var os = g.orders.filter(function (o) { return o.kind === 'alc42Option'; });
  check('Then a follow-on can be placed, delivering after the first', os.length === 2 && os[1].first >= os[0].first, left + ' quarters left when placed; second starts ' + E.turnInfo(os[1].first).label);
  function airoBy(n, tweak) { var s = E.newGame('line'); for (var i = 0; i < n; i++) s = step(s, i === 0 ? tweak : []); return s.pools.amfleet1.parts.filter(function (p) { return p.id === 'airoDual'; })[0].units; }
  var base = airoBy(12), fast = airoBy(12, [{ type: 'lineExpand', line: 'siemensCorridor' }]);
  check('Expanding a production line speeds deliveries', fast > base, 'Airo NEC sets after 12 quarters ' + base + ' -> ' + fast);
  // historic dome cars
  var d0 = E.newGame('dome'), d1 = E.clone(d0);
  var dn = step(d1, [{ type: 'dome', route: 'empire-builder' }]), dx = step(d0);
  check('Dome cars cost money and annoy Congress', dn.meters.authorizers < dx.meters.authorizers && dn.meters.riders > dx.meters.riders && !!dn.domes['empire-builder']);
  var rn = 0, rx = 0; for (var i = 0; i < 4; i++) { dn = step(dn); dx = step(dx); rn += route(dn, 'empire-builder').q.demand; rx += route(dx, 'empire-builder').q.demand; }
  check('Dome cars lift long-distance demand a little', rn > rx * 1.01 && rn < rx * 1.06, (100 * (rn / rx - 1)).toFixed(1) + '%');
  var dm = E.newGame('dome'); dm = step(dm, [{ type: 'dome', route: 'empire-builder' }, { type: 'dome', route: 'california-zephyr' }, { type: 'dome', route: 'southwest-chief' }, { type: 'dome', route: 'coast-starlight' }]);
  check('The stock of dome cars runs out', Object.keys(dm.domes).length === 3);
  // a failed private operator's cars
  var po = E.newGame('po'), lvp = E.clone(po.levers); po.inbox = [RW.events.make ? RW.events.make(po, 'privateOp') : null].filter(Boolean);
  if (po.inbox.length) {
    po.inbox[0].choice = 0; var stAll = function () { return E.sum(['state', 'stateCA', 'stateNC'], function (id) { return E.sum(po.pools[id].parts, function (p) { return p.units; }); }); }, st0 = stAll();
    po = E.resolveTurn(po, lvp); po = step(po);
    check('Buying a failed operator\'s cars adds them to the state fleet', stAll() >= st0 + 40);
  }
  // the player picks the state fleet: each fleet has an "all" and a "half" choice, then pass
  ['stateCA', 'stateNC'].forEach(function (id) {
    var v = E.newGame('pofleet'), e = RW.events.make(v, 'privateOp'), i = e.ctx.fleets.indexOf(id); if (i < 0) return;
    e.choice = 2 * i + 1; v.inbox = [e]; v = E.resolveTurn(v, E.clone(v.levers));
    check('Half a failed operator\'s cars go to the fleet picked (' + id + ')', v.pools[id].parts.some(function (p) { return p.id === 'ventureBought' && p.target === 20; }));
  });
  var vp = E.newGame('popass'), ep = RW.events.make(vp, 'privateOp'); ep.choice = ep.choices.length - 1; vp.inbox = [ep]; vp = E.resolveTurn(vp, E.clone(vp.levers));
  check('Passing on the cars buys none', vp.flags.privateOpBought === undefined);
  var vo = E.newGame('poold'), eo = RW.events.make(vo, 'privateOp'); eo.ctx = {}; eo.choices = eo.choices.slice(0, 2).concat(eo.choices.slice(-1)); eo.choice = 2; vo.inbox = [eo]; vo = E.resolveTurn(vo, E.clone(vo.levers));
  check('A card waiting in an older save still passes on its third choice', vo.flags.privateOpBought === undefined);
  // auto inventory: locks, long trains, and full trains
  var A = RW.assists, full = E.newGame('fullcars', { assists: { inventory: 1 }, endless: true }); full.demandIndex *= 1.7; full.pools.amfleet1.parts.forEach(function (p) { p.units *= 2; });
  var lk = E.clone(full.levers); lk.carLock = { 'keystone': 1 }; A.apply(full, lk);
  check('A locked route keeps its cars, and others still change', lk.routes.keystone.cars === full.levers.routes.keystone.cars && A.changes(full, lk).some(function (c) { return c.assist === 'inventory'; }));
  full.inbox.forEach(function (e) { e.choice = 0; }); full = E.resolveTurn(full, lk); check('A car lock carries over to the next quarter', full.levers.carLock && full.levers.carLock.keystone === 1);
  var fl = E.newGame('fullcars', { assists: { inventory: 1 }, endless: true }), x = fl.levers.routes['empire-south'], r0 = fl.routes.filter(function (r) { return r.id === 'empire-south'; })[0]; fl.demandIndex *= 2.5; fl.pools.amfleet1.parts.forEach(function (p) { p.units *= 2; }); x.cars = r0.cars0 + 3;
  fl.inbox.forEach(function (e) { e.choice = 0; }); fl = E.resolveTurn(fl, E.clone(fl.levers)); var lf = E.clone(fl.levers); A.apply(fl, lf);
  check('Auto inventory can lengthen a full train past three added cars', lf.routes['empire-south'].cars === r0.cars0 + 4, 'cars ' + lf.routes['empire-south'].cars);
  [false, true].forEach(function (m) {
    var c = E.newGame('conn', { tripModel: m }); c.inbox.forEach(function (e) { e.choice = 0; }); c = E.resolveTurn(c, E.clone(c.levers));
    check('Riders who change trains are counted' + (m ? ' (trip model)' : ''), c.last.connect.now > 3e5 && Math.abs(c.last.connect.now / c.last.connect.was - 1) < 0.35, JSON.stringify(c.last.connect));
  });
  check('NEC megaprojects add NEC round trips when done', mp.length >= 5, mp.join(', '));
})();

// special initiatives and the charter program
(function () {
  function step(s, its, tweak) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); if (tweak) tweak(lv); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  function anc(s) { var h = s.history[s.history.length - 1]; return h; }
  // excursion: set up in Q2 FY27 (fq 2), the foliage train runs in fq 1 (Oct-Dec) = turn 3
  var a = E.newGame('sp'), b = E.clone(a);
  b = step(b, [{ type: 'excursion', train: 'foliage' }]); a = step(a);
  for (var i = 0; i < 3; i++) { a = step(a); b = step(b); }
  check('An excursion runs in its season and borrows cars', b.excursions.foliage && b.pools.amfleet1.supply < a.pools.amfleet1.supply, 'Amfleet supply ' + Math.round(a.pools.amfleet1.supply) + ' -> ' + Math.round(b.pools.amfleet1.supply));
  // fare sale: more riders, worse OTP this quarter
  var f0 = E.newGame('sp'), f1 = E.clone(f0);
  f0 = step(f0); f1 = step(f1, [{ type: 'fareSale' }]);
  var r0 = E.sum(f0.routes, function (r) { return r.q ? r.q.riders : 0; }), r1 = E.sum(f1.routes, function (r) { return r.q ? r.q.riders : 0; });
  check('A fare sale brings more riders that quarter', r1 > r0 * 1.03, (100 * (r1 / r0 - 1)).toFixed(1) + '%');
  check('Fare sales cannot run every quarter', step(f1, [{ type: 'fareSale' }]).shocks.filter(function (x) { return x.type === 'yield' && x.value < 0; }).length <= 1);
  // naming rights
  var n0 = E.newGame('sp'), n1 = E.clone(n0);
  n0 = step(n0); n1 = step(n1, [{ type: 'naming', station: 'nyp' }]);
  check('Naming rights put cash in working capital and annoy states', n1.money.reserve > n0.money.reserve + 120 && n1.meters.states < n0.meters.states);
  // 110 mph pilot (retired from the cards; older games' queued pilots still resolve)
  check('The 110 mph pilot is no longer offered as a card', RW.initiatives.hsr.group === 'Retired');
  var h = step(E.newGame('sp'), [{ type: 'hsr', segment: 'hartford' }]);
  var ok = h.hsr.hartford;
  check('A 110 mph pilot gets an answer at the end of the quarter', !!ok || h.flags.hsrRetry_hartford > 0);
  if (ok) {
    var hx = E.newGame('sp'); hx = step(hx);
    for (var j = 0; j < 8; j++) { h = step(h); hx = step(hx); }
    var hr = E.sum(h.routes.filter(function (r) { return r.id === 'hartford'; }), function (r) { return r.q.demand; }), hb = E.sum(hx.routes.filter(function (r) { return r.id === 'hartford'; }), function (r) { return r.q.demand; });
    check('Faster trains bring more riders once built', hr > hb * 1.03, (100 * (hr / hb - 1)).toFixed(1) + '%');
  }
  // overnight sleeper takes Viewliner sleepers
  var o0 = E.newGame('sp'), o1 = E.clone(o0);
  o1 = step(o1, [{ type: 'nightSleeper' }]); o0 = step(o0); o0 = step(step(o0)); o1 = step(step(o1));
  check('The overnight sleeper uses Viewliner sleepers', o1.pools.vlSleeper.supply < o0.pools.vlSleeper.supply - 3);
  // ride-along changes congressional meters one way or the other
  var ra0 = E.newGame('sp'), ra1 = E.clone(ra0);
  ra0 = step(ra0); ra1 = step(ra1, [{ type: 'rideAlong', route: 'acela' }]);
  check('A congressional ride moves authorizers', Math.abs(ra1.meters.authorizers - ra0.meters.authorizers) >= 2, (ra1.meters.authorizers - ra0.meters.authorizers).toFixed(1));
  // charter program
  var c0 = E.newGame('sp'), c1 = E.clone(c0);
  c0 = step(c0); c1 = step(c1, [], function (lv) { lv.charter = 'suspended'; });
  var ld = function (s) { var rs = s.routes.filter(function (r) { return r.line === 'LD' && r.q; }); return E.sum(rs, function (r) { return r.q.otp; }) / rs.length; };
  check('Suspending charters lifts long-distance OTP a little', ld(c1) > ld(c0), ld(c0).toFixed(2) + ' -> ' + ld(c1).toFixed(2));
  check('Suspending charters costs revenue and goodwill', c1.meters.authorizers < c0.meters.authorizers && E.specialsMoney(c1, { charter: 'suspended' }, 0).rev < E.specialsMoney(c0, { charter: 'standard' }, 0).rev);
  check('The national parks partnership is an initiative', !!RW.initiatives.prog_parks);
})();

// feedback round 2
(function () {
  function step(s, its, tweak) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); if (tweak) tweak(lv); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  // yield assist leaves a +20% fare alone when trains are full
  var g = E.newGame('y2', { assists: { yield: 1 } }); var lv = E.clone(g.levers); lv.routes.acela.fare = 20; g.levers = lv;
  var lv2 = E.clone(g.levers); RW.assists.apply(g, lv2);
  check('The yield assist does not pull a higher fare back to +15%', lv2.routes.acela.fare >= 15 && (lv2.routes.acela.fare >= 20 || E.forecast(g, lv2).acela.demand / E.forecast(g, lv2).acela.cap < 0.85), 'Acela fare ' + lv2.routes.acela.fare);
  // load targets: a high sleeper target stops the assist dropping sleepers
  var a = E.newGame('lt', { assists: { inventory: 1 } }), la = E.clone(a.levers), lb = E.clone(a.levers); la.loadTarget = { seat: 75, sleeper: 95 }; lb.loadTarget = { seat: 75, sleeper: 55 };
  RW.assists.apply(a, la); RW.assists.apply(a, lb);
  var sl = function (l) { return E.sum(a.routes.filter(function (r) { return r.line === 'LD'; }), function (r) { return +l.routes[r.id].sleepers || 0; }); };
  check('A lower sleeper load target keeps more sleepers on', sl(lb) > sl(la), sl(la) + ' vs ' + sl(lb));
  // order extension
  var o = step(E.newGame('ox'), [{ type: 'order', kind: 'alc42Option', tranches: 1 }]);
  var tgt0 = o.pools.dieselLoco.parts.filter(function (p) { return p.orderKind === 'alc42Option'; })[0].target;
  o = step(o, [{ type: 'orderExtend', kind: 'alc42Option', tranches: 2 }]);
  check('Extending an order adds to it without a new order', o.pools.dieselLoco.parts.filter(function (p) { return p.orderKind === 'alc42Option'; })[0].target === tgt0 + 50 && o.orders.filter(function (x) { return x.kind === 'alc42Option'; }).length === 1);
  // Acela lengthening
  var ac = step(E.newGame('al'), [{ type: 'acelaLengthen', sets: 4 }]);
  var seats0 = ac.pools.acela2.seats;
  for (var i = 0; i < 6; i++) ac = step(ac);
  var long = ac.pools.acela2.parts.filter(function (p) { return p.id === 'nextgen12'; })[0];
  check('Lengthened Acela sets carry more seats', long && long.units === 4 && ac.acelaConv.done === 4, long ? long.units + ' sets' : 'none');
  // phase-out needs an order and keeps Superliners out of the crisis test
  var p0 = step(E.newGame('po2'), [{ type: 'phaseOut' }]);
  check('A phase-out needs new long-distance cars on order', !p0.phaseOut);
  var p1 = step(step(E.newGame('po2'), [{ type: 'order', kind: 'ldFleet', tranches: 1 }]), [{ type: 'phaseOut' }]);
  check('Then Superliners leave the fleet crisis test', !!p1.phaseOut && E.phasedOut(p1, 'slCoach'));
  // President's request varies
  var reqs = {}; for (var k = 0; k < 30; k++) { var s = E.newGame('pr' + k); var c = s.inbox.filter(function (e) { return e.id === 'grantRequest'; })[0]; if (c) reqs[c.ctx.pres < 0 ? 'cut' : 'up'] = 1; }
  check('Before 2029 the President asks for a cut', reqs.cut && !reqs.up);
  // marketing kept running renews itself
  var m = step(E.newGame('mk'), [{ type: 'prog_adLeisure' }], function (l) { l.programKeep = { adLeisure: true }; });
  for (var q = 0; q < 8; q++) m = step(m);
  check('A program kept running renews itself', m.programs.filter(function (pg) { return pg.id === 'adLeisure'; }).length >= 2);
  // VIA order event places an order
  var v = E.newGame('via'); v.inbox = [RW.events.make(v, 'viaOrder')]; v.inbox[0].choice = 0; v = E.resolveTurn(v, E.clone(v.levers));
  check('Joining VIA Rail\'s order places a long-distance car order', v.orders.some(function (x) { return x.kind === 'viaFleet'; }));
  // ADA tiers
  var d1 = E.newGame('ada'); d1.ada = 96; var c1 = RW.events.make(d1, 'adaDeadline');
  check('Missing the ADA goal narrowly is not punished like missing it badly', /substantially/.test(c1.body));
})();

// feedback round 3: hiring ceiling, union odds, ambitious request, cars per added car, retiring surplus, money flow
(function () {
  var s = E.newGame('fb3'); var c = s.crafts.mechanical; c.staff = 25000; c.required = 25000;
  check('Big crafts can hire more than 600 a quarter', E.hireCap(s, 'mechanical') >= 1500 && E.hireCap(s, 'engineers') >= 600, E.hireCap(s, 'mechanical'));
  var lab = E.newGame('fb3l'); lab.labor = { status: 'open', ask: 0.045 }; lab.meters.labor = 50;
  check('Meeting the union\'s ask is likely to settle', E.laborChance(lab, 0.045, 'none') >= 0.7 && E.laborChance(lab, 0.03, 'none') < E.laborChance(lab, 0.045, 'none') - 0.2, E.laborChance(lab, 0.045, 'none').toFixed(2));
  var g = E.newGame('fb3g'); var card = RW.events.make(g, 'grantRequest'); card.ctx.pres = 0.05; card.choice = 2; g.pc = 40; g.inbox = [card];
  g = E.resolveTurn(g, E.clone(g.levers));
  check('An ambitious request under a generous President aims above the President', g.flags.requestStance === 1 && g.flags.presTrend === 0.05);
  var pc = E.poolCheck(s, s.levers), eb = pc.slCoach.routes.filter(function (r) { return r.id === 'empire-builder'; })[0], ch = pc.slCoach.routes.filter(function (r) { return r.id === 'southwest-chief'; })[0];
  check('One more car on the Builder or Chief takes about one car per trainset', eb.perCar > 4 && eb.perCar < 6 && ch.perCar > 4 && ch.perCar < 6, eb.perCar.toFixed(1) + ' and ' + ch.perCar.toFixed(1));
  check('A new game starts with every pool balanced', Object.keys(pc).every(function (id) { return Math.abs(pc[id].cover - 1.05) < 0.01 || pc[id].cover === 9; }));
  // an old save (car-mile demand) keeps its coverage when rebased
  var o = E.newGame('fb3o'); delete o.fleetModel; o.pools.slCoach.demand0 = 1; Object.keys(o.pools).forEach(function (id) { var pl = o.pools[id]; if (pl.group || !pl.demand0) return; var d = 0; o.routes.forEach(function (r) { if (r.active && r.pools.indexOf(id) >= 0) d += r.rt * r.miles * (id === 'dieselLoco' || id === 'elecLoco' ? (r.line === 'LD' ? 2 : 1) : 1); }); pl.demand0 = d; delete pl.overhead; });
  var po = E.poolCheck(o, o.levers);
  check('Old saves convert to the trainset model without errors', o.fleetModel === 2 && Object.keys(po).every(function (id) { return isFinite(po[id].cover); }));
  // retiring surplus: a pool no route uses can go entirely
  var r = E.newGame('fb3r'); var lv = E.clone(r.levers);
  Object.keys(lv.routes).forEach(function (id) { var rr = route(r, id); if (rr.line === 'LD' && rr.pools.indexOf('slCoach') >= 0) { lv.routes[id].family = 'single'; } });
  var units0 = r.pools.slSleeper.parts.reduce(function (a, p) { return a + p.units; }, 0);
  lv.retire = { slSleeper: 5 }; r.inbox.forEach(function (e) { e.choice = 0; }); var r1 = E.resolveTurn(r, lv);
  var units1 = r1.pools.slSleeper.parts.reduce(function (a, p) { return a + p.units; }, 0);
  check('Surplus cars can be retired', units1 <= units0 && (r1.levers.retire === undefined || Object.keys(r1.levers.retire).length === 0), units0 + ' to ' + units1);
  var ph = E.newGame('fb3p'); ph.phaseOut = { turn: 0, until: 1 }; var lvp = E.clone(ph.levers);
  Object.keys(lvp.routes).forEach(function (id) { var rr = route(ph, id); if (rr.line === 'LD' && rr.families.indexOf('single') >= 0) lvp.routes[id].family = 'single'; });
  ph.turn = 1; ph.inbox.forEach(function (e) { e.choice = 0; }); var ph1 = E.resolveTurn(ph, lvp);
  var left = ['slCoach', 'slSleeper', 'slSupport'].map(function (id) { var x = E.poolCheck(ph1, ph1.levers)[id]; return (x && x.routes.length) ? -1 : ph1.pools[id].parts.reduce(function (a, p) { return a + p.units; }, 0); });
  check('Unused Superliner pools retire when the phase-out ends', left.every(function (n) { return n <= 0; }), left.join(', '));
  // money flow record
  var mf = run(1, null, 'fb3m').s, f = mf.last.flow;
  check('Last quarter\'s money flow adds up', f && Math.abs(f.start.nec + f.grant.nec + f.ops.nec - f.capital.nec + (f.toReserve.nec ? -f.toReserve.nec : 0) - mf.money.nec) < 50, f ? JSON.stringify({ ops: Math.round(f.ops.nec), cap: Math.round(f.capital.nec) }) : '');
})();

// feedback round 4: a big craft can grow; the Cascades can get more Airo sets
(function () {
  var s = E.newGame('hire4'); s.crafts.mechanical.staff = 23000; var c0 = 23000;
  for (var t = 0; t < 6; t++) { s.inbox.forEach(function (e) { e.choice = 0; }); var lv = E.clone(s.levers); lv.hiring.mechanical = E.hireCap(s, 'mechanical'); lv.otCap = 0; s = E.resolveTurn(s, lv); }
  check('A 23,000-person craft hiring at the cap grows', s.crafts.mechanical.staff > c0 + 1500 && s.crafts.mechanical.lastGrads > 1000, Math.round(c0) + ' -> ' + Math.round(s.crafts.mechanical.staff) + ', joined ' + Math.round(s.crafts.mechanical.lastGrads) + ', left ' + Math.round(s.crafts.mechanical.lastAttrition));
  var g = E.newGame('casc4'), sets0 = E.poolCheck(g, g.levers).airo.inService;
  for (var k = 0; k < 14; k++) { g.inbox.forEach(function (e) { e.choice = 0; }); var lv2 = E.clone(g.levers); if (k === 0) lv2.initiatives.push({ type: 'order', kind: 'airoDieselOption', tranches: 1 }); if (k === 12) lv2.cascSets = 5; g = E.resolveTurn(g, lv2); }
  var on = E.cascSets(g), src = g.pools.amfleet1.parts.filter(function (p) { return p.id === 'airoOptDsl'; })[0], o = g.orders.filter(function (x) { return x.kind === 'airoDieselOption'; })[0];
  check('Diesel Airo sets can be assigned to the Cascades', o && on.on === 5 && src.units === 0 && E.poolCheck(g, g.levers).airo.inService > sets0 + 6, sets0.toFixed(1) + ' -> ' + E.poolCheck(g, g.levers).airo.inService.toFixed(1) + ' sets in service');
  var lv3 = E.clone(g.levers); lv3.cascSets = 2; g.inbox.forEach(function (e) { e.choice = 0; }); var h = E.resolveTurn(g, lv3), back = h.pools.amfleet1.parts.filter(function (p) { return p.id === 'airoOptDsl'; })[0];
  check('Diesel Airo sets can come back from the Cascades, and none is built twice', E.cascSets(h).on === 2 && back.units === 3 && back.target === 3);
  check('The Cascades has no equipment order of its own', RW.data.orders.cascadesOption.own === true);
})();

// feedback round 4 data: FY26 riders, new-equipment lift, NEC reset baseline
(function () {
  var s = E.newGame('fy26'), tot = E.sum(s.routes.filter(function (r) { return r.active; }), function (r) { return r.B0; });
  check('Starting riders match FY26 (37.1M)', Math.abs(tot - 37.1e6) < 0.2e6, (tot / 1e6).toFixed(2) + 'M');
  check('Pacific Surfliner starts at 13 round trips and its FY26 riders', route(s, 'surfliner').rt === 13 && Math.abs(route(s, 'surfliner').R0 / 2842026 - 1) < 0.05);
  check('New Cascades trains draw more riders over the first year', E.equipLift(s, route(s, 'cascades')) > 1 && E.equipLift(Object.assign({}, s, { turn: 6 }), route(s, 'cascades')) === 1.2);
})();

// feedback round 5: the Florida corridor appears when Florida agrees to fund it
(function () {
  var s = E.newGame('fl5'), dorm = s.projects['fl-corridor'].dormant;
  s.flags.floridaCorridor = true;
  for (var t = 0; t < 7; t++) { s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, E.clone(s.levers)); }
  check('The Florida corridor waits for Florida, then opens', dorm && s.projects['fl-corridor'].open && route(s, 'fl-corridor').active && route(s, 'fl-corridor').q.riders > 0);
})();

// new features 1: the FRA long-distance study network waits for Congress, then its routes open like any other
(function () {
  var ld = RW.data.newRoutes.filter(function (pj) { return pj.ldNet; }), s0 = E.newGame('ld1');
  check('All 18 long-distance projects start dormant', ld.length === 18 && ld.every(function (pj) { return s0.projects[pj.id].dormant && E.projectBlocked(s0, pj, 'host') && (pj.kind !== 'new' || route(s0, pj.id) && !route(s0, pj.id).active); }));
  var so = E.newGame('ld2'); so.corridor.ldNet.pending = { resolveTurn: 1, chance: 1 };
  so.inbox.forEach(function (e) { e.choice = 0; }); so = E.resolveTurn(so, E.clone(so.levers));
  check('Funding the network wakes them all and leaves Corridor ID alone', so.corridor.ldNet.open && ld.every(function (pj) { return !so.projects[pj.id].dormant; }) && !so.corridor.round2.open && RW.data.newRoutes.filter(function (pj) { return pj.round2; }).every(function (pj) { return so.projects[pj.id].dormant; }));
  check('Study routes bid for money with better odds', E.fundChance(so, E.projectDef('pioneer'), 0) > E.fundChance(so, E.projectDef('atl-sav'), 0));
  var sq = E.newGame('ld3'), lv = E.clone(sq.levers); lv.initiatives.push({ type: 'ldNetwork' }); sq.inbox.forEach(function (e) { e.choice = 0; }); sq = E.resolveTurn(sq, lv);
  check('Asking Congress waits for an answer', sq.corridor.ldNet.pending && !sq.corridor.ldNet.open && E.roundBlocked(sq, 'ldNet'));
  so.projects.pioneer.gates = { plan: true, host: true, fund: true };
  for (var t = 0; t < 20 && !so.over; t++) { so.bc = 60; so.inbox.forEach(function (e) { e.choice = 0; }); so = E.resolveTurn(so, E.clone(so.levers)); }
  var p = route(so, 'pioneer');
  check('The Pioneer opens as a daily long-distance train', so.projects.pioneer.open && p.active && p.rt === 1 && p.q && p.q.riders > 0, p.q ? Math.round(p.q.riders) + ' riders a quarter' : '');
  var old = E.newGame('ld4'); ld.forEach(function (pj) { delete old.projects[pj.id]; }); delete old.corridor.ldNet;
  old.routes = old.routes.filter(function (r) { return !RW.data.newRoutes.some(function (pj) { return pj.ldNet && pj.id === r.id; }); }); E.ensureProjects(old);
  check('Old saves gain the study routes', old.corridor.ldNet && ld.every(function (pj) { return old.projects[pj.id] && old.projects[pj.id].dormant && !old.projects[pj.id].na && route(old, pj.kind === 'new' ? pj.id : pj.target); }));
})();

// new features 2: the Hudson Tunnel Project opens on its partners' schedule
(function () {
  function hud(s) { return s.megaprojects.filter(function (m) { return m.id === 'hudson'; })[0]; }
  var s = E.newGame('hud1'), m = hud(s);
  check('The Hudson tunnels start under way, due 2035 and 2038', m && !m.done && m.phase1 === 32 && m.phase2 === 44 && E.turnInfo(32).months.indexOf('2035') >= 0);
  m.phase1 = 1; m.phase2 = 2; m.spent = m.budget; var cap0 = s.slotCap['nec-pn'];
  s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, E.clone(s.levers));
  check('The new tunnel opens first, adding no slots', hud(s).phase1Done && !hud(s).done && s.slotCap['nec-pn'] === cap0);
  s.inbox = s.inbox.filter(function (e) { return e.id !== 'gatewayPause'; });   // a random pause would hold the opening
  s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, E.clone(s.levers));
  check('The rebuilt tunnel adds six Philadelphia to New York round trips', hud(s).done && s.slotCap['nec-pn'] === cap0 + 6, s.slotCap['nec-pn'] + ' from ' + cap0);
  var sd = E.newGame('hud2'), p2 = hud(sd).phase2;
  for (var t = 0; t < 4; t++) { var lv = E.clone(sd.levers); lv.megaPace.hudson = 'defer'; sd.inbox.forEach(function (e) { e.choice = 0; }); sd = E.resolveTurn(sd, lv); }
  check('Holding back Amtrak\'s share slips the tunnels', hud(sd).phase2 === p2 + 2 && hud(sd).phase1 === 34, hud(sd).phase1 + ', ' + hud(sd).phase2);
  var old = E.newGame('hud3'); old.megaprojects = old.megaprojects.filter(function (m) { return m.id !== 'hudson'; }); delete old.necSeg; E.necEnsure(old);
  check('Old saves gain the Hudson tunnels', !!hud(old));
  var ev = RW.events.make(E.newGame('hud4'), 'gatewayPause');
  check('A federal pause can be lobbied, absorbed or bridged', ev && ev.choices.length === 3);
})();

// new features 3: corridor upgrades
(function () {
  function step(s, f) { var lv = E.clone(s.levers); if (f) f(s, lv); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  var s = E.newGame('up1'), hf = route(s, 'hartford'), cap0 = s.slotCap[E.capKey ? E.capKey(hf) : 'hartford'];
  check('Upgrades are blocked where they make no sense', E.upgBlocked(s, route(s, 'acela'), 'sidings') && E.upgBlocked(s, route(s, 'keystone'), 'electrify') && E.upgBlocked(s, route(s, 'lincoln'), 'electrify') && E.upgBlocked(s, route(s, 'empire-builder'), 'speed') && !E.upgBlocked(s, route(s, 'empire-builder'), 'double'));
  check('An upgrade on Amtrak track needs no freight owner', E.upgOwners(hf).length === 0 && E.upgChance(s, hf) === 1);
  check('A freight-owned line needs its owner', E.upgOwners(route(s, 'lincoln')).indexOf('UP') >= 0 && E.upgChance(s, route(s, 'lincoln')) < 1);
  check('Electrifying costs more than sidings', E.upgCost(s, hf, 'electrify') > E.upgCost(s, hf, 'sidings'), E.upgCost(s, hf, 'sidings') + ' vs ' + E.upgCost(s, hf, 'electrify'));
  var pc0 = s.pc;
  s = step(s, function (s, lv) { lv.initiatives.push({ type: 'upgElectrify', route: 'hartford' }); lv.initiatives.push({ type: 'upgSidings', route: 'hartford' }); });
  check('Starting upgrades costs political capital', s.pc < pc0 + 1 && s.upgrades['hartford:electrify'] && !s.upgrades['hartford:electrify'].done, 'pc ' + pc0.toFixed(1) + ' -> ' + s.pc.toFixed(1));
  var ck = Object.keys(s.slotCap).filter(function (k) { return k === 'hartford' || (RW.data.slotGroups[k] && RW.data.slotGroups[k].routes.indexOf('hartford') >= 0); })[0], c0 = s.slotCap[ck];
  var money0 = s.money.nn + s.money.nec + s.money.reserve;
  var otpBefore = null;
  for (var t = 0; t < 13; t++) s = step(s);
  var h2 = route(s, 'hartford');
  check('Finished sidings raise the ceiling', s.upgrades['hartford:sidings'].done && s.slotCap[ck] === c0 + 1, ck + ' ' + c0 + ' -> ' + s.slotCap[ck]);
  check('Electrification finishes and switches to electric locomotives', s.upgrades['hartford:electrify'].done && h2.pools.indexOf('elecLoco') >= 0 && h2.pools.indexOf('dieselLoco') < 0, h2.pools.join());
  check('Amtrak paid its share over the build', Math.abs(s.upgrades['hartford:electrify'].paid - s.upgrades['hartford:electrify'].amtrak) < 1);
  var fx = E.upgFx(s, h2);
  check('Done upgrades cut delays, time and cost', fx.hostCut > 0 && fx.time > 0 && fx.cost > 0 && fx.otp === 1);
  // a freight railroad that says no makes you wait
  var sf = E.newGame('up2'); sf.upgPending = [{ route: 'lincoln', kind: 'double', resolveTurn: 1, chance: 0 }];
  sf = step(sf);
  check('A refusal makes you wait to ask again', !sf.upgrades['lincoln:double'] && /Turned down/.test(E.upgBlocked(sf, route(sf, 'lincoln'), 'double')));
  // same seed, no upgrades: results unchanged by the feature
  var a = run(3, null, 'up3').s, b = run(3, null, 'up3').s;
  check('Games without upgrades play the same', a.money.reserve === b.money.reserve);
})();

// new features 4: cab cars on push-pull corridors
(function () {
  function step(s, f) { var lv = E.clone(s.levers); if (f) f(s, lv); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  var s = E.newGame('cab1'), pc0 = E.poolCheck(s, s.levers);
  check('Push-pull routes start on today\'s cab cars', route(s, 'keystone').cab === 'metro' && route(s, 'hartford').cab === 'metro' && route(s, 'downeaster').cab === 'unit' && route(s, 'keystone').pools.indexOf('cabMetro') >= 0 && pc0.cabMetro.cover >= 1 && pc0.cabUnit.cover >= 1);
  check('A Metroliner cab car takes the place of an Amfleet car', E.carsFrom(route(s, 'keystone'), 'amfleet1') === route(s, 'keystone').cars - 1);
  var lv = E.clone(s.levers); lv.routes.keystone.cab = 'unit'; var pc1 = E.poolCheck(s, lv);
  check('Switching to cab units frees Metroliners, strains cab units and takes Amfleet cars', pc1.cabMetro.cover > pc0.cabMetro.cover && pc1.cabUnit.cover < 1 && pc1.amfleet1.cover < pc0.amfleet1.cover, pc1.cabUnit.cover.toFixed(2));
  lv = E.clone(s.levers); lv.routes.keystone.cab = 'loco'; var pc2 = E.poolCheck(s, lv);
  check('A second locomotive takes electric locomotives instead', pc2.elecLoco.cover < pc0.elecLoco.cover && pc2.cabMetro.cover > pc0.cabMetro.cover);
  var a = step(E.newGame('cab2')), b = step(E.newGame('cab2'), function (s, lv) { lv.routes.downeaster.cab = 'turn'; });
  check('Turning trains costs riders and OTP on the route', route(b, 'downeaster').q.otp < route(a, 'downeaster').q.otp + 0.5 && route(b, 'downeaster').q.demand < route(a, 'downeaster').q.demand && b.pools.cabUnit && route(b, 'downeaster').pools.indexOf('cabUnit') < 0);
  var c = E.newGame('cab3'), p42 = c.pools.dieselLoco.parts.filter(function (pt) { return pt.id === 'p42'; })[0].units, u0 = c.pools.cabUnit.parts.filter(function (pt) { return pt.id === 'p42c'; })[0].units;
  c = step(c, function (s, lv) { lv.initiatives.push({ type: 'cabP42' }); });
  check('Converting P42s takes them from the diesel pool at once', c.pools.dieselLoco.parts.filter(function (pt) { return pt.id === 'p42'; })[0].units <= p42 - 4 && c.cabConv.length === 1);
  c = step(c); c = step(c);
  check('Converted cab units arrive after two quarters', c.pools.cabUnit.parts.filter(function (pt) { return pt.id === 'p42c'; })[0].units === u0 + 4);
  var old = E.newGame('cab4'); delete old.pools.cabMetro; delete old.pools.cabUnit; old.routes.forEach(function (r) { delete r.cab; r.pools = r.pools.filter(function (id) { return id.indexOf('cab') !== 0; }); });
  E.cabEnsure(old); var pco = E.poolCheck(old, old.levers);
  var q4 = run(4, null, 'cab5').s;
  check('Old Metroliner cab cars do not set off a fleet crisis on their own', !q4.crises.fleet);
  check('Old saves gain cab car pools that fit today\'s timetable', old.pools.cabMetro && route(old, 'keystone').cab === 'metro' && pco.cabMetro.cover >= 1 && pco.cabUnit.cover >= 1);
})();

// an old save that gains the Florida corridor route later still gets a capacity ceiling, and talks work
(function () {
  var s = E.newGame('flcap');
  s.routes = s.routes.filter(function (r) { return r.id !== 'fl-corridor'; }); delete s.slotCap['fl-corridor'];
  E.ensureProjects(s);
  var cap = s.slotCap['fl-corridor'];
  check('Routes added to an old save get a capacity ceiling', isFinite(cap) && cap >= 4, 'ceiling ' + cap);
  s.slotCap['fl-corridor'] = undefined; E.ensureProjects(s);
  check('A missing ceiling is repaired on load', isFinite(s.slotCap['fl-corridor']), 'ceiling ' + s.slotCap['fl-corridor']);
})();
// once every station is ADA-compliant, the ADA share draws nothing
(function () {
  var s = E.newGame('ada'); s.ada = 100;
  var lv = E.clone(s.levers); s.inbox.forEach(function (e) { e.choice = 0; });
  s = E.resolveTurn(s, lv);
  var sp = s.history[s.history.length - 1].capital.spent.ada;
  check('A finished ADA program draws no capital', sp === 0, 'spent ' + sp);
})();
// long-distance orders by car type; turned-away NEC riders take spare seats
(function () {
  function step(s, its) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  function tgt(s, pool, id) { var p = s.pools[pool].parts.filter(function (x) { return x.id === id; })[0]; return p ? p.target : 0; }
  var mix = { coach: 40, sleeper: 50, diner: 10, baggage: 20 };
  var s = step(E.newGame('mix'), [{ type: 'order', kind: 'ldFleet', tranches: 1, mix: mix }]);
  check('A long-distance order delivers the car types chosen', tgt(s, 'amfleet2', 'ldNewCoach') === 40 && tgt(s, 'vlSleeper', 'ldNewSleeper') === 50 && tgt(s, 'vlSupport', 'ldNewDiner') === 10 && tgt(s, 'vlSupport', 'ldNewBag') === 20,
    [tgt(s, 'amfleet2', 'ldNewCoach'), tgt(s, 'vlSleeper', 'ldNewSleeper'), tgt(s, 'vlSupport', 'ldNewDiner'), tgt(s, 'vlSupport', 'ldNewBag')].join(' / '));
  var bad = step(E.newGame('mix'), [{ type: 'order', kind: 'ldFleet', tranches: 1, mix: { coach: 100, sleeper: 50, diner: 0, baggage: 0 } }]);
  check('A mix that does not add up falls back to the standard one', tgt(bad, 'amfleet2', 'ldNewCoach') === 60 && tgt(bad, 'vlSleeper', 'ldNewSleeper') === 30);
  check('A mixed order costs the same as the standard one', Math.abs(E.orderTotal('ldFleet', 1, mix) - E.orderTotal('ldFleet', 1)) < 1e-9);
  var g = E.newGame('spill'); g.inbox.forEach(function (e) { e.choice = 0; });
  var lvX = E.clone(g.levers); lvX.nec.ner.BW -= 1;
  var x = E.resolveTurn(E.clone(g), lvX), x0 = E.resolveTurn(E.clone(g), E.clone(g.levers));
  var nx = route(x, 'ner').q, nx0 = route(x0, 'ner').q;
  var lostX = (nx0.riders + route(x0, 'acela').q.riders) - (nx.riders + route(x, 'acela').q.riders);
  check('Cutting a Washington–Boston Regional loses only some riders: the rest take other trains', lostX > 0 && nx.spill > 0 && !(nx0.spill > 0),
    'lost ' + Math.round(lostX / 1000) + 'k a quarter; ' + Math.round((nx.spill || 0) / 1000) + 'k found seats on other trains');
})();
// extending a long-distance order with a car mix of its own
(function () {
  function step(s, its) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  function part(s, pool, id) { return s.pools[pool].parts.filter(function (x) { return x.id === id; })[0]; }
  var s = step(E.newGame('oxm'), [{ type: 'order', kind: 'ldFleet', tranches: 1, mix: { coach: 120, sleeper: 0, diner: 0, baggage: 0 } }]);
  var o = E.orderOpenOf(s, 'ldFleet'), rate0 = E.sum(o.parts, function (p) { return part(s, p.pool, p.id).perQuarter; }), left0 = E.orderLeftQ(s, 'ldFleet');
  var s2 = step(E.clone(s), [{ type: 'orderExtend', kind: 'ldFleet', tranches: 1, mix: { coach: 20, sleeper: 60, diner: 20, baggage: 20 } }]);
  var c = part(s2, 'amfleet2', 'ldNewCoach'), sl = part(s2, 'vlSleeper', 'ldNewSleeper'), dn = part(s2, 'vlSupport', 'ldNewDiner'), bg = part(s2, 'vlSupport', 'ldNewBag');
  check('An extension delivers its own car mix, adding car types the order lacked', c.target === 140 && sl && sl.target === 60 && dn && dn.target === 20 && bg && bg.target === 20,
    [c.target, sl && sl.target, dn && dn.target, bg && bg.target].join(' / '));
  var o2 = E.orderOpenOf(s2, 'ldFleet'), rate2 = E.sum(o2.parts, function (p) { return part(s2, p.pool, p.id).perQuarter; });
  var fin = o2.parts.map(function (p) { var pt = part(s2, p.pool, p.id); return (pt.target - pt.units) / pt.perQuarter; });
  check('Deliveries speed up to the pace of an order that size, and every car type finishes together', Math.abs(rate2 - rate0 * E.orderRate(2) / E.orderRate(1)) < 1e-9 && Math.max.apply(null, fin) - Math.min.apply(null, fin) < 1e-6,
    'rate ' + rate0.toFixed(1) + ' -> ' + rate2.toFixed(1) + ' cars a quarter; ' + left0 + ' -> ' + E.orderLeftQ(s2, 'ldFleet') + ' quarters left');
  check('The order is described by what it now holds', /140 coaches, 60 sleepers, 20 diners and 20 baggage cars \(2 tranches\)/.test(E.orderHeldLabel(s2, o2)), E.orderHeldLabel(s2, o2));
  check('An extension costs the same per car', Math.abs(o2.total - 2 * E.orderTotal('ldFleet', 1)) < 1e-6, '$' + Math.round(o2.total) + 'M');
})();
// a state train run on to Boston gives Regional riders shut out north of New York somewhere to sit
(function () {
  var g = E.newGame('leg'); g.inbox.forEach(function (e) { e.choice = 0; });
  g.levers.routes.ner.cars = Math.max(3, g.levers.routes.ner.cars - 3);   // a full Regional
  function tot(x) { return E.sum(x.routes, function (r) { return r.q ? r.q.riders : 0; }); }
  var b = tot(E.resolveTurn(E.clone(g), E.clone(g.levers)));
  var lvR = E.clone(g.levers); E.setAlloc(g, lvR, 'va-roanoke', 'B', 1);
  var lvN = E.clone(g.levers); lvN.nec.ner.BN += 1; E.necLevers(g, lvN);
  var dR = tot(E.resolveTurn(E.clone(g), lvR)) - b, dN = tot(E.resolveTurn(E.clone(g), lvN)) - b;
  check('With the Regional full, a Roanoke train run on to Boston still adds riders, though fewer than a Boston–New York Regional', dR > dN / 4 && dR < dN,
    'Roanoke to Boston +' + Math.round(dR / 1000) + 'k, Boston–New York Regional +' + Math.round(dN / 1000) + 'k');
})();
// Virginia and Carolina: shared lines south of Washington
(function () {
  function step(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  function nd(errs) { return errs.filter(function (e) { return e.indexOf('Decide') !== 0; }); }
  var C = E.corrOf('vanc'), g = E.newGame('va'), lv = E.clone(g.levers), u = E.necUse(g, lv, C);
  check('A new game fits today\'s trains south of Washington', nd(E.validateLevers(g, E.clone(lv))).length === 0 && u['va-xr'].total === 9 && u['va-gc'].total === 6 && g.slotCap['va-rg'] === undefined,
    'Alexandria–Richmond ' + u['va-xr'].total + ' of ' + g.slotCap['va-xr'] + ', Raleigh–Charlotte ' + u['va-gc'].total + ' of ' + g.slotCap['va-gc']);
  var l1 = E.clone(lv); l1.routes['va-newport-news'].rt = 3;
  var e1 = nd(E.validateLevers(g, l1));
  check('A Virginia train needs room on Alexandria–Richmond, not a route ceiling of its own', e1.length > 0 && e1.some(function (e) { return /Alexandria–Richmond/.test(e); }) && !e1.some(function (e) { return e.indexOf('Northeast Regional to') === 0; }), e1.join(' | '));
  var l2 = E.clone(lv); l2.corr.vanc.alloc['carolinian'] = { A: 0, S: 1 };
  var l2b = E.clone(lv); E.setAlloc(g, l2b, 'carolinian', 'A', 0, C);
  check('Cutting the Carolinian\'s A-Line count does not push it onto an unopened S-Line', l2b.corr.vanc.alloc['carolinian'].A === 1 && l2b.corr.vanc.alloc['carolinian'].S === 0);
  check('The Carolinian cannot use the S-Line before it opens', nd(E.validateLevers(g, l2)).some(function (e) { return /S-Line\) is not open/.test(e); }));
  var gs = E.newGame('sl'); ['plan', 'host', 'fund'].forEach(function (k) { gs.projects['s-line'].gates[k] = true; });
  for (var t = 0; t < 30 && !gs.projects['s-line'].open; t++) gs = step(gs, E.clone(gs.levers));
  gs = step(gs, E.clone(gs.levers));
  var lS = E.clone(gs.levers), fA = E.forecast(gs, lS); E.setAlloc(gs, lS, 'carolinian', 'S', 1, C); E.setAlloc(gs, lS, 'silver-star', 'S', 1, C);
  var uA = E.necUse(gs, gs.levers, C), uS = E.necUse(gs, lS, C), fS = E.forecast(gs, lS);
  // the Silver Star (back from March 2027) moves too
  var mv = 1 + (gs.routes.some(function (r) { return r.id === 'silver-star' && r.active; }) ? 1 : 0);
  check('Once the S-Line opens, the Carolinian can move to it, freeing an A-Line slot and adding riders', gs.slotCap['va-rg'] === 8 && uS['va-pg'].total === uA['va-pg'].total - mv && uS['va-rg'].total === uA['va-rg'].total + mv && fS['carolinian'].riders > fA['carolinian'].riders && nd(E.validateLevers(gs, lS)).length === 0,
    'S-Line open ' + gs.projects['s-line'].open + ', A-Line ' + uA['va-pg'].total + ' -> ' + uS['va-pg'].total);
  var gl = E.newGame('lb'), l0 = E.necLimit(gl, 'va-wx'); gl.flags.longBridgeDone = true;
  check('The new Long Bridge raises the Washington–Alexandria limit', E.necLimit(gl, 'va-wx') === l0 + 12);
  var gm = E.newGame('ms'), f0 = E.forecast(gm, E.clone(gm.levers))['va-norfolk'].riders;
  gm.necProjects = { mainStreet: { start: 0, end: 0, total: 0, paidQ: 0, done: true } };
  var f1 = E.forecast(gm, E.clone(gm.levers))['va-norfolk'].riders;
  check('Richmond Main Street Station adds Norfolk riders', f1 > f0 * 1.03, Math.round(f0) + ' -> ' + Math.round(f1));
  var gw = E.newGame('wire2'); gw.upgrades = { 'va-wx:electrify': { done: true }, 'va-xr:electrify': { done: true } };
  check('Wire from Washington to Richmond electrifies the Richmond trains but not Norfolk\'s', E.upgFx(gw, route(gw, 'va-richmond')).time > 0.039 && E.upgFx(gw, route(gw, 'va-norfolk')).time === 0);
  check('Virginia routes are upgraded by segment', /segments instead/.test(E.upgBlocked(g, route(g, 'va-norfolk'), 'sidings')) && E.upgBlocked(g, E.upgTarget(g, 'va-po'), 'sidings') === '');
  var vb = E.newGame('vb'); var r1 = RW.data.virginia2030.apply(vb, false);
  check('Long Bridge\'s new Virginia trains come with room south of Washington', nd(E.validateLevers(vb, E.clone(vb.levers))).length === 0, r1 || 'no note');
})();
// NEC segments have a physical limit; capacity projects raise it
(function () {
  function step(s, its) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  var g = E.newGame('lim'), lim = E.necLimit(g, 'nec-hb');
  g.slotCap['nec-hb'] = lim - 2;
  var g1 = step(E.clone(g), [{ type: 'capacity', route: 'nec-hb', add: 4 }]), n = g1.negotiations.filter(function (x) { return x.route === 'nec-hb'; })[0];
  check('A capacity deal stops at the segment\'s physical limit', n && n.add === 2, 'limit ' + lim + ', asked for 4, talks for ' + (n && n.add));
  g.slotCap['nec-hb'] = lim;
  var g2 = step(E.clone(g), [{ type: 'capacity', route: 'nec-hb', add: 1 }]);
  check('At the limit, no talks open', !g2.negotiations.some(function (x) { return x.route === 'nec-hb'; }));
  check('Projects that need a megaproject wait for it', E.necProjectBlocked(g, 'pennSouth') !== '' && E.necProjectBlocked(g, 'southStation') === '');
  var p = step(E.clone(g), [{ type: 'necProject', project: 'southStation' }]), P = E.necProjectDef('southStation');
  for (var i = 0; i < P.buildQ + 1 && !p.necProjects.southStation.done; i++) p = step(p);
  check('A capacity project raises the limit and the ceiling', p.necProjects.southStation.done && E.necLimit(p, 'nec-hb') === lim + P.add && p.slotCap['nec-hb'] === lim + P.add,
    'limit ' + lim + ' -> ' + E.necLimit(p, 'nec-hb') + ', ceiling -> ' + p.slotCap['nec-hb']);
  var mg = E.newGame('limm'); mg.megaprojects.forEach(function (m) { if (m.id === 'susquehanna') m.done = true; });
  check('A finished megaproject raises its segment\'s limit', E.necLimit(mg, 'nec-wp') === E.necLimit(E.newGame('limm'), 'nec-wp') + 2);
})();
// the Florida corridor: an agreement for 16 round trips, and no upgrades a 125 mph double-track line does not need
(function () {
  var g = E.newGame('fl'); g.flags.floridaCorridor = true; g.inbox.forEach(function (e) { e.choice = 0; });
  var r = null; for (var i = 0; i < 8 && !(r && r.active); i++) { g.inbox.forEach(function (e) { e.choice = 0; }); g = E.resolveTurn(g, E.clone(g.levers)); r = route(g, 'fl-corridor'); }
  check('The Florida corridor can run up to 16 round trips without a deal', r && g.slotCap['fl-corridor'] === 16, r ? 'ceiling ' + g.slotCap['fl-corridor'] : 'route never appeared');
  check('The Florida corridor offers no sidings, extra track or 110 mph work', r && /110 to 125/.test(E.upgBlocked(g, r, 'speed')) && /110 to 125/.test(E.upgBlocked(g, r, 'sidings')), r ? E.upgBlocked(g, r, 'speed') : '');
})();
// the Empire Corridor: Empire Service by pattern, branch trains through to New York or from Albany
(function () {
  function step(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  function nd(errs) { return errs.filter(function (e) { return e.indexOf('Decide') !== 0; }); }
  var C = E.corrOf('empire'), g = E.newGame('emp'), lv = E.clone(g.levers), u = E.necUse(g, lv, C);
  check('A new game starts at today\'s Empire timetable', Math.abs(E.necMarketK(g, lv, 'empire-south', C) - 1) < 1e-9 && lv.routes['empire-south'].rt === 13 && u['emp-nk'].total === 20 && u['emp-as'].total === 7 && nd(E.validateLevers(g, E.clone(lv))).length === 0,
    'Hudson Line ' + u['emp-nk'].total + ' of ' + g.slotCap['emp-nk'] + ', Albany–Schenectady ' + u['emp-as'].total + ' of ' + g.slotCap['emp-as']);
  var fc0 = E.forecast(g, lv);
  var l2 = E.clone(lv); E.setAlloc(g, l2, 'empire-west', 'A', 3, C); var fc2 = E.forecast(g, l2), u2 = E.necUse(g, l2, C);
  check('Starting the Niagara Falls trains at Albany frees Hudson slots and loses through riders', u2['emp-nk'].total === 17 && u2['emp-as'].total === 7 && fc2['empire-west'].riders < 0.65 * fc0['empire-west'].riders,
    'riders ' + Math.round(fc0['empire-west'].riders) + ' -> ' + Math.round(fc2['empire-west'].riders));
  var l3 = E.clone(lv); l3.corr.empire['empire-south'].NS = 2; E.necLevers(g, l3);
  check('Empire Service ends at Albany (an old Schenectady pattern folds into New York–Albany)', l3.routes['empire-south'].rt === 15 && l3.corr.empire['empire-south'].NA === 15 && l3.corr.empire['empire-south'].NS === undefined && E.necUse(g, l3, C)['emp-as'].total === 7);
  g.slotCap['empire-west'] = 6;   // as if CSX had agreed to more trains west of Schenectady
  var l3b = E.clone(lv); l3b.routes['empire-west'].rt = 5;
  check('More trains past Albany are added on the state routes, within the Albany–Schenectady ceiling', E.necUse(g, l3b, C)['emp-as'].total === 9 && nd(E.validateLevers(g, E.clone(l3b))).length === 0 && (function () { var l = E.clone(lv); l.routes['empire-west'].rt = 6; return nd(E.validateLevers(g, l)).some(function (e) { return /Albany–Schenectady/.test(e); }); })());
  g.slotCap['empire-west'] = 3;
  var l4 = E.clone(lv); l4.corr.empire['empire-south'].NA = 16; E.necLevers(g, l4);
  check('The Hudson Line ceiling stops extra trains without a deal', nd(E.validateLevers(g, E.clone(l4))).some(function (e) { return /Empire New York–Poughkeepsie/.test(e); }));
  var l5 = E.clone(lv); l5.routes['empire-south'].rt = 20; E.necLevers(g, l5);
  check('Empire Service round trips come from its patterns', l5.routes['empire-south'].rt === 13);
  var m0 = g.meters.states, g5 = step(E.clone(g), (function () { var l = E.clone(g.levers); E.setAlloc(g, l, 'adirondack', 'A', 1, C); return l; })());
  check('Starting a state train at Albany costs standing with the state', g5.meters.states < m0 + 3 && g5.last && g5.corrEnds.empire.alloc.adirondack.A === 1);
  // a deal on an Empire segment stops at its limit; the Livingston Avenue Bridge raises the limit
  var gl = E.newGame('emp2'), lim = E.necLimit(gl, 'emp-as');
  gl.slotCap['emp-as'] = lim - 1;
  var lvl = E.clone(gl.levers); lvl.initiatives.push({ type: 'capacity', route: 'emp-as', add: 4 });
  var gl1 = step(E.clone(gl), lvl), ng = gl1.negotiations.filter(function (x) { return x.route === 'emp-as'; })[0];
  check('An Empire capacity deal stops at the segment\'s limit', ng && ng.add === 1, 'limit ' + lim + ', talks for ' + (ng && ng.add));
  gl.necProjects = { livingston: { start: 0, end: 1, total: 0, paidQ: 0, done: true } };
  check('The Livingston Avenue Bridge raises the Albany–Schenectady limit', E.necLimit(gl, 'emp-as') === lim + 6);
  // the Berkshire Flyer runs on the Hudson Line once it opens
  var gb = E.newGame('bf'); ['plan', 'host', 'fund'].forEach(function (k) { gb.projects['berkshire-flyer'].gates[k] = true; });
  for (var t = 0; t < 5; t++) gb = step(gb, E.clone(gb.levers));
  var ub = E.necUse(gb, gb.levers, C);
  check('A daily Berkshire Flyer uses New York to Albany once open', gb.projects['berkshire-flyer'].open && ub['emp-nk'].total === 21 && ub['emp-as'].total === 7, 'open ' + gb.projects['berkshire-flyer'].open + ', Hudson Line ' + ub['emp-nk'].total);
  // an older save gains the corridor at today's timetable, with ceilings at least what it runs
  var os = E.newGame('oldemp'); delete os.corrBase; delete os.corrEnds; delete os.levers.corr; ['emp-nk', 'emp-ka', 'emp-as'].forEach(function (k) { delete os.slotCap[k]; });
  os.levers.routes['empire-south'].rt = 15;
  E.necEnsure(os); E.necLevers(os, os.levers);
  check('Older saves gain the Empire Corridor with room for the trains they run', os.levers.corr.empire['empire-south'].NA === 15 && os.slotCap['emp-nk'] >= 22 && nd(E.validateLevers(os, E.clone(os.levers))).length === 0, 'Hudson Line ceiling ' + os.slotCap['emp-nk']);
})();
// upgrades on a corridor segment help every train on it, by its miles there
(function () {
  var g = E.newGame('segupg'), es = route(g, 'empire-south'), ew = route(g, 'empire-west');
  check('Empire Service is upgraded by segment, not as a route', /segments instead/.test(E.upgBlocked(g, es, 'double')) && E.upgBlocked(g, E.upgTarget(g, 'emp-nk'), 'double') === '');
  var tNK = E.upgTarget(g, 'emp-nk'), tKA = E.upgTarget(g, 'emp-ka');
  check('Hudson Line work needs Metro-North; Poughkeepsie–Albany needs CSX as its lessor, more readily than on its own lines', E.upgOwnerNames(tNK).join() === 'Metro-North (MTA)' && E.upgOwners(tKA).join() === 'CSX' && E.upgChance(g, tKA) > E.upgChance(g, ew) && E.upgChance(g, tNK) < 1,
    'Metro-North ' + Math.round(E.upgChance(g, tNK) * 100) + '%, CSX on its lease ' + Math.round(E.upgChance(g, tKA) * 100) + '%, CSX west of Schenectady ' + Math.round(E.upgChance(g, ew) * 100) + '%');
  var c0 = E.upgCost(E.newGame('x'), ew, 'double');
  check('A route upgrade beyond Albany pays only for the miles off the corridor', Math.abs(E.upgMiles(g, ew) - (ew.miles - 159)) < 1e-6 && c0 > 0, Math.round(E.upgMiles(g, ew)) + ' of ' + ew.miles + ' miles, $' + c0 + 'M');
  var cap0 = g.slotCap['emp-nk'], lim0 = E.necLimit(g, 'emp-nk');
  g.upgrades = { 'emp-nk:double': { route: 'emp-nk', kind: 'double', start: 0, buildEnd: 0, total: 1, amtrak: 1, paid: 1, done: false } };
  var lv = E.clone(g.levers); g.inbox.forEach(function (e) { e.choice = 0; });
  var g1 = E.resolveTurn(g, lv);
  check('Additional main track on the Hudson Line raises its ceiling and its limit', g1.slotCap['emp-nk'] === cap0 + 2 && E.necLimit(g1, 'emp-nk') === lim0 + 2, cap0 + ' -> ' + g1.slotCap['emp-nk']);
  var fxS = E.upgFx(g1, route(g1, 'empire-south')), fxW = E.upgFx(g1, route(g1, 'empire-west'));
  check('It helps Empire Service by its share of miles there, and the Niagara trains by theirs', Math.abs(fxS.hostCut - 0.25 * 73 / 142) < 1e-6 && Math.abs(fxW.hostCut - 0.25 * 73 / 460) < 1e-6, 'host delay cut ' + (fxS.hostCut * 100).toFixed(1) + '% and ' + (fxW.hostCut * 100).toFixed(1) + '%');
  var gw = E.newGame('wire'); gw.upgrades = { 'emp-nk:electrify': { done: true }, 'emp-ka:electrify': { done: true } };
  check('Wire to Albany electrifies Empire Service but not the trains beyond', E.upgFx(gw, route(gw, 'empire-south')).time > 0.039 && E.upgFx(gw, route(gw, 'empire-west')).time === 0);
  gw.upgrades = { 'emp-nk:electrify': { done: true } };
  check('Half-wired Empire Service gets no electric time saving yet', E.upgFx(gw, route(gw, 'empire-south')).time === 0);
})();
// food service by route type
(function () {
  var g = E.newGame('food');
  check('The Carolinian and the Piedmont are separate routes in a new game', !!route(g, 'carolinian') && !!route(g, 'piedmont') && !route(g, 'carolinian-piedmont') && route(g, 'carolinian').rt === 1 && route(g, 'piedmont').rt === 5);
  check('Food types follow today\'s service', E.foodType(route(g, 'keystone')) === 'none' && E.foodType(route(g, 'piedmont')) === 'none' && E.foodType(route(g, 'carolinian')) === 'cafe' && E.foodType(route(g, 'palmetto')) === 'cafe' && E.foodType(route(g, 'lake-shore')) === 'flex' && E.foodType(route(g, 'empire-builder')) === 'trad' && E.foodType(route(g, 'acela')) === 'cafe');
  var lv = E.clone(g.levers); lv.routes.keystone.svc = -1; g.inbox.forEach(function (e) { e.choice = 0; });
  var g1 = E.resolveTurn(g, lv);
  check('A route with no food cannot cut it', route(g1, 'keystone').svc === 0);
  var one = function (id, v) { var h = E.newGame('food'), l = E.clone(h.levers); h.inbox.forEach(function (e) { e.choice = 0; }); h.forecastMode = true; l.routes[id].svc = v; return E.resolveTurn(h, l); };
  var b = one('wolverine', 0), c = one('wolverine', -1), u = one('wolverine', 1), r0 = route(b, 'wolverine').q, rc = route(c, 'wolverine').q, ru = route(u, 'wolverine').q;
  check('Eliminating a state route\'s café saves the state money and loses riders', rc.cost < r0.cost && rc.statePay < r0.statePay && rc.riders < r0.riders, 'cost ' + r0.cost.toFixed(2) + ' -> ' + rc.cost.toFixed(2) + ', state pays ' + r0.statePay.toFixed(2) + ' -> ' + rc.statePay.toFixed(2));
  var dRes = (rc.rev + rc.statePay - rc.cost) - (r0.rev + r0.statePay - r0.cost), dRev = rc.rev - r0.rev;
  check('On a state route the state pays the whole change in food cost: Amtrak keeps only its share of lost fares', dRes < 0 && dRes > dRev - 1e-9, 'Amtrak result ' + dRes.toFixed(3) + ', fares ' + dRev.toFixed(3) + ', cost saved ' + (r0.cost - rc.cost).toFixed(3));
  check('Adding meals in a state route\'s café: the state reacts, not Congress', u.meters.states < b.meters.states && Math.abs(u.meters.approps - b.meters.approps) < Math.abs(u.meters.states - b.meters.states) / 4, 'states ' + b.meters.states.toFixed(3) + ' -> ' + u.meters.states.toFixed(3) + ', Congress ' + b.meters.approps.toFixed(3) + ' -> ' + u.meters.approps.toFixed(3));
  var ld = one('lake-shore', -1), ld0 = one('lake-shore', 0), ldU = one('lake-shore', 1), lt = one('empire-builder', 1), lt0 = ld0;
  check('Eliminating flex dining: Congress approves, sleeper riders leave', ld.meters.approps > ld0.meters.approps && route(ld, 'lake-shore').q.riders < route(ld0, 'lake-shore').q.riders);
  var gainF = route(ldU, 'lake-shore').q.riders / route(ld0, 'lake-shore').q.riders - 1, gainT = route(lt, 'empire-builder').q.riders / route(lt0, 'empire-builder').q.riders - 1;
  check('Improving traditional dining helps less than bringing it to a flex route', gainT > 0 && gainT < gainF, (100 * gainT).toFixed(2) + '% vs ' + (100 * gainF).toFixed(2) + '%');
})();
// Dec 17 additions: Long Island through trains use the NEC; new routes and NEC projects load
(function () {
  function step(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  var g = E.newGame('li'); ['plan', 'host', 'fund'].forEach(function (k) { g.projects['long-island'].gates[k] = true; g.projects['reading'].gates[k] = true; g.projects['midwest-connect'].gates[k] = true; ['nc-wilmington', 'nc-asheville', 'nc-winston', 'nc-fayetteville', 'nc-kings-mountain'].forEach(function (id) { g.projects[id].gates[k] = true; }); });
  var C = E.corrOf('nec'), u0 = E.necUse(g, g.levers, C)['nec-pn'].total;
  g.slotCap['nec-pn'] = Math.ceil(u0 - 1e-6);   // a full segment: opening must still leave a valid timetable
  for (var t = 0; t < 20; t++) g = step(g, E.clone(g.levers));
  var u1 = E.necUse(g, g.levers, C);
  check('Long Island trains open and run through New York to Washington on the NEC', g.projects['long-island'].open && u1['nec-pn'].total >= u0 + 3 - 1e-9 && route(g, 'long-island').q.riders > 0, 'NY–Philadelphia ' + u0 + ' -> ' + u1['nec-pn'].total);
  check('A route that opens onto a full corridor segment brings the slots it needs', E.validateLevers(g, E.clone(g.levers)).filter(function (e) { return /NEC/.test(e); }).length === 0 && g.slotCap['nec-pn'] >= u1['nec-pn'].total - 1e-6, 'NY–Philadelphia ' + u1['nec-pn'].total + ' of ' + g.slotCap['nec-pn']);
  check('Reading and Midwest Connect open and carry riders', g.projects['reading'].open && g.projects['midwest-connect'].open && route(g, 'reading').q.riders > 0 && route(g, 'midwest-connect').q.riders > 0, 'Reading ' + g.projects['reading'].open + ', Midwest Connect ' + g.projects['midwest-connect'].open);
  check('The North Carolina Corridor ID routes open, and Kings Mountain lengthens the Piedmont', ['nc-wilmington', 'nc-asheville', 'nc-winston', 'nc-fayetteville'].every(function (id) { return g.projects[id].open && route(g, id).q && route(g, id).q.riders > 0; }) && g.projects['nc-kings-mountain'].open && route(g, 'piedmont').miles === 203);
  check('Atlanta–Charlotte is a long, costly project with no freight host', E.projectDef('atl-clt').build >= 32 && E.projectDef('atl-clt').capital >= 10000 && route(E.newGame('x'), 'atl-clt').hosts.AMTK === 1);
  var h = E.newGame('bridges');
  check('The Maryland bridges and the Dock Bridge are NEC megaprojects; BWI fourth track is a capacity project', ['gunpowder', 'bush', 'dock'].every(function (id) { return h.megaprojects.some(function (m) { return m.id === id; }); }) && E.necProjectDef('bwiFour').seg === 'nec-wp');
})();
// Dec 17 political capital: a track record grows it, and money buys more
(function () {
  function go(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); s.forecastMode = true; return E.resolveTurn(s, lv); }
  var a = E.newGame('pc1'), b = E.newGame('pc1'); a.bc = 70; b.bc = 70;
  var la = E.clone(a.levers), lb = E.clone(b.levers); lb.govSpend = 5;
  var a1 = go(a, la), b1 = go(b, lb);
  check('Public and government affairs spending buys political capital and costs money', b1.pc > a1.pc + 1.5 && b1.last.result < a1.last.result - 4, 'PC ' + a1.pc.toFixed(1) + ' -> ' + b1.pc.toFixed(1) + ', result ' + a1.last.result.toFixed(1) + ' -> ' + b1.last.result.toFixed(1));
  check('Spending more buys less per dollar', E.govPc(6) / 6 < E.govPc(1) / 1 && E.govPc(100) <= RW.data.params.govAffairs.maxPc);
  var g = E.newGame('pc2'); for (var i = 0; i < 8; i++) { g.bc = 70; g = go(g, E.clone(g.levers)); }
  var w = E.newGame('pc2'); for (var j = 0; j < 8; j++) { w.bc = 20; w = go(w, E.clone(w.levers)); }
  check('A successful leader earns more political capital each quarter, a struggling one does not', E.pcIncome(g, g.levers).total > E.pcIncome(w, w.levers).total + 1 && w.pcTrack === 0, 'track ' + g.pcTrack.toFixed(2) + ' vs ' + w.pcTrack.toFixed(2));
})();
// Dec 17 NEC surplus: extra NEC investment, and moving NEC money to the National Network
(function () {
  function go(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); s.forecastMode = true; return E.resolveTurn(s, lv); }
  function rich(seed) { var g = E.newGame(seed); g.money.nec += 3000; return g; }
  var a = rich('nx'), b = rich('nx'), la = E.clone(a.levers), lb = E.clone(b.levers); lb.necExtra = { amt: 400, use: 'sogr' };
  var a1 = go(a, la), b1 = go(b, lb);
  check('Extra NEC investment spends NEC money on repair', b1.sogr > a1.sogr + 0.2 && a1.money.nec - b1.money.nec > 390, 'SOGR ' + a1.sogr.toFixed(2) + ' -> ' + b1.sogr.toFixed(2) + ', NEC account ' + Math.round(a1.money.nec) + ' -> ' + Math.round(b1.money.nec));
  var c = rich('nx'), lc = E.clone(c.levers); lc.necExtra = { amt: 400, use: 'mega' };
  var c1 = go(c, lc), mid = 'sawtooth', ma = a1.megaprojects.filter(function (m) { return m.id === mid; })[0], mc = c1.megaprojects.filter(function (m) { return m.id === mid; })[0];
  check('Extra NEC money speeds NEC megaprojects', mc.spent > ma.spent + 5 && c1.last.capital.extra.mega > 0, mid + ' ' + Math.round(ma.spent) + ' -> ' + Math.round(mc.spent));
  var d = rich('nx2'); d.necProjects = { southStation: { start: 0, end: 17, total: 1500, paidQ: 0, done: false } };
  var e = E.clone(d), ld = E.clone(d.levers), le = E.clone(e.levers); le.necExtra = { amt: 500, use: 'cap' };
  var d1 = go(d, ld), e1 = go(e, le);
  check('Extra NEC money pays capacity projects ahead and finishes them sooner', e1.necProjects.southStation.end < d1.necProjects.southStation.end && e1.necProjects.southStation.end >= 1 + 8, 'done turn ' + d1.necProjects.southStation.end + ' -> ' + e1.necProjects.southStation.end);
  var f = rich('nt'), g = rich('nt'), lf = E.clone(f.levers), lg = E.clone(g.levers); lg.initiatives = [{ type: 'necTransfer', amount: 1000 }];
  var f1 = go(f, lf), g1 = go(g, lg);
  check('Moving NEC surplus to the National Network costs political capital and NEC goodwill, and spares working capital', g1.pc < f1.pc - 5 && g1.meters.necPartners < f1.meters.necPartners - 2 && g1.money.nec < f1.money.nec - 500 && g1.money.reserve + g1.money.nn >= f1.money.reserve + f1.money.nn - 1e-6, 'reserve+NN ' + Math.round(f1.money.reserve + f1.money.nn) + ' -> ' + Math.round(g1.money.reserve + g1.money.nn) + ', pc ' + f1.pc.toFixed(1) + ' -> ' + g1.pc.toFixed(1) + ', partners ' + f1.meters.necPartners.toFixed(1) + ' -> ' + g1.meters.necPartners.toFixed(1) + ', nec ' + Math.round(f1.money.nec) + ' -> ' + Math.round(g1.money.nec));
})();
(function () {
  var s = E.newGame('draw'); s.money.nn = 0; s.money.iija = 0; s.money.nec = 1000; var r0 = s.money.reserve;
  E.chargeCapital(s, 100);
  check('National Network capital no longer draws NEC money automatically', s.money.nec === 1000 && s.money.reserve === r0 - 100);
  E.chargeCapital(s, 100, true);
  check('NEC capital still draws the NEC account first', s.money.nec === 900);
})();
// Dec 17 long distance: staffing, sleeper refresh, state partners for daily service
(function () {
  function go(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); s.forecastMode = true; return E.resolveTurn(s, lv); }
  var a = E.newGame('ld1'), b = E.newGame('ld1'), c = E.newGame('ld1'), la = E.clone(a.levers), lb = E.clone(b.levers), lc = E.clone(c.levers);
  lb.routes['empire-builder'].staff = -1; lc.routes['empire-builder'].staff = 1;
  var a1 = go(a, la), b1 = go(b, lb), c1 = go(c, lc), qa = route(a1, 'empire-builder').q, qb = route(b1, 'empire-builder').q, qc = route(c1, 'empire-builder').q;
  check('Lean onboard staffing cuts cost, loses sleeper riders and angers labor', qb.cost < qa.cost * 0.97 && qb.seg.sleeper.riders < qa.seg.sleeper.riders && b1.meters.labor < a1.meters.labor - 2, 'cost ' + qa.cost.toFixed(2) + ' -> ' + qb.cost.toFixed(2) + ', labor ' + a1.meters.labor.toFixed(1) + ' -> ' + b1.meters.labor.toFixed(1));
  check('Enhanced staffing costs more and earns more per sleeper rider', qc.cost > qa.cost && qc.seg.sleeper.rev / qc.seg.sleeper.riders > qa.seg.sleeper.rev / qa.seg.sleeper.riders * 1.03);
  var g = E.newGame('ld2'), lg = E.clone(g.levers); lg.initiatives = [{ type: 'sleeperRefresh', family: 'bilevel' }];
  var h = E.newGame('ld2'), lh = E.clone(h.levers);
  g = go(g, lg); h = go(h, lh);
  for (var i = 0; i < 5; i++) { g = go(g, E.clone(g.levers)); h = go(h, E.clone(h.levers)); }
  var rg = route(g, 'empire-builder').q.seg.sleeper, rh = route(h, 'empire-builder').q.seg.sleeper;
  check('A finished Superliner sleeper refresh lifts sleeper revenue on Superliner routes', E.refreshDone(g, 'bilevel') && rg.rev > rh.rev * 1.05, 'sleeper revenue ' + rh.rev.toFixed(2) + ' -> ' + rg.rev.toFixed(2));
  var k = E.newGame('ld3'); k.meters.states = 100;
  check('The Cardinal and the Sunset Limited can ask their states for daily service', E.ldStateCands(k).map(function (r) { return r.id; }).sort().join(',') === 'cardinal,sunset-limited');
  var ok = false, kk;
  for (var tr = 0; tr < 6 && !ok; tr++) {
    kk = E.newGame('ld3-' + tr); kk.meters.states = 100; var lk = E.clone(kk.levers); lk.initiatives = [{ type: 'ldState', route: 'cardinal' }];
    kk = go(kk, lk); kk = go(kk, E.clone(kk.levers)); ok = !!(kk.ldState && kk.ldState.cardinal);
  }
  kk = go(kk, E.clone(kk.levers));
  var cq = route(kk, 'cardinal');
  check('When the states agree, the Cardinal runs daily and they pay part of its loss', ok && cq.rt === 1 && cq.q.statePay > 0, 'rt ' + (cq && cq.rt) + ', state pays ' + (cq && cq.q.statePay.toFixed(2)));
})();
// Dec 17 meters: affairs spending focus and one-time actions
(function () {
  function go(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); s.forecastMode = true; return E.resolveTurn(s, lv); }
  var a = E.newGame('m1'), b = E.newGame('m1'), c = E.newGame('m1'), la = E.clone(a.levers), lb = E.clone(b.levers), lc = E.clone(c.levers);
  lb.govSpend = 6; lb.govFocus = 'states'; lc.govSpend = 6; lc.govFocus = 'public';
  var a1 = go(a, la), b1 = go(b, lb), c1 = go(c, lc);
  check('Affairs spending focused on the states lifts states and NEC partners', b1.meters.states > a1.meters.states + 0.5 && b1.meters.necPartners > a1.meters.necPartners + 0.5 && Math.abs(b1.meters.riders - a1.meters.riders) < 0.01);
  check('Affairs spending focused on the public lifts riders', c1.meters.riders > a1.meters.riders + 0.5);
  var g = E.newGame('m2'), h = E.newGame('m2'), lg = E.clone(g.levers); lg.initiatives = [{ type: 'act_laborCommittee' }];
  g = go(g, lg); h = go(h, E.clone(h.levers));
  for (var i = 0; i < 4; i++) { g = go(g, E.clone(g.levers)); h = go(h, E.clone(h.levers)); }
  check('The labor-management committee lifts labor over several quarters, and cannot be repeated at once', g.meters.labor > h.meters.labor + 2 && E.meterActBlocked(g, 'laborCommittee') !== '', 'labor ' + h.meters.labor.toFixed(1) + ' -> ' + g.meters.labor.toFixed(1));
  var o = E.newGame('m3'), lo = E.clone(o.levers); lo.initiatives = [{ type: 'act_indReview' }];
  var o0 = go(E.newGame('m3'), E.clone(E.newGame('m3').levers)); o = go(o, lo);
  check('An independent review lifts oversight but costs a little with riders and Congress', o.meters.oversight > o0.meters.oversight && o.meters.approps < o0.meters.approps);
})();
// Dec 17 capacity talks: richer offers and finished work raise the odds
(function () {
  var s = E.newGame('cap1'), r = E.capDealRoute(s, 'empire-builder'), d0 = E.capacityDeal(s, r, 1), d2 = E.capacityDeal(s, r, 1, 2);
  check('Offering to pay more raises the odds and the cost', d2.chance > d0.chance + 0.05 && Math.abs(d2.cost - d0.cost * 1.5) < 1e-6, d0.chance.toFixed(3) + ' -> ' + d2.chance.toFixed(3));
  var g = E.newGame('cap2'), sg = E.capDealRoute(g, 'nec-nh'), b0 = E.capacityDeal(g, sg, 1);
  g.megaprojects.filter(function (m) { return m.id === 'ert'; })[0].done = true;
  var b1 = E.capacityDeal(g, sg, 1);
  check('A finished project on the same segment makes its owners more willing', b1.built && b1.chance > b0.chance, b0.chance.toFixed(3) + ' -> ' + b1.chance.toFixed(3));
})();
// Dec 17 more capacity projects: proposed megaprojects wait until started; speed projects; Long Bridge
(function () {
  function go(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); s.forecastMode = true; return E.resolveTurn(s, lv); }
  var s = E.newGame('pm1'), idle = s.megaprojects.filter(function (m) { return E.megaIdle(m); });
  check('Fourteen proposed megaprojects start idle and draw nothing', idle.length === 14 && go(s, E.clone(s.levers)).megaprojects.filter(function (m) { return E.megaIdle(m); }).every(function (m) { return m.spent === 0; }));
  var a = E.newGame('pm2'), la = E.clone(a.levers); a.pc = 40; la.initiatives = [{ type: 'startMega', id: 'walk' }];
  var a1 = go(a, la), w = a1.megaprojects.filter(function (m) { return m.id === 'walk'; })[0];
  check('Starting a proposed megaproject costs its political capital, then it draws money', !E.megaIdle(w) && a1.pc <= 40 - 2 + 15);
  var a2 = go(a1, E.clone(a1.levers)), w2 = a2.megaprojects.filter(function (m) { return m.id === 'walk'; })[0];
  check('A started megaproject is funded from the bridges and tunnels share', w2.spent > 0, 'spent ' + w2.spent.toFixed(1));
  check('25 corridor capacity or speed projects in all', E.allProjects().length === 25 && E.allProjects().filter(function (p) { return p.tripTime; }).length === 2);
  var g = E.newGame('pm3'); g.necProjects = { frankford: { start: 0, end: 1, total: 300, paidQ: 8, done: true } };
  var tq = E.necProjectDef('frankford').tripTime;
  check('A finished speed project makes NEC trips faster', tq < 0);
  var h = E.newGame('pm4');
  check('Alexandria fourth track waits for Long Bridge; no extra main track upgrade on that segment', /Long Bridge/.test(E.necProjectBlocked(h, 'alexFour')) && /Long Bridge/.test(E.upgBlocked(h, E.upgTarget(h, 'va-wx'), 'double')));
  h.flags.longBridgeDone = true;
  check('With Long Bridge open, the Alexandria fourth track can start', E.necProjectBlocked(h, 'alexFour') === '');
})();

// Dec 18: Auto Train seats, VIA order extension, scrap sale, executive slots, host relationship in capacity talks
(function () {
  var s = E.newGame('d18');
  var at = route(s, 'auto-train');
  var s1 = E.resolveTurn(E.clone(s), E.clone(s.levers));
  var a1 = route(s1, 'auto-train'), fam = RW.data.families ? null : null;
  var berths = a1.sleepers * 44 * a1.rt * 2 * 91.25;
  check('Auto Train sleeper capacity comes from its berths', a1.q.seg.sleeper.cap > 0.5 * berths && a1.q.seg.sleeper.cap <= 0.8 * berths + 1, Math.round(a1.q.seg.sleeper.cap) + ' of ' + Math.round(berths) + ' berth-trips');
  // VIA order: an extension takes a car mix of its own
  (function () {
    var v = RW.data.orders.viaFleet.mix, m = E.orderMix('viaFleet', { coach: 40, sleeper: 80, diner: 0, baggage: 0 });
    check('A VIA extension can leave out diners and baggage cars', !!v && m.sleeper === 80 && E.orderLines('viaFleet', m).length === 2 && E.orderTotal('viaFleet', 1, m) === E.orderTotal('viaFleet', 1), E.orderLabel('viaFleet', 1, m));
  })();
  // VIA order: extending to three tranches runs at the three-tranche pace
  var sv = E.newGame('via'); sv.info = sv.info || { label: 'x' };
  var ev = RW.events.make(sv, 'viaOrder'); ev.choice = 0; RW.events.applyChoice(sv, ev, { notes: [] });
  var o = E.orderOpenOf(sv, 'viaFleet'), rate = function (st, oo) { return E.sum(oo.parts, function (p) { return st.pools[p.pool].parts.filter(function (q) { return q.id === p.id; })[0].perQuarter; }); };
  var r0 = rate(sv, o), lv = E.clone(sv.levers); lv.initiatives = [{ type: 'orderExtend', kind: 'viaFleet', tranches: 1 }];
  var sv2 = E.resolveTurn(sv, lv), o2 = E.orderOpenOf(sv2, 'viaFleet');
  check('Extending the VIA order to three tranches runs at the three-tranche pace', Math.abs(rate(sv2, o2) - r0 * E.orderRate(3) / E.orderRate(2)) < 1e-6 && E.lineForKind('viaFleet') === 'ldCars', r0.toFixed(1) + ' -> ' + rate(sv2, o2).toFixed(1));
  // scrap sale
  var sc = E.newGame('scrap'), nn0 = sc.money.nn, val = E.scrapValue(sc), lv3 = E.clone(sc.levers); lv3.initiatives = [{ type: 'scrapSale' }];
  var sc2 = E.resolveTurn(sc, lv3);
  check('Selling stored cars for scrap pays the National Network account and empties the pile', val > 0 && sc2.scrapPile.cars === 0 && sc2.history[sc2.history.length - 1].notes.some(function (n) { return /for scrap/.test(n); }), '$' + val.toFixed(1) + 'M');
  // executives add slots
  var se = E.newGame('slots'), base = E.initSlots(se); se.execs = { coo: { hired: -5 }, cfo: { hired: -5 } };
  check('Each executive in post adds an initiative slot', E.initSlots(se) === base + 2, base + ' -> ' + E.initSlots(se));
  // host relationship moves the odds of a capacity deal
  var sh = E.newGame('host'), rr = sh.routes.filter(function (r) { return r.active && r.line === 'LD' && r.hosts.CSX > 0.5; })[0];
  sh.meters.CSX = 50; var lo = E.capacityDeal(sh, rr, 1, 0).chance; sh.meters.CSX = 90; var hi = E.capacityDeal(sh, rr, 1, 0).chance;
  check('A better host relationship raises the odds of a capacity deal', hi > lo + 0.1, rr.id + ': ' + Math.round(lo * 100) + '% -> ' + Math.round(hi * 100) + '%');
  check('The Madison extension is a new-route project', !!sc.projects['hiawatha-west']);
})();

// Dec 18: retiring every Metroliner cab car once all trains are Airo sets must not strand the push-pull routes
(function () {
  var st = E.newGame('mc3'), am = st.pools.amfleet1.parts.filter(function (p) { return p.id === 'amfleet'; })[0], ai = st.pools.amfleet1.parts.filter(function (p) { return p.id === 'airoDual'; })[0];
  ai.units = ai.target = am.units + (ai.units || 0); am.units = 0;
  function step(tw) { var lv = E.clone(st.levers); st.inbox.forEach(function (e) { e.choice = 0; }); if (tw) tw(lv); st = E.resolveTurn(st, lv); }
  step(); step(function (lv) { lv.retire = { cabMetro: 20 }; }); step(); step();
  var k = route(st, 'keystone');
  check('Retiring every Metroliner cab car after Airo takes over leaves Keystone running', E.sum(st.pools.cabMetro.parts, function (p) { return p.units; }) === 0 && k.q.riders > 0 && isFinite(st.bc) && k.pools.indexOf('cabMetro') < 0, Math.round(k.q.riders) + ' riders, board ' + st.bc);
})();
// Dec 19: older saves, the staff-and-equipment line, and indices that top out at 100
(function () {
  // a save from before the Piedmont was split out has no target route for the Kings Mountain extension
  var so = E.newGame('old'); so.routes = so.routes.filter(function (r) { return r.id !== 'piedmont'; });
  var pj = RW.data.newRoutes.filter(function (x) { return x.id === 'nc-kings-mountain'; })[0], h = null, err = '';
  try { h = E.projectHost(so, pj); E.hostOfferCost(so, pj); } catch (e) { err = e.message; }
  check('A new-route project whose target route is missing from an older save does not break the New routes tab', !err && h && typeof h.name === 'string', err);
  // the staff and equipment line is split into its parts
  var sw = E.newGame('wf'), lv = E.clone(sw.levers); sw.inbox.forEach(function (e) { e.choice = 0; });
  var sw2 = E.resolveTurn(sw, lv), op = sw2.history[sw2.history.length - 1].flow.opsParts;
  check('The staff and equipment cost adds up from its parts', Math.abs(op.staff + op.trainees + op.kept + op.leases - op.crews) < 1e-6, 'total ' + op.crews.toFixed(1) + ', trainees ' + op.trainees.toFixed(1));
  // at 100, state of good repair and stations draw only what holds them there
  var sg = E.newGame('sogr'); sg.sogr = 100; sg.stationQ = 100; sg.megaprojects.forEach(function (m) { m.done = true; });
  var lvg = E.clone(sg.levers); lvg.capitalSplit = { bt: 20, sogr: 30, fleet: 0, stations: 50, ada: 0, other: 0 }; sg.inbox.forEach(function (e) { e.choice = 0; });
  var sg2 = E.resolveTurn(sg, lvg), cap = sg2.history[sg2.history.length - 1].capital, P = RW.data.params;
  var hold = P.sogrDecayQ / P.sogrPerMillion / P.outageEfficiency[lvg.outage || 'standard'];
  check('State of good repair at 100 draws only what holds it there', cap.spent.sogr + cap.btLeftover <= hold + 1 && sg2.sogr > 99, 'drew ' + (cap.spent.sogr + cap.btLeftover).toFixed(0) + ' of ' + hold.toFixed(0) + ', index ' + sg2.sogr.toFixed(1));
  check('Stations at 100 draw only what holds them there', sg2.stationQ > 99 && cap.spent.stations <= 2.25 * RW.data.stationsBaseQ * sg.costIndex + 1, 'spent ' + cap.spent.stations.toFixed(0));
})();
// Dec 20: business-class Acela cars, and a NaN that would spread is repaired and logged
(function () {
  check('A lengthened NextGen Acela seats 386 plus three business-class cars', RW.data.acelaLengthen.seats === 533);
  // a route missing a field it needs turns its results into NaN, which used to spread to the board meter
  var s = E.newGame('nan'), rr = s.routes.filter(function (r) { return r.active && r.line === 'SS'; })[0]; delete rr.miles;
  var lv = E.clone(s.levers); s.inbox.forEach(function (e) { e.choice = 0; });
  var s2 = E.resolveTurn(s, lv), h = s2.last;
  check('A NaN in the game state is repaired and logged instead of spreading', isFinite(s2.bc) && isFinite(h.otp) && isFinite(h.riders) && s2.nanLog && s2.nanLog.length === 1, s2.nanLog ? s2.nanLog[0].paths.slice(0, 3).join(' ') : 'no log');
  var s3 = E.resolveTurn(s2, E.clone(s2.levers));
  check('After the repair the next quarter keeps the board meter finite', isFinite(s3.bc) && isFinite(s3.last.otp) && isFinite(s3.last.riders), s3.nanLog[0].n + ' values repaired');
})();
// Dec 20: Airo sets cost less to overhaul than the Amfleet cars they replace
(function () {
  var s = E.newGame('maint'), lv = E.clone(s.levers), f0 = E.capitalHold(s, lv).fleet;
  var am = s.pools.amfleet1.parts.filter(function (p) { return p.id === 'amfleet'; })[0], ai = s.pools.amfleet1.parts.filter(function (p) { return p.id === 'airoDual'; })[0];
  var n = Math.min(60, am.units); am.units -= n; ai.units = (ai.units || 0) + n / (ai.unitsPerSet || 1);
  var f1 = E.capitalHold(s, lv).fleet;
  check('Replacing Amfleet cars with Airo lowers the overhaul bill', f1 < f0 - 0.5, f0.toFixed(1) + ' -> ' + f1.toFixed(1));
  var h = E.capitalHold(s, lv);
  check('The capital table can show what holds each index steady', h.sogr > 0 && h.safety >= 0 && isFinite(h.ohFunded), 'SOGR ' + h.sogr.toFixed(0) + ', safety ' + h.safety.toFixed(0));
})();
// Dec 21: Amtrak brings back the Silver Star and Capitol Limited in March 2027; the S-Line's planned through
// trains; a route with no cars of its type left no longer turns the game's numbers into NaN
(function () {
  var r1 = run(1).s;
  check('The Floridian ends and the Silver Star and Capitol Limited return after the first quarter', !route(r1, 'floridian').active && route(r1, 'silver-star').active && route(r1, 'capitol-limited').active && r1.restoreAt === null);
  var r2 = E.resolveTurn(r1, E.clone(r1.levers));
  check('The switch happens once (no repeat, no repaired values)', r2.last.notes.filter(function (n) { return /Capitol Limited and Silver Star are back/.test(n); }).length === 0 && !(r2.nanLog && r2.nanLog.length), r2.nanLog ? JSON.stringify(r2.nanLog) : '');
  // an older save with the Floridian still running switches at the end of its current quarter
  var old = run(3, function (s) { s.restoreAt = null; s.flags.restore27 = true; }).s;
  delete old.flags.restore27; old.restoreAt = null;
  var o2 = E.resolveTurn(old, E.clone(old.levers));
  check('An older save switches at the end of the quarter it is in', route(old, 'floridian').active && !route(o2, 'floridian').active && route(o2, 'silver-star').active);
  check('The restore initiative is no longer offered', RW.initiatives.restore.hidden === true);
  // the S-Line opens with three trains through to Charlotte and one to Raleigh, and its miles grow to match
  var s = E.newGame('sline'); E.ensureProjects(s);
  var st = s.projects['s-line']; st.gates = { plan: true, host: true, fund: true }; st.dormant = false; delete st.na; st.buildEnd = s.turn + 1;
  s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, E.clone(s.levers));
  var sl = route(s, 's-line'), al = s.levers.corr.vanc.alloc['s-line'];
  check('The S-Line opens running three trains to Charlotte and one to Raleigh from Washington', sl.active && al.C === 3 && al.G === 1 && !al.S, JSON.stringify(al));
  check('Its through trains count their full miles', sl.miles > 350, sl.miles.toFixed(0) + ' miles');
  var lv = E.clone(s.levers); E.setAlloc(s, lv, 's-line', 'S', 4, RW.data.corridors.filter(function (c) { return c.key === 'vanc'; })[0]);
  s.inbox.forEach(function (e) { e.choice = 0; }); var s2 = E.resolveTurn(s, lv), sl2 = route(s2, 's-line');
  check('Cutting the S-Line back to Richmond–Raleigh shortens it to 162 miles', Math.abs(sl2.miles - 162) < 1 && s2.levers.corr.vanc.alloc['s-line'].S === 4, sl2.miles.toFixed(0));
  // every Superliner retired: running routes and a new Superliner route stay finite; the new one opens on single-level cars
  var g = E.newGame('nosl'); E.ensureProjects(g);
  ['slCoach', 'slSleeper', 'slSupport'].forEach(function (p) { g.pools[p].parts.forEach(function (pt) { pt.units = 0; }); });
  var gs = g.projects['north-coast']; gs.gates = { plan: true, host: true, fund: true }; gs.dormant = false; delete gs.na; gs.buildEnd = g.turn + 1;
  for (var i = 0; i < 2; i++) { g.inbox.forEach(function (e) { e.choice = 0; }); g = E.resolveTurn(g, E.clone(g.levers)); }
  var nc = route(g, 'north-coast');
  check('With no Superliners left, a long-distance route opens on single-level cars', nc.active && nc.family === 'single' && nc.q && nc.q.riders > 0, nc.family + ', ' + (nc.q ? Math.round(nc.q.riders) : 0) + ' riders');
  check('Routes left on Superliners with none left keep finite numbers', !(g.nanLog && g.nanLog.length) && g.routes.every(function (r) { return !r.q || (isFinite(r.q.otp) && isFinite(r.q.demand)); }), g.nanLog ? JSON.stringify(g.nanLog[0]) : '');
})();
// Dec 21: a route can ask for Charger or P42 diesels; Chargers mean fewer Amtrak-caused delays
(function () {
  function one(set) { var s = E.newGame('loco'); s.inbox.forEach(function (e) { e.choice = 0; }); var lv = E.clone(s.levers); if (set) set(lv); return E.resolveTurn(s, lv); }
  var mix = one(), ch = one(function (lv) { lv.routes.cardinal.loco = 'alc42'; }), p4 = one(function (lv) { lv.routes.cardinal.loco = 'p42'; });
  var o = function (x) { return route(x, 'cardinal').q.otp; };
  check('Chargers on the Cardinal raise its OTP; P42s lower it', o(ch) > o(mix) + 0.3 && o(p4) < o(mix) - 0.3 && o(ch) - o(p4) < 4, o(p4).toFixed(1) + ' / ' + o(mix).toFixed(1) + ' / ' + o(ch).toFixed(1));
  var all = one(function (lv) { Object.keys(lv.routes).forEach(function (id) { lv.routes[id].loco = 'alc42'; }); }), LP = E.locoPlan(all);
  check('Asking for more Chargers than exist shares them out, with P42s for the rest', LP.got.alc42 < 1 && LP.got.alc42 > 0 && Object.keys(LP.avail).every(function (id) { return isFinite(LP.avail[id]); }) && !(all.nanLog && all.nanLog.length), (100 * LP.got.alc42).toFixed(0) + '% covered');
  var old = E.newGame('loco'), lvo = E.clone(old.levers); Object.keys(lvo.routes).forEach(function (id) { delete lvo.routes[id].loco; }); old.inbox.forEach(function (e) { e.choice = 0; });
  check('Levers from before the locomotive choice still run (whatever is free)', Math.abs(route(E.resolveTurn(old, lvo), 'cardinal').q.otp - o(mix)) < 1e-6);
})();
// Dec 29: trips run by Airo sets need no locomotive, except an electric set past the end of the wire
(function () {
  var s = E.newGame('airoloco'), n0 = E.locoPlan(s, s.levers).need, d0 = E.poolCheck(s, s.levers).dieselLoco.needed;
  s.pools.amfleet1.parts.forEach(function (p) { if (p.airoType) p.units = 200; });
  var lv = E.clone(s.levers), LP = E.locoPlan(s, lv), pc = E.poolCheck(s, lv);
  check('Routes fully on Airo ask for no diesels; needs elsewhere stay', LP.need.vermonter < 0.01 && LP.need['empire-south'] < 0.01 && n0.vermonter > 1 && Math.abs(LP.need.cardinal - n0.cardinal) < 1e-9 && Math.abs(LP.need['heartland-flyer'] - n0['heartland-flyer']) < 1e-9, n0.vermonter.toFixed(2) + ' to ' + LP.need.vermonter.toFixed(2));
  check('Airo sets free up locomotives in the pool', pc.dieselLoco.needed < d0 - 5, d0.toFixed(1) + ' to ' + pc.dieselLoco.needed.toFixed(1));
  lv.routes.vermonter.airo = 'electric';
  check('An electric Airo set still needs a diesel past the wire', Math.abs(E.locoPlan(s, lv).need.vermonter - n0.vermonter) < 1e-9);
  s.inbox.forEach(function (e) { e.choice = 0; });
  var t = E.resolveTurn(s, E.clone(s.levers));
  check('Quarter runs with finite numbers after Airo takes over', !(t.nanLog && t.nanLog.length) && t.pools.dieselLoco.demand < s.pools.dieselLoco.demand0);
  // an older save's coach and sleeper markets are re-split to the same figures a new game has
  var a = E.newGame('fares'), b = E.clone(a), D = RW.data, S = D.sleeper, sl0 = S.riderShareLD, rv0 = S.revenueShareLD;
  S.riderShareLD = S.old.riderShareLD; S.revenueShareLD = S.old.revenueShareLD; var o = E.newGame('fares'); S.riderShareLD = sl0; S.revenueShareLD = rv0;
  o.routes.forEach(function (r) { delete r.fareYear; }); o.inbox.forEach(function (e) { e.choice = 0; }); b.inbox.forEach(function (e) { e.choice = 0; });
  var x = E.resolveTurn(o, E.clone(o.levers)), y = E.resolveTurn(b, E.clone(b.levers)), g = function (z, k) { return route(z, 'lake-shore').segs[1][k]; };
  check('An older save picks up the 2024 long-distance fares', Math.abs(g(x, 'share') - g(y, 'share')) < 1e-6 && Math.abs(g(x, 'y0') / g(y, 'y0') - 1) < 1e-6, g(x, 'y0').toFixed(0) + ' vs ' + g(y, 'y0').toFixed(0));
  vm.runInContext(fs.readFileSync(path.join(root, 'js/data/guide.js'), 'utf8'), ctx);
  var U = D.updates; check('Game updates are dated, newest first, and the newest has an id', U.length > 15 && U[0].id && U.every(function (u, i) { return /^\d{4}-\d\d-\d\d$/.test(u.date) && u.title && u.text && (!i || u.date <= U[i - 1].date); }));
})();
// Dec 30: faster track saves cars, locomotives and running costs; the OIG and press meter matters; the bill card shows its odds
(function () {
  var s = E.newGame('fast', { endless: true }), lv = E.clone(s.levers), D = RW.data;
  check('No finished track work, no time saved', (E.trackTimes(s), s.routes.every(function (r) { return !r.fast; })));
  var up = E.clone(s); up.upgrades = up.upgrades || {};
  D.vanc.segments.forEach(function (g) { up.upgrades[g.id + ':speed'] = { route: g.id, kind: 'speed', done: true, doneTurn: 0 }; });
  E.trackTimes(up);
  var a = E.locoPlan(s, lv).need, b = E.locoPlan(up, lv).need;
  check('Faster segments cut the locomotives long-distance and state trains need', b['silver-meteor'] < a['silver-meteor'] - 0.02 && b.carolinian < a.carolinian && Math.abs(b.cardinal - a.cardinal) < a.cardinal * 0.05 && b['heartland-flyer'] === a['heartland-flyer'], a['silver-meteor'].toFixed(2) + ' to ' + b['silver-meteor'].toFixed(2));
  var run1 = function (z) { z = E.clone(z); z.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(z, E.clone(z.levers)); }, x = run1(s), y = run1(up);
  check('Faster segments lower running costs', route(y, 'piedmont').q.cost < route(x, 'piedmont').q.cost * 0.995 && Math.abs(route(y, 'surfliner').q.cost / route(x, 'surfliner').q.cost - 1) < 0.005, route(x, 'piedmont').q.cost.toFixed(2) + ' to ' + route(y, 'piedmont').q.cost.toFixed(2));
  var seg = E.clone(D.vanc.segments[0]); seg.seg = true;
  var sv = E.upgSavings(s, seg, 'speed'), z0 = E.upgSavings(s, seg, 'sidings');
  check('An upgrade lists the routes, equipment and money it saves', sv.routes.length > 3 && sv.cost > 0 && sv.locos > 0 && sv.cars > 0 && !z0.routes.length, sv.routes.length + ' routes, ' + sv.cars.toFixed(1) + ' cars, $' + sv.cost.toFixed(2) + 'M');
  var hi = E.clone(s), lo = E.clone(s); hi.meters.oversight = 70; lo.meters.oversight = 30;
  check('A better name with the OIG and press lowers the odds of audits and hostile hearings', RW.events.oigOdds(hi) < RW.events.oigOdds(s) && RW.events.oigOdds(lo) > RW.events.oigOdds(s) && RW.events.hearingOdds(hi) < RW.events.hearingOdds(lo));
  var pub = E.clone(s), l2 = E.clone(s.levers), l0 = E.clone(s.levers); l2.govSpend = 10; l2.govFocus = 'public'; pub.inbox.forEach(function (e) { e.choice = 0; });
  check('Public spending raises the OIG and press standing', E.resolveTurn(pub, l2).meters.oversight > E.resolveTurn(pub, l0).meters.oversight + 0.5);
  var c1 = E.clone(s), c2 = E.clone(s); c1.meters.authorizers = 90; c2.meters.authorizers = 30; c1.meters.labor = c2.meters.labor = 50;
  var k1 = RW.events.make(c1, 'reauth'), k2 = RW.events.make(c2, 'reauth');
  check('The surface transportation bill shows the odds it uses', /51% chance/.test(k1.choices[0].detail) && /27% chance/.test(k2.choices[0].detail) && Math.abs(k1.ctx.chance - 0.51) < 1e-9);
})();
// Dec 21: Airo comes in four types, bought and assigned separately; dual-mode sets skip engine changes
(function () {
  var g = E.newGame('airo'), pts = g.pools.amfleet1.parts.filter(function (p) { return p.airoType; });
  check('The eastern Airo order is split into dual-mode, battery and 10-car electric sets', ['dual', 'battery', 'electric'].every(function (k) { return pts.some(function (p) { return p.airoType === k; }); }) && E.sum(pts, function (p) { return p.target; }) === 83, pts.map(function (p) { return p.id + ' ' + p.target; }).join(', '));
  // a game with every eastern set delivered
  function full(seed) { var s = E.newGame(seed); s.pools.amfleet1.parts.forEach(function (p) { if (p.airoType && p.target) p.units = p.target; }); return s; }
  function one(s, set) { s = E.clone(s); s.inbox.forEach(function (e) { e.choice = 0; }); var lv = E.clone(s.levers); if (set) set(lv); return { s: E.resolveTurn(s, lv), errs: E.validateLevers(s, lv) }; }
  var f = full('airo2'), base = one(f), dsl = one(f, function (lv) { lv.routes['va-norfolk'].airo = 'diesel'; lv.routes['empire-west'].airo = 'dual'; });
  var rd = function (x, id) { return route(x.s, id).q.riders; };
  check('Dual-mode sets on the Norfolk trains skip the Washington engine change and draw more riders than diesel-only sets', rd(base, 'va-norfolk') > rd(dsl, 'va-norfolk') * 1.02, Math.round(rd(dsl, 'va-norfolk')) + ' -> ' + Math.round(rd(base, 'va-norfolk')));
  var bt = one(f, function (lv) { lv.routes['va-norfolk'].airo = 'battery'; });
  check('Diesel-battery sets run the Norfolk trains with no engine change', !bt.errs.length && rd(bt, 'va-norfolk') > rd(dsl, 'va-norfolk') && E.airoFit(f, route(f, 'va-norfolk'), 'battery') === 'native' && E.airoFit(f, route(f, 'ner'), 'battery') === 'no', bt.errs.join(' '));
  var lc = E.clone(f.levers), w0 = E.airoPlan(f, lc).types.dual.want, c0 = E.poolCheck(f, lc).amfleet1.cover, g0 = E.groupCover(f, lc, 'acela');
  lc.routes['va-norfolk'].cars += 2; lc.routes.acela.rt += 2;
  check('Fleet needs follow the cars and trips being set', E.airoPlan(f, lc).types.dual.want > w0 && E.poolCheck(f, lc).amfleet1.cover < c0 && E.groupCover(f, lc, 'acela') < g0, [w0, E.airoPlan(f, lc).types.dual.want, g0].map(function (x) { return x.toFixed(2); }).join(' '));
  check('Dual-mode sets on an Empire train need an engine change and lose riders against battery sets', rd(dsl, 'empire-west') < rd(base, 'empire-west'), Math.round(rd(base, 'empire-west')) + ' -> ' + Math.round(rd(dsl, 'empire-west')));
  var bad = one(f, function (lv) { lv.routes.ner.airo = 'diesel'; lv.routes.downeaster.airo = 'electric'; });
  check('Diesel-only sets cannot run Boston–Washington, nor electric sets a route with no wire', bad.errs.filter(function (e) { return /cannot run this route/.test(e); }).length === 2, bad.errs.filter(function (e) { return /Airo/.test(e); }).join(' | '));
  // with no diesel-only sets, a route that asks for them stays on Amfleet cars and gains nothing
  var AP = E.airoPlan(f, (function () { var lv = E.clone(f.levers); lv.routes['va-norfolk'].airo = 'diesel'; return lv; })());
  check('A type with no sets covers none of the trips that ask for it', AP.routes['va-norfolk'].share === 0 && AP.routes['va-norfolk'].time === 0);
  // ordering a type adds sets of that type
  var o = E.newGame('airo3'); o.inbox.forEach(function (e) { e.choice = 0; }); var lvo = E.clone(o.levers); lvo.initiatives = [{ type: 'order', kind: 'airoDieselOption', tranches: 1 }];
  var o2 = E.resolveTurn(o, lvo), dp = o2.pools.amfleet1.parts.filter(function (p) { return p.airoType === 'diesel'; });
  check('Ordering diesel-only Airo sets adds diesel-only sets', dp.length === 1 && dp[0].target === 5, dp.map(function (p) { return p.id + ' ' + p.target; }).join(', '));
  // a save from before the types: its one eastern order splits by type, and its option orders are dual-mode
  var old = E.newGame('airo4'), pl = old.pools.amfleet1;
  pl.parts = pl.parts.filter(function (p) { return !p.baseAiro; }).concat([{ id: 'airoNec', name: 'Airo NEC trainsets', units: 30, unitsPerSet: 6, target: 75, perQuarter: 3, startTurn: 3, age: 1, avail: 0.93, avail0: 0.93, seatsFactor: 1.1 }, { id: 'airoOpt', name: 'Airo option sets', units: 2, unitsPerSet: 6, target: 10, perQuarter: 2, avail: 0.93, avail0: 0.93 }]);
  E.necEnsure(old);
  var by = function (k) { return E.sum(pl.parts.filter(function (p) { return p.airoType === k; }), function (p) { return p.units; }); };
  check('An older save keeps its delivered Airo sets, split by type', !pl.parts.some(function (p) { return p.id === 'airoNec'; }) && by('dual') + by('battery') === 32 && by('dual') > by('battery') && pl.parts.some(function (p) { return p.id === 'airoElec'; }), 'dual ' + by('dual') + ', battery ' + by('battery'));
})();
(function () {
  var g = E.newGame('airo5'), AP = E.airoPlan(g, g.levers);
  check('The Mardi Gras Service is left out of Airo assignment (no Amtrak plan for it)', !AP.routes['mardi-gras'] && !!AP.routes['va-norfolk']);
})();

// Dec 21: connecting buses
(function () {
  var BU = RW.buses;
  var g = E.newGame('bus1'), c = BU.calc(g, null, true);
  var gr = ['gr1', 'gr1c', 'gr3', 'gr5', 'gr6', 'gr7', 'gr10', 'gr15', 'gr18', 'gr19', 'gr99'], cost = 0;
  gr.forEach(function (id) { cost += 4 * c.routes[id].cost; });
  check('Gold Runner buses reproduce the FY2025 cost to California (about $18.7M without Route 40)', Math.abs(cost - 18.71) < 0.05, cost.toFixed(2));
  check('Route 7 covers about 61% of its cost, as in the Thruway study', Math.abs(c.routes.gr7.cover - 0.607) < 0.02, c.routes.gr7.cover.toFixed(3));
  var study = { gr1: 1.87, gr1c: 1.10, gr3: 1.95, gr5: 0.45, gr6: 1.54, gr15: 0.49, gr19: 1.21, gr99: 4.12 };
  check('Contracted Gold Runner routes match the Thruway study\'s cost recovery', Object.keys(study).every(function (id) { return Math.abs(c.routes[id].cover - study[id]) < 0.02; }), Object.keys(study).map(function (id) { return id + ' ' + c.routes[id].cover.toFixed(2); }).join(' '));
  check('Interline routes are measured against the cost of running the bus, not the top-up', g.bus.order.every(function (id) { return g.bus.routes[id].contract !== 'interline' || c.routes[id].cover < 2; }));
  var v1 = E.newGame('bus1'); v1.bus.v = 1; v1.bus.order.forEach(function (id) { delete v1.bus.routes[id].tk; v1.bus.routes[id].fare0 = 20; });
  v1.bus.routes.cc21.rt = v1.bus.routes.cc21.rt0 = v1.bus.floor.cc21 = v1.levers.bus.cc21 = 1; v1.bus.routes.cc21.vmt0 /= 2; delete v1.levers.busV; BU.ensure(v1); BU.ensure(v1, v1.levers);
  check('Bus games started before the fare fix take the corrected fares', v1.bus.order.every(function (id) { return v1.bus.routes[id].fare0 === g.bus.routes[id].fare0 && v1.bus.routes[id].tk === g.bus.routes[id].tk; }) && v1.levers.bus.cc21 === 2 && !BU.validate(v1, v1.levers).length);
  check('Every state starts within its bus budget', Object.keys(g.bus.budgets).every(function (k) { return c.states[k].net * 4 <= g.bus.budgets[k] + 1e-6; }));
  var b4 = run(4, null, 'bus2');
  check('An unchanged bus network changes no train riders and no money', Math.abs(b4.s.bus.last.calc.trainDelta) < 1 && Math.abs(b4.s.bus.last.amtrakDelta) < 0.02, b4.s.bus.last.calc.trainDelta.toFixed(1) + ' riders, ' + b4.s.bus.last.amtrakDelta.toFixed(3));
  var add = run(4, function (s, lv) { lv.bus.gr1 = 13; }, 'bus2');
  check('More Route 1 buses add Gold Runner train riders', add.errs.length === 0 && add.s.history[3].riderPush.buses > 1000, add.errs.join(' ') || add.s.history[3].riderPush.buses.toFixed(0));
  var cut = run(1, function (s, lv) { lv.bus.gr7 = 2; }, 'bus2');
  check('Cutting a state-funded bus needs the state\'s agreement', cut.errs.some(function (e) { return /agreement/.test(e); }));
  var over = run(1, function (s, lv) { lv.bus.gr1 = 22; }, 'bus2');
  check('Adding buses beyond a state\'s budget needs a bigger budget', over.errs.some(function (e) { return /budget/.test(e); }));
  var am = run(1, function (s, lv) { lv.bus.txhn = 0; }, 'bus2');
  check('Amtrak can cut its own bus connections without asking', am.errs.length === 0, am.errs.join(' '));
  var ask = run(3, function (s, lv, t) { if (t === 0) { lv.bus.gr7 = 0; lv.initiatives.push({ type: 'bus_cut', route: 'gr7', to: 0 }); } }, 'bus2');
  var ended = ask.s.bus.routes.gr7.status === 'ended';
  check('Asking a state to cut a weak route can be queued with the lower number', ask.errs.length === 0, ask.errs.join(' '));
  if (ended) check('Ending Route 7 costs Gold Runner train riders', ask.s.history[2].riderPush.buses < -5000, ask.s.history[2].riderPush.buses.toFixed(0));
  else check('A refused cut puts the buses back', ask.s.levers.bus.gr7 === 4, String(ask.s.levers.bus.gr7));
  var nr = run(4, function (s, lv, t) { if (t === 0) lv.initiatives.push({ type: 'bus_newRoute', cand: 'nmacon', rt: 1 }); }, 'bus2');
  var nb = nr.s.bus.routes.nmacon;
  check('A new Amtrak bus route needs no talks, hires a carrier and opens the next quarter', nb && nb.status === 'open' && nb.opened === 1, nb ? nb.status + ' ' + nb.opened : 'none');
  check('The new route adds Crescent riders and costs Amtrak money', nr.s.bus.last.calc.routes.nmacon.dTrain > 0 && nr.s.bus.last.amtrakDelta < 0);
  var XB = RW.data.buses, all = XB.routes.concat(XB.candidates), regs = XB.regions.map(function (r) { return r[0]; });
  var badC = all.filter(function (d, i) {
    var isC = XB.candidates.indexOf(d) >= 0;
    return all.findIndex(function (e) { return e.id === d.id; }) !== i || !RW.data.routes.some(function (r) { return r.id === d.feeds; }) || (d.funder !== 'amtrak' && !XB.states[d.funder]) ||
      d.src.some(function (k) { return !RW.data.sources[k]; }) || (isC && (regs.indexOf(d.region) < 0 || !XB.bases[d.basis] || (d.region === 'long-distance') !== (d.funder === 'amtrak')));
  }).map(function (d) { return d.id; });
  check('Every bus route has a train, a funder, sources and a region; only long-distance ones are paid by Amtrak', !badC.length, badC.join(' '));
  var badF = XB.candidates.filter(function (d) { var f = BU.forecast(g, d, d.rt); return !(f.riders > 0 && f.cost > 0 && f.cover > 0.2 && f.cover < 20 && f.train > 0); }).map(function (d) { return d.id; });
  check('Every new bus route has a sensible forecast', !badF.length, badF.join(' '));
  var bo = BU.canTalk(g, 'busOnly', { route: 'txhn' });
  check('Federal law keeps bus-only tickets off Amtrak-funded buses', /24305/.test(bo || ''));
  var tkd = run(1, function (s, lv) { lv.bus.azgc = 6; s.bus.routes.kcok.rt = 5; }, 'bus2'), tb = tkd.s.bus.routes;
  check('Round trips on ticketing deals stay at the bus company\'s schedule', tkd.errs.length === 0 && tb.azgc.rt === tb.azgc.rt0 && tb.kcok.rt === tb.kcok.rt0 && tkd.s.levers.bus.azgc === tb.azgc.rt0, tkd.errs.join(' ') + tb.azgc.rt);
  // a route the state ended can come back
  var rb = null; for (var i = 0; i < 12 && !(rb && rb.s.bus.routes.gr7.back); i++) rb = run(3, function (s, lv, t) {
    if (t === 0) { E.clone(s); s.bus.routes.gr7.status = 'ended'; s.bus.routes.gr7.rt = 0; s.bus.floor.gr7 = 0; lv.bus.gr7 = 0; s.bus.budgets.CA = 0.1; }
    if (t === 1) lv.initiatives.push({ type: 'bus_restore', route: 'gr7' });
  }, 'busback' + i);
  var g7 = rb.s.bus.routes.gr7, lastB = rb.s.bus.last.calc;
  check('A state can bring back a bus route it ended, at its original round trips', rb.errs.length === 0 && g7.back && (g7.status === 'open' || g7.status === 'nobid') && g7.rt === g7.rt0 && rb.s.levers.bus.gr7 === g7.rt0, rb.errs.join(' ') + ' ' + g7.status + ' ' + g7.rt);
  check('A state that brings a route back pays for it', lastB.states.CA.over < 0.05, lastB.states.CA.over.toFixed(3));
  check('Until it is back, the lost riders still count', rb.s.history[1].riderPush.buses < -5000, rb.s.history[1].riderPush.buses.toFixed(0));
  var gx = E.clone(g), before = JSON.stringify(gx.bus); gx.bus.routes.gr7.status = 'ended'; gx.bus.routes.gr7.rt = 0; before = JSON.stringify(gx.bus);
  var rs = BU.restored(gx, 'gr7');
  check('The forecast for a returning route matches the route and changes nothing', Math.abs(rs.riders - c.routes.gr7.riders) < 1 && JSON.stringify(gx.bus) === before && rs.train > 0);
  check('A running route cannot be brought back', !!BU.canTalk(g, 'restore', { route: 'gr7' }));
  // an old save gains the bus network
  var o = E.newGame('bus3'); o.inbox.forEach(function (e) { e.choice = 0; }); delete o.bus; delete o.levers.bus; var lv = E.clone(o.levers); delete lv.bus;
  var errs = E.validateLevers(o, lv), o2 = errs.length ? null : E.resolveTurn(o, lv);
  check('Old saves gain the bus network', !!o2 && !!o2.bus && o2.bus.order.length === RW.data.buses.routes.length, errs.join(' '));
})();
// ---------- the network map ----------
(function () {
  var m = RW.data.map, miss = [];
  function bad(p) { return p.split(' ').some(function (c) { return !m.stations[c.split(':')[0]]; }); }
  RW.data.routes.concat(RW.data.newRoutes).forEach(function (r) { if (E.isProduct(r.id) || m.alt[r.id] || r.kind === 'daily') return; if (!(m.paths[r.id] || []).length) miss.push(r.id); });
  Object.keys(m.paths).forEach(function (k) { if (m.paths[k].some(bad)) miss.push(k); });
  Object.keys(m.alt).forEach(function (k) { Object.keys(m.alt[k]).forEach(function (o) { if (bad(m.alt[k][o])) miss.push(k + o); }); });
  RW.data.buses.routes.concat(RW.data.buses.candidates).forEach(function (b) { if (!(m.buses[b.id] || []).length || m.buses[b.id].some(bad)) miss.push(b.id); });
  check('Every route, project and bus has a path on the map, through known stations', !miss.length, miss.join(' '));
  var s = E.newGame('map1'), lv = E.clone(s.levers), sv = RW.map.services(s, lv), n = RW.map.net(sv.trains);
  function mapped(C, seg, edge, spare) { return [E.necUse(s, lv, C)[seg].total + (spare || 0), n[edge] ? n[edge].n : 0]; }
  var CC = E.CORR(), np = mapped(CC[0], 'nec-pn', 'NWK-NYP'), hb = mapped(CC[0], 'nec-hb', 'BOS-PVD'), em = mapped(CC[1], 'emp-nk', 'NYP-POU'), va = mapped(CC[2], 'va-xr', 'FBG-RVR'), nc = mapped(CC[2], 'va-gc', 'RGH-GRO');
  check('Trains on the map match the corridor timetables', np[0] === np[1] && hb[0] === hb[1] && em[0] === em[1] && va[0] === va[1], [np, hb, em, va].join(' | '));
  check('Every running route is drawn', sv.trains.every(function (t) { return t.pieces.length; }) && sv.trains.length === s.routes.filter(function (r) { return r.active && !r.suspended; }).length);
  lv.routes.wolverine.rt = 5; lv.nec.acela.BW -= 2; lv.bus.txhn = 0;
  var sv2 = RW.map.services(s, lv), n2 = RW.map.net(sv2.trains);
  check('The map follows round trips set on the other tabs', n2['KAL-CHI'] === undefined && n2['CHI-KAL'].ids.wolverine === 5 && n2['BOS-PVD'].n === n['BOS-PVD'].n - 2 && sv2.buses.length === sv.buses.length - 1);
  var wk = sv2.works.map(function (w) { return w.end; });
  check('Lines under construction are listed by opening date', wk.length > 1 && wk.every(function (t, i) { return !i || t >= wk[i - 1]; }), wk.join(' '));
  var fw = E.clone(s), cp = E.CORR()[0].capProjects[0]; fw.turn = 5; fw.necProjects = {}; fw.necProjects[cp.id] = { done: true, doneTurn: 5 };
  fw.megaprojects[0].done = true; fw.megaprojects[0].doneTurn = 4; fw.megaprojects[1].done = true; fw.megaprojects[1].doneTurn = 2;
  check('The map lists track work finished in the last two quarters, newest first', E.recentWorks(fw).map(function (x) { return x.name; }).join('|') === cp.name + '|' + fw.megaprojects[0].name, JSON.stringify(E.recentWorks(fw)));
  s.projects.nrv.open = true; s.projects.nrv.buildEnd = 0;
  var sv3 = RW.map.services(s, lv);
  check('An extension joins the map when it opens', !RW.map.net(sv2.trains)['CBG-RNK'] && RW.map.net(sv3.trains)['CBG-RNK'].n === +lv.routes['va-roanoke'].rt && sv3.works.length === sv2.works.length - 1);
})();

// December 26: goodwill by tranche, finished works, ADA grading, new routes
(function () {
  var s = E.newGame('dec26'), OM = RW.data.orderRules.meters;
  function usdot(n) { return E.orderGoodwill(OM, 0, n).usdot; }
  check('Bigger equipment orders earn more goodwill, up to a cap', usdot(1) === OM.usdot && usdot(2) > usdot(1) && usdot(8) === usdot(20) && usdot(8) === OM.usdot * RW.data.orderRules.goodwill.cap);
  check('Extending an order earns what a bigger order would have', Math.abs(usdot(2) + E.orderGoodwill(OM, 2, 3).usdot - usdot(5)) < 0.11 && !E.orderGoodwill(OM, 8, 2).usdot);
  var C = RW.data.capacity;
  check('Each finished project on a line helps the next deal, up to a cap', E.builtLift(0) === 0 && E.builtLift(1) === C.builtBonus && E.builtLift(2) > E.builtLift(1) && E.builtLift(50) === C.builtCap);
  var a = E.newGame('ada99'); a.ada = 98.6; var c = RW.events.make(a, 'adaDeadline');
  check('ADA compliance is graded on the percentage shown', /^99%/.test(c.body) && /met its goal/.test(c.body) && /board \+/.test(c.choices[0].detail), c.body.slice(0, 30));
  var N = RW.data.newRoutes, reg = RW.data.newRouteRegions.map(function (g) { return g[0]; });
  check('Every new route has a region, once', N.every(function (p) { return reg.indexOf(p.region) >= 0; }) && RW.data.newRouteRegions.every(function (g) { return g[2].every(function (id) { return N.filter(function (p) { return p.id === id; }).length === 1; }); }));
  check('A project can wait for two others', E.projectWaits(s, E.projectDef('mke-msp')).length === 2);
  // open everything new and run a year
  var ids = ['cle-det', 'atl-mem', 'i20', 'chi-lvl', 'eau-claire', 'hiawatha-west', 'diamond-state', 'green-mountain', 'vt-montreal', 'windsor', 'hannibal', 'st-joseph', 'coachella', 'san-ysidro', 'lossan-double'];
  ids.forEach(function (id) { var x = s.projects[id]; x.gates = { plan: true, host: true, fund: true }; x.buildEnd = 1; });
  var cap0 = s.slotCap.surfliner, m0 = route(s, 'surfliner').miles, vm = route(s, 'vermonter').miles;
  for (var t = 0; t < 16 && ids.some(function (id) { return !s.projects[id].open; }); t++) { s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, E.clone(s.levers)); }
  check('The December 26 routes all open', ids.every(function (id) { return s.projects[id].open; }), ids.filter(function (id) { return !s.projects[id].open; }).join(' '));
  s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, E.clone(s.levers)); var q = s.last || s.history[s.history.length - 1];
  check('San Diego double track raises the Surfliner limit without adding miles', s.slotCap.surfliner === cap0 + 5 && route(s, 'surfliner').miles === m0 + 16);
  check('Two projects on one route keep both rider gains', route(s, 'surfliner').extBase > 0 && E.rampMult(s, route(s, 'surfliner')) > 1.05, E.rampMult(s, route(s, 'surfliner')).toFixed(3));
  check('The Vermonter reaches Montreal', route(s, 'vermonter').miles === vm + 71);
  check('The game stays sound with every new route open', isFinite(s.bc) && isFinite(s.money.nn) && !s.nanLog);
})();

// December 29: 22 routes from the review of older studies
(function () {
  var D = RW.data, go = function (s) { s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, E.clone(s.levers)); };
  var now = ['green-bay', 'rockland', 'pueblo', 'dal-hou', 'hou-sat', 'coast-daylight'];
  var r2 = ['dubuque', 'iowa-city', 'omaha', 'det-holland', 'kc-tulsa', 'dal-mem', 'nash-bristol', 'por-montreal', 'sea-yak-spk', 'cheyenne-trinidad', 'cle-buf'];
  var ld = ['hou-nyc', 'kc-denver', 'broadway', 'shenandoah', 'international'], all = now.concat(r2, ld);
  var s = E.newGame('dec29', { difficulty: 'relaxed', endless: true });
  check('Current Corridor ID picks are open from the start; the rest wait for a second round or the long-distance network',
    now.every(function (id) { return !s.projects[id].dormant; }) && r2.concat(ld).every(function (id) { return s.projects[id].dormant; }) && r2.every(function (id) { return E.projectDef(id).round2; }) && ld.every(function (id) { return E.projectDef(id).ldNet; }));
  check('Later stages wait for the stage before', /Colorado Connector/.test(E.projectBlocked(s, E.projectDef('pueblo'), 'plan')) && E.projectWaits(s, E.projectDef('omaha'))[0] === 'iowa-city' && E.projectWaits(s, E.projectDef('iowa-city'))[0] === 'quad-cities');
  check('Every one of the 22 marks its estimates', all.every(function (id) { var p = E.projectDef(id); return p.src.indexOf('est') >= 0 && /estimate|assum|scaled/i.test(p.note); }));
  // open them all, first stages first
  all.concat(['quad-cities', 'front-range', 'rockford']).forEach(function (id) { var x = s.projects[id]; delete x.dormant; x.gates = { plan: true, host: true, fund: true }; x.buildEnd = 1; });
  var dm = route(s, 'downeaster').miles, bw = route(s, 'blue-water').miles;
  for (var t = 0; t < 30 && all.some(function (id) { return !s.projects[id].open; }); t++) s = go(s);
  check('The December 29 routes all open', all.every(function (id) { return s.projects[id].open; }), all.filter(function (id) { return !s.projects[id].open; }).join(' '));
  var bad = []; s = go(s);
  all.forEach(function (id) { var p = E.projectDef(id), r = route(s, p.kind === 'new' ? id : p.target); if (!(r.active && r.q && r.q.riders > 0 && isFinite(r.q.riders))) bad.push(id); });
  check('Each one carries riders once it opens', !bad.length, bad.join(' '));
  var q = route(s, 'quad-cities'), f = route(s, 'front-range');
  check('Stages add up: Quad Cities trains reach Omaha and Colorado trains reach Cheyenne and Trinidad', q.miles === 162 + 57 + 256 && f.miles === 70 + 119 + 138, q.miles + ' ' + f.miles);
  check('A new route that is extended keeps its first riders and builds the added ones', E.rampMult({ turn: q.openedTurn + 8 }, q) > 2.1 && E.rampMult({ turn: q.openedTurn }, q) > 1.5, E.rampMult({ turn: q.openedTurn + 8 }, q).toFixed(2));
  check('The Omaha stage doubles the round trips, and longer trains leave room for the added riders', q.rt === 4 && q.cars === 8 && q.q.demand < q.q.cap * 1.05 && f.cars === 6 && f.q.demand < f.q.cap, Math.round(q.q.demand) + ' of ' + Math.round(q.q.cap));
  check('The Downeaster reaches Rockland and the Blue Water reaches Toronto', route(s, 'downeaster').miles === dm + 57 && route(s, 'blue-water').miles === bw + 183);
  check('The game stays sound with all 22 open', isFinite(s.bc) && isFinite(s.money.nn) && !s.nanLog && !E.validateLevers(s, E.clone(s.levers)).filter(function (e) { return e.indexOf('Decide') !== 0; }).length);
  // a game saved before today gains them
  var old = E.newGame('dec29old'); all.forEach(function (id) { delete old.projects[id]; }); old.routes = old.routes.filter(function (r) { return all.indexOf(r.id) < 0; }); E.ensureProjects(old);
  check('Saved games gain the 22 projects', all.every(function (id) { return old.projects[id] && !old.projects[id].na; }) && now.every(function (id) { return !old.projects[id].dormant; }) && route(old, 'green-bay') && !route(old, 'green-bay').active);
})();

// the board's plan rests on a three-year average
(function () {
  var DF = RW.data.difficulty.standard, y = function (r, m, o) { return { riders: r, result: m, otp: o }; };
  var flat = [y(40e6, -300, 78), y(40e6, -300, 78), y(40e6, -300, 78)], luck = [y(40e6, -300, 78), y(40e6, -300, 78), y(43e6, 0, 84)];
  var a = E.nextPlan(flat, DF), b = E.nextPlan(luck, DF);
  check('One lucky year moves the next plan by a third', Math.abs(b.result - a.result - 100) < 0.01 && b.otp - a.otp === 2 && Math.abs(b.riders / a.riders - 41 / 40) < 1e-6);
  var g = DF.riderGrowth, steady = E.nextPlan([y(40e6, -300, 78), y(40e6 * g, -300 + DF.resultStep, 78), y(40e6 * g * g, -300 + 2 * DF.resultStep, 78)], DF);
  check('Steady improvement of one step a year about meets the plan', Math.abs(steady.result - (-300 + 3 * DF.resultStep)) < 0.01 && Math.abs(steady.riders / (40e6 * g * g * g) - 1) < 0.002);
  var s = E.newGame('plan3'), n = [];
  for (var t = 0; t < 15; t++) { s.inbox.forEach(function (e) { e.choice = 0; }); s = E.resolveTurn(s, E.clone(s.levers)); if (s.fyYears) n.push(s.fyYears.length); }
  check('The first plan averages two years, later ones three', n[0] === 2 && n[n.length - 1] === 3 && s.plan.years === 3, n.join(' '));
  var old = E.clone(s); delete old.fyYears; old.lastFY = { fy: s.lastFY.fy + 1 };
  var back = E.planYears(old).slice(-3);
  check('A save from before the change rebuilds its past years', back.length === 3 && back.every(function (x, i) { var z = s.fyYears[i]; return x.fy === z.fy && Math.abs(x.riders / z.riders - 1) < 1e-6 && Math.abs(x.result - z.result) < 0.01 && Math.abs(x.otp - z.otp) < 0.01; }), JSON.stringify(back) + JSON.stringify(s.fyYears));
})();

// refusals give back half the political capital
(function () {
  var D = RW.data, bad = [];
  check('Every bus talk costs 1 political capital', Object.keys(D.buses.talks).every(function (k) { return !D.buses.talks[k].pc || (D.buses.talks[k].pc === 1 && RW.initiatives['bus_' + k].pc === 1); }));
  // a refused and an accepted ask of each kind, one quarter apart from an identical game that asks nothing
  function run(it, chance, set) {
    var RP = D.workingCapital.reprogram, keep = [RP.min, RP.max];   // answered within the quarter, so its odds are set up front
    RP.min = RP.max = chance;
    var s = E.newGame('refuse'); RW.buses.ensure(s, s.levers); s.pc = 40; if (set) set(s);
    for (var t = 0; t < 6; t++) {
      s.inbox.forEach(function (e) { e.choice = 0; });
      var lv = E.clone(s.levers); lv.initiatives = t === 0 ? [it] : [];
      s = E.resolveTurn(s, lv);
      [s.negotiations, s.upgPending, s.rrifApps].forEach(function (a) { (a || []).forEach(function (x) { x.chance = chance; }); });
      [s.reprogramPending, s.corridor.round2.pending, s.corridor.ldNet.pending].forEach(function (x) { if (x) x.chance = chance; });
      Object.keys(s.projects).forEach(function (id) { var p = s.projects[id].pending; ['host', 'fund'].forEach(function (k) { if (p[k]) p[k].chance = chance; }); });
    }
    RP.min = keep[0]; RP.max = keep[1];
    return s;
  }
  var pj = D.newRoutes.filter(function (p) { return p.kind === 'new' && !p.round2 && !p.ldNet && !p.unlockFlag && !(p.requires || []).length && p.done.length === 0; })[0].id;
  var plan = function (s) { s.projects[pj].gates.plan = true; };
  [[{ type: 'nrHost', project: pj, offer: 0 }, plan], [{ type: 'nrFund', project: pj, share: 0 }, plan], [{ type: 'cidRound2' }], [{ type: 'ldNetwork' }], [{ type: 'rrif', amount: 500 }],
   [{ type: 'reprogram', amount: 250 }], [{ type: 'upgSidings', route: 'pennsylvanian' }], [{ type: 'capacity', route: 'pennsylvanian', add: 1 }]].forEach(function (x) {
    var no = run(x[0], 0, x[1]), yes = run(x[0], 1, x[1]), half = RW.initiatives[x[0].type].pc / 2;
    // board confidence, and so the track record, can differ a little between the two games
    if (Math.abs(no.pc - yes.pc - half) > 0.4) bad.push(x[0].type + ' ' + (no.pc - yes.pc).toFixed(2) + ' not ' + half);
  });
  check('A refusal returns half the political capital, a yes none', !bad.length, bad.join('; '));
  var s = E.newGame('busno'); RW.buses.ensure(s, s.levers); var d = D.buses.candidates.filter(function (c) { return c.funder !== 'amtrak'; }), n0, R, ok = false, okYes = false;
  for (var i = 0; i < 40 && !(ok && okYes); i++) { R = { notes: [] }; n0 = s.pc; RW.buses.talk(s, 'newRoute', { cand: d[i % d.length].id, rt: 1 }, R); if (/turned down/.test(R.notes[0] || '')) ok = s.pc === n0 + 0.5 && /get back 0.5 political/.test(R.notes[0]); else if (/agreed/.test(R.notes[0] || '')) okYes = s.pc === n0; }
  check('A refused bus proposal returns half a point', ok && okYes);
  var c = E.newGame('cap'); c.pc = 60; c.rrifApps = [{ amount: 500, resolveTurn: 0, chance: 0 }]; c.inbox.forEach(function (e) { e.choice = 0; }); c = E.resolveTurn(c, E.clone(c.levers));
  check('Refunds never take political capital past the limit', c.pc <= D.params.politicalCapitalMax, c.pc);
})();

// ---- Dec 27 fixes ----
(function () {
  var D = RW.data;
  function delivered(s) { return E.sum(Object.keys(s.pools), function (id) { return E.sum(s.pools[id].parts, function (p) { return p.orderKind === 'viaFleet' ? p.units : 0; }); }); }
  function play(s, n, inits) {
    var got = [];
    for (var t = 0; t < n; t++) {
      s.inbox.forEach(function (e) { e.choice = 0; }); s.pc = 60; s.money.reserve = 90000; s.bc = 80;
      var lv = E.clone(s.levers), a = delivered(s); lv.initiatives = inits && inits[t] ? [inits[t]] : []; s = E.resolveTurn(s, lv); got.push(delivered(s) - a);
    }
    return { s: s, got: got };
  }
  // three car types that finish together but for rounding: extend once only stragglers are left
  var g = play(E.newGame('dl', { difficulty: 'relaxed', endless: true }), 37, { 0: { type: 'order', kind: 'viaFleet', tranches: 2 }, 19: { type: 'orderExtend', kind: 'viaFleet', tranches: 2 } });
  var o = g.s.orders.filter(function (x) { return x.kind === 'viaFleet'; })[0], full = 12 * E.orderRate(6), parts = o.parts.map(function (x) { return g.s.pools[x.pool].parts.filter(function (p) { return p.id === x.id; })[0]; });
  parts.forEach(function (p, i) { p.units = i ? p.target : p.target - 2; });
  var pt = E.clone(g.s), late = play(pt, 5, { 0: { type: 'orderExtend', kind: 'viaFleet', tranches: 2 } }).got.slice(1);
  check('Extending an order whose car types are nearly all in keeps the full pace', late[0] > full * 0.6 && late.slice(1, 3).every(function (n) { return n >= full * 0.7; }), late + ' of ' + full);
  // a game saved while stuck: every part crawls, and recovers at the next quarter
  var st = E.clone(g.s), so = st.orders.filter(function (x) { return x.kind === 'viaFleet'; })[0];
  so.parts.forEach(function (x) { var p = st.pools[x.pool].parts.filter(function (q) { return q.id === x.id; })[0]; p.target += 60; p.units = p.target - 60; p.perQuarter = 1; });
  var fix = play(st, 3).got;
  check('An order stuck at a trickle in a saved game recovers its pace', fix.every(function (n) { return n >= full * 0.6; }), String(fix));
  var noInfo = D.newRoutes.filter(function (p) { return p.kind === 'new' && !(D.routeInfo[p.id] && D.routeInfo[p.id].cities.length > 1 && D.routeInfo[p.id].desc); }).map(function (p) { return p.id; });
  check('Every route that can be added has hover details', !noInfo.length, noInfo.join(' '));
  check('The Dec 26 corridors can take Amfleet cars', ['hiawatha-west', 'cle-det', 'chi-lvl', 'eau-claire', 'mke-msp', 'coachella'].every(function (id) { return (D.corridorOptions[id] || [])[0] === 'amfleet'; }));
  var old = E.newGame('oldextra', { difficulty: 'relaxed', endless: true }), r = E.clone(D.newRoutes.filter(function (p) { return p.id === 'cle-det'; })[0].route);
  check('A route saved without a car type still finds its Amfleet pool', E.extraPool(r) === D.corridorEquip.amfleet.pool);
})();

// ---- Dec 28 fixes ----
(function () {
  var D = RW.data, SF = ['state', 'stateCA', 'stateNC'], units = function (s) { return E.sum(SF, function (id) { return s.pools[id] ? E.sum(s.pools[id].parts, function (p) { return p.units; }) : 0; }); };
  var g = E.newGame('fleets', { difficulty: 'relaxed' }), A = E.forecast(g, g.levers), lv = E.clone(g.levers);
  lv.routes['gold-runner'].rt += 6; lv.routes.surfliner.rt += 4;
  var B = E.forecast(g, lv), pc = E.poolCheck(g, lv);
  var moved = ['wolverine', 'lincoln', 'illini-saluki', 'il-zephyr', 'missouri', 'piedmont', 'hiawatha'].filter(function (id) { return Math.abs(B[id].riders / A[id].riders - 1) > 1e-6; });
  check('California trains no longer take cars from the Midwest or North Carolina', pc.stateCA.spare < 0 && !moved.length, moved.join(' '));
  check('Every state route runs on one state fleet, and 250 cars in all', units(g) === 250 && g.routes.every(function (r) { return r.pools.filter(function (id) { return SF.indexOf(id) >= 0; }).length < 2; }));
  // the same game as an older save would hold it: one national pool, an order under way and cars bought for a route
  var old = E.clone(g), one = old.pools.state; delete old.pools.stateCA; delete old.pools.stateNC;
  ['supply', 'seats', 'demand', 'supply0', 'seats0', 'demand0', 'overhead'].forEach(function (k) { one[k] = E.sum(SF, function (id) { return g.pools[id][k] || 0; }); });
  one.parts = [{ id: 'stateCars', name: 'x', units: 250, age: 18, avail: 0.88, avail0: 0.88 }, { id: 'stateNew-2', name: 'New (order 2)', units: 7, target: 40, perQuarter: 4, startTurn: 0, age: 0, avail: 0.92, avail0: 0.92, orderKind: 'stateCars' },
    { id: 'nr-front-range', name: 'y', units: 9, age: 0, avail: 0.92, avail0: 0.92 }, { id: 'trips-piedmont', name: 'z', units: 3, age: 0, avail: 0.92, avail0: 0.92 }];
  old.orders = [{ kind: 'stateCars', turn: 0, first: 0, total: 140, tranches: 2, share: 1, parts: [{ pool: 'state', id: 'stateNew-2' }] }];
  old.stopgapOrders = [{ pool: 'state', kind: 'reactivate', cars: 10, arriveTurn: 1 }];
  old.routes.forEach(function (r) { ['pools', 'ownPools'].forEach(function (k) { if (r[k]) r[k] = r[k].map(function (id) { return SF.indexOf(id) >= 0 ? 'state' : id; }); }); });
  E.necEnsure(old);
  var opt = E.sum(SF, function (id) { return E.sum(old.pools[id].parts, function (p) { return p.target || 0; }); });
  check('An older save splits its state cars without losing any', units(old) === 269 && opt === 40 && E.sum(old.stopgapOrders, function (o) { return o.cars; }) === 10, units(old) + ' ' + opt);
  check('Cars bought for a route go to its own fleet', old.pools.stateCA.parts.some(function (p) { return p.id === 'nr-front-range' && p.units === 9; }) && old.pools.stateNC.parts.some(function (p) { return p.id === 'trips-piedmont'; }));
  check('The order under way follows its cars', old.orders[0].parts.length === 3 && old.orders[0].parts.every(function (x) { return old.pools[x.pool].parts.some(function (p) { return p.id === x.id; }); }));
  var cov = E.poolCheck(old, old.levers); check('The split leaves no fleet short', SF.every(function (id) { return cov[id].cover > 0.99; }), SF.map(function (id) { return cov[id].cover.toFixed(2); }).join(' '));
  old.inbox.forEach(function (e) { e.choice = 0; }); var lx = E.clone(old.levers); lx.initiatives = [{ type: 'orderExtend', kind: 'stateCars', tranches: 1, mix: { ca: 5, mw: 5, nc: 10 } }];
  var nx = E.resolveTurn(old, lx), nc = nx.pools.stateNC.parts.filter(function (p) { return p.id === 'stateNewNC-2'; });
  check('An older order can be extended, with its own split', nc.length === 1 && nc[0].target >= 10 && E.sum(SF, function (id) { return E.sum(nx.pools[id].parts, function (p) { return p.target || 0; }); }) === 60);
  var h = E.newGame('hear'), H = RW.events.hearingOdds, base = (h.meters.authorizers = h.meters.approps = 50, H(h));
  h.meters.authorizers = h.meters.approps = 80; var good = H(h); h.history.push({ otp: 88 }); var best = H(h); h.meters.authorizers = h.meters.approps = 20; h.history[h.history.length - 1].otp = 55; var bad = H(h);
  check('Good relations and on-time trains make a hostile hearing less likely', Math.abs(base - 0.07 - 0.03 * Object.keys(h.crises).filter(function (c) { return h.crises[c]; }).length) < 1e-9 && good < base && best < good && bad > base, [base, good, best, bad].map(function (x) { return x.toFixed(3); }).join(' '));
  var tf = RW.events.DECK.filter(function (d) { return d.id === 'tunnelFault'; })[0], t = E.newGame('tun'); t.sogr = 80; var lo = tf.weight(t); t.sogr = 30;
  check('East River tunnel faults are rarer in good repair', lo < tf.weight(t) * 0.5, lo.toFixed(3) + ' ' + tf.weight(t).toFixed(3));
  var ex = E.newGame('names'), R = { notes: [] }; D.executives.forEach(function (d) { RW.initiatives.hire.apply(ex, { role: d.id }, R); });
  var nm = D.executives.map(function (d) { return ex.execs[d.id].name.split(' '); });
  check('No two executives share a name', [0, 1].every(function (i) { return nm.every(function (a, j) { return nm.every(function (b, k) { return j === k || a[i] !== b[i]; }); }); }), nm.map(function (n) { return n.join(' '); }).join(', '));
})();

// Dec 28 elections, control of Congress and the rail subcommittees
(function () {
  var P = RW.politics, X = RW.data.politics;
  function go(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv || E.clone(s.levers)); }
  var s = E.newGame('pol'), p = s.politics;
  check('The game opens with a Republican White House and a Democratic Congress', p.president === 'R' && p.house === 'D' && p.senate === 'D' && p.congress === 120);
  check('Relations drift toward 40 with USDOT and 60 with Congress', P.rest(s, 'usdot') === 40 && P.rest(s, 'approps') === 60 && P.rest(s, 'authorizers') === 60 && P.rest(s, 'labor') === 50);
  check('Each Congress seats 20 different districts and 8 different states', p.houseSeats.length === 20 && p.senateSeats.length === 8 && p.houseSeats.concat(p.senateSeats).every(function (x, i, a) { return a.indexOf(x) === i; }));
  check('There are 435 House seats in 50 states', P.districts().length === 435 && Object.keys(X.states).length === 50);
  var known = RW.data.map.stations, bad = []; P.districts().forEach(function (d) { d.codes.forEach(function (c) { if (!known[c]) bad.push(c); }); });
  check('Every district station is on the map', !bad.length, bad.join(' '));
  var bare = s.routes.filter(function (r) { return !P.routeCodes(r.id).length; }).map(function (r) { return r.id; })
    .concat(RW.data.newRoutes.filter(function (q) { return !P.projectCodes(q).length; }).map(function (q) { return q.id; }))
    .concat(E.allProjects().filter(function (q) { return !P.initCodes({ type: 'necProject', project: q.id }).length; }).map(function (q) { return q.id; }))
    .concat(s.megaprojects.filter(function (m) { return m.proposed && !P.initCodes({ type: 'startMega', id: m.id }).length; }).map(function (m) { return m.id; }))
    .concat(Object.keys(s.slotCap).filter(function (k) { return !P.initCodes({ type: 'capacity', route: k }).length; }));
  check('Every route, segment and project has a place', !bare.length, bare.join(' '));
  // election odds
  var tri = 0, lostH = 0, lostS = 0, mids = 0, dem = 0, N = 2000;
  for (var i = 0; i < N; i++) {
    var q = { seed: 'e' + i }, v = { president: 'R', house: 'D', senate: 'D' };
    P.elect(q, v, 8); if (v.president === 'D') dem++;
    if (v.house === v.president && v.senate === v.president) { tri++; mids++; P.elect(q, v, 16); if (v.house !== v.president) lostH++; if (v.senate !== v.president) lostS++; }
  }
  check('Presidential elections are a coin flip and usually bring a trifecta', Math.abs(dem / N - 0.5) < 0.04 && Math.abs(tri / N - 0.75) < 0.04, (dem / N).toFixed(2) + ' ' + (tri / N).toFixed(2));
  check('Midterms usually cost the president the House and often the Senate', Math.abs(lostH / mids - 0.9) < 0.04 && Math.abs(lostS / mids - 0.5) < 0.05, (lostH / mids).toFixed(2) + ' ' + (lostS / mids).toFixed(2));
  // a game played through both elections
  var g = E.newGame('pol2', { endless: true }), seen = [], seats0 = g.politics.houseSeats.join();
  while (g.turn < 17 && !g.over) { g.inbox.forEach(function (e) { if (e.id === 'newAdmin' || e.id === 'newCongress') seen.push(e.id + g.turn); }); if (g.turn === 8) check('A new Congress brings new members', g.politics.houseSeats.join() !== seats0 && g.politics.congress === 121); g = go(g); }
  check('Election cards come in January 2027, 2029 and 2031', seen.join() === 'newCongress0,newAdmin8,newCongress16', seen.join());
  // discounts
  var d = E.newGame('disc'); d.politics.houseSeats = []; d.politics.senateSeats = [];
  var it = { type: 'startMega', id: 'nbSecaucus' }, small = { type: 'necProject', project: 'midLine' }, nat = { type: 'cidRound2' };
  var full = E.initPc(d, it), f2 = E.initPc(d, small), f3 = E.initPc(d, nat); d.politics.senateSeats = ['NJ'];
  check('A project in a member\'s state costs 1 less', E.initPc(d, it) === full - 1 && E.initPc(d, small) === f2 - 1);
  d.politics.houseSeats = P.districts().filter(function (x) { return x.codes.indexOf('NWK') >= 0; }).map(function (x) { return x.id; });
  check('Both chambers take 2 off a big project but 1 off a small one, and nothing off national lobbying', E.initPc(d, it) === full - 2 && E.initPc(d, small) === f2 - 1 && E.initPc(d, nat) === f3);
  // refunds follow the price paid
  var h = E.newGame('ref'); h.pc = 30; h.politics.senateSeats = ['MT']; h.politics.houseSeats = [];
  var lh = E.clone(h.levers); lh.initiatives = [{ type: 'capacity', route: 'empire-builder', add: 1, offer: 0 }];
  h = go(h, lh); check('A discounted request remembers what it cost', h.negotiations.length === 1 && h.negotiations[0].pc === RW.data.capacity.pc - 1);
  // rides
  var r = E.newGame('ride'); r.politics.houseSeats = []; r.politics.senateSeats = [];
  var b0 = P.rideBonus(r, 'empire-builder'); r.politics.senateSeats = ['MT', 'ND']; var b1 = P.rideBonus(r, 'empire-builder'); r.politics.houseSeats = ['ND-0', 'MT-0'];
  check('Rides earn more for each chamber, not each member', b0 === 0 && b1 === 1 && P.rideBonus(r, 'empire-builder') === 2);
  // saves from before elections
  var o = run(10, null, 'oldpol').s; delete o.politics; o.flags.adminFriendly = true; o.inbox = []; var m0 = JSON.stringify(o.meters); E.necEnsure(o);
  check('An older save keeps its administration and gets a Congress, with no jump in relations', o.politics.president === 'D' && o.politics.congress === 121 && o.politics.houseSeats.length === 20 && JSON.stringify(o.meters) === m0);
  var o2 = run(3, null, 'oldpol').s; delete o2.politics; E.necEnsure(o2);
  check('An older save from before 2029 gets the real 2027 Congress', o2.politics.president === 'R' && o2.politics.house === 'D' && o2.politics.congress === 120 && !go(o2).over);
  var o3 = E.newGame('oldcard'); while (o3.turn < 8) o3 = go(o3); delete o3.politics;
  o3.inbox = o3.inbox.filter(function (e) { return e.id !== 'newAdmin'; }).concat([{ id: 'newAdmin', title: 'x', body: 'x', choices: [{ label: 'Noted' }], ctx: { friendly: true }, kind: 'info' }]);
  E.necEnsure(o3); check('An older save with its new-administration card still open follows the card', o3.politics.president === 'D' && go(o3).meters.usdot > 50);
})();

// Dec 30: finished projects and successful years build political capital
(function () {
  var p = RW.data.params, K = p.projectPc, G = p.pcCapGrowth;
  function go(s, lv) { s.inbox.forEach(function (e) { e.choice = 0; }); s.forecastMode = true; return E.resolveTurn(s, lv || E.clone(s.levers)); }
  function mega(s, n) { s.megaprojects.slice(0, n).forEach(function (m) { m.done = true; m.doneTurn = 0; }); return s; }
  function open(s, id) { var st = s.projects[id]; st.open = true; st.openedTurn = 0; }
  var a = E.newGame('pcg'); check('Nothing counts as finished at the start', E.projectPc(a) === 0 && E.projectRel(a) === 0 && E.pcCap(a) === 60);
  // the design's own example: two megaprojects, two long-distance routes and four corridor routes add 4
  mega(a, 2); ['daily-cardinal', 'daily-sunset', 'nrv', 'quad-cities', 'peoria', 'br-nola'].forEach(function (id) { open(a, id); });
  check('Two megaprojects, two long-distance and four corridor routes add 4 a quarter', E.projectPc(a) === 4 && E.pcIncome(a, a.levers).projects === 4, E.projectPc(a));
  var id = RW.data.nec.capProjects[0].id; a.necProjects = a.necProjects || {}; a.necProjects[id] = { done: true, doneTurn: 0 };
  check('A finished capacity project adds 0.25', E.projectPc(a) === 4.25);
  a.upgrades = { 'hartford:s110': { route: 'hartford', kind: 's110', done: true, doneTurn: 0 }, 'hartford:siding': { route: 'hartford', kind: 'siding', done: true, doneTurn: 0 } };
  check('Corridor upgrades do not count', E.projectPc(a) === 4.25);
  mega(a, 10); check('The bonus stops at 6', E.projectPcRaw(a) > 6 && E.projectPc(a) === 6 && E.projectRel(a) === 6);
  // both effects, through a quarter
  var b = E.newGame('pcg'), c = mega(E.newGame('pcg'), 6), b1 = go(b), c1 = go(c);
  check('Six finished megaprojects earn 6 more in a quarter', Math.abs(c1.pc - b1.pc - 6) < 1e-6, b1.pc.toFixed(2) + ' -> ' + c1.pc.toFixed(2));
  check('They raise the level appropriators drift toward, not authorizers\'', RW.politics.rest(c, 'approps') === RW.politics.rest(b, 'approps') + 6 && RW.politics.rest(c, 'authorizers') === RW.politics.rest(b, 'authorizers'));
  var d = E.newGame('pcg'); d.megaprojects[0].spent = d.megaprojects[0].budget - 1; d.megaprojects[0].phase2 = 1; var d1 = go(d);
  check('A project that finishes this quarter pays from the next one', d1.megaprojects[0].done && Math.abs(d1.pc - b1.pc) < 1e-6 && E.projectPc(d1) === 1);
  // the cap
  function capAfter(cap, bc) { var s = E.newGame('cap2'); s.pcMax = cap; s.bc = bc; return E.pcCapNext(s); }
  check('The cap rises 5 at 50 or higher, holds from 35 to 49, falls 5 below 35, and stays from 60 to 120', capAfter(60, 50) === 65 && capAfter(120, 90) === 120 && capAfter(80, 49) === 80 && capAfter(80, 35) === 80 && capAfter(80, 34) === 75 && capAfter(60, 10) === 60);
  var y = E.newGame('capyr'), seen = []; for (var i = 0; i < 7; i++) { y = go(y); y.bc = 70; seen.push(E.pcCap(y)); }
  check('The cap moves only when a fiscal year ends', seen.join() === '60,60,65,65,65,65,70', seen.join());
  var h = E.newGame('held'); h.pc = 72; h.pcMax = 65; var h1 = go(h);
  check('Capital held above a lowered cap is kept, but none is earned', h1.pc === 72, h1.pc);
  h.pc = 64; check('Earning stops at the player\'s own cap', go(h).pc === 65);
  h.pc = 72; h.rrifApps = [{ amount: 500, resolveTurn: 0, chance: 0 }]; check('A refund cannot add to capital above the cap', go(h).pc === 72);
  // saves
  var o = mega(E.newGame('oldpc'), 3); delete o.pcMax; o.megaprojects[0].doneTurn = undefined;
  check('A save from before this counts finished projects and starts the cap at 60', E.projectPc(o) === 3 && E.pcCap(o) === 60 && go(o).pc > 0);
})();

// December 31: spare cars, the Auto Train, upgrade gains, the board's money score, VIA, Bristol, wire and Oklahoma
(function () {
  var D = RW.data, go = function (s, f) { s = E.clone(s); s.inbox.forEach(function (e) { e.choice = 0; }); var lv = E.clone(s.levers); if (f) f(lv); return E.resolveTurn(s, lv); };
  var s = E.newGame('spare', { endless: true });
  s.pools.amfleet1.parts[0].units += 150;
  s = go(s);
  var fc = function (f) { var lv = E.clone(s.levers); if (f) f(lv); return E.forecast(s, lv); };
  var a = fc(), b = fc(function (lv) { lv.routes.surfliner.extra = 4; lv.routes.surfliner.extraType = 'amfleet'; });
  var others = E.sum(s.routes.filter(function (r) { return r.active && r.id !== 'surfliner'; }), function (r) { return b[r.id].riders - a[r.id].riders; });
  check('Spare cars put on one route take no riders from the others', E.poolCheck(s, s.levers).amfleet1.spare > 50 && Math.abs(others) < 100 && b.surfliner.cap > a.surfliner.cap * 1.2, Math.round(others));
  var sh = E.clone(s); sh.pools.amfleet1.parts.forEach(function (p) { p.units = Math.round(p.units * 0.4); });
  var short1 = go(sh);
  check('A pool that is short still runs shorter trains', route(short1, 'ner').q.cap < route(go(s), 'ner').q.cap * 0.8);
  check('The Auto Train loses few riders at 80% full and other long-distance trains keep their swing', E.segCv(route(s, 'auto-train'), 'coach') === 0.1 && E.segCv(route(s, 'crescent'), 'coach') === D.params.demandCv.LD);
  var sv = E.upgSavings(s, route(s, 'surfliner'), 'speed'), z = E.clone(s); z.upgrades = { 'surfliner:speed': { route: 'surfliner', kind: 'speed', done: true } };
  var got = 0, z0 = s, z1 = z; for (var t = 0; t < 4; t++) { z0 = go(z0); z1 = go(z1); got += route(z1, 'surfliner').q.riders - route(z0, 'surfliner').q.riders; }
  check('An upgrade\'s stated rider gain is close to what the game then gives', sv.riders > 0 && Math.abs(got / sv.riders - 1) < 0.3, Math.round(sv.riders) + ' stated, ' + Math.round(got) + ' in play');
  // the board's money score
  var g0 = go(s); check('At today\'s size a point of confidence is still about $10M', g0.finScale < 1.25, g0.finScale.toFixed(2));
  var big = E.clone(s); big.baselineRevenueAnnual /= 2; big.plan.result = 4000; var small = E.clone(s); small.plan.result = 0;
  check('A railroad twice the size gets twice the room', go(big).finScale > 1.7 * g0.finScale);
  var rich = E.clone(s); while (rich.history.length < 3) rich.history.push(E.clone(rich.history[0])); rich.history.forEach(function (h) { h.result = 900; }); rich.plan.result = 9000; var poor = E.clone(rich); poor.history.forEach(function (h) { h.result = 0; });
  check('A shortfall costs half once a year earns $1B', Math.abs(go(rich).last.bcTerms.finance + 3) < 1e-9 && Math.abs(go(poor).last.bcTerms.finance + 6) < 1e-9);
  // VIA
  var seen = 0; for (var i = 0; i < 6; i++) { var v = E.newGame('viaw' + i, { difficulty: 'relaxed', endless: true }), hit = 0; for (t = 0; t < 14; t++) { if (v.inbox.some(function (e) { return e.id === 'viaOrder'; })) hit++; v.bc = 80; v.money.reserve = 3000; v.inbox.forEach(function (e) { e.choice = e.id === 'viaOrder' ? 2 : 0; }); v = E.resolveTurn(v, E.clone(v.levers)); } if (hit === 1) seen++; }
  check('The VIA offer comes once in the first three and a half years of every game', seen === 6, seen + ' of 6');
  // Bristol
  var n = E.newGame('bri', { endless: true }); ['va-bristol', 'nash-bristol'].forEach(function (id) { n.projects[id].open = true; n.projects[id].openedTurn = 0; }); n.turn = 20;
  function join(id) { return RW.network.quarter(n).parts[id].join; }
  var lone = join('va-roanoke'); route(n, 'nash-bristol').active = true; route(n, 'nash-bristol').openedTurn = 0;
  check('Trains that meet at Bristol bring each other riders, once both run', join('va-roanoke') > lone + 0.002 && join('nash-bristol') > 0.002, (100 * (join('va-roanoke') - lone)).toFixed(1) + '% and ' + (100 * join('nash-bristol')).toFixed(1) + '%');
  // regions
  var none = E.newGame('reg').routes.filter(function (r) { return r.line === 'SS' && !Object.keys(D.routeRegions).some(function (k) { return D.routeRegions[k].indexOf(r.id) >= 0; }) && !D.newRoutes.some(function (p) { return p.id === r.id && p.region; }); });
  check('Every state route has a region on the timetable', !none.length, none.map(function (r) { return r.id; }).join(' '));
  // new lines
  var o = E.newGame('okc', { difficulty: 'relaxed', endless: true });
  check('Atlanta to Charlotte is electric', route(o, 'atl-clt').pools.indexOf('elecLoco') >= 0 && E.upgElectric(route(o, 'atl-clt')));
  var old = E.clone(o); route(old, 'atl-clt').pools = ['stateNC', 'dieselLoco']; old.routes = old.routes.filter(function (r) { return r.id !== 'okc-tulsa'; }); delete old.projects['okc-tulsa'];
  old = go(old); E.ensureProjects(old);
  check('An older save gets the wire and the Oklahoma line', route(old, 'atl-clt').pools.join() === 'stateNC,elecLoco' && !!route(old, 'okc-tulsa') && !!old.projects['okc-tulsa']);
  ['atl-clt', 'okc-tulsa'].forEach(function (id) { o.projects[id].gates = { plan: true, host: true, fund: true }; o.projects[id].buildEnd = 1; });
  for (t = 0; t < 10; t++) { o.bc = 80; o.money.reserve = 3000; o = go(o); }
  check('Both new lines open and carry riders', ['atl-clt', 'okc-tulsa'].every(function (id) { return route(o, id).active && route(o, id).q.riders > 0; }), Math.round(route(o, 'okc-tulsa').q.riders) + ' a quarter to Tulsa');
  check('The electric line comes with its own locomotives', o.pools.elecLoco.parts.some(function (p) { return p.id === 'nr-atl-clt'; }) && E.poolCheck(o, o.levers).elecLoco.cover > 0.95, E.poolCheck(o, o.levers).elecLoco.cover.toFixed(2));
})();

// --- connections between trains, competing trains and the trip model (Dec 31) ---
(function () {
  var NW = RW.network, D = RW.data;
  function go(s) { s = E.clone(s); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, E.clone(s.levers)); }
  function lift(s, id) { return NW.quarter(s).lift[id] || 0; }
  function open(s, id) { var r = route(s, id); r.active = true; r.openedTurn = -20; return r; }
  [false, true].forEach(function (trip) {
    var nm = trip ? 'Trip model: ' : 'Tables: ', s = E.newGame('net', { tripModel: trip, endless: true }), L = NW.quarter(s).lift;
    check(nm + 'the starting network changes no route', Object.keys(L).every(function (k) { return Math.abs(L[k]) < 1e-6; }));
    var a = E.clone(s); open(a, 'midwest-connect');
    check(nm + 'a new route brings riders to trains it meets', lift(a, 'pennsylvanian') > 0.02 && lift(a, 'lincoln') > 0.003, (100 * lift(a, 'pennsylvanian')).toFixed(1) + '%');
    check(nm + 'and none to trains far away', Math.abs(lift(a, 'cascades')) < 0.002 && Math.abs(lift(a, 'surfliner')) < 0.002);
    var b = E.clone(s); open(b, 'north-coast');
    check(nm + 'a second train on the same line takes riders from the first', lift(b, 'empire-builder') < -0.03, (100 * lift(b, 'empire-builder')).toFixed(1) + '%');
    var c = E.clone(s); route(c, 'hiawatha').active = false;
    check(nm + 'cutting a route costs trains that met it and helps its rival', lift(c, 'lincoln') < -0.005 && lift(c, 'borealis') > 0.05);
    var d = E.clone(s); route(d, 'lincoln').rt *= 2;
    check(nm + 'more trains on one route help its neighbors', lift(d, 'wolverine') > 0.001);
    var e = E.clone(s); e.routes.forEach(function (r) { if (r.id === 'lincoln') r.q = { otp: r.otp0 - 40 }; });
    check(nm + 'late trains cost their neighbors riders', lift(e, 'wolverine') < -0.0005, (100 * lift(e, 'wolverine')).toFixed(2) + '%');
    var f = E.clone(s); f.routes.forEach(function (r) { if (r.restorable) r.active = true; if (r.id === 'floridian') { r.active = false; r.rt = 0; } });
    check(nm + 'splitting the Floridian in two is not a loss to its neighbors', Math.abs(lift(f, 'lincoln')) < 1e-6);
    var o = NW.outlook(s, D.newRoutes.filter(function (p) { return p.id === 'hiawatha-west'; })[0]);
    check(nm + 'the New routes card shows gains and losses', o.gain.length > 2 && o.lose[0].id === 'hiawatha', Math.round(o.up) + ' up, ' + Math.round(o.down) + ' down');
    var x = s; for (var t = 0; t < 4; t++) { x.bc = 80; x.money.reserve = 3000; x = go(x); }
    check(nm + 'four quarters play with sound numbers', x.routes.every(function (r) { return !r.active || !r.q || isFinite(r.q.riders); }) && isFinite(x.last.riderPush.network) && !(x.nanLog && x.nanLog.length), Math.round(x.last.riderPush.network) + ' riders');
  });
  var p = NW.pairs(E.newGame('net', { tripModel: true }), 'empire-builder', 5);
  check('The trip model names the Empire Builder\'s busiest trip', p.list[0].a === 'CHI' && p.list[0].b === 'MSP', p.list[0].aName + ' to ' + p.list[0].bName);
  var N = NW.build(), A = N.R.map(function (r) { return D.network.appeal[r.id]; }), y = NW.evaluate(N, A, D.network.m, N.R.map(function (r) { return r.kind === 'now' ? 1 : 0; }));
  check('The trip model carries every route\'s real ridership', N.R.every(function (r, i) { return r.kind !== 'now' || Math.abs(y.rid[i] / r.riders - 1) < 0.01; }));
  var missing = D.routes.concat((D.newRoutes || []).filter(function (q) { return q.kind === 'new'; })).filter(function (r) { return D.networkRules.skip.indexOf(r.id) < 0 && (!NW.linesOf(r.id).length || !(D.network.appeal[r.id] > 0)); });
  check('Every route is in the network model (rerun tools/build-network.js if not)', !missing.length, missing.map(function (r) { return r.id; }).join(' '));
  var old = E.newGame('oldsave'); delete old.tripModel; check('A save from before the network model plays on', go(old).last.riders > 0);
})();

// data corrections of December 31, 2026, and the three ways to run the Chicago to Florida trains
(function () {
  var D = RW.data;
  function turn(s, its) { var lv = E.clone(s.levers); (its || []).forEach(function (i) { lv.initiatives.push(i); }); s.inbox.forEach(function (e) { e.choice = 0; }); return E.resolveTurn(s, lv); }
  function full(u) { return D.nec.segments.every(function (g) { return E.necUse(u, u.levers, D.nec)[g.id].total <= u.slotCap[g.id] + 1e-6; }) && !E.validateLevers(u, E.clone(u.levers)).filter(function (e) { return /trains a day is above/.test(e); }).length; }
  var s = E.newGame('chifla'), i;
  check('The Floridian cannot be brought back before it has ended', E.chiFlaMode(s) === 'floridian' && !!E.chiFlaBlocked(s, 'floridian') && !!E.chiFlaBlocked(s, 'both'));
  for (i = 0; i < 4; i++) s = turn(s);
  check('The Capitol Limited and Silver Star replace the Floridian', E.chiFlaMode(s) === 'split' && !E.chiFlaBlocked(s, 'floridian') && /second daily slot/.test(E.chiFlaBlocked(s, 'both')));
  function pn(u) { return E.necUse(u, u.levers, D.nec)['nec-pn'].total; }
  var a = turn(E.clone(s), [{ type: 'chiFla', to: 'floridian' }]), wait = E.chiFlaMode(a), lead = E.returning(a, route(a, 'floridian')) && !!E.chiFlaBlocked(a, 'floridian'); a = turn(turn(a)); a = turn(a);
  check('The Floridian returns in place of both after two quarters and frees a Philadelphia to New York slot', wait === 'split' && lead && E.chiFlaMode(a) === 'floridian' && route(a, 'floridian').q.riders > 90000 && a.levers.routes['silver-star'].rt === 0 && Math.abs(pn(s) - pn(a) - 1) < 1e-6);
  a = turn(turn(turn(a, [{ type: 'chiFla', to: 'split' }]))); 
  check('The two trains can come back again', E.chiFlaMode(a) === 'split' && route(a, 'capitol-limited').q.riders > 20000 && full(a));
  var b = E.clone(s); b.slotCap['capitol-limited'] = 2;
  check('One second slot is not enough to run all three', /Silver Star needs/.test(E.chiFlaBlocked(b, 'both')) && !/Capitol Limited needs/.test(E.chiFlaBlocked(b, 'both')));
  b.slotCap['silver-star'] = 2; var ok = !E.chiFlaBlocked(b, 'both');
  b = turn(turn(turn(b, [{ type: 'chiFla', to: 'both' }])));
  check('With both second slots the Floridian runs alongside them, using those slots', ok && E.chiFlaMode(b) === 'both' && ['floridian', 'capitol-limited', 'silver-star'].every(function (id) { return route(b, id).q.riders > 20000; }) && b.slotCap['capitol-limited'] === 1 && b.slotCap['silver-star'] === 1 && full(b));
  b = turn(turn(turn(b, [{ type: 'chiFla', to: 'split' }])));
  check('Ending it gives the slots back', E.chiFlaMode(b) === 'split' && b.slotCap['capitol-limited'] === 2 && b.slotCap['silver-star'] === 2);
  // the network model follows whichever trains run
  var z = E.newGame('chifla'); for (i = 0; i < 4; i++) z = turn(z); var f0 = E.forecast(z, E.clone(z.levers)); var y = E.clone(z); y.levers.routes['pennsylvanian'].rt = +y.levers.routes['pennsylvanian'].rt + 1;
  check('An added Pennsylvanian brings the Capitol Limited connecting riders', E.forecast(y, y.levers)['capitol-limited'].riders > f0['capitol-limited'].riders);
  // a full game: buses, Virginia trains, the Palmetto and the Airo orders
  var g = E.newGame('fixes'), bus0 = !!g.bus && ['valb', 'vahr'].every(function (k) { return g.bus.routes[k]; }), vr0 = route(g, 'va-richmond').active, seen = {};
  for (i = 0; i < 18 && !g.over; i++) { g.meters.board = 80; g = turn(g); g.over = null; seen[g.turn] = { bus: ['valb', 'vahr'].some(function (k) { return g.bus.routes[k]; }), vr: route(g, 'va-richmond').active, pal: route(g, 'palmetto').family }; }
  check('Temporary Virginia buses run until the Richmond trains return in 2030', bus0 && !vr0 && seen[12].bus && !seen[12].vr && !seen[15].bus && seen[15].vr, JSON.stringify([seen[12], seen[15]]));
  check('The Palmetto moves to Airo in 2031', seen[15].pal === 'single' && seen[17].pal === 'airo', seen[15].pal + ' ' + seen[17].pal);
  check('Megaproject budgets are Amtrak\'s share, and partners pay the rest', D.megaprojects.filter(function (m) { return m.share; }).every(function (m) { return m.others > 0; }));
  var DFs = D.difficulty.standard, h = E.newGame('oldplan'); delete h.planStep2; var h2 = E.newGame('oldplan'); for (i = 0; i < 4; i++) { h = turn(h); h2 = turn(h2); }
  check('Games begun before the retuning keep the smaller yearly step', h2.plan.result > h.plan.result && DFs.resultStep === 75);
})();

// ---- through cars and trains that split ----
(function () {
  var T = RW.through, D = RW.data;
  function go(s, f) { s = E.clone(s); s.inbox.forEach(function (e) { e.choice = 0; }); s.bc = 80; s.money.reserve = 3000; var lv = E.clone(s.levers); if (f) f(lv, s); return E.resolveTurn(s, lv); }
  function set(id, c, z) { return function (lv) { lv.through[id] = { c: c, s: z }; }; }
  function q(s, id) { return route(s, id).q; }
  var s = E.newGame('thru', { endless: true }), a = go(s), F = E.forecast(s, s.levers);
  check('Through cars: nothing changes until the player changes it', Object.keys(T.quarter(s)).every(function (id) { var x = T.quarter(s)[id]; return Math.abs(x.c) + Math.abs(x.s) + Math.abs(x.carC) + Math.abs(x.cost) + Math.abs(x.otp) < 1e-9 && !x.sect; }));
  var y = go(s, function (lv) { lv.through['lsl-boston'] = { c: 1, s: 1 }; });
  check('Setting a split to today\'s cars changes nothing', Math.abs(q(y, 'lake-shore').riders / q(a, 'lake-shore').riders - 1) < 1e-6);
  ['eb-portland:empire-builder', 'lsl-boston:lake-shore'].forEach(function (k) {
    k = k.split(':'); var b = go(s, set(k[0], 0, 0)), d = q(b, k[1]).riders / q(a, k[1]).riders - 1;
    check('Ending the split loses riders on the ' + route(s, k[1]).name + ' and standing in Congress', d < -0.01 && d > -0.12 && b.meters.authorizers < a.meters.authorizers, (100 * d).toFixed(1) + '%');
  });
  var la = go(s, set('eagle-la', 0, 0));
  check('Ending the Los Angeles cars costs both trains riders and saves money', q(la, 'texas-eagle').riders < q(a, 'texas-eagle').riders && q(la, 'sunset-limited').riders < q(a, 'sunset-limited').riders && q(la, 'texas-eagle').cost < q(a, 'texas-eagle').cost);
  var bad = E.clone(s.levers); bad.through['eb-portland'] = { c: 9, s: 1 };
  check('A split cannot take every coach', E.validateLevers(s, bad).some(function (e) { return /Portland section/.test(e); }));
  // Chicago to New York and to Florida, with the Capitol Limited and Silver Star back
  function run(c, id, on) { var r = route(c, id); r.active = !!on; r.rt = on ? 1 : 0; r.suspended = false; c.levers.routes[id].rt = r.rt; }
  var c = E.clone(a); run(c, 'capitol-limited', true); run(c, 'silver-star', true); run(c, 'floridian', false); route(c, 'capitol-limited').family = c.levers.routes['capitol-limited'].family = 'single';
  check('Capitol Limited through cars can start once it has single-level cars', !T.canStart(c, 'cap-ny') && !T.canStart(c, 'cap-star'), T.canStart(c, 'cap-ny') + T.canStart(c, 'cap-star'));
  var f = E.clone(c); run(f, 'floridian', true);
  check('The Floridian rules out Capitol Limited and Silver Star through cars, but not the New York cars', /Floridian/.test(T.canStart(f, 'cap-star')) && !T.canStart(f, 'cap-ny') && T.mainOf(f, T.def('cap-ny')).id === 'capitol-limited');
  run(f, 'capitol-limited', false); check('The Floridian carries the New York cars when the Capitol Limited is gone', !T.canStart(f, 'cap-ny') && T.mainOf(f, T.def('cap-ny')).id === 'floridian');
  var bi = E.clone(c); route(bi, 'capitol-limited').family = 'bilevel'; check('Superliners cannot run through to the Silver Star', /same kind of cars/.test(T.canStart(bi, 'cap-star')));
  c.pc = 50; var st = go(c, function (lv) { lv.initiatives = [{ type: 'thru_start', pair: 'cap-star' }]; }), n1 = go(st), n0 = go(go(c));
  check('Through cars start the next quarter and add riders to both trains', st.through['cap-star'].on && q(n1, 'capitol-limited').riders > q(n0, 'capitol-limited').riders * 1.02 && q(n1, 'silver-star').riders > q(n0, 'silver-star').riders * 1.01 && q(n1, 'capitol-limited').cost > q(n0, 'capitol-limited').cost);
  check('Through cars use up long-distance cars', T.demand(n1, D.families.single.coach) > 0 && T.demand(n1, D.families.single.sleeper) > 0);
  // a save from before this
  var old = E.clone(a); delete old.through; delete old.levers.through; check('A save from before through cars plays on', Math.abs(go(old).last.riders / go(a).last.riders - 1) < 0.002);
  check('Every through-car source is listed', D.through.src.every(function (k) { return k === 'est' || D.sources[k]; }));
})();

console.log(fails ? fails + ' checks failed' : 'all checks passed');
if (fails) process.exitCode = 1;
