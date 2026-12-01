/**
 * components/chapters/chapter3/chapter3Data.ts
 * Data terstruktur Bab 3: Faktor-Faktor yang Memengaruhi Laju Reaksi
 *
 * Mencakup:
 * - Navigasi 5 Subbab (3.1 Konsentrasi, 3.2 Luas Permukaan, 3.3 Suhu, 3.4 Katalis, 3.5 Tekanan) + Evaluasi Formatif Bab 3
 * - Materi setiap subbab (Pengertian, Mekanisme Teori Tumbukan, Fenomena Sehari-hari, Eksperimen Lab) tanpa pengulangan antarsubbab
 * - Rangkuman menyeluruh Bab 3 (ditempatkan tunggal di akhir Subbab 3.5)
 * - Bank soal Evaluasi Formatif Bab 3 (10 soal fenomena baru C2–C4) beserta fungsi pengacakan Fisher-Yates soal & opsi
 */

export type Chapter3TabId =
  | 'sec-3-1'
  | 'sec-3-2'
  | 'sec-3-3'
  | 'sec-3-4'
  | 'sec-3-5'
  | 'sec-eval';

export type FactorSubbabId = Exclude<Chapter3TabId, 'sec-eval'>;

export interface Chapter3Tab {
  id: Chapter3TabId;
  code: string;
  title: string;
  subtitle: string;
  category: string;
  isEval?: boolean;
}

export const CHAPTER_3_TABS: Chapter3Tab[] = [
  {
    id: 'sec-3-1',
    code: 'Subbab 3.1',
    title: 'Konsentrasi',
    subtitle: 'Kerapatan Partikel Terlarut & Frekuensi Tumbukan',
    category: 'Faktor 1',
  },
  {
    id: 'sec-3-2',
    code: 'Subbab 3.2',
    title: 'Luas Permukaan',
    subtitle: 'Bidang Sentuh Antarfasa pada Zat Padat',
    category: 'Faktor 2',
  },
  {
    id: 'sec-3-3',
    code: 'Subbab 3.3',
    title: 'Suhu',
    subtitle: 'Energi Kinetik & Kurva Maxwell–Boltzmann',
    category: 'Faktor 3',
  },
  {
    id: 'sec-3-4',
    code: 'Subbab 3.4',
    title: 'Katalis',
    subtitle: 'Rute Mekanisme Alternatif & Penurunan Ea',
    category: 'Faktor 4',
  },
  {
    id: 'sec-3-5',
    code: 'Subbab 3.5',
    title: 'Tekanan',
    subtitle: 'Kompresi Sistem Gas & Rangkuman Bab 3',
    category: 'Faktor 5 & Rangkuman',
  },
  {
    id: 'sec-eval',
    code: 'Evaluasi',
    title: 'Evaluasi Formatif Bab 3',
    subtitle: 'Asesmen Fenomena Baru & Pengacakan Soal',
    category: 'Uji Kompetensi',
    isEval: true,
  },
];

export interface Subbab3Content {
  id: FactorSubbabId;
  code: string;
  title: string;
  spark: {
    tag: string;
    title: string;
    description: string;
  };
  definition: {
    heading: string;
    text: string;
    scopeNote: string;
  };
  mechanism: {
    heading: string;
    summaryRule: string;
    points: string[];
    cautionNote: string;
  };
  phenomenon: {
    icon: string;
    title: string;
    reactionEquation: string;
    description: string;
    collisionInsight: string;
  };
  experiment: {
    title: string;
    reactionEquation: string;
    independentVar: string;
    dependentVar: string;
    controlVars: string[];
    observationSummary: string;
    safetyNote?: string;
  };
}

