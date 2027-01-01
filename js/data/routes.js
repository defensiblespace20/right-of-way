// Right of Way: the 45 routes.
// riders25: FY25 ridership (src fy25-ridership); the game starts from FY26 riders (RW.data.riders26 at the end of this file). otp26: customer OTP for FY26 Q1 and Q2 (src fra-fy26q2).
// miles: typical train run length used for train-miles, rt: daily round trips at game start,
// rt0: round trips behind the riders25 figure, hosts: share of route-miles by owner,
// all three from public timetables (src timetable, approximate).
// season: share of annual riders in FY Q1..Q4 (Oct-Dec, Jan-Mar, Apr-Jun, Jul-Sep), with seasonNote on its source.
// Long-distance routes: family is the equipment type in service (single-level Amfleet II and Viewliner, or
// bilevel Superliner); families lists the types the route can take (see RW.data.compat for why); coaches and
// sleepers are cars per train, and the rest of "cars" are diners, lounges and baggage (src est, from typical consists).
// Host codes: AMTK Amtrak-owned, UP, BNSF, CSX, NS, CN, CPKC (Class I), COMM commuter or state owner
// (Metro-North, MBTA, Metra, SCRRA, NCTD, VPRA, NCRR, MDOT, Sound Transit), SHORT regional railroads.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.routes = [
  {"id":"acela","name":"Acela","line":"NEC","sponsor":null,"hosts":{"AMTK":0.8,"COMM":0.2},"miles":360,"rt":16,"rt0":16,"pools":["acela"],"cars":8,"riders25":3153621,"otp26":[76,67],"season":[0.262,0.227,0.261,0.250],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"ner","name":"Northeast Regional","line":"NEC","sponsor":null,"hosts":{"AMTK":0.8,"COMM":0.2},"miles":300,"rt":24,"rt0":24,"pools":["amfleet1","elecLoco"],"cars":8,"riders25":12018536,"otp26":[80,75],"season":[0.258,0.220,0.263,0.259],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},

  {"id":"downeaster","name":"Downeaster","line":"SS","sponsor":"Maine (NNEPRA)","hosts":{"CSX":0.55,"COMM":0.45},"miles":145,"rt":5,"rt0":5,"pools":["amfleet1","dieselLoco"],"cars":5,"riders25":549120,"otp26":[86,86],"season":[0.273,0.220,0.202,0.305],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"empire-south","name":"Empire Service (New York to Albany)","line":"SS","sponsor":"New York","hosts":{"AMTK":0.5,"COMM":0.5},"miles":142,"rt":13,"rt0":13,"pools":["amfleet1","dieselLoco"],"cars":5,"riders25":1351223,"otp26":[86,84],"season":[0.281,0.238,0.250,0.231],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"empire-west","name":"Empire Service West (Buffalo and Niagara Falls)","line":"SS","sponsor":"New York","hosts":{"CSX":0.8,"AMTK":0.2},"miles":460,"rt":3,"rt0":3,"pools":["amfleet1","dieselLoco"],"cars":5,"riders25":325095,"otp26":[83,77],"note":"FRA's New York to Niagara Falls OTP row. Riders: 70% of the FY25 Empire West and Maple Leaf total (est; Amtrak reports the two together)","season":[0.264,0.217,0.252,0.267],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"maple-leaf","name":"Maple Leaf (New York to Toronto)","line":"SS","sponsor":"New York","hosts":{"CSX":0.6,"CN":0.25,"AMTK":0.15},"miles":544,"rt":1,"rt0":1,"pools":["amfleet1","dieselLoco"],"cars":5,"riders25":139326,"otp26":[59,59],"note":"FRA's Maple Leaf OTP row. Riders: 30% of the FY25 Empire West and Maple Leaf total (est; Amtrak reports the two together, and the Maple Leaf is the one long train of four)","season":[0.264,0.217,0.252,0.267],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"adirondack","name":"Adirondack","line":"SS","sponsor":"New York","hosts":{"CPKC":0.55,"CSX":0.2,"CN":0.1,"AMTK":0.15},"miles":381,"rt":1,"rt0":1,"pools":["amfleet1","dieselLoco"],"cars":5,"riders25":83938,"otp26":[63,64],"season":[0.239,0.212,0.239,0.310],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"ethan-allen","name":"Ethan Allen Express","line":"SS","sponsor":"Vermont","hosts":{"CPKC":0.5,"SHORT":0.35,"AMTK":0.15},"miles":310,"rt":1,"rt0":1,"pools":["amfleet1","dieselLoco"],"cars":5,"riders25":85314,"otp26":[70,76],"season":[0.239,0.212,0.239,0.310],"seasonNote":"Estimate patterned on the Adirondack (summer and fall leisure peak)"},
  {"id":"vermonter","name":"Vermonter","line":"SS","sponsor":"Vermont","hosts":{"SHORT":0.45,"AMTK":0.35,"COMM":0.2},"miles":611,"rt":1,"rt0":1,"pools":["amfleet1","dieselLoco"],"cars":5,"riders25":115940,"otp26":[72,70],"season":[0.239,0.212,0.239,0.310],"seasonNote":"Estimate patterned on the Adirondack (summer and fall leisure peak)"},
  {"id":"hartford","name":"New Haven to Springfield","line":"SS","sponsor":"Connecticut and Massachusetts","hosts":{"AMTK":1.0},"miles":62,"rt":8,"rt0":8,"pools":["amfleet1","dieselLoco"],"cars":3,"riders25":474990,"otp26":[88,84],"note":"OTP is FRA's Springfield Shuttles row","season":[0.255,0.226,0.263,0.257],"seasonNote":"Estimate: NEC line profile (FRA data for the shuttles was distorted by FY25 service disruptions)"},
  {"id":"keystone","name":"Keystone","line":"SS","sponsor":"Pennsylvania","hosts":{"AMTK":1.0},"miles":195,"rt":13,"rt0":13,"pools":["amfleet1","elecLoco"],"cars":5,"riders25":1330349,"otp26":[90,86],"season":[0.253,0.228,0.255,0.264],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"pennsylvanian","name":"Pennsylvanian","line":"SS","sponsor":"Pennsylvania","hosts":{"NS":0.6,"AMTK":0.4},"miles":444,"rt":2,"rt0":1,"pools":["amfleet1","dieselLoco"],"cars":5,"riders25":236003,"otp26":[89,80],"note":"Second daily round trip began November 18, 2026 (src inquirer-oct26)","season":[0.268,0.221,0.256,0.256],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"va-newport-news","name":"Northeast Regional to Newport News","line":"SS","sponsor":"Virginia (VPRA)","hosts":{"AMTK":0.35,"COMM":0.4,"CSX":0.25},"miles":190,"rt":2,"rt0":2,"pools":["amfleet1","dieselLoco"],"cars":7,"riders25":395980,"otp26":[76,72],"season":[0.256,0.226,0.260,0.258],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"va-norfolk","name":"Northeast Regional to Norfolk","line":"SS","sponsor":"Virginia (VPRA)","hosts":{"COMM":0.5,"NS":0.5},"miles":200,"rt":2,"rt0":2,"pools":["amfleet1","dieselLoco"],"cars":7,"riders25":557179,"otp26":[76,72],"season":[0.256,0.226,0.260,0.258],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"va-richmond","name":"Northeast Regional to Richmond","line":"SS","sponsor":"Virginia (VPRA)","hosts":{"COMM":0.7,"CSX":0.3},"miles":110,"rt":4,"rt0":4,"opensWith":"longBridge","note":"Virginia cut the trains that turned at Richmond in January 2026 for Long Bridge construction (src trains-longbridge); they return when the bridge opens","pools":["amfleet1","dieselLoco"],"cars":7,"riders25":155337,"otp26":[76,72],"season":[0.256,0.226,0.260,0.258],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"va-roanoke","name":"Northeast Regional to Roanoke","line":"SS","sponsor":"Virginia (VPRA)","hosts":{"NS":0.6,"COMM":0.4},"miles":245,"rt":2,"rt0":2,"pools":["amfleet1","dieselLoco"],"cars":7,"riders25":361072,"otp26":[82,75],"season":[0.264,0.226,0.259,0.250],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"mardi-gras","name":"Mardi Gras Service","line":"SS","sponsor":"Louisiana, Mississippi and Alabama","hosts":{"CSX":1.0},"miles":145,"rt":2,"rt0":2,"pools":["amfleet1","dieselLoco"],"cars":3,"riders25":18906,"annualOverride":145000,"otp26":[88,82],"note":"Began August 2025; riders25 is a partial year. Annual base 145,000 uses Amtrak's statement that first-year riders were more than twice the 71,000 forecast (src inquirer-oct26)","season":[0.264,0.220,0.251,0.265],"seasonNote":"Estimate: state-supported line profile (service began August 2025)"},
  {"id":"carolinian","name":"Carolinian","line":"SS","sponsor":"North Carolina","hosts":{"CSX":0.4,"AMTK":0.35,"COMM":0.25},"miles":704,"rt":1,"rt0":1,"pools":["amfleet1","dieselLoco"],"cars":7,"riders25":363300,"otp26":[71,67],"note":"Split from the Carolinian and Piedmont in December 2026. Riders: 49.2% of the FY25 combined total, the Carolinian's FY24 share (347,360 of 705,560: Wikipedia and the Rail Passengers Association's Piedmont fact sheet). OTP is FRA's Carolinian row","season":[0.281,0.233,0.250,0.236],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for the Carolinian and Piedmont (shares only)"},
  {"id":"piedmont","name":"Piedmont","line":"SS","sponsor":"North Carolina","hosts":{"COMM":1.0},"miles":173,"rt":5,"rt0":5,"pools":["stateNC","dieselLoco"],"cars":4,"riders25":374579,"otp26":[76,78],"note":"Split from the Carolinian and Piedmont in December 2026. Riders: the rest of the FY25 combined total. OTP is FRA's Piedmont row","season":[0.281,0.233,0.250,0.236],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for the Carolinian and Piedmont (shares only)"},
  {"id":"heartland-flyer","name":"Heartland Flyer","line":"SS","sponsor":"Oklahoma and Texas","hosts":{"BNSF":1.0},"miles":206,"rt":1,"rt0":1,"pools":["slCoach","dieselLoco"],"cars":3,"riders25":80876,"otp26":[57,67],"season":[0.259,0.210,0.272,0.259],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"wolverine","name":"Wolverine","line":"SS","sponsor":"Michigan","hosts":{"AMTK":0.45,"COMM":0.25,"CN":0.2,"NS":0.1},"miles":304,"rt":3,"rt0":3,"pools":["state"],"cars":5,"riders25":438427,"otp26":[66,71],"season":[0.262,0.225,0.251,0.262],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"blue-water","name":"Blue Water","line":"SS","sponsor":"Michigan","hosts":{"CN":0.6,"AMTK":0.4},"miles":319,"rt":1,"rt0":1,"pools":["state"],"cars":5,"riders25":177739,"otp26":[69,66],"season":[0.253,0.213,0.258,0.275],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"pere-marquette","name":"Pere Marquette","line":"SS","sponsor":"Michigan","hosts":{"CSX":0.8,"NS":0.2},"miles":176,"rt":1,"rt0":1,"pools":["state"],"cars":4,"riders25":97177,"otp26":[82,79],"season":[0.247,0.196,0.268,0.289],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"hiawatha","name":"Hiawatha","line":"SS","sponsor":"Wisconsin and Illinois","hosts":{"CPKC":0.7,"COMM":0.3},"miles":86,"rt":7,"rt0":7,"pools":["state"],"cars":5,"riders25":631990,"otp26":[87,88],"season":[0.257,0.202,0.257,0.284],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"lincoln","name":"Lincoln Service","line":"SS","sponsor":"Illinois","hosts":{"UP":0.85,"CN":0.1,"COMM":0.05},"miles":284,"rt":4,"rt0":4,"pools":["state"],"cars":5,"riders25":592735,"otp26":[68,73],"season":[0.260,0.217,0.265,0.258],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"illini-saluki","name":"Illini and Saluki","line":"SS","sponsor":"Illinois","hosts":{"CN":1.0},"miles":310,"rt":2,"rt0":2,"pools":["state"],"cars":5,"riders25":319114,"otp26":[72,80],"season":[0.264,0.220,0.251,0.265],"seasonNote":"Estimate: state-supported line profile (route chart unreadable)"},
  {"id":"il-zephyr","name":"Illinois Zephyr and Carl Sandburg","line":"SS","sponsor":"Illinois","hosts":{"BNSF":1.0},"miles":258,"rt":2,"rt0":2,"pools":["state"],"cars":5,"riders25":146049,"otp26":[73,76],"season":[0.276,0.207,0.255,0.262],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"missouri","name":"Missouri River Runner","line":"SS","sponsor":"Missouri","hosts":{"UP":1.0},"miles":283,"rt":2,"rt0":2,"pools":["state"],"cars":5,"riders25":196989,"otp26":[77,88],"season":[0.260,0.212,0.257,0.271],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"borealis","name":"Borealis","line":"SS","sponsor":"Minnesota and Wisconsin","hosts":{"CPKC":0.9,"COMM":0.1},"miles":411,"rt":1,"rt0":1,"pools":["slCoach","dieselLoco"],"cars":4,"riders25":212909,"otp26":[74,81],"season":[0.291,0.216,0.235,0.258],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"surfliner","name":"Pacific Surfliner","line":"SS","sponsor":"California (LOSSAN)","hosts":{"COMM":0.6,"UP":0.25,"BNSF":0.15},"miles":180,"rt":13,"rt0":13,"pools":["stateCA"],"cars":6,"riders25":2043059,"otp26":[85,84],"season":[0.259,0.213,0.235,0.292],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"capitol-corridor","name":"Capitol Corridor","line":"SS","sponsor":"California (CCJPA)","hosts":{"UP":0.95,"COMM":0.05},"miles":130,"rt":15,"rt0":15,"pools":["stateCA"],"cars":5,"riders25":1138753,"otp26":[89,85],"season":[0.257,0.210,0.249,0.283],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"gold-runner","name":"Gold Runner","line":"SS","sponsor":"California (SJJPA)","hosts":{"BNSF":0.75,"UP":0.25},"miles":280,"rt":7,"rt0":7,"pools":["stateCA"],"cars":5,"riders25":899903,"otp26":[63,71],"season":[0.269,0.229,0.253,0.249],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"cascades","name":"Amtrak Cascades","line":"SS","sponsor":"Washington and Oregon","hosts":{"BNSF":0.8,"UP":0.15,"COMM":0.05},"miles":250,"rt":7,"rt0":7,"pools":["airo"],"cars":6,"riders25":951397,"otp26":[76,75],"season":[0.272,0.216,0.242,0.271],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},

  {"id":"floridian","name":"Floridian","line":"LD","sponsor":null,"hosts":{"CSX":0.65,"NS":0.25,"COMM":0.05,"AMTK":0.05},"miles":1980,"rt":1,"rt0":1,"pools":[],"family":"single","families":["single","bilevel"],"coaches":4,"sleepers":3,"cars":9,"riders25":560974,"otp26":[44,40],"note":"Replaced the Capitol Limited and Silver Star in November 2024; riders25 sums the Floridian (504,332) with October 2024 Silver Star (38,138) and Capitol Limited (18,504) riders","season":[0.265,0.285,0.240,0.210],"seasonNote":"Estimate: Florida trains peak in winter; shape chosen so the long-distance line matches FRA FY25 quarterly totals"},
  {"id":"silver-meteor","name":"Silver Meteor","line":"LD","sponsor":null,"hosts":{"CSX":0.7,"AMTK":0.17,"COMM":0.13},"miles":1389,"rt":1,"rt0":1,"pools":[],"family":"single","families":["single"],"coaches":4,"sleepers":3,"cars":9,"riders25":331917,"otp26":[67,63],"season":[0.265,0.285,0.240,0.210],"seasonNote":"Estimate: Florida trains peak in winter; shape chosen so the long-distance line matches FRA FY25 quarterly totals"},
  {"id":"palmetto","name":"Palmetto","line":"LD","sponsor":null,"hosts":{"CSX":0.6,"AMTK":0.28,"COMM":0.12},"miles":829,"rt":1,"rt0":1,"pools":[],"family":"single","families":["single","airo"],"coaches":6,"sleepers":0,"cars":7,"riders25":357200,"otp26":[83,79],"season":[0.265,0.285,0.240,0.210],"seasonNote":"Estimate: Florida trains peak in winter; shape chosen so the long-distance line matches FRA FY25 quarterly totals"},
  {"id":"auto-train","name":"Auto Train","line":"LD","sponsor":null,"hosts":{"CSX":1.0},"miles":855,"rt":1,"rt0":1,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":4,"sleepers":8,"cars":16,"riders25":265952,"otp26":[83,64],"season":[0.233,0.259,0.271,0.237],"seasonNote":"FRA FY25 Q4 report, route-profile deboardings for FY25 Q1 to Q4 (shares only)"},
  {"id":"city-of-new-orleans","name":"City of New Orleans","line":"LD","sponsor":null,"hosts":{"CN":1.0},"miles":934,"rt":1,"rt0":1,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":4,"sleepers":2,"cars":8,"riders25":234687,"otp26":[78,79],"season":[0.282,0.220,0.256,0.243],"seasonNote":"Estimate: residual long-distance profile so the line matches FRA FY25 quarterly totals (FY25 Q1 to Q4 reports)"},
  {"id":"crescent","name":"Crescent","line":"LD","sponsor":null,"hosts":{"NS":0.75,"AMTK":0.17,"COMM":0.08},"miles":1377,"rt":1,"rt0":1,"pools":[],"family":"single","families":["single"],"coaches":5,"sleepers":2,"cars":9,"riders25":316213,"otp26":[76,77],"season":[0.282,0.220,0.256,0.243],"seasonNote":"Estimate: residual long-distance profile so the line matches FRA FY25 quarterly totals (FY25 Q1 to Q4 reports)"},
  {"id":"cardinal","name":"Cardinal","line":"LD","sponsor":null,"hosts":{"CSX":0.65,"AMTK":0.2,"NS":0.1,"COMM":0.05},"miles":1147,"rt":0.43,"rt0":0.43,"pools":[],"family":"single","families":["single"],"coaches":4,"sleepers":1,"cars":7,"riders25":98583,"otp26":[56,55],"note":"Runs three days a week","season":[0.282,0.220,0.256,0.243],"seasonNote":"Estimate: residual long-distance profile so the line matches FRA FY25 quarterly totals (FY25 Q1 to Q4 reports)"},
  {"id":"lake-shore","name":"Lake Shore Limited","line":"LD","sponsor":null,"hosts":{"CSX":0.65,"NS":0.25,"COMM":0.1},"miles":959,"rt":1,"rt0":1,"pools":[],"family":"single","families":["single"],"coaches":4,"sleepers":3,"cars":10,"riders25":382881,"otp26":[78,66],"season":[0.282,0.220,0.256,0.243],"seasonNote":"Estimate: residual long-distance profile so the line matches FRA FY25 quarterly totals (FY25 Q1 to Q4 reports)"},
  {"id":"empire-builder","name":"Empire Builder","line":"LD","sponsor":null,"hosts":{"BNSF":0.95,"CPKC":0.05},"miles":2206,"rt":1,"rt0":1,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":4,"sleepers":4,"cars":10,"riders25":364495,"otp26":[61,56],"season":[0.235,0.200,0.270,0.295],"seasonNote":"Estimate: western scenic trains peak in summer; shape chosen so the long-distance line matches FRA FY25 quarterly totals"},
  {"id":"california-zephyr","name":"California Zephyr","line":"LD","sponsor":null,"hosts":{"UP":0.7,"BNSF":0.3},"miles":2438,"rt":1,"rt0":1,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":4,"sleepers":3,"cars":9,"riders25":403142,"otp26":[71,67],"season":[0.235,0.200,0.270,0.295],"seasonNote":"Estimate: western scenic trains peak in summer; shape chosen so the long-distance line matches FRA FY25 quarterly totals"},
  {"id":"southwest-chief","name":"Southwest Chief","line":"LD","sponsor":null,"hosts":{"BNSF":0.9,"COMM":0.1},"miles":2265,"rt":1,"rt0":1,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":4,"sleepers":3,"cars":9,"riders25":294359,"otp26":[40,39],"season":[0.235,0.200,0.270,0.295],"seasonNote":"Estimate: western scenic trains peak in summer; shape chosen so the long-distance line matches FRA FY25 quarterly totals"},
  {"id":"coast-starlight","name":"Coast Starlight","line":"LD","sponsor":null,"hosts":{"UP":0.85,"BNSF":0.1,"COMM":0.05},"miles":1377,"rt":1,"rt0":1,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":4,"sleepers":3,"cars":9,"riders25":375571,"otp26":[68,67],"season":[0.235,0.200,0.270,0.295],"seasonNote":"Estimate: western scenic trains peak in summer; shape chosen so the long-distance line matches FRA FY25 quarterly totals"},
  {"id":"texas-eagle","name":"Texas Eagle","line":"LD","sponsor":null,"hosts":{"UP":0.95,"COMM":0.05},"miles":1306,"rt":1,"rt0":1,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":3,"sleepers":2,"cars":7,"riders25":372135,"otp26":[62,65],"season":[0.282,0.220,0.256,0.243],"seasonNote":"Estimate: residual long-distance profile so the line matches FRA FY25 quarterly totals (FY25 Q1 to Q4 reports)"},
  {"id":"sunset-limited","name":"Sunset Limited","line":"LD","sponsor":null,"hosts":{"UP":1.0},"miles":1995,"rt":0.43,"rt0":0.43,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":4,"sleepers":2,"cars":8,"riders25":91493,"otp26":[75,62],"note":"Runs three days a week","season":[0.282,0.220,0.256,0.243],"seasonNote":"Estimate: residual long-distance profile so the line matches FRA FY25 quarterly totals (FY25 Q1 to Q4 reports)"}
];

// Routes that can be restored by an initiative. Not in service at game start.
RW.data.restorable = [
  {"id":"capitol-limited","name":"Capitol Limited","line":"LD","sponsor":null,"hosts":{"CSX":0.55,"NS":0.45},"miles":780,"rt":1,"rt0":1,"pools":[],"family":"bilevel","families":["single","bilevel"],"coaches":3,"sleepers":3,"cars":8,"riders25":163136,"otp26":[60,60],"season":[0.282,0.220,0.256,0.243],"seasonNote":"Estimate: residual long-distance profile","note":"riders25 is the FY24 figure, its last full year (src fy25-ridership). OTP is an estimate."},
  {"id":"silver-star","name":"Silver Star","line":"LD","sponsor":null,"hosts":{"CSX":0.75,"AMTK":0.15,"COMM":0.1},"miles":1522,"rt":1,"rt0":1,"pools":[],"family":"single","families":["single"],"coaches":5,"sleepers":2,"cars":9,"riders25":388122,"otp26":[60,60],"season":[0.265,0.285,0.240,0.210],"seasonNote":"Estimate: Florida trains peak in winter","note":"riders25 is the FY24 figure (src fy25-ridership). OTP is an estimate. Restoring both trains replaces the Floridian."}
];

// FY26 ridership by route (src fy26-ridership): the game's base riders. Amtrak's FY26 report moved most
// Washington–Richmond riders to Washington–Newport News, so those two share their FY26 total in FY25 proportions.
// The Carolinian and Piedmont are reported together; they are split by their FY24 shares (49.2% Carolinian).
// "carolinian-piedmont" stays for games begun before December 2026, which keep the two as one route.
// Virginia: FY26 had 381,832 riders on the Newport News trains and 149,791 on the Richmond trains cut in January 2026 for
// Long Bridge work. The Newport News trains, which make the same stops as far as Richmond, start with both (est), and give
// the 149,791 back when the Richmond trains return (RW.data.virginia2030.moved). The Richmond figure below is for the four
// trains a day they return with: 149,791 on two, raised by the frequency response (est).
RW.data.riders26 = {
  "acela": 3305892,
  "ner": 12915590,
  "downeaster": 579776,
  "empire-south": 1388301,
  "empire-west": 336820,
  "maple-leaf": 144352,
  "adirondack": 89157,
  "ethan-allen": 90997,
  "vermonter": 110903,
  "hartford": 524788,
  "keystone": 1480827,
  "pennsylvanian": 238760,
  "va-norfolk": 516902,
  "va-roanoke": 379036,
  "carolinian-piedmont": 731083,
  "carolinian": 359700,
  "piedmont": 371383,
  "heartland-flyer": 77455,
  "wolverine": 475234,
  "blue-water": 176755,
  "pere-marquette": 96243,
  "hiawatha": 639994,
  "lincoln": 594215,
  "illini-saluki": 317754,
  "il-zephyr": 150736,
  "missouri": 216696,
  "borealis": 206026,
  "surfliner": 2842026,
  "capitol-corridor": 1366966,
  "gold-runner": 935116,
  "cascades": 945466,
  "floridian": 566174,
  "silver-meteor": 361666,
  "palmetto": 328326,
  "auto-train": 278943,
  "city-of-new-orleans": 228972,
  "crescent": 337937,
  "cardinal": 84536,
  "lake-shore": 365171,
  "empire-builder": 368613,
  "california-zephyr": 390911,
  "southwest-chief": 303118,
  "coast-starlight": 413077,
  "texas-eagle": 383251,
  "sunset-limited": 104680,
  "va-newport-news": 531623,
  "va-richmond": 227000
};
// riders drawn by new or larger trains that went into service around the game's start (est: ramps over rampQ
// quarters from turn 0). Cascades: Airo sets from Sept. 30, 2026; Hiawatha: six Venture coaches and three cab cars
// due late 2026; Borealis: a fourth car from October 2026, still near 80% full.
RW.data.newEquipLift = {
  "cascades": {"gain": 0.2, "rampQ": 4, "src": "cascades-airo"},
  "hiawatha": {"gain": 0.1, "rampQ": 3, "src": "hiawatha-venture"},
  "borealis": {"gain": 0.15, "rampQ": 2, "src": "borealis-4th"}
};
