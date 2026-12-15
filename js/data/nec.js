// Right of Way: the Northeast Corridor spine as four operating segments, the service patterns that use
// them, and the city-pair markets that set Acela and Northeast Regional ridership (all "est": game estimates
// built from public timetables and Amtrak station data, rounded; see each note).
//
// Nodes along the spine, Washington to Boston, with mileposts from Washington Union Station:
//   W Washington (with Baltimore)  P Philadelphia (with Wilmington, Trenton)  N New York (with Newark)
//   H New Haven (Connecticut)      B Boston (with Providence)
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.nec = {
  nodes: ['W', 'P', 'N', 'H', 'B'],
  nodeNames: { W: 'Washington', P: 'Philadelphia', N: 'New York', H: 'New Haven', B: 'Boston' },
  mp: { W: 0, P: 135, N: 226, H: 299, B: 457 },
  // segment i joins node i and node i+1. Ceilings are daily round trips (each way); "cap0" is today's use
  // plus a little room. "owner" sets who negotiates more (RW.data.capacity.owner).
  segments: [
    { id: 'nec-wp', name: 'Washington–Philadelphia', short: 'WAS–PHL', owner: 'AMTK', hosts: { AMTK: 0.85, COMM: 0.15 }, miles: 135, cap0: 60, limit: 84 },
    { id: 'nec-pn', name: 'Philadelphia–New York', short: 'PHL–NYP', owner: 'AMTK', hosts: { AMTK: 0.8, COMM: 0.2 }, miles: 91, cap0: 66, limit: 78 },
    { id: 'nec-nh', name: 'New York–New Haven', short: 'NYP–NHV', owner: 'COMM', hosts: { COMM: 0.85, AMTK: 0.15 }, miles: 73, cap0: 30, limit: 38 },
    { id: 'nec-hb', name: 'New Haven–Boston', short: 'NHV–BOS', owner: 'AMTK', hosts: { AMTK: 0.8, COMM: 0.2 }, miles: 158, cap0: 28, limit: 38 }
  ],
  // "limit" is what the tracks, tunnels and stations can physically take today (daily round trips, est): capacity
  // deals cannot go past it. Megaprojects and the capacity projects below raise both the ceiling and the limit.
  capProjects: [
    { id: 'pennSouth', seg: 'nec-pn', name: 'Penn Station expansion', add: 10, cost: 6000, buildQ: 28, pc: 5, needs: 'hudson',
      describe: 'New tracks and platforms south of Penn Station, so the doubled Hudson tunnels can be used in full. Amtrak\'s share of a federal, New York and New Jersey project.' },
    { id: 'bwFour', seg: 'nec-wp', name: 'Baltimore–Washington four-tracking', add: 8, cost: 2500, buildQ: 20, pc: 4, needs: 'fdt',
      describe: 'Third and fourth tracks between Baltimore and Washington, with a bigger Washington Union Station approach, so Acela, Regionals and MARC stop getting in each other\'s way.' },
    { id: 'nhLine', seg: 'nec-nh', name: 'New Haven Line track and power', add: 6, cost: 2000, buildQ: 20, pc: 4, needs: 'ert',
      describe: 'With Metro-North and Connecticut: new interlockings, power upgrades and a rebuilt Pelham Bay and Cos Cob, so more intercity trains fit between commuter trains.' },
    { id: 'southStation', seg: 'nec-hb', name: 'South Station expansion', add: 6, cost: 1500, buildQ: 16, pc: 3,
      describe: 'More tracks and platforms at Boston South Station, which turns away trains at rush hour today.' }
  ],
  // megaprojects add their round trips to their own segment
  megaSeg: { portal: 'nec-pn', sawtooth: 'nec-pn', ert: 'nec-nh', ctriver: 'nec-hb', susquehanna: 'nec-wp', fdt: 'nec-wp', hudson: 'nec-pn' },
  // service patterns for the two NEC products; "off" is miles run off the spine (Springfield via Hartford)
  patterns: {
    acela: [
      { id: 'BW', name: 'Boston–Washington', from: 'W', to: 'B', start: 10 },
      { id: 'NW', name: 'New York–Washington', from: 'W', to: 'N', start: 6 },
      { id: 'BN', name: 'Boston–New York', from: 'N', to: 'B', start: 0 }
    ],
    ner: [
      { id: 'BW', name: 'Boston–Washington', from: 'W', to: 'B', start: 8 },
      { id: 'NW', name: 'New York–Washington', from: 'W', to: 'N', start: 12 },
      { id: 'BN', name: 'Boston–New York', from: 'N', to: 'B', start: 2 },
      { id: 'SW', name: 'Springfield–Washington (via Hartford)', from: 'W', to: 'H', off: 62, start: 2 },
      { id: 'PW', name: 'Philadelphia–Washington', from: 'W', to: 'P', start: 0 },
      { id: 'BH', name: 'Boston–New Haven', from: 'H', to: 'B', start: 0 }
    ]
  },
  // trains from other routes that use the spine, and where their NEC end can be. "opts" maps each choice to
  // the span of the spine used [from, to] (equal ends = none) and a rider factor against the full trip (est).
  // "trains" is how many of the route's round trips use the spine ("all" or a number); "split" lets the
  // player divide the trains between two ends (the Keystone).
  branches: [
    { route: 'keystone', kind: 'state', def: 'N', addTo: 'P', opts: { N: { name: 'New York', span: ['P', 'N'], k: 1 }, P: { name: 'Philadelphia', span: ['P', 'P'], k: 0.5 } }, start: { N: 9, P: 4 } },
    { route: 'pennsylvanian', kind: 'state', def: 'N', opts: { N: { name: 'New York', span: ['P', 'N'], k: 1 }, P: { name: 'Philadelphia', span: ['P', 'P'], k: 0.7 } } },
    { route: 'va-norfolk', kind: 'state', necOff: true, def: 'B', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.08 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.6 } } },
    { route: 'va-newport-news', kind: 'state', necOff: true, def: 'B', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.08 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.6 } } },
    { route: 'va-richmond', kind: 'state', necOff: true, def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.08 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.6 } } },
    { route: 'va-roanoke', kind: 'state', necOff: true, def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.08 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.6 } } },
    { route: 'vermonter', kind: 'state', def: 'W', opts: { W: { name: 'Washington', span: ['W', 'H'], k: 1 }, N: { name: 'New York', span: ['N', 'H'], k: 0.85 } }, endWord: 'south end' },
    { route: 'carolinian-piedmont', kind: 'state', trains: 1, def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.03 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.8 } }, label: 'Carolinian (the one through train)' },
    { route: 'palmetto', kind: 'ld', def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.05 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.85 } } },
    { route: 'crescent', kind: 'ld', def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.05 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.85 } } },
    { route: 'silver-meteor', kind: 'ld', def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.05 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.85 } } },
    { route: 'cardinal', kind: 'ld', def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.05 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.85 } } },
    { route: 'silver-star', kind: 'ld', def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.05 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.85 } } }
  ],
  // share of each product's riders by city pair (est, from Amtrak station ridership and published NEC
  // market studies); "local" is short trips inside one segment, served by any train on it
  markets: {
    ner:   { NW: 0.28, NP: 0.18, BN: 0.14, PW: 0.09, HN: 0.08, BH: 0.06, BW: 0.04, BP: 0.04, HP: 0.03, HW: 0.02, local: 0.04 },
    acela: { NW: 0.38, BN: 0.30, BW: 0.08, NP: 0.07, PW: 0.05, BP: 0.04, HN: 0.03, BH: 0.02, HP: 0.015, HW: 0.015, local: 0 }
  },
  branchWeight: 0.5,          // a long-distance train counts this much toward Regional markets
  stateWeight: 0.9,           // a state train (Virginia, Keystone, Vermonter) counts this much: it is a Regional in all but name
  // riders turned away from a full train who take another (est): most Acela riders shut out will ride a Regional,
  // few Regional riders will pay Acela fares, and Regional riders will take a state train on the same trip
  spill: { acelaToNer: 0.6, nerToAcela: 0.15, nerToState: 0.6, usable: 0.95, legFree: 0.4 },   // legFree: share of a branch train's seats free on a leg added past its usual end
  recapture: 0.5,             // share of riders lost by cutting a branch train back who ride the Regional instead
  stateCutMeter: -2,          // states, per state route cut back from its starting end (once, when made)
  ldCutMeter: -1,             // authorizers, per long-distance train cut back to Washington (once)
  src: ['est', 'Segment ceilings, patterns and city-pair shares are game estimates built from Amtrak\'s public timetables and station ridership (FY25), rounded. Starting patterns approximate the 2026 weekday timetable.']
};

