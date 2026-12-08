// Right of Way: new routes from Amtrak Connects US (2021) and the FRA Corridor Identification and
// Development program (Corridor ID, December 2023) that grew out of it, each starting where it stood in
// January 2027 (sources at the end of each entry; "est" marks a game estimate, with the reasoning in "note").
//
// A project opens when three gates are passed and construction is done:
//   plan  a finished service development plan (Corridor ID steps 1 to 3, or the state's own study)
//   host  an agreement with the railroad that owns the track
//   fund  the construction money (state, federal grant, or an Amtrak share)
// Gates already passed in January 2027 are listed in "done". Each quarter a gate may pass on its own, at
// the "pace" chance (the sponsor's own momentum); the player can buy or negotiate a gate with the
// initiatives on the New routes tab. "build" is construction time in quarters once all three gates pass;
// "opens" is the announced opening quarter (turn 0 = Jan to Mar 2027) for work already under way.
// capital: construction cost still unfunded in January 2027, $M (what a funding application asks for).
// kind: "new" adds a route (fields in "route", same format as routes.js); "extend" lengthens an existing
// route (addMiles, riderGain at maturity); "daily" lifts a three-day-a-week long-distance train to daily.
// equip: "sponsor" means the sponsor buys the cars it needs as part of the project; "none" means the
// trains draw on Amtrak's own pools.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.newRouteRules = {
  // ridership builds over the first six quarters, from 55% of the mature level
  ramp0: 0.55, rampQ: 6,
  // Corridor ID: FRA paused the program in 2026 while routes are "reevaluated" (big-sky-step1, t4a-cid-pause);
  // the Senate FY27 bill tells FRA to advance corridors, so a restart is likeliest when a fiscal year begins
  paused: true, resumeChanceQ: 0.04, resumeChanceFyStart: 0.2, pausedPlanPace: 0.5, pausedFundPenalty: 0.12,
  plan: { pc: 2, q: 3 },
  // host talks reuse the track-capacity odds for each owner (RW.data.capacity.owner); short lines and
  // commuter owners not listed there use "other"
  host: { pc: 3, other: { chance: 0.6, lagQ: 2, meter: 'states' }, meterSlope: 0.01, offerShare: 0.25, offerBonus: 0.25, failMeter: -2, okMeter: 2, retryQ: 2, min: 0.05, max: 0.9 },
  // federal grant odds: IIJA expired on September 30, 2026, so the base is modest (big-sky-step1)
  fund: { pc: 3, lagQ: 2, base: 0.22, usdot: 0.006, approps: 0.006, states: 0.004, shareK: 0.9, shares: [0, 0.2, 0.5], retryQ: 2, min: 0.05, max: 0.9 },
  slipChanceQ: 0.05,
  openMeters: { states: 2, authorizers: 1 },
  openMetersLD: { authorizers: 3, approps: 1 },
  src: ['est', 'Gate chances, ramp and meter effects are game balance. Ramp-up over about 18 months follows the pattern of recent starts such as the Borealis (2024) and the second Pennsylvanian (2026).']
};

