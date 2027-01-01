// Right of Way: second-wave operating decisions. Long-distance cuts, corridor equipment choices,
// equipment orders, life extension, executives, labor bargaining, the disruption playbook and the
// first-game tips. Dollar figures are $M. "est" marks a game estimate.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

// ---------- long-distance frequency cuts and suspensions ----------
RW.data.ldCut = {
  "noticeQ": 2,              // 49 U.S.C. 24706: 180 days' notice before discontinuing service
  "pc": 8, "restorePc": 4, "restoreQ": 2,
  "strandedShare": 0.25,     // share of a suspended route's fixed cost that stays (stations, overhead) the first year
  "options": {
    "triweekly": {"name": "Cut to three days a week", "rt": 0.43,
                  "meters": {"authorizers": -6, "approps": -3, "riders": -6, "labor": -3}},
    "suspend":   {"name": "Suspend the route", "rt": 0,
                  "meters": {"authorizers": -15, "approps": -6, "riders": -12, "labor": -6, "states": -3}}
  },
  "src": {"noticeQ": ["est", "49 U.S.C. 24706 requires advance notice of a discontinuance; the game uses two quarters. Meter hits reflect Congress's repeated protection of long-distance service in appropriations language"]}
};

// ---------- extra Amtrak cars on state-owned corridor trains ----------
// State-owned cars always run. A route can add up to "max" Amtrak-owned cars behind them when demand outgrows the state fleet.
RW.data.corridorEquip = {
  "max": 4,
  "amfleet":    {"name": "Amfleet I", "pool": "amfleet1"},
  "superliner": {"name": "Superliner coaches", "pool": "slCoach"}
};
RW.data.corridorOptions = {
  "wolverine": ["amfleet"], "blue-water": ["amfleet"], "pere-marquette": ["amfleet"],
  "hiawatha": ["amfleet"], "lincoln": ["amfleet", "superliner"], "illini-saluki": ["amfleet", "superliner"],
  "il-zephyr": ["amfleet", "superliner"], "missouri": ["amfleet", "superliner"], "borealis": ["amfleet", "superliner"],
  "surfliner": ["amfleet"], "capitol-corridor": ["amfleet"], "gold-runner": ["amfleet"],
  "carolinian-piedmont": ["amfleet"], "piedmont": ["amfleet"],
  // new state routes that run on state-bought cars (New routes tab)
  "quad-cities": ["amfleet", "superliner"], "peoria": ["amfleet", "superliner"], "rockford": ["amfleet", "superliner"],
  "front-range": ["amfleet", "superliner"], "nlx": ["amfleet", "superliner"], "phx-tucson": ["amfleet", "superliner"],
  "hiawatha-west": ["amfleet"], "cle-det": ["amfleet"], "chi-lvl": ["amfleet", "superliner"], "eau-claire": ["amfleet", "superliner"], "mke-msp": ["amfleet", "superliner"],
  "coachella": ["amfleet"], "coast-daylight": ["amfleet"], "sea-yak-spk": ["amfleet"], "green-bay": ["amfleet"], "det-holland": ["amfleet"],
  "s-line": ["amfleet"], "nc-wilmington": ["amfleet"], "nc-asheville": ["amfleet"], "nc-winston": ["amfleet"], "nc-fayetteville": ["amfleet"]
};
RW.data.corridorEquipSrc = {"all": ["est", "Amfleet I and Superliner coaches have been added to Midwest, California and North Carolina state trains when state cars were short or demand peaked; Superliners stay off routes that touch the NEC. The added cars come from Amtrak's own pools, so they shorten trains elsewhere"]};

