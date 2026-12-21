/* JagaDetak – logika aplikasi */
(function () {
  'use strict';
  var C = window.JD_CONFIG, R = window.JDRisk, EDU = window.JD_EDUKASI;
  var $ = function (id) { return document.getElementById(id); };
  var qa = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var LAST = null; // hasil terakhir (hanya di memori, tidak disimpan)

  /* ---------- Penyimpanan pengaturan (bukan data pasien) ---------- */
  function sget(k, d) { try { var v = localStorage.getItem('jd_' + k); return v == null ? d : v; } catch (e) { return d; } }
  function sset(k, v) { try { localStorage.setItem('jd_' + k, v); } catch (e) {} }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(id) { var v = parseFloat(String($(id).value).replace(',', '.')); return isNaN(v) ? null : v; }
  function radio(name) { var el = document.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; }
  function fmt(n, d) { return n.toFixed(d == null ? 1 : d).replace('.', ','); }
  function pct(p) { var v = p * 100; return v < 1 ? '<1%' : fmt(v, v < 10 ? 1 : 0) + '%'; }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2800);
  }
  function siteBase() { var u = (C.alamatWeb || '').trim(); if (u) return u.replace(/#.*$/, ''); return location.href.split('#')[0]; }

  /* ---------- Konfigurasi ke tampilan ---------- */
  qa('[data-cfg]').forEach(function (el) { el.textContent = C[el.getAttribute('data-cfg')] || ''; });
  $('pkmName').textContent = C.puskesmas;

  /* ---------- Router ---------- */
  var PASIEN = false; try { PASIEN = sessionStorage.getItem('jd_pasien') === '1'; } catch (e) { }
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    var path = h.split('?')[0], query = h.split('?')[1] || '';
    var parts = path.split('/');
    var view = parts[0] || 'home';
    if (view === 'kalkulator') view = 'calc';
    if (view === 'edukasi' && parts[1]) view = 'topik';
    // Mode pasien: aktif bila dibuka dari QR (p=1), bertahan selama tab terbuka
    var qp = new URLSearchParams(query);
    if (qp.get('p') === '1') { try { sessionStorage.setItem('jd_pasien', '1'); if (qp.get('t')) sessionStorage.setItem('jd_pasien_t', qp.get('t')); if (qp.get('r')) { sessionStorage.setItem('jd_pasien_r', qp.get('r')); sessionStorage.removeItem('jd_hasil_tutup'); } else sessionStorage.removeItem('jd_pasien_r'); } catch (e) { } PASIEN = true; }
    document.body.classList.toggle('pasien', PASIEN);
    if (PASIEN && view !== 'edukasi' && view !== 'topik') { var lt = ''; try { lt = sessionStorage.getItem('jd_pasien_t') || ''; } catch (e) { } location.replace('#/edukasi' + (lt ? '?t=' + lt : '')); return; }
    if (!$('v-' + view)) view = 'home';
    qa('[data-view]').forEach(function (v) { v.hidden = v.id !== 'v-' + view; });
    var navKey = view === 'topik' ? 'edukasi' : view;
    qa('[data-nav]').forEach(function (a) { if (a.getAttribute('data-nav') === navKey) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (view === 'edukasi') renderEdukasi(new URLSearchParams(query).get('t'));
    if (view === 'topik') renderTopik(parts[1], new URLSearchParams(query).get('t'));
    if (view === 'pengaturan') loadSettings();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* ---------- Formulir ---------- */
  R.WHO_CATS.forEach(function (c) { var o = document.createElement('option'); o.value = c.id; o.textContent = c.label + ' (' + c.name + ')'; $('prevCat').appendChild(o); });

  function ageFromDob(v) {
    if (!v) return null;
    var p = v.split('-').map(Number), now = new Date();
    var a = now.getFullYear() - p[0];
    if (now.getMonth() + 1 < p[1] || (now.getMonth() + 1 === p[1] && now.getDate() < p[2])) a--;
    return a >= 0 && a < 120 ? a : null;
  }
  $('tgl').addEventListener('change', function () { var a = ageFromDob(this.value); if (a != null) $('usia').value = a; });
  function bmi() { var bb = num('bb'), tb = num('tb'); return bb && tb ? bb / Math.pow(tb / 100, 2) : null; }
  function showBmi() { var b = bmi(); $('imt').textContent = b ? fmt(b) : '–'; }
  $('bb').addEventListener('input', showBmi); $('tb').addEventListener('input', showBmi);
  qa('input[name=hasChol]').forEach(function (r) { r.addEventListener('change', function () { $('cholRow').hidden = radio('hasChol') !== '1'; }); });

  $('btnReset').addEventListener('click', function () {
    $('form').reset(); $('cholRow').hidden = true; showBmi(); LAST = null;
    $('res').hidden = true; $('res').innerHTML = ''; $('resEmpty').hidden = false; $('nama').focus();
  });

  function readForm() {
    var d = {
      nama: $('nama').value.trim(), tgl: $('tgl').value,
      age: num('usia'), sex: radio('sex'), smoke: radio('smoke'), dm: radio('dm'),
      sbp: num('sbp'), dbp: num('dbp'), bb: num('bb'), tb: num('tb'), bmi: bmi(), act: $('act').value || null,
      hasChol: radio('hasChol') === '1', chol: num('chol'), cholDate: $('cholDate').value,
      cvd: $('cvd').checked,
      prevCat: $('prevCat').value === '' ? null : +$('prevCat').value, prevMonth: $('prevMonth').value
    };
    if (d.age == null && d.tgl) d.age = ageFromDob(d.tgl);
    return d;
  }

  function validate(d) {
    var miss = [];
    if (d.age == null) miss.push('usia atau tanggal lahir');
    if (!d.sex) miss.push('jenis kelamin');
    if (d.cvd) return miss;
    if (!d.smoke) miss.push('status merokok');
    if (!d.dm) miss.push('status diabetes');
    if (d.sbp == null) miss.push('TD sistolik');
    if (d.hasChol && d.chol == null) miss.push('hasil kolesterol');
    if (!d.hasChol && d.bmi == null) miss.push('berat & tinggi badan (untuk IMT)');
    if (d.age != null && d.age < 40) {
      if (d.dbp == null) miss.push('TD diastolik');
      if (d.bmi == null && miss.indexOf('berat & tinggi badan (untuk IMT)') < 0) miss.push('berat & tinggi badan (untuk IMT)');
      if (!d.act) miss.push('aktivitas fisik');
    }
    return miss;
  }

  /* ---------- Perhitungan ---------- */
  function compute(d, over) {
    over = over || {};
    var o = {
      sex: d.sex, age: d.age, sbp: over.sbp != null ? over.sbp : d.sbp,
      smoker: (over.smoke != null ? over.smoke : d.smoke) === 'current',
      diabetes: d.dm === '1',
      cholMmol: d.chol != null ? R.mgdlToMmol(over.chol != null ? over.chol : d.chol) : null,
      bmi: over.bmi != null ? over.bmi : d.bmi
    };
    if (d.cvd) return { inRange: false, cvd: true };
    var out = { inRange: d.age >= 40 && d.age <= 80, young: d.age < 40 };
    if (out.inRange) {
      if (d.hasChol && d.chol != null) out.lab = R.whoRisk(o, 'lab');
      if (o.bmi != null) out.nonlab = R.whoRisk(o, 'nonlab');
      out.model = out.lab != null ? 'lab' : 'nonlab';
      out.main = out.lab != null ? out.lab : out.nonlab;
      out.cat = R.whoCategory(out.main);
    }
    if (out.young) {
      // Gambaran: risiko WHO saat pasien berusia 40 tahun bila faktor risiko tetap
      var o40 = Object.assign({}, o, { age: 40 });
      out.projModel = (d.hasChol && d.chol != null) ? 'lab' : (o.bmi != null ? 'nonlab' : null);
      if (out.projModel) out.proj40 = R.whoRisk(o40, out.projModel);
    }
    var dbp = over.dbp != null ? over.dbp : d.dbp, act = over.act || d.act;
    if (dbp != null && o.bmi != null && act) {
      out.jak = R.jakartaScore({ sex: d.sex, age: d.age, sbp: o.sbp, dbp: dbp, bmi: o.bmi,
        smokeStatus: over.smoke || d.smoke, diabetes: d.dm === '1', activity: act });
    }
    return out;
  }

  function clinical(d, r) {
    var L = [], grade = R.bpGrade(d.sbp || 0, d.dbp);
    var td = d.sbp != null ? d.sbp + (d.dbp != null ? '/' + d.dbp : '') : null;
    if (d.cvd) {
      L.push('<b>Pencegahan sekunder:</b> pasien dengan penyakit kardiovaskular aterosklerotik dianggap berisiko sangat tinggi; tidak dihitung dengan chart.');
      L.push('Pertimbangkan <b>statin</b> dan <b>antiplatelet</b> sesuai indikasi dan protokol dokter.');
      L.push('Kendalikan tensi (umumnya &lt;130/80 bila dapat ditoleransi) dan gula darah; konseling gaya hidup.');
      L.push('Rujuk ke FKRTL sesuai indikasi atau bila belum terkontrol.');
      return L;
    }
    var id = r.cat ? r.cat.id : null;
    var cs = [];
    if (d.smoke === 'current') cs.push('<b>berhenti merokok</b>');
    cs.push('diet sehat (G4 G1 L5)'); cs.push('aktivitas fisik 30 menit/hari');
    if (d.bmi != null && d.bmi >= 25) cs.push('penurunan berat badan');
    L.push('Konseling gaya hidup: ' + cs.join(', ') + '.');
    if (id != null && id >= 3) L.push('<b>Indikasi statin</b> (risiko ≥20%).');
    if (d.dm === '1' && d.age >= 40 && (id == null || id < 3)) L.push('Diabetes usia ≥40 tahun: <b>pertimbangkan statin</b>.');
    if (d.chol != null && d.chol >= 320) L.push('Kolesterol total ≥320 mg/dL: perlakukan sebagai <b>risiko tinggi</b>; pertimbangkan statin dan evaluasi dislipidemia familial.');
    if (td) {
      if (d.sbp >= 140 || (d.dbp != null && d.dbp >= 90)) {
        L.push('TD ' + td + ' (' + R.BP_NAMES[grade] + '): bila menetap ≥140/90, mulai/optimalkan <b>antihipertensi</b> sesuai protokol.');
      }
      if (id != null && id >= 3 && d.sbp >= 130) L.push('Risiko ≥20%: pertimbangkan <b>target TD &lt;130/80</b>.');
      if (d.sbp >= 180 || (d.dbp != null && d.dbp >= 110)) L.push('<b>TD ≥180/110:</b> nilai tanda kegawatan (nyeri dada, sesak, defisit neurologis, sakit kepala hebat); rujuk segera bila ada.');
    }
    if (!(d.hasChol && d.chol != null) && d.dm === '1' && id != null) L.push('Model tanpa lab <b>tidak memperhitungkan diabetes</b>, sehingga risiko pasien DM dapat lebih tinggi dari hasil ini. Prioritaskan cek kolesterol total, lalu hitung ulang dengan model lab.');
    if (!(d.hasChol && d.chol != null) && id != null && id >= 2) L.push('Hasil memakai model tanpa lab dan ≥10%: <b>prioritaskan pemeriksaan kolesterol total</b>, lalu hitung ulang.');
    if (r.young) {
      if (d.sbp >= 140 || (d.dbp != null && d.dbp >= 90)) L.push('Hipertensi pada usia &lt;40 tahun: pertimbangkan <b>evaluasi penyebab sekunder</b> dan kerusakan organ target sesuai PNPK, terutama bila derajat 2 ke atas.');
      if (r.jak) {
        if (r.jak.cat.id === 2) L.push('Skor Jakarta <b>tinggi</b>: pertimbangkan pemeriksaan penunjang (profil lipid, gula darah, EKG) dan konsultasi/rujukan sesuai indikasi.');
        L.push(['Nilai ulang risiko dalam 12 bulan.', 'Nilai ulang risiko tiap 3–6 bulan.', 'Nilai ulang risiko tiap 3 bulan.'][r.jak.cat.id]);
      }
    }
    var fu = ['Nilai ulang risiko dalam 12 bulan.', 'Nilai ulang tiap 3 bulan hingga target tercapai, lalu tiap 6–9 bulan.',
      'Nilai ulang tiap 3–6 bulan.', 'Nilai ulang tiap 3 bulan; <b>rujuk</b> bila risiko tidak turun setelah 6 bulan.',
      'Nilai ulang tiap 3 bulan; <b>rujuk</b> bila risiko tidak turun setelah 6 bulan.'];
    if (id != null) L.push(fu[id]);
    return L;
  }

  function monthsSince(ym) {
    if (!ym) return null; var p = ym.split('-').map(Number), n = new Date();
    return (n.getFullYear() - p[0]) * 12 + (n.getMonth() + 1 - p[1]);
  }

  function suggestTopics(d, r) {
    var s = ['arti-warna'];
    if (d.cvd || (r.cat && r.cat.id >= 2) || (r.young && r.jak && r.jak.cat.id >= 1)) s.push('jantung', 'stroke');
    if (d.sbp >= 130 || (d.dbp != null && d.dbp >= 85)) s.push('tensi');
    if (d.cvd || (r.cat && r.cat.id >= 3) || d.sbp >= 140 || d.dm === '1') s.push('obat');
    if (d.smoke === 'current' || d.smoke === 'ex') s.push('rokok');
    if (d.dm === '1') s.push('diabetes');
    if ((d.chol != null && d.chol >= 200) || !d.hasChol) s.push('kolesterol');
    if (d.bmi != null && d.bmi >= 25) s.push('makan');
    if (d.act === 'none' || d.act === 'low' || (d.bmi != null && d.bmi >= 25)) s.push('aktivitas');
    if (d.age >= 60) s.push('lansia');
    if (s.length < 4) s.push('cerdik');
    return s.filter(function (x, i) { return s.indexOf(x) === i; });
  }

  var JAK_CATS = [
    { bg: '#2E7D32', fg: '#ffffff' }, { bg: '#F08A24', fg: '#13201E' }, { bg: '#B4232C', fg: '#ffffff' }
  ];
  function catBox(c, small) {
    return '<span class="dot" style="background:' + c.bg + '"></span>' + esc(c.label) + (small ? '' : ' · ' + esc(c.name));
  }

  /* ---------- Hasil ---------- */
  function render(d) {
    var r = compute(d), L = clinical(d, r), h = [];
    var sug = suggestTopics(d, r);
    LAST = { d: d, r: r, L: L, sug: sug, sim: { smoke: false, sbp: false, chol: false, bmi: false, act: false } };

    if (d.cvd) {
      h.push('<div class="hero" style="background:#6B0F14;color:#fff"><span class="t">Status risiko kardiovaskular</span><span class="v" style="font-size:34px">Sangat tinggi</span><span class="pill" style="background:#fff;color:#6B0F14">PENCEGAHAN SEKUNDER</span><p class="s">Pasien sudah memiliki penyakit kardiovaskular. Chart WHO tidak dipakai.</p></div>');
    } else if (r.young && r.jak) {
      var jc = JAK_CATS[r.jak.cat.id];
      var jscale = JAK_CATS.map(function (x, i) { return '<i style="background:' + x.bg + '" class="' + (i === r.jak.cat.id ? 'on' : '') + '"></i>'; }).join('');
      h.push('<div class="hero" style="background:' + jc.bg + ';color:' + jc.fg + '"><span class="t">Risiko kardiovaskular 10 tahun · Skor Kardiovaskular Jakarta</span><span class="v">' + esc(r.jak.cat.name) + '</span>' +
        '<span class="pill" style="background:' + jc.fg + ';color:' + jc.bg + '">SKOR ' + r.jak.total + ' · PERKIRAAN ' + esc(r.jak.cat.note) + '</span>' +
        '<p class="s">Usia di bawah 40 tahun: dipakai Skor Kardiovaskular Jakarta (kohort Indonesia usia 25–64 tahun). Model WHO baru berlaku mulai usia 40 tahun.</p><div class="scale" style="grid-template-columns:repeat(3,minmax(0,1fr))" aria-hidden="true">' + jscale + '</div></div>');
      if (d.age < 25) h.push('<div class="info">Usia ' + d.age + ' tahun berada di bawah rentang kohort Skor Jakarta (25–64 tahun); hasil hanya sebagai gambaran.</div>');
    } else if (!r.inRange) {
      h.push('<div class="warn"><b>Model WHO berlaku untuk usia 40–80 tahun.</b> Usia pasien ' + d.age + ' tahun, sehingga hasil WHO tidak ditampilkan.' + (d.age < 40 ? ' Tetap kendalikan faktor risiko dan nilai ulang saat usia 40 tahun.' : '') + '</div>');
    } else {
      var c = r.cat;
      var scale = R.WHO_CATS.map(function (x) { return '<i style="background:' + x.bg + '" class="' + (x.id === c.id ? 'on' : '') + '"></i>'; }).join('');
      var src = r.model === 'lab' ? 'WHO 2019 Asia Tenggara, versi laboratorium (kolesterol ' + d.chol + ' mg/dL' + (d.cholDate ? ', ' + d.cholDate.split('-').reverse().join('/') : '') + ')' : 'WHO 2019 Asia Tenggara, versi tanpa lab (IMT ' + fmt(d.bmi) + ')';
      h.push('<div class="hero" style="background:' + c.bg + ';color:' + c.fg + '"><span class="t">Risiko serangan jantung &amp; stroke dalam 10 tahun</span><span class="v">' + esc(c.label) + '</span>' +
        '<span class="pill" style="background:' + c.fg + ';color:' + c.bg + '">RISIKO ' + esc(c.name.toUpperCase()) + ' · ' + pct(r.main) + '</span>' +
        '<p class="s">' + esc(src) + '.</p><div class="scale" aria-hidden="true">' + scale + '</div></div>');
      if (d.age > 74) h.push('<div class="info">Usia ' + d.age + ' tahun berada di luar rentang chart cetak (40–74 tahun); hasil dihitung dengan persamaan model WHO (berlaku sampai 80 tahun).</div>');
    }

    // Perbandingan skor
    var cmp = [];
    if (r.lab != null) cmp.push(['WHO – laboratorium', 'Hasil utama', catBox(R.whoCategory(r.lab), true) + ' ' + pct(r.lab)]);
    if (r.nonlab != null) cmp.push(['WHO – tanpa lab (IMT)', r.lab != null ? 'Pembanding' : 'Hasil utama', catBox(R.whoCategory(r.nonlab), true) + ' ' + pct(r.nonlab)]);
    if (r.proj40 != null) cmp.push(['Gambaran WHO saat usia 40 tahun', 'Bila faktor risiko tetap seperti sekarang (' + (r.projModel === 'lab' ? 'lab' : 'tanpa lab') + ')', catBox(R.whoCategory(r.proj40), true) + ' ' + pct(r.proj40)]);
    if (r.jak) cmp.push([r.young ? 'Skor Kardiovaskular Jakarta' : 'Skor Kardiovaskular Jakarta', (r.young ? 'Hasil utama · ' : '') + 'Skor ' + r.jak.total + (r.jak.outOfRange ? ' · di luar rentang validasi' : ''), esc(r.jak.cat.name) + ' (' + r.jak.cat.note + ')']);
    else if (!d.cvd) cmp.push(['Skor Kardiovaskular Jakarta', 'Lengkapi TD diastolik, IMT, dan aktivitas fisik', '–']);
    if (cmp.length && !d.cvd) {
      h.push('<div class="card"><h2>Perbandingan skor</h2><div class="stack" style="gap:8px">' + cmp.map(function (x) {
        return '<div class="cmp"><div><b>' + x[0] + '</b><small>' + x[1] + '</small></div><span class="val">' + x[2] + '</span></div>';
      }).join('') + '</div></div>');
    }

    // Kunjungan lalu
    if (d.prevCat != null && r.cat) {
      var pc = R.WHO_CATS[d.prevCat], diff = r.cat.id - d.prevCat, ms = monthsSince(d.prevMonth);
      var lbl = diff < 0 ? ['ok', 'Membaik.'] : diff > 0 ? ['danger', 'Memburuk.'] : ['info', 'Tetap.'];
      var extra = '';
      if (r.cat.id >= 3 && d.prevCat >= 3 && diff >= 0 && ms != null && ms >= 6) { lbl = ['danger', 'Tetap tinggi selama ' + ms + ' bulan.']; extra = ' Pertimbangkan rujukan ke FKRTL.'; }
      h.push('<div class="card"><h2>Dibanding kunjungan lalu</h2><div class="vs"><div><small>' + (d.prevMonth ? esc(d.prevMonth.split('-').reverse().join('/')) : 'Sebelumnya') + '</small><b>' + esc(pc.label) + '</b></div><span aria-hidden="true">→</span><div><small>Sekarang</small><b>' + esc(r.cat.label) + '</b></div></div><p class="' + lbl[0] + '" style="margin:10px 0 0"><b>' + lbl[1] + '</b>' + extra + '</p></div>');
    }

    // Pertimbangan klinis
    h.push('<div class="card"><h2>Pertimbangan klinis</h2><ol class="clin">' + L.map(function (x) { return '<li><span>' + x + '</span></li>'; }).join('') + '</ol></div>');
    h.push('<div class="info"><b>Jadwal kontrol:</b> tetap sesuai program PTM/Prolanis – tiap 2 minggu bila belum terkontrol, tiap 1 bulan bila terkontrol.</div>');

    // Simulasi
    if ((r.cat || (r.young && r.jak)) && !d.cvd) h.push('<div class="card" id="simCard"><h2>Simulasi: jika faktor risiko dikendalikan</h2><div class="stack" id="simTog"></div><div id="simOut" style="margin-top:12px"></div></div>');

    // Edukasi
    h.push('<div class="card"><h2>Edukasi yang disarankan</h2><div class="chips">' + sug.map(function (s) {
      var t = EDU.filter(function (e) { return e.slug === s; })[0]; return t ? '<a class="chip" href="#/edukasi/' + s + '?t=' + sug.join(',') + '">' + esc(t.title) + '</a>' : '';
    }).join('') + '</div></div>');

    // Tombol
    var wa = !!C.tombolWA && sget('wa', '0') === '1';
    h.push('<div class="stack noprint" style="gap:10px"><div class="btns' + (wa ? '' : '3') + '"><button class="btn" type="button" data-act="copy">Salin hasil</button><button class="btn" type="button" data-act="qr">QR edukasi</button>' +
      '<button class="btn" type="button" data-act="print">Cetak hasil</button>' + (wa ? '<button class="btn" type="button" data-act="wa">Kirim via WA</button>' : '') +
      '</div><button class="btn pri big" type="button" data-act="sheet">Kirim ke rekap Google Sheet</button></div>');
    h.push('<p class="disc">Alat bantu keputusan klinis, bukan pengganti penilaian dokter.</p>');

    var who = [d.nama, d.age != null ? d.age + ' th' : '', d.sex ? (d.sex === 'male' ? 'L' : 'P') : ''].filter(Boolean).join(' · ');
    h.unshift('<div class="print-only phead"><b>JagaDetak – Hasil penilaian risiko kardiovaskular</b><span>' + esc(C.puskesmas) + ' · ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) + '</span>' + (who ? '<span>Pasien: ' + esc(who) + '</span>' : '') + '<span>TD ' + (d.sbp != null ? d.sbp + (d.dbp != null ? '/' + d.dbp : '') : '–') + ' · IMT ' + (d.bmi ? fmt(d.bmi) : '–') + ' · Merokok: ' + ({ never: 'tidak', ex: 'mantan', current: 'ya' }[d.smoke] || '–') + ' · DM: ' + (d.dm === '1' ? 'ya' : d.dm === '0' ? 'tidak' : '–') + (d.hasChol && d.chol ? ' · Kolesterol ' + d.chol + ' mg/dL' : '') + '</span></div>');
    h.push('<div class="print-only pqr"><div>' + qrSvg(eduLink(sug, resultCode())) + '</div><p>Pindai kode ini untuk membaca materi edukasi yang disarankan di HP Anda.</p></div>');
    $('res').innerHTML = h.join(''); $('res').hidden = false; $('resEmpty').hidden = true;
    if ($('simCard')) renderSim();
    $('resultCol').scrollTop = 0;
    if (window.innerWidth < 981) $('resultCol').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Simulasi ---------- */
  function renderSim() {
    var d = LAST.d, r = LAST.r, s = LAST.sim, opts = [], young = !r.cat && r.young && r.jak;
    if (d.smoke === 'current') opts.push(['smoke', 'Berhenti merokok']);
    if (d.sbp > 130 || (d.dbp != null && d.dbp > 80)) opts.push(['sbp', 'Tensi turun ke 130/80']);
    if (r.model === 'lab' && d.chol > 190) opts.push(['chol', 'Kolesterol turun ke 190 mg/dL']);
    if ((r.model === 'nonlab' || young) && d.bmi > 25) opts.push(['bmi', 'IMT turun ke 25']);
    if (young && (d.act === 'none' || d.act === 'low')) opts.push(['act', 'Rutin olahraga sedang']);
    if (!opts.length) { $('simTog').innerHTML = '<p class="ok" style="margin:0">Faktor risiko yang bisa diubah sudah terkendali. Pertahankan!</p>'; $('simOut').innerHTML = ''; return; }
    $('simTog').innerHTML = opts.map(function (o) { return '<button type="button" class="tog" data-sim="' + o[0] + '" aria-pressed="' + !!s[o[0]] + '"><span>' + o[1] + '</span><b>' + (s[o[0]] ? 'Ya' : 'Tidak') + '</b></button>'; }).join('');
    var over = {};
    if (s.smoke) over.smoke = 'ex';
    if (s.sbp) { over.sbp = Math.min(d.sbp, 130); if (d.dbp != null) over.dbp = Math.min(d.dbp, 80); }
    if (s.chol) over.chol = 190;
    if (s.bmi) over.bmi = 25;
    if (s.act) over.act = 'medium';
    var nr = compute(d, over), parts = [];
    if (s.smoke) parts.push('berhenti merokok'); if (s.sbp) parts.push('tensinya turun ke 130/80'); if (s.chol) parts.push('kolesterolnya turun ke 190'); if (s.bmi) parts.push('berat badannya turun hingga IMT 25'); if (s.act) parts.push('rutin olahraga');
    var A, B, say;
    if (young) {
      var c0 = JAK_CATS[r.jak.cat.id], c1 = JAK_CATS[nr.jak.cat.id];
      A = [c0, r.jak.cat.name, 'Skor ' + r.jak.total]; B = [c1, nr.jak.cat.name, 'Skor ' + nr.jak.total];
      say = parts.length ? 'Kalau Bapak/Ibu ' + parts.join(', ') + ', skor risiko jantung turun dari ' + r.jak.total + ' (' + r.jak.cat.name + ') menjadi ' + nr.jak.total + ' (' + nr.jak.cat.name + ').' : 'Ketuk pilihan di atas untuk melihat perubahan risiko.';
    } else {
      A = [r.cat, r.cat.label, pct(r.main)]; B = [nr.cat, nr.cat.label, pct(nr.main)];
      say = parts.length ? 'Kalau Bapak/Ibu ' + parts.join(', ') + ', risiko serangan jantung atau stroke dalam 10 tahun turun dari ' + pct(r.main) + ' menjadi ' + pct(nr.main) + ' (' + nr.cat.label + ').' : 'Ketuk pilihan di atas untuk melihat perubahan risiko.';
    }
    var box = function (x, lbl) { return '<div style="background:' + x[0].bg + ';color:' + x[0].fg + '"><small>' + lbl + '</small><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></div>'; };
    $('simOut').innerHTML = '<div class="simbox">' + box(A, 'Sekarang') + '<div style="flex:none;display:flex;align-items:center" aria-hidden="true">→</div>' + box(B, 'Bila dikendalikan') + '</div><p class="say" style="margin-top:10px">' + esc(say) + '</p>' +
      (s.smoke && young ? '<p class="hint">Pada Skor Jakarta, berhenti merokok dihitung sebagai mantan perokok selama 10 tahun pertama.</p>' : '');
  }

  /* ---------- Teks ringkasan ---------- */
  function strip(html) { return html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }
  function summary() {
    var d = LAST.d, r = LAST.r, t = [];
    t.push('HASIL JAGADETAK – ' + new Date().toLocaleDateString('id-ID'));
    if (d.nama) t.push('Pasien: ' + d.nama + (d.tgl ? ', lahir ' + d.tgl.split('-').reverse().join('/') : ''));
    t.push('Usia ' + d.age + ' th, ' + (d.sex === 'male' ? 'L' : 'P') + (d.sbp != null ? ', TD ' + d.sbp + (d.dbp != null ? '/' + d.dbp : '') : '') + (d.bmi ? ', IMT ' + fmt(d.bmi) : '') + (d.smoke ? ', merokok: ' + { never: 'tidak', ex: 'mantan', current: 'ya' }[d.smoke] : '') + (d.dm ? ', DM: ' + (d.dm === '1' ? 'ya' : 'tidak') : '') + (d.hasChol && d.chol ? ', kolesterol ' + d.chol + ' mg/dL' : ''));
    if (d.cvd) t.push('Riwayat PJK/stroke/PAD: risiko sangat tinggi (pencegahan sekunder).');
    if (r.lab != null) t.push('WHO lab: ' + R.whoCategory(r.lab).label + ' (' + pct(r.lab) + ')');
    if (r.nonlab != null) t.push('WHO tanpa lab: ' + R.whoCategory(r.nonlab).label + ' (' + pct(r.nonlab) + ')');
    if (r.jak) t.push('Skor Jakarta: ' + r.jak.total + ' (' + r.jak.cat.name + ')' + (r.young ? ' – hasil utama (usia <40)' : ''));
    if (r.proj40 != null) t.push('Gambaran WHO saat usia 40 th bila faktor risiko tetap: ' + R.whoCategory(r.proj40).label);
    t.push('Pertimbangan:'); LAST.L.forEach(function (x, i) { t.push((i + 1) + '. ' + strip(x)); });
    return t.join('\n');
  }

  function copy(text, msg) {
    msg = msg || 'Hasil disalin. Tempel ke rekam medis.';
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(function () { toast(msg); }, fallback);
    fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast(msg); } catch (e) { toast('Gagal menyalin.'); } ta.remove(); }
  }

  /* ---------- Cetak ---------- */
  function doPrint() {
    try { window.print(); } catch (e) { toast('Cetak tidak tersedia di tampilan ini. Buka JagaDetak dari alamat web resminya.'); }
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-print]')) doPrint(); });

  /* ---------- Dialog ---------- */
  function openDlg(title, html) {
    $('dlgTitle').textContent = title; $('dlgBody').innerHTML = html;
    var dl = $('dlg'); if (dl.showModal) dl.showModal(); else dl.setAttribute('open', '');
  }
  function closeDlg() { var dl = $('dlg'); if (dl.close) dl.close(); else dl.removeAttribute('open'); }
  $('dlgClose').addEventListener('click', closeDlg);

  function qrSvg(text) { var q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }
  function eduLink(slugs, rc) { return siteBase() + '#/edukasi?' + (slugs && slugs.length ? 't=' + slugs.join(',') + '&' : '') + 'p=1' + (rc ? '&r=' + rc : ''); }
  /* Ringkasan hasil untuk pasien: kategori + tanggal + 1–3 hal terpenting. Tanpa nama, tanggal lahir, atau angka persen. */
  function resultCode() {
    if (!LAST) return '';
    var d = LAST.d, r = LAST.r, k;
    if (d.cvd) k = 'k';
    else if (r.cat) k = 'w' + r.cat.id;
    else if (r.young && r.jak) k = 'j' + r.jak.cat.id;
    else return '';
    var tips = [];
    if (!d.cvd) {
      var young = !r.cat && r.young && r.jak, base = young ? r.jak.total : r.main, cand = [];
      var tryOver = function (code, over) { var nr = compute(d, over), v = young ? nr.jak.total : nr.main; if (v < base) cand.push([code, base - v]); };
      if (d.smoke === 'current') tryOver('s', { smoke: 'ex' });
      if (d.sbp > 130 || (d.dbp != null && d.dbp > 80)) tryOver('t', { sbp: Math.min(d.sbp, 130), dbp: d.dbp != null ? Math.min(d.dbp, 80) : null });
      if (r.model === 'lab' && d.chol > 190) tryOver('k', { chol: 190 });
      if ((r.model === 'nonlab' || young) && d.bmi > 25) tryOver('b', { bmi: 25 });
      if (young && (d.act === 'none' || d.act === 'low')) tryOver('a', { act: 'medium' });
      cand.sort(function (x, y) { return y[1] - x[1]; });
      tips = cand.map(function (c) { return c[0]; });
    } else {
      if (d.smoke === 'current') tips.push('s');
      tips.push('o');
      if (d.sbp >= 130) tips.push('t');
    }
    if (d.dm === '1' && tips.indexOf('g') < 0) tips.push('g');
    if (d.sbp >= 140 && tips.indexOf('o') < 0) tips.push('o');
    if ((d.act === 'none' || d.act === 'low') && tips.indexOf('a') < 0) tips.push('a');
    if (!tips.length) tips.push('p');
    var t = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    return k + '.' + t.getFullYear() + p2(t.getMonth() + 1) + p2(t.getDate()) + '.' + tips.slice(0, 3).join('');
  }
  function showQr(slugs, rc) {
    var link = eduLink(slugs, rc);
    openDlg('QR materi edukasi', '<p style="margin:0">Minta pasien atau keluarga memindai kode ini dengan kamera HP.</p><div class="qrwrap">' + qrSvg(link) + '</div>' + (rc ? '<p class="hint" style="margin:0">QR ini juga menampilkan ringkasan hasil di HP pasien (warna risiko dan hal terpenting), tanpa nama dan tanpa angka persen.</p>' : '') + (C.simulasi ? '<button class="btn pri" type="button" id="simOpen">Simulasi: buka tampilan pasien di sini</button>' : '<p class="hint" style="word-break:break-all">' + esc(link) + '</p>'));
    if ($('simOpen')) $('simOpen').onclick = function () { var dl = $('dlg'); if (dl && dl.close) dl.close(); location.hash = link.split('#')[1]; };
  }


  function showSheet() {
    if (!C.sheetUrl) { openDlg('Rekap belum dipasang', '<p class="warn" style="margin:0">Alamat rekap Google Sheet belum diatur di <b>js/config.js</b>. Ikuti Panduan Pemasangan, Langkah 3.</p>'); return; }
    var d = LAST.d;
    openDlg('Kirim ke rekap Google Sheet',
      '<p style="margin:0;font-size:14px">Yang dikirim: tanggal, petugas, nama, tanggal lahir, faktor risiko, hasil skor, dan pertimbangan klinis.</p>' +
      (d.nama && d.tgl ? '' : '<p class="warn" style="margin:0">Nama dan tanggal lahir belum lengkap. Data tetap bisa dikirim, tetapi sulit dilacak.</p>') +
      '<label class="chk"><input type="checkbox" id="consent"> Pasien sudah diberi tahu dan <b>setuju</b> datanya dicatat untuk pemantauan.</label>' +
      '<label class="f">Nama petugas<input id="petugas" value="' + esc(sget('petugas', '')) + '"></label>' +
      '<label class="f">Kode akses<input id="kode" type="password" value="' + esc(sget('kode', '')) + '"></label>' +
      '<button class="btn pri big" type="button" id="btnSend" disabled>Kirim</button><p class="hint" id="sendMsg" role="status"></p>');
    var upd = function () { $('btnSend').disabled = !($('consent').checked && $('petugas').value.trim() && $('kode').value.trim()); };
    ['consent', 'petugas', 'kode'].forEach(function (i) { $(i).addEventListener('input', upd); $(i).addEventListener('change', upd); });
    $('btnSend').addEventListener('click', function () { send($('petugas').value.trim(), $('kode').value.trim()); });
  }

  function send(petugas, kode) {
    var d = LAST.d, r = LAST.r;
    var payload = {
      kode: kode, petugas: petugas, versi: C.versi,
      nama: d.nama, tanggal_lahir: d.tgl, usia: d.age,
      jenis_kelamin: d.sex === 'male' ? 'L' : 'P', merokok: { never: 'Tidak', ex: 'Mantan <10 th', current: 'Ya' }[d.smoke] || '',
      diabetes: d.dm === '1' ? 'Ya' : d.dm === '0' ? 'Tidak' : '', riwayat_kv: d.cvd ? 'Ya' : 'Tidak',
      td_sistolik: d.sbp, td_diastolik: d.dbp, bb: d.bb, tb: d.tb, imt: d.bmi ? +d.bmi.toFixed(1) : '',
      aktivitas: d.act || '', kolesterol: d.hasChol ? d.chol : '', tgl_kolesterol: d.hasChol ? d.cholDate : '',
      model_utama: d.cvd ? 'Pencegahan sekunder' : r.young ? 'Skor Jakarta (usia <40)' : r.model === 'lab' ? 'WHO lab' : r.model === 'nonlab' ? 'WHO tanpa lab' : '',
      risiko_persen: r.main != null ? +(r.main * 100).toFixed(1) : '', kategori_who: r.cat ? r.cat.label : (d.cvd ? 'Sangat tinggi (PKV)' : ''),
      who_lab: r.lab != null ? +(r.lab * 100).toFixed(1) : '', who_nonlab: r.nonlab != null ? +(r.nonlab * 100).toFixed(1) : '',
      skor_jakarta: r.jak ? r.jak.total : '', kategori_jakarta: r.jak ? r.jak.cat.name : '',
      kategori_sebelumnya: d.prevCat != null ? R.WHO_CATS[d.prevCat].label : '', bulan_sebelumnya: d.prevMonth,
      pertimbangan: LAST.L.map(strip).join(' | '), persetujuan: 'Ya'
    };
    $('btnSend').disabled = true; $('sendMsg').textContent = 'Mengirim…';
    fetch(C.sheetUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
      .then(function (res) { return res.json(); })
      .then(function (j) {
        if (j && j.ok) { sset('petugas', petugas); sset('kode', kode); $('sendMsg').innerHTML = '<span class="ok" style="display:block">Tersimpan ke rekap (baris ' + j.row + ').</span>'; toast('Tersimpan ke rekap.'); }
        else { $('sendMsg').innerHTML = '<span class="danger" style="display:block">Gagal: ' + esc((j && j.error) || 'tidak diketahui') + '</span>'; $('btnSend').disabled = false; }
      })
      .catch(function () { $('sendMsg').innerHTML = '<span class="danger" style="display:block">Tidak dapat terhubung. Periksa internet, lalu coba lagi.</span>'; $('btnSend').disabled = false; });
  }

  $('res').addEventListener('click', function (e) {
    var t = e.target.closest('[data-sim]');
    if (t) { var k = t.getAttribute('data-sim'); LAST.sim[k] = !LAST.sim[k]; renderSim(); return; }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'copy') copy(summary());
    if (a === 'qr') showQr(LAST.sug, resultCode());
    if (a === 'print') doPrint();
    if (a === 'sheet') showSheet();
    if (a === 'wa') {
      var msg = 'Selamat siang Bapak/Ibu, berikut materi Jaga Jantung dari ' + C.puskesmas + ' untuk dibaca di rumah: ' + eduLink(LAST.sug) + ' . Jangan lupa kontrol sesuai jadwal ya.';
      window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank'); // pilih kontak pasien di WhatsApp
    }
  });

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var d = readForm(), miss = validate(d);
    if (miss.length) { toast('Lengkapi: ' + miss.join(', ') + '.'); return; }
    render(d);
  });

  /* ---------- Edukasi ---------- */
  function thumb(t) {
    var img = t.images && t.images[0];
    return '<div class="th">' + (img ? '<img src="img/' + img + '" alt="" loading="lazy">' : '<svg width="54" height="54" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="#0F766E"/></svg>') + '</div>';
  }
  function card(t, q, sug) {
    return '<a class="topic" href="#/edukasi/' + t.slug + (q ? '?t=' + q : '') + '">' + thumb(t) + '<div class="tx"><b>' + esc(t.title) + '</b><p>' + esc(t.lead) + '</p>' + (sug ? '<span class="tag">Disarankan</span>' : '') + '</div></a>';
  }
  var TIPS = {
    s: ['🚭', 'Berhenti merokok', 'Manfaatnya mulai terasa sejak minggu pertama.'],
    t: ['🩺', 'Tensi terkontrol', 'Di bawah 140/90, atau sesuai target dari dokter. Cek tensi rutin.'],
    k: ['🥗', 'Turunkan kolesterol', 'Kurangi gorengan dan santan, ikuti saran dokter.'],
    b: ['⚖️', 'Turunkan berat badan', 'Sedikit demi sedikit hingga berat badan ideal.'],
    a: ['🚶', 'Rutin bergerak', '30 menit sehari, minimal 5 hari seminggu.'],
    g: ['🩸', 'Gula darah terkontrol', 'Minum obat dan cek gula darah sesuai jadwal.'],
    o: ['💊', 'Minum obat setiap hari', 'Walau merasa sehat, obat tetap diminum.'],
    p: ['💚', 'Pertahankan gaya hidup sehat', 'Lanjutkan perilaku CERDIK dan kontrol rutin.']
  };
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function renderHasil(q) {
    var box = $('pasienHasil'), rc = '';
    try { rc = PASIEN ? sessionStorage.getItem('jd_pasien_r') || '' : ''; } catch (e) { }
    var m = /^(w[0-4]|j[0-2]|k)\.(\d{4})(\d{2})(\d{2})\.([a-z]{0,3})$/.exec(rc);
    if (!m) { box.hidden = true; box.innerHTML = ''; return; }
    var closed = false; try { closed = sessionStorage.getItem('jd_hasil_tutup') === '1'; } catch (e) { }
    var k = m[1], col, name, sub;
    if (k === 'k') { col = { bg: '#6B0F14', fg: '#fff' }; name = 'Risiko sangat tinggi'; sub = 'Bapak/Ibu sudah pernah mengalami penyakit jantung atau stroke, sehingga mencegah agar tidak berulang sangat penting.'; }
    else if (k.charAt(0) === 'w') { var c = R.WHO_CATS[+k.charAt(1)]; col = c; name = 'Risiko ' + c.name.toLowerCase(); sub = 'Peluang terkena serangan jantung atau stroke dalam 10 tahun ke depan: ' + c.label + '.'; }
    else { var j = +k.charAt(1); col = JAK_CATS[j]; name = 'Risiko ' + ['rendah', 'sedang', 'tinggi'][j]; sub = 'Menurut Skor Kardiovaskular Jakarta, yang dipakai untuk usia di bawah 40 tahun.'; }
    var tgl = (+m[4]) + ' ' + BULAN[+m[3] - 1] + ' ' + m[2];
    var tips = m[5].split('').filter(function (x) { return TIPS[x]; });
    box.hidden = false;
    if (closed) {
      box.innerHTML = '<button class="btn" type="button" id="hasilBuka" style="width:100%">Tampilkan hasil pemeriksaan saya</button>';
      $('hasilBuka').onclick = function () { try { sessionStorage.removeItem('jd_hasil_tutup'); } catch (e) { } renderHasil(q); };
      return;
    }
    box.innerHTML = '<div class="hs-top"><span>Hasil pemeriksaan jantung · ' + esc(tgl) + '</span><button type="button" id="hasilTutup">Sembunyikan</button></div>' +
      '<div class="hs-cat" style="background:' + col.bg + ';color:' + col.fg + '"><b>' + esc(name) + '</b><span>' + esc(sub) + '</span></div>' +
      (tips.length ? '<div class="hs-tips"><b>Yang paling membantu untuk Bapak/Ibu:</b>' + tips.map(function (x) { var t = TIPS[x]; return '<div class="hs-tip"><span aria-hidden="true">' + t[0] + '</span><div><b>' + t[1] + '</b><small>' + t[2] + '</small></div></div>'; }).join('') + '</div>' : '') +
      '<a class="hs-link" href="#/edukasi/arti-warna' + (q ? '?t=' + q : '') + '">Apa arti warna hasil ini? →</a>';
    $('hasilTutup').onclick = function () { try { sessionStorage.setItem('jd_hasil_tutup', '1'); } catch (e) { } renderHasil(q); };
  }
  function renderEdukasi(q) {
    var sl = q ? q.split(',') : [];
    var sug = EDU.filter(function (t) { return sl.indexOf(t.slug) >= 0; });
    $('suggestBox').hidden = !sug.length;
    $('topicsSuggest').innerHTML = sug.map(function (t) { return card(t, q, true); }).join('');
    $('allTitle').textContent = sug.length ? 'Topik lainnya' : 'Semua topik';
    $('topicsAll').innerHTML = EDU.filter(function (t) { return sl.indexOf(t.slug) < 0; }).map(function (t) { return card(t, q, false); }).join('');
    $('btnQrEdu').onclick = function () { showQr(sl); };
    renderHasil(q);
    var more = PASIEN && sug.length;
    $('topicsAll').hidden = !!more; $('allTitle').hidden = !!more; $('btnMore').hidden = !more;
    $('btnMore').textContent = 'Lihat topik lainnya (' + (EDU.length - sug.length) + ')';
    $('btnMore').onclick = function () { $('topicsAll').hidden = false; $('allTitle').hidden = false; $('btnMore').hidden = true; };
    if (PASIEN) $('allTitle').textContent = 'Topik lainnya';
  }
  function renderTopik(slug, q) {
    var t = EDU.filter(function (e) { return e.slug === slug; })[0];
    if (!t) { location.hash = '#/edukasi'; return; }
    var h = [];
    h.push('<div><a href="#/edukasi' + (q ? '?t=' + q : '') + '" class="btn noprint" style="min-height:40px">' + (PASIEN ? '← Materi saya' : '← Semua topik') + '</a></div>');
    h.push('<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap"><div><h1 style="font-size:28px;font-weight:800">' + esc(t.title) + '</h1><p style="margin:4px 0 0;font-size:17px;color:var(--ink2)">' + esc(t.lead) + '</p></div><div class="chips noprint">' + (PASIEN ? '<button class="btn pri" type="button" id="tshare">Bagikan ke keluarga</button>' : '<button class="btn" type="button" id="tqr">Tampilkan QR</button><button class="btn" type="button" data-print>Cetak materi</button>') + '</div></div>');
    var left = '', right = '';
    if (t.images.length) {
      left = '<div class="card galcard"><div class="gal' + (t.images.length > 1 ? ' multi' : '') + '">' + t.images.map(function (im, i) { return '<img src="img/' + im + '" alt="' + esc(t.title) + ' – halaman ' + (i + 1) + '" data-full="img/' + im + '" tabindex="0">'; }).join('') + '</div><p class="hint">' + (t.images.length > 1 ? 'Geser untuk halaman berikutnya · ' : '') + 'Ketuk gambar untuk layar penuh · Sumber: ' + esc(t.imgSource) + '</p></div>';
    }
    if (t.video) {
      right += '<div class="card vcard"><h2>' + esc(t.video.title) + '</h2><video controls preload="none" playsinline src="' + esc(t.video.url) + '"></video><p class="hint">Video Kemenkes RI (Ayo Sehat), ' + esc(t.video.size) + '.' + (t.video.big ? ' <b>Ukuran besar – sebaiknya diputar memakai Wi-Fi.</b>' : '') + '</p></div>';
    }
    right += '<div class="card"><h2>Apa yang bisa Bapak/Ibu lakukan</h2><ol class="steps">' + t.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>';
    h.push(left ? '<div class="tp-grid"><div>' + left + '</div><div class="stack">' + right + '</div></div>' : '<div class="stack" style="max-width:820px">' + right + '</div>');
    h.push('<div class="print-only pqr"><div>' + qrSvg(eduLink(q ? q.split(',') : [slug])) + '</div><p>Pindai untuk membaca materi ini dan menonton videonya di HP. · ' + esc(C.puskesmas) + ' · JagaDetak</p></div>');
    $('topikBody').innerHTML = h.join('');
    if ($('tqr')) $('tqr').onclick = function () { showQr(q ? q.split(',') : [slug]); };
    if ($('tshare')) $('tshare').onclick = function () {
      var url = eduLink([slug]), text = t.title + ' – materi dari ' + C.puskesmas;
      if (navigator.share) navigator.share({ title: t.title, text: text, url: url }).catch(function () { });
      else copy(text + ': ' + url, 'Link materi disalin. Tempel di WhatsApp atau pesan untuk keluarga.');
    };
  }
  document.addEventListener('click', function (e) {
    var im = e.target.closest('[data-full]'); if (!im) return; openFull(im.getAttribute('data-full'), im.alt);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-full]')) openFull(e.target.getAttribute('data-full'), e.target.alt);
    if (e.key === 'Escape') { var f = document.querySelector('.full'); if (f) f.remove(); }
  });
  function openFull(src, alt) {
    var f = document.createElement('div'); f.className = 'full'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', alt || 'Gambar');
    f.innerHTML = '<img src="' + esc(src) + '" alt="' + esc(alt || '') + '"><button class="btn" type="button">Tutup</button>';
    f.addEventListener('click', function () { f.remove(); }); document.body.appendChild(f); f.querySelector('button').focus();
  }

  /* ---------- Pengaturan ---------- */
  function loadSettings() {
    $('setPetugas').value = sget('petugas', ''); $('setKode').value = sget('kode', ''); $('setWa').checked = sget('wa', '0') === '1'; $('setWa').parentNode.hidden = !C.tombolWA;
    $('sheetStatus').textContent = C.sheetUrl ? 'Rekap Google Sheet: terpasang.' : 'Rekap Google Sheet: belum dipasang (atur di js/config.js).';
  }
  $('btnSaveSet').addEventListener('click', function () {
    sset('petugas', $('setPetugas').value.trim()); sset('kode', $('setKode').value.trim()); sset('wa', $('setWa').checked ? '1' : '0');
    toast('Pengaturan disimpan.');
  });

  var SIMRUN = false;
  /* ---------- Contoh kasus (fiktif) ---------- */
  var CASES = [
    { n: 'Tn. A, 58 th – perokok, hipertensi', v: { usia: 58, sex: 'male', smoke: 'current', dm: '0', sbp: 162, dbp: 96, bb: 72, tb: 165, act: 'none', hasChol: '1', chol: 232 } },
    { n: 'Ny. B, 63 th – diabetes, tanpa lab', v: { usia: 63, sex: 'female', smoke: 'never', dm: '1', sbp: 148, dbp: 88, bb: 70, tb: 152, act: 'low', hasChol: '0' } },
    { n: 'Tn. D, 34 th – hipertensi usia muda', v: { usia: 34, sex: 'male', smoke: 'current', dm: '0', sbp: 158, dbp: 100, bb: 88, tb: 170, act: 'low', hasChol: '0' } },
    { n: 'Tn. C, 45 th – risiko rendah', v: { usia: 45, sex: 'male', smoke: 'never', dm: '0', sbp: 122, dbp: 78, bb: 64, tb: 168, act: 'medium', hasChol: '1', chol: 180 } }
  ];
  $('cases').innerHTML = CASES.map(function (c, i) { return '<button type="button" class="chip" data-case="' + i + '">' + esc(c.n) + '</button>'; }).join('');
  $('cases').addEventListener('click', function (e) {
    var b = e.target.closest('[data-case]'); if (!b) return; var v = CASES[+b.getAttribute('data-case')].v;
    $('btnReset').click(); location.hash = '#/kalkulator';
    setTimeout(function () {
      $('nama').value = 'Contoh – pasien fiktif'; $('usia').value = v.usia;
      ['sex', 'smoke', 'dm', 'hasChol'].forEach(function (k) { var el = document.querySelector('input[name="' + k + '"][value="' + v[k] + '"]'); if (el) { el.checked = true; el.dispatchEvent(new Event('change')); } });
      $('sbp').value = v.sbp; $('dbp').value = v.dbp; $('bb').value = v.bb; $('tb').value = v.tb; $('act').value = v.act; if (v.chol) $('chol').value = v.chol; showBmi();
      if (!SIMRUN) toast('Contoh kasus diisi. Tekan Hitung risiko.');
    }, 50);
  });

  /* ---------- Offline (PWA) ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});

  $('exitPasien').addEventListener('click', function (e) { e.preventDefault(); try { ['jd_pasien', 'jd_pasien_t', 'jd_pasien_r', 'jd_hasil_tutup'].forEach(function (k) { sessionStorage.removeItem(k); }); } catch (x) { } PASIEN = false; location.hash = '#/'; route(); });
  /* ---------- Bilah simulasi (hanya bila C.simulasi) ---------- */
  function leavePasien() { try { ['jd_pasien', 'jd_pasien_t', 'jd_pasien_r', 'jd_hasil_tutup'].forEach(function (k) { sessionStorage.removeItem(k); }); } catch (x) { } PASIEN = false; document.body.classList.remove('pasien'); }
  if (C.simulasi) {
    $('simbar').hidden = false;
    ['simA', 'simB', 'simD', 'simC'].forEach(function (id, i) {
      $(id).addEventListener('click', function () {
        leavePasien(); SIMRUN = true; setTimeout(function () { SIMRUN = false; }, 600);
        document.querySelector('#cases [data-case="' + i + '"]').click();
        setTimeout(function () { $('form').requestSubmit(); setTimeout(function () { if (LAST) showQr(LAST.sug, resultCode()); }, 250); }, 200);
      });
    });
  }
  route();
})();
