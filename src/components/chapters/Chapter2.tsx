/**
 * components/chapters/Chapter2.tsx
 * Halaman Lengkap Bab 2: Teori Tumbukan dan Energi Aktivasi (Reaksi Lab XI)
 *
 * Disusun menjadi 4 subbab + Evaluasi Formatif:
 * 2.1 Teori Tumbukan dalam Reaksi Kimia
 * 2.2 Tumbukan Antarpartikel
 * 2.3 Tumbukan Efektif dan Tidak Efektif
 * 2.4 Energi Aktivasi dan Orientasi Tumbukan
 * + Rangkuman Inti Bab 2 di akhir Subbab 2.4
 * + Evaluasi Formatif Bab 2 (8 soal interaktif berbobot)
 */
import React, { useState, useEffect, useRef } from 'react';
import type { UserProfile } from '../../types';
import { teacherStorageService } from '../../services/teacherStorageService';

interface Chapter2Props {
  currentUser?: UserProfile | null;
  onBackToHome: () => void;
  onPrevChapter: () => void;
  onNextChapter: () => void;
}

// ================= DAFTAR TAB SUBBAB BAB 2 =================
interface ChapterTab {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  category: string;
  isEval?: boolean;
}

const CHAPTER_2_TABS: ChapterTab[] = [
  {
    id: 'sec-2-1',
    code: 'Subbab 2.1',
    title: 'Teori Tumbukan dalam Reaksi Kimia',
    subtitle: 'Postulat Dasar & Mengapa Partikel Harus Bertemu',
    category: 'Konsep Dasar',
  },
  {
    id: 'sec-2-2',
    code: 'Subbab 2.2',
    title: 'Tumbukan Antarpartikel',
    subtitle: 'Gerakan Acak Kinetik & Pembentukan Produk',
    category: 'Submikroskopis',
  },
  {
    id: 'sec-2-3',
    code: 'Subbab 2.3',
    title: 'Tumbukan Efektif & Tidak Efektif',
    subtitle: 'Syarat Energi Kinetik & Orientasi Molekul',
    category: 'Simulasi Interaktif',
  },
  {
    id: 'sec-2-4',
    code: 'Subbab 2.4',
    title: 'Energi Aktivasi & Orientasi Tumbukan',
    subtitle: 'Bukit Energi, Kompleks Teraktivasi & Rangkuman',
    category: 'Profil Energi & Rangkuman',
  },
  {
    id: 'sec-eval',
    code: 'Evaluasi',
    title: 'Evaluasi Formatif Bab 2',
    subtitle: 'Asesmen Pemahaman Konsep Komprehensif',
    category: 'Uji Pemahaman',
    isEval: true,
  },
];

// ================= DATA SOAL EVALUASI FORMATIF BAB 2 (8 SOAL) =================
interface ChapterQuizQuestion {
  id: number;
  topic: string;
  question: string;
  options: { key: string; text: string }[];
  correctKey: string;
  explanation: string;
}

const CHAPTER_2_QUIZ: ChapterQuizQuestion[] = [
  {
    id: 1,
    topic: 'Subbab 2.1: Postulat Teori Tumbukan',
    question: 'Menurut Teori Tumbukan yang dikemukakan oleh Max Trautz dan William Lewis, syarat paling mendasar agar suatu reaksi kimia dapat berlangsung antarpartikel pereaksi adalah...',
    options: [
      { key: 'A', text: 'Partikel-partikel pereaksi harus berada dalam wadah terbuka dengan pencahayaan terang' },
      { key: 'B', text: 'Partikel-partikel pereaksi harus saling bertumbukan secara fisik secara langsung' },
      { key: 'C', text: 'Partikel pereaksi harus memiliki massa atom yang persis identik satu sama lain' },
      { key: 'D', text: 'Semua partikel harus bergerak searah jarum jam di dalam bejana reaksi' },
    ],
    correctKey: 'B',
    explanation: 'Postulat pertama dan paling mendasar dari Teori Tumbukan adalah bahwa reaksi kimia tidak dapat terjadi secara jarak jauh. Ikatan kimia lama hanya dapat terputus dan ikatan baru hanya dapat terbentuk jika partikel-partikel pereaksi (atom, ion, atau molekul) saling bertumbukan secara fisik.',
  },
  {
    id: 2,
    topic: 'Subbab 2.2: Frekuensi Tumbukan dan Laju',
    question: 'Pada suhu kamar, di dalam satu liter gas terjadi lebih dari 10²⁸ kali tumbukan antarmolekul setiap detiknya. Namun, banyak reaksi gas berlangsung relatif lambat dan tidak meledak seketika. Alasan ilmiah yang paling tepat menjelaskan fenomena ini adalah...',
    options: [
      { key: 'A', text: 'Sebagian besar molekul gas kehilangan massanya saat melayang di udara' },
      { key: 'B', text: 'Hanya sebagian amat kecil dari total tumbukan yang memiliki energi cukup dan orientasi yang tepat' },
      { key: 'C', text: 'Tumbukan gas selalu bersifat menyerap seluruh energi kinetik sehingga molekul berhenti bergerak' },
      { key: 'D', text: 'Molekul gas saling tolak-menolak akibat gravitasi bumi yang sangat kuat' },
    ],
    correctKey: 'B',
    explanation: 'Meskipun frekuensi tumbukan total (Z) mencapai puluhan kuadriliun per detik, sebagian besar tumbukan tersebut adalah tumbukan lenting sempurna (tidak efektif) karena energi kinetiknya lebih rendah daripada Energi Aktivasi (E < Ea) atau orientasi spasialnya salah. Hanya fraksi sangat kecil tumbukan yang efektif menghasilkan reaksi.',
  },
  {
    id: 3,
    topic: 'Subbab 2.3: Kriteria Tumbukan Efektif',
    question: 'Suatu tumbukan antarmolekul reaktan dapat dikategorikan sebagai "Tumbukan Efektif" yang menghasilkan produk reaksi jika memenuhi dua syarat mutlak, yaitu...',
    options: [
      { key: 'A', text: 'Energi kinetik total partikel saat bertumbukan ≥ Energi Aktivasi (Ea) DAN orientasi tumbukan tepat' },
      { key: 'B', text: 'Partikel bergerak dengan kecepatan cahaya DAN memiliki muatan listrik yang berlawanan tanda' },
      { key: 'C', text: 'Reaksi berlangsung dalam ruang hampa udara DAN tidak memerlukan energi tambahan' },
      { key: 'D', text: 'Volume partikel membesar dua kali lipat DAN suhu sistem turun hingga nol mutlak' },
    ],
    correctKey: 'A',
    explanation: 'Dua syarat mutlak tumbukan efektif adalah: (1) Syarat Energi: partikel harus bertumbukan dengan energi kinetik minimal sama dengan Energi Aktivasi (E ≥ Ea) untuk meregangkan/memutus ikatan lama, dan (2) Syarat Orientasi: posisi geometri atom-atom yang akan membentuk ikatan baru harus saling berhadapan secara tepat.',
  },
  {
    id: 4,
    topic: 'Subbab 2.3: Analisis Orientasi Ruang Molekul',
    question: 'Pada reaksi gas karbon monoksida dengan nitrogen dioksida: CO(g) + NO₂(g) → CO₂(g) + NO(g), ikatan baru harus terbentuk antara atom Karbon (C) dari CO dengan salah satu atom Oksigen (O) dari NO₂. Jika molekul CO dan NO₂ bertumbukan dengan energi kinetik yang sangat tinggi (E > Ea), tetapi atom Oksigen dari CO menabrak atom Nitrogen dari NO₂, apa yang akan terjadi?',
    options: [
      { key: 'A', text: 'Reaksi tetap berlangsung cepat karena energi kinetiknya sudah melampaui Ea' },
      { key: 'B', text: 'Terbentuk zat baru berupa gas dinitrogen monoksida dan karbon padat' },
      { key: 'C', text: 'Kedua molekul hanya akan memantul kembali tanpa menghasilkan reaksi karena orientasi tumbukannya keliru' },
      { key: 'D', text: 'Molekul NO₂ akan langsung hancur menjadi atom-atom bebas yang terionisasi' },
    ],
    correctKey: 'C',
    explanation: 'Meskipun energi kinetiknya melebihi Ea, reaksi tetap tidak akan terjadi jika orientasi ruangnya salah. Pembentukan molekul CO₂ mensyaratkan kontak langsung antara atom C pada CO dan atom O pada NO₂. Jika orientasinya salah (misal O pada CO menabrak N pada NO₂), molekul hanya akan memantul kembali secara elastis tanpa terjadi reaksi kimia.',
  },
  {
    id: 5,
    topic: 'Subbab 2.4: Karakteristik Kompleks Teraktivasi',
    question: 'Pada diagram profil energi potensial suatu reaksi kimia, puncak tertinggi kurva energi ditempati oleh suatu spesies yang disebut "Kompleks Teraktivasi" (Keadaan Transisi). Pernyataan berikut yang PALING TEPAT mengenai kompleks teraktivasi adalah...',
    options: [
      { key: 'A', text: 'Merupakan zat produk akhir yang sangat stabil dan dapat diisolasi dalam botol reagen' },
      { key: 'B', text: 'Merupakan spesies intermediet tidak stabil dengan energi potensial tertinggi, di mana ikatan lama sedang meregang dan ikatan baru mulai terbentuk' },
      { key: 'C', text: 'Merupakan zat katalisator yang tidak ikut terlibat dalam perubahan struktur ikatan' },
      { key: 'D', text: 'Merupakan campuran homogen pelarut yang suhunya selalu berada di bawah titik beku' },
    ],
    correctKey: 'B',
    explanation: 'Kompleks teraktivasi (keadaan transisi/transition state, ditandai dengan simbol ‡) berada di puncak bukit energi potensial. Keadaan ini berenergi sangat tinggi, sangat tidak stabil, dan berusia sekejap (femtodetik), di mana ikatan antaratom pereaksi sedang melemah/meregang sementara ikatan produk baru mulai terbentuk.',
  },
  {
    id: 6,
    topic: 'Subbab 2.4: Analisis Diagram Energi Eksoterm',
    question: 'Perhatikan data energi potensial suatu reaksi: Energi pereaksi = +50 kJ/mol, Energi puncak kompleks teraktivasi = +130 kJ/mol, dan Energi produk = +20 kJ/mol. Berapakah nilai Energi Aktivasi (Ea) reaksi maju dan perubahan entalpi (ΔH) reaksi tersebut?',
    options: [
      { key: 'A', text: 'Ea = 80 kJ/mol dan ΔH = −30 kJ/mol (Eksoterm)' },
      { key: 'B', text: 'Ea = 130 kJ/mol dan ΔH = +30 kJ/mol (Endoterm)' },
      { key: 'C', text: 'Ea = 50 kJ/mol dan ΔH = −70 kJ/mol (Eksoterm)' },
      { key: 'D', text: 'Ea = 110 kJ/mol dan ΔH = +80 kJ/mol (Endoterm)' },
    ],
    correctKey: 'A',
    explanation: 'Perhitungan matematis diagram profil energi:\n1. Energi Aktivasi reaksi maju (Ea) = E(puncak) − E(pereaksi) = 130 kJ/mol − 50 kJ/mol = 80 kJ/mol.\n2. Perubahan Entalpi (ΔH) = E(produk) − E(pereaksi) = 20 kJ/mol − 50 kJ/mol = −30 kJ/mol.\nKarena nilai ΔH bertanda negatif (energi produk lebih rendah dari pereaksi), reaksi tersebut tergolong reaksi eksoterm yang melepas kalor.',
  },
  {
    id: 7,
    topic: 'Subbab 2.4: Perbandingan Energi Reaksi Endoterm',
    question: 'Pada reaksi endoterm (ΔH > 0), tingkat energi potensial produk berada lebih tinggi dibandingkan tingkat energi pereaksi. Bagaimanakah perbandingan antara Energi Aktivasi reaksi maju (Ea,maju) dengan Energi Aktivasi reaksi balik (Ea,balik)?',
    options: [
      { key: 'A', text: 'Ea,maju selalu lebih besar daripada Ea,balik (Ea,maju > Ea,balik)' },
      { key: 'B', text: 'Ea,maju selalu lebih kecil daripada Ea,balik (Ea,maju < Ea,balik)' },
      { key: 'C', text: 'Ea,maju nilainya selalu sama persis dengan Ea,balik' },
      { key: 'D', text: 'Reaksi endoterm tidak memiliki bukit energi aktivasi reaksi balik' },
    ],
    correctKey: 'A',
    explanation: 'Pada reaksi endoterm, garis energi produk terletak di atas garis reaktan sebesar +ΔH. Karena puncak kompleks teraktivasi sama untuk kedua arah, bukit energi yang harus didaki dari arah pereaksi (Ea,maju) lebih tinggi daripada bukit dari arah produk (Ea,balik). Hubungan matematisnya adalah: Ea,maju = Ea,balik + ΔH, sehingga Ea,maju > Ea,balik.',
  },
  {
    id: 8,
    topic: 'Subbab 2.1–2.4: Aplikasi Kehidupan Sehari-hari',
    question: 'Campuran gas metana (CH₄) dan gas oksigen (O₂) di dalam pipa kompor gas rumah tangga dapat bercampur bertahun-tahun pada suhu kamar tanpa pernah terbakar secara spontan. Namun, saat diberi percikan kecil dari pemantik elektrik, campuran tersebut langsung terbakar hebat. Penjelasan teori tumbukan yang paling tepat adalah...',
    options: [
      { key: 'A', text: 'Pada suhu kamar molekul gas CH₄ tidak pernah bertumbukan dengan molekul O₂' },
      { key: 'B', text: 'Pada suhu kamar energi tumbukan molekul masih di bawah Energi Aktivasi (E < Ea); percikan api memberikan energi termal lokal awal sehingga melampaui bukit Ea dan memicu reaksi berantai' },
      { key: 'C', text: 'Percikan api berfungsi mengubah sifat gas oksigen menjadi zat cair yang mudah terbakar' },
      { key: 'D', text: 'Gas metana pada suhu kamar belum memiliki massa sehingga tidak dapat bertumbukan' },
    ],
    correctKey: 'B',
    explanation: 'Pada suhu kamar (25°C), molekul CH₄ dan O₂ saling bertumbukan miliaran kali tiap detik, namun energi kinetik rata-ratanya jauh lebih rendah daripada bukit Energi Aktivasi (E < Ea). Percikan api pemantik memberikan energi kinetik/termal lokal yang sangat tinggi pada sekelompok molekul sehingga energinya melampaui Ea, memutuskan ikatan C−H dan O=O, serta melepaskan kalor eksotermik yang meneruskan reaksi ke seluruh campuran gas.',
  },
];