// ---------- new equipment orders ----------
RW.data.orders = {
  // Airo corridor sets come in four types (see RW.data.airo); each is its own order. "airoOption" keeps its id so
  // older saves' orders stay dual-mode. Prices other than the dual-mode sets' are game estimates.
  "airoOption":  {"name": "Airo dual-mode sets, diesel and electric (Siemens options)", "tranche": "10 trainsets", "unitWord": "trainsets", "maxTranches": 8, "pool": "amfleet1", "part": {"id": "airoOpt", "name": "Airo dual-mode option sets (6 car-equivalents each)", "airoType": "dual", "unitsPerSet": 6, "seatsFactor": 1.1, "avail": 0.93}, "units": 10, "costPer": 32, "firstQ": 6, "perQ": 2, "retires": {"part": "amfleet", "per": 6, "floor": 0},
                  "describe": "Options on the Siemens contract, built on the existing Sacramento line. A diesel locomotive at one end and a cab car with a pantograph at the other: runs under wire on the NEC and on diesel beyond it, with no engine change. Each set retires six Amfleet I cars, unless you keep them in service on the Fleet tab."},
  "airoBatteryOption":  {"name": "Airo diesel-battery sets (Siemens options)", "tranche": "5 trainsets", "unitWord": "trainsets", "maxTranches": 6, "pool": "amfleet1", "part": {"id": "airoOptBat", "name": "Airo diesel-battery option sets (6 car-equivalents each)", "airoType": "battery", "unitsPerSet": 6, "seatsFactor": 1.1, "avail": 0.93}, "units": 5, "costPer": 34, "firstQ": 6, "perQ": 1, "retires": {"part": "amfleet", "per": 6, "floor": 0},
                  "describe": "Diesel sets with a battery car that carries them through the third-rail Empire tunnel into Penn Station, for the Empire Service, Adirondack, Ethan Allen and Maple Leaf. In this game they can also run the Virginia trains, the Carolinian, the Vermonter and the Pennsylvanian with no engine change. Each set retires six Amfleet I cars, unless you keep them in service."},
  "airoDieselOption":  {"name": "Airo diesel-only sets (Siemens options)", "tranche": "5 trainsets", "unitWord": "trainsets", "maxTranches": 6, "pool": "amfleet1", "part": {"id": "airoOptDsl", "name": "Airo diesel-only option sets (6 car-equivalents each)", "airoType": "diesel", "unitsPerSet": 6, "seatsFactor": 1.1, "avail": 0.93}, "units": 5, "costPer": 29, "firstQ": 6, "perQ": 1, "retires": {"part": "amfleet", "per": 6, "floor": 0},
                  "describe": "The cheapest Airo: diesel only. These sets can also run the Cascades; assign them on the Fleet tab. Fine for routes with no wire; on a route that runs on the NEC it needs an engine change, and it cannot run Boston–Washington or Keystone trains. Each set retires six Amfleet I cars, unless you keep them in service."},
  "airoElecOption":  {"name": "Airo 10-car electric sets (Siemens options)", "tranche": "4 trainsets", "unitWord": "trainsets", "maxTranches": 4, "pool": "amfleet1", "part": {"id": "airoOptElec", "name": "Airo 10-car electric option sets (10 car-equivalents each)", "airoType": "electric", "unitsPerSet": 10, "seatsFactor": 1.1, "avail": 0.93}, "units": 4, "costPer": 45, "firstQ": 8, "perQ": 1, "retires": {"part": "amfleet", "per": 10, "floor": 0},
                  "describe": "Long electric sets with an ACS-64 at each end, for wired routes (Boston–Washington Regionals, Keystone). On a route that goes past the wire it needs an engine change. Each set retires ten Amfleet I cars, unless you keep them in service."},
  // no longer sold on its own (Dec 26): order diesel-only sets and assign them to the Cascades on the Fleet tab. Kept so orders in older games finish.
  "cascadesOption": {"own": true, "name": "Airo trainsets for the Cascades (Siemens options)", "tranche": "2 trainsets", "unitWord": "trainsets", "maxTranches": 4, "pool": "airo", "part": {"id": "airoCascadesOpt", "name": "Airo (Cascades, added order)", "avail": 0.92}, "units": 2, "costPer": 32, "firstQ": 6, "perQ": 1,
                  "describe": "More of the Cascades' own Airo sets, built on the Sacramento line alongside Washington's order. Each set lets the Cascades run more trains a day; the host railroads still cap how many (Max on the National timetable)."},
  "alc42Option": {"name": "ALC-42 Charger diesels (Siemens options)", "tranche": "25 locomotives", "unitWord": "locomotives", "maxTranches": 6, "pool": "dieselLoco", "part": {"id": "alc42Opt", "name": "ALC-42 option units", "avail": 0.93}, "units": 25, "costPer": 8, "firstQ": 4, "perQ": 3, "retires": {"part": "p42", "per": 1, "floor": 0},
                  "describe": "More Siemens Charger diesels to finish retiring the P42 Genesis fleet. Each one retires a P42, unless you keep them in service on the Fleet tab."},
  "acelaOption": {"name": "NextGen Acela sets (added Alstom order)", "tranche": "5 sets", "unitWord": "sets", "maxTranches": 4, "pool": "acela2", "part": {"id": "nextgenOpt", "name": "NextGen Acela (added order)", "seats": 386, "avail": 0.85}, "units": 5, "costPer": 45, "firstQ": 8, "perQ": 1,
                  "describe": "Lengthen the Alstom production run after the 28th set. More Acela seats for the 2030s."},
  "stateCars":   {"name": "Cars for the state-owned corridor fleet", "own": true, "tranche": "20 cars", "unitWord": "cars", "maxTranches": 8, "multi": [
                    {"pool": "stateCA", "part": {"id": "stateNewCA", "name": "New California and Western state cars (Siemens Venture)", "avail": 0.92}, "units": 10, "perQ": 2, "word": "California and Western cars"},
                    {"pool": "state", "part": {"id": "stateNew", "name": "New Midwest state cars (Siemens Venture)", "avail": 0.92}, "units": 10, "perQ": 2, "word": "Midwest cars"}],
                  "mix": {"step": 5, "total": 20, "perCarQ": 0.2, "types": [
                    {"k": "ca", "pool": "stateCA", "id": "stateNewCA", "name": "New California and Western state cars (Siemens Venture)", "word": "California and Western cars", "def": 10},
                    {"k": "mw", "pool": "state", "id": "stateNew", "name": "New Midwest state cars (Siemens Venture)", "word": "Midwest cars", "def": 10},
                    {"k": "nc", "pool": "stateNC", "id": "stateNewNC", "name": "New North Carolina and Southeastern state cars (Siemens Venture)", "word": "North Carolina and Southeastern cars", "def": 0}]},
                  "units": 20, "costPer": 3.5, "firstQ": 8, "perQ": 4,
                  "describe": "Siemens Venture cars added to the fleets the states own. Each fleet runs only its own states' routes, so choose how many cars go to California and the West, the Midwest, and North Carolina and the Southeast."},
  "ldFleet":     {"name": "New single-level long-distance cars", "tranche": "120 cars, in the mix you choose,", "maxTranches": 5, "multi": [
                    {"pool": "amfleet2", "part": {"id": "ldNewCoach", "name": "New long-distance coaches", "avail": 0.92}, "units": 60, "perQ": 6, "word": "coaches"},
                    {"pool": "vlSleeper", "part": {"id": "ldNewSleeper", "name": "New long-distance sleepers", "avail": 0.92}, "units": 30, "perQ": 3, "word": "sleepers"},
                    {"pool": "vlSupport", "part": {"id": "ldNewSupport", "name": "New long-distance diners and baggage cars", "avail": 0.92}, "units": 30, "perQ": 3, "word": "diners and baggage cars"}],
                  "mix": {"step": 10, "total": 120, "perCarQ": 0.1, "types": [
                    {"k": "coach", "pool": "amfleet2", "id": "ldNewCoach", "name": "New long-distance coaches", "word": "coaches", "def": 60},
                    {"k": "sleeper", "pool": "vlSleeper", "id": "ldNewSleeper", "name": "New long-distance sleepers", "word": "sleepers", "def": 30},
                    {"k": "diner", "pool": "vlSupport", "id": "ldNewDiner", "name": "New long-distance diners", "word": "diners", "def": 10},
                    {"k": "baggage", "pool": "vlSupport", "id": "ldNewBag", "name": "New long-distance baggage cars", "word": "baggage cars", "def": 20}]},
                  "costPer": 5, "firstQ": 14, "perQ": 6,
                  "describe": "A new design to replace Superliner and Amfleet II cars, with the diners and baggage cars to make up whole trains. Single-level, so it can run anywhere. First cars arrive about three and a half years after the order."},
  "viaFleet":    {"name": "Long-distance cars on VIA Rail's order", "own": true, "tranche": "60 coaches, 30 sleepers and 30 diners and baggage cars", "maxTranches": 2, "multi": [
                    {"pool": "amfleet2", "part": {"id": "viaCoach", "name": "VIA-design long-distance coaches", "avail": 0.92}, "units": 60, "perQ": 6, "word": "coaches"},
                    {"pool": "vlSleeper", "part": {"id": "viaSleeper", "name": "VIA-design long-distance sleepers", "avail": 0.92}, "units": 30, "perQ": 3, "word": "sleepers"},
                    {"pool": "vlSupport", "part": {"id": "viaSupport", "name": "VIA-design diners and baggage cars", "avail": 0.92}, "units": 30, "perQ": 3, "word": "diners and baggage cars"}],
                  "mix": {"step": 10, "total": 120, "perCarQ": 0.1, "types": [
                    {"k": "coach", "pool": "amfleet2", "id": "viaCoach", "name": "VIA-design long-distance coaches", "word": "coaches", "def": 60},
                    {"k": "sleeper", "pool": "vlSleeper", "id": "viaSleeper", "name": "VIA-design long-distance sleepers", "word": "sleepers", "def": 30},
                    {"k": "diner", "pool": "vlSupport", "id": "viaDiner", "name": "VIA-design diners", "word": "diners", "def": 10},
                    {"k": "baggage", "pool": "vlSupport", "id": "viaBag", "name": "VIA-design baggage cars", "word": "baggage cars", "def": 20}]},
                  "costPer": 4.5, "firstQ": 10, "perQ": 6,
                  "describe": "Cars added to VIA Rail Canada's long-distance order, built to VIA's design."},
  "ldSupport":   {"name": "Viewliner diners and baggage cars", "tranche": "20 cars, in the mix you choose,", "unitWord": "diners and baggage cars", "maxTranches": 5, "pool": "vlSupport", "part": {"id": "vlSupportNew", "name": "Added Viewliner diners and baggage cars", "avail": 0.92}, "units": 20, "costPer": 4.5, "firstQ": 10, "perQ": 3,
                  "mix": {"step": 5, "total": 20, "perCarQ": 0.15, "types": [
                    {"k": "diner", "pool": "vlSupport", "id": "vlDinerNew", "name": "Added Viewliner diners", "word": "diners", "def": 10},
                    {"k": "baggage", "pool": "vlSupport", "id": "vlBagNew", "name": "Added Viewliner baggage cars", "word": "baggage cars", "def": 10}]},
                  "describe": "More single-level diners and baggage cars on the Viewliner II design, so trains switching off Superliners have full support cars. Built on the existing line, so faster than the new long-distance design."},
  "ldSleeper":   {"name": "Viewliner sleepers", "tranche": "15 cars", "unitWord": "sleepers", "maxTranches": 5, "pool": "vlSleeper", "part": {"id": "vlSleeperNew", "name": "Added Viewliner sleepers", "avail": 0.92}, "units": 15, "costPer": 6, "firstQ": 10, "perQ": 2,
                  "describe": "More single-level sleepers on the Viewliner II design, for trains switching off Superliners or adding sleeper space. Built on the existing line, so faster than the new long-distance design."},
  "acs64Option": {"name": "ACS-64 electric locomotives (Siemens)", "tranche": "10 locomotives", "unitWord": "locomotives", "maxTranches": 4, "pool": "elecLoco", "part": {"id": "acs64Opt", "name": "ACS-64 (added order)", "avail": 0.93}, "units": 10, "costPer": 7, "firstQ": 6, "perQ": 2,
                  "describe": "More Siemens Sprinter electrics for added Northeast Regional and Keystone trains."}
};
// Financing. Amtrak's adjusted operating result leaves out interest, so bond and RRIF payments come out of
// working capital without touching the result; operating-lease payments are an operating cost and do.
RW.data.finance = {
  "debtCap": 4000,
  // bonds: cash now into working capital, repaid in equal principal installments with interest on the balance
  "bond": {"pc": 3, "sizes": [250, 500, 1000], "rate": 0.05, "ratePerBillion": 0.005, "lowBoardRate": 0.005, "termQ": 40, "meters": {"approps": -3}},
  // FRA Railroad Rehabilitation and Improvement Financing: cheaper and longer, but for capital work only and
  // subject to approval (Amtrak used a $2.45B RRIF loan for the NextGen Acela program in 2016)
  "rrif": {"pc": 4, "sizes": [500, 1000, 2000], "rate": 0.04, "termQ": 100, "lagQ": 2, "chance": 0.45, "usdotSlope": 0.015, "min": 0.1, "max": 0.9, "retryQ": 4, "okMeters": {"usdot": 1}},
  // operating leases on new equipment: a small payment up front instead of the 10% deposit, nothing on
  // delivery, then a quarterly payment on every delivered unit for the rest of the game
  "lease": {"upfront": 0.02, "rateQ": 0.026},
  "src": ["est", "Rates and terms are game estimates: bonds at about 5% over 10 years, RRIF at about 4% over 25 years, leases paying back about 10% of the price a year. RRIF: FRA's 2016 $2.45B loan to Amtrak for NextGen Acela trainsets and facilities."]
};

