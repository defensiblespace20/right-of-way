// Right of Way: model coefficients. Every value here is an assumption (A) from transport
// literature or chosen for balance. Change them here; the engine reads nothing hard-coded.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.params = {
  "seasonRiders": [0.259, 0.224, 0.257, 0.260],  // systemwide FY Q1..Q4 share of annual riders, FRA FY25 Q1-Q4 reports (8.93, 7.73, 8.85, 8.95M); used for board plans. Routes use their own profiles in routes.js
  "seasonDelay":  [0.95, 1.05, 1.00, 1.15],      // third-party delay multiplier by FY quarter (winter, summer heat)
  "planResultSeason": [-11, 25, 6, -20],         // $M added to each quarter's share of the board's result plan so its seasonal shape matches the model's (costs do not follow riders through the year); sums to zero. Game balance, measured from default play
  "startLagYears": 0.83,                         // FY26 midpoint (April 2026) to the middle of the first quarter played (February 2027)
  "trendGrowthAnnual": 0.035,                    // underlying demand growth
  "trendGrowthLongRun": 0.01,                    // endless mode: growth fades to this after the first five years (est: long-run intercity travel growth)
  "trendFadeHalfLifeYears": 3,
  "costInflationAnnual": 0.03,                   // labor and materials
  "fareIndexAnnual": 0.025,                      // baseline fare path; the fare lever is relative to this
  "fixedCostShare": 0.35,                        // route cost that does not vary with train-miles
  "timeCostShare": 0.35,                         // share of train-mile cost that follows hours rather than miles (train and onboard crews, fuel at idle, daily servicing); est
  "carCostShare": 0.3,                           // share of train-mile cost that scales with consist length (sleepers count 1.5 cars)
  "elasticity": {
    "freq": {"NEC": 0.6, "SS": 0.6, "LD": 0.9},
    "fare": {"acela": -0.4, "NEC": -0.6, "SS": -0.8, "LD": -0.7},
    "otpPerPoint": 0.004,
    "tripTime": {"NEC": 0.8, "SS": 0.8, "LD": 0.3}
  },
  "capacityHeadroom": {"acela": 1.06, "NEC": 1.08, "SS": 1.3, "LD": 1.12},   // seats in the peak quarter over that quarter's average demand at FY26 levels
  "demandCv": {"NEC": 0.3, "SS": 0.25, "LD": 0.3},                         // day-to-day and train-to-train variation in demand; drives sell-outs
  "scarcityYieldMax": 0.06,
  "fareMin": -20, "fareMax": 30,                  // route fare lever, percent against the baseline fare path
  "demandNoiseSd": {"NEC": 0.03, "SS": 0.04, "LD": 0.05, "sleeper": 0.06},       // quarter-to-quarter luck in demand by route
  "forecastErrorSd": {"NEC": 0.03, "SS": 0.04, "LD": 0.05, "sleeper": 0.07},     // planning department's error on next quarter's demand
  "delayMix": {                                   // share of lateness by cause when the route has freight hosts
    "NEC": {"host": 0.15, "amtrak": 0.55, "third": 0.30},
    "SS":  {"host": 0.55, "amtrak": 0.25, "third": 0.20},
    "LD":  {"host": 0.60, "amtrak": 0.25, "third": 0.15}
  },
  "paddingOtpPerPoint": 1.2,                      // OTP points gained per 1% of schedule padding added
  "paddingMax": 10,
  "otpNoiseSd": 2.5,
  "hostIncentiveMaxCut": 0.25,                    // max share of host delay removed by incentive payments
  "hostIncentiveScale": 6,                        // $M a quarter per host for ~63% of the max effect
  "stbWinCut": 0.30,
  "stbQuarters": [5, 9],                          // a complaint takes this many quarters to resolve
  "stbWinChance": 0.6,
  "sogrDecayQ": 0.5,
  "sogrPerMillion": 0.0015,
  "outageEfficiency": {"light": 0.5, "standard": 1.0, "heavy": 1.5},
  "outageNecDelay": {"light": 0.0, "standard": 0.06, "heavy": 0.18},
  "sogrNecDelayPerPoint": 0.012,
  "megaprojectDeferralPenaltyQ": 0.01,
  "fleet": {
    "conditionDecayOld": 0.006,                  // per quarter for pools over 35 years
    "conditionDecayNew": 0.002,
    "overhaul": {"low": 0.0, "normal": 0.006, "high": 0.012},
    "overhaulCostPerUnitQ": {"low": 0.0, "normal": 0.05, "high": 0.11},   // $M per unit per quarter, capital
    "maintK": {"airo": 0.7},   // overhaul cost per unit relative to the fleet average: Airo about $140k-190k a year against $220k-280k for an Amfleet I (estimates a player sent; not from an official source). Amtrak OIG report OIG-A-2024-004 (Feb 2024) gives no per-car costs, but found 900+ units sidelined in CY2022 waiting on parts and 76% of mechanics cannibalizing parts
    "cannibalAvail": 0.03, "cannibalDecay": 0.008,
    "spareRatio": 1.05,
    // equipment a route ties up follows its trainset cycle (running time both ways plus turnaround at each end),
    // not its car-miles: a long western train sits in fewer terminals per mile than a short eastern one (est)
    "cycle": {"mph": {"LD": 45, "SS": 50, "NEC": 65}, "turnH": {"LD": 12, "SS": 2, "NEC": 1.5}},
    "lostAvailDelay": 1.5,
    // Amtrak-caused delay per point of locomotive availability a route's own diesels have above or below the fleet's
    // average (Chargers about 0.93, P42s about 0.80). Amtrak says the ALC-42s now run more miles between service
    // interruptions than the P42s but publishes no figures, so the size of the effect is a game estimate (src alc42-reliability)
    "locoDelay": 1.5,
    "acela1": {"keepCostQ": 2.5, "conditionDecay": 0.012, "retireAt": 20, "delayPerShare": 1.0},
    "teething": {"rush": 0.10, "standard": 0.04, "careful": 0.0},
    "pace": {"rush": 1.34, "standard": 1.0, "careful": 0.67}
  },
  "workforce": {
    "attritionQ": 0.02, "hireCapMin": 600, "hireCapShare": 0.06, "otAttritionPer5": 0.01, "graduateRate": 0.85,
    "traineeCostQ": 20, "otPremium": 0.5, "laborShareOfCost": 0.5
  },
  "stateShareSwing": {"full": 0.08, "phase": 0.03, "absorb": 0.0},
  "politicalCapitalPerQ": 6,
  "politicalCapitalMax": 60,          // what a new leader can hold; it grows with successful years (pcCapGrowth)
  // at the end of each fiscal year the cap rises by step when board confidence is goodBc or higher, up to max, and
  // falls by step below badBc, never under politicalCapitalMax (game balance)
  "pcCapGrowth": {"goodBc": 50, "badBc": 35, "step": 5, "max": 120},
  // finished projects: political capital each adds every quarter for good, up to max in total, and how far the same
  // total raises the level appropriator relations drift toward (relK points for each point, up to relMax). Corridor
  // upgrades (sidings, 110 mph and so on) don't count. Game balance: if megaprojects finish too easily, cut relK first
  "projectPc": {"corridor": 0.25, "capacity": 0.25, "ld": 0.5, "mega": 1, "max": 6, "relK": 1, "relMax": 6},
  // what the result against plan does to board confidence: a point for each perPoint $M a quarter at January 2027's size,
  // more as ticket revenue grows (up to maxScale times), at most max points. Once the last four quarters made profit $M,
  // a shortfall counts profitCut as much (est, game balance)
  "boardFinance": {"perPoint": 10, "perPointYear": 40, "max": 6, "maxScale": 4, "profit": 1000, "profitCut": 0.5},
  // what moves the odds of some random events (game balance). At the midpoints the odds are what they always were
  "eventOdds": {
    "repair": {"mid": 50, "k": 0.02, "min": 0.4, "max": 1.6},   // East River tunnel fault, by NEC state of good repair
    // hostile oversight hearing: the average of appropriators and authorizers, and last quarter's on-time performance
    "hearing": {"base": 0.07, "perCrisis": 0.03, "relMid": 50, "relK": 0.015, "otpMid": 75, "otpK": 0.02, "pressK": 0.01, "min": 0.4, "max": 1.6},
    // an OIG audit in the headlines: more likely when the OIG and the press already doubt you
    "oig": {"base": 0.1, "perCrisis": 0.03, "mid": 50, "k": 0.02, "min": 0.4, "max": 1.6}
  },
  "refusalRefund": 0.5,   // share of an ask's political capital returned when the answer is no (game balance)
  "pcTrackRecord": {"goodBc": 50, "badBc": 35, "stepQ": 0.15, "max": 3},
  "govAffairs": {"maxQ": 10, "maxPc": 3, "scale": 3, "meterMax": 1, "meterScale": 4,
    "focus": {"congress": {"name": "Congress", "meters": ["approps", "authorizers"]}, "admin": {"name": "the administration (USDOT)", "meters": ["usdot"]},
              "states": {"name": "states and localities", "meters": ["states", "necPartners"]}, "public": {"name": "the public and the press", "meters": ["riders", "oversight"]}}},
  "necExtra": {"maxQ": 500, "megaMaxK": 1},
  "necTransfer": {"pc": 6, "necPartners": -3, "approps": 1},
  "initiativeSlots": 5,
  "boardReversionTo": 55,
  "meterReversion": 0.1,
  "deliveryCapQ": 1500,
  "safetyStart": 70
};

