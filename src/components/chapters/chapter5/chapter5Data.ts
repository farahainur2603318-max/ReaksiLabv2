/**
 * components/chapters/chapter5/chapter5Data.ts
 * Bank Soal Evaluasi Pembelajaran Akhir (Bab 5) — 15 Butir Soal Pilihan Ganda (A–D)
 *
 * Sebaran Proporsional Lintas Bab 1–4:
 * - Bab 1 (Mengenal Laju Reaksi): 4 soal (#501–504)
 * - Bab 2 (Teori Tumbukan & Energi Aktivasi): 3 soal (#505–507)
 * - Bab 3 (Faktor-Faktor yang Memengaruhi Laju Reaksi): 4 soal (#508–511)
 * - Bab 4 (Analisis Data, Grafik, & Hukum Laju): 4 soal (#512–515)
 *
 * Seluruh soal, fenomena, reaksi kimia, dan data percobaan bersifat baru dan berbeda
 * dari evaluasi formatif pada Bab 1–4.
 */

export type ChapterRefKey = 'bab1' | 'bab2' | 'bab3' | 'bab4';

export interface Bab5QuizOption {
  id: string;
  text: string;
}

export interface Bab5QuizQuestion {
  id: number;
  chapterRef: ChapterRefKey;
  topicLabel: string;
  question: string;
  options: Bab5QuizOption[];
  correctOptionId: string;
  explanation: string;
}

export interface ShuffledBab5QuizQuestion extends Bab5QuizQuestion {
  shuffledOptions: Array<Bab5QuizOption & { key: string }>;
  correctDisplayKey: string;
}

