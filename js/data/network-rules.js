// Right of Way: how riders choose between trains and connections (engine: js/engine/network.js).
RW.data.networkRules = {
  src: ['nhts-od', 'fhwa-taf', 'fra-connectivity-fy25', 'rpa-route-sheets', 'est'],
  milesPerUnit: 3.01,                              // map units to miles, straight line
  mph: { NEC: 70, SS: 53, LD: 48 },                // average speeds (est)
  hour: { NEC: 0.15, SS: 0.15, LD: 0.05 },         // what an extra hour against driving or flying costs a train, by kind (est, set against
  dist: { NEC: 1, SS: 1, LD: 1.3 },                //   trip lengths in the Rail Passengers Association's 2024 route sheets)
  freq: { NEC: 0.6, SS: 0.6, LD: 0.9 },            // riders against trains, as in params.js
  nest: 0.75,                                      // how far trains between the same places compete: 1 would add up, 0 would share a fixed total (est)
  wait: 4, detour: 1.6,                            // hours lost changing trains at one train a day; the longest way round worth taking
  skip: ['auto-train', 'long-island', 'berkshire-flyer', 'capitol-limited', 'silver-star'],
  meetFreq: 0.5, meetOtp: 0.006,                   // connecting riders against the other route's trains, and per point of its on-time performance (est)
  maxGain: 0.35, maxLoss: 0.4                      // the most connections, or other trains, can add to or take from one route's riders
};