// Working capital. Grant money that is not spent on operations goes to capital, so nothing refills working
// capital on its own. Two ways to add to it:
//   reprogram: ask appropriators to let part of the coming grants count as working capital. The money arrives
//     at the end of the quarter and is taken back from later National Network grant payments (half of each, until covered).
//   real estate: sell a property for cash now, or lease it for income every quarter (ancillary revenue)
RW.data.workingCapital = {
  "reprogram": {"pc": 5, "sizes": [250, 500, 1000], "lagQ": 1, "chance": 0.55, "apropsSlope": 0.012, "min": 0.15, "max": 0.9, "retryQ": 4, "holdShare": 0.5, "okMeters": {"approps": -2}},
  "realEstate": {"pc": 2, "leaseLagQ": 2, "sellMeters": {"necPartners": -1}, "leaseMeters": {}},
  "properties": [
    {"id": "cus", "name": "Chicago Union Station air rights and office space", "sell": 250, "leaseQ": 5},
    {"id": "phl", "name": "30th Street Station district parcels, Philadelphia", "sell": 300, "leaseQ": 6},
    {"id": "sunnyside", "name": "Sunnyside Yard air rights, Queens", "sell": 400, "leaseQ": 8},
    {"id": "wus", "name": "Washington Union Station retail and concourse leases", "sell": 150, "leaseQ": 4},
    {"id": "surplus", "name": "Surplus land and buildings across the network", "sell": 120, "leaseQ": 2},
    {"id": "ads", "name": "Station and onboard advertising concession", "sell": 80, "leaseQ": 3}
  ],
  "src": ["est", "Property values and lease income are game estimates. Amtrak is master developer of the 30th Street Station District and Chicago Union Station redevelopment, and has studied Sunnyside Yard; commercial and real estate income is part of its ancillary revenue."]
};

