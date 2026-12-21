# JagaDetak

Kalkulator risiko kardiovaskular 10 tahun untuk tenaga kesehatan Puskesmas Cengkareng.
Mini project Program Internsip Dokter Indonesia – dr. Muhamad Farrel Ridho (pembimbing: dr. Andriani).

## Isi folder

| File / folder | Isi |
| --- | --- |
| `index.html` | Halaman utama (kalkulator, edukasi, panduan, tentang, pengaturan) |
| `js/config.js` | **Satu-satunya file yang perlu diubah**: alamat rekap Google Sheet |
| `js/risk.js` | Perhitungan WHO 2019 (Asia Tenggara) dan Skor Kardiovaskular Jakarta |
| `js/edukasi.js` | Daftar 12 topik edukasi |
| `js/app.js` | Logika aplikasi |
| `img/` | Infografis JagaDetak dan materi Kemenkes |
| `apps-script/Code.gs` | Skrip penerima rekap untuk Google Sheet (tidak ikut dijalankan di web) |
| `sw.js`, `manifest.webmanifest` | Agar web bisa dipakai tanpa sinyal dan dipasang di layar HP |

## Pemasangan singkat

1. Masuk ke akun GitHub pribadi Anda (misalnya `farrelridho`).
2. Buat repository bernama `jagadetak`, centang **Public**.
3. Unggah **isi** folder ini (bukan foldernya) ke repository tersebut, lalu **Commit changes**.
4. Settings → Pages → Deploy from a branch → `main` / `(root)` → Save. Tunggu 1–5 menit, buka `https://farrelridho.github.io/jagadetak/`.
5. Pasang rekap: buat Google Sheet → Extensions → Apps Script → tempel `apps-script/Code.gs` → ganti `KODE_AKSES` → Deploy → Web app (Execute as: Me, Who has access: Anyone) → salin URL.
6. Di GitHub, buka `js/config.js` → ikon pensil → isi `sheetUrl: 'URL-tadi'` dan `alamatWeb: 'https://farrelridho.github.io/jagadetak/'`, serta `kontakRujukan` (RS rujukan dan ambulans untuk menu Gawat Darurat) → Commit changes.
7. Portofolio: repository terpisah `farrelridho.github.io` menautkan ke `/jagadetak/`.

Panduan bergambar lengkap ada di halaman Panduan Pemasangan yang dikirim terpisah.

## Metode

- WHO CVD Risk 2019: Kaptoge dkk., Lancet Glob Health 2019;7:e1332–45. Koefisien dan parameter rekalibrasi Asia Tenggara (2017) dari program resmi penulis (`whocvdrisk`). Hasil diuji identik (selisih < 1e-10) terhadap implementasi referensi.
- Skor Kardiovaskular Jakarta: Kusmana D. Med J Indones 2002;11(4):230–41, Tabel 5.
- Pertimbangan klinis: WHO HEARTS Risk-based CVD management (2020).

Alat bantu keputusan klinis, bukan pengganti penilaian dokter.
