/**
 * components/chapters/Chapter4.tsx
 * Halaman Lengkap Bab 4: Persamaan Laju, Analisis Grafik, & Penentuan Hukum Laju
 *
 * Bab penutup materi pembelajaran laju reaksi yang mengintegrasikan pemahaman konsep,
 * perhitungan matematis, pembacaan grafik, dan analisis data eksperimen.
 *
 * Struktur Kurikulum:
 * - 4 Subbab Terpisah (bertahap dari konsep matematis dasar hingga analisis data eksperimen):
 *   4.1 Persamaan dan Perhitungan Laju Reaksi
 *   4.2 Analisis Tabel dan Grafik Laju Reaksi
 *   4.3 Hukum Laju dan Orde Reaksi
 *   4.4 Penentuan Hukum Laju Berdasarkan Data Eksperimen (+ satu Rangkuman Keseluruhan Bab 4 di akhir 4.4)
 * - Halaman Terpisah:
 *   Evaluasi Formatif Bab 4 (10 soal & data baru, pengacakan soal & opsi tiap pengulangan, skor otomatis, umpan balik, & pembahasan)
 */
import React, { useState, useEffect } from 'react';
import type { UserProfile } from '../../types';
import { teacherStorageService } from '../../services/teacherStorageService';
import {
  CHAPTER_4_TABS,
  SUBBAB_4_META,
  RATE_VS_LAW_COMPARISON,
  BAB_4_SUMMARY_PILLARS,
  generateShuffledBab4Quiz,
  type Chapter4TabId,
  type Chapter4SubbabId,
  type WorkedExampleData,
  type ShuffledBab4QuizQuestion,
} from './chapter4/chapter4Data';
import {
  RateStoichiometryLab,
  TableAndGraphAnalyzer,
  RateLawOrderExplorer,
  ExperimentDataSolver,
} from './chapter4/Chapter4Visuals';

interface Chapter4Props {
  currentUser?: UserProfile | null;
  onBackToHome: () => void;
  onPrevChapter: () => void;
  onNextChapter?: () => void;
}

const SUBBAB_ORDER: Chapter4SubbabId[] = [
  'sec-4-1',
  'sec-4-2',
  'sec-4-3',
  'sec-4-4',
];