// Historic dome cars: buy and restore privately owned 1950s domes for long-distance trains. A route gets enough
// for each of its trainsets; the stock of restorable cars is limited. Riders like them; Congress sees luxury.
RW.data.domes = {"pc": 2, "lagQ": 1, "stock": 12, "perRoute": 4, "costPer": 4, "upkeepQ": 0.25, "riderLift": 0.03,
  "meters": {"riders": 2, "authorizers": -1, "approps": -1}, "ridersQ": 0.1,
  "src": ["est", "Amtrak ran ex-Santa Fe and Great Northern Hi-Level and full-length domes on western trains into the 1990s; a handful of private and museum domes survive. Purchase, restoration and upkeep costs are game estimates."]};

// A private intercity operator fails and its single-level cars come up for sale (a rare event). Amtrak can buy
// them for the state-owned corridor fleet at a discount to new cars.
RW.data.privateOperator = {"weight": 0.015, "fromTurn": 4, "cars": 40, "age": 6, "avail": 0.9, "pricePer": 2.0, "halfPremium": 1.1,
  "track": {"cost": 60, "ldRiders": 0.05, "flChance": 0.45, "flSlope": 0.01},
  "src": ["est", "Siemens builds Venture cars for both private operators and the state-owned Midwest and California fleets. The price, fleet size and odds of a failure are game estimates."]};