interface ChamberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'A' | 'B' | 'AB';
  glow: number;
  cooldown: number;
}

export const Chapter2: React.FC<Chapter2Props> = ({ currentUser, onBackToHome, onPrevChapter, onNextChapter }) => {
  // Tab aktif (2.1, 2.2, 2.3, 2.4, Evaluasi)
  const [activeSectionId, setActiveSectionId] = useState<string>('sec-2-1');

  useEffect(() => {
    teacherStorageService.recordSectionVisit(currentUser, 'bab2', activeSectionId);
  }, [currentUser, activeSectionId]);

  // ================= STATE INTERAKTIF SUBBAB 2.1 =================
  const [concFactor, setConcFactor] = useState<number>(2); // 1 = 0.5 M, 2 = 1.0 M, 3 = 2.0 M
  const [tempFactor, setTempFactor] = useState<number>(300); // 200 K, 300 K, 500 K

  // ================= STATE INTERAKTIF SUBBAB 2.2 =================
  const [isChamberPlaying, setIsChamberPlaying] = useState<boolean>(true);
  const [chamberSpeed, setChamberSpeed] = useState<'lambat' | 'sedang' | 'cepat'>('sedang');
  const [chamberMode, setChamberMode] = useState<'elastis' | 'reaksi'>('reaksi');
  const [chamberStats, setChamberStats] = useState<{ collisions: number; products: number; reactantsA: number; reactantsB: number }>({
    collisions: 0,
    products: 0,
    reactantsA: 12,
    reactantsB: 12,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chamberParticlesRef = useRef<ChamberParticle[]>([]);
  const chamberPlayRef = useRef<boolean>(isChamberPlaying);
  const chamberSpeedRef = useRef<'lambat' | 'sedang' | 'cepat'>(chamberSpeed);
  const chamberModeRef = useRef<'elastis' | 'reaksi'>(chamberMode);
  const chamberCountRef = useRef<number>(0);

  chamberPlayRef.current = isChamberPlaying;
  chamberSpeedRef.current = chamberSpeed;
  chamberModeRef.current = chamberMode;

  const initChamberParticles = () => {
    const width = 560;
    const height = 220;
    const speedVal = chamberSpeedRef.current === 'lambat' ? 1.1 : chamberSpeedRef.current === 'sedang' ? 2.2 : 3.8;
    const arr: ChamberParticle[] = Array.from({ length: 24 }, (_, i) => {
      const isA = i % 2 === 0;
      const angle = Math.random() * Math.PI * 2;
      return {
        x: 24 + Math.random() * (width - 48),
        y: 24 + Math.random() * (height - 48),
        vx: Math.cos(angle) * speedVal,
        vy: Math.sin(angle) * speedVal,
        r: 8,
        kind: isA ? 'A' : 'B',
        glow: 0,
        cooldown: 0,
      };
    });
    chamberParticlesRef.current = arr;
    chamberCountRef.current = 0;
    setChamberStats({ collisions: 0, products: 0, reactantsA: 12, reactantsB: 12 });
  };

  // ================= STATE INTERAKTIF SUBBAB 2.3 =================
  const [simEnergyHigh, setSimEnergyHigh] = useState<boolean>(true);
  const [simOrientationRight, setSimOrientationRight] = useState<boolean>(true);
  const [isColliding, setIsColliding] = useState<boolean>(false);
  const [collisionStep, setCollisionStep] = useState<'approaching' | 'contact' | 'result' | 'idle'>('idle');
  const collisionTimerRef = useRef<number[]>([]);

  const selectedScenario: 'low-wrong' | 'high-wrong' | 'low-correct' | 'high-correct' =
    simEnergyHigh && simOrientationRight
      ? 'high-correct'
      : simEnergyHigh && !simOrientationRight
        ? 'high-wrong'
        : !simEnergyHigh && simOrientationRight
          ? 'low-correct'
          : 'low-wrong';

  const applyScenarioPreset = (scenario: 'low-wrong' | 'high-wrong' | 'low-correct' | 'high-correct') => {
    collisionTimerRef.current.forEach((id) => clearTimeout(id));
    collisionTimerRef.current = [];
    setIsColliding(false);
    setCollisionStep('idle');
    setSimEnergyHigh(scenario === 'high-wrong' || scenario === 'high-correct');
    setSimOrientationRight(scenario === 'low-correct' || scenario === 'high-correct');
  };

  // ================= STATE INTERAKTIF SUBBAB 2.4 =================
  const [energyDiagramType, setEnergyDiagramType] = useState<'eksoterm' | 'endoterm'>('eksoterm');
  const [particleKinetic, setParticleKinetic] = useState<number>(60); // 40, 60, 80 kJ/mol
  const [eaValue, setEaValue] = useState<number>(60); // 40 (rendah), 60 (sedang), 80 (tinggi)
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [ballProgress, setBallProgress] = useState<number>(0); // 0..1 sepanjang kurva
  const [rollResult, setRollResult] = useState<'success' | 'fail' | null>(null);

  // ================= STATE KUIS EVALUASI BAB 2 =================
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);

  const activeTab = CHAPTER_2_TABS.find((t) => t.id === activeSectionId) || CHAPTER_2_TABS[0];

  // Hitungan Frekuensi Tumbukan Subbab 2.1
  const collisionFreqDisplay = (
    Math.round(concFactor * concFactor * Math.sqrt(tempFactor / 300) * 1.8 * 10) / 10
  ).toFixed(1);

  // Perbarui kecepatan partikel saat tombol kecepatan di Subbab 2.2 diklik (tanpa me-reset posisi partikel)
  useEffect(() => {
    const targetSpeed = chamberSpeed === 'lambat' ? 1.1 : chamberSpeed === 'sedang' ? 2.2 : 3.8;
    chamberParticlesRef.current.forEach((p) => {
      const currentSpeed = Math.hypot(p.vx, p.vy) || 1;
      const factor = p.kind === 'AB' ? 0.8 : 1.0;
      p.vx = (p.vx / currentSpeed) * targetSpeed * factor;
      p.vy = (p.vy / currentSpeed) * targetSpeed * factor;
    });
  }, [chamberSpeed]);

  // Efek Animasi Kamar Partikel Subbab 2.2 berbasis Canvas (menjaga state partikel di ref)
  useEffect(() => {
    if (activeSectionId !== 'sec-2-2') return;

    if (chamberParticlesRef.current.length === 0) {
      initChamberParticles();
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    const width = canvas.width;
    const height = canvas.height;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Gambar grid latar belakang halus
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      for (let x = 35; x < width; x += 35) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 35; y < height; y += 35) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const particles = chamberParticlesRef.current;

      if (chamberPlayRef.current) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;

          if (p.x - p.r < 0) {
            p.x = p.r;
            p.vx = Math.abs(p.vx);
          } else if (p.x + p.r > width) {
            p.x = width - p.r;
            p.vx = -Math.abs(p.vx);
          }
          if (p.y - p.r < 0) {
            p.y = p.r;
            p.vy = Math.abs(p.vy);
          } else if (p.y + p.r > height) {
            p.y = height - p.r;
            p.vy = -Math.abs(p.vy);
          }

          if (p.glow > 0) p.glow = Math.max(0, p.glow - 0.04);
          if (p.cooldown > 0) p.cooldown -= 1;
        }

        // Cek tabrakan antarpartikel
        const toRemove = new Set<number>();
        for (let i = 0; i < particles.length; i++) {
          if (toRemove.has(i)) continue;
          for (let j = i + 1; j < particles.length; j++) {
            if (toRemove.has(j)) continue;
            const p1 = particles[i];
            const p2 = particles[j];
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const dist = Math.hypot(dx, dy);

            if (dist < p1.r + p2.r) {
              // Pisahkan sedikit agar tidak menempel terus-menerus
              if (dist > 0.01) {
                const overlap = (p1.r + p2.r - dist) / 2;
                const nx = dx / dist;
                const ny = dy / dist;
                p1.x -= nx * overlap;
                p1.y -= ny * overlap;
                p2.x += nx * overlap;
                p2.y += ny * overlap;
              }

              const isPairAB =
                (p1.kind === 'A' && p2.kind === 'B') || (p1.kind === 'B' && p2.kind === 'A');

              // Jika mode pembentukan produk & probabilitas tumbukan efektif terpenuhi (pada suhu sedang/cepat)
              const effProb = chamberSpeedRef.current === 'lambat' ? 0.12 : chamberSpeedRef.current === 'sedang' ? 0.35 : 0.65;
              if (
                chamberModeRef.current === 'reaksi' &&
                isPairAB &&
                p1.cooldown === 0 &&
                p2.cooldown === 0 &&
                Math.random() < effProb
              ) {
                // Bergabung membentuk molekul produk AB
                p1.kind = 'AB';
                p1.r = 11;
                p1.vx = (p1.vx + p2.vx) * 0.55;
                p1.vy = (p1.vy + p2.vy) * 0.55;
                p1.glow = 1.0;
                p1.cooldown = 30;
                toRemove.add(j);
                chamberCountRef.current += 1;
              } else {
                // Pantulan elastis
                const tempVx = p1.vx;
                const tempVy = p1.vy;
                p1.vx = p2.vx;
                p1.vy = p2.vy;
                p2.vx = tempVx;
                p2.vy = tempVy;

                if (p1.cooldown === 0 && p2.cooldown === 0) {
                  p1.glow = 0.85;
                  p2.glow = 0.85;
                  p1.cooldown = 12;
                  p2.cooldown = 12;
                  chamberCountRef.current += 1;
                }
              }

              const nextParticles = particles.filter((_, idx) => !toRemove.has(idx));
              const countA = nextParticles.filter((item) => item.kind === 'A').length;
              const countB = nextParticles.filter((item) => item.kind === 'B').length;
              const countAB = nextParticles.filter((item) => item.kind === 'AB').length;
              setChamberStats({
                collisions: chamberCountRef.current,
                products: countAB,
                reactantsA: countA,
                reactantsB: countB,
              });
            }
          }
        }

        if (toRemove.size > 0) {
          chamberParticlesRef.current = particles.filter((_, idx) => !toRemove.has(idx));
        }
      }

      // Gambar partikel
      chamberParticlesRef.current.forEach((p) => {
        if (p.kind === 'AB') {
          // Produk AB: dua bola terikat menjadi molekul diatorik hijau-kuning/biru-merah
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.beginPath();
          ctx.arc(-5, 0, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#ef4444';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(5, 0, 7, 0, Math.PI * 2);
          ctx.fillStyle = '#38bdf8';
          ctx.fill();
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.kind === 'A' ? '#ef4444' : '#0284c7';
          ctx.fill();
        }

        if (p.glow > 0) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + 6 * p.glow, 0, Math.PI * 2);
          ctx.strokeStyle =
            p.kind === 'AB'
              ? `rgba(34, 197, 94, ${p.glow})`
              : `rgba(250, 204, 21, ${p.glow})`;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      });

      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [activeSectionId]);

  // Bersihkan timer tumbukan jika komponen unmount
  useEffect(() => {
    return () => {
      collisionTimerRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  // Handler Jalankan Simulasi Tumbukan Subbab 2.3
  const handleRunCollision = () => {
    if (isColliding) return;
    collisionTimerRef.current.forEach((id) => clearTimeout(id));
    collisionTimerRef.current = [];
    setIsColliding(true);
    setCollisionStep('approaching');

    const t1 = window.setTimeout(() => {
      setCollisionStep('contact');

      const t2 = window.setTimeout(() => {
        setCollisionStep('result');
        setIsColliding(false);
      }, simEnergyHigh ? 750 : 1050);
      collisionTimerRef.current.push(t2);
    }, simEnergyHigh ? 550 : 850);
    collisionTimerRef.current.push(t1);
  };

  // Handler Luncurkan Bola Bukit Ea Subbab 2.4 dengan animasi mulus di sepanjang kurva
  const handleRollBall = () => {
    if (isRolling) return;
    setIsRolling(true);
    setRollResult(null);
    setBallProgress(0);

    const willPass = particleKinetic >= eaValue;
    const startTime = performance.now();
    const duration = 1250;

    const animateBall = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      setBallProgress(t);

      if (t < 1) {
        requestAnimationFrame(animateBall);
      } else {
        setIsRolling(false);
        setRollResult(willPass ? 'success' : 'fail');
      }
    };

    requestAnimationFrame(animateBall);
  };

  // Hitung posisi (x, y) bola pada kurva kuadratik Bezier Subbab 2.4
  const getBallCoordinates = () => {
    const peakY = 120 - eaValue; // kontrol puncak Bezier (di t=0.5, y = 0.25*120 + 0.5*peakY + 0.25*130 = 62.5 + 0.5*peakY)
    if (!isRolling && rollResult === null) {
      return { cx: 80, cy: 112 };
    }
    if (!isRolling && rollResult === 'success') {
      return { cx: 430, cy: 122 };
    }
    if (!isRolling && rollResult === 'fail') {
      return { cx: 70, cy: 112 };
    }

    const willPass = particleKinetic >= eaValue;
    let u = 0; // parameter kurva 0..1 (dari x=120 ke x=380)
    if (willPass) {
      // Meluncur dari kiri (x=80) naik ke puncak (u=0.5) lalu turun ke kanan (x=430)
      if (ballProgress < 0.15) {
        const p = ballProgress / 0.15;
        return { cx: 80 + p * 40, cy: 112 };
      } else if (ballProgress < 0.85) {
        u = (ballProgress - 0.15) / 0.7;
      } else {
        const p = (ballProgress - 0.85) / 0.15;
        return { cx: 380 + p * 50, cy: 122 };
      }
    } else {
      // Mendaki sebagian bukit (hingga maxRatio < 0.5) lalu menggelinding mundur
      const maxReach = Math.min(0.42, (particleKinetic / eaValue) * 0.45);
      if (ballProgress < 0.15) {
        const p = ballProgress / 0.15;
        return { cx: 80 + p * 40, cy: 112 };
      } else if (ballProgress < 0.55) {
        u = ((ballProgress - 0.15) / 0.4) * maxReach;
      } else if (ballProgress < 0.9) {
        u = (1 - (ballProgress - 0.55) / 0.35) * maxReach;
      } else {
        const p = (ballProgress - 0.9) / 0.1;
        return { cx: 120 - p * 50, cy: 112 };
      }
    }

    const oneMinusU = 1 - u;
    const cx = oneMinusU * oneMinusU * 120 + 2 * oneMinusU * u * 250 + u * u * 380;
    const cyCurve = oneMinusU * oneMinusU * 120 + 2 * oneMinusU * u * peakY + u * u * 130;
    return { cx, cy: cyCurve - 8 };
  };

  const ballPos = getBallCoordinates();

  // Handler Kuis Evaluasi
  const handleSelectQuizAnswer = (qId: number, key: string) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qId]: key }));
  };

  const handleResetQuiz = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    const el = document.getElementById('subbab-content-anchor');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const quizCorrectCount = CHAPTER_2_QUIZ.reduce((acc, q) => {
    return acc + (quizAnswers[q.id] === q.correctKey ? 1 : 0);
  }, 0);
  const quizScore = Math.round((quizCorrectCount / CHAPTER_2_QUIZ.length) * 100);

  return (
    <div className="module-page-container chapter2-scope animate-fade-in">
      {/* 1. Bilah Breadcrumb & Navigasi Atas */}
      <div className="module-top-bar">
        <button
          type="button"
          className="btn-back-link"
          onClick={onBackToHome}
          aria-label="Kembali ke Beranda"
        >
          ← Kembali ke Beranda &amp; Peta Modul
        </button>
        <span className="breadcrumb-current">
          Beranda / <strong>Bab 2: Teori Tumbukan &amp; Energi Aktivasi</strong>
        </span>
      </div>

      <section className="labsheet-container" aria-labelledby="chapter2-title">
        {/* 2. Header Lembar Kerja Siswa Bergaya Catatan Laboratorium Modern */}
        <div className="labsheet-header">
          <div className="labsheet-meta">
            <span className="labsheet-code">LKPD-XI-02 • KINETIKA SUBMIKROSKOPIS</span>
            <span className="labsheet-topic">KIMIA SMA / MA KELAS XI</span>
          </div>
          <h1 id="chapter2-title" className="labsheet-title">
            Bab 2: Teori Tumbukan &amp; Energi Aktivasi
          </h1>
          <p className="labsheet-lead">
            Menjelajahi peristiwa pada tingkat submikroskopis (atom, ion, dan molekul): bagaimana gerakan acak
            partikel menghasilkan tumbukan, mengapa hanya sebagian kecil tumbukan yang efektif menghasilkan reaksi,
            serta peran energi aktivasi (Ea) dan orientasi ruang dalam pembentukan ikatan kimia baru.
          </p>

          <div className="labsheet-info-strip">
            <div className="strip-item">
              <span className="strip-label">Fokus Pembelajaran:</span>
              <span className="strip-value">Teori Tumbukan, Tumbukan Efektif, Orientasi, &amp; Energi Aktivasi</span>
            </div>
            <div className="strip-item">
              <span className="strip-label">Tingkat Representasi:</span>
              <span className="strip-value">Submikroskopis (Partikel) &amp; Simbolik (Profil Energi)</span>
            </div>
            <div className="strip-item">
              <span className="strip-label">Standar KKTP:</span>
              <span className="strip-value value-ready">✓ 75 Poin (Asesmen Mandiri)</span>
            </div>
          </div>
        </div>

        {/* 3. Tab Navigasi 5 Tahapan Belajar (4 Subbab + Evaluasi Formatif) */}
        <div className="chapter-subnav-wrapper">
          <div className="chapter-subnav-header">
            <span className="subnav-label">PILIH TAHAPAN BELAJAR BAB 2:</span>
            <span className="subnav-indicator">Tahapan Aktif: {activeTab.code} — {activeTab.title}</span>
          </div>

          <div className="chapter-subnav-grid" role="tablist" aria-label="Daftar Tahapan Belajar Bab 2">
            {CHAPTER_2_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeSectionId === tab.id}
                className={`chapter-subnav-card ${tab.isEval ? 'eval-card' : ''} ${activeSectionId === tab.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveSectionId(tab.id);
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <div className="subnav-card-top">
                  <span className="subnav-badge">{tab.code}</span>
                  <span className="subnav-category">{tab.category}</span>
                </div>
                <h3 className="subnav-card-title">{tab.title}</h3>
                <p className="subnav-card-sub">{tab.subtitle}</p>
              </button>
            ))}
          </div>
        </div>

        <div id="subbab-content-anchor" style={{ scrollMarginTop: '80px' }}></div>

        {/* =========================================================================
            SUBBAB 2.1: TEORI TUMBUKAN DALAM REAKSI KIMIA
            ========================================================================= */}
        {activeSectionId === 'sec-2-1' && (
          <div className="subbab-section-container animate-fade-in">
            {/* Pertanyaan Pemantik */}
            <div className="spark-question-card">
              <div className="spark-header">
                <span className="spark-badge">PERTANYAAN PEMANTIK</span>
                <span className="spark-tag">Pondasi Reaksi Kimia</span>
              </div>
              <h2 className="spark-title">
                Bensin di Udara Terbuka Tidak Terbakar Spontan, Mengapa Perlu Percikan Api untuk Memulai Reaksi?
              </h2>
              <p className="spark-desc">
                Di dalam tangki kendaraan atau udara terbuka, uap bensin (hidrokarbon) dan gas oksigen (O₂) berada dalam ruang yang sama.
                Keduanya saling bersentuhan terus-menerus, namun mengapa reaksi pembakaran tidak terjadi begitu saja secara spontan?
                <strong> Apa yang sebenarnya harus terjadi pada tingkat partikel agar ikatan kimia lama terputus dan terbentuk zat baru?</strong>
              </p>
            </div>

            {/* Pemaparan Konsep, Postulat Dasar & Ilustrasi */}
            <div className="concept-explanation-card">
              <div className="concept-card-top">
                <span className="concept-badge">KONSEPSI ILMIAH</span>
                <span className="concept-meta">Teori Tumbukan (Max Trautz &amp; William Lewis, 1916–1918)</span>
              </div>
              <h3 className="concept-heading">Postulat Fundamental Teori Tumbukan</h3>
              <p className="concept-text">
                Dalam ilmu kimia, reaksi tidak dapat berlangsung secara jarak jauh. <strong>Teori Tumbukan</strong> menjelaskan bahwa
                perubahan kimia terjadi melalui interaksi mekanistik langsung antarpartikel pereaksi.
                Tiga postulat utama teori ini adalah:
              </p>

              <div className="pillar-cards-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', margin: '1rem 0' }}>
                <div className="summary-card-pill" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div className="pill-icon">💥</div>
                  <div className="pill-body">
                    <strong>1. Kontak Fisik Mutlak:</strong>
                    <p>Reaksi kimia hanya dapat terjadi apabila partikel-partikel pereaksi (atom, ion, atau molekul) saling bertumbukan secara fisik secara langsung.</p>
                  </div>
                </div>

                <div className="summary-card-pill" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div className="pill-icon">📈</div>
                  <div className="pill-body">
                    <strong>2. Korelasi Frekuensi:</strong>
                    <p>Laju reaksi berbanding lurus dengan frekuensi tumbukan per satuan waktu (<code>v ∝ Z</code>). Semakin sering partikel bertabrakan, semakin besar peluang terjadinya reaksi.</p>
                  </div>
                </div>

                <div className="summary-card-pill" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div className="pill-icon">🎯</div>
                  <div className="pill-body">
                    <strong>3. Selektivitas Reaksi:</strong>
                    <p>Tumbukan saja belum menjamin terjadinya reaksi. Hanya fraksi tumbukan yang memenuhi syarat energi dan orientasi tepat yang menghasilkan produk.</p>
                  </div>
                </div>
              </div>

              {/* Ilustrasi Visual Postulat 1 */}
              <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '1rem', marginTop: '1rem' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1e3a8a', marginBottom: '0.5rem' }}>
                  Ilustrasi Submikroskopis: Mengapa Kontak Fisik Diperlukan?
                </div>
                <svg viewBox="0 0 540 120" style={{ width: '100%', maxHeight: '120px', display: 'block' }}>
                  {/* Panel Kiri: Tanpa Kontak */}
                  <rect x="5" y="5" width="250" height="110" rx="8" fill="#ffffff" stroke="#e2e8f0" />
                  <circle cx="65" cy="52" r="14" fill="#ef4444" />
                  <text x="65" y="56" fill="#fff" fontSize="11" fontWeight="bold" textAnchor="middle">A</text>
                  <circle cx="195" cy="52" r="14" fill="#0284c7" />
                  <text x="195" y="56" fill="#fff" fontSize="11" fontWeight="bold" textAnchor="middle">B</text>
                  <line x1="90" y1="52" x2="170" y2="52" stroke="#cbd5e1" strokeDasharray="4" strokeWidth="2" />
                  <text x="130" y="96" fill="#64748b" fontSize="10.5" textAnchor="middle" fontWeight="bold">
                    Terpisah Jauh → Tidak Ada Reaksi
                  </text>

                  {/* Panel Kanan: Bertumbukan */}
                  <rect x="285" y="5" width="250" height="110" rx="8" fill="#f0fdf4" stroke="#86efac" />
                  <circle cx="385" cy="52" r="14" fill="#ef4444" />
                  <text x="385" y="56" fill="#fff" fontSize="11" fontWeight="bold" textAnchor="middle">A</text>
                  <circle cx="413" cy="52" r="14" fill="#0284c7" />
                  <text x="413" y="56" fill="#fff" fontSize="11" fontWeight="bold" textAnchor="middle">B</text>
                  <path d="M 399 24 L 403 34 L 413 30 M 399 80 L 403 70 L 413 74" fill="none" stroke="#f59e0b" strokeWidth="2" />
                  <text x="410" y="96" fill="#166534" fontSize="10.5" textAnchor="middle" fontWeight="bold">
                    Tumbukan Fisik → Peluang Ikatan Baru
                  </text>
                </svg>
              </div>

              {/* Analogi Kehidupan Sehari-hari */}
              <div className="scientific-note-box" style={{ marginTop: '1rem' }}>
                <div className="note-icon" aria-hidden="true">🚗</div>
                <div>
                  <strong>Analogi Bumper Car (Mobil Senggol di Taman Hiburan):</strong>
                  <p>
                    Bayangkan arena bermain <em>bumper car</em>. Jika mobil-mobilan hanya terparkir diam di sudut arena,
                    tidak pernah ada kontak benturan yang terjadi. Untuk menimbulkan efek benturan nyata, mobil harus bergerak
                    dan bertabrakan. Begitu pula molekul: jika molekul reaktan tidak saling bertumbukan secara fisik,
                    awan elektron valensi tidak akan pernah tumpang tindih untuk membentuk ikatan kimia baru.
                  </p>
                </div>
              </div>

              {/* Contoh Penerapan Nyata Subbab 2.1 */}
              <div className="scientific-note-box" style={{ marginTop: '0.85rem', background: '#eff6ff', borderColor: '#bfdbfe' }}>
                <div className="note-icon" aria-hidden="true">🧪</div>
                <div>
                  <strong style={{ color: '#1e3a8a' }}>Contoh Penerapan Nyata: Pencampuran Larutan Ionik vs Zat Padat Kering</strong>
                  <p style={{ color: '#1e40af' }}>
                    Jika serbuk kering perak nitrat (AgNO₃) dan garam dapur (NaCl) diletakkan bersebelahan di atas kertas tanpa diaduk atau dilarutkan, reaksi hampir tidak terjadi karena ion Ag⁺ dan Cl⁻ tidak dapat bergerak bebas untuk bertumbukan. Begitu keduanya dilarutkan ke dalam air, ion-ion bergerak leluasa dan bertumbukan jutaan kali sehingga endapan putih perak klorida (AgCl) langsung terbentuk seketika!
                  </p>
                </div>
              </div>
            </div>

            {/* Aktivitas Interaktif 2.1: Simulator Frekuensi Tumbukan Sederhana */}
            <div className="coll-freq-box">
              <div className="section-title-wrap">
                <span className="content-category-tag" style={{ background: '#e0f2fe', color: '#0369a1' }}>AKTIVITAS INTERAKTIF 2.1</span>
                <h3 className="section-title" style={{ fontSize: '1.15rem' }}>Eksplorasi Frekuensi Tumbukan Antarmolekul (Z)</h3>
                <p className="section-subtitle">
                  Sesuaikan konsentrasi partikel dan suhu gas untuk mengamati bagaimana frekuensi benturan partikel berubah secara teoritis:
                </p>
              </div>

              <div className="coll-freq-grid">
                <div>
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', color: '#334155', marginBottom: '0.4rem' }}>
                      Kerapatan Konsentrasi Partikel: <strong>{concFactor === 1 ? '0.5 M (Rendah)' : concFactor === 2 ? '1.0 M (Sedang)' : '2.0 M (Tinggi)'}</strong>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={1}
                      value={concFactor}
                      onChange={(e) => setConcFactor(Number(e.target.value))}
                      style={{ width: '100%', accentColor: '#2563eb' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', color: '#334155', marginBottom: '0.4rem' }}>
                      Suhu Sistem Gas: <strong>{tempFactor} Kelvin ({tempFactor === 200 ? 'Dingin' : tempFactor === 300 ? 'Suhu Ruang (27°C)' : 'Panas (227°C)'})</strong>
                    </label>
                    <input
                      type="range"
                      min={200}
                      max={500}
                      step={50}
                      value={tempFactor}
                      onChange={(e) => setTempFactor(Number(e.target.value))}
                      style={{ width: '100%', accentColor: '#2563eb' }}
                    />
                  </div>
                </div>

                <div className="coll-freq-meter">
                  <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8' }}>
                    Estimasi Frekuensi Tumbukan Total (Z):
                  </span>
                  <div className="coll-freq-value">
                    ≈ {collisionFreqDisplay} × 10²⁸
                  </div>
                  <span style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>tumbukan per liter per detik</span>
                  <p style={{ fontSize: '0.75rem', color: '#94a3b8', margin: '0.5rem 0 0 0', lineHeight: 1.4 }}>
                    💡 <strong>Arti Fisis:</strong> Dalam satu detik terjadi puluhan kuadriliun tumbukan. Peningkatan kerapatan partikel melipatgandakan peluang pertemuan antarmolekul.
                  </p>
                </div>
              </div>
            </div>

            {/* Navigasi Bawah Subbab 2.1 */}
            <div className="module-bottom-nav" style={{ marginTop: '1.75rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onPrevChapter}>
                ← Kembali ke Bab 1: Mengenal Laju
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setActiveSectionId('sec-2-2');
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                Lanjut ke Subbab 2.2: Tumbukan Antarpartikel →
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            SUBBAB 2.2: TUMBUKAN ANTARPARTIKEL
            ========================================================================= */}
        {activeSectionId === 'sec-2-2' && (
          <div className="subbab-section-container animate-fade-in">
            {/* Pertanyaan Pemantik */}
            <div className="spark-question-card">
              <div className="spark-header">
                <span className="spark-badge">PERTANYAAN PEMANTIK</span>
                <span className="spark-tag">Dunia Submikroskopis</span>
              </div>
              <h2 className="spark-title">
                Jika Terjadi 10²⁸ Tumbukan per Detik, Mengapa Reaksi Tidak Tuntas Seketika?
              </h2>
              <p className="spark-desc">
                Berdasarkan teori kinetik materi, molekul gas pada suhu kamar bergerak dengan kecepatan ratusan meter
                per detik dan mengalami lebih dari 10²⁸ benturan setiap detiknya. Jika setiap benturan menghasilkan reaksi,
                semua campuran kimia di bumi akan habis bereaksi dalam sekejap mata. <strong>Mengapa sebagian besar benturan
                antarpartikel di alam hanya saling memantulkan molekul tanpa menghasilkan produk reaksi baru?</strong>
              </p>
            </div>

            {/* Penjelasan Konsep Gerak Acak Kinetik, Tumbukan Lenting & Pembentukan Produk */}
            <div className="concept-explanation-card">
              <div className="concept-card-top">
                <span className="concept-badge">KONSEPSI ILMIAH</span>
                <span className="concept-meta">Teori Kinetik Materi &amp; Pembentukan Produk</span>
              </div>
              <h3 className="concept-heading">Dinamika Gerak Acak, Benturan Elastis, &amp; Terbentuknya Produk</h3>
              <p className="concept-text">
                Partikel dalam wujud gas dan cair selalu bergerak lurus secara acak (<em>gerak Brown</em>) ke segala arah
                dengan distribusi energi kinetik yang berbeda-beda (distribusi Maxwell-Boltzmann). Saat bertabrakan, sebagian besar
                tumbukan berupa <strong>tumbukan lenting sempurna (elastis)</strong>: partikel memantul kembali seperti bola biliar
                tanpa terjadi pemutusan atau pembentukan ikatan kimia. Hanya sebagian kecil tumbukan bertenaga cukup dan tepat arah yang
                membentuk molekul produk baru (<code>A + B → AB</code>).
              </p>

              {/* Analogi Kehidupan Sehari-hari */}
              <div className="scientific-note-box" style={{ marginTop: '1rem' }}>
                <div className="note-icon" aria-hidden="true">🎪</div>
                <div>
                  <strong>Analogi Kerumunan di Pasar Malam yang Padat:</strong>
                  <p>
                    Di lorong pasar malam yang ramai, ribuan pengunjung berjalan acak dan saling bersenggolan bahu setiap detik.
                    Namun, apakah setiap senggolan membuat orang berjabat tangan atau bertukar barang? Tentu tidak!
                    Mayoritas senggolan hanya membuat orang memantul menghindar dan melangkah ke arah lain.
                    Hanya pertemuan terarah dengan tujuan dan interaksi yang cukup kuat yang menghasilkan kesepakatan baru.
                  </p>
                </div>
              </div>

              {/* Contoh Penerapan Nyata Subbab 2.2 */}
              <div className="scientific-note-box" style={{ marginTop: '0.85rem', background: '#eff6ff', borderColor: '#bfdbfe' }}>
                <div className="note-icon" aria-hidden="true">🌬️</div>
                <div>
                  <strong style={{ color: '#1e3a8a' }}>Contoh Penerapan Nyata: Gas Nitrogen (N₂) dan Oksigen (O₂) di Atmosfer</strong>
                  <p style={{ color: '#1e40af' }}>
                    Udara yang kita hirup terdiri atas sekitar 78% gas N₂ dan 21% gas O₂ yang terus bertumbukan triliunan kali setiap detik. Untungnya, pada suhu kamar hampir 100% tumbukan keduanya bersifat lenting tanpa reaksi! Reaksi pembentukan gas NO beracun (N₂ + O₂ → 2 NO) hanya terjadi saat suhu amat ekstrem seperti di dalam sambaran petir atau ruang bakar mesin bersuhu tinggi.
                  </p>
                </div>
              </div>
            </div>

            {/* Aktivitas Interaktif 2.2: Kamar Animasi Partikel, Tumbukan & Pembentukan Produk */}
            <div className="chamber-visual-card" style={{ marginTop: '1.5rem', background: '#0f172a' }}>
              <div className="chamber-header">
                <div>
                  <span className="chamber-label">AKTIVITAS INTERAKTIF 2.2 • SIMULASI LIVE</span>
                  <h4 style={{ color: '#ffffff', margin: '0.2rem 0 0 0', fontSize: '1rem', fontWeight: 800 }}>
                    Kamar Gerak Partikel: Proses Tumbukan &amp; Pembentukan Produk (A + B → AB)
                  </h4>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="status-label">Benturan: <strong>{chamberStats.collisions}</strong></span>
                  <span className="status-label" style={{ background: '#14532d', color: '#86efac' }}>
                    Produk AB: <strong>{chamberStats.products}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '0.3rem 0.75rem' }}
                    onClick={() => setIsChamberPlaying((prev) => !prev)}
                  >
                    {isChamberPlaying ? '⏸ Jeda' : '▶ Putar'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '0.3rem 0.75rem' }}
                    onClick={initChamberParticles}
                  >
                    ↻ Ulang Partikel
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', margin: '0.75rem 0' }}>
                <canvas
                  ref={canvasRef}
                  width={560}
                  height={220}
                  style={{ width: '100%', maxWidth: '560px', height: '220px', background: '#020617', borderRadius: '8px', border: '1px solid #1e293b' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #1e293b' }}>
                <div style={{ display: 'flex', gap: '0.9rem', fontSize: '0.78rem', color: '#cbd5e1', flexWrap: 'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }}></span>
                    Reaktan A ({chamberStats.reactantsA})
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: '#0284c7' }}></span>
                    Reaktan B ({chamberStats.reactantsB})
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', border: '2px solid #22c55e', background: '#ef4444' }}></span>
                    Produk AB ({chamberStats.products})
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Mode:</span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      fontSize: '0.72rem',
                      padding: '0.2rem 0.55rem',
                      background: chamberMode === 'elastis' ? '#2563eb' : '#1e293b',
                      color: chamberMode === 'elastis' ? '#ffffff' : '#94a3b8',
                      borderColor: chamberMode === 'elastis' ? '#2563eb' : '#334155',
                    }}
                    onClick={() => setChamberMode('elastis')}
                  >
                    Hanya Pantul (Elastis)
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      fontSize: '0.72rem',
                      padding: '0.2rem 0.55rem',
                      background: chamberMode === 'reaksi' ? '#16a34a' : '#1e293b',
                      color: chamberMode === 'reaksi' ? '#ffffff' : '#94a3b8',
                      borderColor: chamberMode === 'reaksi' ? '#16a34a' : '#334155',
                    }}
                    onClick={() => setChamberMode('reaksi')}
                  >
                    Bentuk Produk (AB)
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Energi Kinetik:</span>
                  {(['lambat', 'sedang', 'cepat'] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      className={`btn btn-secondary ${chamberSpeed === spd ? 'active' : ''}`}
                      style={{
                        fontSize: '0.72rem',
                        padding: '0.2rem 0.5rem',
                        background: chamberSpeed === spd ? '#2563eb' : '#1e293b',
                        color: chamberSpeed === spd ? '#ffffff' : '#94a3b8',
                        borderColor: chamberSpeed === spd ? '#2563eb' : '#334155',
                      }}
                      onClick={() => setChamberSpeed(spd)}
                    >
                      {spd === 'lambat' ? 'Rendah' : spd === 'sedang' ? 'Sedang' : 'Tinggi'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Navigasi Bawah Subbab 2.2 */}
            <div className="module-bottom-nav" style={{ marginTop: '1.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setActiveSectionId('sec-2-1');
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                ← Kembali ke Subbab 2.1
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setActiveSectionId('sec-2-3');
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                Lanjut ke Subbab 2.3: Tumbukan Efektif &amp; Tidak Efektif →
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            SUBBAB 2.3: TUMBUKAN EFEKTIF DAN TIDAK EFEKTIF
            ========================================================================= */}
        {activeSectionId === 'sec-2-3' && (
          <div className="subbab-section-container animate-fade-in">
            {/* Pertanyaan Pemantik */}
            <div className="spark-question-card">
              <div className="spark-header">
                <span className="spark-badge">PERTANYAAN PEMANTIK</span>
                <span className="spark-tag">Syarat Reaksi Kimia</span>
              </div>
              <h2 className="spark-title">
                Dua Molekul Saling Bertabrakan Sangat Kencang, Apakah Pasti Menghasilkan Reaksi?
              </h2>
              <p className="spark-desc">
                Seringkali kita mengira bahwa semakin kencang partikel menabrak, reaksi pasti langsung terjadi.
                Namun jika dua molekul bertabrakan dengan energi sangat dahsyat tetapi pada sisi atom yang keliru
                (bukan atom yang akan membentuk ikatan baru), molekul tersebut tetap memantul tanpa bereaksi.
                <strong> Apa saja dua syarat mutlak yang membedakan tumbukan efektif dan tumbukan tidak efektif?</strong>
              </p>
            </div>

            {/* Pemaparan Konsep Dua Syarat Mutlak */}
            <div className="concept-explanation-card">
              <div className="concept-card-top">
                <span className="concept-badge">KONSEPSI ILMIAH</span>
                <span className="concept-meta">Dua Kriteria Mutlak Terjadinya Reaksi Kimia</span>
              </div>
              <h3 className="concept-heading">Membedakan Tumbukan Efektif dan Tumbukan Tidak Efektif</h3>
              <p className="concept-text">
                <strong>Tumbukan efektif</strong> adalah tumbukan yang berhasil menghasilkan pemutusan ikatan lama dan pembentukan ikatan baru.
                Suatu tumbukan hanya akan berstatus efektif jika memenuhi KEDUA syarat berikut secara bersamaan; jika salah satu tidak terpenuhi,
                terjadilah <strong>tumbukan tidak efektif</strong>:
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', margin: '1rem 0' }}>
                <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: '10px', padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                    <span style={{ background: '#16a34a', color: '#fff', width: '22px', height: '22px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.75rem' }}>1</span>
                    <strong style={{ color: '#166534', fontSize: '0.95rem' }}>Syarat Energi: E ≥ Ea</strong>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#14532d', lineHeight: 1.45 }}>
                    Partikel harus bertumbukan dengan energi kinetik total yang sama dengan atau melebihi <strong>Energi Aktivasi (Ea)</strong> agar mampu mengatasi gaya tolak awan elektron dan meregangkan ikatan lama.
                  </p>
                </div>

                <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: '10px', padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                    <span style={{ background: '#16a34a', color: '#fff', width: '22px', height: '22px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.75rem' }}>2</span>
                    <strong style={{ color: '#166534', fontSize: '0.95rem' }}>Syarat Orientasi: Posisi Tepat</strong>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: '#14532d', lineHeight: 1.45 }}>
                    Molekul harus bertumbukan pada geometri dan sudut ruang yang tepat, di mana atom-atom yang akan berikatan saling berhadapan langsung tanpa terhalang gugus lain.
                  </p>
                </div>
              </div>

              {/* Analogi Kunci dan Gembok */}
              <div className="scientific-note-box" style={{ marginTop: '0.75rem' }}>
                <div className="note-icon" aria-hidden="true">🔑</div>
                <div>
                  <strong>Analogi Kunci dan Gembok:</strong>
                  <p>
                    Untuk membuka pintu yang terkunci, memasukkan anak kunci ke lubang gembok harus pada posisi yang pas (orientasi benar).
                    Setelah posisinya pas, Anda juga harus memutar anak kunci dengan tenaga yang cukup (energi cukup).
                    Jika anak kunci diputar terbalik (orientasi salah), sekuat apa pun tenaga Anda, gembok tidak akan terbuka!
                    Sebaliknya jika posisinya sudah pas tetapi Anda tidak memutarnya (energi kurang), gembok tetap terkunci.
                  </p>
                </div>
              </div>

              {/* Contoh Penerapan Nyata Subbab 2.3 */}
              <div className="scientific-note-box" style={{ marginTop: '0.85rem', background: '#eff6ff', borderColor: '#bfdbfe' }}>
                <div className="note-icon" aria-hidden="true">🧬</div>
                <div>
                  <strong style={{ color: '#1e3a8a' }}>Contoh Penerapan Nyata: Reaksi Ozon di Atmosfer &amp; Kerja Enzim</strong>
                  <p style={{ color: '#1e40af' }}>
                    Pada reaksi gas buang kendaraan NO(g) + O₃(g) → NO₂(g) + O₂(g), atom Nitrogen (N) dari molekul NO harus menumbuk salah satu atom Oksigen ujung pada ozon (O₃) agar terbentuk NO₂. Jika sisi atom Oksigen dari NO yang menumbuk ozon, reaksi gagal total. Prinsip kesesuaian posisi ini juga menjadi dasar kerja spesifik enzim-substrat dalam pencernaan tubuh manusia.
                  </p>
                </div>
              </div>
            </div>

            {/* Simulasi Interaktif 2.3: Uji Tumbukan Efektif vs Tidak Efektif */}
            <div className="coll-sim-box">
              <div className="section-title-wrap">
                <span className="content-category-tag" style={{ background: '#e0f2fe', color: '#0369a1' }}>SIMULASI INTERAKTIF 2.3</span>
                <h3 className="section-title" style={{ fontSize: '1.15rem' }}>
                  Simulator Tumbukan Efektif vs Tidak Efektif: NO(g) + O₃(g) → NO₂(g) + O₂(g)
                </h3>
                <p className="section-subtitle">
                  Atur kondisi <strong>Energi Kinetik</strong> dan <strong>Orientasi Molekul</strong> (atau pilih cepat dari 4 kartu skenario di bawah), lalu jalankan tumbukan untuk mengamati perbedaannya:
                </p>
              </div>

              {/* Kontrol Langsung Dua Variabel (Energi & Orientasi) */}
              <div className="sim-toggle-grid">
                <div className="sim-control-panel">
                  <span className="sim-control-label">1. Variabel Energi Kinetik Tumbukan:</span>
                  <div className="sim-pill-group">
                    <button
                      type="button"
                      className={`sim-pill-btn ${!simEnergyHigh ? 'active-bad' : ''}`}
                      onClick={() => { setSimEnergyHigh(false); setCollisionStep('idle'); setIsColliding(false); }}
                    >
                      🐢 Energi Rendah (E &lt; Ea)
                    </button>
                    <button
                      type="button"
                      className={`sim-pill-btn ${simEnergyHigh ? 'active-ok' : ''}`}
                      onClick={() => { setSimEnergyHigh(true); setCollisionStep('idle'); setIsColliding(false); }}
                    >
                      ⚡ Energi Cukup (E ≥ Ea)
                    </button>
                  </div>
                </div>

                <div className="sim-control-panel">
                  <span className="sim-control-label">2. Variabel Orientasi Ruang Molekul NO:</span>
                  <div className="sim-pill-group">
                    <button
                      type="button"
                      className={`sim-pill-btn ${!simOrientationRight ? 'active-bad' : ''}`}
                      onClick={() => { setSimOrientationRight(false); setCollisionStep('idle'); setIsColliding(false); }}
                    >
                      🔄 Keliru (Sisi O menghadap O₃)
                    </button>
                    <button
                      type="button"
                      className={`sim-pill-btn ${simOrientationRight ? 'active-ok' : ''}`}
                      onClick={() => { setSimOrientationRight(true); setCollisionStep('idle'); setIsColliding(false); }}
                    >
                      🎯 Tepat (Sisi N menghadap O₃)
                    </button>
                  </div>
                </div>
              </div>

              {/* Pemilihan Cepat 4 Skenario */}
              <div className="scenario-cards-grid">
                <button
                  type="button"
                  className={`scenario-pick-btn ${selectedScenario === 'low-wrong' ? 'selected' : ''}`}
                  onClick={() => applyScenarioPreset('low-wrong')}
                >
                  <div className="scenario-title">
                    <span>Skenario 1: Energi Rendah &amp; Orientasi Salah</span>
                  </div>
                  <p className="scenario-desc">Molekul melaju lambat dan sisi atom O menabrak atom O pada O₃.</p>
                  <div className="scenario-badge-row">
                    <span className="scenario-cond-badge bad">Energi: E &lt; Ea</span>
                    <span className="scenario-cond-badge bad">Orientasi: Keliru</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`scenario-pick-btn ${selectedScenario === 'high-wrong' ? 'selected' : ''}`}
                  onClick={() => applyScenarioPreset('high-wrong')}
                >
                  <div className="scenario-title">
                    <span>Skenario 2: Energi Tinggi &amp; Orientasi Salah</span>
                  </div>
                  <p className="scenario-desc">Menabrak sangat kencang, tetapi sisi O dari NO yang menghantam O₃.</p>
                  <div className="scenario-badge-row">
                    <span className="scenario-cond-badge ok">Energi: E ≥ Ea</span>
                    <span className="scenario-cond-badge bad">Orientasi: Keliru</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`scenario-pick-btn ${selectedScenario === 'low-correct' ? 'selected' : ''}`}
                  onClick={() => applyScenarioPreset('low-correct')}
                >
                  <div className="scenario-title">
                    <span>Skenario 3: Orientasi Tepat &amp; Energi Rendah</span>
                  </div>
                  <p className="scenario-desc">Atom N tepat menghadap atom O ujung O₃, namun tumbukan terlalu lemah.</p>
                  <div className="scenario-badge-row">
                    <span className="scenario-cond-badge bad">Energi: E &lt; Ea</span>
                    <span className="scenario-cond-badge ok">Orientasi: Tepat</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`scenario-pick-btn ${selectedScenario === 'high-correct' ? 'selected' : ''}`}
                  onClick={() => applyScenarioPreset('high-correct')}
                >
                  <div className="scenario-title">
                    <span>Skenario 4: Orientasi Tepat &amp; Energi Cukup</span>
                  </div>
                  <p className="scenario-desc">Atom N menabrak O ujung dengan energi kinetik tinggi melampaui Ea.</p>
                  <div className="scenario-badge-row">
                    <span className="scenario-cond-badge ok">Energi: E ≥ Ea</span>
                    <span className="scenario-cond-badge ok">Orientasi: Tepat</span>
                  </div>
                </button>
              </div>

              {/* Arena Visualisasi Animasi Tumbukan SVG */}
              <div className="collision-arena-card">
                <div className="collision-arena-header">
                  <div>
                    <span className="arena-title">ARENA BENTURAN SUBMIKROSKOPIS</span>
                    <div style={{ fontSize: '0.85rem', color: '#1e293b', fontWeight: 500 }}>
                      Target Ikatan Baru: Atom <strong style={{ color: '#1d4ed8' }}>N (Biru)</strong> harus menumbuk atom <strong style={{ color: '#dc2626' }}>O ujung (Merah)</strong> milik O₃
                    </div>
                  </div>

                  <div className="arena-action-row">
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ fontSize: '0.88rem', padding: '0.6rem 1.25rem' }}
                      onClick={handleRunCollision}
                      disabled={isColliding}
                    >
                      {isColliding ? '⏳ Sedang Bertumbukan...' : '🚀 Jalankan Tumbukan Partikel'}
                    </button>
                  </div>
                </div>

                <div style={{ position: 'relative' }}>
                  <svg viewBox="0 0 540 205" className="collision-svg-stage">
                    {/* Latar Grid Halus Cerah */}
                    <defs>
                      <pattern id="arenaLightGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                        <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#f1f5f9" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width="540" height="205" fill="url(#arenaLightGrid)" />

                    {/* Sumbu & Titik Temu Tengah */}
                    <line x1="270" y1="18" x2="270" y2="176" stroke="#94a3b8" strokeDasharray="4" strokeWidth="1.5" />
                    <text x="270" y="193" fill="#334155" fontSize="11" fontWeight="bold" textAnchor="middle">
                      Zona Benturan (Collision Zone)
                    </text>

                    {/* Helper visual posisi atom NO:
                        Jika orientasi TEPAT: O di kiri (-14), N di kanan (+16) sehingga N menghadap O3!
                        Jika orientasi KELIRU: N di kiri (-16), O di kanan (+14) sehingga O menabrak O3! */}
                    {collisionStep === 'idle' && (
                      <>
                        {/* MOLEKUL 1: NO (KIRI) */}
                        <g transform="translate(85, 98)">
                          {simOrientationRight ? (
                            <>
                              <circle cx="-14" cy="0" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <text x="-14" y="4" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">O</text>
                              <circle cx="16" cy="0" r="16" fill="#2563eb" stroke="#1e40af" strokeWidth="2" />
                              <text x="16" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                              <text x="0" y="36" fill="#1d4ed8" fontSize="11.5" textAnchor="middle" fontWeight="bold">O=N (Orientasi Tepat)</text>
                            </>
                          ) : (
                            <>
                              <circle cx="-16" cy="0" r="16" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                              <text x="-16" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                              <circle cx="14" cy="0" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="2" />
                              <text x="14" y="4" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">O</text>
                              <text x="0" y="36" fill="#dc2626" fontSize="11.5" textAnchor="middle" fontWeight="bold">N=O (Orientasi Keliru)</text>
                            </>
                          )}
                          {/* Panah indikator energi kinetik */}
                          {simEnergyHigh ? (
                            <path d="M 42 0 L 82 0 M 74 -5 L 82 0 L 74 5" fill="none" stroke="#d97706" strokeWidth="3.2" />
                          ) : (
                            <path d="M 42 0 L 62 0 M 56 -4 L 62 0 L 56 4" fill="none" stroke="#64748b" strokeWidth="2.2" strokeDasharray="3" />
                          )}
                        </g>

                        {/* MOLEKUL 2: O3 (KANAN) */}
                        <g transform="translate(435, 98)">
                          <circle cx="-22" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                          <circle cx="0" cy="-8" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                          <circle cx="22" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                          <text x="-22" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                          <text x="0" y="-4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                          <text x="22" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                          <text x="0" y="36" fill="#b91c1c" fontSize="11.5" textAnchor="middle" fontWeight="bold">O₃ (Ozon)</text>
                          {simEnergyHigh ? (
                            <path d="M -42 0 L -82 0 M -74 -5 L -82 0 L -74 5" fill="none" stroke="#d97706" strokeWidth="3.2" />
                          ) : (
                            <path d="M -42 0 L -62 0 M -56 -4 L -62 0 L -56 4" fill="none" stroke="#64748b" strokeWidth="2.2" strokeDasharray="3" />
                          )}
                        </g>
                      </>
                    )}

                    {/* TAHAP MENDEKAT (APPROACHING) */}
                    {collisionStep === 'approaching' && (
                      <>
                        <g transform="translate(200, 98)">
                          {simOrientationRight ? (
                            <>
                              <circle cx="-14" cy="0" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <text x="-14" y="4" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">O</text>
                              <circle cx="16" cy="0" r="16" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                              <text x="16" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                            </>
                          ) : (
                            <>
                              <circle cx="-16" cy="0" r="16" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                              <text x="-16" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                              <circle cx="14" cy="0" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <text x="14" y="4" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">O</text>
                            </>
                          )}
                          <line x1={simEnergyHigh ? -55 : -35} y1="0" x2="-32" y2="0" stroke={simEnergyHigh ? '#d97706' : '#64748b'} strokeWidth={simEnergyHigh ? 3.5 : 2} />
                        </g>

                        <g transform="translate(340, 98)">
                          <circle cx="-22" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                          <circle cx="0" cy="-8" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                          <circle cx="22" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                          <text x="-22" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                          <text x="0" y="-4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                          <text x="22" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                          <line x1={simEnergyHigh ? 55 : 35} y1="0" x2="38" y2="0" stroke={simEnergyHigh ? '#d97706' : '#64748b'} strokeWidth={simEnergyHigh ? 3.5 : 2} />
                        </g>
                      </>
                    )}

                    {/* TAHAP KONTAK (CONTACT) */}
                    {collisionStep === 'contact' && (
                      <>
                        {selectedScenario === 'high-correct' ? (
                          // Kompleks Teraktivasi Berpendar
                          <g transform="translate(270, 98)">
                            <circle cx="0" cy="0" r="54" fill="rgba(245, 158, 11, 0.18)" stroke="#d97706" strokeWidth="2.5" strokeDasharray="4" />
                            <circle cx="-38" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                            <text x="-38" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                            <circle cx="-12" cy="0" r="15" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                            <text x="-12" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                            <circle cx="14" cy="0" r="13" fill="#ef4444" stroke="#d97706" strokeWidth="2.5" />
                            <text x="14" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                            <circle cx="36" cy="-8" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                            <text x="36" y="-4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                            <circle cx="56" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                            <text x="56" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                            <text x="8" y="-38" fill="#b45309" fontSize="12" fontWeight="bold" textAnchor="middle">
                              [O=N···O···O₂]‡ (Kompleks Teraktivasi)
                            </text>
                          </g>
                        ) : (
                          // Benturan Memantul Tanpa Reaksi (5 atom tetap terpisah ikatannya)
                          <g transform="translate(270, 98)">
                            {simOrientationRight ? (
                              <>
                                <circle cx="-42" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                                <text x="-42" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                                <circle cx="-16" cy="0" r="15" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                                <text x="-16" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                              </>
                            ) : (
                              <>
                                <circle cx="-42" cy="0" r="15" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                                <text x="-42" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                                <circle cx="-16" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                                <text x="-16" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                              </>
                            )}
                            <circle cx="14" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                            <text x="14" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                            <circle cx="36" cy="-8" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                            <text x="36" y="-4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                            <circle cx="56" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                            <text x="56" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>

                            <line x1="-5" y1="-22" x2="7" y2="22" stroke="#dc2626" strokeWidth="3" />
                            <line x1="7" y1="-22" x2="-5" y2="22" stroke="#dc2626" strokeWidth="3" />
                            <text x="4" y="-34" fill="#dc2626" fontSize="11.5" fontWeight="bold" textAnchor="middle">
                              {!simEnergyHigh && !simOrientationRight
                                ? 'Energi Kurang & Orientasi Keliru → Memantul!'
                                : !simOrientationRight
                                  ? 'Orientasi Keliru (O menabrak O) → Memantul!'
                                  : 'Energi Kurang (E < Ea) → Memantul!'}
                            </text>
                          </g>
                        )}
                      </>
                    )}

                    {/* TAHAP HASIL AKHIR (RESULT) */}
                    {collisionStep === 'result' && (
                      <>
                        {selectedScenario === 'high-correct' ? (
                          // Berhasil Reaksi: NO2 dan O2
                          <>
                            <g transform="translate(140, 98)">
                              <circle cx="-14" cy="8" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <text x="-14" y="12" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                              <circle cx="0" cy="-6" r="15" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                              <text x="0" y="-1" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                              <circle cx="14" cy="8" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <text x="14" y="12" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                              <text x="0" y="38" fill="#15803d" fontSize="12" fontWeight="bold" textAnchor="middle">NO₂ (Produk Baru)</text>
                            </g>
                            <g transform="translate(400, 98)">
                              <circle cx="-13" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <circle cx="13" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <text x="-13" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                              <text x="13" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                              <text x="0" y="38" fill="#15803d" fontSize="12" fontWeight="bold" textAnchor="middle">O₂ (Produk Baru)</text>
                            </g>
                          </>
                        ) : (
                          // Gagal Reaksi: Molekul Memantul Kembali tanpa perubahan ikatan
                          <>
                            <g transform="translate(85, 98)">
                              {simOrientationRight ? (
                                <>
                                  <circle cx="-14" cy="0" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                                  <text x="-14" y="4" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">O</text>
                                  <circle cx="16" cy="0" r="16" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                                  <text x="16" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                                </>
                              ) : (
                                <>
                                  <circle cx="-16" cy="0" r="16" fill="#2563eb" stroke="#1e40af" strokeWidth="1.5" />
                                  <text x="-16" y="5" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">N</text>
                                  <circle cx="14" cy="0" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                                  <text x="14" y="4" fill="#ffffff" fontSize="11" fontWeight="bold" textAnchor="middle">O</text>
                                </>
                              )}
                              <text x="0" y="36" fill="#dc2626" fontSize="11.5" fontWeight="bold" textAnchor="middle">NO (Tetap / Memantul)</text>
                              <path d="M -36 0 L -58 0 M -52 -4 L -58 0 L -52 4" fill="none" stroke="#64748b" strokeWidth="2.2" strokeDasharray="3" />
                            </g>
                            <g transform="translate(435, 98)">
                              <circle cx="-22" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <circle cx="0" cy="-8" r="14" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <circle cx="22" cy="0" r="13" fill="#ef4444" stroke="#b91c1c" strokeWidth="1.5" />
                              <text x="-22" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                              <text x="0" y="-4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                              <text x="22" y="4" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">O</text>
                              <text x="0" y="36" fill="#dc2626" fontSize="11.5" fontWeight="bold" textAnchor="middle">O₃ (Tetap / Memantul)</text>
                              <path d="M 38 0 L 60 0 M 54 -4 L 60 0 L 54 4" fill="none" stroke="#64748b" strokeWidth="2.2" strokeDasharray="3" />
                            </g>
                          </>
                        )}
                      </>
                    )}
                  </svg>
                </div>

                {/* Banner Status Hasil */}
                <div className={`collision-status-bar ${selectedScenario === 'high-correct' && collisionStep === 'result' ? 'success' : collisionStep === 'result' ? 'fail' : 'idle'}`}>
                  {collisionStep === 'idle' && (
                    <span>💡 Klik tombol <strong>"Jalankan Tumbukan Partikel"</strong> untuk menguji kombinasi Energi &amp; Orientasi yang Anda pilih.</span>
                  )}
                  {collisionStep === 'approaching' && <span>⏳ Kedua molekul sedang melaju mendekati zona benturan...</span>}
                  {collisionStep === 'contact' && <span>⚡ Partikel bertabrakan di zona tengah! Mengevaluasi syarat energi &amp; orientasi ruang...</span>}
                  {collisionStep === 'result' && (
                    <>
                      {selectedScenario === 'high-correct' ? (
                        <div>
                          <strong>🎉 TUMBUKAN EFEKTIF BERHASIL! (Reaksi Terjadi)</strong>
                          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                            Energi kinetik melampaui Ea (E ≥ Ea) DAN atom N menabrak atom O ujung dengan tepat.
                            Kompleks teraktivasi terbentuk sesaat dan meluruh menghasilkan produk baru: <strong>NO₂ + O₂</strong>.
                          </p>
                        </div>
                      ) : (
                        <div>
                          <strong>❌ TUMBUKAN TIDAK EFEKTIF (Reaksi Gagal)</strong>
                          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.82rem', opacity: 0.9 }}>
                            {selectedScenario === 'low-wrong' && 'Reaksi gagal karena energi kinetik tidak cukup (E < Ea) dan orientasi ruang keliru (O menabrak O). Molekul memantul kembali.'}
                            {selectedScenario === 'high-wrong' && 'Meskipun energi kinetik tinggi (E ≥ Ea), orientasi ruang salah (atom O dari NO menabrak atom O pada ozon) sehingga ikatan baru N−O gagal terbentuk. Molekul hanya memantul kencang!'}
                            {selectedScenario === 'low-correct' && 'Meskipun orientasi sudut sudah tepat (N menghadap O), energi tumbukan terlalu rendah (E < Ea) sehingga tidak sanggup memutus ikatan O−O pada ozon. Molekul memantul kembali.'}
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Navigasi Bawah Subbab 2.3 */}
            <div className="module-bottom-nav" style={{ marginTop: '1.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setActiveSectionId('sec-2-2');
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                ← Kembali ke Subbab 2.2
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setActiveSectionId('sec-2-4');
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                Lanjut ke Subbab 2.4: Energi Aktivasi &amp; Orientasi Tumbukan →
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            SUBBAB 2.4: ENERGI AKTIVASI DAN ORIENTASI TUMBUKAN
            ========================================================================= */}
        {activeSectionId === 'sec-2-4' && (
          <div className="subbab-section-container animate-fade-in">
            {/* Pertanyaan Pemantik */}
            <div className="spark-question-card">
              <div className="spark-header">
                <span className="spark-badge">PERTANYAAN PEMANTIK</span>
                <span className="spark-tag">Dinamika Bukit Energi &amp; Arah Tumbukan</span>
              </div>
              <h2 className="spark-title">
                Mengapa Mendorong Batu Melewati Puncak Bukit Memerlukan Tenaga Ekstra dan Arah Dorongan yang Tepat?
              </h2>
              <p className="spark-desc">
                Bayangkan sebuah batu besar di dasar lembah yang ingin digelindingkan melewati celah sempit di puncak bukit menuju lembah sebelah.
                Meskipun lembah tujuan jauh lebih rendah, batu tidak akan pernah meluncur ke sana dengan sendirinya tanpa didorong ke puncak
                dan diarahkan tepat melewati celah bukit.
                <strong> Bagaimana analogi bukit dan celah ini menggambarkan peran Energi Aktivasi (Ea) dan Orientasi Tumbukan?</strong>
              </p>
            </div>

            {/* Pemaparan Konsep Energi Aktivasi & Orientasi Tumbukan */}
            <div className="concept-explanation-card">
              <div className="concept-card-top">
                <span className="concept-badge">KONSEPSI ILMIAH</span>
                <span className="concept-meta">Svante Arrhenius (1889) • Faktor Energi &amp; Faktor Sterik (Orientasi)</span>
              </div>
              <h3 className="concept-heading">Energi Aktivasi (Ea), Kompleks Teraktivasi, &amp; Orientasi Tumbukan</h3>
              <p className="concept-text">
                <strong>Energi Aktivasi (Ea)</strong> adalah energi kinetik minimum yang harus dimiliki partikel pereaksi saat bertumbukan
                agar mampu membentuk <strong>kompleks teraktivasi</strong> (keadaan transisi di puncak kurva) sebelum meluruh menjadi produk.
                Selain melampaui ambang Ea, peluang reaksi juga dikendalikan oleh <strong>faktor orientasi tumbukan (faktor sterik)</strong>:
                molekul berukuran kompleks dan bercabang membutuhkan sudut tumbukan yang sangat spesifik agar gugus reaktifnya dapat saling bertemu.
              </p>

              {/* Analogi Korek Api Gesek */}
              <div className="scientific-note-box" style={{ margin: '1rem 0' }}>
                <div className="note-icon" aria-hidden="true">🔥</div>
                <div>
                  <strong>Analogi Batang Korek Api Gesek:</strong>
                  <p>
                    Kepala korek api mengandung kalium klorat dan fosfor yang sangat mudah terbakar (reaksi eksoterm kuat).
                    Namun korek api tetap aman disimpan bertahun-tahun di dalam kotaknya karena terhalang bukit Ea yang tinggi.
                    Saat kepala korek digesekkan tepat pada bidang kasar kotak (orientasi bidang gesek benar), energi gesekan memberikan kalor sesaat
                    yang melampaui bukit Ea sehingga nyala api pun menyala!
                  </p>
                </div>
              </div>

              {/* Contoh Penerapan Nyata Subbab 2.4 */}
              <div className="scientific-note-box" style={{ marginTop: '0.85rem', background: '#eff6ff', borderColor: '#bfdbfe' }}>
                <div className="note-icon" aria-hidden="true">⚡</div>
                <div>
                  <strong style={{ color: '#1e3a8a' }}>Contoh Penerapan Nyata: Busi Kendaraan Bermotor &amp; Kantung Udara (Airbag)</strong>
                  <p style={{ color: '#1e40af' }}>
                    Di dalam ruang silinder mesin motor, campuran bensin dan udara tidak menyala sebelum mendapat percikan listrik dari busi untuk melewati bukit Ea-nya. Demikian pula pada sistem keselamatan <em>airbag</em> mobil: natrium azida (NaN₃) tetap stabil selama bertahun-tahun, dan hanya terurai cepat menghasilkan gas N₂ saat sensor benturan memicu pemanas listrik untuk melampaui Ea reaksi penguraiannya.
                  </p>
                </div>
              </div>
            </div>

            {/* Visualisasi Interaktif Diagram Profil Energi Potensial */}
            <div className="labsheet-section" style={{ marginTop: '1.25rem' }}>
              <div className="lab-formula-box">
                <div className="formula-header">
                  <span className="formula-tag">DIAGRAM PROFIL BUKIT ENERGI POTENSIAL</span>
                  <div className="diagram-toggle-group">
                    <button
                      type="button"
                      className={`toggle-btn ${energyDiagramType === 'eksoterm' ? 'active' : ''}`}
                      onClick={() => setEnergyDiagramType('eksoterm')}
                    >
                      Reaksi Eksoterm (ΔH &lt; 0)
                    </button>
                    <button
                      type="button"
                      className={`toggle-btn ${energyDiagramType === 'endoterm' ? 'active' : ''}`}
                      onClick={() => setEnergyDiagramType('endoterm')}
                    >
                      Reaksi Endoterm (ΔH &gt; 0)
                    </button>
                  </div>
                </div>

                <div className="energy-diagram-wrapper">
                  <svg viewBox="0 0 540 245" className="energy-svg" role="img" aria-label="Diagram profil energi reaksi">
                    {/* Sumbu Koordinat */}
                    <line x1="55" y1="20" x2="55" y2="215" stroke="#94a3b8" strokeWidth="2" />
                    <line x1="55" y1="215" x2="515" y2="215" stroke="#94a3b8" strokeWidth="2" />
                    <text x="58" y="15" fill="#475569" fontSize="11" textAnchor="start" fontWeight="bold">Energi Potensial (kJ/mol) ↑</text>
                    <text x="515" y="234" fill="#475569" fontSize="11" textAnchor="end">Koordinat Reaksi (Jalannya Reaksi) →</text>

                    {energyDiagramType === 'eksoterm' ? (
                      <>
                        {/* Kurva Eksoterm: Reaktan=135, Puncak=48, Produk=175 */}
                        <path
                          d="M 65 135 L 130 135 C 190 135, 220 48, 275 48 C 330 48, 360 175, 420 175 L 490 175"
                          fill="none"
                          stroke="#2563eb"
                          strokeWidth="3.5"
                        />

                        {/* Garis Dasar Reaktan */}
                        <line x1="130" y1="135" x2="275" y2="135" stroke="#94a3b8" strokeDasharray="4" />
                        <text x="68" y="127" fill="#1e3a8a" fontSize="11.5" fontWeight="bold">Pereaksi (Reaktan)</text>
                        <text x="68" y="150" fill="#64748b" fontSize="10">E = 50 kJ/mol</text>

                        {/* Puncak Kompleks Teraktivasi */}
                        <circle cx="275" cy="48" r="6" fill="#ea580c" />
                        <text x="275" y="26" fill="#c2410c" fontSize="11.5" textAnchor="middle" fontWeight="bold">
                          [Kompleks Teraktivasi]‡
                        </text>
                        <text x="275" y="38" fill="#ea580c" fontSize="10" textAnchor="middle" fontWeight="bold">
                          Puncak = 130 kJ/mol
                        </text>

                        {/* Panah Ea */}
                        <line x1="252" y1="135" x2="252" y2="54" stroke="#ea580c" strokeWidth="2.5" />
                        <polygon points="252,50 248,58 256,58" fill="#ea580c" />
                        <text x="242" y="95" fill="#ea580c" fontSize="11" textAnchor="end" fontWeight="bold">
                          Ea = 80 kJ/mol
                        </text>

                        {/* Garis Produk & delta H */}
                        <line x1="275" y1="135" x2="410" y2="135" stroke="#cbd5e1" strokeDasharray="3" />
                        <text x="424" y="167" fill="#15803d" fontSize="11.5" fontWeight="bold">Produk Reaksi</text>
                        <text x="424" y="190" fill="#64748b" fontSize="10">E = 20 kJ/mol</text>

                        <line x1="405" y1="135" x2="405" y2="173" stroke="#16a34a" strokeWidth="2.5" />
                        <polygon points="405,175 401,167 409,167" fill="#16a34a" />
                        <text x="415" y="153" fill="#16a34a" fontSize="10.5" fontWeight="bold">
                          ΔH = −30 kJ/mol
                        </text>
                      </>
                    ) : (
                      <>
                        {/* Kurva Endoterm: Reaktan=175, Puncak=48, Produk=105 */}
                        <path
                          d="M 65 175 L 130 175 C 190 175, 220 48, 275 48 C 330 48, 360 105, 420 105 L 490 105"
                          fill="none"
                          stroke="#7c3aed"
                          strokeWidth="3.5"
                        />

                        {/* Garis Dasar Reaktan */}
                        <line x1="130" y1="175" x2="275" y2="175" stroke="#94a3b8" strokeDasharray="4" />
                        <text x="68" y="167" fill="#1e3a8a" fontSize="11.5" fontWeight="bold">Pereaksi (Reaktan)</text>
                        <text x="68" y="190" fill="#64748b" fontSize="10">E = 30 kJ/mol</text>

                        {/* Puncak Kompleks Teraktivasi */}
                        <circle cx="275" cy="48" r="6" fill="#ea580c" />
                        <text x="275" y="26" fill="#c2410c" fontSize="11.5" textAnchor="middle" fontWeight="bold">
                          [Kompleks Teraktivasi]‡
                        </text>
                        <text x="275" y="38" fill="#ea580c" fontSize="10" textAnchor="middle" fontWeight="bold">
                          Puncak = 140 kJ/mol
                        </text>

                        {/* Panah Ea */}
                        <line x1="252" y1="175" x2="252" y2="54" stroke="#ea580c" strokeWidth="2.5" />
                        <polygon points="252,50 248,58 256,58" fill="#ea580c" />
                        <text x="242" y="112" fill="#ea580c" fontSize="11" textAnchor="end" fontWeight="bold">
                          Ea = 110 kJ/mol
                        </text>

                        {/* Garis Produk & delta H */}
                        <line x1="275" y1="175" x2="410" y2="175" stroke="#cbd5e1" strokeDasharray="3" />
                        <text x="424" y="97" fill="#7c3aed" fontSize="11.5" fontWeight="bold">Produk Reaksi</text>
                        <text x="424" y="120" fill="#64748b" fontSize="10">E = 80 kJ/mol</text>

                        <line x1="405" y1="175" x2="405" y2="107" stroke="#7c3aed" strokeWidth="2.5" />
                        <polygon points="405,105 401,113 409,113" fill="#7c3aed" />
                        <text x="415" y="142" fill="#7c3aed" fontSize="10.5" fontWeight="bold">
                          ΔH = +50 kJ/mol
                        </text>
                      </>
                    )}
                  </svg>
                </div>

                <div className="formula-legend-grid">
                  <div className="legend-item">
                    <div className="legend-symbol">Ea</div>
                    <div className="legend-desc">
                      <strong>Energi Aktivasi:</strong> Selisih energi dari garis pereaksi ke puncak kompleks teraktivasi. Semakin kecil Ea, semakin mudah reaksi berlangsung pada suhu kamar.
                    </div>
                  </div>
                  <div className="legend-item">
                    <div className="legend-symbol">ΔH</div>
                    <div className="legend-desc">
                      <strong>Perubahan Entalpi:</strong> Selisih energi produk dikurangi pereaksi (<code>ΔH = E_produk − E_pereaksi</code>). Bernilai negatif pada eksoterm dan positif pada endoterm.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Aktivitas Interaktif 2.4: Simulator Mendorong Bola Bukit Ea */}
            <div className="hill-sim-card">
              <div className="section-title-wrap">
                <span className="content-category-tag" style={{ background: '#e0f2fe', color: '#0369a1' }}>AKTIVITAS INTERAKTIF 2.4 • BUKIT ENERGI</span>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0.25rem 0' }}>
                  Simulasi Partikel Melintasi Bukit Hambatan Energi Aktivasi (Ea)
                </h4>
                <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                  Sesuaikan <strong>Energi Kinetik Partikel (E)</strong> dan <strong>Ketinggian Bukit (Ea)</strong> untuk menguji kapan partikel berhasil mencapai lembah produk:
                </p>
              </div>

              <div className="hill-controls-row" style={{ marginTop: '1rem' }}>
                <div className="hill-control-group">
                  <label>Energi Kinetik Partikel (E):</label>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    {[40, 60, 80].map((val) => (
                      <button
                        key={val}
                        type="button"
                        className={`btn btn-secondary ${particleKinetic === val ? 'active' : ''}`}
                        style={{
                          fontSize: '0.78rem',
                          padding: '0.4rem 0.75rem',
                          background: particleKinetic === val ? '#0f766e' : '#f8fafc',
                          color: particleKinetic === val ? '#ffffff' : '#334155',
                          borderColor: particleKinetic === val ? '#0f766e' : '#cbd5e1',
                        }}
                        onClick={() => { setParticleKinetic(val); setRollResult(null); }}
                        disabled={isRolling}
                      >
                        {val} kJ/mol
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hill-control-group">
                  <label>Ketinggian Bukit Energi Aktivasi (Ea):</label>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    {[
                      { val: 40, label: 'Rendah (40)' },
                      { val: 60, label: 'Sedang (60)' },
                      { val: 80, label: 'Tinggi (80)' },
                    ].map((btn) => (
                      <button
                        key={btn.val}
                        type="button"
                        className={`btn btn-secondary ${eaValue === btn.val ? 'active' : ''}`}
                        style={{
                          fontSize: '0.78rem',
                          padding: '0.4rem 0.75rem',
                          background: eaValue === btn.val ? '#2563eb' : '#f8fafc',
                          color: eaValue === btn.val ? '#ffffff' : '#334155',
                          borderColor: eaValue === btn.val ? '#2563eb' : '#cbd5e1',
                        }}
                        onClick={() => { setEaValue(btn.val); setRollResult(null); }}
                        disabled={isRolling}
                      >
                        {btn.label} kJ/mol
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ alignSelf: 'flex-end', fontSize: '0.85rem' }}
                  onClick={handleRollBall}
                  disabled={isRolling}
                >
                  {isRolling ? '⏳ Partikel Meluncur...' : `⚽ Luncurkan (E = ${particleKinetic} kJ/mol)`}
                </button>
              </div>

              {/* Tampilan Visual Bukit dan Bola Partikel */}
              <svg viewBox="0 0 500 165" className="hill-svg-display">
                {/* Lintasan Bukit Energi */}
                <path
                  d={`M 40 120 L 120 120 Q 250 ${120 - eaValue} 380 130 L 460 130`}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="3.5"
                />

                {/* Garis Dasar Pereaksi & Indikator Puncak Kurva */}
                <line x1="120" y1="120" x2="250" y2="120" stroke="#cbd5e1" strokeDasharray="3" />
                <line x1="250" y1="120" x2="250" y2={62.5 + 0.5 * (120 - eaValue)} stroke="#ea580c" strokeDasharray="3" />
                <text x="256" y={92 - eaValue * 0.15} fill="#ea580c" fontSize="10.5" fontWeight="bold">
                  Bukit Ea = {eaValue} kJ/mol
                </text>

                {/* Bola Partikel */}
                <circle
                  cx={ballPos.cx}
                  cy={ballPos.cy}
                  r="9"
                  fill={
                    rollResult === 'success'
                      ? '#16a34a'
                      : rollResult === 'fail'
                        ? '#ef4444'
                        : isRolling
                          ? '#f59e0b'
                          : '#0f766e'
                  }
                  stroke="#ffffff"
                  strokeWidth="2"
                />

                <text x="55" y="148" fill="#64748b" fontSize="10.5" fontWeight="bold">Lembah Pereaksi</text>
                <text x="385" y="152" fill="#64748b" fontSize="10.5" fontWeight="bold">Lembah Produk</text>
              </svg>

              {rollResult && (
                <div style={{ marginTop: '0.75rem', padding: '0.75rem 1rem', borderRadius: '8px', background: rollResult === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${rollResult === 'success' ? '#86efac' : '#fca5a5'}` }}>
                  {rollResult === 'success' ? (
                    <span style={{ color: '#166534', fontSize: '0.85rem' }}>
                      ✅ <strong>BERHASIL MELINTASI BUKIT!</strong> Energi kinetik partikel ({particleKinetic} kJ/mol) ≥ Ketinggian Ea ({eaValue} kJ/mol). Partikel mencapai puncak kompleks teraktivasi dan meluncur mulus menjadi produk!
                    </span>
                  ) : (
                    <span style={{ color: '#991b1b', fontSize: '0.85rem' }}>
                      ❌ <strong>GAGAL MELEWATI BUKIT!</strong> Energi partikel ({particleKinetic} kJ/mol) &lt; Ketinggian Ea ({eaValue} kJ/mol). Partikel kehabisan energi di tengah lereng dan menggelinding mundur kembali menjadi pereaksi!
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* =========================================================================
                RANGKUMAN KOMPREHENSIF MATERI BAB 2 (HANYA DI AKHIR SUBBAB 2.4)
                ========================================================================= */}
            <div className="labsheet-section" style={{ marginTop: '2.5rem' }}>
              <div className="section-title-wrap">
                <span className="content-category-tag" style={{ background: '#e0f2fe', color: '#0369a1' }}>SINTESIS PONDASI</span>
                <h2 className="section-title">Rangkuman Inti Bab 2: Teori Tumbukan</h2>
                <p className="section-subtitle">
                  Empat pilar konsep fundamental yang mencakup keseluruhan materi Subbab 2.1–2.4 sebelum menuju evaluasi formatif:
                </p>
              </div>

              <div className="summary-cards-grid">
                <div className="summary-card-pill">
                  <div className="pill-icon">💥</div>
                  <div className="pill-body">
                    <strong>1. Teori Tumbukan (Subbab 2.1):</strong>
                    <p>Reaksi kimia hanya terjadi jika partikel-partikel pereaksi saling bertumbukan fisik secara langsung. Laju reaksi berbanding lurus dengan frekuensi tumbukan total per satuan waktu (<code>v ∝ Z</code>).</p>
                  </div>
                </div>

                <div className="summary-card-pill">
                  <div className="pill-icon">⚛️</div>
                  <div className="pill-body">
                    <strong>2. Gerak &amp; Tumbukan Antarpartikel (Subbab 2.2):</strong>
                    <p>Partikel bergerak acak secara terus-menerus dengan distribusi energi Maxwell-Boltzmann. Sebagian besar tumbukan adalah lenting sempurna (elastis) yang tidak menghasilkan perubahan kimia.</p>
                  </div>
                </div>

                <div className="summary-card-pill">
                  <div className="pill-icon">🎯</div>
                  <div className="pill-body">
                    <strong>3. Tumbukan Efektif vs Tidak Efektif (Subbab 2.3):</strong>
                    <p>Hanya tumbukan yang memenuhi 2 syarat mutlak sekaligus yang menghasilkan reaksi: energi kinetik partikel harus cukup (<code>E ≥ Ea</code>) DAN orientasi geometri molekul harus tepat saling berhadapan.</p>
                  </div>
                </div>

                <div className="summary-card-pill">
                  <div className="pill-icon">⛰️</div>
                  <div className="pill-body">
                    <strong>4. Energi Aktivasi &amp; Orientasi Tumbukan (Subbab 2.4):</strong>
                    <p>Ea adalah bukit energi minimum untuk mencapai keadaan transisi (kompleks teraktivasi ‡) yang diukur dari garis pereaksi ke puncak kurva, sementara orientasi ruang menentukan tepat tidaknya pertemuan atom pembentuk ikatan baru.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigasi Bawah Subbab 2.4 */}
            <div className="module-bottom-nav" style={{ marginTop: '2rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setActiveSectionId('sec-2-3');
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                ← Kembali ke Subbab 2.3
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
                onClick={() => {
                  setActiveSectionId('sec-eval');
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                Lanjut ke Evaluasi Formatif Bab 2 📝 →
              </button>
            </div>
          </div>
        )}

        {/* =========================================================================
            EVALUASI FORMATIF BAB 2 (BAGIAN TERPISAH SETELAH SUBBAB 2.4)
            ========================================================================= */}
        {activeSectionId === 'sec-eval' && (
          <div className="subbab-section-container animate-fade-in">
            {/* Header Evaluasi Formatif */}
            <div className="spark-question-card" style={{ borderColor: '#86efac', background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)' }}>
              <div className="spark-header">
                <span className="spark-badge" style={{ backgroundColor: '#15803d' }}>EVALUASI FORMATIF BAB 2</span>
                <span className="spark-tag" style={{ color: '#166534', background: '#dcfce7' }}>🎯 Standar KKTP: 75 Poin</span>
              </div>
              <h2 className="spark-title" style={{ color: '#14532d' }}>
                Evaluasi Formatif: Teori Tumbukan &amp; Energi Aktivasi
              </h2>
              <p className="spark-desc" style={{ color: '#166534' }}>
                Evaluasi ini mencakup seluruh capaian tujuan pembelajaran Bab 2 (Subbab 2.1–2.4) dengan <strong>8 butir soal pilihan ganda</strong>.
                Pilihlah salah satu jawaban yang paling tepat pada setiap butir soal!
              </p>
            </div>

            {/* Kontainer Soal Kuis */}
            <div className="quiz-box-container">
              <div className="quiz-box-header">
                <div>
                  <span className="virtual-badge">ASESMEN MANDIRI</span>
                  <h3 className="quiz-box-title">Daftar Soal Pilihan Ganda (8 Butir Soal)</h3>
                </div>
              </div>

              <div className="questions-list">
                {CHAPTER_2_QUIZ.map((q, idx) => (
                  <div key={q.id} className="quiz-item-card">
                    <div className="quiz-item-top">
                      <span className="question-number">Soal {idx + 1} dari {CHAPTER_2_QUIZ.length}</span>
                      <span className="topic-badge">{q.topic}</span>
                    </div>

                    <p className="question-text" style={{ whiteSpace: 'pre-line' }}>{q.question}</p>

                    <div className="options-stack">
                      {q.options.map((opt) => {
                        const isSelected = quizAnswers[q.id] === opt.key;
                        let optionClass = 'quiz-opt-btn';
                        if (isSelected) optionClass += ' selected';
                        if (quizSubmitted) {
                          if (opt.key === q.correctKey) optionClass += ' correct';
                          else if (isSelected && opt.key !== q.correctKey) optionClass += ' incorrect';
                        }

                        return (
                          <button
                            key={opt.key}
                            type="button"
                            className={optionClass}
                            onClick={() => handleSelectQuizAnswer(q.id, opt.key)}
                            disabled={quizSubmitted}
                          >
                            <span className="opt-key">{opt.key}.</span>
                            <span className="opt-text">{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="answer-explanation-card">
                        <div className="explanation-header">
                          {quizAnswers[q.id] === q.correctKey ? (
                            <span className="exp-badge exp-pass">✅ Jawaban Tepat (+12.5 Poin)</span>
                          ) : (
                            <span className="exp-badge exp-review">ℹ️ Jawaban Keliru (Kunci Jawaban: {q.correctKey})</span>
                          )}
                        </div>
                        <p className="exp-text" style={{ whiteSpace: 'pre-line' }}>
                          <strong>Pembahasan Ilmiah:</strong> {q.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Tombol Aksi Kuis & Banner Skor */}
              <div className="quiz-actions-bar">
                {!quizSubmitted ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setQuizSubmitted(true);
                      const dichotomyScores: Record<number, number> = {};
                      CHAPTER_2_QUIZ.forEach((q) => {
                        dichotomyScores[q.id] = quizAnswers[q.id] === q.correctKey ? 1 : 0;
                      });
                      teacherStorageService.recordFormativeEvaluation({
                        user: currentUser,
                        chapter: 'bab2',
                        chapterTitle: 'Evaluasi Formatif Bab 2',
                        score: quizScore,
                        correctCount: quizCorrectCount,
                        totalQuestions: CHAPTER_2_QUIZ.length,
                        answers: quizAnswers,
                        dichotomyScores,
                      });
                      const el = document.getElementById('eval-score-banner-bab2');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    disabled={Object.keys(quizAnswers).length < CHAPTER_2_QUIZ.length}
                  >
                    {Object.keys(quizAnswers).length < CHAPTER_2_QUIZ.length
                      ? `Selesaikan Seluruh Soal (${Object.keys(quizAnswers).length}/${CHAPTER_2_QUIZ.length} Terjawab)`
                      : 'Periksa Jawaban & Tampilkan Pembahasan'}
                  </button>
                ) : (
                  <div id="eval-score-banner-bab2" className="quiz-results-banner">
                    <div className="score-summary">
                      <span className="score-number">{quizCorrectCount} / {CHAPTER_2_QUIZ.length}</span>
                      <div className="score-text">
                        <strong>Capaian Skor Bab 2: {quizScore}% {quizScore >= 75 ? '🎉 (TUNTAS)' : '📚 (BELUM TUNTAS)'}</strong>
                        <p>
                          {quizScore >= 75
                            ? 'Selamat! Anda mencapai nilai minimal 75. Akses Bab 3 (Faktor Laju) telah dibuka otomatis dan tersimpan ke database.'
                            : 'Nilai belum mencapai batas minimal 75. Bab 3 masih terkunci hingga Anda menyelesaikan evaluasi formatif Bab 2 dengan nilai minimal 75.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleResetQuiz}
                    >
                      Ulangi Evaluasi Formatif
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Navigasi Bawah Evaluasi Formatif */}
            <div className="module-bottom-nav" style={{ marginTop: '2rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setActiveSectionId('sec-2-4');
                  const el = document.getElementById('subbab-content-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                ← Kembali ke Subbab 2.4 &amp; Rangkuman
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onNextChapter}
              >
                Lanjut ke Bab 3: Faktor-Faktor Laju Reaksi →
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
