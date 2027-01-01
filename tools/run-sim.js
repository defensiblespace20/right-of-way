// Headless test: plays 20 quarters with the default levers (first choice on every card,
// or a named strategy) across many seeds, and prints a summary.
// Usage: node tools/run-sim.js [seeds=20] [strategy=default|second|random] [verbose]
var vm = require('vm'), fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');
var ctx = { console: console, Math: Math, JSON: JSON };
vm.createContext(ctx);
['js/data/sources.js', 'js/data/routes.js', 'js/data/newroutes.js', 'js/data/nec.js', 'js/data/baseline.js', 'js/data/params.js', 'js/data/commercial.js', 'js/data/descriptions.js', 'js/data/operations.js', 'js/data/specials.js', 'js/data/buses.js', 'js/data/map.js', 'js/data/politics.js', 'js/data/travel.js', 'js/data/network-rules.js', 'js/data/network.js', 'js/data/through.js', 'js/engine/sim.js', 'js/engine/events.js', 'js/engine/buses.js', 'js/engine/assists.js', 'js/engine/politics.js', 'js/engine/network.js', 'js/engine/through.js'].forEach(function (f) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});
var RW = ctx.RW, E = RW.engine;
var n = +(process.argv[2] || 20), strat = process.argv[3] || 'default', verbose = process.argv.indexOf('verbose') >= 0;

function play(seed) {
  var s = E.newGame(seed);
  while (!s.over) {
    var lv = E.clone(s.levers);
    s.inbox.forEach(function (e, i) {
      var k = e.choices.length;
      e.choice = strat === 'second' ? Math.min(1, k - 1) : strat === 'random' ? Math.floor(E.rand(s) * k) : 0;
    });
    var errs = E.validateLevers(s, lv);
    if (errs.length) { console.log('validation:', errs); break; }
    s = E.resolveTurn(s, lv);
    if (verbose) {
      var h = s.last;
      console.log(h.label, 'riders', (h.riders / 1e6).toFixed(2) + 'M', 'otp', h.otp.toFixed(1), 'NEC', h.lines.NEC.otp.toFixed(0), 'SS', h.lines.SS.otp.toFixed(0), 'LD', h.lines.LD.otp.toFixed(0),
        'result', Math.round(h.result), 'plan', Math.round(h.plan.result), 'cap', Math.round(h.capital.total), 'sogr', h.sogr.toFixed(1), 'bc', h.bc.toFixed(1),
        'res', Math.round(h.money.reserve), 'nec', Math.round(h.money.nec), 'nn', Math.round(h.money.nn), 'iija', Math.round(h.money.iija),
        'crises', Object.keys(h.crises).filter(function (k) { return h.crises[k]; }).join(','));
    }
  }
  return s;
}

var out = [];
for (var i = 0; i < n; i++) {
  var s = play('seed-' + i);
  var h = s.history, last = h[h.length - 1];
  var yr = h.slice(-4);
  out.push({ seed: i, turns: h.length, end: s.over.reason, bc: s.bc,
    ridersYr: yr.reduce(function (a, x) { return a + x.riders; }, 0) * 4 / yr.length,
    resultYr: yr.reduce(function (a, x) { return a + x.result; }, 0) * 4 / yr.length,
    otp: yr.reduce(function (a, x) { return a + x.otp; }, 0) / yr.length, sogr: s.sogr, reserve: s.money.reserve });
}
out.forEach(function (o) {
  console.log('seed', o.seed, 'turns', o.turns, o.end, 'bc', o.bc.toFixed(0), 'riders/yr', (o.ridersYr / 1e6).toFixed(1) + 'M', 'result/yr', Math.round(o.resultYr), 'otp', o.otp.toFixed(1), 'sogr', o.sogr.toFixed(1), 'reserve', Math.round(o.reserve));
});
var ends = {}; out.forEach(function (o) { ends[o.end] = (ends[o.end] || 0) + 1; });
console.log('endings', JSON.stringify(ends));
