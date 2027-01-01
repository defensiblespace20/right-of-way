// Right of Way: through cars and trains that split (engine: js/engine/through.js).
//   section: one train that divides, with cars for each end. Its route already holds both ends' riders, cars and costs.
//   join: cars of one train that ride on behind another train past the point where the two meet.
// E marks a game estimate; the rest is sourced in RW.data.sources.
RW.data.through = {
  src: ['rpa-route-sheets', 'rpa-sunset-2020', 'caplimited-pip', 'crescent-star', 'est'],
  changeLoss: 0.4,        // riders lost when a trip needs a change of trains; Amtrak's 2010 Capitol Limited plan, as quoted by readers of it
  minMarket: 0.06,        // E: a join's market is at least this share of the joined route's riders (the Sunset's is about 12%)
  freqElast: 0.8,         // E: riders against the number of trains a day that carry the cars
  sleeperShare: 0.3,      // E: share of through riders who want a sleeper; long trips draw more than the 18% average
  sleeperYield: 3,        // E: a sleeper fare against a coach fare, on a state train with no sleepers of its own
  switchCost: 1.0,        // E: $M a year to switch cars once a day each way at the junction
  otpLink: 0.12,          // E: points of on-time performance lost per point the other train runs late, past otpSlack
  otpSlack: 15,
  sharedTrips: 0.4,       // E: share of a dividing train's riders who travel only on the part before the split
  sectionOtp: 1,          // E: points a dividing train gains when it no longer has to be split and joined
  endMeter: { authorizers: -2 }, backMeter: { authorizers: 1 },
  ask: { pc: 2, base: 0.65, perMeter: 0.008, min: 0.1, max: 0.95, retryQ: 4 },
  maxCars: 4, maxTrain: 16,
  pairs: [
    { id: 'eb-portland', kind: 'section', main: 'empire-builder', at: 'Spokane', to: 'Portland', rest: 'Seattle', share: 0.22, coach0: 2, sleeper0: 1,
      note: 'Portland, Vancouver, Pasco, Wishram and Bingen had about 92,000 of the train\'s boardings and arrivals in 2024; the share of riders is an estimate from that.' },
    { id: 'lsl-boston', kind: 'section', main: 'lake-shore', at: 'Albany', to: 'Boston', rest: 'New York', share: 0.24, coach0: 1, sleeper0: 1,
      note: 'Boston, Worcester, Springfield, Pittsfield and Framingham had about 100,000 boardings and arrivals in 2024; the share of riders is an estimate from that. Boston riders had to change at Albany from about 2003 to 2008.' },
    { id: 'eagle-la', kind: 'join', today: true, main: ['texas-eagle'], other: 'sunset-limited', at: 'San Antonio', to: 'Los Angeles', from: 'Chicago', milesA: 1306, milesB: 1422, coach0: 1, sleeper0: 1, market: 12000,
      note: 'About 11,800 trips a year used these cars in FY2017. They run on the Sunset Limited\'s days, so they would run daily if it did.' },
    { id: 'cap-ny', kind: 'join', main: ['capitol-limited', 'floridian'], other: 'pennsylvanian', at: 'Pittsburgh', to: 'New York', from: 'Chicago', milesA: 480, milesB: 444, coach0: 2, sleeper0: 1, change: 'floridian|pennsylvanian', setup: 5,
      note: 'Amtrak\'s 2010 plan for the Capitol Limited found this the best of the options it studied: one sleeper, a café and two coaches. The train needs single-level cars, and Pennsylvania has to agree. If the Capitol Limited is not running, the Floridian carries the cars.' },
    { id: 'cap-star', kind: 'join', main: ['capitol-limited'], other: 'silver-star', not: 'floridian', at: 'Washington', to: 'Florida', from: 'Chicago', milesA: 780, milesB: 1290, coach0: 2, sleeper0: 1, market: 30000, setup: 5,
      note: 'A way to keep a one-seat Chicago to Florida ride without the Floridian, which already makes this trip as one train. The Capitol Limited needs single-level cars. The market is an estimate, below what the Floridian carries through Washington because only a few cars run through.' },
    { id: 'crescent-tx', kind: 'join', main: ['crescent'], other: 'i20', at: 'Meridian', to: 'Dallas and Fort Worth', from: 'New York', milesA: 1180, milesB: 540, coach0: 2, sleeper0: 1, change: 'crescent|i20', setup: 8,
      note: 'Amtrak announced this in 2001 as the Crescent Star, but it never ran. It needs the Fort Worth to Meridian route.' },
    { id: 'zephyr-pioneer', kind: 'join', main: ['california-zephyr'], other: 'pioneer', at: 'Denver', to: 'Portland and Seattle', from: 'Chicago', milesA: 1038, milesB: 1650, coach0: 1, sleeper0: 1, change: 'california-zephyr|pioneer', setup: 5,
      note: 'The Pioneer ran as part of the Zephyr from Chicago in the 1980s and 1990s.' },
    { id: 'zephyr-wind', kind: 'join', main: ['california-zephyr'], other: 'desert-wind', at: 'Denver', to: 'Las Vegas and Los Angeles', from: 'Chicago', milesA: 1038, milesB: 1350, coach0: 1, sleeper0: 1, change: 'california-zephyr|desert-wind', setup: 5,
      note: 'The Desert Wind ran as part of the Zephyr from Chicago in the 1980s and 1990s.' }
  ]
};
