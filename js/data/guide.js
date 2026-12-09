// Right of Way: the How to play tab. A guided tour of the first quarter and a list of frequently asked questions.
// Each tour step names the tab to open and what to point at: a CSS selector, or the text of an h2 heading.
var RW = (typeof RW !== 'undefined') ? RW : {}; RW.data = RW.data || {};

RW.data.quickStart = [
  "You are Amtrak's new permanent President and CEO from January 2027. A standard game runs 20 quarters, to the end of March 2032; endless mode, chosen on the start page, has no end date. Each quarter you set your levers, decide what is in the inbox and press End quarter/advance game.",
  "The board decides your fate. On Standard difficulty, board confidence starts at 60 and the board renews your contract if it is 60 or higher at the end (Relaxed and Hard move those numbers). Two straight quarters below 25 and you are fired; two straight quarters with negative working capital and Congress takes over.",
  "The board judges you against a plan: riders, the adjusted operating result and customer on-time performance. Each October it reviews the year and sets a tougher plan for the next one.",
  "Nothing you do is free. Money comes in colors that cannot be mixed, political capital is limited, and most of your trains run on someone else's track.",
  "If that is a lot to juggle, switch on assists on the start page or the Timetable tab. They can set fares, cars per train, crew hiring and overhauls for you, so you can play at the strategy level and take over one area at a time."
];

RW.data.tour = [
  { tab: 'briefing', target: '#vitals', title: 'Your scoreboard',
    text: 'Board confidence is the number that matters most: on Standard, 60 or higher at the end gets you renewed. Political capital pays for initiatives and some event choices; you get 6 more each quarter, up to 60. Initiative slots limit you to five one-off moves a quarter. Working capital is your cash cushion.' },
  { tab: 'briefing', target: 'h2:Inbox', title: 'The inbox',
    text: 'Events that need a decision land here. Every choice lists what it does. You cannot end the quarter until each one is decided. Some cards come every year, such as the grant request; others are drawn at random, and the odds shift with the state of the railroad.' },
  { tab: 'briefing', target: 'h2:Your first quarter', title: 'The board\'s plan',
    text: 'This is what the board expects this year. After each quarter the right side of this tab explains the results and what pushed them, so you can see why riders or OTP moved.' },
  { tab: 'network', target: 'details.assists', title: 'Assists',
    text: 'Assists take routine work off your hands: fares, cars per train, crew hiring and overhauls. Switch any of them on here or on the start page. The panel lists what they will change this quarter before anything happens; inputs they set are shaded blue, and you can override any of them by changing it or pressing Undo. Your setting then stands for the quarter.' },
  { tab: 'network', target: 'h2:Timetable', title: 'The timetable',
    text: 'Set round trips, schedule padding, cars per train, on-board service and fares for each route. "Max" is the track owners\' ceiling. Acela and the Northeast Regional share one NEC ceiling, so you can move trips between them. State routes are bought by their states, so you can add trains but not cut them without the state\'s agreement.' },
  { tab: 'network', target: 'th.fc', title: 'The forecast',
    text: 'The shaded columns forecast the coming quarter at the levers you have set, and they update as you change things. A load above about 80% means some trains sell out. The planners can be off by 3% to 5%, and they cannot see this quarter\'s luck.' },
  { tab: 'network', target: 'h2:Disruption playbook', title: 'When things break',
    text: 'About three incidents hit each quarter: wire failures, derailments, washouts. The playbook sets how the operations center responds. Holding trains is the neutral choice; cancelling early protects OTP; bus bridges cost money but keep riders happy.' },
  { tab: 'fleet', target: 'h2:Fleet', title: 'Fleet pools',
    text: 'Cars come from shared pools. Lengthening trains on one route takes cars from every other route on the same pool, and asking for more cars than exist just makes every train shorter. Overhauls keep condition up; deferring them saves money now and costs reliability later. Hover a pool name for a drawing.' },
  { tab: 'fleet', target: 'h2:Crews', title: 'Crews',
    text: 'Engineers take three quarters to qualify, conductors and mechanics two. If you are short, overtime covers the gap at a premium, and trains start to cancel. Hire ahead of growth.' },
  { tab: 'capital', target: 'h2:Money by color', title: 'Money by color',
    text: 'NEC grant money can only be spent on the NEC. National Network money covers long-distance and state-route losses first; what is left funds capital. The IIJA carryover is running out. If an account runs dry, the loss comes out of working capital.' },
  { tab: 'partners', target: 'h2:Host railroads', title: 'Host railroads and states',
    text: 'Freight railroads own most of the track outside the Northeast and cause much of the delay. Incentive payments buy better dispatching; an STB complaint is slower and sours the relationship. States pay for their own routes under Section 209.' },
  { tab: 'initiatives', target: 'h2:Initiatives this quarter', title: 'Initiatives',
    text: 'One-off moves: track capacity deals, financing, executive hires, marketing programs and route changes. Each takes a slot, many cost political capital, and some take quarters to pay off or may fail. Queue them here; they take effect when the quarter ends.' },
  { tab: 'equipment', target: 'h2:Equipment management', title: 'Equipment management',
    text: 'New trains, stopgap cars, fleet overhauls, production-line expansions and historic dome cars. These share the five initiative slots and political capital with the Initiatives tab, and the table at the top shows what is on order.' },
  { tab: 'newroutes', target: 'h2:New routes', title: 'New routes',
    text: 'Sixteen real projects from Amtrak Connects US and the FRA Corridor ID program, each where it stood in January 2027. A route opens once it has a service plan, a host deal and construction money, and construction is done. Sponsors move slowly on their own; you can pay for a plan, negotiate with the track owner or back a funding bid.' },
  { tab: 'briefing', target: '#btn-end', title: 'End the quarter and advance',
    text: 'When the inbox is decided and your levers are set, press End quarter/advance game, top right, to play out the quarter and move to the next one. The History tab keeps every result and decision. Small, steady improvements against the plan win more often than big gambles. Good luck.' }
];

