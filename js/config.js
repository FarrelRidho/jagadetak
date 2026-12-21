/* =====================================================================
   PENGATURAN JAGADETAK – satu-satunya file yang perlu Anda ubah
   ===================================================================== */
window.JD_CONFIG = {
  // Nama Puskesmas yang tampil di web
  puskesmas: 'Puskesmas Cengkareng',

  // Alamat Web App Google Apps Script (lihat Panduan Pemasangan, Langkah 3).
  // Biarkan kosong ('') bila rekap Google Sheet belum dipasang.
  sheetUrl: '',

  // Alamat resmi web JagaDetak setelah dipasang di GitHub (lihat Panduan, Langkah 10).
  // Dipakai untuk kode QR dan pesan WA, contoh: 'https://farrelridho.github.io/jagadetak/'
  alamatWeb: '',

  // Kontak rujukan yang tampil di menu Gawat Darurat (RS rujukan, ambulans, nomor telepon).
  // Contoh: 'RS rujukan: RSUD … (telp …) · Ambulans: …'
  kontakRujukan: '',

  // Tombol "Kirim via WA" di hasil kalkulator. Sementara dimatikan (false): edukasi dibagikan lewat kode QR.
  // Ubah ke true bila suatu saat ingin dipakai lagi; setiap perangkat tetap perlu mengaktifkannya di Pengaturan.
  tombolWA: false,

  // Hanya untuk pratinjau simulasi; biarkan false di web yang dipakai.
  simulasi: false,

  // Penulis & pembimbing (tampil di halaman Tentang)
  penulis: 'dr. Muhamad Farrel Ridho',
  pembimbing: 'dr. Andriani',

  // Versi aplikasi
  versi: '1.4 (Desember 2026)'
};