export const SUBBAB_3_CONTENT: Record<FactorSubbabId, Subbab3Content> = {
  'sec-3-1': {
    id: 'sec-3-1',
    code: 'Subbab 3.1',
    title: 'Pengaruh Konsentrasi terhadap Laju Reaksi',
    spark: {
      tag: 'Kontrol Kerapatan Zat Terlarut',
      title: 'Mengapa Pembersih Kerak Asam Pekat Langsung Berbuih Lebat Dibandingkan Larutan Encer?',
      description:
        'Pada suhu ruangan yang sama, setetes larutan asam klorida pekat segera melarutkan kerak kamar mandi disertai desisan kuat, sedangkan larutan asam yang diencerkan hanya memunculkan gelembung halus secara perlahan. Bagaimana kerapatan partikel di dalam larutan mengubah jalannya reaksi?',
    },
    definition: {
      heading: 'Pengertian Konsentrasi Pereaksi',
      text: 'Konsentrasi menyatakan jumlah mol zat terlarut yang terkandung dalam setiap liter larutan (Molaritas, M = n / V) atau jumlah mol gas per satuan volume wadah. Semakin besar konsentrasi suatu pereaksi, semakin banyak partikel pereaksi yang menempati ruang yang sama.',
      scopeNote:
        'Berlaku untuk zat berfase larutan (aq) dan campuran gas (g). Zat padat murni (s) dan cairan murni (l) memiliki kerapatan tetap sehingga konsentrasinya konstan.',
    },
    mechanism: {
      heading: 'Mekanisme Pengaruh Berdasarkan Teori Tumbukan',
      summaryRule: 'Konsentrasi (M) ↑ → Kerapatan partikel ↑ → Frekuensi tumbukan total (Z) ↑ → Tumbukan efektif/detik ↑ → Laju (v) ↑',
      points: [
        'Menambah konsentrasi pereaksi berarti memasukkan lebih banyak partikel terlarut (atom, molekul, atau ion) ke dalam volume larutan yang tetap.',
        'Jarak rata-rata antarpartikel menjadi lebih sempit sehingga peluang partikel saling berpapasan dan bertumbukan per detik (frekuensi tumbukan total, Z) meningkat tajam.',
        'Meskipun energi kinetik rata-rata partikel dan energi aktivasi (Ea) tetap tidak berubah pada suhu konstan, kenaikan frekuensi tumbukan total menyebabkan jumlah tumbukan efektif per satuan waktu ikut meningkat.',
      ],
      cautionNote:
        'Peningkatan konsentrasi tidak memperbanyak hasil maksimum produk jika pereaksi lain menjadi pereaksi pembatas; konsentrasi hanya mempercepat pencapaian jumlah produk tersebut (detail kuantitatif orde reaksi dipelajari pada Bab 4).',
    },
    phenomenon: {
      icon: '🧽',
      title: 'Pembersihan Kerak Kapur Ketel dengan Cuka Konsentrasi 5% vs 25%',
      reactionEquation: 'CaCO₃(s) + 2 CH₃COOH(aq) → Ca(CH₃COO)₂(aq) + H₂O(l) + CO₂(g)↑',
      description:
        'Kerak putih kalsium karbonat (CaCO₃) di dasar ketel air lebih cepat larut ketika direndam dalam cuka dapur pekat (25%) dibandingkan cuka meja encer (5%) pada volume dan suhu ruangan yang sama.',
      collisionInsight:
        'Pada cuka 25%, jumlah molekul asam asetat terdisosiasi (ion H⁺) per mililiter larutan jauh lebih padat sehingga permukaan kerak CaCO₃ ditumbuk lebih sering setiap detiknya.',
    },
    experiment: {
      title: 'Laju Pelepasan Gas H₂ dari Reaksi Pita Magnesium dan Larutan HCl',
      reactionEquation: 'Mg(s) + 2 HCl(aq) → MgCl₂(aq) + H₂(g)↑',
      independentVar: 'Konsentrasi larutan HCl(aq): 0,5 M; 1,0 M; dan 2,0 M',
      dependentVar: 'Volume gas H₂(g) yang tertampung pada buret gas tiap selang waktu (mL/s)',
      controlVars: [
        'Massa dan ukuran pita Mg(s): 0,040 g (pereaksi pembatas)',
        'Volume larutan HCl(aq): 50,0 mL pada tiap percobaan',
        'Suhu sistem: 25 °C (298 K) dijaga konstan',
      ],
      observationSummary:
        'Kurva volume H₂ vs waktu paling curam pada HCl 2,0 M. Karena massa Mg(s) sama (0,040 g = 1,65 × 10⁻³ mol) dan HCl berlebih pada ketiga variasi, semua percobaan berhenti pada volume maksimum H₂ yang sama (≈ 40 mL pada 25 °C, 1 atm).',
    },
  },

  'sec-3-2': {
    id: 'sec-3-2',
    code: 'Subbab 3.2',
    title: 'Pengaruh Luas Permukaan terhadap Laju Reaksi',
    spark: {
      tag: 'Kontak Antarfasa Padatan–Fluida',
      title: 'Mengapa Gelondongan Kayu Sulit Menyala, Sedangkan Serpihan Kayu Tipis Terbakar Seketika?',
      description:
        'Dua tumpukan kayu dari jenis pohon dan massa total yang persis sama menunjukkan perilaku pembakaran yang kontras: kayu gelondongan utuh membara perlahan di sisi luarnya, sedangkan serutan kayu halus langsung berkobar hebat. Mengapa pembagian ukuran benda padat mengubah kecepatan reaksi secara drastis?',
    },
    definition: {
      heading: 'Pengertian Luas Permukaan Bidang Sentuh',
      text: 'Luas permukaan bidang sentuh adalah luas total sisi luar zat padat yang bersentuhan langsung dengan pereaksi fase cair, larutan, atau gas pada reaksi heterogen. Pada massa padatan yang sama, memperkecil ukuran partikel (dari bongkahan menjadi butiran lalu serbuk halus) akan memperbesar luas permukaan totalnya.',
      scopeNote:
        'Faktor ini berperan khusus pada reaksi heterogen yang melibatkan minimal satu pereaksi berfase padat (s) dengan pereaksi fluida (aq, l, atau g).',
    },
    mechanism: {
      heading: 'Mekanisme Pengaruh Berdasarkan Teori Tumbukan',
      summaryRule: 'Ukuran partikel padatan ↓ → Luas bidang sentuh ↑ → Sisi tumbukan terbuka ↑ → Frekuensi tumbukan antarfasa ↑ → Laju (v) ↑',
      points: [
        'Pada reaksi heterogen, partikel larutan atau gas hanya dapat menumbuk atom/ion padatan yang berada di lapisan permukaan terluar; partikel di bagian inti dalam padatan terhalang untuk bereaksi.',
        'Memecah satu bongkahan padat menjadi jutaan butiran serbuk menyingkap sisi-sisi dalam yang sebelumnya tertutup, sehingga jumlah titik kontak aktif yang siap ditumbuk melonjak drastis.',
        'Karena jumlah tumbukan antarfasa per satuan detik meningkat tajam tanpa mengubah suhu maupun energi aktivasi, laju pembentukan produk meningkat pesat.',
      ],
      cautionNote:
        'Memperhalus padatan menjadi serbuk tidak menambah jumlah mol pereaksi apabila massa totalnya sama, sehingga jumlah total produk di akhir reaksi tetap identik.',
    },
    phenomenon: {
      icon: '🪵',
      title: 'Pembakaran Serpihan Kayu vs Gelondongan Kayu Utuh',
      reactionEquation: '(C₆H₁₀O₅)ₙ(s) + 6n O₂(g) → 6n CO₂(g) + 5n H₂O(g)',
      description:
        'Saat menyalakan perapian atau tungku, kayu gelondongan dibelah menjadi bilah-bilah kecil dan serutan halus terlebih dahulu agar cepat menyala ketika terkena api dan oksigen udara.',
      collisionInsight:
        'Molekul O₂(g) di udara hanya bisa bertumbukan dengan rantai selulosa di permukaan kayu. Membelah kayu membuka permukaan kontak jauh lebih luas bagi tumbukan molekul oksigen.',
    },
    experiment: {
      title: 'Pelepasan Gas CO₂ dari Batu Pualam (CaCO₃) Bentuk Bongkahan, Butiran, dan Serbuk',
      reactionEquation: 'CaCO₃(s) + 2 HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)↑',
      independentVar: 'Ukuran partikel CaCO₃(s): bongkahan besar, butiran sedang, dan serbuk halus',
      dependentVar: 'Laju pengurangan massa gas CO₂(g) yang lepas per detik (g/s) di atas neraca digital',
      controlVars: [
        'Massa total CaCO₃(s): tepat 1,00 g (0,010 mol) di setiap wadah',
        'Konsentrasi & volume HCl(aq): 1,0 M sebanyak 50,0 mL',
        'Suhu sistem: 25 °C (298 K) tanpa pengadukan tambahan',
      ],
      observationSummary:
        'Serbuk halus CaCO₃(s) melepaskan gas CO₂(g) paling cepat pada detik-detik awal. Ketiga bentuk padatan akhirnya berhenti dengan total massa CO₂ yang hilang sama persis, yaitu 0,44 g (setara 0,010 mol CO₂).',
    },
  },

  'sec-3-3': {
    id: 'sec-3-3',
    code: 'Subbab 3.3',
    title: 'Pengaruh Suhu terhadap Laju Reaksi',
    spark: {
      tag: 'Energi Kinetik & Distribusi Energi',
      title: 'Mengapa Susu Segar Cepat Basi di Meja Dapur, tetapi Tahan Berhari-hari di Dalam Kulkas?',
      description:
        'Susu segar yang dibiarkan pada suhu ruang tropis (30 °C) segera menggumpal dan berbau asam dalam beberapa jam akibat aktivitas reaksi biokimia bakteri. Ketika disimpan di lemari pendingin (4 °C), reaksi penguraian tersebut melambat drastis. Apa yang berubah pada energi partikel saat suhu dinaikkan atau diturunkan?',
    },
    definition: {
      heading: 'Pengertian Suhu dalam Kinetika Kimia',
      text: 'Suhu mutlak (T, dalam Kelvin) adalah ukuran langsung dari energi kinetik rata-rata partikel dalam suatu sistem reaksi (Ek rata-rata ∝ T). Perubahan suhu memengaruhi hampir seluruh jenis reaksi kimia, baik reaksi eksoterm maupun reaksi endoterm.',
      scopeNote:
        'Kenaikan suhu meningkatkan laju reaksi maju (dan juga reaksi balik pada reaksi reversibel), umumnya secara tajam bahkan untuk kenaikan suhu beberapa derajat saja.',
    },
    mechanism: {
      heading: 'Mekanisme Pengaruh Berdasarkan Teori Tumbukan & Kurva Maxwell–Boltzmann',
      summaryRule: 'Suhu (T) ↑ → Ek rata-rata ↑ → Kurva Maxwell–Boltzmann bergeser ke kanan → Fraksi partikel (E ≥ Ea) ↑ tajam → Laju (v) ↑',
      points: [
        'Gerak partikel lebih cepat: Kenaikan suhu menaikkan kelajuan rata-rata partikel sehingga frekuensi tumbukan total per detik (Z) sedikit meningkat.',
        'Faktor dominan (Distribusi Maxwell–Boltzmann): Puncak kurva distribusi energi kinetik bergeser ke arah energi lebih tinggi dan sedikit melandai, sehingga luas area di bawah kurva yang melampaui garis Energi Aktivasi (E ≥ Ea) melonjak drastis.',
        'Ketinggian bukit Ea tetap: Suhu tidak menurunkan nilai Energi Aktivasi (Ea) reaksi; suhulah yang memampukan jauh lebih banyak partikel mendaki bukit Ea yang sama.',
      ],
      cautionNote:
        'Aturan empiris bahwa "kenaikan suhu 10 °C melipatgandakan laju reaksi sekitar 2–3 kali" hanyalah perkiraan kasar untuk sebagian reaksi di sekitar suhu ruang, bukan hukum fisika universal; faktor pengali sebenarnya bergantung pada besar nilai Ea masing-masing reaksi.',
    },
    phenomenon: {
      icon: '🥛',
      title: 'Pengawetan Susu & Adonan Ragi pada Suhu Berbeda',
      reactionEquation: 'C₁₂H₂₂O₁₁(aq) + H₂O(l) → 4 CH₃CH(OH)COOH(aq)  [fermentasi laktat]',
      description:
        'Penyimpanan susu pada suhu 4 °C menekan kelajuan reaksi enzimatis bakteri pengubah laktosa menjadi asam laktat sehingga pH susu tidak cepat turun dan protein kasein tidak segera menggumpal.',
      collisionInsight:
        'Pada suhu rendah (4 °C), sebagian besar molekul reaktan memiliki energi kinetik jauh di bawah ambang Ea reaksi biokimia sehingga hampir seluruh tumbukan bersifat tidak efektif.',
    },
    experiment: {
      title: 'Pengaruh Suhu terhadap Waktu Kekeruhan Reaksi Natrium Tiosulfat dan HCl',
      reactionEquation: 'Na₂S₂O₃(aq) + 2 HCl(aq) → 2 NaCl(aq) + H₂O(l) + SO₂(g) + S(s)↓',
      independentVar: 'Suhu campuran reaksi: 25 °C (298 K); 35 °C (308 K); 45 °C (318 K); dan 55 °C (328 K)',
      dependentVar: 'Waktu reaksi (t) hingga tanda silang hitam tertutup endapan koloid S(s); laju relatif v ∝ 1/t',
      controlVars: [
        '25,0 mL larutan Na₂S₂O₃(aq) 0,10 M',
        '25,0 mL larutan HCl(aq) 1,0 M',
        'Diameter gelas kimia dan ketebalan tanda silang acuan identik',
      ],
      observationSummary:
        'Dengan Ea ≈ 52 kJ/mol, waktu hilangnya tanda silang memendek tajam dari ±64 s (25 °C) menjadi ±32 s (35 °C), ±17 s (45 °C), hingga ±9,5 s (55 °C).',
      safetyNote:
        'Reaksi ini melepaskan gas belerang dioksida (SO₂) yang berbau tajam dan mengiritasi saluran pernapasan; eksperimen wajib dilakukan di lemari asam atau ruang berventilasi baik.',
    },
  },

  'sec-3-4': {
    id: 'sec-3-4',
    code: 'Subbab 3.4',
    title: 'Pengaruh Katalis terhadap Laju Reaksi',
    spark: {
      tag: 'Rute Alternatif Berenergi Rendah',
      title: 'Bagaimana Tubuh Manusia Mencerna Karbohidrat dalam Hitungan Menit pada Suhu 37 °C?',
      description:
        'Di laboratorium tanpa bantuan zat tambahan, pemecahan pati menjadi glukosa memerlukan pemanasan asam kuat pada suhu mendidih berjam-jam. Namun, enzim amilase di dalam air liur mampu mempercepat reaksi yang sama pada suhu tubuh 37 °C saja. Bagaimana katalis bekerja tanpa mengubah hasil maupun suhu reaksi?',
    },
    definition: {
      heading: 'Pengertian Katalis',
      text: 'Katalis adalah zat yang ditambahkan ke dalam sistem reaksi untuk mempercepat laju reaksi melalui jalur mekanisme alternatif dengan energi aktivasi lebih rendah, serta didapatkan kembali dalam bentuk kimia dan jumlah massa yang utuh di akhir reaksi.',
      scopeNote:
        'Dibedakan menjadi katalis homogen (satu fase dengan pereaksi, misalnya ion Fe³⁺(aq) atau enzim terlarut) dan katalis heterogen (berbeda fase dengan pereaksi, misalnya padatan MnO₂ atau logam Pt/Pd/Rh).',
    },
    mechanism: {
      heading: 'Mekanisme Pengaruh Berdasarkan Teori Tumbukan & Diagram Energi',
      summaryRule: 'Katalis ditambahkan → Jalur mekanisme baru terbentuk → Ea_katalis < Ea_tanpa katalis → Fraksi partikel (E ≥ Ea_katalis) ↑ → Laju (v) ↑',
      points: [
        'Katalis ikut bereaksi sementara pada tahap awal membentuk spesies antara (intermediet), lalu dilepaskan kembali secara utuh pada tahap akhir sehingga tidak terkonsumsi secara permanen.',
        'Jalur reaksi baru ini memiliki puncak energi kompleks teraktivasi yang lebih rendah (Ea,katalis < Ea,awal). Akibatnya, pada suhu yang sama, jauh lebih banyak partikel reaktan yang memenuhi syarat energi minimal tumbukan efektif.',
        'Katalis TIDAK mengubah tingkat energi awal pereaksi maupun tingkat energi akhir produk, sehingga perubahan entalpi reaksi (ΔH) tetap bernilai sama persis.',
      ],
      cautionNote:
        'Sebaliknya, zat yang memperlambat reaksi (dengan menaikkan hambatan energi atau memblokir situs aktif/radikal bebas) disebut inhibitor, bukan katalis negatif.',
    },
    phenomenon: {
      icon: '🚗',
      title: 'Konverter Katalitik (Pt/Pd/Rh) pada Knalpot Kendaraan Bermotor',
      reactionEquation: '2 CO(g) + 2 NO(g)  —[Pt/Pd/Rh]→  2 CO₂(g) + N₂(g)',
      description:
        'Gas buang beracun karbon monoksida (CO) dan nitrogen monoksida (NO) sulit bereaksi langsung di udara biasa. Di dalam konverter katalitik berlapis logam platina–paladium–rodium, kedua gas teradsorpsi pada permukaan logam dan cepat berubah menjadi CO₂ dan N₂ yang jauh lebih aman.',
      collisionInsight:
        'Permukaan situs aktif logam katalis melemahkan ikatan kovalen pada molekul gas yang teradsorpsi dan menata orientasi tumbukannya sehingga Ea turun drastis.',
    },
    experiment: {
      title: 'Penguraian Hidrogen Peroksida (H₂O₂) dengan dan tanpa Katalis MnO₂(s)',
      reactionEquation: '2 H₂O₂(aq)  —[MnO₂(s)]→  2 H₂O(l) + O₂(g)↑',
      independentVar: 'Keberadaan katalis: Tanpa katalis vs Dengan serbuk katalis MnO₂(s) (0,20 g)',
      dependentVar: 'Kecepatan pembentukan gelembung gas O₂(g) dan waktu penguraian sempurna',
      controlVars: [
        'Konsentrasi dan volume H₂O₂(aq): 3% sebanyak 50,0 mL',
        'Suhu awal larutan: 25 °C (298 K)',
        'Tekanan udara luar: 1 atm',
      ],
      observationSummary:
        'Tanpa katalis, penguraian H₂O₂ 3% hampir tidak tampak (gelembung muncul sangat lambat). Saat MnO₂(s) ditambahkan, gas O₂ segera membuih deras. Setelah reaksi selesai dan disaring, massa padatan hitam MnO₂ yang tertinggal tetap 0,20 g.',
    },
  },

  'sec-3-5': {
    id: 'sec-3-5',
    code: 'Subbab 3.5',
    title: 'Pengaruh Tekanan terhadap Laju Reaksi',
    spark: {
      tag: 'Kompresi Ruang Partikel Gas',
      title: 'Mengapa Reaktor Sintesis Amonia Dijalankan pada Tekanan Ratusan Atmosfer?',
      description:
        'Gas nitrogen dan gas hidrogen sangat sulit bereaksi di ruang terbuka bertekanan 1 atm. Dalam industri pupuk, campuran gas tersebut dipampatkan ke dalam reaktor baja bertekanan 150–300 atm. Mengapa pemampatan ruang gas mempercepat laju pembentukan amonia?',
    },
    definition: {
      heading: 'Pengertian Tekanan pada Sistem Reaksi Gas',
      text: 'Tekanan gas (P) timbul akibat tumbukan molekul-molekul gas terhadap dinding wadahnya. Menurut persamaan gas ideal (P · V = n · R · T, atau P = (n/V) · R · T = M · R · T), pada suhu tetap, menaikkan tekanan gas dengan memperkecil volume wadah berbanding lurus dengan peningkatan konsentrasi molar gas (n/V).',
      scopeNote:
        'Faktor tekanan hanya berpengaruh signifikan pada reaksi yang melibatkan pereaksi berfase gas (g), karena jarak antarmolekul gas sangat renggang dan mudah dimampatkan. Reaksi yang hanya melibatkan padatan dan larutan praktis tidak terpengaruh oleh perubahan tekanan.',
    },
    mechanism: {
      heading: 'Mekanisme Pengaruh Berdasarkan Teori Tumbukan',
      summaryRule: 'Volume wadah gas ↓ → Tekanan parsial pereaksi (P) ↑ → Konsentrasi gas (n/V) ↑ → Frekuensi tumbukan (Z) ↑ → Laju (v) ↑',
      points: [
        'Ketika piston menekan sistem gas ke volume yang lebih kecil (pada jumlah mol n dan suhu T tetap), molekul-molekul gas pereaksi dipaksa berkumpul dalam ruang yang lebih sempit.',
        'Kerapatan molekul gas (konsentrasi molar n/V) dan tekanan parsial masing-masing pereaksi gas meningkat sebanding dengan penurunan volume.',
        'Jarak antarpartikel gas memendek sehingga frekuensi tumbukan total maupun tumbukan efektif antarmolekul pereaksi gas melonjak tajam.',
      ],
      cautionNote:
        'Poin kritis ilmiah: Jika tekanan total dinaikkan dengan cara menyuntikkan gas inert (seperti He atau Ar) pada VOLUME WADAH TETAP, konsentrasi dan tekanan parsial pereaksi gas tidak berubah sehingga laju reaksi TIDAK berubah!',
    },
    phenomenon: {
      icon: '🏭',
      title: 'Proses Haber–Bosch pada Industri Pupuk Amonia',
      reactionEquation: 'N₂(g) + 3 H₂(g) ⇌ 2 NH₃(g)',
      description:
        'Pabrik amonia mengompresi gas N₂ dan H₂ menggunakan kompresor bertekanan tinggi (150–300 atm) selain menggunakan katalis besi dan pemanasan terukur agar molekul N₂ dan H₂ bertumbukan cukup sering untuk memproduksi amonia secara ekonomis.',
      collisionInsight:
        'Kompresi menaikkan kerapatan molekul N₂ dan H₂ per liter reaktor secara drastis, memperbesar peluang tumbukan efektif antarmolekul gas yang berikatan kovalen kuat (N≡N).',
    },
    experiment: {
      title: 'Simulasi Kompresi Silinder Piston pada Reaksi Gas NO dan O₂',
      reactionEquation: '2 NO(g) + O₂(g) → 2 NO₂(g)',
      independentVar: 'Volume silinder piston / tekanan sistem: 4,0 L (1,0 atm); 2,0 L (2,0 atm); 1,0 L (4,0 atm); serta uji kontrol gas inert He(g) pada V tetap 4,0 L',
      dependentVar: 'Frekuensi tumbukan antarmolekul NO–O₂ per detik dan laju pembentukan warna cokelat gas NO₂(g)',
      controlVars: [
        'Jumlah mol awal gas pereaksi NO(g) dan O₂(g) identik',
        'Suhu sistem dijaga konstan pada T = 300 K (27 °C)',
        'Energi aktivasi dan tidak ada tambahan katalis',
      ],
      observationSummary:
        'Saat volume diperkecil setengahnya (4,0 L → 2,0 L), konsentrasi NO dan O₂ masing-masing naik 2× sehingga frekuensi tumbukan antarpereaksi meningkat 4× lipat. Sebaliknya, penambahan gas inert He(g) pada volume tetap 4,0 L menaikkan tekanan total ke 2,0 atm tanpa mengubah frekuensi tumbukan antara NO dan O₂.',
    },
  },
};

