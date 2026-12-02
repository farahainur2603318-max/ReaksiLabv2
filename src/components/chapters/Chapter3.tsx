/**
 * components/chapters/Chapter3.tsx
 * Halaman Lengkap Bab 3: Faktor-Faktor yang Memengaruhi Laju Reaksi
 *
 * Struktur Kurikulum:
 * - 5 Subbab Terpisah:
 *   3.1 Konsentrasi
 *   3.2 Luas Permukaan
 *   3.3 Suhu
 *   3.4 Katalis
 *   3.5 Tekanan (+ Rangkuman Keseluruhan Bab 3 tunggal di akhir subbab terakhir)
 * - Halaman Evaluasi Terpisah:
 *   Evaluasi Formatif Bab 3 (10 soal fenomena baru C2–C4 dengan pengacakan soal & opsi tiap pengulangan)
 */
import React, { useState, useEffect } from 'react';
import type { UserProfile } from '../../types';
import { teacherStorageService } from '../../services/teacherStorageService';
import {
  CHAPTER_3_TABS,
  SUBBAB_3_CONTENT,
  BAB_3_SUMMARY_PILLARS,
  generateShuffledBab3Quiz,
  type Chapter3TabId,
  type FactorSubbabId,
  type ShuffledQuizQuestion,
} from './chapter3/chapter3Data';
import {
  ConcentrationSimulation,
  SurfaceAreaSimulation,
  TemperatureSimulation,
  CatalystSimulation,
  PressureSimulation,
} from './chapter3/FactorSimulations';

interface Chapter3Props {
  currentUser?: UserProfile | null;
  onBackToHome: () => void;
  onPrevChapter: () => void;
  onNextChapter: () => void;
}

const FACTOR_ORDER: FactorSubbabId[] = [
  'sec-3-1',
  'sec-3-2',
  'sec-3-3',
  'sec-3-4',
  'sec-3-5',
];

const renderSimulationByFactor = (subbabId: FactorSubbabId) => {
  switch (subbabId) {
    case 'sec-3-1':
      return <ConcentrationSimulation />;
    case 'sec-3-2':
      return <SurfaceAreaSimulation />;
    case 'sec-3-3':
      return <TemperatureSimulation />;
    case 'sec-3-4':
      return <CatalystSimulation />;
    case 'sec-3-5':
      return <PressureSimulation />;
  }
};

