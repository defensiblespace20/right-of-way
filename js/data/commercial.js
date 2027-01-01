// Right of Way: equipment compatibility, on-board service, sleeper pricing, track capacity deals,
// stopgap equipment and marketing programs. Dollar figures are $M. Each block carries a src entry;
// "est" means a game estimate, with the reasoning given.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

// ---------- equipment families and compatibility ----------
RW.data.families = {
  "single":  {"name": "Single-level (Amfleet II and Viewliner)", "coach": "amfleet2", "sleeper": "vlSleeper", "support": "vlSupport",
              "coachSeats": 59, "sleeperBerths": 30},
  "bilevel": {"name": "Bilevel (Superliner)", "coach": "slCoach", "sleeper": "slSleeper", "support": "slSupport",
              "coachSeats": 74, "sleeperBerths": 44},
  // six-car dual-mode sets, which Amtrak plans for the Palmetto. They come from the eastern corridors' Amfleet I and Airo
  // pool, carry their own cafe and need no diner or baggage car; the seat gain over Amfleet is in the pool (seatsFactor)
  "airo":    {"name": "Airo (six-car dual-mode sets)", "coach": "amfleet1", "sleeper": null, "support": null,
              "coachSeats": 59, "sleeperBerths": 0, "coaches": 6, "fromTurn": 16, "routes": ["palmetto"]}
};
RW.data.familiesSrc = {"airo": ["airo-types", "wiki-palmetto", "est", "Amtrak plans Airo sets for the Palmetto, the only long-distance train on its list; it has no sleepers. The start in early 2031, after the six-car sets for the corridor routes, is an estimate"]};
RW.data.familySwitch = {"deliveredDip": 0.08, "costOnce": 1.5};
RW.data.compat = [
  {"equipment": "Superliner (bilevel)", "where": "Western long-distance routes, Auto Train, City of New Orleans, Capitol Limited, Floridian, Heartland Flyer, Borealis",
   "not": "Any route into New York Penn or Boston (Silver Meteor, Palmetto, Crescent, Cardinal, Lake Shore Limited, Silver Star)",
   "why": "At 16 ft 2 in, Superliners do not clear the Hudson River tunnels, the Baltimore tunnels or the NEC's overhead wire."},
  {"equipment": "Amfleet II and Viewliner (single-level)", "where": "Any long-distance route",
   "not": "Mixing with Superliners in one train",
   "why": "Floors are at different heights, so a mixed train needs transition cars; the game switches a whole route at a time. Single-level cars carry fewer people per car (59 coach seats against 74; about 30 sleeper berths against 44)."},
  {"equipment": "Acela I and II", "where": "Boston to Washington", "not": "Everywhere else",
   "why": "Electric high-speed trainsets built for the NEC's power and platforms."},
  {"equipment": "ACS-64 electric locomotives", "where": "NEC and Keystone", "not": "Unelectrified routes",
   "why": "Need overhead wire."},
  {"equipment": "Amfleet I and Airo NEC sets", "where": "Northeast Regional and eastern state routes; the Palmetto on Airo from 2031", "not": "Other long-distance trains, Midwest and West",
   "why": "Short-haul coaches with no sleeping or full dining space (the Palmetto is a day train with no sleepers); Airo sets are assigned to eastern corridor contracts."},
  {"equipment": "State-owned fleets", "where": "The owning states' routes", "not": "Other routes",
   "why": "California, Washington, Illinois and partner states own these cars and locomotives."},
  {"equipment": "Stopgap cars (leased commuter coaches, reactivated or used cars)", "where": "Corridor pools (Amfleet I and state fleets)", "not": "Long distance and Acela",
   "why": "Commuter seating, no food service and lower speed ratings."}
];
RW.data.compatSrc = {"compat": ["est", "Clearance limits are widely documented (Superliners are confined to routes west of Chicago and New Orleans plus Washington and Lorton). Capacity per car from typical seating plans (wiki-rolling-stock)"]};

