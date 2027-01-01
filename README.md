# Right of Way

> **Unofficial fan simulation.** Right of Way is not affiliated with, endorsed by or sponsored by Amtrak (the National Railroad Passenger Corporation) or any other organization it names. Amtrak and its service names are trademarks of their owners and are used only to describe the real railroad the game models. Figures marked "est" are game estimates, not official data.

A turn-based simulation of running Amtrak, one fiscal quarter at a time, from January 2027 (Q2 FY27) to March 2032. You are the new permanent President and CEO, hired into the end of IIJA's advance funding.

## Play it

Play online at https://defensiblespace20.github.io/right-of-way/, or download this repository and open `index.html` in a browser. There is no build step and no server; everything runs from the files on disk. The game saves to the browser's local storage after every change, so closing the tab keeps your place. The start page offers a new game with a random or chosen seed, resuming a saved game, the guided tour and the FAQ; "Main menu" returns to it. The same seed replays the same events.

The start page also sets the game length (one 20-quarter term, or endless mode, which runs until you are fired or retire), the difficulty (Relaxed, Standard or Hard) and optional assists for players who want a simpler game: auto yield management (fares), auto inventory management (cars per train), auto crew hiring and auto maintenance. Assists can be switched on or off during a game on the Timetable and Fleet tabs, and the end-of-game report lists the ones you used.

If your browser blocks local files, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Folder layout

| Path | What it holds |
| --- | --- |
| `index.html`, `css/` | The page, styled after Amtrak's Phase VII livery colors |
| `js/data/` | Every starting number, with a source key or an "est" note (`sources.js` lists the sources) |
| `js/data/params.js` | Every model coefficient the game assumes |
| `js/data/commercial.js` | Equipment families and where they can run, sleepers, on-board service, track capacity deals, stopgap cars, marketing programs |
| `js/data/specials.js` | Excursion trains, fare sales, naming rights, 110 mph pilots, the overnight NEC sleeper, ride-alongs, the national parks partnership and the charter program |
| `js/data/operations.js` | Long-distance cuts, corridor equipment swaps, new orders, production lines, dome cars, financing and working capital, life extension, executives, labor bargaining, the disruption playbook and first-game tips |
| `js/data/nec.js` | The Northeast Corridor's four segments and their ceilings, Acela and Regional service patterns, the branch trains that join the corridor and where they can start and end, city-pair market shares, and Virginia's trains after Long Bridge |
| `js/data/newroutes.js` | The new-route projects: 50 open from the start or after an earlier stage (most from Amtrak Connects US and FRA Corridor ID), 20 that Corridor ID did not select (dormant until a second round opens), 18 long-distance projects (dormant until Congress funds the network) and the Florida corridor, each with its January 2027 status, sources and the rules for plans, host deals, funding and opening |
| `js/engine/sim.js` | Turn resolution: workforce, fleet, service, OTP, riders, revenue, cost, money, infrastructure, board |
| `js/data/politics.js` | Election odds, party effects, House and Senate seats, and which stations each district, project and segment touches |
| `js/engine/politics.js` | Elections, control of Congress, and the rail subcommittees' discounts and ride bonuses |
| `js/engine/network.js` | Connections between trains, trains that compete, and the trip model beta |
| `js/data/travel.js`, `js/data/network-rules.js`, `js/data/network.js` | Travel between places by every means, the network's coefficients, and tables worked out from both |
| `js/engine/events.js` | Scheduled events, the random deck and the initiatives |
| `js/engine/assists.js` | The optional assists: fares, cars per train, crew hiring and overhauls set from the forecast |
| `js/data/contact.js` | Where the Contact us form sends messages: a form-delivery service key (the owner's email address is held by the service, not in this code) |
| `js/data/guide.js` | The How to play tab: quick start, the guided tour's steps and the FAQ |
| `js/data/descriptions.js` | Route and equipment descriptions shown when you hover over a name |
| `js/ui/app.js` | The interface |
| `js/ui/art.js` | Schematic side-view drawings of each equipment type (inline SVG) |
| `tools/run-sim.js` | Headless test: `node tools/run-sim.js 20 default` plays 20 seeds to the end |
| `tools/balance.js` | Balance harness: plays many seeds with seven play styles, including one that uses every assist (`node tools/balance.js 60 all`; `DIFF=relaxed` or `DIFF=hard` sets the difficulty) and prints how often each is renewed |
| `tools/test-mechanics.js` | Checks each operations mechanic against a default run: `node tools/test-mechanics.js` |
| `tools/build-network.js` | Remakes `js/data/network.js`. Run it after changing a route's riders, trains or map path, or adding a route |
| `tools/build-travel.py` | Remakes `js/data/travel.js` from the federal files listed at its top |
| `tools/dump-data.js`, `tools/build_workbook.py` | Rebuild `docs/right-of-way-data-workbook.xlsx` (needs Node and Python with openpyxl) |
| `docs/` | The data workbook for review |

## What this build includes

45 routes, 13 fleet pools (long-distance cars split into coaches, sleepers and diners, by equipment type), 4 crafts, the NEC repair index and 6 megaprojects, 6 colors of money, 15 stakeholder meters, 28 levers (the charter and private-car program, fares, coaches, sleepers, sleeper fares, equipment type and on-board service are set by route; plus the disruption playbook, the wage offer and work rules, and on the NEC timetable the Acela and Regional service patterns and where each branch train starts and ends), an NEC split into four segments with their own ceilings, surplus-equipment retirement, 43 initiatives (a lobbying push for a second Corridor ID round, Acela lengthening, order extensions, a Superliner phase-out, seasonal excursion trains, fare sales, station naming rights, 110 mph pilots, an overnight NEC sleeper, a national parks partnership, congressional ride-alongs, bonds and FRA RRIF loans, grant reprogramming and property sales or leases to refill working capital, state corridor car orders co-funded or bought outright, new-route service plans, host deals and funding bids, track capacity deals, stopgap corridor cars, long-distance cuts and restorations, a choice of Chicago to Florida trains (the Floridian, the Capitol Limited and Silver Star, or all three), new equipment orders in tranches, paid in cash or by operating lease (with the option to keep retiring equipment in service), follow-on orders, production-line expansions, historic dome cars for long-distance trains, fleet life extension, executive hires, and 11 marketing, partnership and technology programs among them), labor bargaining from Q1 FY28, incidents drawn inside each quarter, track-owner ceilings on round trips, a next-quarter demand forecast by route with planning error, 11 scheduled events (including Virginia's Long Bridge opening in 2030) plus the yearly board review and appropriations, 20 random event cards, 6 crises with clearing thresholds, board confidence, five endings with a legacy report card, 18 new-route projects from Amtrak Connects US and FRA Corridor ID at their January 2027 status plus 9 passed-over Connects US routes, an endless mode, three difficulty levels and four optional assists. First-game tips appear at the top of each tab until dismissed; the How to play tab has a guided tour of the first quarter and a FAQ.


## License

GNU General Public License v3.0; see `LICENSE`.
