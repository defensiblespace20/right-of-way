// Right of Way: elections, control of Congress, and the rail subcommittees.
// Real at the start: a Republican administration, and Democratic majorities in both chambers from January 2027.
// Everything after that is drawn at random. Members are never named, and the seats are random, not the real rosters.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.politics = {
  parties: { D: { name: 'Democratic', who: 'Democrats' }, R: { name: 'Republican', who: 'Republicans' } },
  start: { president: 'R', house: 'D', senate: 'D' },
  firstCongress: 120,          // sworn in January 2027, the first quarter of the game
  congressQ: 8,                // quarters in a Congress; elections alternate between presidential (turn 8, 24, ...) and midterm (turn 16, 32, ...)
  presidentD: 0.5,
  // a presidential election: the winner's party takes both chambers, one of them (either is as likely), or neither
  presidential: { both: 0.75, one: 0.15 },
  // a midterm after a trifecta: the president's party loses both chambers, only the House, or neither.
  // When it holds just one chamber it loses it with chance "lone"; the other party never loses a chamber at a midterm.
  midterm: { both: 0.5, house: 0.4, lone: 0.6 },
  // relations drift toward these levels instead of 50 while a party is in power
  usdot: { D: 60, R: 40 },
  perChamber: 5,               // appropriators and authorizers: up for each Democratic chamber, down for each Republican one
  // seats on the two rail subcommittees, drawn for each new Congress
  seats: { house: 20, senate: 8 },
  ridePerChamber: 1,           // added to the authorizers' gain from an on-time ride, for each chamber with a member on the route
  discount: { one: 1, both: 2, bothFrom: 5, min: 1 },   // political capital off a project; the bigger cut needs a cost of bothFrom or more
  src: ['est', 'Election odds follow the pattern since 1992: seven of nine presidential elections brought a trifecta (counting 2001), and of six midterms after one, the president\'s party lost both chambers three times and only the House three times. Sizes are game balance.']
};

// House seats by state (2020 apportionment) and the districts the rail network touches. A district is a group of map
// stations (RW.data.map.stations), named for the first; districts left over in a state have no station. These stand in
// for real districts, whose lines change.
RW.data.politics.states = {
  AL: ['Alabama', 7, 'BHM/TCL/MGM/MOB'], AK: ['Alaska', 1, ''], AZ: ['Arizona', 9, 'FLG/KNG/TUS/MRC/PHX/YUM'], AR: ['Arkansas', 4, 'LRK/TXA'],
  CA: ['California', 52, 'NDL BAR/SNB/LAX/TRU/SAC/MTZ/EMY/OKJ/SJC/ARN/RDD/CIC/SNS/SLO/SBA/SNA/SAN/SKN/MCD/FNO/HNF/BFD/PSN/COA/SYS/SFC'],
  CO: ['Colorado', 8, 'DEN/LAJ/GJT GSC/COS/PUB TRI/FTC'], CT: ['Connecticut', 5, 'NHV/NLC/STM/HFD'], DE: ['Delaware', 1, 'WIL DOV'],
  FL: ['Florida', 28, 'JAX/SFA/ORL/LAK/TPA/SBG/WPB/MIA/PNS/TLH'], GA: ['Georgia', 14, 'ATL/MAC/SAV'], HI: ['Hawaii', 2, ''], ID: ['Idaho', 2, 'SPT/BOI PIH'],
  IL: ['Illinois', 17, 'CHI/RFD/NPV/MLI/GBB/QCY/PIA/BNL/SPI/KKI/CHM/CDL'], IN: ['Indiana', 9, 'IND/SOB/LAF/FTW'], IA: ['Iowa', 4, 'DSM/OTM/OSC/IOW DBQ'],
  KS: ['Kansas', 4, 'TOP/WIC NEW/HUT DDG SLN HAY/FSC'], KY: ['Kentucky', 6, 'LVL'], LA: ['Louisiana', 6, 'NOL/BTR/LFT LCH/SHV/MLU'], ME: ['Maine', 2, 'POR BRK ROK/LEW BGR'],
  MD: ['Maryland', 8, 'BAL/CUM/BER'], MA: ['Massachusetts', 9, 'BOS/SPG/WOR/PIT/NHT'], MI: ['Michigan', 13, 'DET/KAL/BTL/JXN/ARB/PNT/LNS/FLN/PTH/HOM/GRR'],
  MN: ['Minnesota', 8, 'MSP/WIN/DUL/SCD'], MS: ['Mississippi', 4, 'JAN MCB/MEI HBG/GUF/GWD'], MO: ['Missouri', 8, 'STL/KCY/JEF/SED/PBF/SJM/HNB LAP/JOP'],
  MT: ['Montana', 2, 'MSO WFH BZN/BIL GLN HAV SBY'], NE: ['Nebraska', 3, 'OMA/LNK/MCK'], NV: ['Nevada', 4, 'LVS/RNO WNN EKO'], NH: ['New Hampshire', 2, 'MAN DVR/CON'],
  NJ: ['New Jersey', 12, 'NWK/TRE'], NM: ['New Mexico', 3, 'ABQ/LMY RAT/GLP DEM'], NY: ['New York', 26, 'NYP/POU/ALB/SDY/SAR/FED/PLB/UCA/SYR/ROC/BUF/NFL/RON'],
  NC: ['North Carolina', 14, 'RGH/RMT WLN/SEL/GRO/SAL/CLT/GAS KMT/FAY/GLB/ILM/WSM/AVL/HAM'], ND: ['North Dakota', 1, 'FAR GFK MOT WTN BIS'],
  OH: ['Ohio', 15, 'CLE/TOL/CIN/DAY/CBS/LIM FOS/AKR/YNG'], OK: ['Oklahoma', 5, 'OKC/ADM/TUL'], OR: ['Oregon', 6, 'PDX/SLM/EUG/PEN KFS'],
  PA: ['Pennsylvania', 17, 'PHL/LNC/HAR/ALT/JST/PGH/ERI/SCR/ESB/RDG/ALN'], RI: ['Rhode Island', 2, 'PVD'], SC: ['South Carolina', 7, 'CLB/FLO/CHS/GRV'],
  SD: ['South Dakota', 1, 'SXF PIR RAP'], TN: ['Tennessee', 9, 'NSH/CHA/MEM/KNX/BRI/COO'], TX: ['Texas', 38, 'LVW/DAL/FTX/TPL/AUS/SAS/HOS/DRT ALP/ELP/AMA/CLL'],
  UT: ['Utah', 4, 'SLC/HER/MIL'], VT: ['Vermont', 1, 'BTN BRA WRJ MPR SAB RUT BNV MNV'], VA: ['Virginia', 11, 'RVR/LOR/FBG/NPN WBG/PTB/NFK/CVS LYH/RNK/CBG BRI/STA'],
  WA: ['Washington', 10, 'SEA/SPK/WEN ELN/YAK/EVR/PSC/TAC/BEL'], WV: ['West Virginia', 2, 'WSS CKB PKB/CRW HUN'], WI: ['Wisconsin', 8, 'MKE/CBW/MDS/TOH/LSE EAU/APP GBW'], WY: ['Wyoming', 1, 'CYS CPR']
};