// ---------- sleepers ----------
// ---------- one-time actions aimed at a single group (Dec 17) ----------
// cost: $M operating; now: meter change at once; perQ: meter change each quarter for "quarters"; otpK: extra riders points
// a quarter for each point system OTP is below 80; coolQ: quarters before it can be started again. Game estimates.
RW.data.meterActions = [
  {"id": "laborCommittee", "name": "Set up a joint labor-management safety and training committee", "group": "Leadership", "pc": 2, "cost": 4, "now": {}, "perQ": {"labor": 0.8}, "quarters": 6, "coolQ": 8,
   "describe": "Union and management leaders meet regularly on safety, training and scheduling. Relations improve slowly over a year and a half, without giving anything away at the bargaining table."},
  {"id": "indReview", "name": "Commission an independent review of a troubled program", "group": "Leadership", "pc": 2, "cost": 5, "now": {"riders": -1, "approps": -1}, "perQ": {"oversight": 1.2}, "quarters": 4, "coolQ": 8,
   "describe": "Bring in outside reviewers and publish what they find. The findings embarrass Amtrak at first, but the Inspector General and the oversight committees see a management that fixes its own problems."},
  {"id": "custRecovery", "name": "Start a customer service recovery program", "group": "Sales", "pc": 1, "cost": 10, "now": {}, "perQ": {"riders": 0.6}, "otpK": 0.04, "quarters": 3, "coolQ": 4,
   "describe": "Automatic refunds and credits for long delays, better delay alerts and more station staff when trains are late. Riders forgive more, especially when trains are running late."},
  {"id": "stateSummit", "name": "Host a state partners summit", "group": "Hosts and partners", "pc": 1, "cost": 1, "now": {"states": 2}, "perQ": {}, "quarters": 0, "coolQ": 4,
   "describe": "Bring the state rail directors together on costs, equipment and schedules. Cheap and welcome, but once a year at most."}
];

// ---------- long-distance levers (Dec 17) ----------
// onboard staffing by route: lean, standard or enhanced. All figures are game estimates.
RW.data.ldStaff = {
  "levels": {
    "-1": {"name": "Lean", "cost": -0.035, "sleeperRiders": -0.04, "coachRiders": -0.01, "sleeperYield": 0,
           "describe": "One sleeping car attendant for every two sleepers, and coach attendants shared between cars"},
    "0":  {"name": "Standard", "cost": 0, "sleeperRiders": 0, "coachRiders": 0, "sleeperYield": 0, "describe": "Today's staffing"},
    "1":  {"name": "Enhanced", "cost": 0.02, "sleeperRiders": 0.02, "coachRiders": 0, "sleeperYield": 0.05,
           "describe": "Turndown service, amenity kits and a lounge host"}
  },
  "leanLabor": -3,       // labor meter, once for each route moved to lean staffing
  "src": ["est", "Onboard staffing savings and rider responses are game estimates"]
};
// refresh a family's sleeping cars: capital per car, paid over the build; afterwards sleeper riders pay and ride more
RW.data.sleeperRefresh = {
  "pc": 3, "perCar": 1.5, "buildQ": 4, "yield": 0.08, "riders": 0.03,
  "families": {"single": {"pool": "vlSleeper", "name": "Viewliner sleepers"}, "bilevel": {"pool": "slSleeper", "name": "Superliner sleepers"}},
  "src": ["est", "Refresh cost per car and the fare and rider lift are game estimates"]
};
// states pay part of the added cost of running a three-days-a-week long-distance train every day
RW.data.ldState = {
  "pc": 3, "studyCost": 1, "lagQ": 2, "base": 0.3, "perMeter": 0.008, "min": 0.1, "max": 0.7, "share": 0.35, "states": 2,
  "routes": {
    "cardinal": "Virginia, West Virginia, Kentucky, Ohio, Indiana and Illinois",
    "sunset-limited": "Louisiana, Texas, New Mexico, Arizona and California"
  },
  "src": ["est", "Daily Cardinal and Sunset Limited service has long been urged by the states along both routes and was studied in FRA's long-distance study; the state share and odds are game estimates"]
};