RW.data.faq = [
  { q: 'How do I win?',
    a: 'Finish all 20 quarters with board confidence of 60 or more (58 on Relaxed, 63 on Hard) and the board renews your contract. You lose early if confidence stays below 25 for two straight quarters, if working capital stays negative for two quarters (Congress takes over), or if a fatal accident is traced to safety work you let slide.' },
  { q: 'What moves board confidence?',
    a: 'Each quarter the board compares you with its plan. Customer OTP is worth half a point per point above or below plan (at most 5). The operating result is worth a point per $10M (at most 6). Riders are worth up to 4 points. Each running crisis costs 1.5, and USDOT\'s opinion counts a little. Confidence also drifts back toward 55 (53 on Hard) by a tenth of the gap each quarter, and some event choices move it directly.' },
  { q: 'Why did the plan get harder?',
    a: 'Each October the board reviews the fiscal year and sets the next plan from what you actually delivered: riders 3% higher, a result $50M better, and OTP one point higher (at least 76%). Relaxed asks for 2%, $30M and 74%; Hard for 3.5%, $60M and 77%. A great year raises the bar.' },
  { q: 'What do the assists do?',
    a: 'Auto yield management moves each route\'s fare up to 5 points a quarter: up where the forecast load is above 85%, down where it is below 50%, between −10% and +15%; long-distance sleeper fares move the same way. Auto inventory management tries one car more or one car fewer on each route and keeps the change only if the forecast says the route\'s result improves without taking cars from another route. Auto crew hiring replaces attrition and closes half of any gap the staff will have once trainees qualify. Auto maintenance runs high overhauls on pools below condition 90 and normal ones elsewhere. Each acts on next quarter\'s forecast, so it cannot see this quarter\'s luck. The Assists panel on the Timetable and Fleet tabs lists every change they will make this quarter before you end it; change any input yourself (or press Undo) and the assist leaves that one alone for the quarter. The end-of-game report lists the assists you used.' },
  { q: 'How does endless mode work?',
    a: 'Choose Endless on the start page, or accept a second term when the board renews you at the end of a standard game. There are no contract reviews: you play until two quarters of board confidence below 25 get you fired, Congress takes over, or you retire from the Briefing tab. Every five years an end-of-term card shows whether a standard game would have renewed you, and the History tab keeps a report card for each term. Grant requests, budgets and labor contracts keep coming around, and the post-pandemic ridership boom fades toward about 1% growth a year after the first term, so the board\'s rising plan gets harder to meet the longer you stay.' },
  { q: 'How big can an equipment order be?',
    a: 'Choose how many tranches to order on the Equipment management tab: up to 8 tranches of 10 Airo sets, 6 of 25 Chargers, 4 of 5 NextGen Acela sets, 4 of 10 ACS-64 electrics, 5 of 20 Viewliner diners and baggage cars, 5 of 15 Viewliner sleepers, or 5 of the new long-distance design (60 coaches, 30 sleepers and 30 diners and baggage cars). Cars for the state-owned fleet used by the Midwest, California and North Carolina routes come in up to 8 tranches of 20: co-funded with the states (they pay half; costs political capital and needs states relations of 40 or more) or bought outright by Amtrak (no political capital, twice the cost). Each extra tranche speeds deliveries by half, up to twice the one-tranche rate. The deposit is 10% of the whole order. Once an order is within 4 quarters of its last delivery you can place a follow-on of the same kind, which starts delivering when the first one ends. Paying to expand a builder\'s production line makes every order on that line, including ones already placed, deliver half again as fast. New Airo sets and Chargers retire Amfleet I cars and P42s as they arrive unless you set a number of units to keep on the Fleet tab, where Acela I sets are kept the same way; kept units add capacity but cost extra upkeep, wear the pool faster and need more mechanics.' },
  { q: 'My working capital keeps shrinking. Can I add to it?',
    a: 'Grant money that is not needed for operations goes to capital work, so working capital does not refill by itself; it only absorbs losses and debt payments. Three ways to add to it, all under Financing on the Initiatives tab: ask appropriators to let part of the coming grants count as working capital (the money arrives at once if they agree, and half of each later National Network grant payment is held back until it is covered), sell or lease Amtrak property (a sale is cash now; a lease pays every quarter as ancillary revenue), or issue bonds.' },
  { q: 'Can I borrow money?',
    a: 'Yes, under Financing on the Initiatives tab. Bonds put cash into working capital at once (about 5% over ten years, a little more for each billion already owed or when board confidence is under 50) and anger appropriators. An FRA RRIF loan is cheaper (about 4% over 25 years) but takes two quarters, needs FRA approval (better odds with good USDOT relations) and can only be spent on capital work. Loan payments come out of working capital and do not count against the adjusted operating result, which, like Amtrak\'s, leaves out interest. Total debt is capped at $4 billion. Any equipment order can also be paid for with an operating lease: 2% up front instead of the 10% deposit, then a quarterly payment on each delivered unit for the rest of the game, which does count as an operating cost.' },
  { q: 'What are the historic dome cars?',
    a: 'On the Equipment management tab you can buy surviving 1950s dome cars from private owners and museums and restore them for a long-distance train. Each train gets four, ready next quarter. Riders on that train grow about 3% and rider relations improve a little, but authorizers and appropriators see a luxury. There are only enough restorable domes for three trains.' },
  { q: 'How do new routes work?',
    a: 'The New routes tab lists 16 projects from Amtrak Connects US (2021) and the FRA Corridor ID program, starting from their real status in January 2027: two already under construction (Christiansburg in late 2027, the Inland Route around 2030), others funded but waiting on a host railroad, and the rest still being planned. Each needs a finished service plan, an agreement with the railroad that owns the track and construction money; then it takes its construction time to open. Sponsors make slow progress on their own. You can pay for a service plan (certain, three quarters), open host talks (odds depend on the owner and your relationship, better if you offer money for track work) or back a funding bid (better with good USDOT, appropriator and state relations, or an Amtrak share). Corridor ID starts paused, as it was in late 2026, which slows plans and grants until FRA restarts it. New state routes are paid for by their states under Section 209; the North Coast Hiawatha and the daily Cardinal and Sunset Limited are Amtrak\'s to pay for and need cars from your own pools. Riders build over about a year and a half after opening.' },
  { q: 'What changes with difficulty?',
    a: 'Relaxed starts board confidence at 62, renews at 58, and sets a plan that starts lower and rises more gently. Hard starts at 57, renews at 63, drifts toward 53 and climbs faster. The railroad, the events and the luck are the same. Difficulty is chosen for a new game on the start page.' },
  { q: 'I added cars and lost money. Why?',
    a: 'Routes that share a fleet pool draw on the same cars. If the timetable asks for more cars than the pool has, every train on that pool runs shorter, so high-fare routes such as the Northeast Regional lose seats to lower-fare ones. The game warns you with a pop-up when a change would do that, names the routes that share the pool, and lets you undo it.' },
  { q: 'Why can\'t I add more trains?',
    a: 'Track owners cap the round trips they will host; that is the "Max" column. Going past it takes a capacity deal on the Initiatives tab. Freight railroads allow no extra trains without one, want sidings and signals paid for, and may refuse. Amtrak\'s own NEC is the easiest, and Acela and the Northeast Regional share one ceiling there.' },
  { q: 'Can I cut a state-supported route?',
    a: 'Not on your own. Under Section 209 the state buys the service, so cuts need its agreement, which comes through state budget events. You can always add service, and you can add Amtrak cars behind state-owned trains.' },
  { q: 'Can I cut or suspend long-distance trains?',
    a: 'Yes, with the long-distance initiative. Cuts to three days a week or suspensions take effect after two quarters of notice, cost political capital and anger Congress, riders and labor. A quarter of the route\'s fixed cost stays for a year. You can restore a suspended route later.' },
  { q: 'What is political capital for?',
    a: 'Initiatives that need Washington or partners to go along, and some event choices. You start with 20, gain 6 a quarter, and can hold at most 60. A Government Affairs hire adds 2 a quarter.' },
  { q: 'What happens if I run out of money?',
    a: 'Losses the grant accounts cannot cover come out of working capital. Below $300M a cash crunch crisis starts; below zero for two straight quarters, Congress imposes conditions and the game ends.' },
  { q: 'How accurate is the forecast?',
    a: 'It plays the coming quarter at your current levers, including the season, trends, events already under way and queued initiatives that are certain. It leaves out deals that may be refused, this quarter\'s demand luck and new events, and the planners\' estimate is off by about 3% on the NEC, 4% on state routes and 5% on long-distance trains.' },
  { q: 'Do marketing programs stack if I buy them every quarter?',
    a: 'No. Running a program again while it is still working tops it back up to full strength; repeated runs never add up to more than one full-strength program. Ad campaigns repeated within a year also earn half.' },
  { q: 'How does the labor contract work?',
    a: 'Talks open in Q1 FY28 with the unions asking 4.5% a year. Each quarter you choose a wage offer and work-rule asks on the Fleet tab and see the chance of a deal. Without a deal, labor relations slip, and after four quarters an emergency board splits the difference. Work-rule changes cut the crews you need, but you only save money if you also hire fewer people.' },
  { q: 'Does the same seed always play the same way?',
    a: 'Yes. The seed fixes the events, incidents and demand luck, and each kind has its own random stream, so a different decision in one place does not reshuffle everything else. Share a seed to compare strategies with a friend.' },
  { q: 'Is my game saved?',
    a: 'The game saves in your browser after every change, so you can close the tab and come back and pick Resume on the start page. Main menu, top right, returns to the start page, where a new game replaces the saved one. Saves stay in the browser you played in.' },
  { q: 'Where do the numbers come from?',
    a: 'Starting figures come from Amtrak, FRA and other public sources, listed on the About tab and in the data workbook in the repository. Figures marked "est" are game estimates.' },
  { q: 'Is this an official Amtrak game?',
    a: 'No. Right of Way is an unofficial fan simulation, not affiliated with or endorsed by Amtrak. People in it are fictional or named only by their role.' }
];

// What's new: shown on the start page and, until dismissed, as a bar above each tab. Change the id to show a new note.
RW.data.news = {
  id: 'equipment-2026-12',
  title: 'New: an Equipment management tab, historic domes and ways to refill working capital',
  text: 'Equipment orders, stopgap cars and life extensions now have their own Equipment management tab. New there: Viewliner sleepers, diners and baggage cars, more ACS-64 electrics, bigger orders, follow-on orders, production-line expansions and historic dome cars for long-distance trains. Under Financing on the Initiatives tab you can now refill working capital by reprogramming grant money or by selling or leasing property. Also fixed: NEC megaprojects now add NEC capacity when finished, the Heartland Flyer can run single-level cars, you can no longer queue more stored cars than are left, and text in dark mode is easier to read.'
};