// Difficulty. Standard is the game as calibrated. Relaxed starts with a friendlier board, an easier plan
// and a lower bar for renewal; Hard the reverse. All values are game balance, not data.
// resultStep ($M a year the plan's operating result rises) went up by 15 on Dec 31, 2026, when Amtrak's real, smaller shares of the
// megaprojects freed grant money for repairs; games begun before that keep the old step (resultStepWas less).
RW.data.resultStepWas = 15;
RW.data.difficulty = {
  relaxed:  { name: 'Relaxed',  describe: 'Board confidence starts at 62; renewal at 58 or more; the board\'s plan starts lower and rises more gently.',
              bcStart: 62, renew: 58, reversionTo: 55, plan0: { riders: 0.98, result: -40, otp: -1 }, riderGrowth: 1.015, resultStep: 45, otpFloor: 74 },
  standard: { name: 'Standard', describe: 'The game as calibrated: board confidence starts at 60; renewal at 60 or more.',
              bcStart: 60, renew: 60, reversionTo: 55, plan0: { riders: 1, result: 0, otp: 0 }, riderGrowth: 1.025, resultStep: 75, otpFloor: 76 },
  hard:     { name: 'Hard',     describe: 'Board confidence starts at 57; renewal at 63 or more; the plan starts higher and climbs faster.',
              bcStart: 57, renew: 63, reversionTo: 53, plan0: { riders: 1.005, result: 15, otp: 1 }, riderGrowth: 1.03, resultStep: 90, otpFloor: 77 }
};
