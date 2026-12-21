/* =====================================================================
   JagaDetak – penerima rekap Google Sheet (Google Apps Script)
   Cara pasang: lihat Panduan Pemasangan, Langkah 3.
   ===================================================================== */

// 1) GANTI kode akses ini dengan kode rahasia Anda sendiri (minimal 8 karakter).
//    Kode yang sama diisi petugas di menu Pengaturan JagaDetak.
var KODE_AKSES = 'GANTI-KODE-INI';

// 2) Nama lembar (tab) tempat data disimpan.
var NAMA_LEMBAR = 'Rekap';

var KOLOM = [
  'Waktu kirim', 'Petugas', 'Nama', 'Tanggal lahir', 'Usia',
  'Jenis kelamin', 'Merokok', 'Diabetes', 'Riwayat PJK/stroke', 'TD sistolik', 'TD diastolik',
  'BB (kg)', 'TB (cm)', 'IMT', 'Aktivitas fisik', 'Kolesterol total (mg/dL)', 'Tgl kolesterol',
  'Model utama', 'Risiko 10 th (%)', 'Kategori WHO', 'WHO lab (%)', 'WHO tanpa lab (%)',
  'Skor Jakarta', 'Kategori Jakarta', 'Kategori sebelumnya', 'Bulan sebelumnya',
  'Pertimbangan klinis', 'Persetujuan pasien', 'Versi aplikasi'
];
var KUNCI = [
  null, 'petugas', 'nama', 'tanggal_lahir', 'usia',
  'jenis_kelamin', 'merokok', 'diabetes', 'riwayat_kv', 'td_sistolik', 'td_diastolik',
  'bb', 'tb', 'imt', 'aktivitas', 'kolesterol', 'tgl_kolesterol',
  'model_utama', 'risiko_persen', 'kategori_who', 'who_lab', 'who_nonlab',
  'skor_jakarta', 'kategori_jakarta', 'kategori_sebelumnya', 'bulan_sebelumnya',
  'pertimbangan', 'persetujuan', 'versi'
];

function lembar_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(NAMA_LEMBAR) || ss.insertSheet(NAMA_LEMBAR);
  if (sh.getLastRow() === 0) {
    sh.appendRow(KOLOM);
    sh.getRange(1, 1, 1, KOLOM.length).setFontWeight('bold').setBackground('#E8F3F1');
    sh.setFrozenRows(1);
  }
  return sh;
}

function jawab_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var d = JSON.parse(e.postData.contents);
    if (!KODE_AKSES || KODE_AKSES === 'GANTI-KODE-INI') return jawab_({ ok: false, error: 'Kode akses di skrip belum diganti.' });
    if (d.kode !== KODE_AKSES) return jawab_({ ok: false, error: 'Kode akses salah.' });
    if (d.persetujuan !== 'Ya') return jawab_({ ok: false, error: 'Persetujuan pasien belum dicentang.' });
    lock.waitLock(10000);
    var sh = lembar_();
    var baris = KUNCI.map(function (k) {
      if (k === null) return new Date();
      var v = d[k];
      if (v === null || v === undefined) return '';
      // cegah rumus disisipkan
      if (typeof v === 'string' && /^[=+\-@]/.test(v)) v = "'" + v;
      return v;
    });
    sh.appendRow(baris);
    return jawab_({ ok: true, row: sh.getLastRow() });
  } catch (err) {
    return jawab_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function doGet() {
  return jawab_({ ok: true, info: 'Rekap JagaDetak aktif.' });
}

// Jalankan sekali dari editor (tombol Run) untuk membuat lembar & judul kolom.
function siapkanLembar() { lembar_(); }