// routes whose riders all ride end to end (no one gets on or off along the way), so seats can't turn over:
// capacity is the seats and berths actually run, times the share that can be sold (a room is not always full)
RW.data.seatCapRoutes = { 'auto-train': { coach: 1, sleeper: 0.8, cv: 0.1 } };   // cv: train-to-train variation in demand (est), in place of the long-distance 0.3
RW.data.sleeper = {
  "riderShareLD": 0.181,       // share of long-distance riders in sleepers
  "revenueShareLD": 0.58,      // share of long-distance ticket revenue from sleepers
  "year": 2024, "old": {"riderShareLD": 0.15, "revenueShareLD": 0.38},   // the year of these shares, and the shares older saves used
  "headroom": 0.97,            // berths in the peak quarter over that quarter's average demand: sleepers sell out
  "cv": 0.3,
  "fareElasticity": -1.0,
  "scarcityYieldMax": 0.15,    // bucket pricing lifts sleeper yield more when trains sell out
  "fareMin": -30, "fareMax": 50,
  "src": {
    "revenueShareLD": ["rpa-ld-2024", "2024: 585,494 sleeper riders at an average fare of $455 and 2,642,074 coach riders at $73, so sleepers earned about 58% of ticket revenue (48.1 cents a mile against 15.8 in coach)"],
    "riderShareLD": ["rpa-ld-2024", "2024: 585,494 of 3,227,649 long-distance riders were in sleepers"],
    "headroom": ["est", "Sleepers sell out in peak seasons; fewer spare berths than coach seats"],
    "fareElasticity": ["est", "Leisure premium product; more price-sensitive than coach"]
  }
};

// ---------- on-board service ----------
// level per route: -1 reduced, 0 standard, +1 enhanced
RW.data.service = {
  // Each route's food service today decides its choices. Level -1 cuts it, 0 is today's, +1 adds to it.
  // none: no food on board (only 0 or +1); cafe: a café car or counter; trad: traditional dining; flex: flexible dining.
  "types": {
    "none": {"name": "No food service", "opts": {"0": "No service", "1": "Add snack cart"},
             "up": {"cost": 0.015, "all": 0.015}},
    "cafe": {"name": "Café", "opts": {"-1": "Eliminate café", "0": "Café", "1": "Add meals in the café"},
             "down": {"cost": -0.02, "all": -0.025}, "up": {"cost": 0.015, "all": 0.015}},
    "trad": {"name": "Traditional dining", "opts": {"-1": "Eliminate dining", "0": "Traditional dining", "1": "Improve dining"},
             "down": {"cost": -0.06, "sleeper": -0.15, "coach": -0.03}, "up": {"cost": 0.0175, "sleeper": 0.035, "coach": 0.0125}},
    "flex": {"name": "Flex dining", "opts": {"-1": "Eliminate dining", "0": "Flex dining", "1": "Improve dining"},
             "down": {"cost": -0.03, "sleeper": -0.08, "coach": -0.01}, "up": {"cost": 0.035, "sleeper": 0.07, "coach": 0.025}}
  },
  "describe": {
    "none": {"1": "One attendant with a snack and drink cart. No equipment changes."},
    "cafe": {"-1": "The café counter closes; the car stays in the train as seating.", "1": "A second attendant and a hot-food menu served from the existing café."},
    "trad": {"-1": "The dining car closes; sleeper meals end and everyone uses the café.", "1": "Longer hours and more dishes cooked on board."},
    "flex": {"-1": "Flex meals for sleeper passengers end; everyone uses the café.", "1": "Traditional dining returns, cooked on board and open to coach passengers."}
  },
  // routes whose food service today differs from their line's default (NEC and state routes: café; long distance: traditional dining)
  "food": {
    "keystone": "none", "hartford": "none", "hiawatha": "none", "gold-runner": "none", "piedmont": "none",
    "palmetto": "cafe",
    "cardinal": "flex", "city-of-new-orleans": "flex", "crescent": "flex", "lake-shore": "flex", "capitol-limited": "flex"
  },
  "upLabel": {"gold-runner": "Reopen café counter"},
  "onboardCrewPerLevel": 0.10,                                               // change in onboard staff needed for the route's share
  // meter push per weighted level a quarter: Congress for NEC and long-distance routes, the states for their own routes
  "approps": -0.08, "states": -0.08, "riders_meter": 0.10,
  "weight": {"NEC": 0.5, "SS": 0.5, "LD": 1.0},
  "src": {
    "food": ["est", "Food service on each route in December 2026, from Travels with Kev's café-car, flex-dining and traditional-dining guides and Amtrak's route pages. Keystone, Hartford Line, Valley Flyer and Hiawatha trains carry no food; Gold Runner café counters are closed; the Piedmont has vending machines; the Palmetto has a café but no dining car"],
    "all": ["est", "Sized so cutting service saves roughly the food and beverage loss Congress has pressed Amtrak to end since the 2015 FAST Act. On state routes the state pays for the change (Section 209). Rider responses are game estimates; improving traditional dining does about half what bringing it back to a flex route does"]
  }
};

