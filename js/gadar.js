/* JagaDetak – Gawat Darurat: HEART/HEAR, krisis hipertensi, BE-FAST, NEWS2, MEOWS, PEWS */
(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function radio(f, n) { var x = f.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : null; }
  function num(f, n) { var v = f.elements[n].value; return v === '' ? null : Number(v); }
  function checks(f, n) { return $$('input[name="' + n + '"]:checked', f).map(function (x) { return x.value; }); }

  var COL = {
    red: { bg: '#B4232C', fg: '#fff' }, dark: { bg: '#6B0F14', fg: '#fff' },
    org: { bg: '#F08A24', fg: '#2B1400' }, yel: { bg: '#F2D24B', fg: '#2B2300' },
    grn: { bg: '#2E7D32', fg: '#fff' }, teal: { bg: '#0F766E', fg: '#fff' }
  };
  var state = { tab: 'dada', head: {} };

  function hero(c, t, v, pill, s) {
    var k = COL[c];
    return '<div class="hero" style="background:' + k.bg + ';color:' + k.fg + '"><span class="t">' + t + '</span><span class="v">' + v + '</span>' +
      (pill ? '<span class="pill" style="background:' + k.fg + ';color:' + k.bg + '">' + pill + '</span>' : '') + (s ? '<p class="s">' + s + '</p>' : '') + '</div>';
  }
  function list(title, items, ordered) {
    var tag = ordered ? 'ol' : 'ul';
    return '<div class="card"><h3>' + title + '</h3><' + tag + '>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</' + tag + '></div>';
  }
  function empty(msg) {
    return '<div class="card empty"><svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/><path d="M3 12h4l2-3 3 6 2-3h7"/></svg><div>' + msg + '</div></div>';
  }
  function tools(id) { return '<div class="btns"><button type="button" class="btn" data-copy="' + id + '">Salin ringkasan</button><button type="button" class="btn" data-gdprint="1">Cetak</button></div>'; }
  function setHead(id, color, text) { state.head[id] = { c: color, t: text }; mbar(); }

  /* ================= NYERI DADA ================= */
  var RF_NAMES = { ht: 'hipertensi', chol: 'hiperkolesterolemia', dm: 'DM', ob: 'obesitas', smk: 'merokok', fam: 'riwayat keluarga' };
  function dada() {
    var f = $('#fDada'), out = $('#rDada'), h = [];
    var stemi = f.elements.stemi.checked, unst = f.elements.unstable.checked;
    var H = radio(f, 'h'), E = radio(f, 'e'), age = num(f, 'age'), T = radio(f, 't');
    var rf = checks(f, 'rf'), ath = f.elements.athero.checked;
    var A = age == null ? null : age >= 65 ? 2 : age >= 45 ? 1 : 0;
    var R = ath || rf.length >= 3 ? 2 : rf.length >= 1 ? 1 : 0;
    var complete = H != null && E != null && A != null;
    var hasT = T !== 'na';
    var score = complete ? Number(H) + Number(E) + A + R + (hasT ? Number(T) : 0) : null;
    var sum = [];

    var always = ['Catat jam nyeri mulai dan jam EKG pertama.', 'Ulang EKG bila nyeri berlanjut, berubah, atau kambuh.'];

    if (stemi || unst) {
      var why = stemi && unst ? 'Curiga STEMI dan pasien tidak stabil' : stemi ? 'EKG curiga STEMI' : 'Pasien tidak stabil';
      h.push(hero('dark', 'Nyeri dada · tanda bahaya', 'Rujuk segera', 'GAWAT DARURAT', esc(why) + '. Skor HEART tidak dipakai untuk menunda rujukan.'));
      h.push(list('Langkah yang disarankan', [
        stemi ? 'Hubungi RS rujukan dengan fasilitas kateterisasi jantung (PCI) <b>sebelum</b> berangkat.' : 'Hubungi RS rujukan dan siapkan transfer dengan ambulans.',
        'Pasang monitor (TD, nadi, SpO₂), akses intravena, oksigen bila SpO₂ &lt;90%.',
        'Tatalaksana awal sesuai protokol UGD Puskesmas.',
        'Kirim EKG bersama pasien; petugas mendampingi selama transfer.'].concat(always.slice(0, 1)), true));
      sum.push('NYERI DADA – ' + why.toUpperCase() + ' → RUJUK SEGERA');
      setHead('dada', 'dark', 'Rujuk segera · ' + why);
    } else if (!complete) {
      h.push(empty('Isi <b>anamnesis (H)</b>, <b>EKG (E)</b>, dan <b>usia (A)</b>.<br>Hasil muncul otomatis.'));
      setHead('dada', null, '');
    } else {
      var c, v, pill, s, acts;
      if (hasT) {
        if (score <= 3) { c = 'grn'; v = 'Risiko rendah'; s = 'Perkiraan kejadian jantung mayor dalam 6 minggu sekitar 2%.'; }
        else if (score <= 6) { c = 'org'; v = 'Risiko sedang'; s = 'Perkiraan kejadian jantung mayor dalam 6 minggu sekitar 17%.'; }
        else { c = 'red'; v = 'Risiko tinggi'; s = 'Perkiraan kejadian jantung mayor dalam 6 minggu sekitar 50%.'; }
        pill = 'SKOR HEART ' + score + ' / 10';
        acts = score <= 3 ? ['Cari penyebab lain nyeri dada (muskuloskeletal, lambung, paru).', 'Keputusan pulang tetap oleh dokter; beri edukasi tanda bahaya dan jadwal kontrol.']
          : score <= 6 ? ['Rujuk ke IGD RS untuk observasi dan troponin serial.', 'Selama menunggu: monitor TD, nadi, SpO₂; tatalaksana sesuai protokol UGD.']
            : ['Rujuk segera ke RS dengan fasilitas PCI; tatalaksana awal SKA sesuai protokol UGD.', 'Pasang monitor dan akses intravena; petugas mendampingi transfer.'];
      } else {
        if (score < 2) { c = 'grn'; v = 'Sangat rendah'; s = 'Skor HEAR &lt;2 tanpa troponin. Belum menyingkirkan infark miokard.'; }
        else if (score <= 3) { c = 'yel'; v = 'Belum rendah'; s = 'Perlu troponin untuk menilai lebih lanjut.'; }
        else if (score <= 6) { c = 'org'; v = 'Risiko sedang'; s = 'Minimal setara HEART sedang, berapa pun hasil troponin nanti.'; }
        else { c = 'red'; v = 'Risiko tinggi'; s = 'Setara HEART tinggi, berapa pun hasil troponin nanti.'; }
        pill = 'SKOR HEAR ' + score + ' / 8 · TANPA TROPONIN';
        acts = score < 2 ? ['Puskesmas tanpa troponin: <b>pertimbangkan rujuk</b> ke RS untuk pemeriksaan troponin, terutama bila nyeri baru atau masih berlangsung.', 'Bila dokter memutuskan tidak merujuk: ulang EKG, edukasi tanda bahaya (nyeri kambuh, keringat dingin, sesak), dan jadwalkan kontrol.']
          : score <= 6 ? ['Rujuk ke IGD RS untuk troponin serial dan observasi.', 'Selama menunggu: monitor TD, nadi, SpO₂; tatalaksana sesuai protokol UGD.']
            : ['Rujuk segera ke RS dengan fasilitas PCI; tatalaksana awal SKA sesuai protokol UGD.', 'Pasang monitor dan akses intravena; petugas mendampingi transfer.'];
      }
      h.push(hero(c, 'Nyeri dada · ' + (hasT ? 'skor HEART' : 'skor HEAR (tanpa troponin)'), v, pill, s));
      var rfTxt = ath ? 'riwayat aterosklerosis' : rf.length ? rf.map(function (x) { return RF_NAMES[x]; }).join(', ') : 'tidak ada';
      h.push('<div class="card"><h3>Rincian skor</h3><div class="bd">' +
        '<span>H</span><span>Anamnesis</span><span>' + H + '</span>' +
        '<span>E</span><span>EKG</span><span>' + E + '</span>' +
        '<span>A</span><span>Usia ' + age + ' th</span><span>' + A + '</span>' +
        '<span>R</span><span>Faktor risiko: ' + esc(rfTxt) + '</span><span>' + R + '</span>' +
        '<span>T</span><span>Troponin</span><span>' + (hasT ? T : '–') + '</span>' +
        '<span class="tot">∑</span><span class="tot">Total</span><span class="tot">' + score + '</span></div></div>');
      h.push(list('Langkah yang disarankan', acts.concat(always), true));
      sum.push('NYERI DADA – ' + (hasT ? 'HEART ' + score + '/10' : 'HEAR ' + score + '/8 (tanpa troponin)') + ' – ' + v.toUpperCase());
      sum.push('H' + H + ' E' + E + ' A' + A + ' (usia ' + age + ') R' + R + ' (' + rfTxt + ') T' + (hasT ? T : '-'));
      setHead('dada', c, (hasT ? 'HEART ' : 'HEAR ') + score + ' · ' + v);
    }
    if (stemi || unst || complete) {
      h.push(tools('dada'));
      h.push('<p class="src">Dasar: skor HEART (Six AJ dkk., Neth Heart J 2008; validasi Backus BE dkk., Int J Cardiol 2013). Skor HEAR tanpa troponin, &lt;2 = sangat rendah (Todd F, Duff J, Carlton E. Emerg Med J). Alat bantu, bukan pengganti penilaian dokter.</p>');
    }
    state.sum.dada = sum;
    out.innerHTML = h.join('');
  }

  /* ================= KRISIS HIPERTENSI ================= */
  function ht() {
    var f = $('#fHt'), out = $('#rHt'), h = [], sum = [];
    var sbp = num(f, 'sbp'), dbp = num(f, 'dbp'), tod = checks(f, 'tod'), preg = f.elements.preg.checked;
    if (sbp == null || dbp == null) { out.innerHTML = empty('Isi <b>TD sistolik</b> dan <b>diastolik</b>.<br>Hasil muncul otomatis.'); setHead('ht', null, ''); state.sum.ht = []; return; }
    var td = sbp + '/' + dbp + ' mmHg', crisis = sbp >= 180 || dbp >= 110;
    var link = [];
    if (tod.some(function (x) { return /Nyeri dada/.test(x); })) link.push('<button type="button" class="btn" data-go="dada">Buka alat Nyeri dada</button>');
    if (tod.some(function (x) { return /neurologis/.test(x); })) link.push('<button type="button" class="btn" data-go="stroke">Buka alat Curiga stroke</button>');
    var c, v, pill, s, acts;

    if (preg && (sbp >= 160 || dbp >= 110)) {
      c = 'dark'; v = 'Hipertensi berat pada kehamilan'; pill = 'TD ' + td + ' · RUJUK SEGERA'; s = 'Curiga preeklampsia berat / eklampsia.';
      acts = ['Rujuk segera ke RS PONEK; tatalaksana awal sesuai protokol PONED/maternal Puskesmas.', 'Pantau TD, nadi, kesadaran, kejang, dan denyut jantung janin.', 'Petugas mendampingi selama transfer.'];
    } else if (preg && (sbp >= 140 || dbp >= 90)) {
      c = 'org'; v = 'Hipertensi dalam kehamilan'; pill = 'TD ' + td; s = 'Belum masuk kategori berat, tetapi perlu evaluasi preeklampsia.';
      acts = ['Periksa proteinuria dan gejala pemberat (nyeri kepala, gangguan penglihatan, nyeri ulu hati).', 'Konsultasikan/rujuk sesuai alur maternal Puskesmas.'];
    } else if (crisis && tod.length) {
      c = 'dark'; v = 'Hipertensi emergensi'; pill = 'TD ' + td + ' · RUJUK SEGERA'; s = 'TD sangat tinggi disertai tanda kerusakan organ target akut.';
      acts = ['Rujuk segera dengan ambulans; hubungi RS rujukan sebelum berangkat.', 'Pasang akses intravena; pantau TD, nadi, SpO₂, dan kesadaran tiap 15 menit.', '<b>Jangan turunkan TD drastis</b> dengan obat sublingual (hindari nifedipin sublingual); penurunan terkontrol dilakukan di RS.', 'Petugas mendampingi selama transfer.'];
    } else if (crisis) {
      c = 'org'; v = 'Hipertensi urgensi'; pill = 'TD ' + td; s = 'TD sangat tinggi tanpa tanda kerusakan organ target akut.';
      acts = ['Ukur ulang setelah istirahat; cari pemicu (putus obat, nyeri, cemas, kurang tidur).', 'Turunkan TD <b>bertahap dalam 24–48 jam</b> dengan obat oral sesuai protokol; hindari penurunan cepat.', 'Observasi di UGD; bila muncul gejala organ target → menjadi emergensi, rujuk segera.', 'Pastikan kepatuhan obat dan jadwalkan kontrol ulang dalam beberapa hari.'];
    } else if (tod.length) {
      c = 'yel'; v = 'Bukan krisis hipertensi'; pill = 'TD ' + td + ' · ADA GEJALA'; s = 'Angka TD di bawah batas krisis, tetapi gejala yang dicentang perlu dicari penyebab lainnya.';
      acts = ['Evaluasi penyebab lain sesuai gejala (misalnya SKA atau stroke).'];
    } else {
      c = 'teal'; v = 'Bukan krisis hipertensi'; pill = 'TD ' + td; s = sbp >= 140 || dbp >= 90 ? 'TD tinggi tanpa tanda bahaya.' : 'TD tidak dalam rentang hipertensi.';
      acts = sbp >= 140 || dbp >= 90 ? ['Lanjutkan tata laksana hipertensi rutin dan kontrol PTM.', 'Hitung risiko 10 tahun di menu Kalkulator JagaDetak.'] : ['Tidak ada tindakan khusus untuk tekanan darah.'];
    }
    h.push(hero(c, 'Krisis hipertensi', v, pill, s));
    if (tod.length) h.push(list('Tanda organ target yang dicentang', tod.map(esc)));
    h.push(list('Langkah yang disarankan', acts, true));
    if (link.length) h.push('<div class="btns">' + link.join('') + '</div>');
    h.push(tools('ht'));
    h.push('<p class="src">Batas krisis: sistolik ≥180 dan/atau diastolik ≥110 mmHg (ESC/ESH 2018, sama dengan kalkulator JagaDetak; pedoman AHA memakai &gt;180/120). Hipertensi berat pada kehamilan: ≥160/110 mmHg. Alat bantu, bukan pengganti penilaian dokter.</p>');
    sum.push('KRISIS HIPERTENSI – TD ' + td + ' – ' + v.toUpperCase());
    if (tod.length) sum.push('Organ target: ' + tod.join('; '));
    if (preg) sum.push('Hamil ≥20 minggu / nifas');
    state.sum.ht = sum;
    setHead('ht', c, v + ' · ' + td);
    out.innerHTML = h.join('');
  }

  /* ================= STROKE ================= */
  function fmtDur(ms) { var m = Math.floor(ms / 60000), hh = Math.floor(m / 60), mm = m % 60; return hh + ' jam ' + (mm < 10 ? '0' : '') + mm + ' menit'; }
  function stroke() {
    var f = $('#fStroke'), out = $('#rStroke'), h = [], sum = [];
    var bf = checks(f, 'bf'), tk = radio(f, 'tk'), gds = num(f, 'gds');
    $('#lkwRow').hidden = tk !== 'known';
    var d = f.elements.lkwDate.value, t = f.elements.lkwTime.value;
    var lkw = tk === 'known' && d && t ? new Date(d + 'T' + t) : null;
    var el = lkw ? Date.now() - lkw.getTime() : null;
    var hypo = gds != null && gds < 60;

    if (!bf.length && !hypo) {
      if (gds == null && !f.dataset.touched) { out.innerHTML = empty('Centang gejala <b>BE-FAST</b> yang muncul mendadak, isi <b>waktu terakhir normal</b>, dan <b>GDS</b>.'); setHead('stroke', null, ''); state.sum.stroke = []; return; }
      h.push(hero('teal', 'Curiga stroke · BE-FAST', 'BE-FAST negatif', gds != null ? 'GDS ' + gds + ' mg/dL' : '', 'Belum ada gejala BE-FAST yang dicentang.'));
      h.push(list('Perhatian', ['Stroke belum dapat disingkirkan bila ada nyeri kepala hebat mendadak, penurunan kesadaran, atau kejang.', 'Nilai ulang bila gejala berubah.']));
      sum.push('BE-FAST negatif' + (gds != null ? ', GDS ' + gds : ''));
      setHead('stroke', 'teal', 'BE-FAST negatif');
    } else {
      if (hypo) {
        h.push(hero('yel', 'Curiga stroke · cek gula darah', 'Hipoglikemia', 'GDS ' + gds + ' mg/dL', 'Hipoglikemia dapat menyerupai stroke.'));
        h.push(list('Lakukan dulu', ['Koreksi gula darah sesuai protokol UGD.', 'Nilai ulang BE-FAST setelah koreksi. Bila gejala menetap, tetap tangani sebagai curiga stroke.'], true));
      }
      if (bf.length) {
        var tv, tpill, tc = 'dark';
        if (tk === 'unknown') { tv = 'Waktu tidak diketahui'; tpill = 'RUJUK SEGERA'; }
        else if (!lkw) { tv = 'Isi waktu terakhir normal'; tpill = 'RUJUK SEGERA'; }
        else if (el < 0) { tv = 'Periksa jam'; tpill = 'WAKTU DI MASA DEPAN'; }
        else if (el <= 4.5 * 3600000) { tv = 'Dalam jendela trombolisis'; tpill = 'SISA ' + fmtDur(4.5 * 3600000 - el).toUpperCase(); }
        else if (el <= 24 * 3600000) { tv = 'Lewat jendela trombolisis'; tpill = 'RUJUK SEGERA'; tc = 'red'; }
        else { tv = 'Lebih dari 24 jam'; tpill = 'TETAP RUJUK'; tc = 'red'; }
        var sub = 'BE-FAST positif: ' + bf.join(', ') + '.' + (lkw && el >= 0 ? ' Sejak terakhir normal: <b class="clock" id="elapsed">' + fmtDur(el) + '</b>.' : '');
        h.push(hero(tc, 'Curiga stroke · rujuk segera', tv, tpill, sub));
        var tAct = tk === 'unknown' ? 'Waktu onset tidak diketahui: tetap rujuk segera; RS menentukan terapi dengan pencitraan.'
          : !lkw ? 'Tanyakan jam terakhir pasien terlihat normal kepada keluarga/saksi.'
            : el <= 4.5 * 3600000 ? '<b>Setiap menit berharga.</b> Hubungi RS rujukan yang punya CT scan dan layanan stroke sebelum berangkat, sampaikan jam terakhir normal.'
              : el <= 24 * 3600000 ? 'Sebagian pasien masih dapat menjalani trombektomi hingga 24 jam di RS dengan fasilitas; tetap rujuk segera.'
                : 'Rujuk ke RS untuk CT scan dan tata laksana stroke.';
        h.push(list('Langkah yang disarankan', [tAct,
          '<b>Jangan beri aspirin</b> atau antikoagulan sebelum CT scan (perdarahan belum dapat disingkirkan).',
          'Jangan turunkan TD secara agresif kecuali atas arahan RS rujukan.',
          'Jaga jalan napas; oksigen bila SpO₂ &lt;94%; puasakan sampai fungsi menelan dinilai.',
          gds == null ? 'Cek gula darah sewaktu bila belum.' : 'Cantumkan jam terakhir normal dan GDS di surat rujukan.'], true));
        sum.push('CURIGA STROKE – BE-FAST positif: ' + bf.join(', ') + ' → RUJUK SEGERA');
        sum.push(tk === 'unknown' ? 'Terakhir normal: tidak diketahui' : lkw ? 'Terakhir normal: ' + d.split('-').reverse().join('/') + ' ' + t + (el >= 0 ? ' (' + fmtDur(el) + ' lalu)' : '') : 'Terakhir normal: belum diisi');
        setHead('stroke', tc, 'Curiga stroke · ' + tv);
      } else {
        setHead('stroke', 'yel', 'Hipoglikemia · GDS ' + gds);
      }
      if (gds != null) sum.push('GDS ' + gds + ' mg/dL' + (hypo ? ' (hipoglikemia)' : ''));
    }
    h.push(tools('stroke'));
    h.push('<p class="src">Dasar: BE-FAST; jendela trombolisis intravena ≤4,5 jam dan trombektomi hingga 24 jam pada pasien terpilih (pedoman AHA/ASA 2019). Alat bantu, bukan pengganti penilaian dokter.</p>');
    state.sum.stroke = sum;
    out.innerHTML = h.join('');
  }

  /* ================= NEWS2 ================= */
  var NLOG = [];
  function band(v, rules) { for (var i = 0; i < rules.length; i++) if (v <= rules[i][0]) return rules[i][1]; return rules[rules.length - 1][1]; }
  function newsCalc(f) {
    var rr = num(f, 'rr'), sp = num(f, 'spo2'), sbp = num(f, 'sbp'), hr = num(f, 'hr'), tp = num(f, 'temp');
    var scale = radio(f, 'scale'), o2 = radio(f, 'o2') === '1', avpu = radio(f, 'avpu');
    if ([rr, sp, sbp, hr, tp].some(function (x) { return x == null; }) || !avpu) return null;
    var pts = {};
    pts.rr = band(rr, [[8, 3], [11, 1], [20, 0], [24, 2], [Infinity, 3]]);
    if (scale === '2') {
      if (sp <= 83) pts.sp = 3; else if (sp <= 85) pts.sp = 2; else if (sp <= 87) pts.sp = 1;
      else if (sp <= 92 || !o2) pts.sp = 0; else if (sp <= 94) pts.sp = 1; else if (sp <= 96) pts.sp = 2; else pts.sp = 3;
    } else pts.sp = band(sp, [[91, 3], [93, 2], [95, 1], [Infinity, 0]]);
    pts.o2 = o2 ? 2 : 0;
    pts.sbp = band(sbp, [[90, 3], [100, 2], [110, 1], [219, 0], [Infinity, 3]]);
    pts.hr = band(hr, [[40, 3], [50, 1], [90, 0], [110, 1], [130, 2], [Infinity, 3]]);
    pts.avpu = avpu === 'A' ? 0 : 3;
    pts.tp = band(tp, [[35.0, 3], [36.0, 1], [38.0, 0], [39.0, 1], [Infinity, 2]]);
    var total = 0, red3 = false;
    Object.keys(pts).forEach(function (k) { total += pts[k]; if (pts[k] === 3) red3 = true; });
    return { rr: rr, sp: sp, sbp: sbp, hr: hr, tp: tp, scale: scale, o2: o2, avpu: avpu, pts: pts, total: total, red3: red3 };
  }
  function newsLevel(n) {
    if (n.total >= 7) return { c: 'dark', v: 'Risiko tinggi', pill: 'GAWAT DARURAT', mon: 'Terus-menerus', act: ['Panggil dokter segera; tangani sebagai kegawatan (ABC, oksigen, akses intravena) sesuai protokol UGD.', 'Rujuk gawat darurat; hubungi RS rujukan dan sampaikan skor NEWS2.', 'Petugas mendampingi selama transfer; pantau tanda vital terus-menerus.'] };
    if (n.total >= 5) return { c: 'red', v: 'Risiko sedang', pill: 'RESPONS CEPAT', mon: 'Minimal tiap 1 jam', act: ['Dokter menilai pasien segera.', 'Percepat rujukan; sampaikan skor NEWS2 ke RS rujukan.', 'Skor ≥5 adalah ambang untuk memikirkan sepsis bila ada tanda infeksi.'] };
    if (n.red3) return { c: 'org', v: 'Sedang-rendah', pill: 'SATU PARAMETER BERNILAI 3', mon: 'Minimal tiap 1 jam', act: ['Satu tanda vital sangat abnormal walaupun skor total kecil: dokter menilai pasien segera.', 'Tentukan apakah perlu dipercepat rujukannya.'] };
    if (n.total >= 1) return { c: 'yel', v: 'Risiko rendah', pill: 'PANTAU', mon: 'Tiap 4–6 jam (di UGD: ulang lebih sering bila menunggu rujukan)', act: ['Lanjutkan pemantauan; perawat memutuskan perlu tidaknya lapor dokter.', 'Ukur ulang bila keluhan berubah.'] };
    return { c: 'grn', v: 'Risiko rendah', pill: 'SKOR 0', mon: 'Minimal tiap 12 jam', act: ['Pemantauan rutin.'] };
  }
  function hm(d) { var p = function (x) { return (x < 10 ? '0' : '') + x; }; return p(d.getHours()) + ':' + p(d.getMinutes()); }
  function news() {
    var f = $('#fNews'), out = $('#rNews'), h = [], sum = [];
    var n = newsCalc(f);
    if (!n) {
      h.push(empty('Isi <b>7 tanda vital</b>: napas, SpO₂, oksigen, TD sistolik, nadi, suhu, dan kesadaran.'));
      setHead('news', null, '');
    } else {
      var L = newsLevel(n), AV = { A: 'Sadar penuh', C: 'Bingung baru', V: 'Respons suara', P: 'Respons nyeri', U: 'Tidak respons' };
      h.push(hero(L.c, 'Pantau pasien · NEWS2', L.v, 'SKOR ' + n.total + ' · ' + L.pill, 'Pemantauan tanda vital: <b>' + L.mon + '</b>.'));
      var rows = [['Frekuensi napas', n.rr + 'x/mnt', n.pts.rr], ['SpO₂ (skala ' + n.scale + ')', n.sp + '%', n.pts.sp], ['Oksigen', n.o2 ? 'Ya' : 'Udara', n.pts.o2],
        ['TD sistolik', n.sbp + ' mmHg', n.pts.sbp], ['Nadi', n.hr + 'x/mnt', n.pts.hr], ['Kesadaran', AV[n.avpu], n.pts.avpu], ['Suhu', String(n.tp).replace('.', ',') + ' °C', n.pts.tp]];
      h.push('<div class="card"><h3>Rincian skor</h3><div class="nw">' + rows.map(function (r) { return '<span>' + r[0] + '</span><span class="vv">' + esc(r[1]) + '</span><span class="p pt' + r[2] + '">' + r[2] + '</span>'; }).join('') +
        '<span class="tot">Total</span><span class="tot"></span><span class="tot" style="text-align:center">' + n.total + '</span></div></div>');
      h.push(list('Langkah yang disarankan', L.act, true));
      h.push('<button type="button" class="btn pri" data-log="1">Catat pengukuran jam ' + hm(new Date()) + '</button>');
      sum.push('NEWS2 ' + n.total + ' – ' + L.v.toUpperCase() + ' (pemantauan: ' + L.mon + ')');
      sum.push('RR ' + n.rr + ', SpO2 ' + n.sp + '% (skala ' + n.scale + ')' + (n.o2 ? ' dengan O2' : ' udara') + ', TD ' + n.sbp + ', N ' + n.hr + ', S ' + n.tp + ', kesadaran ' + n.avpu);
      setHead('news', L.c, 'NEWS2 ' + n.total + ' · ' + L.v);
    }
    if (NLOG.length) {
      h.push('<div class="card"><h3>Catatan pengukuran</h3><div class="log">' + NLOG.map(function (x, i) {
        var prev = NLOG[i - 1], d = prev ? x.total - prev.total : null;
        var dl = d == null ? '' : d > 0 ? '<span class="dl up">▲ naik ' + d + '</span>' : d < 0 ? '<span class="dl dn">▼ turun ' + (-d) + '</span>' : '<span class="dl">= tetap</span>';
        return '<div><b>' + x.time + '</b><span>Skor ' + x.total + ' · ' + esc(x.v) + '</span>' + dl + '</div>';
      }).join('') + '</div>' + (NLOG.length > 1 && NLOG[NLOG.length - 1].total > NLOG[NLOG.length - 2].total ? '<p class="danger" style="margin:10px 0 0">Skor naik dibanding pengukuran sebelumnya: kondisi memburuk, laporkan ke dokter.</p>' : '') + '</div>');
      sum.push('Riwayat: ' + NLOG.map(function (x) { return x.time + ' skor ' + x.total; }).join(' → '));
    }
    if (n || NLOG.length) {
      h.push(tools('news'));
      h.push('<p class="src">Dasar: National Early Warning Score 2 (Royal College of Physicians, 2017). Tidak untuk ibu hamil dan usia &lt;16 tahun. Ambang tindakan disesuaikan untuk Puskesmas. Alat bantu, bukan pengganti penilaian dokter.</p>');
    }
    state.sum.news = sum;
    out.innerHTML = h.join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-log]'); if (!b) return;
    var n = newsCalc($('#fNews')); if (!n) return;
    NLOG.push({ time: hm(new Date()), total: n.total, v: newsLevel(n).v });
    news(); toast('Pengukuran dicatat');
  });

  /* ================= MEOWS ================= */
  var MLOG = [];
  function zone(v, rules) { for (var i = 0; i < rules.length; i++) if (v < rules[i][0]) return rules[i][1]; return rules[rules.length - 1][1]; }
  function meowsCalc(f) {
    var sbp = num(f, 'sbp'), dbp = num(f, 'dbp'), hr = num(f, 'hr'), rr = num(f, 'rr'), sp = num(f, 'spo2'), tp = num(f, 'temp'), av = radio(f, 'avpu');
    if ([sbp, dbp, hr, rr, sp, tp].some(function (x) { return x == null; }) || !av) return null;
    // g = hijau, y = kuning, r = merah (batas MEOWS, CEMACH / Singh dkk. 2012)
    var z = {
      tp: tp < 35 ? 'r' : tp <= 36 ? 'y' : tp <= 38 ? 'g' : 'r',
      sbp: sbp < 90 ? 'r' : sbp <= 100 ? 'y' : sbp < 150 ? 'g' : sbp <= 160 ? 'y' : 'r',
      dbp: dbp < 90 ? 'g' : dbp <= 100 ? 'y' : 'r',
      hr: hr < 40 ? 'r' : hr <= 50 ? 'y' : hr <= 100 ? 'g' : hr <= 120 ? 'y' : 'r',
      rr: rr < 10 ? 'r' : rr <= 20 ? 'g' : rr <= 30 ? 'y' : 'r',
      sp: sp < 95 ? 'r' : 'g',
      av: av === 'A' ? 'g' : av === 'V' ? 'y' : 'r'
    };
    var y = 0, r = 0;
    Object.keys(z).forEach(function (k) { if (z[k] === 'y') y++; if (z[k] === 'r') r++; });
    return { sbp: sbp, dbp: dbp, hr: hr, rr: rr, sp: sp, tp: tp, av: av, z: z, y: y, r: r };
  }
  function meowsLevel(m) {
    if (m.r >= 2 || m.y > 2) return { c: 'dark', v: 'Risiko tinggi', pill: 'GAWAT DARURAT MATERNAL', act: ['Panggil dokter segera; tangani sebagai kegawatan maternal sesuai protokol PONED/UGD.', 'Rujuk segera ke RS PONEK; hubungi RS sebelum berangkat.', 'Pantau tanda vital terus-menerus; bidan/dokter mendampingi transfer.'] };
    if (m.r === 1 || m.y >= 2) return { c: 'red', v: 'Risiko sedang', pill: 'PEMICU TERLAMPAUI', act: ['Dokter menilai pasien segera (satu merah atau dua kuning = pemicu MEOWS).', 'Cari penyebab: preeklampsia, perdarahan, infeksi/sepsis, emboli.', 'Pertimbangkan rujukan ke RS PONEK; pantau minimal tiap 30 menit.'] };
    if (m.y === 1) return { c: 'yel', v: 'Risiko rendah', pill: 'SATU KUNING', act: ['Ukur ulang lebih sering (misalnya tiap 1 jam) dan laporkan ke bidan/dokter jaga.', 'Bila bertambah satu kuning lagi atau muncul merah → dokter menilai segera.'] };
    return { c: 'grn', v: 'Semua hijau', pill: 'DALAM BATAS NORMAL', act: ['Pemantauan rutin sesuai asuhan kehamilan/nifas.'] };
  }
  function meows() {
    var f = $('#fMeows'), out = $('#rMeows'), h = [], sum = [];
    var st = radio(f, 'st'), kej = f.elements.kejang.checked, perd = f.elements.perdarahan.checked;
    var m = meowsCalc(f);
    var ZN = { g: ['zg', 'Hijau'], y: ['zy', 'Kuning'], r: ['zr', 'Merah'] };
    if (kej || perd) {
      var why = [kej ? 'kejang' : null, perd ? 'perdarahan banyak' : null].filter(Boolean).join(' dan ');
      h.push(hero('dark', 'Ibu ' + st + ' · tanda bahaya', 'Rujuk segera', 'GAWAT DARURAT MATERNAL', 'Ada ' + esc(why) + '. Jangan menunggu skor MEOWS.'));
      h.push(list('Langkah yang disarankan', [
        kej ? 'Amankan jalan napas, cegah cedera, posisi miring kiri; tatalaksana eklampsia sesuai protokol PONED.' : null,
        perd ? 'Pasang akses intravena (2 jalur bila bisa), resusitasi cairan, tatalaksana perdarahan sesuai protokol PONED.' : null,
        'Hubungi RS PONEK dan rujuk segera; bidan/dokter mendampingi transfer.'].filter(Boolean), true));
      sum.push('MEOWS – IBU ' + st.toUpperCase() + ' – ' + why.toUpperCase() + ' → RUJUK SEGERA');
      setHead('meows', 'dark', 'Rujuk segera · ' + why);
    }
    if (!m && !(kej || perd)) {
      h.push(empty('Isi <b>tanda vital</b>: TD sistolik &amp; diastolik, nadi, napas, SpO₂, suhu, dan kesadaran.'));
      setHead('meows', null, '');
    } else if (m) {
      var L = meowsLevel(m);
      if (!(kej || perd)) {
        h.push(hero(L.c, 'Ibu ' + st + ' · MEOWS', L.v, L.pill, m.r + ' merah · ' + m.y + ' kuning.'));
        setHead('meows', L.c, 'MEOWS · ' + L.v + ' (' + m.r + ' merah, ' + m.y + ' kuning)');
      }
      var AV = { A: 'Sadar penuh', V: 'Respons suara', P: 'Respons nyeri', U: 'Tidak respons' };
      var rows = [['TD sistolik', m.sbp + ' mmHg', m.z.sbp], ['TD diastolik', m.dbp + ' mmHg', m.z.dbp], ['Nadi', m.hr + 'x/mnt', m.z.hr], ['Frekuensi napas', m.rr + 'x/mnt', m.z.rr],
        ['SpO₂', m.sp + '%', m.z.sp], ['Suhu', String(m.tp).replace('.', ',') + ' °C', m.z.tp], ['Kesadaran', AV[m.av], m.z.av]];
      h.push('<div class="card"><h3>Warna tiap parameter</h3><div class="mw">' + rows.map(function (r) { return '<span>' + r[0] + '</span><span class="vv">' + esc(r[1]) + '</span><span class="zc ' + ZN[r[2]][0] + '">' + ZN[r[2]][1] + '</span>'; }).join('') + '</div></div>');
      if (!(kej || perd)) h.push(list('Langkah yang disarankan', L.act, true));
      if (st === 'hamil' && (m.sbp >= 160 || m.dbp >= 110)) h.push('<div class="danger">TD ≥160/110 mmHg pada kehamilan: curiga <b>preeklampsia berat</b>. <button type="button" class="btn" data-go="ht" style="margin-top:8px;width:100%">Buka alat Krisis hipertensi</button></div>');
      else if (m.sbp >= 140 || m.dbp >= 90) h.push('<div class="warn">TD ≥140/90 mmHg: periksa proteinuria dan gejala pemberat preeklampsia (nyeri kepala, pandangan kabur, nyeri ulu hati).</div>');
      h.push('<button type="button" class="btn pri" data-mlog="1">Catat pengukuran jam ' + hm(new Date()) + '</button>');
      sum.push((sum.length ? '' : 'MEOWS – IBU ' + st.toUpperCase() + ' – ' + L.v.toUpperCase() + ' – ') + m.r + ' merah, ' + m.y + ' kuning');
      sum.push('TD ' + m.sbp + '/' + m.dbp + ', N ' + m.hr + ', RR ' + m.rr + ', SpO2 ' + m.sp + '%, S ' + m.tp + ', kesadaran ' + m.av);
    }
    if (MLOG.length) {
      h.push('<div class="card"><h3>Catatan pengukuran</h3><div class="log">' + MLOG.map(function (x, i) {
        var p = MLOG[i - 1], w = function (o) { return o.r * 2 + o.y; };
        var dl = !p ? '' : w(x) > w(p) ? '<span class="dl up">▲ memburuk</span>' : w(x) < w(p) ? '<span class="dl dn">▼ membaik</span>' : '<span class="dl">= tetap</span>';
        return '<div><b>' + x.time + '</b><span>' + x.r + ' merah · ' + x.y + ' kuning</span>' + dl + '</div>';
      }).join('') + '</div></div>');
      sum.push('Riwayat: ' + MLOG.map(function (x) { return x.time + ' ' + x.r + 'M/' + x.y + 'K'; }).join(' → '));
    }
    if (m || kej || perd || MLOG.length) {
      h.push(tools('meows'));
      h.push('<p class="src">Dasar: Modified Early Obstetric Warning Score (rekomendasi CEMACH 2003–2005; Singh S dkk., Anaesthesia 2012). Pemicu: satu merah atau dua kuning. Alat bantu, bukan pengganti penilaian dokter/bidan.</p>');
    }
    state.sum.meows = sum;
    out.innerHTML = h.join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mlog]'); if (!b) return;
    var m = meowsCalc($('#fMeows')); if (!m) return;
    MLOG.push({ time: hm(new Date()), r: m.r, y: m.y });
    meows(); toast('Pengukuran dicatat');
  });

  /* ================= PEWS (Brighton) ================= */
  // Nilai normal APLS: [nadi min, nadi max, napas min, napas max]
  var PNORM = [{ n: 'Bayi <1 th', v: [110, 160, 30, 40] }, { n: '1–2 th', v: [100, 150, 25, 35] }, { n: '2–5 th', v: [95, 140, 25, 30] }, { n: '5–12 th', v: [80, 120, 20, 25] }, { n: 'Remaja 12–<16 th', v: [60, 90, 14, 18] }];
  var PLOG = [];
  function pewsCalc(f) {
    var ag = radio(f, 'ag'), beh = radio(f, 'beh'), cv = radio(f, 'cv'), eff = radio(f, 'eff'), ox = radio(f, 'ox');
    var hr = num(f, 'hr'), rr = num(f, 'rr'), neb = f.elements.neb.checked;
    if (ag == null || beh == null || cv == null || eff == null || hr == null || rr == null) return null;
    var N = PNORM[ag].v;
    var hrPts = hr < N[0] ? 3 : hr >= N[1] + 30 ? 3 : hr >= N[1] + 20 ? 2 : 0;
    var rrPts = rr <= N[2] - 5 ? 3 : rr >= N[3] + 20 ? 2 : rr >= N[3] + 10 ? 1 : 0;
    var B = Number(beh), C = Math.max(Number(cv), hrPts), R = Math.max(rrPts, Number(eff), Number(ox));
    var total = B + C + R + (neb ? 2 : 0);
    return { ag: ag, N: N, hr: hr, rr: rr, beh: B, cvSel: Number(cv), hrPts: hrPts, rrPts: rrPts, effSel: Number(eff), oxSel: Number(ox), neb: neb, B: B, C: C, R: R, total: total, any3: B === 3 || C === 3 || R === 3 };
  }
  function pewsLevel(p) {
    if (p.total >= 5) return { c: 'dark', v: 'Risiko tinggi', pill: 'GAWAT DARURAT ANAK', mon: 'Terus-menerus', act: ['Panggil dokter segera; tangani sebagai kegawatan anak (ABC, oksigen, akses vaskular) sesuai protokol UGD.', 'Rujuk gawat darurat ke RS dengan layanan anak; hubungi RS dan sampaikan skor PEWS.', 'Petugas mendampingi selama transfer.'] };
    if (p.total >= 4) return { c: 'red', v: 'Risiko sedang', pill: 'DOKTER SEGERA', mon: 'Minimal tiap 30 menit', act: ['Dokter menilai pasien segera.', 'Cari penyebab: syok (DBD, dehidrasi), gagal napas (pneumonia, asma), sepsis.', 'Pertimbangkan rujukan; jangan menunggu skor naik lagi.'] };
    if (p.total >= 3 || p.any3) return { c: 'org', v: p.any3 && p.total < 3 ? 'Satu komponen bernilai 3' : 'Perlu perhatian', pill: 'LAPOR DOKTER', mon: 'Minimal tiap 1 jam', act: ['Laporkan ke dokter jaga.', 'Ukur ulang tiap jam; bila skor naik → dokter menilai segera.'] };
    return { c: p.total === 0 ? 'grn' : 'yel', v: 'Risiko rendah', pill: 'PANTAU', mon: 'Sesuai rutin (ulang bila kondisi berubah)', act: ['Lanjutkan pemantauan dan tata laksana sesuai penyakit dasar.'] };
  }
  function pews() {
    var f = $('#fPews'), out = $('#rPews'), h = [], sum = [];
    var ag = radio(f, 'ag');
    $('#pewsNorm').innerHTML = ag == null ? 'Pilih usia untuk melihat nadi dan napas normal.' : 'Normal (APLS) untuk ' + PNORM[ag].n + ': nadi <b>' + PNORM[ag].v[0] + '–' + PNORM[ag].v[1] + '</b>x/menit, napas <b>' + PNORM[ag].v[2] + '–' + PNORM[ag].v[3] + '</b>x/menit.';
    var tb = checks(f, 'tb'), p = pewsCalc(f);
    if (tb.length) {
      h.push(hero('dark', 'Anak · tanda bahaya umum', 'Rujuk segera', 'GAWAT DARURAT ANAK', 'Ada ' + esc(tb.join(', ')) + '. Jangan menunggu skor PEWS.'));
      h.push(list('Langkah yang disarankan', [tb.indexOf('kejang') >= 0 ? 'Amankan jalan napas, posisi miring, tatalaksana kejang sesuai protokol.' : null, 'Cek gula darah; beri oksigen bila sesak atau SpO₂ rendah.', 'Tatalaksana pra-rujukan sesuai MTBS/protokol UGD; hubungi RS rujukan dan rujuk segera.'].filter(Boolean), true));
      sum.push('ANAK – TANDA BAHAYA UMUM: ' + tb.join(', ').toUpperCase() + ' → RUJUK SEGERA');
      setHead('pews', 'dark', 'Rujuk segera · tanda bahaya umum');
    }
    if (!p && !tb.length) {
      h.push(empty('Pilih <b>usia</b>, lalu isi <b>perilaku</b>, <b>kardiovaskular</b> (warna/CRT, nadi), dan <b>pernapasan</b> (napas, usaha napas).'));
      setHead('pews', null, '');
    } else if (p) {
      var L = pewsLevel(p);
      if (!tb.length) {
        h.push(hero(L.c, 'Anak · PEWS', L.v, 'SKOR ' + p.total + ' · ' + L.pill, 'Pemantauan: <b>' + L.mon + '</b>.'));
        setHead('pews', L.c, 'PEWS ' + p.total + ' · ' + L.v);
      }
      var why = function (parts) { return parts.filter(Boolean).join('; ') || 'normal'; };
      var cvWhy = why([p.cvSel ? 'warna/CRT ' + p.cvSel : null, p.hrPts ? 'nadi ' + p.hr + (p.hr < p.N[0] ? ' (bradikardia)' : ' (+' + (p.hr - p.N[1]) + ' di atas normal)') + ' = ' + p.hrPts : null]);
      var rWhy = why([p.rrPts ? 'napas ' + p.rr + ' = ' + p.rrPts : null, p.effSel ? 'usaha napas ' + p.effSel : null, p.oxSel ? 'oksigen ' + p.oxSel : null]);
      h.push('<div class="card"><h3>Rincian skor</h3><div class="nw">' +
        '<span>Perilaku</span><span class="vv"></span><span class="p pt' + p.B + '">' + p.B + '</span>' +
        '<span>Kardiovaskular</span><span class="vv">' + esc(cvWhy) + '</span><span class="p pt' + p.C + '">' + p.C + '</span>' +
        '<span>Pernapasan</span><span class="vv">' + esc(rWhy) + '</span><span class="p pt' + p.R + '">' + p.R + '</span>' +
        (p.neb ? '<span>Nebulisasi tiap 15 menit</span><span class="vv"></span><span class="p pt2">+2</span>' : '') +
        '<span class="tot">Total</span><span class="tot"></span><span class="tot" style="text-align:center">' + p.total + '</span></div>' +
        '<p class="src" style="margin-top:8px">Nilai tiap komponen = nilai tertinggi dari unsur di dalamnya.</p></div>');
      if (!tb.length) h.push(list('Langkah yang disarankan', L.act, true));
      h.push('<button type="button" class="btn pri" data-plog="1">Catat pengukuran jam ' + hm(new Date()) + '</button>');
      sum.push('PEWS ' + p.total + ' – ' + L.v.toUpperCase() + ' (' + PNORM[p.ag].n + ')');
      sum.push('Perilaku ' + p.B + ', KV ' + p.C + ' (N ' + p.hr + '), Napas ' + p.R + ' (RR ' + p.rr + ')' + (p.neb ? ', nebulisasi +2' : ''));
    }
    if (PLOG.length) {
      h.push('<div class="card"><h3>Catatan pengukuran</h3><div class="log">' + PLOG.map(function (x, i) {
        var pr = PLOG[i - 1], d = pr ? x.total - pr.total : null;
        var dl = d == null ? '' : d > 0 ? '<span class="dl up">▲ naik ' + d + '</span>' : d < 0 ? '<span class="dl dn">▼ turun ' + (-d) + '</span>' : '<span class="dl">= tetap</span>';
        return '<div><b>' + x.time + '</b><span>Skor ' + x.total + '</span>' + dl + '</div>';
      }).join('') + '</div></div>');
      sum.push('Riwayat: ' + PLOG.map(function (x) { return x.time + ' skor ' + x.total; }).join(' → '));
    }
    if (p || tb.length || PLOG.length) {
      h.push(tools('pews'));
      h.push('<p class="src">Dasar: Brighton Paediatric Early Warning Score (Monaghan A, Paediatr Nurs 2005); nilai normal nadi dan napas per usia dari APLS. Ambang tindakan disesuaikan untuk Puskesmas. Tanda bahaya umum mengikuti MTBS. Alat bantu, bukan pengganti penilaian dokter.</p>');
    }
    state.sum.pews = sum;
    out.innerHTML = h.join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-plog]'); if (!b) return;
    var p = pewsCalc($('#fPews')); if (!p) return;
    PLOG.push({ time: hm(new Date()), total: p.total });
    pews(); toast('Pengukuran dicatat');
  });

  state.sum = {};
  var RUN = { dada: dada, ht: ht, stroke: stroke, news: news, meows: meows, pews: pews };
  var FORM = { dada: '#fDada', ht: '#fHt', stroke: '#fStroke', news: '#fNews', meows: '#fMeows', pews: '#fPews' };
  var RES = { dada: '#rDada', ht: '#rHt', stroke: '#rStroke', news: '#rNews', meows: '#rMeows', pews: '#rPews' };

  Object.keys(FORM).forEach(function (k) {
    var f = $(FORM[k]);
    f.addEventListener('input', function () { f.dataset.touched = 1; RUN[k](); });
    f.addEventListener('change', function () { f.dataset.touched = 1; RUN[k](); });
    f.addEventListener('submit', function (e) { e.preventDefault(); });
  });

  function tab(k) {
    state.tab = k;
    $$('.tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === k); });
    $$('[data-pane]').forEach(function (p) { p.hidden = p.dataset.pane !== k; });
    mbar();
  }
  function mbar() {
    var hd = state.head[state.tab], b = $('#mbar');
    if (!hd || !hd.c || !/^#\/?gawat-darurat/.test(location.hash)) { b.hidden = true; return; }
    b.hidden = false; b.style.background = COL[hd.c].bg; b.style.color = COL[hd.c].fg;
    $('#mbarTxt').textContent = hd.t;
  }
  function toast(t) { var x = $('#gdToast'); if (!x) { x = document.createElement('div'); x.id = 'gdToast'; x.className = 'toast'; x.setAttribute('role', 'status'); x.hidden = true; document.body.appendChild(x); } x.textContent = t; x.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { x.hidden = true; }, 2200); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) tab(b.dataset.tab);
    if (b.dataset.go) { tab(b.dataset.go); window.scrollTo({ top: $('.tabs').offsetTop - 70, behavior: 'smooth' }); }
    if (b.dataset.reset) { if (b.dataset.reset === 'news') NLOG.length = 0; if (b.dataset.reset === 'meows') MLOG.length = 0; if (b.dataset.reset === 'pews') PLOG.length = 0; var f = $(FORM[b.dataset.reset]); f.reset(); delete f.dataset.touched; RUN[b.dataset.reset](); }
    if (b.dataset.ex) example(b.dataset.ex);
    if (b.dataset.copy) {
      var lines = ['[JagaDetak · Gawat Darurat · ' + new Date().toLocaleString('id-ID') + ']'].concat(state.sum[b.dataset.copy] || []);
      var txt = lines.join('\n');
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast('Ringkasan disalin – tempel ke rekam medis'); }, function () { window.prompt('Salin teks berikut:', txt); });
    }
    if (b.dataset.gdprint) { try { window.print(); } catch (err) { toast('Cetak tidak tersedia di tampilan ini'); } }
    if (b.id === 'mbarGo') { var r = $(RES[state.tab]); window.scrollTo({ top: r.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); }
  });

  function setR(f, n, v) { var x = f.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (x) x.checked = true; }
  function setC(f, n, vals) { $$('input[name="' + n + '"]', f).forEach(function (x) { x.checked = vals.indexOf(x.value) >= 0; }); }
  function example(k) {
    var f = $(FORM[k]); f.reset(); f.dataset.touched = 1;
    if (k === 'dada') { setR(f, 'h', '2'); setR(f, 'e', '1'); f.elements.age.value = 58; setC(f, 'rf', ['ht', 'dm', 'smk']); setR(f, 't', 'na'); }
    if (k === 'ht') { f.elements.sbp.value = 210; f.elements.dbp.value = 125; setC(f, 'tod', ['Sesak / edema paru']); }
    if (k === 'stroke') {
      setC(f, 'bf', ['F', 'A', 'S']); setR(f, 'tk', 'known');
      var t0 = new Date(Date.now() - 80 * 60000), p = function (n) { return (n < 10 ? '0' : '') + n; };
      f.elements.lkwDate.value = t0.getFullYear() + '-' + p(t0.getMonth() + 1) + '-' + p(t0.getDate());
      f.elements.lkwTime.value = p(t0.getHours()) + ':' + p(t0.getMinutes());
      f.elements.gds.value = 145;
    }
    if (k === 'news') {
      if (!NLOG.length) { var t1 = new Date(Date.now() - 30 * 60000); NLOG.push({ time: hm(t1), total: 4, v: 'Risiko rendah' }); }
      f.elements.rr.value = 22; f.elements.spo2.value = 94; setR(f, 'scale', '1'); setR(f, 'o2', '0');
      f.elements.sbp.value = 102; f.elements.hr.value = 105; f.elements.temp.value = 38.6; setR(f, 'avpu', 'A');
    }
    if (k === 'meows') {
      if (!MLOG.length) MLOG.push({ time: hm(new Date(Date.now() - 30 * 60000)), r: 0, y: 1 });
      setR(f, 'st', 'hamil'); f.elements.sbp.value = 155; f.elements.dbp.value = 98; f.elements.hr.value = 96;
      f.elements.rr.value = 20; f.elements.spo2.value = 97; f.elements.temp.value = 36.8; setR(f, 'avpu', 'A');
    }
    if (k === 'pews') {
      if (!PLOG.length) PLOG.push({ time: hm(new Date(Date.now() - 30 * 60000)), total: 2 });
      setR(f, 'ag', '2'); setR(f, 'beh', '2'); setR(f, 'cv', '1'); f.elements.hr.value = 155;
      f.elements.rr.value = 44; setR(f, 'eff', '1'); setR(f, 'ox', '0');
    }
    RUN[k]();
    toast('Contoh kasus diisi');
  }

  // Jam stroke berjalan
  setInterval(function () { if (state.tab === 'stroke' && $('#elapsed')) stroke(); }, 30000);

  dada(); ht(); stroke(); news(); meows(); pews();
  window.addEventListener('hashchange', mbar);
  var C = window.JD_CONFIG || {};
  if (C.kontakRujukan) $('#gdKontak').textContent = C.kontakRujukan;
})();