// ================= RANGKUMAN KESELURUHAN BAB 3 (TUNGGAL DI AKHIR SUBBAB 3.5) =================
export interface Bab3SummaryPillar {
  id: string;
  icon: string;
  factor: string;
  phaseScope: string;
  collisionMechanism: string;
  eaAndDeltaH: string;
}

export const BAB_3_SUMMARY_PILLARS: Bab3SummaryPillar[] = [
  {
    id: 'sum-1',
    icon: '🧪',
    factor: '3.1 Konsentrasi',
    phaseScope: 'Larutan (aq) & Gas (g)',
    collisionMechanism: 'Menambah jumlah partikel per liter larutan/wadah → jarak antarpartikel memendek → frekuensi tumbukan total & efektif per detik meningkat.',
    eaAndDeltaH: 'Ea tetap • ΔH tetap',
  },
  {
    id: 'sum-2',
    icon: '🧱',
    factor: '3.2 Luas Permukaan',
    phaseScope: 'Reaksi heterogen melibatkan Padatan (s)',
    collisionMechanism: 'Memperkecil ukuran padatan (bongkahan → serbuk) membuka sisi kontak aktif terluar → frekuensi tumbukan partikel fluida ke permukaan padatan meningkat.',
    eaAndDeltaH: 'Ea tetap • ΔH tetap',
  },
  {
    id: 'sum-3',
    icon: '🌡️',
    factor: '3.3 Suhu',
    phaseScope: 'Semua fase reaksi kimia',
    collisionMechanism: 'Menaikkan energi kinetik rata-rata partikel → kurva Maxwell–Boltzmann bergeser ke kanan → fraksi partikel berenergi E ≥ Ea melonjak tajam.',
    eaAndDeltaH: 'Ea tetap • ΔH tetap',
  },
  {
    id: 'sum-4',
    icon: '⚡',
    factor: '3.4 Katalis',
    phaseScope: 'Homogen & Heterogen (Biokatalis/Anorganik)',
    collisionMechanism: 'Menyediakan rute reaksi alternatif berenergi aktivasi lebih rendah (Ea_katalis < Ea_awal) dan beregenerasi utuh di akhir → lebih banyak partikel melewati ambang pada T tetap.',
    eaAndDeltaH: 'Ea turun • ΔH tetap',
  },
  {
    id: 'sum-5',
    icon: '💨',
    factor: '3.5 Tekanan',
    phaseScope: 'Pereaksi berfase Gas (g)',
    collisionMechanism: 'Memperkecil volume wadah pada T tetap menaikkan konsentrasi molar gas (n/V) & tekanan parsial → frekuensi tumbukan gas meningkat. (Gas inert pada V tetap tidak mengubah laju).',
    eaAndDeltaH: 'Ea tetap • ΔH tetap',
  },
];

