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
// "improve" is track work on an existing route (addSlots more round trips allowed, addOtp points of on-time performance,
// riderGain; addMiles is the length of track built). "requires": a project id, or a list, that must open first; "hosts" on an
// extension names the owners of the added miles when they differ from the route's.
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
  fund: { pc: 3, lagQ: 2, base: 0.22, usdot: 0.006, approps: 0.006, states: 0.004, shareK: 0.9, shares: [0, 0.2, 0.5], retryQ: 2, min: 0.05, max: 0.9,
    // the long-distance study routes bid for money Congress has already set aside for the network
    ldNetBonus: 0.25 },
  slipChanceQ: 0.05,
  // a second Corridor ID round: routes Amtrak proposed in Connects US that FRA did not select in December 2023
  // ("round2" projects below) stay dormant until the player lobbies FRA and Congress into opening one.
  // Opening a round also restarts a paused program.
  round2: { pc: 12, lagQ: 3, base: 0.25, usdot: 0.008, approps: 0.006, authorizers: 0.008, pausedPenalty: 0.08,
    retryQ: 4, failMeters: { authorizers: -2, usdot: -1 }, okMeters: { states: 3, authorizers: 1 }, min: 0.05, max: 0.85 },
  // the FRA Daily Long-Distance Service Study network ("ldNet" projects below): dormant until Congress funds the
  // study's preferred routes; Amtrak is the sponsor and pays its share from national-network money
  ldNet: { pc: 15, lagQ: 4, base: 0.25, usdot: 0.006, approps: 0.008, authorizers: 0.008, pausedPenalty: 0,
    retryQ: 4, failMeters: { authorizers: -2, approps: -1 }, okMeters: { authorizers: 2, riders: 2 }, min: 0.05, max: 0.8 },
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
    route: { id: 'front-range', name: 'Colorado Connector', line: 'SS', sponsor: 'Colorado', hosts: { BNSF: 0.9, COMM: 0.1 }, miles: 70, rt: 3, rt0: 3, pools: ['stateCA'], cars: 4, riders25: 250000, otp26: [82, 82] },
    status: 'Voters approved Issue 7A in November 2026 (a 0.333% sales tax from July 2027, plus bonds). Starter service of three round trips, $332M, aims for 2029. The April 2026 BNSF term sheet is not yet binding.',
    src: ['co-7a-kunc', 'front-range-bnsf', 'est'], note: 'Riders are an estimate; the district\'s ridership study covers the full Fort Collins to Pueblo line.' },

  { id: 'inland', name: 'Boston to Springfield via Worcester (Inland Route)', kind: 'new', sponsor: 'Massachusetts', connects: 'Connects US new route (Boston to Albany); Corridor ID',
    equip: 'sponsor', done: ['plan', 'host', 'fund'], opens: 14, build: 0, capital: 0, pace: {},
    route: { id: 'inland', name: 'Inland Route', line: 'SS', sponsor: 'Massachusetts', hosts: { CSX: 0.55, COMM: 0.45 }, miles: 98, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 150000, otp26: [78, 78] },
    status: 'Funded: $108M CRISI (2023), $36.8M for Springfield Union Station, and $130M CRISI (October 2026). Two round trips between Springfield and Worcester are planned by about 2030; Albany to Boston is a 2045 goal.',
    src: ['ma-crisi-130', 'ma-inland', 'est'], note: 'Riders are an estimate.' },

  { id: 'berkshire-flyer', name: 'New York to Pittsfield (Berkshire Flyer, every day)', kind: 'new', addOld: true, hostName: 'CSX', sponsor: 'Massachusetts', connects: 'State pilot made seasonal; Massachusetts rail vision',
    equip: 'none', done: ['plan'], build: 2, capital: 40, pace: { host: 0.05, fund: 0.05 },
    route: { id: 'berkshire-flyer', name: 'Berkshire Flyer', line: 'SS', sponsor: 'Massachusetts', hosts: { COMM: 0.38, AMTK: 0.36, CSX: 0.26 }, miles: 191, rt: 1, rt0: 1, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 60000, otp26: [80, 80] },
    status: 'Runs on summer weekends only, as an Empire Service train extended over CSX from Albany to Pittsfield; it began as a 2022 pilot. A daily train needs CSX\'s agreement and money for track and a layover at Pittsfield.',
    src: ['wiki-berkshire-flyer', 'est'], note: 'Riders, cost and odds are estimates. On the Empire Corridor it uses New York to Albany.' },

  { id: 'scranton', name: 'New York to Scranton', kind: 'new', hostName: 'NJ Transit', sponsor: 'Pennsylvania (PNRRA) and New Jersey', connects: 'Connects US new route; Corridor ID step 2',
    equip: 'sponsor', done: [], build: 12, capital: 1400, planCost: 6, pace: { plan: 0.1, host: 0.04, fund: 0.02 },
    route: { id: 'scranton', name: 'Scranton', line: 'SS', sponsor: 'Pennsylvania and New Jersey', hosts: { COMM: 0.65, SHORT: 0.35 }, miles: 135, rt: 3, rt0: 3, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 452000, otp26: [80, 80] },
    status: 'One of five corridors to reach step 2 of Corridor ID. The service development plan is due about mid-2029. Needs NJ Transit\'s Lackawanna Cutoff and about $1.4B (2021 estimate).',
    src: ['scranton-amtrak', 'scranton-penndot'], note: 'Riders: Amtrak and PNRRA study, 452,000 to 474,000 a year by about 2030.' },

  { id: 's-line', name: 'Raleigh to Richmond (S-Line)', kind: 'new', hostName: 'the two states', sponsor: 'North Carolina and Virginia', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: ['plan', 'host'], build: 20, capital: 2000, pace: { fund: 0.03 },
    route: { id: 's-line', name: 'S-Line', line: 'SS', sponsor: 'North Carolina and Virginia', hosts: { COMM: 0.85, CSX: 0.15 }, miles: 162, rt: 4, rt0: 4, pools: ['stateNC', 'dieselLoco'], cars: 5, riders25: 400000, otp26: [80, 80] },
    status: 'The states own the line. A $1.09B federal grant pays for Raleigh to Wake Forest, opening 2032; $550M of it was released in October 2026. The rest of the corridor to Richmond is unfunded. The states plan three of the four round trips through from Washington to Charlotte and one from Washington to Raleigh, and it opens that way; set each train\'s ends on the Corridors tab (VA–NC).',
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
    route: { id: 'phx-tucson', name: 'Sun Corridor', line: 'SS', sponsor: 'Arizona', hosts: { UP: 1.0 }, miles: 110, rt: 3, rt0: 3, pools: ['stateCA'], cars: 5, riders25: 250000, otp26: [80, 80] },
    status: 'In Corridor ID step 1. Union Pacific owns the line and state leaders are divided on the project.',
    src: ['t4a-cid-pause', 'est'], note: 'Capital and riders are estimates.' },

  { id: 'atl-sav', name: 'Atlanta to Savannah', kind: 'new', sponsor: 'Georgia', connects: 'Connects US new route; Corridor ID',
    equip: 'sponsor', done: [], build: 12, capital: 1500, planCost: 5, pace: { plan: 0.04, host: 0.02, fund: 0.01 },
    route: { id: 'atl-sav', name: 'Atlanta to Savannah', line: 'SS', sponsor: 'Georgia', hosts: { NS: 0.5, CSX: 0.5 }, miles: 250, rt: 3, rt0: 3, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 200000, otp26: [78, 78] },
    status: 'In Corridor ID; no host agreement or construction money.',
    src: ['t4a-cid-pause', 'est'], note: 'Hosts, capital and riders are estimates.' },

  { id: 'long-island', name: 'Northeast Regional to Long Island (Ronkonkoma)', kind: 'new', addOld: true, hostName: 'the Long Island Rail Road (MTA)', sponsor: 'Amtrak and New York', connects: 'Amtrak proposal for Corridor ID',
    equip: 'none', done: [], build: 8, capital: 350, planCost: 4, pace: { plan: 0.06, host: 0.03, fund: 0.02 },
    route: { id: 'long-island', name: 'Long Island Regional', line: 'SS', sponsor: 'Amtrak and New York', hosts: { AMTK: 0.8, COMM: 0.2 }, miles: 275, rt: 3, rt0: 3, pools: ['amfleet1', 'elecLoco'], cars: 7, riders25: 400000, otp26: [78, 78] },
    status: 'Amtrak is preparing a Corridor ID scope for three daily Northeast Regionals from Washington through New York Penn Station to Ronkonkoma, stopping at Jamaica (AirTrain to JFK) and Hicksville over the Long Island Rail Road. It needs the LIRR\'s agreement and room at Penn Station.',
    src: ['li-amtrak', 'est'], note: 'Riders, capital and build time are estimates (a player suggested 340,000 to 675,000 a year; no study figure is public yet). The LIRR Main Line is electrified, so the trains can run under wire.' },
  { id: 'reading', name: 'Philadelphia to Reading via Phoenixville and Pottstown', kind: 'new', addOld: true, hostName: 'Norfolk Southern and SEPTA', sponsor: 'Schuylkill River Passenger Rail Authority (Pennsylvania)', connects: 'Connects US new route; Corridor ID step 2',
    equip: 'sponsor', done: [], build: 12, capital: 800, planCost: 4, pace: { plan: 0.08, host: 0.03, fund: 0.015 },
    route: { id: 'reading', name: 'Schuylkill River (Reading)', line: 'SS', sponsor: 'Pennsylvania (SRPRA)', hosts: { NS: 0.65, COMM: 0.35 }, miles: 62, rt: 6, rt0: 6, pools: ['amfleet1', 'dieselLoco'], cars: 4, riders25: 300000, otp26: [82, 82] },
    status: 'Finished Corridor ID step 1 and is entering step 2, with Amtrak doing the ridership and cost work under a July 2026 agreement. Trains would run over SEPTA\'s Norristown line and Norfolk Southern\'s Harrisburg Line, starting with six round trips.',
    src: ['reading-bctv', 'reading-wiki', 'est'], note: 'Capital is PennDOT\'s estimate of about $800M (the Berks Alliance study found $365M). Riders are an estimate; no study figure is public.' },
  { id: 'midwest-connect', name: 'Chicago to Pittsburgh via Fort Wayne and Columbus (Midwest Connect)', kind: 'new', addOld: true, sponsor: 'Fort Wayne, MORPC (Columbus) and SPC (Pittsburgh)', connects: 'Connects US new route; Corridor ID step 2',
    equip: 'sponsor', done: [], build: 16, capital: 2500, planCost: 8, pace: { plan: 0.04, host: 0.015, fund: 0.008 },
    route: { id: 'midwest-connect', name: 'Midwest Connect', line: 'SS', sponsor: 'Indiana, Ohio and Pennsylvania communities', hosts: { NS: 0.45, CSX: 0.25, SHORT: 0.3 }, miles: 545, rt: 4, rt0: 4, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 571000, otp26: [75, 75] },
    status: 'Finished Corridor ID step 1; local partners put up $650,000 in October 2025 to enter step 2. The 2023 study found four daily 79 mph round trips the most cost-effective start, carrying about 571,000 riders a year (917,000 with six trains at 110 mph). Much of the Fort Wayne to Columbus line would need rebuilding.',
    src: ['midwest-connect', 'est'], note: 'Riders from the 2023 Corridor ID application (four daily round trips at 79 mph). Hosts and capital are estimates.' },
  // North Carolina: the six corridors FRA took into Corridor ID in December 2023 besides Charlotte–Washington (the S-Line)
  { id: 'nc-wilmington', name: 'Raleigh to Wilmington via Goldsboro', kind: 'new', addOld: true, hostName: 'CSX, Norfolk Southern and the state', sponsor: 'North Carolina (NCDOT)', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 12, capital: 810, planCost: 4, pace: { plan: 0.04, host: 0.02, fund: 0.012 },
    route: { id: 'nc-wilmington', name: 'Wilmington', line: 'SS', sponsor: 'North Carolina', hosts: { CSX: 0.35, NS: 0.35, COMM: 0.3 }, miles: 140, rt: 3, rt0: 3, pools: ['stateNC', 'dieselLoco'], cars: 4, riders25: 245000, otp26: [80, 80] },
    status: 'NCDOT\'s 2024 feasibility study chose the eastern route through Selma and Goldsboro, with up to three round trips and about $810M of work, including 27 miles of missing track between Wallace and Castle Hayne. No construction money yet.',
    src: ['nc-cid', 'nc-senc', 'est'], note: 'Riders are the middle of the study\'s 180,000 to 310,000 a year by 2045. Miles and hosts are estimates.' },
  { id: 'nc-asheville', name: 'Salisbury to Asheville', kind: 'new', addOld: true, sponsor: 'North Carolina (NCDOT)', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 12, capital: 665, planCost: 4, pace: { plan: 0.04, host: 0.015, fund: 0.01 },
    route: { id: 'nc-asheville', name: 'Asheville', line: 'SS', sponsor: 'North Carolina', hosts: { NS: 1.0 }, miles: 139, rt: 2, rt0: 2, pools: ['stateNC', 'dieselLoco'], cars: 4, riders25: 150000, otp26: [78, 78] },
    status: 'NCDOT\'s 2023 study proposed up to three round trips from Salisbury over Norfolk Southern\'s line through Hickory, Morganton and the Old Fort Loops, for about $665M.',
    src: ['nc-cid', 'nc-wnc', 'est'], note: 'The study found about 100,000 local riders a year by 2045 plus many more riding on to Piedmont and Carolinian trains; riders here count some of those. Two round trips is an estimate.' },
  { id: 'nc-winston', name: 'Raleigh to Winston-Salem via Greensboro', kind: 'new', addOld: true, hostName: 'the North Carolina Railroad and Norfolk Southern', sponsor: 'North Carolina (NCDOT)', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 10, capital: 300, planCost: 3, pace: { plan: 0.04, host: 0.02, fund: 0.012 },
    route: { id: 'nc-winston', name: 'Winston-Salem', line: 'SS', sponsor: 'North Carolina', hosts: { COMM: 0.7, NS: 0.3 }, miles: 110, rt: 2, rt0: 2, pools: ['stateNC', 'dieselLoco'], cars: 4, riders25: 150000, otp26: [80, 80] },
    status: 'One of seven North Carolina corridors in Corridor ID: Piedmont-style trains from Raleigh to Greensboro, then on to Winston-Salem, which has had no passenger trains since 1971.',
    src: ['nc-cid', 'est'], note: 'Round trips, riders, miles and capital are estimates; no study figures are public. Its trains share Raleigh–Greensboro with the Piedmont, which the game does not count against the Raleigh–Charlotte segment.' },
  { id: 'nc-fayetteville', name: 'Raleigh to Fayetteville', kind: 'new', addOld: true, hostName: 'CSX and the North Carolina Railroad', sponsor: 'North Carolina (NCDOT)', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 8, capital: 250, planCost: 3, pace: { plan: 0.04, host: 0.02, fund: 0.012 },
    route: { id: 'nc-fayetteville', name: 'Fayetteville', line: 'SS', sponsor: 'North Carolina', hosts: { CSX: 0.6, COMM: 0.4 }, miles: 65, rt: 3, rt0: 3, pools: ['stateNC', 'dieselLoco'], cars: 3, riders25: 120000, otp26: [80, 80] },
    status: 'One of seven North Carolina corridors in Corridor ID: state trains from Raleigh through Selma to Fayetteville and Fort Bragg, which today see only the Florida trains.',
    src: ['nc-cid', 'est'], note: 'Round trips, riders, miles and capital are estimates; no study figures are public.' },
  { id: 'nc-kings-mountain', name: 'Piedmont to Kings Mountain via Gastonia', kind: 'extend', target: 'piedmont', sponsor: 'North Carolina (NCDOT)', connects: 'Corridor ID step 1',
    addMiles: 30, riderGain: 0.08, equip: 'sponsor', done: [], build: 8, capital: 200, planCost: 2, pace: { plan: 0.04, host: 0.02, fund: 0.012 },
    status: 'One of seven North Carolina corridors in Corridor ID: extending Piedmont trains west of Charlotte over Norfolk Southern to Gastonia and Kings Mountain.',
    src: ['nc-cid', 'est'], note: 'Miles, rider gain and capital are estimates. Older saves, where the Piedmont is still part of the Carolinian and Piedmont, cannot build it.' },
  { id: 'atl-clt', name: 'Atlanta to Charlotte high-speed rail', kind: 'new', addOld: true, hostName: 'the landowners along a new line', sponsor: 'Georgia and North Carolina', connects: 'Corridor ID step 1 (Southeast High Speed Rail)',
    equip: 'sponsor', done: [], build: 40, capital: 15000, planCost: 12, pace: { plan: 0.02, host: 0.03, fund: 0.002 },
    route: { id: 'atl-clt', name: 'Atlanta–Charlotte', line: 'SS', sponsor: 'Georgia and North Carolina', hosts: { AMTK: 1.0 }, miles: 274, rt: 12, rt0: 12, pools: ['stateNC', 'dieselLoco'], cars: 8, riders25: 3000000, otp26: [92, 92] },
    status: 'Georgia\'s 2021 Tier 1 study chose a new 274-mile Greenfield line from Charlotte Gateway Station to Atlanta\'s airport, built for up to 220 mph: about two hours end to end, and more than 6 million riders a year by 2050. A Tier 2 study and almost all of the money are still to come.',
    src: ['atl-clt-hsr', 'nc-cid', 'est'], note: 'Capital, round trips and opening-year riders are estimates (the 6 million is the 2050 forecast). Running on its own new track, it needs no freight host, only land.' },
  { id: 'hiawatha-west', name: 'Hiawatha West: Chicago to Madison via Milwaukee', kind: 'new', addOld: true, hostName: 'CPKC and the Wisconsin and Southern', sponsor: 'Wisconsin (WisDOT)', connects: 'CRISI grant, October 2026',
    equip: 'sponsor', done: ['fund'], build: 10, capital: 273, planCost: 2, pace: { plan: 0.05, host: 0.03, fund: 0.02 },
    route: { id: 'hiawatha-west', name: 'Hiawatha West (Madison)', line: 'SS', sponsor: 'Wisconsin and Illinois', hosts: { CPKC: 0.63, COMM: 0.37 }, miles: 165, rt: 2, rt0: 2, pools: ['state'], cars: 5, riders25: 260000, otp26: [85, 85] },
    status: 'Two of the seven daily Hiawatha round trips would run on from Milwaukee to Madison, with new stops at Pewaukee and Watertown, about three and a half hours from Chicago. FRA awarded a $218M CRISI grant in October 2026 toward the $273M cost; Wisconsin pays the rest and about $2.5M a year to run it. Amtrak calls 2029 the best case for opening.',
    src: ['hiawatha-west', 'hiawatha-west-wkow', 'est'], note: 'The 260,000 added trips a year are Amtrak\'s forecast. Funding is already won; planning and the host agreement are not done. The host split (CPKC to Watertown, the state-owned line west of it) is an estimate.' },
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
    src: ['ld-study', 'est'], note: 'Host-improvement cost is an estimate.' },

  { id: 'commonwealth', name: 'Newport News to Christiansburg via Richmond and Roanoke (Commonwealth Corridor)', kind: 'new', sponsor: 'Virginia (VPRA)', connects: 'Corridor ID',
    equip: 'sponsor', done: [], build: 12, capital: 420, planCost: 4, pace: { plan: 0.05, host: 0.02, fund: 0.03 },
    route: { id: 'commonwealth', name: 'Commonwealth Corridor', line: 'SS', sponsor: 'Virginia', hosts: { CSX: 0.25, SHORT: 0.3, NS: 0.45 }, miles: 330, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 4, riders25: 177000, otp26: [78, 78] },
    status: 'An east-west line across Virginia linking Hampton Roads, Richmond, Charlottesville, Roanoke and the New River Valley. Virginia\'s 2021 feasibility study put the starting infrastructure at $416.5M (2030 dollars) and riders at about 177,000 a year by 2040; FRA selected it for Corridor ID. CSX and Norfolk Southern have not agreed to it.',
    src: ['va-commonwealth', 'cid-pipeline', 'est'], note: 'Round trips, route-miles and hosts are estimates.' },

  // appears only if Florida agrees to fund corridor trains after Amtrak buys trackage rights on the failed
  // private operator's Orlando to Miami line (the privateOpTrack event)
  { id: 'fl-corridor', name: 'Miami to Orlando corridor (Florida-funded)', kind: 'new', sponsor: 'Florida', connects: 'Game event: trackage rights on the failed operator\'s line',
    unlockFlag: 'floridaCorridor', dormantWhy: 'Opens only if Florida agrees to fund corridor trains on the Orlando to Miami line.',
    equip: 'sponsor', done: ['plan', 'host', 'fund'], build: 4, capital: 0, pace: {},
    route: { id: 'fl-corridor', name: 'Miami to Orlando', line: 'SS', sponsor: 'Florida', hosts: { SHORT: 0.85, COMM: 0.15 }, miles: 235, rt: 4, rt0: 4, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 500000, otp26: [85, 85], slotCap0: 16, noUpg: { sidings: 1, double: 1, speed: 1 }, noUpgWhy: 'The line was built for 110 to 125 mph and is mostly double track already.' },
    status: 'Florida has agreed to pay for corridor trains on the fast, mostly double-tracked line Amtrak now has rights to. Florida buys the cars; service starts once crews are qualified and stations are ready.',
    src: ['est'], note: 'Riders, round trips and hosts are game estimates for a line like Brightline\'s Miami to Orlando route. The line\'s agreement allows 16 round trips without a new capacity deal.' },

  { id: 'va-bristol', name: 'Northeast Regional to Bristol (beyond Christiansburg)', kind: 'extend', target: 'va-roanoke', requires: 'nrv', sponsor: 'Virginia (VPRA)', connects: 'Corridor ID (Washington to Bristol)',
    addMiles: 115, riderGain: 0.04, equip: 'sponsor', done: [], build: 12, capital: 535, planCost: 3, pace: { plan: 0.04, host: 0.02, fund: 0.01 },
    status: 'Virginia\'s 2021 Bristol Extension Study found one daily round trip would carry 9,700 to 15,500 riders a year in 2030 and cost $535M to $1.5B to build (the high end with a tunnel), on Norfolk Southern. It can start only once the Christiansburg extension is open.',
    src: ['va-bristol', 'cid-pipeline', 'est'], note: 'Added miles are an estimate; the cost is the study\'s low end.' },

  // ---- Connects US routes FRA did not select for Corridor ID (December 2023). Dormant until a second round opens.
  { id: 'la-vegas', name: 'Los Angeles to Las Vegas', kind: 'new', round2: true, sponsor: 'Nevada and California', connects: 'Connects US new route; not selected for Corridor ID',
    equip: 'sponsor', done: [], build: 12, capital: 1200, planCost: 6, pace: { plan: 0.03, host: 0.01, fund: 0.01 },
    route: { id: 'la-vegas', name: 'Las Vegas corridor', line: 'SS', sponsor: 'Nevada and California', hosts: { UP: 0.75, BNSF: 0.1, COMM: 0.15 }, miles: 330, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 6, riders25: 300000, otp26: [72, 72] },
    status: 'Connects US proposed two daily round trips on Union Pacific\'s line through Cajon Pass and Barstow. Corridor ID selected only the separate Brightline West high-speed line, so this conventional service has no sponsor plan.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Route-miles, riders and capital are estimates. Amtrak\'s Desert Wind ran this way until 1997.' },

  { id: 'la-phx', name: 'Los Angeles to Phoenix', kind: 'new', round2: true, sponsor: 'Arizona and California', connects: 'Connects US new route; not selected for Corridor ID',
    equip: 'sponsor', done: [], build: 12, capital: 1000, planCost: 5, pace: { plan: 0.02, host: 0.01, fund: 0.01 },
    route: { id: 'la-phx', name: 'Los Angeles to Phoenix', line: 'SS', sponsor: 'Arizona and California', hosts: { UP: 0.85, COMM: 0.15 }, miles: 400, rt: 1, rt0: 1, pools: ['amfleet1', 'dieselLoco'], cars: 6, riders25: 150000, otp26: [72, 72] },
    status: 'Connects US proposed one daytime round trip. Corridor ID took Phoenix to Tucson but not the Los Angeles link; today only the Sunset Limited stops near Phoenix, at Maricopa.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Route-miles, riders and capital are estimates.' },

  { id: 'tx-i35', name: 'San Antonio to Dallas and Fort Worth via Austin', kind: 'new', round2: true, sponsor: 'Texas', connects: 'Connects US new route (Texas Triangle); not selected for Corridor ID',
    equip: 'sponsor', done: [], build: 10, capital: 700, planCost: 5, pace: { plan: 0.02, host: 0.01, fund: 0.005 },
    route: { id: 'tx-i35', name: 'I-35 corridor', line: 'SS', sponsor: 'Texas', hosts: { UP: 0.9, COMM: 0.1 }, miles: 300, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 350000, otp26: [72, 72] },
    status: 'Connects US proposed two round trips on top of the Texas Eagle. Corridor ID took Houston to Dallas and Houston to San Antonio, but not this leg of the triangle.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Riders and capital are estimates. Union Pacific\'s line is busy with freight.' },

  { id: 'rockford', name: 'Chicago to Rockford', kind: 'new', round2: true, sponsor: 'Illinois', connects: 'Connects US new route; not selected for Corridor ID',
    equip: 'sponsor', done: [], build: 8, capital: 300, planCost: 3, pace: { plan: 0.05, host: 0.03, fund: 0.03 },
    route: { id: 'rockford', name: 'Rockford', line: 'SS', sponsor: 'Illinois', hosts: { COMM: 0.5, UP: 0.5 }, miles: 90, rt: 2, rt0: 2, pools: ['state'], cars: 4, riders25: 150000, otp26: [80, 80] },
    status: 'Illinois\'s 2019 capital plan set money aside for Rockford service, but the project stalled and was not entered in Corridor ID.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Hosts, riders and capital are estimates; the game treats the 2019 money as no longer available.' },

  { id: 'chi-cin', name: 'Chicago to Cincinnati via Indianapolis', kind: 'new', round2: true, sponsor: 'Indiana and Ohio', connects: 'Connects US new route; not selected for Corridor ID',
    equip: 'sponsor', done: [], build: 12, capital: 1100, planCost: 5, pace: { plan: 0.03, host: 0.015, fund: 0.01 },
    route: { id: 'chi-cin', name: 'Chicago to Cincinnati', line: 'SS', sponsor: 'Indiana and Ohio', hosts: { CSX: 0.7, NS: 0.15, COMM: 0.15 }, miles: 300, rt: 4, rt0: 4, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 400000, otp26: [75, 75] },
    status: 'Connects US proposed four round trips. Corridor ID took Chicago to Indianapolis but not the run on to Cincinnati, which today sees only the Cardinal in the middle of the night.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Riders and capital are estimates.' },

  { id: 'nh-capitol', name: 'Boston to Concord via Manchester', kind: 'new', round2: true, sponsor: 'New Hampshire', connects: 'Connects US new route; not selected for Corridor ID',
    equip: 'sponsor', done: [], build: 8, capital: 400, planCost: 3, pace: { plan: 0.03, host: 0.02, fund: 0.005 },
    route: { id: 'nh-capitol', name: 'New Hampshire Capitol Corridor', line: 'SS', sponsor: 'New Hampshire', hosts: { COMM: 0.35, CSX: 0.65 }, miles: 73, rt: 5, rt0: 5, pools: ['amfleet1', 'dieselLoco'], cars: 4, riders25: 250000, otp26: [82, 82] },
    status: 'Connects US proposed five round trips. New Hampshire studied the line, but state leaders have not backed it and no one applied to Corridor ID.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Riders and capital are estimates. The line runs over the MBTA Lowell Line and the former Pan Am route that CSX bought in 2022.' },

  { id: 'allentown', name: 'New York to Allentown', kind: 'new', round2: true, hostName: 'Norfolk Southern and NJ Transit', sponsor: 'Pennsylvania and New Jersey', connects: 'Connects US new route; not selected for Corridor ID',
    equip: 'sponsor', done: [], build: 10, capital: 600, planCost: 4, pace: { plan: 0.03, host: 0.015, fund: 0.01 },
    route: { id: 'allentown', name: 'Lehigh Valley', line: 'SS', sponsor: 'Pennsylvania and New Jersey', hosts: { NS: 0.45, COMM: 0.55 }, miles: 90, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 250000, otp26: [80, 80] },
    status: 'Connects US proposed two round trips. Scranton and Reading are in Corridor ID but Allentown is not. It needs Norfolk Southern\'s line and NJ Transit\'s Raritan Valley Line.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Riders and capital are estimates.' },

  { id: 'pgh-cle', name: 'Pennsylvanian to Cleveland', kind: 'extend', round2: true, target: 'pennsylvanian', sponsor: 'Ohio and Pennsylvania', connects: 'Connects US new route; not selected for Corridor ID',
    addMiles: 135, riderGain: 0.15, equip: 'sponsor', done: [], build: 6, capital: 250, planCost: 3, pace: { plan: 0.03, host: 0.02, fund: 0.01 },
    status: 'Connects US proposed running a Pennsylvanian through to Cleveland over Norfolk Southern. Corridor ID took a separate Chicago to Pittsburgh corridor via Columbus, but not this link.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Rider gain and capital are estimates.' },

  { id: 'atl-mgm', name: 'Atlanta to Montgomery', kind: 'new', round2: true, sponsor: 'Georgia and Alabama', connects: 'Connects US new route; not selected for Corridor ID',
    equip: 'sponsor', done: [], build: 12, capital: 800, planCost: 4, pace: { plan: 0.02, host: 0.01, fund: 0.005 },
    route: { id: 'atl-mgm', name: 'Atlanta to Montgomery', line: 'SS', sponsor: 'Georgia and Alabama', hosts: { CSX: 0.9, NS: 0.1 }, miles: 175, rt: 3, rt0: 3, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 200000, otp26: [76, 76] },
    status: 'Connects US proposed three round trips. Neither state entered it in Corridor ID; Montgomery has had no passenger trains since 1995.',
    src: ['connects-vision', 'cid-pipeline', 'est'], note: 'Hosts, riders and capital are estimates.' },

  // ---- FRA Daily Long-Distance Service Study (2025): the preferred routes not already in the game. Dormant until
  // Congress funds the network. Capital is the study's 2025 cost less rolling stock (the trains draw on Amtrak's own
  // long-distance pools, so the cars come from the Equipment tab). The study gives no per-route ridership in the
  // sources found, so riders are game estimates scaled from today's trains and the study's route scores.
  { id: 'pioneer', name: 'Pioneer (Seattle to Denver via Portland, Boise and Salt Lake City)', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 2800, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'pioneer', name: 'Pioneer', line: 'LD', sponsor: null, hosts: { UP: 0.85, BNSF: 0.1, COMM: 0.05 }, miles: 1650, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 200000, otp26: [66, 66],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Pioneer, which Amtrak ran from 1977 until 1997. The study scored it 7 of 15. Boise has had no passenger trains since it ended. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'desert-wind', name: 'Desert Wind (Los Angeles to Denver via Las Vegas and Salt Lake City)', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 2900, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'desert-wind', name: 'Desert Wind', line: 'LD', sponsor: null, hosts: { UP: 0.9, BNSF: 0.05, COMM: 0.05 }, miles: 1350, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 260000, otp26: [66, 66],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Desert Wind, which ran from 1979 until 1997. The study scored it 8 of 15. It is a daily long-distance train, separate from the shorter Las Vegas corridor in the Connects US list. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'chi-miami', name: 'Chicago to Miami via Nashville and Atlanta', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 3600, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'chi-miami', name: 'Chicago to Miami', line: 'LD', sponsor: null, hosts: { CSX: 0.6, NS: 0.25, SHORT: 0.1, COMM: 0.05 }, miles: 1900, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 350000, otp26: [62, 62],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'The route of the first Floridian (1971 to 1979). The study scored it 11 of 15, second only to Houston to New York; Nashville and Atlanta would gain direct service to Chicago. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'dal-nyc', name: 'Dallas to New York via St. Louis, Columbus and Pittsburgh', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 4100, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'dal-nyc', name: 'Dallas to New York', line: 'LD', sponsor: null, hosts: { NS: 0.45, UP: 0.2, CSX: 0.15, BNSF: 0.1, AMTK: 0.1 }, miles: 1850, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 300000, otp26: [62, 62],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Revives much of the National Limited (ended 1979). The study scored it 10 of 15; its track work, about $3.1B, is one of the two largest track items in the study. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'dal-miami', name: 'Dallas to Miami via Shreveport, Mobile and Tallahassee', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 3200, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'dal-miami', name: 'Dallas to Miami', line: 'LD', sponsor: null, hosts: { CSX: 0.4, NS: 0.25, UP: 0.15, CPKC: 0.1, SHORT: 0.1 }, miles: 1600, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 220000, otp26: [62, 62],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Restores long-distance trains along the Gulf Coast, gone since Hurricane Katrina in 2005, and the Shreveport line of the old Louisiana Eagle. The study scored it 8 of 15. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'den-hou', name: 'Denver to Houston via Amarillo and Fort Worth', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 2600, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'den-hou', name: 'Texas Zephyr', line: 'LD', sponsor: null, hosts: { BNSF: 0.85, UP: 0.1, COMM: 0.05 }, miles: 1150, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 220000, otp26: [68, 68],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Revives the Texas Zephyr (ended 1967) south of Denver. The study scored it 9 of 15. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'phx-msp', name: 'Phoenix to Minneapolis via Flagstaff, Kansas City and Des Moines', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 3800, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'phx-msp', name: 'Phoenix to Minneapolis', line: 'LD', sponsor: null, hosts: { BNSF: 0.8, UP: 0.1, SHORT: 0.1 }, miles: 2000, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 250000, otp26: [66, 66],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'A new pairing with no historic train; Phoenix is served today only at Maricopa, 35 miles away. The study scored it 10 of 15. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'sat-msp', name: 'San Antonio to Minneapolis via Fort Worth, Oklahoma City and Kansas City', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 3000, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'sat-msp', name: 'San Antonio to Minneapolis', line: 'LD', sponsor: null, hosts: { BNSF: 0.45, UP: 0.35, CPKC: 0.1, SHORT: 0.1 }, miles: 1400, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 230000, otp26: [66, 66],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Follows parts of the Texas Chief and the North Star. The study scored it 8 of 15. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'sf-dal', name: 'San Francisco to Dallas via Bakersfield, Barstow and El Paso', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 3700, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'sf-dal', name: 'San Francisco to Dallas', line: 'LD', sponsor: null, hosts: { UP: 0.55, BNSF: 0.4, COMM: 0.05 }, miles: 1900, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 220000, otp26: [64, 64],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Combines parts of the San Francisco Chief and the Sunset Limited, giving the San Joaquin Valley its first long-distance train in decades. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'det-nola', name: 'Detroit to New Orleans via Cincinnati, Louisville and Birmingham', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 2700, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'det-nola', name: 'Detroit to New Orleans', line: 'LD', sponsor: null, hosts: { CSX: 0.6, NS: 0.3, SHORT: 0.05, COMM: 0.05 }, miles: 1150, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 280000, otp26: [62, 62],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Follows the Pan American and the Floridian\'s northern leg. The study scored it 10 of 15; Cincinnati and Louisville would gain daytime trains. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'dal-atl', name: 'Dallas to Atlanta via Shreveport, Meridian and Birmingham', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 1350, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'dal-atl', name: 'Dallas to Atlanta', line: 'LD', sponsor: null, hosts: { NS: 0.6, UP: 0.25, CPKC: 0.15 }, miles: 855, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 180000, otp26: [66, 66],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'A new pairing. At 855 miles and about $1.7B it is the shortest and cheapest route in the study, which scored it 8 of 15. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'den-msp', name: 'Denver to Minneapolis via Cheyenne and South Dakota', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 5700, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'den-msp', name: 'Denver to Minneapolis', line: 'LD', sponsor: null, hosts: { BNSF: 0.55, CPKC: 0.3, SHORT: 0.15 }, miles: 1050, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 150000, otp26: [66, 66],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'The study\'s most expensive route (about $7.15B), largely because South Dakota\'s lines would need rebuilding; South Dakota and Wyoming are the only states in the lower 48 with no Amtrak service. Scored 8 of 15. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  { id: 'elp-bil', name: 'El Paso to Billings via Albuquerque, Denver and Casper', kind: 'new', ldNet: true, sponsor: 'Amtrak', connects: 'FRA Daily Long-Distance Service Study preferred route (2025)',
    equip: 'none', done: ['plan'], build: 12, capital: 3000, pace: { host: 0.01, fund: 0.01 },
    route: { id: 'elp-bil', name: 'Rocky Mountain Flyer', line: 'LD', sponsor: null, hosts: { BNSF: 0.85, UP: 0.1, COMM: 0.05 }, miles: 1350, rt: 1, rt0: 1, pools: [], family: 'single', families: ['single', 'bilevel'], coaches: 3, sleepers: 2, cars: 7, riders25: 150000, otp26: [66, 66],
      season: [0.24, 0.2, 0.28, 0.28], seasonNote: 'Estimate: typical long-distance summer peak' },
    status: 'Revives the north-south Front Range line studied as the Rocky Mountain Flyer, giving Wyoming its first passenger trains since 1997. The study scored it 6 of 15, the lowest of the preferred routes. Daily service; the study counts as its service plan.',
    src: ['ld-study', 'ld-study-costs', 'ld-study-rank', 'est'], note: 'Riders, route-miles, hosts and OTP are estimates. Capital is the study\'s cost less about 20% for rolling stock, rounded.' },

  // ---- December 26: Corridor ID projects players found missing. Figures marked "est" have no published source yet.
  { id: 'cle-det', name: 'Cleveland to Detroit via Toledo', kind: 'new', addOld: true, sponsor: 'Ohio (ORDC) and Michigan', connects: 'Connects US new route; Corridor ID step 1',
    equip: 'sponsor', done: [], build: 12, capital: 500, planCost: 4, pace: { plan: 0.035, host: 0.02, fund: 0.012 },
    route: { id: 'cle-det', name: 'Cleveland–Detroit', line: 'SS', sponsor: 'Ohio and Michigan', hosts: { NS: 0.65, CN: 0.35 }, miles: 170, rt: 3, rt0: 3, pools: ['state'], cars: 5, riders25: 188000, otp26: [80, 80] },
    status: 'The Ohio Rail Development Commission is the Corridor ID sponsor. Toledo has only overnight trains today, and Detroit has none to the east.',
    src: ['ohio-rail-facts', 'cid-summaries', 'cid-status-2026', 'est'], note: 'The 188,000 riders are the Ohio trips a year in a Rail Passengers Association projection. Round trips, capital, miles and hosts are estimates.' },
  { id: 'atl-mem', name: 'Atlanta to Memphis via Chattanooga and Nashville', kind: 'new', addOld: true, sponsor: 'Chattanooga, with Georgia and Tennessee cities', connects: 'Connects US new route (Atlanta to Nashville); Corridor ID step 1',
    equip: 'sponsor', done: [], build: 14, capital: 1200, planCost: 6, pace: { plan: 0.035, host: 0.01, fund: 0.008 },
    route: { id: 'atl-mem', name: 'Atlanta–Nashville–Memphis', line: 'SS', sponsor: 'Tennessee and Georgia', hosts: { CSX: 1.0 }, miles: 520, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 160000, otp26: [72, 72] },
    status: 'The City of Chattanooga leads the Corridor ID work with Atlanta, Nashville and Memphis. Tennessee\'s advisory commission ranked Nashville–Chattanooga–Atlanta first among the state\'s passenger rail options in 2023, and Memphis–Nashville second.',
    src: ['tn-tacir', 'atl-nash-wiki', 'cid-summaries', 'est'], note: 'Two round trips and 280 miles to Nashville are published; the riders, capital and the Memphis leg are estimates.' },
  { id: 'i20', name: 'Fort Worth to Meridian via Dallas, Shreveport and Jackson (I-20 corridor)', kind: 'new', addOld: true, sponsor: 'Southern Rail Commission', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 14, capital: 900, planCost: 5, pace: { plan: 0.035, host: 0.02, fund: 0.01 },
    route: { id: 'i20', name: 'I-20 Corridor', line: 'SS', sponsor: 'Texas, Louisiana and Mississippi', hosts: { CPKC: 0.6, UP: 0.35, COMM: 0.05 }, miles: 535, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 276000, otp26: [74, 74] },
    status: 'Corridor ID covers Dallas to Meridian, Mississippi, where riders can change to the Crescent for Birmingham and Atlanta. Stops would include Longview, Marshall, Shreveport, Ruston, Monroe, Vicksburg and Jackson.',
    src: ['i20-rpa', 'src-i20', 'cid-summaries', 'est'], note: 'The 276,000 riders are the Rail Passengers Association\'s estimate for a daily Crescent section between Meridian and Fort Worth. Round trips, capital, miles and hosts are estimates. FRA\'s separate long-distance study route runs through from Dallas to Atlanta.' },
  { id: 'chi-lvl', name: 'Chicago to Louisville via Indianapolis', kind: 'new', addOld: true, hostName: 'CSX and the Louisville and Indiana', sponsor: 'Louisville region (KIPDA) and Indiana', connects: 'Connects US new route; Corridor ID step 1',
    equip: 'sponsor', done: [], build: 14, capital: 900, planCost: 5, pace: { plan: 0.035, host: 0.02, fund: 0.01 },
    route: { id: 'chi-lvl', name: 'Chicago–Louisville', line: 'SS', sponsor: 'Indiana and Kentucky', hosts: { CSX: 0.5, SHORT: 0.34, COMM: 0.16 }, miles: 313, rt: 4, rt0: 4, pools: ['state'], cars: 5, riders25: 380000, otp26: [76, 76] },
    status: 'Two Corridor ID entries meet at Indianapolis: Louisville to Indianapolis, 107 miles over the Louisville and Indiana Railroad (no passenger trains since the early 2000s), and Indiana\'s Chicago corridor. Track good for 60 mph today would be rebuilt for 79.',
    src: ['kipda-cid', 'cid-summaries', 'cid-status-2026', 'est'], note: 'Miles and Amtrak\'s goal of four round trips are published; riders, capital and the host split are estimates.' },
  { id: 'eau-claire', name: 'Eau Claire to the Twin Cities', kind: 'new', addOld: true, sponsor: 'Eau Claire County and western Wisconsin', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 10, capital: 400, planCost: 3, pace: { plan: 0.045, host: 0.02, fund: 0.012 },
    route: { id: 'eau-claire', name: 'Eau Claire–Twin Cities', line: 'SS', sponsor: 'Wisconsin and Minnesota', hosts: { UP: 1.0 }, miles: 86, rt: 4, rt0: 4, pools: ['state'], cars: 4, riders25: 300000, otp26: [84, 84] },
    status: 'Four round trips a day over Union Pacific between Eau Claire and St. Paul, with stops such as Menomonie and Hudson, in about an hour and a half.',
    src: ['eau-claire-app', 'eau-claire-wpr', 'cid-summaries', 'est'], note: 'Round trips and miles are from the Corridor ID application. The riders (nearly 300,000) and $400M are older Minnesota DOT figures; local planners have since said $100M to $250M.' },
  { id: 'mke-msp', name: 'Milwaukee to the Twin Cities via Madison and Eau Claire', kind: 'new', addOld: true, requires: ['hiawatha-west', 'eau-claire'], sponsor: 'Wisconsin (WisDOT)', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 14, capital: 1000, planCost: 5, pace: { plan: 0.035, host: 0.015, fund: 0.01 },
    route: { id: 'mke-msp', name: 'Milwaukee–Madison–Twin Cities', line: 'SS', sponsor: 'Wisconsin and Minnesota', hosts: { UP: 0.6, COMM: 0.25, CPKC: 0.15 }, miles: 350, rt: 2, rt0: 2, pools: ['state'], cars: 5, riders25: 280000, otp26: [78, 78] },
    status: 'Fills the gap between Madison and Eau Claire, so trains can run from Milwaukee to the Twin Cities by way of both. In this game it waits for Hiawatha West and the Eau Claire line, which build its two ends.',
    src: ['cid-summaries', 'cid-status-2026', 'est'], note: 'No figures are published. Round trips, riders, capital, miles and hosts are estimates.' },
  { id: 'diamond-state', name: 'Diamond State Line: Wilmington to Berlin, Maryland, via Dover', kind: 'new', addOld: true, hostName: 'the Delmarva railroads', sponsor: 'Delaware (Delaware Transit Corporation)', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 12, capital: 360, planCost: 3, pace: { plan: 0.045, host: 0.03, fund: 0.012 },
    route: { id: 'diamond-state', name: 'Diamond State Line', line: 'SS', sponsor: 'Delaware and Maryland', hosts: { SHORT: 0.88, AMTK: 0.12 }, miles: 122, rt: 2, rt0: 2, pools: ['amfleet1', 'dieselLoco'], cars: 4, riders25: 92000, otp26: [84, 84] },
    status: 'Trains down the Delmarva Peninsula through Middletown, Dover and Harrington. The Corridor ID study is still choosing between Newark and Wilmington at the north end, and Salisbury and Berlin (for Ocean City) at the south.',
    src: ['delmarva-2013', 'diamond-scope', 'cid-summaries', 'est'], note: 'Riders and capital are the 2013 Delmarva study\'s: 91,674 a year in 2030 with two trains a day, and $360M to reach Berlin. That study ran the trains through to Washington; hosts and total miles are estimates.' },
  { id: 'green-mountain', name: 'New York to Burlington via Bennington and Manchester (Green Mountain Corridor)', kind: 'new', addOld: true, hostName: 'the Vermont Railway and CPKC', sponsor: 'Vermont (VTrans)', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 12, capital: 300, planCost: 3, pace: { plan: 0.045, host: 0.04, fund: 0.012 },
    route: { id: 'green-mountain', name: 'Green Mountain', line: 'SS', sponsor: 'Vermont', hosts: { SHORT: 0.45, COMM: 0.26, AMTK: 0.24, CPKC: 0.05 }, miles: 300, rt: 1, rt0: 1, pools: ['amfleet1', 'dieselLoco'], cars: 5, riders25: 30000, otp26: [78, 78] },
    status: 'A second western Vermont train beside the Ethan Allen Express, leaving the Hudson line at Albany for Mechanicville, Bennington, Manchester and Rutland. The track south of Rutland needs work first.',
    src: ['cid-summaries', 'vt-rail-plan', 'est'], note: 'The 30,000 riders are net new trips a year, as a player reported from the 2025 Vermont Rail Plan; we have not been able to check the page. Capital, miles and hosts are estimates. On the Empire Corridor it uses New York to Albany.' },
  { id: 'vt-montreal', name: 'Vermonter to Montreal', kind: 'extend', addOld: true, target: 'vermonter', hosts: { CN: 0.65, SHORT: 0.35 }, hostName: 'CN and the New England Central', sponsor: 'Vermont, with Quebec', connects: 'Corridor ID step 1 (Vermonter Corridor)',
    addMiles: 71, riderGain: 0.35, equip: 'sponsor', done: [], build: 8, capital: 150, planCost: 3, pace: { plan: 0.045, host: 0.04, fund: 0.015 },
    status: 'Brings back the old Montrealer\'s last leg from St. Albans. It needs a new or rebuilt East Alburgh bridge (trains cross at 5 mph now; FRA gave up to $3.95M to plan it in August 2026), track work on CN, and a U.S. customs preclearance hall at Montreal Central Station.',
    src: ['vt-montreal', 'cid-summaries', 'vt-rail-plan', 'est'], note: 'The 71 miles are published; the rider gain and capital are estimates.' },
  { id: 'windsor', name: 'Wolverine to Windsor, Ontario', kind: 'extend', addOld: true, target: 'wolverine', hosts: { CPKC: 0.7, SHORT: 0.3 }, hostName: 'CPKC and the Essex Terminal Railway', sponsor: 'Michigan (MDOT)', connects: 'Corridor ID step 1 (Wolverine Corridor)',
    addMiles: 6, riderGain: 0.14, equip: 'none', done: [], build: 6, capital: 84, planCost: 3, pace: { plan: 0.05, host: 0.04, fund: 0.02 },
    status: 'Runs trains through the Detroit River tunnel to meet VIA Rail\'s Toronto trains, with a new station by Michigan Central. Michigan hopes for 2028 or 2029, starting with one round trip a day and perhaps two later.',
    src: ['windsor-chronicle', 'windsor-trains', 'mdot-wolverine', 'est'], note: 'The gain matches the 66,000 riders a year in early projections. Capital adds the $44M track plan (currency not stated) and the $40M station hub. The game sends every Wolverine through; host shares and miles are estimates.' },
  { id: 'hannibal', name: 'Illinois Zephyr and Carl Sandburg to Hannibal, Missouri', kind: 'extend', addOld: true, target: 'il-zephyr', sponsor: 'Missouri (MoDOT)', connects: 'Corridor ID step 1',
    addMiles: 20, riderGain: 0.13, equip: 'none', done: [], build: 6, capital: 40, planCost: 2, pace: { plan: 0.045, host: 0.03, fund: 0.02 },
    status: 'Carries both Chicago to Quincy trains on across the Mississippi to Mark Twain\'s hometown. Hannibal expects to need little more than a small riverfront station.',
    src: ['hannibal-app', 'cid-summaries', 'est'], note: 'The gain matches 19,164 added riders a year, a figure a player reported from Missouri\'s application; we have not been able to open that document. Capital and miles are estimates.' },
  { id: 'st-joseph', name: 'Missouri River Runner to St. Joseph', kind: 'extend', addOld: true, target: 'missouri', hosts: { BNSF: 1.0 }, sponsor: 'Missouri (MoDOT)', connects: 'Corridor ID step 1',
    addMiles: 65, riderGain: 0.335, equip: 'none', done: [], build: 8, capital: 150, planCost: 3, pace: { plan: 0.045, host: 0.025, fund: 0.015 },
    status: 'Takes River Runner trains north from Kansas City, about an hour and a quarter more, on to St. Joseph.',
    src: ['st-joe-app', 'st-joe-kshb', 'cid-summaries', 'est'], note: 'The gain matches 72,688 added riders a year, a figure a player reported from Missouri\'s application; we have not been able to open that document. Capital, miles and host are estimates.' },
  { id: 'coachella', name: 'Los Angeles to Coachella via Riverside and Palm Springs', kind: 'new', addOld: true, sponsor: 'California and Riverside County (RCTC)', connects: 'Corridor ID step 1',
    equip: 'sponsor', done: [], build: 20, capital: 1500, planCost: 8, pace: { plan: 0.03, host: 0.01, fund: 0.006 },
    route: { id: 'coachella', name: 'Coachella Valley', line: 'SS', sponsor: 'California', hosts: { UP: 0.5, BNSF: 0.38, COMM: 0.12 }, miles: 144, rt: 2, rt0: 2, pools: ['stateCA'], cars: 5, riders25: 204000, otp26: [80, 80] },
    status: 'The first environmental study chose a third main track along Union Pacific from Colton to Coachella. California approved $80M for the second study in January 2026, and the county says service may begin by 2040.',
    src: ['coachella-eis', 'coachella-brief', 'cid-summaries', 'est'], note: 'The study plans two round trips a day, not the five sometimes quoted, with 204,107 riders in its first year and 338,540 by 2044. The county says the cost will likely exceed $1.5B. Host shares are estimates.' },
  { id: 'san-ysidro', name: 'Pacific Surfliner to San Ysidro', kind: 'extend', addOld: true, target: 'surfliner', hosts: { COMM: 1.0 }, hostName: 'the San Diego transit agencies', sponsor: 'California (LOSSAN)', connects: 'Corridor ID step 1 (LOSSAN Corridor)',
    addMiles: 16, riderGain: 0.04, equip: 'none', done: [], build: 10, capital: 300, planCost: 4, pace: { plan: 0.035, host: 0.03, fund: 0.01 },
    status: 'Extends trains south from downtown San Diego to the busy border crossing, on a line the trolley and freight trains use now.',
    src: ['cid-summaries', 'cid-status-2026', 'est'], note: 'The extension is in FRA\'s project summary. The rider gain and capital are estimates.' },
  { id: 'lossan-double', name: 'Pacific Surfliner double track in San Diego County', kind: 'improve', addOld: true, target: 'surfliner', hosts: { COMM: 1.0 }, hostName: 'the North County Transit District', sponsor: 'San Diego (SANDAG) and California', connects: 'LOSSAN Corridor',
    addMiles: 15, addSlots: 5, addOtp: 3, riderGain: 0.03, equip: 'none', done: ['host'], build: 24, capital: 1000, planCost: 4, pace: { plan: 0.06, fund: 0.02 },
    status: 'About 45 of the 60 miles between San Diego and the Orange County line have two tracks. Finishing the last 15, including the San Dieguito and Batiquitos lagoon crossings, lets more trains run and ends most waits for trains the other way. SANDAG aims to finish by 2035.',
    src: ['sandag-double', 'est'], note: 'Track miles and the 2035 goal are SANDAG\'s. It gives no cost for this work alone, so the capital, added round trips and reliability gain are estimates. The Del Mar tunnel is a separate project and is not included.' }
];