// ---------- slot ceilings and track capacity deals ----------
// Routes that run on the same track share one ceiling: slots can go to any of them, and one deal raises it for all.
// state routes that can change the equipment they run on (the first option is today's)
RW.data.baseEquip = {
  "heartland-flyer": {"superliner": {"name": "Superliner coaches", "pools": ["slCoach", "dieselLoco"]}, "single": {"name": "Amfleet I and Airo cars", "pools": ["amfleet1", "dieselLoco"]}},
  "borealis": {"superliner": {"name": "Superliner coaches", "pools": ["slCoach", "dieselLoco"]}, "state": {"name": "Midwest state cars", "pools": ["state"]}}
};
// Cab cars on Amtrak-equipped push-pull corridors. Each route picks how its trains are driven back the other way:
// from a cab car (a Metroliner cab coach, which also carries passengers, or a cab unit, which does not), with a
// second locomotive at the far end, or by turning the whole train at each terminal. Airo sets and state-owned
// fleets have their own cab cars, so as Airo replaces Amfleet I a route needs fewer of these.
// Airo corridor sets by type, and which type fits which route. A route that runs on the NEC and on a line with no
// wire changes engines today (at Washington, New Haven or Harrisburg); a dual-mode set saves that stop, and so does a
// diesel-battery set, which runs on diesel and uses its battery in the Penn Station tunnels (est: no published range for
// that use, and Amtrak plans battery sets only for the Empire routes). Empire trains
// reach Penn Station through a third-rail tunnel: today's P32 dual-modes and the battery sets need no change; other
// types would. Engine-change minutes and the trip-time model are game estimates (src airo-types).
RW.data.airo = {
  types: {
    dual:     { name: 'Dual-mode (diesel and electric)', short: 'Dual-mode', order: 'airoOption', what: 'ALC-42E diesel at one end, a cab car with a pantograph at the other (Amtrak\'s B1 and B2 sets)' },
    battery:  { name: 'Diesel-battery', short: 'Battery', order: 'airoBatteryOption', what: 'diesel plus a battery car for the tunnels into Penn Station (C sets)' },
    diesel:   { name: 'Diesel only', short: 'Diesel', order: 'airoDieselOption', what: 'diesel only, like the Cascades sets (D sets)' },
    electric: { name: 'Electric only (10 cars)', short: 'Electric', order: 'airoElecOption', what: '10 cars with an ACS-64 electric at each end' }
  },
  classes: {
    electric: 'Wired the whole way',
    branch:   'On the NEC and on a line with no wire',
    tunnel:   'Into Penn Station through the third-rail Empire tunnel',
    diesel:   'No wire'
  },
  // native: runs as intended; change: needs an engine change; no: cannot run the route
  fit: {
    electric: { dual: 'native', electric: 'native', battery: 'no', diesel: 'no' },
    branch:   { dual: 'native', electric: 'change', battery: 'native', diesel: 'change' },
    tunnel:   { battery: 'native', dual: 'change', diesel: 'change', electric: 'no' },
    diesel:   { dual: 'native', battery: 'native', diesel: 'native', electric: 'no' }
  },
  // route: [class, where the engine change happens, minutes]; routes not listed have no wire, or are wired if
  // they use electric locomotives
  routes: {
    'vermonter': ['branch', 'New Haven', 15], 'pennsylvanian': ['branch', 'Harrisburg', 15],
    'va-richmond': ['branch', 'Washington', 20], 'va-newport-news': ['branch', 'Washington', 20], 'va-norfolk': ['branch', 'Washington', 20], 'va-roanoke': ['branch', 'Washington', 20],
    'carolinian': ['branch', 'Washington', 20], 'palmetto': ['branch', 'Washington', 20], 'carolinian-piedmont': ['branch', 'Washington', 20],
    'empire-south': ['tunnel', 'Croton-Harmon', 15], 'empire-west': ['tunnel', 'Croton-Harmon', 15], 'maple-leaf': ['tunnel', 'Croton-Harmon', 15],
    'adirondack': ['tunnel', 'Croton-Harmon', 15], 'ethan-allen': ['tunnel', 'Croton-Harmon', 15], 'berkshire-flyer': ['tunnel', 'Croton-Harmon', 15], 'green-mountain': ['tunnel', 'Croton-Harmon', 15]
  },
  // what each class runs today, before any choice is made (Amtrak's plan)
  plan: { electric: 'dual', branch: 'dual', tunnel: 'battery', diesel: 'dual' },
  // Gulf Coast routes: Amtrak has no published plan to run Airo there, so they stay on Amfleet cars
  exclude: ['mardi-gras', 'br-nola'],
  tripMph: 55, maxTimeShare: 0.06
};

