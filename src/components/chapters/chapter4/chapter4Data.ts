/**
 * components/chapters/chapter4/chapter4Data.ts
 * Data Terstruktur Bab 4: Persamaan Laju, Analisis Grafik, & Penentuan Hukum Laju
 *
 * Struktur Kurikulum:
 * - 4 Subbab Terpadu (bertahap dari konsep matematis dasar hingga analisis data eksperimen):
 *   4.1 Persamaan dan Perhitungan Laju Reaksi
 *   4.2 Analisis Tabel dan Grafik Laju Reaksi
 *   4.3 Hukum Laju dan Orde Reaksi
 *   4.4 Penentuan Hukum Laju Berdasarkan Data Eksperimen (+ Rangkuman Keseluruhan Bab 4 tunggal)
 * - Halaman Terpisah:
 *   Evaluasi Formatif Bab 4 (10 soal & data baru, pengacakan soal & opsi setiap pengulangan, skor otomatis, umpan balik, & pembahasan)
 *
 * Catatan Integritas:
 * - Membedakan secara tegas antara Persamaan Laju Perubahan Konsentrasi dengan Hukum Laju Orde Reaksi.
 * - Tidak ada pengulangan materi, reaksi, contoh soal, maupun data eksperimen antarsubbab atau dengan soal evaluasi.
 * - Tidak memuat referensi maupun arahan menuju bab proyek eksternal di luar materi laju reaksi.
 */

export type Chapter4TabId =
  | 'sec-4-1'
  | 'sec-4-2'
  | 'sec-4-3'
  | 'sec-4-4'
  | 'sec-eval';

export type Chapter4SubbabId = Exclude<Chapter4TabId, 'sec-eval'>;

export interface Chapter4Tab {
  id: Chapter4TabId;
  code: string;
  title: string;
  subtitle: string;
  category: string;
  isEval?: boolean;
}

export const CHAPTER_4_TABS: Chapter4Tab[] = [
  {
    id: 'sec-4-1',
    code: 'Subbab 4.1',
    title: 'Persamaan & Perhitungan Laju',
    subtitle: 'Perubahan Konsentrasi, Tanda ±, & Rasio Stoikiometri',
    category: 'Matematis Dasar',
  },
  {
    id: 'sec-4-2',
    code: 'Subbab 4.2',
    title: 'Analisis Tabel & Grafik Laju',
    subtitle: 'Laju Awal, Rata-rata (Secant), & Sesaat (Tangent)',
    category: 'Kurva & Data Waktu',
  },
  {
    id: 'sec-4-3',
    code: 'Subbab 4.3',
    title: 'Hukum Laju & Orde Reaksi',
    subtitle: 'Persamaan v = k[A]ᵐ[B]ⁿ, Orde 0–2, & Satuan k',
    category: 'Hukum Laju',
  },
  {
    id: 'sec-4-4',
    code: 'Subbab 4.4',
    title: 'Penentuan Hukum Laju Eksperimen',
    subtitle: 'Metode Laju Awal, Tetapan k, & Rangkuman Bab 4',
    category: 'Analisis & Rangkuman',
  },
  {
    id: 'sec-eval',
    code: 'Evaluasi',
    title: 'Evaluasi Formatif Bab 4',
    subtitle: 'Asesmen Soal & Data Baru dengan Pengacakan Otomatis',
    category: 'Uji Kompetensi',
    isEval: true,
  },
];

export interface WorkedExampleStep {
  title: string;
  math: string;
  note?: string;
}

export interface WorkedExampleData {
  badge: string;
  title: string;
  reactionEquation: string;
  problemStatement: string;
  dataTable?: {
    headers: string[];
    rows: string[][];
  };
  steps: WorkedExampleStep[];
  finalAnswer: string;
  interpretation: string;
}

export interface Subbab4HeaderInfo {
  id: Chapter4SubbabId;
  code: string;
  title: string;
  spark: {
    tag: string;
    title: string;
    description: string;
  };
  workedExample: WorkedExampleData;
}

