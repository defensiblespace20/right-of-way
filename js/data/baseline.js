// Right of Way: starting conditions for the "Cliff" scenario (January 2027).
// Each block carries a src map: field -> source key (see sources.js) and, for estimates, a note.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.scenario = {
  "id": "cliff-2027",
  "title": "The Cliff",
  "start": "Q2 FY27 (January to March 2027)",
  "turns": 20,
  "fy26Riders": 37100000,
  "src": {
    "fy26Riders": ["design-doc", "Amtrak FY26 results release: 37.1M trips"],
    "turns": ["design-doc", "Five-year tenure, 20 quarterly turns"]
  }
};

// FY26 budget by service line ($M, annual) from Eno, with expenses scaled by 1.017 so the total
// matches the FY26 actual adjusted result of -$492.7M (revenue came in on budget at $4.1B).
RW.data.lines = {
  "NEC": {"name": "Northeast Corridor", "revenue": 1688.6, "expense": 1261.5},
  "SS":  {"name": "State-supported",     "revenue": 939.5,  "expense": 1190.3, "statePayments": 300},
  "LD":  {"name": "Long distance",       "revenue": 695.3,  "expense": 1279.9},
  "ACCESS": {"name": "Infrastructure access", "revenue": 312.9, "expense": 476.1},
  "ANCILLARY": {"name": "Ancillary businesses", "revenue": 456.5, "expense": 377.9},
  "src": {
    "revenue": ["eno-fy26-budget", "FY26 budget operating revenue by service line"],
    "expense": ["eno-fy26-budget", "FY26 budget expense x 1.017 to reach the FY26 actual -$492.7M (design-doc)"],
    "statePayments": ["est", "State route revenue of $939.5M less estimated ticket and onboard revenue of about $640M"]
  }
};

RW.data.yields = {
  "acelaToNerRatio": 2.4,
  "autoTrainFactor": 2.0,
  "src": {
    "acelaToNerRatio": ["est", "Acela fares run well above Northeast Regional; ratio chosen so NEC revenue per rider is $103, close to FRA's FY25 Q4 NEC ticket revenue per rider of $101.62"],
    "autoTrainFactor": ["est", "Auto Train fares include the vehicle"]
  }
};

RW.data.funding = {
  "necGrantAnnual": 850,
  "nnGrantAnnual": 1577,
  "iijaCarryover": 1500,
  "iijaQuarterlyDrawCap": 500,
  "lockedGrants": [
    {"id": "trainsets", "name": "FY26 trainset award", "amount": 2050, "use": "fleet"},
    {"id": "wus", "name": "Washington Union Station award", "amount": 465.8, "use": "stations"},
    {"id": "nyp", "name": "New York Penn Station award", "amount": 200, "use": "stations"}
  ],
  "reserve": 1000,
  "fy27Outcomes": [
    {"id": "cr", "label": "Full-year CR at the FY26 level", "nec": 850, "nn": 1577, "p": 0.45},
    {"id": "compromise", "label": "Compromise bill", "nec": 800, "nn": 1500, "p": 0.35},
    {"id": "request", "label": "President's request enacted", "nec": 650, "nn": 1450, "p": 0.20}
  ],
  "src": {
    "necGrantAnnual": ["design-doc", "FY26 enacted NEC grant $850M; the stopgap continues it"],
    "nnGrantAnnual": ["design-doc", "FY26 enacted National Network grant $1,577M"],
    "iijaCarryover": ["est", "IIJA advance money ended with FY26; the FY26 budget used $3,306M of it (eno-fy26-budget). Unspent balance assumed $1.5B"],
    "iijaQuarterlyDrawCap": ["est", "Delivery pace limit"],
    "lockedGrants": ["design-doc", "USDOT FY26 awards: $2.05B for 43 trainsets, $465.8M WUS, $200M NY Penn"],
    "reserve": ["est", "Unrestricted working capital; not published in a usable form"],
    "fy27Outcomes": ["est", "Odds are a game assumption. Request levels from the design doc (Senate Commerce minority report)"]
  }
};