// Virginia after Long Bridge (about 2030): Richmond trains (Staples Mill) grow from 4 toward 11 a day and a
// third Newport News train returns (Axios Richmond, December 2026; VPRA). The game adds the first step:
// four more Richmond round trips and the Newport News train. "apply" is called by the longBridge event.
RW.data.virginia2030 = {
  add: { 'va-richmond': 4, 'va-newport-news': 1 },
  src: ['va-2030', 'Axios Richmond (December 3, 2026): Staples Mill to go from 4 to 11 daily state-supported round trips and Main Street from 2 to 8 once Long Bridge and the Richmond layover facility open in 2030; the third Newport News train waits for Long Bridge. The game adds the first four Richmond trains (est).'],
  // adds the trains; returns a note. Through trains need room on every NEC segment they use: if there is not
  // enough, the Richmond trains turn at Washington and the Newport News train waits for room.
  apply: function (s, turnAtWashington) {
    var V = RW.data.virginia2030, E = RW.engine, notes = [];
    function add(id, n) {
      var r = s.routes.filter(function (x) { return x.id === id; })[0], x = s.levers.routes[id];
      if (!r || !x || !r.active) return false;
      x.rt = +x.rt + n; s.slotCap[id] = Math.max(s.slotCap[id] || 0, x.rt); return true;
    }
    function over() { var u = E.necUse(s, s.levers); return RW.data.nec.segments.some(function (g) { return u[g.id].total > s.slotCap[g.id] + 1e-6; }); }
    // the new Richmond trains turn at Washington; the ones already running keep their ends
    function atW() {
      if (!s.levers.nec) return;
      var al = s.levers.nec.alloc['va-richmond'] || {};
      E.setAlloc(s, s.levers, 'va-richmond', 'W', (al.W || 0) + V.add['va-richmond']);
      if (s.necEnds) { s.necEnds.alloc = s.necEnds.alloc || {}; s.necEnds.alloc['va-richmond'] = E.clone(s.levers.nec.alloc['va-richmond']); }
    }
    var start = {}; ['va-richmond', 'va-newport-news'].forEach(function (id) { start[id] = s.levers.routes[id] ? +s.levers.routes[id].rt : 0; });
    add('va-richmond', V.add['va-richmond']);
    if (turnAtWashington) atW();
    else if (over()) { atW(); notes.push('There was no room for more through trains, so the new Richmond trains turn at Washington. Change that on the NEC timetable once you have the slots.'); }
    if (add('va-newport-news', V.add['va-newport-news']) && over()) {
      s.levers.routes['va-newport-news'].rt -= V.add['va-newport-news'];
      notes.push('The third Newport News train waits until there is room for it on the NEC; add it on the National timetable once there is.');
      s.slotCap['va-newport-news'] = Math.max(s.slotCap['va-newport-news'] || 0, +s.levers.routes['va-newport-news'].rt + V.add['va-newport-news']);
    }
    // Virginia buys the cars for the trains it adds (new Airo sets in real life)
    ['va-richmond', 'va-newport-news'].forEach(function (id) {
      var r = s.routes.filter(function (x) { return x.id === id; })[0], n = r ? +s.levers.routes[id].rt - start[id] : 0;
      if (n > 0 && E.addTripCars) E.addTripCars(s, r, n, 'Virginia\'s new trains');
    });
    s.flags.longBridgeDone = true;
    return notes.join(' ');
  }
};