export const SUBBAB_4_META: Record<Chapter4SubbabId, Subbab4HeaderInfo> = {
  'sec-4-1': {
    id: 'sec-4-1',
    code: 'Subbab 4.1',
    title: 'Persamaan dan Perhitungan Laju Reaksi',
    spark: {
      tag: 'Fondasi Matematis & Stoikiometri Laju',
      title: 'Mengapa Laju Pembentukan Produk Bisa Lebih Cepat daripada Laju Pengurangan Pereaksinya?',
      description:
        'Pada reaksi penguraian gas dinitrogen pentoksida: 2 N₂O₅(g) → 4 NO₂(g) + O₂(g), setiap 2 molekul N₂O₅ yang terurai menghasilkan 4 molekul NO₂ dan 1 molekul O₂ dalam selang waktu yang sama. Bagaimana cara menuliskan persamaan laju perubahan konsentrasi dan menghitung kelajuan masing-masing zat secara konsisten?',
    },
    workedExample: {
      badge: 'CONTOH SOAL TERPANDU 4.1',
      title: 'Menghitung Laju Pengurangan Pereaksi, Laju Produk, dan Laju Reaksi Umum',
      reactionEquation: '2 N₂O₅(g) → 4 NO₂(g) + O₂(g)',
      problemStatement:
        'Dalam wadah tertutup bervolume 2,0 L pada suhu tetap, mula-mula terdapat 0,80 mol gas N₂O₅. Setelah reaksi berlangsung selama 40 detik, jumlah gas N₂O₅ yang tersisa adalah 0,40 mol. Tentukan: (a) laju rata-rata penguraian N₂O₅, (b) laju rata-rata pembentukan NO₂ dan O₂, serta (c) laju reaksi keseluruhan (v_reaksi).',
      steps: [
        {
          title: 'Langkah 1 — Konversi jumlah mol (n) menjadi konsentrasi molar (M = n/V)',
          math: '[N₂O₅]₀ = 0,80 mol / 2,0 L = 0,40 M  |  [N₂O₅]₄₀ = 0,40 mol / 2,0 L = 0,20 M',
          note: 'Laju reaksi standar selalu dinyatakan dalam satuan molaritas per detik (M·s⁻¹), bukan mol per detik.',
        },
        {
          title: 'Langkah 2 — Hitung perubahan konsentrasi Δ[N₂O₅] dan laju penguraian v_N₂O₅',
          math: 'Δ[N₂O₅] = 0,20 M − 0,40 M = −0,20 M  ⇒  v_N₂O₅ = −(Δ[N₂O₅] / Δt) = −(−0,20 M / 40 s) = 0,0050 M·s⁻¹',
          note: 'Tanda minus (−) mengompensasi Δ[N₂O₅] yang negatif sehingga laju tetap bernilai positif.',
        },
        {
          title: 'Langkah 3 — Terapkan rasio koefisien stoikiometri (2 : 4 : 1) untuk produk',
          math: 'v_NO₂ = (4/2) × v_N₂O₅ = 2 × 0,0050 = 0,0100 M·s⁻¹  |  v_O₂ = (1/2) × v_N₂O₅ = 0,5 × 0,0050 = 0,0025 M·s⁻¹',
        },
        {
          title: 'Langkah 4 — Tentukan laju reaksi keseluruhan (ternormalisasi koefisien)',
          math: 'v_reaksi = (1/2) v_N₂O₅ = (1/4) v_NO₂ = (1/1) v_O₂ = 0,0025 M·s⁻¹',
        },
      ],
      finalAnswer:
        'v_N₂O₅ = 5,0 × 10⁻³ M·s⁻¹;  v_NO₂ = 1,0 × 10⁻² M·s⁻¹;  v_O₂ = 2,5 × 10⁻³ M·s⁻¹;  v_reaksi = 2,5 × 10⁻³ M·s⁻¹',
      interpretation:
        'Setiap 1 detik, konsentrasi N₂O₅ berkurang 0,0050 mol/L, sementara produk NO₂ terbentuk dua kali lebih cepat (0,0100 mol/L per detik) dan gas O₂ terbentuk setengah kali lebih cepat (0,0025 mol/L per detik) sesuai perbandingan koefisien reaksi 2 : 4 : 1. Meskipun laju tiap spesi berbeda, nilai v_reaksi tunggal bernilai sama (0,0025 M·s⁻¹) bagi seluruh spesi.',
    },
  },
  'sec-4-2': {
    id: 'sec-4-2',
    code: 'Subbab 4.2',
    title: 'Analisis Tabel dan Grafik Laju Reaksi',
    spark: {
      tag: 'Pembacaan Kurva Konsentrasi vs Waktu',
      title: 'Mengapa Laju Rata-rata pada Awal Reaksi Selalu Berbeda dengan Laju di Pertengahan Reaksi?',
      description:
        'Jika kita mencatat konsentrasi pereaksi setiap 50 detik, selisih penurunannya makin lama makin kecil hingga akhirnya berhenti. Bagaimana membaca tabel konsentrasi terhadap waktu dan membedakan kemiringan tali busur (laju rata-rata) dengan garis singgung (laju sesaat) pada grafik?',
    },
    workedExample: {
      badge: 'CONTOH SOAL TERPANDU 4.2',
      title: 'Menghitung dan Membandingkan Laju Rata-rata pada Dua Interval Waktu Berbeda',
      reactionEquation: 'C₄H₉Cl(aq) + H₂O(l) → C₄H₉OH(aq) + HCl(aq)',
      problemStatement:
        'Tabel di bawah ini menunjukkan data pengukuran konsentrasi butil klorida [C₄H₉Cl] terhadap waktu pada suhu konstan 25 °C. Hitunglah laju rata-rata penguraian C₄H₉Cl pada interval awal (t = 0–50 s) dan interval akhir (t = 150–200 s), lalu jelaskan mengapa nilainya berbeda.',
      dataTable: {
        headers: ['Waktu t (s)', '0', '50', '100', '150', '200'],
        rows: [
          ['[C₄H₉Cl] (M)', '0,100', '0,090', '0,081', '0,073', '0,066'],
        ],
      },
      steps: [
        {
          title: 'Langkah 1 — Hitung laju rata-rata pada interval awal (t₁ = 0 s ke t₂ = 50 s)',
          math: 'v̄₀–₅₀ = −([C₄H₉Cl]₅₀ − [C₄H₉Cl]₀) / (50 − 0) = −(0,090 − 0,100) M / 50 s = 0,010 / 50 = 2,0 × 10⁻⁴ M·s⁻¹',
          note: 'Secara geometris, nilai ini sama dengan nilai mutlak gradien garis potong (tali busur) antara t = 0 s dan t = 50 s.',
        },
        {
          title: 'Langkah 2 — Hitung laju rata-rata pada interval akhir (t₁ = 150 s ke t₂ = 200 s)',
          math: 'v̄₁₅₀–₂₀₀ = −([C₄H₉Cl]₂₀₀ − [C₄H₉Cl]₁₅₀) / (200 − 150) = −(0,066 − 0,073) M / 50 s = 0,007 / 50 = 1,4 × 10⁻⁴ M·s⁻¹',
        },
        {
          title: 'Langkah 3 — Bandingkan kedua nilai laju rata-rata',
          math: 'v̄₁₅₀–₂₀₀ (1,4 × 10⁻⁴ M·s⁻¹) < v̄₀–₅₀ (2,0 × 10⁻⁴ M·s⁻¹)  (menurun 30%)',
        },
      ],
      finalAnswer:
        'v̄(0–50 s) = 2,0 × 10⁻⁴ M·s⁻¹  dan  v̄(150–200 s) = 1,4 × 10⁻⁴ M·s⁻¹',
      interpretation:
        'Laju rata-rata pada selang 150–200 s lebih kecil daripada selang 0–50 s (kurva grafik semakin melandai). Hal ini terjadi karena seiring berjalannya waktu, molekul C₄H₉Cl telah banyak terpakai menjadi produk sehingga kerapatan partikel pereaksi turun dan frekuensi tumbukan efektif ikut berkurang.',
    },
  },
  'sec-4-3': {
    id: 'sec-4-3',
    code: 'Subbab 4.3',
    title: 'Hukum Laju dan Orde Reaksi',
    spark: {
      tag: 'Hubungan Kuantitatif Konsentrasi Awal & Laju',
      title: 'Mengapa Menggandakan Konsentrasi Satu Pereaksi Bisa Membuat Laju Tetap, Naik 2×, atau Melonjak 4×?',
      description:
        'Di Subbab 4.1 kita melihat koefisien reaksi mengatur perbandingan laju antarspesi, tetapi koefisien tidak memberi tahu seberapa sensitif laju terhadap perubahan konsentrasi pereaksi. Mengapa hukum laju v = k[A]ᵐ[B]ⁿ berbeda dari persamaan laju perubahan konsentrasi, dan apa arti orde reaksi 0, 1, dan 2?',
    },
    workedExample: {
      badge: 'CONTOH SOAL TERPANDU 4.3',
      title: 'Menghitung Laju Reaksi Menggunakan Hukum Laju, Satuan k, dan Pelipatan Konsentrasi',
      reactionEquation: 'P(aq) + 2 Q(aq) → R(aq)   (Hukum Laju Eksperimen: v = k [P]¹ [Q]²)',
      problemStatement:
        'Pada suhu 30 °C, reaksi P + 2 Q → R memiliki persamaan hukum laju v = k [P][Q]² dengan tetapan laju k = 0,50 M⁻²·s⁻¹. (a) Tentukan orde terhadap P, orde terhadap Q, orde total, dan verifikasi satuan k. (b) Hitung laju awal v₁ saat [P] = 0,20 M dan [Q] = 0,10 M. (c) Jika pada suhu tetap [P] dinaikkan menjadi 3× semula (0,60 M) dan [Q] dinaikkan menjadi 2× semula (0,20 M), berapa kali lipat laju meningkat dan berapa nilai v₂?',
      steps: [
        {
          title: 'Langkah 1 — Identifikasi orde parsial, orde total, dan analisis dimensi satuan k',
          math: 'Orde P = 1, Orde Q = 2, Orde Total = 1 + 2 = 3  |  Satuan k = M·s⁻¹ / (M¹·M²) = M⁻²·s⁻¹',
          note: 'Perhatikan bahwa koefisien stoikiometri Q adalah 2 dan kebetulan ordonya 2, sedangkan secara umum orde hanya sah dari eksperimen.',
        },
        {
          title: 'Langkah 2 — Hitung laju reaksi awal v₁ pada kondisi mula-mula',
          math: 'v₁ = 0,50 M⁻²·s⁻¹ × (0,20 M)¹ × (0,10 M)² = 0,50 × 0,20 × 0,010 = 1,0 × 10⁻³ M·s⁻¹',
        },
        {
          title: 'Langkah 3 — Hitung faktor kelipatan laju dan nilai v₂ setelah konsentrasi diubah',
          math: 'Faktor kenaikan = (3)¹ × (2)² = 3 × 4 = 12×  ⇒  v₂ = 12 × 1,0 × 10⁻³ = 1,2 × 10⁻² M·s⁻¹',
          note: 'Verifikasi substitusi langsung: v₂ = 0,50 × (0,60)¹ × (0,20)² = 0,50 × 0,60 × 0,040 = 0,012 M·s⁻¹ (identik!).',
        },
      ],
      finalAnswer:
        'Orde total = 3;  Satuan k = M⁻²·s⁻¹;  v₁ = 1,0 × 10⁻³ M·s⁻¹;  Laju meningkat 12× menjadi v₂ = 1,2 × 10⁻² M·s⁻¹',
      interpretation:
        'Karena Q berorde 2, menggandakan [Q] menjadi 2× lipat langsung melipatgandakan laju sebesar 2² = 4×, lebih dominan daripada peningkatan [P] sebesar 3× yang hanya memberi efek linier 3¹ = 3×. Nilai k = 0,50 M⁻²·s⁻¹ tidak ikut berubah karena suhu dijaga konstan pada 30 °C.',
    },
  },
  'sec-4-4': {
    id: 'sec-4-4',
    code: 'Subbab 4.4',
    title: 'Penentuan Hukum Laju Berdasarkan Data Eksperimen',
    spark: {
      tag: 'Metode Laju Awal (Initial Rates Method)',
      title: 'Bagaimana Mengolah Tabel Percobaan Laboratorium Menjadi Persamaan Hukum Laju yang Akurat?',
      description:
        'Karena pangkat orde reaksi tidak boleh ditebak dari koefisien stoikiometri, ahli kimia melakukan serangkaian percobaan dengan memvariasikan konsentrasi awal pereaksi secara sistematis. Bagaimana cara membandingkan pasangan data percobaan untuk menentukan orde m, n, nilai k, dan memprediksi laju kondisi baru?',
    },
    workedExample: {
      badge: 'CONTOH SOAL TERPANDU 4.4',
      title: 'Menentukan Orde Reaksi, Hukum Laju, Nilai k, dan Prediksi Laju dari Data Laboratorium',
      reactionEquation: '2 NO(g) + 2 H₂(g) → N₂(g) + 2 H₂O(g)',
      problemStatement:
        'Berdasarkan tabel data eksperimen reaksi antara gas NO dan gas H₂ pada suhu 800 °C di bawah ini, tentukan: (a) orde reaksi terhadap NO dan H₂, (b) persamaan hukum laju dan orde total, (c) nilai dan satuan tetapan laju k, serta (d) prediksi laju awal saat [NO] = 0,25 M dan [H₂] = 0,40 M.',
      dataTable: {
        headers: ['Percobaan', '[NO] awal (M)', '[H₂] awal (M)', 'Laju Awal v (M·s⁻¹)'],
        rows: [
          ['1', '0,10', '0,10', '1,2 × 10⁻³'],
          ['2', '0,20', '0,10', '4,8 × 10⁻³'],
          ['3', '0,10', '0,20', '2,4 × 10⁻³'],
          ['4', '0,30', '0,20', '2,16 × 10⁻²'],
        ],
      },
      steps: [
        {
          title: 'Langkah 1 — Tentukan orde terhadap NO (m) dari Percobaan 1 & 2 ([H₂] tetap 0,10 M)',
          math: 'v₂ / v₁ = ([NO]₂ / [NO]₁)ᵐ  ⇒  (4,8 × 10⁻³) / (1,2 × 10⁻³) = (0,20 / 0,10)ᵐ  ⇒  4 = 2ᵐ  ⇒  m = 2',
        },
        {
          title: 'Langkah 2 — Tentukan orde terhadap H₂ (n) dari Percobaan 1 & 3 ([NO] tetap 0,10 M)',
          math: 'v₃ / v₁ = ([H₂]₃ / [H₂]₁)ⁿ  ⇒  (2,4 × 10⁻³) / (1,2 × 10⁻³) = (0,20 / 0,10)ⁿ  ⇒  2 = 2ⁿ  ⇒  n = 1',
          note: 'Bukti nyata: Koefisien H₂ dalam persamaan reaksi adalah 2, tetapi orde reaksi terhadap H₂ dari eksperimen adalah 1!',
        },
        {
          title: 'Langkah 3 — Tulis persamaan Hukum Laju & hitung k + satuannya (pakai Perc. 1, uji dengan Perc. 4)',
          math: 'v = k [NO]² [H₂]  (Orde Total = 3)  |  k = (1,2 × 10⁻³) / [(0,10)² × (0,10)] = 1,2 M⁻²·s⁻¹',
          note: 'Uji konsistensi pada Perc. 4: v₄ = 1,2 × (0,30)² × 0,20 = 1,2 × 0,090 × 0,20 = 2,16 × 10⁻² M·s⁻¹ (sesuai!).',
        },
        {
          title: 'Langkah 4 — Prediksi laju pada [NO] = 0,25 M dan [H₂] = 0,40 M',
          math: 'v = 1,2 M⁻²·s⁻¹ × (0,25 M)² × (0,40 M) = 1,2 × 0,0625 × 0,40 = 0,030 M·s⁻¹ = 3,0 × 10⁻² M·s⁻¹',
        },
      ],
      finalAnswer:
        'Hukum Laju: v = k [NO]² [H₂]  |  Orde Total = 3  |  k = 1,2 M⁻²·s⁻¹  |  v_prediksi = 3,0 × 10⁻² M·s⁻¹',
      interpretation:
        'Data eksperimen membuktikan bahwa laju reaksi sangat sensitif terhadap perubahan konsentrasi NO (orde 2, berbanding kuadrat) dibandingkan H₂ (orde 1, berbanding lurus). Karena koefisien H₂ (2) tidak sama dengan ordenya (1), tahapan penentu laju mekanisme reaksi ini bukanlah tumbukan serentak 2 molekul NO dan 2 molekul H₂.',
    },
  },
};

