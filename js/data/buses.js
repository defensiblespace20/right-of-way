// Right of Way: connecting buses (Amtrak Thruway, branded "Amtrak Connection" from 2026).
// Each bus route feeds one train route. Routes are paid for by a state (Section 209 pass-through: the state pays
// the net cost) or by Amtrak (its own long-distance connections).
//
// Route fields:
//   id, name, from/to, feeds (train route id), at (station where it meets the train), funder (state code or
//   'amtrak'), contract: 'contracted' (a carrier hired by Amtrak, paid per bus-mile), 'interline' (a private
//   carrier runs it for the fares; the funder pays only a small minimum-revenue top-up), 'transit' (a local
//   transit agency carries Amtrak riders and shares the cost) or 'ticketing' (a carrier's own scheduled bus that
//   Amtrak sells through tickets for, at no cost to Amtrak).
//   rt: daily round trips in January 2027; vmt: bus-miles a year at that frequency (or miles, from which vmt is
//   miles x 2 x rt x 365); riders: riders a year; cost: $M a year to the funder; rev: bus plus connecting train
//   revenue, $M a year, where the source gives it (else farebox, the share of cost covered by bus fares);
//   busShare: the bus part of rev (else 1 / (1 + trainFareK)); F for Gold Runner routes, from the 2018 split by route;
//   loss: the share of the route's riders who would not reach the train another way if the bus were cut;
//   transit: a local transit agency runs in the corridor (a partnership is possible); rural: carriers may not bid.
//   F = found in a source, E = estimate (reasoning in note).
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.buses = {
  // contract rates in January 2027 dollars per bus-mile (F: Gold Runner dedicated routes average $5.74 in FY2025,
  // sjjpa-thruway-study; Wisconsin $4.75, wi-lfb-778; BCAG $5.26, bcag-2025). Interline routes cost the state
  // $0.37 to $1.02 a mile on Gold Runner Routes 10 and 18; a minimum-revenue promise is assumed to double that.
  rates: { contracted: 5.5, interline: 0.5, interlineGuarantee: 1.0, transitShare: 0.55, mgmtFee: 0.0662 },
  // bus contract costs rise with the game's cost index; events can add to that (driver shortages, insurance)
  // riders: frequency elasticity (E, a little below the corridor trains' because bus timetables follow trains),
  // the lift from bus-only tickets (E), and the ramp-up of a new route
  freqElast: 0.6, busOnlyLift: 0.15, ramp0: 0.6, rampQ: 4, healthElast: 0.5,
  // connecting train fares per $1 of bus fare (F: $14.0M against $11.2M, Gold Runner 2018, sjjpa-thruway-study)
  trainFareK: 1.25,
  // what an interline bus costs its carrier to run, $ per bus-mile (F: Route 10's carrier took in $1,261,104 in bus
  // fares and $123,575 from the state over 336,530 bus-miles in FY2025). The funder pays only the top-up, so "covers
  // its cost" is measured against this; the study's own 603% for Route 10 counts only the state's share.
  carrierCpm: 4.11,
  // a state's bus budget starts this much above its net bus cost in January 2027 (E)
  budgetHeadroom: 0.1,
  maxRt: function (rt0) { return Math.min(30, Math.max(rt0 * 2, rt0 + 4)); },
  states: {
    CA: { name: 'California', via: 'through its three rail authorities (SJJPA, CCJPA, LOSSAN) and Caltrans' },
    VA: { name: 'Virginia', via: 'through VPRA' },
    OK: { name: 'Oklahoma', via: 'through ODOT' },
    OR: { name: 'Oregon', via: 'through ODOT (POINT)' },
    WA: { name: 'Washington', via: 'through WSDOT' },
    MI: { name: 'Michigan', via: 'through MDOT' },
    NC: { name: 'North Carolina', via: 'through NCDOT' },
    VT: { name: 'Vermont', via: 'through VTrans' },
    WI: { name: 'Wisconsin', via: 'through WisDOT' },
    PA: { name: 'Pennsylvania', via: 'through PennDOT' },
    AZ: { name: 'Arizona', via: 'through ADOT' },
    TX: { name: 'Texas', via: 'through TxDOT' },
    ME: { name: 'Maine', via: 'through MaineDOT and NNEPRA' },
    NY: { name: 'New York', via: 'through NYSDOT' },
    DE: { name: 'Delaware', via: 'through DelDOT' },
    FL: { name: 'Florida', via: 'through FDOT' },
    MO: { name: 'Missouri', via: 'through MoDOT' },
    IL: { name: 'Illinois', via: 'through IDOT' },
    MN: { name: 'Minnesota', via: 'through MnDOT' }
  },
  // talks with states (initiatives on the Connecting buses tab). Odds are game balance.
  talks: {
    budget: { pc: 1, base: 0.45, perMeter: 0.01, coverK: 0.3, raise: 0.15, okMeter: 1, failMeter: -1, retryQ: 2 },
    cut: { pc: 1, base: 0.5, weakK: 0.4, perMeter: 0.005, weakMeter: 1, strongMeter: -2, retryQ: 2 },
    interline: { pc: 1, base: 0.2, perRiders: 0.000005, guarantee: 0.2, max: 0.85, retryQ: 2 },
    transit: { pc: 1, base: 0.5, perMeter: 0.005, retryQ: 2 },
    busOnly: { pc: 1, ca: 0.7, other: 0.25, exitBonus: 0.25, retryQ: 2 },
    handover: { pc: 1, base: 0.15, perMeter: 0.005, coverBonus: 0.15, retryQ: 3 },
    // a new route: the state's answer (new routes paid by Amtrak need no talks), then a carrier (no bids possible)
    newRoute: { pc: 1, base: 0.4, perMeter: 0.01, coverK: 0.25, noBid: 0.15, retryQ: 2, forecastSpread: 0.3 },
    // a route the state ended: the state's answer, then a carrier
    restore: { pc: 1, base: 0.4, perMeter: 0.01, coverK: 0.25, retryQ: 2 },
    min: 0.05, max: 0.9
  },
  routes: [
    // ---- California: Gold Runner (SJJPA). FY2025 riders, cost, revenue and bus-miles (F: sjjpa-thruway-study)
    { id: 'gr1', name: 'Route 1: Bakersfield–Los Angeles–San Diego', feeds: 'gold-runner', at: 'Bakersfield', funder: 'CA', contract: 'contracted',
      rt: 11, vmt: 1171802, riders: 221770, cost: 6.803509, rev: 12.691271, busShare: 0.43, loss: 0.6, src: ['sjjpa-thruway-study'],
      note: 'Includes the Fresno–Los Angeles and Bakersfield–San Diego trips. Loss rate E: a trunk route to the biggest market, with cars as the main alternative.' },
    { id: 'gr1c', name: 'Route 1C: Bakersfield–Santa Monica', feeds: 'gold-runner', at: 'Bakersfield', funder: 'CA', contract: 'contracted',
      rt: 2, vmt: 191917, riders: 33248, cost: 1.217738, rev: 1.343055, busShare: 0.39, loss: 0.5, src: ['sjjpa-thruway-study'], note: 'Loss rate E.' },
    { id: 'gr3', name: 'Route 3: Stockton–Sacramento–Redding', feeds: 'gold-runner', at: 'Stockton', funder: 'CA', contract: 'contracted',
      rt: 9, vmt: 694413, riders: 159008, cost: 3.445185, rev: 6.705183, busShare: 0.39, loss: 0.55, src: ['sjjpa-thruway-study'], note: 'Loss rate E.' },
    { id: 'gr5', name: 'Route 5: Sacramento–Redding', feeds: 'gold-runner', at: 'Sacramento', funder: 'CA', contract: 'contracted',
      rt: 2, vmt: 106580, riders: 6533, cost: 0.42648, rev: 0.193035, busShare: 0.39, loss: 0.7, rural: true, src: ['sjjpa-thruway-study'],
      note: 'Route 5 replaced Route 3R (Chico–Redding) on Aug. 10, 2026; figures are Route 3R\'s for FY2025.' },
    { id: 'gr6', name: 'Route 6: Stockton–San Jose–Santa Cruz', feeds: 'gold-runner', at: 'Stockton', funder: 'CA', contract: 'contracted',
      rt: 2, vmt: 125268, riders: 27358, cost: 0.683677, rev: 1.055169, busShare: 0.43, loss: 0.4, transit: true, src: ['sjjpa-thruway-study'],
      note: 'Santa Cruz Metro already runs San Jose–Santa Cruz all day. Loss rate E.' },
    { id: 'gr7', name: 'Route 7: Martinez–Santa Rosa–Arcata', feeds: 'gold-runner', at: 'Martinez', funder: 'CA', contract: 'contracted',
      rt: 4, vmt: 532170, riders: 46467, cost: 3.246049, rev: 1.971053, busShare: 0.52, loss: 0.8, rural: true, src: ['sjjpa-thruway-study'],
      note: 'The draft Thruway study proposed cutting it as too costly for its long miles; the adopted study deferred that to a 2027 review. Loss rate E: little other way to reach the train from the North Coast.' },
    { id: 'gr10', name: 'Route 10: Bakersfield–Santa Barbara / Las Vegas', feeds: 'gold-runner', at: 'Bakersfield', funder: 'CA', contract: 'interline',
      rt: 1, vmt: 336530, riders: 32382, cost: 0.123575, rev: 2.006452, busShare: 0.6285, loss: 0.6, src: ['sjjpa-thruway-study'], note: 'Interline: the carrier keeps the bus fares ($1.26M in FY2025), with a minimum-revenue promise. The state study shows 603% because it counts only the $123,575 the state paid; here the carrier\'s cost of running the bus counts too.' },
    { id: 'gr15', name: 'Route 15: Merced–Yosemite (YARTS)', feeds: 'gold-runner', at: 'Merced', funder: 'CA', contract: 'transit',
      rt: 4, miles: 75, riders: 4066, cost: 0.406457, rev: 0.198271, busShare: 0.27, loss: 0.7, src: ['sjjpa-thruway-study'], note: 'Route 15A figures. Miles E.' },
    { id: 'gr18', name: 'Route 18: Hanford–Visalia (KART)', feeds: 'gold-runner', at: 'Hanford', funder: 'CA', contract: 'transit',
      rt: 1, miles: 20, riders: 5600, cost: 0.075, farebox: 0.3, loss: 0.3, transit: true, src: ['sjjpa-thruway-study'],
      note: 'Cut back to Hanford–Visalia in June 2026 (seasonal trips to San Luis Obispo). Cost F (about $75,000); riders E from 2018 (5,596).' },
    { id: 'gr19', name: 'Route 19: Bakersfield–San Bernardino', feeds: 'gold-runner', at: 'Bakersfield', funder: 'CA', contract: 'contracted',
      rt: 2, vmt: 267910, riders: 41390, cost: 1.74335, rev: 2.107336, busShare: 0.51, loss: 0.6, src: ['sjjpa-thruway-study'], note: 'Loss rate E.' },
    { id: 'gr40', name: 'Route 40: Merced–San Jose', feeds: 'gold-runner', at: 'Merced', funder: 'CA', contract: 'contracted',
      rt: 2, vmt: 171368, riders: 14000, cost: 0.977, farebox: 0.25, loss: 0.5, src: ['sjjpa-thruway-study'],
      note: 'Started January 2026. Riders and cost E: Jan–Apr 2026 riders (4,707) and Jan–Mar cost ($244,355) scaled to a year.' },
    { id: 'gr99', name: 'Route 99: Emeryville–San Francisco (Gold Runner trips)', feeds: 'gold-runner', at: 'Emeryville', funder: 'CA', contract: 'contracted',
      rt: 5, vmt: 30843, riders: 47564, cost: 0.544557, rev: 2.242054, busShare: 0.15, loss: 0.2, transit: true, src: ['sjjpa-thruway-study'],
      note: 'SJJPA pays for 5 of the 19 daily round trips. Loss rate E: BART and AC Transit are alternatives.' },
    // ---- California: Capitol Corridor (CCJPA). Riders E: FFY2022 riders (ca-rail-plan-2024) raised 30% for the recovery since; cost E at the contract rate
    { id: 'cc99', name: 'Route 99: Emeryville–San Francisco (Capitol Corridor trips)', feeds: 'capitol-corridor', at: 'Emeryville', funder: 'CA', contract: 'contracted',
      rt: 9, vmt: 55517, riders: 75000, cost: 0.98, rev: 2.25, busShare: 0.17, loss: 0.2, transit: true, src: ['ca-rail-plan-2024', 'est'],
      note: 'Cost E at Route 99\'s Gold Runner rate per bus-mile, for about 9 of the 19 round trips. Fares E: about $5 of bus fare and $25 of train fare a rider, from what Capitol Corridor passengers on Gold Runner buses paid in 2018, raised for fares since.' },
    { id: 'cc20', name: 'Route 20: Sacramento–Reno', feeds: 'capitol-corridor', at: 'Sacramento', funder: 'CA', contract: 'contracted',
      rt: 4, miles: 135, riders: 40000, cost: 2.17, farebox: 0.45, loss: 0.55, src: ['ca-rail-plan-2024', 'est'], note: 'Riders, frequency and cost E.' },
    { id: 'cc21', name: 'Route 21: Oakland–San Jose–Santa Barbara', feeds: 'capitol-corridor', at: 'San Jose', funder: 'CA', contract: 'interline',
      rt: 2, miles: 325, riders: 40900, cost: 0.09, loss: 0.5, src: ['ca-rail-plan-2024', 'est'], note: 'Interline (American Star Tours). Riders, frequency and fares E.' },
    { id: 'cc20c', name: 'Route 20C: Sacramento–South Lake Tahoe', feeds: 'capitol-corridor', at: 'Sacramento', funder: 'CA', contract: 'interline',
      rt: 2, miles: 103, riders: 8000, cost: 0.075, loss: 0.5, transit: true, src: ['est'], note: 'Interline with El Dorado Transit. Riders and fares E.' },
    { id: 'cc35', name: 'Route 35: San Jose–Santa Cruz (Highway 17 Express)', feeds: 'capitol-corridor', at: 'San Jose', funder: 'CA', contract: 'transit',
      rt: 6, miles: 33, riders: 8000, cost: 0.15, farebox: 0.35, loss: 0.2, transit: true, src: ['ca-rail-plan-2024', 'est'], note: 'Shared with Santa Cruz Metro. Riders and cost E.' },
    // ---- California: Pacific Surfliner (LOSSAN). Riders E from FFY2022 (ca-rail-plan-2024), cost E
    { id: 'sf17', name: 'Route 17: Santa Barbara–San Luis Obispo', feeds: 'surfliner', at: 'Santa Barbara', funder: 'CA', contract: 'contracted',
      rt: 5, miles: 100, riders: 65000, cost: 2.0, farebox: 0.45, loss: 0.5, src: ['ca-rail-plan-2024', 'est'], note: 'Riders, frequency and cost E.' },
    { id: 'sf39', name: 'Route 39: Fullerton–Palm Springs', feeds: 'surfliner', at: 'Fullerton', funder: 'CA', contract: 'contracted',
      rt: 2, miles: 105, riders: 19000, cost: 0.84, farebox: 0.4, loss: 0.6, src: ['ca-rail-plan-2024', 'est'], note: 'Riders, frequency and cost E.' },
    { id: 'sf4', name: 'Route 4: Los Angeles–Santa Barbara local', feeds: 'surfliner', at: 'Los Angeles', funder: 'CA', contract: 'contracted',
      rt: 2, miles: 100, riders: 8000, cost: 0.8, farebox: 0.35, loss: 0.4, src: ['ca-rail-plan-2024', 'est'], note: 'Riders, frequency and cost E.' },
    // ---- other states
    { id: 'va47', name: 'Newport News–Norfolk–Virginia Beach', feeds: 'va-newport-news', at: 'Newport News', funder: 'VA', contract: 'contracted',
      rt: 8, miles: 35, riders: 40000, cost: 1.269094, farebox: 0.3, loss: 0.5, src: ['vpra-fy25', 'est'], note: 'Cost F (FY2024 "Connecting Motor Coach"); riders, miles and frequency E.' },
    // temporary, while Long Bridge construction takes slots on the Potomac bridge (since January and March 2026)
    { id: 'valb', name: 'Washington–Richmond express (Long Bridge work)', feeds: 'ner', at: 'Washington', funder: 'VA', contract: 'contracted', until: 'longBridge',
      rt: 2, miles: 115, riders: 26000, farebox: 0.45, loss: 0.5, src: ['amtrak-dc-richmond-bus', 'est'], note: 'Temporary: Union Station, Staples Mill and Main Street, twice a day each way. It ends when Long Bridge opens and the Richmond trains can return. Stops and frequency F; riders, miles and cost E (18 riders a trip at the contract rate).' },
    { id: 'vahr', name: 'Washington–Hampton Roads express (Long Bridge work)', feeds: 'ner', at: 'Washington', funder: 'VA', contract: 'contracted', until: 'longBridge',
      rt: 2, miles: 215, riders: 36000, farebox: 0.45, loss: 0.5, src: ['trains-longbridge', 'est'], note: 'Temporary: Virginia Beach, Norfolk, Newport News and Washington, twice a day each way, in place of the third Norfolk train. It ends when Long Bridge opens. Stops and frequency F; riders, miles and cost E (25 riders a trip at the contract rate).' },
    { id: 'okhf', name: 'Oklahoma City–Wichita–Newton, KS', feeds: 'heartland-flyer', at: 'Oklahoma City', funder: 'OK', contract: 'contracted',
      rt: 1, miles: 190, riders: 12000, cost: 0.355, farebox: 0.4, loss: 0.7, rural: true, src: ['ok-hf-fy25', 'est'], note: 'Cost F (FY2025, paid by Oklahoma); riders E.' },
    { id: 'orpe', name: 'POINT: Portland–Eugene', feeds: 'cascades', at: 'Portland', funder: 'OR', contract: 'contracted',
      rt: 5, miles: 110, riders: 70000, cost: 2.0, farebox: 0.4, loss: 0.4, src: ['odot-pibn-2026', 'est'], note: 'Trips F (10 a day); cost and riders E.' },
    { id: 'orpt', name: 'POINT: Astoria, Bend–Ontario and Klamath Falls lines', feeds: 'coast-starlight', at: 'Klamath Falls', funder: 'OR', contract: 'contracted',
      rt: 4, vmt: 445000, riders: 40000, cost: 2.0, farebox: 0.3, loss: 0.7, rural: true, src: ['odot-pibn-2026', 'est'], note: 'Trips F; cost and riders E.' },
    { id: 'wasb', name: 'Cascades: Seattle–Bellingham–Vancouver, BC', feeds: 'cascades', at: 'Seattle', funder: 'WA', contract: 'contracted',
      rt: 3, miles: 141, riders: 45000, cost: 1.76, farebox: 0.45, loss: 0.4, src: ['wsdot-icb', 'est'], note: 'Cost and riders E.' },
    { id: 'mitr', name: 'Indian Trails: Kalamazoo, Battle Creek and East Lansing to northern Michigan', feeds: 'wolverine', at: 'Kalamazoo', funder: 'MI', contract: 'contracted',
      rt: 5, miles: 280, riders: 60000, cost: 4.9, farebox: 0.4, loss: 0.7, rural: true, src: ['mdot-indian-trails', 'est'],
      note: 'Five state-sponsored routes, shown as one; they also meet the Blue Water and Pere Marquette. Cost and riders E (about 1M bus-miles at $4.75).' },
    { id: 'ncpt', name: 'High Point–Winston-Salem (PART)', feeds: 'piedmont', at: 'High Point', funder: 'NC', contract: 'transit',
      rt: 4, miles: 20, riders: 15000, cost: 0.2, farebox: 0.3, loss: 0.3, transit: true, src: ['est'], note: 'Cost and riders E.' },
    { id: 'ncwe', name: 'Wilson–eastern North Carolina', feeds: 'carolinian', at: 'Wilson', funder: 'NC', contract: 'contracted',
      rt: 1, miles: 240, riders: 8000, cost: 0.83, farebox: 0.22, loss: 0.7, rural: true, src: ['est'], note: 'Cost and riders E.' },
    { id: 'vtrk', name: 'Rutland–Killington', feeds: 'ethan-allen', at: 'Rutland', funder: 'VT', contract: 'contracted',
      rt: 2, miles: 15, riders: 3000, cost: 0.13, farebox: 0.3, loss: 0.5, src: ['est'], note: 'Cost and riders E.' },
    // ---- Amtrak's own connections (long-distance)
    { id: 'azgc', name: 'Flagstaff–Grand Canyon (Groome)', feeds: 'southwest-chief', at: 'Flagstaff', funder: 'amtrak', contract: 'ticketing',
      rt: 2, miles: 80, riders: 15000, cost: 0, loss: 0.3, src: ['est'], note: 'A ticketing deal on the carrier\'s own bus: no cost to Amtrak. Riders E.' },
    { id: 'kcok', name: 'Kansas City–Oklahoma City (Jefferson Lines)', feeds: 'southwest-chief', at: 'Kansas City', funder: 'amtrak', contract: 'ticketing',
      rt: 1, miles: 350, riders: 8000, cost: 0, loss: 0.4, src: ['est'], note: 'Ticketing deal. Riders E.' },
    { id: 'slbo', name: 'Salt Lake City–Boise', feeds: 'california-zephyr', at: 'Salt Lake City', funder: 'amtrak', contract: 'ticketing',
      rt: 1, miles: 340, riders: 6000, cost: 0, loss: 0.5, src: ['est'], note: 'Ticketing deal. Riders E.' },
    { id: 'mebg', name: 'Portland–Bangor (Concord Coach)', feeds: 'downeaster', at: 'Portland', funder: 'amtrak', contract: 'ticketing',
      rt: 2, miles: 130, riders: 8000, cost: 0, loss: 0.4, src: ['nnepra-2024', 'est'], note: 'No bus line in NNEPRA\'s budget: treated as a ticketing deal. Riders E.' },
    { id: 'azph', name: 'Maricopa–Phoenix', feeds: 'sunset-limited', at: 'Maricopa', funder: 'amtrak', state: 'AZ', contract: 'contracted',
      rt: 1, miles: 35, riders: 8000, cost: 0.15, farebox: 0.4, loss: 0.6, src: ['est'], note: 'Cost and riders E.' },
    { id: 'txhn', name: 'Longview–Houston', feeds: 'texas-eagle', at: 'Longview', funder: 'amtrak', state: 'TX', contract: 'contracted',
      rt: 1, miles: 230, riders: 12000, cost: 0.92, farebox: 0.4, loss: 0.6, src: ['est'], note: 'Cost and riders E.' },
    { id: 'nflph', name: 'Flagstaff–Phoenix (Groome or Greyhound)', feeds: 'southwest-chief', at: 'Flagstaff', funder: 'amtrak', contract: 'ticketing',
      rt: 1, miles: 145, riders: 8000, cost: 0, loss: 0.5, src: ['wiki-thruway', 'est'], note: 'Ticketing deal on the carriers\' own buses. Riders and frequency E.' },
    { id: 'nkglv', name: 'Kingman–Laughlin–Las Vegas (Vegas Airporter)', feeds: 'southwest-chief', at: 'Kingman', funder: 'amtrak', contract: 'ticketing',
      rt: 1, miles: 105, riders: 6000, cost: 0, loss: 0.6, src: ['wiki-thruway', 'est'], note: 'Ticketing deal. Riders and frequency E.' }
  ],
  // the menu of new routes. region: corridor routes by part of the country, or 'long-distance' for a bus that feeds
  // a long-distance train (Amtrak pays). basis: 'past' (a connection that has run), 'studied' (a bus somebody has
  // proposed or studied) or 'idea' (a city off the network; the bus is this game's own suggestion). Miles, forecast
  // riders, costs and loss rates are E unless the text gives a source's figure.
  regions: [['northeast', 'Northeast'], ['southeast', 'Southeast'], ['midwest', 'Midwest'], ['southcentral', 'South Central'],
    ['california', 'California'], ['northwest', 'Pacific Northwest'], ['long-distance', 'Long-distance trains']],
  bases: { past: 'Has run before', studied: 'Proposed or studied', idea: 'This game\'s idea' },
  candidates: [
    { id: 'nwigb', region: 'midwest', basis: 'past', name: 'Milwaukee–Green Bay', feeds: 'hiawatha', at: 'Milwaukee', funder: 'WI', contract: 'contracted', miles: 125, rt: 2, riders: 25000, farebox: 0.35, loss: 0.6,
      why: 'Ran until Oct. 1, 2025 (two round trips, $866,000 in FY2024), when Wisconsin\'s budget dropped it.', src: ['wi-lfb-778'] },
    { id: 'nreading', region: 'northeast', basis: 'past', name: 'Philadelphia–Reading', feeds: 'keystone', at: 'Philadelphia', funder: 'PA', contract: 'contracted', miles: 60, rt: 3, riders: 15000, farebox: 0.35, loss: 0.5,
      why: 'Discontinued March 18, 2025.', src: ['wiki-thruway'] },
    { id: 'nbenn', region: 'northeast', basis: 'studied', name: 'Albany–Bennington–Manchester, VT', feeds: 'ethan-allen', at: 'Albany-Rensselaer', funder: 'VT', contract: 'contracted', miles: 65, rt: 2, riders: 3400, farebox: 0.25, loss: 0.6, rural: true,
      why: 'Vermont studied it in 2015: Amtrak quoted $621,000 a year for the buses and forecast 3,400 riders.', src: ['vt-bennington'] },
    { id: 'nvict', region: 'california', basis: 'past', name: 'Bakersfield–Victorville', feeds: 'gold-runner', at: 'Bakersfield', funder: 'CA', contract: 'contracted', miles: 130, rt: 1, riders: 13900, cost: 1.15, rev: 0.54, loss: 0.6,
      why: 'Route 12, cut in 2020. In 2018 it carried 13,918 riders and covered 64% of its cost ($853,000, here raised 35% for cost growth since).', src: ['sjjpa-thruway-study'] },
    { id: 'nstsf', region: 'california', basis: 'past', name: 'Stockton–San Francisco', feeds: 'gold-runner', at: 'Stockton', funder: 'CA', contract: 'contracted', miles: 80, rt: 1, riders: 11700, cost: 0.5, rev: 0.35, loss: 0.4, transit: true,
      why: 'Route 34, cut in 2020. In 2018 it carried 11,722 riders and covered 93% of its cost ($371,000, here raised 35% for cost growth since).', src: ['sjjpa-thruway-study'] },
    { id: 'nsmar', region: 'california', basis: 'past', name: 'Hanford–Santa Maria (restore)', feeds: 'gold-runner', at: 'Hanford', funder: 'CA', contract: 'interline', miles: 150, rt: 1, riders: 10400, cost: 0.0854, rev: 0.537258, busShare: 0.64, loss: 0.6, rural: true,
      why: 'Cut back to Hanford–Visalia in June 2026. In FY2025 it carried 10,390 riders as an interline route.', src: ['sjjpa-thruway-study'] },
    { id: 'nsana', region: 'california', basis: 'past', name: 'Los Angeles–Santa Ana (Route 1 extension)', feeds: 'gold-runner', at: 'Bakersfield', funder: 'CA', contract: 'contracted', miles: 35, rt: 2, riders: 15000, farebox: 0.5, loss: 0.4, transit: true,
      why: 'Two Route 1 trips ran on to Santa Ana until they were cut back to Los Angeles after the pandemic.', src: ['sjjpa-thruway-study'] },
    { id: 'nncwil', region: 'southeast', basis: 'idea', name: 'Raleigh–Wilmington', feeds: 'carolinian', at: 'Raleigh', funder: 'NC', contract: 'contracted', miles: 130, rt: 1, riders: 8000, farebox: 0.35, loss: 0.7, rural: true,
      why: 'Today\'s bus to Wilmington starts from Wilson and goes by way of Goldsboro, Kinston and Jacksonville. This would be a direct bus from Raleigh.', src: ['amtrak-nc-bus', 'est'] },
    { id: 'nrock', region: 'northeast', basis: 'idea', name: 'Brunswick–Rockland', feeds: 'downeaster', at: 'Brunswick', funder: 'ME', contract: 'contracted', miles: 57, rt: 2, riders: 6000, farebox: 0.25, loss: 0.6, rural: true,
      why: 'NNEPRA has looked at running summer weekend Downeasters on to Rockland by way of Bath, Wiscasset and Newcastle. This is a bus over the same ground.', src: ['nnepra-rockland', 'est'] },
    { id: 'nithaca', region: 'northeast', basis: 'past', name: 'Syracuse–Cortland–Ithaca', feeds: 'empire-west', at: 'Syracuse', funder: 'NY', contract: 'contracted', miles: 57, rt: 2, riders: 9000, farebox: 0.35, loss: 0.5,
      why: 'Trailways began selling Amtrak through tickets to Ithaca and Cortland in August 2018. The connection is not on the current list.', src: ['trailways-2018', 'wiki-thruway', 'est'] },
    { id: 'ndover', region: 'northeast', basis: 'idea', name: 'Wilmington–Dover', feeds: 'ner', at: 'Wilmington', funder: 'DE', contract: 'contracted', miles: 48, rt: 3, riders: 12000, farebox: 0.3, loss: 0.4, transit: true,
      why: 'Dover has had no passenger train since 1965, and Delaware is studying trains down the peninsula.', src: ['wiki-cities', 'delmarva-rail', 'est'] },
    { id: 'nash', region: 'southeast', basis: 'idea', name: 'Salisbury–Hickory–Asheville', feeds: 'piedmont', at: 'Salisbury', funder: 'NC', contract: 'contracted', miles: 140, rt: 2, riders: 16000, farebox: 0.4, loss: 0.6,
      why: 'North Carolina is studying trains on this line. Asheville\'s last one ran in 1975.', src: ['ncdot-wnc', 'wiki-cities', 'est'] },
    { id: 'nbristol', region: 'southeast', basis: 'idea', name: 'Roanoke–Blacksburg–Bristol', feeds: 'va-roanoke', at: 'Roanoke', funder: 'VA', contract: 'contracted', miles: 150, rt: 1, riders: 8000, farebox: 0.35, loss: 0.6, rural: true,
      why: 'The state\'s Virginia Breeze buses run from Blacksburg and Bristol to Washington but do not stop in Roanoke, where the train ends.', src: ['va-breeze', 'est'] },
    { id: 'npensa', region: 'southeast', basis: 'idea', name: 'Mobile–Pensacola', feeds: 'mardi-gras', at: 'Mobile', funder: 'FL', contract: 'contracted', miles: 60, rt: 2, riders: 12000, farebox: 0.35, loss: 0.6,
      why: 'Pensacola lost its train in 2005. The Mardi Gras Service stops one state short, in Mobile.', src: ['wiki-cities', 'est'] },
    { id: 'nspring', region: 'midwest', basis: 'studied', name: 'St. Louis–Rolla–Springfield', feeds: 'missouri', at: 'St. Louis', funder: 'MO', contract: 'contracted', miles: 215, rt: 1, riders: 11000, farebox: 0.4, loss: 0.6,
      why: 'Missouri\'s intercity bus study includes St. Louis to southwest Missouri. Springfield\'s last train ran in 1967.', src: ['mo-bus-study', 'wiki-cities', 'est'] },
    { id: 'ncolmo', region: 'midwest', basis: 'studied', name: 'Jefferson City–Columbia', feeds: 'missouri', at: 'Jefferson City', funder: 'MO', contract: 'contracted', miles: 32, rt: 2, riders: 10000, farebox: 0.35, loss: 0.5,
      why: 'MoDOT is studying an express bus from downtown Columbia to the Jefferson City Amtrak station.', src: ['modot-columbia', 'est'] },
    { id: 'ndecatur', region: 'midwest', basis: 'past', name: 'Springfield–Decatur–Champaign', feeds: 'illini-saluki', at: 'Champaign', funder: 'IL', contract: 'contracted', miles: 88, rt: 1, riders: 6000, farebox: 0.3, loss: 0.6, rural: true,
      why: 'Amtrak announced daily buses in February 2020. They are not on the current list.', src: ['amtrak-decatur', 'wiki-thruway', 'est'] },
    { id: 'nqcity', region: 'midwest', basis: 'past', name: 'Galesburg–Quad Cities', feeds: 'il-zephyr', at: 'Galesburg', funder: 'IL', contract: 'contracted', miles: 48, rt: 2, riders: 9000, farebox: 0.35, loss: 0.5,
      why: 'Burlington Trailways, the carrier for the old Davenport connection, ended its intercity buses on Sept. 27, 2025.', src: ['hsra-burlington', 'wiki-thruway', 'est'] },
    { id: 'nroch', region: 'midwest', basis: 'idea', name: 'Winona–Rochester', feeds: 'borealis', at: 'Winona', funder: 'MN', contract: 'contracted', miles: 45, rt: 1, riders: 8000, farebox: 0.35, loss: 0.6,
      why: 'Rochester has had no passenger train since 1963.', src: ['wiki-cities', 'est'] },
    { id: 'ntulsa', region: 'southcentral', basis: 'idea', name: 'Oklahoma City–Tulsa', feeds: 'heartland-flyer', at: 'Oklahoma City', funder: 'OK', contract: 'contracted', miles: 106, rt: 1, riders: 9000, farebox: 0.4, loss: 0.6,
      why: 'Tulsa has had no passenger train since 1971. The Kansas City bus already passes through; this one would be timed to the Heartland Flyer.', src: ['wiki-cities', 'wiki-thruway', 'est'] },
    { id: 'nyakima', region: 'northwest', basis: 'studied', name: 'Seattle–Yakima–Tri-Cities', feeds: 'cascades', at: 'Seattle', funder: 'WA', contract: 'contracted', miles: 225, rt: 1, riders: 12000, farebox: 0.4, loss: 0.5, rural: true,
      why: 'A state study backs three buses a day between Ellensburg and the Tri-Cities. This one runs on to Seattle to meet the Cascades.', src: ['wa-yakima-bus', 'est'] },
    { id: 'nmacon', region: 'long-distance', basis: 'studied', name: 'Atlanta–Macon', feeds: 'crescent', at: 'Atlanta', funder: 'amtrak', contract: 'contracted', miles: 85, rt: 1, riders: 9000, farebox: 0.4, loss: 0.6,
      why: 'One of four feeder buses Amtrak looked at for the Crescent in 2011.', src: ['crescent-feeders', 'est'] },
    { id: 'ncolga', region: 'long-distance', basis: 'studied', name: 'Atlanta–Columbus, GA', feeds: 'crescent', at: 'Atlanta', funder: 'amtrak', contract: 'contracted', miles: 108, rt: 1, riders: 8000, farebox: 0.4, loss: 0.6,
      why: 'One of four feeder buses Amtrak looked at for the Crescent in 2011.', src: ['crescent-feeders', 'est'] },
    { id: 'nchatt', region: 'long-distance', basis: 'studied', name: 'Atlanta–Dalton–Chattanooga', feeds: 'crescent', at: 'Atlanta', funder: 'amtrak', contract: 'contracted', miles: 118, rt: 1, riders: 11000, farebox: 0.4, loss: 0.6,
      why: 'Amtrak looked at feeder buses to Dalton and to Chattanooga for the Crescent in 2011. This one serves both.', src: ['crescent-feeders', 'est'] },
    { id: 'nbhmmob', region: 'long-distance', basis: 'past', name: 'Birmingham–Montgomery–Mobile', feeds: 'crescent', at: 'Birmingham', funder: 'amtrak', contract: 'contracted', miles: 260, rt: 1, riders: 10000, farebox: 0.4, loss: 0.6, rural: true,
      why: 'Buses replaced the Gulf Breeze train on this route after its last run on April 1, 1995.', src: ['wiki-gulf-breeze', 'est'] },
    { id: 'nnashv', region: 'long-distance', basis: 'past', name: 'Indianapolis–Louisville–Nashville', feeds: 'cardinal', at: 'Indianapolis', funder: 'amtrak', contract: 'interline', miles: 290, rt: 1, riders: 7000, rev: 0.63, loss: 0.5,
      why: 'Greyhound carried Amtrak passengers to Nashville in the Kentucky Cardinal years and again from 2014. Today\'s connection stops at Louisville, and the Cardinal runs only three days a week.', src: ['wiki-ky-cardinal', 'amtrak-nashville-2014', 'wiki-thruway', 'est'] },
    { id: 'nmontana', region: 'long-distance', basis: 'past', name: 'Williston–Billings–Bozeman–Missoula', feeds: 'empire-builder', at: 'Williston', funder: 'amtrak', contract: 'interline', miles: 640, rt: 1, riders: 5000, rev: 0.675, loss: 0.6, rural: true,
      why: 'Jefferson Lines began this connection in August 2014. It is not on the current list.', src: ['amtrak-montana-2014', 'wiki-thruway', 'est'] },
    { id: 'nomaha', region: 'long-distance', basis: 'past', name: 'Omaha–Kansas City', feeds: 'california-zephyr', at: 'Omaha', funder: 'amtrak', contract: 'contracted', miles: 185, rt: 1, riders: 8000, farebox: 0.4, loss: 0.6,
      why: 'A van connection once linked the California Zephyr at Omaha with trains at Kansas City.', src: ['omaha-kc-van', 'est'] },
    { id: 'ntalla', region: 'long-distance', basis: 'idea', name: 'Jacksonville–Tallahassee', feeds: 'silver-meteor', at: 'Jacksonville', funder: 'amtrak', contract: 'contracted', miles: 165, rt: 1, riders: 9000, farebox: 0.4, loss: 0.6,
      why: 'Tallahassee lost its train in 2005.', src: ['wiki-cities', 'est'] },
    { id: 'nmyrtle', region: 'long-distance', basis: 'idea', name: 'Florence–Myrtle Beach', feeds: 'palmetto', at: 'Florence', funder: 'amtrak', contract: 'contracted', miles: 70, rt: 1, riders: 9000, farebox: 0.35, loss: 0.6,
      why: 'Myrtle Beach has had no passenger train since 1955.', src: ['wiki-cities', 'est'] },
    { id: 'nftwayne', region: 'long-distance', basis: 'idea', name: 'Waterloo–Fort Wayne', feeds: 'lake-shore', at: 'Waterloo', funder: 'amtrak', contract: 'contracted', miles: 28, rt: 2, riders: 8000, farebox: 0.35, loss: 0.4,
      why: 'Fort Wayne\'s nearest Amtrak stop is Waterloo, Indiana, about 25 miles north.', src: ['est'] }
  ],
  src: ['sjjpa-thruway-study', 'amtrak-fy24-profile', 'usc-24305']
};