// Fleet pools. units: cars, trainsets or locomotives. age in years at January 2027.
RW.data.fleet = [
  {"id": "acela2", "name": "Acela II (NextGen, Alstom Avelia Liberty)", "unitLabel": "trainsets", "group": "acela", "parts": [
      {"id": "nextgen", "name": "NextGen Acela", "units": 17, "target": 28, "perQuarter": 1, "seats": 386, "age": 1, "avail": 0.85}
    ]},
  {"id": "acela1", "name": "Acela I (2000 to 2001, being retired)", "unitLabel": "trainsets", "group": "acela", "surge": true, "parts": [
      {"id": "legacy", "name": "Acela I", "units": 5, "seats": 304, "age": 27, "avail": 0.75}
    ]},
  {"id": "amfleet1", "name": "Amfleet I and Airo (eastern corridors)", "unitLabel": "car-equivalents", "parts": [
      {"id": "amfleet", "name": "Amfleet I cars", "units": 447, "age": 51, "avail": 0.85},
      {"id": "airoDual", "name": "Airo 8-car dual-mode sets (B2; 8 car-equivalents each)", "airoType": "dual", "delayKey": "airoNec", "baseAiro": true, "units": 0, "unitsPerSet": 8, "target": 32, "perQuarter": 1.5, "startTurn": 3, "age": 0, "avail": 0.93, "seatsFactor": 1.1, "setCost": 34},
      {"id": "airoDual6", "name": "Airo 6-car dual-mode sets (B1; 6 car-equivalents each)", "airoType": "dual", "delayKey": "airoNec", "baseAiro": true, "units": 0, "unitsPerSet": 6, "target": 26, "perQuarter": 1.5, "startTurn": 8, "age": 0, "avail": 0.93, "seatsFactor": 1.1},
      {"id": "airoBattery", "name": "Airo diesel-battery sets (C; 6 car-equivalents each)", "airoType": "battery", "delayKey": "airoNec", "baseAiro": true, "units": 0, "unitsPerSet": 6, "target": 17, "perQuarter": 1, "startTurn": 15, "age": 0, "avail": 0.93, "seatsFactor": 1.1},
      {"id": "airoElec", "name": "Airo 10-car electric sets (10 car-equivalents each)", "airoType": "electric", "delayKey": "airoNec", "baseAiro": true, "units": 0, "unitsPerSet": 10, "target": 8, "perQuarter": 1, "startTurn": 16, "age": 0, "avail": 0.93, "seatsFactor": 1.1, "setCost": 45}
    ]},
  {"id": "airo", "name": "Airo Cascades trainsets", "unitLabel": "trainsets", "parts": [
      {"id": "airoCascades", "name": "Airo (Cascades)", "units": 4, "target": 8, "perQuarter": 1, "age": 0, "avail": 0.9},
      {"id": "talgo", "name": "Talgo Series 8", "units": 2, "age": 14, "avail": 0.8, "retireWhen": "airoCascades>=8"}
    ]},
  {"id": "amfleet2", "name": "Amfleet II long-distance coaches", "unitLabel": "cars", "family": "single", "carType": "coach", "parts": [
      {"id": "amfleet2", "name": "Amfleet II coaches", "units": 134, "age": 45, "avail": 0.82}
    ]},
  {"id": "vlSleeper", "name": "Viewliner sleepers", "unitLabel": "cars", "family": "single", "carType": "sleeper", "parts": [
      {"id": "vlSleeper", "name": "Viewliner I and II sleepers", "units": 75, "age": 20, "avail": 0.86}
    ]},
  {"id": "vlSupport", "name": "Viewliner diners and baggage cars", "unitLabel": "cars", "family": "single", "carType": "support", "parts": [
      {"id": "vlSupport", "name": "Viewliner II diners, baggage and baggage-dorms", "units": 97, "age": 10, "avail": 0.88}
    ]},
  {"id": "slCoach", "name": "Superliner coaches", "unitLabel": "cars", "family": "bilevel", "carType": "coach", "parts": [
      {"id": "slCoach", "name": "Superliner I and II coaches and coach-baggage cars", "units": 180, "age": 40, "avail": 0.8}
    ]},
  {"id": "slSleeper", "name": "Superliner sleepers", "unitLabel": "cars", "family": "bilevel", "carType": "sleeper", "parts": [
      {"id": "slSleeper", "name": "Superliner I and II sleepers and transition-dorms", "units": 135, "age": 40, "avail": 0.8}
    ]},
  {"id": "slSupport", "name": "Superliner diners and lounges", "unitLabel": "cars", "family": "bilevel", "carType": "support", "parts": [
      {"id": "slSupport", "name": "Superliner diners and Sightseer lounges", "units": 90, "age": 40, "avail": 0.8}
    ]},
  {"id": "dieselLoco", "name": "Diesel locomotives", "unitLabel": "locomotives", "parts": [
      {"id": "alc42", "name": "ALC-42 Charger", "units": 82, "target": 125, "perQuarter": 5, "age": 3, "avail": 0.93},
      {"id": "p42", "name": "P42DC Genesis", "units": 136, "age": 28, "avail": 0.8, "retirePerArrival": 1}
    ]},
  {"id": "elecLoco", "name": "Electric locomotives", "unitLabel": "locomotives", "parts": [
      {"id": "acs64", "name": "ACS-64", "units": 67, "age": 12, "avail": 0.9}
    ]},
  // cab cars let a push-pull train be driven from the far end, so it needs no second locomotive or turning track.
  // "minor" pools are too small to set off a fleet availability crisis; a shortage still cancels trains.
  {"id": "cabMetro", "name": "Metroliner cab cars", "unitLabel": "cars", "minor": true, "parts": [
      {"id": "metroCab", "name": "Metroliner cab cars (Budd, 1967 to 1969, rebuilt as cab coaches)", "units": 20, "age": 58, "avail": 0.72}
    ]},
  {"id": "cabUnit", "name": "Cab units (NPCU, P42C and HHP-8 cabs)", "unitLabel": "units", "minor": true, "parts": [
      {"id": "npcu", "name": "NPCU cabbages (F40PH locomotives with the engine removed)", "units": 12, "age": 40, "avail": 0.75},
      {"id": "p42c", "name": "P42C cab units (converted P42s)", "units": 4, "age": 28, "avail": 0.85},
      {"id": "hhpCab", "name": "HHP-8 cab units (converted electric locomotives)", "units": 0, "age": 25, "avail": 0.8}
    ]},
  // the states' own corridor fleets. Each group of states runs its own cars, so a shortage in one never touches the
  // others' trains. The Midwest keeps the id "state" (saved games use it); see stateSplit in sim.js
  {"id": "state", "name": "Midwest state cars", "unitLabel": "cars", "stateOwned": true, "parts": [
      {"id": "stateCars", "name": "Midwest Venture and Horizon cars and SC-44s", "units": 99, "age": 18, "avail": 0.88}
    ]},
  {"id": "stateCA", "name": "California and Western state cars", "unitLabel": "cars", "stateOwned": true, "parts": [
      {"id": "stateCarsCA", "name": "California Cars, Surfliners, Ventures and SC-44s", "units": 137, "age": 18, "avail": 0.88}
    ]},
  {"id": "stateNC", "name": "North Carolina and Southeastern state cars", "unitLabel": "cars", "stateOwned": true, "minor": true, "parts": [
      {"id": "stateCarsNC", "name": "Piedmont coaches and locomotives", "units": 14, "age": 18, "avail": 0.88}
    ]}
];
RW.data.fleetSrc = {
  "carTypes": ["est", "Superliner (405 cars) and Viewliner (172 cars) totals from wiki-rolling-stock; the split into coaches, sleepers and diners, lounges and baggage is estimated from the series listed there"],
  "acela1": ["est", "Acela I retires one set a quarter once 20 NextGen sets are in service, unless the player keeps sets for surge capacity. Kept sets cost $2.5M a quarter each above normal upkeep and wear 1.2 points of condition a quarter (parts scarcity); both figures are estimates"],
  "units": ["wiki-rolling-stock", "Counts and build years as listed in late 2026; 17th NextGen Acela per inquirer-oct26; ALC-42 79 of 125 delivered in February 2026 (amtrak-ld-fleet)"],
  "airoLengths": ["airo-8car", "Amtrak, November 2026: Northeast Regional Airo sets grow to eight cars"],
  "airo": ["amtrak-airo", "83 Airo trainsets planned; Cascades 8 sets, Northeast Regional revenue service in 2027"],
  "avail": ["est", "Availability by pool chosen so consist fulfillment starts near 94% (board-dec25: 91% FY25, 96% October 2025)"],
  "airoNec": ["est", "75 NEC and eastern sets at 3 a quarter from Q1 FY28 (Northeast Regional service late 2027; other eastern routes 2029 and 2030); each set counted as 6 Amfleet car-equivalents with 10% more seats"],
  "airoDual": ["airo-types", "32 eight-car dual-mode sets (B2: ALC-42E diesel plus a cab car with a pantograph) for the Northeast Regional, from late 2027. With the 26 six-car sets, 58 of the 75 eastern sets in the game (Amtrak's published counts by type do not add up to its 83-set order). $34M a set is a game estimate, from the six-car price and two more cars"],
  "airoDual6": ["airo-types", "airo-delay", "26 six-car dual-mode sets (B1) for the Keystone, Vermonter, Downeaster, Pennsylvanian, Carolinian and Palmetto, from February 2029"],
  "airoBattery": ["airo-types", "Diesel-battery C sets for the Empire Service, Adirondack, Ethan Allen and Maple Leaf (the battery runs them through the third-rail Empire tunnel into Penn Station); 17 sets, in service from October 2030"],
  "airoElec": ["airo-types", "Eight 10-car electric sets with an ACS-64 at each end, for Boston to Washington Regionals, ordered November 2026 for 2031; $45M a set is a game estimate"],
  "state": ["est", "250 state-owned cars and locomotives in all, split among the Midwest, California and North Carolina by what each one's timetable needs; states fund it"]
};

