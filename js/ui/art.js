// Right of Way: simple side-view drawings of each equipment type, built as inline SVG.
// Original schematic illustrations, not to scale between types.
(function () {
  'use strict';
  var C = { mid: '#13233f', blue: '#2a63ad', red: '#c8202f', steel: '#c4cad0', steelDk: '#9aa3ab', glass: '#22303d', white: '#ffffff', rail: '#6b6f73', wheel: '#2b2f33', cream: '#e9e4d6' };
  var RAIL = 92;

  function rect(x, y, w, h, fill, r, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function trucks(x, w, single) {
    var out = '', ys = RAIL - 5;
    (single ? [x + w / 2] : [x + 18, x + w - 18]).forEach(function (cx) {
      out += rect(cx - 13, ys - 7, 26, 6, C.wheel, 1);
      out += '<circle cx="' + (cx - 7) + '" cy="' + ys + '" r="4.5" fill="' + C.wheel + '"/><circle cx="' + (cx + 7) + '" cy="' + ys + '" r="4.5" fill="' + C.wheel + '"/>';
    });
    return out;
  }
  function windows(x, y, w, n, ww, wh, fill) {
    var out = '', gap = (w - n * ww) / (n + 1);
    for (var i = 0; i < n; i++) out += rect((x + gap + i * (ww + gap)).toFixed(1), y, ww, wh, fill || C.glass, 1.5);
    return out;
  }
  function ribs(x, y, w, h) { var out = ''; for (var i = x + 4; i < x + w - 2; i += 5) out += rect(i, y, 0.6, h, C.steelDk); return out; }
  function stripe(x, y, w) { return rect(x, y, w, 2, C.red) + rect(x, y + 2, w, 1.2, C.white) + rect(x, y + 3.2, w, 2, C.blue); }
  // single-level car: kind amfleet (stainless, small windows), viewliner (two window rows), diner, baggage, amfleet2, venture
  function car(x, w, kind) {
    var top = 44, h = RAIL - 12 - top, out = '';
    var body = kind === 'phase7' ? C.mid : C.steel;
    out += rect(x, top, w, h, body, 5);
    if (kind === 'amfleet' || kind === 'amfleet2') { out += ribs(x, top + 22, w, h - 23); out += windows(x, top + 8, w, kind === 'amfleet' ? 11 : 9, 7, 9); out += stripe(x, top + 20, w); }
    if (kind === 'viewliner') { out += windows(x, top + 4, w, 8, 6, 5); out += windows(x, top + 13, w, 8, 9, 9); out += stripe(x, top + 25, w); }
    if (kind === 'diner') { out += windows(x, top + 9, w, 5, 14, 10); out += stripe(x, top + 23, w); }
    if (kind === 'baggage') { out += rect(x + w / 2 - 9, top + 6, 18, h - 9, C.steelDk, 1); out += stripe(x, top + 22, w); }
    if (kind === 'phase7') { out += windows(x, top + 9, w, 6, 14, 10, '#0c1626'); out += '<path d="M' + x + ' ' + (top + 26) + ' Q ' + (x + w / 2) + ' ' + (top + 18) + ' ' + (x + w) + ' ' + (top + 24) + '" stroke="' + C.white + '" stroke-width="1.6" fill="none"/>'; out += rect(x, top + 28, w, h - 29, C.blue, 0); }
    if (kind === 'venture') { out += windows(x, top + 8, w, 6, 14, 11); out += rect(x, top + 24, w, 4, C.blue); }
    return out + trucks(x, w);
  }
  // bilevel car: kind coach, sleeper, sightseer, california
  function bilevel(x, w, kind) {
    var top = 22, h = RAIL - 12 - top, out = '';
    out += rect(x, top, w, h, kind === 'california' ? C.steel : C.steel, 7);
    if (kind === 'coach') { out += windows(x, top + 8, w, 9, 10, 12); out += windows(x, top + 34, w, 5, 9, 9); }
    if (kind === 'sleeper') { out += windows(x, top + 8, w, 7, 8, 12); out += windows(x, top + 34, w, 7, 8, 10); }
    if (kind === 'sightseer') { out += rect(x + 8, top + 4, w - 16, 20, C.glass, 4); out += windows(x, top + 34, w, 4, 10, 9); }
    if (kind === 'california') { out += windows(x, top + 8, w, 7, 12, 12); out += windows(x, top + 34, w, 6, 10, 9); out += rect(x, top + 28, w, 3, C.blue); }
    if (kind !== 'california') out += stripe(x, top + 27, w);
    return out + trucks(x, w);
  }
  // locomotives and power cars
  function alc42(x) {
    var top = 34, w = 92, out = '';
    out += '<path d="M' + x + ' ' + (RAIL - 12) + ' L' + x + ' ' + (top + 14) + ' L' + (x + 14) + ' ' + top + ' L' + (x + w) + ' ' + top + ' L' + (x + w) + ' ' + (RAIL - 12) + ' Z" fill="' + C.mid + '"/>';
    out += '<path d="M' + x + ' ' + (RAIL - 12) + ' L' + x + ' ' + (top + 14) + ' L' + (x + 14) + ' ' + top + ' L' + (x + 24) + ' ' + top + ' Q ' + (x + 20) + ' ' + (top + 30) + ' ' + (x + 34) + ' ' + (RAIL - 12) + ' Z" fill="' + C.red + '"/>';
    out += '<path d="M' + (x + 34) + ' ' + (RAIL - 12) + ' Q ' + (x + 20) + ' ' + (top + 30) + ' ' + (x + 24) + ' ' + top + '" stroke="' + C.white + '" stroke-width="1.8" fill="none"/>';
    out += rect(x + 40, top + 24, w - 40, RAIL - 12 - top - 24, C.blue);
    out += '<path d="M' + (x + 40) + ' ' + (top + 24) + ' Q ' + (x + 66) + ' ' + (top + 18) + ' ' + (x + w) + ' ' + (top + 22) + '" stroke="' + C.white + '" stroke-width="1.4" fill="none"/>';
    out += rect(x + 5, top + 6, 10, 8, C.glass, 1);
    return out + trucks(x + 4, w - 8);
  }
  function genesis(x) {
    var top = 34, w = 88, out = '';
    out += '<path d="M' + x + ' ' + (RAIL - 12) + ' L' + (x + 4) + ' ' + (top + 8) + ' Q ' + (x + 8) + ' ' + top + ' ' + (x + 20) + ' ' + top + ' L' + (x + w) + ' ' + top + ' L' + (x + w) + ' ' + (RAIL - 12) + ' Z" fill="' + C.steel + '"/>';
    out += rect(x + 8, top + 5, 11, 8, C.glass, 1) + stripe(x + 2, top + 22, w - 2);
    return out + trucks(x + 4, w - 8);
  }
  function acs64(x) {
    var top = 36, w = 80, out = '';
    out += '<path d="M' + (x + 30) + ' ' + top + ' L' + (x + 40) + ' ' + (top - 14) + ' L' + (x + 52) + ' ' + top + '" stroke="' + C.wheel + '" stroke-width="1.5" fill="none"/>';
    out += '<path d="M' + x + ' ' + (RAIL - 12) + ' L' + x + ' ' + (top + 10) + ' Q ' + x + ' ' + top + ' ' + (x + 10) + ' ' + top + ' L' + (x + w) + ' ' + top + ' L' + (x + w) + ' ' + (RAIL - 12) + ' Z" fill="' + C.steel + '"/>';
    out += rect(x + 3, top + 5, 10, 8, C.glass, 1) + rect(x, top + 22, w, 3, C.red) + rect(x, top + 25, w, 4, C.blue);
    return out + trucks(x + 4, w - 8);
  }
  function powerCar(x, gen) {
    var top = 38, w = 86, out = '';
    var body = gen === 2 ? '#f4f6f8' : C.steel;
    out += '<path d="M' + x + ' ' + (RAIL - 12) + ' L' + x + ' ' + (RAIL - 20) + ' Q ' + (x + 10) + ' ' + top + ' ' + (x + 42) + ' ' + top + ' L' + (x + w) + ' ' + top + ' L' + (x + w) + ' ' + (RAIL - 12) + ' Z" fill="' + body + '" stroke="#7d8894" stroke-width="0.8"/>';
    out += '<path d="M' + (x + 14) + ' ' + (top + 10) + ' Q ' + (x + 22) + ' ' + (top + 3) + ' ' + (x + 38) + ' ' + (top + 3) + ' L' + (x + 38) + ' ' + (top + 12) + ' Z" fill="' + C.glass + '"/>';
    out += rect(x + 10, top + 26, w - 10, 4, gen === 2 ? C.mid : C.blue);
    out += '<path d="M' + (x + 52) + ' ' + top + ' L' + (x + 60) + ' ' + (top - 12) + ' L' + (x + 70) + ' ' + top + '" stroke="' + C.wheel + '" stroke-width="1.4" fill="none"/>';
    return out + trucks(x + 4, w - 8);
  }
  function hsCar(x, w, gen) {
    var top = 38, out = rect(x, top, w, RAIL - 12 - top, gen === 2 ? '#f4f6f8' : C.steel, 4, ' stroke="#7d8894" stroke-width="0.8"');
    out += windows(x, top + 8, w, gen === 2 ? 6 : 7, gen === 2 ? 16 : 11, 10) + rect(x, top + 26, w, 4, gen === 2 ? C.mid : C.blue);
    return out + trucks(x, w);
  }
  function airoCab(x) {
    var top = 40, w = 96, out = '';
    out += '<path d="M' + x + ' ' + (RAIL - 12) + ' L' + x + ' ' + (RAIL - 22) + ' Q ' + (x + 6) + ' ' + top + ' ' + (x + 30) + ' ' + top + ' L' + (x + w) + ' ' + top + ' L' + (x + w) + ' ' + (RAIL - 12) + ' Z" fill="' + C.mid + '"/>';
    out += '<path d="M' + x + ' ' + (RAIL - 12) + ' L' + x + ' ' + (RAIL - 22) + ' Q ' + (x + 6) + ' ' + top + ' ' + (x + 30) + ' ' + top + ' L' + (x + 36) + ' ' + top + ' Q ' + (x + 22) + ' ' + (top + 26) + ' ' + (x + 34) + ' ' + (RAIL - 12) + ' Z" fill="' + C.red + '"/>';
    out += '<path d="M' + (x + 34) + ' ' + (RAIL - 12) + ' Q ' + (x + 22) + ' ' + (top + 26) + ' ' + (x + 36) + ' ' + top + '" stroke="' + C.white + '" stroke-width="1.6" fill="none"/>';
    out += rect(x + 12, top + 4, 14, 7, C.glass, 2) + windows(x + 38, top + 8, w - 40, 3, 14, 10, '#0c1626') + rect(x + 38, top + 26, w - 38, RAIL - 12 - top - 26, C.blue);
    return out + trucks(x + 4, w - 8);
  }
  function talgo(x, n) {
    var out = '', top = 50;
    for (var i = 0; i < (n || 4); i++) { var cx = x + i * 44; out += rect(cx, top, 42, RAIL - 10 - top, C.cream, 3) + windows(cx, top + 6, 42, 2, 12, 9) + rect(cx, top + 20, 42, 3, '#2e5e3e'); out += '<circle cx="' + (cx + 42) + '" cy="' + (RAIL - 5) + '" r="4.5" fill="' + C.wheel + '"/>'; }
    return out;
  }
  function sc44(x) {
    var top = 36, w = 84, out = '';
    out += '<path d="M' + x + ' ' + (RAIL - 12) + ' L' + x + ' ' + (top + 14) + ' L' + (x + 14) + ' ' + top + ' L' + (x + w) + ' ' + top + ' L' + (x + w) + ' ' + (RAIL - 12) + ' Z" fill="' + C.steel + '"/>';
    out += rect(x + 5, top + 6, 10, 8, C.glass, 1) + rect(x, top + 26, w, 6, C.blue);
    return out + trucks(x + 4, w - 8);
  }

  var ART = {
    acela2: function () { return powerCar(4, 2) + hsCar(94, 120, 2) + hsCar(218, 120, 2); },
    acela1: function () { return powerCar(4, 1) + hsCar(94, 120, 1) + hsCar(218, 120, 1); },
    amfleet1: function () { return acs64(4) + car(88, 126, 'amfleet') + car(218, 126, 'amfleet'); },
    airo: function () { return airoCab(4) + car(102, 126, 'phase7') + talgo(232, 3); },
    amfleet2: function () { return alc42(4) + car(100, 126, 'amfleet2') + car(230, 126, 'amfleet2'); },
    viewliner: function () { return car(4, 130, 'viewliner') + car(138, 130, 'viewliner'); },
    vlDiner: function () { return car(4, 130, 'diner') + car(138, 130, 'baggage'); },
    superliner: function () { return bilevel(4, 132, 'coach') + bilevel(140, 132, 'coach'); },
    superlinerSleeper: function () { return bilevel(4, 132, 'sleeper') + bilevel(140, 132, 'sleeper'); },
    sightseer: function () { return bilevel(4, 132, 'sightseer') + bilevel(140, 132, 'coach'); },
    alc42: function () { return alc42(4) + genesis(100) + car(192, 140, 'phase7'); },
    acs64: function () { return acs64(4) + car(88, 126, 'amfleet') + car(218, 126, 'amfleet'); },
    stateCar: function () { return sc44(4) + bilevel(92, 128, 'california') + car(224, 116, 'venture'); }
  };
  function draw(key) {
    var f = ART[key]; if (!f) return '';
    return '<svg viewBox="0 0 360 100" width="360" height="100" role="img" aria-hidden="true">' + rect(0, RAIL - 1, 360, 2, C.rail) + f() + '</svg>';
  }
  RW.art = { draw: draw, keys: Object.keys(ART) };
})();