// ============================================================================
// TABEL PEMBEDA: PERSAMAAN LAJU PERUBAHAN KONSENTRASI VS HUKUM LAJU (SUBBAB 4.3)
// ============================================================================
export interface RateEquationComparisonRow {
  aspect: string;
  concentrationRate: string;
  rateLaw: string;
}

export const RATE_VS_LAW_COMPARISON: RateEquationComparisonRow[] = [
  {
    aspect: 'Bentuk Persamaan Umum',
    concentrationRate: 'v_reaksi = −(1/a)(Δ[A]/Δt) = +(1/c)(Δ[C]/Δt)',
    rateLaw: 'v = k [A]ᵐ [B]ⁿ',
  },
  {
    aspect: 'Sumber Penentuan',
    concentrationRate: 'Definisi laju perubahan konsentrasi per selang waktu dan koefisien reaksi setara.',
    rateLaw: 'Hasil pengukuran empiris (eksperimen laboratorium), misalnya metode laju awal.',
  },
  {
    aspect: 'Peran Koefisien Reaksi',
    concentrationRate: 'Digunakan langsung untuk membandingkan laju pengurangan/pembentukan antarzat (v_A : v_B : v_C = a : b : c).',
    rateLaw: 'TIDAK boleh otomatis dijadikan pangkat orde (m dan n belum tentu sama dengan a dan b).',
  },
  {
    aspect: 'Variabel Utama',
    concentrationRate: 'Perubahan konsentrasi (Δ[Zat]), selang waktu (Δt), serta melibatkan baik pereaksi maupun produk.',
    rateLaw: 'Tetapan laju (k), konsentrasi pereaksi ([A], [B]), dan orde reaksi (m, n).',
  },
  {
    aspect: 'Fungsi dalam Analisis Kimia',
    concentrationRate: 'Menghitung kelajuan rata-rata/sesaat pada rentang waktu tertentu dan mengonversi laju antarzat.',
    rateLaw: 'Memprediksi perubahan laju akibat perubahan konsentrasi pereaksi serta menentukan nilai & satuan k.',
  },
];