// Workforce by craft. Amtrak reports more than 21,000 employees; the craft split is an estimate.
RW.data.workforce = [
  {"id": "engineers", "name": "Locomotive engineers", "staff": 1490, "required": 1550, "lag": 3, "costPerHeadQ": 38},
  {"id": "conductors", "name": "Conductors", "staff": 2060, "required": 2100, "lag": 2, "costPerHeadQ": 32},
  {"id": "onboard", "name": "Onboard service", "staff": 3250, "required": 3300, "lag": 1, "costPerHeadQ": 24},
  {"id": "mechanical", "name": "Mechanical (car and locomotive shops)", "staff": 4420, "required": 4600, "lag": 2, "costPerHeadQ": 30}
];
RW.data.workforceSrc = {
  "total": ["amtrak-state-factsheet", "More than 21,000 employees in FY25; about 9,800 in other crafts and management are held fixed"],
  "staff": ["est", "Craft split estimated; engineers and mechanics start slightly short, matching Amtrak's reports of crew and shop constraints"],
  "lag": ["est", "Months to hire and qualify: engineers about 9, conductors and mechanics about 6, onboard about 3"],
  "costPerHeadQ": ["est", "Fully loaded cost per head per quarter, $ thousands"]
};

// NEC megaprojects ($M). "budget", "spent" and "quarterNeed" are Amtrak's own share, the only part the game charges; "fed" and
// "others" are what federal grants and the named partners pay. A project with "share" finishes on its published date
// ("phase2": the first quarter it is in full service) as long as Amtrak pays: its quarterly need is what is left spread over
// the time left (megaQ in sim.js). Sawtooth, Gunpowder and Bush have money for early work only and no published opening, so
// they finish when Amtrak's estimated share is spent.
RW.data.megaprojects = [
  {"id": "ert", "name": "East River Tunnel rehabilitation", "partner": true, "share": true, "budget": 55.5, "spent": 23, "fed": 1262, "others": 260, "by": "the MTA and NJ TRANSIT", "phase2": 4, "benefit": {"sogr": 3, "necDelay": 0.03, "necSlots": 2}},
  {"id": "ctriver", "name": "Connecticut River Bridge", "partner": true, "share": true, "budget": 148.4, "spent": 60, "fed": 827, "others": 58, "by": "Connecticut", "phase2": 20, "benefit": {"sogr": 2, "necDelay": 0.02, "necSlots": 1}},
  {"id": "sawtooth", "name": "Sawtooth Bridge", "budget": 200, "spent": 50, "quarterNeed": 9, "fed": 800, "others": 0, "early": true, "benefit": {"sogr": 2, "necDelay": 0.02, "necSlots": 1}},
  {"id": "susquehanna", "name": "Susquehanna River Bridge", "partner": true, "share": true, "budget": 411, "spent": 53, "fed": 2081, "others": 109, "by": "Maryland", "phase2": 20, "benefit": {"sogr": 3, "necDelay": 0.03, "necSlots": 2}},
  {"id": "fdt", "name": "Frederick Douglass Tunnel", "partner": true, "share": true, "budget": 930, "spent": 130, "fed": 4708, "others": 247, "by": "Maryland", "phase2": 36, "benefit": {"sogr": 4, "necDelay": 0.04, "necTripTime": -0.02, "necSlots": 2}},
  {"id": "dock", "name": "Dock Bridge rehabilitation (Newark)", "partner": true, "share": true, "budget": 18, "spent": 2, "fed": 188, "others": 36, "by": "NJ TRANSIT and PATH", "phase2": 8, "benefit": {"sogr": 1, "necDelay": 0.01}},
  {"id": "gunpowder", "name": "Gunpowder River Bridge", "budget": 142, "spent": 6, "quarterNeed": 4, "fed": 720, "others": 38, "by": "Maryland", "early": true, "benefit": {"sogr": 2, "necDelay": 0.01, "necTripTime": -0.003, "necSlots": 1}},
  {"id": "bush", "name": "Bush River Bridge", "budget": 142, "spent": 6, "quarterNeed": 4, "fed": 720, "others": 38, "by": "Maryland", "early": true, "benefit": {"sogr": 2, "necDelay": 0.01, "necTripTime": -0.004, "necSlots": 1}},
  // Gateway Hudson Tunnel Project: about $16B. The new tunnel opens first, then the rebuilt North River Tunnel; a federal
  // pause, or a quarter in which Amtrak funds less than half its share, slips the dates.
  {"id": "hudson", "name": "Hudson Tunnel Project (Gateway)", "partner": true, "share": true, "budget": 667, "spent": 267, "fed": 9969, "others": 3940, "by": "New York, New Jersey and the Port Authority",
   "phase1": 32, "phase2": 44, "benefit1": {"necDelay": 0.02}, "benefit": {"sogr": 5, "necDelay": 0.02, "necSlots": 6}},
  // in full service since November 2026: its round trip is already in the starting ceiling and its repair gain in the starting
  // index, and "given" keeps it out of the political capital that projects finished in the game earn
  {"id": "portal", "name": "Portal North Bridge", "done": true, "given": true, "budget": 97, "spent": 97, "quarterNeed": 1, "fed": 824, "others": 812, "by": "NJ TRANSIT", "benefit": {"sogr": 3, "necDelay": 0.03, "necSlots": 1}},
  // Dec 17: proposed megaprojects. They draw no money until you start one (Proposed megaprojects, Infrastructure and
  // capital tab). Budgets are Amtrak's estimated share of the sources' total costs; buildQ is quarters at full funding.
  {"id": "wus", "name": "Washington Union Station expansion", "proposed": true, "pc": 6, "total": 11600, "budget": 4640, "buildQ": 40, "benefit": {"sogr": 2, "necDelay": 0.01, "necSlots": 4}},
  {"id": "portalSouth", "name": "Portal South Bridge", "proposed": true, "pc": 4, "total": 2500, "budget": 1250, "buildQ": 24, "benefit": {"sogr": 2, "necDelay": 0.01, "necSlots": 4}},
  {"id": "pelhamBay", "name": "Pelham Bay Bridge replacement", "proposed": true, "pc": 3, "total": 1000, "budget": 1000, "buildQ": 20, "benefit": {"sogr": 1, "necDelay": 0.01, "necSlots": 1}},
  {"id": "devon", "name": "Devon Bridge replacement", "proposed": true, "pc": 3, "total": 4300, "budget": 215, "fed": 3440, "others": 645, "by": "Connecticut", "buildQ": 28, "benefit": {"sogr": 1, "necDelay": 0.01, "necSlots": 1}},
  {"id": "saugatuck", "name": "Saugatuck River Bridge replacement", "proposed": true, "pc": 2, "total": 800, "budget": 40, "fed": 640, "others": 120, "by": "Connecticut", "buildQ": 20, "benefit": {"sogr": 1, "necDelay": 0.005, "necSlots": 1}},
  {"id": "walk", "name": "Walk Bridge replacement (Norwalk)", "proposed": true, "pc": 2, "total": 600, "budget": 30, "fed": 465, "others": 105, "by": "Connecticut", "buildQ": 16, "benefit": {"sogr": 1, "necDelay": 0.005, "necSlots": 1}},
  {"id": "cosCob", "name": "Cos Cob Bridge replacement", "proposed": true, "pc": 3, "total": 4300, "budget": 215, "fed": 3440, "others": 645, "by": "Connecticut", "buildQ": 28, "benefit": {"sogr": 1, "necDelay": 0.01, "necSlots": 1}},
  {"id": "kingstonNH", "name": "Kingston–New Haven bypass", "proposed": true, "pc": 8, "total": 5000, "budget": 2500, "buildQ": 40, "benefit": {"sogr": 1, "necDelay": 0.01, "necTripTime": -0.04, "necSlots": 6}},
  {"id": "sharonHP", "name": "Sharon–Hyde Park new segment", "proposed": true, "pc": 5, "total": 3000, "budget": 1500, "buildQ": 32, "benefit": {"sogr": 1, "necTripTime": -0.01, "necSlots": 4}},
  {"id": "nrGreens", "name": "New Rochelle–Greens Farms new segment", "proposed": true, "pc": 10, "total": 15000, "budget": 6000, "buildQ": 48, "benefit": {"sogr": 1, "necDelay": 0.01, "necTripTime": -0.03, "necSlots": 8}},
  {"id": "nhStamford", "name": "New Haven–Stamford bypasses", "proposed": true, "pc": 5, "total": 3900, "budget": 1950, "buildQ": 32, "benefit": {"sogr": 1, "necTripTime": -0.01, "necSlots": 2}},
  {"id": "nbSecaucus", "name": "North Brunswick–Secaucus new segment", "proposed": true, "pc": 10, "total": 15000, "budget": 6000, "buildQ": 48, "benefit": {"sogr": 1, "necDelay": 0.01, "necTripTime": -0.02, "necSlots": 8}},
  {"id": "phlBridesburg", "name": "30th Street–Bridesburg new segment and curve change", "proposed": true, "pc": 5, "total": 4000, "budget": 2000, "buildQ": 32, "benefit": {"sogr": 1, "necTripTime": -0.01, "necSlots": 3}},
  {"id": "deAirport", "name": "Delaware and Philadelphia Airport new segments", "proposed": true, "pc": 6, "total": 6000, "budget": 3000, "buildQ": 36, "benefit": {"sogr": 1, "necTripTime": -0.015, "necSlots": 4}}
];
RW.data.megaprojects.forEach(function (m) {
  if (m.proposed) { m.spent = 0; m.quarterNeed = Math.max(1, Math.round(m.budget / m.buildQ)); }
  if (m.share) m.quarterNeed = Math.round(100 * (m.budget - m.spent) / m.phase2) / 100;
});
RW.data.megaprojectsSrc = {
  "gunpowder": ["amtrak-md-bridges", "est", "Built 1913. Preliminary engineering runs to 2029; replacement raises the limit from 125 to 145 mph and adds track capacity. A $37.5M grant pays for early work, with Amtrak covering $5.9M and Maryland $1.6M; construction is not funded. Shares of a full replacement are estimates at 80% federal."],
  "bush": ["amtrak-md-bridges", "est", "113 years old. Preliminary engineering runs to 2029; replacement raises the limit from 125 to 160 mph and adds track capacity. A $23.5M grant pays for early work, with Amtrak covering $3.7M and Maryland $1M; construction is not funded. Shares of a full replacement are estimates at 80% federal."],
  "dock": ["dock-njbiz", "amtrak-md-bridges", "est", "Nearly a century old; $242M in all, $188M of it federal, with work through 2028. Amtrak's third of the rest is an estimate."],
  "hudson": ["hudson-fta", "hudson-overview", "hudson-2026", "est", "Gateway Development Commission: a $16B project. FTA's FY25 profile lists $9,969M in federal grants, $667M from Amtrak and $3,940M from the Port Authority, New York and New Jersey; the new tunnel enters service in 2035 and the rebuilt North River Tunnel in 2038. With one old tube closed, trans-Hudson service would fall from 24 to 6 trains an hour. The six added round trips are a game estimate (the full doubling also needs Penn Station expansion, which is unfunded)."],
  "wus": ["c37", "est", "CONNECT NEC 2037: about $11.6B for the long-term expansion of Washington Union Station. Amtrak's share (40%) is an estimate."],
  "portalSouth": ["c37", "est", "CONNECT NEC 2037: about $2.5B; a second bridge over the Hackensack River that completes Gateway's four tracks. Amtrak's share (half) is an estimate."],
  "pelhamBay": ["necfuture", "est", "Named in the NEC FUTURE Selected Alternative. Cost is an estimate; Amtrak owns this bridge on the Hell Gate Line."],
  "devon": ["c37", "est", "CONNECT NEC 2037: about $4.3B. Connecticut owns the New Haven Line. In FRA's 2023 award for early work Amtrak pays about 5%; the same share of the whole is an estimate."],
  "saugatuck": ["c37", "est", "CONNECT NEC 2037: about $0.8B. Amtrak pays about 5% of FRA's 2023 award for early work; the same share of the whole is an estimate."],
  "walk": ["c37", "est", "CONNECT NEC 2037: about $0.6B, under construction by Connecticut. FRA's 2023 award: $465M federal, $29M from Amtrak and $87M from Connecticut."],
  "cosCob": ["c37", "est", "CONNECT NEC 2037: about $4.3B. Amtrak's 5% share is an estimate, from its share of the other Connecticut bridges."],
  "kingstonNH": ["transitcosts", "est", "Transit Costs Project (2024 prices): about $5.0B, saving about 32 minutes on express New York–Boston trips. Amtrak's 2026 New Haven–Providence study is looking at new alignments here."],
  "sharonHP": ["necfuture", "est", "Named in the NEC FUTURE Selected Alternative. Cost is an estimate."],
  "nrGreens": ["necfuture", "est", "Named in the NEC FUTURE Selected Alternative. Cost is an estimate."],
  "nhStamford": ["transitcosts", "est", "Transit Costs Project (2024 prices): about $3.9B in the high-investment scenario, saving about 7 minutes."],
  "nbSecaucus": ["necfuture", "est", "Named in the NEC FUTURE Selected Alternative. Cost is an estimate."],
  "phlBridesburg": ["necfuture", "est", "Named in the NEC FUTURE Selected Alternative, with a curve change near Bridesburg and Holmesburg. Cost is an estimate."],
  "deAirport": ["necfuture", "est", "NEC FUTURE: new segments between Newport and Edgemoor (Delaware) and between Baldwin and 30th Street by Philadelphia International Airport. Cost is an estimate."],
  "necSlots": ["est", "Round trips added to the NEC ceiling when a project finishes: more for projects that add tracks or restore tunnel capacity (East River Tunnel, Susquehanna, Frederick Douglass Tunnel), one for single bridge replacements."],
  "portal": ["portal-2026", "portal-fta", "est", "In full service in November 2026. FTA's profile lists $824M federal, $97M from Amtrak and the rest from New Jersey."],
  "ert": ["fra-nec-2023", "ert-2026", "FRA's 2023 award: $1,262M federal, $55.5M from Amtrak, $175M from the MTA and $85M from NJ TRANSIT. Work is due to finish at the end of 2027."],
  "ctriver": ["fra-nec-2023", "ctriver-page", "FRA's 2023 award: $827M federal, $148.4M from Amtrak and $58M from Connecticut, toward a $1.3B project due in 2031."],
  "susquehanna": ["fra-nec-2023", "susq-2026", "est", "FRA's 2023 award: $2,081M federal and a $520M match shared by Amtrak and Maryland. Amtrak's 79% of the match is an estimate, from the split on Maryland's other bridges. Due by the end of 2031."],
  "fdt": ["fra-nec-2023", "fdt-2026", "est", "FRA's 2023 award: $4,708M federal and a $1,177M match shared by Amtrak and Maryland. Amtrak's 79% of the match is an estimate, from the split on Maryland's other bridges. Due to open in 2036."],
  "sawtooth": ["fra-nec-2023", "est", "FRA's 2023 award pays for early work only ($133M federal, $33M Amtrak). Shares of the full replacement are estimates at 80% federal."],
  "all": ["est", "Amtrak's spending to date on each project, and the pace of the projects with no published opening, are game estimates"]
};