export const BAB_5_EVAL_QUIZ: Bab5QuizQuestion[] = [
  // ================= BAB 1: MENGENAL LAJU REAKSI (4 SOAL) =================
  {
    id: 501,
    chapterRef: 'bab1',
    topicLabel: 'Bab 1: Mengenal Laju Reaksi',
    question:
      'Perhatikan empat peristiwa perubahan kimia berikut:\n(1) Netralisasi larutan HCl dan NaOH yang langsung menaikkan suhu campuran saat dituang\n(2) Fermentasi singkong oleh ragi menjadi tapai selama 2–3 hari\n(3) Pelapukan batuan kapur oleh air hujan selama puluhan hingga ratusan tahun\n(4) Pemanggangan adonan roti di dalam oven selama 25 menit\nUrutan peristiwa dari yang memiliki laju reaksi PALING CEPAT hingga PALING LAMBAT adalah...',
    options: [
      { id: '501a', text: '(1) – (4) – (2) – (3)' },
      { id: '501b', text: '(4) – (1) – (2) – (3)' },
      { id: '501c', text: '(1) – (2) – (4) – (3)' },
      { id: '501d', text: '(3) – (2) – (4) – (1)' },
    ],
    correctOptionId: '501a',
    explanation:
      'Netralisasi ion H⁺ dan OH⁻ berlangsung dalam fraksi detik (paling cepat), diikuti pemanggangan roti (puluhan menit), fermentasi singkong (beberapa hari), dan pelapukan batuan kapur (puluhan hingga ratusan tahun, paling lambat). Urutan yang tepat adalah (1) – (4) – (2) – (3).',
  },
  {
    id: 502,
    chapterRef: 'bab1',
    topicLabel: 'Bab 1: Mengenal Laju Reaksi',
    question:
      'Pembakaran sempurna gas etana berlangsung dalam reaktor tertutup bervolume 4,0 L menurut persamaan reaksi:\n2 C₂H₆(g) + 7 O₂(g) → 4 CO₂(g) + 6 H₂O(g)\nMula-mula terdapat 0,80 mol gas C₂H₆. Setelah 50 detik, tersisa 0,20 mol gas C₂H₆. Berapakah laju rata-rata pembentukan gas karbon dioksida (v_CO₂) pada selang waktu tersebut?',
    options: [
      { id: '502a', text: '6,0 × 10⁻³ M·s⁻¹' },
      { id: '502b', text: '3,0 × 10⁻³ M·s⁻¹' },
      { id: '502c', text: '1,5 × 10⁻³ M·s⁻¹' },
      { id: '502d', text: '9,0 × 10⁻³ M·s⁻¹' },
    ],
    correctOptionId: '502a',
    explanation:
      '1. Konsentrasi C₂H₆ awal = 0,80 mol / 4,0 L = 0,20 M; akhir = 0,20 mol / 4,0 L = 0,050 M.\n' +
      '2. Laju pengurangan C₂H₆: v_C₂H₆ = −(0,050 − 0,20) M / 50 s = 0,15 / 50 = 3,0 × 10⁻³ M·s⁻¹.\n' +
      '3. Berdasarkan perbandingan koefisien CO₂ : C₂H₆ = 4 : 2 = 2 : 1, maka v_CO₂ = 2 × 3,0 × 10⁻³ = 6,0 × 10⁻³ M·s⁻¹.',
  },
  {
    id: 503,
    chapterRef: 'bab1',
    topicLabel: 'Bab 1: Mengenal Laju Reaksi',
    question:
      'Pada percobaan reaksi pita magnesium dengan larutan asam asetat berlebih: Mg(s) + 2 CH₃COOH(aq) → Mg(CH₃COO)₂(aq) + H₂(g), grafik volume gas H₂ terhadap waktu naik tajam pada menit ke-1, melandai pada menit ke-3, dan membentuk garis lurus mendatar sejak menit ke-5. Makna fisis bagian grafik yang mendatar sejak menit ke-5 tersebut adalah...',
    options: [
      {
        id: '503a',
        text: 'Pita magnesium sebagai pereaksi pembatas telah habis bereaksi sehingga tidak ada lagi tambahan gas H₂ dan laju reaksi menjadi nol.',
      },
      {
        id: '503b',
        text: 'Gas H₂ yang terbentuk larut kembali sempurna menjadi logam magnesium di dasar gelas kimia.',
      },
      {
        id: '503c',
        text: 'Laju pembentukan gas H₂ mencapai nilai maksimum dan terus konstan tanpa batas waktu.',
      },
      {
        id: '503d',
        text: 'Asam asetat berubah menjadi katalis yang menghentikan pergerakan partikel di dalam larutan.',
      },
    ],
    correctOptionId: '503a',
    explanation:
      'Pada kurva produk terhadap waktu, kemiringan kurva menyatakan laju pembentukan produk. Ketika kurva menjadi garis mendatar (gradien = 0), volume total gas H₂ tidak bertambah lagi karena pereaksi pembatas (Mg) telah habis bereaksi sehingga reaksi berhenti.',
  },
  {
    id: 504,
    chapterRef: 'bab1',
    topicLabel: 'Bab 1: Mengenal Laju Reaksi',
    question:
      'Asam format bereaksi dengan larutan bromin (berwarna cokelat-jingga) menghasilkan spesi-spesi tak berwarna menurut persamaan:\nHCOOH(aq) + Br₂(aq) → 2 H⁺(aq) + 2 Br⁻(aq) + CO₂(g)\nMetode pengukuran laboratorium manakah yang paling tepat untuk memantau laju berkurangnya [Br₂] secara kontinu tanpa mengambil sampel dari kuvet reaksi?',
    options: [
      {
        id: '504a',
        text: 'Mengukur penurunan absorbansi cahaya pada larutan menggunakan spektrofotometer atau kolorimeter secara berkala.',
      },
      {
        id: '504b',
        text: 'Menimbang endapan padat bromin yang terbentuk pada kertas saring setiap 10 detik.',
      },
      {
        id: '504c',
        text: 'Menggunakan kertas lakmus biru untuk menghitung mol gas CO₂ yang larut setiap menit.',
      },
      {
        id: '504d',
        text: 'Mengukur titik didih campuran reaksi dengan termometer raksa setiap 30 detik.',
      },
    ],
    correctOptionId: '504a',
    explanation:
      'Dalam reaksi ini, hanya Br₂(aq) yang berwarna cokelat-jingga, sedangkan reaktan lain dan seluruh produk tidak berwarna. Dengan spektrofotometer/kolorimeter, berkurangnya intensitas warna (absorbansi) berbanding lurus dengan penurunan konsentrasi [Br₂] secara akurat tanpa mengganggu sistem.',
  },

  // ================= BAB 2: TEORI TUMBUKAN & ENERGI AKTIVASI (3 SOAL) =================
  {
    id: 505,
    chapterRef: 'bab2',
    topicLabel: 'Bab 2: Teori Tumbukan & Ea',
    question:
      'Reaksi transfer oksigen berlangsung melalui persamaan: N₂O(g) + NO(g) → N₂(g) + NO₂(g). Agar produk terbentuk, atom nitrogen (N) dari molekul NO harus menumbuk atom oksigen (O) ujung dari molekul N₂O. Jika kedua molekul bertumbukan dengan energi kinetik melampaui energi aktivasi (E ≥ Ea), namun atom O dari NO menumbuk atom O dari N₂O, hasil yang terjadi adalah...',
    options: [
      {
        id: '505a',
        text: 'Tumbukan tidak efektif karena orientasi ruang molekul tidak tepat, sehingga kedua molekul hanya memantul kembali tanpa membentuk produk.',
      },
      {
        id: '505b',
        text: 'Produk N₂ dan NO₂ tetap terbentuk seketika karena syarat energi (E ≥ Ea) sudah terpenuhi.',
      },
      {
        id: '505c',
        text: 'Molekul N₂O dan NO bergabung membentuk gas N₂O₃ berenergi potensial nol.',
      },
      {
        id: '505d',
        text: 'Energi kinetik kedua molekul berubah menjadi kalor sehingga nilai Ea turun menjadi setengahnya.',
      },
    ],
    correctOptionId: '505a',
    explanation:
      'Syarat tumbukan efektif bersifat mutlak ganda: (1) energi cukup (E ≥ Ea) DAN (2) orientasi geometri tepat. Jika posisi atom pembentuk ikatan baru tidak saling berhadapan saat bertumbukan, tumbukan gagal memutus/membentuk ikatan dan partikel hanya memantul elastis.',
  },
  {
    id: 506,
    chapterRef: 'bab2',
    topicLabel: 'Bab 2: Teori Tumbukan & Ea',
    question:
      'Suatu reaksi penguraian bersifat endoterm memiliki diagram energi potensial dengan data: energi pereaksi = +35 kJ/mol, puncak kompleks teraktivasi = +145 kJ/mol, dan energi produk = +85 kJ/mol. Nilai energi aktivasi reaksi maju (Ea,maju), energi aktivasi reaksi balik (Ea,balik), dan perubahan entalpi (ΔH) berturut-turut adalah...',
    options: [
      { id: '506a', text: 'Ea,maju = 110 kJ/mol; Ea,balik = 60 kJ/mol; ΔH = +50 kJ/mol' },
      { id: '506b', text: 'Ea,maju = 145 kJ/mol; Ea,balik = 85 kJ/mol; ΔH = +50 kJ/mol' },
      { id: '506c', text: 'Ea,maju = 110 kJ/mol; Ea,balik = 60 kJ/mol; ΔH = −50 kJ/mol' },
      { id: '506d', text: 'Ea,maju = 60 kJ/mol; Ea,balik = 110 kJ/mol; ΔH = +50 kJ/mol' },
    ],
    correctOptionId: '506a',
    explanation:
      '• Ea,maju = E_puncak − E_pereaksi = 145 − 35 = +110 kJ/mol.\n' +
      '• Ea,balik = E_puncak − E_produk = 145 − 85 = +60 kJ/mol.\n' +
      '• ΔH = E_produk − E_pereaksi = 85 − 35 = +50 kJ/mol (positif karena reaksi endoterm).',
  },
  {
    id: 507,
    chapterRef: 'bab2',
    topicLabel: 'Bab 2: Teori Tumbukan & Ea',
    question:
      'Kayu kering yang tersimpan di ruang terbuka dikelilingi gas oksigen (O₂) di udara. Meskipun pembakaran kayu bersifat sangat eksoterm (ΔH < 0), kayu tidak terbakar secara spontan pada suhu kamar 27 °C. Penjelasan paling tepat berdasarkan konsep teori tumbukan adalah...',
    options: [
      {
        id: '507a',
        text: 'Pada suhu kamar, tumbukan antara molekul udara (O₂) dan serat kayu belum memiliki energi kinetik yang cukup untuk melampaui energi aktivasi (Ea) pembentukan kompleks teraktivasi.',
      },
      {
        id: '507b',
        text: 'Pada suhu 27 °C, molekul gas oksigen berhenti bergerak sehingga tidak pernah menyentuh permukaan kayu.',
      },
      {
        id: '507c',
        text: 'Reaksi eksoterm selalu membutuhkan tekanan di atas 5 atm agar energi aktivasi bernilai positif.',
      },
      {
        id: '507d',
        text: 'Gas nitrogen di udara bertindak sebagai produk reaksi yang membalikkan pembakaran menjadi reaksi endoterm.',
      },
    ],
    correctOptionId: '507a',
    explanation:
      'Reaksi eksoterm melepaskan kalor secara termodinamika, tetapi tetap memiliki bukit energi aktivasi (Ea) sebagai penghalang kinetik. Pada suhu 27 °C, energi kinetik tumbukan partikel jauh di bawah Ea sehingga diperlukan pemanasan awal (pematik api) agar fraksi molekul melampaui puncak kompleks teraktivasi.',
  },

  // ================= BAB 3: FAKTOR-FAKTOR LAJU REAKSI (4 SOAL) =================
  {
    id: 508,
    chapterRef: 'bab3',
    topicLabel: 'Bab 3: Faktor Laju Reaksi',
    question:
      'Dua wadah masing-masing berisi 100 mL larutan HCl 2,0 M (0,20 mol HCl, berlebih) pada suhu 25 °C:\n• Wadah A dimasukkan 0,54 g kepingan logam aluminium (0,020 mol Al)\n• Wadah B dimasukkan 0,54 g serbuk halus logam aluminium (0,020 mol Al)\nReaksi yang terjadi: 2 Al(s) + 6 HCl(aq) → 2 AlCl₃(aq) + 3 H₂(g)↑.\nBagaimanakah perbandingan laju awal reaksi serta volume total gas H₂ di akhir reaksi antara Wadah A dan Wadah B?',
    options: [
      {
        id: '508a',
        text: 'Laju awal Wadah B lebih cepat karena luas permukaan serbuk Al lebih besar, tetapi volume total gas H₂ akhir sama (0,030 mol) karena massa Al sebagai pereaksi pembatas identik.',
      },
      {
        id: '508b',
        text: 'Laju awal Wadah B lebih cepat dan volume total gas H₂ yang dihasilkan juga dua kali lebih banyak daripada Wadah A.',
      },
      {
        id: '508c',
        text: 'Laju awal Wadah A dan B sama persis karena konsentrasi dan volume HCl keduanya sama-sama 100 mL 2,0 M.',
      },
      {
        id: '508d',
        text: 'Serbuk Al pada Wadah B menurunkan energi aktivasi reaksi sehingga menghasilkan gas H₂ lebih sedikit.',
      },
    ],
    correctOptionId: '508a',
    explanation:
      'Memperhalus Al menjadi serbuk memperbesar luas permukaan bidang sentuh terhadap ion H⁺(aq) sehingga frekuensi tumbukan meningkat dan laju awal Wadah B jauh lebih cepat. Namun, karena 0,020 mol Al hanya membutuhkan 0,060 mol HCl dan HCl tersedia 0,20 mol (berlebih), Al menjadi pereaksi pembatas pada keduanya sehingga menghasilkan jumlah H₂ yang sama (3/2 × 0,020 = 0,030 mol).',
  },
  {
    id: 509,
    chapterRef: 'bab3',
    topicLabel: 'Bab 3: Faktor Laju Reaksi',
    question:
      'Ikan segar yang disimpan di dalam lemari pendingin bersuhu 4 °C bertahan jauh lebih lama dibandingkan ikan sejenis yang dibiarkan pada suhu ruang 30 °C. Penjelasan paling tepat berdasarkan kurva distribusi energi kinetik Maxwell–Boltzmann adalah...',
    options: [
      {
        id: '509a',
        text: 'Pada suhu 4 °C, kurva distribusi energi bergeser ke kiri sehingga fraksi partikel dengan energi kinetik E ≥ Ea menurun drastis, sementara nilai Ea reaksi tetap konstan.',
      },
      {
        id: '509b',
        text: 'Suhu dingin 4 °C menaikkan bukit energi aktivasi (Ea) reaksi pembusukan hingga dua kali lipat.',
      },
      {
        id: '509c',
        text: 'Pada suhu 4 °C, seluruh molekul enzim dan bakteri kehilangan massa sehingga tidak bertumbukan.',
      },
      {
        id: '509d',
        text: 'Pendinginan mengubah reaksi pembusukan dari eksoterm menjadi endoterm agar daging ikan membeku.',
      },
    ],
    correctOptionId: '509a',
    explanation:
      'Penurunan suhu tidak mengubah besar energi aktivasi (Ea), melainkan menggeser kurva distribusi energi kinetik Maxwell–Boltzmann ke arah energi yang lebih rendah (ke kiri). Akibatnya, persentase partikel yang memiliki energi E ≥ Ea berkurang drastis sehingga reaksi biokimia pembusukan melambat signifikan.',
  },
  {
    id: 510,
    chapterRef: 'bab3',
    topicLabel: 'Bab 3: Faktor Laju Reaksi',
    question:
      'Konverter katalitik pada sistem pembuangan kendaraan menggunakan logam platina (Pt) dan paladium (Pd) untuk mempercepat pengubahan gas buang beracun:\n2 CO(g) + 2 NO(g) —[Pt/Pd]→ 2 CO₂(g) + N₂(g)\nPernyataan manakah yang benar mengenai peran logam Pt/Pd dalam reaksi tersebut?',
    options: [
      {
        id: '510a',
        text: 'Menyediakan mekanisme reaksi alternatif berenergi aktivasi lebih rendah tanpa ikut terkonsumsi permanen maupun mengubah ΔH reaksi.',
      },
      {
        id: '510b',
        text: 'Ikut bereaksi habis bersama CO dan NO menjadi gas CO₂ sehingga konverter harus diganti setiap hari.',
      },
      {
        id: '510c',
        text: 'Menaikkan suhu gas buang secara spontan dan memperbesar perubahan entalpi reaksi (ΔH).',
      },
      {
        id: '510d',
        text: 'Menaikkan nilai energi aktivasi reaksi maju agar gas CO₂ lebih stabil.',
      },
    ],
    correctOptionId: '510a',
    explanation:
      'Logam Pt/Pd bekerja sebagai katalis heterogen dengan mengadsorpsi molekul CO dan NO di permukaannya sehingga menyediakan rute transisi baru dengan Ea lebih rendah. Di akhir siklus reaksi, katalis kembali utuh dan nilai ΔH reaksi tidak berubah.',
  },
  {
    id: 511,
    chapterRef: 'bab3',
    topicLabel: 'Bab 3: Faktor Laju Reaksi',
    question:
      'Pada tahap oksidasi proses Kontak: 2 SO₂(g) + O₂(g) → 2 SO₃(g) di dalam silinder berpiston pada suhu tetap 450 °C, piston ditekan hingga volume ruang gas menjadi setengah dari volume awal (V₂ = ½ V₁). Bagaimana dampak kompresi tersebut terhadap sistem reaksi?',
    options: [
      {
        id: '511a',
        text: 'Konsentrasi molar dan tekanan parsial gas SO₂ serta O₂ meningkat 2 kali lipat sehingga frekuensi tumbukan efektif per detik meningkat tajam.',
      },
      {
        id: '511b',
        text: 'Energi kinetik rata-rata molekul SO₂ meningkat 2 kali lipat karena suhu 450 °C ikut naik otomatis saat volume mengecil.',
      },
      {
        id: '511c',
        text: 'Energi aktivasi pembentukan gas SO₃ turun menjadi setengahnya akibat tekanan piston.',
      },
      {
        id: '511d',
        text: 'Laju reaksi tidak terpengaruh sama sekali karena jumlah mol gas SO₂ dan O₂ di dalam silinder tetap.',
      },
    ],
    correctOptionId: '511a',
    explanation:
      'Karena suhu dijaga tetap (450 °C) dan jumlah mol gas tetap, memperkecil volume menjadi ½ V₁ membuat kerapatan molekul gas (M = n/V) dan tekanan parsialnya menjadi 2× lipat. Molekul SO₂ dan O₂ lebih sering bertumbukan per satuan waktu sehingga laju reaksi meningkat (sementara Ek rata-rata dan Ea tetap).',
  },

  // ================= BAB 4: ANALISIS DATA, GRAFIK, & HUKUM LAJU (4 SOAL) =================
  {
    id: 512,
    chapterRef: 'bab4',
    topicLabel: 'Bab 4: Analisis Data & Hukum Laju',
    question:
      'Data percobaan reaksi substitusi: CH₃Cl(aq) + I⁻(aq) → CH₃I(aq) + Cl⁻(aq) pada suhu tetap dicatat sebagai berikut:\n• t = 0 s → [I⁻] = 0,240 M\n• t = 20 s → [I⁻] = 0,180 M\n• t = 40 s → [I⁻] = 0,135 M\n• t = 60 s → [I⁻] = 0,101 M\nBerapakah laju rata-rata pengurangan ion I⁻ pada selang waktu t = 20 s hingga t = 40 s, dan mengapa nilainya lebih kecil dibandingkan selang 0–20 s?',
    options: [
      {
        id: '512a',
        text: '2,25 × 10⁻³ M·s⁻¹; lebih kecil karena konsentrasi pereaksi berkurang sehingga frekuensi tumbukan efektif menurun.',
      },
      {
        id: '512b',
        text: '3,00 × 10⁻³ M·s⁻¹; sama besar pada setiap interval karena reaksi berlangsung pada suhu konstan.',
      },
      {
        id: '512c',
        text: '2,25 × 10⁻³ M·s⁻¹; lebih kecil karena tetapan laju reaksi k terus menurun seiring waktu.',
      },
      {
        id: '512d',
        text: '4,50 × 10⁻³ M·s⁻¹; lebih kecil karena volume larutan berkurang selama 20 detik.',
      },
    ],
    correctOptionId: '512a',
    explanation:
      '• Interval 20–40 s (Δt = 20 s): Δ[I⁻] = 0,135 − 0,180 = −0,045 M ⇒ v̄ = −(−0,045 M / 20 s) = 2,25 × 10⁻³ M·s⁻¹.\n' +
      '• Bandingkan dengan interval 0–20 s: v̄ = (0,240 − 0,180) / 20 = 3,00 × 10⁻³ M·s⁻¹.\n' +
      'Nilai laju rata-rata menurun karena seiring waktu [I⁻] dan [CH₃Cl] berkurang, menurunkan frekuensi tumbukan efektif (bukan karena perubahan k).',
  },
  {
    id: 513,
    chapterRef: 'bab4',
    topicLabel: 'Bab 4: Analisis Data & Hukum Laju',
    question:
      'Suatu reaksi kimia A + 2 B → C memiliki hukum laju eksperimental v = k [A][B]² dengan k = 0,25 M⁻²·s⁻¹ pada suhu 25 °C. Jika pada suhu tetap konsentrasi [A] diperbesar menjadi 2 kali semula dan [B] diperbesar menjadi 3 kali semula, bagaimana perubahan laju reaksinya dan apa arti pangkat pada hukum laju tersebut?',
    options: [
      {
        id: '513a',
        text: 'Laju meningkat menjadi 18 kali semula; pangkat orde 1 dan 2 ditentukan melalui data eksperimen dan satuan k bernilai M⁻²·s⁻¹.',
      },
      {
        id: '513b',
        text: 'Laju meningkat menjadi 6 kali semula; pangkat orde selalu diambil langsung dari koefisien stoikiometri A dan B.',
      },
      {
        id: '513c',
        text: 'Laju meningkat menjadi 12 kali semula; satuan tetapan laju k adalah M⁻¹·s⁻¹.',
      },
      {
        id: '513d',
        text: 'Laju meningkat menjadi 18 kali semula; nilai k ikut bertambah 18 kali lipat karena konsentrasi berubah.',
      },
    ],
    correctOptionId: '513a',
    explanation:
      'Faktor perubahan laju = (2)¹ × (3)² = 2 × 9 = 18 kali semula. Nilai tetapan laju k tetap 0,25 M⁻²·s⁻¹ selama suhu dan katalis tidak berubah, dengan satuan M¹⁻³·s⁻¹ = M⁻²·s⁻¹ karena orde total = 1 + 2 = 3.',
  },
  {
    id: 514,
    chapterRef: 'bab4',
    topicLabel: 'Bab 4: Analisis Data & Hukum Laju',
    question:
      'Reaksi redoks dalam larutan: 2 Fe³⁺(aq) + Sn²⁺(aq) → 2 Fe²⁺(aq) + Sn⁴⁺(aq) diamati laju awalnya pada suhu konstan:\n• Perc. 1: [Fe³⁺] = 0,05 M, [Sn²⁺] = 0,04 M → v = 8,0 × 10⁻⁴ M·s⁻¹\n• Perc. 2: [Fe³⁺] = 0,15 M, [Sn²⁺] = 0,04 M → v = 2,4 × 10⁻³ M·s⁻¹\n• Perc. 3: [Fe³⁺] = 0,05 M, [Sn²⁺] = 0,12 M → v = 2,4 × 10⁻³ M·s⁻¹\nPersamaan hukum laju dan nilai tetapan laju k yang tepat adalah...',
    options: [
      { id: '514a', text: 'v = k [Fe³⁺][Sn²⁺], dengan k = 0,40 M⁻¹·s⁻¹' },
      { id: '514b', text: 'v = k [Fe³⁺]²[Sn²⁺], dengan k = 8,0 M⁻²·s⁻¹' },
      { id: '514c', text: 'v = k [Fe³⁺][Sn²⁺]², dengan k = 10,0 M⁻²·s⁻¹' },
      { id: '514d', text: 'v = k [Fe³⁺][Sn²⁺], dengan k = 0,16 M⁻¹·s⁻¹' },
    ],
    correctOptionId: '514a',
    explanation:
      '• Perc. 1 & 2 ([Sn²⁺] tetap): [Fe³⁺] naik 3× (0,05 → 0,15), v naik 3× (8,0×10⁻⁴ → 2,4×10⁻³) ⇒ orde Fe³⁺ = 1 (meskipun koefisiennya 2).\n' +
      '• Perc. 1 & 3 ([Fe³⁺] tetap): [Sn²⁺] naik 3× (0,04 → 0,12), v naik 3× ⇒ orde Sn²⁺ = 1.\n' +
      '• Hukum laju: v = k [Fe³⁺][Sn²⁺]. Dari Perc. 1: k = (8,0 × 10⁻⁴) / (0,05 × 0,04) = 8,0 × 10⁻⁴ / 2,0 × 10⁻³ = 0,40 M⁻¹·s⁻¹.',
  },
  {
    id: 515,
    chapterRef: 'bab4',
    topicLabel: 'Bab 4: Analisis Data & Hukum Laju',
    question:
      'Data percobaan reaksi: 2 P(aq) + 2 Q(aq) → R(aq) pada suhu tetap disajikan di bawah ini:\n• Perc. 1: [P] = 0,05 M, [Q] = 0,10 M → v = 5,0 × 10⁻⁴ M·s⁻¹\n• Perc. 2: [P] = 0,10 M, [Q] = 0,10 M → v = 2,0 × 10⁻³ M·s⁻¹\n• Perc. 3: [P] = 0,15 M, [Q] = 0,20 M → v = 9,0 × 10⁻³ M·s⁻¹\nBerapakah prediksi laju reaksi awal apabila [P] = 0,20 M dan [Q] = 0,30 M pada suhu yang sama?',
    options: [
      { id: '515a', text: '2,4 × 10⁻² M·s⁻¹' },
      { id: '515b', text: '1,8 × 10⁻² M·s⁻¹' },
      { id: '515c', text: '6,0 × 10⁻³ M·s⁻¹' },
      { id: '515d', text: '4,8 × 10⁻² M·s⁻¹' },
    ],
    correctOptionId: '515a',
    explanation:
      '1. Perc. 1 & 2 ([Q] tetap): [P] naik 2×, v naik 4× (2,0×10⁻³ / 5,0×10⁻⁴ = 4) ⇒ orde P (m) = 2.\n' +
      '2. Perc. 1 & 3 (keduanya berubah): v₃/v₁ = (9,0×10⁻³)/(5,0×10⁻⁴) = 18 = (0,15/0,05)² × (0,20/0,10)ⁿ = 9 × 2ⁿ ⇒ 2ⁿ = 2 ⇒ orde Q (n) = 1.\n' +
      '3. Nilai k dari Perc. 1: k = (5,0 × 10⁻⁴) / [(0,05)² × 0,10] = (5,0 × 10⁻⁴) / (2,5 × 10⁻⁴) = 2,0 M⁻²·s⁻¹.\n' +
      '4. Prediksi laju: v = 2,0 × (0,20)² × 0,30 = 2,0 × 0,040 × 0,30 = 0,024 M·s⁻¹ = 2,4 × 10⁻² M·s⁻¹.',
  },
];

function fisherYatesShuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export function generateShuffledBab5Quiz(): ShuffledBab5QuizQuestion[] {
  const shuffledQuestions = fisherYatesShuffle(BAB_5_EVAL_QUIZ);
  return shuffledQuestions.map((q) => {
    const randomizedOpts = fisherYatesShuffle(q.options).map((opt, idx) => ({
      ...opt,
      key: OPTION_KEYS[idx] || String.fromCharCode(65 + idx),
    }));
    const correctOpt = randomizedOpts.find((o) => o.id === q.correctOptionId);
    return {
      ...q,
      shuffledOptions: randomizedOpts,
      correctDisplayKey: correctOpt ? correctOpt.key : 'A',
    };
  });
}
