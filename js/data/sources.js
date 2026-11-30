// Right of Way: source registry. Every baseline number in the data files cites
// one of these keys, or the key "est" (an estimate, with its reasoning in a note).
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.sources = {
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
