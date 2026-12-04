/**
 * functions/api/submit-evaluation.js
 * Cloudflare Pages Function untuk verifikasi skor evaluasi Bab 1–5 di backend
 * dan penyimpanan aman ke Cloud Firestore menggunakan Service Account REST API.
 */

const FALLBACK_FIREBASE_API_KEY = 'AIzaSyBVBDxu7pNV9xCL3iW9CPDyjiUhQO3BeLE';
const FALLBACK_FIREBASE_PROJECT_ID = 'reaksilab-xi-laju-reaksi';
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

const textEncoder = new TextEncoder();

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    },
  });
}

async function verifyFirebaseIdToken(idToken, env) {
  if (!idToken || typeof idToken !== 'string') {
    return { ok: false, status: 401, message: 'Token autentikasi pengguna tidak ditemukan.' };
  }
  const apiKey = String(
    env?.FIREBASE_API_KEY || env?.VITE_FIREBASE_API_KEY || FALLBACK_FIREBASE_API_KEY
  ).trim();
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) {
      return { ok: false, status: 401, message: 'Sesi akun Firebase tidak valid.' };
    }
    const data = await resp.json();
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user?.localId) return { ok: false, status: 401, message: 'Identitas tidak ditemukan.' };
    if (user.disabled) return { ok: false, status: 403, message: 'Akun dinonaktifkan.' };
    return { ok: true, uid: String(user.localId), email: String(user.email || '') };
  } catch {
    return { ok: false, status: 503, message: 'Gagal memverifikasi token Firebase.' };
  }
}

function getServiceAccountCredentials(env) {
  const defaultProjectId = String(
    env?.FIREBASE_PROJECT_ID || env?.VITE_FIREBASE_PROJECT_ID || FALLBACK_FIREBASE_PROJECT_ID
  ).trim();
  const rawJson = String(env?.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed?.client_email && parsed?.private_key) {
        return {
          clientEmail: String(parsed.client_email),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
          projectId: String(parsed.project_id || defaultProjectId),
        };
      }
    } catch {
      // ignore
    }
  }
  const clientEmail = String(env?.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = String(env?.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (clientEmail && privateKey) {
    return { clientEmail, privateKey, projectId: defaultProjectId };
  }
  return null;
}

function pemToArrayBuffer(pem) {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getGoogleServiceAccessToken(creds) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = bytesToBase64Url(textEncoder.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claimSet = bytesToBase64Url(
    textEncoder.encode(
      JSON.stringify({
        iss: creds.clientEmail,
        scope: [
          'https://www.googleapis.com/auth/identitytoolkit',
          'https://www.googleapis.com/auth/datastore',
        ].join(' '),
        aud: 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      })
    )
  );
  const unsignedJwt = `${header}.${claimSet}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(creds.privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, textEncoder.encode(unsignedJwt));
  const assertion = `${unsignedJwt}.${bytesToBase64Url(new Uint8Array(sigBuf))}`;

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });
  if (!resp.ok) throw new Error(`OAuth token exchange gagal (${resp.status})`);
  const data = await resp.json();
  return String(data.access_token || '');
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(v) {
  if (!v || typeof v !== 'object') return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) {
    return Array.isArray(v.arrayValue?.values)
      ? v.arrayValue.values.map((item) => fromFirestoreValue(item))
      : [];
  }
  if ('mapValue' in v) {
    const out = {};
    const fields = v.mapValue?.fields || {};
    for (const [k, fv] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(fv);
    }
    return out;
  }
  return undefined;
}

function fromFirestoreDoc(docJson) {
  if (!docJson?.fields) return null;
  const out = {};
  for (const [k, v] of Object.entries(docJson.fields)) {
    out[k] = fromFirestoreValue(v);
  }
  return out;
}

async function firestoreRestGet(creds, accessToken, collectionName, docId) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`;
  const resp = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error(`Firestore GET gagal (${resp.status})`);
  return fromFirestoreDoc(await resp.json());
}

async function firestoreRestList(creds, accessToken, collectionName) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}?pageSize=200`;
  const resp = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!resp.ok) return [];
  const data = await resp.json();
  return Array.isArray(data?.documents) ? data.documents.map(fromFirestoreDoc).filter(Boolean) : [];
}

async function firestoreRestSet(creds, accessToken, collectionName, docId, payloadObj) {
  const clean = {};
  for (const [k, v] of Object.entries(payloadObj)) {
    if (v !== undefined) clean[k] = toFirestoreValue(v);
  }
  const maskParams = Object.keys(clean)
    .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
    .join('&');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    creds.projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}/${encodeURIComponent(
    docId
  )}?${maskParams}`;
  const resp = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ fields: clean }),
  });
  if (!resp.ok) throw new Error(`Firestore PATCH gagal (${resp.status})`);
}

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