// Lengthen NextGen Acela sets from 9 to 12 cars (the Avelia Liberty design allows it). Sets go through the shop
// a few at a time, out of service that quarter. The three added cars would be business class (about 49 seats each,
// 147 in all) rather than first class (about 43 each), so a 12-car set seats 386 + 147 = 533.
RW.data.acelaLengthen = {"pc": 3, "costPer": 15, "seats": 533, "perQ": 2, "firstQ": 4, "depositShare": 0.1,
  "src": ["est", "Amtrak and Alstom have said the NextGen Acela trainsets can be lengthened to 12 cars. The conversion cost and pace are game estimates."]};
// Announce a formal Superliner phase-out once replacement long-distance cars are on order: for the phase-out years
// low Superliner availability no longer counts as a fleet crisis (the public knows the cars are going), at a cost
// in goodwill.
// selling retired cars and locomotives for scrap (2003: 370 vehicles sold for about $5.5M, about $15,000 each;
// today's prices are game estimates). Amtrak starts with some cars already stored out of service (est).
RW.data.scrapSale = { pc: 1, perCar: 0.025, perLoco: 0.1, locoPools: ['dieselLoco', 'elecLoco'], min: 20, stored0: { cars: 100, locos: 10 } };
RW.data.phaseOut = {"pc": 3, "years": 5, "pools": ["slCoach", "slSleeper", "slSupport"], "needs": ["ldFleet", "viaFleet"], "meters": {"riders": -3, "authorizers": -2}};

// VIA Rail Canada's long-distance fleet order, which Amtrak may join once: offered in one quarter between these two
RW.data.viaOrder = {"fromTurn": 4, "toTurn": 13,
  "src": ["est", "VIA Rail Canada is replacing its long-distance fleet. Whether Amtrak could join the order, and on what terms, is a game assumption."]};

