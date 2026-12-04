/**
 * server/evaluationHandler.mjs
 * Endpoint backend tepercaya `/api/submit-evaluation` untuk menilai jawaban evaluasi
 * Bab 1–5 secara server-side (kunci jawaban resmi di server) dan menyimpannya ke Firestore.
 * Berjalan di Vite dev/preview server dan Vercel Serverless Function.
 */
import {
  verifyFirebaseIdToken,
  getServiceAccountCredentials,
  getGoogleServiceAccessToken,
  firestoreRestGet,
  firestoreRestList,
  firestoreRestSet,
  readJsonBody,
  sendJson,
} from './firebaseAdminRest.mjs';

const CHAPTER_PASSING_SCORE = 75;
const TOTAL_LEARNING_MILESTONES = 22;
const DEFAULT_CONFIG = {
  tugas: 20,
  kuis: 15,
  pretest: 10,
  posttest: 25,
  ujian: 30,
  kkm: 75,
};

const CANONICAL_ANSWER_KEYS = {
  formatif_bab1: { '1': 'A', '2': 'B', '3': 'A', '4': 'C', '5': 'A', '6': 'A', '7': 'A', '8': 'A' },
  formatif_bab2: { '1': 'B', '2': 'B', '3': 'A', '4': 'C', '5': 'B', '6': 'A', '7': 'A', '8': 'B' },
  formatif_bab3: {
    '1': '1a',
    '2': '2a',
    '3': '3a',
    '4': '4a',
    '5': '5a',
    '6': '6a',
    '7': '7a',
    '8': '8a',
    '9': '9a',
    '10': '10a',
  },
  formatif_bab4: {
    '401': 'opt-401-a',
    '402': 'opt-402-a',
    '403': 'opt-403-a',
    '404': 'opt-404-a',
    '405': 'opt-405-a',
    '406': 'opt-406-a',
    '407': 'opt-407-a',
    '408': 'opt-408-a',
    '409': 'opt-409-a',
    '410': 'opt-410-a',
  },
  evaluasi_akhir_bab5: {
    '501': 'A',
    '502': 'A',
    '503': 'A',
    '504': 'A',
    '505': 'A',
    '506': 'A',
    '507': 'A',
    '508': 'A',
    '509': 'A',
    '510': 'A',
    '511': 'A',
    '512': 'A',
    '513': 'A',
    '514': 'A',
    '515': 'A',
  },
};

const EVAL_META = {
  formatif_bab1: { chapter: 'bab1', label: 'Evaluasi Formatif Bab 1', section: 'bab1:sec-eval' },
  formatif_bab2: { chapter: 'bab2', label: 'Evaluasi Formatif Bab 2', section: 'bab2:sec-eval' },
  formatif_bab3: { chapter: 'bab3', label: 'Evaluasi Formatif Bab 3', section: 'bab3:sec-eval' },
  formatif_bab4: { chapter: 'bab4', label: 'Evaluasi Formatif Bab 4', section: 'bab4:sec-eval' },
  evaluasi_akhir_bab5: {
    chapter: 'bab5',
    label: 'Evaluasi Pembelajaran (Bab 5)',
    section: 'bab5:bab5-eval',
  },
};

function deriveUnlockedChaptersServer(formativeScores, existingUnlocked) {
  const unlocked = new Set(['bab1']);
  const stored = Array.isArray(existingUnlocked) ? existingUnlocked : [];
  const scores = formativeScores || {};
  const pairs = [
    ['bab1', 'bab2'],
    ['bab2', 'bab3'],
    ['bab3', 'bab4'],
    ['bab4', 'bab5'],
  ];
  for (const [prevKey, nextKey] of pairs) {
    const prevUnlocked = unlocked.has(prevKey);
    const passedPrev = Number(scores?.[prevKey]?.score || 0) >= CHAPTER_PASSING_SCORE;
    if (prevUnlocked && (passedPrev || stored.includes(nextKey))) {
      unlocked.add(nextKey);
    }
  }
  return ['bab1', 'bab2', 'bab3', 'bab4', 'bab5'].filter((k) => unlocked.has(k));
}

function calculateFinalScoreServer(g, cfg) {
  const totalWeight = cfg.tugas + cfg.kuis + cfg.pretest + cfg.posttest + cfg.ujian;
  const safeTotal = totalWeight > 0 ? totalWeight : 100;
  const raw =
    (g.tugas * cfg.tugas +
      g.kuis * cfg.kuis +
      g.pretest * cfg.pretest +
      g.posttest * cfg.posttest +
      g.ujian * cfg.ujian) /
    safeTotal;
  const finalScore = Math.round(raw * 10) / 10;
  return { finalScore, isPassed: finalScore >= cfg.kkm };
}

function formatNow() {
  return new Date().toLocaleString('sv-SE').slice(0, 16).replace('T', ' ');
}