export const Chapter3: React.FC<Chapter3Props> = ({
  currentUser,
  onBackToHome,
  onPrevChapter,
  onNextChapter,
}) => {
  const [activeSectionId, setActiveSectionId] = useState<Chapter3TabId>('sec-3-1');

  useEffect(() => {
    teacherStorageService.recordSectionVisit(currentUser, 'bab3', activeSectionId);
  }, [currentUser, activeSectionId]);

  // State Evaluasi Formatif Bab 3 (diacak saat mount dan setiap pengulangan)
  const [shuffledQuiz, setShuffledQuiz] = useState<ShuffledQuizQuestion[]>(() =>
    generateShuffledBab3Quiz(),
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [attemptCount, setAttemptCount] = useState<number>(1);

  const activeTab =
    CHAPTER_3_TABS.find((t) => t.id === activeSectionId) || CHAPTER_3_TABS[0];

  const scrollToContentAnchor = () => {
    const el = document.getElementById('subbab-content-anchor');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSwitchTab = (tabId: Chapter3TabId) => {
    setActiveSectionId(tabId);
    scrollToContentAnchor();
  };

  const handleSelectQuizAnswer = (qId: number, optionId: string) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qId]: optionId }));
  };

  const handleResetQuiz = () => {
    setShuffledQuiz(generateShuffledBab3Quiz());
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

  const isFactorSection = activeSectionId !== 'sec-eval';
  const currentFactorId = isFactorSection ? (activeSectionId as FactorSubbabId) : null;
  const currentFactorData = currentFactorId ? SUBBAB_3_CONTENT[currentFactorId] : null;
  const currentFactorIndex = currentFactorId ? FACTOR_ORDER.indexOf(currentFactorId) : -1;

  return (
    <div className="module-page-container chapter3-scope animate-fade-in">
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
          Beranda / <strong>Bab 3: Faktor-Faktor yang Memengaruhi Laju Reaksi</strong>
        </span>
      </div>

      <section className="labsheet-container" aria-labelledby="chapter3-title">
        {/* 2. Header Lembar Kerja Siswa */}
        <div className="labsheet-header">
          <div className="labsheet-meta">
            <span className="labsheet-code">LKPD-XI-03 • MODUL EKSPERIMEN &amp; TEORI TUMBUKAN</span>
            <span className="labsheet-topic">KIMIA SMA / MA KELAS XI</span>
          </div>
          <h1 id="chapter3-title" className="labsheet-title">
            Bab 3: Faktor-Faktor yang Memengaruhi Laju Reaksi
          </h1>
          <p className="labsheet-lead">
            Menganalisis pengaruh konsentrasi, luas permukaan, suhu, katalis, dan tekanan terhadap laju reaksi
            berdasarkan mekanisme teori tumbukan, fenomena nyata, eksperimen laboratorium, serta simulasi
            kontrol satu variabel.
          </p>

          <div className="labsheet-info-strip">
            <div className="strip-item">
              <span className="strip-label">Fokus Materi:</span>
              <span className="strip-value">Konsentrasi, Luas Permukaan, Suhu, Katalis, &amp; Tekanan</span>
            </div>
            <div className="strip-item">
              <span className="strip-label">Tingkat Representasi:</span>
              <span className="strip-value">Makroskopis, Submikroskopis, &amp; Simbolik</span>
            </div>
            <div className="strip-item">
              <span className="strip-label">Cakupan Bab:</span>
              <span className="strip-value value-ready">✓ 5 Subbab + Evaluasi Formatif Bab 3</span>
            </div>
          </div>
        </div>

        {/* 3. Tab Navigasi 6 Tahapan Belajar (5 Subbab + Evaluasi Formatif Bab 3) */}
        <div className="chapter-subnav-wrapper">
          <div className="chapter-subnav-header">
            <span className="subnav-label">PILIH TAHAPAN BELAJAR BAB 3:</span>
            <span className="subnav-indicator">
              Tahapan Aktif: {activeTab.code} — {activeTab.title}
            </span>
          </div>

          <div
            className="chapter-subnav-grid"
            role="tablist"
            aria-label="Daftar Tahapan Belajar Bab 3"
          >
            {CHAPTER_3_TABS.map((tab) => (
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
            KONTEN SUBBAB 3.1 s.d. 3.5
            ========================================================================= */}
        {currentFactorData && currentFactorId && (
          <div key={currentFactorId} className="subbab-section-container animate-fade-in">
            {/* A. Pertanyaan Pemantik */}
            <div className="spark-question-card">
              <div className="spark-header">
                <span className="spark-badge">PERTANYAAN PEMANTIK • {currentFactorData.code.toUpperCase()}</span>
                <span className="spark-tag">{currentFactorData.spark.tag}</span>
              </div>
              <h2 className="spark-title">{currentFactorData.spark.title}</h2>
              <p className="spark-desc">{currentFactorData.spark.description}</p>
            </div>

            {/* B. Pengertian & Mekanisme Pengaruh (Teori Tumbukan) */}
            <div className="concept-explanation-card">
              <div className="concept-card-top">
                <span className="concept-tag">KONSEP &amp; MEKANISME TEORI TUMBUKAN</span>
                <h3 className="concept-title">{currentFactorData.title}</h3>
              </div>

              <div className="bab3-theory-grid">
                <div className="bab3-theory-block">
                  <h4>1. {currentFactorData.definition.heading}</h4>
                  <p>{currentFactorData.definition.text}</p>
                  <div className="bab3-scope-pill">
                    <strong>Lingkup Fase Zat:</strong> {currentFactorData.definition.scopeNote}
                  </div>
                </div>

                <div className="bab3-theory-block">
                  <h4>2. {currentFactorData.mechanism.heading}</h4>
                  <div className="ratio-formula-box" style={{ fontSize: '0.84rem' }}>
                    {currentFactorData.mechanism.summaryRule}
                  </div>
                  <ul className="bab3-mech-list">
                    {currentFactorData.mechanism.points.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="scientific-note-box" style={{ marginTop: '1rem' }}>
                <div className="note-icon" aria-hidden="true">💡</div>
                <div>
                  <strong>Ketelitian Konsep Ilmiah:</strong>
                  <p>{currentFactorData.mechanism.cautionNote}</p>
                </div>
              </div>
            </div>

            {/* C. Contoh Fenomena Sehari-hari & Contoh Eksperimen Lab */}
            <div className="bab3-examples-grid">
              <div className="bab3-example-card phenomenon">
                <div className="bab3-example-top">
                  <span className="bab3-example-badge">3. CONTOH FENOMENA SEHARI-HARI</span>
                  <span className="bab3-example-icon" aria-hidden="true">
                    {currentFactorData.phenomenon.icon}
                  </span>
                </div>
                <h4 className="bab3-example-title">{currentFactorData.phenomenon.title}</h4>
                <div className="method-rxn" style={{ fontSize: '0.8rem' }}>
                  {currentFactorData.phenomenon.reactionEquation}
                </div>
                <p className="bab3-example-desc">{currentFactorData.phenomenon.description}</p>
                <div className="bab3-example-insight">
                  <strong>Analisis Partikel:</strong> {currentFactorData.phenomenon.collisionInsight}
                </div>
              </div>

              <div className="bab3-example-card experiment">
                <div className="bab3-example-top">
                  <span className="bab3-example-badge exp">4. CONTOH EKSPERIMEN LABORATORIUM</span>
                  <span className="bab3-example-icon" aria-hidden="true">🔬</span>
                </div>
                <h4 className="bab3-example-title">{currentFactorData.experiment.title}</h4>
                <div className="method-rxn" style={{ fontSize: '0.8rem' }}>
                  {currentFactorData.experiment.reactionEquation}
                </div>
                <div className="bab3-vars-list">
                  <div>
                    <strong>Variabel Bebas:</strong> {currentFactorData.experiment.independentVar}
                  </div>
                  <div>
                    <strong>Variabel Terikat:</strong> {currentFactorData.experiment.dependentVar}
                  </div>
                  <div>
                    <strong>Variabel Kontrol (Tetap):</strong>
                    <ul>
                      {currentFactorData.experiment.controlVars.map((cv, i) => (
                        <li key={i}>{cv}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <p className="bab3-example-desc" style={{ marginTop: '0.5rem' }}>
                  <strong>Hasil Pengamatan:</strong> {currentFactorData.experiment.observationSummary}
                </p>
                {currentFactorData.experiment.safetyNote && (
                  <div className="bab3-safety-note">
                    ⚠️ <strong>Keselamatan Lab:</strong> {currentFactorData.experiment.safetyNote}
                  </div>
                )}
              </div>
            </div>

            {/* D. Simulasi Interaktif Khusus Subbab Ini */}
            {renderSimulationByFactor(currentFactorId)}

            {/* E. RANGKUMAN KESELURUHAN BAB 3 — HANYA DI AKHIR SUBBAB 3.5 */}
            {currentFactorId === 'sec-3-5' && (
              <div className="labsheet-section" style={{ marginTop: '1.5rem' }}>
                <div className="section-title-wrap">
                  <span
                    className="content-category-tag"
                    style={{ background: '#e0f2fe', color: '#0369a1' }}
                  >
                    SINTESIS KESELURUHAN MATERI BAB 3
                  </span>
                  <h2 className="section-title">
                    Rangkuman Inti Bab 3: Lima Faktor Pengubah Laju Reaksi
                  </h2>
                  <p className="section-subtitle">
                    Ringkasan menyeluruh keterkaitan 5 faktor laju reaksi (Subbab 3.1–3.5) dengan
                    teori tumbukan, energi aktivasi (Ea), dan perubahan entalpi (ΔH) sebelum menuju
                    Evaluasi Formatif Bab 3:
                  </p>
                </div>

                <div className="summary-cards-grid">
                  {BAB_3_SUMMARY_PILLARS.map((pillar) => (
                    <div key={pillar.id} className="summary-card-pill">
                      <div className="pill-icon" aria-hidden="true">
                        {pillar.icon}
                      </div>
                      <div className="pill-body">
                        <strong>{pillar.factor}</strong>
                        <span className="bab3-sum-meta">
                          Lingkup: {pillar.phaseScope} • <code>{pillar.eaAndDeltaH}</code>
                        </span>
                        <p>{pillar.collisionMechanism}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* F. Navigasi Bawah Subbab */}
            <div className="module-bottom-nav" style={{ marginTop: '1.5rem' }}>
              {currentFactorIndex === 0 ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onPrevChapter}
                >
                  ← Kembali ke Bab 2: Teori Tumbukan
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleSwitchTab(FACTOR_ORDER[currentFactorIndex - 1])}
                >
                  ← Kembali ke {SUBBAB_3_CONTENT[FACTOR_ORDER[currentFactorIndex - 1]].code}
                </button>
              )}

              {currentFactorIndex < FACTOR_ORDER.length - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleSwitchTab(FACTOR_ORDER[currentFactorIndex + 1])}
                >
                  Lanjut ke {SUBBAB_3_CONTENT[FACTOR_ORDER[currentFactorIndex + 1]].code}:{' '}
                  {CHAPTER_3_TABS[currentFactorIndex + 1].title} →
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: '#16a34a', borderColor: '#16a34a' }}
                  onClick={() => handleSwitchTab('sec-eval')}
                >
                  Lanjut ke Evaluasi Formatif Bab 3 📝 →
                </button>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            HALAMAN TERPISAH: EVALUASI FORMATIF BAB 3 (10 SOAL FENOMENA BARU)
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
                  EVALUASI FORMATIF BAB 3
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
                Evaluasi Formatif Bab 3: Faktor-Faktor yang Memengaruhi Laju Reaksi
              </h2>
              <p className="spark-desc" style={{ color: '#166534' }}>
                Evaluasi ini mencakup seluruh capaian tujuan pembelajaran Bab 3 (Subbab 3.1–3.5) dengan{' '}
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
                        chapter: 'bab3',
                        chapterTitle: 'Evaluasi Formatif Bab 3',
                        score: quizScore,
                        correctCount: quizCorrectCount,
                        totalQuestions: shuffledQuiz.length,
                        answers: mappedAnswers,
                        dichotomyScores,
                      });
                      setTimeout(() => {
                        const el = document.getElementById('eval-score-banner-bab3');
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
                  <div id="eval-score-banner-bab3" className="quiz-results-banner">
                    <div className="score-summary">
                      <span className="score-number">
                        {quizCorrectCount} / {shuffledQuiz.length}
                      </span>
                      <div className="score-text">
                        <strong>
                          Skor Evaluasi Formatif Bab 3: {quizScore} / 100{' '}
                          {quizScore >= 75 ? '🎉 (TUNTAS)' : '📚 (PERLU PENGUATAN)'}
                        </strong>
                        <p>
                          {quizScore === 100
                            ? 'Sempurna! Anda menguasai seluruh konsep, penerapan, dan analisis kontrol variabel pada 5 faktor laju reaksi.'
                            : quizScore >= 75
                              ? `Bagus sekali! Anda telah mencapai ketuntasan KKTP.${
                                  weakTopics.length > 0
                                    ? ` Cermati kembali pembahasan pada: ${weakTopics.join(', ')}.`
                                    : ''
                                }`
                              : `Anda perlu meninjau kembali pembahasan pada: ${weakTopics.join(
                                  ', ',
                                )}. Baca pembahasan ilmiah setiap soal lalu ulangi evaluasi dengan urutan soal teracak baru.`}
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

            {/* Navigasi Bawah Evaluasi Formatif Bab 3 */}
            <div className="module-bottom-nav" style={{ marginTop: '2rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleSwitchTab('sec-3-5')}
              >
                ← Kembali ke Subbab 3.5 &amp; Rangkuman Bab 3
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={onNextChapter}
              >
                Lanjut ke Bab 4: Analisis Data &amp; Hukum Laju →
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
