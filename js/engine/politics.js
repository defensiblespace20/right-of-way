// Right of Way: elections, control of Congress, and which routes and projects its rail subcommittees touch.
// State lives in s.politics. Elections use their own random stream, so they don't shift anything else in a seed.
var RW = (typeof RW !== 'undefined') ? RW : {};

(function (RW) {
  'use strict';
  function E() { return RW.engine; }
  function X() { return RW.data.politics; }
  function other(p) { return p === 'D' ? 'R' : 'D'; }
  function stream(s, tag, turn) { return { rng: E().hashSeed(s.seed + '|politics-' + tag + '|' + turn) }; }

  // ---------- districts ----------
  var DIST = null;   // [{ id, state, codes }], one for each House seat in the country; codes is empty where there is no station
  function districts() {
    if (DIST) return DIST;
    DIST = [];
    Object.keys(X().states).forEach(function (st) {
      var d = X().states[st], g = d[2] ? d[2].split('/') : [];
      for (var i = 0; i < d[1]; i++) DIST.push({ id: st + '-' + i, state: st, codes: g[i] ? g[i].split(' ') : [] });
    });
    return DIST;
  }
  function district(id) { return districts().filter(function (d) { return d.id === id; })[0]; }
  function stateName(st) { return X().states[st][0]; }
  var STATE = null;
  function stateOf(code) {
    if (!STATE) { STATE = {}; districts().forEach(function (d) { d.codes.forEach(function (c) { STATE[c] = d.state; }); }); }
    return STATE[code];
  }
  function districtName(id) {
    var d = district(id);
    if (X().states[d.state][1] === 1) return stateName(d.state) + ' (at large)';
    var m = RW.data.map && RW.data.map.stations[d.codes[0]];
    return stateName(d.state) + ': ' + (m ? m[0].replace(/, [A-Z]{2}$/, '') + ' area' : 'no station');
  }

  // ---------- elections ----------
  function draw(list, n, r) {
    var pool = list.slice(), out = [];
    while (out.length < n && pool.length) out.push(pool.splice(Math.floor(E().rand(r) * pool.length), 1)[0]);
    return out.sort();
  }
  function seat(s, p, turn) {
    var r = stream(s, 'seats', turn);
    p.congress = X().firstCongress + Math.floor(turn / X().congressQ);
    p.houseSeats = draw(districts().map(function (d) { return d.id; }), X().seats.house, r);
    p.senateSeats = draw(Object.keys(X().states), X().seats.senate, r);
  }
  function isPresidential(turn) { return turn % (2 * X().congressQ) === X().congressQ; }
  // the election behind the Congress sworn in at the start of this turn; "winner" fixes who won the White House
  function elect(s, p, turn, winner) {
    var r = stream(s, 'vote', turn), x;
    if (isPresidential(turn)) {
      var u = E().rand(r); p.president = winner || (u < X().presidentD ? 'D' : 'R');
      var O = X().presidential, us = p.president, them = other(us);
      x = E().rand(r); p.house = p.senate = us;
      if (x >= O.both + O.one) p.house = p.senate = them;
      else if (x >= O.both) p[E().rand(r) < 0.5 ? 'house' : 'senate'] = them;
    } else {
      var M = X().midterm, a = p.president, b = other(a);
      x = E().rand(r);
      if (p.house === a && p.senate === a) { if (x < M.both + M.house) p.house = b; if (x < M.both) p.senate = b; }
      else if (x < M.lone) p.house = p.senate = b;
    }
  }
  // called when a turn opens, before its cards are drawn up
  function newTurn(s) {
    if (s.turn === 0 || s.turn % X().congressQ !== 0) return;
    ensure(s);
    var p = s.politics;
    if (p.congress >= X().firstCongress + s.turn / X().congressQ) return;
    p.before = { president: p.president, house: p.house, senate: p.senate };
    elect(s, p, s.turn);
    seat(s, p, s.turn);
  }
  // new games start here; a save from before this existed keeps its administration and gets a Congress to match
  function ensure(s) {
    if (s.politics) return;
    var S = X().start, Q = X().congressQ, p = s.politics = { president: S.president, house: S.house, senate: S.senate };
    var card = (s.inbox || []).filter(function (e) { return e.id === 'newAdmin'; })[0];
    var friendly = card && card.ctx ? card.ctx.friendly : s.flags.adminFriendly;
    // only the latest administration is on record in an old save, so only its elections are replayed
    var last = s.turn - s.turn % Q, pres = isPresidential(last) ? last : last - Q;
    if (pres > 0) elect(s, p, pres, friendly === undefined ? null : friendly ? 'D' : 'R');
    if (last > 0 && last !== pres) elect(s, p, last);
    seat(s, p, last);
  }

  // ---------- party effects ----------
  // the level a stakeholder's relations drift toward; finished projects raise it for appropriators
  function rest(s, k) {
    var p = s.politics;
    if (!p) return 50 + (k === 'approps' ? E().projectRel(s) : 0);
    if (k === 'usdot') return X().usdot[p.president];
    if (k === 'approps' || k === 'authorizers') return 50 + X().perChamber * ((p.house === 'D' ? 1 : -1) + (p.senate === 'D' ? 1 : -1)) + (k === 'approps' ? E().projectRel(s) : 0);
    return 50;
  }
  function control(p) {
    var N = X().parties;
    return p.house === p.senate ? N[p.house].who + ' control both chambers of Congress' : N[p.house].who + ' control the House and ' + N[p.senate].who + ' the Senate';
  }

  // ---------- what a member's district or state touches ----------
  function split(list) {
    var out = [];
    (list || []).forEach(function (p) { p.split(' ').forEach(function (t) { var c = t.split(':')[0]; if (c && out.indexOf(c) < 0) out.push(c); }); });
    return out;
  }
  function altPaths(id) { var a = RW.data.map.alt[id]; return a ? Object.keys(a).map(function (k) { return a[k]; }) : []; }
  function routeCodes(id) { return split((RW.data.map.paths[id] || []).concat(X().places.routes[id] || [], altPaths(id))); }
  function projectCodes(pj) {
    var own = RW.data.map.paths[pj.id];
    if (own && pj.kind === 'extend') return split(own);
    var c = routeCodes(pj.id);
    if (!c.length && pj.route) c = routeCodes(pj.route.id);
    return c.length ? c : routeCodes(pj.target);
  }
  // the stations an initiative touches, or null for one that isn't tied to a place
  function initCodes(it) {
    var L = X().places, one = function (x) { return x ? split([x]) : []; };
    if (/^upg/.test(it.type) || ['capacity', 'ldRestore', 'ldState', 'rideAlong'].indexOf(it.type) >= 0) return L.segments[it.route] ? one(L.segments[it.route]) : routeCodes(it.route);
    if (it.type === 'necProject') return one(L.projects[it.project]);
    if (it.type === 'startMega') return one(L.megas[it.id]);
    if (it.type === 'restore') return split([].concat(routeCodes('capitol-limited'), routeCodes('silver-star')));
    if (it.type === 'chiFla') { var cm = RW.data.chicagoFlorida.modes[it.to]; return cm ? split([].concat.apply([], cm.routes.map(routeCodes))) : []; }
    if (it.type === 'hsr') { var h = RW.data.specials.hsr.segments.filter(function (x) { return x.id === it.segment; })[0]; return h ? routeCodes(h.route) : []; }
    if (it.type === 'nrPlan' || it.type === 'nrHost' || it.type === 'nrFund') { var pj = RW.data.newRoutes.filter(function (x) { return x.id === it.project; })[0]; return pj ? projectCodes(pj) : []; }
    return null;
  }
  // members of the current subcommittees along those stations: { house: [district ids], senate: [states], chambers: 0 to 2 }
  function members(s, codes) {
    var p = s.politics, out = { house: [], senate: [], chambers: 0 };
    if (!p || !codes || !codes.length) return out;
    var st = {}; codes.forEach(function (c) { if (stateOf(c)) st[stateOf(c)] = true; });
    out.house = p.houseSeats.filter(function (id) { return district(id).codes.some(function (c) { return codes.indexOf(c) >= 0; }); });
    out.senate = p.senateSeats.filter(function (x) { return st[x]; });
    out.chambers = (out.house.length ? 1 : 0) + (out.senate.length ? 1 : 0);
    return out;
  }
  // political capital off an initiative's usual cost
  function discount(s, it, pc) {
    if (!(pc > 0) || it.type === 'rideAlong') return 0;
    var n = members(s, initCodes(it)).chambers, C = X().discount;
    if (!n) return 0;
    return Math.max(0, Math.min(pc - C.min, n === 2 && pc >= C.bothFrom ? C.both : C.one));
  }
  function memberText(m) {
    var a = [];
    if (m.house.length) a.push('House: ' + m.house.map(districtName).join(', '));
    if (m.senate.length) a.push('Senate: ' + m.senate.map(stateName).join(', '));
    return a.join('; ');
  }
  function rideBonus(s, route) { return X().ridePerChamber * members(s, routeCodes(route)).chambers; }

  RW.politics = { ensure: ensure, newTurn: newTurn, elect: elect, rest: rest, control: control, members: members, initCodes: initCodes, routeCodes: routeCodes, projectCodes: projectCodes,
    discount: discount, rideBonus: rideBonus, memberText: memberText, districts: districts, district: district, districtName: districtName, stateName: stateName, stateOf: stateOf, isPresidential: isPresidential };
})(RW);
