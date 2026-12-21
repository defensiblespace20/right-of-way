// Right of Way: source registry. Every baseline number in the data files cites
// one of these keys, or the key "est" (an estimate, with its reasoning in a note).
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.sources = {
  "connects-us": {"title": "Amtrak Connects US: full report (2021)", "url": "https://media.amtrak.com/?p=7232", "accessed": "2026-12-08"},
  "fy26-ridership": {"title": "Amtrak FY26 year-end ridership fact sheet, by route (via Railway Age, Nov. 2026)", "url": "https://www.railwayage.com/wp-content/uploads/2026/11/FY26-Year-End-Ridership-Fact-Sheet.pdf", "accessed": "2026-12-11"},
  "cascades-airo": {"title": "OPB: Amtrak Cascades Airo trains debut Sept. 30 in the Pacific Northwest (Sept. 27, 2026)", "url": "https://www.opb.org/article/2026/09/27/amtrak-cascades-airo-trains-debut/", "accessed": "2026-12-11"},
  "hiawatha-venture": {"title": "Urban Milwaukee: new Hiawatha passenger cars (Aug. 19, 2026)", "url": "https://urbanmilwaukee.com/?p=992892", "accessed": "2026-12-11"},
  "borealis-4th": {"title": "Mass Transit: Amtrak Borealis adds fourth train car to daily departures (2026)", "url": "https://www.masstransitmag.com/rail/news/55410996/mn-amtrak-borealis-adds-fourth-train-car-to-daily-departures", "accessed": "2026-12-11"},
  "surfliner-13": {"title": "Trains: Pacific Surfliner adds 13th LA–San Diego round trip (Jan. 26, 2026)", "url": "https://www.trains.com/pro/passenger/intercity/pacific-surfliner-adds-13th-la-san-diego-round-trip", "accessed": "2026-12-11"},
  "capitol-15": {"title": "Wikipedia: Capitol Corridor (15 weekday round trips from Dec. 8, 2025)", "url": "https://en.wikipedia.org/wiki/Capitol_Corridor", "accessed": "2026-12-11"},
  "keystone-wiki": {"title": "Wikipedia: Keystone Service (13 weekday Keystones, 9 through to New York)", "url": "https://en.wikipedia.org/wiki/Keystone_Service", "accessed": "2026-12-11"},
  "va-2030": {"title": "Axios Richmond: Nearly hourly trains to D.C. are on Richmond's horizon (December 3, 2026)", "url": "https://www.axios.com/local/richmond/2026/12/03/richmond-dc-amtrak-virginia-passenger-rail-expansion-2030", "accessed": "2026-12-11"},
  "va-bristol": {"title": "Virginia DRPT: Bristol Extension Study (2021 report to the General Assembly)", "url": "https://rga.lis.virginia.gov/Published/2021/RD873/PDF", "accessed": "2026-12-11"},
  "va-commonwealth": {"title": "Commonwealth Corridor (Wikipedia, citing the 2021 DRPT feasibility study)", "url": "https://en.wikipedia.org/wiki/Commonwealth_Corridor", "accessed": "2026-12-11"},
  "connects-vision": {"title": "Amtrak Connects US: 2021 Corridor Vision (route-by-route tables)", "url": "https://assets.amtrakconnectsus.com/uploads/2021/06/Amtrak-2021-Corridor-Vision_2021-06-01_web-HR-maps-2.pdf", "accessed": "2026-12-10"},
  "cid-pipeline": {"title": "FRA: Corridor ID Project Pipeline Report (2024), list of the 69 corridors selected in December 2023", "url": "https://railroads.fra.dot.gov/sites/fra.dot.gov/files/2024-04/FY2024%20Corridor%20Identification%20%26%20Development%20Project%20Pipeline%20Report.pdf", "accessed": "2026-12-10"},
  "t4a-cid-pause": {"title": "FRA Corridor ID obligation status report (March 31, 2026) and coverage of the 2026 program pause", "url": "https://railroads.dot.gov/elibrary/fras-corridor-id-obligation-status-report", "accessed": "2026-12-08"},
  "big-sky-step1": {"title": "Mass Transit (Jamestown Sun): Big Sky Passenger Rail Authority completes first phase of Corridor ID (Oct. 29, 2026)", "url": "https://www.masstransitmag.com/rail/news/55415189/nd-big-sky-passenger-rail-authority-completes-first-phase-of-corridor-id-for-big-sky-north-coast-corridor", "accessed": "2026-12-08"},
  "nrv-vt": {"title": "Virginia Tech News: New River Valley breaks ground on passenger rail (May 2025)", "url": "https://news.vt.edu/articles/2025/05/groundbreaking-passenger-rail.html", "accessed": "2026-12-08"},
  "nrv-vpra": {"title": "VPRA New River Valley fact sheet", "url": "https://vapassengerrailauthority.org/wp-content/uploads/2025/03/FactSheet_NRV.pdf", "accessed": "2026-12-08"},
  "wiki-quad-cities": {"title": "Wikipedia: Quad Cities (train)", "url": "https://en.wikipedia.org/wiki/Quad_Cities_(train)", "accessed": "2026-12-08"},
  "timeout-quad-cities": {"title": "Time Out Chicago: Amtrak service will resume between Chicago and the Quad Cities (Sept. 13, 2026)", "url": "https://www.timeout.com/chicago/news/amtrak-service-will-officially-resume-between-chicago-and-the-quad-cities-for-the-first-time-in-nearly-50-years-091326", "accessed": "2026-12-08"},
  "br-nola-railwayage": {"title": "Railway Age: Baton Rouge-New Orleans passenger rail service advances", "url": "https://www.railwayage.com/passenger/intercity/baton-rouge-new-orleans-passenger-rail-service-advances/", "accessed": "2026-12-08"},
  "br-nola-cp": {"title": "FreightWaves: CP, all aboard for southern Louisiana passenger rail service (2021)", "url": "https://www.freightwaves.com/news/cp-all-aboard-for-southern-louisiana-passenger-rail-service", "accessed": "2026-12-08"},
  "co-7a-kunc": {"title": "KUNC: Colorado Connector officials look to finalize railroad agreements after voters approve tax (Nov. 10, 2026)", "url": "https://www.kunc.org/news/2026-11-10/colorado-connector-officials-look-to-finalize-railroad-agreements-after-voters-approve-tax-hike", "accessed": "2026-12-08"},
  "ma-crisi-130": {"title": "Mass.gov: Massachusetts wins $130 million in federal funding to advance West-East Rail (Oct. 2026)", "url": "https://mass.gov/news/massachusetts-wins-130-million-in-federal-funding-to-advance-west-east-rail", "accessed": "2026-12-08"},
  "wiki-berkshire-flyer": {"title": "Wikipedia: Berkshire Flyer", "url": "https://en.wikipedia.org/wiki/Berkshire_Flyer", "accessed": "2026-12-16"},
  "ma-inland": {"title": "Mass.gov: Inland Route intercity passenger rail service", "url": "https://www.mass.gov/info-details/inland-route-intercity-passenger-rail-service", "accessed": "2026-12-08"},
  "li-amtrak": {"title": "Progressive Railroading: Amtrak considers extending intercity service to Long Island (June 2025)", "url": "https://www.progressiverailroading.com/amtrak/news/Amtrak-considers-extending-intercity-service-to-Long-Island--74761", "accessed": "2026-12-17"},
  "reading-bctv": {"title": "BCTV: Reading to Philadelphia passenger rail project advances (July 2026)", "url": "https://www.bctv.org/2026/07/16/reading-to-philadelphia-passenger-rail-project-advances/", "accessed": "2026-12-17"},
  "reading-wiki": {"title": "Wikipedia: Schuylkill River Passenger Rail", "url": "https://en.wikipedia.org/wiki/Schuylkill_River_Passenger_Rail", "accessed": "2026-12-17"},
  "midwest-connect": {"title": "MORPC: Midwest Connect passenger rail (Chicago, Fort Wayne, Columbus, Pittsburgh)", "url": "https://www.morpc.org/passenger-rail/", "accessed": "2026-12-17"},
  "c37": {"title": "Northeast Corridor Commission: CONNECT NEC 2037 (November 2023)", "url": "https://nec-commission.com/wp-content/uploads/C37-Full-Report-Nov-23.pdf", "accessed": "2026-12-17"},
  "necfuture": {"title": "FRA: NEC FUTURE Selected Alternative fact sheets", "url": "https://www.fra.dot.gov/necfuture/alternatives/selected/", "accessed": "2026-12-17"},
  "transitcosts": {"title": "Transit Costs Project: How to Build High-Speed Rail on the Northeast Corridor", "url": "https://transitcosts.com/?p=14153", "accessed": "2026-12-17"},
  "vpra-2026": {"title": "Virginia Passenger Rail Authority: projects report (January 2026)", "url": "https://sfac.virginia.gov/pdf/Capital%20Outlay%20and%20Transportation/2026/01232026_No1__VPRA%20Projects%20Report.pdf", "accessed": "2026-12-17"},
  "ny-sos-2025": {"title": "New York Governor: Hudson Valley rail proposals in the 2025 State of the State", "url": "https://www.governor.ny.gov/news/governor-hochul-proposes-major-investment-hudson-valley-rail-service-part-2025-state-state", "accessed": "2026-12-17"},
  "amtrak-md-bridges": {"title": "Amtrak: planning advances for replacing the Bush and Gunpowder River bridges in Maryland (October 2026)", "url": "https://media.amtrak.com/2026/10/amtrak-advances-planning-for-replacement-of-bush-and-gunpowder-river-bridges-in-maryland/", "accessed": "2026-12-17"},
  "bwi-mta": {"title": "Maryland MTA: BWI Amtrak rail improvement", "url": "https://www.mta.maryland.gov/bwi-amtrak-rail-improvement", "accessed": "2026-12-17"},
  "hiawatha-west": {"title": "Urban Milwaukee: Wisconsin wins $218 million grant to extend Hiawatha to Madison (October 16, 2026)", "url": "https://urbanmilwaukee.com/2026/10/16/wisconsin-wins-218-million-grant-to-extend-hiawatha-to-madison/", "accessed": "2026-12-18"},
  "hiawatha-west-wkow": {"title": "Channel 3000: Wisconsin gets over $218M to bring Amtrak service to Madison (October 16, 2026)", "url": "https://www.channel3000.com/news/wisconsin-gets-over-218m-to-bring-amtrak-service-to-madison/article_2444b672-e863-497a-82f4-bba8d2faf51e.html", "accessed": "2026-12-18"},
  "nc-cid": {"title": "NCDOT: Corridor Identification and Development program (seven corridors selected December 2023)", "url": "https://www.ncdot.gov/divisions/rail/projects/corridor-identification-development/Pages/default.aspx", "accessed": "2026-12-17"},
  "nc-senc": {"title": "NCDOT: Southeastern North Carolina Passenger Rail Feasibility Study (2024)", "url": "https://www.ncdot.gov/divisions/rail/projects/Documents/southeastern-passenger-rail-study.pdf", "accessed": "2026-12-17"},
  "nc-wnc": {"title": "Western North Carolina Passenger Rail Feasibility Study (December 2023)", "url": "https://frenchbroadrivermpo.org/wp-content/uploads/2024/02/WNCReport_Final_2023-12-06.pdf", "accessed": "2026-12-17"},
  "atl-clt-hsr": {"title": "US High Speed Rail Association: Atlanta to Charlotte high-speed rail (Tier 1 EIS, 2021)", "url": "https://www.hsrail.org/blog/atlanta-charlotte-high-speed-rail/", "accessed": "2026-12-17"},
  "scranton-amtrak": {"title": "Mass Transit: Amtrak and PNRRA release findings on Scranton to New York service", "url": "https://www.masstransitmag.com/rail/infrastructure/press-release/53042564/amtrak-amtrak-and-pnrra-release-findings-of-two-year-analysis-examining-potential-for-rail-service-between-scranton-and-new-york", "accessed": "2026-12-08"},
  "scranton-penndot": {"title": "PennDOT: Shapiro Administration advances Scranton to New York City rail corridor (Feb. 2026)", "url": "https://www.pa.gov/agencies/penndot/news-and-media/newsroom/statewide/2026/shapiro-administration-advances-scranton-to-new-york-city-rail-c", "accessed": "2026-12-08"},
  "s-line-usdot": {"title": "USDOT: $550 million to build new Amtrak S-Line route (Oct. 2026)", "url": "https://www.transportation.gov/briefing-room/trumps-transportation-department-celebrates-550-million-investment-build-new-amtrak", "accessed": "2026-12-08"},
  "airo-types": {"title": "Wikipedia: Amtrak Airo (configurations B1, B1B, B2, C, D and 10-car electric; routes and dates)", "url": "https://en.wikipedia.org/wiki/Amtrak_Airo", "accessed": "2026-12-21"},
  "alc42-reliability": {"title": "Railfan & Railroad: Two years after troubled debut, Amtrak says ALC-42s performing well (Feb. 2024): ALC-42s now post higher mean miles between service interruptions than P42s; no figures published", "url": "https://railfan.com/two-years-after-troubled-debut-amtrak-says-alc-42s-performing-well/", "accessed": "2026-12-21"},
  "s-line-ncdot": {"title": "NCDOT: Raleigh to Richmond S-Line", "url": "https://www.ncdot.gov/divisions/rail/s-line-projects/raleigh-richmond/Pages/default.aspx", "accessed": "2026-12-08"},
  "nlx-mn-house": {"title": "Minnesota House Session Daily: bill cancels $77.23M for Northern Lights Express", "url": "https://house.mn.gov/SessionDaily/Story/18794", "accessed": "2026-12-08"},
  "nlx-mndot": {"title": "MnDOT: Northern Lights Express FAQ", "url": "https://dot.state.mn.us/nlx/faq.html", "accessed": "2026-12-08"},
  "hudson-overview": {"title": "Gateway Development Commission: Hudson Tunnel Project overview (2025)", "url": "https://www.gatewayprogram.org/wp-content/uploads/2025/03/HTP-Overview-2025.pdf", "accessed": "2026-12-14"},
  "hudson-2026": {"title": "Gateway Development Commission: March 2026 construction update", "url": "https://www.gatewayprogram.org/wp-content/uploads/2026/03/GDC-Press-Release-March-2026-Construction-Update-for-website.pdf", "accessed": "2026-12-14"},
  "mwrri-costs": {"title": "Midwest Regional Rail Initiative: cost estimating methodology (Appendix E)", "url": "https://www.dot.state.mn.us/passengerrail/mwrri/files/Appendix%20E-Cost%20Estimating%20Methodology.pdf", "accessed": "2026-12-14"},
  "caltrain-enr": {"title": "ENR: Caltrain's $2.4B electrification project nears completion", "url": "https://www.enr.com/articles/58783-caltrains-24b-commuter-rail-electrification-project-nears-completion", "accessed": "2026-12-14"},
  "ld-study-costs": {"title": "Railway Age: FRA L-D study reveals interesting numbers (route capital costs)", "url": "https://www.railwayage.com/passenger/intercity/fra-l-d-study-reveals-interesting-numbers/", "accessed": "2026-12-14"},
  "ld-study-rank": {"title": "Trains: Houston-New York service gets highest ranking in FRA long-distance report", "url": "https://www.trains.com/pro/passenger/intercity/houston-new-york-service-gets-highest-ranking-in-fra-long-distance-report", "accessed": "2026-12-14"},
  "ld-study": {"title": "FRA: Amtrak Daily Long-Distance Service Study, final report (2025)", "url": "https://railroads.dot.gov/sites/fra.dot.gov/files/2025-09/Amtrak-Daily-Long-Distance-Service-Study_Final-Report_2025.pdf", "accessed": "2026-12-08"},
  "narp-sleepers": {
    "title": "NARP white paper on long-distance sleeping cars (2006), FY2004 sleeper revenue and passenger-miles",
    "url": "https://public.narprail.org/site/assets/files/1036/whitepaper_sleepers_06.pdf",
    "accessed": "2026-11-30"
  },
  "front-range-bnsf": {
    "title": "Eno Center: Colorado and BNSF reach tentative deal on passenger rail expansion (April 2026)",
    "url": "https://enotrans.org/article/colorado-and-bnsf-reach-tentative-deal-on-passenger-rail-expansion/",
    "accessed": "2026-11-30"
  },
  "gulf-coast-crisi": {
    "title": "T4America: Final grant clears the way to restore Gulf Coast passenger rail ($178.4M CRISI)",
    "url": "https://t4america.org/2023/10/03/final-grant-clears-the-way-to-restore-gulf-coast-passenger-rail-service/",
    "accessed": "2026-11-30"
  },
  "fy25-ridership": {
    "title": "Amtrak FY25 Year End Ridership Fact Sheet",
    "url": "https://media.amtrak.com/wp-content/uploads/2025/11/FY25-Year-End-Ridership-Fact-Sheet.pdf",
    "accessed": "2026-11-30"
  },
  "fra-fy26q2": {
    "title": "FRA Performance and Service Quality Report, FY26 Q2 (with Q1 comparison)",
    "url": "https://railroads.dot.gov/sites/fra.dot.gov/files/2026-07/FY26%20Q2%20Performance%20and%20Service%20Quality%20Report_PDFa.pdf",
    "accessed": "2026-11-30"
  },
  "fra-fy25q4": {
    "title": "FRA Performance and Service Quality Report, FY25 Q4",
    "url": "https://railroads.fra.dot.gov/sites/fra.dot.gov/files/2025-12/FY25%20Q4%20Performance%20and%20Service%20Quality%20Report_PDFa.pdf",
    "accessed": "2026-11-30"
  },
  "board-dec25": {
    "title": "Amtrak public board meeting presentation, December 4, 2025",
    "url": "https://www.v2.railwayage.com/wp-content/uploads/2025/12/Amtrak-Public-Board-Meeting-Presentation-120425.pdf",
    "accessed": "2026-11-30"
  },
  "eno-fy26-budget": {
    "title": "Eno Center: Amtrak matches budget request, revises operations budget presentation (FY26 budget by service line)",
    "url": "https://enotrans.org/article/amtrak-matches-trump-budget-request-minds-the-gaap-and-revises-operations-budget-presentation/",
    "accessed": "2026-11-30"
  },
  "design-doc": {
    "title": "Amtrak governance simulator: research and game proposal (project design doc, with its own sources)",
    "url": "https://claude.ai/artifact/RTAuxJDoxRf5QULxAjGBM6",
    "accessed": "2026-11-30"
  },
  "inquirer-oct26": {
    "title": "Philadelphia Inquirer: Amtrak service changes (October 16, 2026)",
    "url": "https://www.inquirer.com/news/nation-world/amtrak-service-changes-routes-20261016.html",
    "accessed": "2026-11-30"
  },
  "amtrak-ld-fleet": {
    "title": "Amtrak: new long-distance fleet replacement strategy (February 26, 2026)",
    "url": "https://media.amtrak.com/2026/02/amtrak-announces-new-and-improved-long-distance-fleet-replacement-strategy/",
    "accessed": "2026-11-30"
  },
  "amtrak-airo": {
    "title": "Amtrak: Meet the new Airo fleet (February 10, 2026)",
    "url": "https://media.amtrak.com/2026/02/meet-the-new-airo-fleet/",
    "accessed": "2026-11-30"
  },
  "wiki-rolling-stock": {
    "title": "Wikipedia: Amtrak rolling stock (fleet counts and build years)",
    "url": "https://en.wikipedia.org/wiki/Amtrak_rolling_stock",
    "accessed": "2026-11-30"
  },
  "amtrak-state-factsheet": {
    "title": "Amtrak state fact sheet FY25 (national facts: employees, stations, routes)",
    "url": "https://www.railwayage.com/wp-content/uploads/2026/06/IDAHO25.pdf",
    "accessed": "2026-11-30"
  },
  "timetable": {
    "title": "Amtrak public timetables and route guides (route length, frequency, hosts); approximate",
    "url": "https://www.amtrak.com/train-routes",
    "accessed": "2026-11-30"
  },
  "est": {
    "title": "Estimate by the model authors; see the note on the field",
    "url": "",
    "accessed": "2026-11-30"
  }
};