RW.data.orderRules = {"depositShare": 0.1, "pc": 4, "meters": {"usdot": 3, "board": 2}, "goodwill": {"perTranche": 0.3, "cap": 2.5},
  // each extra tranche speeds deliveries by half (a second shift on the line), up to twice the one-tranche rate
  "rateStep": 0.5, "rateMax": 2,
  // a follow-on order of the same kind can be placed once the current one is this close to done; its deliveries
  // start when the current order's end
  "followOnQ": 4,
  // paying a builder to add a production line: deliveries on that line run faster from lagQ quarters on (est)
  "lines": {
    "siemensCorridor": {"name": "Siemens Sacramento plant (Airo, Venture, ACS-64 and Charger)", "kinds": ["airoOption", "airoBatteryOption", "airoDieselOption", "airoElecOption", "cascadesOption", "stateCars", "acs64Option", "alc42Option"], "parts": ["airoNec", "airoDual", "airoDual6", "airoBattery", "airoElec", "airoCascades", "alc42"], "cost": 250, "pc": 3, "lagQ": 4, "mult": 1.5},
    "alstom": {"name": "Alstom Hornell line (NextGen Acela)", "kinds": ["acelaOption"], "parts": ["nextgen"], "cost": 150, "pc": 3, "lagQ": 4, "mult": 1.5},
    "ldCars": {"name": "Long-distance car line (new design and Viewliner)", "kinds": ["ldFleet", "viaFleet", "ldSupport", "ldSleeper"], "parts": [], "cost": 160, "pc": 3, "lagQ": 4, "mult": 1.5}
  },
  // old equipment the player keeps in service when new units would have retired it: extra heavy maintenance
  // per unit per quarter, $M (est: overage Amfleet I and P42 units need more shop time and scarce parts)
  "keepOld": {
    "amfleet1": {"part": "amfleet", "label": "Amfleet I cars", "unit": "car", "costQ": 0.04},
    "dieselLoco": {"part": "p42", "label": "P42 Genesis locomotives", "unit": "locomotive", "costQ": 0.12},
    "airo": {"part": "talgo", "label": "Talgo Series 8 sets", "unit": "set", "costQ": 0.8}
  },
  // state-pool cars: co-funded (the states pay half, costs political capital, the states must be willing)
  // or bought outright by Amtrak (no political capital, full price)
  "stateCars": {"cofundShare": 0.5, "cofundPc": 4, "cofundMinStates": 40, "cofundMeters": {"states": 1}, "fullMeters": {"states": 3}},
  "srcEquip": ["est", "Viewliner II diners and baggage cars at about $4.5M and ACS-64s at about $7M (Amtrak paid $466M for 70 ACS-64s in 2010) are estimates in current dollars."],
  "src": ["est", "State car price ($3.5M a car, from recent Siemens Venture orders, rounded), the 50% state share, tranche limits, faster deliveries for bigger orders and the cost of keeping retiring equipment are game estimates."]};
RW.data.ordersSrc = {"all": ["est", "Unit prices are estimates from published contract totals that include spares and maintenance (Airo, about $7.3B for 83 sets; NextGen Acela, $2.45B for 28 sets with facilities; ALC-42). Lead times follow those programs' order-to-delivery gaps"]};

// ---------- fleet life extension ----------
RW.data.lifeExt = {"costPerUnit": 0.25, "shopQ": 2, "shopAvailCut": 0.08, "conditionGain": 0.12, "lastsQ": 12, "decayFactor": 0.5, "pc": 2,
  "exclude": ["acela2", "airo", "state", "stateCA", "stateNC"],
  "src": ["est", "A heavy overhaul program: cars rotate through the shops for two quarters, then wear more slowly for three years"]};

