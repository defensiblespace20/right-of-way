// Right of Way: browser interface. Reads and writes only the game state; all rules live in the engine.
(function () {
  'use strict';
  var E = RW.engine, D = RW.data, A = RW.assists;
  var SAVE_KEY = 'rightOfWay.save.v5', PREFS_KEY = 'rightOfWay.prefs';
  var state = null, lv = null, tab = 'briefing';

  // ---------- formatting ----------
  function $(sel) { return document.querySelector(sel); }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function M(x) { if (x === undefined || x === null || isNaN(x)) return '—'; var r = Math.round(x); return (r < 0 ? '−$' : '$') + Math.abs(r).toLocaleString() + 'M'; }
  function Mk(x) { return x < 1 ? '$' + Math.round(x * 1000) + 'k' : '$' + (Math.round(x * 10) / 10) + 'M'; }
  function riders(x) { return x >= 1e6 ? (x / 1e6).toFixed(2) + 'M' : Math.round(x / 1000).toLocaleString() + 'k'; }
  function pct(x, d) { return (x * 100).toFixed(d === undefined ? 0 : d) + '%'; }
  function sgn(x, d) { var v = x.toFixed(d === undefined ? 1 : d); return (x > 0 ? '+' : x < 0 ? '−' : '') + v.replace('-', ''); }
  function cls(x) { return x > 0 ? 'good' : x < 0 ? 'bad' : ''; }
  var ENDNAME = { fired: 'Fired', takeover: 'Federal takeover', renewed: 'Contract renewed', notRenewed: 'Not renewed', retired: 'Retired' };
  function qLabel(s) { return 'quarter ' + (s.turn + 1) + (s.endless ? ' (endless)' : ' of 20'); }
  var LINE = { NEC: 'Northeast Corridor', SS: 'State-supported', LD: 'Long distance' };

  // ---------- save and load ----------
  // assists rewrite their levers from the start-of-quarter levers and the forecast, so running them again is harmless
  function assistRun(full) { if (state && !state.over && A.any(state)) A.apply(state, lv, { light: !full }); }
  function prefs() { try { var x = JSON.parse(localStorage.getItem(PREFS_KEY)); if (x) return { difficulty: x.difficulty || 'standard', assists: x.assists || {}, endless: !!x.endless, tripModel: !!x.tripModel }; } catch (e) { } return { difficulty: 'standard', assists: {}, endless: false, tripModel: false }; }
  function savePrefs(x) { try { localStorage.setItem(PREFS_KEY, JSON.stringify(x)); } catch (e) { } }
  function save() { assistRun(); try { localStorage.setItem(SAVE_KEY, JSON.stringify({ state: state, lv: lv })); } catch (e) { /* storage full or blocked */ } }
  function load() {
    try { var x = JSON.parse(localStorage.getItem(SAVE_KEY)); if (x && x.state && x.state.version === 5) { state = x.state; lv = x.lv; E.ensureSlotGroups(state); E.necEnsure(state); E.necLevers(state, lv); state.assists = state.assists || {}; state.assistsUsed = state.assistsUsed || {}; return true; } } catch (e) { }
    return false;
  }
  function randomSeed() { return String(Math.floor(Math.random() * 900000) + 100000); }
  function newGame(seed) {
    var pf = prefs();
    state = E.newGame(seed || randomSeed(), { difficulty: pf.difficulty, assists: pf.assists, endless: pf.endless, tripModel: pf.tripModel });
    lv = E.clone(state.levers);
    assistRun(true);
    RW.map.reset(); tab = 'briefing'; showStart(false); save(); render();
  }

  // ---------- start page ----------
  function showStart(on) {
    document.body.classList.toggle('atstart', !!on);
    $('#start').hidden = !on;
    if (on) { tourStep = -1; showTour(); renderStart(); window.scrollTo(0, 0); }
  }
  function renderStart() {
    var has = !!state, out = '<div class="startwrap"><h1>Right of Way</h1><p class="lede">Run Amtrak, one quarter at a time.</p>';
    out += '<p>You are Amtrak\'s new permanent President and CEO. The board hired you in January 2027, the federal infrastructure law\'s advance money has run out, and Amtrak is running on a continuing resolution. You have 20 quarters to win the board\'s confidence.</p>';
    if (news()) out += '<div class="startnews"><span class="newstag">New</span> <strong>' + esc(news().title) + '.</strong> <button class="ghost small" id="st-updates" aria-expanded="false">See all game updates</button><div id="st-updatesbox" hidden>' + updateList() + '</div></div>';
    out += '<div class="startopts">';
    if (has) {
      var g = state.over ? 'Your last game has ended (' + esc((ENDNAME[state.over.reason] || 'over').toLowerCase()) + '). See how it went.'
        : state.info.label + ', ' + qLabel(state) + ' · board confidence ' + state.bc.toFixed(0) + ' · ' + E.difficultyOf(state).name + (state.tripModel ? ' · trip model (beta)' : '') + ' · seed ' + esc(state.seed);
      out += '<div class="startopt"><button class="primary" id="st-resume">' + (state.over ? 'View the last game' : 'Resume your game') + '</button><span class="small muted">' + g + '</span></div>';
    }
    out += '<div class="startopt"><button' + (has ? '' : ' class="primary"') + ' id="st-random">New game</button><span class="small muted">A random seed.' + (has ? ' Replaces your saved game.' : '') + '</span></div>';
    out += '<div class="startopt"><span class="seedrow"><input id="st-seed" type="text" placeholder="Seed, e.g. 482913" aria-label="Seed"> <button id="st-seeded">New game with this seed</button></span><span class="small muted">The same seed replays the same events and luck, so games can be shared and compared.' + (has ? ' Replaces your saved game.' : '') + '</span></div>';
    var pf = prefs();
    out += '<div class="startopt gameopts"><div><strong>Options for a new game</strong> <span class="small muted">Saved for next time. Assists can also be switched on or off during a game, on the National timetable and Fleet tabs.</span></div>';
    out += '<div class="optrow"><span>Difficulty</span>' + Object.keys(D.difficulty).map(function (k) { return '<label title="' + esc(D.difficulty[k].describe) + '"><input type="radio" name="st-diff" value="' + k + '"' + (pf.difficulty === k ? ' checked' : '') + '> ' + D.difficulty[k].name + '</label>'; }).join('') + '</div>';
    out += '<div class="small muted" id="st-diffdesc">' + esc((D.difficulty[pf.difficulty] || D.difficulty.standard).describe) + '</div>';
    out += '<div class="optrow"><span>Length</span><label title="Five years, then the board decides on your contract"><input type="radio" name="st-len" value="term"' + (pf.endless ? '' : ' checked') + '> One term (20 quarters)</label><label title="No contract review: play until the board fires you, Congress takes over, or you retire"><input type="radio" name="st-len" value="endless"' + (pf.endless ? ' checked' : '') + '> Endless</label></div>';
    out += '<div class="optrow"><span>Ridership</span><label title="Each route\'s riders start from its real ridership and move with your decisions, connections and competing trains"><input type="radio" name="st-model" value="standard"' + (pf.tripModel ? '' : ' checked') + '> Standard</label><label title="Travelers between each pair of cities choose among the trains and connections you run"><input type="radio" name="st-model" value="trips"' + (pf.tripModel ? ' checked' : '') + '> Trip model <span class="newstag">Beta</span></label></div>';
    out += '<div class="small muted">The trip model estimates travel between about 270 places and works out which trains people would take. It shows where your riders are going. It is still being tested, and the choice lasts for the whole game.</div>';
    out += '<div class="optrow"><span>Assists</span>' + A.list.map(function (a) { return '<label title="' + esc(a.describe) + '"><input type="checkbox" data-stassist="' + a.id + '"' + (pf.assists[a.id] ? ' checked' : '') + '> ' + esc(a.name) + '</label>'; }).join('') + '</div></div>';
    out += '<div class="startopt"><button id="st-tour">Guided tour</button><span class="small muted">Eighteen short steps through the tabs' + (has ? ', on your current game' : ', on a new game') + '. It changes nothing.</span></div>';
    out += '<div class="startopt"><button id="st-faq">Frequently asked questions</button><span class="small muted">How to win, what the board wants, and how the main levers work.</span></div>';
    out += '<div class="startopt"><button id="st-contact">Contact us</button><span class="small muted">Send comments, bug reports or corrections to the developer.</span></div>';
    out += '</div><div id="st-contactbox" hidden><h2>Contact us</h2>' + contactForm('sc') + '</div><div id="st-faqbox" hidden><h2>Frequently asked questions</h2><div class="faq">' + D.faq.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>'; }).join('') + '</div></div>';
    out += '<p class="cite">Unofficial fan simulation; not affiliated with or endorsed by Amtrak.</p></div>';
    $('#start').innerHTML = out;
    if ($('#st-resume')) $('#st-resume').onclick = function () { RW.map.reset(); tab = 'briefing'; showStart(false); render(); };
    $('#st-random').onclick = function () { newGame(randomSeed()); };
    $('#st-seeded').onclick = function () { var v = $('#st-seed').value.trim(); if (!v) { $('#st-seed').focus(); $('#st-seed').classList.add('need'); return; } newGame(v); };
    $('#st-seed').onkeydown = function (e) { if (e.key === 'Enter') $('#st-seeded').click(); };
    $('#st-tour').onclick = function () { if (!state) newGame(randomSeed()); else { showStart(false); render(); } startTour(); };
    document.querySelectorAll('[name="st-diff"]').forEach(function (el) { el.onchange = function () { var x = prefs(); x.difficulty = el.value; savePrefs(x); $('#st-diffdesc').textContent = D.difficulty[el.value].describe; }; });
    document.querySelectorAll('[name="st-len"]').forEach(function (el) { el.onchange = function () { var x = prefs(); x.endless = el.value === 'endless'; savePrefs(x); }; });
    document.querySelectorAll('[name="st-model"]').forEach(function (el) { el.onchange = function () { var x = prefs(); x.tripModel = el.value === 'trips'; savePrefs(x); }; });
    document.querySelectorAll('[data-stassist]').forEach(function (el) { el.onchange = function () { var x = prefs(); x.assists[el.dataset.stassist] = el.checked ? 1 : 0; savePrefs(x); }; });
    bindContact('sc');
    $('#st-contact').onclick = function () { var b = $('#st-contactbox'); b.hidden = !b.hidden; if (!b.hidden) b.scrollIntoView({ behavior: 'smooth' }); };
    if ($('#st-updates')) $('#st-updates').onclick = function () { var b = $('#st-updatesbox'); b.hidden = !b.hidden; this.setAttribute('aria-expanded', String(!b.hidden)); this.textContent = b.hidden ? 'See all game updates' : 'Hide game updates'; };
    $('#st-faq').onclick = function () { var b = $('#st-faqbox'); b.hidden = !b.hidden; if (!b.hidden) b.scrollIntoView({ behavior: 'smooth' }); };
  }

  // ---------- top bar ----------
  function renderTop() {
    var s = state, h = s.last;
    $('#when').textContent = s.over ? 'Tenure over' : s.info.label + ' (' + s.info.months + ') · ' + qLabel(s) + ' · seed ' + s.seed;
    var slots = E.initSlots(state) - lv.initiatives.length;
    var pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); });
    var v = [
      ['Board confidence', s.bc.toFixed(0), s.bc < 30 ? 'bad' : s.bc >= E.difficultyOf(s).renew ? 'good' : ''],
      ['Political capital', Math.floor(pcLeft) + ' of ' + E.pcCap(s), ''],
      ['Initiative slots', slots + ' of ' + E.initSlots(state), ''],
      ['Last quarter result', h ? M(h.result) : '—', h ? cls(h.result - h.plan.result) : ''],
      ['Customer OTP', h ? h.otp.toFixed(1) + '%' : '—', h ? cls(h.otp - h.plan.otp) : ''],
      ['Riders last quarter', h ? riders(h.riders) : '—', ''],
      ['Working capital', M(s.money.reserve), s.money.reserve < 300 ? 'bad' : '']
    ];
    $('#vitals').innerHTML = v.map(function (x) { return '<div class="vital"><div class="k">' + x[0] + '</div><div class="v ' + x[2] + '">' + x[1] + '</div></div>'; }).join('');
    $('#btn-end').disabled = !!s.over; $('#btn-undo').disabled = !!s.over;
  }

  // ---------- first-game tips ----------
  var TIPS_KEY = 'rightOfWay.tips', tipsSeen = {};
  try { tipsSeen = JSON.parse(localStorage.getItem(TIPS_KEY) || '{}') || {}; } catch (e) { tipsSeen = {}; }
  function saveTips() { try { localStorage.setItem(TIPS_KEY, JSON.stringify(tipsSeen)); } catch (e) {} }
  function tipBanner() {
    if (tipsSeen.all || tipsSeen[tab] || !D.tips[tab]) return '';
    return '<div class="tipbar"><strong>Tip.</strong> ' + esc(D.tips[tab]) + ' <span class="tipbtns"><button id="tip-close">Got it</button> <button id="tip-all">Hide all tips</button></span></div>';
  }
  RW.resetTips = function () { tipsSeen = {}; saveTips(); render(); };

  // ---------- guided tour ----------
  var tourStep = -1;
  function tourTarget(t) {
    if (t.indexOf('h2:') === 0) { var txt = t.slice(3); return Array.prototype.filter.call(document.querySelectorAll('#main h2'), function (h) { return h.textContent.indexOf(txt) === 0; })[0] || null; }
    return document.querySelector(t);
  }
  function showTour(nav) {
    document.querySelectorAll('.tour-hl').forEach(function (el) { el.classList.remove('tour-hl'); });
    var box = $('#tour');
    if (tourStep < 0) { box.hidden = true; return; }
    var st = D.tour[tourStep], n = D.tour.length;
    if (tab !== st.tab && nav) { tab = st.tab; render(); return; }
    var el = tab === st.tab ? tourTarget(st.target) : null;
    if (el) { el.classList.add('tour-hl'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    box.innerHTML = '<div class="small muted">Guided tour, step ' + (tourStep + 1) + ' of ' + n + '</div><h3>' + esc(st.title) + '</h3><p>' + esc(st.text) + '</p><div class="tourbtns"><button id="tour-end" class="ghost">End tour</button>' +
      (tourStep > 0 ? ' <button id="tour-back">Back</button>' : '') + ' <button id="tour-next" class="primary">' + (tourStep === n - 1 ? 'Finish' : 'Next') + '</button></div>';
    box.hidden = false;
    $('#tour-end').onclick = function () { tourStep = -1; showTour(); };
    $('#tour-next').onclick = function () { tourStep = tourStep === n - 1 ? -1 : tourStep + 1; showTour(true); };
    if ($('#tour-back')) $('#tour-back').onclick = function () { tourStep -= 1; showTour(true); };
  }
  function startTour() { tourStep = 0; showTour(true); }


  // ---------- tabs ----------
  var VIEWS = {};
  VIEWS.guide = function () {
    var out = '<h2>How to play</h2>' + D.quickStart.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    out += '<p><button class="primary" data-tour-start="1">Take the guided tour</button> <span class="small muted">Eighteen short steps through the tabs. You can leave it at any point.</span></p>';
    out += '<h2>Frequently asked questions</h2><div class="faq">' + D.faq.map(function (f) { return '<details><summary>' + esc(f.q) + '</summary><p>' + esc(f.a) + '</p></details>'; }).join('') + '</div>';
    return out;
  };
  // ---------- what's new ----------
  var NEWS_KEY = 'rightOfWay.newsSeen';
  function newsSeen() { try { return localStorage.getItem(NEWS_KEY) === (news() && news().id); } catch (e) { return false; } }
  // the newest update is the one announced; the rest are listed on the Game updates tab
  function news() { return D.updates && D.updates[0]; }
  function sawNews() { try { localStorage.setItem(NEWS_KEY, news().id); } catch (e) {} }
  function updateDate(d) { var p = d.split('-'); return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; }
  function updateList() {
    return '<div class="faq updates">' + D.updates.map(function (u, i) { return '<details' + (i ? '' : ' open') + '><summary><span class="muted small">' + updateDate(u.date) + '</span> ' + esc(u.title) + '</summary><p>' + esc(u.text) + '</p></details>'; }).join('') + '</div>';
  }
  VIEWS.updates = function () {
    return '<h2>Game updates</h2><p class="muted">What has changed in the game, newest first.</p>' + updateList();
  };
  function newsBar() {
    if (!news() || newsSeen() || tab === 'updates') return '';
    return '<div class="newsbar"><span class="newstag">New</span> <strong>' + esc(news().title) + '.</strong> <button class="ghost small" id="news-more">See what changed</button> <button class="ghost small" id="news-close">Got it</button></div>';
  }
  function render() {
    renderTop();
    document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === tab); });
    $('#main').innerHTML = newsBar() + tipBanner() + (state.over && tab === 'briefing' ? viewEnd() : VIEWS[tab]());
    bind();
    document.querySelectorAll('[data-tour-start]').forEach(function (b) { b.addEventListener('click', startTour); });
    if (tourStep >= 0) setTimeout(function () { showTour(false); }, 0);
    var nc = $('#news-close'); if (nc) nc.addEventListener('click', function () { sawNews(); render(); });
    var nm = $('#news-more'); if (nm) nm.addEventListener('click', function () { sawNews(); tab = 'updates'; render(); window.scrollTo(0, 0); });
    var tb = $('#tip-close'), ta = $('#tip-all');
    if (tb) tb.addEventListener('click', function () { tipsSeen[tab] = 1; saveTips(); render(); });
    if (ta) ta.addEventListener('click', function () { tipsSeen.all = 1; saveTips(); render(); });
  }

  // the board removes a president after two straight quarters below 25: say so while there is still a quarter to act
  function briefFiring() {
    if (state.over || !(state.lowBcStreak >= 1)) return '';
    return '<div class="crisis" id="firewarn"><strong>The board is close to removing you.</strong><br><span class="small">Confidence ended last quarter at ' + state.bc.toFixed(0) + '. If it is still below 25 when this quarter ends, you are fired and the game is over. "What moved board confidence" below shows what is pulling it down.</span></div>';
  }
  VIEWS.briefing = function () {
    var s = state, h = s.last, out = briefFiring() + briefEndless() + briefAssists() + briefOrders() + RW.map.html(keepOpen.briefMap !== false);
    out += '<div class="grid"><div>';
    // crises
    var active = Object.keys(s.crises).filter(function (k) { return s.crises[k]; });
    out += '<h2>Crises</h2>';
    if (!active.length) out += '<p class="muted">None running. Crises start and clear at the thresholds shown on each.</p>';
    active.forEach(function (k) { out += '<div class="crisis"><strong>' + E.CRISES[k].name + '</strong><br><span class="small">' + esc(s.crisisText[k]) + '. Costs 1.5 board confidence a quarter.</span></div>'; });
    // inbox
    out += '<h2>Inbox</h2>';
    if (!s.inbox.length) out += '<p class="muted">Nothing needs a decision this quarter.</p>';
    s.inbox.forEach(function (e, i) {
      if (e.choice === undefined && e.choices.length === 1) e.choice = 0;
      out += '<div class="event"><h3>' + esc(e.title) + '</h3><p>' + esc(e.body) + '</p>';
      e.choices.forEach(function (c, j) {
        out += '<label class="' + (e.choice === j ? 'sel' : '') + '"><input type="radio" name="ev' + i + '" data-ev="' + i + '" value="' + j + '"' + (e.choice === j ? ' checked' : '') + '> ' + esc(c.label) + '<span class="detail">' + esc(c.detail) + '</span></label>';
      });
      out += '</div>';
    });
    out += '</div><div>';
    // last quarter
    if (!h) {
      out += '<h2>Your first quarter</h2><p>FY26 closed with a record 37.1 million trips and an adjusted operating loss of $492.7 million. The board\'s FY27 plan asks for ' + (s.plan.riders / 1e6).toFixed(1) + 'M riders, a result of ' + M(s.plan.result) + ' and ' + s.plan.otp + '% customer OTP.</p>';
      out += '<p>Federal money: $' + s.grants.nec + 'M a year for the NEC and $' + s.grants.nn + 'M for the National Network under the continuing resolution. IIJA\'s $4.4 billion a year of advance capital money ended with FY26; about ' + M(s.money.iija) + ' of it is left. Capital spending was $5.5 billion in FY25.</p>';
      out += '<p>Set your levers in the tabs above, decide the inbox, then end the quarter. Every result will show what pushed it.</p>';
      out += '<p><button class="primary" data-tour-start="1">Take the guided tour</button> <span class="small muted">Eighteen short steps through the tabs. The How to play tab has the tour and answers to common questions.</span></p>';
    } else {
      out += '<h2>' + h.label + ' results <span class="muted small">' + h.months + '</span></h2>';
      out += '<div class="card"><table><tr><th>Measure</th><th>Result</th><th>Plan</th><th>Gap</th></tr>';
      out += '<tr><td>Riders</td><td>' + riders(h.riders) + '</td><td>' + riders(h.plan.riders) + '</td><td class="' + cls(h.riders - h.plan.riders) + '">' + sgn(100 * (h.riders / h.plan.riders - 1)) + '%</td></tr>';
      out += '<tr><td>Adjusted operating result</td><td>' + M(h.result) + '</td><td>' + M(h.plan.result) + '</td><td class="' + cls(h.result - h.plan.result) + '">' + M(h.result - h.plan.result) + '</td></tr>';
      out += '<tr><td>Customer OTP</td><td>' + h.otp.toFixed(1) + '%</td><td>' + h.plan.otp + '%</td><td class="' + cls(h.otp - h.plan.otp) + '">' + sgn(h.otp - h.plan.otp) + ' pts</td></tr>';
      out += '<tr><td>Board confidence</td><td>' + h.bc.toFixed(0) + '</td><td></td><td class="' + cls(h.bcDelta) + '">' + sgn(h.bcDelta) + '</td></tr></table></div>';
      out += '<h3>By business line</h3><div class="card"><table><tr><th>Line</th><th>Riders</th><th>OTP</th><th>Revenue</th><th>State pay</th><th>Cost</th><th>Result</th></tr>';
      ['NEC', 'SS', 'LD'].forEach(function (k) { var x = h.lines[k]; out += '<tr><td>' + LINE[k] + '</td><td>' + riders(x.riders) + '</td><td>' + x.otp.toFixed(1) + '%</td><td>' + M(x.rev) + '</td><td>' + (x.statePay ? M(x.statePay) : '') + '</td><td>' + M(x.cost) + '</td><td class="' + cls(x.result) + '">' + M(x.result) + '</td></tr>'; });
      out += '<tr><td>Infrastructure access</td><td></td><td></td><td></td><td></td><td></td><td class="' + cls(h.access) + '">' + M(h.access) + '</td></tr>';
      out += '<tr><td>Ancillary businesses</td><td></td><td></td><td></td><td></td><td></td><td class="' + cls(h.ancillary) + '">' + M(h.ancillary) + '</td></tr>';
      out += '<tr><td>Workforce changes, host incentives, events</td><td></td><td></td><td></td><td></td><td></td><td class="bad">' + M(-(h.wfCost + h.incentives + h.eventCost - (h.programCost || 0) - (h.leaseCost || 0))) + '</td></tr>' + ((h.programCost || h.leaseCost) ? '<tr><td>Marketing programs and car leases</td><td></td><td></td><td></td><td></td><td></td><td class="bad">' + M(-((h.programCost || 0) + (h.leaseCost || 0))) + '</td></tr>' : '') + '</table></div>';
      // pushes
      out += '<h3>What moved board confidence</h3><div class="card">' + pushes(h.bcTerms, { otp: 'OTP against plan', finance: 'Result against plan', riders: 'Riders against plan', crises: 'Running crises', usdot: 'The Secretary\'s view', reversion: 'Pull toward the board\'s norm' }, 1, '') + '</div>';
      out += '<h3>What pushed OTP, in points against each route\'s baseline</h3><div class="card"><table><tr><th>Cause</th><th>NEC</th><th>State</th><th>Long distance</th></tr>';
      [['host', 'Host railroads'], ['amtrak', 'Amtrak (fleet, crews, NEC infrastructure, outages)'], ['third', 'Weather and season'], ['pad', 'Schedule padding'], ['noise', 'Incidents and luck']].forEach(function (c) {
        out += '<tr><td>' + c[1] + '</td>' + ['NEC', 'SS', 'LD'].map(function (k) { var v = h.otpPush[k][c[0]]; return '<td class="' + cls(v) + '">' + sgn(v) + '</td>'; }).join('') + '</tr>';
      });
      out += '</table></div>';
      out += '<h3>What pushed ridership, against FY26 levels for the same season</h3><div class="card">' + pushes(h.riderPush, { trend: 'Underlying demand growth', fares: 'Fares', freq: 'Frequency changes', otp: 'Reliability', time: 'Trip time (padding, NEC projects)', capacity: 'Turned away for lack of seats', service: 'Cancelled trains', onboard: 'On-board service levels', marketing: 'Marketing and partnerships', buses: 'Connecting buses', network: 'Connections between trains, and trains that compete', shocks: 'Events' }, 1 / 1000, 'k') + connectLine(h) + '</div>';
      if (h.notes.length || h.newCrises.length || h.clearedCrises.length) {
        out += '<h3>Notes</h3><ul class="notes">';
        h.newCrises.forEach(function (k) { out += '<li class="bad">New crisis: ' + E.CRISES[k].name + '</li>'; });
        h.clearedCrises.forEach(function (k) { out += '<li class="good">Cleared: ' + E.CRISES[k].name + '</li>'; });
        h.notes.forEach(function (n) { out += '<li>' + esc(n) + '</li>'; });
        out += '</ul>';
      }
    }
    out += '</div></div>';
    return out;
  };

  function pushes(obj, labels, scale, unit) {
    var arr = Object.keys(labels).map(function (k) { return [labels[k], obj[k] * scale]; }).filter(function (x) { return Math.abs(x[1]) >= 0.05; });
    arr.sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); });
    if (!arr.length) return '<p class="muted">Nothing moved it much.</p>';
    return arr.map(function (x) { return '<div class="push"><span>' + x[0] + '</span><span class="' + cls(x[1]) + '">' + sgn(x[1]) + unit + '</span></div>'; }).join('');
  }

  // the push above counts only the change; this is everyone who changes trains
  function connectLine(h) {
    var c = h.connect; if (!c) return '';
    return '<p class="small muted">About ' + riders(c.now) + ' riders a year now change from one Amtrak train to another, against ' + riders(c.was) + ' in the network as it began. The line above for connections shows one quarter\'s change, less riders lost to trains that compete. Estimates.</p>';
  }

  // ---------- assists ----------
  // An assisted input stays editable. Editing it marks the field as yours for the rest of the quarter, and the assist
  // leaves it alone; "Undo" in the panel and "Hand back" clear that.
  function lock(id, key) {
    if (!A.on(state, id)) return '';
    var a = A.list.filter(function (x) { return x.id === id; })[0];
    if (key && A.carLocked(lv, key)) return ' class="mine" title="You locked this route\'s cars, so ' + esc(a.name.toLowerCase()) + ' leaves them alone until you unlock it."';
    if (key && A.mine(lv, key)) return ' class="mine" title="You set this by hand this quarter, so ' + esc(a.name.toLowerCase()) + ' leaves it alone. Hand it back in the Assists panel."';
    return ' class="auto" title="Set by ' + esc(a.name.toLowerCase()) + '. Change it to override the assist for this quarter."';
  }
  // keeps the inventory assist off one route's cars until the player unlocks it
  function carLockBox(r) {
    return !A.on(state, 'inventory') ? '' : '<label class="small carlock" title="Keep auto inventory management from changing this route\'s cars, this quarter and after"><input type="checkbox" data-carlock="' + r.id + '"' + (lv.carLock && lv.carLock[r.id] ? ' checked' : '') + '> lock</label>';
  }
  // fleets with no cars or locomotives left for another train
  function shortFleets() {
    var pc = E.poolCheck(state, lv), l = Object.keys(pc).map(function (k) { return pc[k]; }), nm = function (x) { return esc(x.name); };
    var bad = l.filter(function (x) { return x.cover < 0.999; }), tight = l.filter(function (x) { return x.cover >= 0.999 && x.spare < 1; });
    return (bad.length ? '<strong class="bad">Short:</strong> ' + bad.map(function (x) { return nm(x) + ' (' + (Math.round((1 - x.cover) * 100) || 1) + '%)'; }).join(', ') + '. ' : '') + (tight.length ? '<strong>None to spare:</strong> ' + tight.map(nm).join(', ') + '. ' : '');
  }
  function markMine(key) { lv.mine = lv.mine || {}; lv.mine[key] = 1; }
  function fmtVal(v) { return typeof v === 'number' ? (v > 0 && /%$/.test(String(v)) ? '+' : '') + v : esc(v); }
  function assistPanel() {
    var s = state, onList = A.list.filter(function (a) { return A.on(s, a.id); });
    var ch = onList.length && !s.over ? A.changes(s, lv) : [], mineN = Object.keys(lv.mine || {}).length;
    var open = assistOpen === null ? onList.length > 0 : assistOpen;
    var out = '<details class="assists"' + (open ? ' open' : '') + '><summary><strong>Assists</strong> <span class="small muted">' + (onList.length ? onList.map(function (a) { return a.short; }).join(', ') + ' on · ' + ch.length + ' setting' + (ch.length === 1 ? '' : 's') + ' this quarter' + (mineN ? ' · ' + mineN + ' set by you' : '') : 'all off') + ' · difficulty ' + E.difficultyOf(s).name + '</span></summary>';
    out += A.list.map(function (a) { return '<label class="assistopt"><input type="checkbox" data-assist="' + a.id + '"' + (A.on(s, a.id) ? ' checked' : '') + '> <strong>' + esc(a.name) + '</strong> <span class="small muted">' + esc(a.describe) + '</span></label>'; }).join('');
    if (A.on(s, 'inventory')) {
      var LT = lv.loadTarget || { seat: 75, sleeper: 75 };
      out += '<p class="small">Inventory assist load targets: coaches and corridor cars <input type="number" min="50" max="100" step="5" data-loadtarget="seat" value="' + LT.seat + '">%, sleepers <input type="number" min="50" max="100" step="5" data-loadtarget="sleeper" value="' + LT.sleeper + '">%. <span class="muted">It adds a car where the forecast load is above the target and takes one off where it is more than 10 points below. Lower a target to run longer, emptier trains (for example, to keep spare sleepers in use); raise it to run fuller ones.</span></p>';
    }
    if (A.on(s, 'inventory')) {
      var lk = Object.keys(lv.carLock || {}).filter(function (id) { return lv.carLock[id]; }), sf = shortFleets();
      out += '<p class="small">To keep a route\'s cars as you set them, tick <strong>lock</strong> beside them in the tables below. ' + (lk.length ? lk.length + ' route' + (lk.length > 1 ? 's are' : ' is') + ' locked. <button class="ghost small" data-unlockcars="1">Unlock all</button>' : 'None are locked.') + '</p>';
      if (sf) out += '<p class="small">The assist can\'t lengthen trains that need equipment from a fleet with none to spare. ' + sf + 'See the Fleet tab.</p>';
    }
    if (onList.length) {
      out += '<h3>What the assists will do this quarter</h3><p class="small muted">Nothing happens until you end the quarter. Inputs the assists set are shaded blue. To override one, change it in its table or press Undo here; your setting then stands for this quarter and the assist works around it. Inputs you have set by hand are outlined in amber.</p>';
      // one collapsible group per assist; with two or more on they start closed
      A.list.filter(function (a) { return A.on(s, a.id); }).forEach(function (a) {
        var rows = ch.filter(function (c) { return c.assist === a.id; });
        var gOpen = assistGroupOpen[a.id] !== undefined ? assistGroupOpen[a.id] : onList.length < 2;
        out += '<details class="assistgrp" data-agrp="' + a.id + '"' + (gOpen ? ' open' : '') + '><summary><strong>' + esc(a.name) + '</strong> <span class="small muted">' + (rows.length ? rows.length + ' setting' + (rows.length === 1 ? '' : 's') : 'no changes from last quarter') + '</span></summary>';
        if (rows.length) {
          out += '<table class="text assistch"><tr><th>Setting</th><th>Last quarter</th><th>This quarter</th><th></th></tr>';
          rows.forEach(function (c) { out += '<tr><td>' + esc(c.label) + '</td><td>' + esc(String(c.from)) + '</td><td><strong>' + esc(String(c.to)) + '</strong></td><td>' + (String(c.from) !== String(c.to) ? '<button class="ghost small" data-aundo="' + esc(c.key) + '">Undo</button>' : '') + '</td></tr>'; });
          out += '</table>';
        }
        out += '</details>';
      });
      if (mineN) out += '<p class="small">You have set ' + mineN + ' of these by hand this quarter. <button class="ghost small" data-ahandback="1">Hand them back to the assists</button></p>';
    }
    out += '<p class="small muted">Assists rerun when you change something they depend on, such as round trips. Switching one off leaves its last settings in place. The end-of-game report lists the assists you used.</p>';
    return out + '</details>';
  }
  // what a key in lv.mine points at, so Undo can put back the start-of-quarter value
  function mineRef(key) {
    var i = key.indexOf(':'), k = key.slice(0, i), id = key.slice(i + 1);
    if (k === 'hiring' || k === 'overhaul') return { obj: lv[k], base: state.levers[k], f: id };
    return { obj: lv.routes[id], base: state.levers.routes[id], f: k };
  }
  var retireArmed = false;
  function briefEndless() {
    var s = state; if (!s.endless || s.over) return '';
    var terms = (s.terms || []).length;
    return '<div class="assistbrief">Endless mode: ' + s.turn + ' quarters served' + (terms ? ', ' + terms + ' term' + (terms > 1 ? 's' : '') + ' complete' : '') + '. ' +
      (retireArmed ? '<strong>Retire now and end the game?</strong> <button class="primary small" id="btn-retire">Yes, retire</button> <button class="ghost small" id="btn-retire-no">Keep going</button>' : '<button class="ghost small" id="btn-retire">Retire…</button> <span class="small muted">Step down whenever you like and see your report card.</span>') + '</div>';
  }
  function briefAssists() {
    var s = state; if (!A.any(s) || s.over) return '';
    var ch = A.changes(s, lv), n = {}; ch.forEach(function (c) { n[c.assist] = (n[c.assist] || 0) + 1; });
    var parts = A.list.filter(function (a) { return n[a.id]; }).map(function (a) { return n[a.id] + ' ' + a.short; });
    var sf = A.on(s, 'inventory') ? shortFleets() : '';
    return '<div class="assistbrief">Assists are on. This quarter they set ' + (parts.length ? parts.join(', ') : 'nothing new') + '. <button class="ghost small" data-goto="network">Review them on the National timetable</button>' + (sf ? '<br><span class="small">' + sf + 'Auto inventory can\'t lengthen trains that use them.</span>' : '') + '</div>';
  }
  // equipment orders about to finish: once the last unit arrives, the order can't be extended
  function briefOrders() {
    var s = state; if (s.over) return '';
    var l = Object.keys(D.orders).filter(function (k) { return E.orderOpen(s, k) && E.orderOpenOf(s, k) && E.orderLeftQ(s, k) <= 2 && !lv.initiatives.some(function (i) { return i.type === 'orderExtend' && i.kind === k; }); });
    if (!l.length) return '';
    return '<div class="assistbrief" id="order-closing"><strong>Equipment orders about to close.</strong> ' + l.map(function (k) { var q = Math.max(1, E.orderLeftQ(s, k)); return esc(D.orders[k].name) + ': the last units are due ' + (q > 1 ? 'in ' + q + ' quarters' : 'this quarter') + (k === 'viaFleet' ? ', and this order can\'t be placed again' : ''); }).join('. ') + '. You can extend an order only until its last unit arrives. <button class="ghost small" data-goto="equipment">See Equipment management</button></div>';
  }
  var assistOpen = null, assistGroupOpen = {};

  VIEWS.network = function () {
    var s = state, out = assistPanel();
    var fc = E.forecast(s, lv);
    var PB = D.playbook;
    out += '<h2>Disruption playbook</h2><p class="muted">How the operations center handles the wire failures, derailments and storms that strike during the quarter. Incidents are listed in the quarter\'s notes.</p><p><select data-playbook="1">' + Object.keys(PB.options).map(function (k) { return '<option value="' + k + '"' + (lv.playbook === k ? ' selected' : '') + '>' + PB.options[k].name + '</option>'; }).join('') + '</select> <span class="small muted">' + esc(PB.options[lv.playbook || 'hold'].describe) + '</span></p>';
    var CH = D.specials.charter.levels, chk = lv.charter || D.specials.charter['default'], chM = E.specialsMoney({ excursions: {}, nightSleeper: null, fareIndex: state.fareIndex, costIndex: state.costIndex, turn: state.turn }, lv, 0);
    out += '<h2>Charter and private-car program</h2><p class="muted">Charter trains and privately owned cars carried on long-distance trains. Set the rates, or suspend the program.</p><p><select data-charter="1">' + Object.keys(CH).map(function (k) { return '<option value="' + k + '"' + (chk === k ? ' selected' : '') + '>' + CH[k].name + '</option>'; }).join('') + '</select> <span class="small muted">' + esc(CH[chk].describe) + ' About $' + chM.rev.toFixed(1) + 'M a quarter in revenue against $' + chM.cost.toFixed(1) + 'M in costs' + (CH[chk].otp ? '; long-distance OTP ' + CH[chk].otp + ' point' : '') + '.</span></p>';
    out += '<h2>National timetable</h2><p class="muted">Round trips a day, schedule padding (percent of run time added), cars per train and on-board service. State routes are bought by their states under Section 209 (49 U.S.C. 24712): you can add service, but cuts need the state\'s agreement. "Max" is the number of round trips the track owners have agreed to; going past it takes a capacity deal (Infrastructure and capital tab). Freight railroads allow no extra trains without one. Food service: the choices depend on what each route serves today (no food, a café, or a dining car). Adding to it brings riders and rider goodwill but costs more; cutting it saves money but loses riders. Congress likes cuts on the NEC and long-distance trains; on state routes the state pays for the change and reacts instead.</p><p>State-owned corridor trains always run their state cars. The "+" box under Cars adds up to four Amtrak-owned cars behind them; those come out of Amtrak\'s own Amfleet I or Superliner pool, so they shorten trains elsewhere.</p><p class="muted">Fares are percent above or below the baseline fare path, which rises 2.5% a year. Elasticities: state routes −0.8, long-distance coach −0.7 (sleeper fares are in the long-distance table below). The box on each line\'s header row sets every route on that line at once.</p><p class="muted">The forecast plays the coming quarter at the levers you have set now, so it moves as you change them. It knows the season, trends, events already under way and your queued initiatives (deals that may be refused are left out), but not this quarter\'s luck or new events, and the planners\' own estimate is off by about 3% on the NEC, 4% on state routes and 5% on long-distance trains. "Load" is forecast demand against seats. Because demand varies from day to day and train to train, some trains sell out from about 75% to 80%; "Turned away" is the forecast of riders who could not get a seat.</p><p class="muted">Demand swings by season on each route, but seats do not. Routes that share a fleet pool draw on the same cars, so lengthening trains on a route at its peak (the game warns you when a change would take cars from other routes) (Auto Train and the Florida trains in winter, the western trains and the Downeaster in summer) and shortening them elsewhere moves seats to where they sell. "Season" compares the coming quarter\'s demand with the route\'s average quarter.</p>';
    out += poolBanner() + carNetBar() + spareCard();
    out += '<p class="small">Cars per train: <button class="ghost small" data-carsreset="quarter" title="Put every state and long-distance train back to the cars it ran last quarter">Undo this quarter\'s car changes</button> <button class="ghost small" data-carsreset="start" title="Put every state and long-distance train back to the consist it ran when the game began (cars, coaches, sleepers and equipment type). Check the fleet warning afterwards: retired or reassigned cars may no longer cover it.">Reset every train to its starting consist</button></p>';
    out += '<p class="small">Routes marked <strong>NEC</strong>, <strong>Empire</strong> or <strong>VA–NC</strong> also run on a shared corridor. This table sets their round trips, cars, fares and service, and "Max" is the ceiling off the corridor; routes that run only on shared corridors (the Virginia trains, the Carolinian and Piedmont) say "by segment", because each segment\'s ceiling limits them. Where each one starts or ends on the corridor, and the corridor slots it takes, are set on the Corridors tab, along with Acela, the Northeast Regional and Empire Service (whose round trips are set by service pattern there). <button class="ghost small" data-goto="nec">Open the Corridors tab</button></p>';
    out += '<p class="small"><label><input type="checkbox" data-ttregions="1"' + (ttRegions ? ' checked' : '') + '> Group state routes by region</label> <span class="muted">A route that crosses regions is listed once, under its main one.</span></p>';
    out += timetableTable(s, ['SS', 'LD'], fc);
    out += viewLdEquipment();
    if (s.tripModel) out += viewTrips(s);
    return out;
  };

  // trip model (beta): where a route's riders are going
  var tripRoute = 'empire-builder';
  function viewTrips(s) {
    var rs = s.routes.filter(function (r) { return r.active && !r.suspended && D.networkRules.skip.indexOf(r.id) < 0; });
    if (!rs.some(function (r) { return r.id === tripRoute; })) tripRoute = rs[0].id;
    var x = RW.network.pairs(s, tripRoute, 12), out = '<h2 id="trips">Where riders are going <span class="newstag">Beta</span></h2><p class="muted">The trip model\'s estimate of the busiest trips on a route, both directions, at this quarter\'s trains, fares and recent reliability.</p>';
    out += '<p><select data-triproute="1" aria-label="Route">' + rs.map(function (r) { return '<option value="' + r.id + '"' + (r.id === tripRoute ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select></p>';
    if (!x || !x.list.length) return out + '<p class="small muted">No estimate for this route.</p>';
    out += '<div class="card"><table class="trips"><tr><th>Between</th><th>Riders a year</th><th>Changing trains</th><th>Share of all travel</th></tr>' + x.list.map(function (p) {
      var sh = 100 * p.n / Math.max(1, p.travel);
      return '<tr><td>' + esc(p.aName) + ' and ' + esc(p.bName) + '</td><td>' + (Math.round(p.n / 100) * 100).toLocaleString() + '</td><td>' + (p.change / p.n >= 0.005 ? Math.round(100 * p.change / p.n) + '%' : '') + '</td><td>' + (sh < 0.1 ? 'under 0.1' : sh.toFixed(1)) + '%</td></tr>';
    }).join('') + '</table></div><p class="small muted">' + Math.round(100 * x.change / Math.max(1, x.total)) + '% of this route\'s riders change to or from another train. Trips to Canada are not estimated, and share of all travel counts this route only.</p>';
    return out;
  }

  var ttRegions = true;
  function routeRegion(r) {
    var out = null; Object.keys(D.routeRegions).forEach(function (k) { if (D.routeRegions[k].indexOf(r.id) >= 0) out = k; });
    if (!out) D.newRoutes.forEach(function (pj) { if (pj.kind === 'new' && pj.id === r.id) out = pj.region; });
    return out;
  }
  function timetableTable(s, lines, fc, only) {
    var out = '', byReg = !only && ttRegions;
    var PC = E.poolCheck(s, lv);
    // click a column heading to sort the routes in each group by it (again to reverse; a third time for the usual order)
    var sh = function (key, label, cls) { var on = ttSort.key === key; return '<th class="sortable' + (on ? ' sorted' : '') + (cls ? ' ' + cls : '') + '" data-ttsort="' + key + '" title="Sort by ' + label.toLowerCase() + '">' + label + (on ? (ttSort.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>'; };
    out += '<div class="card"><table><tr>' + sh('name', 'Route') + sh('rt', 'Round trips') + sh('max', 'Max') + '<th>Padding %</th><th>Cars</th><th title="On-board food service. The choices depend on what the route serves today: no food, a café, or a dining car.">Food service</th><th>Fare %</th>' + sh('fc', 'Forecast riders', 'fc') + '<th class="fc">Season</th>' + sh('load', 'Load', 'fc') + sh('away', 'Turned away', 'fc') + sh('riders', 'Riders (last qtr)') + sh('otp', 'OTP') + sh('result', 'Result') + '</tr>';
    var sortVal = function (r) {
      var f = fc[r.id] || {}, q = r.q || {}, k = ttSort.key;
      if (k === 'name') return r.name;
      if (k === 'rt') return +lv.routes[r.id].rt || 0;
      if (k === 'max') return r.line === 'NEC' || E.isProduct(r.id) || E.isInside(r.id) ? 0 : s.slotCap[E.capKey(r)] || 0;
      if (k === 'fc') return f.riders || 0;
      if (k === 'load') return f.cap > 0 ? f.demand / f.cap : 0;
      if (k === 'away') return (f.demand || 0) - ((f.riders || 0) - (f.spill || 0));
      if (k === 'riders') return q.riders || 0;
      if (k === 'otp') return q.otp || 0;
      return q.result || 0;
    };
    var sortRoutes = function (rs) {
      if (!ttSort.key) return rs;
      return rs.slice().sort(function (a, b) { var x = sortVal(a), y = sortVal(b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * ttSort.dir; });
    };
    lines.forEach(function (line) {
      var inLine = s.routes.filter(function (r) { return r.line === line && (r.active || E.returning(s, r)) && (!only || only.indexOf(r.id) >= 0); });
      if (!inLine.length) return;
      out += '<tr class="group"><td colspan="6">' + LINE[line] + '</td><td><input type="number" step="1" min="-20" max="30" data-linefare="' + line + '"' + lock('yield') + ' placeholder="all" title="Set every ' + LINE[line] + ' route to this fare"></td><td colspan="7"></td></tr>';
      var rows = sortRoutes(inLine), heads = {};
      // state routes under their region; one that crosses regions is listed once, under its main one
      if (line === 'SS' && byReg) {
        var regs = D.newRouteRegions.filter(function (g) { return g[0] !== 'long'; }), sorted = [];
        regs.forEach(function (g) {
          var mine = rows.filter(function (r) { return routeRegion(r) === g[0]; });
          if (mine.length) heads[mine[0].id] = g[1] + ' (' + mine.length + ')';
          sorted = sorted.concat(mine);
        });
        rows = sorted.concat(rows.filter(function (r) { return sorted.indexOf(r) < 0; }));
      }
      rows.forEach(function (r) {
        if (heads[r.id]) out += '<tr class="group subgroup"><td colspan="14">' + esc(heads[r.id]) + '</td></tr>';
        var x = lv.routes[r.id], q = r.q;
        var hosts = Object.keys(r.hosts).filter(function (h) { return r.hosts[h] >= 0.1; }).map(function (h) { return h === 'AMTK' ? 'Amtrak' : h === 'COMM' ? 'commuter' : h === 'SHORT' ? 'regional' : h; }).join(', ');
        var lost = q ? q.demand - q.riders : 0;
        var capped = q && lost > 0.02 * q.demand;
        var seasonOf = r.season || D.params.seasonRiders, seas = seasonOf[s.info.fq - 1] * 4 - 1;
        var peakQ = seasonOf.indexOf(Math.max.apply(null, seasonOf));
        var fixedCars = r.pools[0] === 'acela' || r.pools[0] === 'airo';
        var necTag = '', isProd = r.line !== 'NEC' && E.isProduct(r.id), inside = r.line !== 'NEC' && E.isInside(r.id);
        if (r.line !== 'NEC' && lv.nec) E.routeCorrs(r.id).forEach(function (rc) {
          var bd = rc.b, X = E.cLv(lv, rc.C); if (!X) return;
          var alT = X.alloc[r.id] || {}, endTxt = Object.keys(bd.opts).filter(function (k) { return alT[k] > 0; }).map(function (k) { return alT[k] + ' ' + (bd.opts[k].word || 'to') + ' ' + bd.opts[k].name; }).join(', ');
          necTag += ' <button class="ghost small necflag" data-goto="nec" data-gocorr="' + rc.C.key + '" title="This train also runs on the ' + esc(rc.C.name) + '. Round trips, cars, fares and service are set here; where it starts or ends there, and the slots it uses, are set on the ' + esc(rc.C.ttName) + ' (Corridors tab). Now: ' + esc(endTxt) + '.">' + esc(rc.C.label) + '</button>';
        });
        if (isProd) { var pc = E.CORR().filter(function (c) { return c.products.indexOf(r.id) >= 0; })[0]; necTag += ' <button class="ghost small necflag" data-goto="nec" data-gocorr="' + pc.key + '" title="Round trips are set by service pattern on the ' + esc(pc.ttName) + ' (Corridors tab); cars, fares and service are set here.">' + esc(pc.label) + '</button>'; }
        var thru = only ? '' : thruLines(r, fc);
        out += '<tr' + (thru ? ' class="hasthru"' : '') + '><td><span class="tipname" data-tipr="' + r.id + '">' + esc(r.name) + '</span>' + necTag + (r.active ? '' : ' <span class="muted small">(starts soon)</span>') + '</td>';
        var cutP = s.ldCuts[r.id], restP = s.ldRestore[r.id];
        if (r.suspended || cutP || restP) out += '<td class="small warn">' + (r.suspended ? (restP ? 'returns ' + E.turnInfo(restP).label : 'suspended') : (cutP.target === 0 ? 'suspends ' : '3/week from ') + E.turnInfo(cutP.effTurn).label) + '</td>';
        else if (r.line === 'NEC' || isProd) out += '<td title="Set by the service patterns on the Corridors tab"><strong>' + x.rt + '</strong></td>';
        else out += '<td><input type="number" step="' + (r.rt < 1 ? '0.14' : '1') + '" min="0" max="40" data-rt="' + r.id + '" value="' + x.rt + '"></td>';
        if (r.line === 'NEC' || isProd || inside) { out += '<td class="small muted" title="' + (inside ? 'This route runs only on shared corridors: its trains count against each segment\'s ceiling there (Corridors tab).' : '') + '">by segment</td>'; } else {
        var ck = E.capKey(r), grp = D.slotGroups[ck], neg = s.negotiations.filter(function (n) { return n.route === ck; })[0];
        var capTip = grp ? 'Shared with ' + grp.routes.filter(function (id) { return id !== r.id; }).map(function (id) { return routeById(id).name; }).join(' and ') + ': ' + E.fmtRt(E.capUsed(s, ck, lv)) + ' of ' + E.fmtRt(s.slotCap[ck]) + ' round trips in use. Move trips between them freely.' : '';
        if (neg) capTip += (capTip ? ' ' : '') + 'Talks under way, answer in ' + E.turnInfo(neg.resolveTurn).label + '.';
        var over = grp ? E.capUsed(s, ck, lv) > s.slotCap[ck] + 1e-6 : x.rt > s.slotCap[ck];
        out += '<td class="small' + (over ? ' bad' : '') + '" title="' + esc(capTip) + '">' + (grp ? E.fmtRt(E.capUsed(s, ck, lv)) + '/' + E.fmtRt(s.slotCap[ck]) + ' <span class="muted">' + esc(grp.short) + '</span>' : E.fmtRt(s.slotCap[ck])) + (neg ? ' …' : '') + '</td>';
        }
        out += '<td><input type="number" step="1" min="-5" max="10" data-pad="' + r.id + '" value="' + x.pad + '"></td>';
        var CO = E.corrOpts(r, x), eqSel = '', BE = D.baseEquip[r.id];
        if (BE) eqSel += '<div class="small addcars" title="The cars this state route runs on">on <select data-baseeq="' + r.id + '">' + Object.keys(BE).map(function (k) { return '<option value="' + k + '"' + ((x.baseEq || Object.keys(BE)[0]) === k ? ' selected' : '') + '>' + esc(BE[k].name) + '</option>'; }).join('') + '</select></div>';
        var CB = D.cabCars && D.cabCars.routes[r.id] ? D.cabCars.options : null;
        if (CO) {
          eqSel = '<div class="small addcars" title="Amtrak-owned cars added behind the state cars">+ <select data-extra="' + r.id + '"' + (lock('inventory', 'extra:' + r.id) || carTip(PC, r, D.corridorEquip[x.extraType || CO[0]].pool)) + '>' + [0, 1, 2, 3, 4].slice(0, D.corridorEquip.max + 1).map(function (n) { return '<option value="' + n + '"' + ((x.extra || 0) === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select> ';
          eqSel += CO.length > 1 ? '<select data-extratype="' + r.id + '">' + CO.map(function (k) { return '<option value="' + k + '"' + (x.extraType === k ? ' selected' : '') + '>' + D.corridorEquip[k].name + '</option>'; }).join('') + '</select>' : D.corridorEquip[CO[0]].name;
          eqSel += '</div>';
        }
        if (CB && r.cabK !== undefined && r.cabK < 0.005) eqSel += '<div class="small addcars muted">cab: none needed (all Airo)</div>';
        else if (CB) eqSel += '<div class="small addcars" title="' + esc('How each train is driven back the other way. ' + Object.keys(CB).map(function (k) { return CB[k].name + ': ' + CB[k].describe; }).join(' ')) + '">cab: <select data-cab="' + r.id + '"' + ((r.cabK !== undefined && r.cabK < 0.005) ? ' disabled' : '') + '>' + Object.keys(CB).map(function (k) { return '<option value="' + k + '"' + ((x.cab || state.routes.filter(function (q) { return q.id === r.id; })[0].cab) === k ? ' selected' : '') + '>' + esc(CB[k].name) + '</option>'; }).join('') + '</select>' + (r.cabK !== undefined && r.cabK < 0.995 ? ' <span class="muted" title="Airo trainsets have a driving cab at each end, so only trains still made of Amfleet cars need a cab car, a second locomotive or turning. The share shown is the trains that still do; it falls as Airo sets replace Amfleet cars. Once every train is an Airo set, no cab cars are needed and the Metroliner cab cars can be retired.">' + (r.cabK < 0.005 ? 'all Airo' : pct(r.cabK) + ' of trains') + '</span>' : '') + '</div>';
        out += '<td>' + (fixedCars ? '<span class="muted">sets</span>' : r.line === 'LD' ? '<span class="muted" title="Set coaches and sleepers below">' + (x.coaches + x.sleepers + E.supOf(x.family ? { family: x.family, support: r.support } : r)) + '</span>' : '<input type="number" step="1" min="2" max="20" data-cars="' + r.id + '"' + (lock('inventory', 'cars:' + r.id) || carTip(PC, r, r.pools[0])) + ' value="' + x.cars + '">') + eqSel + (fixedCars || r.line === 'LD' ? '' : carLockBox(r)) + '</td>';
        var fT = E.foodType(r), FT = D.service.types[fT], fR = E.svcRange(r), fV = Math.max(fR[0], Math.min(fR[1], x.svc || 0)), fD = D.service.describe[fT] || {};
        var fTip = 'Food service today: ' + FT.name.toLowerCase() + '. ' + Object.keys(FT.opts).sort(function (a, b) { return a - b; }).filter(function (k) { return fD[k]; }).map(function (k) { return (k === '1' && D.service.upLabel[r.id] || FT.opts[k]) + ': ' + fD[k]; }).join(' ') + (r.line === 'SS' ? ' The state pays for any change and its satisfaction reacts; riders react too.' : ' Congress and riders react.');
        out += '<td><select data-svc="' + r.id + '" title="' + esc(fTip) + '">' + Object.keys(FT.opts).map(Number).sort(function (a, b) { return a - b; }).map(function (v) { return '<option value="' + v + '"' + (fV === v ? ' selected' : '') + '>' + esc(v === 1 && D.service.upLabel[r.id] || FT.opts[v]) + '</option>'; }).join('') + '</select></td>';
        out += '<td><input type="number" step="1" min="-20" max="30" data-rfare="' + r.id + '"' + lock('yield', 'fare:' + r.id) + ' value="' + (x.fare || 0) + '"></td>';
        var f = fc[r.id];
        if (f) {
          var load = f.demand / Math.max(1, f.cap), away = f.demand - (f.riders - (f.spill || 0));
          out += '<td class="fc"' + (f.spill > 500 ? ' title="Includes ' + riders(f.spill) + ' riders who found a seat here when their own train was full"' : '') + '>' + riders(f.riders) + '</td>';
          out += '<td class="fc" title="Peak: ' + ['Oct to Dec', 'Jan to Mar', 'Apr to Jun', 'Jul to Sep'][peakQ] + (r.season ? '' : '. No profile of its own yet, so it follows the system average') + '">' + sgn(100 * seas, 0) + '%' + (s.info.fq - 1 === peakQ ? ' peak' : '') + (r.season ? '' : ' <span class="muted">avg</span>') + '</td>';
          out += '<td class="fc ' + (load > 0.9 ? 'warn' : '') + '">' + pct(load) + '</td>';
          out += '<td class="fc">' + (away > 500 ? '<span class="' + (away > 0.02 * f.demand ? 'warn' : 'muted') + '">' + riders(away) + '</span>' : '') + '</td>';
        } else out += '<td class="fc" colspan="4"></td>';
        out += '<td>' + (q ? riders(q.riders) : '') + '</td>';
        out += '<td>' + (q ? q.otp.toFixed(0) + '%' : '') + '</td><td class="' + (q ? cls(q.result) : '') + '">' + (q ? M(q.result) : '') + '</td></tr>' + thru;
      });
    });
    var foot = '';
    if (!only && RW.through && lines.indexOf('LD') >= 0) foot = '<p class="small muted"><strong>Through cars and trains that split.</strong> About ' + Math.round(100 * D.through.changeLoss) + '% of riders are lost when they have to change trains. A split shares out the coaches and sleepers set for the whole train under Long-distance equipment. Through cars are extra cars from the long-distance fleet that ride with both trains, on the days both run; most new ones cost more than they earn, and each train waits when the other is late. Rider and cost figures are estimates. Sources: ' + D.through.src.filter(function (k) { return k !== 'est' && D.sources[k]; }).map(function (k) { return '<a href="' + esc(D.sources[k].url) + '" target="_blank" rel="noopener">' + esc(D.sources[k].title.split(':')[0]) + '</a>'; }).join('; ') + '.</p>';
    out += '</table>' + foot + '<p class="cite">Ridership: Amtrak FY25 fact sheet, scaled to FY26. Seasonal profiles: FRA quarterly reports for FY25 (route deboardings), with long-distance profiles estimated to match FRA\'s line totals (see the data workbook). Base OTP: FRA FY26 Q1 and Q2 reports. Route results split each line\'s FY26 budget result by train-miles, so treat route-level profit as indicative.</p></div>';
    return out;
  }
  // the staff and equipment line under the money table: older saves have only the total
  function crewWords(op, sg) {
    if (op.staff === undefined) return 'staff, trainees and kept equipment ' + sg(op.crews);
    var parts = [['staff above the starting headcount', op.staff], ['crews in training', op.trainees], ['old equipment kept running', op.kept], ['equipment leases', op.leases]].filter(function (x) { return Math.abs(x[1]) >= 0.5; });
    return 'staff and equipment ' + sg(op.crews) + (parts.length ? ' (' + parts.map(function (x) { return x[0] + ' ' + sg(x[1]); }).join(', ') + ')' : '');
  }
  function viewLdEquipment() {
    var s = state, out = '';
    out += '<h2>Long-distance equipment</h2><p class="muted">Coaches and sleepers draw on separate pools by car type, and each route runs one equipment type. Superliners carry more people per car but cannot reach New York or Boston (see the compatibility table on the Fleet tab). Changing type takes effect next quarter, with about 8% of trips cancelled while crews and cars move. Diners, lounges and baggage cars stay at the route\'s usual count. <strong>Superliners are no longer built</strong>, so their pools cannot grow: to add long-distance seats on a Superliner route, order the new long-distance cars or Viewliner sleepers, diners and baggage cars on the Equipment management tab, then switch the route to single-level here once they arrive. Sleeper fares are percent above or below today\'s; in ' + D.sleeper.year + ' sleepers earned about ' + pct(D.sleeper.revenueShareLD) + ' of long-distance ticket revenue on about ' + pct(D.sleeper.riderShareLD) + ' of riders.</p>';
    out += poolBanner();
    out += '<p class="small">Set every sleeper fare to <input type="number" id="slfare-all" step="5" min="' + D.sleeper.fareMin + '" max="' + D.sleeper.fareMax + '" value="0" style="width:4.5em">% <button class="ghost small" id="slfare-all-go">Apply to all routes</button></p>';
    var PC = E.poolCheck(s, lv);
    out += '<div class="card"><table><tr><th>Route</th><th>Equipment</th><th>Coaches</th><th>Sleepers</th><th>Other cars</th><th>Sleeper fare %</th><th title="Lean: one sleeping car attendant for two sleepers and shared coach attendants, about 3.5% off the route cost but fewer sleeper riders, and the unions object. Enhanced: turndown service and a lounge host, about 2% more cost, sleeper riders pay about 5% more.">Onboard staff</th><th class="fc">Forecast coach load</th><th class="fc">Forecast sleeper load</th><th class="fc">Sleeper riders turned away</th><th>Sleeper riders (last qtr)</th><th title="Sleeper demand that found no room last quarter, and the fares it would have paid">Sold out last quarter</th></tr>';
    var fc = E.forecast(s, lv), soldOut = [], famUp = function (f) { return E.famReady(s, f); };
    s.routes.filter(function (r) { return r.line === 'LD' && (r.active || E.returning(s, r)); }).forEach(function (r) {
      var x = lv.routes[r.id], q = r.q, sq = q && q.seg ? q.seg.sleeper : null, cq = q && q.seg ? q.seg.coach : null;
      var hasSl = r.segs.length > 1;
      out += '<tr><td><span class="tipname" data-tipr="' + r.id + '">' + esc(r.name) + '</span></td><td>' + (r.families.filter(famUp).length > 1 ? '<select data-fam="' + r.id + '">' + r.families.filter(famUp).map(function (f) { return '<option value="' + f + '"' + (x.family === f ? ' selected' : '') + '>' + (f === 'bilevel' ? 'Superliner' : f === 'airo' ? 'Airo' : 'Amfleet II and Viewliner') + '</option>'; }).join('') + '</select>' : '<span class="small">Amfleet II and Viewliner only</span>') + '</td>';
      out += '<td><input type="number" step="1" min="1" max="12" data-coach="' + r.id + '"' + (lock('inventory', 'coaches:' + r.id) || carTip(PC, r, D.families[x.family || r.family].coach)) + ' value="' + x.coaches + '">' + carLockBox(r) + '</td>';
      out += '<td>' + (hasSl ? '<input type="number" step="1" min="0" max="10" data-sleep="' + r.id + '"' + (lock('inventory', 'sleepers:' + r.id) || carTip(PC, r, D.families[x.family || r.family].sleeper)) + ' value="' + x.sleepers + '">' : '<span class="muted small">none</span>') + '</td><td>' + E.supOf({ family: x.family || r.family, support: r.support }) + '</td>';
      out += '<td>' + (hasSl ? '<input type="number" step="5" min="' + D.sleeper.fareMin + '" max="' + D.sleeper.fareMax + '" data-slfare="' + r.id + '"' + lock('yield', 'slFare:' + r.id) + ' value="' + (x.slFare || 0) + '">' : '') + '</td>';
      out += '<td><select data-staff="' + r.id + '">' + ['-1', '0', '1'].map(function (v) { return '<option value="' + v + '"' + (String(x.staff || 0) === v ? ' selected' : '') + '>' + D.ldStaff.levels[v].name + '</option>'; }).join('') + '</select></td>';
      var ff = fc[r.id], fcq = ff && ff.seg.coach, fsq = ff && ff.seg.sleeper;
      out += '<td class="fc ' + (fcq && fcq.demand / fcq.cap > 0.9 ? 'warn' : '') + '">' + (fcq ? pct(fcq.demand / Math.max(1, fcq.cap)) : '') + '</td>';
      out += '<td class="fc ' + (fsq && fsq.demand / fsq.cap > 0.9 ? 'warn' : '') + '">' + (fsq && fsq.cap > 0 ? pct(fsq.demand / fsq.cap) : '') + '</td>';
      out += '<td class="fc">' + (fsq && fsq.demand - fsq.riders > 100 ? riders(fsq.demand - fsq.riders) : '') + '</td>';
      var lostR = sq ? sq.demand - sq.riders : 0, lostM = sq && sq.riders > 0 ? lostR * sq.rev / sq.riders : 0;
      if (sq && lostR > 0.05 * sq.demand) soldOut.push({ name: r.name, m: lostM, r: lostR });
      out += '<td>' + (sq ? riders(sq.riders) : '') + '</td><td class="' + (sq && lostR > 0.03 * sq.demand ? 'warn' : '') + '">' + (sq && lostR > 0.03 * sq.demand ? riders(lostR) + ' riders, about ' + (lostM >= 10 ? M(lostM) : '$' + lostM.toFixed(1) + 'M') : '') + '</td></tr>';
    });
    if (soldOut.length) out += '<p class="warn small"><strong>Sleepers sold out last quarter</strong> on ' + soldOut.sort(function (a, b) { return b.m - a.m; }).slice(0, 5).map(function (z) { return esc(z.name) + ' (about ' + (z.m >= 10 ? M(z.m) : '$' + z.m.toFixed(1) + 'M') + ' turned away)'; }).join(', ') + '. More sleepers or a higher sleeper fare would earn more there.</p>';
    out += '</table><p class="small muted">Loads are averages over the quarter. Demand differs from one departure to the next, so the busiest trains sell out before the average reaches 100%: at an average load of 80% about 3 riders in 100 are turned away, and at 90% about 7.</p><p class="cite">Sleeper shares: Rail Passengers Association fact sheet, ' + D.sleeper.year + '. Car-type split of the Superliner and Viewliner fleets and per-car capacity are estimates.</p></div>';
    return out;
  }

  // through cars and trains that split: lines under the train's own row in the timetable. The controls sit with the train the
  // cars start on; the train that carries them on gets a note
  function thruLines(r, fc) {
    var s = state, T = RW.through, X = D.through, lines = [], later = []; if (!T || !r.active || r.suspended) return ''; T.ensure(s, lv);
    var slots = E.initSlots(s) - lv.initiatives.length, pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); }), y = lv.routes[r.id];
    var K = function (v) { return (v < 0 ? '−' : '+') + (Math.round(Math.abs(v) / 100) * 100).toLocaleString(); }, m1 = function (v) { return (v < 0 ? '−\u2060$' : '$') + Math.abs(v).toFixed(1) + 'M'; }, pm = function (v) { return (v < 0 ? '' : '+') + m1(v); };
    var many = function (n, w) { return n + ' ' + w + (n === 1 ? '' : w === 'coach' ? 'es' : 's'); };
    var box = function (p, k, v, max) { return '<label class="thrubox"><input type="number" min="0" max="' + max + '" step="1" data-thru="' + p.id + '" data-thruk="' + k + '" value="' + v + '" aria-label="' + (k === 'c' ? 'Coaches' : 'Sleepers') + ' to ' + esc(p.to) + '"> ' + (k === 'c' ? 'coach' + (v === 1 ? '' : 'es') : 'sleeper' + (v === 1 ? '' : 's')) + '</label>'; };
    var line = function (p, head, ctl, note) { lines.push('<div class="thruline"><span class="thruhead" title="' + esc(p.note) + '">' + head + '</span> ' + ctl + (note ? ' <span class="small muted">' + note + '</span>' : '') + '</div>'); };
    X.pairs.forEach(function (p) {
      var x = lv.through[p.id], t = s.through[p.id], on = t && t.on, b, g0;
      if (p.kind === 'section') {
        if (p.main !== r.id || T.blocked(s, p)) return;
        var as = x.c === null || x.c === undefined, N = T.today(r, p, y), c = as ? N.c : x.c, z = as ? N.s : x.s, note = '';
        if (as) note = 'Shared as today.';
        else if (fc[r.id]) {
          b = E.clone(lv); b.through[p.id] = { c: null, s: null }; g0 = E.forecast(s, b)[r.id];
          note = (c + z ? '' : 'No split: riders to ' + esc(p.to) + ' change at ' + esc(p.at) + '. ') + 'Next quarter: ' + K(fc[r.id].riders - g0.riders) + ' riders and ' + pm(fc[r.id].net - g0.net) + ', against sharing them as today.';
        }
        line(p, 'Splits at ' + esc(p.at) + '. To ' + esc(p.to) + ':', box(p, 'c', c, Math.max(0, y.coaches - 1)) + box(p, 's', z, y.sleepers) +
          '<span class="small">To ' + esc(p.rest) + ': ' + many(Math.max(0, y.coaches - c), 'coach') + ', ' + many(Math.max(0, y.sleepers - z), 'sleeper') + '.</span>' +
          (as ? '' : ' <button class="ghost small" data-thruauto="' + p.id + '">Share as today</button>') + (c + z ? ' <button class="ghost small" data-thruend="' + p.id + '" title="Costs 2 points with authorizers; bringing it back returns 1">End the split</button>' : ''), note);
        return;
      }
      var a = T.mainOf(s, p), o = routeById(p.other), why = T.blocked(s, p), oN = o ? o.name : ((D.newRoutes.filter(function (n) { return n.id === p.other; })[0] || {}).route || {}).name || p.other;
      if (o && o.id === r.id && on && x.c + x.s && !why) { line(p, 'Also carries through cars', '<span class="small">from ' + esc(p.from) + ' (' + many(x.c, 'coach') + ', ' + many(x.s, 'sleeper') + '), set on the ' + esc(a.name) + '.</span>', ''); return; }
      if (!a || a.id !== r.id) return;
      var head = 'Through cars to ' + esc(p.to) + ' with the ' + esc(oN) + ', at ' + esc(p.at) + ':';
      if (!on && !(o && o.active && !o.suspended)) { later.push(esc(p.to) + ' (needs the ' + esc(oN) + ')'); return; }
      if (why) { line(p, head, '<span class="small">not possible now.</span>', esc(why)); return; }
      if (on) {
        var eff = 'None: riders change at ' + esc(p.at) + '.';
        if (x.c + x.s && fc[a.id] && fc[o.id]) {
          b = E.clone(lv); b.through[p.id] = { c: 0, s: 0 }; g0 = E.forecast(s, b); var sum = function (f, k) { return f[a.id][k] + f[o.id][k]; };
          eff = 'Next quarter: ' + K(sum(fc, 'riders') - sum(g0, 'riders')) + ' riders on the two trains and ' + pm(sum(fc, 'net') - sum(g0, 'net')) + ', against running none.';
        }
        line(p, head, box(p, 'c', x.c, X.maxCars) + box(p, 's', x.s, X.maxCars) + (x.c + x.s ? '<button class="ghost small" data-thruend="' + p.id + '"' + (p.today ? ' title="Costs 2 points with authorizers; bringing them back returns 1"' : '') + '>' + (p.today ? 'End them' : 'Stop them') + '</button>' : ''), eff);
        return;
      }
      var no = T.canStart(s, p.id), queued = lv.initiatives.some(function (i) { return i.type === 'thru_start' && i.pair === p.id; }), q = T.outlook(s, p, { c: p.coach0, s: p.sleeper0 }), n0 = function (v) { return v.toFixed(1).replace('-', '−'); };
      line(p, head, queued ? '<strong class="small">Queued</strong>' : no ? '<span class="small">' + esc(no) + '</span>' : '<button class="small" data-thrustart="' + p.id + '"' + (slots >= 1 && pcLeft >= X.ask.pc ? '' : ' disabled') + '>' + (T.needsState(s, p) ? 'Ask ' + esc(o.sponsor) + ' (' + pct(T.chance(s, p)) + ')' : 'Start') + '</button> <span class="small">' + X.ask.pc + ' PC, $' + Math.round(p.setup * s.costIndex) + 'M</span>',
        many(p.coach0, 'coach') + ' and ' + many(p.sleeper0, 'sleeper') + '. In a year: ' + (Math.round(q.riders / 100) * 100).toLocaleString() + ' riders who would not make the trip with a change; fares ' + m1(q.rev) + ', cost ' + m1(q.cost) + '; on-time performance ' + n0(q.otpA) + ' here and ' + n0(q.otpB) + ' on the ' + esc(q.b.name) + '. The seats also carry local riders.');
    });
    if (later.length) lines.push('<div class="thruline small muted">Through cars possible later: ' + later.join('; ') + '.</div>');
    return lines.length ? '<tr class="thrurow"><td colspan="14"><div class="thrulines">' + lines.join('') + '</div></td></tr>' : '';
  }

  // surplus equipment the player can retire this quarter: spare units beyond what the timetable needs,
  // or a whole pool no route uses
  function retirePanel(s) {
    var pc = E.poolCheck(s, lv), rows = [], ohC = D.params.fleet.overhaulCostPerUnitQ;
    // what retiring one unit of the oldest type saves: its share of the overhaul budget at the level set now
    var saveTxt = function (id, pt) {
      if (!pt) return '';
      var one = E.clone(pt); one.units = 1; var c = ohC[lv.overhaul[id] || 'normal'] * E.ohUnits(one);
      return c > 0 ? '$' + Math.round(c * 1000) + 'k' : '<span class="small muted">$0 (overhauls off)</span>';
    };
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id];
      if (pl.group || pl.stateOwned || id === 'acela1') return;
      var total = Math.round(E.sum(pl.parts, function (pt) { return pt.stopgap ? 0 : pt.units; })), x = pc[id];
      if (total < 1) return;
      // every type stays on the list; one with nothing to spare says why
      var idle = !x || !x.routes.length, max = idle ? total : Math.floor(Math.max(0, x.spare) / Math.max(0.01, pl.availability || 1) + 1e-6);
      var short = x ? Math.floor(x.spare + 1e-6) : 0, why = max > 0 ? '' : short < 0 ? 'none: the timetable is ' + -short + ' short' : 'none: the timetable needs them all';
      var oldest = pl.parts.filter(function (pt) { return pt.units > 0 && !pt.stopgap; }).sort(function (a, b) { return b.age - a.age; })[0];
      var v = Math.min(max, Math.round(+(lv.retire || {})[id] || 0));
      rows.push('<tr><td>' + esc(pl.name) + (idle ? ' <span class="small warn">no route uses it</span>' : '') + '</td><td>' + total + '</td><td>' + (max > 0 ? max : '<span class="small muted">' + why + '</span>') + '</td><td class="small">' + esc(oldest ? oldest.name : '') + '</td><td>' + saveTxt(id, oldest) + '</td><td><input type="number" min="0" max="' + max + '" step="1" data-retire="' + id + '" value="' + v + '"' + (max > 0 ? '' : ' disabled') + '></td></tr>');
    });
    // cab cars: once every corridor train is an Airo set (a driving cab at each end), none is needed
    var cabUnits = ['cabMetro', 'cabUnit'].filter(function (id) { return s.pools[id]; }).map(function (id) { return { name: s.pools[id].name, n: Math.round(E.sum(s.pools[id].parts, function (pt) { return pt.stopgap ? 0 : pt.units; })) }; }).filter(function (x) { return x.n > 0; });
    var cabNote = '';
    if (cabUnits.length) {
      var ck = E.cabShare(s);
      cabNote = ck < 0.005 ? '<p class="small"><strong>Cab cars are no longer needed.</strong> Every corridor train is now an Airo set, with a driving cab at each end, so you can retire all ' + cabUnits.map(function (x) { return x.n + ' ' + esc(x.name.toLowerCase()); }).join(' and ') + ' below.</p>'
        : '<p class="small muted">Cab cars: ' + pct(ck) + ' of push-pull trains (Keystone, Springfield, Downeaster) are still Amfleet trains that need one. The need falls as Airo sets replace Amfleet cars, and ends once every train is an Airo set.</p>';
    }
    if (!rows.length) return cabNote ? '<h3>Retire surplus equipment</h3><div class="card">' + cabNote + '</div>' : '';
    return '<h3>Retire surplus equipment</h3><div class="card">' + cabNote + '<p class="small muted">Units you no longer need still take overhaul money and mechanical staff. Retire them here, oldest first; they go at the end of the quarter. You can retire spare units beyond what your timetable needs, or a whole pool no route uses. The money saved is overhaul money from the fleet capital budget, so the operating result barely moves, and an old car costs no more to overhaul than a new one.' + (s.phaseOut ? ' When the Superliner phase-out ends, any Superliner pool no route still uses is retired automatically.' : '') + '</p><table><tr><th>Pool</th><th>Units</th><th>Can retire</th><th>Oldest first</th><th title="Overhaul money saved each quarter for each unit retired">Saves a quarter, each</th><th>Retire this quarter</th></tr>' + rows.join('') + '</table></div>';
  }
  function poolGone(s, id, pc) {
    var pl = s.pools[id], x = (pc || E.poolCheck(s, lv))[id];
    return !pl.parts.some(function (pt) { return pt.units >= 0.5 || (pt.target || 0) > pt.units; }) && !(x && x.routes && x.routes.length);
  }
  VIEWS.fleet = function () {
    var s = state, out = assistPanel();
    out += '<h2>Fleet</h2><p class="muted">Availability falls as condition drops; overhauls are paid from fleet capital. Cannibalizing parts adds 3 points of availability now and wears the pool faster. "Coverage" is the equipment in service against what your timetable needs, at the round trips and cars you have set now; below 100% trains run short or are cancelled.</p>';
    out += '<div class="card"><table><tr><th>Pool</th><th>Units</th><th>Avg age</th><th>Condition</th><th>Available</th><th>Coverage</th><th>Overhauls</th><th>Cannibalize</th></tr>';
    var pcF = E.poolCheck(s, lv);
    Object.keys(s.pools).forEach(function (id) {
      var pl = s.pools[id];
      // a pool that is gone (every unit retired, nothing on order, no route asking for it) drops off the list
      if (poolGone(s, id, pcF)) return;
      // units bought for new routes and added trips are one line, however many routes they came with
      var forRoutes = function (pt) { return /^(nr|trips)-/.test(pt.id); }, nAdd = E.sum(pl.parts, function (pt) { return forRoutes(pt) ? pt.units : 0; });
      var units = pl.parts.filter(function (pt) { return !forRoutes(pt) && (Math.round(pt.units) > 0 || (pt.target || 0) > pt.units); }).map(function (pt) { return Math.round(pt.units) + ' ' + pt.name; }).concat(Math.round(nAdd) > 0 ? [Math.round(nAdd) + ' bought for added routes'] : []).join('; ');
      if (poolSubRows(s, id)) units = 'broken out below; condition, overhauls and cannibalizing are shared';
      var avail = pl.availability !== undefined ? pl.availability : E.sum(pl.parts, function (pt) { return pt.avail * pt.units * (pt.unitsPerSet || 1); }) / Math.max(1, E.sum(pl.parts, function (pt) { return pt.units * (pt.unitsPerSet || 1); }));
      out += '<tr><td><strong class="tipname" data-tipp="' + id + '">' + esc(pl.name) + '</strong><br><span class="small muted">' + esc(units) + '</span></td><td>' + Math.round(E.sum(pl.parts, function (pt) { return pt.units; })) + '</td>';
      out += '<td>' + (pl.avgAge ? pl.avgAge.toFixed(0) : '') + '</td><td>' + (pl.condition * 100).toFixed(0) + '</td><td>' + pct(avail) + '</td>';
      var cov = pl.group ? E.groupCover(s, lv, pl.group) : pcF[id] ? pcF[id].cover : 9;
      out += '<td class="' + (cov < 0.999 ? 'bad' : '') + '">' + (cov < 9 ? pct(Math.min(1.5, cov)) + (pl.group ? ' <span class="small muted">(both Acela fleets)</span>' : '') : '') + '</td>';
      if (pl.stateOwned) out += '<td class="muted small">state-funded</td><td></td>';
      else out += '<td><select data-oh="' + id + '"' + lock('maint', 'overhaul:' + id) + '>' + ['low', 'normal', 'high'].map(function (o) { return '<option' + (lv.overhaul[id] === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></td><td><input type="checkbox" data-can="' + id + '"' + (lv.cannibal[id] ? ' checked' : '') + '></td>';
      out += '</tr>';
      out += poolSubRows(s, id);
    });
    out += '</table></div>';
    var a1 = s.pools.acela1;
    out += airoPanel(s) + cascPanel(s) + locoPanel(s) + keepOldPanel(s) + retirePanel(s);
    out += '<p>New-train acceptance pace (NextGen Acela, Airo, ALC-42): <select data-pace="1">' + [['careful', 'careful: slower, no early faults'], ['standard', 'standard'], ['rush', 'rush: a third faster, more early faults']].map(function (o) { return '<option value="' + o[0] + '"' + (lv.acceptPace === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></p>';
    out += '<h3>Where equipment can run</h3><div class="card"><table class="text"><tr><th>Equipment</th><th>Runs on</th><th>Cannot run on</th><th>Why</th></tr>' + D.compat.map(function (c) { return '<tr><td>' + esc(c.equipment) + '</td><td class="small" style="white-space:normal">' + esc(c.where) + '</td><td class="small" style="white-space:normal">' + esc(c.not) + '</td><td class="small" style="white-space:normal">' + esc(c.why) + '</td></tr>'; }).join('') + '</table></div>';
    var sgParts = []; Object.keys(s.pools).forEach(function (id) { s.pools[id].parts.forEach(function (pt) { if (pt.stopgap) sgParts.push(s.pools[id].name + ': ' + pt.name + (pt.expires !== null ? ', leaves after ' + E.turnInfo(pt.expires - 1).label : ', permanent')); }); });
    (s.stopgapOrders || []).forEach(function (o) { if (!o.done) sgParts.push(o.cars + ' ' + D.stopgap.kinds[o.kind].name.toLowerCase() + ' arriving ' + E.turnInfo(o.arriveTurn).label); });
    if (sgParts.length) out += '<p class="small">Stopgap cars: ' + esc(sgParts.join('; ')) + '.</p>';
    out += '<p class="cite">Viewliner car types follow the numbers built (50 and 25 sleepers, 25 diners, 70 baggage cars, 10 baggage-dorms), scaled to the fleet; the split is an estimate. Fleet counts: Wikipedia\'s Amtrak rolling stock list and Amtrak releases (17th NextGen Acela, 79 of 125 ALC-42 in February 2026, 83 Airo sets planned). Availability and condition are estimates.</p>';
    var ordersTxt = s.orders.filter(function (o) { return !o.parts || o.parts.some(function (x) { var pt = s.pools[x.pool].parts.filter(function (q) { return q.id === x.id; })[0]; return pt && pt.units < pt.target; }); }).map(function (o) { return E.orderHeldLabel(s, o) + (s.turn < o.first ? ' (first deliveries ' + E.turnInfo(o.first).label + ')' : ' (delivering)'); });
    var leTxt = Object.keys(s.lifeExt).filter(function (id) { return s.lifeExt[id].until > s.turn; }).map(function (id) { var x = s.lifeExt[id]; return s.pools[id].name + (s.turn < x.shopUntil ? ' in the shops until ' + E.turnInfo(x.shopUntil).label : ' extended until ' + E.turnInfo(x.until).label); });
    if (ordersTxt.length || leTxt.length) out += '<p class="small">' + (ordersTxt.length ? 'On order: ' + esc(ordersTxt.join('; ')) + '. ' : '') + (leTxt.length ? 'Life extension: ' + esc(leTxt.join('; ')) + '.' : '') + '</p>';
    out += viewLabor();
    out += '<h2>Crews</h2><p class="muted">Hires join after a qualification lag (engineers 3 quarters, conductors and mechanics 2, onboard 1); 85% graduate. About 2% of each craft leaves every quarter, more when overtime runs high, so a big craft needs many hires just to hold steady. Each craft can take up to 6% of its size in new hires a quarter (at least 600). Coverage is staff against what the timetable needs. Overtime fills gaps up to the cap, costs a 50% premium and raises attrition above 5%.</p>';
    out += '<div class="card"><table><tr><th>Craft</th><th>Staff</th><th>Needed</th><th>Coverage</th><th>Overtime</th><th>In training</th><th title="Trainees who qualified last quarter, and staff who retired or quit">Joined · left last qtr</th><th>Hires per quarter</th></tr>';
    Object.keys(s.crafts).forEach(function (id) {
      var c = s.crafts[id];
      var cov = c.cov !== undefined ? c.cov : c.staff / c.required;
      out += '<tr><td>' + esc(c.name) + '</td><td>' + Math.round(c.staff).toLocaleString() + '</td><td>' + Math.round(c.required).toLocaleString() + '</td>';
      out += '<td class="' + (cov < 0.95 ? 'bad' : cov >= 1 ? 'good' : '') + '">' + pct(cov) + '</td><td>' + pct(c.ot || 0, 1) + '</td><td>' + Math.round(E.sum(c.pipeline, function (q) { return q.n; })) + '</td>';
      var net = (c.lastGrads || 0) - (c.lastAttrition || 0);
      out += '<td class="small">' + (c.lastGrads === undefined ? '<span class="muted">after the first quarter</span>' : '+' + Math.round(c.lastGrads).toLocaleString() + ' · −' + Math.round(c.lastAttrition || 0).toLocaleString() + ' <span class="' + (net < 0 ? 'bad' : 'muted') + '">(' + (net >= 0 ? '+' : '−') + Math.abs(Math.round(net)).toLocaleString() + ')</span>') + '</td>';
      out += '<td><input type="number" step="5" min="0" max="' + E.hireCap(s, id) + '" data-hire="' + id + '"' + lock('crews', 'hiring:' + id) + ' value="' + lv.hiring[id] + '"></td></tr>';
    });
    out += '</table></div>';
    out += '<p>Overtime cap: <input type="number" step="1" min="0" max="20" data-otcap="1" value="' + Math.round(lv.otCap * 100) + '">% of hours</p>';
    out += '<p class="cite">Amtrak reports more than 21,000 employees (FY25 state fact sheet). The split by craft is an estimate.</p>';
    return out;
  };

  // debts and equipment leases
  function debtPanel(s) {
    var ds = s.debts || [], lease = E.equipLeaseCost(s), apps = s.rrifApps || [];
    var out = '<h2>Debt, leases and working capital</h2><div class="card">';
    if (!ds.length && !lease && !apps.length && !(s.reprogramOwed > 0) && !s.reprogramPending && !E.realEstateIncome(s)) out += '<p class="small muted">No debt or equipment leases. Bonds and FRA RRIF loans are on the Initiatives tab under Financing; an equipment order can be paid for with an operating lease instead of cash.</p>';
    if (ds.length) {
      out += '<table><tr><th>Loan</th><th>Owed</th><th>Rate</th><th>Years left</th><th>Next payment</th></tr>' + ds.map(function (d) {
        var pay = Math.min(d.balance, d.amount / d.termQ) + d.balance * d.rate / 4;
        return '<tr><td>' + (d.kind === 'rrif' ? 'RRIF loan' : 'Bonds') + ' (' + M(d.amount) + ', ' + E.turnInfo(d.start).label + ')</td><td>' + M(d.balance) + '</td><td>' + (d.rate * 100).toFixed(2) + '%</td><td>' + (d.balance / (d.amount / d.termQ) / 4).toFixed(1) + '</td><td>' + M(pay) + '</td></tr>';
      }).join('') + '</table>';
      var tot = E.sum(ds, function (d) { return Math.min(d.balance, d.amount / d.termQ) + d.balance * d.rate / 4; });
      out += '<p class="small">Debt payments next quarter: ' + M(tot) + ', from working capital (interest is outside the adjusted operating result). Room to borrow: ' + M(E.debtRoom(s)) + '.</p>';
    }
    if (apps.length) out += '<p class="small">RRIF application for ' + M(apps[0].amount) + ': decision ' + E.turnInfo(apps[0].resolveTurn).label + ' (about ' + pct(apps[0].chance) + ' chance).</p>';
    if (s.reprogramOwed > 0) out += '<p class="small">Reprogrammed grant money still to be held back from grant payments: ' + M(s.reprogramOwed) + '.</p>';
    if (s.reprogramPending) out += '<p class="small">Request to use ' + M(s.reprogramPending.amount) + ' of grants as working capital: answer ' + E.turnInfo(s.reprogramPending.resolveTurn).label + ' (about ' + pct(s.reprogramPending.chance) + ' chance).</p>';
    var rei = E.realEstateIncome(s); if (rei) out += '<p class="small">Property lease income: ' + M(rei) + ' a quarter, in ancillary revenue.</p>';
    if (lease) out += '<p class="small">Equipment lease payments: ' + M(lease) + ' a quarter on units delivered so far, counted in operating costs.</p>';
    return out + '</div>';
  }
  // last quarter's flows through the two grant accounts: why NEC profits do not pile up
  function moneyFlow(s) {
    var h = s.last, f = h && h.flow;
    var out = '<h3>Where last quarter\'s money went</h3><p class="small"><strong>Operating</strong> money runs the trains: fares, food and state payments in; crews, fuel, maintenance and host fees out. <strong>Capital</strong> money builds things that last: track, bridges, tunnels, stations and equipment. The NEC\'s operating surplus stays in the NEC account, and the capital program spends that account first on NEC bridges, tunnels and repair, so the balance seldom builds up. National Network grants cover state and long-distance losses first; what is left goes to capital.</p>';
    if (!f) return out + '<p class="small muted">The table appears after your first quarter.</p>';
    var row = function (k, name) {
      var ol = (f.outlays || {})[k] || 0, end = h.money[k], other = end - f.start[k] - f.grant[k] - f.ops[k] + f.capital[k] + ol;
      return '<tr><td>' + name + '</td><td>' + M(f.start[k]) + '</td><td>+' + M(f.grant[k]) + '</td><td class="' + (f.ops[k] < 0 ? 'bad' : 'good') + '">' + (f.ops[k] < 0 ? '' : '+') + M(f.ops[k]) + '</td><td>−' + M(f.capital[k]) + '</td><td>' + (ol > 0.5 ? '−' + M(ol) : '') + '</td><td>' + (Math.abs(other) < 0.5 ? '' : (other > 0 ? '+' : '') + M(other)) + '</td><td>' + M(end) + '</td></tr>';
    };
    out += '<div class="flowwrap"><table><tr><th>Account</th><th>Start</th><th>Grant</th><th>Operating result</th><th>Capital program</th><th>Orders, deals and initiatives</th><th>Other</th><th>End</th></tr>' + row('nec', 'NEC') + row('nn', 'National Network') + '</table></div>';
    var op = f.opsParts, sg = function (v) { return (v < -0.5 ? '−' : v > 0.5 ? '+' : '') + M(Math.abs(v)); };
    if (op) out += '<p class="small"><strong>Why the operating results differ from the route totals:</strong> the NEC account\'s ' + sg(f.ops.nec) + ' is the NEC trains\' ' + sg(op.nec) + ' plus infrastructure access ' + sg(op.access) + ' (what commuter railroads pay to use the NEC, less what Amtrak spends to keep it up for them). The National Network\'s ' + sg(f.ops.nn) + ' is state routes ' + sg(op.ss) + ', long distance ' + sg(op.ld) + ', ancillary businesses (including connecting buses) ' + sg(op.anc) + ', ' + crewWords(op, sg) + ', host incentives ' + sg(op.incentives) + ' and events and programs ' + sg(op.events) + '.</p>';
    var olR = ((f.outlays || {}).reserve || 0) + ((f.outlays || {}).iija || 0) + ((f.outlays || {}).rrif || 0);
    out += '<p class="small muted">The National Network grant pays the long-distance and state-route losses and the costs the whole railroad shares (staff and trainees, old equipment kept running, leases, host incentives, events) first; only what is left goes to capital. "Orders, deals and initiatives" is capital paid outside the capital program: equipment deposits and deliveries, capacity deals, studies and the like, charged to the National Network account first, then the NEC, IIJA carryover, loans and the reserve' + (olR > 0.5 ? ' (' + M(olR) + ' of it came from those last three)' : '') + '. "Other" is a loss covered by the working-capital reserve when an account ran dry, plus similar transfers. The capital program spent ' + M(f.capital.total) + ' in all.</p>';
    return out;
  }
  VIEWS.capital = function () {
    var s = state, h = s.last, out = '';
    out += '<div class="grid"><div><h2>Money by color</h2><div class="card moneycard"><table><tr><th>Account</th><th>Balance</th><th style="text-align:left">Can pay for</th></tr>';
    out += '<tr><td>NEC grant and NEC surplus</td><td>' + M(s.money.nec) + '</td><td class="small">NEC operations and capital; National Network projects only after a move (Initiatives, Financing)</td></tr>';
    out += '<tr><td>National Network grant</td><td>' + M(s.money.nn) + '</td><td class="small">state and long-distance losses first, then capital</td></tr>';
    out += '<tr><td>IIJA carryover</td><td>' + M(s.money.iija) + '</td><td class="small">capital only, $500M a quarter</td></tr>';
    out += '<tr><td>Trainset award</td><td>' + M(s.money.locked.trainsets) + '</td><td class="small">Airo deliveries only</td></tr>';
    out += '<tr><td>Station awards (WUS, Penn)</td><td>' + M(s.money.locked.wus + s.money.locked.nyp) + '</td><td class="small">those stations only</td></tr>';
    if (s.money.rrif || (s.debts || []).some(function (d) { return d.kind === 'rrif'; })) out += '<tr><td>RRIF loan money</td><td>' + M(s.money.rrif || 0) + '</td><td class="small">capital only</td></tr>';
    out += '<tr><td>Working-capital reserve</td><td>' + M(s.money.reserve) + '</td><td class="small">absorbs losses the grants do not cover</td></tr></table>';
    out += '<p class="small">Annual grants: ' + M(s.grants.nec) + ' NEC and ' + M(s.grants.nn) + ' National Network (' + esc(s.grants.basis) + '). Grant accounts are separate by law; capital money cannot plug an operating hole.</p>' + moneyFlow(s) + '</div>' + debtPanel(s) + '</div>';
    out += '<div><h2>NEC infrastructure</h2><div class="card"><table>';
    out += '<tr><td>State-of-good-repair index</td><td>' + s.sogr.toFixed(1) + '</td></tr><tr><td>Station condition</td><td>' + (s.stationQ === undefined ? 50 : s.stationQ).toFixed(0) + '</td></tr><tr><td>Safety index</td><td>' + s.safety.toFixed(0) + '</td></tr><tr><td>ADA-compliant stations (goal 100% by 2029)</td><td>' + s.ada.toFixed(0) + '%</td></tr></table>';
    out += '<p>Outage intensity: <select data-outage="1">' + [['light', 'light: little track time, half the repair productivity'], ['standard', 'standard'], ['heavy', 'heavy: 1.5x productivity, NEC OTP and commuter partners suffer']].map(function (o) { return '<option value="' + o[0] + '"' + (lv.outage === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></p></div></div></div>';
    out += '<h2>Capital program</h2><p class="muted">Spending pace sets how much of the available money you commit each quarter; holding some back cushions next year\'s grants. Bridges, tunnels and NEC repair can draw only the NEC account and IIJA carryover. Last quarter: ' + (h ? M(h.capital.total) : '—') + ' spent; FY25 was $5.5 billion for the year.</p>';
    out += '<p>Spending pace: <select data-cpace="1">' + [['conserve', 'conserve (60%)'], ['balanced', 'balanced (85%)'], ['aggressive', 'aggressive (100%)']].map(function (o) { return '<option value="' + o[0] + '"' + (lv.capitalPace === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></p>';
    var tot = E.sum(Object.keys(lv.capitalSplit), function (k) { return +lv.capitalSplit[k]; });
    out += '<div class="card"><table><tr><th>Category</th><th>Share</th><th>Spent last quarter</th><th>FY25 actual</th></tr>';
    var CH = E.capitalHold(s, lv);
    D.capitalCategories.forEach(function (c) {
      out += '<tr><td>' + c.name + (c.necOnly ? ' <span class="small muted">(NEC money)</span>' : '') + (c.id === 'ada' && state.ada >= 100 ? ' <span class="small muted">(all stations compliant: this share is no longer drawn)</span>' : '') + (c.id === 'sogr' && s.sogr >= 99.5 ? ' <span class="small muted">(index at 100: only what holds it there is drawn; the rest stays in the accounts)</span>' : '') + (c.id === 'stations' && s.stationQ >= 99.5 ? ' <span class="small muted">(condition at 100: only what holds it there is drawn)</span>' : '') + (c.id === 'bt' && !s.megaprojects.some(function (m) { return !m.done && !E.megaIdle(m); }) ? ' <span class="small muted">(every megaproject is done: this share goes to smaller bridge and tunnel repair and counts as NEC state of good repair, drawn only until that index reaches 100)</span>' : c.id === 'bt' ? ' <span class="small muted">(megaprojects first; anything left goes to smaller repairs, counted as state of good repair)</span>' : '') + (c.id === 'sogr' ? ' <span class="small muted">(NEC track, wire and signal repair. Index ' + s.sogr.toFixed(0) + ' of 100: below 50 the NEC has more incidents and slower trips, and the board grades it. About ' + M(CH.sogr) + ' a quarter, from this share and any bridges and tunnels money left over, holds it steady' + (lv.outage !== 'standard' ? ' at this track-outage setting' : '') + '.)</span>' : '') + (c.id === 'fleet' ? ' <span class="small muted">(Overhauls keep cars and locomotives in good condition and available; new-equipment charges come first. Last quarter ' + pct(CH.ohFunded) + ' of planned overhauls were paid for. About ' + M(CH.fleet) + ' a quarter pays for every overhaul at your settings.)</span>' : '') + (c.id === 'other' ? ' <span class="small muted">(Safety programs, technology and everything else. Safety index ' + s.safety.toFixed(0) + ' of 100: it slips a point a quarter, faster with heavy overtime or worn equipment; a low index risks a serious accident that can end your tenure. About ' + M(CH.safety) + ' a quarter holds it steady.)</span>' : '') + (c.id === 'stations' ? ' <span class="small muted">(station condition ' + (s.stationQ === undefined ? 50 : s.stationQ).toFixed(0) + ': better stations draw a few more riders and please the public; about ' + M(D.stationsBaseQ * s.costIndex) + ' a quarter holds it steady)</span>' : '') + '</td><td><input type="number" step="1" min="0" max="100" data-split="' + c.id + '" value="' + lv.capitalSplit[c.id] + '">%</td><td>' + (h ? M(h.capital.spent[c.id]) : '') + '</td><td>' + M(c.fy25) + '</td></tr>';
    });
    out += '<tr><td><strong>Total</strong></td><td class="' + (Math.abs(tot - 100) > 0.5 ? 'bad' : '') + '"><strong>' + tot + '%</strong></td><td></td><td>' + M(5522.1) + '</td></tr></table><p class="cite">FY25 capital by category: Amtrak December 2025 board presentation.</p></div>';
    out += necExtraCard(s);
    out += '<h2 id="megaprojects">Megaprojects and capacity projects</h2><p class="muted">Every project is grouped by the segment it helps; click a segment to open it. Megaprojects are paid from the bridges and tunnels share of capital at the pace you set. Capacity projects are paid from capital over their build. Each finished project raises its segment\'s physical limit (the most trains any capacity deal can reach) and its ceiling.</p>';
    out += projectsBySegment(s);
    out += trackCapacityPanel(s);
    out += upgradePanel(s);
    return out;
  };
  // megaprojects and capacity projects, one collapsible box per segment
  function projectsBySegment(s) {
    var I = RW.initiatives.necProject, slots = E.initSlots(state) - lv.initiatives.length;
    var pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); });
    var np = s.necProjects || {}, SRC = D.megaprojectsSrc || {};
    var srcLink = function (id) { var k = (SRC[id] || [])[0], so = k && D.sources[k]; return so ? ' <a class="small" href="' + esc(so.url) + '" target="_blank" rel="noopener">' + esc(so.title.split(':')[0]) + '</a>' : ''; };
    var rt = function (n) { return '+' + n + ' round trip' + (n > 1 ? 's' : '') + ' a day'; };
    var faster = function (tt) { return 'NEC trips about ' + Math.round(-tt * 1000) / 10 + '% faster'; };
    var bar = function (f) { return '<div class="bar"><i style="width:' + (f * 100).toFixed(0) + '%"></i></div>'; };
    // paid in equal quarterly parts, so it stays on budget
    var capPaid = function (p, st) { var per = st.total / p.buildQ, left = Math.max(0, p.buildQ - (st.paidQ || 0)); return M(per * (st.paidQ || 0)) + ' of ' + M(st.total) + ' paid' + (left ? '; ' + M(per) + ' a quarter for ' + left + ' more' : '') + '. '; };
    var queued = function (type, key, val) { var qi = -1; lv.initiatives.forEach(function (it, i) { if (it.type === type && it[key] === val) qi = i; }); return qi; };
    var segOfMega = function (m) { var C0 = null; D.corridors.some(function (C) { if (C.megaSeg && C.megaSeg[m.id]) { C0 = C.megaSeg[m.id]; return true; } return false; }); return C0 || 'nec-all'; };
    // rows per segment: { live: [], ready: [], blocked: [], done: [] }
    var bySeg = {}, put = function (seg, k, row) { var b = bySeg[seg] || (bySeg[seg] = { live: [], ready: [], blocked: [], done: [] }); b[k].push(row); };
    var row = function (name, kind, gain, cost, prog, act) { return '<tr><td style="text-align:left">' + name + '</td><td class="small" style="text-align:left">' + kind + '</td><td class="small" style="text-align:left">' + gain + '</td><td>' + cost + '</td><td class="small" style="text-align:left">' + prog + '</td><td class="small">' + act + '</td></tr>'; };
    // Amtrak's share, then who pays the rest (a game begun before the shares were split shows its old budget alone)
    var megaCost = function (m, d) {
      if (m.fed === undefined) return M(m.budget) + (m.total && m.total > m.budget ? '<div class="small muted">Amtrak\'s estimated share of ' + M(m.total) + '</div>' : '');
      return M(m.budget) + '<div class="small muted">Amtrak\'s share of about ' + M(m.budget + m.fed + m.others) + ': federal ' + M(m.fed) + (m.others ? ', ' + esc(m.by) + ' ' + M(m.others) : '') + '</div>';
    };
    s.megaprojects.forEach(function (m) {
      var d = D.megaprojects.filter(function (x) { return x.id === m.id; })[0] || m, ns = d.benefit.necSlots || 0, tt = d.benefit.necTripTime || 0, seg = segOfMega(m);
      var gain = [ns ? rt(ns) : '', tt ? faster(tt) : ''].filter(Boolean).join('; ') || 'repair and reliability';
      var name = '<span title="' + esc((SRC[m.id] || [])[2] || '') + '">' + esc(m.name) + '</span>';
      if (E.megaIdle(m)) {
        var qi = queued('startMega', 'id', m.id);
        var mp = pcOf(s, { type: 'startMega', id: m.id });
        var act = qi >= 0 ? 'Queued <button class="ghost small" data-unqueue="' + qi + '">Remove</button>' : '<button data-megaq="' + m.id + '"' + mp.title + (slots < 1 || pcLeft < mp.pc ? ' disabled' : '') + '>Start (' + mp.text + ')</button>';
        put(seg, 'ready', row(name + srcLink(m.id), 'Proposed megaproject', gain, megaCost(m, d), m.buildQ + ' quarters at full pace', act));
        return;
      }
      var prog = Math.min(1, m.spent / m.budget);
      if (m.partner && !m.phase1) gain += '<div class="muted">' + (m.done ? '' : 'Due to finish by the start of ' + E.turnInfo(m.phase2).label + '. Funding less than half Amtrak\'s share slips the date.') + '</div>';
      if (m.early && !m.done) gain += '<div class="muted">Only early work has its federal grant so far; the cost split of the rest is an estimate.</div>';
      if (m.phase1) {
        prog = m.done ? 1 : E.clamp((s.turn + 16) / (m.phase2 + 16), 0, 0.99);
        gain += '<div class="muted">' + (m.done ? '' : (m.phase1Done ? 'New tunnel in service; ' : 'New tunnel opens ' + E.turnInfo(m.phase1).label + '; ') + 'rebuilt old tunnel reopens ' + E.turnInfo(m.phase2).label + '. Funding less than half the share slips both dates.') + '</div>';
      }
      if (m.done) { put(seg, 'done', row(name, 'Megaproject', gain, megaCost(m, d), m.given ? 'in service since November 2026' : 'finished', '<span class="good">complete</span>')); return; }
      var p = bar(prog) + pct(prog) + ' (' + M(m.spent) + ' of Amtrak\'s share spent). ' + (E.megaQ(s, m) > 0 ? 'Needs ' + M(E.megaQ(s, m)) + ' a quarter' : 'Fully paid') + (m.lastFunding !== undefined ? '; got ' + M(m.lastFunding) + ' last quarter' : '') + '.';
      put(seg, 'live', row(name, 'Megaproject', gain, megaCost(m, d), p, 'Pace <select data-mega="' + m.id + '">' + ['fund', 'slow', 'defer'].map(function (o) { return '<option' + (lv.megaPace[m.id] === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>'));
    });
    E.allProjects().forEach(function (p) {
      var st = np[p.id], name = '<span title="' + esc(p.describe || '') + '">' + esc(p.name) + '</span>';
      var gain = [p.add ? rt(p.add) : '', p.tripTime ? faster(p.tripTime) : '', !p.add && !p.tripTime ? esc(p.effect || '') : ''].filter(Boolean).join('; ');
      var kind = p.tripTime && !p.add ? 'Speed project' : 'Capacity project', cost = M(st ? st.total : p.cost * s.costIndex);
      if (st && st.done) { put(p.seg, 'done', row(name, kind, gain, cost, 'finished', '<span class="good">built</span>')); return; }
      if (st) { var f = E.clamp((s.turn - st.start) / Math.max(1, st.end - st.start), 0, 1); put(p.seg, 'live', row(name, kind, gain, cost, bar(f) + capPaid(p, st) + 'Done ' + E.turnInfo(st.end).label + '.', '')); return; }
      var qi = queued('necProject', 'project', p.id);
      if (qi >= 0) { put(p.seg, 'ready', row(name, kind, gain, cost, p.buildQ + ' quarters', 'Queued <button class="ghost small" data-unqueue="' + qi + '">Remove</button>')); return; }
      var b = E.necProjectBlocked(s, p.id);
      if (b) put(p.seg, 'blocked', row(name, kind, gain, cost, p.buildQ + ' quarters', '<span class="muted">' + esc(b) + '</span>'));
      else { var np1 = pcOf(s, { type: 'necProject', project: p.id }); put(p.seg, 'ready', row(name, kind, gain, cost, p.buildQ + ' quarters', '<button data-npq="' + p.id + '"' + np1.title + (slots < 1 || pcLeft < np1.pc ? ' disabled' : '') + '>Start (' + np1.text + ')</button>')); }
    });
    var head = '<colgroup><col style="width:21%"><col style="width:10%"><col style="width:22%"><col style="width:9%"><col style="width:27%"><col style="width:11%"></colgroup><tr><th style="text-align:left">Project</th><th style="text-align:left">Type</th><th style="text-align:left">When done</th><th>Amtrak\'s cost</th><th style="text-align:left">Progress or build time</th><th></th></tr>';
    var out = '<p class="small">Starting a project takes an initiative slot and political capital (' + I.pc + ' for a capacity project; megaprojects vary; less where a rail subcommittee member\'s district or state is touched, listed on the Hosts and partners tab): ' + slots + ' slot' + (slots === 1 ? '' : 's') + ' and ' + Math.floor(pcLeft) + ' political capital left this quarter. Hover over a name for details. <button class="ghost small" data-segall="1">Open all</button> <button class="ghost small" data-segall="0">Close all</button></p>';
    var plural = function (n, w) { return n + ' ' + w; };
    D.corridors.forEach(function (C) {
      var segs = C.segments.filter(function (g) { return bySeg[g.id]; }); if (!segs.length) return;
      out += '<h3>' + esc(C.name) + '</h3>';
      segs.forEach(function (g) {
        var b = bySeg[g.id], key = 'seg-' + g.id, lim = E.necLimit(s, g.id), cap = s.slotCap[g.id];
        var bits = [];
        if (b.live.length) bits.push(plural(b.live.length, 'under way'));
        if (b.ready.length) bits.push(plural(b.ready.length, 'to start'));
        if (b.blocked.length) bits.push(plural(b.blocked.length, 'not yet available'));
        if (b.done.length) bits.push(plural(b.done.length, 'finished'));
        var room = isFinite(lim) ? (cap !== undefined ? 'ceiling ' + Math.round(cap) + ', limit ' + lim + ' round trips a day' : 'limit ' + lim + ' round trips a day') : '';
        out += '<details class="segbox" data-keep="' + key + '"' + (keepOpen[key] ? ' open' : '') + '><summary><strong>' + esc(g.name) + '</strong><span class="small muted">' + (room ? room + ' &middot; ' : '') + bits.join(' &middot; ') + '</span></summary>';
        if (g.id === 'va-wx') out += longBridgeNote(s);
        var rows = b.live.concat(b.ready, b.blocked);
        out += rows.length ? '<table class="text">' + head + rows.join('') + '</table>' : '<p class="small muted">Every project on this segment is finished.</p>';
        if (b.done.length) out += '<details class="donelist" data-keep="' + key + '-done"' + (keepOpen[key + '-done'] ? ' open' : '') + '><summary>Finished (' + b.done.length + ')</summary><table class="text">' + head + b.done.join('') + '</table></details>';
        out += '</details>';
      });
    });
    if (bySeg['nec-all']) out += '<details class="segbox" data-keep="seg-nec-all"' + (keepOpen['seg-nec-all'] ? ' open' : '') + '><summary><strong>Whole NEC</strong></summary><table class="text">' + head + bySeg['nec-all'].live.concat(bySeg['nec-all'].ready, bySeg['nec-all'].done).join('') + '</table></details>';
    out += '<p class="cite">Project costs are rough estimates, and Amtrak\'s share is an estimate where partners would pay the rest. Proposed megaprojects come from the NEC Commission\'s CONNECT NEC 2037, FRA\'s NEC FUTURE and other published plans, and draw no money until started. Underfunding a megaproject adds up to 1% of its remaining cost each quarter, in proportion to the shortfall (delay and remobilization costs). The Hudson Tunnel Project finishes on its partners\' schedule rather than when Amtrak\'s share is spent; its progress bar shows time to the second opening.</p>';
    return out;
  }
  // spending NEC money beyond the regular capital program, and the way to move it to the National Network
  function necExtraCard(s) {
    var X = RW.data.params.necExtra, ex = lv.necExtra || { amt: 0, use: 'sogr' }, h = s.last, got = h && h.capital && h.capital.extra;
    var uses = [['sogr', 'NEC state of good repair'], ['mega', 'speed up NEC megaprojects'], ['cap', 'speed up NEC capacity projects']];
    var out = '<h3>Extra NEC investment</h3><div class="card"><p class="small">The regular program can deliver at most ' + M(RW.data.params.deliveryCapQ) + ' of work a quarter, so a large NEC surplus can pile up. Spend it here, on top of the regular program, on the NEC only. The NEC account now holds ' + M(s.money.nec) + '; money spent here comes out of it at the end of the quarter, after the regular program.</p>';
    out += '<p>Spend <input type="number" step="25" min="0" max="' + X.maxQ + '" data-necx="amt" value="' + (+ex.amt || 0) + '"> $M a quarter (up to ' + X.maxQ + ') on <select data-necx="use">' + uses.map(function (u) { return '<option value="' + u[0] + '"' + (ex.use === u[0] ? ' selected' : '') + '>' + u[1] + '</option>'; }).join('') + '</select></p>';
    out += '<ul class="small"><li><strong>State of good repair</strong> works like the regular NEC repair money: it raises the repair index and cuts NEC delays.</li><li><strong>Megaprojects</strong> get up to one extra quarter\'s worth of money each, so they can finish up to twice as fast. Projects with partners and a published opening keep that schedule.</li><li><strong>Capacity projects</strong> under way on the NEC are paid ahead a quarter at a time, and each quarter paid ahead finishes them a quarter sooner, down to half their normal build time.</li></ul><p class="small">Money a target cannot use goes to state of good repair.' + (got && (got.sogr + got.mega + got.cap) > 0 ? ' Last quarter: ' + [['repair', got.sogr], ['megaprojects', got.mega], ['capacity projects', got.cap]].filter(function (x) { return x[1] > 0.5; }).map(function (x) { return M(x[1]) + ' on ' + x[0]; }).join(', ') + '.' : '') + ' To use NEC money for the National Network instead, queue "Move NEC surplus to the National Network" under Financing on the Initiatives tab (' + RW.data.params.necTransfer.pc + ' political capital).</p>';
    return out + '<p class="cite">The extra-investment cap and speed-up limits are game estimates.</p></div>';
  }
  // Virginia builds Long Bridge itself; shown here so it is clear the segment's big project is already coming
  function longBridgeNote(s) {
    if (s.slotCap['va-wx'] === undefined) return '';
    var done = !!s.flags.longBridgeDone, open = s.turn >= D.virginia2030.openTurn;
    return '<p class="small"><strong>Long Bridge (Virginia\'s project).</strong> A second two-track rail bridge over the Potomac, built and paid for by Virginia (about $2.7B), due about ' + E.turnInfo(D.virginia2030.openTurn).label + '. ' + (done ? 'Open: Washington–Alexandria took ' + D.vanc.segments[0].flagAdd.longBridgeDone + ' more round trips a day.' : (open ? 'Built; Washington–Alexandria gains ' : 'When it opens and you accept Virginia\'s added trains, Washington–Alexandria gains ') + D.vanc.segments[0].flagAdd.longBridgeDone + ' round trips a day.') + ' The Alexandria fourth track, below, extends it south.</p>';
  }
  // capacity deals and corridor capacity projects (initiatives, queued here rather than on the Initiatives tab)
  function trackCapacityPanel(s) {
    var slots = E.initSlots(state) - lv.initiatives.length;
    var pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); });
    var keys = Object.keys(RW.initiatives).filter(function (k) { return RW.initiatives[k].group === 'Track capacity' && k !== 'necProject'; }), done = [];
    var cards = initCards(keys, slots, pcLeft, done);
    var talks = s.negotiations.map(function (n) { return 'Capacity talks for the ' + E.capName(s, n.route) + ' (+' + E.fmtRt(n.add) + ' round trips, about ' + pct(n.chance) + ' chance), answer after ' + E.turnInfo(n.resolveTurn).label; });
    var out = '<h2 id="trackcap">Track capacity</h2><p class="muted">Ask track owners for more trains than a route or corridor segment allows today, up to the segment\'s physical limit (the projects above raise it). Capacity talks use the same initiative slots and political capital as the Initiatives tab: ' + slots + ' slots and ' + Math.floor(pcLeft) + ' political capital left this quarter.</p>';
    if (talks.length) out += '<ul class="notes">' + talks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (cards) out += '<div class="grid">' + cards + '</div>';
    return out + doneSection(done, 'doneT');
  }
  // corridor upgrades: pick a route, then queue sidings, an additional main track, 110 mph or electrification
  var upgSel = {};
  function upgType(k) { return 'upg' + k.charAt(0).toUpperCase() + k.slice(1); }
  function upgradePanel(s) {
    var X = D.upgrades; if (!X) return '';
    var slots = E.initSlots(state) - lv.initiatives.length;
    var pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); });
    var cand = s.routes.filter(function (r) { return r.active && !r.suspended && r.line !== 'NEC'; }).sort(function (a, b) { return a.line === b.line ? a.name.localeCompare(b.name) : a.line === 'SS' ? -1 : 1; });
    // segments of the shared corridors outside the NEC are upgraded once for every train that uses them
    E.CORR().forEach(function (C) { if (C.key !== 'nec') C.segments.forEach(function (g) { var t = E.upgTarget(s, g.id); if (t) cand.push(t); }); });
    if (!cand.length) return '';
    // every route at a glance: what is done, under way, refused or still open to start
    var ustat = function (q, k) {
      var b = E.upgBlocked(s, q, k);
      if (!b) return ['open', 'can start', 'good'];
      if (/^(Done|Already electrified)/.test(b)) return ['done', '✓ done', 'muted'];
      if (/^Under construction/.test(b)) return ['build', 'building', ''];
      if (/^Waiting/.test(b)) return ['wait', 'asked', ''];
      if (/^Turned down/.test(b)) return ['refused', 'refused', 'warn'];
      return ['na', '–', 'muted'];
    };
    var members = function (q) { return RW.politics.members(s, RW.politics.initCodes({ type: 'upgSpeed', route: q.id })); };
    var congWord = function (q) { var m = members(q); return m.house.length && m.senate.length ? 'House and Senate' : m.house.length ? 'House' : m.senate.length ? 'Senate' : ''; };
    var congTag = function (q) { var w = congWord(q); return w ? ' ' + w.split(' and ').map(function (x) { return '<span class="congtag" title="' + esc(RW.politics.memberText(members(q))) + '">' + x + '</span>'; }).join(' ') : ''; };
    var leftOf = function (q) { return Object.keys(X.kinds).filter(function (k) { var st0 = ustat(q, k)[0]; return st0 === 'open' || st0 === 'refused'; }).length; };
    var onlyLeft = upgSel.left !== false, shown = cand.filter(function (q) { return !onlyLeft || leftOf(q) > 0; });
    var r = cand.filter(function (q) { return q.id === upgSel.route; })[0] || shown[0] || cand[0];
    var glance = '<details class="newgroup" data-keep="upgGlance"' + (keepOpen.upgGlance ? ' open' : '') + '><summary>All routes at a glance</summary><p class="small"><label><input type="checkbox" data-upgleft="1"' + (onlyLeft ? ' checked' : '') + '> Show only routes with upgrades still to do</label> (' + cand.filter(function (q) { return leftOf(q) > 0; }).length + ' of ' + cand.length + ')<br><span class="congtag">House</span> <span class="congtag">Senate</span> mark routes that touch a rail subcommittee member\'s district or state. Upgrades there cost less political capital. Hover for names.</p>';
    // state routes first, since the state shares the cost, then shared segments, then Amtrak's own trains
    var groups = [['State routes', function (q) { return !q.seg && q.line !== 'LD'; }], ['Segments that state and long-distance trains share', function (q) { return q.seg; }], ['Amtrak\'s own long-distance routes', function (q) { return !q.seg && q.line === 'LD'; }]];
    var segUse = {}; E.CORR().forEach(function (C) { if (C.key !== 'nec') { var cu = E.necUse(s, lv, C); C.segments.forEach(function (g) { if (cu[g.id]) segUse[g.id] = cu[g.id].total; }); } });
    var tripsOf = function (q) {
      if (q.seg) return E.fmtRt(segUse[q.id] || 0) + ' / ' + E.fmtRt(s.slotCap[q.id]);
      if (E.isInside(q.id) || E.isProduct(q.id)) return E.fmtRt(+lv.routes[q.id].rt) + ' <span class="muted" title="This route runs only on shared segments, and each has its own limit">by segment</span>';
      var ck = E.capKey(q);
      return ck === q.id ? E.fmtRt(+lv.routes[q.id].rt) + ' / ' + E.fmtRt(s.slotCap[ck]) : E.fmtRt(E.capUsed(s, ck, lv)) + ' / ' + E.fmtRt(s.slotCap[ck]) + ' <span class="muted">shared</span>';
    };
    glance += '<table class="text"><tr><th style="text-align:left">Route</th><th title="Round trips a day on your timetable, and the most the track agreements allow. A capacity deal or some upgrades raise the limit">Trips / limit</th><th title="The chance the track owner agrees when you ask for an upgrade this quarter. Higher with a better relationship (Partners tab).">Owner agrees</th>' + Object.keys(X.kinds).map(function (k) { return '<th>' + esc(X.kinds[k].name) + '</th>'; }).join('') + '</tr>' + groups.map(function (gr) {
      var list = shown.filter(gr[1]); if (!list.length) return '';
      return '<tr class="heads"><th colspan="' + (3 + Object.keys(X.kinds).length) + '" style="text-align:left">' + gr[0] + ' (' + list.length + ')</th></tr>' + list.map(function (q) {
      return '<tr><td style="text-align:left"><a href="#" data-upgpick="' + q.id + '">' + esc(q.name) + '</a>' + congTag(q) + '</td><td class="small">' + tripsOf(q) + '</td><td class="small" title="' + esc(E.upgOwners(q).length ? 'Owner: ' + E.upgOwnerNames(q).join(' and ') : 'Amtrak owns this track, so no one else has to agree') + '">' + (E.upgOwners(q).length ? pct(E.upgChance(s, q)) : '<span class="muted">no ask needed</span>') + '</td>' + Object.keys(X.kinds).map(function (k) { var u = ustat(q, k); return '<td class="small ' + u[2] + '">' + u[1] + '</td>'; }).join('') + '</tr>';
      }).join('');
    }).join('') + '</table></details>';
    var out = '<h2>Corridor upgrades</h2><p class="muted">Pay for better track on a state or long-distance route, or on a segment of a shared corridor such as the Hudson Line, where one upgrade helps every train that uses it (in proportion to the miles each runs there; wire helps a train only once its whole run is wired). This list now also covers what used to be the separate 110 mph pilot initiative: its stretches are the 110 mph upgrade on the Hartford Line, Hiawatha, Cascades and Capitol Corridor routes, on the Empire Corridor\'s Poughkeepsie–Albany and Albany–Schenectady segments and on Washington–Alexandria and Alexandria–Richmond, where it now speeds every train on the segment rather than one route. A pilot already built in an older game keeps its speed-up; the larger of the two counts. Each upgrade costs money and political capital, takes several quarters to build and needs the agreement of any freight railroad that owns much of the line; paying for its track makes that railroad friendlier. States pay part of the cost on their own routes, more when relations are good. ' + slots + ' initiative slots and ' + Math.floor(pcLeft) + ' political capital left this quarter.</p>';
    out += '<div class="card">' + glance + '<p>Route: <select data-upgsel="route">' + cand.filter(function (q) { return leftOf(q) > 0 || q === r; }).map(function (q) { return '<option value="' + q.id + '"' + (q === r ? ' selected' : '') + '>' + esc(q.name) + (q.seg ? ' (corridor segment)' : q.line === 'LD' ? ' (long-distance)' : '') + (congWord(q) ? ' · ' + congWord(q) + ' member' + (/ and /.test(congWord(q)) ? 's' : '') : '') + (leftOf(q) ? '' : ', nothing left to start') + '</option>'; }).join('') + '</select> <span class="small muted">' + (r.seg ? r.miles + ' miles, used by every train on the segment; ' : Math.round(E.upgMiles(s, r)) < Math.round(r.miles) ? Math.round(E.upgMiles(s, r)) + ' miles off the shared corridors (' + r.miles + ' in all); ' : r.miles + ' miles; ') + esc(E.upgOwners(r).length ? 'needs ' + E.upgOwnerNames(r).join(' and ') + ' to agree (' + pct(E.upgChance(s, r)) + ' chance, answer in ' + E.upgLag(r) + ' quarter' + (E.upgLag(r) > 1 ? 's' : '') + ')' : 'no freight owner needs to agree') + '</span>' + (r.upgNote ? '<br><span class="small muted">' + esc(r.upgNote) + '.</span>' : '') + '</p>';
    var st = E.upgStateShare(s, r);
    out += '<table><tr><th style="text-align:left">Upgrade</th><th>Cost</th><th>Amtrak pays</th><th>Build</th><th style="text-align:left">When done</th><th></th></tr>';
    Object.keys(X.kinds).forEach(function (k) {
      var K = X.kinds[k], t = upgType(k), b = E.upgBlocked(s, r, k), c = E.upgCost(s, r, k), qi = -1;
      lv.initiatives.forEach(function (it, i) { if (it.type === t && it.route === r.id) qi = i; });
      var fx = [];
      if (K.fx.rt) fx.push('+' + K.fx.rt + ' round trip' + (K.fx.rt > 1 ? 's' : '') + ' on the ceiling');
      if (K.fx.hostCut) fx.push('host delays −' + Math.round(K.fx.hostCut * 100) + '%');
      if (K.fx.time) fx.push((r.seg ? 'about ' + Math.round(K.fx.time * 100) + '% less time over this segment' : 'about ' + Math.round(K.fx.time * 100) + '% off the whole trip') + (k === 'speed' ? ' (110 mph on half of it)' : ''));
      var sv = K.fx.time ? E.upgSavings(s, r, k) : null, svTxt = '';
      if (sv && sv.routes.length) {
        var tenth = function (v) { return v.toFixed(1); };
        svTxt = '<div class="muted">' + (r.seg ? 'Off the whole trip: ' + esc(sv.routes.slice(0, 4).map(function (q) { return q.name + ' ' + tenth(100 * q.time) + '%'; }).join(', ')) + (sv.routes.length > 4 ? ' and ' + (sv.routes.length - 4) + ' more' : '') + '. ' : '') + 'Frees about ' + tenth(sv.cars) + ' cars and ' + tenth(sv.locos) + ' locomotives and saves about $' + tenth(sv.cost) + 'M a year, over every daily trip.' + (sv.riders >= 50 ? ' Brings about <strong>' + riders(sv.riders) + '</strong> more riders and $' + tenth(sv.fares) + 'M in fares a year, on today\'s trains.' : '') + '</div>';
      }
      if (K.fx.otp) fx.push('OTP +' + K.fx.otp);
      if (K.fx.sat) fx.push('riders like the smoother trip');
      if (K.fx.cost) fx.push('route costs −' + Math.round(K.fx.cost * 100) + '%');
      var up = pcOf(s, { type: t, route: r.id });
      var act = qi >= 0 ? 'Queued <button class="ghost small" data-unqueue="' + qi + '">Remove</button>' : b ? '<span class="small muted">' + esc(b) + '</span>' : '<button data-upgq="' + t + '" data-upgr="' + r.id + '"' + up.title + (slots < 1 || pcLeft < up.pc ? ' disabled' : '') + '>Start (' + up.text + ')</button>';
      out += '<tr><td style="text-align:left" title="' + esc(K.describe) + '">' + esc(K.name) + '</td><td>' + M(c) + (E.upgShared(s, r, k) && !E.upgDone(s, r.id, k) ? '<br><span class="small muted">' + esc(E.upgShared(s, r, k).name) + ' wire already paid for</span>' : '') + '</td><td>' + M(c * (1 - st)) + '</td><td>' + K.buildQ + ' quarters</td><td class="small" style="text-align:left;white-space:normal;min-width:260px">' + esc(fx.join('; ')) + svTxt + '</td><td>' + act + '</td></tr>';
    });
    out += '</table><p class="small muted">' + (st > 0 ? r.sponsor + ' would pay ' + pct(st) + '. ' : r.line === 'LD' ? 'Long-distance upgrades are Amtrak\'s to pay for. ' : '') + 'Amtrak\'s share comes out of capital money in equal parts while the work goes on. Electrification is possible only on corridors next to existing wire or with a state electrification study: ' + X.electrifiable.map(function (id) { var q = state.routes.filter(function (z) { return z.id === id; })[0]; return q ? q.name : id; }).concat(cand.filter(function (q) { return q.seg && q.elec; }).map(function (q) { return q.name; })).join(', ') + '.</p>';
    var mine = Object.keys(s.upgrades || {}).map(function (k) { return s.upgrades[k]; }).concat((s.upgPending || []).map(function (a) { return { route: a.route, kind: a.kind, pending: a }; }));
    if (mine.length) {
      out += '<h3>Upgrades so far</h3><table><tr><th style="text-align:left">Route</th><th style="text-align:left">Upgrade</th><th>Status</th><th>Cost</th></tr>' + mine.map(function (u) {
        var q = E.upgTarget(s, u.route);
        var stt = u.pending ? 'waiting for the owner, ' + E.turnInfo(u.pending.resolveTurn).label : u.done ? '<span class="good">done</span>' : 'building, done ' + E.turnInfo(u.buildEnd).label;
        return '<tr><td style="text-align:left">' + esc(q ? q.name : u.route) + '</td><td style="text-align:left">' + esc(X.kinds[u.kind].name) + '</td><td>' + stt + '</td><td>' + (u.total ? M(u.total) + (u.statePay ? ' <span class="small muted">(state ' + M(u.statePay) + ')</span>' : '') : '') + '</td></tr>';
      }).join('') + '</table>';
    }
    var src = D.upgrades.src.filter(function (k) { return D.sources[k] && D.sources[k].url; }).map(function (k) { return '<a href="' + esc(D.sources[k].url) + '" target="_blank" rel="noopener">' + esc(D.sources[k].title) + '</a>'; }).join('; ');
    return out + '<p class="cite">' + esc(D.upgrades.src[D.upgrades.src.length - 1]) + ' Sources: ' + src + '.</p></div>';
  }

  function viewLabor() {
    var s = state, L = D.labor, lab = s.labor, out = '<h2>Labor contracts</h2>';
    if (lab.status === 'closed') return out + '<p class="muted">Contracts with the operating and shop crafts reopen in ' + E.turnInfo(L.openTurn).label + '. The unions are expected to ask for about ' + (100 * L.unionAsk).toFixed(1) + '% a year.</p>';
    if (lab.status === 'settled') {
      var wr = L.workRules[lab.rules];
      return out + '<p>Settled in ' + E.turnInfo(lab.settledTurn).label + ': ' + (100 * lab.wage).toFixed(1) + '% a year through ' + E.turnInfo(lab.settledTurn + L.contractQ - 1).label + (lab.rules !== 'none' ? ', with work-rule changes (crews needed ' + Math.round(100 * wr.crewCut) + '% lower)' : '') + '. Wage growth above 3% raises costs; attrition is ' + (lab.wage > L.baseWage ? 'lower' : lab.wage < L.baseWage ? 'higher' : 'unchanged') + '.</p>';
    }
    var ch = E.laborChance(s, lv.wageOffer, lv.workRules);
    out += '<p>' + (lab.quarters ? 'Talks have run ' + lab.quarters + ' quarter' + (lab.quarters === 1 ? '' : 's') + '.' : 'Talks open this quarter.') + ' The unions ask ' + (100 * lab.ask).toFixed(1) + '% a year for five years. Without a deal, labor relations slip each quarter, and after ' + L.pebAfterQ + ' quarters a Presidential Emergency Board splits the difference.</p>';
    out += '<p>Your offer: <select data-wage="1">' + L.offers.map(function (w) { return '<option value="' + w + '"' + (Math.abs(lv.wageOffer - w) < 1e-6 ? ' selected' : '') + '>' + (100 * w).toFixed(1) + '% a year</option>'; }).join('') + '</select> ';
    out += '<select data-rules="1">' + Object.keys(L.workRules).map(function (k) { return '<option value="' + k + '"' + (lv.workRules === k ? ' selected' : '') + '>' + esc(L.workRules[k].name) + '</option>'; }).join('') + '</select> ';
    out += '<span class="small">Chance of a deal this quarter: about ' + pct(ch) + '. Each point above 3% adds about ' + RW.data.params.workforce.laborShareOfCost.toFixed(1) + '% to operating costs a year, and cuts attrition.</span></p>';
    return out;
  }

  VIEWS.partners = function () {
    var s = state, out = '';
    out += '<h2>Host railroads</h2><p class="muted">About 97% of Amtrak\'s route-miles outside the NEC belong to other railroads. Amtrak has a statutory right to dispatching preference (49 U.S.C. 24308), but enforcement runs through the STB or through incentive payments.</p>';
    var P = RW.data.params, CP = D.capacity;
    out += '<div class="card"><h3>How incentive payments work</h3><p class="small">An incentive is money paid to a host railroad each quarter, from the National Network account, for running Amtrak trains on time. It does three things for that host\'s routes, for as long as you keep paying:</p><ul class="small">' +
      '<li><strong>Fewer host delays.</strong> Payments cut the delay the host causes by up to ' + Math.round(100 * P.hostIncentiveMaxCut) + '%. Returns shrink as you pay more: $' + P.hostIncentiveScale + 'M a quarter gets about two-thirds of the maximum.</li>' +
      '<li><strong>A better relationship.</strong> Each $1M a quarter adds 0.8 points a quarter, at most 5. Relationships drift ' + Math.round(100 * P.meterReversion) + '% of the way back toward 50 each quarter, so steady payments settle at a level rather than climbing forever: about 50 + 8 points per $1M, until the 5-point cap.</li>' +
      '<li><strong>Better odds in talks.</strong> Every relationship point above 50 adds ' + (100 * CP.meterSlope).toFixed(1) + ' points to the chance the host agrees to a capacity deal or a corridor upgrade, and a good relationship also trims delays on its own.</li></ul>' +
      '<p class="small muted">Stopping payments ends the delay cut at once; the relationship then drifts back toward 50. An STB case does the opposite: it can cut delays for good if you win, but strains the relationship while it runs.</p></div>';
    out += '<div class="card"><table><tr><th>Host</th><th>Relationship</th><th>Routes hosted</th><th>Incentive $M a quarter</th><th title="At the payment shown: the share of this host\'s delays removed, and where the relationship settles if you keep paying it">Effect at this payment</th><th>STB case</th></tr>';
    Object.keys(s.hosts).forEach(function (h) {
      var routes = s.routes.filter(function (r) { return r.active && r.hosts[h] >= 0.2; }).map(function (r) { return r.name; });
      var c = s.hosts[h].stb;
      var stb = !c ? '' : c.done ? (s.hosts[h].stbWon ? '<span class="good">won</span>' : '<span class="bad">lost</span>') : 'ruling due ' + E.turnInfo(c.resolveTurn).label;
      out += '<tr><td>' + h + '</td><td>' + s.meters[h].toFixed(0) + '</td><td class="small" style="white-space:normal">' + routes.length + ': ' + esc(routes.join(', ')) + '</td>';
      var incV = +lv.incentives[h] || 0, cutV = P.hostIncentiveMaxCut * (1 - Math.exp(-incV / P.hostIncentiveScale)), gain = Math.min(5, 0.8 * incV);
      out += '<td><input type="number" step="1" min="0" max="30" data-inc="' + h + '" value="' + lv.incentives[h] + '"></td><td class="small">' + (incV > 0 ? Math.round(100 * cutV) + '% fewer delays; relationship heads toward ' + Math.round(Math.min(100, 50 + gain / P.meterReversion)) : '<span class="muted">none</span>') + '</td><td>' + stb + '</td></tr>';
    });
    out += '</table></div>';
    out += '<h2>Section 209 states</h2><p class="muted">States pay a share of each state route\'s net cost under the cost methodology. Billing the full methodology raises their share 8 points and strains relations; phasing in raises it 3 points; absorbing keeps today\'s share.</p>';
    out += '<p>True-up stance: <select data-trueup="1">' + [['full', 'bill the full methodology'], ['phase', 'phase it in'], ['absorb', 'absorb the difference']].map(function (o) { return '<option value="' + o[0] + '"' + (lv.trueUp === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></p>';
    out += '<h2>Leadership team</h2><div class="card"><table class="text"><tr><th>Post</th><th>Who</th><th>Effect</th></tr>' + D.executives.map(function (d) { var x = s.execs[d.id]; return '<tr><td>' + esc(d.title) + '</td><td>' + (x ? esc(x.name) + ' <span class="small muted">(since ' + E.turnInfo(x.hired).label + ')</span>' : '<span class="muted">incumbent, inherited</span>') + '</td><td class="small">' + (x ? esc(d.effect) : '') + '</td></tr>'; }).join('') + '</table><p class="cite">Names are fictional. Hire your own team on the Initiatives tab.</p></div>';
    out += washingtonCard(s);
    out += '<h2>Stakeholders</h2><div class="card"><table><tr><th>Group</th><th>Standing</th><th></th></tr>';
    D.stakeholders.forEach(function (m) {
      var v = m.id === 'board' ? s.bc : s.meters[m.id];
      out += '<tr><td>' + m.name + '</td><td>' + v.toFixed(0) + '</td><td style="width:40%"><div class="bar"><i style="width:' + v.toFixed(0) + '%"></i></div></td></tr>';
    });
    out += '</table><p class="small"><strong>OIG and press</strong> is your name with the Inspector General and reporters. A better one makes hostile hearings and headline OIG audits less likely; a worse one makes them more likely. Crises wear it down. Spending aimed at the public and the press, and an independent review (Initiatives tab), build it up.</p><p class="cite">Starting standings are game balance. Host ordering follows FRA\'s FY26 Q2 report: CN had the most host-caused delay per 10,000 train-miles, CPKC the least.</p></div>';
    out += cutCostsCard(s);
    return out;
  };
  // what cutting service costs with each group, and whether it is a one-time hit or keeps coming
  function cutCostsCard(s) {
    var name = {}; D.stakeholders.forEach(function (m) { name[m.id] = m.name; });
    var fx = function (o) { return Object.keys(o).map(function (k) { return (name[k] || k) + ' ' + sgn(o[k], 0); }).join(', '); };
    var C = D.ldCut.options, N = D.nec;
    var rows = [
      ['Cut a long-distance route to three days a week (Initiatives tab)', fx(C.triweekly.meters), 'Once, when you give notice'],
      ['Suspend a long-distance route (Initiatives tab)', fx(C.suspend.meters), 'Once, when you give notice; restoring it later wins back half'],
      ['Short-turn a state train on a corridor (Corridors tab)', fx({ states: N.stateCutMeter }), 'Once, each time you cut it back further'],
      ['Cut a long-distance train back to Washington (Corridors tab)', fx({ authorizers: N.ldCutMeter }), 'Once, each time you cut it back further'],
      ['Fewer riders than the plan (any cut that loses riders)', (name.approps || 'approps') + ' and ' + (name.authorizers || 'authorizers') + ' slip a little', 'Every quarter you stay below plan: about −0.1 and −0.05 a quarter for each 1% short']
    ];
    return '<h2>What cutting service costs</h2><div class="card"><table style="table-layout:fixed;width:100%"><tr><th style="text-align:left;width:34%">Cut</th><th style="text-align:left;width:36%">Standing</th><th style="text-align:left;white-space:normal">How often</th></tr>' + rows.map(function (r) { return '<tr><td style="text-align:left;white-space:normal">' + esc(r[0]) + '</td><td style="text-align:left;white-space:normal">' + esc(r[1]) + '</td><td class="small" style="text-align:left;white-space:normal">' + esc(r[2]) + '</td></tr>'; }).join('') + '</table><p class="small muted">Only the last row repeats: a cut itself is a one-time hit, but the riders it loses count against the plan every quarter until ridership catches up. State routes cannot be cut below their starting schedule without the state\'s agreement (Section 209).</p></div>';
  }

  // who runs Washington, where relations are heading, and which routes the rail subcommittees' members touch
  function washingtonCard(s) {
    var P = RW.politics, p = s.politics, X = D.politics, party = function (k) { return X.parties[p[k]].name; };
    var next = s.turn - s.turn % X.congressQ + X.congressQ, on = s.routes.filter(function (r) { return r.active && !r.suspended; });
    var names = function (test) { var l = on.filter(function (r) { return test(P.routeCodes(r.id)); }).map(function (r) { return r.name; }); return l.length ? esc(l.join(', ')) : '<span class="muted">none running now</span>'; };
    var cell = '<td style="text-align:left;white-space:normal">', drift = function (k) { return s.meters[k].toFixed(0) + ', drifting toward ' + P.rest(s, k); };
    var out = '<h2 id="washington">Washington</h2><div class="card"><h3>' + (p.congress % 10 === 1 && p.congress % 100 !== 11 ? p.congress + 'st' : p.congress % 10 === 2 && p.congress % 100 !== 12 ? p.congress + 'nd' : p.congress % 10 === 3 && p.congress % 100 !== 13 ? p.congress + 'rd' : p.congress + 'th') + ' Congress</h3>';
    out += '<table><tr><th style="text-align:left">Who is in charge</th><th style="text-align:left">Party</th><th style="text-align:left">Relations</th></tr>' +
      '<tr>' + cell + 'White House</td>' + cell + party('president') + '</td>' + cell + 'USDOT and FRA ' + drift('usdot') + '</td></tr>' +
      '<tr>' + cell + 'House</td>' + cell + party('house') + '</td><td rowspan="2" style="text-align:left;white-space:normal">Appropriators ' + drift('approps') + '<br>Authorizers ' + drift('authorizers') + '</td></tr>' +
      '<tr>' + cell + 'Senate</td>' + cell + party('senate') + '</td></tr></table>';
    out += '<p class="small">Relations drift a tenth of the way toward these levels each quarter, on top of anything you do. The next ' + (P.isPresidential(next) ? 'presidential election' : 'midterm') + ' takes effect in ' + E.turnInfo(next).label + '.</p>';
    var hs = p.houseSeats.filter(function (id) { return P.district(id).codes.length; }), away = p.houseSeats.length - hs.length;
    out += '<h3>Rail subcommittees</h3><p class="small">A project that touches a member\'s district or state costs ' + X.discount.one + ' less political capital, or ' + X.discount.both + ' less if it touches both a House and a Senate member and usually costs ' + X.discount.bothFrom + ' or more (never below ' + X.discount.min + '). This covers new routes, track capacity talks and projects, megaprojects, corridor upgrades, and restoring or expanding long-distance trains. An on-time congressional ride earns ' + X.ridePerChamber + ' more with authorizers for each chamber it matches. Seats change with each new Congress.</p>';
    out += '<table class="text"><tr><th style="text-align:left;width:26%">Member from</th><th style="text-align:left">Your routes there</th></tr>';
    out += '<tr class="heads"><th colspan="2" style="text-align:left">House districts</th></tr>' + hs.map(function (id) { var c = P.district(id).codes; return '<tr>' + cell + esc(P.districtName(id)) + '</td><td class="small" style="text-align:left;white-space:normal">' + names(function (r) { return c.some(function (x) { return r.indexOf(x) >= 0; }); }) + '</td></tr>'; }).join('');
    if (away) out += '<tr>' + cell + away + ' other district' + (away > 1 ? 's' : '') + '</td><td class="small muted" style="text-align:left">no station on the rail map</td></tr>';
    out += '<tr class="heads"><th colspan="2" style="text-align:left">Senate</th></tr>' + p.senateSeats.map(function (st) { return '<tr>' + cell + esc(P.stateName(st)) + '</td><td class="small" style="text-align:left;white-space:normal">' + names(function (r) { return r.some(function (x) { return P.stateOf(x) === st; }); }) + '</td></tr>'; }).join('');
    return out + '</table><p class="cite">Party control in January 2027 is real. Later elections and all committee seats are random, districts are named for places rather than real district numbers, and the effects are game estimates.</p></div>';
  }
  // an initiative's political capital, noting a rail subcommittee discount: { pc, text, title }
  function pcOf(s, it) {
    var pc = E.initPc(s, it), base = E.initPcBase(s, it);
    return { pc: pc, text: pc + ' PC' + (pc < base ? ', was ' + base : ''), title: pc < base ? ' title="Costs less: it touches rail subcommittee members. ' + esc(RW.politics.memberText(RW.politics.members(s, RW.politics.initCodes(it)))) + '"' : '' };
  }

  function pcNum(x) { return String(Math.round(x * 100) / 100); }
  // where political capital comes from, and the spending lever that buys more
  function pcCard(s) {
    var P = RW.data.params, G = P.govAffairs, TR = P.pcTrackRecord, inc = E.pcIncome(s, lv), x = E.govSpend(lv);
    var parts = ['the base ' + inc.base];
    parts.push(inc.exec ? '+' + inc.exec + ' from your Executive Vice President for Government Affairs' : 'nothing yet from a government affairs executive (hire one under Leadership below for +' + E.execDef('gov').pcQ + ')');
    parts.push('+' + inc.track.toFixed(1) + ' for your track record (of up to ' + TR.max + ')');
    parts.push('+' + inc.spend.toFixed(1) + ' from public and government affairs spending');
    parts.push('+' + pcNum(inc.projects) + ' from finished projects (of up to ' + P.projectPc.max + ')');
    var K = P.projectPc, CG = P.pcCapGrowth, cap = E.pcCap(s), fin = E.finishedProjects(s), next = E.pcCapNext(s);
    var out = '<div class="card"><h3>Political capital</h3><p class="small">You earn about <strong>' + inc.total.toFixed(1) + '</strong> a quarter: ' + parts.join(', ') + '. Unspent capital carries over, up to ' + cap + '. When someone turns down a request, you get back ' + (P.refusalRefund === 0.5 ? 'half' : Math.round(100 * P.refusalRefund) + '%') + ' of what it cost.</p>';
    out += '<ul class="small"><li><strong>Track record.</strong> A leader with a record of success carries more weight with Congress, USDOT and the states. Each quarter that board confidence is ' + TR.goodBc + ' or higher adds ' + TR.stepQ + ' a quarter to what you earn, up to +' + TR.max + ' after about ' + Math.round(TR.max / TR.stepQ) + ' quarters. Below ' + TR.badBc + ', it slips back by the same amount.</li>';
    out += '<li><strong>Finished projects.</strong> Each one adds political capital every quarter for good: ' + K.mega + ' for a megaproject, ' + K.ld + ' for a long-distance route project, and ' + K.corridor + ' for a corridor route or a capacity project, up to ' + K.max + ' in all. Smaller corridor upgrades, such as sidings and 110 mph track, don\'t count. The same total raises the level that appropriator relations drift toward, now by ' + pcNum(E.projectRel(s)) + ' point' + (E.projectRel(s) === 1 ? '' : 's') + '.' + (fin.length ? '' : ' None finished yet.') + '</li>';
    out += '<li><strong>The most you can hold.</strong> At the end of each fiscal year, board confidence of ' + CG.goodBc + ' or higher raises the limit by ' + CG.step + ', up to ' + CG.max + '. Below ' + CG.badBc + ', it falls by ' + CG.step + ', but never under ' + P.politicalCapitalMax + ', and you keep what you have already saved. The next change is at the end of ' + (s.info.fq === 4 ? 'this quarter' : E.turnInfo(s.turn + 4 - s.info.fq).label) + ': with confidence at ' + s.bc.toFixed(0) + ', the limit would ' + (next === cap ? 'stay at ' + cap : (next > cap ? 'rise' : 'fall') + ' to ' + next) + '.</li>';
    out += '<li><strong>Public and government affairs.</strong> Pay for lobbying, coalition work with mayors, states and business groups, and public campaigns. The money is an operating cost of the National Network, and returns shrink as you spend more. You get the political capital at the end of the quarter. Pick a focus: Congress (appropriators and authorizers), the administration (USDOT), states and localities (states and NEC partners) or the public and the press (riders, and the OIG and press).</li></ul>';
    var fk = G.focus[lv.govFocus] ? lv.govFocus : 'congress', gm = G.meterMax * (1 - Math.exp(-x / G.meterScale));
    out += '<p class="small">Spend <input type="number" step="0.5" min="0" max="' + G.maxQ + '" data-govspend="1" value="' + x + '"> $M a quarter (up to ' + G.maxQ + '), focused on <select data-govfocus="1">' + Object.keys(G.focus).map(function (f) { return '<option value="' + f + '"' + (f === fk ? ' selected' : '') + '>' + esc(G.focus[f].name) + '</option>'; }).join('') + '</select>. Besides political capital, the focus group\'s relations rise ' + gm.toFixed(2) + ' a quarter at this level (at most ' + G.meterMax + '). <span class="muted">' + [1, 3, 6, G.maxQ].map(function (v) { return M(v) + ' buys ' + E.govPc(v).toFixed(1); }).join('; ') + ' a quarter.</span></p>';
    if (fin.length) out += '<details><summary>Finished projects (' + fin.length + '), adding ' + pcNum(inc.projects) + ' a quarter' + (E.projectPcRaw(s) > K.max ? ', the most they can' : '') + '</summary><ul class="small">' + fin.map(function (x) { return '<li>' + esc(x.name) + ': +' + x.pc + '</li>'; }).join('') + '</ul></details>';
    return out + '<p class="cite">The track-record growth, the cost of buying political capital, and what projects and successful years add are game estimates.</p></div>';
  }
  VIEWS.initiatives = function () {
    var s = state, out = '';
    var slots = E.initSlots(state) - lv.initiatives.length;
    var pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); });
    out += '<h2>Initiatives this quarter</h2><p class="muted">' + slots + ' slots and ' + Math.floor(pcLeft) + ' political capital left. Initiatives take effect when the quarter ends.</p>';
    out += pcCard(s);
    if (lv.initiatives.length) {
      out += '<div class="card"><table>' + lv.initiatives.map(function (it, i) { return '<tr><td>' + esc(initLabel(it)) + '</td><td><button data-unqueue="' + i + '">Remove</button></td></tr>'; }).join('') + '</table></div>';
    }
    // running work
    var running = [];
    s.negotiations.forEach(function (n) { running.push('Capacity talks for the ' + E.capName(s, n.route) + ' (+' + E.fmtRt(n.add) + ' round trips, about ' + pct(n.chance) + ' chance), answer after ' + E.turnInfo(n.resolveTurn).label); });
    // one line per program, the latest run, and only while it still has some effect
    (s.ldStatePending || []).forEach(function (a) { var lr = s.routes.filter(function (q) { return q.id === a.route; })[0]; running.push('Daily ' + (lr ? lr.name : a.route) + ': waiting for the states, answer ' + E.turnInfo(a.resolveTurn).label); });
    Object.keys(s.slRefresh || {}).forEach(function (f) { if (!s.slRefresh[f].done) running.push(D.sleeperRefresh.families[f].name + ' refresh, done ' + E.turnInfo(s.slRefresh[f].end).label); });
    var seenPg = {};
    s.programs.slice().reverse().forEach(function (pg) {
      if (seenPg[pg.id]) return; seenPg[pg.id] = true;
      var d = E.programDef(pg.id), v = E.programValue(pg, s.turn), waiting = s.turn - pg.start < d.lagQ;
      if (!waiting && v < 0.05) return;
      running.push(d.name + ': ' + (waiting ? 'starts ' + E.turnInfo(pg.start + d.lagQ).label : 'at ' + pct(v) + ' strength') + ((lv.programKeep || {})[pg.id] && d.halfLifeQ ? ', renews itself' : ''));
    });
    E.ensureProjects(s);
    D.newRoutes.forEach(function (pj) { var st = s.projects[pj.id]; if (st.pending.host) running.push(pj.name + ': host talks, answer ' + E.turnInfo(st.pending.host.resolveTurn).label); if (st.pending.fund) running.push(pj.name + ': funding bid, decision ' + E.turnInfo(st.pending.fund.resolveTurn).label); if (st.planUntil !== null) running.push(pj.name + ': service plan, done ' + E.turnInfo(st.planUntil).label); });
    Object.keys(s.hsr || {}).forEach(function (id) { var d = E.hsrSeg(id), x = s.hsr[id]; running.push(d.name + (s.turn < x.buildEnd ? ': under construction, faster schedules from ' + E.turnInfo(x.buildEnd).label : ': done')); });
    (s.hsrPending || []).forEach(function (a) { running.push(E.hsrSeg(a.id).name + ': waiting for the track owner\'s answer'); });
    Object.keys(s.excursions || {}).forEach(function (id) { var d = E.excursionDef(id); running.push(d.name + ': runs ' + d.season + ' each year'); });
    if (s.nightSleeper) running.push('Overnight Boston to Washington sleepers: ' + (s.turn >= s.nightSleeper.from ? 'running' : 'from ' + E.turnInfo(s.nightSleeper.from).label));
    Object.keys(s.naming || {}).forEach(function (id) { var d = D.specials.naming.stations.filter(function (q) { return q.id === id; })[0]; if (d) running.push(d.name + ': naming rights sold'); });
    if (s.bus) s.bus.order.forEach(function (id) { var b = s.bus.routes[id]; if (b.status === 'procure') running.push(b.name + ' bus: hiring a carrier, starts next quarter'); });
    if (running.length) out += '<h3>Under way</h3><ul class="notes">' + running.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    var groups = {}, doneI = [];
    Object.keys(RW.initiatives).forEach(function (k) { if (RW.initiatives[k].hidden) return; var g = RW.initiatives[k].group || 'Other'; (groups[g] = groups[g] || []).push(k); });
    ['Financing', 'Network', 'Leadership', 'Hosts and partners', 'Partnerships', 'Advertising', 'Sales', 'Technology', 'Stations'].forEach(function (g) {
      if (!groups[g]) return;
      var cards = initCards(groups[g], slots, pcLeft, doneI);
      if (cards) out += '<h3>' + g + '</h3><div class="grid">' + cards + '</div>';
    });
    out += doneSection(doneI, 'doneI');
    out += '<p class="small">Equipment orders, stopgap cars, life extensions and dome cars are on the Equipment management tab. <button class="ghost small" data-goto="equipment">Open it</button></p>';
    out += '<p class="small">New-route projects (service plans, host deals and funding bids) are queued from the New routes tab. <button class="ghost small" data-goto="newroutes">Open it</button></p>';
    out += '<p class="small">Talks with states about connecting buses (budgets, cuts, carriers, bus-only tickets and new bus routes) are queued from the Connecting buses tab. <button class="ghost small" data-goto="buses">Open it</button></p>';
    out += '<p class="small">Track capacity deals, corridor capacity projects and corridor upgrades (sidings, additional main track, 110 mph and electrification) are queued from the Infrastructure and capital tab. <button class="ghost small" data-goto="capital">Open it</button></p>';
    out += '<p class="muted small">Marketing costs and effects are game estimates; each card says how its effect builds and fades. Running a program again while it is still working tops it back up to full strength; runs never add up to more than one full-strength program.</p>';
    return out;
  };


  // ---------- corridor timetables (the NEC, the Empire Corridor and others) ----------
  var corrSel = 'nec';
  function corrBar(C, u, cap) {
    var kinds = C.products.map(function (p) { return [p, (C.prodNames || {})[p] || routeById(p).name, (C.prodCls || {})[p] || p]; }).concat([['state', 'State branch', 'state'], ['ld', 'Long-distance', 'ld']]), w = Math.max(cap, u.total);
    return '<div class="necbar" title="' + kinds.map(function (k) { return k[1] + ' ' + E.fmtRt(u[k[0]]); }).join(', ') + '">' + kinds.map(function (k) { return u[k[0]] > 0 ? '<i class="nk-' + k[2] + '" style="width:' + (100 * u[k[0]] / w).toFixed(1) + '%"></i>' : ''; }).join('') + (cap < w ? '' : '<b style="left:' + (100 * cap / w).toFixed(1) + '%"></b>') + '</div>';
  }
  VIEWS.nec = function () {
    var s = state, out = assistPanel();
    var C = E.corrOf(corrSel) || D.nec, isN = C.key === 'nec', K = C.key;
    E.necLevers(s, lv);
    var X = E.cLv(lv, C), fc = E.forecast(s, lv), u = E.necUse(s, lv, C);
    // the forecast at last quarter's timetable for this corridor, to show what each change does
    var lvB = E.clone(lv), ends = E.cEnds(s, C) || X;
    if (isN) lvB.nec = E.clone(ends); else lvB.corr[K] = E.clone(ends);
    E.necLevers(s, lvB);
    var fcB = E.forecast(s, lvB), changed = JSON.stringify(E.cLv(lvB, C)) !== JSON.stringify(X);
    function dR(id) { var a = fc[id], b = fcB[id]; if (!a || !b) return ''; var d = a.riders - b.riders; return Math.abs(d) < 500 ? '' : ' <span class="small ' + (d > 0 ? 'good' : 'bad') + '">' + (d > 0 ? '+' : '−') + riders(Math.abs(d)) + '</span>'; }
    var ids = C.products.concat(C.branches.map(function (b) { return b.route; }));
    var dTot = E.sum(ids, function (id) { return fc[id] && fcB[id] ? fc[id].riders - fcB[id].riders : 0; });
    out += '<h2>Corridor timetables</h2><p class="corrpick">' + E.CORR().map(function (c) { return '<button class="' + (c.key === K ? 'primary' : 'ghost') + ' small" data-corr="' + c.key + '">' + esc(c.name) + '</button>'; }).join(' ') + '</p>';
    out += '<h3>' + esc(C.name) + '</h3><p class="muted">' + C.intro + '</p>';
    var tt = C.ttName;
    out += '<div class="necreset card small">' + (changed ? 'You have changed the ' + tt + ' this quarter: riders on the trains it covers ' + (dTot >= 0 ? 'up ' : 'down ') + riders(Math.abs(dTot)) + ' next quarter against last quarter\'s timetable (green and red figures below). <button class="ghost small" data-necreset="' + K + '">Reset to last quarter\'s ' + tt + '</button>' : 'This is last quarter\'s ' + tt + '. Change anything below and the forecast shows the gain or loss in riders against it, with a button to put it back.') + '</div>';
    var kindHead = C.products.map(function (p) { return (C.prodNames || {})[p] || routeById(p).name; }).concat(['state', 'long-distance']).join(' · ');
    out += '<div class="card"><table><tr><th style="text-align:left">Segment</th><th>In use</th><th class="tipname" title="Ceiling: the number of slots available without negotiations. A capacity deal with the track owner raises it, up to the limit.">Ceiling</th><th class="tipname" title="Limit: the number of slots available without infrastructure investment. Only a capacity project or an upgrade raises it.">Limit</th><th style="text-align:left;width:40%">' + esc(kindHead) + '</th><th></th></tr>';
    C.segments.forEach(function (g) {
      var x = u[g.id], cap = s.slotCap[g.id], neg = s.negotiations.filter(function (n) { return n.route === g.id; })[0];
      if (cap === undefined) { out += '<tr><td style="text-align:left">' + esc(g.name) + '</td><td colspan="5" class="small muted" style="text-align:left">' + esc(g.notYet || 'Not open yet.') + '</td></tr>'; return; }
      var lim = E.necLimit(s, g.id);
      out += '<tr><td style="text-align:left">' + esc(g.name) + ' <span class="small muted">' + esc(g.ownerName || (g.owner === 'COMM' ? 'Metro-North and Connecticut' : 'Amtrak')) + '</span></td><td class="' + (x.total > cap + 1e-6 ? 'bad' : x.total > cap - 1 ? 'warn' : '') + '">' + E.fmtRt(x.total) + '</td><td>' + E.fmtRt(cap) + (neg ? ' <span class="small muted">talks, answer ' + E.turnInfo(neg.resolveTurn).label + '</span>' : '') + '</td><td>' + (isFinite(lim) ? E.fmtRt(lim) : '') + '</td><td style="text-align:left">' + corrBar(C, x, cap) + '</td><td><button class="ghost small" data-capseg="' + g.id + '">More capacity</button></td></tr>';
    });
    out += '</table><p class="small">' + C.products.map(function (p) { return '<span class="nkey nk-' + ((C.prodCls || {})[p] || p) + '"></span> ' + esc((C.prodNames || {})[p] || routeById(p).name); }).join(' ') + ' <span class="nkey nk-state"></span> state branch <span class="nkey nk-ld"></span> long-distance. ' + C.segNote + '</p></div>';
    // patterns
    if (C.products.length) {
      var pn = C.products.map(function (p) { return (C.prodNames || {})[p] || routeById(p).name; }).join(' and ');
      out += '<h3>' + esc(/Service$/.test(pn) ? pn + ' patterns' : pn + ' service patterns') + '</h3><div class="grid">';
      C.products.forEach(function (p) {
        var tot = 0, r = routeById(p), f = fc[p];
        out += '<div class="card"><h3>' + esc((C.prodLong || {})[p] || r.name) + '</h3><table><tr><th style="text-align:left">Pattern</th><th>Miles</th><th>Round trips</th></tr>';
        C.patterns[p].forEach(function (pt) { var v = X[p][pt.id] || 0; tot += v; out += '<tr><td style="text-align:left">' + esc(pt.name) + '</td><td>' + E.patMiles(pt, C) + '</td><td><input type="number" min="0" max="40" step="1" data-necpat="' + K + ':' + p + ':' + pt.id + '" value="' + v + '"></td></tr>'; });
        out += '<tr><td style="text-align:left"><strong>Total</strong></td><td>' + Math.round(E.necAvg(X, p, C)) + ' avg</td><td><strong>' + tot + '</strong></td></tr></table>';
        if (f) out += '<p class="small">Forecast: ' + riders(f.riders) + ' riders next quarter' + dR(p) + '.</p>';
        out += '</div>';
      });
      out += '</div>';
      out += '<h3>Fares, cars and service</h3>' + (isN ? timetableTable(s, ['NEC'], fc) : timetableTable(s, ['SS', 'LD'], fc, C.products));
    }
    // branch trains
    out += '<h3>State and long-distance trains on the corridor</h3><div class="card"><table><tr><th style="text-align:left">Route</th><th style="text-align:left">' + (C.products.length || K === 'nec' ? 'Trains at each end' : 'Trains by each path') + ' (* today\'s)</th><th style="text-align:left">Uses</th><th>Forecast riders</th></tr>';
    C.branches.forEach(function (b) {
      var r = routeById(b.route); if (!r || !(r.active || E.returning(s, r))) return;
      var x = lv.routes[b.route], rt = +x.rt, ctl;
      if (r.suspended || !(rt > 0)) ctl = '<span class="muted small">not running</span>';
      else {
        var nT = E.branchTrains(b, rt), al = X.alloc[b.route] || {};
        var openN = Object.keys(b.opts).filter(function (k) { return E.optOpen(s, b, k); }).length;
        ctl = Object.keys(b.opts).map(function (k) { var shut = !E.optOpen(s, b, k) && !(al[k] > 0); return '<label class="necend"' + (shut ? ' title="' + esc(C.segments.filter(function (g) { return g.id === b.opts[k].needs; }).map(function (g) { return g.notYet || 'Not open yet.'; })[0] || 'Not open yet.') + '"' : '') + '>' + esc(b.opts[k].name) + (k === b.def ? '<span class="muted">*</span>' : '') + (shut ? ' <span class="small muted">(not open)</span>' : '') + ' <input type="number" min="0" max="' + nT + '" step="1" data-necalloc="' + K + ':' + b.route + ':' + k + '" value="' + (al[k] || 0) + '"' + (shut || openN < 2 ? ' disabled' : '') + '></label>'; }).join(' ') +
          ' <span class="small muted">' + nT + ' train' + (nT === 1 ? '' : 's') + (b.trains ? ' (the Carolinian)' : '') + (b.endWord ? ', ' + b.endWord : '') + '</span>';
      }
      var segs = []; E.branchAlloc(s, lv, b).forEach(function (a) { var o = b.opts[a.opt]; if (E.oOn(o)) segs.push(E.fmtRt(a.n) + ' × ' + (o.path ? o.path.map(function (n) { return C.nodeNames[n]; }).join('–') : C.nodeNames[o.span[0]] + '–' + C.nodeNames[o.span[1]])); });
      var rn = E.restTrains(s, lv, b); if (rn > 0) segs.push(E.fmtRt(rn) + ' other × ' + b.rest.path.map(function (n) { return C.nodeNames[n]; }).join('–'));
      var f = fc[b.route];
      out += '<tr><td style="text-align:left">' + (D.routeInfo[r.id] ? '<span class="tipname" data-tipr="' + r.id + '">' + esc(b.label || r.name) + '</span>' : esc(b.label || r.name)) + ' <span class="small muted">' + (b.kind === 'state' ? 'state' : 'long-distance') + '</span></td><td style="text-align:left">' + ctl + '</td><td class="small" style="text-align:left;white-space:normal;min-width:16em">' + (segs.length ? esc(segs.join(', ')) : 'no ' + esc(C.label) + ' slots') + '</td><td>' + (f ? riders(f.riders) + dR(b.route) : '') + '</td></tr>';
    });
    out += '</table><p class="small muted">' + C.branchNote + '</p><p class="cite">Segment ceilings, limits, patterns and city-pair shares are game estimates built from Amtrak timetables and station ridership.</p></div>';
    return out;
  };

  // ---------- equipment management ----------
  VIEWS.equipment = function () {
    var s = state, out = '';
    var slots = E.initSlots(state) - lv.initiatives.length;
    var pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); });
    out += '<h2>Equipment management</h2><p class="muted">' + slots + ' initiative slots and ' + Math.floor(pcLeft) + ' political capital left this quarter, shared with the Initiatives and New routes tabs. Orders and projects start when the quarter ends.</p>';
    var mine = lv.initiatives.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { return (RW.initiatives[x.it.type] || {}).group === 'Equipment'; });
    if (mine.length) out += '<h3>Queued this quarter</h3><div class="card"><table>' + mine.map(function (x) { return '<tr><td>' + esc(initLabel(x.it)) + '</td><td><button data-unqueue="' + x.i + '">Remove</button></td></tr>'; }).join('') + '</table></div>';
    // what is on order now, and what has been done
    var rows = [];
    s.orders.forEach(function (o) {
      if (!o.parts) return;
      var got = 0, want = 0;
      o.parts.forEach(function (x) { var pt = s.pools[x.pool].parts.filter(function (p) { return p.id === x.id; })[0]; if (pt) { got += pt.units; want += pt.target; } });
      if (got >= want) return;
      rows.push('<tr><td>' + esc(E.orderHeldLabel(s, o)) + (o.lease ? ' (leased)' : '') + '</td><td>' + got + ' of ' + want + '</td><td>' + (s.turn < o.first ? 'from ' + E.turnInfo(o.first).label : 'arriving') + '</td></tr>');
    });
    var LN = D.orderRules.lines;
    var extras = Object.keys(s.lineExpand || {}).filter(function (id) { return LN[id]; }).map(function (id) { var x = s.lineExpand[id]; return LN[id].name + ' expanded' + (s.turn < x.from ? ', faster from ' + E.turnInfo(x.from).label : ', running faster'); })
      .concat(s.acelaConv && s.acelaConv.done < s.acelaConv.target ? ['NextGen Acela sets lengthened to 12 cars: ' + s.acelaConv.done + ' of ' + s.acelaConv.target + (s.turn < s.acelaConv.start ? ', starting ' + E.turnInfo(s.acelaConv.start).label : ', two a quarter')] : [])
      .concat(s.phaseOut && s.turn < s.phaseOut.until ? ['Superliner phase-out announced; availability does not count as a crisis until ' + E.turnInfo(s.phaseOut.until).label] : [])
      .concat(Object.keys(s.domes || {}).map(function (id) { var r = routeById(id); return 'Historic dome cars on the ' + (r ? r.name : id) + (s.turn < s.domes[id].from ? ', from ' + E.turnInfo(s.domes[id].from).label : ''); }));
    if (rows.length || extras.length) {
      out += '<h3>On order and in hand</h3><div class="card">';
      if (rows.length) out += '<table><tr><th>Order</th><th>Delivered</th><th>Deliveries</th></tr>' + rows.join('') + '</table>';
      if (extras.length) out += '<ul class="notes">' + extras.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      out += '</div>';
    }
    var doneE = [];
    [['New equipment', ['order', 'orderExtend', 'stateCarsCo', 'stateCarsFull', 'acelaLengthen', 'lineExpand']], ['Keeping the fleet running', ['stopgap', 'lifeExt', 'phaseOut', 'cabP42', 'cabHhp', 'scrapSale']], ['Special projects', ['dome', 'sleeperRefresh']]].forEach(function (g) {
      var cards = initCards(g[1].filter(function (k) { return RW.initiatives[k]; }), slots, pcLeft, doneE);
      if (cards) out += '<h3>' + g[0] + '</h3><div class="grid">' + cards + '</div>';
    });
    out += doneSection(doneE, 'doneE');
    out += '<p class="small">How many old cars and locomotives to keep in service when new ones arrive is set on the Fleet tab. <button class="ghost small" data-goto="fleet">Open it</button></p>';
    return out;
  };

  // ---------- new routes ----------
  var nrSel = {};
  function nrQueued(type, id) { return lv.initiatives.some(function (i) { return i.type === type && i.project === id; }); }
  function nrRemove(type, id) { var i = -1; lv.initiatives.forEach(function (x, k) { if (x.type === type && x.project === id) i = k; }); return i < 0 ? '' : ' <button class="ghost small" data-unqueue="' + i + '">Remove</button>'; }
  function nrFacts(s, pj) {
    if (pj.kind === 'new') { var r = pj.route; return r.miles + ' miles, ' + E.fmtRt(r.rt) + ' round trip' + (r.rt === 1 ? '' : 's') + ' a day, about ' + Math.round(r.riders25 / 1000) + 'k riders a year when mature' + (r.line === 'LD' ? ' (long-distance)' : ''); }
    var t = routeById(pj.target) || { name: pj.target };  // an older save may not have the target route
    if (pj.kind === 'extend') return 'Extends the ' + t.name + ' by ' + pj.addMiles + ' miles' + (pj.addRt ? ' and adds ' + pj.addRt + ' round trips a day' : '') + '; about ' + (pj.addRiders ? Math.round(pj.addRiders / 1000) + 'k more riders a year' : pct(pj.riderGain) + ' more riders') + ' when mature' + (pj.addCars ? ', on longer trains' : '');
    if (pj.kind === 'improve') return 'Adds a second track on ' + pj.addMiles + ' miles: room for ' + pj.addSlots + ' more ' + t.name + ' round trips a day, on-time performance up about ' + pj.addOtp + ' points, about ' + pct(pj.riderGain) + ' more riders when mature';
    return 'The ' + t.name + ' goes from three days a week to daily';
  }
  // riders a year a project adds when mature, for sorting and the cost per rider (null when the game has no single figure)
  function nrRiders(pj) {
    if (pj.kind === 'new') return pj.route.riders25;
    if (pj.addRiders) return pj.addRiders;
    var t = routeById(pj.target);
    return pj.riderGain && t && t.B0 ? pj.riderGain * t.B0 : null;
  }
  function nrCostPer(pj) { var r = nrRiders(pj); return r > 0 && pj.capital > 0 ? pj.capital * 1e6 / r : null; }
  function nrCost(pj) {
    var c = nrCostPer(pj);
    return pj.capital > 0 ? 'Construction ' + M(pj.capital) + (c ? ', about $' + (c >= 1000 ? Math.round(c / 100) * 100 : Math.round(c / 10) * 10).toLocaleString() + ' for each yearly rider' : '') : 'Construction already paid for';
  }
  function nrSources(pj) {
    return pj.src.filter(function (k) { return D.sources[k] && D.sources[k].url; }).map(function (k) { return '<a href="' + esc(D.sources[k].url) + '" target="_blank" rel="noopener">' + esc(D.sources[k].title) + '</a>'; }).join('; ');
  }
  function nrGate(done, label, extra) { return '<span class="nrgate ' + (done ? 'ok' : '') + '">' + (done ? '✓ ' : '○ ') + label + (extra ? ' <em>' + esc(extra) + '</em>' : '') + '</span>'; }
  // what a project would do to the trains already running: riders who change trains, and riders it would take
  function nrNetwork(s, pj) {
    var o = RW.network.outlook(s, pj); if (!o || (!o.gain.length && !o.lose.length)) return '';
    function k(n) { return (n >= 9500 ? Math.round(n / 1000) : (n / 1000).toFixed(1)) + 'k'; }
    function list(a) { return a.slice(0, 3).map(function (x) { return esc(x.name) + ' ' + k(x.n); }).join(', ') + (a.length > 3 ? ' and ' + (a.length - 3) + ' more' : ''); }
    return '<p class="small nrnet">' + (o.gain.length ? 'Connections would bring other trains about <span class="good">' + k(o.up) + ' riders</span> a year (' + list(o.gain) + '). ' : '') +
      (o.lose.length ? 'It would take about <span class="bad">' + k(o.down) + ' riders</span> a year from trains that serve the same places (' + list(o.lose) + ').' : '') + '</p>';
  }
  function nrCard(s, pj, slots, pcLeft) {
    var st = s.projects[pj.id], X = D.newRouteRules, h = E.projectHost(s, pj), out = '<div class="card nrcard"><h3>' + esc(pj.name) + '</h3>';
    out += '<p class="small muted">' + esc(pj.connects) + '. Sponsor: ' + esc(pj.sponsor) + '. ' + esc(nrFacts(s, pj)) + '. ' + esc(nrCost(pj)) + '.</p>';
    var building = st.buildEnd !== null && !st.open;
    if (!st.open && !st.na) out += nrNetwork(s, pj);
    out += '<div class="nrgates">' + nrGate(st.gates.plan, 'Service plan', st.planUntil !== null ? 'Amtrak-paid, done ' + E.turnInfo(st.planUntil).label : '') +
      nrGate(st.gates.host, 'Host deal (' + h.name + ')', st.pending.host ? 'answer ' + E.turnInfo(st.pending.host.resolveTurn).label : '') +
      nrGate(st.gates.fund, 'Funding', st.pending.fund ? 'decision ' + E.turnInfo(st.pending.fund.resolveTurn).label : '') +
      nrGate(st.open, st.open ? 'Open since ' + E.turnInfo(st.openedTurn).label : building ? 'Building: opens ' + E.turnInfo(st.buildEnd).label : 'Construction (' + pj.build + ' quarters)') + '</div>';
    out += '<p class="small">' + esc(pj.status) + (st.share ? ' Amtrak is paying ' + pct(st.share) + ' of construction.' : '') + '</p>';
    if (!st.open && !building && !st.na) {
      var acts = '', nrPc = function (t) { return pcOf(s, { type: t, project: pj.id }); }, dis = function (x) { return x.title + (slots < 1 || pcLeft < x.pc ? ' disabled' : ''); };
      var bp = E.projectBlocked(s, pj, 'plan');
      if (!st.gates.plan) acts += '<div class="nract">' + (bp ? '<span class="small muted">' + esc(bp) + '</span>' : nrQueued('nrPlan', pj.id) ? '<span class="small">Plan queued for this quarter.</span>' + nrRemove('nrPlan', pj.id) :
        '<button data-nrq="nrPlan" data-nrp="' + pj.id + '"' + dis(nrPc('nrPlan')) + '>Pay for the service plan (' + M(E.planCost(pj)) + ', ' + nrPc('nrPlan').text + ')</button>') + '</div>';
      var bh = E.projectBlocked(s, pj, 'host');
      if (!st.gates.host && !(bh && st.gates.plan === false)) {
        if (bh) acts += '<div class="nract small muted">Host deal: ' + esc(bh) + '</div>';
        else if (nrQueued('nrHost', pj.id)) acts += '<div class="nract small">Host talks queued for this quarter.' + nrRemove('nrHost', pj.id) + '</div>';
        else {
          var off = nrSel['o' + pj.id] ? 1 : 0;
          acts += '<div class="nract"><select data-nrsel="o' + pj.id + '"><option value="0"' + (off ? '' : ' selected') + '>No money offered</option><option value="1"' + (off ? ' selected' : '') + '>Offer ' + M(E.hostOfferCost(s, pj)) + ' for track work (paid if signed)</option></select> ' +
            '<button data-nrq="nrHost" data-nrp="' + pj.id + '"' + dis(nrPc('nrHost')) + '>Negotiate with ' + esc(h.name) + ' (' + pct(E.hostChance(s, pj, off)) + ' chance, answer in ' + h.lag + ' quarter' + (h.lag > 1 ? 's' : '') + ', ' + nrPc('nrHost').text + ')</button></div>';
        }
      }
      var bf = E.projectBlocked(s, pj, 'fund');
      if (!st.gates.fund && st.gates.plan) {
        if (bf) acts += '<div class="nract small muted">Funding: ' + esc(bf) + '</div>';
        else if (nrQueued('nrFund', pj.id)) acts += '<div class="nract small">Funding bid queued for this quarter.' + nrRemove('nrFund', pj.id) + '</div>';
        else {
          var sh = +(nrSel['f' + pj.id] || 0);
          acts += '<div class="nract"><select data-nrsel="f' + pj.id + '">' + X.fund.shares.map(function (v) { return '<option value="' + v + '"' + (v === sh ? ' selected' : '') + '>' + (v ? 'Amtrak pays ' + pct(v) + ' (' + M(v * pj.capital) + ' over construction)' : 'No Amtrak share') + '</option>'; }).join('') + '</select> ' +
            '<button data-nrq="nrFund" data-nrp="' + pj.id + '"' + dis(nrPc('nrFund')) + '>Apply for ' + M(pj.capital) + ' (' + pct(E.fundChance(s, pj, sh)) + ' chance, decision in ' + X.fund.lagQ + ' quarters, ' + nrPc('nrFund').text + ')</button></div>';
        }
      }
      if (!st.gates.plan) acts += '<p class="small muted">Host talks and funding bids can start once the service plan is finished.</p>';
      out += acts;
    }
    if (st.na) out += '<p class="small warn">This save began before new routes were added. Start a new game to build it.</p>';
    if (pj.note) out += '<p class="small muted">' + esc(pj.note) + '</p>';
    var src = nrSources(pj); if (src) out += '<p class="cite">Sources: ' + src + '</p>';
    return out + '</div>';
  }
  // routes waiting on an unlock round: the Connects US routes Corridor ID passed over (a second round), and the FRA
  // long-distance study network (Congress funding it)
  var NR_ROUNDS = {
    round2: { init: 'cidRound2', head: 'Passed over by Corridor ID',
      intro: 'FRA did not select these routes for Corridor ID in December 2023, so none has a sponsor plan under way. Some are from Amtrak\'s Connects US plan (2021); others come from state studies. They can move only if Congress and FRA open a second round. Once a round opens, each one goes through the same service plan, host deal and funding steps as the routes above.',
      odds: function (s, X) { return 'Odds rise with USDOT, appropriators and authorizers' + (s.corridor.paused ? ', and are lower while Corridor ID is paused' : '') + '. A success also restarts a paused program and pleases the states; a refusal costs ' + Math.abs(X.failMeters.authorizers) + ' with authorizers and ' + Math.abs(X.failMeters.usdot) + ' with USDOT, and you must wait ' + X.retryQ + ' quarters to try again.'; },
      src: ['connects-vision', 'cid-pipeline'] },
    ldNet: { init: 'ldNetwork', head: 'New long-distance network',
      intro: 'FRA\'s Daily Long-Distance Service Study (2025) chose these daily routes to restore or add, after public outreach, at about $53B for its 15 preferred routes (the North Coast Hiawatha is listed above, along with the daily Cardinal and Sunset Limited). Four more trains are here that FRA did not choose: Kansas City to Denver, the Broadway Limited, the Shenandoah and the Blue Water to Toronto. All of them can move only if Congress pays for the network. Once it does, the study serves as the service plan for its own routes, while the other four each need a plan. Every route still needs its host railroad and its construction money. All but the Blue Water, which Michigan pays for, use Amtrak\'s own long-distance cars, so order more on the Equipment tab before they open.',
      odds: function (s, X) { return 'Odds rise with appropriators, authorizers and USDOT. A success pleases authorizers and riders\' groups; a refusal costs ' + Math.abs(X.failMeters.authorizers) + ' with authorizers and ' + Math.abs(X.failMeters.approps) + ' with appropriators, and you must wait ' + X.retryQ + ' quarters to try again.'; },
      src: ['ld-study', 'ld-study-costs', 'ld-study-rank'] }
  };
  var NR_SORTS = [['', 'Suggested order'], ['cost', 'Lowest construction cost'], ['riders', 'Most riders'], ['per', 'Lowest cost for each yearly rider']];
  function nrSorted(list) {
    var by = nrSel.sort, f = { cost: function (pj) { return pj.capital || 0; }, riders: function (pj) { var r = nrRiders(pj); return r === null ? Infinity : -r; }, per: function (pj) { var c = nrCostPer(pj); return c === null ? (pj.capital > 0 ? Infinity : 0) : c; } }[by];
    return f ? list.map(function (pj, i) { return { pj: pj, i: i, v: f(pj) }; }).sort(function (a, b) { return a.v === b.v ? a.i - b.i : a.v < b.v ? -1 : 1; }).map(function (x) { return x.pj; }) : list;
  }
  // whether the player can take a step on this project now
  function nrReady(s, pj) { return ['plan', 'host', 'fund'].some(function (k) { return !E.projectBlocked(s, pj, k); }); }
  function nrRound(s, key, list, slots, pcLeft) {
    var K = NR_ROUNDS[key], X = D.newRouteRules[key], x = RW.initiatives[K.init], b = E.roundBlocked(s, key), q = nrQueued(K.init);
    var out = '<h3>' + K.head + '</h3><div class="card"><p>' + K.intro + '</p>';
    if (b) out += '<p class="small"><strong>' + esc(b) + '</strong></p>';
    else if (q) out += '<p class="small">Lobbying queued for this quarter.' + nrRemove(K.init) + '</p>';
    else out += '<p><button data-nrq="' + K.init + '"' + (slots < 1 || pcLeft < X.pc ? ' disabled' : '') + '>' + esc(x.name) + ' (' + pct(E.roundChance(s, key)) + ' chance, answer in ' + X.lagQ + ' quarters, ' + X.pc + ' PC)</button></p>' +
      '<p class="small muted">' + K.odds(s, X) + '</p>';
    var L = ' style="text-align:left"';
    out += '<table class="phonecards"><tr class="heads"><th' + L + '>Route</th><th' + L + '>Sponsor</th><th' + L + '>Service</th><th' + L + '>Cost</th></tr>' + nrSorted(list).map(function (pj) { return '<tr><td class="name wide"' + L + '>' + esc(pj.name) + '</td><td data-l="Sponsor"' + L + '>' + esc(pj.sponsor) + '</td><td class="small" data-l="Service"' + L + '>' + esc(nrFacts(s, pj)) + '</td><td class="small" data-l="Cost"' + L + '>' + esc(nrCost(pj)) + '</td></tr>'; }).join('') + '</table>';
    out += '<p class="cite">Sources: ' + K.src.map(function (k) { return '<a href="' + esc(D.sources[k].url) + '" target="_blank" rel="noopener">' + esc(D.sources[k].title) + '</a>'; }).join('; ') + '. Riders, costs and hosts are game estimates.</p>';
    return out + '</div>';
  }
  VIEWS.newroutes = function () {
    var s = state; E.ensureProjects(s);
    var slots = E.initSlots(state) - lv.initiatives.length;
    var pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); });
    var out = '<h2>New routes</h2><p class="muted">Most projects here come from Amtrak Connects US (2021), the FRA Corridor ID program that grew out of it, or FRA\'s 2025 long-distance study; the rest come from state studies and trains Amtrak used to run. Each card names its own source. Each one starts where it stood in January 2027. A route opens once it has a finished service plan, a deal with the railroad that owns the track and its construction money, and construction is done. Sponsors move on their own, slowly; the buttons below queue initiatives that speed things up. ' + slots + ' initiative slots and ' + Math.floor(pcLeft) + ' political capital left this quarter.</p>';
    var mine = lv.initiatives.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { return /^nr|^cidRound2$|^ldNetwork$/.test(x.it.type); });
    if (mine.length) out += '<h3>Queued this quarter</h3><div class="card"><table>' + mine.map(function (x) { return '<tr><td>' + esc(initLabel(x.it)) + '</td><td><button data-unqueue="' + x.i + '">Remove</button></td></tr>'; }).join('') + '</table></div>';
    out += '<p class="small">' + (s.corridor.paused ? '<strong>Corridor ID is paused.</strong> FRA stopped advancing corridors in 2026 while it re-evaluates them, and the IIJA expired on September 30, 2026. Sponsors\' plans move at half speed and federal grants are harder to win until it restarts.' : '<strong>Corridor ID is running again.</strong> Service plans move at full speed.') + (s.corridor.round2 && s.corridor.round2.open ? ' A second round, for Connects US routes passed over in 2023, opened in ' + E.turnInfo(s.corridor.round2.openedTurn).label + '.' : '') + (s.corridor.ldNet && s.corridor.ldNet.open ? ' Congress funded the FRA long-distance study network in ' + E.turnInfo(s.corridor.ldNet.openedTurn).label + '.' : '') + ' New state routes are paid for under Section 209 like today\'s; long-distance additions are Amtrak\'s to pay for.</p>';
    // work still to do comes first; routes already open sit in a collapsed list at the bottom
    var defs = D.newRoutes, groups = [
      ['In development', defs.filter(function (pj) { var st = s.projects[pj.id]; return !st.open && st.buildEnd === null && !st.dormant; })],
      ['Under construction', defs.filter(function (pj) { var st = s.projects[pj.id]; return !st.open && st.buildEnd !== null; }).sort(function (a, b) { return s.projects[a.id].buildEnd - s.projects[b.id].buildEnd; })]
    ];
    var flat = nrSel.group === 'all';
    out += '<p class="small nrsort">Sort by <select id="nr-sort" aria-label="Sort new routes by">' + NR_SORTS.map(function (x) { return '<option value="' + x[0] + '"' + ((nrSel.sort || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select> Show <select id="nr-group" aria-label="Group new routes"><option value=""' + (flat ? '' : ' selected') + '>by region</option><option value="all"' + (flat ? ' selected' : '') + '>all regions together</option></select></p>';
    groups.forEach(function (g) {
      if (!g[1].length) return;
      if (g[0] === 'In development') {
        g[1] = nrSorted(g[1]);
        if (!flat) {
          out += '<h3>' + g[0] + ' (' + g[1].length + ')</h3>';
          D.newRouteRegions.forEach(function (rg) {
            var list = g[1].filter(function (pj) { return pj.region === rg[0]; }), key = 'nr-' + rg[0]; if (!list.length) return;
            var rdy = list.filter(function (pj) { return nrReady(s, pj); }).length, q = lv.initiatives.filter(function (i) { return i.project && list.some(function (pj) { return pj.id === i.project; }); }).length;
            out += '<details class="segbox" data-keep="' + key + '"' + (keepOpen[key] ? ' open' : '') + '><summary><strong>' + esc(rg[1]) + '</strong><span class="small muted">' + list.length + ' project' + (list.length === 1 ? '' : 's') + ' &middot; ' + rdy + ' with a step you can take now' + (q ? ' &middot; ' + q + ' queued' : '') + '</span></summary><div class="grid">' + list.map(function (pj) { return nrCard(s, pj, slots, pcLeft); }).join('') + '</div></details>';
          });
          return;
        }
      }
      out += '<h3>' + g[0] + ' (' + g[1].length + ')</h3><div class="grid">' + g[1].map(function (pj) { return nrCard(s, pj, slots, pcLeft); }).join('') + '</div>';
    });
    ['round2', 'ldNet'].forEach(function (key) {
      var dormant = defs.filter(function (pj) { return pj[key] && s.projects[pj.id].dormant && !s.projects[pj.id].na; });
      if (dormant.length) out += nrRound(s, key, dormant, slots, pcLeft);
    });
    var openP = defs.filter(function (pj) { return s.projects[pj.id].open; });
    if (openP.length) out += '<details class="newgroup" data-keep="nrOpen"' + ((keepOpen.nrOpen !== undefined ? keepOpen.nrOpen : openP.length <= 3) ? ' open' : '') + '><summary>Open (' + openP.length + ')</summary><div class="grid">' + openP.map(function (pj) { return nrCard(s, pj, slots, pcLeft); }).join('') + '</div></details>';
    return out;
  };
  function routeById(id) { return state.routes.filter(function (r) { return r.id === id; })[0]; }
  // a label that cannot be built must never stop the queue from drawing, or the Remove buttons go with it
  function initLabel(it) { try { return initLabelRaw(it); } catch (e) { return (RW.initiatives[it.type] || { name: it.type }).name; } }
  function initLabelRaw(it) {
    var x = RW.initiatives[it.type];
    if (it.type === 'stb') return x.name + ' against ' + it.host;
    if (it.type === 'thru_start') { var tp = RW.through.def(it.pair); return 'Through cars: ' + tp.from + ' and ' + tp.to; }
    if (it.type === 'nrPlan') return 'Service plan: ' + E.projectDef(it.project).name;
    if (/^bus_/.test(it.type)) {
      var BU = RW.buses, b = it.route && state.bus ? state.bus.routes[it.route] : null, bn = b ? BU.lab(b) : '';
      if (it.type === 'bus_budget') return 'Ask ' + BU.stateName(it.state) + ' for a bigger bus budget';
      if (it.type === 'bus_cut') return (+it.to === 0 ? 'Ask ' + BU.stateName(b.funder) + ' to end the ' : 'Ask ' + BU.stateName(b.funder) + ' to cut to ' + it.to + ' round trips: the ') + bn + ' bus';
      if (it.type === 'bus_interline') return 'Interline the ' + bn + ' bus' + (it.guarantee ? ' (with a revenue promise)' : '');
      if (it.type === 'bus_transit') return 'Transit partnership on the ' + bn + ' bus';
      if (it.type === 'bus_busOnly') return 'Bus-only tickets on the ' + bn + ' bus';
      if (it.type === 'bus_handover') return 'Ask ' + BU.stateName(it.state) + ' to take over the ' + bn + ' bus';
      if (it.type === 'bus_newRoute') { var d = BU.defOf(it.cand); return 'New bus route: ' + d.name + ', ' + it.rt + ' round trip' + (+it.rt === 1 ? '' : 's') + ' a day'; }
      if (it.type === 'bus_restore') return 'Ask ' + BU.stateName(b.funder) + ' to bring back the ' + bn + ' bus';
      if (it.type === 'bus_retry') return 'Look again for a carrier: ' + bn;
    }
    if (it.type === 'nrHost') return 'Host talks: ' + E.projectDef(it.project).name + (it.offer ? ' (offering ' + M(E.hostOfferCost(state, E.projectDef(it.project))) + ')' : '');
    if (it.type === 'nrFund') return 'Funding bid: ' + E.projectDef(it.project).name + (+it.share ? ' (Amtrak ' + pct(+it.share) + ')' : '');
    if (it.type === 'capacity') return 'Capacity talks: ' + E.capName(state, it.route) + ' +' + E.fmtRt(+it.add) + ' round trips' + (+it.offer ? ', ' + D.capacity.offers[+it.offer].name.toLowerCase() : '');
    if (/^upg/.test(it.type)) return x.name + ': ' + (E.upgTarget(state, it.route) || {}).name;
    if (it.type === 'ldCut') return D.ldCut.options[it.option].name + ': ' + routeById(it.route).name;
    if (it.type === 'chiFla') return D.chicagoFlorida.modes[it.to].name;
    if (it.type === 'ldRestore') return 'Restore the ' + routeById(it.route).name;
    if (it.type === 'bond') return 'Issue ' + M(+it.amount) + ' in bonds';
    if (it.type === 'rrif') return 'Apply for a ' + M(+it.amount) + ' RRIF loan';
    if (it.type === 'reprogram') return 'Ask to use ' + M(+it.amount) + ' of grants as working capital';
    if (it.type === 'realEstate') { var pq = D.workingCapital.properties.filter(function (d) { return d.id === it.property; })[0]; return (it.deal === 'lease' ? 'Lease: ' : 'Sell: ') + (pq ? pq.name : it.property); }
    if (it.type === 'order') return 'Order ' + E.orderLabel(it.kind, it.tranches || 1, it.mix) + (it.finance === 'lease' ? ' (leased)' : '');
    if (it.type === 'stateCarsCo' || it.type === 'stateCarsFull') return 'Order ' + E.orderLabel('stateCars', it.tranches || 1, it.mix) + (it.type === 'stateCarsCo' ? ', co-funded with the states' : ', paid in full') + (it.finance === 'lease' ? ' (leased)' : '');
    if (it.type === 'excursion') return 'Excursion train: ' + E.excursionDef(it.train).name;
    if (it.type === 'naming') return 'Naming rights: ' + D.specials.naming.stations.filter(function (d) { return d.id === it.station; })[0].name;
    if (it.type === 'hsr') return 'Faster trains: ' + E.hsrSeg(it.segment).name;
    if (it.type === 'rideAlong') return 'Congressional ride on the ' + routeById(it.route).name;
    if (it.type === 'dome') return 'Historic dome cars: ' + routeById(it.route).name;
    if (it.type === 'orderExtend') return 'Extend the order: ' + E.orderLabel(it.kind, it.tranches || 1, it.mix) + ' more';
    if (it.type === 'acelaLengthen') return 'Lengthen ' + it.sets + ' NextGen Acela sets to 12 cars';
    if (it.type === 'lineExpand') return 'Expand the ' + D.orderRules.lines[it.line].name;
    if (it.type === 'necProject') return 'Start the ' + E.necProjectDef(it.project).name;
    if (it.type === 'lifeExt') return 'Life extension: ' + state.pools[it.pool].name;
    if (it.type === 'startMega') { var mg = state.megaprojects.filter(function (x) { return x.id === it.id; })[0]; return 'Start the ' + (mg ? mg.name : it.id); }
    if (it.type === 'sleeperRefresh') return 'Refresh the ' + D.sleeperRefresh.families[it.family].name;
    if (it.type === 'ldState') { var lr = state.routes.filter(function (q) { return q.id === it.route; })[0]; return 'Ask states to help pay for a daily ' + (lr ? lr.name : it.route); }
    if (it.type === 'necTransfer') return 'Move ' + M(+it.amount) + ' of NEC surplus to the National Network';
    if (it.type === 'hire') return 'Hire a ' + E.execDef(it.role).title;
    if (it.type === 'stopgap') return D.stopgap.kinds[it.kind].name + ': ' + it.cars + ' cars for ' + state.pools[it.pool].name;
    return x.name;
  }
  // initiatives here whose cost depends on the place picked on the card
  var PLACED = ['capacity', 'ldRestore', 'ldState', 'chiFla'];
  function initCard(k, slots, pcLeft) {
    var s = state, x = RW.initiatives[k], blocked = '', out = '', extra = '';
    ['excursions', 'hsr', 'naming', 'domes', 'lineExpand'].forEach(function (f) { s[f] = s[f] || {}; });
    if (k === 'restore' && (s.restoreAt !== null || s.routes.some(function (r) { return r.restorable && r.active; }))) blocked = 'Already under way or done.';
    if (k === 'trackWindows' && s.flags.trackWindowsUntil > s.turn) blocked = 'The current agreement runs until ' + E.turnInfo(s.flags.trackWindowsUntil).label + '.';
    if (x.program) blocked = E.programBlocked(s, x.program);
    if (!blocked && x.blocked) blocked = x.blocked(s) || '';
    if (lv.initiatives.some(function (i) { return i.type === k && ['stb', 'capacity', 'stopgap', 'ldCut', 'ldRestore', 'order', 'lifeExt', 'hire', 'realEstate', 'dome', 'lineExpand', 'excursion', 'naming', 'hsr', 'orderExtend', 'necProject', 'sleeperRefresh', 'ldState'].indexOf(k) < 0; })) blocked = 'Queued.';
    out += '<div class="card"><h3>' + esc(x.name) + '</h3><p>' + esc(x.describe) + '</p>';
    if (x.program) {
      var d = E.programDef(x.program);
      var timing = (d.lagQ ? 'Starts after ' + d.lagQ + ' quarter' + (d.lagQ > 1 ? 's' : '') + ', ' : 'Starts this quarter, ') + (d.rampQ > 1 ? 'builds over ' + d.rampQ + ' quarters' : 'full strength at once') + (d.halfLifeQ ? ', holds ' + d.holdQ + ', then halves every ' + d.halfLifeQ + ' quarters.' : ' and lasts.');
      out += '<p class="small">' + timing + (d.chance !== undefined ? ' Chance of a deal: about ' + pct(d.chance) + '; the cost is spent either way.' : '') + '</p>';
      out += '<p class="small muted">' + M(d.cost) + ' ' + (d.kind === 'op' ? 'operating' : 'capital') + ', one slot' + (x.pc ? ', ' + x.pc + ' political capital' : '') + '.</p>';
      if (d.halfLifeQ) out += '<p class="small"><label><input type="checkbox" data-pkeep="' + x.program + '"' + ((lv.programKeep || {})[x.program] ? ' checked' : '') + '> Keep it running</label> <span class="muted">Renews itself every ' + E.renewQ(d) + ' quarters at full cost, with no slot or political capital, once you have run it once. Untick to stop.</span></p>';
    } else out += '<p class="small muted">' + (x.pc ? 'Costs one slot and ' + x.pc + ' political capital' + (PLACED.indexOf(k) >= 0 ? ', less where it touches a rail subcommittee member\'s district or state' : '') + '.' : 'Costs one slot and no political capital.') + '</p>';
    if (k === 'stb') {
      extra = '<select id="stb-host">' + Object.keys(s.hosts).filter(function (h) { return !(s.hosts[h].stb && !s.hosts[h].stb.done); }).map(function (h) { return '<option>' + h + '</option>'; }).join('') + '</select> ';
    }
    if (k === 'capacity') {
      // one entry per ceiling: grouped routes appear once, as their group. NEC segments at their physical limit drop out.
      var keys = [];
      var allSegs = []; E.CORR().forEach(function (C) { C.segments.forEach(function (g) { if (s.slotCap[g.id] !== undefined) { keys.push(g.id); allSegs.push(g); } }); });
      s.routes.forEach(function (r) { if (!r.active || r.line === 'NEC' || E.isProduct(r.id) || E.isInside(r.id)) return; var ck = E.capKey(r); if (keys.indexOf(ck) < 0) keys.push(ck); });
      var atLimit = allSegs.filter(function (g) { return E.necRoom(s, g.id) < 1; });
      var cand = keys.filter(function (ck) { return !s.negotiations.some(function (n) { return n.route === ck; }) && !(s.capRetry[ck] > s.turn) && !lv.initiatives.some(function (i) { return i.type === 'capacity' && i.route === ck; }) && !(E.necSeg(ck) && E.necRoom(s, ck) < 1); });
      // last quarter's figures for the routes behind each ceiling, to sort by
      var capStat = function (ck) {
        var ids = E.necSeg(ck) ? E.segCorr(ck).products : D.slotGroups[ck] ? D.slotGroups[ck].routes : [ck], st = { riders: 0, cap: 0, away: 0, result: 0 };
        ids.forEach(function (id) { var rr = routeById(id), q = rr && rr.q; if (!q) return; st.riders += q.riders; st.cap += q.cap; st.away += Math.max(0, q.demand - q.riders); st.result += q.result; });
        st.load = st.cap > 0 ? st.riders / st.cap : 0; return st;
      };
      var csort = capSel.sort || 'name', groupOf = function (ck) { if (E.necSeg(ck)) return 'C:' + E.segCorr(ck).key; var rr = D.slotGroups[ck] ? routeById(D.slotGroups[ck].routes[0]) : routeById(ck); return rr && rr.line === 'LD' ? 'LD' : 'SS'; };
      var sorter = function (a, b) {
        if (csort === 'name') return E.capName(s, a).localeCompare(E.capName(s, b));
        var A = capStat(a), B = capStat(b);
        if (csort === 'load') return B.load - A.load;
        if (csort === 'away') return B.away - A.away;
        return A.result - B.result;   // biggest losses first
      };
      var sel = capSel.route && cand.indexOf(capSel.route) >= 0 ? capSel.route : null;
      var grouped = E.CORR().map(function (C) { return ['C:' + C.key, C.name]; }).concat([['SS', 'State-supported routes'], ['LD', 'Long-distance routes']]).map(function (gp) { return [gp, cand.filter(function (ck) { return groupOf(ck) === gp[0]; }).sort(sorter)]; }).filter(function (x) { return x[1].length; });
      if (!sel && grouped.length) sel = grouped[0][1][0];
      var r = sel ? E.capDealRoute(s, sel) : null, adds = sel && s.slotCap[sel] < 1 ? [[1 - s.slotCap[sel], 'to daily service']] : [[1, '+1 round trip'], [2, '+2 round trips'], [4, '+4 round trips']];
      if (sel && E.necSeg(sel)) adds = adds.filter(function (a) { return a[0] <= E.necRoom(s, sel); });
      var add = adds.some(function (a) { return a[0] === capSel.add; }) ? capSel.add : adds[0] ? adds[0][0] : 1;
      // each option shows its odds for the number of round trips chosen, so routes can be compared without picking each one
      var oddsOf = function (ck) { var a0 = s.slotCap[ck] < 1 ? 1 - s.slotCap[ck] : (capSel.add || 1); try { return pct(E.capacityDeal(s, E.capDealRoute(s, ck), a0).chance) + ' chance'; } catch (e) { return ''; } };
      var optTxt = function (ck) {
        var od = oddsOf(ck), st = capStat(ck), bits = ['max ' + E.fmtRt(s.slotCap[ck])];
        if (E.necSeg(ck)) bits.push('limit ' + E.fmtRt(E.necLimit(s, ck)));
        if (D.slotGroups[ck]) bits.push('shared');
        if (csort === 'load') bits.push('load ' + pct(st.load)); if (csort === 'away') bits.push(riders(st.away) + ' turned away'); if (csort === 'result') bits.push(M(st.result));
        if (od) bits.push(od);
        bits.push(pcOf(s, { type: 'capacity', route: ck }).text);
        return esc(E.capName(s, ck)) + ' (' + bits.join(', ') + ')';
      };
      extra = '<label class="small">Sort by <select data-capsel="sort">' + [['name', 'name'], ['load', 'load'], ['away', 'riders turned away'], ['result', 'biggest losses']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === csort ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label> ';
      extra += '<select id="cap-route" data-capsel="route">' + grouped.map(function (x) { return '<optgroup label="' + x[0][1] + '">' + x[1].map(function (ck) { return '<option value="' + ck + '"' + (ck === sel ? ' selected' : '') + '>' + optTxt(ck) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select> ';
      extra += '<select id="cap-add" data-capsel="add">' + adds.map(function (a) { return '<option value="' + a[0] + '"' + (a[0] === add ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select> ';
      var offer = capSel.offer || 0;
      extra += '<select id="cap-offer" data-capsel="offer">' + D.capacity.offers.map(function (o, i) { return '<option value="' + i + '"' + (i === offer ? ' selected' : '') + '>' + esc(o.name) + (o.bonus ? ' (odds +' + Math.round(100 * o.bonus) + ' points with each owner)' : '') + '</option>'; }).join('') + '</select> ';
      if (r) { var dl = E.capacityDeal(s, r, add, offer); extra += (dl.built ? '<p class="small good">Amtrak has paid for ' + dl.built + ' finished project' + (dl.built === 1 ? '' : 's') + ' on this line, so its owners are more willing (+' + Math.round(100 * E.builtLift(dl.built)) + ' points with each' + (E.builtLift(dl.built) >= D.capacity.builtCap ? ', the most it can be' : '; another would make it +' + Math.round(100 * E.builtLift(dl.built + 1))) + ').</p>' : '') + '<p class="small">With ' + esc(dl.who.join(', ')) + ': about ' + pct(dl.chance) + ' chance, answer in ' + dl.lag + ' quarter' + (dl.lag > 1 ? 's' : '') + ', ' + M(dl.amtrakCost) + ' to Amtrak if signed' + (dl.stateShare ? ' (state pays ' + pct(dl.stateShare) + ')' : '') + '. Studies cost ' + M(D.capacity.studyCost) + ' either way; a refusal sours the owner and you must wait ' + D.capacity.retryWaitQ + ' quarters.' + capOfferNote(s, r, add, offer, dl) + '</p>' + (dl.parts.length ? '<p class="small muted">Each owner must agree: ' + dl.parts.map(function (q) { var rp = Math.round(100 * q.relPts); return esc(q.who) + ' ' + pct(q.chance) + ' (relationship ' + Math.round(q.rel) + ', ' + (rp >= 0 ? '+' : '') + rp + ' points)'; }).join('; ') + '.' + (add > 1 ? ' Asking for more than one round trip at once lowers the odds.' : '') + '</p>' : ''); }
      if (atLimit.length) extra += '<p class="small warn">At the physical limit, so no deal can add trains: ' + esc(atLimit.map(function (g) { return g.name + ' (' + E.fmtRt(E.necLimit(s, g.id)) + ')'; }).join(', ')) + '. A corridor capacity project raises the limit.</p>';
      if (!cand.length) blocked = 'No route is open for talks right now.';
      capSel.route = sel; capSel.add = add;
    }
    if (k === 'necProject') {
      s.necProjects = s.necProjects || {};
      var NP = E.allProjects().filter(function (p) { return !s.necProjects[p.id] && !lv.initiatives.some(function (i) { return i.type === 'necProject' && i.project === p.id; }); });
      var npOk = NP.filter(function (p) { return !E.necProjectBlocked(s, p.id); });
      if (!npOk.length) blocked = NP.length ? 'Each remaining project needs an earlier one finished: ' + NP.map(function (p) { return p.name + ' (' + E.necProjectBlocked(s, p.id).replace(/\.$/, '').toLowerCase() + ')'; }).join('; ') + '.' : 'Every corridor capacity project has been started.';
      else {
        extra = '<select id="np-id">' + npOk.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + (p.add ? ': +' + p.add + ' round trips ' + esc(E.segCorr(p.seg).label + ' ' + E.necSeg(p.seg).short) : ': ' + esc(p.effect || '')) + ', ' + M(p.cost * s.costIndex) + ' over ' + p.buildQ + ' quarters</option>'; }).join('') + '</select>';
        extra += '<ul class="small">' + npOk.map(function (p) { return '<li><strong>' + esc(p.name) + '.</strong> ' + esc(p.describe) + '</li>'; }).join('') + '</ul>';
      }
      var going = E.allProjects().filter(function (p) { return s.necProjects[p.id] && !s.necProjects[p.id].done; });
      if (going.length) extra += '<p class="small">Under way: ' + esc(going.map(function (p) { return p.name + ' (done ' + E.turnInfo(s.necProjects[p.id].end).label + ')'; }).join('; ')) + '.</p>';
    }
    if (k === 'ldCut') {
      var lc = s.routes.filter(function (r) { return r.line === 'LD' && r.active && !r.suspended && !s.ldCuts[r.id] && !lv.initiatives.some(function (i) { return (i.type === 'ldCut') && i.route === r.id; }); });
      extra = '<select id="ldcut-route">' + lc.map(function (r) { return '<option value="' + r.id + '">' + esc(r.name) + (r.rt < 1 ? ' (3 a week)' : '') + '</option>'; }).join('') + '</select> <select id="ldcut-opt">' + Object.keys(D.ldCut.options).map(function (k2) { return '<option value="' + k2 + '">' + D.ldCut.options[k2].name + '</option>'; }).join('') + '</select>';
      extra += '<p class="small">Suspension: authorizers −15, appropriators −6, riders −12, labor −6. Three days a week: about half that. A quarter of the route\'s fixed cost stays for a year.</p>';
      if (!lc.length) blocked = 'No routes to cut.';
    }
    if (k === 'chiFla') {
      var CX = D.chicagoFlorida, cNow = E.chiFlaMode(s), cs = Object.keys(CX.modes).filter(function (m) { return m !== cNow; });
      if (cNow) extra += '<p class="small">Now: ' + esc(CX.modes[cNow].name) + '.</p>';
      extra += '<ul class="small">' + cs.map(function (m) { var b = E.chiFlaBlocked(s, m); return '<li><strong>' + esc(CX.modes[m].name) + '.</strong> ' + esc(CX.modes[m].what) + (b ? ' <span class="muted">' + esc(b) + '</span>' : '') + '</li>'; }).join('') + '</ul>';
      cs = cs.filter(function (m) { return !E.chiFlaBlocked(s, m); });
      if (cs.length) extra += '<select id="chifla-to">' + cs.map(function (m) { return '<option value="' + m + '">' + esc(CX.modes[m].name) + ' (' + pcOf(s, { type: 'chiFla', to: m }).text + ')</option>'; }).join('') + '</select> ';
      else blocked = blocked || (s.chiFla ? 'A change is under way, for ' + E.turnInfo(s.chiFla.at).label + '.' : 'Nothing to change yet.');
    }
    if (k === 'ldRestore') {
      var sr = s.routes.filter(function (r) { return r.suspended && !s.ldRestore[r.id]; });
      extra = sr.length ? '<select id="ldres-route">' + sr.map(function (r) { return '<option value="' + r.id + '">' + esc(r.name) + ' (' + pcOf(s, { type: 'ldRestore', route: r.id }).text + ')</option>'; }).join('') + '</select> ' : '';
      if (!sr.length) blocked = 'No suspended routes.';
    }
    if (k === 'order') {
      var ok = Object.keys(D.orders).filter(function (o) { return !D.orders[o].own && !E.orderBlocked(s, o) && !lv.initiatives.some(function (i) { return i.type === 'order' && i.kind === o; }); });
      var ok0 = ok.indexOf(ordSel.kind) >= 0 ? ordSel.kind : ok[0], O0 = ok0 ? D.orders[ok0] : null, nT = O0 ? E.clamp(ordSel.n || 1, 1, O0.maxTranches || 1) : 1;
      extra = '<select id="order-kind" data-ordsel="kind">' + ok.map(function (o) { var O = D.orders[o]; return '<option value="' + o + '"' + (o === ok0 ? ' selected' : '') + '>' + esc(O.name) + ' (' + esc(O.tranche) + ' a tranche, ' + M(E.orderTotal(o, 1)) + ')</option>'; }).join('') + '</select> ';
      var mx = null, mxOk = true;
      if (O0 && O0.mix) {
        // the long-distance orders take a car-type mix per tranche
        ordSel.mix = ordSel.mix || {};
        var X0 = O0.mix, cur = ordSel.mix[ok0] || (ordSel.mix[ok0] = {}), mt = 0;
        X0.types.forEach(function (t) { if (cur[t.k] === undefined) cur[t.k] = t.def; mt += cur[t.k]; });
        mxOk = mt === X0.total; mx = mxOk ? cur : null;
        extra += '<div class="small">Each tranche: ' + X0.types.map(function (t) {
          return '<label>' + esc(t.word) + ' <input type="number" min="0" max="' + X0.total + '" step="' + X0.step + '" data-ordmix="' + t.k + '" value="' + cur[t.k] + '" style="width:4.5em"></label>';
        }).join(' ') + ' <span class="' + (mxOk ? 'muted' : 'bad') + '">' + mt + ' of ' + X0.total + ' cars' + (mxOk ? '' : ': the mix must add up to ' + X0.total) + '</span></div>';
      }
      if (O0) {
        extra += '<select id="order-n" data-ordsel="n">' + Array.apply(null, Array(O0.maxTranches || 1)).map(function (_, i) { var n = i + 1; return '<option value="' + n + '"' + (n === nT ? ' selected' : '') + '>' + n + ' tranche' + (n > 1 ? 's' : '') + ': ' + esc(E.orderLabel(ok0, n, mx).split(': ')[1].replace(/ \(.*\)$/, '')) + ', ' + M(E.orderTotal(ok0, n, mx)) + '</option>'; }).join('') + '</select>';
        var olines = E.orderLines(ok0, mx), per = E.sum(olines, function (m) { return m.perQ; }), rate = per * E.orderRate(nT), totalU = E.sum(olines, function (m) { return m.units; }) * nT;
        var after = Math.max(O0.firstQ, E.orderLeftQ(s, ok0)), ln = E.lineForKind(ok0), lx = ln && s.lineExpand[ln];
        extra += '<p class="small">' + esc(O0.describe) + ' Deposit now: ' + M(E.orderTotal(ok0, nT, mx) * D.orderRules.depositShare) + '. First deliveries in ' + after + ' quarters' + (after > O0.firstQ ? ' (a follow-on: it starts when the current order ends)' : '') + ', then about ' + Math.round(rate * 10) / 10 + ' a quarter' + (nT > 1 ? ' (faster, because the order is bigger)' : '') + ', so the last arrives about ' + Math.ceil(after + totalU / rate) + ' quarters from now' + (lx ? ', sooner with the expanded line' : '') + '.' + goodwillTxt(E.orderGoodwill(D.orderRules.meters, 0, nT)) + '</p>';
      }
      if (O0) extra += financeSel('order', E.orderTotal(ok0, nT, mx));
      ordSel.kind = ok0; ordSel.n = nT;
      if (!ok.length) blocked = 'Everything available is on order. You can place a follow-on order once a current one is within ' + D.orderRules.followOnQ + ' quarters of finishing.';
    }
    var SPX = D.specials;
    if (k === 'excursion') {
      var ex = SPX.excursion.trains.filter(function (d) { return !s.excursions[d.id] && !lv.initiatives.some(function (i) { return i.type === 'excursion' && i.train === d.id; }); });
      if (!ex.length) blocked = 'Every excursion train is already running.';
      else {
        var exSel = ex.some(function (d) { return d.id === finSel.exTrain; }) ? finSel.exTrain : ex[0].id, ed = E.excursionDef(exSel);
        extra = '<select id="ex-train" data-finsel="exTrain">' + ex.map(function (d) { return '<option value="' + d.id + '"' + (d.id === exSel ? ' selected' : '') + '>' + esc(d.name) + '</option>'; }).join('') + '</select>';
        extra += '<p class="small">Runs ' + esc(ed.season) + ' every year. ' + M(ed.setup * s.costIndex) + ' to set up; each season earns about ' + M(ed.revQ) + ' against ' + M(ed.costQ) + ' in costs, with riders and states +1. Uses ' + ed.cars + ' cars from the ' + esc(s.pools[ed.pool].name) + ' while it runs, so regular trains there may run shorter. Estimates.</p>';
        finSel.exTrain = exSel;
      }
    }
    if (k === 'fareSale') {
      if (s.flags.fareSaleRetry > s.turn) blocked = 'Another sale this soon would teach riders to wait for one. Next possible in ' + E.turnInfo(s.flags.fareSaleRetry).label + '.';
      else extra = '<p class="small">This quarter: about ' + pct(SPX.fareSale.riders) + ' more riders on every route, fares ' + pct(-SPX.fareSale.yield) + ' lower, OTP ' + SPX.fareSale.otp + ' point from crowding; riders +' + SPX.fareSale.meters.riders + '. Once a year at most. Usually costs revenue on full trains and gains it on empty ones.</p>';
    }
    if (k === 'naming') {
      var st = SPX.naming.stations.filter(function (d) { return !s.naming[d.id] && !lv.initiatives.some(function (i) { return i.type === 'naming' && i.station === d.id; }); });
      if (!st.length) blocked = 'Every station\'s name has been sold.';
      else {
        extra = '<select id="name-station">' + st.map(function (d) { return '<option value="' + d.id + '">' + esc(d.name) + ': ' + M(d.value * s.costIndex) + '</option>'; }).join('') + '</select>';
        extra += '<p class="small">A 20-year deal, paid up front into working capital. States ' + SPX.naming.meters.states + ', riders ' + SPX.naming.meters.riders + '. Values are estimates.</p>';
      }
    }
    if (k === 'hsr') {
      var sg = SPX.hsr.segments.filter(function (d) { return !s.hsr[d.id] && !(s.hsrPending || []).some(function (a) { return a.id === d.id; }) && !(s.flags['hsrRetry_' + d.id] > s.turn) && !lv.initiatives.some(function (i) { return i.type === 'hsr' && i.segment === d.id; }); });
      if (!sg.length) blocked = 'No corridor is available right now.';
      else {
        var hsSel = sg.some(function (d) { return d.id === finSel.hsrSeg; }) ? finSel.hsrSeg : sg[0].id, hd = E.hsrSeg(hsSel), hr = routeById(hd.route);
        extra = '<select id="hsr-seg" data-finsel="hsrSeg">' + sg.map(function (d) { return '<option value="' + d.id + '"' + (d.id === hsSel ? ' selected' : '') + '>' + esc(d.name) + '</option>'; }).join('') + '</select>';
        extra += '<p class="small">' + esc(hr ? hr.name : hd.route) + ': trips about ' + pct(hd.speedup) + ' shorter. Total cost ' + M(hd.cost * s.costIndex) + ', of which Amtrak pays ' + pct(SPX.hsr.amtrakShare) + ' if the track owner agrees (about ' + pct(E.hsrChance(s, hd)) + ' chance; ' + M(SPX.hsr.studyCost) + ' for studies either way). Faster schedules ' + SPX.hsr.buildQ + ' quarters after approval; states +' + SPX.hsr.meters.states + ', USDOT +' + SPX.hsr.meters.usdot + '. If refused, wait ' + SPX.hsr.retryQ + ' quarters. Costs are estimates.</p>';
        finSel.hsrSeg = hsSel;
      }
    }
    if (k === 'nightSleeper') {
      var NS = SPX.nightSleeper;
      if (s.nightSleeper) blocked = 'Sleepers ' + (s.turn >= s.nightSleeper.from ? 'are running' : 'start ' + E.turnInfo(s.nightSleeper.from).label) + ' on the overnight train.';
      else extra = '<p class="small">' + M(NS.setup * s.costIndex) + ' to set up; ready in ' + NS.lagQ + ' quarters. About ' + M(NS.revQ) + ' a quarter in sleeper fares against ' + M(NS.costQ) + ' in costs. Uses ' + NS.cars + ' Viewliner sleepers that long-distance trains then go without; NEC repair slows slightly because of the night trains; riders +' + NS.meters.riders + ', NEC partners ' + NS.meters.necPartners + '. Estimates.</p>';
    }
    if (k === 'rideAlong') {
      if (s.rideAlong) blocked = 'A ride is already planned this quarter.';
      else if (s.flags.rideAlongRetry > s.turn) blocked = 'Members will not ride again so soon. Next possible in ' + E.turnInfo(s.flags.rideAlongRetry).label + '.';
      else {
        var RA = SPX.rideAlong, ra = s.routes.filter(function (q) { return q.active && !q.suspended; });
        extra = '<select id="ride-route">' + ra.map(function (q) { var o = q.q ? Math.round(q.q.otp) : null; return '<option value="' + q.id + '">' + esc(q.name) + (function () { var b = RW.politics.rideBonus(s, q.id), a = []; if (o !== null) a.push('on time ' + o + '% last quarter'); if (b) a.push('authorizers +' + (RA.onTime.authorizers + b)); return a.length ? ' (' + a.join(', ') + ')' : ''; })() + '</option>'; }).join('') + '</select>';
        extra += '<p class="small">On time: authorizers and appropriators +' + RA.onTime.approps + ', with ' + D.politics.ridePerChamber + ' more from authorizers for each chamber with a rail subcommittee member along the route (Hosts and partners tab). Late: ' + RA.late.approps + ' each. Stuck for hours (some late trips): ' + RA.stuck.approps + ' each and board ' + RA.stuck.board + '. The chance of an on-time trip is the route\'s OTP this quarter.</p>';
      }
    }
    if (k === 'dome') {
      var DX = D.domes, qd = lv.initiatives.filter(function (i) { return i.type === 'dome'; });
      var left = E.domesLeft(s) - DX.perRoute * qd.length;
      var dr = s.routes.filter(function (r) { return r.line === 'LD' && r.active && !r.suspended && !s.domes[r.id] && !qd.some(function (i) { return i.route === r.id; }); });
      if (left < DX.perRoute) blocked = 'No restorable dome cars are left' + (qd.length ? ' after the ones queued.' : '.');
      else if (!dr.length) blocked = 'Every long-distance train already has domes.';
      else {
        extra = '<select id="dome-route">' + dr.map(function (r) { return '<option value="' + r.id + '">' + esc(r.name) + '</option>'; }).join('') + '</select>';
        extra += '<p class="small">' + DX.perRoute + ' cars for ' + M(DX.perRoute * DX.costPer * s.costIndex) + ', plus ' + M(DX.perRoute * DX.upkeepQ) + ' a quarter in upkeep. The train gets about ' + pct(DX.riderLift) + ' more riders; riders +' + DX.meters.riders + ' at once and a little more each quarter; authorizers ' + DX.meters.authorizers + ', appropriators ' + DX.meters.approps + '. ' + left + ' restorable cars left, enough for ' + Math.floor(left / DX.perRoute) + ' more train' + (Math.floor(left / DX.perRoute) > 1 ? 's' : '') + '. Costs are estimates.</p>';
      }
    }
    if (k === 'orderExtend') {
      var openK = Object.keys(D.orders).filter(function (o) { return E.orderOpen(s, o) && !lv.initiatives.some(function (i) { return i.type === 'orderExtend' && i.kind === o; }); });
      if (!openK.length) blocked = 'No order is being delivered right now.';
      else {
        var oxK = openK.indexOf(ordSel.xkind) >= 0 ? ordSel.xkind : openK[0], OX = D.orders[oxK];
        extra = '<select id="ox-kind" data-ordsel="xkind">' + openK.map(function (o) { return '<option value="' + o + '"' + (o === oxK ? ' selected' : '') + '>' + esc(D.orders[o].name) + '</option>'; }).join('') + '</select> ';
        var oxN = E.clamp(ordSel.xn || 1, 1, OX.maxTranches || 1), oxMx = null, oxOk = true;
        if (OX.mix) {
          // the added tranches take a car mix of their own, starting from the order's
          var oxO = E.orderOpenOf(s, oxK), XX = OX.mix, mt2 = 0;
          ordSel.xmix = ordSel.xmix || {};
          var cx = ordSel.xmix[oxK] || (ordSel.xmix[oxK] = E.clone(E.orderMix(oxK, (oxO && oxO.mix) || {})));
          XX.types.forEach(function (t) { if (cx[t.k] === undefined) cx[t.k] = 0; mt2 += cx[t.k]; });
          oxOk = mt2 === XX.total; oxMx = oxOk ? cx : null;
          extra += '<div class="small">Each added tranche: ' + XX.types.map(function (t) {
            return '<label>' + esc(t.word) + ' <input type="number" min="0" max="' + XX.total + '" step="' + XX.step + '" data-oxmix="' + t.k + '" value="' + cx[t.k] + '" style="width:4.5em"></label>';
          }).join(' ') + ' <span class="' + (oxOk ? 'muted' : 'bad') + '">' + mt2 + ' of ' + XX.total + ' cars' + (oxOk ? '' : ': the mix must add up to ' + XX.total) + '</span></div>';
        }
        extra += '<select id="ox-n" data-ordsel="xn">' + Array.apply(null, Array(OX.maxTranches || 1)).map(function (_, i) { var n = i + 1; return '<option value="' + n + '"' + (n === oxN ? ' selected' : '') + '>+' + n + ' tranche' + (n > 1 ? 's' : '') + ': ' + esc(E.orderLabel(oxK, n, oxMx).split(': ')[1].replace(/ \(.*\)$/, '')) + ', ' + M(E.orderTotal(oxK, n, oxMx)) + '</option>'; }).join('') + '</select>';
        extra += '<p class="small">The added units arrive right after the ones already on order. A bigger order delivers faster, at the pace of a new order that size' + (OX.mix ? ', with every car type finishing together' : '') + '. Deposit ' + pct(D.orderRules.depositShare) + ' now (less on a leased order).' + (goodwillTxt(E.orderGoodwill(E.orderMeters(E.orderOpenOf(s, oxK)), E.orderOpenOf(s, oxK).tranches || 1, oxN)) || ' This order has already earned all the goodwill it can.') + '</p>';
        ordSel.xkind = oxK; ordSel.xn = oxN;
      }
    }
    if (k === 'acelaLengthen') {
      var AL = D.acelaLengthen, ac = s.acelaConv;
      var allSets = E.sum(s.pools.acela2.parts.filter(function (pt) { return /^nextgen/.test(pt.id) && pt.id !== 'nextgen12'; }), function (pt) { return Math.max(pt.units, pt.target || 0); });
      if (ac && ac.done < ac.target) blocked = 'Conversions under way: ' + ac.done + ' of ' + ac.target + ' sets done.';
      else if (allSets <= 0) blocked = 'Every NextGen Acela set is already 12 cars long.';
      else {
        extra = '<input type="number" id="al-sets" min="1" max="' + allSets + '" step="1" value="' + Math.min(allSets, 10) + '"> sets';
        extra += '<p class="small">' + Mk(AL.costPer) + ' a set (' + pct(AL.depositShare) + ' deposit now), about ' + (AL.seats - 386) + ' more seats each. ' + AL.perQ + ' sets a quarter go through the shop from ' + AL.firstQ + ' quarters after the order, out of service that quarter. ' + allSets + ' sets can be lengthened, counting ones not yet delivered. Estimates.</p>';
      }
    }
    if (k === 'phaseOut') {
      var PO = D.phaseOut;
      if (s.phaseOut) blocked = 'Announced; Superliner availability does not count as a crisis until ' + E.turnInfo(s.phaseOut.until).label + '.';
      else if (!s.orders.some(function (o) { return PO.needs.indexOf(o.kind) >= 0; })) blocked = 'Order new single-level long-distance cars first.';
      else extra = '<p class="small">For ' + PO.years + ' years, low Superliner availability does not start or prolong a fleet crisis. Riders ' + PO.meters.riders + ', authorizers ' + PO.meters.authorizers + '.</p>';
    }
    if (k === 'lineExpand') {
      var LN = D.orderRules.lines, lines = Object.keys(LN).filter(function (id) { return !s.lineExpand[id] && !lv.initiatives.some(function (i) { return i.type === 'lineExpand' && i.line === id; }); });
      if (!lines.length) blocked = 'Every line has been expanded.';
      else extra = '<select id="line-id">' + lines.map(function (id) { return '<option value="' + id + '">' + esc(LN[id].name) + ': ' + M(LN[id].cost * s.costIndex) + ', ready in ' + LN[id].lagQ + ' quarters</option>'; }).join('') + '</select><p class="small">Deliveries on the line run ' + pct(LN[lines[0]].mult - 1) + ' faster once the expansion is done. Costs are estimates.</p>';
    }
    if (k === 'lifeExt') {
      var pcL = E.poolCheck(s, lv), lp = Object.keys(s.pools).filter(function (id) { return D.lifeExt.exclude.indexOf(id) < 0 && !poolGone(s, id, pcL) && E.sum(s.pools[id].parts, function (pt) { return pt.units; }) >= 0.5 && !(s.lifeExt[id] && s.lifeExt[id].until > s.turn); });
      extra = '<select id="le-pool">' + lp.map(function (id) { var u = E.sum(s.pools[id].parts, function (pt) { return pt.units * (pt.unitsPerSet || 1); }); return '<option value="' + id + '">' + esc(s.pools[id].name) + ' (' + M(D.lifeExt.costPerUnit * u) + ', condition ' + Math.round(100 * s.pools[id].condition) + ')</option>'; }).join('') + '</select>';
    }
    if (k === 'stateCarsCo' || k === 'stateCarsFull') {
      var SC = D.orderRules.stateCars, SO = D.orders.stateCars, share = k === 'stateCarsCo' ? 1 - SC.cofundShare : 1, nS = E.clamp(scSel[k] || 1, 1, SO.maxTranches);
      if (E.orderBlocked(s, 'stateCars')) blocked = 'State cars are already on order; you can order more when the current order is within ' + D.orderRules.followOnQ + ' quarters of finishing (about ' + E.orderLeftQ(s, 'stateCars') + ' to go).';
      else if (lv.initiatives.some(function (i) { return i.type === 'stateCarsCo' || i.type === 'stateCarsFull'; })) blocked = 'A state car order is already queued.';
      else if (k === 'stateCarsCo' && s.meters.states < SC.cofundMinStates) blocked = 'The states will not co-fund cars while relations are below ' + SC.cofundMinStates + ' (now ' + Math.round(s.meters.states) + ').';
      if (!blocked) {
        // how each 20 cars are shared among the states' fleets
        var SM = SO.mix, scMix = scSel['mix' + k] || (scSel['mix' + k] = {}), scT = 0;
        SM.types.forEach(function (t) { if (scMix[t.k] === undefined) scMix[t.k] = t.def; scT += scMix[t.k]; });
        extra = '<select id="sc-n-' + k + '" data-scsel="' + k + '">' + Array.apply(null, Array(SO.maxTranches)).map(function (_, i) { var n = i + 1; return '<option value="' + n + '"' + (n === nS ? ' selected' : '') + '>' + n * SO.units + ' cars: ' + M(E.orderTotal('stateCars', n) * share) + ' to Amtrak' + (share < 1 ? ' (states pay ' + M(E.orderTotal('stateCars', n) * (1 - share)) + ')' : '') + '</option>'; }).join('') + '</select>';
        extra += '<div class="small">Of each ' + SM.total + ': ' + SM.types.map(function (t) {
          return '<label>' + esc(t.word) + ' <input type="number" min="0" max="' + SM.total + '" step="' + SM.step + '" data-scmix="' + k + ':' + t.k + '" value="' + scMix[t.k] + '" style="width:4.5em"></label>';
        }).join(' ') + ' <span class="' + (scT === SM.total ? 'muted' : 'bad') + '">' + scT + ' of ' + SM.total + ' cars' + (scT === SM.total ? '' : ': the split must add up to ' + SM.total) + '</span></div>';
        var rateS = SO.perQ * E.orderRate(nS);
        extra += financeSel(k, E.orderTotal('stateCars', nS) * share);
        extra += '<p class="small">' + esc(SO.describe) + ' ' + Mk(SO.costPer) + ' a car. Deposit now: ' + M(E.orderTotal('stateCars', nS) * share * D.orderRules.depositShare) + '. First cars in ' + SO.firstQ + ' quarters, then about ' + Math.round(rateS) + ' a quarter.' + goodwillTxt(E.orderGoodwill(k === 'stateCarsCo' ? SC.cofundMeters : SC.fullMeters, 0, nS)) + (nS < SO.maxTranches ? ' Bigger orders earn more, up to a limit.' : '') + '</p>';
      }
    }
    if (k === 'bond' || k === 'rrif') {
      var F = D.finance[k], room = E.debtRoom(s), sizes = F.sizes.filter(function (v) { return v <= room; });
      if (lv.initiatives.some(function (i) { return i.type === k; })) blocked = 'Queued.';
      else if (!sizes.length) blocked = 'Debt is at the ' + M(D.finance.debtCap) + ' debt limit.';
      else if (k === 'rrif' && (s.rrifApps || []).length) blocked = 'An application is already with FRA.';
      else if (k === 'rrif' && s.flags.rrifRetry > s.turn) blocked = 'FRA turned down the last application; you can apply again in ' + E.turnInfo(s.flags.rrifRetry).label + '.';
      if (!blocked) {
        var amt = sizes.indexOf(finSel[k]) >= 0 ? finSel[k] : sizes[0], rate = k === 'bond' ? E.bondRate(s) : F.rate;
        extra = '<select id="fin-' + k + '" data-finsel="' + k + '">' + sizes.map(function (v) { return '<option value="' + v + '"' + (v === amt ? ' selected' : '') + '>' + M(v) + '</option>'; }).join('') + '</select>';
        extra += '<p class="small">' + (rate * 100).toFixed(2) + '% over ' + F.termQ / 4 + ' years: about ' + M(E.firstPayment(amt, rate, F.termQ)) + ' a quarter at first, falling as the balance is paid down. ' + (k === 'bond' ? 'Appropriators ' + F.meters.approps + '.' : 'About ' + pct(E.rrifChance(s)) + ' chance of approval, decision in ' + F.lagQ + ' quarters; if refused, you wait ' + F.retryQ + ' quarters to apply again.') + ' Debt now: ' + M(E.debtOutstanding(s)) + ' of ' + M(D.finance.debtCap) + '.</p>';
        finSel[k] = amt;
      }
    }
    if (k === 'reprogram') {
      var RP = D.workingCapital.reprogram, rpSizes = RP.sizes.filter(function (v) { return v <= 0.25 * (s.grants.nec + s.grants.nn); });
      if (s.reprogramPending) blocked = 'A request is already with appropriators; the answer is due ' + E.turnInfo(s.reprogramPending.resolveTurn).label + '.';
      else if (s.flags.reprogramRetry > s.turn) blocked = 'Appropriators turned down the last request; you can ask again in ' + E.turnInfo(s.flags.reprogramRetry).label + '.';
      else if (!rpSizes.length) blocked = 'The grants are too small to reprogram.';
      if (!blocked) {
        var rpAmt = rpSizes.indexOf(finSel.reprogram) >= 0 ? finSel.reprogram : rpSizes[0], hold = RP.holdShare * s.grants.nn / 4;
        extra = '<select id="fin-reprogram" data-finsel="reprogram">' + rpSizes.map(function (v) { return '<option value="' + v + '"' + (v === rpAmt ? ' selected' : '') + '>' + M(v) + '</option>'; }).join('') + '</select>';
        extra += '<p class="small">About ' + pct(E.reprogramChance(s)) + ' chance, answered at the end of this quarter. If approved: ' + M(rpAmt) + ' into working capital at once; up to ' + M(hold) + ' of each National Network grant payment is then held back until it is covered (about ' + Math.ceil(rpAmt / hold) + ' quarter' + (Math.ceil(rpAmt / hold) > 1 ? 's' : '') + '), so less goes to capital. Appropriators ' + RP.okMeters.approps + '. If refused, you wait ' + RP.retryQ + ' quarters to ask again.' + (s.reprogramOwed > 0 ? ' Still being held back from earlier: ' + M(s.reprogramOwed) + '.' : '') + '</p>';
        finSel.reprogram = rpAmt;
      }
    }
    if (k === 'realEstate') {
      var WP = D.workingCapital.properties, prop = s.property || {};
      var props = WP.filter(function (d) { return !prop[d.id] && !lv.initiatives.some(function (i) { return i.type === 'realEstate' && i.property === d.id; }); });
      if (!props.length) blocked = 'Every property has been sold or leased.';
      else {
        var pSel = props.some(function (d) { return d.id === finSel.reProp; }) ? finSel.reProp : props[0].id, pd = WP.filter(function (d) { return d.id === pSel; })[0];
        extra = '<select id="re-prop" data-finsel="reProp">' + props.map(function (d) { return '<option value="' + d.id + '"' + (d.id === pSel ? ' selected' : '') + '>' + esc(d.name) + '</option>'; }).join('') + '</select> ';
        extra += '<select id="re-deal"><option value="sell">Sell for ' + M(pd.sell * s.costIndex) + ' now</option><option value="lease">Lease for ' + M(pd.leaseQ * s.costIndex) + ' a quarter</option></select>';
        extra += '<p class="small">A sale goes straight into working capital (NEC partners −' + -D.workingCapital.realEstate.sellMeters.necPartners + ', since station neighbors lose a say). A lease pays every quarter for the rest of the game, starting ' + D.workingCapital.realEstate.leaseLagQ + ' quarters after signing, and counts in the operating result. Values are estimates.</p>';
        finSel.reProp = pSel;
      }
    }
    if (RW.initiatives[k].meterAction) {
      var MA = E.meterActDef(RW.initiatives[k].meterAction), mb = E.meterActBlocked(s, MA.id);
      if (mb) blocked = mb;
      var mNames = { labor: 'labor', oversight: 'oversight', riders: 'riders', states: 'states', approps: 'appropriators', authorizers: 'authorizers', usdot: 'USDOT', necPartners: 'NEC partners' };
      var fxs = Object.keys(MA.now).map(function (m) { return mNames[m] + ' ' + (MA.now[m] > 0 ? '+' : '') + MA.now[m] + ' at once'; }).concat(Object.keys(MA.perQ).map(function (m) { return mNames[m] + ' +' + MA.perQ[m] + ' a quarter for ' + MA.quarters + ' quarters' + (MA.otpK ? ', more when trains run late' : ''); }));
      extra = '<p class="small">' + M(MA.cost) + ' operating, one slot, ' + MA.pc + ' political capital. ' + esc(fxs.join('; ')) + '. Can be repeated after ' + MA.coolQ + ' quarters.</p>';
    }
    if (k === 'scrapSale') { var spl = E.scrapPile(s); extra = '<p class="small">Waiting to be sold: ' + spl.cars + ' car' + (spl.cars === 1 ? '' : 's') + ' and ' + spl.locos + ' locomotive' + (spl.locos === 1 ? '' : 's') + ', worth about ' + M(E.scrapValue(s)) + '. Cars and locomotives you retire from now on are added here.</p><p class="cite">In 2003 Amtrak sold 370 retired vehicles for about $5.5M. Today\'s prices and the cars already in storage are game estimates.</p>'; }
    if (k === 'sleeperRefresh') {
      var SR = D.sleeperRefresh, fams = Object.keys(SR.families).filter(function (f) { return !(s.slRefresh || {})[f] && E.refreshCars(s, f) > 0 && !lv.initiatives.some(function (i) { return i.type === 'sleeperRefresh' && i.family === f; }); });
      if (!fams.length) blocked = 'Both sleeper fleets have been refreshed or are under way.';
      else extra = '<select id="sr-fam">' + fams.map(function (f) { return '<option value="' + f + '">' + esc(SR.families[f].name) + ' (' + E.refreshCars(s, f) + ' cars, ' + M(E.refreshCost(s, f)) + ' over ' + SR.buildQ + ' quarters)</option>'; }).join('') + '</select><p class="small">Afterwards sleeper riders on routes using those cars pay about ' + Math.round(100 * SR.yield) + '% more, and about ' + Math.round(100 * SR.riders) + '% more of them ride.</p>';
      var srGo = Object.keys(s.slRefresh || {}).filter(function (f) { return !s.slRefresh[f].done; });
      if (srGo.length) extra += '<p class="small">Under way: ' + srGo.map(function (f) { return esc(SR.families[f].name) + ', done ' + E.turnInfo(s.slRefresh[f].end).label; }).join('; ') + '.</p>';
    }
    if (k === 'ldState') {
      var LS = D.ldState, lc2 = E.ldStateCands(s).filter(function (r) { return !lv.initiatives.some(function (i) { return i.type === 'ldState' && i.route === r.id; }); });
      if (!lc2.length) blocked = 'No long-distance train runs three days a week now, or the states have already been asked.';
      else extra = '<select id="lds-route">' + lc2.map(function (r) { return '<option value="' + r.id + '">' + esc(r.name) + (LS.routes[r.id] ? ' (' + esc(LS.routes[r.id]) + ')' : '') + ', ' + pcOf(s, { type: 'ldState', route: r.id }).text + '</option>'; }).join('') + '</select><p class="small">About ' + pct(E.ldStateChance(s)) + ' chance, answer in ' + LS.lagQ + ' quarters. If they agree, the states pay ' + Math.round(100 * LS.share) + '% of the loss on the added trips; you will need more cars for daily service.</p>';
    }
    if (k === 'necTransfer') {
      var ntQ = E.sum(lv.initiatives.filter(function (i) { return i.type === 'necTransfer'; }), function (i) { return +i.amount || 0; });
      var ntAv = Math.max(0, s.money.nec - ntQ), ntOpts = [100, 250, 500, 1000, 2000].filter(function (v) { return v <= ntAv; });
      if (!ntOpts.length) blocked = 'The NEC account has ' + M(ntAv) + (ntQ ? ' left after the move already queued' : '') + '; at least $100M is needed.';
      else extra = 'Move <select id="nt-amt">' + ntOpts.map(function (v) { return '<option value="' + v + '">' + M(v) + '</option>'; }).join('') + '</select> <span class="small muted">of ' + M(ntAv) + ' in the NEC account now</span><p class="small">NEC partners ' + RW.data.params.necTransfer.necPartners + ', Congress +' + RW.data.params.necTransfer.approps + '.</p>';
    }
    if (k === 'hire') {
      var roles = D.executives.filter(function (d) { return !s.execs[d.id] && !lv.initiatives.some(function (i) { return i.type === 'hire' && i.role === d.id; }); });
      extra = '<select id="hire-role">' + roles.map(function (d) { return '<option value="' + d.id + '">' + esc(d.title) + ': ' + esc(d.effect) + '</option>'; }).join('') + '</select>';
      extra += '<p class="small">' + M(D.execRules.searchCost) + ' search fee, ' + M(D.execRules.salaryQ) + ' a quarter in pay, board +' + D.execRules.board + '. Each executive in post also adds an initiative slot a quarter.</p>';
      if (!roles.length) blocked = 'Every post is filled by your own hire.';
    }
    if (k === 'stopgap') {
      var K = D.stopgap.kinds, kind = sgSel.kind || 'lease', kd = K[kind];
      extra = '<select id="sg-pool">' + D.stopgap.pools.map(function (id) { return '<option value="' + id + '"' + (sgSel.pool === id ? ' selected' : '') + '>' + esc(s.pools[id].name) + '</option>'; }).join('') + '</select> ';
      extra += '<select id="sg-kind" data-sgsel="kind">' + Object.keys(K).map(function (id) { return '<option value="' + id + '"' + (kind === id ? ' selected' : '') + '>' + K[id].name + '</option>'; }).join('') + '</select> ';
      // stored cars already queued this quarter count against what is left
      var stockLeft = s.storedStock - E.sum(lv.initiatives.filter(function (i) { return i.type === 'stopgap' && i.kind === 'reactivate'; }), function (i) { return +i.cars || 0; });
      var maxC = kind === 'reactivate' ? Math.max(0, Math.min(kd.maxCars, stockLeft)) : kd.maxCars;
      extra += '<input type="number" id="sg-cars" min="1" max="' + maxC + '" step="1" value="' + Math.max(1, Math.min(sgSel.cars || 20, maxC)) + '"> cars';
      if (kind === 'reactivate' && maxC <= 0) blocked = 'No stored cars are left to reactivate' + (stockLeft < s.storedStock ? ' after the ones already queued.' : '.');
      extra += '<p class="small">' + esc(kd.describe) + ' ' + Mk(kd.upfrontPerCar) + ' a car up front' + (kd.perCarQ ? ' plus ' + Mk(kd.perCarQ) + ' a car each quarter' : '') + '; arrives in ' + kd.lagQ + ' quarter' + (kd.lagQ > 1 ? 's' : '') + (kd.lifeQ ? '; in service ' + kd.lifeQ + ' quarters' : '') + '; ' + pct(kd.avail) + ' available; riders on these cars pay about ' + pct(kd.yieldPenalty) + ' less.' + (kind === 'reactivate' ? ' ' + Math.max(0, stockLeft) + ' stored cars left' + (stockLeft < s.storedStock ? ' after those already queued' : '') + '; up to ' + kd.maxCars + ' in one order.' : '') + ' Lengthen trains on the National timetable to use the seats.</p>';
    }
    out += extra + (blocked ? '<p class="small warn">' + blocked + '</p>' : '<button data-queue="' + k + '"' + (slots < 1 || pcLeft < x.pc - (PLACED.indexOf(k) >= 0 ? D.politics.discount[x.pc >= D.politics.discount.bothFrom ? 'both' : 'one'] : 0) ? ' disabled' : '') + '>Queue</button>');
    initCard.done = !!blocked && DONE_RE.test(blocked);
    return out + '</div>';
  }
  // a one-time action that is finished for good: its card moves to a collapsed list at the bottom of the tab
  var DONE_RE = /^(Already under way or done|Already running|Every (?!thing)|Announced|Built|All \d+ are converted|No P42s left|Sleepers (are running|start))/;
  // cards for a list of initiatives, with finished one-time actions held back in done[]
  function initCards(keys, slots, pcLeft, done) {
    return keys.map(function (k) { var h = initCard(k, slots, pcLeft); if (initCard.done) { done.push(h); return ''; } return h; }).join('');
  }
  function doneSection(done, id) {
    return done.length ? '<details class="donelist" data-keep="' + id + '"' + (keepOpen[id] ? ' open' : '') + '><summary>Finished one-time actions (' + done.length + ')</summary><div class="grid">' + done.join('') + '</div></details>' : '';
  }
  var ttSort = { key: null, dir: 1 }, keepOpen = {};
  var capSel = {}, sgSel = {}, ordSel = {}, scSel = {}, finSel = {};
  // pay for an order in cash or with an operating lease
  // an owner's odds stop at a cap, so on friendly track a higher offer can cost more and change nothing
  function capOfferNote(s, r, add, offer, dl) {
    var O = D.capacity.offers, at = function (i) { return E.capacityDeal(s, r, add, i); }, same = function (x) { return Math.abs(x.chance - dl.chance) < 0.0005; };
    if (offer > 0 && same(at(offer - 1))) { var low = 0; while (!same(at(low))) low++; return ' <strong>Odds here stop at ' + pct(dl.chance) + ', so "' + esc(O[low].name.toLowerCase()) + '" gets the same chance for less.</strong>'; }
    return offer < O.length - 1 && same(at(offer + 1)) ? ' Odds here stop at ' + pct(dl.chance) + ', so paying more would not help.' : '';
  }
  function goodwillTxt(m) {
    var W = { usdot: 'USDOT', board: 'board', states: 'states' }, ks = Object.keys(m);
    return ks.length ? ' Goodwill: ' + ks.map(function (k) { return W[k] + ' +' + m[k]; }).join(', ') + '.' : '';
  }
  function financeSel(k, total) {
    var L = D.finance.lease, v = finSel['pay-' + k] || 'cash';
    return '<p class="small"><select id="pay-' + k + '" data-finsel="pay-' + k + '"><option value="cash"' + (v === 'cash' ? ' selected' : '') + '>Pay cash: ' + M(total * D.orderRules.depositShare) + ' deposit, the rest on delivery</option><option value="lease"' + (v === 'lease' ? ' selected' : '') + '>Operating lease: ' + M(total * L.upfront) + ' up front, then about ' + M(total * L.rateQ) + ' a quarter once all units arrive</option></select>' + (v === 'lease' ? ' Lease payments count as operating costs and continue for the rest of the game.' : '') + '</p>';
  }
  // keep old equipment in service when new units arrive, pool by pool
  // pools whose parts are now managed separately (Amfleet I and each Airo type; Chargers and P42s) get a row per part
  // group under the pool's row; condition, overhauls and cannibalizing stay shared by the whole pool
  function poolSubRows(s, id) {
    var pl = s.pools[id], groups = [];
    var grp = function (name, parts, cov) { var u = E.sum(parts, function (pt) { return pt.units; }), cars = E.sum(parts, function (pt) { return pt.units * (pt.unitsPerSet || 1); }), on = E.sum(parts, function (pt) { return Math.max(0, (pt.target || 0) - pt.units); }); if (u <= 0 && on <= 0) return; groups.push({ name: name, parts: parts, units: u, cars: cars, onOrder: on, cov: cov }); };
    if (id === 'amfleet1' && D.airo) {
      var AP = E.airoPlan(s, lv), X = D.airo, airoReady = 0;
      Object.keys(X.types).forEach(function (k) { var y = AP.types[k]; airoReady += Math.min(y.want, y.ready); });
      var other = pl.parts.filter(function (pt) { return !pt.airoType; });
      var need = E.sum(Object.keys(AP.routes), function (rid) { return AP.routes[rid].need * (1 - AP.routes[rid].share); }) + E.sum(state.routes.filter(function (r) { return r.active && !r.suspended && r.pools.indexOf('amfleet1') >= 0 && (X.exclude || []).indexOf(r.id) >= 0; }), function (r) { return (+(lv.routes[r.id] || {}).rt || 0) * E.cycleDays(r) * E.carsFrom(E.atLevers(state, lv, r), 'amfleet1') * (pl.supply0 || 0) / Math.max(0.01, pl.demand0 || 0); });
      var ready = E.sum(other, function (pt) { return pt.units * (pt.unitsPerSet || 1) * (pt.availNow !== undefined ? pt.availNow : pt.avail); });
      grp('Amfleet I cars' + (other.length > 1 ? ' (and cars bought for new routes)' : ''), other, need > 0 ? { v: ready / need, txt: 'of the trips not on Airo' } : null);
      Object.keys(X.types).forEach(function (k) { var y = AP.types[k]; grp('Airo: ' + X.types[k].name, pl.parts.filter(function (pt) { return pt.airoType === k; }), y.want > 0 ? { v: y.ready / y.want, txt: 'of the trips that ask for it' } : null); });
    } else if (id === 'dieselLoco') {
      var LP = E.locoPlan(s, lv);
      ['alc42', 'p42'].forEach(function (k) { grp(k === 'alc42' ? 'Chargers (ALC-42 and other new diesels)' : 'P42 Genesis', pl.parts.filter(function (pt) { return (pt.id === 'p42' ? 'p42' : 'alc42') === k; }), LP && LP.want[k] > 0 ? { v: LP.types[k].units / LP.want[k], txt: 'of the routes that ask for them' } : null); });
    } else if (id === 'amfleet2') {
      // the Amfleet IIs, then each kind of car that replaces them (follow-on orders of a kind count together)
      var kinds = [], byKind = {};
      pl.parts.forEach(function (pt) { var k = pt.id === 'amfleet2' ? 'Amfleet II coaches' : /^(nr|trips)-/.test(pt.id) ? 'Coaches bought for added routes' : pt.name.replace(/ \(order \d+\)$/, ''); if (!byKind[k]) { byKind[k] = []; kinds.push(k); } byKind[k].push(pt); });
      kinds.forEach(function (k) { grp(k, byKind[k]); });
    } else if (id === 'vlSleeper' || id === 'vlSupport') {
      // the base fleet is one line in the game: split it by the numbers built (the oldest cars leave first)
      var base = pl.parts.filter(function (pt) { return pt.id === id; })[0], part = function (n, dAge) { var x = E.clone(base); x.units = n; x.target = 0; x.age = Math.max(0, base.age + dAge); return x; };
      if (id === 'vlSleeper') {
        var v2 = Math.min(25, base.units);
        grp('Viewliner I sleepers', [part(base.units - v2, 11)]); grp('Viewliner II sleepers', [part(v2, -15)]);
        grp('Sleepers ordered since', pl.parts.filter(function (pt) { return pt !== base; }));
      } else {
        var bg = Math.round(base.units * 70 / 105), dm = Math.round(base.units * 10 / 105), kind = function (pt) { return pt === base ? '' : /Diner/.test(pt.id) ? 'd' : /Bag/.test(pt.id) ? 'b' : 'm'; }, of = function (k) { return pl.parts.filter(function (pt) { return kind(pt) === k; }); };
        grp('Diners', [part(base.units - bg - dm, 0)].concat(of('d'))); grp('Baggage cars', [part(bg, 0)].concat(of('b'))); grp('Baggage-dorms', [part(dm, 0)]);
        grp('Mixed orders of diners and baggage cars', of('m'));
      }
    } else return '';
    if (groups.length < 2) return '';
    return groups.map(function (g) {
      var age = g.cars > 0 ? E.sum(g.parts, function (pt) { return pt.units * (pt.unitsPerSet || 1) * (pt.age || 0); }) / g.cars : null;
      var av = g.cars > 0 ? E.sum(g.parts, function (pt) { return pt.units * (pt.unitsPerSet || 1) * (pt.availNow !== undefined ? pt.availNow : pt.avail); }) / g.cars : null;
      var setsWord = g.parts.some(function (pt) { return pt.unitsPerSet > 1; }) ? ' sets (' + Math.round(g.cars) + ' car-equivalents)' : '';
      return '<tr class="small"><td style="padding-left:1.6em">' + esc(g.name) + (g.onOrder > 0 ? ' <span class="muted">' + Math.round(g.onOrder) + ' on order</span>' : '') + '</td><td>' + Math.round(g.units) + '<span class="muted">' + esc(setsWord) + '</span></td><td>' + (age !== null ? age.toFixed(0) : '') + '</td><td class="muted">shared</td><td>' + (av !== null ? pct(av) : '—') + '</td><td' + (g.cars > 0 && g.cov && g.cov.v < 0.999 ? ' class="bad"' : '') + '>' + (g.cars <= 0 ? '<span class="muted">none delivered yet</span>' : g.cov ? pct(Math.min(1.5, g.cov.v)) + ' <span class="muted">' + esc(g.cov.txt) + '</span>' : '<span class="muted">—</span>') + '</td><td class="muted" colspan="2">overhauls shared with the pool</td></tr>';
    }).join('');
  }
  // which type of Airo set each Amfleet I/Airo route runs
  function airoPanel(s) {
    var X = D.airo, AP = X && E.airoPlan(s, lv); if (!AP) return '';
    var T = AP.types, ids = Object.keys(AP.routes);
    if (!ids.length) return '';
    var out = '<h3>Airo sets by Eastern route</h3><div class="card"><p class="small" style="white-space:normal">Airo comes in four types, each ordered separately on the Equipment management tab. Each eastern route on the Amfleet I and Airo pool runs one type (Amtrak has no plan to run Airo on the Gulf Coast\'s Mardi Gras Service, which stays on Amfleet cars); that type\'s sets cover the routes that ask for it until they run out, and the rest of those trips stay on Amfleet I cars. A dual-mode set runs under wire on the NEC and on diesel beyond it, so a route that leaves the NEC (Virginia trains at Washington, the Vermonter at New Haven, the Pennsylvanian at Harrisburg) skips today\'s engine change and gets faster. A diesel-battery set skips it too: it stays on diesel and uses its battery in the Penn Station tunnels (a game assumption; Amtrak plans battery sets only for the Empire routes). Empire trains reach Penn Station through a third-rail tunnel, which today\'s locomotives and the battery sets can run but other types cannot: they would need an engine change at Croton-Harmon.</p>';
    out += '<table><tr><th style="text-align:left">Type</th><th>Sets</th><th>On order</th><th>Asked for (car-equivalents)</th><th>Covers</th></tr>' + Object.keys(X.types).map(function (k) {
      var y = T[k];
      return '<tr><td style="text-align:left">' + esc(X.types[k].name) + ' <span class="small muted">' + esc(X.types[k].what) + '</span></td><td>' + Math.round(y.sets) + '</td><td>' + Math.round(y.onOrder) + '</td><td>' + y.want.toFixed(0) + ' of ' + y.ready.toFixed(0) + ' ready</td><td class="' + (y.want > 0 && y.cover < 0.999 ? 'bad' : '') + '">' + (y.want > 0 ? (y.ready > 0 ? pct(y.cover) + ' of trips' : 'none yet') : '—') + '</td></tr>';
    }).join('') + '</table>';
    out += '<table><tr><th style="text-align:left">Route</th><th style="text-align:left">Runs</th><th style="text-align:left">Airo type</th><th>Trips on Airo</th><th style="text-align:left">Effect</th></tr>';
    ids.forEach(function (id) {
      var b = AP.routes[id], r = routeById(id); if (!r) return;
      var sel = '<select data-airo="' + id + '">' + Object.keys(X.types).map(function (k) { var f = X.fit[b.cls.cls][k]; return '<option value="' + k + '"' + (b.type === k ? ' selected' : '') + (f === 'no' ? ' disabled' : '') + '>' + esc(X.types[k].short) + (f === 'no' ? ' (cannot run)' : f === 'change' && b.cls.min ? ' (engine change)' : '') + '</option>'; }).join('') + '</select>';
      var fx;
      if (b.fit === 'no') fx = '<span class="bad">cannot run this route</span>';
      else if (b.cls.cls === 'branch') fx = b.fit === 'native' ? 'no engine change at ' + esc(b.cls.at) + ': about ' + b.cls.min + ' minutes faster' + (b.share < 0.999 ? ' on Airo trips' : '') : 'engine change at ' + esc(b.cls.at) + ', as today';
      else if (b.cls.cls === 'tunnel') fx = b.fit === 'native' ? 'through the tunnel to Penn Station, as today' : '<span class="bad">engine change at ' + esc(b.cls.at) + ': about ' + b.cls.min + ' minutes slower' + (b.share < 0.999 ? ' on Airo trips' : '') + '</span>';
      else fx = '<span class="muted">no engine change either way</span>';
      if (b.time) fx += ' <span class="small muted">(riders ' + (b.time < 0 ? '+' : '−') + (Math.abs(b.time) * RW.data.params.elasticity.tripTime[r.line] * 100).toFixed(1) + '%)</span>';
      out += '<tr><td style="text-align:left">' + esc(id === 'ner' ? 'Northeast Regional core' : r.name) + '</td><td class="small" style="text-align:left;white-space:normal">' + esc(X.classes[b.cls.cls]) + '</td><td style="text-align:left">' + sel + '</td><td>' + (b.fit === 'no' ? '—' : pct(b.share)) + '</td><td class="small" style="text-align:left;white-space:normal">' + fx + '</td></tr>';
    });
    return out + '</table><p class="cite">Types, routes and dates from Amtrak\'s plans as reported (' + (D.sources['airo-types'] ? '<a href="' + esc(D.sources['airo-types'].url) + '" target="_blank" rel="noopener">Amtrak Airo</a>' : 'Amtrak Airo') + '). Engine-change minutes and prices other than the dual-mode sets\' are game estimates.</p></div>';
  }
  // diesel Airo sets lent to the Cascades, which otherwise has only Washington's own order
  function cascPanel(s) {
    var c = E.cascSets(s), r = routeById('cascades'); if (!r || !r.active) return '';
    var max = c.on + c.free, v = E.clamp(lv.cascSets === undefined || lv.cascSets === null ? c.on : +lv.cascSets || 0, 0, max), pc = E.poolCheck(s, lv).airo;
    return '<h3>Airo sets on the Cascades</h3><div class="card"><p>Diesel-only Airo sets assigned to the Cascades: <input type="number" id="casc-sets" min="0" max="' + max + '" step="1" value="' + v + '"' + (max ? '' : ' disabled') + ' aria-label="Diesel Airo sets assigned to the Cascades"> of ' + max + ' delivered' + (v !== c.on ? ' <span class="small muted">(' + c.on + ' there now; the move happens when the quarter ends)</span>' : '') + '</p>' +
      '<p class="small">' + (pc ? 'The Cascades has ' + (Math.round(pc.inService * 10) / 10) + ' sets ready for service and its timetable needs ' + (Math.round(pc.needed * 10) / 10) + '. ' : '') + 'It starts with the sets Washington ordered. To run more trains, order diesel-only Airo sets on the Equipment management tab, then assign them here. Sets on the Cascades no longer cover Eastern routes; lower the number to bring them back.</p></div>';
  }
  // which diesels each route asks for: Chargers, P42s or whatever is free
  function locoPanel(s) {
    var LP = E.locoPlan(s, lv); if (!LP) return '';
    var T = LP.types, rs = s.routes.filter(function (r) { return r.active && !r.suspended && LP.avail[r.id] !== undefined && LP.need[r.id] >= 0.05; });
    var full = s.routes.filter(function (r) { return r.active && !r.suspended && LP.own[r.id] >= 0.995; });
    if (!rs.length || !(T.p42.units > 0) || !(T.alc42.units > 0)) return '';
    var opts = [['', 'Whatever is free'], ['alc42', 'Chargers (ALC-42)'], ['p42', 'P42 Genesis']];
    var short = function (k) { return LP.got[k] < 0.999 ? ' <span class="bad">only enough for ' + pct(LP.got[k]) + ' of the trips that ask</span>' : ''; };
    var out = '<h3>Locomotives by route</h3><div class="card"><p class="small" style="white-space:normal">The Siemens Chargers (ALC-42) break down less often than the P42 Genesis units they replace: about ' + pct(T.alc42.avail) + ' of Chargers are ready to run against ' + pct(T.p42.avail) + ' of P42s. A route that asks for one type gets it first; routes left on "Whatever is free" take what is left. A route with more reliable locomotives has fewer Amtrak-caused delays: about one to three points of on-time performance between Chargers and P42s. Each new Charger retires a P42, so the choice fades as deliveries finish.</p>';
    out += '<p class="small">Asked for: Chargers ' + LP.want.alc42.toFixed(0) + ' of ' + Math.round(T.alc42.units) + short('alc42') + '; P42s ' + LP.want.p42.toFixed(0) + ' of ' + Math.round(T.p42.units) + short('p42') + '; left for the other routes: ' + Math.round(LP.spare) + ' (' + pct(LP.mixAvail) + ' ready to run). <button class="small" data-locoall="alc42">Chargers on every route</button> <button class="small" data-locoall="">Reset all</button></p>';
    out += '<table><tr><th style="text-align:left">Route</th><th>Locomotives</th><th style="text-align:left">Ask for</th><th>Ready to run</th></tr>';
    rs.forEach(function (r) {
      var x = lv.routes[r.id] || {}, cur = x.loco || '';
      out += '<tr><td style="text-align:left">' + esc(r.name) + '</td><td>' + LP.need[r.id].toFixed(1) + '</td><td style="text-align:left"><select data-loco="' + r.id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (cur === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></td><td>' + pct(LP.avail[r.id]) + '</td></tr>';
    });
    out += '</table>' + (full.length ? '<p class="small">Run entirely by Airo sets, which have their own engines: ' + esc(full.map(function (r) { return r.name; }).join(', ')) + '.</p>' : '');
    return out + '<p class="cite">Availability by type is a game estimate. Amtrak says the ALC-42s now run more miles between service interruptions than the P42s but has not published the figures. ' + (D.sources['alc42-reliability'] ? '<a href="' + esc(D.sources['alc42-reliability'].url) + '" target="_blank" rel="noopener">Railfan &amp; Railroad, Feb. 2024</a>' : '') + '</p></div>';
  }
  function keepOldPanel(s) {
    var K = D.orderRules.keepOld, kept = s.keptOld || {};
    var rows = [];
    var a1 = s.pools.acela1, A1 = RW.data.params.fleet.acela1;
    if (a1 && a1.parts[0].units > 0) {
      var ak = s.acela1Kept || 0;
      rows.push('<tr><td>Acela I sets</td><td>' + a1.parts[0].units + '</td><td>' + (ak || '—') + '</td><td><input type="number" step="1" min="0" max="5" data-keep="1" value="' + (lv.acela1Keep || 0) + '"> of up to 5</td><td class="small muted">' + Mk(A1.keepCostQ) + ' a set a quarter' + (ak ? ' (' + Mk(ak * A1.keepCostQ) + ' now)' : '') + '</td></tr>');
    }
    Object.keys(K).filter(function (id) { return s.pools[id] && s.pools[id].parts.some(function (pt) { return pt.id === K[id].part && pt.units > 0; }); }).forEach(function (id) {
      var k = K[id], pt = s.pools[id].parts.filter(function (q) { return q.id === k.part; })[0], n = kept[id] || 0, v = lv.keepOld ? lv.keepOld[id] : 0, cap = v === true ? pt.units : Math.round(+v || 0);
      rows.push('<tr><td>' + esc(k.label) + '</td><td>' + pt.units + '</td><td>' + (n || '—') + '</td><td><input type="number" step="1" min="0" max="' + pt.units + '" data-keepold="' + id + '" value="' + cap + '"> of up to ' + pt.units + '</td><td class="small muted">' + Mk(k.costQ) + ' a ' + k.unit + ' a quarter' + (n ? ' (' + Mk(n * k.costQ) + ' now)' : '') + '</td></tr>');
    });
    if (!rows.length) return '';
    return '<h3>Old equipment being replaced</h3><p class="muted small">New equipment retires the units it replaces: Acela I sets go one a quarter once 20 NextGen Acela sets are running, and new Airo sets and Chargers retire Amfleet I cars, Talgo sets and P42s as they arrive. Set how many old units to keep running instead. Kept units add seats or spare locomotives, but they are less reliable, wear their pool faster, need more mechanics and cost extra to maintain. Lower the number and the extra units retire at the end of the quarter; a retired unit cannot come back.</p><div class="card"><table><tr><th>Equipment</th><th>In the fleet</th><th>Kept past retirement</th><th>Units to keep</th><th>Extra upkeep</th></tr>' + rows.join('') + '</table></div>';
  }

  // ---------- connecting buses ----------
  var busSel = {}, busBy = 'train';
  function bK(x) { return x === null || x === undefined ? '—' : Math.abs(x) < 0.0005 ? '$0' : x < 0.995 ? '$' + Math.round(x * 1000) + 'k' : '$' + x.toFixed(x < 10 ? 2 : 1) + 'M'; }
  function bN(x) { return Math.round(x).toLocaleString(); }
  function busTalkOpts(s, b, cr) {
    var BU = RW.buses, T = D.buses.talks, out = [], name = BU.stateName(b.funder);
    var add = function (type, it, label) { if (BU.canTalk(s, type, it)) return; out.push({ type: type, it: it, label: label + ' (' + pct(BU.chance(s, type, it)) + ', ' + T[type].pc + ' PC)' }); };
    if (b.funder !== 'amtrak') {
      var to = +lv.bus[b.id] < b.rt ? +lv.bus[b.id] : Math.max(0, b.rt - 1);
      add('cut', { route: b.id, to: to }, to === 0 ? 'End the route' : 'Cut to ' + to + ' a day');
    }
    add('interline', { route: b.id }, 'Interline: a carrier runs it for the fares');
    add('interline', { route: b.id, guarantee: 1 }, 'Interline, with a revenue promise');
    add('transit', { route: b.id }, 'Local transit partnership');
    add('busOnly', { route: b.id }, 'Open bus-only tickets');
    var st = (D.buses.routes.filter(function (d) { return d.id === b.id; })[0] || {}).state;
    if (st) add('handover', { route: b.id, state: st }, 'Ask ' + BU.stateName(st) + ' to take it over');
    return out;
  }
  function busQueued(type, key) { return lv.initiatives.some(function (it) { return it.type === 'bus_' + type && (it.route === key || it.state === key || it.cand === key); }); }
  VIEWS.buses = function () {
    var s = state, BU = RW.buses, X = D.buses, out = '';
    BU.ensure(s, lv);
    var bs = s.bus, c = BU.calc(s, lv), slots = E.initSlots(s) - lv.initiatives.length, pcLeft = s.pc - E.sum(lv.initiatives, function (i) { return E.initPc(s, i); });
    var canQ = function (pc) { return slots >= 1 && pcLeft >= pc; };
    out += '<h2>Connecting buses</h2><p class="muted">Amtrak Thruway (now "Amtrak Connection") buses carry riders to and from trains: more than 130 routes and about 1.5 million trips in FY2024. The game models about 35 of the busiest and best documented. A state pays the net cost of its buses, as with state trains; Amtrak pays for its own long-distance connections. Buses change train ridership only when you change the bus network. Figures are for this quarter at your settings.</p>';
    // 1. network summary
    var stPay = 0, amPay = 0, nRun = 0, nCover = 0;
    Object.keys(c.states).forEach(function (k) { var st = c.states[k]; stPay += st.statePays || 0; amPay += st.amtrakPays || 0; nRun += st.routes; nCover += st.covering; });
    out += '<div class="card"><table class="text phonecards"><tr class="heads"><th>Routes running</th><th>Bus riders</th><th>Cost</th><th>Bus fares</th><th>States pay</th><th>Amtrak pays</th><th>Cover their cost</th><th>Train riders vs January 2027</th></tr><tr><td data-l="Routes running">' + nRun + '</td><td data-l="Bus riders">' + bN(c.riders) + '</td><td data-l="Cost">' + bK(c.cost) + '</td><td data-l="Bus fares">' + bK(c.fares) + '</td><td data-l="States pay">' + bK(stPay) + '</td><td data-l="Amtrak pays">' + bK(amPay) + '</td><td data-l="Cover their cost">' + nCover + ' of ' + nRun + '</td><td data-l="Train riders vs January 2027" class="' + (c.trainDelta < -0.5 ? 'bad' : c.trainDelta > 0.5 ? 'good' : '') + '">' + (c.trainDelta >= 0 ? '+' : '−') + bN(Math.abs(c.trainDelta)) + '</td></tr></table>';
    out += '<p class="small muted">A route "covers its cost" when its riders\' bus and train fares together pay for it, the test California law uses for its buses (Gov. Code 14035.2). Train fares count the rider\'s whole train trip, so a short, busy bus such as Route 99 can score several times its cost. On interline routes the test uses what the bus costs its carrier to run (an estimate), not just the small top-up the state pays. That is why a route can cover its cost and still cost the state money: only bus fares come off the state\'s bill, the train fares go to the train, and on interline routes the carrier keeps the bus fares too. A lower net cost does leave more room in the state\'s bus budget for other routes. "Amtrak pays" is Amtrak\'s own connections plus any state overrun Amtrak has to cover; changes against January 2027 go into the ancillary line.' + (bs.last ? ' Last quarter the buses changed Amtrak\'s result by ' + (bs.last.amtrakDelta >= 0 ? '+' : '−') + bK(Math.abs(bs.last.amtrakDelta)) + '.' : '') + '</p></div>';
    // queued talks
    var bq = lv.initiatives.map(function (it, i) { return [it, i]; }).filter(function (x) { return /^bus_/.test(x[0].type); });
    if (bq.length) out += '<div class="card"><h3>Bus talks queued this quarter</h3><table>' + bq.map(function (x) { return '<tr><td>' + esc(initLabel(x[0])) + '</td><td><button data-unqueue="' + x[1] + '">Remove</button></td></tr>'; }).join('') + '</table></div>';
    out += '<p class="small">Each talk takes an initiative slot and ' + D.buses.talks.newRoute.pc + ' political capital, half of it returned if the answer is no; answers come when the quarter ends. ' + slots + ' slot' + (slots === 1 ? '' : 's') + ' and ' + Math.floor(pcLeft) + ' political capital left.</p>';
    var moved = bq.length || bs.order.some(function (id) { return lv.bus[id] !== undefined && +lv.bus[id] !== bs.routes[id].rt; });
    out += '<p class="small">Show routes by <select id="bus-by" aria-label="Show routes by"><option value="train"' + (busBy === 'train' ? ' selected' : '') + '>the train they meet</option><option value="state"' + (busBy === 'state' ? ' selected' : '') + '>the state that pays</option></select> <button class="ghost small" id="bus-undo"' + (moved ? '' : ' disabled') + ' title="Put every bus back to last quarter\'s round trips and remove the bus talks you have queued">Undo this quarter\'s bus changes</button></p>';
    out += '<div class="card"><h3>What the limits mean</h3><ul class="small"><li><strong>At most:</strong> twice the route\'s original round trips, or four more if that is higher, and never more than 30. It is this game\'s stand-in for how many buses and drivers a carrier could add.</li><li><strong>At least</strong> (state routes): what the state has agreed to buy. To go lower, ask the state under Talks.</li><li><strong>The state\'s budget:</strong> you can add trips without asking until the state\'s routes together reach it. After that, ask for a bigger budget.</li></ul></div>';
    function budgetAsk(k) {
      var why = RW.buses.canTalk(s, 'budget', { state: k });
      return busQueued('budget', k) ? 'Queued' : why ? '<span class="small muted">' + esc(why) + '</span>' : '<button class="small" data-busbudget="' + k + '"' + (canQ(D.buses.talks.budget.pc) ? '' : ' disabled') + '>Ask for 15% more (' + pct(RW.buses.chance(s, 'budget', { state: k })) + ' chance, ' + D.buses.talks.budget.pc + ' PC)</button>';
    }
    var OWN = '<p class="small">These buses meet long-distance trains, or lie outside any state\'s program, so no state pays for them. On a <strong>ticketing deal</strong>, a bus company runs its own scheduled bus and Amtrak only sells seats on it, so it costs Amtrak nothing and the company keeps the bus fare. The company also sets the schedule, so you cannot change its round trips. On a <strong>contracted</strong> route Amtrak hires the bus and pays what its fares do not cover.</p>';
    // routes that have ended stay in the box of the train (or state) they served, with a way to bring them back
    function endedBuses(ended) {
      if (!ended.length) return '';
      var out = '<h4>Ended routes</h4><table class="text phonecards"><tr class="heads"><th>Bus route</th><th>Paid by</th><th>Round trips a day</th><th>Riders a quarter</th><th>Net to the state</th><th>Covers its cost?</th><th></th></tr>';
      ended.forEach(function (b) {
        var q = RW.buses.restored(s, b.id), why = RW.buses.canTalk(s, 'restore', { route: b.id }), pc = X.talks.restore.pc;
        out += '<tr><td class="name wide">' + esc(b.name) + '</td><td data-l="Paid by">' + esc(RW.buses.stateName(b.funder)) + '</td><td data-l="Round trips a day">' + q.rt + '</td><td data-l="Riders a quarter">' + bN(q.riders) + '</td><td data-l="Net to the state">' + bK(q.net) + '</td><td data-l="Covers its cost?">' + (q.cover === null ? 'no cost' : '<span class="' + (q.cover >= 1 ? 'good' : 'bad') + '">' + pct(q.cover) + '</span>') + '</td><td class="wide">' +
          (busQueued('restore', b.id) ? 'Queued' : why ? '<span class="small muted">' + esc(why) + '</span>' : '<button class="small" data-busback="' + b.id + '"' + (canQ(pc) ? '' : ' disabled') + '>Ask to bring it back (' + pct(RW.buses.chance(s, 'restore', { route: b.id })) + ' chance, ' + pc + ' PC)</button>') + '</td></tr>';
      });
      out += '</table><p class="small muted">A route comes back at its original round trips. Figures are what it would do once its riders have returned, which takes about a year. If the state agrees, it also covers any cost beyond its budget, and Amtrak spends a quarter hiring a carrier.</p>';
      return out;
    }
    // 2. routes, by funder, then by the train they feed; or one box for each state
    var CON = { contracted: 'Contracted', interline: 'Interline', transit: 'Transit partner', ticketing: 'Ticketing deal' };
    var CONT = { contracted: 'A carrier hired by Amtrak, paid by the bus-mile', interline: 'A private carrier runs it for the fares; the funder pays only a small top-up', transit: 'A local transit agency carries Amtrak riders and shares the cost', ticketing: 'The carrier\'s own bus; Amtrak sells through tickets at no cost' };
    var byState = busBy === 'state', groups = byState ? [['', function () { return true; }]] : [['California', function (b) { return b.funder === 'CA'; }], ['Other states', function (b) { return b.funder !== 'CA' && b.funder !== 'amtrak'; }], ['Amtrak\'s own connections', function (b) { return b.funder === 'amtrak'; }]];
    groups.forEach(function (grp) {
      var list = bs.order.map(function (id) { return bs.routes[id]; }).filter(function (b) { return grp[1](b); });
      if (!list.length) return;
      if (grp[0]) out += '<h3>' + grp[0] + '</h3>' + (/^Amtrak/.test(grp[0]) ? OWN : '');
      var boxes = [], boxOf = function (b) { return byState ? b.funder : b.feeds; }; list.forEach(function (b) { if (boxes.indexOf(boxOf(b)) < 0) boxes.push(boxOf(b)); });
      if (byState) boxes.sort(function (a, b) { return (a === 'amtrak') - (b === 'amtrak') || RW.buses.stateName(a).localeCompare(RW.buses.stateName(b)); });
      boxes.forEach(function (tid) {
        var tr = byState ? { name: tid === 'amtrak' ? 'Amtrak\'s own connections' : RW.buses.stateName(tid) } : routeById(tid), all = list.filter(function (b) { return boxOf(b) === tid; }), sub = all.filter(function (b) { return b.status !== 'ended'; }), gone = all.filter(function (b) { return b.status === 'ended'; }), key = 'bus-' + (byState ? 'state' : grp[0].charAt(0)) + '-' + tid;
        var bud = byState && tid !== 'amtrak' ? c.states[tid] : null;
        var tot = { riders: 0, cost: 0, net: 0, dT: 0 }; sub.forEach(function (b) { var q = c.routes[b.id]; tot.riders += q.riders; tot.cost += q.cost; tot.net += q.net; tot.dT += q.dTrain; });
        out += '<details class="segbox" data-keep="' + key + '"' + (keepOpen[key] ? ' open' : '') + '><summary><strong>' + esc(tr ? tr.name : tid) + '</strong><span class="small muted">' + sub.length + ' bus route' + (sub.length === 1 ? '' : 's') + (gone.length ? ', ' + gone.length + ' ended' : '') + ' &middot; ' + bN(tot.riders) + ' riders &middot; cost ' + bK(tot.cost) + (bud ? ' &middot; <span class="' + (bud.over > 0.0005 ? 'bad' : '') + '">state pays ' + bK(bud.net) + ' of its ' + bK(bud.budgetQ) + ' quarterly budget</span>' : ' &middot; net to ' + (tid === 'amtrak' ? 'Amtrak ' : 'funders ') + bK(tot.net)) + (Math.abs(tot.dT) >= 1 ? ' &middot; <span class="' + (tot.dT < 0 ? 'bad' : 'good') + '">train riders ' + (tot.dT > 0 ? '+' : '−') + bN(Math.abs(tot.dT)) + '</span>' : '') + '</span></summary>';
        if (byState) out += tid === 'amtrak' ? OWN : '<p class="small">' + budgetAsk(tid) + '</p>';
        if (sub.length) out += '<table class="text bustable phonecards" style="table-layout:fixed;width:100%"><colgroup><col style="width:19%"><col style="width:7%"><col style="width:8%"><col style="width:8%"><col style="width:6%"><col style="width:6%"><col style="width:7%"><col style="width:6%"><col style="width:6%"><col style="width:5%"><col style="width:22%"></colgroup><tr class="heads"><th>Bus route</th><th>' + (byState ? 'Meets' : 'Paid by') + '</th><th>Contract</th><th>Round trips a day</th><th>Riders</th><th>Cost</th><th>Bus fares</th><th title="What the state or Amtrak pays: the cost less the bus fares. Train fares are not taken off, because they go to the train">Net cost to funder</th><th title="Bus and train fares of its riders, against its cost">Covers its cost, with train fares?</th><th>Bus-only tickets</th><th title="Talks with the state (or a carrier) about this route; each takes an initiative slot and political capital">Talks (chance, cost)</th></tr>';
        sub.forEach(function (b) {
          var q = c.routes[b.id], floor = bs.floor[b.id], st = b.status, run = q.running;
          var rtCell = st === 'open' && b.contract === 'ticketing' ? b.rt + '<div class="small muted">set by the bus company</div>' : st === 'open' ? '<input type="number" step="1" min="0" max="' + X.maxRt(b.rt0) + '" data-busrt="' + b.id + '" value="' + lv.bus[b.id] + '"><div class="small muted">' + (b.funder === 'amtrak' ? '' : 'at least ' + (floor !== undefined ? floor : b.rt0) + ', ') + 'at most ' + X.maxRt(b.rt0) + '</div>' : st === 'procure' ? '<span class="small">Hiring a carrier; starts next quarter</span>' : st === 'nobid' ? '<span class="small bad">No carrier bid.</span> ' + (busQueued('retry', b.id) ? '<span class="small">Asking again</span>' : '<button class="small" data-busretry="' + b.id + '"' + (slots >= 1 ? '' : ' disabled') + '>Ask carriers again</button>') : '';
          if (b.suspendUntil !== null && b.suspendUntil > s.turn) rtCell += '<div class="small bad">Suspended this quarter</div>';
          var cov = q.cover, covTip = cov === null ? '' : 'Bus fares ' + bK(q.fares) + ' plus train fares ' + bK(q.trainFares) + ', against ' + bK(q.runCost) + (b.contract === 'interline' ? ' that the bus costs its carrier to run (estimate)' : ' of cost');
          var covCell = q.cost <= 0 ? '<span class="muted">no cost to ' + (b.funder === 'amtrak' ? 'Amtrak' : 'the state') + '</span>' : '<span title="' + esc(covTip) + '" class="' + (cov >= 1 ? 'good' : 'bad') + '">' + pct(cov) + '</span>';
          var opts = st === 'open' ? busTalkOpts(s, b, q) : [], talkCell = '';
          var qd = lv.initiatives.filter(function (it) { return /^bus_/.test(it.type) && it.route === b.id; })[0];
          if (qd) talkCell = '<span class="small">Queued: ' + esc(initLabel(qd)) + '</span>';
          else if (opts.length) talkCell = '<select style="width:100%" data-bustalk="' + b.id + '">' + opts.map(function (o, i) { return '<option value="' + i + '"' + (busSel['t' + b.id] === i ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') + '</select> <button class="small" data-busq="' + b.id + '"' + (canQ(D.buses.talks[(opts[busSel['t' + b.id] || 0] || opts[0]).type].pc) ? '' : ' disabled') + '>Ask</button>';
          out += '<tr><td class="name wide" title="' + esc((D.buses.routes.concat(D.buses.candidates).filter(function (d) { return d.id === b.id; })[0] || {}).note || '') + '">' + esc(b.name) + '<div class="small muted">meets the train at ' + esc(b.at) + (b.isNew ? ' &middot; new route' : '') + '</div></td><td data-l="' + (byState ? 'Meets' : 'Paid by') + '">' + esc(byState ? (routeById(b.feeds) || { name: b.feeds }).name : b.contract === 'ticketing' ? 'Its bus company' : RW.buses.stateName(b.funder)) + '</td><td data-l="Contract" title="' + esc(CONT[b.contract]) + '">' + CON[b.contract] + (b.guarantee ? '<div class="small muted">with a revenue promise</div>' : '') + (b.transit && b.contract !== 'transit' ? '<div class="small muted">local transit could run it</div>' : '') + '</td><td data-l="Round trips a day">' + rtCell + '</td><td data-l="Riders">' + (run ? bN(q.riders) : '—') + '</td><td data-l="Cost">' + (run ? bK(q.cost) : '—') + '</td><td data-l="Bus fares">' + (run ? bK(q.fares) + (b.contract === 'interline' || b.contract === 'ticketing' ? '<div class="small muted">kept by the carrier</div>' : '') : '—') + '</td><td data-l="Net cost to funder">' + (run ? bK(q.net) : '—') + '</td><td data-l="Covers its cost, with train fares?">' + (run ? covCell : '—') + '</td><td data-l="Bus-only tickets">' + (b.busOnly ? 'Yes' : 'No') + '</td><td class="wide" data-l="Talks (chance, cost)" style="white-space:normal">' + talkCell + '</td></tr>';
        });
        if (sub.length) out += '</table>';
        out += endedBuses(gone) + '</details>';
      });
    });
    // routes a local transit agency could take on, in one list
    var tr = bs.order.map(function (id) { return bs.routes[id]; }).filter(function (b) { return b.transit && b.contract !== 'transit' && b.status === 'open'; });
    out += '<details class="segbox" data-keep="bus-transit"' + (keepOpen['bus-transit'] ? ' open' : '') + '><summary><strong>Routes a local transit partner could run</strong><span class="small muted">' + (tr.length ? tr.length + ' route' + (tr.length === 1 ? '' : 's') : 'none left') + '</span></summary>' +
      '<p class="small">A local transit agency carries Amtrak riders along with its own and pays part of the cost, so the funder pays less. Only corridors where an agency already runs qualify.</p>' +
      (tr.length ? '<table class="text phonecards"><tr class="heads"><th>Bus route</th><th>Meets</th><th>Paid by</th><th>Net cost now</th><th></th></tr>' + tr.map(function (b) {
        var it = { route: b.id }, why = BU.canTalk(s, 'transit', it), busy = lv.initiatives.some(function (i) { return /^bus_/.test(i.type) && i.route === b.id; }), T = X.talks.transit;
        return '<tr><td class="name wide">' + esc(b.name) + '</td><td data-l="Meets">' + esc((routeById(b.feeds) || { name: b.feeds }).name) + '</td><td data-l="Paid by">' + esc(BU.stateName(b.funder)) + '</td><td data-l="Net cost now">' + bK((c.routes[b.id] || {}).net) + '</td><td class="wide">' +
          (busy ? '<span class="small">A talk is queued</span>' : why ? '<span class="small muted">' + esc(why) + '</span>' : '<button class="small" data-bustransit="' + b.id + '"' + (canQ(T.pc) ? '' : ' disabled') + '>Ask (' + pct(BU.chance(s, 'transit', it)) + ' chance, ' + T.pc + ' PC)</button>') + '</td></tr>';
      }).join('') + '</table>' : '') + '</details>';
    // 3. state deals
    out += '<h3>State bus budgets</h3><div class="card"><table class="phonecards"><tr class="heads"><th>State</th><th>Bus budget a year</th><th>Net cost this quarter</th><th>Of the budget</th><th>Routes covering their cost</th><th></th></tr>';
    Object.keys(bs.budgets).forEach(function (k) {
      var st = c.states[k] || { net: 0, routes: 0, covering: 0, budgetQ: bs.budgets[k] / 4 * s.costIndex / bs.ci0 }, use = st.budgetQ > 0 ? st.net / st.budgetQ : 0;
      var act = budgetAsk(k);
      out += '<tr><td class="name wide" title="Pays ' + esc((X.states[k] || {}).via || '') + '">' + esc(RW.buses.stateName(k)) + '</td><td data-l="Bus budget a year">' + bK(bs.budgets[k] * s.costIndex / bs.ci0) + '</td><td data-l="Net cost this quarter">' + bK(st.net) + '</td><td data-l="Of the budget" class="' + (use > 1 ? 'bad' : '') + '">' + pct(use) + '</td><td data-l="Routes covering their cost">' + st.covering + ' of ' + st.routes + '</td><td class="wide">' + act + '</td></tr>';
    });
    out += '</table><p class="small muted">Budgets are the net cost (cost less bus fares) a state will pay, and rise with costs. You can add trips without asking while a state stays within its budget; cuts below what a state has agreed to need its agreement. Your standing with the states (' + Math.round(s.meters.states) + ') sets the odds.</p></div>';
    // 4. new routes
    out += '<h3>New routes</h3><p class="small">Each route is marked as one that has run before, one somebody has proposed or studied, or this game\'s own idea. Corridor routes are grouped by region and paid for by a state; buses that feed long-distance trains are paid for by Amtrak. A state route needs the state to agree to pay; a route Amtrak pays for needs no talks but its riders must be train passengers (49 U.S.C. 24305). Amtrak then hires a carrier, which takes a quarter. Riders build up over a year and can come in up to 30% above or below the forecast.</p>';
    X.regions.forEach(function (rg) {
    var open = X.candidates.filter(function (d) { return d.region === rg[0] && (!bs.routes[d.id] || bs.routes[d.id].status === 'nobid'); });
    if (!open.length) return;
    var rkey = 'busnew-' + rg[0], queued = open.filter(function (d) { return busQueued('newRoute', d.id); }).length;
    out += '<details class="segbox" data-keep="' + rkey + '"' + (keepOpen[rkey] ? ' open' : '') + '><summary><strong>' + esc(rg[1]) + '</strong><span class="small muted">' + open.length + ' possible route' + (open.length === 1 ? '' : 's') + (queued ? ' &middot; ' + queued + ' queued' : '') + '</span></summary><div class="grid">';
    open.forEach(function (d) {
      var rt = E.clamp(Math.round(+(busSel['r' + d.id] || d.rt)), 1, X.maxRt(d.rt)), ct = busSel['c' + d.id] || d.contract;
      if (ct === 'ticketing') rt = d.rt;
      var cts = ['contracted', 'interline'].concat(d.transit ? ['transit'] : []); if (cts.indexOf(d.contract) < 0) cts.unshift(d.contract);
      var f = RW.buses.forecast(s, d, rt, ct), tr = routeById(d.feeds), it = { cand: d.id, rt: rt, contract: ct };
      var why = RW.buses.canTalk(s, 'newRoute', it), pc = D.buses.talks.newRoute.pc;
      out += '<div class="card"><h3>' + esc(d.name) + '</h3><p class="small"><strong>' + esc(X.bases[d.basis]) + '.</strong> ' + esc(d.why) + '</p><p class="small">Feeds the ' + esc(tr ? tr.name : d.feeds) + ' at ' + esc(d.at) + '; ' + d.miles + ' miles; paid by ' + esc(RW.buses.stateName(d.funder)) + '.</p>';
      out += '<p class="small">Round trips a day ' + (ct === 'ticketing' ? rt + ' (set by the bus company)' : '<input type="number" min="1" max="' + X.maxRt(d.rt) + '" step="1" data-buscandrt="' + d.id + '" value="' + rt + '">') + ' Contract <select data-buscandct="' + d.id + '">' + cts.map(function (k) { return '<option value="' + k + '"' + (k === ct ? ' selected' : '') + '>' + CON[k] + '</option>'; }).join('') + '</select></p>';
      out += '<p class="small">Forecast: ' + bN(f.lo) + ' to ' + bN(f.hi) + ' riders a year; cost ' + bK(f.cost) + ' a year, ' + bK(f.netYear) + ' net to ' + esc(RW.buses.stateName(d.funder)) + '; covers ' + (f.cost > 0 ? pct(Math.min(f.cover, 9)) : 'all') + ' of its cost with bus and train fares; about ' + bN(f.train) + ' more train riders a year.</p>';
      out += '<div class="nract">' + (busQueued('newRoute', d.id) ? 'Proposal queued.' : why ? '<span class="small muted">' + esc(why) + '</span>' : '<button data-buscand="' + d.id + '"' + (canQ(pc) ? '' : ' disabled') + '>' + (d.funder === 'amtrak' ? 'Start it (' : 'Propose it to ' + esc(RW.buses.stateName(d.funder)) + ' (' + pct(RW.buses.chance(s, 'newRoute', it)) + ' chance, ') + pc + ' PC)</button>') + '</div></div>';
    });
    out += '</div></details>';
    });
    // 5. how it works
    out += '<div class="card"><h3>How connecting buses work</h3><ul class="small">' +
      '<li><strong>Cost</strong> is bus-miles times the contract rate (about $5.50 a mile plus Amtrak\'s 6.62% management fee on new contracts; each existing route keeps its own rate), rising with costs. Interline routes cost the funder about $0.50 a mile, or $1.00 with a minimum-revenue promise; transit partners pay about 45%.</li>' +
      '<li><strong>Riders</strong> rise with round trips (elasticity ' + X.freqElast + '), with bus-only tickets (+' + pct(X.busOnlyLift) + ') and with the health of the train they feed.</li>' +
      '<li><strong>Train riders.</strong> When a bus route changes, the train it feeds gains or loses riders: the change in bus riders times the share who have no other way to the train (15–25% where local transit runs, up to 70–90% on rural routes).</li>' +
      '<li><strong>Fares.</strong> Connecting train tickets bring in about $' + X.trainFareK.toFixed(2) + ' for each $1 of bus fare (Gold Runner, 2018). That money is already in the train routes\' revenue; it is shown here only for the cost test.</li></ul>' +
      '<p class="cite">Sources: SJJPA Gold Runner Thruway Bus Study (FY2025 costs, riders and bus-miles); California State Rail Plan 2024; state Amtrak agreements (Virginia, Oklahoma, Wisconsin); WSDOT, ODOT and BCAG cost studies; 49 U.S.C. 24305. Routes outside the Gold Runner network use estimated costs and riders; hover over a route for its note.</p></div>';
    return out;
  };

  VIEWS.history = function () {
    var s = state, out = '<h2>Quarter by quarter</h2>';
    if (!s.history.length) return out + '<p class="muted">No quarters played yet.</p>';
    out += '<div class="card"><table><tr><th>Quarter</th><th>Riders</th><th>OTP</th><th>NEC</th><th>State</th><th>LD</th><th>Result</th><th>Plan</th><th>Capital</th><th>SOGR</th><th>Board</th></tr>';
    s.history.forEach(function (h) {
      out += '<tr><td>' + h.label + '</td><td>' + riders(h.riders) + '</td><td>' + h.otp.toFixed(1) + '%</td><td>' + h.lines.NEC.otp.toFixed(0) + '</td><td>' + h.lines.SS.otp.toFixed(0) + '</td><td>' + h.lines.LD.otp.toFixed(0) + '</td><td>' + M(h.result) + '</td><td>' + M(h.plan.result) + '</td><td>' + M(h.capital.total) + '</td><td>' + h.sogr.toFixed(1) + '</td><td>' + h.bc.toFixed(0) + '</td></tr>';
    });
    out += '</table></div>';
    if (s.terms && s.terms.length) {
      out += '<h2>Report card at the end of each term</h2><div class="card"><table><tr><th>Area</th>' + s.terms.map(function (t) { return '<th>Term ' + t.n + ' (' + E.turnInfo(t.turn - 1).label + ')</th>'; }).join('') + '</tr>';
      s.terms[0].card.forEach(function (g, i) { out += '<tr><td>' + g.name + '</td>' + s.terms.map(function (t) { var x = t.card[i]; return '<td>' + (x ? x.value + ' <span class="grade">' + x.grade + '</span>' : '') + '</td>'; }).join('') + '</tr>'; });
      out += '<tr><td>Board confidence</td>' + s.terms.map(function (t) { return '<td>' + t.bc.toFixed(0) + (t.renewed ? ' <span class="small good">would renew</span>' : ' <span class="small bad">would not renew</span>') + '</td>'; }).join('') + '</tr></table></div>';
    }
    out += '<h2>Decisions</h2><ul class="notes">' + s.log.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
    return out;
  };

  // ---------- contact form ----------
  // Messages go to a form-delivery service (RW.data.contact), which forwards them by email. The address lives with
  // the service, never in this page.
  function contactReady() { return !!(D.contact && D.contact.key); }
  function contactForm(px) {
    var out = '<div class="contactform" id="' + px + '-box">';
    if (!contactReady()) return out + '<p class="muted">The feedback form is not connected yet. Please check back soon.</p></div>';
    out += '<p class="small muted">Comments, bug reports and corrections to the data are all welcome. Leave an email address only if you would like a reply; it goes only to the developer.</p>';
    out += '<label>Topic <select id="' + px + '-topic"><option>General feedback</option><option>Bug report</option><option>Data correction</option><option>Idea for the game</option></select></label>';
    out += '<label>Name (optional) <input type="text" id="' + px + '-name" maxlength="100" autocomplete="name"></label>';
    out += '<label>Your email, if you would like a reply (optional) <input type="email" id="' + px + '-email" maxlength="200" autocomplete="email"></label>';
    out += '<label>Message <textarea id="' + px + '-msg" rows="7" maxlength="5000" required></textarea></label>';
    out += '<input type="checkbox" id="' + px + '-bot" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">';
    if (state) out += '<label class="inline"><input type="checkbox" id="' + px + '-ctx" checked> Include my game\'s seed, quarter, difficulty and assists (helps with bug reports)</label>';
    if (state) out += '<p class="small">Ridership model in this game: <strong>' + modelName() + '</strong>. This is sent with your message.</p>';
    out += '<p><button class="primary" id="' + px + '-send">Send</button> <span id="' + px + '-status" class="small" role="status"></span></p>';
    return out + '</div>';
  }
  function modelName() { return state.tripModel ? 'trip model (beta)' : 'traditional model'; }
  function bindContact(px) {
    var btn = document.getElementById(px + '-send'); if (!btn) return;
    function el(k) { return document.getElementById(px + '-' + k); }
    btn.onclick = function () {
      var msg = el('msg').value.trim(), st = el('status');
      if (!msg) { st.textContent = 'Please write a message first.'; st.className = 'small bad'; el('msg').focus(); return; }
      if (el('bot').checked) return;
      var email = el('email').value.trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { st.textContent = 'That email address does not look right. Fix it or leave it blank.'; st.className = 'small bad'; return; }
      var ctx = state ? '\n\n---\nRidership model: ' + modelName() + '.' : '\n\n---\nRidership model: no game in progress.';
      if (state && el('ctx') && el('ctx').checked) {
        var on = A.list.filter(function (a) { return A.on(state, a.id); }).map(function (a) { return a.short; });
        ctx += '\nSeed ' + state.seed + ', ' + (state.over ? 'game over' : state.info.label + ' (' + qLabel(state) + ')') + ', difficulty ' + E.difficultyOf(state).name + (state.endless ? ', endless mode' : '') + ', assists: ' + (on.length ? on.join(', ') : 'none') + '.' + (state.nanLog && state.nanLog.length ? ' Repaired values: ' + state.nanLog.map(function (x) { return 'q' + x.turn + ' ' + x.paths.concat(x.levers || []).join(' ') + (x.n > x.paths.length ? ' (+' + (x.n - x.paths.length) + ')' : ''); }).join('; ') + '.' : '');
      }
      var topic = el('topic').value, name = el('name').value.trim(), C = D.contact, url, body, headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
      if (C.provider === 'formspree') { url = 'https://formspree.io/f/' + encodeURIComponent(C.key); body = { _subject: 'Right of Way: ' + topic, name: name, email: email, topic: topic, message: msg + ctx }; }
      else { url = 'https://api.web3forms.com/submit'; body = { access_key: C.key, subject: 'Right of Way: ' + topic, from_name: name || 'Right of Way player', email: email, topic: topic, message: msg + ctx, botcheck: false }; }
      btn.disabled = true; st.textContent = 'Sending…'; st.className = 'small muted';
      fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.success !== false }; }); })
        .then(function (res) {
          if (res.ok) { document.getElementById(px + '-box').innerHTML = '<p class="good"><strong>Thank you.</strong> Your message was sent.</p>'; }
          else { btn.disabled = false; st.textContent = 'Sorry, the message could not be sent. Please try again in a few minutes.'; st.className = 'small bad'; }
        }).catch(function () { btn.disabled = false; st.textContent = 'Sorry, the message could not be sent. Check your connection and try again.'; st.className = 'small bad'; });
    };
  }
  VIEWS.contact = function () {
    return '<h2>Contact us</h2><p>Questions, comments, bug reports or corrections? Send them here.</p>' + contactForm('ct');
  };

  VIEWS.about = function () {
    var out = '<h2>About the model</h2><p>Right of Way simulates Amtrak route by route, one fiscal quarter at a time. Starting values come from Amtrak and FRA reports; where no public number exists the data files say so and give the estimate\'s reasoning. Coefficients the model assumes live in <code>js/data/params.js</code>.</p>';
    out += '<h3>Connections and competing trains</h3><p>Today\'s ridership already includes people who change trains, so only changes from the starting network count. A new or more frequent route brings riders to the trains it meets, late trains cost their neighbors some of those riders, and two routes between the same places share some riders. The amounts are estimates, tied to the connecting trips FRA reported for FY25. Seats are still counted for each route as a whole, not segment by segment.</p><p>The trip model, a beta option for a new game, goes further: it starts from federal estimates of all travel between about 270 places and lets travelers choose among your trains and connections. Each route is still tied to its real ridership.</p>';
    out += '<h3>Sources</h3><ul class="notes">';
    Object.keys(D.sources).forEach(function (k) { var x = D.sources[k]; if (!x.url) return; out += '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.title) + '</a> <span class="muted small">(opened ' + x.accessed + ')</span></li>'; });
    out += '</ul><h3>What this build leaves out</h3><p>The backcast test against FY2019 to FY2025 results, and new routes beyond the restorations listed. Real institutions appear by name; people are fictional or role-titled.</p><h3>Disclaimer</h3><p>Right of Way is an unofficial fan simulation. It is not affiliated with, endorsed by or sponsored by Amtrak (the National Railroad Passenger Corporation) or any other organization it names. Amtrak and its service names are trademarks of their owners and are used here only to describe the real railroad the game models. Figures marked "est" are game estimates, not official data.</p><p><button id="tips-reset">Show first-game tips again</button></p>';
    return out;
  };

  function viewEnd() {
    var s = state, out = '<h2>' + (ENDNAME[s.over.reason] || 'Game over') + '</h2><p>' + esc(s.over.text) + '</p>';
    if (s.endless) out += '<p><strong>Endless mode:</strong> ' + s.turn + ' quarters served (' + (s.turn / 4).toFixed(1).replace(/\.0$/, '') + ' years), to ' + E.turnInfo(s.turn - 1).label + '.</p>';
    if (s.over.reason === 'renewed') out += '<p><button class="primary" id="btn-endless">Accept a second term and keep playing (endless mode)</button> <span class="small muted">No more contract reviews: you play on until the board fires you, Congress takes over, or you retire.</span></p>';
    out += '<h3>Legacy report card</h3><div class="card"><table><tr><th>Area</th><th>Where you left it</th><th>Grade</th></tr>';
    E.reportCard(s).forEach(function (g) { out += '<tr><td>' + g.name + '</td><td>' + g.value + '</td><td><span class="grade">' + g.grade + '</span></td></tr>'; });
    var used = A.list.filter(function (a) { return s.assistsUsed && s.assistsUsed[a.id]; }).map(function (a) { return a.short; });
    out += '</table><p class="small">Difficulty: ' + E.difficultyOf(s).name + '. Assists used: ' + (used.length ? esc(used.join(', ')) : 'none') + (s.endless ? '. Endless mode' : '') + (s.tripModel ? '. Trip model (beta)' : '') + '. Seed ' + esc(s.seed) + '.</p></div><p><button' + (s.over.reason === 'renewed' ? '' : ' class="primary"') + ' id="btn-again">Play again</button> <button data-goto="history">See the history</button></p>';
    return out;
  }

  // ---------- hover cards ----------
  var HOSTN = { AMTK: 'Amtrak', COMM: 'commuter and state agencies', SHORT: 'regional railroads' };
  function tipRoute(id) {
    var r = state.routes.filter(function (x) { return x.id === id; })[0], info = D.routeInfo[id];
    if (!r || !info) return '';
    var hosts = Object.keys(r.hosts).sort(function (a, b) { return r.hosts[b] - r.hosts[a]; }).map(function (h) { return (HOSTN[h] || h) + ' ' + Math.round(r.hosts[h] * 100) + '%'; }).join(', ');
    var out = '<div class="tiphead">' + esc(r.name) + '</div><div class="tipline">' + info.cities.map(esc).join(' <span class="dot">•</span> ') + '</div><p>' + esc(info.desc) + '</p>';
    out += '<p class="small muted">' + LINE[r.line] + (r.sponsor ? ', sponsored by ' + esc(r.sponsor) : '') + '. About ' + r.miles.toLocaleString() + ' miles. Track: ' + esc(hosts) + '.' + (r.line === 'LD' ? ' Equipment: ' + (r.family === 'bilevel' ? 'Superliner' : r.family === 'airo' ? 'Airo' : 'Amfleet II and Viewliner') + '.' : '') + '</p>';
    return out;
  }
  function tipPool(id) {
    var pl = state.pools[id], info = D.equipInfo[id];
    if (!pl || !info) return '';
    var used = state.routes.filter(function (r) { return r.active && r.pools.indexOf(id) >= 0; }).map(function (r) { return r.name; });
    var out = '<div class="tiphead">' + esc(pl.name) + '</div><div class="tipart">' + RW.art.draw(info.art) + '</div><p>' + esc(info.desc) + '</p>';
    if (used.length) out += '<p class="small muted">Runs on ' + used.length + ' route' + (used.length > 1 ? 's' : '') + ': ' + esc(used.slice(0, 12).join(', ')) + (used.length > 12 ? ' and more' : '') + '.</p>';
    return out + '<p class="small muted">Original drawing; all types are drawn to the same scale.</p>';
  }
  function showTip(html, ev) {
    var t = $('#tip'); if (!html) return;
    t.innerHTML = html; t.hidden = false;
    var w = t.offsetWidth, h = t.offsetHeight, x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + w > window.innerWidth - 8) x = Math.max(8, ev.clientX - w - 14);
    if (y + h > window.innerHeight - 8) y = Math.max(8, ev.clientY - h - 14);
    t.style.left = x + 'px'; t.style.top = y + 'px';
  }
  function hideTip() { $('#tip').hidden = true; }

  // ---------- binding ----------
  // ---------- shared fleet pool warning ----------
  // Run a lever change; if it leaves a fleet pool asking for more cars than it has, say which routes lose
  // seats and offer to undo it.
  function poolChange(fn) {
    var before = E.poolCheck(state, lv), snap = E.clone(lv);
    fn();
    assistRun(true);
    var after = E.poolCheck(state, lv);
    var hit = Object.keys(after).filter(function (id) { return after[id].cover < 0.999 && after[id].cover < before[id].cover - 1e-6; }).map(function (id) { return after[id]; });
    save(); render();
    if (hit.length) showPoolWarn(hit, snap);
  }
  function showPoolWarn(hit, snap) {
    var box = $('#poolwarn'), out = '';
    hit.forEach(function (pc) {
      var short = Math.round((1 - pc.cover) * 100) || 1, loco = /loco/i.test(pc.id);
      var others = pc.routes.slice().sort(function (a, b) { return b.rt * b.cars - a.rt * a.cars; }).map(function (r) { return r.name; });
      out += '<h3>Not enough ' + esc(pc.name) + '</h3><p>This change asks for more ' + (loco ? 'locomotives' : 'cars') + ' from the ' + esc(pc.name) + ' pool than are in service this quarter, about ' + short + '% more. ' +
        (loco ? 'Trains on the routes that share it would be cancelled or delayed for want of power.' : 'Every train that draws on the pool would run about ' + short + '% shorter, so the extra seats come out of the other routes.') + '</p>' +
        '<p class="small">' + pc.routes.length + ' route' + (pc.routes.length === 1 ? '' : 's') + ' share it: ' + esc(others.slice(0, 8).join(', ')) + (others.length > 8 ? ' and ' + (others.length - 8) + ' more' : '') + '.</p>';
    });
    var cn = hit.some(function (pc) { return !/loco/i.test(pc.id); }) ? carNet() : null;
    if (cn) out += '<p class="small">All of this quarter\'s car changes together. ' + carNetText(cn) + '</p>';
    out += '<p class="small muted">To make room, shorten trains on another route that uses the pool, or add cars with stopgap cars, an order or life extension (Equipment management tab).</p>';
    out += '<div class="tourbtns"><button id="pw-keep" class="ghost">Keep the change</button> <button id="pw-undo" class="primary">Undo it</button></div>';
    box.innerHTML = out; box.hidden = false;
    $('#pw-keep').onclick = function () { box.hidden = true; };
    $('#pw-undo').onclick = function () { lv = snap; box.hidden = true; save(); render(); };
  }
  // Spare equipment by pool, in whole cars, sets or locomotives: what is in service this quarter against what the
  // timetable on screen needs. Pools the player cannot shift between routes (Cascades Airo, Acela) are left out; the
  // state-owned fleets are shown because their cars can move among the routes of the same group of states.
  function unitWord(pc, n) { var u = /loco/i.test(pc.unitLabel || '') ? 'locomotive' : /set/i.test(pc.unitLabel || '') ? 'trainset' : 'car'; return u + (Math.abs(Math.round(n)) === 1 ? '' : 's'); }
  function spareCard(only) {
    var pc = E.poolCheck(state, lv), ids = Object.keys(pc).filter(function (id) { return id !== 'airo' && (!only || only.indexOf(id) >= 0); });
    if (!ids.length) return '';
    var out = '<details class="spare" open><summary><strong>Spare equipment this quarter</strong> <span class="small muted">' + ids.map(function (id) { var x = pc[id], n = Math.floor(x.spare + 1e-6); return n < 0 ? '<span class="bad">' + esc(shortPool(x.name)) + ' short ' + -n + '</span>' : esc(shortPool(x.name)) + ' ' + n; }).join(' · ') + '</span></summary>';
    out += '<p class="small muted">Cars in service after maintenance and breakdowns, against what your timetable needs. Spare cars carry no one until you add them to a train, and adding them takes nothing from other routes while any are left. They can lengthen trains on any route that uses the same pool; the Cars box on each route shows how many one more car per train takes, which depends on how many trains a day it runs and how far.</p>';
    out += '<table><tr><th>Pool</th><th>In service</th><th>Timetable needs</th><th>Spare</th><th>Routes that share it</th></tr>';
    ids.forEach(function (id) {
      var x = pc[id], n = Math.floor(x.spare + 1e-6);
      out += '<tr><td><span class="tipname" data-tipp="' + id + '">' + esc(x.name) + '</span></td><td>' + Math.round(x.inService) + '</td><td>' + Math.round(x.needed) + '</td>';
      out += '<td class="' + (n < 0 ? 'bad' : n < 2 ? 'warn' : 'good') + '">' + (n < 0 ? 'short ' + -n : n) + ' ' + unitWord(x, n) + '</td><td class="small" style="white-space:normal;text-align:left">' + x.routes.length + ': ' + esc(x.routes.map(function (r) { return r.name; }).slice(0, 6).join(', ')) + (x.routes.length > 6 ? ' and ' + (x.routes.length - 6) + ' more' : '') + '</td></tr>';
    });
    return out + '</table></details>';
  }
  function shortPool(name) { return name.replace(/ \(.*\)$/, '').replace(' long-distance coaches', '').replace('Viewliner diners and baggage cars', 'Viewliner diners'); }
  // the hover text for a car box: one more car per train here takes this many from the pool
  function carTip(pc, r, poolId) {
    var x = pc[poolId]; if (!x) return '';
    var rt = +(lv.routes[r.id] || {}).rt || 0, k = rt * E.cycleDays(r) * x.perSetDay; if (!(k > 0)) return '';
    var n = Math.floor(x.spare + 1e-6);
    return ' title="One more car per train here takes about ' + Math.max(1, Math.round(k)) + ' ' + unitWord(x, 2) + ' from ' + esc(x.name) + ' (' + (n < 0 ? 'already short ' + -n : n + ' spare') + ')."';
  }
  function poolBanner() {
    var pc = E.poolCheck(state, lv), short = Object.keys(pc).filter(function (id) { return pc[id].cover < 0.999; }).map(function (id) { return pc[id]; });
    var tight = Object.keys(pc).filter(function (id) { return pc[id].cover >= 0.999 && pc[id].cover < 1.02; }).map(function (id) { return pc[id]; });
    if (!short.length && !tight.length) return '';
    return '<div class="poolbar">' + short.map(function (x) { return '<strong>' + esc(x.name) + '</strong> is about ' + (Math.round((1 - x.cover) * 100) || 1) + '% short: trains on its ' + x.routes.length + ' routes run shorter.'; }).join(' ') +
      (tight.length ? ' <span class="muted">No spare ' + tight.map(function (x) { return esc(x.name); }).join(', ') + ': one more car there takes seats from another route.</span>' : '') + ' <span class="muted">See the Fleet tab.</span></div>';
  }
  // cars come out of shared pools, so adding them to one train can shorten others: the riders gained and lost across
  // every route from the car changes made this quarter
  var CARKEYS = ['cars', 'coaches', 'sleepers', 'extra', 'extraType', 'family', 'baseEq', 'cab'];
  function carNet() {
    var was = state.levers && state.levers.routes, base = E.clone(lv), mine = {};
    if (!was) return null;
    Object.keys(base.routes).forEach(function (id) {
      if (!was[id]) return;
      CARKEYS.forEach(function (k) { if (String(base.routes[id][k] || 0) !== String(was[id][k] || 0)) { mine[id] = 1; base.routes[id][k] = was[id][k]; } });
    });
    if (!Object.keys(mine).length) return null;
    var a = E.forecast(state, base), b = E.forecast(state, lv), o = { own: 0, other: 0, net: 0, lose: [] };
    state.routes.forEach(function (r) {
      if (!a[r.id] || !b[r.id]) return;
      var d = b[r.id].riders - a[r.id].riders; o.net += b[r.id].net - a[r.id].net;
      if (mine[r.id]) o.own += d; else { o.other += d; if (d < -50) o.lose.push({ name: r.name, d: d }); }
    });
    o.lose.sort(function (x, y) { return x.d - y.d; });
    return o;
  }
  function carNetText(o) {
    var n = function (v) { return (v < 0 ? '−' : '+') + riders(Math.abs(v)); }, tot = o.own + o.other;
    return 'Riders next quarter: <strong>' + n(o.own) + '</strong> on the routes you changed, <strong>' + n(o.other) + '</strong> on the others, <strong class="' + (tot < 0 ? 'bad' : 'good') + '">' + n(tot) + '</strong> in all; route results ' + (o.net < 0 ? '−' : '+') + M(Math.abs(o.net)) + '.' +
      (o.lose.length ? ' Losing most: ' + esc(o.lose.slice(0, 3).map(function (x) { return x.name + ' (' + n(x.d) + ')'; }).join(', ')) + '.' : '');
  }
  function carNetBar() {
    var o = carNet(); if (!o) return '';
    return '<div class="poolbar" id="carnet"><strong>This quarter\'s car changes.</strong> ' + carNetText(o) + (o.own + o.other < -500 ? ' <span class="muted">These cars earn more riders where they were.</span>' : '') + '</div>';
  }
  function num(el) { var v = parseFloat(el.value); return isNaN(v) ? 0 : v; }
  function bind() {
    var main = $('#main');
    hideTip();
    var nm = main.querySelector('.netmap'); if (nm) RW.map.mount(nm, state, lv, function (t) { tab = t; render(); window.scrollTo(0, 0); });
    main.querySelectorAll('[data-tipr]').forEach(function (el) { el.addEventListener('mouseenter', function (e) { showTip(tipRoute(el.dataset.tipr), e); }); el.addEventListener('mouseleave', hideTip); });
    main.querySelectorAll('[data-tipp]').forEach(function (el) { el.addEventListener('mouseenter', function (e) { showTip(tipPool(el.dataset.tipp), e); }); el.addEventListener('mouseleave', hideTip); });
    main.querySelectorAll('[data-ev]').forEach(function (el) { el.addEventListener('change', function () { state.inbox[+el.dataset.ev].choice = +el.value; save(); render(); }); });
    main.querySelectorAll('[data-rfare]').forEach(function (el) { el.addEventListener('change', function () { lv.routes[el.dataset.rfare].fare = E.clamp(num(el), D.params.fareMin, D.params.fareMax); if (A.on(state, 'yield')) markMine('fare:' + el.dataset.rfare); save(); render(); }); });
    main.querySelectorAll('[data-linefare]').forEach(function (el) { el.addEventListener('change', function () { if (el.value === '') return; var v = E.clamp(num(el), D.params.fareMin, D.params.fareMax); state.routes.forEach(function (r) { if (r.line === el.dataset.linefare && lv.routes[r.id]) { lv.routes[r.id].fare = v; if (A.on(state, 'yield')) markMine('fare:' + r.id); } }); save(); render(); }); });
    main.querySelectorAll('[data-rt]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.rt].rt = E.clamp(num(el), 0, 40); }); }); });
    main.querySelectorAll('[data-pad]').forEach(function (el) { el.addEventListener('change', function () { lv.routes[el.dataset.pad].pad = E.clamp(num(el), -5, 10); save(); render(); }); });
    main.querySelectorAll('[data-cars]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.cars].cars = E.clamp(Math.round(num(el)), 2, 20); if (A.on(state, 'inventory')) markMine('cars:' + el.dataset.cars); }); }); });
    main.querySelectorAll('[data-oh]').forEach(function (el) { el.addEventListener('change', function () { lv.overhaul[el.dataset.oh] = el.value; if (A.on(state, 'maint')) markMine('overhaul:' + el.dataset.oh); save(); render(); }); });
    main.querySelectorAll('[data-can]').forEach(function (el) { el.addEventListener('change', function () { lv.cannibal[el.dataset.can] = el.checked; save(); }); });
    main.querySelectorAll('[data-keep]').forEach(function (el) { el.addEventListener('change', function () { lv.acela1Keep = E.clamp(Math.round(num(el)), 0, 5); save(); }); });
    main.querySelectorAll('[data-pace]').forEach(function (el) { el.addEventListener('change', function () { lv.acceptPace = el.value; save(); }); });
    main.querySelectorAll('[data-hire]').forEach(function (el) { el.addEventListener('change', function () { lv.hiring[el.dataset.hire] = E.clamp(Math.round(num(el)), 0, E.hireCap(state, el.dataset.hire)); if (A.on(state, 'crews')) markMine('hiring:' + el.dataset.hire); save(); render(); }); });
    main.querySelectorAll('[data-otcap]').forEach(function (el) { el.addEventListener('change', function () { lv.otCap = E.clamp(num(el), 0, 20) / 100; save(); }); });
    main.querySelectorAll('[data-outage]').forEach(function (el) { el.addEventListener('change', function () { lv.outage = el.value; save(); }); });
    main.querySelectorAll('[data-cpace]').forEach(function (el) { el.addEventListener('change', function () { lv.capitalPace = el.value; save(); }); });
    main.querySelectorAll('[data-split]').forEach(function (el) { el.addEventListener('change', function () { lv.capitalSplit[el.dataset.split] = E.clamp(Math.round(num(el)), 0, 100); save(); render(); }); });
    main.querySelectorAll('[data-mega]').forEach(function (el) { el.addEventListener('change', function () { lv.megaPace[el.dataset.mega] = el.value; save(); }); });
    main.querySelectorAll('[data-necx]').forEach(function (el) { el.addEventListener('change', function () { lv.necExtra = lv.necExtra || { amt: 0, use: 'sogr' }; if (el.dataset.necx === 'amt') lv.necExtra.amt = E.clamp(num(el), 0, RW.data.params.necExtra.maxQ); else lv.necExtra.use = el.value; save(); render(); }); });
    main.querySelectorAll('[data-govfocus]').forEach(function (el) { el.addEventListener('change', function () { lv.govFocus = el.value; save(); render(); }); });
    main.querySelectorAll('[data-govspend]').forEach(function (el) { el.addEventListener('change', function () { lv.govSpend = E.clamp(num(el), 0, RW.data.params.govAffairs.maxQ); save(); render(); }); });
    main.querySelectorAll('[data-inc]').forEach(function (el) { el.addEventListener('change', function () { lv.incentives[el.dataset.inc] = E.clamp(num(el), 0, 30); save(); render(); }); });
    main.querySelectorAll('[data-trueup]').forEach(function (el) { el.addEventListener('change', function () { lv.trueUp = el.value; save(); }); });
    main.querySelectorAll('[data-queue]').forEach(function (el) { el.addEventListener('click', function () {
      var it = { type: el.dataset.queue };
      if (it.type === 'stb') { var sel = $('#stb-host'); if (!sel || !sel.value) return; it.host = sel.value; if (lv.initiatives.some(function (i) { return i.type === 'stb' && i.host === it.host; })) return; }
      if (it.type === 'capacity') { if (!capSel.route) return; it.route = capSel.route; it.add = capSel.add; it.offer = capSel.offer || 0; capSel = { sort: capSel.sort }; }
      if (it.type === 'necProject') { if (!$('#np-id') || !$('#np-id').value) return; it.project = $('#np-id').value; }
      if (it.type === 'ldCut') { if (!$('#ldcut-route')) return; it.route = $('#ldcut-route').value; it.option = $('#ldcut-opt').value; }
      if (it.type === 'chiFla') { if (!$('#chifla-to')) return; it.to = $('#chifla-to').value; }
      if (it.type === 'ldRestore') { if (!$('#ldres-route')) return; it.route = $('#ldres-route').value; }
      if (it.type === 'order') { if (!$('#order-kind') || !$('#order-kind').value) return; it.kind = $('#order-kind').value; it.tranches = E.clamp(Math.round(num($('#order-n'))) || 1, 1, D.orders[it.kind].maxTranches || 1); if (D.orders[it.kind].mix) { var om = (ordSel.mix || {})[it.kind]; if (!om || E.sum(Object.keys(om), function (k) { return om[k]; }) !== D.orders[it.kind].mix.total) return; it.mix = E.clone(om); } ordSel = {}; }
      if (it.type === 'order' || it.type === 'stateCarsCo' || it.type === 'stateCarsFull') { var pay = $('#pay-' + it.type); it.finance = pay && pay.value === 'lease' ? 'lease' : 'cash'; delete finSel['pay-' + it.type]; }
      if (it.type === 'reprogram') { var rs = $('#fin-reprogram'); if (!rs) return; it.amount = +rs.value; delete finSel.reprogram; }
      if (it.type === 'realEstate') { if (!$('#re-prop')) return; it.property = $('#re-prop').value; it.deal = $('#re-deal').value === 'lease' ? 'lease' : 'sell'; delete finSel.reProp; if (lv.initiatives.some(function (i) { return i.type === 'realEstate' && i.property === it.property; })) return; }
      if (it.type === 'bond' || it.type === 'rrif') { var fs = $('#fin-' + it.type); if (!fs) return; it.amount = +fs.value; delete finSel[it.type]; }
      if (it.type === 'lifeExt') { if (!$('#le-pool') || !$('#le-pool').value) return; it.pool = $('#le-pool').value; if (lv.initiatives.some(function (i) { return i.type === 'lifeExt' && i.pool === it.pool; })) return; }
      if (it.type === 'stateCarsCo' || it.type === 'stateCarsFull') { var sel = $('#sc-n-' + it.type); if (!sel) return; it.tranches = E.clamp(Math.round(num(sel)) || 1, 1, D.orders.stateCars.maxTranches); var sm = scSel['mix' + it.type], sX = D.orders.stateCars.mix; if (sm) { if (E.sum(sX.types, function (t) { return sm[t.k]; }) !== sX.total) return; it.mix = E.clone(sm); } scSel = {}; }
      if (it.type === 'excursion') { if (!$('#ex-train')) return; it.train = $('#ex-train').value; delete finSel.exTrain; }
      if (it.type === 'naming') { if (!$('#name-station')) return; it.station = $('#name-station').value; }
      if (it.type === 'hsr') { if (!$('#hsr-seg')) return; it.segment = $('#hsr-seg').value; delete finSel.hsrSeg; }
      if (it.type === 'rideAlong') { if (!$('#ride-route')) return; it.route = $('#ride-route').value; }
      if (it.type === 'dome') { if (!$('#dome-route') || !$('#dome-route').value) return; it.route = $('#dome-route').value; }
      if (it.type === 'orderExtend') { if (!$('#ox-kind')) return; it.kind = $('#ox-kind').value; it.tranches = Math.max(1, Math.round(num($('#ox-n'))) || 1); if (D.orders[it.kind].mix) { var xm = (ordSel.xmix || {})[it.kind]; if (!xm || E.sum(Object.keys(xm), function (k) { return xm[k]; }) !== D.orders[it.kind].mix.total) return; it.mix = E.clone(xm); } delete ordSel.xkind; delete ordSel.xn; if (ordSel.xmix) delete ordSel.xmix[it.kind]; }
      if (it.type === 'acelaLengthen') { if (!$('#al-sets')) return; it.sets = E.clamp(Math.round(num($('#al-sets'))), 1, +$('#al-sets').max || 1); }
      if (it.type === 'lineExpand') { if (!$('#line-id') || !$('#line-id').value) return; it.line = $('#line-id').value; }
      if (it.type === 'necTransfer') { if (!$('#nt-amt')) return; it.amount = +$('#nt-amt').value; }
      if (it.type === 'sleeperRefresh') { if (!$('#sr-fam')) return; it.family = $('#sr-fam').value; }
      if (it.type === 'ldState') { if (!$('#lds-route')) return; it.route = $('#lds-route').value; }
      if (it.type === 'hire') { if (!$('#hire-role') || !$('#hire-role').value) return; it.role = $('#hire-role').value; }
      if (it.type === 'stopgap') { it.pool = $('#sg-pool').value; it.kind = $('#sg-kind').value; it.cars = E.clamp(Math.round(num($('#sg-cars'))), 1, +$('#sg-cars').max || D.stopgap.kinds[it.kind].maxCars); sgSel = { pool: it.pool, kind: it.kind, cars: it.cars }; }
      lv.initiatives.push(it); save(); render();
    }); });
    main.querySelectorAll('[data-nrq]').forEach(function (el) { el.addEventListener('click', function () {
      var it = { type: el.dataset.nrq, project: el.dataset.nrp };
      if (nrQueued(it.type, it.project)) return;
      if (it.type === 'nrHost') it.offer = nrSel['o' + it.project] ? 1 : 0;
      if (it.type === 'nrFund') it.share = +(nrSel['f' + it.project] || 0);
      lv.initiatives.push(it); save(); render();
    }); });
    main.querySelectorAll('[data-nrsel]').forEach(function (el) { el.addEventListener('change', function () { nrSel[el.dataset.nrsel] = +el.value; render(); }); });
    main.querySelectorAll('[data-finsel]').forEach(function (el) { el.addEventListener('change', function () { finSel[el.dataset.finsel] = /^pay-|^reProp$|^exTrain$|^hsrSeg$/.test(el.dataset.finsel) ? el.value : +el.value; render(); }); });
    main.querySelectorAll('[data-scsel]').forEach(function (el) { el.addEventListener('change', function () { scSel[el.dataset.scsel] = +el.value; render(); }); });
    main.querySelectorAll('[data-scmix]').forEach(function (el) { el.addEventListener('change', function () { var k = el.dataset.scmix.split(':'), X0 = D.orders.stateCars.mix; (scSel['mix' + k[0]] = scSel['mix' + k[0]] || {})[k[1]] = E.clamp(Math.round(num(el) / X0.step) * X0.step, 0, X0.total); render(); }); });
    main.querySelectorAll('[data-ordmix]').forEach(function (el) { el.addEventListener('change', function () { var k = ordSel.kind, X0 = D.orders[k] && D.orders[k].mix; if (!X0) return; ordSel.mix = ordSel.mix || {}; ordSel.mix[k] = ordSel.mix[k] || {}; ordSel.mix[k][el.dataset.ordmix] = E.clamp(Math.round(num(el) / X0.step) * X0.step, 0, X0.total); render(); }); });
    main.querySelectorAll('[data-oxmix]').forEach(function (el) { el.addEventListener('change', function () { var k = ordSel.xkind, X0 = D.orders[k] && D.orders[k].mix; if (!X0) return; ordSel.xmix = ordSel.xmix || {}; ordSel.xmix[k] = ordSel.xmix[k] || {}; ordSel.xmix[k][el.dataset.oxmix] = E.clamp(Math.round(num(el) / X0.step) * X0.step, 0, X0.total); render(); }); });
    main.querySelectorAll('[data-ordsel]').forEach(function (el) { el.addEventListener('change', function () { if (el.dataset.ordsel === 'kind') { ordSel.kind = el.value; ordSel.n = 1; } else if (el.dataset.ordsel === 'xkind') { ordSel.xkind = el.value; ordSel.xn = 1; } else if (el.dataset.ordsel === 'xn') ordSel.xn = +el.value; else ordSel.n = +el.value; render(); }); });
    main.querySelectorAll('[data-necpat]').forEach(function (el) { el.addEventListener('change', function () { var k = el.dataset.necpat.split(':'); E.cLv(lv, E.corrOf(k[0]))[k[1]][k[2]] = E.clamp(Math.round(num(el)), 0, 40); E.necLevers(state, lv); assistRun(true); save(); render(); }); });
    main.querySelectorAll('[data-necreset]').forEach(function (el) { el.addEventListener('click', function () { var C = E.corrOf(el.dataset.necreset), x = E.clone(E.cEnds(state, C)); if (C.key === 'nec') lv.nec = x; else lv.corr[C.key] = x; E.necLevers(state, lv); assistRun(true); save(); render(); }); });
    main.querySelectorAll('[data-corr]').forEach(function (el) { el.addEventListener('click', function () { corrSel = el.dataset.corr; render(); }); });
    main.querySelectorAll('[data-necalloc]').forEach(function (el) { el.addEventListener('change', function () { var k = el.dataset.necalloc.split(':'); E.setAlloc(state, lv, k[1], k[2], num(el), E.corrOf(k[0])); save(); render(); }); });
    main.querySelectorAll('[data-capseg]').forEach(function (el) { el.addEventListener('click', function () { capSel.route = el.dataset.capseg; tab = 'capital'; render(); var h = document.getElementById('trackcap'); if (h) h.scrollIntoView(); else window.scrollTo(0, 0); }); });
    main.querySelectorAll('[data-retire]').forEach(function (el) { el.addEventListener('change', function () { lv.retire = lv.retire || {}; lv.retire[el.dataset.retire] = E.clamp(Math.round(num(el)), 0, +el.max || 0); save(); render(); }); });
    main.querySelectorAll('[data-keepold]').forEach(function (el) { el.addEventListener('change', function () { lv.keepOld = lv.keepOld || {}; lv.keepOld[el.dataset.keepold] = E.clamp(Math.round(num(el)), 0, +el.max || 0); save(); render(); }); });
    main.querySelectorAll('[data-upgsel]').forEach(function (el) { el.addEventListener('change', function () { upgSel.route = el.value; render(); }); });
    main.querySelectorAll('[data-upgpick]').forEach(function (el) { el.addEventListener('click', function (ev) { ev.preventDefault(); upgSel.route = el.dataset.upgpick; render(); }); });
    main.querySelectorAll('[data-upgleft]').forEach(function (el) { el.addEventListener('change', function () { upgSel.left = el.checked; render(); }); });
    main.querySelectorAll('[data-segall]').forEach(function (el) { el.addEventListener('click', function () { var on = el.dataset.segall === '1'; main.querySelectorAll('details.segbox').forEach(function (d) { d.open = on; keepOpen[d.dataset.keep] = on; }); }); });
    main.querySelectorAll('details[data-keep]').forEach(function (el) { el.addEventListener('toggle', function () { keepOpen[el.dataset.keep] = el.open; }); });
    main.querySelectorAll('[data-megaq]').forEach(function (el) { el.addEventListener('click', function () {
      if (lv.initiatives.some(function (x) { return x.type === 'startMega' && x.id === el.dataset.megaq; })) return;
      lv.initiatives.push({ type: 'startMega', id: el.dataset.megaq }); save(); render();
    }); });
    main.querySelectorAll('[data-npq]').forEach(function (el) { el.addEventListener('click', function () {
      if (lv.initiatives.some(function (x) { return x.type === 'necProject' && x.project === el.dataset.npq; })) return;
      lv.initiatives.push({ type: 'necProject', project: el.dataset.npq }); save(); render();
    }); });
    main.querySelectorAll('[data-upgq]').forEach(function (el) { el.addEventListener('click', function () {
      var it = { type: el.dataset.upgq, route: el.dataset.upgr };
      if (lv.initiatives.some(function (x) { return x.type === it.type && x.route === it.route; })) return;
      lv.initiatives.push(it); save(); render();
    }); });
    main.querySelectorAll('[data-ttregions]').forEach(function (el) { el.addEventListener('change', function () { ttRegions = el.checked; render(); }); });
    main.querySelectorAll('[data-triproute]').forEach(function (el) { el.addEventListener('change', function () { tripRoute = el.value; render(); }); });
    main.querySelectorAll('[data-ttsort]').forEach(function (el) { el.addEventListener('click', function () {
      var k = el.dataset.ttsort;
      // first click: the natural order for that column (names A to Z, numbers largest first); second reverses; third clears
      var first = k === 'name' ? 1 : -1;
      if (ttSort.key !== k) ttSort = { key: k, dir: first }; else if (ttSort.dir === first) ttSort.dir = -first; else ttSort = { key: null, dir: 1 };
      render();
    }); });
    main.querySelectorAll('[data-capsel]').forEach(function (el) { el.addEventListener('change', function () { capSel[el.dataset.capsel] = el.dataset.capsel === 'add' || el.dataset.capsel === 'offer' ? +el.value : el.value; if (el.dataset.capsel === 'sort') capSel.route = null; render(); }); });
    main.querySelectorAll('[data-sgsel]').forEach(function (el) { el.addEventListener('change', function () { sgSel.kind = el.value; sgSel.pool = $('#sg-pool').value; sgSel.cars = num($('#sg-cars')); render(); }); });
    main.querySelectorAll('[data-svc]').forEach(function (el) { el.addEventListener('change', function () { lv.routes[el.dataset.svc].svc = +el.value; assistRun(true); save(); render(); }); });
    main.querySelectorAll('[data-fam]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.fam].family = el.value; }); }); });
    main.querySelectorAll('[data-coach]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.coach].coaches = E.clamp(Math.round(num(el)), 1, 12); if (A.on(state, 'inventory')) markMine('coaches:' + el.dataset.coach); }); }); });
    main.querySelectorAll('[data-thru]').forEach(function (el) { el.addEventListener('change', function () {
      var id = el.dataset.thru, p = RW.through.def(id), x = lv.through[id];
      if (x.c === null || x.c === undefined) { var n = RW.through.today(routeById(p.main), p, lv.routes[p.main]); x.c = n.c; x.s = n.s; }
      x[el.dataset.thruk] = E.clamp(Math.round(num(el)), 0, +el.max || 0); save(); render();
    }); });
    main.querySelectorAll('[data-thruauto]').forEach(function (el) { el.addEventListener('click', function () { lv.through[el.dataset.thruauto] = { c: null, s: null }; save(); render(); }); });
    main.querySelectorAll('[data-thruend]').forEach(function (el) { el.addEventListener('click', function () { lv.through[el.dataset.thruend] = { c: 0, s: 0 }; save(); render(); }); });
    main.querySelectorAll('[data-thrustart]').forEach(function (el) { el.addEventListener('click', function () { lv.initiatives.push({ type: 'thru_start', pair: el.dataset.thrustart }); save(); render(); }); });
    main.querySelectorAll('[data-sleep]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.sleep].sleepers = E.clamp(Math.round(num(el)), 0, 10); if (A.on(state, 'inventory')) markMine('sleepers:' + el.dataset.sleep); }); }); });
    var cs = $('#casc-sets'); if (cs) cs.addEventListener('change', function () { lv.cascSets = E.clamp(Math.round(num(cs)), 0, +cs.max || 0); save(); render(); });
    ['sort', 'group'].forEach(function (k) { var el = $('#nr-' + k); if (el) el.addEventListener('change', function () { nrSel[k] = el.value; render(); }); });
    main.querySelectorAll('[data-airo]').forEach(function (el) { el.addEventListener('change', function () { lv.routes[el.dataset.airo].airo = el.value; save(); render(); }); });
    main.querySelectorAll('[data-loco]').forEach(function (el) { el.addEventListener('change', function () { lv.routes[el.dataset.loco].loco = el.value; save(); render(); }); });
    main.querySelectorAll('[data-locoall]').forEach(function (el) { el.addEventListener('click', function () { var LP = E.locoPlan(state, lv); Object.keys(LP ? LP.avail : {}).forEach(function (id) { if (lv.routes[id]) lv.routes[id].loco = el.dataset.locoall; }); save(); render(); }); });
    main.querySelectorAll('[data-staff]').forEach(function (el) { el.addEventListener('change', function () { lv.routes[el.dataset.staff].staff = +el.value; save(); render(); }); });
    var sfa = $('#slfare-all-go'); if (sfa) sfa.addEventListener('click', function () {
      var v = E.clamp(num($('#slfare-all')), D.sleeper.fareMin, D.sleeper.fareMax);
      state.routes.forEach(function (r) { var x = lv.routes[r.id]; if (r.line !== 'LD' || !x || !(r.segs && r.segs.length > 1)) return; x.slFare = v; if (A.on(state, 'yield')) markMine('slFare:' + r.id); });
      save(); render();
    });
    main.querySelectorAll('[data-carsreset]').forEach(function (el) { el.addEventListener('click', function () {
      var start = el.dataset.carsreset === 'start', inv = A.on(state, 'inventory');
      poolChange(function () {
        state.routes.forEach(function (r) {
          var x = lv.routes[r.id], was = state.levers.routes[r.id]; if (!x || (r.line !== 'SS' && r.line !== 'LD')) return;
          var src = start ? { cars: r.cars0, coaches: r.coaches0, sleepers: r.sleepers0, family: r.family0, extra: 0 } : (was || {});
          ['cars', 'coaches', 'sleepers', 'family', 'extra', 'extraType', 'baseEq', 'cab'].forEach(function (k) {
            if (src[k] === undefined || x[k] === undefined && k !== 'extra' || x[k] === src[k]) return;
            if (k === 'extra' && !E.corrOpts(r, x)) return;
            x[k] = src[k];
            if (inv && (k === 'cars' || k === 'coaches' || k === 'sleepers' || k === 'extra')) markMine(k + ':' + r.id);
          });
        });
      });
    }); });
    main.querySelectorAll('[data-slfare]').forEach(function (el) { el.addEventListener('change', function () { lv.routes[el.dataset.slfare].slFare = E.clamp(num(el), D.sleeper.fareMin, D.sleeper.fareMax); if (A.on(state, 'yield')) markMine('slFare:' + el.dataset.slfare); save(); render(); }); });
    var tr = $('#tips-reset'); if (tr) tr.addEventListener('click', function () { RW.resetTips(); });
    main.querySelectorAll('[data-charter]').forEach(function (el) { el.addEventListener('change', function () { lv.charter = el.value; save(); render(); }); });
    main.querySelectorAll('[data-playbook]').forEach(function (el) { el.addEventListener('change', function () { lv.playbook = el.value; save(); render(); }); });
    main.querySelectorAll('[data-extra]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.extra].extra = +el.value; if (A.on(state, 'inventory')) markMine('extra:' + el.dataset.extra); }); }); });
    main.querySelectorAll('[data-cab]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.cab].cab = el.value; }); }); });
    main.querySelectorAll('[data-baseeq]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.baseeq].baseEq = el.value; }); }); });
    main.querySelectorAll('[data-extratype]').forEach(function (el) { el.addEventListener('change', function () { poolChange(function () { lv.routes[el.dataset.extratype].extraType = el.value; }); }); });
    main.querySelectorAll('[data-wage]').forEach(function (el) { el.addEventListener('change', function () { lv.wageOffer = +el.value; save(); render(); }); });
    main.querySelectorAll('[data-rules]').forEach(function (el) { el.addEventListener('change', function () { lv.workRules = el.value; save(); render(); }); });
    main.querySelectorAll('[data-busrt]').forEach(function (el) { el.addEventListener('change', function () { lv.bus[el.dataset.busrt] = Math.max(0, Math.round(num(el))); save(); render(); }); });
    main.querySelectorAll('[data-bustalk]').forEach(function (el) { el.addEventListener('change', function () { busSel['t' + el.dataset.bustalk] = +el.value; render(); }); });
    main.querySelectorAll('[data-busq]').forEach(function (el) { el.addEventListener('click', function () {
      var b = state.bus.routes[el.dataset.busq], o = busTalkOpts(state, b, null)[busSel['t' + b.id] || 0]; if (!o) return;
      var it = { type: 'bus_' + o.type }; Object.keys(o.it).forEach(function (k) { it[k] = o.it[k]; });
      if (o.type === 'cut') lv.bus[b.id] = it.to;
      lv.initiatives.push(it); save(); render();
    }); });
    main.querySelectorAll('[data-bustransit]').forEach(function (el) { el.addEventListener('click', function () { lv.initiatives.push({ type: 'bus_transit', route: el.dataset.bustransit }); save(); render(); }); });
    main.querySelectorAll('[data-busbudget]').forEach(function (el) { el.addEventListener('click', function () { lv.initiatives.push({ type: 'bus_budget', state: el.dataset.busbudget }); save(); render(); }); });
    main.querySelectorAll('[data-busback]').forEach(function (el) { el.addEventListener('click', function () { lv.initiatives.push({ type: 'bus_restore', route: el.dataset.busback }); save(); render(); }); });
    var bby = $('#bus-by'); if (bby) bby.addEventListener('change', function () { busBy = bby.value; render(); });
    var bun = $('#bus-undo'); if (bun) bun.addEventListener('click', function () {
      state.bus.order.forEach(function (id) { lv.bus[id] = state.bus.routes[id].rt; });
      lv.initiatives = lv.initiatives.filter(function (it) { return !/^bus_/.test(it.type); }); save(); render();
    });
    main.querySelectorAll('[data-busretry]').forEach(function (el) { el.addEventListener('click', function () { lv.initiatives.push({ type: 'bus_retry', route: el.dataset.busretry }); save(); render(); }); });
    main.querySelectorAll('[data-buscandrt]').forEach(function (el) { el.addEventListener('change', function () { busSel['r' + el.dataset.buscandrt] = Math.max(1, Math.round(num(el))); render(); }); });
    main.querySelectorAll('[data-buscandct]').forEach(function (el) { el.addEventListener('change', function () { busSel['c' + el.dataset.buscandct] = el.value; render(); }); });
    main.querySelectorAll('[data-buscand]').forEach(function (el) { el.addEventListener('click', function () {
      var d = RW.buses.defOf(el.dataset.buscand), rt = E.clamp(Math.round(+(busSel['r' + d.id] || d.rt)), 1, D.buses.maxRt(d.rt));
      if ((busSel['c' + d.id] || d.contract) === 'ticketing') rt = d.rt;
      lv.initiatives.push({ type: 'bus_newRoute', cand: d.id, rt: rt, contract: busSel['c' + d.id] || d.contract }); save(); render();
    }); });
    main.querySelectorAll('[data-unqueue]').forEach(function (el) { el.addEventListener('click', function () { var it = lv.initiatives[+el.dataset.unqueue]; if (it && it.type === 'bus_cut' && state.bus && state.bus.routes[it.route]) lv.bus[it.route] = state.bus.routes[it.route].rt; lv.initiatives.splice(+el.dataset.unqueue, 1); save(); render(); }); });
    main.querySelectorAll('[data-assist]').forEach(function (el) { el.addEventListener('change', function () { state.assists[el.dataset.assist] = el.checked ? 1 : 0; assistOpen = true; var x = prefs(); x.assists = E.clone(state.assists); savePrefs(x); assistRun(true); save(); render(); }); });
    main.querySelectorAll('[data-aundo]').forEach(function (el) { el.addEventListener('click', function () { var k = el.dataset.aundo, m = mineRef(k); m.obj[m.f] = m.base[m.f]; markMine(k); assistOpen = true; assistRun(true); save(); render(); }); });
    main.querySelectorAll('[data-carlock]').forEach(function (el) { el.addEventListener('change', function () { lv.carLock = lv.carLock || {}; if (el.checked) lv.carLock[el.dataset.carlock] = 1; else delete lv.carLock[el.dataset.carlock]; assistRun(true); save(); render(); }); });
    main.querySelectorAll('[data-unlockcars]').forEach(function (el) { el.addEventListener('click', function () { lv.carLock = {}; assistOpen = true; assistRun(true); save(); render(); }); });
    main.querySelectorAll('[data-ahandback]').forEach(function (el) { el.addEventListener('click', function () { lv.mine = {}; assistOpen = true; assistRun(true); save(); render(); }); });
    main.querySelectorAll('[data-pkeep]').forEach(function (el) { el.addEventListener('change', function () { lv.programKeep = lv.programKeep || {}; lv.programKeep[el.dataset.pkeep] = el.checked; save(); render(); }); });
    main.querySelectorAll('[data-loadtarget]').forEach(function (el) { el.addEventListener('change', function () { lv.loadTarget = lv.loadTarget || { seat: 75, sleeper: 75 }; lv.loadTarget[el.dataset.loadtarget] = E.clamp(Math.round(num(el)), 50, 100); assistRun(true); save(); render(); }); });
    main.querySelectorAll('details.assistgrp').forEach(function (el) { el.addEventListener('toggle', function () { assistGroupOpen[el.dataset.agrp] = el.open; }); });
    main.querySelectorAll('details.assists').forEach(function (el) { el.addEventListener('toggle', function () { assistOpen = el.open; }); });
    bindContact('ct');
    main.querySelectorAll('[data-goto]').forEach(function (el) { el.addEventListener('click', function () { tab = el.dataset.goto; if (el.dataset.gocorr) corrSel = el.dataset.gocorr; render(); }); });
    var ce = $('#btn-endless'); if (ce) ce.addEventListener('click', function () { state = E.continueEndless(state); lv = E.clone(state.levers); lv.initiatives = []; lv.mine = {}; assistRun(true); tab = 'briefing'; save(); render(); window.scrollTo(0, 0); });
    var rt = $('#btn-retire'); if (rt) rt.addEventListener('click', function () { if (!retireArmed) { retireArmed = true; render(); return; } retireArmed = false; state = E.retire(state); tab = 'briefing'; save(); render(); window.scrollTo(0, 0); });
    var rc = $('#btn-retire-no'); if (rc) rc.addEventListener('click', function () { retireArmed = false; render(); });
    var again = $('#btn-again'); if (again) again.addEventListener('click', function () { showStart(true); });
  }

  function showErrors(errs) {
    var box = $('#errors');
    if (!errs.length) { box.hidden = true; return; }
    box.innerHTML = '<strong>Before the quarter can end:</strong><ul>' + errs.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>';
    box.hidden = false;
    clearTimeout(showErrors.t); showErrors.t = setTimeout(function () { box.hidden = true; }, 7000);
  }

  // put every lever back to where the quarter began; the first click only arms the button
  var undoTimer = null;
  function undoArm(on) {
    clearTimeout(undoTimer); undoTimer = on ? setTimeout(function () { undoArm(false); }, 5000) : null;
    $('#btn-undo').textContent = on ? 'Sure? Undo all' : 'Undo changes';
  }
  function undoAll() {
    if (state.over) return;
    if (!undoTimer) { undoArm(true); return; }
    undoArm(false); showErrors([]);
    lv = E.clone(state.levers); E.necLevers(state, lv);
    lv.initiatives = []; lv.mine = {};
    assistRun(true); save(); render();
  }

  function endQuarter() {
    if (state.over) return;
    state.inbox.forEach(function (e) { if (e.choice === undefined && e.choices.length === 1) e.choice = 0; });
    var errs = E.validateLevers(state, lv);
    if (errs.length) { showErrors(errs); return; }
    showErrors([]);
    state = E.resolveTurn(state, lv);
    lv = E.clone(state.levers);
    lv.initiatives = [];
    lv.mine = {};
    assistRun(true);
    tab = 'briefing'; save(); render(); window.scrollTo(0, 0);
  }


  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('#tabs button').forEach(function (b) { b.addEventListener('click', function () { tab = b.dataset.tab; render(); }); });
    $('#btn-end').addEventListener('click', endQuarter);
    $('#btn-undo').addEventListener('click', undoAll);
    $('#btn-new').addEventListener('click', function () { showStart(true); });
    if (load()) render();
    showStart(true);
  });
})();
