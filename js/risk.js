/* =====================================================================
   JagaDetak – mesin perhitungan risiko kardiovaskular
   ---------------------------------------------------------------------
   1. WHO CVD Risk 2019 (Kaptoge dkk., Lancet Glob Health 2019;7:e1332)
      - Model laboratorium & non-laboratorium
      - Rekalibrasi regional: Asia Tenggara (GBD region 14), tahun 2017
      - Koefisien & parameter rekalibrasi dari program resmi penulis
        (Stata "whocvdrisk", S Kaptoge & L Pennells, Univ. Cambridge)
   2. Skor Kardiovaskular Jakarta (Kusmana D. Med J Indones 2002;11:230-41,
      Tabel 5)
   ===================================================================== */
(function (global) {
  'use strict';

  // ---- Koefisien model turunan (derivation) ----------------------------
  var LAB = {
    chd: {
      male:   { age: 0.0719227, x: 0.2284944, sbp: 0.0132183, dm: 0.6410114, smk: 0.5638109, xAge: -0.0045806, sbpAge: -0.0001576, dmAge: -0.0124966, smkAge: -0.0182545, s0: 0.9540108 },
      female: { age: 0.1020713, x: 0.2050377, sbp: 0.015823,  dm: 1.070358,  smk: 1.053223,  xAge: -0.0051932, sbpAge: -0.0001378, dmAge: -0.0234174, smkAge: -0.0332666, s0: 0.9894159 }
    },
    stroke: {
      male:   { age: 0.0986578, x: 0.029526,  sbp: 0.0222629, dm: 0.6268712, smk: 0.4981217, xAge: 0.00142,    sbpAge: -0.0004147, dmAge: -0.026302,  smkAge: -0.0150561, s0: 0.9849257 },
      female: { age: 0.1056632, x: 0.0257782, sbp: 0.0206278, dm: 0.8581998, smk: 0.7443627, xAge: -0.0021387, sbpAge: -0.0004897, dmAge: -0.0209826, smkAge: -0.0200822, s0: 0.9890569 }
    }
  };
  var NONLAB = {
    chd: {
      male:   { age: 0.073593,  x: 0.0337219, sbp: 0.0133937, dm: 0, smk: 0.5954767, xAge: -0.0010432, sbpAge: -0.0001837, dmAge: 0, smkAge: -0.0200831, s0: 0.9544258 },
      female: { age: 0.1049418, x: 0.0257616, sbp: 0.016726,  dm: 0, smk: 1.093132,  xAge: -0.0006537, sbpAge: -0.0001966, dmAge: 0, smkAge: -0.0343739, s0: 0.9887124 }
    },
    stroke: {
      male:   { age: 0.097674,  x: 0.0159518, sbp: 0.0227294, dm: 0, smk: 0.4999862, xAge: -0.0003516, sbpAge: -0.0004374, dmAge: 0, smkAge: -0.0153895, s0: 0.984826 },
      female: { age: 0.1046105, x: 0.0036406, sbp: 0.0216741, dm: 0, smk: 0.7399405, xAge: -0.0000129, sbpAge: -0.0005311, dmAge: 0, smkAge: -0.0203997, s0: 0.9885706 }
    }
  };

  // ---- Rekalibrasi Asia Tenggara (GBD region 14), 2017 -------------------
  // p_kal = 1 - exp(-exp(cons + slope * log(-log(1 - p))))
  var CAL_SEA = {
    lab: {
      chd:    { male: [-0.16431674361228943, 1.0927622318267822], female: [-0.4449160099029541, 0.7844971418380737] },
      stroke: { male: [-0.614514946937561, 0.6656575798988342], female: [-0.8022507429122925, 0.5955005288124084] }
    },
    nonlab: {
      chd:    { male: [-0.15273956954479218, 1.1616342067718506], female: [-0.4058023989200592, 0.8146789073944092] },
      stroke: { male: [-0.651292622089386, 0.6442348957061768], female: [-0.714890718460083, 0.6094348430633545] }
    }
  };

  function endpoint(b, ageC, sbpC, xC, smk, dm) {
    var lp = b.age * ageC + b.x * xC + b.sbp * sbpC + b.dm * dm + b.smk * smk +
             b.xAge * ageC * xC + b.sbpAge * ageC * sbpC + b.dmAge * ageC * dm + b.smkAge * ageC * smk;
    return 1 - Math.pow(b.s0, Math.exp(lp));
  }
  function recal(p, c) {
    return 1 - Math.exp(-Math.exp(c[0] + c[1] * Math.log(-Math.log(1 - p))));
  }

  /**
   * Risiko CVD 10 tahun WHO 2019 (Asia Tenggara).
   * @param {object} o {sex:'male'|'female', age, sbp, smoker:bool, diabetes:bool,
   *                    cholMmol (lab) | bmi (non-lab)}
   * @param {'lab'|'nonlab'} model
   * @returns {number} proporsi 0–1
   */
  function whoRisk(o, model) {
    var coef = model === 'lab' ? LAB : NONLAB;
    var cal = CAL_SEA[model];
    var ageC = o.age - 60, sbpC = o.sbp - 120;
    var xC = model === 'lab' ? o.cholMmol - 6 : o.bmi - 25;
    var smk = o.smoker ? 1 : 0, dm = (model === 'lab' && o.diabetes) ? 1 : 0;
    var pc = recal(endpoint(coef.chd[o.sex], ageC, sbpC, xC, smk, dm), cal.chd[o.sex]);
    var ps = recal(endpoint(coef.stroke[o.sex], ageC, sbpC, xC, smk, dm), cal.stroke[o.sex]);
    return 1 - (1 - pc) * (1 - ps);
  }

  // ---- Kategori WHO -------------------------------------------------------
  var WHO_CATS = [
    { id: 0, label: '<5%',     name: 'Rendah',        bg: '#2E7D32', fg: '#ffffff' },
    { id: 1, label: '5–<10%',  name: 'Sedang',        bg: '#F2D24B', fg: '#13201E' },
    { id: 2, label: '10–<20%', name: 'Tinggi',        bg: '#F08A24', fg: '#13201E' },
    { id: 3, label: '20–<30%', name: 'Sangat tinggi', bg: '#B4232C', fg: '#ffffff' },
    { id: 4, label: '≥30%',    name: 'Paling tinggi', bg: '#6B0F14', fg: '#ffffff' }
  ];
  function whoCategory(p) {
    var pct = p * 100;
    if (pct < 5) return WHO_CATS[0];
    if (pct < 10) return WHO_CATS[1];
    if (pct < 20) return WHO_CATS[2];
    if (pct < 30) return WHO_CATS[3];
    return WHO_CATS[4];
  }

  // ---- Klasifikasi tekanan darah (dipakai Skor Jakarta & tampilan) ---------
  // Normal <130/<85; Normal tinggi 130–139/85–89; Derajat 1 140–159/90–99;
  // Derajat 2 160–179/100–109; Derajat 3 ≥180/≥110. Ambil yang lebih tinggi.
  function bpGrade(sbp, dbp) {
    function g(v, cut) { for (var i = cut.length - 1; i >= 0; i--) if (v >= cut[i]) return i + 1; return 0; }
    var s = g(sbp, [130, 140, 160, 180]);
    var d = (dbp == null || isNaN(dbp)) ? 0 : g(dbp, [85, 90, 100, 110]);
    return Math.max(s, d);
  }
  var BP_NAMES = ['Normal', 'Normal tinggi', 'Hipertensi derajat 1', 'Hipertensi derajat 2', 'Hipertensi derajat 3'];

  // ---- Skor Kardiovaskular Jakarta (Kusmana 2002, Tabel 5) -----------------
  function jakartaScore(o) {
    var pts = {};
    pts.sex = o.sex === 'male' ? 1 : 0;
    var a = o.age;
    pts.age = a < 35 ? -4 : a < 40 ? -3 : a < 45 ? -2 : a < 50 ? 0 : a < 55 ? 1 : a < 60 ? 2 : 3;
    pts.bp = bpGrade(o.sbp, o.dbp);                       // 0–4
    pts.bmi = o.bmi < 26 ? 0 : o.bmi < 30 ? 1 : 2;
    pts.smoke = o.smokeStatus === 'current' ? 4 : o.smokeStatus === 'ex' ? 3 : 0;
    pts.dm = o.diabetes ? 2 : 0;
    pts.act = { none: 2, low: 1, medium: 0, high: -3 }[o.activity];
    var total = pts.sex + pts.age + pts.bp + pts.bmi + pts.smoke + pts.dm + pts.act;
    var cat = total <= 1 ? { id: 0, name: 'Rendah', note: '<10%' }
            : total <= 4 ? { id: 1, name: 'Sedang', note: '10–20%' }
            : { id: 2, name: 'Tinggi', note: '>20%' };
    return { total: total, points: pts, cat: cat,
             outOfRange: a < 25 || a > 64 || o.bmi > 35.58 };
  }

  global.JDRisk = {
    whoRisk: whoRisk, whoCategory: whoCategory, WHO_CATS: WHO_CATS,
    bpGrade: bpGrade, BP_NAMES: BP_NAMES, jakartaScore: jakartaScore,
    mgdlToMmol: function (mg) { return mg / 38.67; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
