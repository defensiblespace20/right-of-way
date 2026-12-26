// Right of Way: source registry. Every baseline number in the data files cites
// one of these keys, or the key "est" (an estimate, with its reasoning in a note).
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.sources = {
  "sjjpa-thruway-study": {"title": "SJJPA: Gold Runner Thruway Bus Study (draft Sept. 23, 2026; adopted Nov. 20, 2026)", "url": "https://sjjpa.com/wp-content/uploads/Draft-Gold-Runner-Thruway-Bus-Study-Report-September-23-2026.pdf", "accessed": "2026-12-21"},
  "ca-rail-plan-2024": {"title": "California State Rail Plan 2024, appendices (Thruway ridership by route, FFY2022)", "url": "https://dot.ca.gov/-/media/dot-media/programs/rail-mass-transportation/documents/california-state-rail-plan/20241203-appendices-a11y.pdf", "accessed": "2026-12-21"},
  "vpra-fy25": {"title": "VPRA: FY25 Amtrak operating agreement (Appendix III, Connecting Motor Coach)", "url": "https://vapassengerrailauthority.org/wp-content/uploads/2024/09/Resolution-Authority-to-execute-FY25-Amtrak-Agreement.pdf", "accessed": "2026-12-21"},
  "ok-hf-fy25": {"title": "Oklahoma DOT: FY25 Heartland Flyer operating agreement", "url": "https://www.friendsofnfa.com/ewExternalFiles/FY25%20Amtrak%20ODOT%20Heartland%20Flyer%20Operating%20Agreement%20(part%201)%20-%20signed.pdf", "accessed": "2026-12-21"},
  "wi-lfb-778": {"title": "Wisconsin Legislative Fiscal Bureau, paper 778: passenger rail operations (Green Bay bus)", "url": "https://docs.legis.wisconsin.gov/misc/lfb/budget/2023_25_biennial_budget/302_budget_papers/778_transportation_local_transportation_assistance_passenger_rail_operations_assistance.pdf", "accessed": "2026-12-21"},
  "bcag-2025": {"title": "BCAG: Chico to Sacramento service study, updated Dec. 2025", "url": "https://www.bcag.org/files/8428c35ff/BCAG+Chico+to+Sac+Updated+Study+Revised+20251201+%28clean%29.pdf", "accessed": "2026-12-21"},
  "wsdot-icb": {"title": "WSDOT: Travel Washington intercity bus program summary", "url": "https://appstest.wsdot.wa.gov/sites/default/files/2025-03/PT-Report-TravelWashingtonIntercityBusProgramSummaryAtAGlance.pdf", "accessed": "2026-12-21"},
  "odot-pibn-2026": {"title": "ODOT: public intercity bus network report (Feb. 2026)", "url": "https://www.oregon.gov/odot/RPTD/RPTD%20Document%20Library/ODOT_PIBN_Report_2026-02-Final.pdf", "accessed": "2026-12-21"},
  "mdot-indian-trails": {"title": "MDOT: contracted carrier Indian Trails named 2025 best bus service (Oct. 8, 2025)", "url": "https://www.michigan.gov/mdot/news-outreach/pressreleases/2025/10/08/mdot-contracted-carrier-indian-trails-named-2025-best-bus-service-in-us", "accessed": "2026-12-21"},
  "nnepra-2024": {"title": "NNEPRA board packet, Aug. 26, 2024 (FY24 budget report)", "url": "https://nnepra.com/wp-content/uploads/2024/08/2024-0826-Board-Packet.pdf", "accessed": "2026-12-21"},
  "vt-bennington": {"title": "VTrans: Albany–Bennington–Manchester bus options (2015)", "url": "https://vtrans.vermont.gov/sites/aot/files/planning/documents/planning/Albany-Bennington-Manchester%20Bus%20Options.pdf", "accessed": "2026-12-21"},
  "wiki-thruway": {"title": "Wikipedia: Amtrak Thruway (route list)", "url": "https://en.wikipedia.org/wiki/Amtrak_Thruway", "accessed": "2026-12-21"},
  "amtrak-nc-bus": {"title": "Amtrak: North Carolina by train and connecting bus", "url": "https://amtrak.com/vacations-in-north-carolina-by-train-and-thruway-bus", "accessed": "2026-12-21"},
  "nnepra-rockland": {"title": "NNEPRA: Coastal Connection overview (Brunswick to Rockland)", "url": "https://www.nnepra.com/wp-content/uploads/2020/06/Coastal-Connection-Overview.pdf", "accessed": "2026-12-21"},
  "trailways-2018": {"title": "Trailways of New York: connecting service with Amtrak (August 2018)", "url": "https://prnewswire.com/news-releases/trailways-of-new-york-announces-connecting-service-with-amtrak-300692103.html", "accessed": "2026-12-21"},
  "wiki-cities": {"title": "Wikipedia: major U.S. cities lacking Amtrak service (last train years)", "url": "https://en.wikipedia.org/wiki/List_of_major_cities_in_U.S._lacking_Amtrak_service", "accessed": "2026-12-21"},
  "delmarva-rail": {"title": "Delmarva Public Media: study of passenger rail on Delmarva (August 25, 2026)", "url": "https://www.delmarvapublicmedia.org/local-news/2026-08-25/new-study-explores-possible-return-of-passenger-rail-service-on-delmarva", "accessed": "2026-12-21"},
  "ncdot-wnc": {"title": "NCDOT: Western North Carolina rail corridor", "url": "https://www.ncdot.gov/divisions/rail/Pages/western-north-carolina-rail-corridor.aspx", "accessed": "2026-12-21"},
  "va-breeze": {"title": "Virginia Breeze bus routes", "url": "https://virginiabreeze.drpt.virginia.gov/routes/", "accessed": "2026-12-21"},
  "mo-bus-study": {"title": "Mass Transit: Missouri looks to expand bus service across the state", "url": "https://www.masstransitmag.com/bus/news/55308769/mo-missouri-looks-to-expand-bus-service-across-the-state", "accessed": "2026-12-21"},
  "modot-columbia": {"title": "MoDOT: Columbia to Jefferson City express bus study", "url": "https://www.modot.org/columbia-jefferson-city-express-bus-study", "accessed": "2026-12-21"},
  "amtrak-decatur": {"title": "Amtrak: new Decatur, Springfield and Champaign buses (February 14, 2020)", "url": "https://media.amtrak.com/2020/02/new-decatur-springfield-champaign-amtrak-thruway-buses/", "accessed": "2026-12-21"},
  "hsra-burlington": {"title": "High Speed Rail Alliance: Burlington Trailways to discontinue Midwest connectors", "url": "https://www.hsrail.org/?p=22658", "accessed": "2026-12-21"},
  "wa-yakima-bus": {"title": "Mass Transit: Washington study supports more bus service in the Yakima Valley", "url": "https://www.masstransitmag.com/bus/news/55287520/wa-state-study-supports-more-city-to-city-bus-service-in-yakima-valley", "accessed": "2026-12-21"},
  "crescent-feeders": {"title": "Railfanning.org: Amtrak exploring feeder bus routes on the Crescent (October 2011)", "url": "https://railfanning.org/2011/10/amtrak-exploring-feeder-bus-routes-on-crescent-route/", "accessed": "2026-12-21"},
  "wiki-gulf-breeze": {"title": "Wikipedia: Gulf Breeze (train)", "url": "https://en.wikipedia.org/wiki/Gulf_Breeze_(train)", "accessed": "2026-12-21"},
  "wiki-ky-cardinal": {"title": "Wikipedia: Kentucky Cardinal", "url": "https://en.wikipedia.org/wiki/Kentucky_Cardinal", "accessed": "2026-12-21"},
  "amtrak-nashville-2014": {"title": "Progressive Railroading: Amtrak bus connections in Indiana, Ohio, Kentucky and Tennessee (December 30, 2014)", "url": "https://www.progressiverailroading.com/amtrak/news/Amtrak-bus-connections-expand-access-in-Indiana-Ohio-Kentucky-and-Tennessee--43021", "accessed": "2026-12-21"},
  "amtrak-montana-2014": {"title": "Progressive Railroading: Amtrak makes more Montana connections (August 21, 2014)", "url": "https://progressiverailroading.com/amtrak/news/Amtrak-makes-more-Montana-connections--41563", "accessed": "2026-12-21"},
  "omaha-kc-van": {"title": "Amtrak Unlimited forum: Kansas City to Omaha Thruway connection cancelled", "url": "https://www.amtraktrains.com/threads/kansas-city-omaha-thruway-connection-cancelled.3097/", "accessed": "2026-12-21"},
  "amtrak-fy24-profile": {"title": "Amtrak FY2024 Company Profile (more than 130 Thruway routes, 1.5 million trips)", "url": "https://www.amtrak.com/content/dam/projects/dotcom/english/public/documents/corporate/nationalfactsheets/Amtrak-Company-Profile-FY2024-032425.pdf", "accessed": "2026-12-21"},
  "usc-24305": {"title": "49 U.S.C. 24305: Amtrak bus service limits and the state-funding exception", "url": "https://www.law.cornell.edu/uscode/text/49/24305", "accessed": "2026-12-21"},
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
  "ohio-rail-facts": {"title": "Ohio passenger rail: further information (Rail Passengers Association, via Railway Age, September 2026)", "url": "https://www.railwayage.com/wp-content/uploads/2026/09/Ohio_Passenger_Rail_Further_Information.pdf", "accessed": "2026-12-26"},
  "cid-summaries": {"title": "FRA: Corridor ID project summaries, FY22 selections", "url": "https://railroads.dot.gov/sites/fra.dot.gov/files/2025-02/FY22%20CID%20Project%20Summaries-Map-r2.pdf", "accessed": "2026-12-26"},
  "cid-status-2026": {"title": "FRA: Corridor ID obligation status report (March 31, 2026)", "url": "https://railroads.dot.gov/sites/fra.dot.gov/files/2026-04/CID%20Obligation%20Status%20Report_3.31.26_PDFa.pdf", "accessed": "2026-12-26"},
  "tn-tacir": {"title": "Tennessee Advisory Commission on Intergovernmental Relations: passenger rail draft report (June 2023)", "url": "https://www.tn.gov/content/dam/tn/tacir/commission-meetings/2023june/2023June_Tab7Rail_InsightDraft.pdf", "accessed": "2026-12-26"},
  "atl-nash-wiki": {"title": "Wikipedia: Nashville–Atlanta passenger rail", "url": "https://en.wikipedia.org/wiki/Nashville%E2%80%93Atlanta_passenger_rail", "accessed": "2026-12-26"},
  "i20-rpa": {"title": "Rail Passengers Association: extending the Crescent between Meridian and Fort Worth", "url": "https://www.railpassengers.org/site/assets/files/5819/v2_0_crescent_extension_research_note.pdf", "accessed": "2026-12-26"},
  "src-i20": {"title": "Southern Rail Commission: I-20 corridor", "url": "https://southernrailcommission.org/i20-corridor", "accessed": "2026-12-26"},
  "kipda-cid": {"title": "KIPDA: Louisville–Indianapolis Corridor ID application", "url": "https://www.kipda.org/wp-content/uploads/2024/04/KIPDA-Step-1-Corridor-ID-Grant-Application.pdf", "accessed": "2026-12-26"},
  "eau-claire-app": {"title": "Eau Claire County: Eau Claire–Twin Cities Corridor ID application", "url": "https://eauclairecounty.gov/home/showpublisheddocument/50332/638191334746670000", "accessed": "2026-12-26"},
  "eau-claire-wpr": {"title": "Wisconsin Public Radio: Eau Claire to St. Paul rail service would be widely used, says Minnesota DOT", "url": "https://wpr.org/transportation/eau-claire-st-paul-rail-service-would-be-widely-used-says-minnesota-dot", "accessed": "2026-12-26"},
  "delmarva-2013": {"title": "Delmarva Intercity Rail Feasibility Study (2013)", "url": "https://www.wilmapco.org/plans_and_reports/Delmarva_Intercity_Rail_Report_2013.pdf", "accessed": "2026-12-26"},
  "diamond-scope": {"title": "WILMAPCO: Diamond State Line study scope (April 2025)", "url": "https://wilmapco.org/DSR_CIDP_Step2_04-01-25.pdf", "accessed": "2026-12-26"},
  "vt-rail-plan": {"title": "Vermont Agency of Transportation: Vermont Rail Plan update (April 2026)", "url": "https://legislature.vermont.gov/Documents/2026/Workgroups/Senate%20Transportation/Agency%20of%20Transportation/Program%20Updates/W~David%20Pelletier~Vermont%20Rail%20Plan~4-29-2026.pdf", "accessed": "2026-12-26"},
  "vt-montreal": {"title": "Trains in the Valley: Vermonter extension to Montreal", "url": "https://trainsinthevalley.org/vermonter-extension-to-montreal", "accessed": "2026-12-26"},
  "windsor-chronicle": {"title": "Michigan Chronicle: Detroit–Windsor passenger rail", "url": "https://michiganchronicle.com/?p=368566", "accessed": "2026-12-26"},
  "windsor-trains": {"title": "Trains: Amtrak–VIA proposal for through Chicago–Toronto service", "url": "https://www.trains.com/pro/passenger/intercity/amtrak-via-proposal-for-through-chicago-toronto-service-revealed", "accessed": "2026-12-26"},
  "mdot-wolverine": {"title": "Michigan DOT: Wolverine corridor", "url": "https://www.michigan.gov/mdot/travel/mobility/rail/michigan-passenger-rail-future/wolverine", "accessed": "2026-12-26"},
  "hannibal-app": {"title": "Missouri DOT: Chicago–Quincy extension to Hannibal, Corridor ID application (2023)", "url": "https://miprc.org/Portals/0/userfiles/3/2023%20CIDD_MO_Chicago-Quincy%20ext_%20to%20Hannibal.pdf?ver=XKEy5pYcuhyUrfO4wLkSPQ%3D%3D", "accessed": "2026-12-26"},
  "st-joe-app": {"title": "Missouri DOT: Kansas City–St. Joseph, Corridor ID application (2023)", "url": "https://miprc.org/Portals/0/userfiles/3/2023%20CIDD_MO_Kansas%20City-St_%20Joseph.pdf?ver=IGvSxZacoRrR43gE5PVEWg%3D%3D", "accessed": "2026-12-26"},
  "st-joe-kshb": {"title": "KSHB: $500K would study a River Runner extension to St. Joseph", "url": "https://www.kshb.com/news/local-news/500k-would-study-amtrak-river-runner-extension-between-kansas-city-st-joseph", "accessed": "2026-12-26"},
  "coachella-eis": {"title": "FRA: Coachella Valley–San Gorgonio Pass draft Tier 1 EIS, executive summary (May 2021)", "url": "https://railroads.dot.gov/sites/fra.dot.gov/files/2021-05/00_Executive%20Summary.pdf", "accessed": "2026-12-26"},
  "coachella-brief": {"title": "RCTC: Coachella Valley Rail project brief (January 2026)", "url": "https://www.rctc.org/wp-content/uploads/2026/01/2026.01.28_CVR_Project_Brief_FINAL.pdf", "accessed": "2026-12-26"},
  "sandag-double": {"title": "SANDAG: LOSSAN double-tracking projects", "url": "https://sandag.org/projects-and-programs/featured-projects/lossan-corridor-improvements/double-tracking-projects", "accessed": "2026-12-26"},
  "viewliner-wiki": {"title": "Wikipedia: Viewliner", "url": "https://en.wikipedia.org/wiki/Viewliner", "accessed": "2026-12-26"},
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