export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { verified: false, message: 'Format permintaan tidak valid.' });
  }

  const idToken = typeof body?.idToken === 'string' ? body.idToken : '';
  const evalType = typeof body?.evaluationType === 'string' ? body.evaluationType : '';
  const meta = EVAL_META[evalType];
  if (!meta) return jsonResponse(400, { verified: false, message: 'Jenis evaluasi tidak dikenali.' });

  const tokenCheck = await verifyFirebaseIdToken(idToken, env);
  if (!tokenCheck.ok) {
    return jsonResponse(tokenCheck.status, { verified: false, message: tokenCheck.message });
  }

  const rawAnswers =
    body?.canonicalAnswers && typeof body.canonicalAnswers === 'object'
      ? body.canonicalAnswers
      : body?.answers && typeof body.answers === 'object'
        ? body.answers
        : {};

  const creds = getServiceAccountCredentials(env);
  let accessToken = '';
  let answerKeyMap = CANONICAL_ANSWER_KEYS[evalType];

  if (creds) {
    try {
      accessToken = await getGoogleServiceAccessToken(creds);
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
          if (Object.keys(customKeyMap).some((qid) => qid in rawAnswers)) {
            answerKeyMap = customKeyMap;
          }
        }
      }
    } catch {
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
  const submittedAt = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const safeSubId =
    typeof body?.submissionId === 'string' && /^[a-zA-Z0-9_-]{4,80}$/.test(body.submissionId)
      ? body.submissionId
      : `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  const displayAnswers = body?.answers && typeof body.answers === 'object' ? body.answers : rawAnswers;
  const studentName = String(body?.studentName || '').trim() || tokenCheck.email.split('@')[0] || 'Peserta Didik';
  const kelas = String(body?.kelas || '').trim();

  if (!creds || !accessToken) {
    return jsonResponse(200, {
      verified: true,
      serverPersisted: false,
      submissionId: safeSubId,
      score,
      correctCount,
      incorrectCount,
      totalQuestions,
      dichotomyScores,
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
    };

    const prevVisited = Array.isArray(existingProg?.visitedSections) ? existingProg.visitedSections : [];
    const visitedSections = Array.from(new Set([...prevVisited, meta.section]));
    const prevCompleted = Array.isArray(existingProg?.completedChapters) ? existingProg.completedChapters : [];
    const completedChapters = Array.from(new Set([...prevCompleted, meta.chapter]));
    const formativeScores = { ...(existingProg?.formativeScores || {}) };

    if (meta.chapter !== 'bab5') {
      formativeScores[meta.chapter] = { score, correctCount, totalQuestions, submittedAt };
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
    const updatedGrade = { ...nextGradeRaw, finalScore, isPassed, updatedAt: new Date().toISOString() };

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

    return jsonResponse(200, {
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
    });
  } catch {
    return jsonResponse(200, {
      verified: true,
      serverPersisted: false,
      submissionId: safeSubId,
      score,
      correctCount,
      incorrectCount,
      totalQuestions,
      dichotomyScores,
    });
  }
}
