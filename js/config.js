/* =====================================================================
   PENGATURAN JAGADETAK – satu-satunya file yang perlu Anda ubah
   ===================================================================== */
window.JD_CONFIG = {
  // Nama Puskesmas yang tampil di web
  puskesmas: 'Puskesmas Cengkareng',

  // Alamat Web App Google Apps Script (lihat Panduan Pemasangan, Langkah 3).
  // Biarkan kosong ('') bila rekap Google Sheet belum dipasang.
  sheetUrl: 'https://script.google.com/macros/s/AKfycbyul-3PP40xpY95u4_FJ9UEUDNI7x-ucGO2ApNnDoFaMrD_Ns1UVjJ8rzfydwwdNpTqNA/exec',

  // Alamat resmi web JagaDetak setelah dipasang di GitHub (lihat Panduan, Langkah 10).
  // Dipakai untuk kode QR dan pesan WA, contoh: 'https://farrelridho.github.io/jagadetak/'
  alamatWeb: 'https://farrelridho.github.io/jagadetak/',

  // Tombol "Kirim via WA" di hasil kalkulator. Sementara dimatikan (false): edukasi dibagikan lewat kode QR.
  // Ubah ke true bila suatu saat ingin dipakai lagi; setiap perangkat tetap perlu mengaktifkannya di Pengaturan.
  tombolWA: false,

  // Hanya untuk pratinjau simulasi; biarkan false di web yang dipakai.
  simulasi: false,

  // Penulis & pembimbing (tampil di halaman Tentang)
  penulis: 'dr. Muhamad Farrel Ridho',
  pembimbing: 'dr. Andriani',

  // Versi aplikasi
  versi: '1.4.1 (Desember 2026)'
};