// ============================================================================
// RANGKUMAN TUNGGAL KESELURUHAN BAB 4 (DITEMPATKAN DI AKHIR SUBBAB 4.4)
// ============================================================================
export interface Bab4SummaryPillar {
  id: string;
  icon: string;
  title: string;
  formulaChip: string;
  summary: string;
}

export const BAB_4_SUMMARY_PILLARS: Bab4SummaryPillar[] = [
  {
    id: 'sum-4-1',
    icon: '⚖️',
    title: '1. Persamaan Laju & Stoikiometri (Subbab 4.1)',
    formulaChip: 'v_reaksi = −(1/a)(Δ[A]/Δt) = +(1/c)(Δ[C]/Δt)',
    summary:
      'Laju reaksi selalu bernilai positif (M·s⁻¹). Tanda minus (−) menyeimbangkan berkurangnya pereaksi dan tanda plus (+) menyatakan bertambahnya produk. Perbandingan laju konsumsi dan pembentukan tiap zat sebanding dengan koefisien stoikiometri reaksi setara.',
  },
  {
    id: 'sum-4-2',
    icon: '📈',
    title: '2. Pembacaan Tabel & Kurva Waktu (Subbab 4.2)',
    formulaChip: 'Laju Rata-rata (Secant) vs Laju Sesaat (Tangent)',
    summary:
      'Laju rata-rata pada interval [t₁, t₂] diukur dari gradien tali busur, sedangkan laju sesaat pada titik waktu t diukur dari gradien garis singgung. Kurva pereaksi selalu paling curam saat t = 0 (v₀ maksimum) lalu melandai karena berkurangnya konsentrasi menurunkan frekuensi tumbukan efektif.',
  },
  {
    id: 'sum-4-3',
    icon: '📐',
    title: '3. Hukum Laju, Orde, & Tetapan k (Subbab 4.3)',
    formulaChip: 'v = k [A]ᵐ [B]ⁿ  •  Satuan k = M¹⁻⁽ᵐ⁺ⁿ⁾·s⁻¹',
    summary:
      'Berbeda dengan persamaan laju perubahan konsentrasi, hukum laju menghubungkan laju reaksi dengan konsentrasi pereaksi berpangkat orde eksperimental (0: v tetap; 1: v ∝ [A]; 2: v ∝ [A]²). Tetapan laju k hanya bergantung pada jenis reaksi, suhu, dan katalis.',
  },
  {
    id: 'sum-4-4',
    icon: '🔬',
    title: '4. Penentuan Empiris dari Data Lab (Subbab 4.4)',
    formulaChip: 'v₂ / v₁ = ([A]₂ / [A]₁)ᵐ ([B]₂ / [B]₁)ⁿ',
    summary:
      'Orde reaksi wajib ditentukan dari tabel data percobaan dengan membandingkan pasangan percobaan (mengisolasi satu variabel bebas atau substitusi orde yang telah ditemukan), menghitung nilai dan satuan k, lalu memvalidasi konsistensi dan memprediksi laju reaksi pada kondisi baru.',
  },
];