// Where things are, as map stations. Routes and new-route projects use the map's own lines (RW.data.map.paths), plus
// "routes" here for the shared-corridor part of the trip as the trains ran in January 2027 (it does not follow the
// timetable, so a project's price can't change while you edit trains). Washington, D.C. has no voting members.
(function (P) {
  var N = 'WAS BAL WIL PHL TRE NWK NYP', B = N + ' STM NHV NLC PVD BOS', H = 'NYP POU ALB';
  P.places = {
    routes: { acela: B, ner: B + ' HFD SPG', 'empire-south': H, 'empire-west': H, 'maple-leaf': H, adirondack: H, 'ethan-allen': H, 'lake-shore': H, 'green-mountain': H, 'berkshire-flyer': H,
      keystone: 'PHL TRE NWK NYP', pennsylvanian: 'PHL TRE NWK NYP', 'va-norfolk': B, 'va-newport-news': B, 'va-richmond': N, 'va-roanoke': N, vermonter: N + ' STM NHV', 'long-island': N,
      carolinian: N, palmetto: N, crescent: N, 'silver-meteor': N, cardinal: N, 'silver-star': N + ' LOR FBG RVR PTB RMT WLN SEL', floridian: 'LOR FBG RVR PTB RMT WLN SEL' },
    segments: { 'nec-wp': 'BAL WIL PHL', 'nec-pn': 'PHL TRE NWK NYP', 'nec-nh': 'NYP STM NHV', 'nec-hb': 'NHV NLC PVD BOS', 'emp-nk': 'NYP POU', 'emp-ka': 'POU ALB', 'emp-as': 'ALB SDY',
      'va-wx': 'LOR', 'va-xr': 'LOR FBG RVR', 'va-rf': 'RVR WBG NPN', 'va-rp': 'RVR PTB', 'va-po': 'PTB NFK', 'va-pg': 'PTB RMT WLN SEL RGH', 'va-rg': 'RVR RGH', 'va-gc': 'RGH GRO SAL CLT', 'va-xy': 'LOR CVS LYH RNK' },
    projects: { pennSouth: 'NYP', bwiFour: 'BAL', bwFour: 'BAL', nhLine: 'STM NHV', southStation: 'BOS', baltPenn: 'BAL', landlithWine: 'WIL', phlWilm3: 'PHL WIL', phl30: 'PHL', midLine: 'TRE NWK',
      secaucusLoop: 'NWK', harrison4: 'NWK', frankford: 'PHL', devonWoodmont: 'NHV', newRochelle: 'NYP', greenwichPC: 'STM NYP', readville: 'BOS', pawSharon: 'PVD BOS', pvdCap: 'PVD',
      livingston: 'ALB', hudsonPassing: 'NYP POU', crotonHarmon: 'POU', thirdTrack: 'LOR', alexFour: 'LOR', mainStreet: 'RVR' },
    // Union Station itself is in D.C.; its expansion counts for the Maryland and Virginia districts its trains come from
    megas: { wus: 'BAL LOR', portalSouth: 'NWK', pelhamBay: 'NYP', devon: 'NHV', saugatuck: 'STM', walk: 'STM', cosCob: 'STM', kingstonNH: 'NHV NLC PVD', sharonHP: 'BOS', nrGreens: 'NYP STM',
      nhStamford: 'STM NHV', nbSecaucus: 'TRE NWK', phlBridesburg: 'PHL', deAirport: 'WIL PHL' }
  };
})(RW.data.politics);