RW.data.cabCars = {
  "routes": {"keystone": "metro", "hartford": "metro", "downeaster": "unit"},
  "options": {
    "metro": {"name": "Metroliner cab car", "pool": "cabMetro", "seats": true,
              "describe": "A 1960s Metroliner coach with a driving cab. It carries passengers, so each train needs one fewer Amfleet car, but the cars are old and often in the shop."},
    "unit":  {"name": "Cab unit (NPCU or P42C)", "pool": "cabUnit",
              "describe": "A locomotive shell with no engine, used for baggage. No seats, so every coach comes from the Amfleet pool."},
    "loco":  {"name": "Second locomotive", "cost": 0.03,
              "describe": "A locomotive at each end (top and tail). No cab car needed, but it ties up a locomotive per train and costs about 3% more to run."},
    "turn":  {"name": "Turn the train", "time": 0.03, "otp": -1,
              "describe": "Run the locomotive around or turn the train on a wye at each end. No extra equipment, but trips take about 3% longer and run a little later."}
  },
  "conv": {
    "p42": {"name": "Convert P42s into cab units", "part": "p42c", "fromPool": "dieselLoco", "fromPart": "p42", "batch": 4, "cost": 1.5, "lagQ": 2, "max": 20, "pc": 1,
            "describe": "Strip the engines from four P42 Genesis locomotives and fit them as cab units, as Amtrak began doing in 2024. Takes two quarters; the P42s leave the diesel pool at once."},
    "hhp": {"name": "Convert retired HHP-8s into cab units", "part": "hhpCab", "batch": 4, "cost": 2.5, "lagQ": 3, "max": 8, "pc": 1,
            "describe": "Rebuild four stored HHP-8 electric locomotives as cab units, as Amtrak planned in 2023. Takes three quarters and uses no locomotives in service."}
  },
  "src": ["est", "Amtrak runs Metroliner cab cars on Keystone and Springfield trains and NPCUs (rebuilt F40PHs) on the Downeaster; it began converting P42s into cab units in 2024 and planned HHP-8 conversions. Unit counts, availability, costs and effects are game estimates."]
};
RW.data.slotGroups = {
};
RW.data.capacity = {
  "ceiling": {"AMTK": 0.25, "COMM": 0.15},   // extra round trips allowed without a deal, as a share of today's (at least 1); freight hosts allow none
  "freightTrigger": 0.2,                  // a freight owner of this share of route-miles or more must agree
  // what Amtrak offers to pay toward the owner's track work, above the standard estimate, and how much each offer lifts
  // every owner's chance of agreeing; the first finished upgrade, capacity project or megaproject on
  // the same line adds builtBonus, and each later one builtStep, up to builtCap in all
  "offers": [{"name": "Standard offer", "extra": 0, "bonus": 0}, {"name": "Pay 25% more", "extra": 0.25, "bonus": 0.07}, {"name": "Pay 50% more", "extra": 0.5, "bonus": 0.14}],
  "builtBonus": 0.08, "builtStep": 0.04, "builtCap": 0.2,
  "owner": {
    "AMTK": {"chance": 0.85, "lagQ": 1, "costPerMile": 0.02, "meter": "necPartners"},
    "COMM": {"chance": 0.65, "lagQ": 2, "costPerMile": 0.25, "meter": "necPartners"},
    "UP":   {"chance": 0.30, "lagQ": 4},
    "BNSF": {"chance": 0.45, "lagQ": 3},
    "CSX":  {"chance": 0.35, "lagQ": 4},
    "NS":   {"chance": 0.45, "lagQ": 3},
    "CN":   {"chance": 0.30, "lagQ": 4},
    "CPKC": {"chance": 0.55, "lagQ": 3},
    "MTA":  {"chance": 0.65, "lagQ": 2, "meter": "necPartners", "name": "Metro-North (MTA)"}   // asked only for work on its own Hudson Line
  },
  "freightCostPerMile": 0.6,       // $M per route-mile per added round trip, first 150 miles of each host
  "freightCostPerMileBeyond": 0.12,
  "meterSlope": 0.006,             // chance per point of the owner's relationship above 50
  "extraTripPenalty": 0.12,        // chance lost per round trip beyond the first in one deal
  "stateCofund": 0.5,              // share the state pays on its own routes when relations are 45 or better
  "stbWonBonus": 0.10, "stbPendingPenalty": 0.15, "mergerBonus": 0.10,
  "studyCost": 1.0, "retryWaitQ": 2, "failMeter": -3,
  "pc": 2,
  "src": {
    "freightCostPerMile": ["gulf-coast-crisi", "$178.4M of corridor work for two daily Mobile trains over about 145 miles of CSX: about $0.6M a mile per round trip. Colorado's 2026 BNSF term sheet prices three Denver to Fort Collins round trips at about $330M (front-range-bnsf), about $1.7M a mile per round trip on a denser line. Long routes need sidings only on congested pieces, hence the lower rate beyond 150 miles (est)"],
    "chance": ["est", "Ordering follows host delay records (fra-fy26q2) and recent deals: CPKC agreed Borealis quickly; UP and CSX fought Gulf Coast and Sunset cases"],
    "ceiling": ["est", "Amtrak dispatches most of the NEC; commuter owners share slots; freight hosts expect capacity studies before any added train"]
  }
};