// ---------- executive hires ----------
RW.data.executives = [
  {"id": "coo", "title": "Chief Operating Officer", "effect": "Amtrak-caused delay 8% lower on every route", "amtrakDelay": 0.92},
  {"id": "cco", "title": "Chief Commercial Officer", "effect": "Fare yield 1% higher on every route", "yield": 0.01},
  {"id": "cmo", "title": "Chief Mechanical Officer", "effect": "Overhauls restore 30% more condition", "overhaul": 1.3},
  {"id": "cfo", "title": "Chief Financial Officer", "effect": "Operating costs fall 0.25% a quarter for 4 quarters; appropriators +3", "costCutQ": 0.0025, "costQuarters": 4, "meters": {"approps": 3}},
  {"id": "gov", "title": "Executive Vice President, Government Affairs", "effect": "2 more political capital a quarter", "pcQ": 2},
  {"id": "cso", "title": "Chief Safety Officer", "effect": "Safety index +0.8 a quarter", "safetyQ": 0.8}
];
RW.data.execRules = {"slotEach": 1, "searchCost": 1.2, "salaryQ": 0.6, "pc": 3, "rampQ": 1, "poachChanceQ": 0.02, "board": 2,
  "first": ["Dana", "Marcus", "Priya", "Elena", "Tomás", "Grace", "Wen", "Olu", "Rachel", "Sam", "Ines", "Gordon", "Aisha", "Andre",
    "Beatriz", "Benjamin", "Camille", "Carlos", "Catherine", "Chidi", "Claire", "Daniel", "Deborah", "Diego", "Eleanor", "Emeka", "Farah", "Felix",
    "Fiona", "Gabriel", "Hannah", "Hassan", "Helen", "Hiroshi", "Imani", "Isaac", "Jasmine", "Joanna", "Jorge", "Joseph", "Karen", "Kenji",
    "Kofi", "Laila", "Leah", "Leon", "Lucia", "Malik", "Margaret", "Maya", "Mei", "Michael", "Nadia", "Naomi", "Nathan", "Omar",
    "Patrick", "Paula", "Rafael", "Renee", "Robert", "Rosa", "Samir", "Simone", "Sofia", "Stephen", "Tanya", "Teresa", "Theo", "Valerie",
    "Victor", "Vikram", "Walter", "Yolanda", "Yusuf", "Zoe"],
  "last": ["Okafor", "Lindqvist", "Ramirez", "Chen", "Whitfield", "Haddad", "Novak", "Brennan", "Iyer", "Castellano", "Moreau", "Sato", "Abbott", "Adeyemi",
    "Alvarez", "Bakshi", "Barrett", "Becker", "Bennett", "Bianchi", "Booker", "Calloway", "Campbell", "Chaudhry", "Cohen", "Delgado", "Donovan", "Dubois",
    "Eriksen", "Espinoza", "Farouk", "Fitzgerald", "Fletcher", "Fontaine", "Gallagher", "Goldberg", "Greene", "Gupta", "Hamilton", "Hargrove", "Hernandez", "Hoang",
    "Ibrahim", "Jefferson", "Johansson", "Kapoor", "Kim", "Kowalski", "Larsen", "Lombardi", "Mbeki", "McAllister", "Medina", "Mendoza", "Mitchell", "Nakamura",
    "Nguyen", "Nwosu", "Oduya", "Ortega", "Park", "Patel", "Petrov", "Quinn", "Rosenthal", "Salazar", "Santiago", "Schroeder", "Shapiro", "Silva",
    "Sokolov", "Sullivan", "Tanaka", "Thornton", "Vasquez", "Wallace", "Washington", "Yamamoto", "Zhang", "Zielinski"],
  "src": ["est", "Effects are game estimates. Names are fictional and drawn at random"]};

// ---------- labor bargaining ----------
RW.data.labor = {
  "openTurn": 3,                 // the round opens in Q1 FY28
  "unionAsk": 0.045,             // annual wage increase the unions open with
  "baseWage": 0.03,              // wage growth already inside the 3% cost inflation
  "offers": [0.02, 0.03, 0.035, 0.04, 0.045, 0.05],
  "workRules": {
    "none":   {"name": "No work-rule changes", "crewCut": 0, "chance": 0, "meter": 0},
    "modest": {"name": "Modest: flexible assignments and extra-board rules", "crewCut": 0.02, "chance": -0.12, "meter": -2},
    "major":  {"name": "Major: crew-consist and overtime rules", "crewCut": 0.05, "chance": -0.30, "meter": -5}
  },
  "baseChance": 0.75, "gapSlope": 20, "meterSlope": 0.005,
  "impasseMeterQ": -1.5,         // labor standing lost each quarter without a deal
  "pebAfterQ": 4,                // quarters before a Presidential Emergency Board imposes terms
  "contractQ": 20,
  "attrPerPoint": 0.12,          // attrition change per point of wage growth above or below baseWage
  "src": {"all": ["est", "Railway Labor Act process (mediation, then a Presidential Emergency Board) simplified to one round; the opening ask and odds are game estimates"]}
};

