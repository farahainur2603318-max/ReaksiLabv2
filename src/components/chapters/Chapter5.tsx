/**
 * components/chapters/Chapter5.tsx
 * Halaman Lengkap Bab 5: Evaluasi Pembelajaran (15 Butir Soal Pilihan Ganda Bab 1–4)
 *
 * Fitur:
 * - Menampilkan langsung 15 soal pilihan ganda (A–D) setelah judul halaman
 * - Pengacakan urutan soal dan posisi opsi jawaban setiap pengulangan
 * - Skor otomatis (0–100, KKTP 75), umpan balik capaian, pembahasan jawaban, dan tombol mengulang evaluasi
 */
import React, { useState, useEffect } from 'react';
import type { QuestionItem, UserProfile } from '../../types';
import { teacherStorageService } from '../../services/teacherStorageService';
import {
  BAB_5_EVAL_QUIZ,
  generateShuffledBab5Quiz,
  type ChapterRefKey,
  type ShuffledBab5QuizQuestion,
} from './chapter5/chapter5Data';

interface Chapter5Props {
  currentUser?: UserProfile | null;
  onBackToHome: () => void;
  onPrevChapter: () => void;
  onJumpChapter: (chapterKey: ChapterRefKey) => void;
}

export const Chapter5: React.FC<Chapter5Props> = ({
  currentUser,
  onBackToHome,
  onPrevChapter,
  onJumpChapter,
}) => {
  const [shuffledQuiz, setShuffledQuiz] = useState<ShuffledBab5QuizQuestion[]>(() =>
    generateShuffledBab5Quiz(),
  );
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [attemptCount, setAttemptCount] = useState<number>(1);
  const [submissionNotice, setSubmissionNotice] = useState<string | null>(null);

  useEffect(() => {
    teacherStorageService.recordSectionVisit(currentUser, 'bab5', 'bab5-page');
  }, [currentUser]);

  const handleSelectAnswer = (qId: number, optionId: string) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [qId]: optionId }));
  };

  const handleResetQuiz = () => {
    setShuffledQuiz(generateShuffledBab5Quiz());
    setAnswers({});
    setSubmitted(false);
    setSubmissionNotice(null);
    setAttemptCount((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitEvaluation = () => {
    setSubmitted(true);
    if (currentUser?.isLoggedIn && currentUser.role === 'siswa') {
      const letters = ['A', 'B', 'C', 'D'];
      const mappedQuestions: QuestionItem[] = BAB_5_EVAL_QUIZ.map((q, idx) => {
        const correctIdx = q.options.findIndex((o) => o.id === q.correctOptionId);
        return {
          id: q.id,
          order: idx + 1,
          question: q.question,
          options: q.options.map((o, i) => ({ key: letters[i] || 'A', text: o.text })),
          correctKey: letters[correctIdx >= 0 ? correctIdx : 0],
          explanation: q.explanation,
          topicRef: q.chapterRef,
          topicName: q.topicLabel,
          difficulty: 'Sedang',
          scoreWeight: Math.round(100 / BAB_5_EVAL_QUIZ.length),
          isPublished: true,
        };
      });

      const mappedAnswers: Record<number, string> = {};
      BAB_5_EVAL_QUIZ.forEach((q) => {
        const chosenOptId = answers[q.id];
        const origIdx = q.options.findIndex((o) => o.id === chosenOptId);
        if (origIdx >= 0) {
          mappedAnswers[q.id] = letters[origIdx];
        }
      });

      teacherStorageService.recordSubmission({
        user: currentUser,
        studentId: currentUser.uid,
        studentName: currentUser.name,
        email: currentUser.email,
        kelas: currentUser.kelas || 'XI MIPA 1',
        answers: mappedAnswers,
        publishedQuestions: mappedQuestions,
      });
      setSubmissionNotice('Nilai evaluasi akhir dan progres Anda telah tersimpan otomatis ke database & Panel Guru.');
    }
    setTimeout(() => {
      const el = document.getElementById('eval-score-banner-bab5');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  const totalQuestions = shuffledQuiz.length;
  const correctCount = shuffledQuiz.reduce(
    (acc, q) => acc + (answers[q.id] === q.correctOptionId ? 1 : 0),
    0,
  );
  const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const weakChapters = Array.from(
    new Set(
      shuffledQuiz
        .filter((q) => answers[q.id] !== q.correctOptionId)
        .map((q) => q.topicLabel),
    ),
  );

  return (
    <div className="module-page-container animate-fade-in">
      {/* Bilah Breadcrumb & Navigasi Kembali */}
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
          Beranda / <strong>Bab 5: Evaluasi Pembelajaran</strong>
        </span>
      </div>

      <section className="labsheet-container" aria-labelledby="chapter5-title">
        {/* Judul Halaman */}
        <div className="labsheet-header" style={{ marginBottom: '1.5rem' }}>
          <div className="labsheet-meta">
            <span className="labsheet-code">LKPD-XI-05 • EVALUASI PEMBELAJARAN</span>
            <span className="labsheet-topic">KIMIA SMA KELAS XI</span>
          </div>
          <h1 id="chapter5-title" className="labsheet-title">
            Bab 5: Evaluasi Pembelajaran
          </h1>
          <p className="labsheet-lead" style={{ marginBottom: 0 }}>
            Evaluasi akhir ini mencakup seluruh capaian pembelajaran Bab 1 hingga Bab 4 dengan{' '}
            <strong>{totalQuestions} butir soal pilihan ganda</strong>. Pilihlah salah satu jawaban yang
            paling tepat pada setiap butir soal!
          </p>
        </div>

        {/* Daftar Langsung 15 Butir Soal Pilihan Ganda */}
        <div className="labsheet-section">
          <div className="quiz-box-container">
            <div className="quiz-box-header">
              <div>
                <span className="virtual-badge">ASESMEN AKHIR • PERCOBAAN KE-{attemptCount}</span>
                <h2 className="quiz-box-title">
                  Daftar Soal Pilihan Ganda ({totalQuestions} Butir Soal)
                </h2>
              </div>
              <span className="privacy-badge">
                Terjawab: {Object.keys(answers).length} / {totalQuestions}
              </span>
            </div>

            <div className="questions-list">
              {shuffledQuiz.map((q, idx) => {
                const chosenOptionId = answers[q.id];
                const isCorrect = chosenOptionId === q.correctOptionId;

                return (
                  <div key={`${attemptCount}-${q.id}`} className="quiz-item-card">
                    <div className="quiz-item-top">
                      <span className="question-number">
                        Soal {idx + 1} dari {totalQuestions}
                      </span>
                      <span className="topic-badge">{q.topicLabel}</span>
                    </div>

                    <p className="question-text" style={{ whiteSpace: 'pre-line' }}>
                      {q.question}
                    </p>

                    <div className="options-stack">
                      {q.shuffledOptions.map((opt) => {
                        const isSelected = chosenOptionId === opt.id;
                        let optionClass = 'quiz-opt-btn';
                        if (isSelected) optionClass += ' selected';
                        if (submitted) {
                          if (opt.id === q.correctOptionId) optionClass += ' correct';
                          else if (isSelected && opt.id !== q.correctOptionId)
                            optionClass += ' incorrect';
                        }

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            className={optionClass}
                            onClick={() => handleSelectAnswer(q.id, opt.id)}
                            disabled={submitted}
                          >
                            <span className="opt-key">{opt.key}.</span>
                            <span className="opt-text">{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <div className="answer-explanation-card">
                        <div className="explanation-header">
                          {isCorrect ? (
                            <span className="exp-badge exp-pass">✅ Jawaban Tepat</span>
                          ) : (
                            <span className="exp-badge exp-review">
                              ℹ️ Jawaban Keliru (Kunci Jawaban: {q.correctDisplayKey})
                            </span>
                          )}
                          <button
                            type="button"
                            className="btn-jump-topic"
                            onClick={() => onJumpChapter(q.chapterRef)}
                          >
                            Pelajari Kembali di {q.topicLabel} →
                          </button>
                        </div>
                        <p className="exp-text" style={{ whiteSpace: 'pre-line' }}>
                          <strong>Pembahasan Jawaban:</strong> {q.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Tombol Periksa Jawaban & Skor Otomatis */}
            <div className="quiz-actions-bar">
              {!submitted ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSubmitEvaluation}
                  disabled={Object.keys(answers).length < totalQuestions}
                >
                  {Object.keys(answers).length < totalQuestions
                    ? `Selesaikan Seluruh Soal (${Object.keys(answers).length}/${totalQuestions} Terjawab)`
                    : 'Periksa Jawaban & Tampilkan Skor'}
                </button>
              ) : (
                <div id="eval-score-banner-bab5" className="quiz-results-banner">
                  <div className="score-summary">
                    <span className="score-number">
                      {correctCount} / {totalQuestions}
                    </span>
                    <div className="score-text">
                      <strong>
                        Skor Akhir Evaluasi Pembelajaran: {scorePercent} / 100{' '}
                        {scorePercent >= 75 ? '🎉 (TUNTAS)' : '📚 (PERLU PENGUATAN)'}
                      </strong>
                      <p>
                        {scorePercent === 100
                          ? 'Sempurna! Anda menguasai seluruh materi laju reaksi dari Bab 1 hingga Bab 4 dengan sangat baik.'
                          : scorePercent >= 75
                            ? `Bagus sekali! Anda telah mencapai ketuntasan KKTP.${
                                weakChapters.length > 0
                                  ? ` Cermati kembali pembahasan pada: ${weakChapters.join(', ')}.`
                                  : ''
                              }`
                            : `Pelajari kembali pembahasan pada: ${weakChapters.join(
                                ', ',
                              )}. Anda dapat membuka ulang bab terkait lalu mengulangi evaluasi ini.`}
                      </p>
                      {submissionNotice && (
                        <span className="submission-sync-badge">✓ {submissionNotice}</span>
                      )}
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
        </div>

        {/* Navigasi Bawah */}
        <div className="module-bottom-nav">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onPrevChapter}
          >
            ← Kembali ke Bab 4: Analisis Data &amp; Hukum Laju
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onBackToHome}
          >
            Selesai • Kembali ke Beranda &amp; Peta Modul
          </button>
        </div>
      </section>
    </div>
  );
};