// where each project is listed on the New routes tab
RW.data.newRouteRegions = [
  ['northeast', 'Northeast', ['inland', 'berkshire-flyer', 'scranton', 'long-island', 'reading', 'nh-capitol', 'allentown', 'diamond-state', 'green-mountain', 'vt-montreal']],
  ['southeast', 'Virginia, the Carolinas and the Southeast', ['nrv', 'va-bristol', 'commonwealth', 's-line', 'nc-wilmington', 'nc-asheville', 'nc-winston', 'nc-fayetteville', 'nc-kings-mountain', 'atl-clt', 'atl-sav', 'atl-mgm', 'atl-mem', 'fl-corridor']],
  ['midwest', 'Midwest', ['quad-cities', 'peoria', 'rockford', 'hiawatha-west', 'eau-claire', 'mke-msp', 'nlx', 'chi-cin', 'chi-lvl', 'midwest-connect', 'three-c', 'cle-det', 'pgh-cle', 'windsor', 'hannibal', 'st-joseph']],
  ['south', 'Texas, the Gulf and the Plains', ['br-nola', 'i20', 'tx-i35', 'hf-newton']],
  ['west', 'California and the West', ['front-range', 'phx-tucson', 'la-vegas', 'la-phx', 'coachella', 'san-ysidro', 'lossan-double']],
  ['long', 'Long distance', ['north-coast', 'daily-cardinal', 'daily-sunset', 'pioneer', 'desert-wind', 'chi-miami', 'dal-nyc', 'dal-miami', 'den-hou', 'phx-msp', 'sat-msp', 'sf-dal', 'det-nola', 'dal-atl', 'den-msp', 'elp-bil']]
];
RW.data.newRouteRegions.forEach(function (g) { RW.data.newRoutes.forEach(function (pj) { if (g[2].indexOf(pj.id) >= 0) pj.region = g[0]; }); });
