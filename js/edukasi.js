/* =====================================================================
   Materi edukasi JagaDetak
   - Gambar Kemenkes: Ayo Sehat Kemenkes RI (ayosehat.kemkes.go.id/media-download)
   - Video: diputar langsung dari situs Ayo Sehat Kemenkes
   - Infografis JagaDetak: dibuat untuk Puskesmas Cengkareng
   ===================================================================== */
(function () {
  var AS = 'https://ayosehat.kemkes.go.id';
  window.JD_EDUKASI = [
    {
      slug: 'jantung', title: 'Kenali penyakit jantung',
      lead: 'Penyakit jantung bisa dicegah. Kenali gejalanya dan kendalikan faktor risikonya.',
      images: ['kemenkes/jantung-1.jpg', 'kemenkes/jantung-2.jpg', 'kemenkes/jantung-3.jpg', 'kemenkes/jantung-4.jpg'],
      imgSource: 'Kemenkes RI',
      video: { title: 'ILM Hari Jantung Sedunia (GERMAS)', url: AS + '/download/gojj/files49530Hari%20Jantung%20Sedunia.mp4', size: '8,6 MB' },
      steps: [
        'Nyeri dada lebih dari 20 menit, keringat dingin, atau sesak? Segera ke IGD.',
        'Terapkan perilaku CERDIK bila sehat, dan PATUH bila sudah sakit.',
        'Kontrol tensi, gula darah, dan kolesterol sesuai jadwal di Puskesmas.'
      ]
    },
    {
      slug: 'stroke', title: 'Tanda bahaya stroke',
      lead: 'Ingat SeGeRa Ke RS. Setiap menit berharga.',
      images: ['kemenkes/stroke-2.jpg'], imgSource: 'Kemenkes RI',
      video: { title: 'ILM Pencegahan Stroke', url: AS + '/download/dmim/files29013ILM%20Pencegahan%20Stroke.mp4', size: '7,1 MB' },
      steps: [
        'Senyum tidak simetris, Gerak separuh tubuh melemah, bicaRa pelo – segera ke rumah sakit.',
        'Jangan menunda dengan pijat, menusuk jari, atau memberi minum.',
        'Kendalikan tensi setiap hari: tensi tinggi adalah penyebab utama stroke.'
      ]
    },
    {
      slug: 'arti-warna', title: 'Arti warna hasil JagaDetak',
      lead: 'Warna menunjukkan peluang serangan jantung atau stroke dalam 10 tahun.',
      images: ['infografis/arti-warna-hasil.jpg'], imgSource: 'JagaDetak',
      steps: [
        'Tanyakan warna hasil Anda kepada petugas setiap kali kontrol.',
        'Risiko bisa turun: berhenti merokok, tensi terkendali, kolesterol turun.',
        'Hasil ini bukan diagnosis. Ikuti saran dokter Puskesmas.'
      ]
    },
    {
      slug: 'tensi', title: 'Kenali angka tensi',
      lead: 'Tensi tinggi sering tanpa gejala. Satu-satunya cara untuk tahu: diukur.',
      images: ['infografis/kenali-angka-tensi.jpg'], imgSource: 'JagaDetak',
      steps: [
        'Ukur tensi rutin, minimal sebulan sekali.',
        'Sebelum diukur: duduk tenang 5 menit, tidak merokok atau minum kopi.',
        'Kurangi garam: maksimal 1 sendok teh per hari.'
      ]
    },
    {
      slug: 'obat', title: 'Patuh minum obat',
      lead: 'Merasa sehat? Obat tensi dan kolesterol tetap diminum setiap hari.',
      images: ['infografis/patuh-minum-obat.jpg'], imgSource: 'JagaDetak',
      video: { title: 'Gaya Hidup CERDIK (60 detik)', url: AS + '/download/dncq/files69695Gaya%20Hidup%20CERDIK%2060%20sec.mp4', size: '12,5 MB' },
      steps: [
        'Minum obat di jam yang sama, misalnya setelah sarapan.',
        'Pasang alarm HP atau minta keluarga mengingatkan.',
        'Ambil obat di Puskesmas sebelum habis.',
        'Ada keluhan? Sampaikan ke dokter, jangan berhenti sendiri.'
      ]
    },
    {
      slug: 'kolesterol', title: 'Kolesterol',
      lead: 'Tidak terasa, tapi diam-diam menyumbat pembuluh darah.',
      images: ['infografis/kolesterol.jpg'], imgSource: 'JagaDetak',
      steps: [
        'Kurangi gorengan, santan, dan jeroan.',
        'Perbanyak sayur, buah, dan kacang-kacangan.',
        'Diberi statin? Minum setiap hari sesuai anjuran dokter.'
      ]
    },
    {
      slug: 'diabetes', title: 'Diabetes',
      lead: 'Gula darah terkendali melindungi jantung, ginjal, mata, dan kaki.',
      images: ['kemenkes/diabetes-1.jpg', 'kemenkes/diabetes-2.jpg', 'kemenkes/diabetes-3.jpg', 'kemenkes/diabetes-4.jpg'],
      imgSource: 'Kemenkes RI',
      video: { title: 'Ayo Cegah Diabetes Melitus', url: AS + '/download/etkk/files85436diabetes.mp4', size: '11,7 MB' },
      steps: [
        'Minum obat atau suntik insulin sesuai anjuran dokter.',
        'Atur makan: batasi gula, nasi putih, dan minuman manis.',
        'Periksa gula darah dan kaki secara rutin.'
      ]
    },
    {
      slug: 'makan', title: 'Makan sehat: gula, garam, lemak',
      lead: 'Batasi gula 4 sendok makan, garam 1 sendok teh, lemak 5 sendok makan per hari (G4 G1 L5).',
      images: ['kemenkes/ggl-1.jpg', 'kemenkes/ggl-2.jpg'], imgSource: 'Kemenkes RI',
      video: { title: 'ILM Gizi Seimbang (60 detik)', url: AS + '/download/gpkn/files8756ILM%20GIZI%20SEIMBANG%2060SEC%201080p.mp4', size: '148 MB', big: true },
      steps: [
        'Isi Piringku: separuh piring sayur dan buah.',
        'Pilih makanan segar, kurangi makanan kemasan dan olahan.',
        'Baca label gizi sebelum membeli.'
      ]
    },
    {
      slug: 'rokok', title: 'Berhenti merokok',
      lead: 'Berhenti merokok, kapan pun, tetap bermanfaat bagi jantung.',
      images: ['kemenkes/rokok-1.jpg'], imgSource: 'Kemenkes RI',
      video: { title: 'ILM Anti Rokok', url: AS + '/download/gpko/files4938260s%20ANTI%20ROKOK.mp4', size: '153 MB', big: true },
      steps: [
        'Tentukan tanggal berhenti dan beri tahu keluarga.',
        'Tanyakan layanan Upaya Berhenti Merokok (UBM) di Puskesmas.',
        'Hindari pemicu: kopi sambil merokok, teman merokok.'
      ]
    },
    {
      slug: 'aktivitas', title: 'Aktivitas fisik',
      lead: 'Bergerak 30 menit sehari, minimal 5 hari seminggu.',
      images: [],
      video: { title: 'ILM Aktivitas Fisik (60 detik)', url: AS + '/download/gqco/files43283ILM_OLAHRAGA_60SEC.mp4', size: '76 MB', big: true },
      steps: [
        'Jalan cepat, bersepeda, atau senam – mulai 10 menit, lalu tambah bertahap.',
        'Kurangi duduk lama: berdiri dan bergerak setiap 1 jam.',
        'Punya penyakit jantung? Tanyakan dulu jenis olahraga yang aman ke dokter.'
      ]
    },
    {
      slug: 'cerdik', title: 'Gaya hidup CERDIK',
      lead: 'Enam langkah sederhana untuk mencegah penyakit tidak menular.',
      images: [],
      video: { title: 'Gaya Hidup CERDIK (60 detik)', url: AS + '/download/dncq/files69695Gaya%20Hidup%20CERDIK%2060%20sec.mp4', size: '12,5 MB' },
      steps: [
        'C – Cek kesehatan secara rutin.',
        'E – Enyahkan asap rokok.',
        'R – Rajin aktivitas fisik.',
        'D – Diet sehat dan seimbang.',
        'I – Istirahat cukup.',
        'K – Kelola stres.'
      ]
    },
    {
      slug: 'lansia', title: 'Deteksi dini untuk lansia',
      lead: 'Usia bertambah, pemeriksaan rutin makin penting.',
      images: [],
      video: { title: 'ILM Deteksi Dini PTM untuk Lansia (2025)', url: AS + '/download/htdm/517f40431951e3cd8f444035884c94a9.mp4', size: '76 MB', big: true },
      steps: [
        'Periksa tensi, gula darah, dan kolesterol secara berkala di Puskesmas atau Posyandu.',
        'Bawa daftar obat yang diminum setiap kontrol.',
        'Ajak keluarga ikut mendampingi saat kontrol.'
      ]
    }
  ];
})();