RW.data.newRoutes = [
  { id: 'nrv', name: 'Northeast Regional to Christiansburg (New River Valley)', kind: 'extend', target: 'va-roanoke', sponsor: 'Virginia (VPRA)',
    connects: 'Connects US enhanced route', addMiles: 38, riderGain: 0.15, equip: 'sponsor',
    done: ['plan', 'host', 'fund'], opens: 3, build: 0, capital: 0, pace: {},
    status: 'Under construction since April 2025: a $71.5M station in Christiansburg and track work on Norfolk Southern, $264.5M in all, paid by Virginia. Service is due in late 2027.',
    src: ['nrv-vt', 'nrv-vpra'], note: 'Rider gain is an estimate: the Virginia Tech market is large but the extension is short.' },

  { id: 'quad-cities', name: 'Chicago to Quad Cities (Moline)', kind: 'new', sponsor: 'Illinois', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: ['plan', 'fund'], build: 6, capital: 0, pace: { host: 0.07 },
    route: { id: 'quad-cities', name: 'Quad Cities', line: 'SS', sponsor: 'Illinois', hosts: { BNSF: 0.67, SHORT: 0.33 }, miles: 162, rt: 2, rt0: 2, pools: ['state'], cars: 5, riders25: 165600, otp26: [80, 80] },
    status: 'Funded ($230M and $177M federal since 2010, $225M state in 2019, the rest in 2025). Waiting on final agreements with BNSF and Iowa Interstate and a new track connection at Wyanet; Illinois says service is still several years away.',
    src: ['wiki-quad-cities', 'timeout-quad-cities'], note: 'Riders: Amtrak\'s 2020 to 2025 plan forecast (165,600 a year). OTP is an estimate.' },

  { id: 'peoria', name: 'Chicago to Peoria', kind: 'new', sponsor: 'Illinois', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: ['fund'], build: 8, capital: 0, planCost: 4, pace: { plan: 0.08, host: 0.05 },
    route: { id: 'peoria', name: 'Peoria', line: 'SS', sponsor: 'Illinois', hosts: { COMM: 0.3, SHORT: 0.4, CSX: 0.3 }, miles: 170, rt: 2, rt0: 2, pools: ['state'], cars: 5, riders25: 120000, otp26: [80, 80] },
    status: 'In Corridor ID step 1. Illinois\'s 2026 transit package sets aside up to $476.7M for this route and the Quad Cities together; the alignment is still being studied.',
    src: ['timeout-quad-cities', 'est'], note: 'Route, hosts and riders are estimates: the study has not chosen an alignment.' },

  { id: 'br-nola', name: 'Baton Rouge to New Orleans', kind: 'new', hostName: 'CPKC', sponsor: 'Louisiana', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: ['plan', 'host'], build: 8, capital: 180, pace: { fund: 0.05 },
    route: { id: 'br-nola', name: 'Baton Rouge to New Orleans', line: 'SS', sponsor: 'Louisiana', hosts: { CPKC: 0.85, COMM: 0.15 }, miles: 80, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 4, riders25: 200000, otp26: [82, 82] },
    status: 'About $260M project. Canadian Pacific (now CPKC) committed to the service in 2021, and Louisiana has about $58M plus a $20M RAISE grant; a $200M federal request was turned down.',
    src: ['br-nola-railwayage', 'br-nola-cp', 'est'], note: 'Riders are an estimate for two round trips over 80 miles.' },

  { id: 'front-range', name: 'Denver to Fort Collins (Colorado Connector starter service)', kind: 'new', sponsor: 'Colorado (Front Range Passenger Rail District)', connects: 'Connects US new route (Front Range); Corridor ID',
    equip: 'sponsor', done: ['plan', 'fund'], build: 8, capital: 0, pace: { host: 0.15 },
    route: { id: 'front-range', name: 'Colorado Connector', line: 'SS', sponsor: 'Colorado', hosts: { BNSF: 0.9, COMM: 0.1 }, miles: 70, rt: 3, rt0: 3, pools: ['state'], cars: 4, riders25: 250000, otp26: [82, 82] },
    status: 'Voters approved Issue 7A in November 2026 (a 0.333% sales tax from July 2027, plus bonds). Starter service of three round trips, $332M, aims for 2029. The April 2026 BNSF term sheet is not yet binding.',
    src: ['co-7a-kunc', 'front-range-bnsf', 'est'], note: 'Riders are an estimate; the district\'s ridership study covers the full Fort Collins to Pueblo line.' },

  { id: 'inland', name: 'Boston to Springfield via Worcester (Inland Route)', kind: 'new', sponsor: 'Massachusetts', connects: 'Connects US new route (Boston to Albany); Corridor ID',
    equip: 'sponsor', done: ['plan', 'host', 'fund'], opens: 14, build: 0, capital: 0, pace: {},
    route: { id: 'inland', name: 'Inland Route', line: 'SS', sponsor: 'Massachusetts', hosts: { CSX: 0.55, COMM: 0.45 }, miles: 98, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 150000, otp26: [78, 78] },
    status: 'Funded: $108M CRISI (2023), $36.8M for Springfield Union Station, and $130M CRISI (October 2026). Two round trips between Springfield and Worcester are planned by about 2030; Albany to Boston is a 2045 goal.',
    src: ['ma-crisi-130', 'ma-inland', 'est'], note: 'Riders are an estimate.' },

  { id: 'scranton', name: 'New York to Scranton', kind: 'new', hostName: 'NJ Transit', sponsor: 'Pennsylvania (PNRRA) and New Jersey', connects: 'Connects US new route; Corridor ID step 2',
    equip: 'sponsor', done: [], build: 12, capital: 1400, planCost: 6, pace: { plan: 0.1, host: 0.04, fund: 0.02 },
    route: { id: 'scranton', name: 'Scranton', line: 'SS', sponsor: 'Pennsylvania and New Jersey', hosts: { COMM: 0.65, SHORT: 0.35 }, miles: 135, rt: 3, rt0: 3, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 452000, otp26: [80, 80] },
    status: 'One of five corridors to reach step 2 of Corridor ID. The service development plan is due about mid-2029. Needs NJ Transit\'s Lackawanna Cutoff and about $1.4B (2021 estimate).',
    src: ['scranton-amtrak', 'scranton-penndot'], note: 'Riders: Amtrak and PNRRA study, 452,000 to 474,000 a year by about 2030.' },

  { id: 's-line', name: 'Raleigh to Richmond (S-Line)', kind: 'new', hostName: 'the two states', sponsor: 'North Carolina and Virginia', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: ['plan', 'host'], build: 20, capital: 2000, pace: { fund: 0.03 },
    route: { id: 's-line', name: 'S-Line', line: 'SS', sponsor: 'North Carolina and Virginia', hosts: { COMM: 0.85, CSX: 0.15 }, miles: 162, rt: 4, rt0: 4, pools: ['state', 'dieselLoco'], cars: 5, riders25: 400000, otp26: [80, 80] },
    status: 'The states own the line. A $1.09B federal grant pays for Raleigh to Wake Forest, opening 2032; $550M of it was released in October 2026. The rest of the corridor to Richmond is unfunded.',
    src: ['s-line-usdot', 's-line-ncdot', 'est'], note: 'Capital still needed and riders are estimates.' },

  { id: 'nlx', name: 'Minneapolis to Duluth (Northern Lights Express)', kind: 'new', sponsor: 'Minnesota', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: ['plan'], build: 12, capital: 600, pace: { host: 0.03, fund: 0.015 },
    route: { id: 'nlx', name: 'Northern Lights Express', line: 'SS', sponsor: 'Minnesota', hosts: { BNSF: 1.0 }, miles: 152, rt: 4, rt0: 4, pools: ['state'], cars: 5, riders25: 450000, otp26: [80, 80] },
    status: 'Four round trips planned. Minnesota approved $194.7M in 2023, but the legislature cancelled $77.2M of it in 2025. A BNSF agreement is not signed.',
    src: ['nlx-mn-house', 'nlx-mndot', 'est'], note: 'Capital (about $425M in 2017 dollars, raised for inflation) and riders are estimates.' },

  { id: 'north-coast', name: 'North Coast Hiawatha (Chicago to Seattle via southern Montana)', kind: 'new', sponsor: 'Big Sky Passenger Rail Authority', connects: 'Connects US long-distance study route; Corridor ID',
    equip: 'none', done: [], build: 12, capital: 1500, planCost: 4, pace: { plan: 0.05, host: 0.02, fund: 0.01 },
    route: { id: 'north-coast', name: 'North Coast Hiawatha', line: 'LD', sponsor: null, hosts: { BNSF: 0.85, SHORT: 0.1, COMM: 0.05 }, miles: 2200, rt: 1, rt0: 1, pools: [], family: 'bilevel', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 350000, otp26: [65, 65],
      season: [0.24, 0.18, 0.27, 0.31], seasonNote: 'Estimate: northern-tier summer peak' },
    status: 'Finished Corridor ID step 1 in October 2026 and is waiting for FRA to authorize step 2 (a $3.2M service plan). Uses Amtrak\'s own cars: there is no spare Superliner fleet to run it.',
    src: ['big-sky-step1', 'ld-study', 'est'], note: 'Riders, capital and OTP are estimates, scaled from the Empire Builder.' },

  { id: 'phx-tucson', name: 'Phoenix to Tucson', kind: 'new', sponsor: 'Arizona', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: [], build: 16, capital: 2500, planCost: 5, pace: { plan: 0.02, host: 0.01, fund: 0.01 },
    route: { id: 'phx-tucson', name: 'Sun Corridor', line: 'SS', sponsor: 'Arizona', hosts: { UP: 1.0 }, miles: 110, rt: 3, rt0: 3, pools: ['state'], cars: 5, riders25: 250000, otp26: [80, 80] },
    status: 'In Corridor ID step 1. Union Pacific owns the line and state leaders are divided on the project.',
    src: ['t4a-cid-pause', 'est'], note: 'Capital and riders are estimates.' },

  { id: 'atl-sav', name: 'Atlanta to Savannah', kind: 'new', sponsor: 'Georgia', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: [], build: 12, capital: 1500, planCost: 5, pace: { plan: 0.04, host: 0.02, fund: 0.01 },
    route: { id: 'atl-sav', name: 'Atlanta to Savannah', line: 'SS', sponsor: 'Georgia', hosts: { NS: 0.5, CSX: 0.5 }, miles: 250, rt: 3, rt0: 3, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 200000, otp26: [78, 78] },
    status: 'In Corridor ID; no host agreement or construction money.',
    src: ['t4a-cid-pause', 'est'], note: 'Hosts, capital and riders are estimates.' },

  { id: 'three-c', name: 'Cleveland to Cincinnati via Columbus and Dayton (3C+D)', kind: 'new', sponsor: 'Ohio', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: [], build: 12, capital: 1200, planCost: 5, pace: { plan: 0.03, host: 0.02, fund: 0.01 },
    route: { id: 'three-c', name: '3C+D', line: 'SS', sponsor: 'Ohio', hosts: { CSX: 0.6, NS: 0.4 }, miles: 250, rt: 3, rt0: 3, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 450000, otp26: [78, 78] },
    status: 'In Corridor ID step 1. Ohio has not committed to running it.',
    src: ['t4a-cid-pause', 'est'], note: 'Hosts, capital and riders are estimates.' },

  { id: 'hf-newton', name: 'Heartland Flyer to Newton, Kansas', kind: 'extend', target: 'heartland-flyer', sponsor: 'Kansas and Oklahoma', connects: 'Connects US enhanced route; Corridor ID',
    addMiles: 200, riderGain: 0.5, equip: 'none', done: [], build: 6, capital: 250, planCost: 3, pace: { plan: 0.05, host: 0.03, fund: 0.02 },
    status: 'In Corridor ID with the Kansas DOT as sponsor. The extension would meet the Southwest Chief at Newton.',
    src: ['t4a-cid-pause', 'est'], note: 'Rider gain and capital are estimates. Runs on Amtrak Superliner coaches.' },

  { id: 'daily-cardinal', name: 'Daily Cardinal', kind: 'daily', target: 'cardinal', rt: 1, sponsor: 'Amtrak', connects: 'Amtrak Corridor ID entry; FRA Daily Long-Distance Study',
    equip: 'none', done: ['plan', 'fund'], build: 2, capital: 150, pace: {},
    status: 'Recommended by the FRA Daily Long-Distance Service Study (2025). Needs CSX to agree to four more trains a week, and cars from Amtrak\'s own fleet.',
    src: ['ld-study', 'est'], note: 'Host-improvement cost is an estimate.' },

  { id: 'daily-sunset', name: 'Daily Sunset Limited', kind: 'daily', target: 'sunset-limited', rt: 1, sponsor: 'Amtrak', connects: 'Amtrak Corridor ID entry; FRA Daily Long-Distance Study',
    equip: 'none', done: ['plan', 'fund'], build: 2, capital: 300, pace: {},
    status: 'Recommended by the FRA Daily Long-Distance Service Study. Amtrak and Union Pacific have settled their Sunset Limited dispute; daily service needs UP\'s agreement and cars from Amtrak\'s own fleet.',
    src: ['ld-study', 'est'], note: 'Host-improvement cost is an estimate.' }
];