// ============================================================================
// EVALUASI FORMATIF BAB 4 — 10 SOAL & DATA BARU (TANPA DUPLIKASI DENGAN SUBBAB 4.1–4.4)
// ============================================================================
export interface Bab4QuizOption {
  id: string;
  text: string;
}

export interface Bab4QuizQuestion {
  id: number;
  subbabRef: string;
  cognitiveLevel: 'C2 (Pemahaman)' | 'C3 (Penerapan)' | 'C4 (Analisis)';
  question: string;
  options: Bab4QuizOption[];
  correctOptionId: string;
  explanation: string;
}

export interface ShuffledBab4QuizQuestion extends Bab4QuizQuestion {
  shuffledOptions: Array<Bab4QuizOption & { key: string }>;
  correctDisplayKey: string;
}

export const BAB_4_EVAL_QUIZ: Bab4QuizQuestion[] = [
  {
    id: 401,
    subbabRef: 'Subbab 4.1: Persamaan Laju & Stoikiometri',
    cognitiveLevel: 'C2 (Pemahaman)',
    question:
      'Pada reaksi kesetimbangan disosiasi gas: N₂O₄(g) → 2 NO₂(g), persamaan laju perubahan konsentrasi pereaksi ditulis sebagai v_N₂O₄ = −(Δ[N₂O₄] / Δt). Pernyataan manakah yang paling tepat mengenai makna tanda negatif serta hubungannya dengan laju pembentukan NO₂?',
    options: [
      {
        id: 'opt-401-a',
        text: 'Tanda minus menyeimbangkan nilai Δ[N₂O₄] yang negatif agar laju tetap positif, dan laju pembentukan NO₂ tepat 2 kali laju penguraian N₂O₄.',
      },
      {
        id: 'opt-401-b',
        text: 'Tanda minus menunjukkan reaksi berlangsung ke kiri, sehingga laju pembentukan NO₂ bernilai setengah dari laju penguraian N₂O₄.',
      },
      {
        id: 'opt-401-c',
        text: 'Tanda minus menandakan suhu wadah menurun selama reaksi berlangsung dan v_NO₂ sama persis dengan v_N₂O₄.',
      },
      {
        id: 'opt-401-d',
        text: 'Tanda minus dipakai karena gas N₂O₅ memiliki orde reaksi bernilai negatif terhadap waktu.',
      },
    ],
    correctOptionId: 'opt-401-a',
    explanation:
      'Karena konsentrasi pereaksi N₂O₄ terus berkurang, Δ[N₂O₄] = [N₂O₄]akhir − [N₂O₄]awal bernilai negatif; tanda minus (−) di depan rumus membuat nilai v_N₂O₄ tetap skalar positif. Berdasarkan perbandingan koefisien N₂O₄ : NO₂ = 1 : 2, maka v_NO₂ = 2 × v_N₂O₄.',
  },
  {
    id: 402,
    subbabRef: 'Subbab 4.1: Perhitungan Laju Molaritas',
    cognitiveLevel: 'C3 (Penerapan)',
    question:
      'Gas fosfin terurai dalam wadah tertutup bervolume 5,0 L menurut persamaan reaksi setara:\n4 PH₃(g) → P₄(g) + 6 H₂(g)\nMula-mula terdapat 1,00 mol gas PH₃. Setelah 30 detik, gas PH₃ yang tersisa sebanyak 0,40 mol. Berapakah laju rata-rata pembentukan gas hidrogen (v_H₂) pada selang waktu tersebut?',
    options: [
      { id: 'opt-402-a', text: '6,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-402-b', text: '4,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-402-c', text: '1,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-402-d', text: '2,7 × 10⁻³ M·s⁻¹' },
    ],
    correctOptionId: 'opt-402-a',
    explanation:
      'Langkah 1: [PH₃]₀ = 1,00 mol / 5,0 L = 0,20 M; [PH₃]₃₀ = 0,40 mol / 5,0 L = 0,080 M.\n' +
      'Langkah 2: Δ[PH₃] = 0,080 − 0,20 = −0,12 M, sehingga v_PH₃ = −(−0,12 M / 30 s) = 4,0 × 10⁻³ M·s⁻¹.\n' +
      'Langkah 3: Sesuai perbandingan koefisien H₂ : PH₃ = 6 : 4, maka v_H₂ = (6/4) × 4,0 × 10⁻³ M·s⁻¹ = 6,0 × 10⁻³ M·s⁻¹.',
  },
  {
    id: 403,
    subbabRef: 'Subbab 4.2: Analisis Tabel Konsentrasi vs Waktu',
    cognitiveLevel: 'C3 (Penerapan)',
    question:
      'Data penguraian gas hidrogen iodida: 2 HI(g) → H₂(g) + I₂(g) pada suhu konstan dicatat dalam tabel berikut:\n• t = 0 s → [HI] = 0,500 M\n• t = 25 s → [HI] = 0,333 M\n• t = 50 s → [HI] = 0,250 M\n• t = 75 s → [HI] = 0,200 M\nBerapakah laju rata-rata penguraian gas HI pada selang waktu t = 50 s hingga t = 75 s?',
    options: [
      { id: 'opt-403-a', text: '2,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-403-b', text: '5,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-403-c', text: '1,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-403-d', text: '4,0 × 10⁻³ M·s⁻¹' },
    ],
    correctOptionId: 'opt-403-a',
    explanation:
      'Pada selang waktu t₁ = 50 s hingga t₂ = 75 s (Δt = 25 s):\n' +
      'Δ[HI] = [HI]₇₅ − [HI]₅₀ = 0,200 M − 0,250 M = −0,050 M.\n' +
      'Laju rata-rata penguraian HI adalah v̄ = −(Δ[HI] / Δt) = −(−0,050 M / 25 s) = 0,0020 M·s⁻¹ = 2,0 × 10⁻³ M·s⁻¹.',
  },
  {
    id: 404,
    subbabRef: 'Subbab 4.2: Interpretasi Grafik Kurva Reaksi',
    cognitiveLevel: 'C4 (Analisis)',
    question:
      'Pada grafik konsentrasi pereaksi [R] terhadap waktu t yang melengkung turun dan semakin mendatar, seorang siswa menarik dua garis lurus: Garis X menghubungkan titik (t = 10 s, [R]₁₀) dan (t = 50 s, [R]₅₀), sedangkan Garis Y hanya menyinggung kurva tepat di titik (t = 0 s, [R]₀). Manakah interpretasi geometris yang benar?',
    options: [
      {
        id: 'opt-404-a',
        text: 'Nilai mutlak gradien Garis X menyatakan laju rata-rata pada interval 10–50 s, sedangkan nilai mutlak gradien Garis Y menyatakan laju awal sesaat (v₀) yang nilainya paling besar.',
      },
      {
        id: 'opt-404-b',
        text: 'Garis X menyatakan orde reaksi total terhadap R, sedangkan Garis Y menyatakan besarnya tetapan laju reaksi k pada akhir percobaan.',
      },
      {
        id: 'opt-404-c',
        text: 'Kemiringan Garis X selalu lebih curam dibandingkan Garis Y karena rentang waktunya lebih panjang (40 detik).',
      },
      {
        id: 'opt-404-d',
        text: 'Garis Y menunjukkan laju rata-rata selama reaksi selesai karena menyentuh titik konsentrasi mula-mula.',
      },
    ],
    correctOptionId: 'opt-404-a',
    explanation:
      'Garis yang memotong kurva di dua titik waktu (Garis X) disebut tali busur (secant line) dan gradiennya menyatakan laju rata-rata pada interval tersebut. Garis yang menyinggung kurva tepat di satu titik (Garis Y di t = 0 s) disebut garis singgung (tangent line) dan gradiennya menyatakan laju sesaat pada t = 0 (laju awal v₀), yang paling curam karena konsentrasi pereaksi berada pada titik tertinggi.',
  },
  {
    id: 405,
    subbabRef: 'Subbab 4.3: Persamaan Laju vs Hukum Laju',
    cognitiveLevel: 'C2 (Pemahaman)',
    question:
      'Diberikan reaksi setara: 2 A(g) + B(g) → C(g). Manakah pernyataan yang tepat membedakan persamaan laju perubahan konsentrasi dengan hukum laju reaksi tersebut?',
    options: [
      {
        id: 'opt-405-a',
        text: 'Persamaan laju perubahan konsentrasi memakai koefisien (v_A = 2 v_B = 2 v_C), sedangkan hukum laju berbentuk v = k [A]ᵐ [B]ⁿ dengan pangkat m dan n wajib ditentukan dari eksperimen.',
      },
      {
        id: 'opt-405-b',
        text: 'Hukum laju selalu berbentuk v = k [A]² [B]¹ sesuai koefisien stoikiometri, sedangkan persamaan perubahan konsentrasi hanya berlaku untuk zat padat.',
      },
      {
        id: 'opt-405-c',
        text: 'Persamaan laju perubahan konsentrasi memasukkan tetapan laju k dan suhu, sedangkan hukum laju hanya membandingkan selisih konsentrasi produk terhadap waktu.',
      },
      {
        id: 'opt-405-d',
        text: 'Kedua persamaan memiliki arti dan fungsi yang identik karena nilai koefisien stoikiometri selalu sama dengan orde reaksi.',
      },
    ],
    correctOptionId: 'opt-405-a',
    explanation:
      'Persamaan laju berdasarkan perubahan konsentrasi (−(1/a)Δ[A]/Δt) berkaitan langsung dengan stoikiometri konsumsi/pembentukan tiap zat per satuan waktu. Sebaliknya, hukum laju (v = k[A]ᵐ[B]ⁿ) menyatakan ketergantungan empiris laju terhadap konsentrasi pereaksi yang pangkat ordenya (m, n) hanya dapat diketahui melalui eksperimen, bukan disamakan dengan koefisien reaksi.',
  },
  {
    id: 406,
    subbabRef: 'Subbab 4.3: Orde Reaksi & Satuan k',
    cognitiveLevel: 'C3 (Penerapan)',
    question:
      'Suatu reaksi kimia 2 X(aq) + Y(aq) → Z(aq) mengikuti hukum laju v = k [X]² [Y]⁰ pada suhu 27 °C. Jika pada suhu tetap konsentrasi [X] diperbesar menjadi 3 kali semula dan [Y] diperbesar menjadi 4 kali semula, bagaimanakah perubahan laju reaksinya serta satuan tetapan laju k yang benar?',
    options: [
      { id: 'opt-406-a', text: 'Laju menjadi 9 kali lebih cepat; satuan k adalah M⁻¹·s⁻¹' },
      { id: 'opt-406-b', text: 'Laju menjadi 36 kali lebih cepat; satuan k adalah M⁻²·s⁻¹' },
      { id: 'opt-406-c', text: 'Laju menjadi 12 kali lebih cepat; satuan k adalah M⁻¹·s⁻¹' },
      { id: 'opt-406-d', text: 'Laju menjadi 9 kali lebih cepat; satuan k adalah M⁻²·s⁻¹' },
    ],
    correctOptionId: 'opt-406-a',
    explanation:
      'Faktor perubahan laju = (3)² × (4)⁰ = 9 × 1 = 9 kali lebih cepat (perubahan [Y] tidak berpengaruh karena berorde 0). Orde reaksi total = 2 + 0 = 2, sehingga satuan k = M·s⁻¹ / M² = M⁻¹·s⁻¹.',
  },
  {
    id: 407,
    subbabRef: 'Subbab 4.3: Analisis Grafik Orde & Tetapan k',
    cognitiveLevel: 'C4 (Analisis)',
    question:
      'Dalam percobaan penguraian zat P pada suhu 30 °C, ketika konsentrasi awal [P] divariasikan berturut-turut menjadi 0,10 M, 0,20 M, dan 0,30 M, ternyata laju awal reaksi tetap terukur konstan sebesar 0,015 M·s⁻¹. Berdasarkan temuan ini, bentuk kurva grafik v terhadap [P], nilai orde reaksi, serta cara mengubah nilai k yang tepat adalah...',
    options: [
      {
        id: 'opt-407-a',
        text: 'Grafik v vs [P] berupa garis lurus mendatar (horizontal), reaksi berorde 0 terhadap P dengan k = 0,015 M·s⁻¹, dan nilai k hanya dapat diubah dengan mengubah suhu atau menambahkan katalis.',
      },
      {
        id: 'opt-407-b',
        text: 'Grafik v vs [P] berupa garis lurus miring melewati titik (0,0), reaksi berorde 1, dan nilai k meningkat jika [P] dibuat menjadi 0,60 M.',
      },
      {
        id: 'opt-407-c',
        text: 'Grafik v vs [P] berupa kurva parabola naik, reaksi berorde 2, dan nilai k otomatis berkurang seiring waktu.',
      },
      {
        id: 'opt-407-d',
        text: 'Grafik v vs [P] berupa garis lurus menurun, reaksi berorde 0, dan nilai k dapat dinaikkan cukup dengan memperbesar volume wadah.',
      },
    ],
    correctOptionId: 'opt-407-a',
    explanation:
      'Karena laju reaksi tidak berubah saat [P] dinaikkan (0,015 M·s⁻¹ konstan), maka reaksi berorde 0 terhadap P (v = k[P]⁰ = k = 0,015 M·s⁻¹), sehingga plot v terhadap [P] berupa garis horizontal. Tetapan laju k tidak dipengaruhi oleh konsentrasi, melainkan hanya berubah oleh perubahan suhu atau keberadaan katalis.',
  },
  {
    id: 408,
    subbabRef: 'Subbab 4.4: Penentuan Hukum Laju dari Data Baru',
    cognitiveLevel: 'C3 (Penerapan)',
    question:
      'Reaksi antara gas iodin monoklorida dan gas hidrogen berlangsung menurut persamaan: 2 ICl(g) + H₂(g) → I₂(g) + 2 HCl(g). Data eksperimen laju awal pada suhu 25 °C adalah sebagai berikut:\n• Perc. 1: [ICl] = 0,15 M, [H₂] = 0,10 M → v = 3,0 × 10⁻³ M·s⁻¹\n• Perc. 2: [ICl] = 0,30 M, [H₂] = 0,10 M → v = 6,0 × 10⁻³ M·s⁻¹\n• Perc. 3: [ICl] = 0,15 M, [H₂] = 0,30 M → v = 9,0 × 10⁻³ M·s⁻¹\nPersamaan hukum laju dan nilai tetapan laju k yang sesuai dengan data eksperimen adalah...',
    options: [
      { id: 'opt-408-a', text: 'v = k [ICl] [H₂], dengan k = 0,20 M⁻¹·s⁻¹' },
      { id: 'opt-408-b', text: 'v = k [ICl]² [H₂], dengan k = 1,33 M⁻²·s⁻¹' },
      { id: 'opt-408-c', text: 'v = k [ICl] [H₂]², dengan k = 2,00 M⁻²·s⁻¹' },
      { id: 'opt-408-d', text: 'v = k [ICl] [H₂], dengan k = 0,05 M⁻¹·s⁻¹' },
    ],
    correctOptionId: 'opt-408-a',
    explanation:
      '• Perc. 1 & 2 ([H₂] tetap 0,10 M): [ICl] naik 2× (0,15 → 0,30 M), v naik 2× (3,0×10⁻³ → 6,0×10⁻³) ⇒ 2ᵐ = 2 ⇒ m = 1 (meskipun koefisien ICl adalah 2!).\n' +
      '• Perc. 1 & 3 ([ICl] tetap 0,15 M): [H₂] naik 3× (0,10 → 0,30 M), v naik 3× (3,0×10⁻³ → 9,0×10⁻³) ⇒ 3ⁿ = 3 ⇒ n = 1.\n' +
      '• Hukum laju: v = k [ICl][H₂] (orde total 2).\n' +
      '• Hitung k dari Perc. 1: k = (3,0 × 10⁻³) / (0,15 × 0,10) = 3,0 × 10⁻³ / 0,015 = 0,20 M⁻¹·s⁻¹.',
  },
  {
    id: 409,
    subbabRef: 'Subbab 4.4: Substitusi Orde & Prediksi Laju',
    cognitiveLevel: 'C4 (Analisis)',
    question:
      'Reaksi reduksi raksa(II) klorida oleh ion oksalat: 2 HgCl₂(aq) + C₂O₄²⁻(aq) → Hg₂Cl₂(s) + 2 CO₂(g) + 2 Cl⁻(aq) menghasilkan data laju awal sebagai berikut:\n• Perc. 1: [HgCl₂] = 0,10 M, [C₂O₄²⁻] = 0,20 M → v = 2,0 × 10⁻³ M·s⁻¹\n• Perc. 2: [HgCl₂] = 0,20 M, [C₂O₄²⁻] = 0,20 M → v = 4,0 × 10⁻³ M·s⁻¹\n• Perc. 3: [HgCl₂] = 0,30 M, [C₂O₄²⁻] = 0,40 M → v = 2,4 × 10⁻² M·s⁻¹\nBerapakah prediksi laju reaksi awal jika [HgCl₂] = 0,40 M dan [C₂O₄²⁻] = 0,30 M pada suhu yang sama?',
    options: [
      { id: 'opt-409-a', text: '1,8 × 10⁻² M·s⁻¹' },
      { id: 'opt-409-b', text: '1,2 × 10⁻² M·s⁻¹' },
      { id: 'opt-409-c', text: '2,4 × 10⁻² M·s⁻¹' },
      { id: 'opt-409-d', text: '3,6 × 10⁻² M·s⁻¹' },
    ],
    correctOptionId: 'opt-409-a',
    explanation:
      '1. Orde HgCl₂ (m) dari Perc. 1 & 2 ([C₂O₄²⁻] tetap): [HgCl₂] naik 2×, v naik 2× ⇒ m = 1.\n' +
      '2. Orde C₂O₄²⁻ (n) dari Perc. 1 & 3 (keduanya berubah): v₃/v₁ = (2,4×10⁻²)/(2,0×10⁻³) = 12 = (0,30/0,10)¹ × (0,40/0,20)ⁿ = 3 × 2ⁿ ⇒ 2ⁿ = 4 ⇒ n = 2.\n' +
      '3. Hukum laju: v = k [HgCl₂][C₂O₄²⁻]², sehingga k = (2,0 × 10⁻³) / [0,10 × (0,20)²] = 0,50 M⁻²·s⁻¹.\n' +
      '4. Prediksi: v = 0,50 × 0,40 × (0,30)² = 0,50 × 0,40 × 0,090 = 0,018 M·s⁻¹ = 1,8 × 10⁻² M·s⁻¹.',
  },
  {
    id: 410,
    subbabRef: 'Integrasi 4.1–4.4: Hukum Laju & Stoikiometri Laju',
    cognitiveLevel: 'C4 (Analisis)',
    question:
      'Pada suhu tertentu, reaksi pembentukan gas hidrogen iodida: H₂(g) + I₂(g) → 2 HI(g) memiliki hukum laju reaksi v_reaksi = k [H₂][I₂] dengan nilai k = 0,040 M⁻¹·s⁻¹. Pada saat konsentrasi [H₂] = 0,25 M dan [I₂] = 0,20 M, berapakah laju pembentukan gas HI (v_HI)?',
    options: [
      { id: 'opt-410-a', text: '4,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-410-b', text: '2,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-410-c', text: '1,0 × 10⁻³ M·s⁻¹' },
      { id: 'opt-410-d', text: '8,0 × 10⁻³ M·s⁻¹' },
    ],
    correctOptionId: 'opt-410-a',
    explanation:
      'Tahap 1 (Hukum Laju, Subbab 4.3): v_reaksi = 0,040 M⁻¹·s⁻¹ × 0,25 M × 0,20 M = 2,0 × 10⁻³ M·s⁻¹.\n' +
      'Tahap 2 (Persamaan Laju & Stoikiometri, Subbab 4.1): Karena v_reaksi = −Δ[H₂]/Δt = +(1/2) Δ[HI]/Δt, maka laju pembentukan HI adalah v_HI = 2 × v_reaksi = 2 × 2,0 × 10⁻³ M·s⁻¹ = 4,0 × 10⁻³ M·s⁻¹.',
  },
];

function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export function generateShuffledBab4Quiz(): ShuffledBab4QuizQuestion[] {
  const shuffledQuestions = fisherYatesShuffle(BAB_4_EVAL_QUIZ);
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
