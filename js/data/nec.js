// Right of Way: the Northeast Corridor spine as four operating segments, the service patterns that use
// them, and the city-pair markets that set Acela and Northeast Regional ridership (all "est": game estimates
// built from public timetables and Amtrak station data, rounded; see each note).
//
// Nodes along the spine, Washington to Boston, with mileposts from Washington Union Station:
//   W Washington (with Baltimore)  P Philadelphia (with Wilmington, Trenton)  N New York (with Newark)
//   H New Haven (Connecticut)      B Boston (with Providence)
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.nec = {
  key: 'nec', label: 'NEC', name: 'Northeast Corridor', ttName: 'NEC timetable', products: ['acela', 'ner'], main: 'ner', premium: 'acela', elastLine: 'NEC', dealLine: 'NEC',
  prodNames: { acela: 'Acela', ner: 'Regional' }, prodLong: { acela: 'Acela', ner: 'Northeast Regional' },
  intro: 'The Northeast Corridor runs as four segments, each with its own ceiling: the trains a day its owners have agreed to. Acela and the Northeast Regional are set by service pattern, so every train stays whole end to end; for the state and long-distance trains that use the corridor, you choose how many of each route\'s trains end at each point. Each segment counts every train that runs on it. Riders follow city pairs: a train that stops short loses the trips it no longer serves, and about half the riders on a train cut back ride the Regional instead. State trains count nearly in full toward Regional markets, long-distance trains half.',
  segNote: 'Portal North and Sawtooth raise Philadelphia–New York, the East River Tunnel raises New York–New Haven, the Connecticut River Bridge raises New Haven–Boston, and the Susquehanna Bridge and Frederick Douglass Tunnel raise Washington–Philadelphia. Capacity projects on the Infrastructure and capital tab raise the limits too.',
  branchNote: 'Cutting a state train back costs standing with its state (and the state pays for fewer miles); cutting a long-distance train back to Washington costs a little with authorizers. Extending north uses more slots and adds riders and cost. Round trips for these routes are set on the National timetable.',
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
    { id: 'bwiFour', seg: 'nec-wp', name: 'BWI Airport station and fourth track', add: 2, cost: 600, buildQ: 16, pc: 2,
      describe: 'Maryland\'s rebuild of BWI station with a fourth track and two new platforms, so Acela and Regionals can pass MARC trains stopped at the airport. In advanced planning.' },
    { id: 'bwFour', seg: 'nec-wp', name: 'Baltimore–Washington four-tracking', add: 8, cost: 2500, buildQ: 20, pc: 4, needs: 'fdt',
      describe: 'Third and fourth tracks between Baltimore and Washington, so Acela, Regionals and MARC stop getting in each other\'s way. The Union Station expansion is a separate megaproject.' },
    { id: 'nhLine', seg: 'nec-nh', name: 'New Haven Line track and power', add: 6, cost: 2000, buildQ: 20, pc: 4, needs: 'ert',
      describe: 'With Metro-North and Connecticut: new interlockings and power upgrades on the New Haven Line, so more intercity trains fit between commuter trains. The movable bridges are separate megaprojects.' },
    { id: 'southStation', seg: 'nec-hb', name: 'South Station expansion', add: 6, cost: 1500, buildQ: 16, pc: 3,
      describe: 'More tracks and platforms at Boston South Station, which turns away trains at rush hour today.' },
    // Dec 17: projects named in CONNECT NEC 2037, NEC FUTURE and the Transit Costs Project's NEC plan. Costs are the
    // sources' figures where given (Amtrak's share is assumed to be the whole), else estimates; added round trips are estimates.
    { id: 'baltPenn', seg: 'nec-wp', name: 'Baltimore Penn Station track capacity', add: 3, cost: 1000, buildQ: 16, pc: 3, src: 'c37',
      describe: 'Two new platforms and rebuilt tracks at Baltimore Penn Station, so Acela and Regionals stop waiting for platform space. Named in CONNECT NEC 2037; cost is an estimate.' },
    { id: 'landlithWine', seg: 'nec-wp', name: 'Landlith–Wine interlocking improvement (Delaware)', add: 2, cost: 1300, buildQ: 16, pc: 3, src: 'c37',
      describe: 'New interlockings and track through Wilmington, so fast trains can pass slow ones. CONNECT NEC 2037: about $1.3B.' },
    { id: 'phlWilm3', seg: 'nec-wp', name: 'Philadelphia–Wilmington third track', add: 3, cost: 1500, buildQ: 20, pc: 3, src: 'c37',
      describe: 'A third main track between Philadelphia and Wilmington, for SEPTA expresses and more intercity trains. Named in CONNECT NEC 2037; cost is an estimate.' },
    { id: 'phl30', seg: 'nec-pn', name: '30th Street District and Penn interlocking chokepoint relief', add: 2, cost: 2200, buildQ: 20, pc: 4, src: 'c37',
      describe: 'Rebuilt tracks, platforms and the Penn interlocking north of Philadelphia 30th Street, the junction where NEC, Keystone and SEPTA trains cross. CONNECT NEC 2037: about $2.2B; NEC FUTURE names the chokepoint.' },
    { id: 'midLine', seg: 'nec-pn', name: 'Mid-Line Loop (New Jersey)', add: 2, cost: 400, buildQ: 12, pc: 2, src: 'transitcosts',
      describe: 'A loop track near New Brunswick where NJ Transit trains turn back without crossing the express tracks. Cost is an estimate.' },
    { id: 'secaucusLoop', seg: 'nec-pn', name: 'Secaucus station and loop tracks', add: 2, cost: 3500, buildQ: 24, pc: 4, src: 'c37',
      describe: 'Loop tracks at Secaucus so Bergen County trains can reach Penn Station, with room kept on the main line for Amtrak. CONNECT NEC 2037: about $3.5B.' },
    { id: 'harrison4', seg: 'nec-pn', name: 'Harrison fourth track', add: 2, cost: 500, buildQ: 12, pc: 2, src: 'c37',
      describe: 'A fourth track through Harrison between Newark and the Hudson, so trains can pass at the approach to the tunnels. Named in CONNECT NEC 2037; cost is an estimate.' },
    { id: 'frankford', seg: 'nec-pn', name: 'Frankford Junction curve change', add: 0, cost: 300, buildQ: 8, pc: 2, src: 'transitcosts', tripTime: -0.003, effect: 'faster NEC trips',
      doneNote: 'NEC trains take the Frankford Junction curve faster.',
      describe: 'Rebuild the sharp curve at Frankford Junction in Philadelphia, where trains must slow down hard. Faster trips; no added trains. Transit Costs Project: about $300M.' },
    { id: 'devonWoodmont', seg: 'nec-nh', name: 'Devon–Woodmont fourth track', add: 2, cost: 400, buildQ: 12, pc: 2, src: 'c37',
      describe: 'A fourth track east of the Devon Bridge, near Milford, so Amtrak can pass Metro-North locals. Named in CONNECT NEC 2037; cost is an estimate.' },
    { id: 'newRochelle', seg: 'nec-nh', name: 'New Rochelle flying junction', add: 3, cost: 500, buildQ: 16, pc: 3, src: 'transitcosts',
      describe: 'A grade-separated junction where Amtrak\'s Hell Gate Line meets Metro-North at New Rochelle, so trains stop crossing in front of each other. Transit Costs Project: about $500M.' },
    { id: 'greenwichPC', seg: 'nec-nh', name: 'Greenwich–Port Chester bypass', add: 0, cost: 1000, buildQ: 16, pc: 3, src: 'transitcosts', tripTime: -0.005, effect: 'faster NEC trips',
      doneNote: 'NEC trains now skip the slow curves between Greenwich and Port Chester.',
      describe: 'A short new alignment around the curves between Greenwich and Port Chester. Faster trips; no added trains. Transit Costs Project: about $1.0B.' },
    { id: 'readville', seg: 'nec-hb', name: 'Readville–Canton third track (Massachusetts)', add: 3, cost: 500, buildQ: 12, pc: 2, src: 'c37',
      describe: 'Over five miles of third track between Readville and Canton, so Acela can pass MBTA trains. In CONNECT NEC 2037 and NEC FUTURE; cost is an estimate.' },
    { id: 'pawSharon', seg: 'nec-hb', name: 'Pawtucket–Sharon added track', add: 4, cost: 2000, buildQ: 20, pc: 4, src: 'necfuture',
      describe: 'Added main track between Pawtucket and Sharon, for more MBTA Providence trains and faster Acelas. Named in NEC FUTURE; cost is an estimate.' },
    { id: 'pvdCap', seg: 'nec-hb', name: 'Providence station capacity improvements', add: 2, cost: 400, buildQ: 12, pc: 2, src: 'c37',
      describe: 'More tracks and platform room at Providence. Named in CONNECT NEC 2037; cost is an estimate.' }
  ],
  // megaprojects add their round trips to their own segment
  megaSeg: { portal: 'nec-pn', sawtooth: 'nec-pn', dock: 'nec-pn', gunpowder: 'nec-wp', bush: 'nec-wp', ert: 'nec-nh', ctriver: 'nec-hb', susquehanna: 'nec-wp', fdt: 'nec-wp', hudson: 'nec-pn',
    wus: 'nec-wp', portalSouth: 'nec-pn', pelhamBay: 'nec-nh', devon: 'nec-nh', saugatuck: 'nec-nh', walk: 'nec-nh', cosCob: 'nec-nh', kingstonNH: 'nec-hb', sharonHP: 'nec-hb', nrGreens: 'nec-nh', nhStamford: 'nec-nh', nbSecaucus: 'nec-pn', phlBridesburg: 'nec-pn', deAirport: 'nec-wp' },
  // service patterns for the two NEC products; "off" is miles run off the spine (Springfield via Hartford)
  patterns: {
    acela: [
      { id: 'BW', name: 'Washington–Boston', from: 'W', to: 'B', start: 10 },
      { id: 'NW', name: 'Washington–New York', from: 'W', to: 'N', start: 6 },
      { id: 'BN', name: 'New York–Boston', from: 'N', to: 'B', start: 0 }
    ],
    ner: [
      { id: 'BW', name: 'Washington–Boston', from: 'W', to: 'B', start: 8 },
      { id: 'NW', name: 'Washington–New York', from: 'W', to: 'N', start: 12 },
      { id: 'BN', name: 'New York–Boston', from: 'N', to: 'B', start: 2 },
      { id: 'SW', name: 'Washington–Springfield (via Hartford)', from: 'W', to: 'H', off: 62, start: 2 },
      { id: 'PW', name: 'Washington–Philadelphia', from: 'W', to: 'P', start: 0 },
      { id: 'BH', name: 'New Haven–Boston', from: 'H', to: 'B', start: 0 }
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
    { route: 'carolinian', kind: 'state', def: 'N', opts: { B: { name: 'Boston', span: ['W', 'B'], k: 1.03 }, N: { name: 'New York', span: ['W', 'N'], k: 1 }, W: { name: 'Washington', span: ['W', 'W'], k: 0.8 } } },
    { route: 'long-island', kind: 'state', def: 'W', opts: { W: { name: 'Washington', span: ['W', 'N'], k: 1 }, N: { name: 'New York', word: 'at', span: ['N', 'N'], k: 0.45 } }, endWord: 'south end' },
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

// The Empire Corridor: New York to Albany and Schenectady, shared by Empire Service and every train north of
// New York except the Vermonter (est: game estimates from Amtrak's public timetables, rounded).
//   N New York (Penn Station)  K Poughkeepsie (with Yonkers, Croton)  A Albany-Rensselaer  S Schenectady
RW.data.empire = {
  key: 'empire', label: 'Empire', name: 'Empire Corridor', ttName: 'Empire timetable', products: ['empire-south'], main: 'empire-south',
  elastLine: 'SS', dealLine: 'SS', sponsor: 'New York',
  prodNames: { 'empire-south': 'Empire Service' }, prodLong: { 'empire-south': 'Empire Service (New York to Albany)' }, prodCls: { 'empire-south': 'ner' },
  intro: 'Every Amtrak train north of New York except the Vermonter runs up the Hudson to Albany, and most go on to Schenectady: Empire Service, the trains to Niagara Falls and Toronto, the Adirondack, the Ethan Allen and the Lake Shore Limited. The corridor runs as three segments, each with its own ceiling. Empire Service runs New York to Albany; for the trains that run on past Albany you choose how many run through to New York and how many start at Albany, where riders change to Empire Service. A train started at Albany frees Hudson Line slots but loses most of its New York riders, about half of whom ride Empire Service instead, and New York State is not pleased. More trains past Albany come from adding round trips to those routes on the National timetable, within the Albany–Schenectady ceiling. Riders follow city pairs, and through trains count nearly in full toward Empire Service markets.',
  segNote: 'The Livingston Avenue Bridge raises Albany–Schenectady and the Hudson Line passing tracks raise New York–Poughkeepsie: both are capacity projects on the Infrastructure and capital tab.',
  branchNote: 'Starting a state train at Albany costs standing with its state; starting the Lake Shore Limited there costs a little with authorizers. Round trips for these routes are set on the National timetable. The Lake Shore Limited\'s Boston section joins at Albany and does not use the Hudson Line.',
  nodes: ['N', 'K', 'A', 'S'],
  nodeNames: { N: 'New York', K: 'Poughkeepsie', A: 'Albany', S: 'Schenectady' },
  mp: { N: 0, K: 73, A: 142, S: 159 },
  // about 20 trains a day use the Hudson Line today (13 Empire Service, 3 to Niagara Falls, the Maple Leaf,
  // Adirondack, Ethan Allen and Lake Shore Limited); 7 go on past Albany
  segments: [
    { id: 'emp-nk', elec: true, upgOwners: ['MTA'], name: 'New York–Poughkeepsie', short: 'NYP–POU', owner: 'COMM', ownerName: 'Metro-North', hosts: { COMM: 0.9, AMTK: 0.1 }, miles: 73, cap0: 22, limit: 24 },
    { id: 'emp-ka', elec: true, upgOwners: ['CSX'], upgBonus: 0.2, name: 'Poughkeepsie–Albany', short: 'POU–ALB', owner: 'AMTK', ownerName: 'Amtrak (leased from CSX)', upgNote: 'CSX owns the line and leases it to Amtrak, so it must agree to rebuilding it, though more readily than on its own freight lines', hosts: { AMTK: 1 }, miles: 69, cap0: 24, limit: 30 },
    { id: 'emp-as', elec: true, upgOwners: ['CSX'], upgBonus: 0.2, name: 'Albany–Schenectady', short: 'ALB–SDY', owner: 'AMTK', ownerName: 'Amtrak (leased from CSX)', upgNote: 'CSX owns the line and leases it to Amtrak, so it must agree to rebuilding it, though more readily than on its own freight lines', hosts: { AMTK: 1 }, miles: 17, cap0: 9, limit: 14 }
  ],
  capProjects: [
    { id: 'livingston', seg: 'emp-as', name: 'Livingston Avenue Bridge replacement', add: 6, cost: 450, buildQ: 16, pc: 3,
      describe: 'A new two-track bridge over the Hudson at Albany in place of the 1902 single-track swing bridge, which every train west or north of Albany crosses.' },
    { id: 'hudsonPassing', seg: 'emp-nk', name: 'Spuyten Duyvil second track and Hudson Line passing tracks', add: 6, cost: 800, buildQ: 20, pc: 4, src: 'ny-sos-2025',
      describe: 'With Metro-North: a second track at Spuyten Duyvil, where Empire Service trains share one track today, and added passing tracks up to Poughkeepsie, so more intercity trains fit between commuter trains. New York proposed the Spuyten Duyvil track in 2025.' },
    { id: 'crotonHarmon', seg: 'emp-nk', name: 'Croton-Harmon interlocking, signal and track work', add: 1, cost: 200, buildQ: 12, pc: 2, src: 'ny-sos-2025',
      describe: 'Rebuilt interlockings and signals at Croton-Harmon, where Amtrak trains change crews and Metro-North trains turn. Proposed by New York in 2025; cost is an estimate.' }
  ],
  patterns: {
    'empire-south': [
      { id: 'NA', name: 'New York–Albany', from: 'N', to: 'A', start: 13 }
    ]
  },
  // trains that run on beyond Albany: through to New York (today), or starting at Albany with a change to Empire
  // Service there. "k" is the rider factor against the through train (est: most riders on these trains are
  // going to or from New York City).
  branches: [
    { route: 'empire-west', kind: 'state', def: 'N', opts: { N: { name: 'New York', span: ['N', 'S'], k: 1 }, A: { name: 'Albany', word: 'from', span: ['A', 'S'], k: 0.55 } }, endWord: 'east end' },
    { route: 'maple-leaf', kind: 'state', def: 'N', opts: { N: { name: 'New York', span: ['N', 'S'], k: 1 }, A: { name: 'Albany', word: 'from', span: ['A', 'S'], k: 0.5 } }, endWord: 'east end' },
    { route: 'adirondack', kind: 'state', def: 'N', opts: { N: { name: 'New York', span: ['N', 'S'], k: 1 }, A: { name: 'Albany', word: 'from', span: ['A', 'S'], k: 0.5 } }, endWord: 'south end' },
    { route: 'ethan-allen', kind: 'state', def: 'N', opts: { N: { name: 'New York', span: ['N', 'S'], k: 1 }, A: { name: 'Albany', word: 'from', span: ['A', 'S'], k: 0.5 } }, endWord: 'south end' },
    { route: 'berkshire-flyer', kind: 'state', def: 'N', opts: { N: { name: 'New York', span: ['N', 'A'], k: 1 } }, endWord: 'south end' },
    { route: 'green-mountain', kind: 'state', def: 'N', opts: { N: { name: 'New York', span: ['N', 'A'], k: 1 } }, endWord: 'south end' },
    { route: 'lake-shore', kind: 'ld', def: 'N', opts: { N: { name: 'New York', span: ['N', 'S'], k: 1 }, A: { name: 'Albany', word: 'from', span: ['A', 'S'], k: 0.8 } }, label: 'Lake Shore Limited (New York section)', endWord: 'east end' }
  ],
  // Empire Service riders by city pair (est, from Amtrak station ridership): New York to Albany is the big market,
  // then New York to the Hudson valley stops
  markets: {
    'empire-south': { NA: 0.52, NK: 0.27, KA: 0.08, NS: 0.03, AS: 0.01, local: 0.09 }
  },
  branchWeight: 0.5, stateWeight: 0.9,
  spill: { nerToState: 0.6, usable: 0.95, legFree: 0.4 },
  recapture: 0.5, stateCutMeter: -2, ldCutMeter: -1,
  src: ['est', 'Segment ceilings, limits, city-pair shares and rider factors are game estimates built from Amtrak\'s public timetables and station ridership, rounded.']
};
// Virginia and North Carolina: the lines south of Washington, shared by the Virginia Regionals, the Carolinian
// and Piedmont and the southern long-distance trains. Games begun before December 2026 keep carolinian-piedmont as one route. (est: game estimates from public timetables, rounded).
// A tree, not one line, so segments name their ends and branch options give their path.
//   W Washington  X Alexandria  R Richmond (Staples Mill)  F Newport News  P Petersburg  O Norfolk
//   G Raleigh  C Charlotte  Y Lynchburg and Roanoke
RW.data.vanc = {
  key: 'vanc', label: 'VA–NC', name: 'Virginia and Carolina', ttName: 'Virginia and Carolina timetable', products: [], elastLine: 'SS', dealLine: 'SS', sponsor: 'Virginia and North Carolina',
  intro: 'South of Washington the Virginia Regionals, the Carolinian, the Piedmont and the southern long-distance trains share one set of lines: Washington to Richmond, then on to Newport News, to Norfolk by Petersburg, and to Raleigh and Charlotte; and Alexandria to Lynchburg and Roanoke. Each segment has its own ceiling, negotiated with its owner (CSX, Norfolk Southern, or the states). There is no pattern service here: every train belongs to a route set on the National timetable. Once the S-Line opens, the Carolinian and the Silver Star can run Richmond to Raleigh on it instead of on CSX\'s A-Line through Petersburg: about an hour faster, and it frees A-Line slots. The S-Line\'s own trains open as the states plan them, three through from Washington to Charlotte and one from Washington to Raleigh; you can cut them back to Richmond–Raleigh here.',
  segNote: 'The new Long Bridge raises Washington–Alexandria. The Alexandria–Richmond third track is a capacity project on the Infrastructure and capital tab, and Richmond to Raleigh opens with the S-Line (New routes tab).',
  branchNote: 'The Virginia routes, the Carolinian and the Piedmont run only on these lines and the NEC, so their round trips are limited by these segments rather than a ceiling of their own. Round trips are set on the National timetable; ends on the NEC are set on the NEC timetable.',
  nodes: ['W', 'X', 'R', 'F', 'P', 'O', 'G', 'C', 'Y'],
  nodeNames: { W: 'Washington', X: 'Alexandria', R: 'Richmond', F: 'Newport News', P: 'Petersburg', O: 'Norfolk', G: 'Raleigh', C: 'Charlotte', Y: 'Roanoke' },
  segments: [
    { id: 'va-wx', a: 'W', b: 'X', name: 'Washington–Alexandria (Long Bridge)', short: 'WAS–ALX', owner: 'CSX', ownerName: 'CSX, then Virginia', hosts: { CSX: 0.6, COMM: 0.4 }, miles: 8, cap0: 13, limit: 22, flagAdd: { longBridgeDone: 12 }, elec: true, noUpg: { sidings: 1, double: 1 }, noUpgWhy: 'The new Long Bridge (Virginia\'s project) and the Alexandria fourth track are this segment\'s added track.' },
    { id: 'va-xr', a: 'X', b: 'R', name: 'Alexandria–Richmond', short: 'ALX–RVR', owner: 'CSX', ownerName: 'CSX and Virginia', hosts: { CSX: 0.6, COMM: 0.4 }, miles: 105, cap0: 9, limit: 22, elec: true },
    { id: 'va-rf', a: 'R', b: 'F', name: 'Richmond–Newport News', short: 'RVR–NPN', owner: 'CSX', ownerName: 'CSX', hosts: { CSX: 1 }, miles: 75, cap0: 2, limit: 6 },
    { id: 'va-rp', a: 'R', b: 'P', name: 'Richmond–Petersburg', short: 'RVR–PTB', owner: 'CSX', ownerName: 'CSX', hosts: { CSX: 1 }, miles: 25, cap0: 7, limit: 14 },
    { id: 'va-po', a: 'P', b: 'O', name: 'Petersburg–Norfolk', short: 'PTB–NFK', owner: 'NS', ownerName: 'Norfolk Southern', hosts: { NS: 1 }, miles: 80, cap0: 2, limit: 6 },
    { id: 'va-pg', a: 'P', b: 'G', name: 'Petersburg–Raleigh (A-Line, by Selma)', short: 'A-Line', owner: 'CSX', ownerName: 'CSX', hosts: { CSX: 1 }, miles: 150, cap0: 5, limit: 8 },
    { id: 'va-rg', a: 'R', b: 'G', name: 'Richmond–Raleigh (S-Line)', short: 'S-Line', owner: 'COMM', ownerName: 'North Carolina and Virginia', hosts: { COMM: 0.85, CSX: 0.15 }, miles: 162, cap0: 8, limit: 12, opensWith: 's-line', notYet: 'Opens with the S-Line (New routes tab).' },
    { id: 'va-gc', a: 'G', b: 'C', name: 'Raleigh–Charlotte', short: 'RGH–CLT', owner: 'COMM', ownerName: 'North Carolina Railroad', hosts: { COMM: 1 }, miles: 175, cap0: 7, limit: 14 },
    { id: 'va-xy', a: 'X', b: 'Y', name: 'Alexandria–Lynchburg–Roanoke', short: 'ALX–ROA', owner: 'NS', ownerName: 'Norfolk Southern and Virginia', hosts: { NS: 0.7, COMM: 0.3 }, miles: 225, cap0: 4, limit: 8 }
  ],
  capProjects: [
    { id: 'thirdTrack', seg: 'va-xr', name: 'Franconia–Lorton third track, Franconia–Springfield bypass and sidings', add: 8, cost: 2000, buildQ: 24, pc: 4, src: 'vpra-2026',
      describe: 'Virginia\'s Transforming Rail in Virginia projects south of Alexandria: the Franconia–Lorton third track, a bypass that keeps freight and passenger trains apart at Franconia–Springfield, and three-mile sidings toward Richmond, so passenger trains stop waiting for CSX freight.' },
    { id: 'alexFour', seg: 'va-wx', name: 'Alexandria fourth track', add: 2, cost: 300, buildQ: 12, pc: 2, src: 'vpra-2026', needsFlag: 'longBridgeDone', needsFlagWhy: 'Needs the new Long Bridge open first.',
      describe: 'Extends the four-track railroad south from the new Long Bridge to Alexandria, so the bridge\'s added tracks are not squeezed back to two. With CSX; cost is an estimate.' },
    { id: 'mainStreet', seg: 'va-rp', name: 'Richmond Main Street Station', add: 0, cost: 600, buildQ: 16, pc: 3, effect: 'more riders on Newport News, Norfolk and S-Line trains',
      riders: { 'va-newport-news': 0.06, 'va-norfolk': 0.04, 's-line': 0.05, 'carolinian-piedmont': 0.02, 'carolinian': 0.04 },
      doneNote: 'Newport News, Norfolk and S-Line trains now stop downtown, and more people ride them.',
      describe: 'Tracks and platforms so trains to Newport News, Norfolk and the S-Line can stop downtown at Main Street Station as well as at Staples Mill. No time saved; more riders.' }
  ],
  // every route on these lines; "inside" routes run only here and on the NEC, so these segments are their ceiling.
  // "rest" is the line used by a route's other trains (the Piedmonts) when only some of them are counted above.
  branches: [
    { route: 'va-richmond', kind: 'state', inside: true, def: 'R', opts: { R: { name: 'Richmond', path: ['W', 'X', 'R'], span: ['W', 'R'], k: 1 } } },
    { route: 'va-newport-news', kind: 'state', inside: true, def: 'F', opts: { F: { name: 'Newport News', path: ['W', 'X', 'R', 'F'], span: ['W', 'F'], k: 1 } } },
    { route: 'va-norfolk', kind: 'state', inside: true, def: 'O', opts: { O: { name: 'Norfolk', path: ['W', 'X', 'R', 'P', 'O'], span: ['W', 'O'], k: 1 } } },
    { route: 'va-roanoke', kind: 'state', inside: true, def: 'Y', opts: { Y: { name: 'Roanoke', path: ['W', 'X', 'Y'], span: ['W', 'Y'], k: 1 } } },
    { route: 'carolinian-piedmont', kind: 'state', inside: true, trains: 1, def: 'A', label: 'Carolinian (the one through train)', rest: { path: ['G', 'C'] },
      opts: { A: { name: 'A-Line', word: 'by the', path: ['W', 'X', 'R', 'P', 'G', 'C'], span: ['W', 'C'], k: 1 }, S: { name: 'S-Line', word: 'by the', path: ['W', 'X', 'R', 'G', 'C'], span: ['W', 'C'], k: 1.05, needs: 'va-rg' } } },
    { route: 'carolinian', kind: 'state', inside: true, def: 'A',
      opts: { A: { name: 'A-Line', word: 'by the', path: ['W', 'X', 'R', 'P', 'G', 'C'], span: ['W', 'C'], k: 1 }, S: { name: 'S-Line', word: 'by the', path: ['W', 'X', 'R', 'G', 'C'], span: ['W', 'C'], k: 1.05, needs: 'va-rg' } } },
    { route: 'piedmont', kind: 'state', inside: true, def: 'P', opts: { P: { name: 'Charlotte', path: ['G', 'C'], span: ['G', 'C'], k: 1 } } },
    // North Carolina and Virginia plan three of the four S-Line round trips through from Washington to Charlotte and one
    // from Washington to Raleigh (its south-end timing does not work past Raleigh), so the route opens that way; the
    // rider factors for the longer trips (Washington and Charlotte markets) are game estimates
    { route: 's-line', kind: 'state', inside: true, def: 'S', openAlloc: { C: 3, G: 1 },
      opts: { S: { name: 'Richmond–Raleigh', word: 'on', path: ['R', 'G'], span: ['R', 'G'], k: 1 }, G: { name: 'Washington–Raleigh', word: 'on', path: ['W', 'X', 'R', 'G'], span: ['W', 'G'], k: 1.25 }, C: { name: 'Washington–Charlotte', word: 'on', path: ['W', 'X', 'R', 'G', 'C'], span: ['W', 'C'], k: 1.4 } } },
    { route: 'silver-star', kind: 'ld', def: 'A', opts: { A: { name: 'A-Line', word: 'by the', path: ['W', 'X', 'R', 'P', 'G'], span: ['W', 'G'], k: 1 }, S: { name: 'S-Line', word: 'by the', path: ['W', 'X', 'R', 'G'], span: ['W', 'G'], k: 1.03, needs: 'va-rg' } } },
    { route: 'palmetto', kind: 'ld', def: 'A', opts: { A: { name: 'A-Line', word: 'by the', path: ['W', 'X', 'R', 'P', 'G'], span: ['W', 'G'], k: 1 } } },
    { route: 'silver-meteor', kind: 'ld', def: 'A', opts: { A: { name: 'A-Line', word: 'by the', path: ['W', 'X', 'R', 'P', 'G'], span: ['W', 'G'], k: 1 } } },
    { route: 'floridian', kind: 'ld', def: 'A', opts: { A: { name: 'A-Line', word: 'by the', path: ['W', 'X', 'R', 'P', 'G'], span: ['W', 'G'], k: 1 }, S: { name: 'S-Line', word: 'by the', path: ['W', 'X', 'R', 'G'], span: ['W', 'G'], k: 1.03, needs: 'va-rg' } } },
    { route: 'auto-train', kind: 'ld', def: 'A', opts: { A: { name: 'Lorton', word: 'from', path: ['X', 'R', 'P', 'G'], span: ['X', 'G'], k: 1 } } },
    { route: 'crescent', kind: 'ld', def: 'Y', opts: { Y: { name: 'Lynchburg', word: 'via', path: ['W', 'X', 'Y'], span: ['W', 'Y'], k: 1 } } },
    { route: 'cardinal', kind: 'ld', def: 'Y', opts: { Y: { name: 'Charlottesville', word: 'via', path: ['W', 'X', 'Y'], span: ['W', 'Y'], k: 1 } } }
  ],
  markets: {},
  branchWeight: 0.5, stateWeight: 0.9, recapture: 0, stateCutMeter: -2, ldCutMeter: -1,
  src: ['est', 'Segment ceilings, limits and rider factors are game estimates from Amtrak\'s public timetables, rounded. Owners: CSX owns most of the lines south of Washington, with Virginia (VPRA) owning part of Washington–Richmond; Norfolk Southern owns Petersburg–Norfolk and Alexandria–Roanoke; the North Carolina Railroad owns Raleigh–Charlotte; the two states own the S-Line.']
};
RW.data.corridors = [RW.data.nec, RW.data.empire, RW.data.vanc];

// Virginia after Long Bridge (about 2030): Richmond trains (Staples Mill) grow from 4 toward 11 a day and a
// third Newport News train returns (Axios Richmond, December 2026; VPRA). The game adds the first step:
// four more Richmond round trips and the Newport News train. "apply" is called by the longBridge event.
RW.data.virginia2030 = {
  add: { 'va-richmond': 4, 'va-newport-news': 1 },
  openTurn: 13,                        // Jan to Mar 2030, when the longBridge event comes up and the temporary buses end
  moved: 149791,                       // riders the Newport News trains carry for the Richmond trains until those return (see riders26)
  // slots the construction work windows take away, given back when the bridge opens (games begun with the 2027 timetable)
  back: { 'va-wx': 3, 'va-xr': 3, 'va-rp': 1, 'va-po': 1 },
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
    function over() { if (s.levers.nec) E.necLevers(s, s.levers); var u = E.necUse(s, s.levers); return RW.data.nec.segments.some(function (g) { return u[g.id].total > s.slotCap[g.id] + 1e-6; }); }
    // the new Richmond trains turn at Washington; the ones already running keep their ends
    function atW() {
      if (!s.levers.nec) return;
      var al = s.levers.nec.alloc['va-richmond'] || {};
      E.setAlloc(s, s.levers, 'va-richmond', 'W', (al.W || 0) + V.add['va-richmond']);
      if (s.necEnds) { s.necEnds.alloc = s.necEnds.alloc || {}; s.necEnds.alloc['va-richmond'] = E.clone(s.levers.nec.alloc['va-richmond']); }
    }
    // the Richmond trains are off the timetable during construction (games begun before that was corrected still run them)
    var rv = s.routes.filter(function (x) { return x.id === 'va-richmond'; })[0], np = s.routes.filter(function (x) { return x.id === 'va-newport-news'; })[0];
    if (rv && !rv.active && rv.opensWith) {
      rv.active = true; rv.openedTurn = s.turn; s.levers.routes['va-richmond'] = E.routeLever(rv); s.levers.routes['va-richmond'].rt = 0;
      if (np) np.R0 = Math.max(0, np.R0 - V.moved * s.riderScale);
      Object.keys(V.back).forEach(function (g) { if (s.slotCap[g] !== undefined) s.slotCap[g] += V.back[g]; });
    }
    var start = {}; ['va-richmond', 'va-newport-news'].forEach(function (id) { start[id] = s.levers.routes[id] ? +s.levers.routes[id].rt : 0; });
    add('va-richmond', V.add['va-richmond']);
    if (turnAtWashington) atW();
    else if (over()) { atW(); notes.push('There was no room for more through trains, so the new Richmond trains turn at Washington. Change that on the NEC timetable once you have the slots.'); }
    var added = add('va-newport-news', V.add['va-newport-news']);
    // short of room only for the Newport News train: one Richmond train makes way for it by turning at Washington
    if (added && over() && s.levers.nec) {
      var al0 = E.clone(s.levers.nec.alloc), rw = al0['va-richmond'] || {};
      E.setAlloc(s, s.levers, 'va-richmond', 'W', (rw.W || 0) + V.add['va-newport-news']);
      if (over()) s.levers.nec.alloc = al0;
      else notes.push('One of the Richmond trains turns at Washington to leave room for the Newport News train.');
    }
    if (added && over()) {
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
    // the new bridge doubles the tracks over the Potomac, and Virginia's own track rights carry its new trains south
    if (s.slotCap['va-wx'] !== undefined) s.slotCap['va-wx'] += RW.data.vanc.segments[0].flagAdd.longBridgeDone;
    if (E.corrFit) E.corrFit(s, 'vanc');
    return notes.join(' ');
  }
};
