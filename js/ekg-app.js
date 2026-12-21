/* JagaDetak – Asah EKG: materi, atlas, kuis, monitor, kasus klinis, dan streak harian */
(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var DX = window.EKG_DX, CASES = window.EKG_CASES, STEPS = window.EKG_STEPS, CAT = window.EKG_CAT;
  var byId = {}; DX.forEach(function (d) { byId[d.id] = d; });
  var GOAL = 5, KEY = 'jd_ekg_v1';
  function strip(h) { return String(h).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function seed() { return Math.floor(Math.random() * 1e9); }
  function toast(t) { var x = $('#ekgToast'); if (!x) { x = document.createElement('div'); x.id = 'ekgToast'; x.className = 'toast'; x.setAttribute('role', 'status'); document.body.appendChild(x); } x.textContent = t; x.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { x.hidden = true; }, 1800); }

  /* ================= Progres & streak ================= */
  function dkey(d) { d = d || new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  var P = load() || { log: {}, xp: 0, stats: {}, cases: {} };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } }
  function dayDone(k) { return P.log[k] && P.log[k].n >= GOAL; }
  function streak() {
    var d = new Date(), n = 0;
    if (!dayDone(dkey(d))) d.setDate(d.getDate() - 1);
    while (dayDone(dkey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function best() {
    var ks = Object.keys(P.log).filter(dayDone).sort(), b = 0, run = 0, prev = null;
    ks.forEach(function (k) { var d = new Date(k + 'T00:00'); if (prev && (d - prev) / 864e5 === 1) run++; else run = 1; b = Math.max(b, run); prev = d; });
    return b;
  }
  function level(xp) { return xp >= 2000 ? 'Ahli' : xp >= 900 ? 'Mahir' : xp >= 300 ? 'Terampil' : 'Pemula'; }
  function record(dxId, ok) {
    var k = dkey(), was = dayDone(k);
    P.log[k] = P.log[k] || { n: 0, c: 0 }; P.log[k].n++; if (ok) P.log[k].c++;
    P.xp += ok ? 10 : 2;
    if (dxId) { var s = P.stats[dxId] = P.stats[dxId] || [0, 0]; s[1]++; if (ok) s[0]++; }
    save(); renderProgress();
    toast(ok ? 'Benar! +10 XP' : 'Belum tepat · +2 XP');
    if (!was && dayDone(k)) setTimeout(function () {
      var s = streak();
      $('#celTitle').textContent = 'Streak ' + s + ' hari!';
      $('#celText').textContent = s > 1 ? 'Target hari ini tercapai. Pertahankan besok agar streak terus menyala.' : 'Target hari ini tercapai. Kembali besok untuk melanjutkan streak.';
      $('#celebrate').hidden = false;
    }, 700);
  }
  function renderProgress() {
    var s = streak(), k = dkey(), today = P.log[k] || { n: 0, c: 0 }, n = Math.min(today.n, GOAL);
    var on = s > 0 || dayDone(k);
    $('#hdStreak').textContent = s; $('#scStreak').textContent = s;
    $('#hdFlame').classList.toggle('off', !on); $('#scFlame').classList.toggle('off', !on);
    $('#scSub').textContent = dayDone(k) ? 'Target hari ini selesai. Sampai jumpa besok!' : s ? 'Selesaikan ' + (GOAL - n) + ' soal lagi hari ini agar streak tidak putus.' : 'Selesaikan ' + GOAL + ' soal hari ini untuk memulai streak.';
    $('#goalTxt').textContent = today.n + ' / ' + GOAL + ' soal'; $('#goalBar').style.width = (n / GOAL * 100) + '%';
    $('#btnDaily').textContent = dayDone(k) ? 'Latihan tambahan' : today.n ? 'Lanjutkan latihan harian' : 'Mulai latihan harian';
    var w = [], names = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    for (var i = 6; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); var kk = dkey(d); w.push('<div class="' + (dayDone(kk) ? 'done ' : '') + (i === 0 ? 'today' : '') + '"><i>' + (dayDone(kk) ? '🔥' : '') + '</i>' + names[d.getDay()] + '</div>'); }
    $('#week').innerHTML = w.join('');
    var tn = 0, tc = 0; Object.keys(P.log).forEach(function (x) { tn += P.log[x].n; tc += P.log[x].c; });
    $('#stXp').textContent = P.xp; $('#stLv').textContent = level(P.xp); $('#stBest').textContent = Math.max(best(), s); $('#stAcc').textContent = tn ? Math.round(tc / tn * 100) + '%' : '–';
    // Kemajuan per kategori
    var rows = Object.keys(CAT).map(function (c) {
      var ids = DX.filter(function (d) { return d.cat === c; }), a = 0, ok = 0, seen = 0;
      ids.forEach(function (d) { var st = P.stats[d.id]; if (st) { a += st[1]; ok += st[0]; seen++; } });
      var pct = a ? Math.round(ok / a * 100) : 0;
      return '<div class="mrow"><span>' + CAT[c] + '</span><div class="bar"><i style="width:' + pct + '%"></i></div><span>' + (a ? pct + '%' : '–') + '</span></div>';
    });
    $('#mastery').innerHTML = rows.join('') + '<p class="cal-note">Persentase jawaban benar per kelompok topik.</p>';
    var weak = DX.filter(function (d) { var st = P.stats[d.id]; return st && st[1] >= 1 && st[0] / st[1] < .6; }).slice(0, 4);
    $('#weak').innerHTML = weak.length ? '<div class="weak"><b>Perlu diulang:</b> ' + weak.map(function (d) { return '<a href="#" data-atlas="' + d.id + '">' + d.name + '</a>'; }).join(' · ') + '</div>' : '';
  }

  /* ================= Navigasi sub-menu ================= */
  var cur = 'home';
  function sub(name) {
    cur = name;
    $$('.subtabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.sub === name); });
    $$('[data-subpane]').forEach(function (p) { p.hidden = p.dataset.subpane !== name; });
    if (name !== 'monitor') mon.stop(); else monStart();
    if (name === 'materi' && !$('#matBody').innerHTML) step(0);
    if (name === 'atlas' && !$('#atlasView').innerHTML) atlas('normal');
    if (name === 'kuis' && !$('#quiz').innerHTML) newQuiz();
    if (name === 'kasus') kasusList();
    window.scrollTo({ top: 0 });
  }

  /* ================= Materi ================= */
  var curStep = 0, FIGS = window.EKG_FIGS || [];
  function dxOf(x) { return typeof x === 'string' ? byId[x] : x; }
  function step(i) {
    curStep = i;
    $('#steps').innerHTML = STEPS.map(function (s, k) { return '<li><button type="button" data-step="' + k + '" aria-current="' + (k === i) + '"><span>' + (k + 1) + '</span>' + s.t + '</button></li>'; }).join('');
    var s = STEPS[i], h = '<span class="tag">Langkah ' + (i + 1) + ' dari ' + STEPS.length + '</span><h2 style="margin-top:8px">' + s.t + '</h2><p>' + s.d + '</p>';
    if (s.fig === 'rate') h += '<div class="rate-ctl"><label for="rateR">Coba ubah laju</label><input type="range" id="rateR" min="40" max="180" step="5" value="75"></div><div class="cvwrap"><canvas id="figCv"></canvas></div><div class="rate-out" id="rateOut"></div><h3 class="h2s" style="margin-top:16px">Contoh</h3>';
    var figs = FIGS[i] || [];
    h += '<div class="panels">' + figs.map(function (f, k) {
      var leads = f.leads || [f.lead || 'II'];
      var title = f.t.replace(/^(Normal|Abnormal): /, '');
      var cvs = f.twelve ? '<div class="cvwrap wide"><canvas id="pc' + k + '_0"></canvas></div><p class="cal-note">Klik dua titik untuk kaliper; di HP geser ke samping. <span class="cal-out"></span></p>'
        : leads.map(function (L, j) { return '<canvas id="pc' + k + '_' + j + '"></canvas>'; }).join('');
      return '<div class="panel' + (f.bad ? ' bad' : '') + (f.twelve || f.count6 ? ' pfull' : '') + '"><div class="ptitle"><span class="ptag">' + (f.bad ? (f.twelve ? 'Latihan' : 'Abnormal') : 'Normal') + '</span>' + title + '</div>' + cvs + '<p class="pnote" id="pn' + k + '">' + (f.n || '') + '</p>' + (f.bad && (f.atlas || typeof f.dx === 'string') ? '<button type="button" class="plink" data-atlas="' + (f.atlas || f.dx) + '">Lihat lengkap di Atlas →</button>' : '') + (f.twelve ? '<div class="rate-out">' + window.EKG_CONCL + '</div>' : '') + '</div>';
    }).join('') + '</div>';
    h += '<div class="mat-nav"><button type="button" class="btn" data-step="' + Math.max(0, i - 1) + '"' + (i ? '' : ' disabled') + '>← Sebelumnya</button>' + (i < STEPS.length - 1 ? '<button type="button" class="btn pri" data-step="' + (i + 1) + '">Berikutnya →</button>' : '<button type="button" class="btn pri" data-sub="atlas">Lanjut ke Atlas EKG →</button>') + '</div>';
    $('#matBody').innerHTML = h;
    requestAnimationFrame(function () { fig(s.fig); panels(figs); });
  }
  function panels(figs) {
    figs.forEach(function (f, k) {
      var d = dxOf(f.dx), sd = 101 + k * 7 + curStep * 31;
      if (f.twelve) { var cv = $('#pc' + k + '_0'); var info = EKG.draw12(cv, d, sd); caliper(cv, info); return; }
      (f.leads || [f.lead || 'II']).forEach(function (L, j) {
        var r = EKG.drawStrip($('#pc' + k + '_' + j), d, sd, L, f.s || 3, { mmH: f.mmH || 30, gain: f.gain, base: f.base });
        if (f.labels) label(r, ['P', 'QRS', 'T']);
        if (f.intervals) intervals(r);
        if (f.count6) {
          var n = r.sig.beats.filter(function (b) { return b.t >= 0 && b.t < 6; }).length;
          $('#pn' + k).innerHTML = 'Hitung QRS dalam 6 detik (30 kotak besar): <b>' + n + ' QRS</b> → ' + n + ' × 10 ≈ <b>' + n * 10 + ' x/menit</b>. Cara ini dipakai bila irama tidak teratur seperti AF.';
        }
      });
    });
  }
  function fig(f) {
    if (f !== 'rate') return;
    var cv = $('#figCv'); if (!cv) return;
    var draw = function () {
      var v = +$('#rateR').value, res = EKG.drawStrip(cv, { rhythm: { type: 'sinus', rate: v } }, 21, 'II', 6), b = res.sig.beats;
      var rr = b.length > 2 ? b[2].t - b[1].t : 60 / v, kb = rr / .2, kk = rr / .04;
      $('#rateOut').innerHTML = 'Jarak R-R ≈ <b>' + kb.toFixed(1).replace('.', ',') + ' kotak besar</b> (' + Math.round(kk) + ' kotak kecil). Laju = 300 ÷ ' + kb.toFixed(1).replace('.', ',') + ' ≈ <b>' + Math.round(300 / kb) + ' x/menit</b>. Hafalan cepat: 1 kotak besar = 300, 2 = 150, 3 = 100, 4 = 75, 5 = 60, 6 = 50.';
    };
    $('#rateR').oninput = draw; draw();
  }

  function label(r, names) {
    var b = r.sig.beats[1] || r.sig.beats[0]; if (!b) return;
    var ctx = r.ctx, x = function (t) { return r.x0 + t * 25 * r.pxmm; }, y = r.yb;
    ctx.fillStyle = '#0F766E'; ctx.font = '700 ' + Math.min(16, Math.max(12, 3.6 * r.pxmm)) + 'px "Plus Jakarta Sans",sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(names[0], x(b.p + .05), y - 4 * r.pxmm); ctx.fillText(names[1], x(b.t + .035), y - 13 * r.pxmm); ctx.fillText(names[2], x(b.t + .275), y - 6.5 * r.pxmm); ctx.textAlign = 'left';
  }
  function intervals(r) {
    var b = r.sig.beats[1] || r.sig.beats[0]; if (!b) return;
    var ctx = r.ctx, px = function (t) { return r.x0 + t * 25 * r.pxmm; }, y0 = r.yb + 4 * r.pxmm;
    var segs = [['PR', b.p, b.t, 0], ['QRS', b.t - .005, b.t + .085, 1], ['QT', b.t - .005, b.t + .39, 2]];
    ctx.strokeStyle = '#0F766E'; ctx.fillStyle = '#0F766E'; ctx.lineWidth = 2; ctx.font = '700 ' + Math.min(13, Math.max(11, 3 * r.pxmm)) + 'px "Plus Jakarta Sans",sans-serif';
    segs.forEach(function (s) {
      var yy = y0 + s[3] * 3.4 * r.pxmm, a = px(s[1]), z = px(s[2]);
      ctx.beginPath(); ctx.moveTo(a, yy - 4); ctx.lineTo(a, yy + 4); ctx.moveTo(a, yy); ctx.lineTo(z, yy); ctx.moveTo(z, yy - 4); ctx.lineTo(z, yy + 4); ctx.stroke();
      ctx.fillText(s[0] + ' ' + Math.round((s[2] - s[1]) * 1000) + ' ms', z + 6, yy + 4);
    });
  }

  /* ================= Atlas ================= */
  function atlasList(active) {
    $('#atlasList').innerHTML = Object.keys(CAT).map(function (c) {
      var lastSub = '';
      return '<h3>' + CAT[c] + '</h3><div class="grp">' + DX.filter(function (d) { return d.cat === c; }).map(function (d) {
        var st = P.stats[d.id], hd = d.sub !== lastSub ? '<span class="sub">' + d.sub + '</span>' : ''; lastSub = d.sub;
        return hd + '<button type="button" data-atlas="' + d.id + '" aria-current="' + (d.id === active) + '">' + d.name + (st && st[0] ? '<span class="okm">✓</span>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('');
  }
  function caliper(cv, info) {
    var pts = [], out = cv.parentNode.parentNode.querySelector('.cal-out'), base = null;
    cv.onclick = function (e) {
      var rect = cv.getBoundingClientRect(), x = e.clientX - rect.left, ctx = cv.getContext('2d');
      if (pts.length === 2 || !base) { pts = []; if (base) ctx.putImageData(base, 0, 0); base = ctx.getImageData(0, 0, cv.width, cv.height); }
      pts.push(x);
      var dpr = cv.width / rect.width; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.strokeStyle = '#1565C0'; ctx.lineWidth = 2 * dpr; ctx.setLineDash([6 * dpr, 4 * dpr]);
      ctx.beginPath(); ctx.moveTo(x * dpr, 0); ctx.lineTo(x * dpr, cv.height); ctx.stroke(); ctx.restore();
      if (pts.length === 2) {
        var dt = Math.abs(pts[1] - pts[0]) / (info.pxmm * 25);
        out.textContent = 'Kaliper: ' + Math.round(dt * 1000) + ' ms' + (dt > .25 ? ' · setara laju ' + Math.round(60 / dt) + ' x/menit' : '') + ' (' + (dt / .04).toFixed(1).replace('.', ',') + ' kotak kecil)';
      } else out.textContent = 'Kaliper: klik titik kedua…';
    };
  }
  function ekgBlock(dx, s, id) {
    return '<div class="card" style="padding:12px"><div class="cvwrap wide"><canvas id="' + id + '"></canvas></div><p class="cal-note">Klik dua titik pada EKG untuk mengukur jarak (kaliper). Di HP, geser EKG ke samping. <span class="cal-out"></span></p></div>';
  }
  function draw12(id, dx, s) {
    var cv = document.getElementById(id); if (!cv) return;
    var info = EKG.draw12(cv, dx, s); caliper(cv, info);
  }
  var MATREF = {};
  FIGS.forEach(function (fs, i) { fs.forEach(function (f) { if (!f.bad) return; var id = f.atlas || (typeof f.dx === 'string' ? f.dx : null); if (id) { MATREF[id] = MATREF[id] || []; if (MATREF[id].indexOf(i) < 0) MATREF[id].push(i); } }); });
  function atlas(id) {
    var d = byId[id]; atlasList(id);
    $('#atlasView').innerHTML = '<div class="dx-title"><div><span class="tag">' + CAT[d.cat] + '</span> <span class="lv lv' + d.lv + '">' + LV[d.lv] + '</span><h2 style="margin-top:6px">' + d.name + '</h2></div><div class="btns" style="margin:0">' +
      '<button type="button" class="btn" data-redraw="' + id + '">Contoh lain</button>' + (d.mon ? '<button type="button" class="btn" data-mon="' + id + '">Lihat di monitor</button>' : '') + '</div></div>' +
      (MATREF[id] ? '<div class="matref">📘 Dibahas di Materi: ' + MATREF[id].map(function (i) { return '<button type="button" data-gostep="' + i + '">Langkah ' + (i + 1) + ' · ' + STEPS[i].t + '</button>'; }).join(' ') + '</div>' : '') +
      ekgBlock(d, 0, 'atlasCv') +
      '<div class="cols2"><div class="card"><h3 class="h2s">Ciri khas</h3><ul class="ciri">' + d.ciri.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul></div>' +
      '<div class="pkm"><b>Di Puskesmas</b>' + d.pkm + '</div></div>';
    requestAnimationFrame(function () { draw12('atlasCv', d, seed()); });
  }

  /* ================= Kuis 12 sadapan ================= */
  var Q = null, LV = window.EKG_LV, AREA = window.EKG_AREA;
  var AREA_WHY = { LAD: 'Perubahan di sadapan anterior (V1–V4) mencerminkan wilayah LAD.', RCA: 'Perubahan inferior (II, III, aVF) dengan III &gt; II paling sering akibat oklusi RCA.', LCX: 'Perubahan lateral (I, aVL, V5–V6) atau posterior (cerminan di V1–V3) umumnya wilayah sirkumfleks.' };
  var AXIS_WHY = { 'Normal': 'QRS positif di I dan aVF.', 'Deviasi kiri': 'QRS positif di I tetapi negatif di aVF (dan II).', 'Deviasi kanan': 'QRS negatif di I dan positif di aVF.' };
  function rateOf(d) {
    var r = d.rhythm || {};
    if (['sinus', 'avb1', 'svt', 'vt', 'junctional', 'aivr', 'avb3'].indexOf(r.type) >= 0 && !r.alt && !d.mods) return r.rate;
    if (['sinus'].indexOf(r.type) >= 0 && d.mods) return r.rate;
    if (r.type === 'flutter') return 300 / (r.ratio || 2);
    if (r.type === 'avb21') return 40;
    return null;
  }
  function r5(v) { return Math.round(v / 5) * 5; }
  function recentPush(id) { P.recent = (P.recent || []).filter(function (x) { return x !== id; }); P.recent.push(id); if (P.recent.length > 18) P.recent.shift(); save(); }
  function weight(d) { var st = P.stats[d.id]; if (!st) return 2; return st[0] / st[1] < .6 ? 3 : 1; }
  function pick(filter) {
    var all = DX.filter(filter), rec = P.recent || [], cand = all.filter(function (d) { return rec.indexOf(d.id) < 0; });
    if (!cand.length) cand = all;
    var tot = 0; cand.forEach(function (d) { tot += weight(d); });
    var x = Math.random() * tot;
    for (var i = 0; i < cand.length; i++) { x -= weight(cand[i]); if (x <= 0) return cand[i]; }
    return cand[cand.length - 1];
  }
  function dailyLevels() { var lv = level(P.xp); return lv === 'Pemula' ? [1, 1, 2, 2, 3] : lv === 'Terampil' ? [1, 2, 2, 3, 3] : [2, 2, 3, 3, 3]; }
  function build(d) {
    var types = ['diag', 'diag', 'aksi'];
    if (rateOf(d)) types.push('rate'); if (d.axis) types.push('axis'); if (d.area) types.push('area', 'area');
    var type = types[Math.floor(Math.random() * types.length)], q = { d: d, type: type };
    if (type === 'diag') {
      var same = shuffle(DX.filter(function (x) { return x.id !== d.id && x.cat === d.cat; })), other = shuffle(DX.filter(function (x) { return x.id !== d.id && x.cat !== d.cat; }));
      q.prompt = 'Apa interpretasi EKG 12 sadapan ini?';
      q.opts = shuffle([d].concat(same.slice(0, 2), other.slice(0, 1)).map(function (x) { return { t: x.name, ok: x.id === d.id }; }));
    } else if (type === 'aksi') {
      var seen = {}; seen[d.aksi] = 1;
      var pool = shuffle(DX.filter(function (x) { return x.ag !== d.ag && x.aksi; })).filter(function (x) { if (seen[x.aksi]) return false; seen[x.aksi] = 1; return true; });
      q.prompt = 'Langkah yang paling tepat di Puskesmas untuk temuan EKG ini?';
      q.opts = shuffle([{ t: d.aksi, ok: true }].concat(pool.slice(0, 3).map(function (x) { return { t: x.aksi, ok: false }; })));
    } else if (type === 'rate') {
      var rv = r5(rateOf(d)), vals = [rv];
      shuffle([.5, .67, 1.5, 2, .8, 1.25]).forEach(function (m) { var v = r5(rv * m); if (vals.length < 4 && v >= 20 && v <= 320 && vals.every(function (u) { return Math.abs(u - v) >= 15; })) vals.push(v); });
      q.prompt = (d.rhythm.type === 'avb3' || d.rhythm.type === 'avb21' ? 'Berapa laju ventrikel' : 'Berapa laju jantung') + ' pada EKG ini?';
      q.opts = shuffle(vals.map(function (v) { return { t: '±' + v + ' x/menit', ok: v === rv }; }));
      q.rv = rv;
    } else if (type === 'axis') {
      q.prompt = 'Bagaimana aksis QRS pada EKG ini?';
      q.opts = ['Normal', 'Deviasi kiri', 'Deviasi kanan', 'Ekstrem (northwest)'].map(function (t) { return { t: t, ok: t === d.axis }; });
    } else {
      q.prompt = 'Arteri koroner mana yang paling mungkin terlibat?';
      q.opts = shuffle(Object.keys(AREA).map(function (k) { return { t: AREA[k], ok: k === d.area }; }).concat([{ t: 'Tidak dapat ditentukan dari EKG', ok: false }]));
    }
    return q;
  }
  function explain(q) {
    var d = q.d, x = '';
    if (q.type === 'rate') x = '<p style="margin:0 0 6px">Jarak R-R ≈ ' + (300 / q.rv).toFixed(1).replace('.', ',') + ' kotak besar → 300 ÷ ' + (300 / q.rv).toFixed(1).replace('.', ',') + ' ≈ ' + q.rv + ' x/menit.</p>';
    if (q.type === 'axis') x = '<p style="margin:0 0 6px">' + AXIS_WHY[d.axis] + '</p>';
    if (q.type === 'area') x = '<p style="margin:0 0 6px">' + AREA_WHY[d.area] + '</p>';
    return x + (q.type === 'diag' ? '' : '<p style="margin:0 0 4px"><b>Diagnosis: ' + d.name + '</b></p>') + '<ul>' + d.ciri.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>';
  }
  function filters() {
    var c = Q.cat || '', l = Q.lv || '';
    $('#qcat').innerHTML = '<span class="flab">Topik</span><button type="button" class="chip" data-qcat="" aria-pressed="' + !c + '">Semua</button>' + Object.keys(CAT).map(function (k) { return '<button type="button" class="chip" data-qcat="' + k + '" aria-pressed="' + (c === k) + '">' + CAT[k] + '</button>'; }).join('') +
      '<span class="flab">Tingkat</span><button type="button" class="chip" data-qlv="" aria-pressed="' + !l + '">Semua</button>' + [1, 2, 3].map(function (k) { return '<button type="button" class="chip" data-qlv="' + k + '" aria-pressed="' + (String(l) === String(k)) + '">' + LV[k] + '</button>'; }).join('');
  }
  function newQuiz() {
    var mode = $('input[name=qmode]:checked').value, prev = Q;
    Q = { mode: mode, cat: prev && mode === 'free' ? prev.cat : null, lv: prev && mode === 'free' ? prev.lv : null, i: 0, res: [], n: mode === 'daily' ? 5 : Infinity, lvs: shuffle(dailyLevels()) };
    $('#qcat').hidden = mode !== 'free'; if (mode === 'free') filters();
    question();
  }
  function question() {
    if (Q.i >= Q.n) return quizDone();
    var d = Q.mode === 'daily' ? pick(function (x) { return x.lv === Q.lvs[Q.i]; }) : pick(function (x) { return (!Q.cat || x.cat === Q.cat) && (!Q.lv || String(x.lv) === String(Q.lv)); });
    recentPush(d.id);
    var q = build(d); Q.cur = q; q.done = false;
    var head = Q.mode === 'daily' ? '<b>Soal ' + (Q.i + 1) + ' dari ' + Q.n + '</b><div class="dots">' + Q.lvs.map(function (x, k) { return '<i class="' + (Q.res[k] === true ? 'c' : Q.res[k] === false ? 'w' : k === Q.i ? 'n' : '') + '"></i>'; }).join('') + '</div>' : '<b>Latihan bebas</b><span class="cal-note">Benar ' + Q.res.filter(Boolean).length + ' dari ' + Q.res.length + '</span>';
    $('#quiz').innerHTML = '<div class="card"><div class="qhead">' + head + '</div><div class="qtags"><span class="lv lv' + d.lv + '">' + LV[d.lv] + '</span><span class="lv">' + { diag: 'Interpretasi', aksi: 'Tatalaksana', rate: 'Laju', axis: 'Aksis', area: 'Wilayah arteri' }[q.type] + '</span></div><p style="margin:0 0 10px;font-weight:600">' + q.prompt + '</p>' +
      '<div class="cvwrap wide"><canvas id="quizCv"></canvas></div><p class="cal-note">Klik dua titik untuk kaliper; di HP geser ke samping. <span class="cal-out"></span></p>' +
      '<div class="opts">' + q.opts.map(function (o, k) { return '<button type="button" data-ans="' + k + '">' + o.t + '</button>'; }).join('') + '</div><div id="qfb"></div></div>';
    requestAnimationFrame(function () { draw12('quizCv', d, seed()); });
  }
  function answer(k) {
    var q = Q.cur; if (q.done) return; q.done = true;
    var ok = q.opts[k].ok;
    $$('#quiz .opts button').forEach(function (b, j) { b.disabled = true; if (q.opts[j].ok) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
    Q.res[Q.i] = ok; record(q.d.id, ok);
    var right = q.opts.filter(function (o) { return o.ok; })[0].t;
    $('#qfb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><h3>' + (ok ? 'Benar' : 'Jawaban: ' + right) + '<span class="xp">' + (ok ? '+10 XP' : '+2 XP') + '</span></h3>' + explain(q) + '</div>' +
      '<div class="pkm" style="margin-top:10px"><b>Di Puskesmas</b>' + q.d.pkm + '</div>' +
      '<div class="btns" style="margin-top:12px"><button type="button" class="btn" data-atlas="' + q.d.id + '">Buka di Atlas</button><button type="button" class="btn pri" data-next="1">' + (Q.mode === 'daily' && Q.i === Q.n - 1 ? 'Lihat hasil' : 'Soal berikutnya →') + '</button></div>';
    if (Q.mode === 'daily') $$('#quiz .dots i')[Q.i].className = ok ? 'c' : 'w';
  }
  function quizDone() {
    var c = Q.res.filter(Boolean).length;
    $('#quiz').innerHTML = '<div class="card qdone"><div class="big">' + (c >= 4 ? '🏆' : c >= 2 ? '👍' : '📘') + '</div><h2>Benar ' + c + ' dari ' + Q.res.length + '</h2><p class="cal-note" style="font-size:14px">' + (dayDone(dkey()) ? 'Target harian tercapai. Streak Anda: ' + streak() + ' hari 🔥' : 'Lanjutkan hingga ' + GOAL + ' soal hari ini untuk menjaga streak.') + '</p>' +
      '<div class="btns" style="justify-content:center"><button type="button" class="btn" data-sub="home">Lihat progres</button><button type="button" class="btn pri" data-again="1">Sesi lagi</button></div></div>';
  }

  /* ================= Monitor ================= */
  var MONDX = DX.filter(function (d) { return d.mon; });
  var monBeat = function (i, beats) {
    var hr = $('#monHr'), h = $('#monHr').nextElementSibling;
    if (i > 0) { var rr = beats[i].t - beats[i - 1].t; hr.textContent = Math.round(60 / rr); }
    h.classList.add('on'); setTimeout(function () { h.classList.remove('on'); }, 120);
    if (snd) beep();
  };
  var mon = new EKG.Monitor($('#monCv'), monBeat), snd = false, ac = null, M = null;
  function beep() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .06; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + .07); } catch (e) { } }
  function monStart() {
    var mode = $('input[name=mmode]:checked').value;
    $('#mSel').hidden = mode !== 'free';
    if (!$('#mSel').options.length) $('#mSel').innerHTML = MONDX.map(function (d) { return '<option value="' + d.id + '">' + d.name + '</option>'; }).join('');
    var d = mode === 'free' ? byId[$('#mSel').value] : (M && !M.done ? M.d : shuffle(MONDX)[0]);
    $('#monHr').textContent = d.rhythm.type === 'vf' || d.rhythm.type === 'asistol' ? '---' : '--';
    requestAnimationFrame(function () { mon.start(d, seed()); });
    if (mode === 'free') { M = null; $('#monLbl').textContent = d.name; $('#monQ').innerHTML = '<div class="card" style="margin-top:14px"><h3 class="h2s">Ciri khas</h3><ul class="ciri">' + d.ciri.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul><div class="pkm" style="margin-top:10px"><b>Di Puskesmas</b>' + d.pkm + '</div></div>'; return; }
    if (!M || M.done) {
      var same = shuffle(MONDX.filter(function (x) { return x.id !== d.id; })).slice(0, 3);
      M = { d: d, opts: shuffle([d].concat(same)), done: false };
    }
    $('#monLbl').textContent = 'Irama apa ini?';
    $('#monQ').innerHTML = '<div class="card" style="margin-top:14px"><p style="margin:0;font-weight:600">Perhatikan layar monitor, lalu pilih irama yang tepat.</p><div class="opts">' + M.opts.map(function (o, k) { return '<button type="button" data-mans="' + k + '">' + o.name + '</button>'; }).join('') + '</div><div id="mfb"></div></div>';
  }
  function monAnswer(k) {
    if (M.done) return; M.done = true;
    var ok = M.opts[k].id === M.d.id;
    $$('#monQ .opts button').forEach(function (b, j) { b.disabled = true; if (M.opts[j].id === M.d.id) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
    record(M.d.id, ok); $('#monLbl').textContent = M.d.name;
    $('#mfb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><h3>' + (ok ? 'Benar' : 'Jawaban: ' + M.d.name) + '<span class="xp">' + (ok ? '+10 XP' : '+2 XP') + '</span></h3><ul>' + M.d.ciri.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div><div class="pkm" style="margin-top:10px"><b>Di Puskesmas</b>' + M.d.pkm + '</div><div class="btns" style="margin-top:12px"><button type="button" class="btn pri" data-mnext="1">Irama berikutnya →</button></div>';
  }

  /* ================= Kasus klinis ================= */
  var K = null;
  function kasusList() {
    K = null;
    $('#kasus').innerHTML = '<p class="cal-note" style="font-size:14px;margin:0 0 12px">Baca skenario dan EKG, lalu jawab dua pertanyaan: interpretasi dan keputusan klinis di Puskesmas.</p><div class="cases">' + CASES.map(function (c, i) {
      return '<button type="button" data-ekgcase="' + i + '"><span class="st">' + (P.cases[c.id] ? '✓ Selesai' : 'Kasus ' + (i + 1)) + (c.lv === 3 ? ' · Mahir' : '') + '</span><b>' + c.title + '</b><small>' + c.vignette.split('.')[0] + '.</small></button>';
    }).join('') + '</div>';
  }
  function kasus(i) {
    var c = CASES[i]; K = { c: c, i: i, q: 0, s: seed(), ok: 0 };
    kasusQ();
  }
  function kasusQ() {
    var c = K.c, q = c.qs[K.q];
    var order = shuffle(q.opts.map(function (o, j) { return j; })); K.order = order; K.done = false;
    $('#kasus').innerHTML = '<div class="btns" style="margin:0 0 10px"><button type="button" class="btn" data-sub="kasus">← Semua kasus</button></div>' +
      '<div class="vign"><b>KASUS ' + (K.i + 1) + ' · ' + c.title.toUpperCase() + '</b>' + c.vignette + '</div>' +
      '<div class="card" style="margin-top:12px;padding:12px"><div class="cvwrap wide"><canvas id="caseCv"></canvas></div><p class="cal-note">Klik dua titik untuk kaliper; di HP geser ke samping. <span class="cal-out"></span></p></div>' +
      '<div class="card" style="margin-top:12px"><div class="qhead"><b>Pertanyaan ' + (K.q + 1) + ' dari ' + c.qs.length + '</b></div><p style="margin:0;font-weight:600">' + q.q + '</p><div class="opts">' +
      order.map(function (j) { return '<button type="button" data-cans="' + j + '">' + q.opts[j] + '</button>'; }).join('') + '</div><div id="cfb"></div></div>';
    requestAnimationFrame(function () { draw12('caseCv', byId[c.dx], K.s); });
  }
  function kasusAns(j) {
    if (K.done) return; K.done = true;
    var q = K.c.qs[K.q], ok = j === q.a; if (ok) K.ok++;
    $$('#kasus .opts button').forEach(function (b) { var v = +b.dataset.cans; b.disabled = true; if (v === q.a) b.classList.add('right'); else if (v === j) b.classList.add('wrong'); });
    record(K.q === 0 ? K.c.dx : null, ok);
    var last = K.q === K.c.qs.length - 1;
    if (last) { P.cases[K.c.id] = true; save(); }
    $('#cfb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><h3>' + (ok ? 'Tepat' : 'Kurang tepat') + '<span class="xp">' + (ok ? '+10 XP' : '+2 XP') + '</span></h3>' + q.why + '</div>' +
      (last && K.c.link ? '<span class="linkchip">Alat terkait di JagaDetak: ' + K.c.link + ' →</span>' : '') +
      '<div class="btns" style="margin-top:12px">' + (last ? '<button type="button" class="btn" data-atlas="' + K.c.dx + '">Pelajari di Atlas</button><button type="button" class="btn pri" data-sub="kasus">Kasus lain</button>' : '<button type="button" class="btn pri" data-cnext="1">Pertanyaan berikutnya →</button>') + '</div>';
  }

  /* ================= Event ================= */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button, a[data-atlas]'); if (!b) return;
    var ds = b.dataset;
    if (ds.sub) sub(ds.sub);
    if (ds.step != null) step(+ds.step);
    if (ds.gostep != null) { sub('materi'); step(+ds.gostep); }
    if (ds.atlas) { e.preventDefault(); sub('atlas'); atlas(ds.atlas); }
    if (ds.redraw) draw12('atlasCv', byId[ds.redraw], seed());
    if (ds.mon) { $('input[name=mmode][value=free]').checked = true; sub('monitor'); $('#mSel').value = ds.mon; monStart(); }
    if (ds.ans != null) answer(+ds.ans);
    if (ds.next) { Q.i++; question(); window.scrollTo({ top: $('#quiz').offsetTop - 80, behavior: 'smooth' }); }
    if (ds.again) newQuiz();
    if (ds.daily) { $('input[name=qmode][value=daily]').checked = true; Q = null; $('#quiz').innerHTML = ''; sub('kuis'); }
    if (ds.qcat != null) { Q.cat = ds.qcat || null; filters(); question(); }
    if (ds.qlv != null) { Q.lv = ds.qlv || null; filters(); question(); }
    if (ds.mans != null) monAnswer(+ds.mans);
    if (ds.mnext) { M.done = true; monStart(); }
    if (ds.ekgcase != null) kasus(+ds.ekgcase);
    if (ds.cans != null) kasusAns(+ds.cans);
    if (ds.cnext) { K.q++; kasusQ(); }
    if (ds.close) $('#celebrate').hidden = true;
    if (b.id === 'monSnd') { snd = !snd; b.setAttribute('aria-pressed', snd); b.textContent = snd ? '🔊 Suara' : '🔇 Suara'; if (snd) beep(); }
    if (ds.demo === 'fill') {
      P = { log: {}, xp: 1240, stats: {}, cases: { k1: true, k2: true } };
      for (var i = 1; i <= 12; i++) { var d = new Date(); d.setDate(d.getDate() - i); P.log[dkey(d)] = { n: 5 + (i % 3), c: 4 + (i % 2) }; }
      var dd = new Date(); P.log[dkey(dd)] = { n: 2, c: 2 };
      DX.forEach(function (x, k) { P.stats[x.id] = [k % 5 === 0 ? 0 : 2, 3]; });
      save(); renderProgress(); toast('Contoh progres diisi');
    }
    if (ds.demo === 'reset') { P = { log: {}, xp: 0, stats: {}, cases: {} }; save(); renderProgress(); toast('Progres direset'); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.name === 'qmode') { Q = null; newQuiz(); }
    if (e.target.name === 'mmode') { M = null; monStart(); }
    if (e.target.id === 'mSel') monStart();
  });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (cur === 'materi') fig(STEPS[curStep].fig); }, 200); });

  // Hentikan monitor saat meninggalkan menu Asah EKG, lanjutkan saat kembali
  function onRoute() {
    var here = /^#\/?asah-ekg/.test(location.hash);
    if (!here) { mon.stop(); $('#celebrate').hidden = true; }
    else if (cur === 'monitor') monStart();
  }
  window.addEventListener('hashchange', onRoute);
  renderProgress();
})();
