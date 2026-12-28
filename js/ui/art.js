// Right of Way: side-view drawings of each equipment type, built as inline SVG.
// Original illustrations without names or logos, drawn from photographs of the real equipment to one scale (2.6 px a foot),
// so a Superliner stands taller than an Amfleet and a locomotive is shorter than a coach.
// Every shape is written in feet: x along the unit from its left end, h above the top of the rail.
(function () {
  'use strict';
  var S = 2.6, RAIL = 63, W = 360, H = 72, uid = 0;
  var C = {
    navy: '#1b2b55', blue: '#2f5fae', red: '#c8102e', white: '#ffffff', teal: '#4cb88f',
    steel: 'url(#rwSteel)', silver: '#d3d8dd', glass: 'url(#rwGlass)', dark: '#2a2e33', under: '#353a40',
    flute: '#aab3bb', door: '#c4cbd2', avBlue: '#2e5c9c', avRed: '#c62234', acBlue: '#22529f',
    casGreen: '#1f4b3f', casSage: '#86a092', casBronze: '#a8794b', casCream: '#ece4cf', casBrown: '#5a3b2a',
    ctBlue: '#26368b', ctYellow: '#f0c419', calBlue: '#22407f', calOrange: '#f09a1f',
    mwNavy: '#22386b', mwGrey: '#ccd1d6', mwRed: '#dc3a30', mwSkirt: '#575d64', ncBlue: '#2b3f94', ncGold: '#eab02e', ncRed: '#c9342c', ncSilver: '#d5d6d3'
  };

  function n(v) { return String(Math.round(v * 10) / 10); }
  // a path written in feet; every pair of numbers is (x, h). flip mirrors x about a unit length.
  function P(ox, d, fill, extra, flip) {
    var dd = d.replace(/(-?\d*\.?\d+)\s+(-?\d*\.?\d+)/g, function (m, a, b) {
      var x = flip ? flip - (+a) : +a;
      return n(ox + x * S) + ' ' + n(RAIL - (+b) * S);
    });
    return '<path d="' + dd + '" fill="' + (fill || 'none') + '"' + (extra || '') + '/>';
  }
  // a rectangle in feet: x from the left, h0 its bottom, w wide, hh tall
  function R(ox, x, h0, w, hh, fill, rx, extra) {
    return '<rect x="' + n(ox + x * S) + '" y="' + n(RAIL - (h0 + hh) * S) + '" width="' + n(w * S) + '" height="' + n(hh * S) + '"' +
      (rx ? ' rx="' + n(rx * S) + '"' : '') + ' fill="' + fill + '"' + (extra || '') + '/>';
  }
  function L(ox, x1, h1, x2, h2, col, w, extra) {
    return '<line x1="' + n(ox + x1 * S) + '" y1="' + n(RAIL - h1 * S) + '" x2="' + n(ox + x2 * S) + '" y2="' + n(RAIL - h2 * S) + '" stroke="' + col + '" stroke-width="' + (w || 0.5) + '"' + (extra || '') + '/>';
  }
  // draw `inner` clipped to the body outline, then shade and outline the body
  function body(ox, d, inner, flip) {
    var id = 'rwk' + (++uid);
    return '<clipPath id="' + id + '">' + P(ox, d, '#000', '', flip) + '</clipPath><g clip-path="url(#' + id + ')">' + inner +
      P(ox, d, 'url(#rwShade)', '', flip) + '</g>' + P(ox, d, 'none', ' stroke="#15191e" stroke-opacity=".45" stroke-width=".6"', flip);
  }
  // window row: n windows w wide from h0 to h1, spread between x0 and x1
  function wins(ox, x0, x1, n2, w, h0, h1, rx) {
    var out = '', gap = (x1 - x0 - n2 * w) / Math.max(1, n2 - 1);
    for (var i = 0; i < n2; i++) out += win(ox, x0 + i * (w + gap), h0, w, h1 - h0, rx);
    return out;
  }
  function win(ox, x, h0, w, hh, rx) {
    return R(ox, x, h0, w, hh, C.glass, rx === undefined ? 0.35 : rx, ' stroke="#0b1018" stroke-width=".4"');
  }
  // horizontal fluting on Budd-style stainless sides
  function flutes(ox, x0, x1, h0, h1) {
    var out = '';
    for (var h = h0; h <= h1; h += 0.42) out += L(ox, x0, h, x1, h, '#9ea8b1', 0.45) + L(ox, x0, h - 0.17, x1, h - 0.17, '#f4f6f8', 0.35);
    return out;
  }
  // a door: x, bottom, width, top; with a window near the top
  function door(ox, x, h0, w, h1, fill, glassH) {
    var g = glassH || 2.2;
    return R(ox, x, h0, w, h1 - h0, fill || C.door, 0.25, ' stroke="#7f8890" stroke-width=".5"') +
      win(ox, x + w * 0.22, h1 - g - 0.6, w * 0.56, g, 0.25);
  }
  // two-axle truck centred at cx
  function truck(ox, cx, kind) {
    var loco = kind === 'loco', wr = loco ? 1.7 : 1.5, wb = loco ? 9 : 8.5, out = '';
    [cx - wb / 2, cx + wb / 2].forEach(function (x) {
      out += '<circle cx="' + n(ox + x * S) + '" cy="' + n(RAIL - wr * S) + '" r="' + n(wr * S) + '" fill="#262a2f"/>' +
        '<circle cx="' + n(ox + x * S) + '" cy="' + n(RAIL - wr * S) + '" r="' + n(wr * S - 1.2) + '" fill="#4a525a"/>' +
        '<circle cx="' + n(ox + x * S) + '" cy="' + n(RAIL - wr * S) + '" r=".9" fill="#a9b1b9"/>';
    });
    out += P(ox, 'M ' + (cx - wb / 2 - 1.5) + ' ' + (wr + 0.4) + ' L ' + (cx - wb / 2 - 0.4) + ' ' + (wr + 1.6) + ' L ' + (cx + wb / 2 + 0.4) + ' ' + (wr + 1.6) +
      ' L ' + (cx + wb / 2 + 1.5) + ' ' + (wr + 0.4) + ' L ' + (cx + wb / 2 - 1.3) + ' ' + (wr - 0.3) + ' L ' + (cx - wb / 2 + 1.3) + ' ' + (wr - 0.3) + ' Z', '#2f343a');
    [cx - wb / 2, cx + wb / 2].forEach(function (x) { out += R(ox, x - 0.75, wr - 0.6, 1.5, 1.3, '#555d65', 0.2); });
    out += R(ox, cx - 0.9, wr + 0.6, 1.8, 1.4, '#61696f', 0.2) + L(ox, cx - 0.7, wr + 0.95, cx + 0.7, wr + 0.95, '#2a2e33', 0.5) + L(ox, cx - 0.7, wr + 1.35, cx + 0.7, wr + 1.35, '#2a2e33', 0.5);
    return out;
  }
  // a single wheelset (shared between articulated cars)
  function axle(ox, cx) {
    return '<circle cx="' + n(ox + cx * S) + '" cy="' + n(RAIL - 1.5 * S) + '" r="' + n(1.5 * S) + '" fill="#262a2f"/><circle cx="' + n(ox + cx * S) + '" cy="' + n(RAIL - 1.5 * S) + '" r="' + n(1.5 * S - 1.2) + '" fill="#4a525a"/>' +
      R(ox, cx - 1.1, 1.2, 2.2, 1.8, '#2f343a', 0.3);
  }
  // the gap between two units: diaphragm and coupler. x is where the gap starts, w its width
  function joint(ox, x, w, h0, h1) {
    return R(ox, x - 0.2, h0, w + 0.4, h1 - h0, '#23272c', 0.3) + R(ox, x - 0.6, 2.6, w + 1.2, 0.8, '#1d2125', 0.2);
  }
  function underbox(ox, x, h0, w, hh) { return R(ox, x, h0, w, hh, C.under, 0.25) + L(ox, x + 0.3, h0 + hh * 0.6, x + w - 0.3, h0 + hh * 0.6, '#4b5259', 0.5); }
  // single-arm pantograph standing on a roof at height h
  function panto(ox, x, h, up) {
    var out = R(ox, x - 1.8, h, 0.5, 0.6, '#555c63') + R(ox, x + 1.3, h, 0.5, 0.6, '#555c63') + R(ox, x - 2.2, h + 0.5, 4.4, 0.35, '#3e444a');
    if (up) {
      out += P(ox, 'M ' + (x - 1.6) + ' ' + (h + 0.8) + ' L ' + (x + 1.9) + ' ' + (h + 2.7) + ' L ' + (x - 0.4) + ' ' + (h + 4.9), 'none', ' stroke="#3a3f45" stroke-width="1" stroke-linejoin="round"') +
        R(ox, x - 2.0, h + 4.9, 3.2, 0.32, '#2e3338') + L(ox, x - 2.0, h + 5.05, x - 2.6, h + 4.6, '#2e3338', 0.8) + L(ox, x + 1.2, h + 5.05, x + 1.8, h + 4.6, '#2e3338', 0.8);
    } else {
      out += L(ox, x - 1.6, h + 0.85, x + 2.4, h + 1.15, '#3a3f45', 0.9) + R(ox, x - 2.2, h + 1.15, 3.6, 0.3, '#2e3338');
    }
    return out;
  }
  function headlight(ox, x, h) { return '<ellipse cx="' + n(ox + x * S) + '" cy="' + n(RAIL - h * S) + '" rx="1.1" ry="1.5" fill="#fff6c8" stroke="#6b7076" stroke-width=".4"/>'; }
  function pilot(ox, x0, len, plow) {
    // plow at the front, coupler and anticlimber
    var out = plow ? P(ox, 'M ' + (x0 + 1.5) + ' 3.7 L ' + (x0 + 0.2) + ' 1.3 L ' + (x0 + 0.5) + ' 0.8 L ' + (x0 + len) + ' 0.8 L ' + (x0 + len) + ' 3.7 Z', '#2b2f34') : '';
    return out + R(ox, x0 - 0.8, 2.5, 2.2, 0.8, '#1d2125', 0.2);
  }

  // halftone dots over a rectangle, shrinking from r0 at x0 to r1 at x1
  function dots(ox, x0, x1, h0, h1, r0, r1, col) {
    var out = '', step = 0.8, count = Math.floor(Math.abs(x1 - x0) / step);
    for (var i = 0; i <= count; i++) {
      var x = x0 + (x1 > x0 ? 1 : -1) * i * step, r = r0 + (r1 - r0) * i / count;
      for (var h = h0; h <= h1; h += step) out += '<circle cx="' + n(ox + x * S) + '" cy="' + n(RAIL - h * S) + '" r="' + (r * S).toFixed(2) + '"/>';
    }
    return '<g fill="' + col + '">' + out + '</g>';
  }
  // five-pointed star centred at (cx, ch)
  function star(ox, cx, ch, r, fill, extra) {
    var d = '';
    for (var i = 0; i < 10; i++) {
      var a = Math.PI * i / 5, q = i % 2 ? r * 0.4 : r;
      d += (i ? ' L ' : 'M ') + (cx + q * Math.sin(a)).toFixed(3) + ' ' + (ch + q * Math.cos(a)).toFixed(3);
    }
    return P(ox, d + ' Z', fill, extra);
  }

  // ---------------- passenger cars ----------------

  // Budd single-level cars: Amfleet I ('I'), Amfleet II ('II'), Metroliner cab car ('metro'), in Phase VII paint
  function amfleet(ox, kind) {
    var Lc = 85, b = 3.7, t = kind === 'metro' ? 13.0 : 12.7, e = t - 1.25;
    var d = 'M 0 ' + (b + 0.5) + ' Q 0 ' + b + ' 0.6 ' + b + ' L ' + (Lc - 0.6) + ' ' + b + ' Q ' + Lc + ' ' + b + ' ' + Lc + ' ' + (b + 0.5) +
      ' L ' + Lc + ' ' + e + ' Q ' + Lc + ' ' + t + ' ' + (Lc - 1.6) + ' ' + t + ' L 1.6 ' + t + ' Q 0 ' + t + ' 0 ' + e + ' Z';
    var cab = kind === 'metro', two = kind === 'II';
    var xa = cab ? 4.2 : two ? 1.2 : 4.4, xb = Lc - 4.4, bl = 7.2, bh = 10.25, x;
    var g = R(ox, 0, 0, Lc, 20, C.steel);
    g += R(ox, 0, e - 0.15, Lc, 2, '#eef1f3') + L(ox, 0, e - 0.15, Lc, e - 0.15, '#b8c0c7', 0.5);
    g += flutes(ox, 0, Lc, b + 0.45, bl - 0.35) + flutes(ox, 0, Lc, bh + 0.35, e - 0.4);
    g += R(ox, 0, 5.0, Lc, 0.36, C.red);
    // the navy window band, with the teal panel and a white slash at its leading end
    g += P(ox, 'M ' + xa + ' ' + bl + ' L ' + (xb - 0.6) + ' ' + bl + ' L ' + xb + ' ' + bh + ' L ' + xa + ' ' + bh + ' Z', C.navy);
    g += P(ox, 'M ' + xa + ' ' + bl + ' L ' + (xa + 4.4) + ' ' + bl + ' L ' + (xa + 5.6) + ' ' + bh + ' L ' + xa + ' ' + bh + ' Z', C.teal);
    g += P(ox, 'M ' + (xa + 4.4) + ' ' + bl + ' L ' + (xa + 4.9) + ' ' + bl + ' L ' + (xa + 6.1) + ' ' + bh + ' L ' + (xa + 5.6) + ' ' + bh + ' Z', C.white);
    if (kind === 'I') g += wins(ox, 12, Lc - 6.5, 17, 2.0, 7.85, 9.7, 0.45);
    else if (two) g += wins(ox, 10.5, Lc - 7, 12, 3.2, 7.8, 9.75, 0.45);
    else g += win(ox, 1.0, 7.8, 2.6, 2.0, 0.35) + wins(ox, 12, Lc - 6.5, 16, 2.2, 7.8, 9.75, 0.45);
    if (!cab && !two) g += door(ox, 0.9, b, 2.9, 11.0);
    g += door(ox, Lc - 3.8, b, 2.9, 11.0);
    if (cab) {
      // the cab end: red face seen edge-on, navy band, headlight and windshield
      g += R(ox, 0, b, 1.3, t - b, C.red) + R(ox, 0, 8.9, 1.3, 0.8, C.navy) + R(ox, 0, 10.2, 1.3, 1.9, '#1a2230') + L(ox, 1.3, b, 1.3, t, '#7a0a1c', 0.5);
      g += headlight(ox, 0.45, 5.6);
    }
    var out = body(ox, d, g);
    out += underbox(ox, 21, 2.2, 13, 1.5) + underbox(ox, 37, 2.4, 9, 1.3) + underbox(ox, 50, 2.2, 12, 1.5);
    out += truck(ox, 12.75) + truck(ox, Lc - 12.75);
    if (cab) out += R(ox, -0.6, 2.6, 1.0, 0.8, '#1d2125');
    return { svg: out, len: Lc };
  }

  // Viewliner sleeper ('sleeper'), Viewliner II diner ('diner') and baggage car ('bag'), in Phase III stripes
  function viewliner(ox, kind) {
    var Lc = 85, b = 3.6, t = 14.3, e = 13.2;
    var d = 'M 0 ' + (b + 0.4) + ' Q 0 ' + b + ' 0.5 ' + b + ' L ' + (Lc - 0.5) + ' ' + b + ' Q ' + Lc + ' ' + b + ' ' + Lc + ' ' + (b + 0.4) +
      ' L ' + Lc + ' ' + e + ' Q ' + Lc + ' ' + t + ' ' + (Lc - 1.3) + ' ' + t + ' L 1.3 ' + t + ' Q 0 ' + t + ' 0 ' + e + ' Z';
    var g = R(ox, 0, 0, Lc, 20, C.steel) + R(ox, 0, e - 0.1, Lc, 2, '#eef1f3') + L(ox, 0, e - 0.1, Lc, e - 0.1, '#b8c0c7', 0.5);
    g += flutes(ox, 0, Lc, b + 0.45, 5.8);
    if (kind === 'bag') g += flutes(ox, 0, Lc, 7.5, e - 0.4);
    // red over white over blue
    g += R(ox, 0, 5.95, Lc, 0.5, C.blue) + R(ox, 0, 6.45, Lc, 0.22, C.white) + R(ox, 0, 6.67, Lc, 0.38, C.red);
    if (kind === 'sleeper') {
      g += wins(ox, 6, Lc - 8, 11, 3.5, 7.4, 10.2, 0.3) + wins(ox, 6.8, Lc - 8.8, 11, 1.9, 10.95, 12.2, 0.25);
    } else if (kind === 'diner') {
      g += wins(ox, 5.5, Lc - 24, 7, 5.0, 7.5, 10.4, 0.3) + win(ox, Lc - 19, 8.6, 2.2, 1.6, 0.3) + win(ox, Lc - 13.5, 8.6, 2.2, 1.6, 0.3);
    } else {
      [20, 54].forEach(function (x) {
        g += R(ox, x, b + 0.2, 10, 8.5, '#c9d0d6', 0.2, ' stroke="#7f8890" stroke-width=".5"');
        for (var h = b + 0.8; h < b + 8.6; h += 0.7) g += L(ox, x + 0.3, h, x + 9.7, h, '#a2abb3', 0.45);
      });
    }
    if (kind !== 'bag') g += door(ox, Lc - 3.9, b, 2.8, 11.6);
    var out = body(ox, d, g);
    out += underbox(ox, 22, 2.2, 14, 1.4) + underbox(ox, 41, 2.4, 9, 1.2) + underbox(ox, 53, 2.2, 10, 1.4);
    return { svg: out + truck(ox, 12.75) + truck(ox, Lc - 12.75), len: Lc };
  }

  // Superliner bilevels: coach, sleeper, Sightseer lounge ('sight') and diner; stainless with Phase IVb stripes
  function superliner(ox, kind) {
    var Lc = 85, t = 16.2, e = 14.3, b = 3.6, bd = 2.0;
    var d = 'M 0 ' + (b + 0.4) + ' Q 0 ' + b + ' 0.5 ' + b + ' L 14.6 ' + b + ' L 15.8 ' + bd + ' L ' + (Lc - 15.8) + ' ' + bd + ' L ' + (Lc - 14.6) + ' ' + b +
      ' L ' + (Lc - 0.5) + ' ' + b + ' Q ' + Lc + ' ' + b + ' ' + Lc + ' ' + (b + 0.4) + ' L ' + Lc + ' ' + e + ' Q ' + Lc + ' ' + t + ' ' + (Lc - 2.4) + ' ' + t +
      ' L 2.4 ' + t + ' Q 0 ' + t + ' 0 ' + e + ' Z';
    var g = R(ox, 0, 0, Lc, 20, C.steel) + R(ox, 0, e - 0.3, Lc, 3, '#eef1f3') + L(ox, 0, e - 0.3, Lc, e - 0.3, '#b8c0c7', 0.5);
    g += flutes(ox, 0, Lc, bd + 0.4, 8.5);
    g += R(ox, 0, 8.85, Lc, 0.8, C.blue) + R(ox, 0, 9.65, Lc, 0.22, C.white) + R(ox, 0, 9.87, Lc, 0.33, C.red);
    var mid = Lc / 2;
    if (kind === 'coach') {
      g += wins(ox, 3.6, Lc - 7.2, 12, 3.4, 10.6, 13.2, 0.35);
      g += wins(ox, 4.5, mid - 4.5, 4, 2.7, 4.9, 6.9, 0.3) + wins(ox, mid + 9, Lc - 5, 3, 2.7, 4.9, 6.9, 0.3);
    } else if (kind === 'sleeper') {
      g += wins(ox, 3.4, Lc - 7, 15, 2.5, 10.8, 13.1, 0.3);
      g += wins(ox, 4, mid - 4, 5, 2.2, 5.0, 6.9, 0.3) + wins(ox, mid + 5, Lc - 5, 5, 2.2, 5.0, 6.9, 0.3);
    } else if (kind === 'sight') {
      // upper windows that run up into the roof
      g += P(ox, 'M 8.2 10.5 L 8.2 13.9 Q 8.4 15.75 10.8 16.0 L ' + (Lc - 10.8) + ' 16.0 Q ' + (Lc - 8.4) + ' 15.75 ' + (Lc - 8.2) + ' 13.9 L ' + (Lc - 8.2) + ' 10.5 Z', C.glass, ' stroke="#0b1018" stroke-width=".4"');
      for (var x = 12.4; x < Lc - 9; x += 4.15) g += L(ox, x, 10.5, x, 16.0, '#c3cad1', 1.1);
      g += L(ox, 8.2, 13.4, Lc - 8.2, 13.4, '#c3cad1', 0.5);
      g += wins(ox, 5, mid - 5, 3, 2.7, 4.9, 6.9, 0.3) + wins(ox, mid + 12, Lc - 6, 2, 2.7, 4.9, 6.9, 0.3);
    } else {
      g += wins(ox, 4.5, Lc - 8, 9, 4.2, 10.6, 13.2, 0.35);
      g += win(ox, 6, 5.2, 1.8, 1.5, 0.3) + win(ox, 10, 5.2, 1.8, 1.5, 0.3);
    }
    g += door(ox, mid - 1.9, bd + 0.2, 3.8, 8.3, C.door, 2.4);
    var out = body(ox, d, g);
    return { svg: out + truck(ox, 12.75) + truck(ox, Lc - 12.75), len: Lc };
  }

  // California Car bilevel in Amtrak California paint: stainless upper level, blue lower level
  function calCar(ox) {
    var Lc = 85, t = 15.9, e = 14.1, b = 3.6, bd = 2.2;
    var d = 'M 0 ' + (b + 0.4) + ' Q 0 ' + b + ' 0.5 ' + b + ' L 14.6 ' + b + ' L 15.8 ' + bd + ' L ' + (Lc - 15.8) + ' ' + bd + ' L ' + (Lc - 14.6) + ' ' + b +
      ' L ' + (Lc - 0.5) + ' ' + b + ' Q ' + Lc + ' ' + b + ' ' + Lc + ' ' + (b + 0.4) + ' L ' + Lc + ' ' + e + ' Q ' + Lc + ' ' + t + ' ' + (Lc - 2.2) + ' ' + t +
      ' L 2.2 ' + t + ' Q 0 ' + t + ' 0 ' + e + ' Z';
    var g = R(ox, 0, 0, Lc, 20, C.steel) + R(ox, 0, e - 0.3, Lc, 3, '#eef1f3');
    g += flutes(ox, 0, Lc, 9.3, e - 0.5);
    g += R(ox, 0, 0, Lc, 8.75, C.calBlue) + R(ox, 0, 8.75, Lc, 0.4, C.calOrange);
    g += P(ox, 'M 0 0 L 6 0 L 3 8.75 L 0 8.75 Z', C.calOrange);
    g += wins(ox, 5, Lc - 5, 9, 4.6, 10.5, 12.9, 0.35);
    g += wins(ox, 18, Lc - 18, 6, 3.2, 5.0, 7.2, 0.3);
    g += door(ox, 8.5, bd + 0.4, 3.6, 8.1, '#2d4b8c', 2.2) + door(ox, Lc - 12.1, bd + 0.4, 3.6, 8.1, '#2d4b8c', 2.2);
    var out = body(ox, d, g);
    return { svg: out + truck(ox, 12.75) + truck(ox, Lc - 12.75), len: Lc };
  }

  // Acela Express trailer: stainless with a red pinstripe
  function acelaCar(ox) {
    var Lc = 87, b = 3.5, t = 13.8, e = 12.6;
    var d = 'M 0 ' + (b + 0.5) + ' Q 0 ' + b + ' 0.6 ' + b + ' L ' + (Lc - 0.6) + ' ' + b + ' Q ' + Lc + ' ' + b + ' ' + Lc + ' ' + (b + 0.5) +
      ' L ' + Lc + ' ' + e + ' Q ' + Lc + ' ' + t + ' ' + (Lc - 1.4) + ' ' + t + ' L 1.4 ' + t + ' Q 0 ' + t + ' 0 ' + e + ' Z';
    var g = R(ox, 0, 0, Lc, 20, C.steel) + R(ox, 0, e - 0.2, Lc, 2, '#eef1f3') + L(ox, 0, e - 0.2, Lc, e - 0.2, '#b8c0c7', 0.5);
    g += R(ox, 0, 4.3, Lc, 0.28, C.red);
    g += wins(ox, 7.5, Lc - 6, 15, 3.0, 8.3, 11.0, 0.45);
    g += door(ox, 1.4, b, 2.8, 11.4, '#c9cfd5');
    var out = body(ox, d, g) + underbox(ox, 22, 2.0, 16, 1.5) + underbox(ox, 46, 2.0, 16, 1.5);
    return { svg: out + truck(ox, 11.5) + truck(ox, Lc - 11.5), len: Lc };
  }

  // Avelia Liberty articulated trailer: blue roof, white window band, blue and red lower body
  function aveliaCar(ox, lead) {
    var Lc = 62, b = 3.4, t = 13.6, e = 12.6;
    var d = 'M 0 ' + (b + 0.5) + ' Q 0 ' + b + ' 0.6 ' + b + ' L ' + Lc + ' ' + b + ' L ' + Lc + ' ' + e + ' Q ' + Lc + ' ' + t + ' ' + (Lc - 1.2) + ' ' + t + ' L 1.2 ' + t + ' Q 0 ' + t + ' 0 ' + e + ' Z';
    var g = R(ox, 0, 0, Lc, 20, '#f2f3f5');
    g += R(ox, 0, 11.1, Lc, 5, C.avBlue) + R(ox, 0, 5.6, Lc, 2.6, C.avBlue) + R(ox, 0, 5.15, Lc, 0.45, C.avRed) + R(ox, 0, 0, Lc, 5.15, '#8e2330');
    g += R(ox, 0, 8.2, Lc, 2.9, '#f2f3f5') + wins(ox, 6.5, Lc - 3.5, 12, 1.75, 8.45, 10.9, 0.5);
    g += door(ox, 1.4, b + 0.5, 2.6, 11.0, '#e4e7ea');
    var out = body(ox, d, g) + underbox(ox, 18, 2.0, 22, 1.4);
    out += (lead ? truck(ox, 6.5) : '') + truck(ox, Lc + 0.6);
    return { svg: out, len: Lc };
  }

  // Airo coach (Siemens Venture body) in Cascades paint
  function airoCar(ox) {
    var Lc = 85, b = 3.5, t = 13.1, e = 12.0;
    var d = 'M 0 ' + (b + 0.4) + ' Q 0 ' + b + ' 0.5 ' + b + ' L ' + (Lc - 0.5) + ' ' + b + ' Q ' + Lc + ' ' + b + ' ' + Lc + ' ' + (b + 0.4) +
      ' L ' + Lc + ' ' + e + ' Q ' + Lc + ' ' + t + ' ' + (Lc - 1.2) + ' ' + t + ' L 1.2 ' + t + ' Q 0 ' + t + ' 0 ' + e + ' Z';
    var g = R(ox, 0, 0, Lc, 20, C.casGreen) + R(ox, 0, 0, Lc, 7.0, C.casSage) + R(ox, 0, 6.95, Lc, 0.3, C.casCream);
    g += R(ox, 0, 0, Lc, 4.3, C.casBrown) + R(ox, 0, 4.3, Lc, 0.2, C.casCream);
    g += wins(ox, 9, Lc - 9, 9, 4.6, 7.8, 10.9, 0.5);
    g += door(ox, 2.0, b + 0.3, 3.4, 11.3, '#2a5848', 2.6) + door(ox, Lc - 5.4, b + 0.3, 3.4, 11.3, '#2a5848', 2.6);
    var out = body(ox, d, g) + underbox(ox, 20, 2.0, 18, 1.5) + underbox(ox, 46, 2.0, 18, 1.5);
    return { svg: out + truck(ox, 12) + truck(ox, Lc - 12), len: Lc };
  }

  // Siemens Venture coach of the Midwestern states: silver-grey, broad red sill stripe, navy ends breaking up into dots
  function ventureMidwest(ox) {
    var Lc = 85, b = 3.5, t = 13.6, e = 12.2, b0 = 7.35, b1 = 10.95;
    var d = 'M 0 ' + (b + 0.4) + ' Q 0 ' + b + ' 0.5 ' + b + ' L ' + (Lc - 0.5) + ' ' + b + ' Q ' + Lc + ' ' + b + ' ' + Lc + ' ' + (b + 0.4) +
      ' L ' + Lc + ' ' + e + ' Q ' + Lc + ' ' + t + ' ' + (Lc - 1.6) + ' ' + t + ' L 1.6 ' + t + ' Q 0 ' + t + ' 0 ' + e + ' Z';
    var g = R(ox, 0, 0, Lc, 20, C.mwGrey) + R(ox, 0, 12.6, Lc, 2, '#9aa2aa') + L(ox, 0, 12.6, Lc, 12.6, '#7f8890', 0.4);
    g += R(ox, 0, 4.0, Lc, 1.75, C.mwRed) + R(ox, 0, b, Lc, 0.5, '#8d8a80');
    g += R(ox, 0, b1, Lc, 0.4, C.white) + R(ox, 0, b0 - 0.4, Lc, 0.4, C.white);
    // navy at each end, dissolving toward the middle of the car
    g += R(ox, 0, b0, 9.6, b1 - b0, C.mwNavy) + dots(ox, 10.0, 24, b0 + 0.25, b1 - 0.1, 0.43, 0.1, C.mwNavy);
    g += R(ox, Lc - 9.6, b0, 9.6, b1 - b0, C.mwNavy) + dots(ox, Lc - 10.0, Lc - 24, b0 + 0.25, b1 - 0.1, 0.43, 0.1, C.mwNavy);
    g += wins(ox, 11.4, Lc - 11.4, 9, 4.7, 7.9, 10.45, 0.4);
    // doors carry the stripes across; only the frame and a tall narrow window stand out
    [3.0, Lc - 6.4].forEach(function (x) {
      g += R(ox, x, b + 0.1, 3.4, 8.3, 'none', 0.35, ' stroke="#23282e" stroke-width=".55"') + win(ox, x + 1.15, 7.6, 1.1, 3.0, 0.45);
    });
    var out = body(ox, d, g) + underbox(ox, 20, 2.0, 18, 1.5) + underbox(ox, 46, 2.0, 18, 1.5);
    return { svg: out + truck(ox, 12) + truck(ox, Lc - 12), len: Lc };
  }

  // North Carolina's rebuilt streamlined coach: smooth sides, blue above silver, thin red line along the sill
  function piedmontCoach(ox) {
    var Lc = 85, b = 3.6, t = 13.5, e = 11.9;
    var d = 'M 0 ' + b + ' L ' + Lc + ' ' + b + ' L ' + Lc + ' ' + e + ' Q ' + (Lc - 0.2) + ' ' + t + ' ' + (Lc - 2.2) + ' ' + t + ' L 2.2 ' + t + ' Q 0.2 ' + t + ' 0 ' + e + ' Z';
    var g = R(ox, 0, 0, Lc, 20, C.ncSilver) + R(ox, 0, e, Lc, 3, '#b4b9bd') + L(ox, 0, e, Lc, e, '#878e94', 0.5);
    g += R(ox, 2.2, 7.3, Lc - 4.4, e - 7.3 - 0.12, C.ncBlue) + R(ox, 0, b + 0.1, Lc, 0.32, C.ncRed);
    // bare metal at the car ends
    g += R(ox, 0, b, 2.0, e - b, '#b9bfc4') + R(ox, Lc - 2.0, b, 2.0, e - b, '#b9bfc4');
    // windows in pairs, with a blank panel by the vestibule
    for (var i = 0; i < 6; i++) g += win(ox, 17.5 + i * 9.8, 8.0, 3.7, 2.4, 0.3) + win(ox, 21.8 + i * 9.8, 8.0, 3.7, 2.4, 0.3);
    g += door(ox, 3.4, b + 0.1, 3.0, 11.1, '#c3c8cb', 2.6);
    g += R(ox, 12.5, 12.4, 2.4, 0.6, '#7b838a', 0.1) + R(ox, 48, 12.4, 2.4, 0.6, '#7b838a', 0.1);
    var out = body(ox, d, g) + underbox(ox, 23, 2.2, 12, 1.4) + underbox(ox, 39, 2.4, 8, 1.2) + underbox(ox, 51, 2.2, 11, 1.4);
    return { svg: out + truck(ox, 12.75) + truck(ox, Lc - 12.75), len: Lc };
  }

  // ---------------- locomotives and power cars (all face left) ----------------

  // Siemens Charger: ALC-42 ('p6' Amtrak Phase VI), ALC-42E ('cascades'), SC-44 ('caltrans', 'midwest')
  function charger(ox, livery) {
    var Lc = 71;
    var d = 'M 1.3 3.7 L 0.75 4.4 L 0.6 6.9 Q 0.7 8.2 1.7 9.0 L 2.2 9.5 L 5.3 13.2 Q 6.3 14.3 8.0 14.3 L 70.2 14.3 Q 71 14.3 71 13.5 L 71 3.7 Z';
    var g = '';
    if (livery === 'p6') {
      g += R(ox, 0, 0, Lc, 20, C.navy);
      g += P(ox, 'M 41.6 3.7 Q 46.6 8.6 52.4 14.4 L 72 14.4 L 72 3.7 Z', C.white) + P(ox, 'M 42.4 3.7 Q 47.4 8.6 53.2 14.4 L 72 14.4 L 72 3.7 Z', '#2b58a3');
      g += P(ox, 'M -1 7.7 Q 9.5 8.9 17.4 14.5 L -1 14.5 Z', C.white) + P(ox, 'M -1 8.4 Q 9.6 9.6 16.4 14.5 L -1 14.5 Z', C.red);
      g += R(ox, 0, 3.7, Lc, 0.6, C.red) + R(ox, 0, 4.3, Lc, 0.22, C.white);
    } else if (livery === 'cascades') {
      g += R(ox, 0, 0, Lc, 20, C.casGreen) + R(ox, 0, 0, Lc, 7.0, '#2a5a4b');
      g += P(ox, 'M -1 7.6 Q 6 8.6 9.6 10.0 L 13.6 10.0 L 13.6 9.4 L 9.8 9.4 Q 6 7.9 -1 6.9 Z', C.casCream);
      g += P(ox, 'M 7.6 14.4 L 13.2 14.4 Q 13.8 12.2 13.6 10.0 L 13.0 10.0 Q 13.1 12.4 11.9 13.6 L 7.6 13.6 Z', C.casBronze);
      g += P(ox, 'M 48 3.7 Q 60 5 71.5 12.5 L 71.5 3.7 Z', C.casCream);
      g += R(ox, 0, 3.7, Lc, 0.6, C.casBrown) + R(ox, 0, 4.3, Lc, 0.2, C.casCream);
    } else if (livery === 'midwest') {
      // silver-grey body over a dark skirt, dots fading back from the navy cab
      g += R(ox, 0, 0, Lc, 20, '#c3c8cd') + R(ox, 0, 13.3, Lc, 1.2, '#dfe3e6') + L(ox, 13, 13.3, Lc, 13.3, '#868e96', 0.4);
      g += dots(ox, 14.2, 27, 6.1, 13.0, 0.38, 0.1, C.mwNavy) + dots(ox, 70.4, 62, 8.6, 12.2, 0.34, 0.1, C.mwNavy);
      g += P(ox, 'M 13.5 5.3 Q 18 8.9 25 9.1 L 61 9.1 L 71.5 8.3 L 71.5 5.3 Z', '#c3c8cd');
      g += P(ox, 'M 13.5 5.4 Q 18 9.1 25 9.1 L 72 9.1', 'none', ' stroke="#fff" stroke-width="1"') + P(ox, 'M 13.3 13.2 Q 17 11.7 24 11.7 L 60.5 11.7 Q 62.4 11.7 62.6 13.2', 'none', ' stroke="#fff" stroke-width="1"');
      g += P(ox, 'M -1 3.7 L 13.4 3.7 L 13.4 14.4 L -1 14.4 Z', C.mwNavy) + P(ox, 'M 7.0 14.4 Q 5.6 12.0 3.0 9.5 L 3.9 9.5 Q 6.8 12.0 8.6 14.4 Z', C.white);
      g += R(ox, 0, 0, Lc, 5.0, C.mwSkirt) + R(ox, 4.6, 5.0, Lc, 0.45, C.mwRed);
    } else {
      g += R(ox, 0, 0, Lc, 20, '#e8ebee');
      g += P(ox, 'M -1 3.7 L 20.6 3.7 Q 16.1 9 18.6 14.4 L -1 14.4 Z', C.ctYellow) + P(ox, 'M -1 3.7 L 19.9 3.7 Q 15.4 9 17.9 14.4 L -1 14.4 Z', C.ctBlue);
      g += P(ox, 'M 36 3.7 Q 56 4.4 71.5 9.6 L 71.5 3.7 Z', C.ctBlue);
      g += R(ox, 0, 13.6, Lc, 0.8, C.ctBlue);
    }
    // glazing: windshield seen edge-on and the cab side window
    g += P(ox, 'M 2.45 9.75 L 5.35 13.15 L 7.0 13.15 L 4.1 9.75 Z', '#141a22');
    g += P(ox, 'M 5.6 10.1 L 7.6 12.75 L 10.0 12.75 L 10.0 10.1 Z', C.glass, ' stroke="#0b1018" stroke-width=".4"');
    // cab door, panel joints, X-braced radiator intake, rear door
    g += R(ox, 10.8, 4.4, 2.0, 8.1, 'none', 0.2, ' stroke="#000" stroke-opacity=".35" stroke-width=".5"') + win(ox, 11.25, 10.1, 1.1, 1.6, 0.2);
    if (livery === 'midwest') {
      // the intake screens and the tall X-braced panel stand out against the grey
      var mesh = '#6f6b60', edge = ' stroke="#eef0f2" stroke-width=".5"';
      g += L(ox, 46.5, 5.5, 46.5, 13.3, '#000', 0.4, ' stroke-opacity=".25"');
      g += R(ox, 21.2, 9.9, 2.0, 2.8, mesh, 0.15, edge) + R(ox, 26.4, 6.2, 3.6, 5.6, mesh, 0.15, edge) + R(ox, 47.5, 6.1, 2.2, 6.3, mesh, 0.4, edge) + R(ox, 50.5, 5.7, 6.4, 7.3, mesh, 0.4, edge);
      g += L(ox, 50.7, 5.8, 56.7, 12.9, '#e6e9ec', 1.1) + L(ox, 50.7, 12.9, 56.7, 5.8, '#e6e9ec', 1.1) + R(ox, 58.3, 9.6, 3.0, 2.9, '#2a2e33', 0.15, edge);
    } else [20, 34, 46, 61, 66].forEach(function (x) { g += L(ox, x, 4.4, x, 13.9, '#000', 0.4, ' stroke-opacity=".18"'); });
    if (livery !== 'midwest') g += R(ox, 52.5, 8.6, 6.2, 4.4, 'rgba(0,0,0,.35)', 0.2) + L(ox, 52.7, 8.8, 58.5, 12.8, 'rgba(255,255,255,.45)', 0.7) + L(ox, 52.7, 12.8, 58.5, 8.8, 'rgba(255,255,255,.45)', 0.7);
    g += L(ox, 70.2, 4.4, 70.2, 12.8, '#000', 0.4, ' stroke-opacity=".3"');
    var out = '';
    out += R(ox, 58, 14.1, 10.5, 0.55, '#3b4148', 0.15) + R(ox, 9, 14.1, 3, 0.35, '#3b4148', 0.1);
    out += body(ox, d, g);
    out += headlight(ox, 0.85, 6.4) + headlight(ox, 0.95, 4.9);
    out += P(ox, 'M 19 3.7 L 19 1.9 Q 19 1.2 19.8 1.2 L 52.2 1.2 Q 53 1.2 53 1.9 L 53 3.7 Z', '#2f3439') + L(ox, 26, 1.3, 26, 3.6, '#4b5259', 0.6) + L(ox, 46, 1.3, 46, 3.6, '#4b5259', 0.6);
    out += pilot(ox, 0, 4.8, true);
    return { svg: out + truck(ox, 14, 'loco') + truck(ox, 57.5, 'loco'), len: Lc };
  }

  // EMD F59PHI in North Carolina's paint: blue streamlined cab with a white star, silver sides, dark roof
  function f59phi(ox) {
    var Lc = 58.5;
    var d = 'M 0.5 3.2 L 0.2 5.2 Q 0.1 7.0 1.0 8.4 L 3.4 11.2 L 6.4 14.1 Q 7.2 14.9 8.6 15.0 L 17 15.4 L 56.0 15.4 Q 56.8 15.4 56.8 14.6 L 56.8 4.6 L 58.5 4.6 L 58.5 4.2 L 10 4.2 L 9 3.2 Z';
    var g = R(ox, 0, 0, Lc, 20, C.ncSilver) + R(ox, 27, 11.9, 32, 4, '#3a3d42') + L(ox, 27, 11.9, 57, 11.9, '#1f2226', 0.5);
    // the blue sweeps from the sill behind the nose up to the roof
    g += P(ox, 'M -1 2 L 10.6 2 L 10.8 5.2 Q 12.4 9.0 17 9.6 Q 24.5 10.2 28 12.0 Q 31 13.4 31.8 15.6 L -1 15.6 Z', C.ncBlue);
    g += R(ox, -1, 2, 60, 2.6, '#25282d') + R(ox, -1, 4.55, 60, 0.42, C.ncRed) + R(ox, -1, 4.97, 60, 0.25, C.ncGold);
    // windshield seen edge-on, cab side window, cab door
    g += P(ox, 'M 3.7 11.3 L 6.7 14.0 L 9.6 14.0 L 7.0 11.3 Z', '#141a22') + L(ox, 5.6, 11.3, 8.4, 14.0, '#3a4a86', 0.6);
    g += P(ox, 'M 11.4 11.3 L 13.5 13.4 L 16.9 13.4 L 16.9 11.3 Z', C.glass, ' stroke="#dfe3e6" stroke-width=".55"') + L(ox, 14.0, 11.3, 14.0, 13.4, '#dfe3e6', 0.5);
    g += R(ox, 17.8, 5.3, 1.9, 8.6, 'none', 0.2, ' stroke="#000" stroke-opacity=".4" stroke-width=".5"') + win(ox, 18.2, 11.3, 1.1, 2.0, 0.2);
    // roof grilles
    [[22.2, 5.4], [33.4, 6.0]].forEach(function (q) {
      g += R(ox, q[0], 12.4, q[1], 1.6, '#14161a', 0.1, ' stroke="#5b6066" stroke-width=".35"');
      for (var x = q[0] + 0.5; x < q[0] + q[1]; x += 0.6) g += L(ox, x, 12.5, x, 13.9, '#474c53', 0.35);
    });
    [40.8, 45.5, 50.3, 54.0].forEach(function (x) { g += L(ox, x, 12.1, x, 15.3, '#6a6f76', 0.4); });
    // engine-room doors, and the vent behind the nose
    [25.7, 28.8, 32, 34.4, 38.2, 43.8, 48.5, 51.5].forEach(function (x) { g += L(ox, x, 5.4, x, 11.7, '#000', 0.4, ' stroke-opacity=".25"'); });
    for (var h = 5.9; h < 7.4; h += 0.4) g += L(ox, 12.4, h, 15.8, h, '#8d9297', 0.5);
    // the gold line and stars on the flank, and the star on the nose
    g += P(ox, 'M 38 5.5 Q 41.5 6.0 43.6 7.0 Q 47.2 8.5 48.5 8.3 Q 48.8 7.3 49.9 7.7 Q 51.6 8.6 53 8.6', 'none', ' stroke="' + C.ncGold + '" stroke-width=".9"');
    g += star(ox, 53.4, 8.7, 0.95, C.ncRed) + star(ox, 55.2, 8.7, 1.25, C.white, ' stroke="#8d9297" stroke-width=".3"');
    g += star(ox, 2.3, 7.5, 1.55, C.white);
    var out = R(ox, 24, 15.2, 4, 0.5, '#3a3d42', 0.1) + R(ox, 41, 15.3, 14, 0.4, '#3a3d42', 0.1);
    out += body(ox, d, g);
    out += headlight(ox, 4.7, 6.0);
    // rear handrail and steps
    out += L(ox, 58.2, 4.6, 58.2, 8.0, '#2f3439', 0.7) + R(ox, 56.9, 1.8, 1.5, 2.6, 'none', 0, ' stroke="#2f3439" stroke-width=".7"');
    // fuel tank with its ribbed cover
    out += P(ox, 'M 21.6 4.4 L 23.6 1.5 L 41.4 1.5 L 42.8 4.4 Z', '#2f3439') + [2.1, 2.7, 3.3, 3.9].map(function (h) { return L(ox, 23.8, h, 41.6, h, '#4b5259', 0.5); }).join('');
    out += P(ox, 'M 0.5 3.4 L 0.7 0.9 L 5.6 0.9 L 7.6 3.4 Z', '#25282d') + R(ox, -0.8, 2.5, 1.9, 0.8, '#1d2125', 0.2);
    return { svg: out + truck(ox, 14, 'loco') + truck(ox, 48.8, 'loco'), len: Lc };
  }

  // GE P42DC Genesis: 'p5' (Phase V, platinum with a blue top) or 'p6' (Phase VI). cab: the P42 cab-car conversion
  function genesis(ox, livery, cab) {
    var Lc = 69;
    var d = 'M 0.9 3.7 L 0.5 4.6 L 1.7 9.6 L 2.3 10.0 L 3.7 13.3 L 5.0 14.4 L 66.6 14.4 L 69 12.6 L 69 3.7 Z';
    var g = '';
    if (livery === 'p5') {
      g += R(ox, 0, 0, Lc, 20, '#cfd5db');
      g += P(ox, 'M -1 7.7 Q 4.5 8.6 9.2 11.4 Q 11.4 12.3 16 12.3 L 70 12.3 L 70 14.6 L -1 14.6 Z', C.navy);
      g += R(ox, 0, 4.3, Lc, 0.25, C.red);
    } else {
      g += R(ox, 0, 0, Lc, 20, C.navy);
      g += P(ox, 'M 41.4 3.7 Q 46.4 8.6 52.2 14.4 L 70 14.4 L 70 3.7 Z', C.white) + P(ox, 'M 42.2 3.7 Q 47.2 8.6 53 14.4 L 70 14.4 L 70 3.7 Z', '#2b58a3');
      g += P(ox, 'M -1 7.8 Q 9 9.0 16.6 14.5 L -1 14.5 Z', C.white) + P(ox, 'M -1 8.5 Q 9.1 9.7 15.6 14.5 L -1 14.5 Z', C.red);
      g += R(ox, 0, 3.7, Lc, 0.6, C.red) + R(ox, 0, 4.3, Lc, 0.22, C.white);
    }
    g += L(ox, 5, 12.3, 67, 12.3, '#000', 0.5, ' stroke-opacity=".25"');
    g += P(ox, 'M 2.45 10.15 L 3.8 13.3 L 5.2 13.3 L 3.9 10.15 Z', '#141a22');
    g += win(ox, 5.2, 10.4, 2.8, 2.0, 0.25);
    g += R(ox, 8.6, 4.4, 1.9, 7.6, 'none', 0.2, ' stroke="#000" stroke-opacity=".35" stroke-width=".5"') + win(ox, 9.05, 9.8, 1.0, 1.5, 0.2);
    if (!cab) { g += R(ox, 52, 10.5, 12, 1.6, 'rgba(0,0,0,.3)', 0.15); for (var x = 52.6; x < 64; x += 0.9) g += L(ox, x, 10.6, x, 12.0, 'rgba(255,255,255,.35)', 0.4); }
    [18, 31, 44, 64].forEach(function (x) { g += L(ox, x, 4.4, x, 12.2, '#000', 0.4, ' stroke-opacity=".16"'); });
    var out = (cab ? '' : R(ox, 40, 14.3, 2.2, 0.6, '#3b4148', 0.1) + R(ox, 54, 14.3, 9, 0.4, '#3b4148', 0.1));
    out += body(ox, d, g);
    out += headlight(ox, 1.25, 7.0) + headlight(ox, 0.75, 4.9);
    out += P(ox, 'M 17 3.7 L 17 1.9 Q 17 1.2 17.8 1.2 L 48.2 1.2 Q 49 1.2 49 1.9 L 49 3.7 Z', '#2f3439');
    out += pilot(ox, 0, 4.4, true);
    return { svg: out + truck(ox, 12.5, 'loco') + truck(ox, 55.5, 'loco'), len: Lc };
  }

  // Siemens ACS-64 electric, cabs at both ends, Phase VI
  function acs64(ox) {
    var Lc = 67;
    var d = 'M 1.0 3.8 L 0.7 6.4 Q 0.65 8.1 1.5 9.1 L 3.9 12.7 Q 4.7 14.0 6.4 14.0 L 60.6 14.0 Q 62.3 14.0 63.1 12.7 L 65.5 9.1 Q 66.35 8.1 66.3 6.4 L 66.0 3.8 Z';
    var g = R(ox, 0, 0, Lc, 20, C.steel);
    g += P(ox, 'M -1 8.6 Q 5 9.6 10.6 12.5 Q 12.2 13.35 16 13.35 L 51 13.35 Q 54.8 13.35 56.4 12.5 Q 62 9.6 68 8.6 L 68 14.2 L -1 14.2 Z', C.navy);
    g += P(ox, 'M -1 7.9 Q 5 8.8 10.6 11.6 L 10.6 11.1 Q 5 8.3 -1 7.4 Z', C.red) + P(ox, 'M 68 7.9 Q 62 8.8 56.4 11.6 L 56.4 11.1 Q 62 8.3 68 7.4 Z', C.red);
    g += R(ox, 0, 3.8, Lc, 0.6, C.red) + R(ox, 0, 4.4, Lc, 0.25, C.navy);
    g += P(ox, 'M 2.3 9.5 L 4.1 12.4 L 4.8 12.4 L 3.0 9.5 Z', '#141a22') + P(ox, 'M 64.7 9.5 L 62.9 12.4 L 62.2 12.4 L 64.0 9.5 Z', '#141a22');
    g += P(ox, 'M 4.4 10.2 L 5.6 12.2 L 8.0 12.2 L 8.0 10.2 Z', C.glass) + P(ox, 'M 62.6 10.2 L 61.4 12.2 L 59.0 12.2 L 59.0 10.2 Z', C.glass);
    g += R(ox, 8.6, 4.5, 1.8, 7.6, 'none', 0.2, ' stroke="#000" stroke-opacity=".35" stroke-width=".5"') + R(ox, 56.6, 4.5, 1.8, 7.6, 'none', 0.2, ' stroke="#000" stroke-opacity=".35" stroke-width=".5"');
    [24, 33.5, 43].forEach(function (x) { g += L(ox, x, 4.6, x, 13.2, '#000', 0.4, ' stroke-opacity=".15"'); });
    g += R(ox, 26, 9.4, 14, 3.0, 'rgba(0,0,0,.12)', 0.2);
    var out = R(ox, 22, 13.9, 23, 0.5, '#4a5057', 0.15) + panto(ox, 17, 14.0, false) + panto(ox, 50, 14.0, true);
    out += body(ox, d, g);
    out += headlight(ox, 0.9, 6.0) + headlight(ox, 66.1, 6.0);
    out += R(ox, 18, 1.6, 31, 2.2, '#2f3439', 0.3);
    out += pilot(ox, 0, 3.6, true) + P(ox, 'M 65.5 3.8 L 66.8 1.3 L 66.5 0.8 L 63.4 0.8 L 63.4 3.8 Z', '#2b2f34');
    return { svg: out + truck(ox, 12.5, 'loco') + truck(ox, 54.5, 'loco'), len: Lc };
  }

  // Acela Express power car: long rounded nose, blue mask round the windshield, big side grille
  function acela1Power(ox) {
    var Lc = 69;
    var d = 'M 1.6 3.5 Q 0.1 3.6 0.1 5.0 Q 0.2 8.0 3.6 10.0 L 8.6 13.2 Q 10.0 14.0 12.0 14.0 L 69 14.0 L 69 3.5 Z';
    var g = R(ox, 0, 0, Lc, 20, C.steel);
    g += P(ox, 'M -1 2 L 12 2 Q 9 6 7.6 11.2 L -1 11.2 Z', '#edf0f2');
    g += P(ox, 'M -1 8.9 Q 3 10.0 7 10.6 Q 13 11.6 18.5 12.7 Q 20 13.3 25 13.3 L 70 13.3 L 70 14.2 L -1 14.2 Z', C.acBlue);
    g += P(ox, 'M 4.3 10.55 L 8.7 13.15 L 9.6 13.15 L 5.2 10.55 Z', '#141a22') + P(ox, 'M 9.4 11.1 L 10.6 12.8 L 12.8 12.8 L 12.8 11.1 Z', C.glass);
    g += R(ox, 14.2, 4.0, 2.0, 8.4, '#c3cad1', 0.2, ' stroke="#7f8890" stroke-width=".5"') + win(ox, 14.65, 9.6, 1.1, 1.7, 0.2);
    g += R(ox, 26, 6.4, 25, 6.0, '#e7eaed', 0.2, ' stroke="#aab3bb" stroke-width=".4"');
    for (var x = 26.6; x < 51; x += 0.75) g += L(ox, x, 6.6, x, 12.2, '#c4cad0', 0.4);
    g += R(ox, 0, 3.85, Lc, 0.28, C.red);
    var out = panto(ox, 60, 14.0, true) + R(ox, 30, 13.9, 16, 0.4, '#4a5057', 0.1);
    out += body(ox, d, g);
    out += headlight(ox, 0.6, 5.6);
    out += R(ox, 17, 1.8, 34, 1.9, '#2f3439', 0.3) + R(ox, -0.6, 2.4, 2.0, 0.8, '#1d2125', 0.2);
    return { svg: out + truck(ox, 11.5, 'loco') + truck(ox, 57, 'loco'), len: Lc };
  }

  // Avelia Liberty power car: white body, blue roof that dips round the windshield, duck-bill nose, red skirt
  function aveliaPower(ox) {
    var Lc = 72;
    var d = 'M 2.2 3.4 Q 0.3 3.4 0.1 4.6 Q 0.0 5.8 0.9 6.4 Q 3.6 8.2 6.0 10.4 L 9.6 12.9 Q 11.0 13.9 13.0 13.9 L 72 13.9 L 72 3.4 Z';
    var g = R(ox, 0, 0, Lc, 20, '#f2f3f5');
    g += P(ox, 'M -1 8.1 Q 4 8.8 7.2 10.6 Q 10.5 11.7 16 11.7 L 73 11.7 L 73 14.2 L -1 14.2 Z', C.avBlue);
    for (var x = 18; x < 50; x += 0.8) g += L(ox, x, 12.0, x, 13.6, 'rgba(255,255,255,.25)', 0.4);
    g += P(ox, 'M -1 2 L 4 2 Q 2.2 3.8 0.6 5.2 L -1 5.2 Z', '#3b4048');
    g += R(ox, 3, 3.4, Lc, 0.75, '#3b4048') + R(ox, 9, 4.15, Lc, 0.85, C.avRed);
    // blue block at the rear, dissolving forward in pixels
    g += R(ox, 58, 5.0, 15, 3.8, C.avBlue);
    for (var i = 0; i < 6; i++) for (var j = 0; j < 7; j++) if ((i * 7 + j * 3) % 5 < 4 - i * 0.6) g += R(ox, 57.4 - i * 0.6, 5.0 + j * 0.55, 0.42, 0.42, C.avBlue);
    g += P(ox, 'M 5.9 10.3 L 9.5 12.7 L 10.4 12.6 L 6.9 10.2 Z', '#141a22');
    g += P(ox, 'M 10.6 9.2 L 11.4 11.2 L 13.4 11.2 L 13.4 9.2 Z', C.glass, ' stroke="#0b1018" stroke-width=".4"');
    g += R(ox, 15.2, 5.2, 2.0, 6.3, 'none', 0.2, ' stroke="#9aa3ab" stroke-width=".5"');
    var out = panto(ox, 52, 13.9, true);
    out += body(ox, d, g);
    out += headlight(ox, 0.5, 5.4);
    out += R(ox, -0.6, 2.4, 2.0, 0.8, '#1d2125', 0.2);
    return { svg: out + truck(ox, 12, 'loco') + truck(ox, 60, 'loco'), len: Lc };
  }

  // EMD F40PH turned non-powered cab unit (NPCU, "cabbage"), Phase V, with its baggage door
  function npcu(ox) {
    var Lc = 56;
    var d = 'M 0.4 4.0 L 0.4 8.4 Q 0.5 9.2 1.6 9.3 L 3.8 9.4 L 4.6 12.8 Q 4.8 14.2 6.4 14.3 L 54.8 14.3 Q 56 14.3 56 13.2 L 56 4.0 Z';
    var g = R(ox, 0, 0, Lc, 20, '#cfd5db');
    g += P(ox, 'M -1 7.6 L 4.2 7.6 Q 7 7.8 9.6 12.6 Q 10.4 13.5 13 13.5 L 57 13.5 L 57 14.6 L -1 14.6 Z', C.navy);
    g += R(ox, 0, 4.6, Lc, 0.28, C.red);
    g += P(ox, 'M 3.95 9.6 L 4.7 12.7 L 5.3 12.7 L 4.6 9.6 Z', '#141a22') + win(ox, 5.8, 10.5, 3.2, 2.0, 0.25);
    // the roll-up baggage door
    g += R(ox, 21, 4.5, 8, 7.6, '#c3cad1', 0.2, ' stroke="#7f8890" stroke-width=".5"');
    for (var h = 5.1; h < 12; h += 0.6) g += L(ox, 21.3, h, 28.7, h, '#a2abb3', 0.45);
    [13, 33, 44].forEach(function (x) { g += L(ox, x, 4.6, x, 13.4, '#000', 0.4, ' stroke-opacity=".16"'); });
    g += R(ox, 36, 8.6, 16, 3.4, 'rgba(0,0,0,.18)', 0.2);
    var out = R(ox, 30, 14.1, 11, 1.1, '#c3cad1', 0.4, ' stroke="#8f979f" stroke-width=".4"') + R(ox, 43, 14.1, 9, 0.45, '#4a5057', 0.1);
    out += body(ox, d, g);
    out += headlight(ox, 0.5, 8.0) + headlight(ox, 0.5, 5.0);
    out += P(ox, 'M 15 4.0 L 15 2.2 Q 15 1.5 15.8 1.5 L 40.2 1.5 Q 41 1.5 41 2.2 L 41 4.0 Z', '#2f3439');
    out += pilot(ox, 0, 3.6, true);
    return { svg: out + truck(ox, 11, 'loco') + truck(ox, 45, 'loco'), len: Lc };
  }

  // HHP-8 turned cab car: Acela-style blue mask, red stripe, pantographs removed
  function hhp(ox) {
    var Lc = 67;
    var d = 'M 1.0 3.7 L 0.6 6.6 Q 0.6 8.2 1.6 9.2 L 4.0 12.6 Q 5.0 14.2 7.0 14.3 L 60 14.3 Q 62 14.2 63 12.6 L 65.4 9.2 Q 66.4 8.2 66.4 6.6 L 66 3.7 Z';
    var g = R(ox, 0, 0, Lc, 20, C.steel);
    g += P(ox, 'M -1 8.6 Q 4 9.6 8.5 11.2 Q 12 12.6 16 12.6 L 51 12.6 Q 55 12.6 58.5 11.2 Q 63 9.6 68 8.6 L 68 14.5 L -1 14.5 Z', C.acBlue);
    g += R(ox, 0, 3.7, Lc, 0.55, C.red);
    for (var x = 13; x < 55; x += 3.5) g += L(ox, x, 4.6, x, 12.2, '#b3bbc2', 0.4);
    g += P(ox, 'M 2.4 9.6 L 4.4 12.4 L 5.1 12.4 L 3.1 9.6 Z', '#141a22') + P(ox, 'M 64.6 9.6 L 62.6 12.4 L 61.9 12.4 L 63.9 9.6 Z', '#141a22');
    g += P(ox, 'M 5.0 10.4 L 6.2 12.2 L 8.6 12.2 L 8.6 10.4 Z', C.glass) + P(ox, 'M 62 10.4 L 60.8 12.2 L 58.4 12.2 L 58.4 10.4 Z', C.glass);
    g += R(ox, 9.3, 4.4, 1.8, 7.6, '#c8cfd5', 0.2, ' stroke="#7f8890" stroke-width=".5"') + R(ox, 55.9, 4.4, 1.8, 7.6, '#c8cfd5', 0.2, ' stroke="#7f8890" stroke-width=".5"');
    var out = body(ox, d, g);
    out += headlight(ox, 0.8, 6.0) + headlight(ox, 66.2, 6.0);
    out += R(ox, 18, 1.7, 31, 2.0, '#2f3439', 0.3);
    out += pilot(ox, 0, 3.4, true) + P(ox, 'M 65.5 3.7 L 66.8 1.3 L 66.5 0.8 L 63.6 0.8 L 63.6 3.7 Z', '#2b2f34');
    return { svg: out + truck(ox, 12.5, 'loco') + truck(ox, 54.5, 'loco'), len: Lc };
  }

  // ---------------- scenes ----------------
  function x0(ft) { return 4 + ft * S; }
  // lay units out left to right with a gap between them
  function train(units, gapFt) {
    var at = 0, out = '', gap = gapFt === undefined ? 1.6 : gapFt;
    units.forEach(function (u, i) {
      var r = u(x0(at));
      if (i > 0) out += joint(4, at - gap, gap, 4.6, 11.4);
      out += r.svg; at += r.len + gap;
    });
    return out;
  }
  var scenes = {
    acela2: function () { return train([aveliaPower, function (o) { return aveliaCar(o, true); }, aveliaCar], 1.2); },
    acela1: function () { return train([acela1Power, acelaCar]); },
    amfleet1: function () { return train([function (o) { return amfleet(o, 'I'); }, function (o) { return amfleet(o, 'I'); }]); },
    airo: function () { return train([function (o) { return charger(o, 'cascades'); }, airoCar]); },
    amfleet2: function () { return train([function (o) { return amfleet(o, 'II'); }, function (o) { return amfleet(o, 'II'); }]); },
    viewliner: function () { return train([function (o) { return viewliner(o, 'sleeper'); }, function (o) { return viewliner(o, 'sleeper'); }]); },
    vlDiner: function () { return train([function (o) { return viewliner(o, 'diner'); }, function (o) { return viewliner(o, 'bag'); }]); },
    superliner: function () { return train([function (o) { return superliner(o, 'coach'); }, function (o) { return superliner(o, 'coach'); }]); },
    superlinerSleeper: function () { return train([function (o) { return superliner(o, 'sleeper'); }, function (o) { return superliner(o, 'sleeper'); }]); },
    sightseer: function () { return train([function (o) { return superliner(o, 'sight'); }, function (o) { return superliner(o, 'diner'); }]); },
    alc42: function () { return train([function (o) { return charger(o, 'p6'); }, function (o) { return genesis(o, 'p5'); }]); },
    acs64: function () { return train([acs64, function (o) { return amfleet(o, 'I'); }]); },
    stateCar: function () { return train([function (o) { return charger(o, 'caltrans'); }, calCar]); },
    stateMidwest: function () { return train([function (o) { return charger(o, 'midwest'); }, ventureMidwest]); },
    stateNC: function () { return train([f59phi, piedmontCoach]); },
    metroCab: function () { return train([function (o) { return amfleet(o, 'metro'); }, function (o) { return amfleet(o, 'I'); }]); },
    cabUnit: function () { return train([npcu, function (o) { return amfleet(o, 'I'); }]); },
    p42c: function () { return train([function (o) { return genesis(o, 'p6', true); }, function (o) { return amfleet(o, 'I'); }]); },
    hhpCab: function () { return train([hhp, function (o) { return amfleet(o, 'I'); }]); }
  };
  var DEFS = '<defs>' +
    '<linearGradient id="rwShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".14" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>' +
    '<linearGradient id="rwSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f5f7"/><stop offset=".55" stop-color="#d9dee3"/><stop offset="1" stop-color="#b9c1c9"/></linearGradient>' +
    '<linearGradient id="rwGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#55698a"/><stop offset=".4" stop-color="#1c2a3e"/><stop offset="1" stop-color="#0c1420"/></linearGradient>' +
    '</defs>';
  function track() {
    var out = '<rect x="0" y="' + (RAIL + 1.5) + '" width="' + W + '" height="' + (H - RAIL) + '" fill="#cdc6ba"/>';
    for (var x = 1; x < W; x += 6.5) out += '<rect x="' + x + '" y="' + (RAIL + 1.4) + '" width="3.6" height="2.3" fill="#6e5f4f"/>';
    return out + '<rect x="0" y="' + RAIL + '" width="' + W + '" height="1.7" fill="#5d6268"/><rect x="0" y="' + RAIL + '" width="' + W + '" height=".5" fill="#aab0b6"/>';
  }
  function draw(key) {
    var f = scenes[key]; if (!f) return '';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-hidden="true">' + DEFS + track() + f() + '</svg>';
  }
  RW.art = { draw: draw, keys: Object.keys(scenes) };
})();
