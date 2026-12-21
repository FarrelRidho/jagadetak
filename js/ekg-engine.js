/* JagaDetak – mesin EKG sintetis
   Membuat sinyal 12 sadapan dari model gelombang (P, QRS, ST, T, U) per sadapan,
   jadwal irama (sinus, AF, flutter, blok AV, VT, VF, dll.), lalu menggambarnya di kertas EKG.
   Seluruh EKG adalah ilustrasi untuk latihan, bukan rekaman pasien. */
(function () {
  'use strict';
  var LEADS = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
  // Amplitudo dasar (mV): P, Q, R, S, T
  var BASE = {
    I: [.10, -.05, .70, -.10, .25], II: [.15, -.05, 1.0, -.15, .30], III: [.05, -.03, .40, -.12, .08],
    aVR: [-.12, 0, .12, -.75, -.25], aVL: [.04, -.04, .35, -.20, .10], aVF: [.10, -.04, .70, -.12, .20],
    V1: [.07, 0, .20, -1.0, .05], V2: [.07, 0, .40, -1.4, .40], V3: [.06, 0, .75, -.90, .45],
    V4: [.06, -.03, 1.3, -.55, .45], V5: [.06, -.06, 1.4, -.30, .35], V6: [.06, -.06, 1.1, -.15, .30]
  };
  // Kompleks lebar ventrikel (VT / ekstrasistol ventrikel): amplitudo utama per sadapan
  var VENT = { I: -.5, II: 1.3, III: 1.5, aVR: -1.1, aVL: -1.0, aVF: 1.4, V1: 1.3, V2: 1.4, V3: 1.5, V4: 1.6, V5: 1.3, V6: .9 };
  var FLUT = { I: .02, II: -.16, III: -.18, aVR: .08, aVL: .06, aVF: -.17, V1: .10, V2: .06, V3: .04, V4: .03, V5: .02, V6: .02 };
  var FIB = { I: .3, II: .7, III: .6, aVR: .4, aVL: .3, aVF: .6, V1: 1, V2: .8, V3: .5, V4: .4, V5: .35, V6: .3 };

  function g(t, c, w, a) { var d = (t - c) / w; return a * Math.exp(-0.5 * d * d); }
  function sig(x) { return 1 / (1 + Math.exp(-x)); }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ---------- Morfologi per sadapan ---------- */
  function morph(mods) {
    var M = {};
    LEADS.forEach(function (L) {
      var b = BASE[L];
      M[L] = { p: b[0], q: b[1], r: b[2], s: b[3], t: b[4], st: 0, k: 1, r2: 0, r2c: .11, s2: 0, delta: 0, u: .03, tW: .055, pW: .022, prSeg: 0, tC: 0, jw: 0, stShape: '', pNotch: 0, pNeg: 0 };
    });
    var set = function (leads, f) { leads.forEach(function (L) { f(M[L], L); }); };
    (mods || []).forEach(function (m) {
      switch (m) {
        case 'stemi_ant':
          set(['V1', 'V2', 'V3', 'V4'], function (x, L) { x.st = { V1: .18, V2: .38, V3: .40, V4: .30 }[L]; x.t = Math.max(x.t, .55) + .15; x.r *= .7; });
          set(['V5'], function (x) { x.st = .12; });
          set(['II', 'III', 'aVF'], function (x) { x.st = -.08; });
          break;
        case 'stemi_inf':
          set(['II', 'III', 'aVF'], function (x, L) { x.st = { II: .22, III: .32, aVF: .27 }[L]; x.t += .2; x.q = -.15; });
          set(['I', 'aVL'], function (x, L) { x.st = L === 'aVL' ? -.2 : -.08; x.t = L === 'aVL' ? -.12 : .05; });
          set(['V2'], function (x) { x.st = -.08; });
          break;
        case 'stemi_lat':
          set(['I', 'aVL', 'V5', 'V6'], function (x, L) { x.st = { I: .2, aVL: .25, V5: .22, V6: .2 }[L]; x.t += .18; });
          set(['III', 'aVF'], function (x, L) { x.st = L === 'III' ? -.18 : -.1; x.t = -.05; });
          break;
        case 'iskemia':
          set(['V4', 'V5', 'V6', 'I', 'II', 'aVF'], function (x, L) { x.st = { V4: -.15, V5: -.2, V6: -.18, I: -.1, II: -.12, aVF: -.1 }[L]; x.t = .05; });
          set(['aVR'], function (x) { x.st = .1; });
          break;
        case 'q_inf':
          set(['II', 'III', 'aVF'], function (x, L) { x.q = { II: -.3, III: -.45, aVF: -.38 }[L]; x.r *= .5; x.t = { II: -.15, III: -.2, aVF: -.18 }[L]; });
          break;
        case 'lvh':
          set(['V5'], function (x) { x.r = 2.7; x.st = -.12; x.t = -.25; });
          set(['V6'], function (x) { x.r = 2.2; x.st = -.12; x.t = -.22; });
          set(['V4'], function (x) { x.r = 2.0; x.t = .1; });
          set(['V1'], function (x) { x.s = -2.0; x.st = .06; x.t = .15; });
          set(['V2'], function (x) { x.s = -2.6; x.st = .1; x.t = .5; });
          set(['I', 'aVL'], function (x, L) { x.r = L === 'I' ? 1.2 : 1.2; x.st = -.08; x.t = -.15; });
          break;
        case 'rbbb':
          set(['V1', 'V2'], function (x, L) { x.r = .3; x.s = L === 'V1' ? -.45 : -.6; x.r2 = L === 'V1' ? .85 : .6; x.r2c = .11; x.t = -.2; x.st = -.05; });
          set(['I', 'V5', 'V6', 'aVL'], function (x) { x.s2 = -.3; });
          break;
        case 'lbbb':
          LEADS.forEach(function (L) { M[L].k = 1.75; });
          set(['V1', 'V2', 'V3'], function (x, L) { x.q = 0; x.r = .1; x.s = { V1: -1.4, V2: -2.0, V3: -1.6 }[L]; x.st = { V1: .15, V2: .25, V3: .2 }[L]; x.t = .45; });
          set(['I', 'aVL', 'V5', 'V6'], function (x, L) { x.q = 0; x.s = 0; x.r = { I: .9, aVL: .8, V5: 1.3, V6: 1.2 }[L]; x.r2 = x.r * .9; x.r2c = .085; x.st = -.12; x.t = -.3; });
          set(['V4'], function (x) { x.r = .7; x.s = -.7; x.t = .2; });
          break;
        case 'hiperk':
          LEADS.forEach(function (L) { var x = M[L]; x.t = x.t > 0 ? x.t * 2.6 + .25 : x.t * 1.5; x.tW = .032; x.p *= .4; });
          break;
        case 'hipok':
          LEADS.forEach(function (L) { var x = M[L]; x.t *= .3; x.u = ['V2', 'V3', 'V4'].indexOf(L) >= 0 ? .2 : .09; x.st = x.r > .5 ? -.06 : 0; });
          break;
        case 'perikarditis':
          ['I', 'II', 'aVF', 'V2', 'V3', 'V4', 'V5', 'V6'].forEach(function (L) { M[L].st = .14; M[L].prSeg = -.05; });
          M.III.st = .05; M.aVL.st = .03; M.aVR.st = -.12; M.aVR.prSeg = .05; M.V1.st = -.02;
          break;
        case 'lad':
          set(['I'], function (x) { x.r = 1.0; x.s = -.05; });
          set(['aVL'], function (x) { x.r = 1.1; x.s = -.05; x.q = -.08; x.t = .25; });
          set(['II'], function (x) { x.r = .35; x.s = -.55; x.q = 0; x.t = .12; });
          set(['III'], function (x) { x.r = .2; x.s = -1.0; x.q = 0; x.t = -.05; });
          set(['aVF'], function (x) { x.r = .25; x.s = -.8; x.q = 0; x.t = .05; });
          set(['aVR'], function (x) { x.r = .15; x.s = -.45; });
          break;
        case 'rad':
          set(['I'], function (x) { x.r = .15; x.s = -.6; x.q = 0; x.t = .1; });
          set(['aVL'], function (x) { x.r = .1; x.s = -.7; x.t = -.1; });
          set(['II'], function (x) { x.r = 1.0; x.s = -.1; });
          set(['III'], function (x) { x.r = 1.3; x.s = -.05; x.t = .2; });
          set(['aVF'], function (x) { x.r = 1.2; x.s = -.05; x.t = .2; });
          set(['aVR'], function (x) { x.r = .3; x.s = -.3; });
          set(['V1'], function (x) { x.r = 1.2; x.s = -.2; x.st = -.08; x.t = -.25; });
          set(['V2'], function (x) { x.r = 1.0; x.s = -.5; x.st = -.06; x.t = -.2; });
          set(['V3'], function (x) { x.t = -.1; });
          set(['V5', 'V6'], function (x) { x.r = .5; x.s = -.8; });
          break;
        case 'p_mitrale':
          LEADS.forEach(function (L) { M[L].pNotch = M[L].p; M[L].pW = .026; });
          M.V1.pNeg = -.12;
          break;
        case 'p_pulmonale':
          set(['II', 'III', 'aVF'], function (x, L) { x.p = { II: .32, III: .28, aVF: .3 }[L]; x.pW = .018; });
          set(['V1', 'V2'], function (x) { x.p = .2; x.pW = .018; });
          break;
        case 'longqt':
          LEADS.forEach(function (L) { M[L].tC = .16; M[L].tW = .075; });
          break;
        case 'osborn':
          ['II', 'III', 'aVF', 'V3', 'V4', 'V5', 'V6'].forEach(function (L) { M[L].jw = L.charAt(0) === 'V' ? .35 : .25; M[L].tC = .06; });
          break;
        case 'digoksin':
          ['I', 'II', 'aVF', 'V4', 'V5', 'V6'].forEach(function (L) { M[L].st = -.15; M[L].stShape = 'scoop'; M[L].t = .05; M[L].tC = -.04; });
          break;
        case 'brugada':
          set(['V1', 'V2'], function (x, L) { x.r = .15; x.s = -.5; x.r2 = .3; x.r2c = .09; x.st = L === 'V1' ? .35 : .4; x.stShape = 'coved'; x.t = -.25; });
          break;
        case 'wellens':
          set(['V2', 'V3', 'V4'], function (x, L) { x.t = { V2: -.55, V3: -.6, V4: -.4 }[L]; x.tW = .06; x.st = .03; });
          set(['V5'], function (x) { x.t = -.15; });
          break;
        case 'dewinter':
          ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'].forEach(function (L) { var x = M[L]; x.st = { V1: -.08, V2: -.2, V3: -.25, V4: -.25, V5: -.15, V6: -.1 }[L]; x.stShape = 'upslope'; x.t = { V1: .3, V2: .9, V3: 1.0, V4: .9, V5: .6, V6: .45 }[L]; x.tW = .05; });
          M.aVR.st = .1;
          break;
        case 'posterior':
          set(['V1', 'V2', 'V3'], function (x, L) { x.r = { V1: .7, V2: 1.2, V3: 1.3 }[L]; x.s = { V1: -.4, V2: -.5, V3: -.5 }[L]; x.st = { V1: -.15, V2: -.25, V3: -.2 }[L]; x.t = .35; });
          break;
        case 'pe':
          M.I.s = -.45; M.III.q = -.25; M.III.t = -.2; M.aVF.t = -.05;
          set(['V1', 'V2', 'V3'], function (x, L) { x.t = { V1: -.2, V2: -.3, V3: -.2 }[L]; });
          M.V1.r2 = .3; M.V1.r2c = .1;
          break;
        case 'earlyrepol':
          ['V2', 'V3', 'V4', 'V5'].forEach(function (L) { var x = M[L]; x.jw = .15; x.st = .12; x.t += .2; });
          M.II.jw = .08;
          break;
        case 'lowvolt':
          LEADS.forEach(function (L) { var x = M[L]; x.q *= .3; x.r *= .3; x.s *= .3; x.t *= .4; x.p *= .6; });
          break;
        case 'hiperakut':
          set(['V2', 'V3', 'V4'], function (x, L) { x.t = { V2: 1.0, V3: 1.15, V4: .9 }[L]; x.tW = .075; x.st = .06; });
          break;
        case 'reversal':
          var neg = function (x) { ['p', 'q', 'r', 's', 't', 'st', 'u', 'r2', 's2', 'delta', 'pNotch'].forEach(function (k) { x[k] = -x[k]; }); return x; };
          var t2 = M.II; M.II = M.III; M.III = t2; var t3 = M.aVR; M.aVR = M.aVL; M.aVL = t3; neg(M.I);
          break;
        case 'wpw':
          LEADS.forEach(function (L) { var x = M[L]; x.k = 1.25; x.delta = x.r > .4 ? .3 : x.r < .2 && x.s < -.5 ? -.15 : .1; x.q = 0; x.t *= x.r > .5 ? .5 : 1; });
          break;
      }
    });
    return M;
  }

  /* ---------- Jadwal irama ---------- */
  // Hasil: { beats: [{t (onset QRS), p (waktu P atau null), kind: 'n'|'v'|'w'}], ps: [P tanpa QRS], base: fn(t, L) }
  function schedule(r, D, seed) {
    var R = rng(seed || 7), beats = [], ps = [], base = null, t, i;
    var pr = r.pr || .16, type = r.type, rate = r.rate || 75;
    function sinus(rt, prv) {
      var rr = 60 / rt; t = .35 + R() * .3;
      while (t < D + 1) { beats.push({ t: t, p: t - prv, kind: 'n' }); t += rr * (1 + (R() - .5) * .04); }
    }
    switch (type) {
      case 'sinus': sinus(rate, pr); break;
      case 'avb1': sinus(rate, .32); break;
      case 'pvc':
        var rr0 = 60 / rate, every = r.every || 4; t = .4; i = 0;
        while (t < D + 1) {
          i++;
          if (i % every === 0) { var tv = t - rr0 + rr0 * .58; beats.push({ t: tv, p: null, kind: 'v' }); ps.push(t - pr); t += rr0; }
          else { beats.push({ t: t, p: t - pr, kind: 'n' }); t += rr0 * (1 + (R() - .5) * .03); }
        }
        break;
      case 'af':
        t = .2 + R() * .2;
        while (t < D + 1) { beats.push({ t: t, p: null, kind: 'n' }); t += .38 + R() * .62; }
        var fr = [4.3 + R(), 5.6 + R(), 6.8 + R()], ph = [R() * 6, R() * 6, R() * 6];
        base = function (tt, L) { return FIB[L] * .045 * (Math.sin(2 * Math.PI * fr[0] * tt + ph[0]) + .7 * Math.sin(2 * Math.PI * fr[1] * tt + ph[1]) + .5 * Math.sin(2 * Math.PI * fr[2] * tt + ph[2])); };
        break;
      case 'flutter':
        var fp = .2, ratio = r.ratio || 2, off = R() * fp;
        for (t = off + fp, i = 0; t < D + 1; t += fp, i++) if (i % ratio === 0) beats.push({ t: t + .14, p: null, kind: 'n' });
        base = function (tt, L) { var x = ((tt - off) / fp) % 1; if (x < 0) x += 1; var saw = x < .75 ? x / .75 : 1 - (x - .75) / .25; return FLUT[L] * (saw * 2 - 1); };
        break;
      case 'sinarr':
        t = .4; while (t < D + 1) { beats.push({ t: t, p: t - pr, kind: 'n' }); t += (60 / rate) * (1 + .22 * Math.sin(2 * Math.PI * t / 4.5)); }
        break;
      case 'mat':
        t = .3; while (t < D + 1) { var prv = .12 + R() * .08; beats.push({ t: t, p: t - prv, kind: 'n', pamp: R() < .33 ? -.5 : .5 + R() * 1.2, pw: .016 + R() * .014 }); t += .42 + R() * .3; }
        break;
      case 'junctional':
        for (t = .4; t < D + 1; t += 60 / rate) beats.push({ t: t, p: null, kind: 'n', retro: true });
        break;
      case 'aivr':
        for (t = .4; t < D + 1; t += 60 / rate) beats.push({ t: t, p: null, kind: 'v', amp: .85 });
        for (t = .2; t < D + 1; t += 60 / 62) ps.push(t);
        break;
      case 'avb21':
        var k3 = 0; for (t = .3; t < D + 1; t += .75, k3++) { if (k3 % 2) ps.push(t); else beats.push({ t: t + .18, p: t, kind: 'n' }); }
        break;
      case 'tdp':
        for (t = .2; t < D + 1; t += 60 / rate) beats.push({ t: t, p: null, kind: 'v', amp: 1.15 * Math.cos(2 * Math.PI * t / 2.6) + (Math.cos(2 * Math.PI * t / 2.6) >= 0 ? .15 : -.15) });
        break;
      case 'svt':
        for (t = .3; t < D + 1; t += 60 / rate) beats.push({ t: t, p: null, kind: 'n' });
        break;
      case 'vt':
        for (t = .2; t < D + 1; t += 60 / rate) beats.push({ t: t, p: null, kind: 'v' });
        break;
      case 'vf':
        var f2 = [4.1 + R(), 5.3 + R(), 6.2 + R(), 3.2 + R()], p2 = [R() * 6, R() * 6, R() * 6, R() * 6];
        base = function (tt, L) {
          var env = .55 + .45 * Math.sin(2 * Math.PI * .23 * tt + p2[0]);
          var s = Math.sin(2 * Math.PI * f2[0] * tt + p2[1]) + .6 * Math.sin(2 * Math.PI * f2[1] * tt + p2[2]) + .4 * Math.sin(2 * Math.PI * f2[2] * tt + p2[3]) + .3 * Math.sin(2 * Math.PI * f2[3] * tt);
          return (FIB[L] * .5 + .3) * .32 * env * s;
        };
        break;
      case 'asistol':
        base = function (tt) { return .02 * Math.sin(2 * Math.PI * .3 * tt); };
        break;
      case 'mobitz1':
        var seq = [.16, .26, .33, null], pp = .8, k = 0;
        for (t = .3; t < D + 1; t += pp, k++) { var v = seq[k % 4]; if (v == null) ps.push(t); else beats.push({ t: t + v, p: t, kind: 'n' }); }
        break;
      case 'mobitz2':
        var pp2 = .78, k2 = 0;
        for (t = .3; t < D + 1; t += pp2, k2++) { if (k2 % 3 === 2) ps.push(t); else beats.push({ t: t + .18, p: t, kind: 'n' }); }
        break;
      case 'avb3':
        for (t = .15; t < D + 1; t += 60 / 88) ps.push(t);
        for (t = .7; t < D + 1; t += 60 / (rate || 38)) beats.push({ t: t, p: null, kind: 'w' });
        break;
    }
    if (r.alt) beats.forEach(function (b, j) { b.amp = j % 2 ? .55 : 1; });
    return { beats: beats, ps: ps, base: base, D: D };
  }

  /* ---------- Sinyal ---------- */
  function beatQRS(m, tau, kind, L, amp) {
    if (kind === 'v') {
      var a = VENT[L] * (amp == null ? 1 : amp);
      return g(tau, .06, .03, a) + g(tau, .13, .032, -a * .35) + g(tau, .34, .07, -a * .32);
    }
    var k = kind === 'w' ? 1.6 : m.k;
    var y = g(tau, .012 * k, .008 * k, m.q) + g(tau, .036 * k, .012 * k, m.r) + g(tau, .064 * k, .011 * k, m.s);
    if (m.r2) y += g(tau, m.r2c * k, .016 * k, m.r2);
    if (m.s2) y += g(tau, .10 * k, .02, m.s2);
    if (m.delta) y += g(tau, .005, .022, m.delta);
    var J = .085 * k;
    if (m.st) {
      if (m.stShape === 'scoop') { var xs = (tau - J) / .24; if (xs > 0 && xs < 1) y += m.st * Math.sin(Math.PI * xs) * (1 - .3 * xs); }
      else if (m.stShape === 'coved') { var xc = (tau - J) / .2; if (tau > J - .01) y += m.st * sig((tau - J) / .006) * (xc < 1 ? Math.cos(xc * Math.PI / 2) : 0); }
      else if (m.stShape === 'upslope') { var xu = (tau - J) / .12; if (tau > J - .01 && xu < 1) y += m.st * sig((tau - J) / .006) * (1 - xu); }
      else y += m.st * sig((tau - J) / .008) * (1 - sig((tau - (J + .2 + m.tC)) / .035));
    }
    if (m.jw) y += g(tau, J + .01, .014, m.jw);
    y += g(tau, J + .19 + m.tC, m.tW, m.t);
    if (m.u) y += g(tau, J + .4 + m.tC, .04, m.u);
    if (kind === 'w') y = y * .9;
    return y;
  }
  function makeSignal(dx, D, seed) {
    var M = morph(dx.mods), S = schedule(dx.rhythm || { type: 'sinus', rate: 75 }, D || 10, seed);
    var Rn = rng((seed || 7) + 99), noise = [];
    for (var i = 0; i < 4000; i++) noise.push(Rn() - .5);
    function at(t, L) {
      var m = M[L], y = 0, j, b, tau;
      for (j = 0; j < S.beats.length; j++) {
        b = S.beats[j]; tau = t - b.t;
        if (tau > -.35 && tau < .75) {
          var bq = beatQRS(m, tau, b.kind, L, b.amp);
          y += b.kind === 'v' || b.amp == null ? bq : bq * b.amp;
          if (b.retro) y += g(tau, .16, .02, -m.p * .8);
          if (b.p != null && b.kind === 'n') {
            var tp = t - b.p, pa = b.pamp == null ? 1 : b.pamp;
            if (m.pNotch) y += g(tp, .035, .02, m.pNotch * .85) + g(tp, .095, .022, m.pNotch * .95);
            else y += g(tp, .05, b.pw || m.pW, m.p * pa);
            if (m.pNeg) y += g(tp, .1, .022, m.pNeg);
            if (m.prSeg) y += m.prSeg * sig((tp - .1) / .01) * (1 - sig((t - b.t) / .004));
          }
        }
      }
      for (j = 0; j < S.ps.length; j++) { var tq = t - S.ps[j]; if (tq > -.1 && tq < .2) y += g(tq, .05, m.pW, m.p || .1); }
      if (S.base) y += S.base(t, L);
      y += .025 * Math.sin(2 * Math.PI * .12 * t + L.length) + .006 * noise[Math.floor(t * 400) % 4000];
      if (dx.artefak && (L === 'I' || L === 'II' || L === 'III' || L === 'aVR' || L === 'aVL' || L === 'aVF')) y += .12 * noise[Math.floor(t * 90) % 4000] + .08 * Math.sin(2 * Math.PI * 5.5 * t);
      return y;
    }
    return { at: at, beats: S.beats, D: D || 10 };
  }

  /* ---------- Gambar kertas EKG ---------- */
  function grid(ctx, W, H, pxmm, dark) {
    ctx.fillStyle = dark ? '#0B1412' : '#FFF9F7'; ctx.fillRect(0, 0, W, H);
    if (dark) return;
    for (var mm = 0, x; mm * pxmm <= W; mm++) {
      x = Math.round(mm * pxmm) + .5; ctx.strokeStyle = mm % 5 ? '#F8D5D2' : '#EEA9A3'; ctx.lineWidth = mm % 5 ? .6 : 1;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (mm = 0; mm * pxmm <= H; mm++) {
      var y = Math.round(mm * pxmm) + .5; ctx.strokeStyle = mm % 5 ? '#F8D5D2' : '#EEA9A3'; ctx.lineWidth = mm % 5 ? .6 : 1;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
  }
  function trace(ctx, sig, L, t0, t1, x0, y0, pxmm, step) {
    var pxs = pxmm * 25, n = Math.ceil((t1 - t0) * pxs / (step || .5));
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var t = t0 + (t1 - t0) * i / n, x = x0 + (t - t0) * pxs, y = y0 - sig.at(t, L) * 10 * pxmm;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  function calib(ctx, x, y, pxmm, gain) {
    var h = 10 * (gain || 1) * pxmm;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + pxmm, y); ctx.lineTo(x + pxmm, y - h); ctx.lineTo(x + 4 * pxmm, y - h); ctx.lineTo(x + 4 * pxmm, y); ctx.lineTo(x + 5 * pxmm, y); ctx.stroke();
  }
  // EKG 12 sadapan (3 x 4 + strip irama II). Mengembalikan info skala untuk kaliper.
  function draw12(canvas, dx, seed, opt) {
    opt = opt || {};
    var cssW = canvas.clientWidth || canvas.parentNode.clientWidth || 900, dpr = window.devicePixelRatio || 1;
    var mmW = 262, mmH = 130, pxmm = cssW / mmW, cssH = mmH * pxmm;
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr); canvas.style.height = cssH + 'px';
    var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    grid(ctx, cssW, cssH, pxmm);
    var sigl = makeSignal(dx, 10, seed);
    var rows = [['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']];
    var x0 = 7 * pxmm, rowH = 30 * pxmm;
    ctx.strokeStyle = '#141414'; ctx.lineWidth = Math.max(1, pxmm * .26); ctx.lineJoin = 'round';
    ctx.font = '600 ' + Math.max(10, 3.2 * pxmm) + 'px "Plus Jakarta Sans",sans-serif'; ctx.fillStyle = '#141414';
    for (var r = 0; r < 4; r++) {
      var yb = (r * 30 + 20) * pxmm;
      calib(ctx, 1 * pxmm, yb, pxmm);
      if (r < 3) {
        for (var c = 0; c < 4; c++) {
          var L = rows[r][c], t0 = c * 2.5, xs = x0 + c * 62.5 * pxmm;
          trace(ctx, sigl, L, t0, t0 + 2.5, xs, yb, pxmm);
          ctx.fillText(L, xs + 1.5 * pxmm, yb - 11 * pxmm);
          if (c) { ctx.beginPath(); ctx.moveTo(xs, yb - 4 * pxmm); ctx.lineTo(xs, yb + 4 * pxmm); ctx.stroke(); }
        }
      } else {
        trace(ctx, sigl, 'II', 0, 10, x0, yb, pxmm);
        ctx.fillText('II', x0 + 1.5 * pxmm, yb - 11 * pxmm);
      }
    }
    ctx.font = Math.max(9, 2.6 * pxmm) + 'px "Plus Jakarta Sans",sans-serif'; ctx.fillStyle = '#7A5A57';
    ctx.fillText('25 mm/s · 10 mm/mV · EKG ilustrasi untuk latihan', cssW - 72 * pxmm, cssH - 2 * pxmm);
    return { pxmm: pxmm, x0: x0, sig: sigl };
  }
  // Satu strip (untuk materi/atlas kecil)
  function drawStrip(canvas, dx, seed, lead, secs, opt) {
    opt = opt || {};
    var cssW = canvas.clientWidth || 600, dpr = window.devicePixelRatio || 1, mmH = opt.mmH || 30;
    var pxmm = cssW / (secs * 25 + 6), cssH = mmH * pxmm;
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr); canvas.style.height = cssH + 'px';
    var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    grid(ctx, cssW, cssH, pxmm);
    var s = makeSignal(dx, secs, seed), yb = (mmH * (opt.base || .62)) * pxmm, gain = opt.gain || 1;
    ctx.strokeStyle = '#141414'; ctx.lineWidth = Math.max(1.2, pxmm * .28);
    calib(ctx, .5 * pxmm, yb, pxmm, gain);
    var sg = gain === 1 ? s : { at: function (t, L) { return s.at(t, L) * gain; } };
    trace(ctx, sg, lead || 'II', 0, secs, 6 * pxmm, yb, pxmm, .4);
    ctx.font = '600 ' + Math.min(15, Math.max(11, 3.4 * pxmm)) + 'px "Plus Jakarta Sans",sans-serif'; ctx.fillStyle = '#141414';
    ctx.fillText(lead || 'II', 7 * pxmm, Math.min(18, 4.5 * pxmm));
    return { pxmm: pxmm, x0: 6 * pxmm, yb: yb, sig: s, ctx: ctx };
  }

  /* ---------- Monitor bergerak ---------- */
  function Monitor(canvas, onBeat) {
    this.c = canvas; this.onBeat = onBeat; this.run = false; this.dx = null;
  }
  Monitor.prototype.start = function (dx, seed) {
    this.dx = dx; this.sig = makeSignal(dx, 62, seed); this.t = 0; this.last = null; this.bi = 0;
    var c = this.c, dpr = window.devicePixelRatio || 1, W = c.clientWidth || 700, H = Math.max(170, Math.min(240, W * .32));
    c.width = W * dpr; c.height = H * dpr; c.style.height = H + 'px';
    this.W = W; this.H = H; this.ctx = c.getContext('2d'); this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.fillStyle = '#06110F'; this.ctx.fillRect(0, 0, W, H);
    this.pxs = W / 6; this.px = 0; this.prevY = null;
    if (!this.run) { this.run = true; var self = this; this.raf = requestAnimationFrame(function f(ts) { if (!self.run) return; self.frame(ts); self.raf = requestAnimationFrame(f); }); }
  };
  Monitor.prototype.stop = function () { this.run = false; cancelAnimationFrame(this.raf); };
  Monitor.prototype.frame = function (ts) {
    if (this.last == null) { this.last = ts; return; }
    var dt = Math.min(.05, (ts - this.last) / 1000); this.last = ts;
    var ctx = this.ctx, H = this.H, W = this.W, mid = H * .58, gain = H * .3;
    var steps = Math.max(1, Math.round(dt * this.pxs));
    for (var i = 0; i < steps; i++) {
      this.t += 1 / this.pxs; if (this.t >= 61) { this.t = 0; this.bi = 0; }
      var x = this.px, y = mid - this.sig.at(this.t, 'II') * gain;
      ctx.fillStyle = '#06110F'; ctx.fillRect(x + 1, 0, 14, H);
      if (this.prevY != null && x > 0) {
        ctx.strokeStyle = '#3BF08A'; ctx.lineWidth = 2; ctx.shadowColor = '#3BF08A'; ctx.shadowBlur = 4;
        ctx.beginPath(); ctx.moveTo(x - 1, this.prevY); ctx.lineTo(x, y); ctx.stroke(); ctx.shadowBlur = 0;
      }
      this.prevY = y; this.px++; if (this.px >= W) { this.px = 0; this.prevY = null; }
      var b = this.sig.beats;
      while (this.bi < b.length && b[this.bi].t + .03 <= this.t) { if (this.onBeat) this.onBeat(this.bi, b); this.bi++; }
    }
  };

  window.EKG = { LEADS: LEADS, makeSignal: makeSignal, draw12: draw12, drawStrip: drawStrip, Monitor: Monitor };
})();