const WorkedExampleCard: React.FC<{ data: WorkedExampleData }> = ({ data }) => (
  <div className="concept-explanation-card ch4-worked-card">
    <div className="concept-card-top">
      <span className="concept-tag ch4-example-tag">{data.badge}</span>
      <h3 className="concept-title">{data.title}</h3>
    </div>

    <div className="method-rxn" style={{ fontSize: '0.86rem', marginBottom: '0.85rem' }}>
      <strong>Persamaan Reaksi:</strong> {data.reactionEquation}
    </div>

    <p className="concept-paragraph" style={{ marginBottom: '1rem' }}>
      {data.problemStatement}
    </p>

    {data.dataTable && (
      <div className="lab-table-container" style={{ marginBottom: '1.1rem' }}>
        <table className="lab-data-table">
          <thead>
            <tr>
              {data.dataTable.headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.dataTable.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx}>
                    {cIdx === 0 ? <strong>{cell}</strong> : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}

    <div className="ch4-steps-list">
      {data.steps.map((step, idx) => (
        <div key={idx} className="step-row ch4-step-box">
          <span className="step-num">{idx + 1}</span>
          <div className="step-body">
            <strong>{step.title}</strong>
            <code>{step.math}</code>
            {step.note && (
              <span className="step-note" style={{ color: '#0369a1' }}>
                💡 {step.note}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>

    <div className="step-final-box" style={{ marginTop: '0.9rem' }}>
      <span className="final-label">Hasil Akhir:</span>
      <span className="final-value" style={{ fontSize: '0.98rem', textAlign: 'right' }}>
        {data.finalAnswer}
      </span>
    </div>

    <div className="scientific-note-box" style={{ marginTop: '0.85rem' }}>
      <div className="note-icon" aria-hidden="true">🔎</div>
      <div>
        <strong>Interpretasi Hasil Perhitungan:</strong>
        <p>{data.interpretation}</p>
      </div>
    </div>
  </div>
);

export const Chapter4: React.FC<Chapter4Props> = ({
  currentUser,
  onBackToHome,
  onPrevChapter,
  onNextChapter,
}) => {
  const [activeSectionId, setActiveSectionId] = useState<Chapter4TabId>('sec-4-1');

  useEffect(() => {
    teacherStorageService.recordSectionVisit(currentUser, 'bab4', activeSectionId);
  }, [currentUser, activeSectionId]);

  // State Evaluasi Formatif Bab 4 (diacak saat mount dan setiap pengulangan)
  const [shuffledQuiz, setShuffledQuiz] = useState<ShuffledBab4QuizQuestion[]>(() =>
    generateShuffledBab4Quiz(),
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [attemptCount, setAttemptCount] = useState<number>(1);

  const activeTab =
    CHAPTER_4_TABS.find((t) => t.id === activeSectionId) || CHAPTER_4_TABS[0];

  const scrollToContentAnchor = () => {
    const el = document.getElementById('subbab-content-anchor');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSwitchTab = (tabId: Chapter4TabId) => {
    setActiveSectionId(tabId);
    scrollToContentAnchor();
  };

  const handleSelectQuizAnswer = (qId: number, optionId: string) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionId }));
  };

  const handleResetQuiz = () => {
    setShuffledQuiz(generateShuffledBab4Quiz());
    setQuizAnswers({});
    setQuizSubmitted(false);
    setAttemptCount((prev) => prev + 1);
    scrollToContentAnchor();
  };

  const quizCorrectCount = shuffledQuiz.reduce((acc, q) => {
    return acc + (quizAnswers[q.id] === q.correctOptionId ? 1 : 0);
  }, 0);
  const quizScore = Math.round((quizCorrectCount / shuffledQuiz.length) * 100);
  const weakTopics = Array.from(
    new Set(
      shuffledQuiz
        .filter((q) => quizAnswers[q.id] !== q.correctOptionId)
        .map((q) => q.subbabRef),
    ),
  );

  const isSubbab = activeSectionId !== 'sec-eval';
  const currentSubbabId = isSubbab ? (activeSectionId as Chapter4SubbabId) : null;
  const currentMeta = currentSubbabId ? SUBBAB_4_META[currentSubbabId] : null;
  const currentIndex = currentSubbabId ? SUBBAB_ORDER.indexOf(currentSubbabId) : -1;

  return (
    <div className="module-page-container chapter4-scope animate-fade-in">
      {/* 1. Bilah Breadcrumb & Navigasi Kembali */}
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
          Beranda / <strong>Bab 4: Analisis Data, Grafik, &amp; Hukum Laju</strong>
        </span>
      </div>

      <section className="labsheet-container" aria-labelledby="chapter4-title">
        {/* 2. Header Lembar Kerja Siswa */}
        <div className="labsheet-header">
          <div className="labsheet-meta">
            <span className="labsheet-code">LKPD-XI-04 • BAB PENUTUP MATERI LAJU REAKSI</span>
            <span className="labsheet-topic">KIMIA SMA / MA KELAS XI</span>
          </div>
          <h1 id="chapter4-title" className="labsheet-title">
            Bab 4: Analisis Data, Grafik, &amp; Hukum Laju Reaksi
          </h1>
          <p className="labsheet-lead">
            Bab penutup materi pembelajaran laju reaksi yang mengintegrasikan pemahaman konsep, perhitungan laju
            perubahan konsentrasi, pembacaan tabel dan kurva waktu, hukum laju serta orde reaksi, hingga penentuan
            hukum laju secara empiris dari data eksperimen laboratorium.
          </p>

          <div className="labsheet-info-strip">
            <div className="strip-item">
              <span className="strip-label">Alur Bertahap:</span>
              <span className="strip-value">Persamaan Laju → Grafik Waktu → Hukum &amp; Orde → Analisis Eksperimen</span>
            </div>
            <div className="strip-item">
              <span className="strip-label">Tingkat Representasi:</span>
              <span className="strip-value">Tabel Empiris, Kurva Grafik, &amp; Persamaan Simbolik</span>
            </div>
            <div className="strip-item">
              <span className="strip-label">Cakupan Bab:</span>
              <span className="strip-value value-ready">✓ 4 Subbab + Evaluasi Formatif Bab 4</span>
            </div>
          </div>
        </div>

        {/* 3. Tab Navigasi 5 Tahapan Belajar (4 Subbab + Evaluasi Formatif Bab 4) */}
        <div className="chapter-subnav-wrapper">
          <div className="chapter-subnav-header">
            <span className="subnav-label">PILIH TAHAPAN BELAJAR BAB 4:</span>
            <span className="subnav-indicator">
              Tahapan Aktif: {activeTab.code} — {activeTab.title}
            </span>
          </div>

          <div
            className="chapter-subnav-grid"
            role="tablist"
            aria-label="Daftar Tahapan Belajar Bab 4"
          >
            {CHAPTER_4_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeSectionId === tab.id}
                className={`chapter-subnav-card ${tab.isEval ? 'eval-card' : ''} ${
                  activeSectionId === tab.id ? 'active' : ''
                }`}
                onClick={() => handleSwitchTab(tab.id)}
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

        <div id="subbab-content-anchor" style={{ scrollMarginTop: '80px' }} />

        {/* =========================================================================
            KONTEN SUBBAB 4.1 s.d. 4.4
            ========================================================================= */}
        {currentMeta && currentSubbabId && (
          <div key={currentSubbabId} className="subbab-section-container animate-fade-in">
            {/* A. Pertanyaan Pemantik */}
            <div className="spark-question-card">
              <div className="spark-header">
                <span className="spark-badge">PERTANYAAN PEMANTIK • {currentMeta.code.toUpperCase()}</span>
                <span className="spark-tag">{currentMeta.spark.tag}</span>
              </div>
              <h2 className="spark-title">{currentMeta.spark.title}</h2>
              <p className="spark-desc">{currentMeta.spark.description}</p>
            </div>

            {/* -------------------- SUBBAB 4.1 -------------------- */}
            {currentSubbabId === 'sec-4-1' && (
              <>
                <div className="concept-explanation-card">
                  <div className="concept-card-top">
                    <span className="concept-tag">KONSEP MATEMATIS DASAR LAJU REAKSI</span>
                    <h3 className="concept-title">Persamaan Laju Perubahan Konsentrasi dan Stoikiometri Reaksi</h3>
                  </div>

                  <p className="concept-paragraph">
                    Secara kuantitatif, <strong>laju reaksi</strong> menyatakan besarnya perubahan konsentrasi molar
                    pereaksi atau produk per satuan waktu. Karena konsentrasi dinyatakan dalam <strong>Molaritas</strong>{' '}
                    (<code>M = n / V</code>, dalam mol·L⁻¹) dan waktu dalam detik (<code>s</code>), satuan baku laju reaksi
                    adalah <strong>M·s⁻¹</strong> (atau mol·L⁻¹·s⁻¹).
                  </p>

                  <div className="lab-formula-box" style={{ marginBottom: '1.25rem' }}>
                    <div className="formula-header">
                      <span className="formula-tag">PERSAMAAN LAJU PERUBAHAN KONSENTRASI</span>
                      <span className="formula-sheet-ref">Reaksi Umum: a A + b B → c C + d D</span>
                    </div>
                    <div className="formula-display-container">
                      <div className="formula-equation" style={{ fontSize: '1.05rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <span className="symbol-var">v<sub>reaksi</sub></span>
                        <span className="equation-equals">=</span>
                        <span>−(1/a) · Δ[A]/Δt</span>
                        <span className="equation-equals">=</span>
                        <span>−(1/b) · Δ[B]/Δt</span>
                        <span className="equation-equals">=</span>
                        <span>+(1/c) · Δ[C]/Δt</span>
                        <span className="equation-equals">=</span>
                        <span>+(1/d) · Δ[D]/Δt</span>
                      </div>
                    </div>
                  </div>

                  <div className="bab3-theory-grid">
                    <div className="bab3-theory-block">
                      <h4>1. Makna Tanda Minus (−) dan Plus (+)</h4>
                      <ul className="bab3-mech-list">
                        <li>
                          <strong>Pereaksi bertanda minus (−):</strong> Selama reaksi berlangsung, konsentrasi reaktan
                          berkurang sehingga <code>Δ[A] = [A]₂ − [A]₁ &lt; 0</code>. Tanda minus di depan rumus memastikan nilai
                          laju reaksi selalu skalar <strong>positif</strong>.
                        </li>
                        <li>
                          <strong>Produk bertanda plus (+):</strong> Konsentrasi produk bertambah (<code>Δ[C] &gt; 0</code>),
                          sehingga laju pembentukannya langsung bernilai positif.
                        </li>
                      </ul>
                    </div>

                    <div className="bab3-theory-block">
                      <h4>2. Hubungan Rasio Stoikiometri Antarspesi</h4>
                      <div className="ratio-formula-box" style={{ fontSize: '0.86rem' }}>
                        v_A : v_B : v_C : v_D = a : b : c : d
                      </div>
                      <p style={{ marginTop: '0.6rem' }}>
                        Apabila laju salah satu zat telah dihitung, laju zat lainnya pada saat yang sama dapat langsung
                        ditentukan dari perbandingan koefisien reaksi setara: <code>v_X = (koef X / koef Y) × v_Y</code>.
                      </p>
                    </div>
                  </div>

                  <div className="scientific-note-box" style={{ marginTop: '1rem' }}>
                    <div className="note-icon" aria-hidden="true">🧭</div>
                    <div>
                      <strong>Batas Konsep Penting (Jembatan ke Subbab 4.3):</strong>
                      <p>
                        Persamaan di atas adalah <em>persamaan laju berdasarkan perubahan konsentrasi</em> yang bergantung
                        pada selang waktu (Δt) dan koefisien stoikiometri. Persamaan ini <strong>berbeda</strong> dari{' '}
                        <em>Hukum Laju</em> (<code>v = k[A]ᵐ[B]ⁿ</code>), yang memodelkan kebergantungan laju terhadap
                        konsentrasi awal melalui orde reaksi eksperimental.
                      </p>
                    </div>
                  </div>
                </div>

                <WorkedExampleCard data={currentMeta.workedExample} />
                <RateStoichiometryLab />
              </>
            )}

            {/* -------------------- SUBBAB 4.2 -------------------- */}
            {currentSubbabId === 'sec-4-2' && (
              <>
                <div className="concept-explanation-card">
                  <div className="concept-card-top">
                    <span className="concept-tag">ANALISIS DATA WAKTU &amp; KEMIRINGAN KURVA</span>
                    <h3 className="concept-title">Membaca Tabel Data, Laju Rata-rata, dan Laju Sesaat pada Grafik</h3>
                  </div>

                  <p className="concept-paragraph">
                    Di laboratorium, konsentrasi zat dicatat pada beberapa titik waktu secara berkala. Karena laju reaksi
                    terus berubah seiring berkurangnya jumlah partikel pereaksi, kita harus membedakan tiga ukuran laju
                    ketika membaca tabel dan kurva konsentrasi terhadap waktu:
                  </p>

                  <div className="ch4-three-cols">
                    <div className="ch4-info-card">
                      <span className="ch4-pill-tag blue">1. Laju Rata-rata (v̄)</span>
                      <h4>Kemiringan Tali Busur (Secant)</h4>
                      <p>
                        Dihitung pada selang waktu tertentu <code>[t₁, t₂]</code> memakai{' '}
                        <code>v̄ = −([R]₂ − [R]₁) / (t₂ − t₁)</code>. Pada grafik, nilainya setara dengan besar kemiringan
                        garis lurus yang menghubungkan dua titik kurva.
                      </p>
                    </div>

                    <div className="ch4-info-card">
                      <span className="ch4-pill-tag orange">2. Laju Sesaat (v_t)</span>
                      <h4>Kemiringan Garis Singgung (Tangent)</h4>
                      <p>
                        Menyatakan kelajuan tepat pada satu titik waktu tertentu <code>t</code>. Pada grafik melengkung,
                        nilainya diperoleh dari gradien garis singgung kurva tepat di titik <code>(t, [R]ₜ)</code>.
                      </p>
                    </div>

                    <div className="ch4-info-card">
                      <span className="ch4-pill-tag green">3. Laju Awal (v₀)</span>
                      <h4>Kondisi t = 0 Detik</h4>
                      <p>
                        Laju sesaat tepat saat reaksi dimulai (<code>t = 0 s</code>). Pada titik ini konsentrasi pereaksi
                        maksimum dan produk belum terbentuk, sehingga garis singgung kurva paling curam (laju terbesar).
                      </p>
                    </div>
                  </div>

                  <div className="scientific-note-box" style={{ marginTop: '1rem' }}>
                    <div className="note-icon" aria-hidden="true">📉</div>
                    <div>
                      <strong>Mengapa Kurva Pereaksi Makin Melandai Hingga Mendatar?</strong>
                      <p>
                        Seiring bertambahnya waktu, jumlah molekul pereaksi berkurang karena berubah menjadi produk.
                        Akibatnya, frekuensi tumbukan efektif per detik menurun sehingga nilai laju sesaat mengecil dan
                        kurva melandai hingga akhirnya mendatar (<code>v = 0</code>) saat pereaksi pembatas habis.
                      </p>
                    </div>
                  </div>
                </div>

                <TableAndGraphAnalyzer />
                <WorkedExampleCard data={currentMeta.workedExample} />
              </>
            )}

            {/* -------------------- SUBBAB 4.3 -------------------- */}
            {currentSubbabId === 'sec-4-3' && (
              <>
                <div className="concept-explanation-card">
                  <div className="concept-card-top">
                    <span className="concept-tag">HUKUM LAJU, ORDE REAKSI, &amp; TETAPAN k</span>
                    <h3 className="concept-title">Memahami Bentuk Matematis v = k [A]ᵐ [B]ⁿ dan Pembedaannya</h3>
                  </div>

                  <div className="lab-formula-box" style={{ marginBottom: '1.25rem' }}>
                    <div className="formula-header">
                      <span className="formula-tag">BENTUK UMUM HUKUM LAJU (RATE LAW)</span>
                      <span className="formula-sheet-ref">Reaksi: a A + b B → Produk</span>
                    </div>
                    <div className="formula-display-container">
                      <div className="formula-equation">
                        <span className="symbol-var">v</span>
                        <span className="equation-equals">=</span>
                        <span className="symbol-var">k</span>
                        <span>[A]<sup>m</sup></span>
                        <span>[B]<sup>n</sup></span>
                      </div>
                    </div>
                    <div className="formula-legend-grid">
                      <div className="legend-item">
                        <div className="legend-symbol">v</div>
                        <div className="legend-desc">
                          <strong>Laju Reaksi:</strong> Laju awal reaksi pada konsentrasi tertentu (satuan <code>M·s⁻¹</code>).
                        </div>
                      </div>
                      <div className="legend-item">
                        <div className="legend-symbol">k</div>
                        <div className="legend-desc">
                          <strong>Tetapan Laju Spesifik:</strong> Tetap selama suhu &amp; katalis tidak berubah. Satuannya{' '}
                          <code>M¹⁻⁽ᵐ⁺ⁿ⁾·s⁻¹</code>.
                        </div>
                      </div>
                      <div className="legend-item">
                        <div className="legend-symbol">m &amp; n</div>
                        <div className="legend-desc">
                          <strong>Orde Parsial:</strong> Pangkat konsentrasi yang <strong>hanya</strong> dapat ditemukan melalui
                          eksperimen (umumnya bukan koefisien <em>a</em> dan <em>b</em>).
                        </div>
                      </div>
                      <div className="legend-item">
                        <div className="legend-symbol">m + n</div>
                        <div className="legend-desc">
                          <strong>Orde Reaksi Total:</strong> Jumlah seluruh pangkat konsentrasi dalam hukum laju.
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tabel Perbandingan Tegas: Persamaan Laju Konsentrasi vs Hukum Laju */}
                  <div className="section-title-wrap" style={{ marginTop: '1rem' }}>
                    <h4 style={{ fontSize: '1.05rem', color: '#173b78', margin: '0 0 0.3rem' }}>
                      Perbandingan Tegas: Persamaan Laju Perubahan Konsentrasi vs Hukum Laju
                    </h4>
                    <p style={{ fontSize: '0.88rem', color: '#475569', margin: '0 0 0.75rem' }}>
                      Cermati perbedaan mendasar antara persamaan stoikiometris dari Subbab 4.1 dan hukum laju empiris di Subbab 4.3:
                    </p>
                  </div>

                  <div className="lab-table-container">
                    <table className="lab-data-table ch4-compare-table">
                      <thead>
                        <tr>
                          <th>Aspek Pembanding</th>
                          <th>Persamaan Laju Perubahan Konsentrasi (4.1)</th>
                          <th>Hukum Laju Berdasarkan Orde Reaksi (4.3)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {RATE_VS_LAW_COMPARISON.map((row, i) => (
                          <tr key={i}>
                            <td><strong>{row.aspect}</strong></td>
                            <td>{row.concentrationRate}</td>
                            <td>{row.rateLaw}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="scientific-note-box" style={{ marginTop: '1rem' }}>
                    <div className="note-icon" aria-hidden="true">⚠️</div>
                    <div>
                      <strong>Miskonsepsi yang Harus Dihindari (Koefisien ≠ Orde Reaksi):</strong>
                      <p>
                        Koefisien reaksi setara menunjukkan perbandingan jumlah mol zat yang bereaksi, <strong>bukan</strong>{' '}
                        orde reaksi. Pangkat orde reaksi (<em>m</em>, <em>n</em>) ditentukan oleh mekanisme tahap lambat
                        reaksi sehingga wajib diuji di laboratorium.
                      </p>
                    </div>
                  </div>
                </div>

                <RateLawOrderExplorer />
                <WorkedExampleCard data={currentMeta.workedExample} />
              </>
            )}

            {/* -------------------- SUBBAB 4.4 -------------------- */}
            {currentSubbabId === 'sec-4-4' && (
              <>
                <div className="concept-explanation-card">
                  <div className="concept-card-top">
                    <span className="concept-tag">STRATEGI ANALISIS DATA EKSPERIMEN</span>
                    <h3 className="concept-title">5 Langkah Menentukan Hukum Laju dengan Metode Laju Awal</h3>
                  </div>

                  <p className="concept-paragraph">
                    Pada metode laju awal, peneliti menjalankan beberapa percobaan dengan variasi konsentrasi awal pereaksi
                    pada suhu tetap lalu mengukur laju awal (<em>v</em>) masing-masing. Karena suhu dijaga konstan, nilai
                    tetapan laju <code>k</code> sama pada semua baris percobaan sehingga saling meniadakan saat dibandingkan.
                  </p>

                  <div className="ch4-procedure-grid">
                    <div className="ch4-proc-step">
                      <span className="proc-num">1</span>
                      <div>
                        <strong>Isolasi Orde Pereaksi Pertama (m)</strong>
                        <p>Pilih 2 percobaan di mana hanya [A] berubah dan [B] konstan, lalu hitung dari <code>v₂/v₁ = ([A]₂/[A]₁)ᵐ</code>.</p>
                      </div>
                    </div>
                    <div className="ch4-proc-step">
                      <span className="proc-num">2</span>
                      <div>
                        <strong>Tentukan Orde Pereaksi Kedua (n)</strong>
                        <p>Pilih 2 percobaan dengan [A] konstan. Jika tidak ada, gunakan pasangan lain lalu substitusikan nilai <code>m</code> yang sudah diperoleh.</p>
                      </div>
                    </div>
                    <div className="ch4-proc-step">
                      <span className="proc-num">3</span>
                      <div>
                        <strong>Susun Hukum Laju &amp; Orde Total</strong>
                        <p>Tuliskan <code>v = k [A]ᵐ [B]ⁿ</code> (hilangkan pereaksi berorde 0 karena <code>[Zat]⁰ = 1</code>) dan hitung orde total <code>m + n</code>.</p>
                      </div>
                    </div>
                    <div className="ch4-proc-step">
                      <span className="proc-num">4</span>
                      <div>
                        <strong>Hitung Nilai k + Satuannya</strong>
                        <p>Substitusikan data salah satu percobaan ke rumus <code>k = v / ([A]ᵐ[B]ⁿ)</code>, sertakan satuan <code>M¹⁻⁽ᵐ⁺ⁿ⁾·s⁻¹</code>, dan verifikasi di baris lain.</p>
                      </div>
                    </div>
                    <div className="ch4-proc-step">
                      <span className="proc-num">5</span>
                      <div>
                        <strong>Prediksi &amp; Interpretasi Kimiawi</strong>
                        <p>Gunakan hukum laju lengkap untuk memprediksi laju kondisi baru serta menyimpulkan pereaksi mana yang paling dominan mempercepat reaksi.</p>
                      </div>
                    </div>
                  </div>
                </div>

                <WorkedExampleCard data={currentMeta.workedExample} />
                <ExperimentDataSolver />

                {/* RANGKUMAN KESELURUHAN BAB 4 (TUNGGAL, HANYA DI AKHIR SUBBAB 4.4) */}
                <div className="labsheet-section ch4-final-summary-wrap" style={{ marginTop: '0.5rem' }}>
                  <div className="section-title-wrap">
                    <span
                      className="content-category-tag"
                      style={{ background: '#dcfce7', color: '#166534' }}
                    >
                      SINTESIS PENUTUP MATERI LAJU REAKSI • BAB 4
                    </span>
                    <h2 className="section-title">
                      Rangkuman Keseluruhan Bab 4: Integrasi Konsep, Perhitungan, dan Analisis Laju Reaksi
                    </h2>
                    <p className="section-subtitle">
                      Sebagai bab penutup materi pembelajaran laju reaksi, keempat pilar berikut merangkum seluruh
                      alur analisis kuantitatif dari Subbab 4.1 hingga 4.4 sebelum Anda mengerjakan Evaluasi Formatif Bab 4:
                    </p>
                  </div>

                  <div className="summary-cards-grid">
                    {BAB_4_SUMMARY_PILLARS.map((pillar) => (
                      <div key={pillar.id} className="summary-card-pill">
                        <div className="pill-icon" aria-hidden="true">
                          {pillar.icon}
                        </div>
                        <div className="pill-body">
                          <strong>{pillar.title}</strong>
                          <span className="bab3-sum-meta">
                            <code>{pillar.formulaChip}</code>
                          </span>
                          <p>{pillar.summary}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="scientific-note-box" style={{ marginTop: '1.25rem', background: '#f0f9ff', borderColor: '#bae6fd' }}>
                    <div className="note-icon" aria-hidden="true">🎓</div>
                    <div>
                      <strong>Keterpaduan Lintas Bab Pembelajaran:</strong>
                      <p>
                        Pemahaman laju reaksi kini utuh: perubahan makroskopis yang terukur di laboratorium (Bab 1)
                        dijelaskan oleh tumbukan efektif dan energi aktivasi di tingkat partikel (Bab 2), dikendalikan
                        melalui lima faktor pengubah laju (Bab 3), dan dirumuskan secara kuantitatif melalui persamaan
                        laju, grafik waktu, orde reaksi, serta hukum laju empiris (Bab 4).
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* F. Navigasi Bawah Subbab */}
            <div className="module-bottom-nav" style={{ marginTop: '1.5rem' }}>
              {currentIndex === 0 ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onPrevChapter}
                >
                  ← Kembali ke Bab 3: Faktor-Faktor Laju Reaksi
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleSwitchTab(SUBBAB_ORDER[currentIndex - 1])}
                >
                  ← Kembali ke {SUBBAB_4_META[SUBBAB_ORDER[currentIndex - 1]].code}
                </button>
              )}

              {currentIndex < SUBBAB_ORDER.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleSwitchTab(SUBBAB_ORDER[currentIndex + 1])}
                >
                  Lanjut ke {SUBBAB_4_META[SUBBAB_ORDER[currentIndex + 1]].code}:{' '}
                  {CHAPTER_4_TABS[currentIndex + 1].title} →
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: '#16a34a', borderColor: '#16a34a' }}
                  onClick={() => handleSwitchTab('sec-eval')}
                >
                  Lanjut ke Evaluasi Formatif Bab 4 📝 →
                </button>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            HALAMAN TERPISAH: EVALUASI FORMATIF BAB 4 (10 SOAL & DATA BARU)
            ========================================================================= */}
        {activeSectionId === 'sec-eval' && (
          <div className="subbab-section-container animate-fade-in">
            <div
              className="spark-question-card"
              style={{
                borderColor: '#86efac',
                background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
              }}
            >
              <div className="spark-header">
                <span className="spark-badge" style={{ backgroundColor: '#15803d', color: '#ffffff' }}>
                  EVALUASI FORMATIF BAB 4
                </span>
                <span
                  className="spark-tag"
                  style={{ color: '#166534', background: '#dcfce7', padding: '0.2rem 0.6rem', borderRadius: '6px' }}
                >
                  🎯 Standar KKTP: 75 Poin • Percobaan ke-{attemptCount}
                </span>
                <span
                  className="spark-tag"
                  style={{ color: '#1e40af', background: '#dbeafe', padding: '0.2rem 0.6rem', borderRadius: '6px' }}
                >
                  🔀 Urutan Soal &amp; Opsi Diacak Otomatis
                </span>
              </div>
              <h2 className="spark-title" style={{ color: '#14532d' }}>
                Evaluasi Formatif Bab 4: Analisis Data, Grafik, &amp; Hukum Laju
              </h2>
              <p className="spark-desc" style={{ color: '#166534' }}>
                Evaluasi ini mencakup seluruh capaian tujuan pembelajaran Bab 4 (Subbab 4.1–4.4) dengan{' '}
                <strong>{shuffledQuiz.length} butir soal pilihan ganda</strong>. Pilihlah salah satu jawaban
                yang paling tepat pada setiap butir soal!
              </p>
            </div>

            <div className="quiz-box-container">
              <div className="quiz-box-header">
                <div>
                  <span className="virtual-badge">ASESMEN FORMATIF MANDIRI</span>
                  <h3 className="quiz-box-title">
                    Daftar Soal Pilihan Ganda ({shuffledQuiz.length} Butir Soal)
                  </h3>
                </div>
                <span className="privacy-badge">
                  Terjawab: {Object.keys(quizAnswers).length} / {shuffledQuiz.length}
                </span>
              </div>

              <div className="questions-list">
                {shuffledQuiz.map((q, idx) => {
                  const chosenOptionId = quizAnswers[q.id];
                  const isCorrect = chosenOptionId === q.correctOptionId;

                  return (
                    <div key={`${attemptCount}-${q.id}`} className="quiz-item-card">
                      <div className="quiz-item-top">
                        <span className="question-number">
                          Soal {idx + 1} dari {shuffledQuiz.length}
                        </span>
                        <span className="topic-badge">{q.subbabRef}</span>
                      </div>

                      <p className="question-text" style={{ whiteSpace: 'pre-line' }}>
                        {q.question}
                      </p>

                      <div className="options-stack">
                        {q.shuffledOptions.map((opt) => {
                          const isSelected = chosenOptionId === opt.id;
                          let optionClass = 'quiz-opt-btn';
                          if (isSelected) optionClass += ' selected';
                          if (quizSubmitted) {
                            if (opt.id === q.correctOptionId) optionClass += ' correct';
                            else if (isSelected && opt.id !== q.correctOptionId)
                              optionClass += ' incorrect';
                          }

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              className={optionClass}
                              onClick={() => handleSelectQuizAnswer(q.id, opt.id)}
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
                            {isCorrect ? (
                              <span className="exp-badge exp-pass">
                                ✅ Jawaban Tepat (+10 Poin)
                              </span>
                            ) : (
                              <span className="exp-badge exp-review">
                                ℹ️ Jawaban Keliru (Kunci Jawaban: {q.correctDisplayKey})
                              </span>
                            )}
                          </div>
                          <p className="exp-text" style={{ whiteSpace: 'pre-line' }}>
                            <strong>Pembahasan Ilmiah:</strong> {q.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="quiz-actions-bar">
                {!quizSubmitted ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setQuizSubmitted(true);
                      const dichotomyScores: Record<number, number> = {};
                      const mappedAnswers: Record<number, string> = {};
                      shuffledQuiz.forEach((q) => {
                        const chosenId = quizAnswers[q.id];
                        const chosenOpt = q.shuffledOptions.find((o) => o.id === chosenId);
                        mappedAnswers[q.id] = chosenOpt ? chosenOpt.key : '';
                        dichotomyScores[q.id] = chosenId === q.correctOptionId ? 1 : 0;
                      });
                      teacherStorageService.recordFormativeEvaluation({
                        user: currentUser,
                        chapter: 'bab4',
                        chapterTitle: 'Evaluasi Formatif Bab 4',
                        score: quizScore,
                        correctCount: quizCorrectCount,
                        totalQuestions: shuffledQuiz.length,
                        answers: mappedAnswers,
                        dichotomyScores,
                      });
                      setTimeout(() => {
                        const el = document.getElementById('eval-score-banner-bab4');
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }, 50);
                    }}
                    disabled={Object.keys(quizAnswers).length < shuffledQuiz.length}
                  >
                    {Object.keys(quizAnswers).length < shuffledQuiz.length
                      ? `Selesaikan Seluruh Soal (${Object.keys(quizAnswers).length}/${shuffledQuiz.length} Terjawab)`
                      : 'Periksa Jawaban & Tampilkan Skor'}
                  </button>
                ) : (
                  <div id="eval-score-banner-bab4" className="quiz-results-banner">
                    <div className="score-summary">
                      <span className="score-number">
                        {quizCorrectCount} / {shuffledQuiz.length}
                      </span>
                      <div className="score-text">
                        <strong>
                          Skor Evaluasi Formatif Bab 4: {quizScore} / 100{' '}
                          {quizScore >= 75 ? '🎉 (TUNTAS)' : '📚 (PERLU PENGUATAN)'}
                        </strong>
                        <p>
                          {quizScore === 100
                            ? 'Luar biasa! Anda menguasai seluruh materi penutup Bab 4: persamaan laju, analisis tabel & grafik, orde reaksi, hingga penentuan hukum laju empiris.'
                            : quizScore >= 75
                              ? `Bagus sekali! Anda telah mencapai ketuntasan KKTP.${
                                  weakTopics.length > 0
                                    ? ` Tinjau kembali pembahasan pada: ${weakTopics.join(', ')}.`
                                    : ''
                                }`
                              : `Anda perlu meninjau kembali pembahasan pada: ${weakTopics.join(
                                  ', ',
                                )}. Pelajari langkah perhitungan pada pembahasan di atas lalu ulangi evaluasi dengan soal teracak baru.`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleResetQuiz}
                    >
                      🔄 Ulangi Evaluasi (Acak Ulang Soal &amp; Opsi)
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Navigasi Bawah Evaluasi Formatif Bab 4 */}
            <div className="module-bottom-nav" style={{ marginTop: '2rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleSwitchTab('sec-4-4')}
              >
                ← Kembali ke Subbab 4.4 &amp; Rangkuman Bab 4
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => (onNextChapter ? onNextChapter() : onBackToHome())}
              >
                Lanjut ke Bab 5: Evaluasi Pembelajaran 📝 →
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