RW.data.infrastructure = {
  "sogr": 50, "ada": 55,
  "src": {
    "sogr": ["est", "Index 0 to 100. NEC Commission: more than $100B of state-of-good-repair need over 15 years (design-doc)"],
    "ada": ["est", "Percent of Amtrak-responsible stations ADA compliant; goal 100% by 2029 (design-doc)"]
  }
};

RW.data.capitalCategories = [
  {"id": "bt", "name": "Bridges and tunnels", "necOnly": true, "fy25": 1567.2},
  {"id": "sogr", "name": "NEC state of good repair", "necOnly": true, "fy25": 1331.1},
  {"id": "fleet", "name": "Fleet and facilities", "necOnly": false, "fy25": 940.5},
  {"id": "stations", "name": "Stations", "necOnly": false, "fy25": 586.4},
  {"id": "ada", "name": "ADA", "necOnly": false, "fy25": 182.0},
  {"id": "other", "name": "Safety, technology and other", "necOnly": false, "fy25": 914.9}
];
RW.data.stationsBaseQ = 100;   // $M a quarter of station capital, FY25 pace including the Washington and Penn Station grants
RW.data.capitalSrc = {"fy25": ["board-dec25", "FY25 capital spend by category, $M"]};

// Stakeholders. All start near the middle; hosts start lower where STB history exists.
RW.data.stakeholders = [
  {"id": "board", "name": "Board of Directors", "start": 60},
  {"id": "usdot", "name": "USDOT and FRA", "start": 50},
  {"id": "approps", "name": "Appropriators", "start": 50},
  {"id": "authorizers", "name": "Authorizing committees", "start": 55},
  {"id": "necPartners", "name": "NEC states and commuter railroads", "start": 55},
  {"id": "states", "name": "Section 209 states", "start": 50},
  {"id": "UP", "name": "Union Pacific", "start": 45, "host": true},
  {"id": "BNSF", "name": "BNSF", "start": 50, "host": true},
  {"id": "CSX", "name": "CSX", "start": 50, "host": true},
  {"id": "NS", "name": "Norfolk Southern", "start": 55, "host": true},
  {"id": "CN", "name": "CN", "start": 40, "host": true},
  {"id": "CPKC", "name": "CPKC", "start": 60, "host": true},
  {"id": "labor", "name": "Labor unions", "start": 55},
  {"id": "riders", "name": "Riders and advocates", "start": 55},
  {"id": "oversight", "name": "OIG and press", "start": 50}
];
RW.data.stakeholdersSrc = {
  "start": ["est", "Starting meters are game balance. Host ordering follows FRA FY26 Q2: CN-IC had the most host-responsible delay per 10,000 train-miles, CPKC the least (fra-fy26q2); UP settled the Sunset Limited STB case in 2025 (design-doc)"]
};

RW.data.boardPlan = {
  "fy27": {"riders": 38200000, "result": -475, "otp": 75},
  "fy26": {"fy": 2026, "riders": 37100000, "result": -492.7, "otp": 76},   // the first plans average in FY26 (OTP est: between FY25 and early FY26)
  "years": 3,       // later plans rest on the average of this many fiscal years
  "lagStep": 1,     // yearly steps added for each year the average looks back beyond last year (0 = one step, however old the average)
  "src": ["est", "Board plan extends FY26 trends: ridership +3%, adjusted result improving about $20M (FY27 carries the restructuring the board itself asked for), OTP 75%, between FY25 (73.5%) and early FY26 (about 78%)"]
};
