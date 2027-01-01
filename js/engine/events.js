// Right of Way: event deck, scheduled beats and initiatives.
// Events are drawn from things that have happened or are scheduled; the odds are game assumptions.
var RW = (typeof RW !== 'undefined') ? RW : {};

(function (RW) {
  'use strict';
  function E() { return RW.engine; }

  // ---------- effects ----------
  // eff: {bc, pc, reserve, nn, nec, rel:{meter:delta}, shocks:[{type,value,quarters,lines,routes,host,key}],
  //       sogr, safety, opCost, flags:{}, grants:{nec,nn}, note}
  function apply(s, eff, R) {
    if (!eff) return;
    var c = E().clamp;
    if (eff.bc) s.bcEventDelta = (s.bcEventDelta || 0) + eff.bc;
    if (eff.pc) s.pc = c(s.pc + eff.pc, 0, Math.max(s.pc, E().pcCap(s)));   // capital held above a lowered cap is kept
    ['reserve', 'nn', 'nec'].forEach(function (k) { if (eff[k]) s.money[k] += eff[k]; });
    if (eff.opCost) s.eventOpCost = (s.eventOpCost || 0) + eff.opCost;
    if (eff.rel) Object.keys(eff.rel).forEach(function (k) { s.meters[k] = c((s.meters[k] || 50) + eff.rel[k], 0, 100); });
    if (eff.sogr) s.sogr = c(s.sogr + eff.sogr, 0, 100);
    if (eff.safety) s.safety = c(s.safety + eff.safety, 0, 100);
    if (eff.flags) Object.keys(eff.flags).forEach(function (k) { s.flags[k] = eff.flags[k]; });
    if (eff.grants) { s.grants.nec = eff.grants.nec; s.grants.nn = eff.grants.nn; s.grants.basis = eff.grants.basis || s.grants.basis; }
    (eff.shocks || []).forEach(function (x) {
      var sh = E().clone(x); sh.until = s.turn + (x.quarters || 1); delete sh.quarters; s.shocks.push(sh);
    });
    if (eff.note && R) R.notes.push(eff.note);
  }

  function inst(def, s, ctx) {
    var c = def.card(s, ctx || {});
    return { id: def.id, title: c.title, body: c.body, choices: c.choices.map(function (x) { return { label: x.label, detail: x.detail }; }), ctx: ctx || {}, kind: def.kind || 'event' };
  }

  // ---------- scheduled events ----------
  var SCHED = {};
  function sched(def) { SCHED[def.id] = def; }

  sched({ id: 'firearms', turns: [0], card: function () { return {
    title: 'A grant condition on firearms',
    body: 'USDOT\'s grant agreement now requires Amtrak to allow locked, unloaded firearms in carry-on bags on NEC trains from January 2027. Senators have written to object, and conductors\' unions are asking how they will check compliance.',
    choices: [
      { label: 'Comply as written', detail: 'USDOT +8, riders and advocates −5, labor −4.' },
      { label: 'Negotiate an implementation plan', detail: '8 political capital. USDOT −3, labor +2. Rollout delayed two quarters.' },
      { label: 'Refuse publicly', detail: '15 political capital. USDOT −15, board −3, riders +5. Risk to the next grant.' }
    ] }; },
    effects: [
      { rel: { usdot: 8, riders: -5, labor: -4 } },
      { pc: -8, rel: { usdot: -3, labor: 2 } },
      { pc: -15, rel: { usdot: -15, riders: 5 }, bc: -3, flags: { grantRisk: true } }
    ] });

  sched({ id: 'restructure', turns: [0], card: function () { return {
    title: 'The holding-company plan',
    body: 'The interim president put a reorganization to the board in December: a parent company over three subsidiaries for passenger service, infrastructure and fleet. It would take 12 to 18 months. The board wants the new CEO\'s view.',
    choices: [
      { label: 'Back it and lead the transition', detail: 'Board +2. Transition costs $15M a quarter for 5 quarters, then costs fall 1% (or only 0.3% if the transition goes badly, about a 1-in-3 chance). Labor −6.' },
      { label: 'Back a slimmer version', detail: 'Board +1. Transition costs $6M a quarter for 4 quarters, then costs fall 0.5%.' },
      { label: 'Shelve it', detail: 'Board −2. No cost, no savings.' }
    ] }; },
    effects: [
      function (s) { return { bc: 2, rel: { labor: -6 }, flags: { restructure: 'full', restructureUntil: s.turn + 5, restructureCost: 15, restructureSaving: 0.01 } }; },
      function (s) { return { bc: 1, flags: { restructure: 'slim', restructureUntil: s.turn + 4, restructureCost: 6, restructureSaving: 0.005 } }; },
      { bc: -2, flags: { restructure: 'none' } }
    ] });

  // the President's request for Amtrak varies by year and by administration: before 2029 the current one asks
  // for cuts; after each election (see newAdmin) a friendly one may ask for more, a hostile one for deeper cuts
  function presRequest(s) {
    var pending = (s.inbox || []).filter(function (e) { return e.id === 'newAdmin'; })[0];
    var f = pending ? pending.ctx.friendly : s.flags.adminFriendly, x = E().rand(s);
    var lo = f === true ? -0.01 : f === false ? -0.08 : -0.06, hi = f === true ? 0.05 : f === false ? -0.02 : -0.01;
    return Math.round((lo + x * (hi - lo)) * 1000) / 1000;
  }
  sched({ id: 'grantRequest', turns: [0], every: 4, setup: function (s) { return { pres: presRequest(s) }; }, card: function (s, ctx) { var fy = E().turnInfo(s.turn).fy + 1, pr = ctx.pres === undefined ? -0.03 : ctx.pres; return {
    title: 'The FY' + String(fy).slice(2) + ' grant and legislative request',
    body: 'Each February Amtrak sends Congress its request. The ask sets expectations with appropriators and the board. Grants under the CR now run $' + s.grants.nec + 'M NEC and $' + s.grants.nn + 'M National Network a year.',
    choices: [
      { label: 'Match the President\'s budget', detail: 'The President asks for ' + (pr >= 0 ? (pr === 0 ? 'flat funding' : 'about ' + Math.round(pr * 100) + '% more') : 'about ' + Math.round(-pr * 100) + '% less') + '. USDOT +4' + (pr < 0 ? ', appropriators −3' : '') + '. Next year\'s grants trend toward the President\'s number.' },
      { label: 'Match current funding', detail: 'No change in the odds.' },
      { label: 'Ambitious: ask Congress to restore multiyear capital money', detail: '10 political capital. Appropriators and labor +5, USDOT −4. Next year\'s grants trend about 3% higher' + (pr > 0 ? ' than the President\'s number (about ' + Math.round(pr * 100 + 3) + '% in all)' : '') + '.' }
    ] }; },
    effects: [
      function (s, ctx) { var pr = ctx.pres === undefined ? -0.03 : ctx.pres; return { rel: pr < 0 ? { usdot: 4, approps: -3 } : { usdot: 4 }, flags: { requestStance: -1, presTrend: pr } }; },
      { flags: { requestStance: 0 } },
      function (s, ctx) { var pr = ctx.pres === undefined ? -0.03 : ctx.pres; return { pc: -10, rel: { approps: 5, labor: 5, usdot: -4 }, flags: { requestStance: 1, presTrend: pr } }; }
    ] });

  sched({ id: 'fy27Approps', turns: [1], kind: 'info', setup: function (s) {
    var o = RW.data.funding.fy27Outcomes, x = E().rand(s), acc = 0, pick = o[0];
    var tilt = 0.05 * (s.flags.requestStance || 0) + (s.flags.grantRisk ? -0.1 : 0);
    var probs = [o[0].p + tilt, o[1].p, o[2].p - tilt];
    for (var i = 0; i < o.length; i++) { acc += probs[i]; if (x < acc) { pick = o[i]; break; } }
    return { pick: pick };
  }, card: function (s, ctx) { return {
    title: 'FY27 full-year appropriations: ' + ctx.pick.label,
    body: 'Congress has settled FY27. Amtrak gets $' + ctx.pick.nec + 'M for the NEC and $' + ctx.pick.nn + 'M for the National Network, annualized, for the rest of the fiscal year. No advance capital money was restored.',
    choices: [{ label: 'Noted', detail: 'Funding updates from this quarter.' }] }; },
    effects: [function (s, ctx) { return { grants: { nec: ctx.pick.nec, nn: ctx.pick.nn, basis: 'FY27 ' + ctx.pick.label } }; }] });

  // Virginia's Long Bridge (a second two-track Potomac crossing) and Richmond layover yard open about 2030;
  // Virginia then adds the Richmond trains and the third Newport News train it has planned (VA in RW.data.virginia2030)
  sched({ id: 'longBridge', turns: [RW.data.virginia2030.openTurn], setup: function (s) { var u = E().necUse(s, s.levers), V = RW.data.virginia2030; return { roomWP: s.slotCap['nec-wp'] - u['nec-wp'].total, roomPN: s.slotCap['nec-pn'] - u['nec-pn'].total, add: V.add }; },
    card: function (s, ctx) { var V = RW.data.virginia2030, n = V.add['va-richmond'] + V.add['va-newport-news']; return {
    title: 'Long Bridge opens: Virginia adds trains',
    body: 'Virginia\'s new Long Bridge over the Potomac and its Richmond layover yard are finished. Virginia will pay for ' + V.add['va-richmond'] + ' more Richmond round trips and a third Newport News train, ' + n + ' in all, and asks where they should run north of Washington. There is room for ' + E().fmtRt(Math.max(0, ctx.roomWP)) + ' more trains between Washington and Philadelphia and ' + E().fmtRt(Math.max(0, ctx.roomPN)) + ' between Philadelphia and New York.',
    choices: [
      { label: 'Run them through to New York and Boston, like today\'s trains', detail: 'Most riders. Uses ' + n + ' more slots on every segment the trains run on; you may need to move Regional trips or negotiate more capacity on the NEC timetable before the next quarter. States +3.' },
      { label: 'Turn the new Richmond trains at Washington', detail: 'The four new Richmond trains end at Washington: fewer riders on them, no NEC slots. The trains already running keep their ends, and the Newport News train runs through. You can move trains between ends later on the NEC timetable. Virginia accepts it. States +1.' },
      { label: 'Ask Virginia to wait a year', detail: 'No new trains until next year\'s review. States −4.' }
    ] }; },
    effects: [
      function (s, ctx) { var n = RW.data.virginia2030.apply(s, false); return { rel: { states: 3 }, note: n || undefined }; },
      function (s, ctx) { var n = RW.data.virginia2030.apply(s, true); return { rel: { states: 1 }, note: n || undefined }; },
      function (s) { s.flags.longBridgeRetry = s.turn + 4; return { rel: { states: -4 } }; }
    ] });
  sched({ id: 'longBridge2', turns: [17, 21, 25, 29, 33], when: function (s) { return s.flags.longBridgeRetry && s.turn >= s.flags.longBridgeRetry && !s.flags.longBridgeDone; },
    card: function (s) { return {
    title: 'Virginia asks again about its new trains', body: 'Long Bridge is open and Virginia still wants to add ' + (RW.data.virginia2030.add['va-richmond'] + RW.data.virginia2030.add['va-newport-news']) + ' round trips.',
    choices: [
      { label: 'Run them through to New York and Boston', detail: 'Uses more NEC slots on every segment they run on. States +3.' },
      { label: 'Turn the new Richmond trains at Washington', detail: 'Fewer riders on them, no NEC slots for them. States +1.' },
      { label: 'Wait another year', detail: 'States −4.' }
    ] }; },
    effects: [
      function (s) { var n = RW.data.virginia2030.apply(s, false); return { rel: { states: 3 }, note: n || undefined }; },
      function (s) { var n = RW.data.virginia2030.apply(s, true); return { rel: { states: 1 }, note: n || undefined }; },
      function (s) { s.flags.longBridgeRetry = s.turn + 4; return { rel: { states: -4 } }; }
    ] });
  sched({ id: 'airoLaunch', turns: [3], card: function () { return {
    title: 'Airo on the Northeast Regional',
    body: 'The first Airo trainsets for the Northeast Regional have finished testing. Mechanical says two more months of shakedown would catch more faults; marketing wants them in service for the Thanksgiving and holiday peak.',
    choices: [
      { label: 'Launch now', detail: 'Riders and advocates +4. NEC OTP −2 for two quarters from early faults.' },
      { label: 'Finish the shakedown first', detail: 'No early faults. Board −1 for the visible delay.' }
    ] }; },
    effects: [
      { rel: { riders: 4 }, shocks: [{ type: 'otp', value: -2, quarters: 2, lines: ['NEC'] }] },
      { bc: -1 }
    ] });

  sched({ id: 'merger', turns: [2], card: function () { return {
    title: 'The Union Pacific and Norfolk Southern merger decision',
    body: 'The STB is ready to rule on the UP and NS merger. The two railroads host 25 of Amtrak\'s 44 state and long-distance routes, with 63% of their riders. Amtrak can press for binding on-time conditions.',
    choices: [
      { label: 'Press hard for OTP conditions', detail: '12 political capital. UP and NS −8. If granted (60%), host delay on both falls 10% for good.' },
      { label: 'Ask for monitoring only', detail: '4 political capital. Small chance of conditions; no damage to relations.' },
      { label: 'Stay out of it', detail: 'UP and NS +4. Merger integration may disrupt service.' }
    ] }; },
    effects: [
      function (s) { var win = E().rand(s) < 0.6; return { pc: -12, rel: { UP: -8, NS: -8 }, flags: { mergerConditions: win }, shocks: win ? [{ type: 'hostDelay', key: 'UP', value: 0.9, quarters: 99 }, { type: 'hostDelay', key: 'NS', value: 0.9, quarters: 99 }] : [{ type: 'hostDelay', key: 'UP', value: 1.08, quarters: 4 }], note: win ? 'The STB attached on-time conditions to the UP and NS merger.' : 'The STB approved the merger without the conditions Amtrak sought.' }; },
      function (s) { var win = E().rand(s) < 0.2; return { pc: -4, shocks: win ? [{ type: 'hostDelay', key: 'UP', value: 0.95, quarters: 99 }, { type: 'hostDelay', key: 'NS', value: 0.95, quarters: 99 }] : [{ type: 'hostDelay', key: 'UP', value: 1.06, quarters: 4 }], note: win ? 'The STB required on-time monitoring in the merger order.' : 'The STB approved the merger; Amtrak got no conditions.' }; },
      { rel: { UP: 4, NS: 4 }, shocks: [{ type: 'hostDelay', key: 'UP', value: 1.12, quarters: 4 }, { type: 'hostDelay', key: 'NS', value: 1.08, quarters: 4 }], note: 'The STB approved the merger without passenger conditions.' }
    ] });

  // the odds of a capital title are fixed when the card arrives, so the card shows the ones it uses
  function capTitleOdds(s) { return E().clamp(0.35 + 0.004 * (s.meters.authorizers - 50) + 0.003 * (s.meters.labor - 50), 0.05, 0.95); }
  sched({ id: 'reauth', turns: [5], setup: function (s) { return { chance: capTitleOdds(s) }; }, card: function (s, ctx) { return {
    title: 'Surface transportation reauthorization',
    body: 'Congress is finishing the surface transportation bill, more than a year after the last law ran out. It would authorize $31.1B for Amtrak, counted from FY27 through FY31. That is a ceiling, not cash: appropriators still set each year\'s grants, and the bill has no advance appropriations like those in the 2021 infrastructure law. Senate negotiators are open to adding a multiyear capital title, which would bring money of its own, if someone spends the political capital to get it.',
    choices: [
      { label: 'Lobby for a multiyear capital title', detail: '20 political capital. About a ' + Math.round(100 * (ctx && ctx.chance !== undefined ? ctx.chance : capTitleOdds(s))) + '% chance of $1.2B a year of capital-only money from FY29 to FY31 (better with authorizers and labor on your side). Either way, annual grants grow about 3 points faster a year.' },
      { label: 'Support the bill as written', detail: 'Authorizers +5. Annual grants grow about 3 points faster a year. No capital title.' }
    ] }; },
    effects: [
      function (s, ctx) { var p = ctx && ctx.chance !== undefined ? ctx.chance : capTitleOdds(s); var win = E().rand(s) < p; return { pc: -20, flags: { advanceCapital: win, authBump: true }, note: win ? 'Congress included $1.2B a year of multiyear capital money for Amtrak, FY29 to FY31.' : 'The capital title was dropped in conference.' }; },
      { rel: { authorizers: 5 }, flags: { authBump: true } }
    ] });

  sched({ id: 'olympics', turns: [6], card: function () { return {
    title: 'The Los Angeles Olympics',
    body: 'The Games run in July 2028. LA Metro, Metrolink and LOSSAN want extra Pacific Surfliner trains, and visitors are booking the Southwest Chief and Coast Starlight.',
    choices: [
      { label: 'Run a special timetable', detail: '$18M. Surfliner riders +25%, Chief and Starlight +10% this quarter. Riders +5, states +4.' },
      { label: 'Business as usual', detail: 'Surfliner riders +10%; crowding complaints. Riders −3.' }
    ] }; },
    effects: [
      { opCost: 18, rel: { riders: 5, states: 4 }, shocks: [{ type: 'riders', value: 0.25, routes: ['surfliner'] }, { type: 'riders', value: 0.10, routes: ['southwest-chief', 'coast-starlight'] }] },
      { rel: { riders: -3 }, shocks: [{ type: 'riders', value: 0.10, routes: ['surfliner'] }] }
    ] });

  // Elections (js/engine/politics.js): a new Congress every other January, with a new or returning administration every
  // fourth. The vote is drawn as the quarter opens (RW.politics.newTurn), so the card reports it.
  function seatsText(s) {
    var P = RW.politics, p = s.politics, on = p.houseSeats.filter(function (id) { return P.district(id).codes.length; });
    return 'The rail subcommittees have new members. House districts on the rail map: ' + (on.map(P.districtName).join('; ') || 'none') + '. Senate: ' + p.senateSeats.map(P.stateName).join(', ') + '. Projects that touch these places cost a little less political capital, and on-time congressional rides there win more with authorizers. The Hosts and partners tab lists the routes.';
  }
  function congressDetail(s) { var P = RW.politics; var a = P.rest(s, 'approps'), z = P.rest(s, 'authorizers'); return a === z ? 'Appropriators and authorizers now drift toward ' + a + '.' : 'Appropriators now drift toward ' + a + ' (finished projects help) and authorizers toward ' + z + '.'; }
  sched({ id: 'newAdmin', every: 8, kind: 'info', when: function (s) { return RW.politics.isPresidential(s.turn); },
    setup: function (s) { var p = s.politics; return { friendly: p.president === 'D', party: p.president, changed: !p.before || p.before.president !== p.president }; },
    card: function (s, ctx) { var p = s.politics, U = RW.data.politics.usdot[ctx.party]; return {
    title: ctx.changed ? 'A new administration and a new Congress' : RW.data.politics.parties[ctx.party].who + ' keep the White House',
    body: (ctx.changed ? RW.data.politics.parties[ctx.party].who + ' won the White House. ' : RW.data.politics.parties[ctx.party].who + ' kept the White House. ') + (ctx.friendly ? 'The Transportation Secretary calls intercity rail a priority and wants a fresh grant agreement.' : 'The Transportation Secretary wants Amtrak to cut its federal operating support and review long-distance routes.') + ' ' + RW.politics.control(p) + '. ' + seatsText(s),
    choices: [{ label: 'Noted', detail: (ctx.changed ? 'USDOT moves to ' + U + ' and drifts toward it while this party holds the White House' : 'USDOT keeps drifting toward ' + U) + (ctx.friendly ? '; grants trend higher. ' : '; grants trend lower. ') + congressDetail(s) }] }; },
    // cards drawn up before elections were simulated carry only "friendly", and always reset USDOT
    effects: [function (s, ctx) { var e = { flags: { adminFriendly: ctx.friendly } }; if (ctx.changed !== false) e.rel = { usdot: (ctx.friendly ? 60 : 40) - s.meters.usdot }; return e; }] });
  sched({ id: 'newCongress', turns: [0], every: 8, kind: 'info', when: function (s) { return !RW.politics.isPresidential(s.turn); },
    card: function (s) { var p = s.politics, b = p.before, lost = b && (b.house !== p.house || b.senate !== p.senate), first = s.turn === 0; return {
    title: (first ? 'The 120th Congress takes office' : 'The midterms: ' + (lost ? 'Congress changes hands' : 'no change in control')),
    body: (first ? 'After the 2026 midterms, ' : '') + RW.politics.control(p) + ', with a ' + RW.data.politics.parties[p.president].name + ' administration. ' + seatsText(s),
    choices: [{ label: 'Noted', detail: congressDetail(s) + ' USDOT ' + (first ? 'drifts' : 'keeps drifting') + ' toward ' + RW.politics.rest(s, 'usdot') + '.' }] }; },
    effects: [{}] });

  // the 2029 ADA deadline: the reaction scales with how close Amtrak came (about 200 stations are its responsibility)
  var ADA_TIERS = [
    { min: 99, rel: { riders: 5, oversight: 5 }, bc: 2, text: 'Amtrak met its goal of full ADA compliance at the stations it is responsible for.' },
    { min: 95, rel: { riders: 2, oversight: 1 }, bc: 1, text: 'A handful of stations are substantially but not finally complete. Advocates grumble in the trade press, but most agree Amtrak got there.' },
    { min: 90, rel: { riders: -2, oversight: -3 }, bc: 0, text: 'Around twenty stations are still not compliant. Advocates are unhappy and the OIG takes note.' },
    { min: 80, rel: { riders: -5, oversight: -7 }, bc: -1, text: 'Dozens of stations are still not compliant. Advocates and the OIG are asking why.' },
    { min: 0, rel: { riders: -10, oversight: -12 }, bc: -4, text: 'Amtrak is far from its goal. Advocates are talking about lawsuits and Congress wants answers.' }
  ];
  // graded on the whole percentage the card shows, so 98.6% reads as 99% and counts as 99%
  function adaTier(v) { v = Math.round(v); for (var i = 0; i < ADA_TIERS.length; i++) if (v >= ADA_TIERS[i].min) return ADA_TIERS[i]; return ADA_TIERS[ADA_TIERS.length - 1]; }
  sched({ id: 'adaDeadline', turns: [11], kind: 'info', setup: function (s) { return { ada: s.ada }; }, card: function (s, ctx) { var v = ctx.ada !== undefined ? ctx.ada : s.ada, T = adaTier(v); var fx = Object.keys(T.rel).map(function (k) { return { riders: 'Riders', oversight: 'oversight' }[k] + ' ' + (T.rel[k] > 0 ? '+' : '') + T.rel[k]; }).join(', ') + (T.bc ? ', board ' + (T.bc > 0 ? '+' : '') + T.bc : ''); return {
    title: 'The 2029 ADA station deadline',
    body: v.toFixed(0) + '% of Amtrak\'s stations comply. ' + T.text,
    choices: [{ label: 'Noted', detail: fx + '.' }] }; },
    effects: [function (s, ctx) { var T = adaTier(ctx.ada !== undefined ? ctx.ada : s.ada); return { rel: T.rel, bc: T.bc }; }] });

  // ---------- random deck ----------
  var DECK = [];
  function card(def) { DECK.push(def); }
  function nec() { return ['NEC']; }
  function avgCond(s) { var k = Object.keys(s.pools); return E().sum(k, function (id) { return s.pools[id].condition; }) / k.length; }

  card({ id: 'heat', weight: function (s, fq) { return (fq === 4 ? 0.45 : fq === 3 ? 0.15 : 0) * (1 + Math.max(0, 50 - s.sogr) / 25); }, card: function () { return {
    title: 'Catenary failure in the heat',
    body: 'On a 98°F afternoon the overhead wire sagged and tore down near Newark. Trains are stuck between New York and Philadelphia with passengers aboard.',
    choices: [
      { label: 'Bus bridge and rescue trains, full refunds', detail: '$20M. NEC OTP −3 this quarter. Riders +2.' },
      { label: 'Hold trains and restore power', detail: 'NEC OTP −6 and NEC riders −1.5% this quarter. Riders −6, oversight −4.' }
    ] }; },
    effects: [
      { opCost: 20, shocks: [{ type: 'otp', value: -3, lines: nec() }], rel: { riders: 2 } },
      { shocks: [{ type: 'otp', value: -6, lines: nec() }, { type: 'riders', value: -0.015, lines: nec() }], rel: { riders: -6, oversight: -4 } }
    ] });

  card({ id: 'hurricane', weight: function (s, fq) { return fq === 4 ? 0.3 : fq === 1 ? 0.08 : 0; }, card: function () { return {
    title: 'A hurricane on the Southeast coast',
    body: 'A major storm is tracking toward the Carolinas and Florida. CSX is closing lines ahead of landfall.',
    choices: [
      { label: 'Cancel early and reposition equipment', detail: 'Southeast long-distance trains lose 12% of trips this quarter; equipment safe.' },
      { label: 'Run until the host closes the line', detail: 'Fewer cancellations (8%), but a 30% chance of stranded equipment costing $14M.' }
    ] }; },
    effects: [
      { shocks: [{ type: 'cancel', value: 0.12, routes: ['silver-meteor', 'palmetto', 'floridian', 'auto-train', 'silver-star', 'carolinian-piedmont', 'carolinian', 'piedmont'] }] },
      function (s) { var bad = E().rand(s) < 0.3; return { shocks: [{ type: 'cancel', value: 0.08, routes: ['silver-meteor', 'palmetto', 'floridian', 'auto-train', 'silver-star', 'carolinian-piedmont', 'carolinian', 'piedmont'] }], opCost: bad ? 14 : 0, note: bad ? 'A trainset was caught by flooding; repairs cost $14M.' : 'Trains cleared the storm\'s path.' }; }
    ] });

  // spare long-distance cars on hand (coaches and sleepers of either family), for the polar vortex
  function ldSpare(s) {
    try { var pc = E().poolCheck(s, s.levers); return E().sum(['slCoach', 'slSleeper', 'amfleet2', 'vlSleeper'], function (id) { return pc[id] ? Math.max(0, Math.floor(pc[id].spare)) : 0; }); } catch (e) { return 0; }
  }
  card({ id: 'winter', weight: function (s, fq) { return fq === 2 ? 0.35 : 0; }, setup: function (s) { return { spare: ldSpare(s) }; }, card: function (s, ctx) { var ch = [
      { label: 'Pre-emptively shorten long-distance consists and add mechanics', detail: '$5M. Weather delay +10% this quarter.' },
      { label: 'Run the normal schedule', detail: 'Weather delay +30% on long-distance and state routes this quarter.' }
    ];
    if (ctx.spare >= 6) ch.push({ label: 'Protect trains out of Chicago with spare equipment', detail: '$8M. You have ' + ctx.spare + ' spare long-distance cars: extra cars ride along so frozen ones can be cut out, even Superliners on Viewliner trains. Weather delay +5% on long distance, +10% on state routes; riders +1.' });
    return { title: 'A polar vortex', body: 'Subzero cold is freezing switches and brake lines from Chicago to the Northeast.', choices: ch }; },
    effects: [
      { opCost: 5, shocks: [{ type: 'weather', key: 'LD', value: 1.1 }, { type: 'weather', key: 'SS', value: 1.1 }] },
      { shocks: [{ type: 'weather', key: 'LD', value: 1.3 }, { type: 'weather', key: 'SS', value: 1.3 }] },
      { opCost: 8, rel: { riders: 1 }, shocks: [{ type: 'weather', key: 'LD', value: 1.05 }, { type: 'weather', key: 'SS', value: 1.1 }] }
    ] });

  // NEC failures are likelier when the corridor is run down and rarer in good repair
  function repairK(s) { var X = RW.data.params.eventOdds.repair; return E().clamp(1 - X.k * (s.sogr - X.mid), X.min, X.max); }
  card({ id: 'tunnelFault', weight: function (s) { var ert = s.megaprojects.filter(function (m) { return m.id === 'ert'; })[0]; return (0.06 + (ert && !ert.done ? 0.06 : 0)) * repairK(s); }, card: function () { return {
    title: 'Power fault in the East River Tunnels',
    body: 'A traction power failure under the East River has stopped trains into Penn Station during the evening peak. LIRR and NJ TRANSIT are affected too.',
    choices: [
      { label: 'Single-track around it and cancel some Regionals', detail: 'NEC trains lose 3% of trips this quarter. NEC partners −3.' },
      { label: 'Emergency repair crews around the clock', detail: '$7M. NEC OTP −2 this quarter.' }
    ] }; },
    effects: [
      { shocks: [{ type: 'cancel', value: 0.03, lines: nec() }], rel: { necPartners: -3 } },
      { opCost: 7, shocks: [{ type: 'otp', value: -2, lines: nec() }] }
    ] });

  // the 1910 North River Tunnel under the Hudson, damaged by Hurricane Sandy, until the Gateway tunnels are done
  function hudsonM(s) { return s.megaprojects.filter(function (m) { return m.id === 'hudson'; })[0]; }
  card({ id: 'hudsonTube', weight: function (s) { var m = hudsonM(s); return !m || m.done ? 0 : m.phase1Done ? 0.015 : 0.04 + Math.max(0, 50 - s.sogr) / 1000; }, card: function () { return {
    title: 'A failure in the old Hudson River tunnel',
    body: 'Salt left by Hurricane Sandy has caused another power and signal failure in one of the 1910 North River tubes. With one tube out, only about 6 trains an hour can cross the river instead of 24, for Amtrak and NJ TRANSIT alike.',
    choices: [
      { label: 'Close the tube for emergency repairs', detail: '$15M. NEC trains lose 8% of trips this quarter. NEC partners −3.' },
      { label: 'Run single-track around it at night only', detail: 'NEC trains lose 3% of trips and NEC OTP −5 this quarter. Riders −3.' }
    ] }; },
    effects: [
      { opCost: 15, shocks: [{ type: 'cancel', value: 0.08, lines: nec() }], rel: { necPartners: -3 } },
      { shocks: [{ type: 'cancel', value: 0.03, lines: nec() }, { type: 'otp', value: -5, lines: nec() }], rel: { riders: -3 } }
    ] });
  // a pause in federal money for the Hudson Tunnel Project, like the one in 2026
  card({ id: 'gatewayPause', weight: function (s) { var m = hudsonM(s); return m && !m.done && !(s.flags.gatewayPauseUntil > s.turn) ? 0.025 : 0; }, card: function () { return {
    title: 'Federal money for the Hudson tunnels is frozen',
    body: 'USDOT has stopped paying its share of the Hudson Tunnel Project while it reviews the grant agreement. The Gateway Development Commission warns that work will stop within weeks.',
    choices: [
      { label: 'Lobby Congress to release it', detail: '4 PC. The schedule slips one quarter. Appropriators +2, USDOT −2.' },
      { label: 'Let the states and the commission bridge the gap', detail: 'The schedule slips three quarters. NEC partners −4.' },
      { label: 'Advance $150M of Amtrak\'s NEC money to keep crews working', detail: '−$150M NEC money. No slip. NEC partners +3, oversight −2.' }
    ] }; },
    effects: [
      function (s) { return gatewaySlip(s, 1, { pc: -4, rel: { approps: 2, usdot: -2 } }); },
      function (s) { return gatewaySlip(s, 3, { rel: { necPartners: -4 } }); },
      function (s) { return gatewaySlip(s, 0, { nec: -150, rel: { necPartners: 3, oversight: -2 } }); }
    ] });
  function gatewaySlip(s, q, eff) {
    var m = hudsonM(s); s.flags.gatewayPauseUntil = s.turn + 8;
    if (m && q) { if (!m.phase1Done) m.phase1 += q; m.phase2 += q; eff.note = 'The Hudson Tunnel Project slips ' + q + ' quarter' + (q > 1 ? 's' : '') + (m.phase1Done ? '' : '; the new tunnel now opens ' + E().turnInfo(m.phase1).label) + '.'; }
    return eff;
  }

  card({ id: 'bridge', weight: function (s) { return 0.05 + Math.max(0, 50 - s.sogr) / 300; }, card: function () { return {
    title: 'A movable bridge stuck open',
    body: 'A century-old swing bridge on the NEC failed to close after letting a barge through. Engineers are trying to realign it by hand.',
    choices: [
      { label: 'Emergency repair and inspection of all movable bridges', detail: '$12M capital from the NEC pot. SOGR +0.5. NEC OTP −2 this quarter.' },
      { label: 'Fix this bridge only', detail: 'NEC OTP −4 this quarter. Another failure becomes more likely.' }
    ] }; },
    effects: [
      { nec: -12, sogr: 0.5, shocks: [{ type: 'otp', value: -2, lines: nec() }] },
      { shocks: [{ type: 'otp', value: -4, lines: nec() }], sogr: -0.5 }
    ] });

  card({ id: 'crossing', weight: function () { return 0.12; }, card: function () { return {
    title: 'A grade-crossing collision',
    body: 'A long-distance train struck a truck stalled on a rural crossing. Several passengers are hurt; the NTSB is on scene.',
    choices: [
      { label: 'Fund a crossing-safety campaign with the host and states', detail: '$6M. Safety +3, USDOT +3.' },
      { label: 'Cooperate with the NTSB and move on', detail: 'Oversight −3.' }
    ] }; },
    effects: [
      { opCost: 6, safety: 3, rel: { usdot: 3 } },
      { rel: { oversight: -3 } }
    ] });

  card({ id: 'derailment', weight: function (s) { return 0.02 + 0.004 * Math.max(0, 70 - s.safety) + 0.1 * Math.max(0, 0.8 - avgCond(s)); }, setup: function (s) {
      var fatal = E().rand(s) < 0.35; return { fatal: fatal, lowSafety: s.safety < 40 }; },
    card: function (s, ctx) { return {
    title: ctx.fatal ? 'A fatal derailment' : 'A derailment',
    body: (ctx.fatal ? 'A train derailed at speed, and people were killed. ' : 'A train derailed at low speed; injuries are minor. ') + 'The NTSB will look at track, equipment and crew fatigue. Your safety index is ' + s.safety.toFixed(0) + '.',
    choices: [
      { label: 'Stand down affected fleet for inspection, full transparency', detail: 'Board −' + (ctx.fatal ? 8 : 3) + '. Safety +5. Long-distance trains lose 5% of trips this quarter.' },
      { label: 'Keep trains running while the NTSB investigates', detail: 'Board −' + (ctx.fatal ? 12 : 5) + '. Oversight −10.' }
    ] }; },
    effects: [
      function (s, ctx) { return { bc: ctx.fatal ? -8 : -3, safety: 5, rel: { oversight: -5, usdot: -4 }, shocks: [{ type: 'cancel', value: 0.05, lines: ['LD'] }], flags: ctx.fatal && ctx.lowSafety ? { fatalWithLowSafety: true } : {} }; },
      function (s, ctx) { return { bc: ctx.fatal ? -12 : -5, rel: { oversight: -10, usdot: -6 }, flags: ctx.fatal && ctx.lowSafety ? { fatalWithLowSafety: true } : {} }; }
    ] });

  card({ id: 'acelaFault', weight: function (s) { return s.turn < 10 ? 0.12 + s.teething : 0.03; }, card: function () { return {
    title: 'NextGen Acela door and software faults',
    body: 'A software update left several NextGen Acela sets with doors that will not close on the first try. Videos are circulating.',
    choices: [
      { label: 'Pull affected sets until fixed', detail: 'Acela loses 8% of trips this quarter. Oversight +2.' },
      { label: 'Keep them running with extra staff at doors', detail: '$2M. Acela OTP −5 this quarter. Riders −3.' }
    ] }; },
    effects: [
      { shocks: [{ type: 'cancel', value: 0.08, routes: ['acela'] }], rel: { oversight: 2 } },
      { opCost: 2, shocks: [{ type: 'otp', value: -5, routes: ['acela'] }], rel: { riders: -3 } }
    ] });

  card({ id: 'airoDelay', once: true, weight: function (s) { return s.turn >= 1 && s.turn <= 10 ? 0.1 : 0; }, card: function () { return {
    title: 'Airo deliveries slip',
    body: 'Siemens warns that a supplier problem will halve Airo deliveries for a year.',
    choices: [
      { label: 'Accept the slip', detail: 'Airo NEC deliveries run at half pace for 4 quarters.' },
      { label: 'Pay for a second supplier line', detail: '$40M from fleet capital (the NEC pot). Slip lasts 2 quarters.' }
    ] }; },
    effects: [
      function (s) { return { flags: { delay_airoNec: s.turn + 4 } }; },
      function (s) { return { nec: -40, flags: { delay_airoNec: s.turn + 2 } }; }
    ] });

  card({ id: 'overrun', weight: function (s) { return s.megaprojects.some(function (m) { return !m.done && !E().megaIdle(m); }) ? 0.1 : 0; }, setup: function (s) {
      var open = s.megaprojects.filter(function (m) { return !m.done && !E().megaIdle(m); }); var m = open[Math.floor(E().rand(s) * open.length)]; return { id: m.id, name: m.name }; },
    card: function (s, ctx) { return {
    title: 'Cost overrun on the ' + ctx.name,
    body: 'The contractor reports unforeseen ground conditions. The estimate to finish, and Amtrak\'s share of it, is up 12%.',
    choices: [
      { label: 'Absorb it', detail: 'Remaining budget +12%.' },
      { label: 'Re-scope and fight the claim', detail: 'Remaining budget +5%, but the project slips and oversight −3.' }
    ] }; },
    effects: [
      function (s, ctx) { var m = s.megaprojects.filter(function (x) { return x.id === ctx.id; })[0]; m.budget += 0.12 * (m.budget - m.spent); return {}; },
      function (s, ctx) { var m = s.megaprojects.filter(function (x) { return x.id === ctx.id; })[0]; m.budget += 0.05 * (m.budget - m.spent); if (m.share) { m.phase2++; if (m.phase1 && !m.phase1Done) m.phase1++; } else m.quarterNeed *= 0.85; return { rel: { oversight: -3 } }; }
    ] });

  card({ id: 'stateBudget', weight: function () { return 0.12; }, setup: function (s) {
      var ss = s.routes.filter(function (r) { return r.active && r.line === 'SS'; }); var r = ss[Math.floor(E().rand(s) * ss.length)]; return { id: r.id, name: r.name, sponsor: r.sponsor }; },
    card: function (s, ctx) { return {
    title: ctx.sponsor + ' has a budget hole',
    body: 'The legislature has cut the rail line in the state budget and says it can pay only half its Section 209 bill for the ' + ctx.name + ' for a year.',
    choices: [
      { label: 'Carry the gap for a year', detail: 'State payments on the route halve for 4 quarters. States +6.' },
      { label: 'Agree to cut one round trip', detail: 'Frequency drops by one (the state agrees, so Section 209 allows it). States −2, riders −4.' },
      { label: 'Hold the state to the contract', detail: 'States −10. 40% chance the state cuts the route to one round trip anyway.' }
    ] }; },
    effects: [
      function (s, ctx) { var f = {}; f['stateBalk_' + ctx.id] = s.turn + 4; return { flags: f, rel: { states: 6 } }; },
      function (s, ctx) { var f = {}; f['stateCut_' + ctx.id] = true; var lv = s.levers.routes[ctx.id]; lv.rt = Math.max(1, lv.rt - 1); return { flags: f, rel: { states: -2, riders: -4 } }; },
      function (s, ctx) { var f = {}; var cut = E().rand(s) < 0.4; if (cut) { f['stateCut_' + ctx.id] = true; s.levers.routes[ctx.id].rt = 1; } return { flags: f, rel: { states: -10 }, note: cut ? ctx.sponsor + ' cut the ' + ctx.name + ' to one round trip.' : ctx.sponsor + ' found the money.' }; }
    ] });

  card({ id: 'hostMeltdown', weight: function (s) { return 0.1; }, setup: function (s) {
      var hs = ['UP', 'BNSF', 'CSX', 'NS', 'CN', 'CPKC'].sort(function (a, b) { return s.meters[a] - s.meters[b]; }); var h = E().rand(s) < 0.6 ? hs[0] : hs[Math.floor(E().rand(s) * 6)]; return { host: h }; },
    card: function (s, ctx) { return {
    title: ctx.host + ' network meltdown',
    body: ctx.host + ' has cut crews and is running longer freight trains that do not fit in sidings. Amtrak trains on its lines are waiting hours for meets.',
    choices: [
      { label: 'Pay for a temporary dispatching priority deal', detail: '$8M. Host delay on ' + ctx.host + ' +15% for 2 quarters.' },
      { label: 'Document it for the STB and complain publicly', detail: '3 political capital. Host delay +40% for 2 quarters. ' + ctx.host + ' −10, riders +3.' }
    ] }; },
    effects: [
      function (s, ctx) { return { opCost: 8, shocks: [{ type: 'hostDelay', key: ctx.host, value: 1.15, quarters: 2 }] }; },
      function (s, ctx) { var r = { riders: 3 }; r[ctx.host] = -10; return { pc: -3, rel: r, shocks: [{ type: 'hostDelay', key: ctx.host, value: 1.4, quarters: 2 }] }; }
    ] });

  card({ id: 'recession', once: true, weight: function (s) { return s.turn > 2 ? 0.04 : 0; }, card: function () { return {
    title: 'A recession',
    body: 'Unemployment is rising and business travel budgets are being cut. Economists expect a mild downturn lasting about a year.',
    choices: [
      { label: 'Hold fares and ride it out', detail: 'Demand growth turns negative for 4 quarters.' },
      { label: 'Launch a fare sale to hold riders', detail: 'Demand falls less, but fare yield drops 3% for 4 quarters.' }
    ] }; },
    effects: [
      { shocks: [{ type: 'trend', value: -0.015, quarters: 4 }] },
      { shocks: [{ type: 'trend', value: -0.008, quarters: 4 }, { type: 'yield', value: -0.03, quarters: 4 }], note: 'Fare sale under way.' }
    ] });

  card({ id: 'fuel', weight: function () { return 0.06; }, card: function () { return {
    title: 'A fuel price spike',
    body: 'Gasoline is up sharply after a supply shock. Rail bookings are climbing, and diesel costs are up too.',
    choices: [
      { label: 'Add cars where the fleet allows', detail: 'Riders +5% on all lines for 2 quarters, costs +1.5%.' },
      { label: 'Raise fares to match demand', detail: 'Riders +2% and fare yield +3% for 2 quarters, costs +1.5%. Riders and advocates \u22123.' }
    ] }; },
    effects: [
      { shocks: [{ type: 'riders', value: 0.05, quarters: 2 }, { type: 'cost', value: 0.015, quarters: 2 }] },
      { shocks: [{ type: 'riders', value: 0.02, quarters: 2 }, { type: 'yield', value: 0.03, quarters: 2 }, { type: 'cost', value: 0.015, quarters: 2 }], rel: { riders: -3 } }
    ] });

  card({ id: 'oig', weight: oigOdds, card: function () { return {
    title: 'An OIG audit makes headlines',
    body: 'The Inspector General reports weak controls over Section 209 billing and overtime. Senators are quoting it.',
    choices: [
      { label: 'Accept every recommendation', detail: '$4M. Oversight +6, states +3.' },
      { label: 'Contest the findings', detail: 'Oversight −8, appropriators −4.' }
    ] }; },
    effects: [
      { opCost: 4, rel: { oversight: 6, states: 3 } },
      { rel: { oversight: -8, approps: -4 } }
    ] });

  card({ id: 'labor', once: true, weight: function (s) { return s.turn >= 4 ? 0.15 : 0; }, card: function () { return {
    title: 'Contract talks reach an impasse',
    body: 'Talks with the operating crafts have stalled over wages and crew scheduling. Under the Railway Labor Act the next steps are mediation and possibly a Presidential Emergency Board.',
    choices: [
      { label: 'Settle: 4% a year with scheduling relief', detail: 'Costs +1.2% for good. Labor +12, attrition improves.' },
      { label: 'Hold at 3% and go to mediation', detail: 'Labor −12. 30% chance of a PEB that imposes 3.5% anyway and costs board confidence.' }
    ] }; },
    effects: [
      function (s) { s.costIndex *= 1.012; return { rel: { labor: 12 } }; },
      function (s) { var peb = E().rand(s) < 0.3; if (peb) s.costIndex *= 1.008; return { rel: { labor: -12 }, bc: peb ? -3 : 0, note: peb ? 'A Presidential Emergency Board recommended 3.5% a year; Congress adopted it.' : 'Mediation produced a 3% deal.' }; }
    ] });

  // how likely a hostile hearing is: crises raise the odds; good relations with Congress, a good name with the OIG and
  // the press, and trains on time lower them
  function hearingOdds(s) {
    var X = RW.data.params.eventOdds, H = X.hearing, last = s.history[s.history.length - 1];
    var rel = (s.meters.authorizers + s.meters.approps) / 2, otp = last && isFinite(last.otp) ? last.otp : H.otpMid;
    var k = E().clamp(1 - H.relK * (rel - H.relMid), H.min, H.max) * E().clamp(1 - H.otpK * (otp - H.otpMid), H.min, H.max) * E().clamp(1 - H.pressK * (s.meters.oversight - 50), H.min, H.max);
    return (H.base + H.perCrisis * Object.keys(s.crises).filter(function (c) { return s.crises[c]; }).length) * k;
  }
  function oigOdds(s) {
    var X = RW.data.params.eventOdds.oig;
    return (X.base + X.perCrisis * Object.keys(s.crises).filter(function (k) { return s.crises[k]; }).length) * E().clamp(1 - X.k * (s.meters.oversight - X.mid), X.min, X.max);
  }
  card({ id: 'hearing', weight: hearingOdds, card: function () { return {
    title: 'A hostile oversight hearing',
    body: 'The House committee wants you to explain on-time performance, losses on long-distance trains and Acela\'s troubles.',
    choices: [
      { label: 'Testify with a recovery plan and dates', detail: '5 political capital. Authorizers +6, appropriators +3.' },
      { label: 'Send the COO', detail: 'Authorizers −6, board −1.' }
    ] }; },
    effects: [
      { pc: -5, rel: { authorizers: 6, approps: 3 } },
      { rel: { authorizers: -6 }, bc: -1 }
    ] });

  // the state fleets a failed operator's cars could join, the one with the least room to spare first
  function ventureFleets(s) {
    var pc = E().poolCheck(s, s.levers), l = ['state', 'stateCA', 'stateNC'].filter(function (id) { return pc[id] && pc[id].needed > 0; }).sort(function (a, b) { return Math.min(0, pc[a].spare) - Math.min(0, pc[b].spare) || pc[b].needed - pc[a].needed; });
    return l.length ? l : ['state'];
  }
  card({ id: 'privateOp', once: true, weight: function (s) { var X = RW.data.privateOperator; return s.turn >= X.fromTurn ? X.weight : 0; },
    setup: function (s) { return { fleets: ventureFleets(s) }; }, card: function (s, ctx) {
    var X = RW.data.privateOperator, all = X.cars * X.pricePer * s.costIndex, half = X.cars / 2 * X.pricePer * X.halfPremium * s.costIndex;
    var pc = E().poolCheck(s, s.levers), choices = [], room = function (id) { var n = pc[id] ? Math.floor(pc[id].spare + 1e-6) : 0; return n < 0 ? 'That fleet is ' + -n + ' cars short now.' : 'That fleet has ' + n + ' cars to spare now.'; };
    ctx.fleets = ctx.fleets || ventureFleets(s);
    ctx.fleets.forEach(function (id) {
      choices.push({ label: 'Buy all ' + X.cars + ' for the ' + s.pools[id].name, detail: '$' + Math.round(all) + 'M from capital. ' + room(id) + ' States +4, USDOT +2, authorizers −1.' });
      choices.push({ label: 'Buy half, ' + X.cars / 2 + ' cars, for the ' + s.pools[id].name, detail: '$' + Math.round(half) + 'M from capital. ' + room(id) + ' States +2.' });
    });
    choices.push({ label: 'Pass', detail: 'Another buyer takes them. No effect.' });
    return {
    title: 'A private rail operator goes bust',
    body: 'A privately financed intercity rail company has defaulted on its bonds and stopped running trains. Its bondholders want to sell its ' + X.cars + ' nearly new Siemens Venture cars, the same design the Midwest and California states run, well below the price of new ones. Choose which state-owned fleet they join next quarter.',
    choices: choices }; },
    // two choices for each fleet (all, half), then pass. A card waiting in an older save has one pair and no fleets
    effects: [0, 1, 2, 3, 4, 5, 6].map(function (i) { return function (s, ctx) {
      var F = ctx.fleets || [null];
      return i >= 2 * F.length ? { note: 'Amtrak passed on the private operator\'s cars.' } : buyVenture(s, i % 2 ? 0.5 : 1, F[Math.floor(i / 2)]);
    }; }) });
  // follow-up: the failed operator's line itself
  card({ id: 'privateOpTrack', once: true, weight: function (s) { return s.flags.privateOpBought !== undefined && s.turn > s.flags.privateOpBought ? 0.5 : 0; }, card: function (s) {
    var X = RW.data.privateOperator.track;
    return {
    title: 'Trackage rights on the failed operator\'s line',
    body: 'The bankrupt rail company\'s bondholders also want to sell rights to run on its fast, mostly double-tracked line between Orlando and Miami. Amtrak\'s Silver Service trains could use it instead of slower freight track, and Florida is weighing whether to fund local trains on it.',
    choices: [
      { label: 'Buy the trackage rights', detail: '$' + Math.round(X.cost * s.costIndex) + 'M from capital. Silver Meteor and Silver Star trips get faster (riders +' + Math.round(X.ldRiders * 100) + '%). About ' + Math.round(100 * Math.min(0.9, Math.max(0.1, X.flChance + X.flSlope * (s.meters.states - 50)))) + '% chance Florida pays for Miami to Orlando corridor trains (states +5, riders +2).' },
      { label: 'Pass', detail: 'No effect.' }
    ] }; },
    effects: [
      function (s) {
        var X = RW.data.privateOperator.track, cost = X.cost * s.costIndex;
        E().chargeCapital(s, cost);
        var fl = E().rand(s) < Math.min(0.9, Math.max(0.1, X.flChance + X.flSlope * (s.meters.states - 50)));
        s.flags.privateOpTrack = true;
        var sh = [{ type: 'riders', value: X.ldRiders, routes: ['silver-meteor', 'silver-star', 'floridian'], quarters: 999 }];
        if (fl) s.flags.floridaCorridor = true;
        return { shocks: sh, rel: fl ? { states: 5, riders: 2 } : { states: 1 }, note: 'Bought trackage rights between Orlando and Miami ($' + Math.round(cost) + 'M).' + (fl ? ' Florida agreed to pay for corridor trains on the line; see the New routes tab.' : ' Florida declined to fund corridor trains for now.') };
      },
      { note: 'Amtrak passed on the trackage rights.' }
    ] });
  // VIA Rail Canada is replacing its long-distance fleet: Amtrak can join the order (once)
  // the quarter it comes, fixed by the seed, so every game sees it once
  function viaTurn(s) { var V = RW.data.viaOrder; return V.fromTurn + E().hashSeed(s.seed + '|via') % (V.toTurn - V.fromTurn + 1); }
  card({ id: 'viaOrder', once: true, weight: function (s) { return s.turn >= viaTurn(s) && !s.orders.some(function (o) { return o.kind === 'viaFleet'; }) ? 1 : 0; }, card: function (s) {
    var O = RW.data.orders.viaFleet, own = s.orders.some(function (o) { return o.kind === 'ldFleet'; });
    return {
    title: 'Join VIA Rail\'s long-distance car order?',
    body: 'VIA Rail Canada is buying a new long-distance fleet and has offered to let Amtrak add cars to its order. Joining means taking VIA\'s design as it is, but the builder\'s line is already set up, so cars come sooner and a little cheaper than a design of Amtrak\'s own.' + (own ? ' These cars would come on top of the long-distance order Amtrak already has.' : ''),
    choices: [
      { label: 'Join with two tranches', detail: E().orderLabel('viaFleet', 2) + ' for about $' + Math.round(E().orderTotal('viaFleet', 2)) + 'M; first cars in ' + O.firstQ + ' quarters (Amtrak\'s own design takes 14). Authorizers −1 (a foreign design), USDOT +2.' },
      { label: 'Join with one tranche', detail: E().orderLabel('viaFleet', 1) + ' for about $' + Math.round(E().orderTotal('viaFleet', 1)) + 'M. Same terms.' },
      { label: 'Decline', detail: own ? 'Amtrak\'s own long-distance order goes on as planned.' : 'Amtrak keeps the option of its own design.' }
    ] }; },
    effects: [
      function (s, ctx, R) { placeOrder(s, 'viaFleet', 2, R || { notes: [] }, 1, { authorizers: -1, usdot: 2 }, 'joining VIA Rail\'s order'); return {}; },
      function (s, ctx, R) { placeOrder(s, 'viaFleet', 1, R || { notes: [] }, 1, { authorizers: -1, usdot: 2 }, 'joining VIA Rail\'s order'); return {}; },
      { note: 'Amtrak declined to join VIA Rail\'s order.' }
    ] });
  function buyVenture(s, share, to) {
    var X = RW.data.privateOperator, n = Math.round(X.cars * share), cost = n * X.pricePer * (share < 1 ? X.halfPremium : 1) * s.costIndex;
    E().chargeCapital(s, cost);
    s.flags.privateOpBought = s.turn;
    // the cars were built for Florida, so any state fleet could use them
    to = to || ventureFleets(s)[0];
    s.pools[to].parts.push({ id: 'ventureBought', name: 'Venture cars bought from a failed private operator', units: 0, target: n, perQuarter: n, startTurn: s.turn + 1, age: X.age, avail: X.avail, avail0: X.avail });
    return { rel: share < 1 ? { states: 2 } : { states: 4, usdot: 2, authorizers: -1 }, note: 'Bought ' + n + ' Venture cars from the failed private operator for $' + Math.round(cost) + 'M. They join the ' + s.pools[to].name + ' next quarter.' };
  }

  // ---------- queueing ----------
  function queueScheduled(s) {
    RW.politics.newTurn(s);
    // a new administration is announced before that February's grant request is drawn up
    Object.keys(SCHED).sort(function (a, b) { return (b === 'newAdmin' || b === 'newCongress') - (a === 'newAdmin' || a === 'newCongress'); }).forEach(function (id) {
      var d = SCHED[id];
      if (d.when && !d.when(s)) return;
      if ((d.turns && d.turns.indexOf(s.turn) >= 0) || (d.every && s.turn > 0 && s.turn % d.every === 0 && (!d.turns || d.turns.indexOf(s.turn) < 0))) {
        var ctx = d.setup ? d.setup(s) : {};
        s.inbox.push(inst(d, s, ctx));
      }
    });
    if (s.pendingReview) { s.inbox.push(s.pendingReview); s.pendingReview = null; }
    if (s.pendingFunding) { s.inbox.push(s.pendingFunding); s.pendingFunding = null; }
    if (s.pendingTerm) { s.inbox.push(s.pendingTerm); s.pendingTerm = null; }
  }
  function drawRandom(s) {
    var fq = E().turnInfo(s.turn).fq;
    var drawn = 0;
    var order = DECK.slice();
    // shuffle with the seeded generator so draw order is fair
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(E().rand(s) * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
    order.forEach(function (d) {
      if (drawn >= 2) return;
      if (d.once && s.flags['seen_' + d.id]) return;
      if (s.flags['last_' + d.id] !== undefined && s.turn - s.flags['last_' + d.id] < 2) return;
      var w = d.weight(s, fq);
      if (E().rand(s) < w) {
        var ctx = d.setup ? d.setup(s) : {};
        s.inbox.push(inst(d, s, ctx));
        s.flags['seen_' + d.id] = true; s.flags['last_' + d.id] = s.turn; drawn++;
      }
    });
  }
  function find(id) { if (SCHED[id]) return SCHED[id]; for (var i = 0; i < DECK.length; i++) if (DECK[i].id === id) return DECK[i]; return SYS[id]; }

  function applyChoice(s, e, R) {
    var d = find(e.id);
    if (!d) return;
    var eff = d.effects[e.choice] || d.effects[0];
    if (typeof eff === 'function') eff = eff(s, e.ctx || {}, R);
    apply(s, eff, R);
    s.log.push(s.info.label + ': ' + e.title + ' — ' + (e.choices[e.choice] ? e.choices[e.choice].label : ''));
  }

  // ---------- system cards: board review and new fiscal year funding ----------
  var SYS = {
    boardReview: { effects: [function (s, ctx) { return { bc: ctx.bc }; }] },
    funding: { effects: [function (s, ctx) { return { grants: { nec: ctx.nec, nn: ctx.nn, basis: ctx.basis }, iijaAdd: 0 }; }] },
    termReview: { effects: [{}] }
  };

  function newFiscalYearFunding(s) {
    // called after Q4 resolves: board review of the year just ended, and next year's appropriations
    var last = s.lastFY, plan = s.prevPlan || s.plan;
    var fyLabel = 'FY' + String(last.fy).slice(2);
    var d = 0;
    d += E().clamp((last.otp - plan.otp) * 1.0, -5, 5);
    var BF = RW.data.params.boardFinance, fin = E().clamp((last.result - plan.result) / (BF.perPointYear * (s.finScale || 1)), -BF.max, BF.max);
    d += fin < 0 && last.result >= BF.profit ? fin * BF.profitCut : fin;
    d += E().clamp((last.riders / plan.riders - 1) * 100, -4, 4);
    d = Math.round(d);
    s.pendingReview = { id: 'boardReview', kind: 'info', title: 'Board review: ' + fyLabel + ' results', ctx: { bc: d },
      body: fyLabel + ' closed with ' + (last.riders / 1e6).toFixed(1) + 'M riders (plan ' + (plan.riders / 1e6).toFixed(1) + 'M), an adjusted result of $' + Math.round(last.result) + 'M (plan $' + Math.round(plan.result) + 'M) and ' + last.otp.toFixed(1) + '% OTP (plan ' + plan.otp + '%). New plan, from the average of the last ' + (s.plan.years === 2 ? 'two' : 'three') + ' fiscal years: ' + (s.plan.riders / 1e6).toFixed(1) + 'M riders, $' + Math.round(s.plan.result) + 'M, ' + s.plan.otp + '% OTP.',
      choices: [{ label: 'Noted', detail: 'Board confidence ' + (d >= 0 ? '+' : '') + d + '.' }] };
    // appropriations for the new year
    var m = s.meters, g = s.grants;
    var stance = s.flags.requestStance || 0;
    var drift = 0.0 + (stance === -1 ? (s.flags.presTrend !== undefined ? s.flags.presTrend : -0.03) : stance === 1 ? 0.03 + Math.max(0, s.flags.presTrend || 0) : 0) + 0.002 * (m.approps - 50) + (s.flags.authBump ? 0.03 : 0) + (s.flags.adminFriendly === false ? -0.04 : 0) + (s.flags.adminFriendly ? 0.02 : 0) + (s.flags.grantRisk ? -0.03 : 0);
    drift += (E().rand(s) - 0.5) * 0.04;
    var nec = Math.round(g.nec * (1 + drift)), nn = Math.round(g.nn * (1 + drift));
    var fy = last.fy + 1;
    var adv = s.flags.advanceCapital && fy >= 2029 && fy <= 2031;
    if (adv) s.money.iija += 1200;
    s.pendingFunding = { id: 'funding', kind: 'info', title: 'FY' + String(fy).slice(2) + ' appropriations', ctx: { nec: nec, nn: nn, basis: 'FY' + String(fy).slice(2) + ' appropriation' },
      body: 'Congress funds FY' + String(fy).slice(2) + ' at $' + nec + 'M for the NEC and $' + nn + 'M for the National Network (' + (drift >= 0 ? '+' : '') + (drift * 100).toFixed(1) + '%).' + (adv ? ' The multiyear capital title adds $1,200M of capital-only money this year.' : ''),
      choices: [{ label: 'Noted', detail: 'Applies from this quarter.' }] };
    s.flags.grantRisk = false;
  }

  // ---------- initiatives ----------
  RW.initiatives = {
    stb: { name: 'File an STB complaint', pc: 15, needs: 'host', group: 'Hosts and partners',
      describe: 'Ask the Surface Transportation Board to enforce dispatching preference against one host. Takes 5 to 9 quarters; about 60% chance of a ruling that cuts that host\'s delay 30%. The host\'s relationship drops 25 now.',
      apply: function (s, it, R) {
        var h = it.host, q = RW.data.params.stbQuarters;
        if (s.hosts[h].stb && !s.hosts[h].stb.done) return;
        var n = q[0] + Math.floor(E().rand(s) * (q[1] - q[0] + 1));
        s.hosts[h].stb = { filedTurn: s.turn, resolveTurn: s.turn + n, winChance: RW.data.params.stbWinChance + 0.003 * (s.meters.usdot - 50), done: false };
        s.meters[h] = E().clamp(s.meters[h] - 25, 0, 100);
        R.notes.push('Filed an STB complaint against ' + h + '. A ruling is expected in about ' + n + ' quarters.');
      } },
    // Amtrak itself restores both trains in March 2027 (restoreEnsure in sim.js), so this is no longer offered;
    // it stays so an older save with it queued still runs
    restore: { name: 'Restore the Capitol Limited and Silver Star', pc: 5, group: 'Network', hidden: true,
      describe: 'Split the Floridian back into its two predecessors. Takes 2 quarters. Needs Superliner coaches, sleepers and diners, Amfleet II coaches, Viewliner sleepers and diners, and diesel locomotives; riders and advocates +8, authorizers +4.',
      apply: function (s, it, R) {
        if (s.restoreAt !== null || s.routes.some(function (r) { return r.restorable && r.active; })) return;
        s.restoreAt = s.turn + 2;
        s.meters.riders = E().clamp(s.meters.riders + 8, 0, 100); s.meters.authorizers = E().clamp(s.meters.authorizers + 4, 0, 100);
        R.notes.push('Announced the return of the Capitol Limited and Silver Star in two quarters.');
      } },
    // it = { type: 'chiFla', to }: which of the Floridian, Capitol Limited and Silver Star run (RW.data.chicagoFlorida)
    chiFla: { name: 'Change the Chicago to Florida trains', pc: RW.data.chicagoFlorida.pc, group: 'Network',
      describe: 'Bring back the Floridian in place of the Capitol Limited and the Silver Star, or, once you have negotiated a second slot for each of them, alongside them; or go back to the two trains alone. Takes two quarters.',
      apply: function (s, it, R) {
        var X = RW.data.chicagoFlorida, M = X.modes[it.to]; if (!M || E().chiFlaBlocked(s, it.to)) return;
        s.chiFla = { to: it.to, at: s.turn + X.lagQ };
        Object.keys(M.meters).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] + M.meters[k], 0, 100); });
        R.notes.push('Announced a change for ' + E().turnInfo(s.chiFla.at).label + ': ' + M.name + '.');
      } },
    trackWindows: { name: 'Negotiate NEC track windows with commuter railroads', pc: 6, group: 'Hosts and partners',
      describe: 'Trade evening service concessions for longer weekend outage windows. For 4 quarters, outage work is 30% more productive and partners lose less goodwill.',
      apply: function (s, it, R) {
        s.flags.trackWindowsUntil = s.turn + 4;
        s.meters.necPartners = E().clamp(s.meters.necPartners + 3, 0, 100);
        R.notes.push('Agreed new track windows with the NEC commuter railroads.');
      } }
  };

  // capacity deals: it = { type: 'capacity', route, add }
  RW.initiatives.capacity = { name: 'Negotiate track capacity for more trains', pc: RW.data.capacity.pc, group: 'Track capacity',
    describe: 'Ask the track owners on one route to allow more round trips than today\'s ceiling. Freight railroads want sidings and signals paid for up front and may refuse; Amtrak\'s own NEC is the easiest. The payment is due only if the deal is signed; states pay half on their routes when relations are 45 or better.',
    apply: function (s, it, R) {
      // it.route is a route id or a slot group id; a grouped route is negotiated as its group
      var key = RW.data.slotGroups[it.route] ? it.route : (E().slotGroupOf(it.route) || it.route);
      var r = E().capDealRoute(s, key);
      if (!r || s.negotiations.some(function (n) { return n.route === key; })) return;
      if (E().necSeg(key)) {
        // the tracks, tunnels and stations set a hard limit that no deal can pass
        var room = E().necRoom(s, key);
        if (room < 1) { R.notes.push('The ' + E().capName(s, key) + ' is at its physical limit of ' + E().fmtRt(E().necLimit(s, key)) + ' round trips a day. Only a capacity project can raise it.'); return; }
        it.add = Math.min(+it.add, Math.floor(room));
      }
      var d = E().capacityDeal(s, r, +it.add, +it.offer || 0);
      s.negotiations.push({ route: key, add: +it.add, resolveTurn: s.turn + d.lag, chance: d.chance, amtrakCost: d.amtrakCost, stateShare: d.stateShare, who: d.who, pc: it.paid });
      s.eventOpCost = (s.eventOpCost || 0) + RW.data.capacity.studyCost;
      R.notes.push('Opened capacity talks for the ' + E().capName(s, key) + ' with ' + d.who.join(' and ') + '. An answer is due in ' + d.lag + ' quarter' + (d.lag > 1 ? 's' : '') + '.');
    } };
  // NEC capacity projects: it = { type: 'necProject', project }
  RW.initiatives.necProject = { name: 'Build a corridor capacity project', pc: 4, group: 'Track capacity',
    describe: 'Each segment of the NEC and the other shared corridors has a physical limit that no capacity deal can pass: the tunnels, bridges, tracks and stations can only take so many trains. These projects raise a segment\'s limit and its ceiling. Amtrak\'s share is paid from capital over the build.',
    apply: function (s, it, R) {
      var p = E().necProjectDef(it.project);
      if (!p || E().necProjectBlocked(s, p.id)) return;
      s.necProjects = s.necProjects || {};
      var total = p.cost * s.costIndex;
      s.necProjects[p.id] = { start: s.turn, end: s.turn + 1 + p.buildQ, total: total, paidQ: 0, done: false };
      bump(s, { usdot: 2 });
      R.notes.push('Started the ' + p.name + ': $' + Math.round(total) + 'M over ' + p.buildQ + ' quarters.' + (p.add ? ' When it is done, ' + E().necSeg(p.seg).name + ' can take ' + p.add + ' more round trips a day.' : ''));
    } };
  // stopgap equipment: it = { type: 'stopgap', pool, kind, cars }
  RW.initiatives.stopgap = { name: 'Add stopgap corridor cars', pc: RW.data.stopgap.pc, group: 'Equipment',
    describe: 'Add seats to a corridor pool fast: lease commuter coaches, reactivate stored cars or buy used ones. They carry riders at lower fares, break down more and annoy riders.',
    apply: function (s, it, R) {
      var k = RW.data.stopgap.kinds[it.kind], n = E().clamp(Math.round(+it.cars), 1, k.maxCars);
      if (it.kind === 'reactivate') { n = Math.min(n, s.storedStock); if (n <= 0) { R.notes.push('No stored cars are left to reactivate.'); return; } s.storedStock -= n; }
      if (it.kind === 'lease') {
        var meter = s.pools[it.pool].stateOwned ? s.meters.states : s.meters.necPartners;
        if (meter < RW.data.stopgap.kinds.lease.partnerMin) { R.notes.push('No commuter agency would lease cars: relations are too poor.'); return; }
      }
      E().chargeCapital(s, k.upfrontPerCar * n);
      s.stopgapOrders = (s.stopgapOrders || []).concat([{ pool: it.pool, kind: it.kind, cars: n, arriveTurn: s.turn + k.lagQ }]);
      R.notes.push('Ordered ' + n + ' stopgap cars (' + k.name.toLowerCase() + ') for the ' + s.pools[it.pool].name + ' pool, arriving in ' + k.lagQ + ' quarter' + (k.lagQ > 1 ? 's' : '') + '.');
    } };
  // marketing and partnership programs, one initiative each
  RW.data.programs.forEach(function (d) {
    RW.initiatives['prog_' + d.id] = { name: d.name, pc: d.pc, group: d.group, program: d.id, describe: d.describe, cost: d.cost, costKind: d.kind,
      apply: function (s, it, R) {
        if (E().programBlocked(s, d.id)) return;
        if (d.kind === 'op') s.programOpCost = (s.programOpCost || 0) + d.cost; else E().chargeCapital(s, d.cost);
        if (d.chance !== undefined && E().rand(s) >= d.chance) {
          s.programTried[d.id] = s.turn;
          R.notes.push(d.name + ': the partner declined.' + E().refused(s, d.pc));
          return;
        }
        var Rr = RW.data.programRules, mult = 1;
        if (d.repeatable && s.programs.some(function (pg) { return pg.id === d.id && s.turn - pg.start < Rr.repeatWindowQ; })) mult = Rr.repeatFactor;
        s.programs.push({ id: d.id, start: s.turn, mult: mult });
        if (d.meters) Object.keys(d.meters).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] + d.meters[k], 0, 100); });
        R.notes.push(d.name + ': under way' + (mult < 1 ? ' (a repeat within a year, so half the effect)' : '') + '.');
      } };
  });

  // long-distance cuts: it = { type: 'ldCut', route, option }
  RW.initiatives.ldCut = { name: 'Cut or suspend a long-distance route', pc: RW.data.ldCut.pc, group: 'Network',
    describe: 'Give notice to cut a long-distance train to three days a week or suspend it. Takes effect after two quarters of notice. Saves most of its cost, frees cars and crews, and angers Congress, riders and labor.',
    apply: function (s, it, R) {
      var C = RW.data.ldCut, o = C.options[it.option], r = s.routes.filter(function (x) { return x.id === it.route; })[0];
      if (!r || !o || s.ldCuts[r.id] || r.suspended || o.rt >= r.rt) return;
      s.ldCuts[r.id] = { target: o.rt, effTurn: s.turn + C.noticeQ, option: it.option };
      Object.keys(o.meters).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] + o.meters[k], 0, 100); });
      s.flags['cut_' + r.id] = it.option;
      R.notes.push('Gave notice: the ' + r.name + ' will ' + (o.rt === 0 ? 'be suspended' : 'drop to three days a week') + ' from ' + E().turnInfo(s.turn + C.noticeQ).label + '.');
    } };
  RW.initiatives.ldRestore = { name: 'Restore a suspended long-distance route', pc: RW.data.ldCut.restorePc, group: 'Network',
    describe: 'Bring a suspended train back to its original schedule after two quarters of crew requalification. Wins back half the goodwill lost.',
    apply: function (s, it, R) {
      var C = RW.data.ldCut, r = s.routes.filter(function (x) { return x.id === it.route; })[0];
      if (!r || !r.suspended || s.ldRestore[r.id]) return;
      s.ldRestore[r.id] = s.turn + C.restoreQ;
      var o = C.options.suspend;
      Object.keys(o.meters).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] - o.meters[k] / 2, 0, 100); });
      R.notes.push('The ' + r.name + ' will return in ' + E().turnInfo(s.turn + C.restoreQ).label + '.');
    } };
  // equipment orders: it = { type: 'order', kind }
  RW.initiatives.order = { name: 'Order new equipment', pc: RW.data.orderRules.pc, group: 'Equipment',
    describe: 'Exercise options or place a new order, in as many tranches as you choose. A 10% deposit is due now from capital money; the rest is paid as units arrive. Bigger orders deliver faster, up to twice the rate, and earn more goodwill, up to a limit. When an order is within a year of its last delivery you can place a follow-on.',
    apply: function (s, it, R) {
      var O = RW.data.orders[it.kind];
      if (!O || O.own) return;
      placeOrder(s, it.kind, it.tranches, R, 1, RW.data.orderRules.meters, '', it.finance, it.mix);
    } };
  // cars for the state-owned pool: it = { type: 'stateCarsCo' | 'stateCarsFull', tranches }
  var SC = RW.data.orderRules.stateCars;
  RW.initiatives.stateCarsCo = { name: 'Order state corridor cars, co-funded with the states', pc: SC.cofundPc, group: 'Equipment',
    describe: 'Add Siemens Venture cars to the fleets the states own, with the states paying half. Costs political capital, and the states must be on good enough terms to put up their share.',
    apply: function (s, it, R) {
      if (s.meters.states < SC.cofundMinStates) { R.notes.push('The states declined to co-fund new cars: relations are too poor.' + E().refused(s, SC.cofundPc)); return; }
      placeOrder(s, 'stateCars', it.tranches, R, 1 - SC.cofundShare, SC.cofundMeters, 'co-funded with the states', it.finance, it.mix);
    } };
  RW.initiatives.stateCarsFull = { name: 'Buy state corridor cars outright', pc: 0, group: 'Equipment',
    describe: 'Amtrak pays the full price for Siemens Venture cars for the state-owned fleets. No political capital, and the states welcome it, but it costs twice as much as a co-funded order.',
    apply: function (s, it, R) { placeOrder(s, 'stateCars', it.tranches, R, 1, SC.fullMeters, 'paid in full by Amtrak', it.finance, it.mix); } };
  // financing: it = { type: 'bond' | 'rrif', amount }
  var FI = RW.data.finance;
  RW.initiatives.bond = { name: 'Issue bonds', pc: FI.bond.pc, group: 'Financing',
    describe: 'Borrow from investors: the cash goes into working capital now and can pay for anything. Repaid in equal installments over ten years, with interest on what is still owed. Payments come out of working capital, not the operating result. Appropriators dislike it, and each billion already owed adds half a point to the rate.',
    apply: function (s, it, R) {
      var amt = +it.amount;
      if (FI.bond.sizes.indexOf(amt) < 0 || amt > E().debtRoom(s)) return;
      var rate = E().bondRate(s);
      E().addDebt(s, 'bond', amt, rate, FI.bond.termQ);
      s.money.reserve += amt;
      Object.keys(FI.bond.meters).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] + FI.bond.meters[k], 0, 100); });
      R.notes.push('Issued $' + amt + 'M in bonds at ' + (rate * 100).toFixed(2) + '%, repaid over ' + FI.bond.termQ / 4 + ' years.');
    } };
  var WC = RW.data.workingCapital;
  RW.initiatives.reprogram = { name: 'Ask to use grant money as working capital', pc: WC.reprogram.pc, group: 'Financing',
    describe: 'Ask appropriators to let part of the coming grants count as working capital. If they agree, the money arrives at the end of the quarter and half of each later National Network grant payment is held back until it is covered, so less goes to capital. Odds depend on your standing with appropriators.',
    apply: function (s, it, R) {
      var amt = +it.amount;
      if (WC.reprogram.sizes.indexOf(amt) < 0 || s.reprogramPending || s.flags.reprogramRetry > s.turn) return;
      s.reprogramPending = { amount: amt, resolveTurn: s.turn + WC.reprogram.lagQ, chance: E().reprogramChance(s) };
      R.notes.push('Asked appropriators to let $' + amt + 'M of coming grants count as working capital. An answer is due ' + E().turnInfo(s.reprogramPending.resolveTurn).label + '.');
    } };
  // one-time actions aimed at a single group
  RW.data.meterActions.forEach(function (d) {
    RW.initiatives['act_' + d.id] = { name: d.name, pc: d.pc, group: d.group, describe: d.describe, cost: d.cost, costKind: 'op', meterAction: d.id,
      apply: function (s, it, R) {
        if (E().meterActBlocked(s, d.id)) return;
        s.programOpCost = (s.programOpCost || 0) + d.cost;
        Object.keys(d.now).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] + d.now[k], 0, 100); });
        s.meterActs = (s.meterActs || []).concat([{ id: d.id, start: s.turn, until: s.turn + d.quarters }]);
        R.notes.push(d.name + ': under way.');
      } };
  });
  // it = { type: 'startMega', id }: start a proposed megaproject; it then draws on the bridges and tunnels share of capital
  RW.initiatives.startMega = { name: 'Start a proposed megaproject', pc: 0, group: 'Megaprojects',
    describe: 'Commit to a proposed NEC megaproject. From next quarter it draws on the bridges and tunnels share of capital like the others.',
    apply: function (s, it, R) {
      if (E().megaStartBlocked(s, it.id)) return;
      var m = s.megaprojects.filter(function (x) { return x.id === it.id; })[0];
      m.started = true; m.startTurn = s.turn;
      if (s.levers && s.levers.megaPace) s.levers.megaPace[m.id] = s.levers.megaPace[m.id] || 'fund';
      R.notes.push('Started the ' + m.name + ': Amtrak\'s share is about $' + Math.round(m.budget) + 'M, about $' + Math.round(m.quarterNeed) + 'M a quarter at full pace.');
    } };
  // it = { type: 'sleeperRefresh', family }: refresh one family's sleeping cars
  RW.initiatives.sleeperRefresh = { name: 'Refresh the sleeping cars', pc: RW.data.sleeperRefresh.pc, group: 'Equipment',
    describe: 'Rebuild the rooms in one family of sleeping cars: new mattresses, finishes, lighting, outlets and showers. Paid from capital over a year; afterwards sleeper riders on every route using those cars pay more and a few more of them ride.',
    apply: function (s, it, R) {
      var X = RW.data.sleeperRefresh, F = X.families[it.family]; if (!F || (s.slRefresh || {})[it.family]) return;
      var total = E().refreshCost(s, it.family);
      s.slRefresh = s.slRefresh || {}; s.slRefresh[it.family] = { start: s.turn, end: s.turn + 1 + X.buildQ, total: total, paidQ: 0, done: false };
      R.notes.push('Started refreshing the ' + F.name + ': $' + Math.round(total) + 'M over ' + X.buildQ + ' quarters.');
    } };
  // it = { type: 'scrapSale' }: sell retired cars and locomotives for scrap
  RW.initiatives.scrapSale = { name: 'Sell retired equipment for scrap', pc: RW.data.scrapSale.pc, group: 'Equipment',
    describe: 'Sell the cars and locomotives that have been retired and are sitting in storage to scrap dealers. It is not much money, but it is money, and it clears the storage tracks. The proceeds go to the National Network account.',
    blocked: function (s) { var p = E().scrapPile(s), X = RW.data.scrapSale; return p.cars + p.locos < X.min ? 'Fewer than ' + X.min + ' retired cars and locomotives are waiting to be sold.' : ''; },
    apply: function (s, it, R) {
      var p = E().scrapPile(s), X = RW.data.scrapSale; if (p.cars + p.locos < X.min) return;
      var v = E().scrapValue(s); s.money.nn += v;
      R.notes.push('Sold ' + p.cars + ' retired car' + (p.cars === 1 ? '' : 's') + (p.locos ? ' and ' + p.locos + ' locomotive' + (p.locos === 1 ? '' : 's') : '') + ' for scrap: $' + v.toFixed(1) + 'M to the National Network account.');
      p.cars = 0; p.locos = 0;
    } };
  // it = { type: 'ldState', route }: ask the states along a three-days-a-week route to help pay for daily service
  RW.initiatives.ldState = { name: 'Ask states to help pay for daily long-distance service', pc: RW.data.ldState.pc, group: 'Network',
    describe: 'Ask the states along a long-distance train that runs three days a week to pay part of the cost of running it every day. If they agree, the host railroad\'s limit rises to one train a day, the train is set to run daily, and the states pay their share of the loss on the added trips. Better state relations raise the odds.',
    apply: function (s, it, R) {
      var X = RW.data.ldState, r = s.routes.filter(function (q) { return q.id === it.route; })[0];
      if (!r || E().ldStateCands(s).indexOf(r) < 0) return;
      s.eventOpCost = (s.eventOpCost || 0) + X.studyCost;
      s.ldStatePending = (s.ldStatePending || []).concat([{ route: r.id, resolveTurn: s.turn + X.lagQ, chance: E().ldStateChance(s), pc: it.paid }]);
      R.notes.push('Asked the states along the ' + r.name + ' to help pay for daily service. An answer is due ' + E().turnInfo(s.turn + X.lagQ).label + '.');
    } };
  // it = { type: 'necTransfer', amount }: move NEC surplus to the National Network account
  RW.initiatives.necTransfer = { name: 'Move NEC surplus to the National Network', pc: RW.data.params.necTransfer.pc, group: 'Financing',
    describe: 'NEC money normally stays on the NEC. The law lets Amtrak move money between its NEC and National Network accounts, but only after telling Congress, and NEC commuter railroads and states object when NEC money leaves the corridor. Moved money pays state and long-distance losses first, then National Network capital such as new routes, corridor upgrades and equipment, instead of working capital.',
    apply: function (s, it, R) {
      var T = RW.data.params.necTransfer, amt = Math.min(Math.max(0, +it.amount || 0), Math.max(0, s.money.nec));
      if (amt <= 0) { R.notes.push('There was no NEC money left to move to the National Network.'); return; }
      s.money.nec -= amt; s.money.nn += amt;
      bump(s, { necPartners: T.necPartners, approps: T.approps });
      R.notes.push('Told Congress and moved $' + Math.round(amt) + 'M of NEC money to the National Network account. NEC commuter railroads and states are unhappy.');
    } };
  RW.initiatives.realEstate = { name: 'Sell or lease property', pc: WC.realEstate.pc, group: 'Financing',
    describe: 'Turn real estate and commercial rights into money: sell for cash in working capital now, or sign a long lease that pays every quarter as ancillary revenue (starting after two quarters). Each property can be used once.',
    apply: function (s, it, R) {
      var d = WC.properties.filter(function (q) { return q.id === it.property; })[0];
      s.property = s.property || {};
      if (!d || s.property[d.id]) return;
      if (it.deal === 'sell') {
        var v = d.sell * s.costIndex;
        s.property[d.id] = { deal: 'sell', turn: s.turn };
        s.money.reserve += v;
        Object.keys(WC.realEstate.sellMeters).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] + WC.realEstate.sellMeters[k], 0, 100); });
        R.notes.push('Sold: ' + d.name + ', for $' + Math.round(v) + 'M into working capital.');
      } else {
        s.property[d.id] = { deal: 'lease', turn: s.turn, from: s.turn + WC.realEstate.leaseLagQ };
        R.notes.push('Leased: ' + d.name + '. About $' + Math.round(d.leaseQ * s.costIndex) + 'M a quarter from ' + E().turnInfo(s.turn + WC.realEstate.leaseLagQ).label + '.');
      }
    } };
  RW.initiatives.rrif = { name: 'Apply for an FRA RRIF loan', pc: FI.rrif.pc, group: 'Financing',
    describe: 'A federal Railroad Rehabilitation and Improvement Financing loan: a lower rate and 25 years to repay, but FRA must approve it (better odds with good USDOT relations), it takes two quarters, and the money can only be spent on capital work.',
    apply: function (s, it, R) {
      var amt = +it.amount;
      if (FI.rrif.sizes.indexOf(amt) < 0 || amt > E().debtRoom(s) || (s.rrifApps || []).length || s.flags.rrifRetry > s.turn) return;
      s.rrifApps = (s.rrifApps || []).concat([{ amount: amt, resolveTurn: s.turn + FI.rrif.lagQ, chance: E().rrifChance(s) }]);
      R.notes.push('Applied to FRA for a $' + amt + 'M RRIF loan. A decision is due ' + E().turnInfo(s.turn + FI.rrif.lagQ).label + '.');
    } };
  function placeOrder(s, kind, tranches, R, share, meters, how, finance, mix) {
      var lease = finance === 'lease';
      var O = RW.data.orders[kind], rules = RW.data.orderRules, it = { kind: kind };
      if (!O || E().orderBlocked(s, kind)) return;
      var after = E().orderLeftQ(s, kind); // a follow-on order starts delivering when the current one ends
      var n = E().clamp(Math.round(+tranches || 1), 1, O.maxTranches || 1), k = E().orderRate(n);
      var seq = s.orders.filter(function (o) { return o.kind === it.kind; }).length;
      var lines = E().orderLines(kind, mix), mixUsed = O.mix ? E().orderMix(kind, mix) : null;
      var total = 0, parts = [];
      lines.forEach(function (ln) {
        var pt = E().clone(ln.part);
        if (seq) { pt.id += '-' + (seq + 1); pt.name += ' (order ' + (seq + 1) + ')'; }
        pt.units = 0; pt.target = ln.units * n; pt.perQuarter = ln.perQ * k; pt.startTurn = s.turn + Math.max(O.firstQ, after); pt.age = 0; pt.avail0 = pt.avail;
        pt.costPer = lease ? 0 : O.costPer * share; pt.orderKind = it.kind;
        if (lease) { pt.leaseQ = O.costPer * share * FI.lease.rateQ; pt.leased = true; } if (O.retires) pt.retires = O.retires;
        s.pools[ln.pool].parts.push(pt);
        parts.push({ pool: ln.pool, id: pt.id });
        total += ln.units * n * O.costPer * share;
      });
      E().chargeCapital(s, total * (lease ? FI.lease.upfront : rules.depositShare), kind === 'acelaOption');
      s.orders.push({ kind: it.kind, turn: s.turn, first: s.turn + Math.max(O.firstQ, after), total: total, tranches: n, parts: parts, share: share, lease: lease, mix: mixUsed || undefined });
      if (lease) how = (how ? how + ', ' : '') + 'on an operating lease';
      bump(s, E().orderGoodwill(meters, 0, n));
      R.notes.push('Ordered: ' + E().orderLabel(it.kind, n, mixUsed) + (how ? ', ' + how : '') + (lease ? ' ($' + Math.round(total) + 'M of equipment, $' + Math.round(total * FI.lease.upfront) + 'M up front, then lease payments as units arrive)' : ' ($' + Math.round(total) + 'M to Amtrak)') + '. First deliveries in ' + E().turnInfo(s.turn + Math.max(O.firstQ, after)).label + (after > O.firstQ ? ', after the current order' : '') + '.');
  }
  // ---------- special initiatives ----------
  var SPX = RW.data.specials;
  function bump(s, meters) { Object.keys(meters || {}).forEach(function (k) { if (k === 'board') s.bcEventDelta = (s.bcEventDelta || 0) + meters[k]; else s.meters[k] = E().clamp(s.meters[k] + meters[k], 0, 100); }); }
  // it = { type: 'excursion', train }
  RW.initiatives.excursion = { name: 'Start a seasonal excursion train', pc: SPX.excursion.pc, group: 'Network',
    describe: 'Set up a seasonal train that runs every year in its season from next quarter: ski trains, fall foliage specials, summer weekend trains. It earns money and goodwill, but borrows cars from the regular fleet while it runs.',
    apply: function (s, it, R) {
      var d = E().excursionDef(it.train); s.excursions = s.excursions || {};
      if (!d || s.excursions[d.id]) return;
      E().chargeCapital(s, d.setup * s.costIndex);
      s.excursions[d.id] = { turn: s.turn, from: s.turn + SPX.excursion.lagQ };
      R.notes.push('Set up the ' + d.name + '. It runs each year from ' + d.season + ', using ' + d.cars + ' cars from the ' + s.pools[d.pool].name + '.');
    } };
  // it = { type: 'fareSale' }
  RW.initiatives.fareSale = { name: 'Run a network-wide fare sale', pc: SPX.fareSale.pc, group: 'Sales',
    describe: 'A big, loud sale for one quarter: lots more riders and goodwill, but each ticket earns less and the crowds slow trains down.',
    apply: function (s, it, R) {
      var X = SPX.fareSale;
      if (s.flags.fareSaleRetry > s.turn) return;
      s.shocks.push({ type: 'riders', value: X.riders, until: s.turn + 1 }, { type: 'yield', value: X.yield, until: s.turn + 1 }, { type: 'otp', value: X.otp, until: s.turn + 1 });
      bump(s, X.meters); s.flags.fareSaleRetry = s.turn + X.retryQ;
      R.notes.push('Ran a network-wide fare sale this quarter.');
    } };
  // it = { type: 'naming', station }
  RW.initiatives.naming = { name: 'Sell station naming rights', pc: SPX.naming.pc, group: 'Financing',
    describe: 'Sell a company the right to put its name on one of Amtrak\'s big stations for 20 years. The money goes straight into working capital; local politicians and riders dislike it.',
    apply: function (s, it, R) {
      var d = SPX.naming.stations.filter(function (x) { return x.id === it.station; })[0]; s.naming = s.naming || {};
      if (!d || s.naming[d.id]) return;
      var v = d.value * s.costIndex;
      s.money.reserve += v; s.naming[d.id] = s.turn;
      bump(s, SPX.naming.meters); bump(s, d.extraMeters);
      R.notes.push('Sold naming rights to ' + d.name + ' for $' + Math.round(v) + 'M.' + (d.note ? ' ' + d.note : ''));
    } };
  // it = { type: 'hsr', segment }
  // retired December 2026: folded into corridor upgrades (110 mph on a route or a corridor segment). Kept so that
  // pilots queued or built in older games finish and keep working; no longer offered.
  RW.initiatives.hsr = { name: 'Pilot faster trains on a state corridor', pc: SPX.hsr.pc, group: 'Retired',
    describe: 'Upgrade track and signals so trains can run at 90 or 110 mph on part of a state corridor. The state pays half and the track owner must agree (the answer comes at the end of the quarter); then construction takes a year and a half. Shorter trips bring more riders.',
    apply: function (s, it, R) {
      var X = SPX.hsr, d = E().hsrSeg(it.segment); s.hsr = s.hsr || {};
      if (!d || s.hsr[d.id] || (s.hsrPending || []).some(function (a) { return a.id === d.id; }) || s.flags['hsrRetry_' + d.id] > s.turn) return;
      E().chargeCapital(s, X.studyCost * s.costIndex);
      s.hsrPending = (s.hsrPending || []).concat([{ id: d.id, resolveTurn: s.turn + 1, chance: E().hsrChance(s, d), pc: it.paid }]);
      R.notes.push('Asked the track owner to allow faster trains: ' + d.name + '.');
    } };
  // corridor upgrades: it = { type: 'upgSidings' | 'upgDouble' | 'upgSpeed' | 'upgElectrify', route }
  ['sidings', 'double', 'speed', 'electrify'].forEach(function (k) {
    var K = RW.data.upgrades.kinds[k], t = 'upg' + k.charAt(0).toUpperCase() + k.slice(1);
    RW.initiatives[t] = { name: K.name, pc: K.pc, group: 'Corridor upgrades', upgKind: k, describe: K.describe,
      apply: function (s, it, R) { E().upgApply(s, { route: it.route, kind: k, paid: it.paid }, R); } };
  });
  // cab unit conversions: it = { type: 'cabP42' | 'cabHhp' }
  [['cabP42', 'p42'], ['cabHhp', 'hhp']].forEach(function (x) {
    var C = RW.data.cabCars.conv[x[1]];
    RW.initiatives[x[0]] = { name: C.name, pc: C.pc, group: 'Equipment', describe: C.describe,
      blocked: function (s) { return E().cabConvBlocked(s, x[1]); },
      apply: function (s, it, R) { E().cabConvApply(s, x[1], R); } };
  });
  // it = { type: 'nightSleeper' }
  RW.initiatives.nightSleeper = { name: 'Add sleepers to the overnight Boston to Washington train', pc: SPX.nightSleeper.pc, group: 'Network',
    describe: 'Put Viewliner sleepers back on the overnight Northeast Regional, as on the Night Owl and Twilight Shoreliner until 2003. Business travelers skip a hotel night; the cars come out of the long-distance sleeper pool, and night trains get in the way of overnight track work.',
    apply: function (s, it, R) {
      var X = SPX.nightSleeper;
      if (s.nightSleeper) return;
      E().chargeCapital(s, X.setup * s.costIndex, true);
      s.nightSleeper = { turn: s.turn, from: s.turn + X.lagQ };
      bump(s, X.meters);
      R.notes.push('Sleepers return to the overnight Boston to Washington train in ' + E().turnInfo(s.turn + X.lagQ).label + '.');
    } };
  // it = { type: 'rideAlong', route }
  RW.initiatives.rideAlong = { name: 'Invite members of Congress for a ride', pc: SPX.rideAlong.pc, group: 'Hosts and partners',
    describe: 'Take key authorizers and appropriators on a trip this quarter. If the train is on time they come away fans; if it is late, they remember that instead. The odds follow the route\'s on-time record.',
    apply: function (s, it, R) {
      var r = s.routes.filter(function (q) { return q.id === it.route; })[0];
      if (!r || !r.active || s.rideAlong || s.flags.rideAlongRetry > s.turn) return;
      s.rideAlong = { route: r.id, turn: s.turn }; s.flags.rideAlongRetry = s.turn + SPX.rideAlong.retryQ;
      R.notes.push('Members of Congress are riding the ' + r.name + ' this quarter.');
    } };
  // lengthen NextGen Acela sets: it = { type: 'acelaLengthen', sets }
  RW.initiatives.acelaLengthen = { name: 'Lengthen NextGen Acela sets to 12 cars', pc: RW.data.acelaLengthen.pc, group: 'Equipment',
    describe: 'Add three business-class cars to NextGen Acela trainsets, about 38% more seats each (386 to 533). Sets go through the shop two at a time and are out of service that quarter. Paid as each set is converted.',
    apply: function (s, it, R) {
      var A = RW.data.acelaLengthen, n = Math.round(+it.sets || 0);
      if (s.acelaConv && s.acelaConv.done < s.acelaConv.target) return;
      if (n <= 0) return;
      var prev = s.acelaConv ? s.acelaConv.done : 0;
      E().chargeCapital(s, n * A.costPer * A.depositShare * s.costIndex, true);
      s.acelaConv = { target: prev + n, done: prev, perQ: A.perQ, start: s.turn + A.firstQ };
      R.notes.push('Ordered cars to lengthen ' + n + ' NextGen Acela sets to 12 cars. Conversions start ' + E().turnInfo(s.turn + A.firstQ).label + '.');
    } };
  // add tranches to an order still being delivered: it = { type: 'orderExtend', kind, tranches, mix (long-distance orders) }
  RW.initiatives.orderExtend = { name: 'Extend an open order', pc: RW.data.orderRules.pc, group: 'Equipment',
    describe: 'Add tranches to an order that is still being delivered. Deliveries carry on at the same price with no new lead time, and speed up to the pace of an order that size. The added tranches earn the same goodwill as if they had been in the first order. For long-distance cars, choose the mix of the added tranches.',
    apply: function (s, it, R) {
      var O = RW.data.orders[it.kind], rules = RW.data.orderRules, o = E().orderOpenOf(s, it.kind);
      if (!O || !o) return;
      var n = E().clamp(Math.round(+it.tranches || 1), 1, O.maxTranches || 1);
      // long-distance orders: the added tranches take their own car mix (by default, the order's last one)
      var mix = O.mix ? E().orderMix(it.kind, it.mix || o.mix || {}) : null;
      var lines = E().orderLines(it.kind, mix), add = 0;
      function base(id) { return id.replace(/-\d+$/, ''); }
      function poolPart(p) { return s.pools[p.pool].parts.filter(function (q) { return q.id === p.id; })[0]; }
      var held = o.parts.map(function (p) { return { p: p, pt: poolPart(p) }; }).filter(function (x) { return x.pt; });
      if (!held.length) return;
      var tpl = held[0].pt, sfx = (held[0].p.id.match(/-\d+$/) || [''])[0];
      lines.forEach(function (ln) {
        var x = held.filter(function (h) { return base(h.p.id) === ln.part.id; })[0], pt = x && x.pt;
        if (!pt) {
          // a car type this order did not have yet: it joins the same order, at the same price and terms
          pt = E().clone(ln.part);
          if (sfx) { pt.id += sfx; pt.name += ' (order ' + sfx.slice(1) + ')'; }
          pt.units = 0; pt.target = 0; pt.perQuarter = 0; pt.age = 0; pt.avail0 = pt.avail; pt.orderKind = it.kind;
          pt.startTurn = Math.max(o.first, s.turn + 1); pt.costPer = tpl.costPer;
          if (tpl.leased) { pt.leased = true; pt.leaseQ = tpl.leaseQ; } if (tpl.retires) pt.retires = tpl.retires;
          s.pools[ln.pool].parts.push(pt);
          var np = { pool: ln.pool, id: pt.id }; o.parts.push(np); x = { p: np, pt: pt }; held.push(x);
        }
        pt.target += ln.units * n; add += ln.units * n * O.costPer * (o.share || 1);
      });
      E().chargeCapital(s, add * (o.lease ? RW.data.finance.lease.upfront : rules.depositShare), it.kind === 'acelaOption');
      bump(s, E().orderGoodwill(E().orderMeters(o), o.tranches || 1, n));
      o.tranches = (o.tranches || 1) + n; o.total += add; if (mix) o.mix = mix;
      // a bigger order runs at the pace a new order of that size would, shared so every car type finishes together
      E().orderRepace(s, o);
      if (o.parts.length < 2) held[0].pt.perQuarter *= E().orderRate(o.tranches) / E().orderRate(o.tranches - n);
      R.notes.push('Extended the order: ' + E().orderLabel(it.kind, n, mix) + ' more ($' + Math.round(add) + 'M). Deliveries carry on without a break.');
    } };
  // formal Superliner phase-out: it = { type: 'phaseOut' }
  RW.initiatives.phaseOut = { name: 'Announce a Superliner phase-out', pc: RW.data.phaseOut.pc, group: 'Equipment',
    describe: 'Once new long-distance cars are on order, announce that the Superliners are being retired. For five years their breakdowns no longer count as a fleet crisis: the public and Congress know replacements are coming. Riders and authorizers are not pleased to hear the old cars will soldier on.',
    apply: function (s, it, R) {
      var P = RW.data.phaseOut;
      if (s.phaseOut || !s.orders.some(function (o) { return P.needs.indexOf(o.kind) >= 0; })) return;
      s.phaseOut = { turn: s.turn, until: s.turn + 4 * P.years };
      bump(s, P.meters);
      R.notes.push('Announced the Superliner phase-out. Superliner availability will not count as a fleet crisis until ' + E().turnInfo(s.phaseOut.until).label + '.');
    } };
  // historic dome cars: it = { type: 'dome', route }
  RW.initiatives.dome = { name: 'Buy and restore historic dome cars', pc: RW.data.domes.pc, group: 'Equipment',
    describe: 'Buy surviving 1950s dome cars from private owners and museums, restore them and add them to a long-distance train. Ready in one quarter. Riders love the view; some in Congress will call it a luxury.',
    apply: function (s, it, R) {
      var X = RW.data.domes, r = s.routes.filter(function (q) { return q.id === it.route; })[0];
      s.domes = s.domes || {};
      if (!r || r.line !== 'LD' || !r.active || s.domes[r.id] || E().domesLeft(s) < X.perRoute) return;
      var cost = X.perRoute * X.costPer * s.costIndex;
      E().chargeCapital(s, cost);
      s.domes[r.id] = { turn: s.turn, from: s.turn + X.lagQ };
      Object.keys(X.meters).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] + X.meters[k], 0, 100); });
      R.notes.push('Bought ' + X.perRoute + ' historic dome cars for the ' + r.name + ' ($' + Math.round(cost) + 'M). They join the train in ' + E().turnInfo(s.turn + X.lagQ).label + '.');
    } };
  // production-line expansion: it = { type: 'lineExpand', line }
  RW.initiatives.lineExpand = { name: 'Pay to expand a production line', pc: 3, group: 'Equipment',
    describe: 'Pay a builder to add a second line or shift. Once it is running, every order on that line, including ones already placed, delivers half again as fast.',
    apply: function (s, it, R) {
      var L = RW.data.orderRules.lines[it.line];
      s.lineExpand = s.lineExpand || {};
      if (!L || s.lineExpand[it.line]) return;
      var cost = L.cost * s.costIndex;
      E().chargeCapital(s, cost);
      s.lineExpand[it.line] = { turn: s.turn, from: s.turn + L.lagQ };
      R.notes.push('Paid ' + '$' + Math.round(cost) + 'M to expand the ' + L.name + '. Faster deliveries from ' + E().turnInfo(s.turn + L.lagQ).label + '.');
    } };
  // fleet life extension: it = { type: 'lifeExt', pool }
  RW.initiatives.lifeExt = { name: 'Fleet life-extension program', pc: RW.data.lifeExt.pc, group: 'Equipment',
    describe: 'Send a pool through heavy overhauls: availability dips 8% for two quarters, then condition rises 12 points and wear halves for three years.',
    apply: function (s, it, R) {
      var X = RW.data.lifeExt, pl = s.pools[it.pool];
      if (!pl || X.exclude.indexOf(it.pool) >= 0 || (s.lifeExt[it.pool] && s.lifeExt[it.pool].until > s.turn)) return;
      var units = E().sum(pl.parts, function (pt) { return pt.units * (pt.unitsPerSet || 1); });
      E().chargeCapital(s, X.costPerUnit * units);
      s.lifeExt[it.pool] = { shopUntil: s.turn + X.shopQ, until: s.turn + X.shopQ + X.lastsQ };
      R.notes.push('Started a life-extension program for the ' + pl.name + ' ($' + Math.round(X.costPerUnit * units) + 'M).');
    } };
  // new-route projects (Connects US and Corridor ID): it = { type, project, offer?, share? }
  RW.initiatives.nrPlan = { name: 'Pay for a service development plan', pc: RW.data.newRouteRules.plan.pc, group: 'New routes',
    describe: 'Amtrak pays to finish a new route\'s service development plan instead of waiting for the sponsor and FRA. Done in three quarters, for certain.',
    apply: function (s, it, R) { E().projectApply(s, it, R); } };
  RW.initiatives.nrHost = { name: 'Negotiate host access for a new route', pc: RW.data.newRouteRules.host.pc, group: 'New routes',
    describe: 'Ask the railroad that owns the track to let the new trains run. Odds follow the owner and your relationship with it; offering to pay for track work helps.',
    apply: function (s, it, R) { E().projectApply(s, it, R); } };
  RW.initiatives.nrFund = { name: 'Seek construction funding for a new route', pc: RW.data.newRouteRules.fund.pc, group: 'New routes',
    describe: 'Back the sponsor\'s application for a federal grant. Odds follow USDOT, appropriators and the states; offering an Amtrak share of the cost helps.',
    apply: function (s, it, R) { E().projectApply(s, it, R); } };
  // a second Corridor ID round: it = { type: 'cidRound2' }
  RW.initiatives.cidRound2 = { name: 'Lobby for a second Corridor ID round', pc: RW.data.newRouteRules.round2.pc, group: 'New routes',
    describe: 'Press FRA and Congress to open a new Corridor ID round for routes that were not selected in 2023. Odds follow USDOT, appropriators and authorizers. If it works, those routes join the New routes tab and a paused program restarts; if not, authorizers and USDOT cool on you.',
    apply: function (s, it, R) { E().round2Apply(s, it, R); } };
  // Congress funds the FRA long-distance study network: it = { type: 'ldNetwork' }
  RW.initiatives.ldNetwork = { name: 'Ask Congress to fund the long-distance study network', pc: RW.data.newRouteRules.ldNet.pc, group: 'New routes',
    describe: 'Press Congress to pay for the new long-distance routes FRA chose in its 2025 study, and four more. Odds follow appropriators, authorizers and USDOT. If it works, 18 routes join the New routes tab, each still needing its host railroad and its funding; if not, authorizers and appropriators cool on you.',
    apply: function (s, it, R) { E().roundApply(s, 'ldNet', R); } };
  // executive hires: it = { type: 'hire', role }
  RW.initiatives.hire = { name: 'Hire an executive', pc: RW.data.execRules.pc, group: 'Leadership',
    describe: 'Bring in your own pick for a senior post. Effects start the quarter after the hire. Good people can be poached.',
    apply: function (s, it, R) {
      var X = RW.data.execRules, d = E().execDef(it.role);
      if (!d || s.execs[it.role]) return;
      // no two people in office share a first or last name
      var used = Object.keys(s.execs).map(function (k) { return s.execs[k] ? s.execs[k].name.split(' ') : []; });
      var pick = function (list, i) { var free = list.filter(function (n) { return !used.some(function (u) { return u[i] === n; }); }); return free[Math.floor(E().rand(s) * free.length)]; };
      var name = pick(X.first, 0) + ' ' + pick(X.last, 1);
      s.execs[it.role] = { name: name, hired: s.turn };
      s.eventOpCost = (s.eventOpCost || 0) + X.searchCost;
      s.bcEventDelta = (s.bcEventDelta || 0) + X.board;
      if (d.meters) Object.keys(d.meters).forEach(function (k) { s.meters[k] = E().clamp(s.meters[k] + d.meters[k], 0, 100); });
      R.notes.push('Hired ' + name + ' as ' + d.title + '.');
    } };

  RW.events = { hearingOdds: hearingOdds, oigOdds: oigOdds, queueScheduled: queueScheduled, drawRandom: drawRandom, applyChoice: applyChoice, newFiscalYearFunding: newFiscalYearFunding, apply: apply, DECK: DECK, SCHED: SCHED, make: function (s, id) { var d = find(id); return d ? inst(d, s, d.setup ? d.setup(s) : {}) : null; } };
})(RW);

if (typeof module !== 'undefined') module.exports = RW;