// ---------- stopgap equipment ----------
RW.data.stopgap = {
  "pools": ["amfleet1", "state", "stateCA", "stateNC"],
  "kinds": {
    "lease":      {"name": "Lease commuter coaches", "upfrontPerCar": 0.1, "perCarQ": 0.08, "lagQ": 1, "lifeQ": 8, "avail": 0.85, "yieldPenalty": 0.18, "maxCars": 40, "partnerMin": 40,
                   "describe": "Lease surplus single-level coaches from commuter agencies for two years. Quick, but the partner must be on good terms."},
    "reactivate": {"name": "Reactivate stored cars", "upfrontPerCar": 1.0, "perCarQ": 0, "lagQ": 2, "lifeQ": 12, "avail": 0.7, "yieldPenalty": 0.12, "maxCars": 30, "stock": 40,
                   "describe": "Return stored Amfleet I and Horizon cars to service for about three years. Unreliable and only about 40 are fit to restore."},
    "buy":        {"name": "Buy used cars", "upfrontPerCar": 1.8, "perCarQ": 0, "lagQ": 3, "lifeQ": null, "avail": 0.8, "yieldPenalty": 0.15, "maxCars": 40,
                   "describe": "Buy and refurbish used coaches from other operators. Permanent, but slow."}
  },
  "opinionPerShare": 6,    // riders' meter lost a quarter per 100% of a pool's seats that are stopgap cars
  "pc": 2,
  "src": {"all": ["est", "Lease and refurbishment prices, stock of restorable cars and the yield discount (commuter seating, no café) are game estimates"]}
};