// ---------- disruption playbook ----------
RW.data.playbook = {
  "options": {
    "hold":   {"name": "Hold and run late", "describe": "Keep every train and wait out the problem. Few cancellations, but long delays. This is how FY26 OTP was produced, so it is the neutral setting.", "otp": -1.5, "cancel": 0, "riders": -0.004, "costPer": 0, "meter": -0.2},
    "cancel": {"name": "Cancel early", "describe": "Cancel trains before they strand passengers and protect the rest of the schedule. Better OTP, more lost trips, annoyed riders.", "otp": -0.4, "cancel": 0.008, "riders": -0.003, "costPer": 0, "meter": -0.4},
    "bridge": {"name": "Bus bridges and rescue crews", "describe": "Charter buses around blockages and stage rescue locomotives and crews. Costs money; riders notice the effort.", "otp": -0.8, "cancel": 0.001, "riders": -0.001, "costPer": 0.4, "meter": 0.3}
  },
  "routeFactorTrips": 8,          // a route with few trains feels each incident more: factor = min(3, 8 / daily trains)
  "incidentsPerQ": 3, "lineWeights": {"NEC": 0.35, "SS": 0.35, "LD": 0.30},
  "types": {
    "NEC": ["Overhead wire failure", "Signal outage", "Stuck movable bridge", "Trespasser strike", "Heat restrictions on old catenary"],
    "SS":  ["Freight derailment on a host line", "Grade-crossing collision", "Signal outage", "Flooding on the right-of-way", "Locomotive failure"],
    "LD":  ["Freight derailment on a host line", "Washout", "Blizzard", "Wildfire closure", "Locomotive failure en route"]
  },
  "src": ["est", "Incident rates rise with the season's delay factor and as NEC repair falls; effects per incident are game estimates"]
};

// ---------- first-game tips ----------
RW.data.tips = {
  "briefing": "Start here each quarter. The inbox holds decisions that must be made before the quarter can end; the right column explains last quarter's results and what pushed them. The map shows the trains on your current timetable.",
  "network": "Set round trips, cars, service level and fares by route. The shaded forecast columns update as you change levers; a load above about 80% means some trains will sell out. Hover over a route name for a description.",
  "fleet": "Fleet pools are shared by every route that uses them, so lengthening trains in one place can shorten them elsewhere. Hire crews early: engineers take three quarters to qualify. Hover over a pool for a drawing.",
  "capital": "Money comes in colors that cannot be mixed. Bridges, tunnels and NEC repair can only use NEC money and the IIJA carryover, which runs out.",
  "partners": "Host railroads control most long-distance and state-route OTP. Incentive payments and STB complaints are your tools; states pay for their own routes.",
  "initiatives": "Initiatives are one-off moves: five slots a quarter, some needing political capital. Some take quarters to pay off or may fail.",
  "equipment": "Order new trains, buy stopgap cars, overhaul a fleet or add historic domes. These use the same five initiative slots and political capital as the Initiatives tab.",
  "buses": "Connecting buses feed your trains. States pay for most of them, so stay within their budgets and ask before cutting. New routes are at the bottom, by region.",
  "history": "Every quarter's results, and the decisions you have made.",
  "about": "Where the numbers come from, and what the model leaves out.",
  "guide": "A short overview, a guided tour of your first quarter, and answers to common questions."
};

// How Amtrak links Chicago and Florida: which of three trains run. "split" is Amtrak's plan from March 2027. The list is the
// menu of the chiFla initiative (events.js), so another way to link them can be added as one more entry. slot: routes that each
// give one of their negotiated slots to the train added beside them; meters: game estimates.
RW.data.chicagoFlorida = {
  pc: 3, lagQ: 2, trains: ["floridian", "capitol-limited", "silver-star"],
  modes: {
    split:     { name: "Capitol Limited and Silver Star, no Chicago to Florida train", routes: ["capitol-limited", "silver-star"], meters: { riders: 2 },
                 what: "Chicago to Florida riders change at Washington, unless you start through cars between the two trains on the National timetable tab. The Silver Star uses a Philadelphia to New York slot." },
    floridian: { name: "Floridian in place of both", routes: ["floridian"], meters: { riders: -3, authorizers: -2 },
                 what: "One train from Chicago to Miami by Washington. It never runs north of Washington, so it frees the Silver Star's Northeast Corridor slots, and it runs on single-level cars, so it frees the Capitol Limited's Superliners too. New York loses its train to Raleigh, Columbia and Tampa." },
    both:      { name: "Floridian alongside the Capitol Limited and Silver Star", routes: ["floridian", "capitol-limited", "silver-star"], slot: ["capitol-limited", "silver-star"], meters: { riders: 4, authorizers: 3 },
                 what: "All three run. The Floridian takes the second slot of the other two, and the three share some of the same riders." }
  }
};