export async function handleSubmitEvaluationRequest(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { verified: false, message: 'Metode tidak diizinkan. Gunakan POST.' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { verified: false, message: 'Format permintaan tidak valid.' });
  }

  const idToken = typeof body?.idToken === 'string' ? body.idToken : '';
  const evalType = typeof body?.evaluationType === 'string' ? body.evaluationType : '';
  const meta = EVAL_META[evalType];
  if (!meta) {
    return sendJson(res, 400, { verified: false, message: 'Jenis evaluasi tidak dikenali.' });
  }

  const tokenCheck = await verifyFirebaseIdToken(idToken);
  if (!tokenCheck.ok) {
    return sendJson(res, tokenCheck.status, { verified: false, message: tokenCheck.message });
  }

  const rawAnswers = body?.canonicalAnswers && typeof body.canonicalAnswers === 'object'
    ? body.canonicalAnswers
    : body?.answers && typeof body.answers === 'object'
      ? body.answers
      : {};

  const creds = getServiceAccountCredentials();
  let accessToken = '';
  let answerKeyMap = CANONICAL_ANSWER_KEYS[evalType];

  if (creds) {
    try {
      accessToken = await getGoogleServiceAccessToken(creds);
      // Jika Guru mempublikasikan soal kustom Bab 5 di koleksi `questions`, gunakan kunci server tersebut bila cocok
      if (evalType === 'evaluasi_akhir_bab5' && accessToken) {
        const remoteQuestions = await firestoreRestList(creds, accessToken, 'questions');
        const published = remoteQuestions.filter((q) => q && q.isPublished === true);
        if (published.length > 0) {
          const customKeyMap = {};
          published.forEach((q) => {
            if (q.id !== undefined && typeof q.correctKey === 'string') {
              customKeyMap[String(q.id)] = q.correctKey;
            }
          });
          const hasMatchingAnswer = Object.keys(customKeyMap).some((qid) => qid in rawAnswers);
          if (hasMatchingAnswer && Object.keys(customKeyMap).length > 0) {
            answerKeyMap = customKeyMap;
          }
        }
      }
    } catch (err) {
      console.warn('Backend Firestore init warning pada submit-evaluation:', err);
      accessToken = '';
    }
  }

  const qIds = Object.keys(answerKeyMap);
  const dichotomyScores = {};
  let correctCount = 0;
  for (const qId of qIds) {
    const submitted = String(rawAnswers[qId] ?? '').trim();
    const isCorrect = submitted !== '' && submitted === answerKeyMap[qId];
    if (isCorrect) correctCount += 1;
    dichotomyScores[qId] = isCorrect ? 1 : 0;
  }

  const totalQuestions = qIds.length;
  const incorrectCount = Math.max(0, totalQuestions - correctCount);
  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const submittedAt = formatNow();
  const safeSubId =
    typeof body?.submissionId === 'string' && /^[a-zA-Z0-9_-]{4,80}$/.test(body.submissionId)
      ? body.submissionId
      : `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const displayAnswers = body?.answers && typeof body.answers === 'object' ? body.answers : rawAnswers;
  const studentName = String(body?.studentName || '').trim() || tokenCheck.email.split('@')[0] || 'Peserta Didik';
  const kelas = String(body?.kelas || '').trim();

  if (!creds || !accessToken) {
    return sendJson(res, 200, {
      verified: true,
      serverPersisted: false,
      submissionId: safeSubId,
      score,
      correctCount,
      incorrectCount,
      totalQuestions,
      dichotomyScores,
      message: 'Skor diverifikasi backend. Kredensial Service Account belum diatur untuk penyimpanan server langsung.',
    });
  }

  try {
    const uid = tokenCheck.uid;
    const [existingProg, existingGrade, existingConfig, existingUser] = await Promise.all([
      firestoreRestGet(creds, accessToken, 'student_progress', uid),
      firestoreRestGet(creds, accessToken, 'grades', uid),
      firestoreRestGet(creds, accessToken, 'grading_config', 'default'),
      firestoreRestGet(creds, accessToken, 'users', uid),
    ]);

    const resolvedName = existingUser?.name || existingProg?.studentName || studentName;
    const resolvedKelas = existingUser?.kelas || existingProg?.kelas || kelas;
    const resolvedEmail = tokenCheck.email || existingUser?.email || existingProg?.email || '';

    const submissionDoc = {
      id: safeSubId,
      studentId: uid,
      studentName: resolvedName,
      email: resolvedEmail,
      kelas: resolvedKelas,
      submittedAt,
      evaluationType: evalType,
      evaluationLabel: String(body?.evaluationLabel || meta.label),
      answers: displayAnswers,
      score,
      correctCount,
      incorrectCount,
      totalQuestions,
      dichotomyScores,
      ...(typeof body?.timeSpentSeconds === 'number'
        ? { timeSpentSeconds: Math.max(0, Math.round(body.timeSpentSeconds)) }
        : {}),
    };

    const prevVisited = Array.isArray(existingProg?.visitedSections) ? existingProg.visitedSections : [];
    const visitedSections = Array.from(new Set([...prevVisited, meta.section]));
    const prevCompleted = Array.isArray(existingProg?.completedChapters) ? existingProg.completedChapters : [];
    const completedChapters = Array.from(new Set([...prevCompleted, meta.chapter]));
    const formativeScores = { ...(existingProg?.formativeScores || {}) };

    if (meta.chapter !== 'bab5') {
      formativeScores[meta.chapter] = {
        score,
        correctCount,
        totalQuestions,
        submittedAt,
      };
    }

    const finalEvalScore =
      meta.chapter === 'bab5'
        ? { score, correctCount, totalQuestions, submittedAt }
        : existingProg?.finalEvalScore;

    const unlockedChapters = deriveUnlockedChaptersServer(
      formativeScores,
      meta.chapter === 'bab5'
        ? [...(existingProg?.unlockedChapters || []), 'bab5']
        : existingProg?.unlockedChapters
    );
    const progressPercent = Math.min(
      100,
      Math.round((visitedSections.length / TOTAL_LEARNING_MILESTONES) * 100)
    );

    const updatedProgress = {
      uid,
      studentName: resolvedName,
      email: resolvedEmail,
      kelas: resolvedKelas,
      visitedSections,
      completedChapters,
      unlockedChapters,
      progressPercent,
      formativeScores,
      ...(finalEvalScore ? { finalEvalScore } : {}),
      updatedAt: new Date().toISOString(),
    };

    const cfg = existingConfig || DEFAULT_CONFIG;
    const baseGrade = existingGrade || {
      studentId: uid,
      tugas: 0,
      kuis: 0,
      pretest: 0,
      posttest: 0,
      ujian: 0,
      finalScore: 0,
      isPassed: false,
      notes: '',
    };

    const fVals = Object.values(formativeScores).map((r) => Number(r?.score || 0));
    const avgFormative =
      fVals.length > 0 ? Math.round((fVals.reduce((a, b) => a + b, 0) / fVals.length) * 10) / 10 : baseGrade.kuis;

    const nextGradeRaw = {
      ...baseGrade,
      studentId: uid,
      kuis: meta.chapter !== 'bab5' ? avgFormative : baseGrade.kuis,
      posttest: meta.chapter === 'bab5' ? score : baseGrade.posttest,
      ujian: meta.chapter === 'bab5' && Number(baseGrade.ujian || 0) <= 0 ? score : baseGrade.ujian,
      notes: `${String(body?.evaluationLabel || meta.label)}: ${score}/100 (${correctCount}/${totalQuestions} benar)`,
    };
    const { finalScore, isPassed } = calculateFinalScoreServer(nextGradeRaw, cfg);
    const updatedGrade = {
      ...nextGradeRaw,
      finalScore,
      isPassed,
      updatedAt: new Date().toISOString(),
    };

    const actId = `act-eval-${safeSubId}`;
    const evalActivity = {
      id: actId,
      timestamp: submittedAt,
      title: `${String(body?.evaluationLabel || meta.label)} Dikirimkan`,
      description: `${resolvedName}${resolvedKelas ? ` (${resolvedKelas})` : ''} menyelesaikan ${String(
        body?.evaluationLabel || meta.label
      )} dengan skor ${score}/100.`,
      type: 'eval',
      actorUid: uid,
    };

    await Promise.all([
      firestoreRestSet(creds, accessToken, 'submissions', safeSubId, submissionDoc),
      firestoreRestSet(creds, accessToken, 'student_progress', uid, updatedProgress),
      firestoreRestSet(creds, accessToken, 'grades', uid, updatedGrade),
      firestoreRestSet(creds, accessToken, 'activities', actId, evalActivity),
    ]);

    return sendJson(res, 200, {
      verified: true,
      serverPersisted: true,
      submissionId: safeSubId,
      score,
      correctCount,
      incorrectCount,
      totalQuestions,
      dichotomyScores,
      unlockedChapters,
      updatedGrade,
      message: 'Skor diverifikasi dan disimpan secara aman ke Cloud Firestore.',
    });
  } catch (err) {
    console.warn('Gagal menulis evaluasi terverifikasi ke Firestore:', err);
    return sendJson(res, 200, {
      verified: true,
      serverPersisted: false,
      submissionId: safeSubId,
      score,
      correctCount,
      incorrectCount,
      totalQuestions,
      dichotomyScores,
      message: 'Skor terverifikasi backend, namun sinkronisasi ke Firestore tertunda.',
    });
  }
}