// ---------- marketing and partnership programs ----------
// effects: riders and yield multipliers on routes picked by lines, ids or segment (coach or sleeper).
// Timing: no effect for lagQ quarters, ramps to full over rampQ, holds holdQ, then halves every halfLifeQ (null: lasts).
RW.data.programs = [
  {"id": "unitedEwr", "name": "Codeshare with United at Newark", "group": "Partnerships", "cost": 6, "kind": "op", "pc": 3, "chance": 0.6,
   "lagQ": 2, "rampQ": 2, "holdQ": 99, "halfLifeQ": null, "once": true,
   "effects": [{"routes": ["acela", "ner"], "riders": 0.012}],
   "describe": "Negotiate a new air-rail codeshare so United sells Amtrak legs from Newark Liberty. United may decline (about 60% chance of a deal)."},
  {"id": "southwestBwi", "name": "Partnership with Southwest at BWI", "group": "Partnerships", "cost": 5, "kind": "op", "pc": 3, "chance": 0.35,
   "lagQ": 2, "rampQ": 2, "holdQ": 99, "halfLifeQ": null, "once": true,
   "effects": [{"routes": ["acela", "ner"], "riders": 0.005}, {"routes": ["va-newport-news", "va-norfolk", "va-richmond", "va-roanoke", "keystone"], "riders": 0.008}],
   "describe": "Interline tickets through BWI Marshall. Southwest has only recently begun airline partnerships, so a deal is a long shot (about 35%)."},
  {"id": "adBusiness", "name": "Ad campaign: domestic business travel", "group": "Advertising", "cost": 12, "kind": "op", "pc": 0,
   "lagQ": 0, "rampQ": 1, "holdQ": 2, "halfLifeQ": 2, "repeatable": true,
   "effects": [{"routes": ["acela"], "riders": 0.04, "yield": 0.01}, {"routes": ["ner"], "riders": 0.015}, {"routes": ["keystone", "empire-south", "capitol-corridor", "hiawatha"], "riders": 0.01}],
   "describe": "Weekday-trip advertising aimed at travelers choosing between the train, the shuttle and the car. Repeating within a year earns half."},
  {"id": "adLeisure", "name": "Ad campaign: domestic leisure travel", "group": "Advertising", "cost": 15, "kind": "op", "pc": 0,
   "lagQ": 0, "rampQ": 1, "holdQ": 2, "halfLifeQ": 2, "repeatable": true,
   "effects": [{"lines": ["LD"], "riders": 0.04}, {"lines": ["SS"], "riders": 0.025}, {"routes": ["ner"], "riders": 0.01}],
   "describe": "Weekend and vacation trips, with long-distance scenery front and center. Repeating within a year earns half."},
  {"id": "adOverseas", "name": "Ad campaign: overseas visitors", "group": "Advertising", "cost": 10, "kind": "op", "pc": 0,
   "lagQ": 1, "rampQ": 2, "holdQ": 3, "halfLifeQ": 3, "repeatable": true,
   "effects": [{"lines": ["LD"], "segment": "coach", "riders": 0.03}, {"lines": ["LD"], "segment": "sleeper", "riders": 0.06}, {"lines": ["NEC"], "riders": 0.007}],
   "describe": "Rail passes and sleeper trips sold through tour operators abroad. Long booking horizon, so it starts slowly and lasts. Repeating within a year earns half."},
  {"id": "corporate", "name": "Corporate travel contracts", "group": "Sales", "cost": 15, "kind": "op", "pc": 0,
   "lagQ": 1, "rampQ": 3, "holdQ": 4, "halfLifeQ": 3,
   "effects": [{"routes": ["acela"], "riders": 0.025, "yield": -0.01}, {"routes": ["ner"], "riders": 0.01}],
   "describe": "A sales team signs negotiated fares with large employers. More Acela riders at slightly lower fares."},
  {"id": "loyalty", "name": "Expand Guest Rewards and the co-brand card", "group": "Sales", "cost": 12, "kind": "op", "pc": 0,
   "lagQ": 1, "rampQ": 2, "holdQ": 99, "halfLifeQ": null, "once": true, "ancillaryQ": 6,
   "effects": [{"all": true, "riders": 0.004}],
   "describe": "Amtrak already has a loyalty program and credit card. A bigger partner network and card push bring card fees and a little loyalty."},
  {"id": "rmSystem", "name": "Replace the revenue management system", "group": "Technology", "cost": 45, "kind": "capital", "pc": 0,
   "lagQ": 3, "rampQ": 2, "holdQ": 99, "halfLifeQ": null, "once": true,
   "effects": [{"all": true, "yield": 0.015}, {"lines": ["LD"], "segment": "sleeper", "yield": 0.015}],
   "describe": "Modern demand forecasting and fare buckets. Takes three quarters to build."},
  {"id": "necWifi", "name": "NEC Wi-Fi and seat power upgrade", "group": "Technology", "cost": 30, "kind": "capital", "pc": 0,
   "lagQ": 2, "rampQ": 1, "holdQ": 99, "halfLifeQ": null, "once": true, "meters": {"riders": 3},
   "effects": [{"lines": ["NEC"], "riders": 0.01}],
   "describe": "Working connectivity for the business traveler, the most common complaint on the corridor."},
  {"id": "connections", "name": "Through-ticketing with transit and Thruway buses", "group": "Partnerships", "cost": 5, "kind": "op", "pc": 2,
   "lagQ": 1, "rampQ": 2, "holdQ": 99, "halfLifeQ": null, "once": true, "meters": {"states": 2},
   "effects": [{"lines": ["SS", "LD"], "riders": 0.01}],
   "describe": "One ticket for the bus or local train that finishes the trip."},
  {"id": "lounges", "name": "Upgrade station lounges and retail", "group": "Stations", "cost": 25, "kind": "capital", "pc": 0,
   "lagQ": 2, "rampQ": 1, "holdQ": 99, "halfLifeQ": null, "once": true, "ancillaryQ": 2,
   "effects": [{"routes": ["acela"], "riders": 0.008}, {"lines": ["LD"], "segment": "sleeper", "riders": 0.01}],
   "describe": "Better lounges for premium and sleeper passengers, and more station retail rent."}
];
RW.data.programRules = {"repeatWindowQ": 4, "repeatFactor": 0.5, "retryWaitQ": 4};
RW.data.programsSrc = {"all": ["est", "Costs and effects are game estimates sized against Amtrak's roughly $2.5B of passenger revenue: a big ad campaign moves its target market a few percent for a few quarters. The former United codeshare at Newark has ended, so the game treats it as a new deal"]};