// ================= BANK SOAL EVALUASI FORMATIF BAB 3 (10 SOAL FENOMENA BARU) =================
export interface Bab3QuestionOption {
  id: string;
  text: string;
}

export interface Bab3QuizQuestion {
  id: number;
  subbabRef: string;
  cognitiveLevel: 'Pemahaman (C2)' | 'Penerapan (C3)' | 'Analisis (C4)';
  question: string;
  options: Bab3QuestionOption[];
  correctOptionId: string;
  explanation: string;
}

export interface ShuffledQuizQuestion extends Omit<Bab3QuizQuestion, 'options'> {
  shuffledOptions: { id: string; key: string; text: string }[];
  correctDisplayKey: string;
}

export const CHAPTER_3_QUIZ_BANK: Bab3QuizQuestion[] = [
  {
    id: 1,
    subbabRef: '3.1 Konsentrasi',
    cognitiveLevel: 'Pemahaman (C2)',
    question:
      'Seorang siswa mereaksikan 0,56 g serbuk besi (Fe, Ar = 56 g/mol; tepat 0,010 mol) ke dalam dua labu berbeda pada suhu tetap 25 °C:\n• Labu I: 50 mL larutan HBr(aq) 0,5 M (0,025 mol HBr)\n• Labu II: 50 mL larutan HBr(aq) 2,0 M (0,100 mol HBr)\nPersamaan reaksi: Fe(s) + 2 HBr(aq) → FeBr₂(aq) + H₂(g)↑.\nMengapa laju awal terbentuknya gas H₂ pada Labu II jauh lebih cepat, namun volume total gas H₂ di akhir reaksi pada kedua labu sama?',
    options: [
      {
        id: '1a',
        text: 'Labu II memiliki kerapatan ion H⁺(aq) empat kali lebih padat sehingga frekuensi tumbukan terhadap Fe lebih tinggi; namun karena Fe habis terlebih dahulu sebagai pereaksi pembatas dengan jumlah mol sama (0,010 mol), gas H₂ total yang dihasilkan tetap identik.',
      },
      {
        id: '1b',
        text: 'Konsentrasi HBr 2,0 M menurunkan energi aktivasi reaksi menjadi seperempatnya, sedangkan jumlah gas H₂ hanya ditentukan oleh suhu ruangan.',
      },
      {
        id: '1c',
        text: 'Ion H⁺ pada Labu II bergerak empat kali lebih cepat karena konsentrasinya tinggi, lalu reaksi berhenti karena volume labu sudah penuh gas.',
      },
      {
        id: '1d',
        text: 'Pada Labu II, asam bromida berfungsi sebagai katalis yang ikut mempercepat reaksi tetapi tidak menghasilkan tambahan gas H₂.',
      },
    ],
    correctOptionId: '1a',
    explanation:
      'Konsentrasi HBr yang lebih tinggi (2,0 M vs 0,5 M) meningkatkan jumlah ion H⁺(aq) per satuan volume larutan sehingga frekuensi tumbukan antara ion H⁺ dan permukaan Fe(s) melonjak (laju awal lebih cepat). Karena Fe sebanyak 0,010 mol membutuhkan 0,020 mol HBr dan kedua labu menyediakan HBr berlebih (0,025 mol dan 0,100 mol), Fe menjadi pereaksi pembatas pada keduanya sehingga mol H₂ akhir sama-sama 0,010 mol.',
  },
  {
    id: 2,
    subbabRef: '3.1 Konsentrasi',
    cognitiveLevel: 'Analisis (C4)',
    question:
      'Dalam reaksi pelunturan warna ungu ion permanganat oleh asam oksalat dalam suasana asam:\n2 MnO₄⁻(aq) + 5 H₂C₂O₄(aq) + 6 H⁺(aq) → 2 Mn²⁺(aq) + 10 CO₂(g) + 8 H₂O(l)\nSeorang peneliti mencatat waktu hingga warna ungu hilang sempurna pada suhu tetap 30 °C dengan volume total campuran 40 mL:\n• Uji 1: [MnO₄⁻] = 0,01 M; [H₂C₂O₄] = 0,10 M → waktu = 80 detik\n• Uji 2: [MnO₄⁻] = 0,01 M; [H₂C₂O₄] = 0,20 M → waktu = 40 detik\n• Uji 3: [MnO₄⁻] = 0,01 M; [H₂C₂O₄] = 0,40 M → waktu = 20 detik\nManakah analisis yang paling tepat berdasarkan data tersebut?',
    options: [
      {
        id: '2a',
        text: 'Variabel bebasnya adalah [H₂C₂O₄], dan setiap penggandaan konsentrasi asam oksalat meningkatkan laju reaksi (1/t) sebesar dua kali lipat akibat meningkatnya frekuensi tumbukan antarmolekul pereaksi.',
      },
      {
        id: '2b',
        text: 'Variabel bebasnya adalah suhu reaksi, dan laju reaksi menurun setengahnya karena waktu yang dibutuhkan berkurang dari 80 s menjadi 40 s.',
      },
      {
        id: '2c',
        text: 'Laju reaksi pada Uji 1 lebih cepat daripada Uji 3 karena waktu pengamatannya paling lama (80 detik).',
      },
      {
        id: '2d',
        text: 'Data tersebut tidak sah karena konsentrasi MnO₄⁻ dan H₂C₂O₄ diubah secara bersamaan pada setiap uji.',
      },
    ],
    correctOptionId: '2a',
    explanation:
      'Dalam ketiga uji, [MnO₄⁻], volume total, dan suhu (30 °C) dijaga konstan sebagai variabel kontrol, sedangkan [H₂C₂O₄] diubah sebagai variabel bebas (0,10 M → 0,20 M → 0,40 M). Karena laju berbanding terbalik dengan waktu (v ∝ 1/t), saat [H₂C₂O₄] naik 2×, waktu reaksi memendek menjadi ½ kali (laju naik 2×) akibat peningkatan kerapatan partikel pereaksi.',
  },
  {
    id: 3,
    subbabRef: '3.2 Luas Permukaan',
    cognitiveLevel: 'Penerapan (C3)',
    question:
      'Di pabrik penggilingan gandum, tumpukan tepung terigu padat di dalam karung hanya hangus di lapisan luar jika tersulut api. Sebaliknya, tepung terigu yang beterbangan membentuk awan debu halus di udara ruang silo dapat memicu ledakan hebat seketika saat terkena percikan listrik kecil. Penjelasan ilmiah yang paling tepat untuk fenomena "ledakan debu" ini adalah...',
    options: [
      {
        id: '3a',
        text: 'Partikel tepung yang terdispersi sebagai debu halus memiliki luas permukaan kontak total dengan gas oksigen (O₂) yang sangat besar sehingga reaksi pembakaran berlangsung serentak dengan laju sangat tinggi.',
      },
      {
        id: '3b',
        text: 'Ketika tepung melayang di udara, rumus kimia patinya berubah menjadi gas hidrogen yang mudah meledak.',
      },
      {
        id: '3c',
        text: 'Awan debu tepung berfungsi menurunkan suhu kamar ruangan sehingga molekul oksigen bergerak lebih rapat.',
      },
      {
        id: '3d',
        text: 'Percikan listrik pada silo berperan sebagai katalis permanen yang menurunkan entalpi pembakaran tepung.',
      },
    ],
    correctOptionId: '3a',
    explanation:
      'Reaksi pembakaran tepung merupakan reaksi heterogen antara padatan organik dan gas O₂(g). Pada karung padat, hanya permukaan terluar yang bersentuhan dengan O₂. Saat tepung tersuspensi sebagai partikel mikroskopis di udara, luas permukaan bidang sentuh antarfasa meningkat ribuan kali lipat sehingga tumbukan dengan O₂ terjadi serentak dan memicu pembakaran berkecepatan eksplosif.',
  },
  {
    id: 4,
    subbabRef: '3.2 Luas Permukaan',
    cognitiveLevel: 'Analisis (C4)',
    question:
      'Tablet antasida mengandung magnesium hidroksida [Mg(OH)₂(s)] yang menetralkan kelebihan asam lambung menurut persamaan:\nMg(OH)₂(s) + 2 HCl(aq) → MgCl₂(aq) + 2 H₂O(l)\nPada uji laboratorium bersuhu 37 °C menggunakan 50 mL larutan HCl 0,10 M berlebih:\n• Percobaan A: 1 tablet Mg(OH)₂ utuh (0,29 g) dimasukkan ke dalam gelas.\n• Percobaan B: 1 tablet Mg(OH)₂ identik (0,29 g) digerus menjadi serbuk halus lalu dimasukkan ke dalam gelas.\nBagaimanakah perbandingan kurva perubahan pH larutan terhadap waktu untuk kedua percobaan tersebut?',
    options: [
      {
        id: '4a',
        text: 'Kurva pH Percobaan B menanjak jauh lebih curam pada menit-menit awal dan lebih cepat mencapai titik jenuh, namun nilai pH akhir kedua percobaan sama karena jumlah mol Mg(OH)₂ yang bereaksi identik.',
      },
      {
        id: '4b',
        text: 'Kurva pH Percobaan B selalu berada di atas dan berakhir pada pH jauh lebih tinggi daripada Percobaan A karena serbuk memiliki massa aktif lebih besar.',
      },
      {
        id: '4c',
        text: 'Kurva pH Percobaan A dan B berimpit sempurna sejak detik awal karena suhu dan konsentrasi HCl keduanya sama.',
      },
      {
        id: '4d',
        text: 'Percobaan A berakhir lebih cepat karena tablet utuh langsung tenggelam ke dasar wadah sehingga seluruh bagiannya bereaksi sekaligus.',
      },
    ],
    correctOptionId: '4a',
    explanation:
      'Menggerus tablet menjadi serbuk memperbesar luas permukaan sentuh Mg(OH)₂(s) terhadap ion H⁺(aq) dari HCl, sehingga laju netralisasi (kenaikan pH per detik) di awal jauh lebih cepat. Namun, massa tablet sama-sama 0,29 g (0,005 mol Mg(OH)₂), sehingga jumlah total H⁺ yang dinetralkan dan pH akhir larutan pada kedua percobaan identik.',
  },
  {
    id: 5,
    subbabRef: '3.3 Suhu',
    cognitiveLevel: 'Pemahaman (C2)',
    question:
      'Dua buah tongkat cahaya (glow stick) yang identik diaktifkan bersamaan. Tongkat P direndam di air es bersuhu 5 °C, sedangkan Tongkat Q direndam di air hangat bersuhu 50 °C. Tongkat Q memancarkan cahaya jauh lebih terang tetapi lebih cepat padam dibandingkan Tongkat P. Berdasarkan distribusi energi kinetik Maxwell–Boltzmann, alasan yang tepat adalah...',
    options: [
      {
        id: '5a',
        text: 'Pada suhu 50 °C, kurva distribusi energi bergeser ke kanan sehingga fraksi molekul dengan energi kinetik E ≥ Ea jauh lebih besar dibandingkan pada suhu 5 °C, sementara nilai Ea reaksi tetap sama.',
      },
      {
        id: '5b',
        text: 'Air hangat 50 °C menurunkan nilai energi aktivasi (Ea) reaksi oksidasi di dalam tongkat cahaya hingga mendekati nol.',
      },
      {
        id: '5c',
        text: 'Pada suhu 5 °C, molekul pereaksi di dalam Tongkat P berhenti bergerak total sehingga tidak terjadi tumbukan sama sekali.',
      },
      {
        id: '5d',
        text: 'Suhu 50 °C menambah jumlah mol pereaksi di dalam tabung plastik Tongkat Q sehingga cahayanya lebih terang.',
      },
    ],
    correctOptionId: '5a',
    explanation:
      'Suhu tidak mengubah bukit energi aktivasi (Ea) maupun jumlah mol pereaksi di dalam glow stick yang tersegel. Kenaikan suhu dari 5 °C ke 50 °C menggeser kurva distribusi energi Maxwell–Boltzmann ke kanan sehingga persentase molekul yang memiliki energi kinetik ≥ Ea meningkat tajam. Akibatnya, reaksi kemiluminesensi berjalan jauh lebih cepat (lebih terang) dan pereaksi lebih cepat habis.',
  },
  {
    id: 6,
    subbabRef: '3.3 Suhu',
    cognitiveLevel: 'Analisis (C4)',
    question:
      'Reaksi penyabunan (saponifikasi) etil asetat oleh basa kuat:\nCH₃COOC₂H₅(aq) + NaOH(aq) → CH₃COONa(aq) + C₂H₅OH(aq)\ndiamati dengan konsentrasi awal reaktan yang identik pada dua suhu berbeda:\n• Pada T₁ = 20 °C, reaksi tuntas dalam waktu 120 detik.\n• Pada T₂ = 40 °C, reaksi tuntas dalam waktu 30 detik.\nManakah kesimpulan analisis kinetika yang BENAR dari data tersebut?',
    options: [
      {
        id: '6a',
        text: 'Laju reaksi pada 40 °C meningkat menjadi 4 kali laju pada 20 °C terutama karena proporsi partikel berenergi ≥ Ea melonjak tajam, bukan semata-mata karena frekuensi tumbukan total naik.',
      },
      {
        id: '6b',
        text: 'Energi aktivasi (Ea) pada suhu 40 °C berkurang menjadi seperempat dari nilai Ea pada suhu 20 °C.',
      },
      {
        id: '6c',
        text: 'Kelajuan rata-rata gerak molekul pada 40 °C (313 K) menjadi 4 kali lipat kelajuan pada 20 °C (293 K), sehingga laju langsung naik 4 kali.',
      },
      {
        id: '6d',
        text: 'Perubahan entalpi reaksi (ΔH) menjadi lebih negatif pada suhu 40 °C sehingga produk terbentuk empat kali lebih banyak.',
      },
    ],
    correctOptionId: '6a',
    explanation:
      'Perbandingan laju v₂ / v₁ = t₁ / t₂ = 120 s / 30 s = 4 kali. Padahal jika dihitung dari suhu mutlak (293 K → 313 K), kelajuan rata-rata partikel (∝ √T) dan frekuensi tumbukan hanya naik sekitar 3–7%, jauh dari 400%! Lonjakan laju 4 kali lipat tersebut terutama disebabkan oleh kenaikan eksponensial fraksi molekul yang energinya melampaui Ea (yang nilainya tetap).',
  },
  {
    id: 7,
    subbabRef: '3.4 Katalis',
    cognitiveLevel: 'Analisis (C4)',
    question:
      'Pada proses industri margarin, hidrogenasi gas etena dengan katalis logam nikel:\nC₂H₄(g) + H₂(g) —[Ni(s)]→ C₂H₆(g)\nmemiliki data energi potensial relatif sebagai berikut:\n• Energi pereaksi (C₂H₄ + H₂) = 180 kJ/mol\n• Puncak kompleks teraktivasi tanpa katalis = 285 kJ/mol\n• Puncak tertinggi jalur dengan katalis Ni(s) = 225 kJ/mol\n• Energi produk (C₂H₆) = 43 kJ/mol\nBerapakah besar penurunan energi aktivasi oleh katalis Ni(s) dan nilai perubahan entalpi reaksi (ΔH)?',
    options: [
      {
        id: '7a',
        text: 'Energi aktivasi turun sebesar 60 kJ/mol (dari 105 menjadi 45 kJ/mol), sedangkan ΔH tetap bernilai −137 kJ/mol baik dengan maupun tanpa katalis.',
      },
      {
        id: '7b',
        text: 'Energi aktivasi turun sebesar 60 kJ/mol dan ΔH ikut berubah dari −137 kJ/mol menjadi −77 kJ/mol.',
      },
      {
        id: '7c',
        text: 'Energi aktivasi dengan katalis adalah 225 kJ/mol dan ΔH reaksi bernilai +137 kJ/mol (endoterm).',
      },
      {
        id: '7d',
        text: 'Katalis Ni(s) menurunkan energi produk C₂H₆ sebesar 60 kJ/mol sehingga reaksi melepaskan kalor lebih banyak.',
      },
    ],
    correctOptionId: '7a',
    explanation:
      'Perhitungan diagram energi:\n1. Ea tanpa katalis = 285 − 180 = 105 kJ/mol.\n2. Ea dengan katalis Ni(s) = 225 − 180 = 45 kJ/mol.\n3. Penurunan Ea = 105 − 45 = 60 kJ/mol.\n4. Perubahan entalpi (ΔH) = E_produk − E_pereaksi = 43 − 180 = −137 kJ/mol. Katalis hanya menurunkan bukit transisi Ea dan tidak mengubah tingkat energi pereaksi maupun produk, sehingga ΔH konstan.',
  },
  {
    id: 8,
    subbabRef: '3.4 Katalis',
    cognitiveLevel: 'Penerapan (C3)',
    question:
      'Perendaman daging sapi dengan parutan buah nanas segar membuat serat daging menjadi empuk dalam waktu singkat pada suhu ruang (28 °C) karena adanya enzim bromelain yang mempercepat hidrolisis ikatan peptida protein kolagen. Pernyataan manakah yang tepat menggambarkan peran enzim bromelain dalam proses tersebut?',
    options: [
      {
        id: '8a',
        text: 'Enzim bromelain bekerja sebagai biokatalis yang menyediakan jalur hidrolisis berenergi aktivasi lebih rendah sehingga reaksi berlangsung cepat pada suhu ruang tanpa enzim itu sendiri habis terurai menjadi produk.',
      },
      {
        id: '8b',
        text: 'Enzim bromelain memanaskan serat daging hingga 100 °C secara lokal agar protein terputus dengan cepat.',
      },
      {
        id: '8c',
        text: 'Enzim bromelain berubah secara permanen menjadi asam amino penyusun daging agar reaksi hidrolisis berhenti.',
      },
      {
        id: '8d',
        text: 'Enzim bromelain menggeser perubahan entalpi reaksi dari endoterm menjadi eksoterm.',
      },
    ],
    correctOptionId: '8a',
    explanation:
      'Enzim adalah biokatalis protein yang sangat spesifik. Dengan membentuk kompleks enzim-substrat sementara, bromelain membuka rute reaksi alternatif yang memiliki Ea jauh lebih rendah, sehingga pemutusan ikatan peptida dapat terjadi cepat pada suhu ruang 28 °C dan enzim dilepaskan kembali dalam bentuk utuh setelah tiap siklus katalitik.',
  },
  {
    id: 9,
    subbabRef: '3.5 Tekanan',
    cognitiveLevel: 'Penerapan (C3)',
    question:
      'Pada pabrik petrokimia, sintesis metanol dijalankan dari campuran gas karbon monoksida dan hidrogen:\nCO(g) + 2 H₂(g) ⇌ CH₃OH(g)\ndi dalam reaktor tertutup yang dikompresi dari tekanan 20 atm menjadi 100 atm pada suhu dijaga konstan. Mengapa peningkatan tekanan melalui kompresi tersebut mempercepat laju reaksi pembentukan metanol?',
    options: [
      {
        id: '9a',
        text: 'Kompresi memperkecil volume ruang bagi sejumlah mol gas CO dan H₂ yang sama sehingga konsentrasi molar gas (n/V) meningkat 5 kali lipat dan frekuensi tumbukan antarmolekul gas melonjak tajam.',
      },
      {
        id: '9b',
        text: 'Tekanan tinggi 100 atm secara langsung mengubah gas CO dan H₂ menjadi katalis padat di dalam reaktor.',
      },
      {
        id: '9c',
        text: 'Kenaikan tekanan pada suhu tetap meningkatkan energi kinetik rata-rata molekul gas lima kali lebih besar.',
      },
      {
        id: '9d',
        text: 'Kompresi menurunkan nilai energi aktivasi (Ea) pembentukan ikatan pada CH₃OH(g).',
      },
    ],
    correctOptionId: '9a',
    explanation:
      'Sesuai hukum gas ideal P = (n/V)RT = MRT, pada suhu T tetap, menaikkan tekanan dari 20 atm ke 100 atm melalui kompresi volume berarti memperbesar konsentrasi molar gas CO dan H₂ lima kali lipat. Partikel-partikel gas menjadi jauh lebih rapat sehingga frekuensi tumbukan efektif per detik meningkat tajam (sementara Ek rata-rata dan Ea tidak berubah karena suhu konstan).',
  },
  {
    id: 10,
    subbabRef: '3.5 Tekanan',
    cognitiveLevel: 'Analisis (C4)',
    question:
      'Reaksi fase gas berikut berlangsung di dalam bejana logam kaku tertutup (volume tetap 2,0 L) pada suhu konstan 700 °C:\n2 NO(g) + 2 H₂(g) → N₂(g) + 2 H₂O(g)\nPada awalnya tekanan campuran NO dan H₂ adalah 2,0 atm. Kemudian seorang peneliti menyuntikkan gas mulia argon [Ar(g)] yang tidak ikut bereaksi ke dalam bejana kaku tersebut hingga tekanan total terbaca naik menjadi 5,0 atm (suhu dan volume tetap). Bagaimanakah dampak tindakan ini terhadap laju awal pembentukan gas N₂?',
    options: [
      {
        id: '10a',
        text: 'Laju awal pembentukan N₂ tetap tidak berubah, karena volume wadah konstan sehingga konsentrasi molar dan tekanan parsial gas NO serta H₂ tidak berubah.',
      },
      {
        id: '10b',
        text: 'Laju awal pembentukan N₂ meningkat 2,5 kali lipat karena tekanan total naik dari 2,0 atm menjadi 5,0 atm.',
      },
      {
        id: '10c',
        text: 'Laju awal pembentukan N₂ meningkat drastis karena atom Ar ikut bereaksi membentuk senyawa dengan gas NO.',
      },
      {
        id: '10d',
        text: 'Laju awal pembentukan N₂ menurun menjadi nol karena atom Ar menghentikan gerakan molekul NO dan H₂ sepenuhnya.',
      },
    ],
    correctOptionId: '10a',
    explanation:
      'Tekanan memengaruhi laju reaksi gas hanya apabila mengubah konsentrasi molar pereaksi (n/V) dan tekanan parsial pereaksi tersebut. Ketika gas inert Ar(g) dimasukkan ke dalam bejana bervolume TETAP 2,0 L pada suhu tetap, jumlah mol NO dan H₂ per liter (n_NO/V dan n_H₂/V) serta tekanan parsialnya sama sekali tidak berubah. Oleh karena itu, frekuensi tumbukan efektif antara NO dan H₂ tetap sama dan laju reaksi tidak berubah.',
  },
];

// Fisher-Yates shuffle generik yang tidak memutasi array sumber
function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export function generateShuffledBab3Quiz(): ShuffledQuizQuestion[] {
  const shuffledQuestions = shuffleArray(CHAPTER_3_QUIZ_BANK);

  return shuffledQuestions.map((q) => {
    const shuffledOpts = shuffleArray(q.options).map((opt, idx) => ({
      id: opt.id,
      key: OPTION_LABELS[idx] ?? String.fromCharCode(65 + idx),
      text: opt.text,
    }));

    const correctDisplay =
      shuffledOpts.find((o) => o.id === q.correctOptionId)?.key ?? 'A';

    return {
      id: q.id,
      subbabRef: q.subbabRef,
      cognitiveLevel: q.cognitiveLevel,
      question: q.question,
      correctOptionId: q.correctOptionId,
      explanation: q.explanation,
      shuffledOptions: shuffledOpts,
      correctDisplayKey: correctDisplay,
    };
  });
}
