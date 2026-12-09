// Right of Way: special initiatives (excursion trains, fare sales, naming rights, 110 mph pilots, the overnight
// NEC sleeper, congressional ride-alongs) and the charter and private-car program set on the Timetable.
// Dollar figures are $M and, unless a source says otherwise, game estimates.
var RW = (typeof RW !== 'undefined') ? RW : {};
RW.data = RW.data || {};

RW.data.specials = {
  // Seasonal excursion trains. Once set up, each runs every year in its season (fq: 1 Oct-Dec, 2 Jan-Mar,
  // 3 Apr-Jun, 4 Jul-Sep), borrowing cars from a pool for that quarter.
  "excursion": {"pc": 2, "lagQ": 1, "trains": [
    {"id": "skiTrain", "name": "Winter Park Express ski train (Denver to Winter Park)", "fq": 2, "season": "January to March", "pool": "slCoach", "cars": 8, "setup": 3, "revQ": 4.5, "costQ": 3.0, "meters": {"riders": 1, "states": 1}},
    {"id": "foliage", "name": "Fall foliage specials (Hudson Valley, Adirondacks and Vermont)", "fq": 1, "season": "October to December", "pool": "amfleet1", "cars": 10, "setup": 2, "revQ": 3.5, "costQ": 2.4, "meters": {"riders": 1, "states": 1}},
    {"id": "summer", "name": "Summer weekend trains to the Berkshires and Cape Cod", "fq": 4, "season": "July to September", "pool": "amfleet1", "cars": 8, "setup": 2, "revQ": 3.0, "costQ": 2.1, "meters": {"riders": 1, "states": 1}}
  ]},
  // A one-quarter fare sale across the network.
  "fareSale": {"pc": 0, "riders": 0.10, "yield": -0.15, "otp": -1, "meters": {"riders": 3}, "retryQ": 4},
  // Naming rights at stations Amtrak owns: a lump sum for a 20-year deal, into working capital.
  "naming": {"pc": 2, "meters": {"states": -2, "riders": -2}, "stations": [
    {"id": "nyp", "name": "New York Penn Station", "value": 150},
    {"id": "wus", "name": "Washington Union Station", "value": 90},
    {"id": "cus", "name": "Chicago Union Station", "value": 80},
    {"id": "phl", "name": "Philadelphia 30th Street Station", "value": 70},
    {"id": "bal", "name": "Baltimore Penn Station", "value": 25},
    {"id": "wil", "name": "Wilmington (Joseph R. Biden, Jr. Railroad Station)", "value": 15, "extraMeters": {"authorizers": -4}, "note": "Renaming a station named for a former president and senator angers Congress."},
    {"id": "pvd", "name": "Providence Station", "value": 15},
    {"id": "hbg", "name": "Harrisburg Transportation Center", "value": 8},
    {"id": "lnc", "name": "Lancaster Station", "value": 6}
  ]},
  // Raise top speeds on part of a state corridor. The state pays half; the track owner must agree.
  "hsr": {"pc": 3, "studyCost": 3, "buildQ": 6, "amtrakShare": 0.5, "retryQ": 4, "baseChance": 0.35, "relSlope": 0.006, "meters": {"states": 3, "usdot": 2}, "segments": [
    {"id": "hartford", "route": "hartford", "name": "Hartford Line, New Haven to Springfield, to 110 mph", "cost": 120, "speedup": 0.08, "chance": 0.9},
    {"id": "hudson", "route": "empire-south", "name": "Hudson Line, Poughkeepsie to Schenectady, to 110 mph", "cost": 150, "speedup": 0.07, "chance": 0.85},
    {"id": "hiawatha", "route": "hiawatha", "name": "Chicago to Milwaukee, to 90 mph", "cost": 180, "speedup": 0.08, "host": "CPKC"},
    {"id": "dc2rva", "route": "va-richmond", "name": "Washington to Richmond, to 90 mph", "cost": 200, "speedup": 0.08, "host": "CSX", "chance": 0.6},
    {"id": "cascades", "route": "cascades", "name": "Seattle to Portland, 110 mph sections", "cost": 250, "speedup": 0.10, "host": "BNSF"},
    {"id": "capitol", "route": "capitol-corridor", "name": "Sacramento to Oakland, to 90 mph", "cost": 150, "speedup": 0.06, "host": "UP"}
  ]},
  // Sleeping cars on the overnight Northeast Regional between Boston and Washington.
  "nightSleeper": {"pc": 3, "setup": 4, "lagQ": 2, "pool": "vlSleeper", "cars": 4, "revQ": 2.4, "costQ": 1.6, "sogrQ": -0.05,
    "meters": {"riders": 2, "necPartners": -1}},
  // Invite members of Congress to ride a train. Whether it runs on time decides how they take it.
  "rideAlong": {"pc": 4, "retryQ": 4, "onTime": {"approps": 4, "authorizers": 4}, "late": {"approps": -3, "authorizers": -3}, "stuck": {"approps": -6, "authorizers": -6, "board": -1}, "stuckShare": 0.2},
  // Charter trains and private cars carried on long-distance trains, set on the Timetable each quarter.
  "charter": {"default": "standard", "levels": {
    "low": {"name": "Low rates", "revQ": 2.4, "costQ": 1.6, "otp": -0.6, "meters": {"riders": 0.3, "authorizers": 0.15}, "describe": "More private cars and charters; rail fans and their members of Congress are happy; more switching delays long-distance trains."},
    "standard": {"name": "Standard rates", "revQ": 2.0, "costQ": 1.2, "otp": -0.4, "meters": {}, "describe": "Today's program."},
    "premium": {"name": "Premium rates", "revQ": 1.7, "costQ": 0.8, "otp": -0.25, "meters": {"riders": -0.2}, "describe": "Fewer moves at higher rates; some owners grumble."},
    "suspended": {"name": "Suspended", "revQ": 0, "costQ": 0.3, "otp": 0, "meters": {"riders": -0.4, "authorizers": -0.4, "states": -0.2}, "describe": "No charters or private cars: the program revenue is gone (some fixed costs stay) and long-distance trains run a little more on time, but rail fans, private-car owners and their allies in Congress object every quarter."}
  }},
  "src": ["est", "Amtrak ran the Winter Park Express from 2017 to 2020 and the Berkshire Flyer since 2022, and carried sleepers on the overnight Boston to Washington train (Night Owl, then Twilight Shoreliner) until 2003. Michigan, Illinois and the Keystone corridor run at 110 mph. Amtrak cut its charter and private-car program in 2018 and drew criticism from Congress. Costs, revenues and effects are game estimates."]
};

// National parks partnership: a marketing program (see RW.data.programs)
RW.data.parksProgram = {"id": "parks", "name": "National parks partnership", "group": "Partnerships", "cost": 8, "kind": "op", "pc": 3,
  "lagQ": 1, "rampQ": 2, "holdQ": 99, "halfLifeQ": null, "once": true, "meters": {"riders": 2},
  "effects": [{"routes": ["empire-builder", "southwest-chief", "california-zephyr", "coast-starlight", "cardinal", "sunset-limited", "texas-eagle"], "riders": 0.025},
              {"routes": ["empire-builder", "southwest-chief", "california-zephyr", "coast-starlight", "cardinal", "sunset-limited", "texas-eagle"], "segment": "sleeper", "riders": 0.02}],
  "describe": "Market train travel with the National Park Service: Glacier on the Empire Builder, the Grand Canyon on the Southwest Chief, the New River Gorge on the Cardinal. More leisure riders on seven long-distance trains."};
if (RW.data.programs && !RW.data.programs.some(function (p) { return p.id === "parks"; })) RW.data.programs.push(RW.data.parksProgram);
