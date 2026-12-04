/**
 * services/teacherStorageService.ts
 * Layanan penyimpanan & sinkronisasi data pembelajaran dan Panel Guru ReaksiLab XI.
 *
 * - Tidak memuat data dummy: seluruh tabel dan statistik dimulai kosong hingga ada
 *   akun pengguna sebenarnya yang login, belajar, dan mengumpulkan evaluasi.
 * - Menyimpan data ke Cloud Firestore (jika aktif) sekaligus localStorage (_v2)
 *   agar progres belajar, hasil evaluasi formatif (Bab 1–4), dan evaluasi akhir (Bab 5)
 *   selalu tersinkronisasi berdasarkan identitas akun masing-masing.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, readLocalAccountRegistry, waitForFirebaseAuthReady } from '../config/firebase';
import { getStoredTeacherSession } from './teacherAuthService';
import { deriveUnlockedChapters } from '../utils/chapterProgression';
import type {
  StudentItem,
  StudentGrade,
  GradingWeightConfig,
  QuestionItem,
  StudentSubmission,
  TeacherActivity,
  StudentLearningProgress,
  UserProfile,
} from '../types';

export const DEFAULT_GRADING_CONFIG: GradingWeightConfig = {
  tugas: 20,
  kuis: 15,
  pretest: 10,
  posttest: 25,
  ujian: 30,
  kkm: 75,
};

const TOTAL_LEARNING_MILESTONES = 22;

export const calculateFinalScore = (
  g: { tugas: number; kuis: number; pretest: number; posttest: number; ujian: number },
  cfg: GradingWeightConfig
): { finalScore: number; isPassed: boolean } => {
  const totalWeight = cfg.tugas + cfg.kuis + cfg.pretest + cfg.posttest + cfg.ujian;
  const safeTotalWeight = totalWeight > 0 ? totalWeight : 100;

  const rawScore =
    (g.tugas * cfg.tugas +
      g.kuis * cfg.kuis +
      g.pretest * cfg.pretest +
      g.posttest * cfg.posttest +
      g.ujian * cfg.ujian) /
    safeTotalWeight;

  const finalScore = Math.round(rawScore * 10) / 10;
  const isPassed = finalScore >= cfg.kkm;
  return { finalScore, isPassed };
};

// Kunci penyimpanan v2 (bersih dari data dummy v1)
const KEYS = {
  STUDENTS: 'reaksilab_students_v2',
  GRADES: 'reaksilab_grades_v2',
  CONFIG: 'reaksilab_grading_config_v2',
  QUESTIONS: 'reaksilab_questions_v2',
  SUBMISSIONS: 'reaksilab_submissions_v2',
  ACTIVITIES: 'reaksilab_teacher_activities_v2',
  PROGRESS: 'reaksilab_learning_progress_v2',
  PENDING_SYNC: 'reaksilab_pending_sync_v2',
};

export interface FirestoreSyncStatus {
  state: 'idle' | 'syncing' | 'synced' | 'error';
  errorCode?: string;
  errorMessage?: string;
  lastSyncedAt?: string;
  pendingCount: number;
}

interface PendingWriteEntry {
  collectionName: string;
  docId: string;
  data: Record<string, unknown>;
  queuedAt: string;
}

let syncDiagnostics: FirestoreSyncStatus = {
  state: 'idle',
  pendingCount: 0,
};

function emitSyncStatus(): void {
  try {
    window.dispatchEvent(new CustomEvent('reaksilab-sync-status'));
  } catch {
    // ignore
  }
}

function formatFirestoreErrorDetail(err: unknown): { code: string; message: string } {
  const e = err as { code?: string; message?: string };
  const code = e?.code || 'unknown';
  if (code === 'permission-denied') {
    return {
      code,
      message:
        'Izin akses Cloud Firestore ditolak (permission-denied). Pastikan Security Rules terbaru sudah diterapkan dan akun Guru memiliki Custom Claim role: "guru" atau dokumen teachers/{uid}.',
    };
  }
  if (code === 'not-found') {
    return {
      code,
      message:
        'Database Cloud Firestore belum dibuat atau tidak ditemukan pada project Firebase.',
    };
  }
  if (code === 'unavailable' || code === 'failed-precondition') {
    return {
      code,
      message:
        'Cloud Firestore sedang tidak terjangkau dari jaringan ini (mode cache lokal aktif sementara).',
    };
  }
  if (e?.message && e.message.includes('melewati batas waktu')) {
    return {
      code: 'timeout',
      message: 'Koneksi ke Cloud Firestore melewati batas waktu. Data lokal tetap aman dan akan disinkronkan ulang saat jaringan stabil.',
    };
  }
  return {
    code,
    message: e?.message || 'Sinkronisasi Firestore mengalami kendala.',
  };
}

const FIRESTORE_OP_TIMEOUT_MS = 7000;

async function withFirestoreTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timerId = setTimeout(() => reject(new Error(`${label} melewati batas waktu (${ms}ms)`)), ms);
      }),
    ]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

// Bersihkan sisa kunci dummy v1 agar tidak pernah muncul di Panel Guru
const LEGACY_DUMMY_KEYS = [
  'reaksilab_students_v1',
  'reaksilab_grades_v1',
  'reaksilab_questions_v1',
  'reaksilab_submissions_v1',
  'reaksilab_teacher_activities_v1',
];

try {
  LEGACY_DUMMY_KEYS.forEach((k) => {
    if (localStorage.getItem(k) !== null) {
      localStorage.removeItem(k);
    }
  });
} catch {
  // ignore storage cleanup error
}

function safeGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error reading ${key} from localStorage:`, err);
    return fallback;
  }
}

function safeSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error writing ${key} to localStorage:`, err);
  }
}

function emitDataUpdated(): void {
  try {
    window.dispatchEvent(new CustomEvent('reaksilab-data-updated'));
  } catch {
    // ignore
  }
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    });
    return out as T;
  }
  return value;
}

function readPendingQueue(): PendingWriteEntry[] {
  return safeGet<PendingWriteEntry[]>(KEYS.PENDING_SYNC, []);
}

function writePendingQueue(entries: PendingWriteEntry[]): void {
  safeSet(KEYS.PENDING_SYNC, entries);
  syncDiagnostics = {
    ...syncDiagnostics,
    pendingCount: entries.length,
  };
  emitSyncStatus();
}

function enqueuePendingWrite(
  collectionName: string,
  docId: string,
  data: Record<string, unknown>
): void {
  const current = readPendingQueue();
  const key = `${collectionName}/${docId}`;
  const filtered = current.filter((item) => `${item.collectionName}/${item.docId}` !== key);
  filtered.push({
    collectionName,
    docId,
    data,
    queuedAt: new Date().toISOString(),
  });
  writePendingQueue(filtered.slice(-100));
}

async function firestoreSet(
  collectionName: string,
  docId: string,
  data: unknown,
  queueOnFailure = true
): Promise<boolean> {
  const cleanPayload = stripUndefinedDeep(data) as Record<string, unknown>;
  if (!db) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (queueOnFailure) enqueuePendingWrite(collectionName, docId, cleanPayload);
    return false;
  }

  try {
    await withFirestoreTimeout(waitForFirebaseAuthReady(), 3000, 'Auth ready before Firestore write');
    await withFirestoreTimeout(
      setDoc(doc(db, collectionName, docId), cleanPayload, { merge: true }),
      FIRESTORE_OP_TIMEOUT_MS,
      `Firestore write ${collectionName}/${docId}`
    );
    if (syncDiagnostics.state === 'error') {
      syncDiagnostics = {
        state: 'synced',
        lastSyncedAt: new Date().toISOString(),
        pendingCount: readPendingQueue().length,
      };
      emitSyncStatus();
    }
    return true;
  } catch (err) {
    const detail = formatFirestoreErrorDetail(err);
    console.warn(`Firestore sync failed (${collectionName}/${docId}):`, detail.code, err);
    if (queueOnFailure && detail.code !== 'permission-denied') {
      enqueuePendingWrite(collectionName, docId, cleanPayload);
    }
    syncDiagnostics = {
      ...syncDiagnostics,
      state: 'error',
      errorCode: detail.code,
      errorMessage: detail.message,
      pendingCount: readPendingQueue().length,
    };
    emitSyncStatus();
    return false;
  }
}

async function firestoreDelete(collectionName: string, docId: string): Promise<void> {
  if (!db) return;
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (err) {
    console.warn(`Firestore delete skipped (${collectionName}/${docId}):`, err);
  }
}

/**
 * Menghapus kunci jawaban (`correctKey`) dan `explanation` sebelum menyinkronkan soal ke `published_questions`
 * agar siswa tidak pernah membaca kunci jawaban dari Firestore.
 */
function sanitizePublishedQuestion(q: QuestionItem): Record<string, unknown> {
  return stripUndefinedDeep({
    id: q.id,
    order: q.order,
    question: q.question,
    options: q.options,
    topicRef: q.topicRef,
    topicName: q.topicName,
    difficulty: q.difficulty,
    scoreWeight: q.scoreWeight,
    imageUrl: q.imageUrl,
    isPublished: true,
  }) as Record<string, unknown>;
}

function stripProtectedProgressFields(data: Record<string, unknown>): Record<string, unknown> {
  const safeCopy: Record<string, unknown> = { ...data };
  delete safeCopy.formativeScores;
  delete safeCopy.finalEvalScore;
  delete safeCopy.completedChapters;
  delete safeCopy.unlockedChapters;
  return safeCopy;
}

interface BackendEvalSubmissionPayload {
  submissionId: string;
  studentUid: string;
  studentName: string;
  kelas: string;
  evaluationType: NonNullable<StudentSubmission['evaluationType']>;
  evaluationLabel: string;
  answers: Record<number, string>;
  canonicalAnswers?: Record<number, string>;
  timeSpentSeconds?: number;
}

async function submitEvaluationToBackend(
  payload: BackendEvalSubmissionPayload,
  queueOnFailure = true
): Promise<{ verified: boolean; serverPersisted: boolean }> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (queueOnFailure) {
      enqueuePendingWrite('backend_eval', payload.submissionId, payload as unknown as Record<string, unknown>);
    }
    return { verified: false, serverPersisted: false };
  }

  try {
    const readyUser = await withFirestoreTimeout(waitForFirebaseAuthReady(), 3000, 'Auth ready for eval');
    const fbUser = readyUser || auth?.currentUser;
    if (!fbUser) {
      if (queueOnFailure) {
        enqueuePendingWrite('backend_eval', payload.submissionId, payload as unknown as Record<string, unknown>);
      }
      return { verified: false, serverPersisted: false };
    }

    const idToken = await withFirestoreTimeout(fbUser.getIdToken(), 3500, 'Get Firebase ID Token');
    const resp = await withFirestoreTimeout(
      fetch('/api/submit-evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          idToken,
          submissionId: payload.submissionId,
          evaluationType: payload.evaluationType,
          evaluationLabel: payload.evaluationLabel,
          studentName: payload.studentName,
          kelas: payload.kelas,
          answers: payload.answers,
          canonicalAnswers: payload.canonicalAnswers,
          timeSpentSeconds: payload.timeSpentSeconds,
        }),
      }),
      7000,
      'Backend submit-evaluation'
    );

    const data = (await resp.json().catch(() => ({}))) as {
      verified?: boolean;
      serverPersisted?: boolean;
    };

    if (resp.ok && data.verified && data.serverPersisted) {
      syncDiagnostics = {
        state: 'synced',
        lastSyncedAt: formatNow(),
        pendingCount: readPendingQueue().length,
      };
      emitSyncStatus();
      emitDataUpdated();
      return { verified: true, serverPersisted: true };
    }

    if (queueOnFailure) {
      enqueuePendingWrite('backend_eval', payload.submissionId, payload as unknown as Record<string, unknown>);
    }
    return { verified: Boolean(data.verified), serverPersisted: false };
  } catch (err) {
    console.warn('Sinkronisasi evaluasi via backend tertunda:', err);
    if (queueOnFailure) {
      enqueuePendingWrite('backend_eval', payload.submissionId, payload as unknown as Record<string, unknown>);
    }
    return { verified: false, serverPersisted: false };
  }
}

function formatNow(): string {
  return new Date().toLocaleString('sv-SE').slice(0, 16).replace('T', ' ');
}

function mergeByKey<T>(localItems: T[], remoteItems: T[], getKey: (item: T) => string): T[] {
  const map = new Map<string, T>();
  localItems.forEach((item) => map.set(getKey(item), item));
  remoteItems.forEach((item) => map.set(getKey(item), item));
  return Array.from(map.values());
}

function mergeStudentsSmart(localItems: StudentItem[], remoteItems: StudentItem[]): StudentItem[] {
  const map = new Map<string, StudentItem>();
  const emailToKey = new Map<string, string>();

  const upsert = (item: StudentItem, isRemote: boolean) => {
    const normEmail = (item.email || '').trim().toLowerCase();
    const matchedKey = normEmail ? emailToKey.get(normEmail) : undefined;
    const key = matchedKey || item.id;
    const existing = map.get(key);

    if (!existing) {
      map.set(key, item);
      if (normEmail) emailToKey.set(normEmail, key);
      return;
    }

    const existingDone = Boolean(existing.identityCompleted);
    const incomingDone = Boolean(item.identityCompleted);
    const useIncomingName =
      incomingDone && !existingDone
        ? true
        : existingDone && !incomingDone
        ? false
        : Boolean(isRemote && item.name);

    const merged: StudentItem = {
      ...existing,
      ...item,
      id: existing.id || item.id,
      name: useIncomingName ? item.name : existing.name || item.name,
      kelas:
        incomingDone && item.kelas
          ? item.kelas
          : existingDone && existing.kelas
          ? existing.kelas
          : item.kelas || existing.kelas || '',
      email: item.email || existing.email || '',
      identityCompleted: Boolean(existingDone || incomingDone),
      nis: existing.nis || item.nis || '',
      nisn: existing.nisn || item.nisn || '',
      createdAt: existing.createdAt || item.createdAt,
    };
    map.set(key, merged);
    if (normEmail) emailToKey.set(normEmail, key);
  };

  localItems.forEach((s) => upsert(s, false));
  remoteItems.forEach((s) => upsert(s, true));
  return Array.from(map.values());
}

function mergeProgressSmart(
  localItems: StudentLearningProgress[],
  remoteItems: StudentLearningProgress[]
): StudentLearningProgress[] {
  const map = new Map<string, StudentLearningProgress>();
  const emailToKey = new Map<string, string>();

  const upsert = (item: StudentLearningProgress) => {
    const normEmail = (item.email || '').trim().toLowerCase();
    const matchedKey = normEmail ? emailToKey.get(normEmail) : undefined;
    const key = matchedKey || item.uid;
    const existing = map.get(key);

    if (!existing) {
      const unlockedChapters = deriveUnlockedChapters(item);
      map.set(key, { ...item, unlockedChapters });
      if (normEmail) emailToKey.set(normEmail, key);
      return;
    }

    const visitedSections = Array.from(
      new Set([...(existing.visitedSections || []), ...(item.visitedSections || [])])
    );
    const completedChapters = Array.from(
      new Set([...(existing.completedChapters || []), ...(item.completedChapters || [])])
    );

    const formativeScores: StudentLearningProgress['formativeScores'] = {
      ...(existing.formativeScores || {}),
    };
    (['bab1', 'bab2', 'bab3', 'bab4'] as const).forEach((ch) => {
      const a = formativeScores[ch];
      const b = item.formativeScores?.[ch];
      if (!a && b) {
        formativeScores[ch] = b;
      } else if (a && b) {
        formativeScores[ch] =
          (b.submittedAt || '').localeCompare(a.submittedAt || '') >= 0 ? b : a;
      }
    });

    const unlockedChapters = deriveUnlockedChapters({
      formativeScores,
      unlockedChapters: [
        ...(existing.unlockedChapters || []),
        ...(item.unlockedChapters || []),
      ],
    });

    const existingTs = existing.updatedAt || '';
    const incomingTs = item.updatedAt || '';
    const incomingIsNewer = incomingTs.localeCompare(existingTs) >= 0;

    const finalEvalScore =
      existing.finalEvalScore && item.finalEvalScore
        ? (item.finalEvalScore.submittedAt || '').localeCompare(
            existing.finalEvalScore.submittedAt || ''
          ) >= 0
          ? item.finalEvalScore
          : existing.finalEvalScore
        : item.finalEvalScore || existing.finalEvalScore;

    const merged: StudentLearningProgress = {
      uid: existing.uid || item.uid,
      studentName: incomingIsNewer
        ? item.studentName || existing.studentName
        : existing.studentName || item.studentName,
      email: item.email || existing.email,
      kelas: incomingIsNewer
        ? item.kelas || existing.kelas
        : existing.kelas || item.kelas,
      visitedSections,
      completedChapters,
      unlockedChapters,
      progressPercent: Math.min(
        100,
        Math.round((visitedSections.length / TOTAL_LEARNING_MILESTONES) * 100)
      ),
      formativeScores,
      finalEvalScore,
      updatedAt: incomingIsNewer ? incomingTs || existingTs : existingTs,
    };

    map.set(key, merged);
    if (normEmail) emailToKey.set(normEmail, key);
  };

  localItems.forEach(upsert);
  remoteItems.forEach(upsert);
  return Array.from(map.values());
}

function mergeGradesSmart(localItems: StudentGrade[], remoteItems: StudentGrade[]): StudentGrade[] {
  const map = new Map<string, StudentGrade>();
  localItems.forEach((g) => map.set(g.studentId, g));
  remoteItems.forEach((g) => {
    const existing = map.get(g.studentId);
    if (!existing) {
      map.set(g.studentId, g);
      return;
    }
    if ((g.updatedAt || '').localeCompare(existing.updatedAt || '') >= 0) {
      map.set(g.studentId, g);
    }
  });
  return Array.from(map.values());
}

export const teacherStorageService = {
  // ================= 1. SISWA (STUDENTS) =================
  getStudents(): StudentItem[] {
    return safeGet<StudentItem[]>(KEYS.STUDENTS, []);
  },

  saveStudent(student: StudentItem): StudentItem[] {
    const students = this.getStudents();
    const existingIndex = students.findIndex((s) => s.id === student.id);
    let updated: StudentItem[];
    if (existingIndex >= 0) {
      updated = [...students];
      updated[existingIndex] = student;
    } else {
      updated = [student, ...students];
    }
    safeSet(KEYS.STUDENTS, updated);
    void firestoreSet('students', student.id, student);
    this.addActivity(
      existingIndex >= 0 ? 'Pembaruan Data Siswa' : 'Penambahan Siswa Baru',
      `${student.name} (${student.kelas}) berhasil disimpan.`,
      'student'
    );
    emitDataUpdated();
    return updated;
  },

  deleteStudent(studentId: string): StudentItem[] {
    const students = this.getStudents();
    const target = students.find((s) => s.id === studentId);
    const updated = students.filter((s) => s.id !== studentId);
    safeSet(KEYS.STUDENTS, updated);
    void firestoreDelete('students', studentId);

    const grades = this.getGrades().filter((g) => g.studentId !== studentId);
    safeSet(KEYS.GRADES, grades);
    void firestoreDelete('grades', studentId);

    const progressList = this.getAllProgress().filter((p) => p.uid !== studentId);
    safeSet(KEYS.PROGRESS, progressList);
    void firestoreDelete('student_progress', studentId);

    if (target) {
      this.addActivity(
        'Penghapusan Siswa',
        `Data peserta didik ${target.name} (${target.kelas}) telah dihapus.`,
        'student'
      );
    }
    emitDataUpdated();
    return updated;
  },

  importStudents(newStudents: StudentItem[]): StudentItem[] {
    const current = this.getStudents();
    const map = new Map<string, StudentItem>();
    current.forEach((s) => map.set(s.id, s));
    newStudents.forEach((s) => {
      const key = s.id || `std-${s.nis || Math.random().toString(36).slice(2, 8)}`;
      const item = { ...s, id: key };
      map.set(key, item);
      void firestoreSet('students', key, item);
    });
    const updated = Array.from(map.values());
    safeSet(KEYS.STUDENTS, updated);
    this.addActivity(
      'Impor Data Siswa',
      `Berhasil mengimpor ${newStudents.length} peserta didik ke dalam sistem.`,
      'student'
    );
    emitDataUpdated();
    return updated;
  },

  /**
   * Mengambil data identitas peserta didik yang tersimpan berdasarkan UID atau email
   */
  getStudentRecordForUser(uid?: string, email?: string): StudentItem | null {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const students = this.getStudents();
    return (
      students.find(
        (s) =>
          (uid && s.id === uid) ||
          (normalizedEmail && s.email && s.email.trim().toLowerCase() === normalizedEmail)
      ) || null
    );
  },

  /**
   * Menyimpan identitas resmi siswa (Nama Lengkap & Kelas) secara permanen ke database tanpa duplikasi
   */
  saveStudentIdentity(user: UserProfile): void {
    if (!user.isLoggedIn) return;
    const uid = user.uid || `usr-${user.email.toLowerCase()}`;
    const cleanName = user.name.trim();
    const cleanClass = (user.kelas || '').trim();
    const normalizedEmail = (user.email || '').trim().toLowerCase();

    const students = this.getStudents();
    const matchingIndices: number[] = [];
    students.forEach((s, i) => {
      if (
        s.id === uid ||
        (normalizedEmail && s.email && s.email.trim().toLowerCase() === normalizedEmail)
      ) {
        matchingIndices.push(i);
      }
    });

    const baseStudent = matchingIndices.length > 0 ? students[matchingIndices[0]] : null;
    const updatedStudent: StudentItem = {
      id: uid,
      nis: baseStudent?.nis || '',
      nisn: baseStudent?.nisn || '',
      gender: baseStudent?.gender,
      phone: baseStudent?.phone,
      name: cleanName || baseStudent?.name || 'Peserta Didik',
      kelas: cleanClass || baseStudent?.kelas || '',
      email: user.email || baseStudent?.email || '',
      identityCompleted: true,
      createdAt: baseStudent?.createdAt || new Date().toISOString(),
    };

    // Hapus duplikat jika ada entri lama berdasar email lalu simpan 1 entri kanonis berdasar UID
    const deduplicatedStudents = students.filter((_, idx) => !matchingIndices.includes(idx));
    const nextStudents = [updatedStudent, ...deduplicatedStudents];
    safeSet(KEYS.STUDENTS, nextStudents);
    void firestoreSet('students', uid, updatedStudent);

    // Sinkronkan juga ke data progres belajar tanpa menghapus riwayat progres & nilai formatif/akhir
    const allProgress = this.getAllProgress();
    const matchingProgIndices: number[] = [];
    allProgress.forEach((p, i) => {
      if (
        p.uid === uid ||
        (normalizedEmail && p.email && p.email.trim().toLowerCase() === normalizedEmail)
      ) {
        matchingProgIndices.push(i);
      }
    });

    const existingProg = matchingProgIndices.length > 0 ? allProgress[matchingProgIndices[0]] : null;
    const updatedProgress: StudentLearningProgress = existingProg
      ? {
          ...existingProg,
          uid,
          studentName: updatedStudent.name,
          email: updatedStudent.email || existingProg.email,
          kelas: updatedStudent.kelas,
          updatedAt: new Date().toISOString(),
        }
      : {
          uid,
          studentName: updatedStudent.name,
          email: updatedStudent.email || '',
          kelas: updatedStudent.kelas,
          visitedSections: [],
          completedChapters: [],
          progressPercent: 0,
          formativeScores: {},
          updatedAt: new Date().toISOString(),
        };

    const deduplicatedProgress = allProgress.filter((_, idx) => !matchingProgIndices.includes(idx));
    safeSet(KEYS.PROGRESS, [updatedProgress, ...deduplicatedProgress]);
    void firestoreSet('student_progress', uid, updatedProgress);

    // Perbarui identitas pada riwayat submisi evaluasi yang terhubung dengan akun ini
    const submissions = this.getSubmissions();
    let submissionsChanged = false;
    const nextSubmissions = submissions.map((sub) => {
      const sameUser =
        sub.studentId === uid ||
        (normalizedEmail && sub.email && sub.email.trim().toLowerCase() === normalizedEmail);
      if (!sameUser) return sub;
      submissionsChanged = true;
      const patched = {
        ...sub,
        studentId: uid,
        studentName: updatedStudent.name,
        email: updatedStudent.email || sub.email,
        kelas: updatedStudent.kelas,
      };
      void firestoreSet('submissions', sub.id, patched);
      return patched;
    });
    if (submissionsChanged) {
      safeSet(KEYS.SUBMISSIONS, nextSubmissions);
    }

    if (!baseStudent?.identityCompleted) {
      this.addActivity(
        'Identitas Siswa Dilengkapi',
        `${updatedStudent.name} (${updatedStudent.kelas}) melengkapi profil dan mulai belajar.`,
        'student'
      );
    }
    emitDataUpdated();
  },

  /**
   * Mendaftarkan/menyinkronkan akun siswa yang login ke daftar peserta didik & progres
   */
  syncLoggedInUser(user: UserProfile): void {
    if (!user.isLoggedIn || user.role !== 'siswa') return;
    const uid = user.uid || `usr-${user.email.toLowerCase()}`;
    const incomingClass = (user.kelas || '').trim();
    const normalizedEmail = (user.email || '').trim().toLowerCase();

    const students = this.getStudents();
    const existingIdx = students.findIndex(
      (s) =>
        s.id === uid ||
        (normalizedEmail && s.email && s.email.trim().toLowerCase() === normalizedEmail)
    );

    const existing = existingIdx >= 0 ? students[existingIdx] : null;
    const resolvedIdentityDone = Boolean(user.identityCompleted || existing?.identityCompleted);
    const resolvedName =
      user.identityCompleted && user.name
        ? user.name
        : existing?.identityCompleted && existing?.name
        ? existing.name
        : user.name || existing?.name || 'Peserta Didik';
    const resolvedKelas = incomingClass || existing?.kelas || '';

    const studentRecord: StudentItem = existing
      ? {
          ...existing,
          id: uid,
          name: resolvedName,
          email: user.email || existing.email,
          kelas: resolvedKelas,
          identityCompleted: resolvedIdentityDone,
        }
      : {
          id: uid,
          nis: '',
          nisn: '',
          name: resolvedName,
          kelas: resolvedKelas,
          identityCompleted: resolvedIdentityDone,
          email: user.email,
          createdAt: new Date().toISOString(),
        };

    let updatedStudents: StudentItem[];
    if (existingIdx >= 0) {
      updatedStudents = [...students];
      updatedStudents[existingIdx] = studentRecord;
    } else {
      updatedStudents = [studentRecord, ...students];
      this.addActivity(
        'Akun Siswa Terdaftar',
        `${studentRecord.name}${studentRecord.kelas ? ` (${studentRecord.kelas})` : ''} masuk dan terhubung ke sistem.`,
        'student'
      );
    }
    safeSet(KEYS.STUDENTS, updatedStudents);
    void firestoreSet('students', studentRecord.id, studentRecord);

    // Pastikan entri progres belajar tersedia untuk akun ini tanpa duplikasi email/UID
    const allProgress = this.getAllProgress();
    const progIdx = allProgress.findIndex(
      (p) =>
        p.uid === uid ||
        (normalizedEmail && p.email && p.email.trim().toLowerCase() === normalizedEmail)
    );
    if (progIdx < 0) {
      const initProgress: StudentLearningProgress = {
        uid,
        studentName: studentRecord.name,
        email: studentRecord.email || user.email,
        kelas: studentRecord.kelas,
        visitedSections: [],
        completedChapters: [],
        unlockedChapters: ['bab1'],
        progressPercent: 0,
        formativeScores: {},
        updatedAt: new Date().toISOString(),
      };
      safeSet(KEYS.PROGRESS, [initProgress, ...allProgress]);
      void firestoreSet('student_progress', uid, initProgress);
    } else {
      const existingProg = allProgress[progIdx];
      const nextUnlocked = deriveUnlockedChapters(existingProg);
      if (
        existingProg.uid !== uid ||
        existingProg.studentName !== studentRecord.name ||
        existingProg.kelas !== studentRecord.kelas ||
        !Array.isArray(existingProg.unlockedChapters)
      ) {
        const mergedProg: StudentLearningProgress = {
          ...existingProg,
          uid,
          studentName: studentRecord.name,
          email: studentRecord.email || existingProg.email,
          kelas: studentRecord.kelas || existingProg.kelas,
          unlockedChapters: nextUnlocked,
          updatedAt: new Date().toISOString(),
        };
        const updatedProgList = allProgress.map((p, i) => (i === progIdx ? mergedProg : p));
        safeSet(KEYS.PROGRESS, updatedProgList);
        // Hanya kirim field non-skor agar sesuai aturan validasi `student_progress`
        void firestoreSet(
          'student_progress',
          uid,
          stripProtectedProgressFields(mergedProg as unknown as Record<string, unknown>)
        );
      }
    }

    emitDataUpdated();
  },

  // ================= 2. PROGRES PEMBELAJARAN & EVALUASI FORMATIF =================
  getAllProgress(): StudentLearningProgress[] {
    return safeGet<StudentLearningProgress[]>(KEYS.PROGRESS, []);
  },

  getStudentProgress(uid?: string, email?: string): StudentLearningProgress | null {
    const normalizedEmail = (email || '').trim().toLowerCase();
    return (
      this.getAllProgress().find(
        (p) =>
          (uid && p.uid === uid) ||
          (normalizedEmail && p.email && p.email.trim().toLowerCase() === normalizedEmail)
      ) || null
    );
  },

  recordSectionVisit(
    user: UserProfile | null | undefined,
    chapterKey: 'bab1' | 'bab2' | 'bab3' | 'bab4' | 'bab5',
    sectionKey: string
  ): void {
    if (!user || !user.isLoggedIn || user.role !== 'siswa') return;
    const uid = user.uid || `usr-${user.email.toLowerCase()}`;
    const normalizedEmail = (user.email || '').trim().toLowerCase();
    const milestone = `${chapterKey}:${sectionKey}`;

    const allProgress = this.getAllProgress();
    const idx = allProgress.findIndex(
      (p) =>
        p.uid === uid ||
        (normalizedEmail && p.email && p.email.trim().toLowerCase() === normalizedEmail)
    );
    const base: StudentLearningProgress =
      idx >= 0
        ? allProgress[idx]
        : {
            uid,
            studentName: user.name,
            email: user.email,
            kelas: user.kelas || '',
            visitedSections: [],
            completedChapters: [],
            unlockedChapters: ['bab1'],
            progressPercent: 0,
            formativeScores: {},
            updatedAt: new Date().toISOString(),
          };

    if (
      base.visitedSections.includes(milestone) &&
      base.studentName === user.name &&
      base.kelas === (user.kelas || base.kelas) &&
      Array.isArray(base.unlockedChapters)
    ) {
      return;
    }

    const visitedSet = new Set([...base.visitedSections, milestone]);
    const visitedSections = Array.from(visitedSet);
    const progressPercent = Math.min(
      100,
      Math.round((visitedSections.length / TOTAL_LEARNING_MILESTONES) * 100)
    );

    const updatedProgress: StudentLearningProgress = {
      ...base,
      uid,
      studentName: user.name,
      email: user.email,
      kelas: user.kelas || base.kelas || '',
      visitedSections,
      unlockedChapters: deriveUnlockedChapters(base),
      progressPercent,
      updatedAt: new Date().toISOString(),
    };

    const nextList =
      idx >= 0
        ? allProgress.map((p, i) => (i === idx ? updatedProgress : p))
        : [updatedProgress, ...allProgress];

    safeSet(KEYS.PROGRESS, nextList);
    const firestoreProgressPayload =
      idx >= 0
        ? stripProtectedProgressFields(updatedProgress as unknown as Record<string, unknown>)
        : updatedProgress;
    void firestoreSet('student_progress', uid, firestoreProgressPayload);
    emitDataUpdated();
  },

  recordFormativeEvaluation(data: {
    user: UserProfile | null | undefined;
    chapter: 'bab1' | 'bab2' | 'bab3' | 'bab4';
    chapterTitle: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
    answers: Record<number, string>;
    canonicalAnswers?: Record<number, string>;
    dichotomyScores: Record<number, number>;
  }): { unlockedChapters: string[] } {
    const {
      user,
      chapter,
      chapterTitle,
      score,
      correctCount,
      totalQuestions,
      answers,
      canonicalAnswers,
      dichotomyScores,
    } = data;
    if (!user || !user.isLoggedIn || user.role !== 'siswa') {
      return { unlockedChapters: ['bab1'] };
    }
    const uid = user.uid || `usr-${user.email.toLowerCase()}`;
    const normalizedEmail = (user.email || '').trim().toLowerCase();
    const kelas = user.kelas || '';
    const submittedAt = formatNow();

    // Pastikan akun terdaftar di daftar siswa
    this.syncLoggedInUser(user);

    // 1. Update progres belajar, nilai formatif, dan status pembukaan bab berurutan
    const allProgress = this.getAllProgress();
    const idx = allProgress.findIndex(
      (p) =>
        p.uid === uid ||
        (normalizedEmail && p.email && p.email.trim().toLowerCase() === normalizedEmail)
    );
    const base: StudentLearningProgress =
      idx >= 0
        ? allProgress[idx]
        : {
            uid,
            studentName: user.name,
            email: user.email,
            kelas,
            visitedSections: [],
            completedChapters: [],
            unlockedChapters: ['bab1'],
            progressPercent: 0,
            formativeScores: {},
            updatedAt: new Date().toISOString(),
          };

    const visitedSections = Array.from(new Set([...base.visitedSections, `${chapter}:sec-eval`]));
    const completedChapters = Array.from(new Set([...base.completedChapters, chapter]));
    const formativeScores = {
      ...base.formativeScores,
      [chapter]: {
        score,
        correctCount,
        totalQuestions,
        submittedAt,
      },
    };
    const unlockedChapters = deriveUnlockedChapters({
      formativeScores,
      unlockedChapters: base.unlockedChapters,
    });
    const progressPercent = Math.min(
      100,
      Math.round((visitedSections.length / TOTAL_LEARNING_MILESTONES) * 100)
    );

    const updatedProgress: StudentLearningProgress = {
      ...base,
      uid,
      studentName: user.name,
      email: user.email,
      kelas: kelas || base.kelas || '',
      visitedSections,
      completedChapters,
      unlockedChapters,
      progressPercent,
      formativeScores,
      updatedAt: new Date().toISOString(),
    };

    const nextProgress =
      idx >= 0
        ? allProgress.map((p, i) => (i === idx ? updatedProgress : p))
        : [updatedProgress, ...allProgress];
    safeSet(KEYS.PROGRESS, nextProgress);

    // 2. Simpan riwayat submisi evaluasi formatif secara lokal & verifikasi lewat backend tepercaya
    const evalTypeMap: Record<'bab1' | 'bab2' | 'bab3' | 'bab4', NonNullable<StudentSubmission['evaluationType']>> = {
      bab1: 'formatif_bab1',
      bab2: 'formatif_bab2',
      bab3: 'formatif_bab3',
      bab4: 'formatif_bab4',
    };

    const submission: StudentSubmission = {
      id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      studentId: uid,
      studentName: user.name,
      email: user.email,
      kelas,
      submittedAt,
      evaluationType: evalTypeMap[chapter],
      evaluationLabel: chapterTitle,
      answers,
      score,
      correctCount,
      incorrectCount: Math.max(0, totalQuestions - correctCount),
      totalQuestions,
      dichotomyScores,
    };
    const submissions = [submission, ...this.getSubmissions()];
    safeSet(KEYS.SUBMISSIONS, submissions);

    void submitEvaluationToBackend({
      submissionId: submission.id,
      studentUid: uid,
      studentName: user.name,
      kelas,
      evaluationType: evalTypeMap[chapter],
      evaluationLabel: chapterTitle,
      answers,
      canonicalAnswers: canonicalAnswers || answers,
    });

    // 3. Sinkronkan rata-rata skor formatif ke komponen `kuis` pada rekap nilai
    const formativeValues = Object.values(formativeScores).map((r) => r.score);
    const avgFormative =
      formativeValues.length > 0
        ? Math.round((formativeValues.reduce((a, b) => a + b, 0) / formativeValues.length) * 10) / 10
        : score;

    const grades = this.getGrades();
    const existingGrade = grades.find((g) => g.studentId === uid) || {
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
    // Proyeksi nilai kuis secara lokal; penulisan ke koleksi Firestore `grades`
    // dilindungi Security Rules khusus Guru dan direkonsiliasi otomatis saat Guru sinkronisasi.
    this.saveGrade(
      {
        ...existingGrade,
        kuis: avgFormative,
        notes: `${chapterTitle}: ${score}/100 (${correctCount}/${totalQuestions} benar)`,
      },
      false
    );

    this.addActivity(
      `${chapterTitle} Dikirimkan`,
      `${user.name} (${kelas}) menyelesaikan ${chapterTitle} dengan skor ${score}/100.`,
      'eval'
    );
    emitDataUpdated();
    return { unlockedChapters };
  },

  // ================= 3. NILAI (GRADES) =================
  getGrades(): StudentGrade[] {
    return safeGet<StudentGrade[]>(KEYS.GRADES, []);
  },

  getGradingConfig(): GradingWeightConfig {
    return safeGet<GradingWeightConfig>(KEYS.CONFIG, DEFAULT_GRADING_CONFIG);
  },

  saveGradingConfig(config: GradingWeightConfig): GradingWeightConfig {
    safeSet(KEYS.CONFIG, config);
    void firestoreSet('grading_config', 'default', config);
    const grades = this.getGrades();
    const recalculated = grades.map((g) => {
      const { finalScore, isPassed } = calculateFinalScore(g, config);
      const updatedGrade = { ...g, finalScore, isPassed };
      void firestoreSet('grades', g.studentId, updatedGrade);
      return updatedGrade;
    });
    safeSet(KEYS.GRADES, recalculated);
    this.addActivity(
      'Pembaruan Bobot & KKM',
      `Bobot nilai dan batas KKM (${config.kkm}) diperbarui. Seluruh nilai akhir dihitung ulang otomatis.`,
      'grade'
    );
    emitDataUpdated();
    return config;
  },

  saveGrade(grade: StudentGrade, syncRemote = true): StudentGrade[] {
    const config = this.getGradingConfig();
    const { finalScore, isPassed } = calculateFinalScore(grade, config);
    const completedGrade: StudentGrade = {
      ...grade,
      finalScore,
      isPassed,
      updatedAt: new Date().toISOString(),
    };

    const grades = this.getGrades();
    const idx = grades.findIndex((g) => g.studentId === grade.studentId);
    let updated: StudentGrade[];
    if (idx >= 0) {
      updated = [...grades];
      updated[idx] = completedGrade;
    } else {
      updated = [...grades, completedGrade];
    }
    safeSet(KEYS.GRADES, updated);
    if (syncRemote) {
      void firestoreSet('grades', completedGrade.studentId, completedGrade);
      const student = this.getStudents().find((s) => s.id === grade.studentId);
      this.addActivity(
        'Penyimpanan Nilai',
        `Nilai untuk ${student?.name || grade.studentId} diperbarui: Nilai Akhir ${finalScore} (${isPassed ? 'TUNTAS' : 'BELUM TUNTAS'}).`,
        'grade'
      );
    }
    emitDataUpdated();
    return updated;
  },

  bulkSaveGrades(newGrades: StudentGrade[]): StudentGrade[] {
    const config = this.getGradingConfig();
    const map = new Map<string, StudentGrade>();
    this.getGrades().forEach((g) => map.set(g.studentId, g));
    newGrades.forEach((g) => {
      const { finalScore, isPassed } = calculateFinalScore(g, config);
      const item = { ...g, finalScore, isPassed, updatedAt: new Date().toISOString() };
      map.set(g.studentId, item);
      void firestoreSet('grades', g.studentId, item);
    });
    const updated = Array.from(map.values());
    safeSet(KEYS.GRADES, updated);
    this.addActivity(
      'Penyimpanan Nilai Massal',
      `Berhasil memperbarui nilai untuk ${newGrades.length} peserta didik.`,
      'grade'
    );
    emitDataUpdated();
    return updated;
  },

  // ================= 4. SOAL EVALUASI (QUESTIONS) =================
  getQuestions(): QuestionItem[] {
    return safeGet<QuestionItem[]>(KEYS.QUESTIONS, []);
  },

  getPublishedQuestions(): QuestionItem[] {
    return this.getQuestions()
      .filter((q) => q.isPublished)
      .sort((a, b) => a.order - b.order);
  },

  saveQuestion(question: QuestionItem): QuestionItem[] {
    const questions = this.getQuestions();
    const existingIndex = questions.findIndex((q) => q.id === question.id);
    let updated: QuestionItem[];
    let savedItem = question;
    if (existingIndex >= 0) {
      updated = [...questions];
      updated[existingIndex] = question;
    } else {
      const maxId = questions.reduce((max, q) => Math.max(max, q.id), 0);
      savedItem = { ...question, id: maxId + 1 };
      updated = [...questions, savedItem];
    }
    updated.sort((a, b) => a.order - b.order);
    safeSet(KEYS.QUESTIONS, updated);
    void firestoreSet('questions', String(savedItem.id), savedItem);
    if (savedItem.isPublished) {
      void firestoreSet('published_questions', String(savedItem.id), sanitizePublishedQuestion(savedItem));
    } else {
      void firestoreDelete('published_questions', String(savedItem.id));
    }
    this.addActivity(
      existingIndex >= 0 ? 'Pembaruan Butir Soal' : 'Penambahan Soal Baru',
      `Soal #${savedItem.id} (${savedItem.topicName}) ${savedItem.isPublished ? 'dipublikasikan' : 'disimpan sebagai draft'}.`,
      'question'
    );
    emitDataUpdated();
    return updated;
  },

  deleteQuestion(questionId: number): QuestionItem[] {
    const questions = this.getQuestions();
    const updated = questions.filter((q) => q.id !== questionId);
    safeSet(KEYS.QUESTIONS, updated);
    void firestoreDelete('questions', String(questionId));
    void firestoreDelete('published_questions', String(questionId));
    this.addActivity('Penghapusan Soal', `Butir soal #${questionId} berhasil dihapus dari bank soal.`, 'question');
    emitDataUpdated();
    return updated;
  },

  togglePublishQuestion(questionId: number): QuestionItem[] {
    const questions = this.getQuestions();
    const updated = questions.map((q) => (q.id === questionId ? { ...q, isPublished: !q.isPublished } : q));
    safeSet(KEYS.QUESTIONS, updated);
    const target = updated.find((q) => q.id === questionId);
    if (target) {
      void firestoreSet('questions', String(target.id), target);
      if (target.isPublished) {
        void firestoreSet('published_questions', String(target.id), sanitizePublishedQuestion(target));
      } else {
        void firestoreDelete('published_questions', String(target.id));
      }
      this.addActivity(
        'Perubahan Status Soal',
        `Soal #${questionId} berstatus: ${target.isPublished ? 'PUBLIK' : 'DRAFT'}.`,
        'question'
      );
    }
    emitDataUpdated();
    return updated;
  },

  // ================= 5. HASIL SUBMISI EVALUASI AKHIR (BAB 5) =================
  getSubmissions(): StudentSubmission[] {
    return safeGet<StudentSubmission[]>(KEYS.SUBMISSIONS, []);
  },

  recordSubmission(data: {
    user?: UserProfile | null;
    studentId?: string;
    studentName: string;
    email?: string;
    kelas: string;
    answers: Record<number, string>;
    publishedQuestions: QuestionItem[];
    timeSpentSeconds?: number;
  }): StudentSubmission {
    if (data.user && data.user.isLoggedIn && data.user.role === 'siswa') {
      this.syncLoggedInUser(data.user);
    }

    let correctCount = 0;
    const dichotomyScores: Record<number, number> = {};

    data.publishedQuestions.forEach((q) => {
      const isCorrect = data.answers[q.id] === q.correctKey;
      if (isCorrect) correctCount++;
      dichotomyScores[q.id] = isCorrect ? 1 : 0;
    });

    const totalQuestions = data.publishedQuestions.length;
    const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const incorrectCount = totalQuestions - correctCount;
    const uid = data.user?.uid || data.studentId || `usr-${(data.email || data.studentName).toLowerCase()}`;
    const submittedAt = formatNow();

    const newSubmission: StudentSubmission = {
      id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      studentId: uid,
      studentName: data.studentName,
      email: data.email || data.user?.email,
      kelas: data.kelas,
      submittedAt,
      evaluationType: 'evaluasi_akhir_bab5',
      evaluationLabel: 'Evaluasi Pembelajaran (Bab 5)',
      answers: data.answers,
      score,
      correctCount,
      incorrectCount,
      totalQuestions,
      dichotomyScores,
      timeSpentSeconds: data.timeSpentSeconds,
    };

    const updated = [newSubmission, ...this.getSubmissions()];
    safeSet(KEYS.SUBMISSIONS, updated);

    // Update progres penyelesaian Bab 5
    const allProgress = this.getAllProgress();
    const normalizedEmail = (data.email || data.user?.email || '').trim().toLowerCase();
    const pIdx = allProgress.findIndex(
      (p) =>
        p.uid === uid ||
        (normalizedEmail && p.email && p.email.trim().toLowerCase() === normalizedEmail)
    );
    const baseProg: StudentLearningProgress =
      pIdx >= 0
        ? allProgress[pIdx]
        : {
            uid,
            studentName: data.studentName,
            email: data.email || data.user?.email || '',
            kelas: data.kelas,
            visitedSections: [],
            completedChapters: [],
            unlockedChapters: ['bab1', 'bab2', 'bab3', 'bab4', 'bab5'],
            progressPercent: 0,
            formativeScores: {},
            updatedAt: new Date().toISOString(),
          };
    const visitedSections = Array.from(new Set([...baseProg.visitedSections, 'bab5:bab5-eval']));
    const completedChapters = Array.from(new Set([...baseProg.completedChapters, 'bab5']));
    const updatedProg: StudentLearningProgress = {
      ...baseProg,
      uid,
      studentName: data.studentName,
      email: data.email || data.user?.email || baseProg.email,
      kelas: data.kelas || baseProg.kelas,
      visitedSections,
      completedChapters,
      unlockedChapters: deriveUnlockedChapters({
        formativeScores: baseProg.formativeScores,
        unlockedChapters: [...(baseProg.unlockedChapters || []), 'bab5'],
      }),
      progressPercent: Math.min(
        100,
        Math.round((visitedSections.length / TOTAL_LEARNING_MILESTONES) * 100)
      ),
      finalEvalScore: {
        score,
        correctCount,
        totalQuestions,
        submittedAt,
      },
      updatedAt: new Date().toISOString(),
    };
    const nextProgress =
      pIdx >= 0
        ? allProgress.map((p, i) => (i === pIdx ? updatedProg : p))
        : [updatedProg, ...allProgress];
    safeSet(KEYS.PROGRESS, nextProgress);

    void submitEvaluationToBackend({
      submissionId: newSubmission.id,
      studentUid: uid,
      studentName: data.studentName,
      kelas: data.kelas,
      evaluationType: 'evaluasi_akhir_bab5',
      evaluationLabel: 'Evaluasi Pembelajaran (Bab 5)',
      answers: data.answers,
      canonicalAnswers: data.answers,
      timeSpentSeconds: data.timeSpentSeconds,
    });

    // Sinkronkan ke rekap nilai (komponen posttest & ujian jika masih 0)
    const grades = this.getGrades();
    const existingGrade = grades.find((g) => g.studentId === uid) || {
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
    this.saveGrade(
      {
        ...existingGrade,
        posttest: score,
        ujian: existingGrade.ujian > 0 ? existingGrade.ujian : score,
        notes: `Evaluasi Bab 5: ${score}/100 (${correctCount}/${totalQuestions} benar)`,
      },
      false
    );

    this.addActivity(
      'Evaluasi Bab 5 Dikirimkan',
      `${data.studentName} (${data.kelas}) mengumpulkan Evaluasi Pembelajaran Bab 5 dengan skor ${score}/100.`,
      'eval'
    );

    emitDataUpdated();
    return newSubmission;
  },

  // ================= 6. AKTIVITAS GURU (TEACHER ACTIVITIES) =================
  getActivities(): TeacherActivity[] {
    return safeGet<TeacherActivity[]>(KEYS.ACTIVITIES, []);
  },

  addActivity(title: string, description: string, type: TeacherActivity['type']): TeacherActivity {
    const actorUid = auth?.currentUser?.uid || undefined;
    const isTeacherActive = Boolean(actorUid && getStoredTeacherSession(actorUid));
    const newAct: TeacherActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: formatNow(),
      title,
      description,
      type,
      ...(actorUid ? { actorUid } : {}),
    };
    const current = this.getActivities();
    const updated = [newAct, ...current.slice(0, 49)];
    safeSet(KEYS.ACTIVITIES, updated);

    // Siswa hanya diizinkan menulis log tipe 'student' atas actorUid miliknya sendiri;
    // log tipe 'eval' ditulis oleh Backend Tepercaya atau Guru.
    if (isTeacherActive || (actorUid && type === 'student')) {
      void firestoreSet('activities', newAct.id, newAct);
    }
    return newAct;
  },

  // ================= 7. SINKRONISASI CLOUD FIRESTORE =================
  getSyncStatus(): FirestoreSyncStatus {
    return {
      ...syncDiagnostics,
      pendingCount: readPendingQueue().length,
    };
  },

  /**
   * Merekonsiliasi komponen nilai `kuis` (rata-rata formatif Bab 1–4) dan `posttest` (evaluasi akhir Bab 5)
   * dari progres siswa ke rekap nilai resmi tanpa menimpa komponen manual Guru (`tugas`, `pretest`, `ujian`).
   */
  reconcileGradesFromProgress(syncRemote: boolean): void {
    const progressList = this.getAllProgress();
    if (progressList.length === 0) return;

    const config = this.getGradingConfig();
    const currentGrades = this.getGrades();
    const gradeMap = new Map<string, StudentGrade>();
    currentGrades.forEach((g) => gradeMap.set(g.studentId, g));

    let changed = false;
    const toSync: StudentGrade[] = [];

    progressList.forEach((prog) => {
      const fVals = Object.values(prog.formativeScores || {}).map((r) => r.score);
      const derivedKuis =
        fVals.length > 0
          ? Math.round((fVals.reduce((a, b) => a + b, 0) / fVals.length) * 10) / 10
          : undefined;
      const derivedPosttest = prog.finalEvalScore?.score;

      if (derivedKuis === undefined && derivedPosttest === undefined) {
        return;
      }

      const existing = gradeMap.get(prog.uid) || {
        studentId: prog.uid,
        tugas: 0,
        kuis: 0,
        pretest: 0,
        posttest: 0,
        ujian: 0,
        finalScore: 0,
        isPassed: false,
        notes: '',
      };

      const nextKuis = derivedKuis !== undefined ? derivedKuis : existing.kuis;
      const nextPosttest = derivedPosttest !== undefined ? derivedPosttest : existing.posttest;
      const nextUjian =
        existing.ujian > 0 ? existing.ujian : derivedPosttest !== undefined ? derivedPosttest : 0;

      const needsUpdate =
        !gradeMap.has(prog.uid) ||
        nextKuis !== existing.kuis ||
        nextPosttest !== existing.posttest ||
        nextUjian !== existing.ujian;

      if (!needsUpdate) return;

      const candidate = {
        ...existing,
        kuis: nextKuis,
        posttest: nextPosttest,
        ujian: nextUjian,
      };
      const { finalScore, isPassed } = calculateFinalScore(candidate, config);
      const updatedGrade: StudentGrade = {
        ...candidate,
        finalScore,
        isPassed,
        updatedAt: new Date().toISOString(),
      };
      gradeMap.set(prog.uid, updatedGrade);
      changed = true;
      if (syncRemote) {
        toSync.push(updatedGrade);
      }
    });

    if (changed) {
      safeSet(KEYS.GRADES, Array.from(gradeMap.values()));
    }
    if (syncRemote && toSync.length > 0) {
      void Promise.all(toSync.map((g) => firestoreSet('grades', g.studentId, g)));
    }
  },

  async flushPendingWrites(user?: UserProfile | null): Promise<void> {
    if (!db) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const queue = readPendingQueue();
    if (queue.length === 0) return;

    await withFirestoreTimeout(waitForFirebaseAuthReady(), 3000, 'Auth ready before flushPendingWrites');

    const activeUid = user?.uid || '';
    const isTeacherScope = Boolean(
      user?.isLoggedIn && user?.role === 'guru' && activeUid && getStoredTeacherSession(activeUid)
    );

    const remaining: PendingWriteEntry[] = [];
    for (const item of queue) {
      if (item.collectionName === 'backend_eval') {
        const evalPayload = item.data as unknown as BackendEvalSubmissionPayload;
        if (activeUid && evalPayload?.studentUid && evalPayload.studentUid !== activeUid && !isTeacherScope) {
          remaining.push(item);
          continue;
        }
        const res = await submitEvaluationToBackend(evalPayload, false);
        if (!res.serverPersisted) {
          remaining.push(item);
        }
        continue;
      }

      if (!isTeacherScope) {
        // Lewati entri `grades` / `submissions` lawas dari klien siswa (tidak diizinkan Rules; nilai diurus backend/guru)
        if (item.collectionName === 'grades' || item.collectionName === 'submissions') {
          if (item.collectionName === 'submissions' && item.data?.studentId === activeUid && item.data?.answers) {
            const evalType = item.data.evaluationType as NonNullable<StudentSubmission['evaluationType']>;
            if (evalType) {
              const res = await submitEvaluationToBackend(
                {
                  submissionId: item.docId,
                  studentUid: activeUid,
                  studentName: String(item.data.studentName || user?.name || ''),
                  kelas: String(item.data.kelas || user?.kelas || ''),
                  evaluationType: evalType,
                  evaluationLabel: String(item.data.evaluationLabel || ''),
                  answers: item.data.answers as Record<number, string>,
                },
                false
              );
              if (!res.serverPersisted) {
                remaining.push(item);
              }
              continue;
            }
          }
          continue;
        }

        // Pastikan siswa hanya mengirim antrean milik UID-nya sendiri; entri akun lain di perangkat bersama tetap dipertahankan
        const belongsToActiveUser =
          Boolean(activeUid) &&
          ((item.collectionName === 'users' && item.docId === activeUid) ||
            (item.collectionName === 'students' && item.docId === activeUid) ||
            (item.collectionName === 'student_progress' && item.docId === activeUid) ||
            (item.collectionName === 'activities' &&
              item.data?.type === 'student' &&
              item.data?.actorUid === activeUid));

        if (!belongsToActiveUser) {
          remaining.push(item);
          continue;
        }

        const safeData =
          item.collectionName === 'student_progress'
            ? stripProtectedProgressFields(item.data)
            : item.data;
        const ok = await firestoreSet(item.collectionName, item.docId, safeData, false);
        if (!ok) {
          remaining.push(item);
        }
        continue;
      }

      const ok = await firestoreSet(item.collectionName, item.docId, item.data, false);
      if (!ok) {
        remaining.push(item);
      }
    }
    writePendingQueue(remaining);
  },

  async flushUserRecordsToFirestore(user: UserProfile | null | undefined): Promise<void> {
    if (!db || !user?.isLoggedIn) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    await withFirestoreTimeout(waitForFirebaseAuthReady(), 3000, 'Auth ready before flushUserRecords');
    const uid = user.uid || `usr-${user.email.toLowerCase()}`;

    // Migrasi aman metadata akun dari cache lokal `reaksilab_user_accounts_v2` ke `users/{uid}`
    const localRegistry = readLocalAccountRegistry();
    const localMeta = localRegistry[uid];
    if (localMeta || user.uid) {
      const userPayload: Record<string, unknown> = {
        uid,
        email: user.email || localMeta?.email || '',
        lastLoginAt: new Date().toISOString(),
      };
      const resolvedName = (user.name || localMeta?.name || '').trim();
      const resolvedKelas = (user.kelas || localMeta?.kelas || '').trim();
      const resolvedDone = Boolean(user.identityCompleted || localMeta?.identityCompleted);
      if (resolvedName) userPayload.name = resolvedName;
      if (resolvedKelas) userPayload.kelas = resolvedKelas;
      if (resolvedDone) userPayload.identityCompleted = true;
      if (user.role === 'siswa') userPayload.lastSessionMode = 'siswa';
      await firestoreSet('users', uid, userPayload);
    }

    if (user.role !== 'siswa') return;

    const student = this.getStudentRecordForUser(uid, user.email);
    if (student) {
      await firestoreSet('students', student.id, student);
    }
    const progress = this.getStudentProgress(uid, user.email);
    if (progress) {
      // Hanya kirim field non-skor untuk mematuhi Security Rules `student_progress`
      await firestoreSet(
        'student_progress',
        progress.uid,
        stripProtectedProgressFields(progress as unknown as Record<string, unknown>)
      );
    }
  },

  async syncAllFromFirestore(user?: UserProfile | null): Promise<FirestoreSyncStatus> {
    if (!db) {
      syncDiagnostics = {
        state: 'error',
        errorCode: 'firestore-not-initialized',
        errorMessage: 'Cloud Firestore belum terinisialisasi.',
        pendingCount: readPendingQueue().length,
      };
      emitSyncStatus();
      return this.getSyncStatus();
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      syncDiagnostics = {
        ...syncDiagnostics,
        state: 'error',
        errorCode: 'unavailable',
        errorMessage: 'Perangkat sedang offline. Data tetap tersimpan aman di cache lokal.',
        pendingCount: readPendingQueue().length,
      };
      emitSyncStatus();
      return this.getSyncStatus();
    }

    syncDiagnostics = {
      ...syncDiagnostics,
      state: 'syncing',
      pendingCount: readPendingQueue().length,
    };
    emitSyncStatus();

    try {
      await withFirestoreTimeout(waitForFirebaseAuthReady(), 3000, 'Auth ready before syncAll');
    } catch {
      // Lanjutkan dengan status auth saat ini bila ready check timeout
    }

    await this.flushPendingWrites(user);

    const activeUid = user?.uid || '';
    const isTeacherScope = Boolean(
      user?.isLoggedIn && user?.role === 'guru' && activeUid && getStoredTeacherSession(activeUid)
    );

    if (!isTeacherScope) {
      if (!activeUid) {
        syncDiagnostics = {
          state: 'idle',
          pendingCount: readPendingQueue().length,
        };
        emitSyncStatus();
        return this.getSyncStatus();
      }

      // ================= SINKRONISASI TERISOLASI KHUSUS AKUN SISWA =================
      const studentResults = await withFirestoreTimeout(
        Promise.allSettled([
          getDoc(doc(db, 'users', activeUid)),
          getDoc(doc(db, 'students', activeUid)),
          getDoc(doc(db, 'student_progress', activeUid)),
          getDoc(doc(db, 'grades', activeUid)),
          getDocs(query(collection(db, 'submissions'), where('studentId', '==', activeUid))),
          getDocs(collection(db, 'published_questions')),
          getDoc(doc(db, 'grading_config', 'default')),
        ]),
        9000,
        'Firestore student sync'
      ).catch((err) => {
        const rej: PromiseRejectedResult = { status: 'rejected', reason: err };
        return [rej, rej, rej, rej, rej, rej, rej] as const;
      });

      const [
        userDocRes,
        studentDocRes,
        progressDocRes,
        gradeDocRes,
        submissionsRes,
        questionsRes,
        configDocRes,
      ] = studentResults;

      const derivedStudents: StudentItem[] = [];
      if (userDocRes.status === 'fulfilled' && userDocRes.value.exists()) {
        const u = userDocRes.value.data() as {
          uid?: string;
          name?: string;
          email?: string;
          kelas?: string;
          identityCompleted?: boolean;
          lastLoginAt?: string;
        };
        if (u.uid || activeUid) {
          derivedStudents.push({
            id: String(u.uid || activeUid),
            nis: '',
            nisn: '',
            name: u.name || user?.name || 'Peserta Didik',
            kelas: u.kelas || '',
            email: u.email || user?.email || '',
            identityCompleted: Boolean(u.identityCompleted),
            createdAt: u.lastLoginAt,
          });
        }
      }

      if (studentDocRes.status === 'fulfilled' && studentDocRes.value.exists()) {
        derivedStudents.push(studentDocRes.value.data() as StudentItem);
      }

      if (derivedStudents.length > 0) {
        safeSet(KEYS.STUDENTS, mergeStudentsSmart(this.getStudents(), derivedStudents));
      }

      if (progressDocRes.status === 'fulfilled' && progressDocRes.value.exists()) {
        const remoteProg = progressDocRes.value.data() as StudentLearningProgress;
        safeSet(KEYS.PROGRESS, mergeProgressSmart(this.getAllProgress(), [remoteProg]));
      }

      if (gradeDocRes.status === 'fulfilled' && gradeDocRes.value.exists()) {
        const remoteGrade = gradeDocRes.value.data() as StudentGrade;
        safeSet(KEYS.GRADES, mergeGradesSmart(this.getGrades(), [remoteGrade]));
      }

      if (submissionsRes.status === 'fulfilled') {
        const remoteSubs = submissionsRes.value.docs.map((d) => d.data() as StudentSubmission);
        if (remoteSubs.length > 0) {
          const mergedSubs = mergeByKey(this.getSubmissions(), remoteSubs, (s) => s.id);
          mergedSubs.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
          safeSet(KEYS.SUBMISSIONS, mergedSubs);
        }
      }

      if (questionsRes.status === 'fulfilled') {
        const remoteQuestions = questionsRes.value.docs.map((d) => d.data() as QuestionItem);
        if (remoteQuestions.length > 0) {
          const mergedQ = mergeByKey(this.getQuestions(), remoteQuestions, (q) => String(q.id));
          mergedQ.sort((a, b) => a.order - b.order);
          safeSet(KEYS.QUESTIONS, mergedQ);
        }
      }

      if (configDocRes.status === 'fulfilled' && configDocRes.value.exists()) {
        safeSet(KEYS.CONFIG, configDocRes.value.data() as GradingWeightConfig);
      }

      const coreStudentRes = [userDocRes, studentDocRes, progressDocRes, submissionsRes];
      const firstRejected = coreStudentRes.find(
        (r): r is PromiseRejectedResult => r.status === 'rejected'
      );
      if (firstRejected) {
        const detail = formatFirestoreErrorDetail(firstRejected.reason);
        console.warn('Sebagian data siswa gagal disinkronkan:', detail.code, firstRejected.reason);
        syncDiagnostics = {
          state: 'error',
          errorCode: detail.code,
          errorMessage: detail.message,
          pendingCount: readPendingQueue().length,
        };
      } else {
        syncDiagnostics = {
          state: 'synced',
          lastSyncedAt: formatNow(),
          pendingCount: readPendingQueue().length,
        };
      }

      emitSyncStatus();
      emitDataUpdated();
      return this.getSyncStatus();
    }

    // ================= SINKRONISASI PENUH PANEL GURU =================
    const results = await withFirestoreTimeout(
      Promise.allSettled([
        getDocs(collection(db, 'students')),
        getDocs(collection(db, 'grades')),
        getDocs(collection(db, 'student_progress')),
        getDocs(collection(db, 'submissions')),
        getDocs(collection(db, 'questions')),
        getDocs(collection(db, 'activities')),
        getDocs(collection(db, 'grading_config')),
        getDocs(collection(db, 'users')),
      ]),
      10000,
      'Firestore full teacher sync'
    ).catch((err) => {
      const rej: PromiseRejectedResult = { status: 'rejected', reason: err };
      return [rej, rej, rej, rej, rej, rej, rej, rej] as const;
    });

    const [
      studentsRes,
      gradesRes,
      progressRes,
      submissionsRes,
      questionsRes,
      activitiesRes,
      configRes,
      usersRes,
    ] = results;

    let remoteStudents: StudentItem[] = [];
    const remoteStudentIds = new Set<string>();
    if (studentsRes.status === 'fulfilled') {
      remoteStudents = studentsRes.value.docs.map((d) => {
        const item = d.data() as StudentItem;
        remoteStudentIds.add(item.id || d.id);
        return item;
      });
    }

    // Backfill data akun dari koleksi `users` jika siswa sudah login dari perangkat lain
    if (usersRes.status === 'fulfilled') {
      const userDocs = usersRes.value.docs.map(
        (d) =>
          d.data() as {
            uid?: string;
            name?: string;
            email?: string;
            kelas?: string;
            identityCompleted?: boolean;
            lastSessionMode?: string;
            lastLoginAt?: string;
          }
      );
      const userDerivedStudents: StudentItem[] = userDocs
        .filter((u) => u.uid && (u.identityCompleted || u.lastSessionMode !== 'guru'))
        .map((u) => ({
          id: String(u.uid),
          nis: '',
          nisn: '',
          name: u.name || u.email?.split('@')[0] || 'Peserta Didik',
          kelas: u.kelas || '',
          email: u.email || '',
          identityCompleted: Boolean(u.identityCompleted),
          createdAt: u.lastLoginAt,
        }));
      remoteStudents = mergeStudentsSmart(userDerivedStudents, remoteStudents);
    }

    const localStudentsBefore = this.getStudents();
    if (remoteStudents.length > 0) {
      safeSet(KEYS.STUDENTS, mergeStudentsSmart(localStudentsBefore, remoteStudents));
    }

    // Migrasi data siswa lokal yang belum ada di koleksi `students` (hanya setelah read sukses)
    if (studentsRes.status === 'fulfilled') {
      const missingRemoteStudents = localStudentsBefore.filter(
        (s) => s.id && !remoteStudentIds.has(s.id)
      );
      if (missingRemoteStudents.length > 0) {
        void Promise.all(
          missingRemoteStudents.map((s) => firestoreSet('students', s.id, s))
        );
      }
    }

    const remoteGradeIds = new Set<string>();
    const localGradesBefore = this.getGrades();
    if (gradesRes.status === 'fulfilled') {
      const remoteGrades = gradesRes.value.docs.map((d) => {
        const g = d.data() as StudentGrade;
        remoteGradeIds.add(g.studentId || d.id);
        return g;
      });
      if (remoteGrades.length > 0) {
        safeSet(KEYS.GRADES, mergeGradesSmart(localGradesBefore, remoteGrades));
      }
      const missingRemoteGrades = localGradesBefore.filter(
        (g) => g.studentId && !remoteGradeIds.has(g.studentId)
      );
      if (missingRemoteGrades.length > 0) {
        void Promise.all(
          missingRemoteGrades.map((g) => firestoreSet('grades', g.studentId, g))
        );
      }
    }

    if (progressRes.status === 'fulfilled') {
      const remoteProgress = progressRes.value.docs.map((d) => d.data() as StudentLearningProgress);
      if (remoteProgress.length > 0) {
        safeSet(KEYS.PROGRESS, mergeProgressSmart(this.getAllProgress(), remoteProgress));
      }
    }

    if (submissionsRes.status === 'fulfilled') {
      const remoteSubmissions = submissionsRes.value.docs.map((d) => d.data() as StudentSubmission);
      if (remoteSubmissions.length > 0) {
        const mergedSubs = mergeByKey(this.getSubmissions(), remoteSubmissions, (s) => s.id);
        mergedSubs.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
        safeSet(KEYS.SUBMISSIONS, mergedSubs);
      }
    }

    if (questionsRes.status === 'fulfilled') {
      const remoteQuestionIds = new Set<string>();
      const localQuestionsBefore = this.getQuestions();
      const remoteQuestions = questionsRes.value.docs.map((d) => {
        const q = d.data() as QuestionItem;
        remoteQuestionIds.add(String(q.id));
        return q;
      });
      if (remoteQuestions.length > 0) {
        const mergedQ = mergeByKey(localQuestionsBefore, remoteQuestions, (q) => String(q.id));
        mergedQ.sort((a, b) => a.order - b.order);
        safeSet(KEYS.QUESTIONS, mergedQ);
      }
      const missingRemoteQuestions = localQuestionsBefore.filter(
        (q) => !remoteQuestionIds.has(String(q.id))
      );
      if (missingRemoteQuestions.length > 0) {
        void Promise.all(
          missingRemoteQuestions.map((q) => firestoreSet('questions', String(q.id), q))
        );
      }
      // Sinkronkan koleksi `published_questions` tanpa kunci jawaban untuk siswa
      const allKnownQuestions = mergeByKey(localQuestionsBefore, remoteQuestions, (q) => String(q.id));
      void Promise.all(
        allKnownQuestions.map((q) =>
          q.isPublished
            ? firestoreSet('published_questions', String(q.id), sanitizePublishedQuestion(q))
            : firestoreDelete('published_questions', String(q.id))
        )
      );
    }

    if (activitiesRes.status === 'fulfilled') {
      const remoteActivities = activitiesRes.value.docs.map((d) => d.data() as TeacherActivity);
      if (remoteActivities.length > 0) {
        const mergedAct = mergeByKey(this.getActivities(), remoteActivities, (a) => a.id);
        mergedAct.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
        safeSet(KEYS.ACTIVITIES, mergedAct.slice(0, 50));
      }
    }

    if (configRes.status === 'fulfilled') {
      const cfgDoc = configRes.value.docs.find((d) => d.id === 'default');
      if (cfgDoc) {
        safeSet(KEYS.CONFIG, cfgDoc.data() as GradingWeightConfig);
      }
    }

    const coreResults = [studentsRes, progressRes, gradesRes, submissionsRes];
    const firstRejected = coreResults.find(
      (r): r is PromiseRejectedResult => r.status === 'rejected'
    );
    if (firstRejected) {
      const detail = formatFirestoreErrorDetail(firstRejected.reason);
      console.warn('Sebagian koleksi Firestore gagal disinkronkan:', detail.code, firstRejected.reason);
      syncDiagnostics = {
        state: 'error',
        errorCode: detail.code,
        errorMessage: detail.message,
        pendingCount: readPendingQueue().length,
      };
    } else {
      // Rekonsiliasi nilai formatif/evaluasi akhir siswa ke koleksi `grades` resmi oleh Guru
      this.reconcileGradesFromProgress(true);
      syncDiagnostics = {
        state: 'synced',
        lastSyncedAt: formatNow(),
        pendingCount: readPendingQueue().length,
      };
    }

    emitSyncStatus();
    emitDataUpdated();
    return this.getSyncStatus();
  },

  subscribeToFirestoreRealtime(onUpdate?: () => void, user?: UserProfile | null): () => void {
    if (!db) return () => {};
    const activeUid = user?.uid || '';
    const isTeacherScope = Boolean(
      user?.isLoggedIn && user?.role === 'guru' && activeUid && getStoredTeacherSession(activeUid)
    );
    if (!isTeacherScope && !activeUid) return () => {};

    const unsubs: Array<() => void> = [];
    const notify = () => {
      syncDiagnostics = {
        ...syncDiagnostics,
        state: 'synced',
        lastSyncedAt: formatNow(),
        pendingCount: readPendingQueue().length,
      };
      emitSyncStatus();
      emitDataUpdated();
      onUpdate?.();
    };
    const handleSnapshotError = (err: unknown) => {
      const detail = formatFirestoreErrorDetail(err);
      syncDiagnostics = {
        ...syncDiagnostics,
        state: 'error',
        errorCode: detail.code,
        errorMessage: detail.message,
        pendingCount: readPendingQueue().length,
      };
      emitSyncStatus();
    };

    try {
      if (!isTeacherScope) {
        // ================= LISTENER REAL-TIME TERISOLASI UNTUK SISWA =================
        unsubs.push(
          onSnapshot(
            doc(db, 'students', activeUid),
            (snap) => {
              if (snap.exists()) {
                safeSet(KEYS.STUDENTS, mergeStudentsSmart(this.getStudents(), [snap.data() as StudentItem]));
                notify();
              }
            },
            handleSnapshotError
          )
        );
        unsubs.push(
          onSnapshot(
            doc(db, 'student_progress', activeUid),
            (snap) => {
              if (snap.exists()) {
                safeSet(
                  KEYS.PROGRESS,
                  mergeProgressSmart(this.getAllProgress(), [snap.data() as StudentLearningProgress])
                );
                notify();
              }
            },
            handleSnapshotError
          )
        );
        unsubs.push(
          onSnapshot(
            doc(db, 'grades', activeUid),
            (snap) => {
              if (snap.exists()) {
                safeSet(KEYS.GRADES, mergeGradesSmart(this.getGrades(), [snap.data() as StudentGrade]));
                notify();
              }
            },
            handleSnapshotError
          )
        );
        unsubs.push(
          onSnapshot(
            query(collection(db, 'submissions'), where('studentId', '==', activeUid)),
            (snap) => {
              const remote = snap.docs.map((d) => d.data() as StudentSubmission);
              if (remote.length > 0) {
                const mergedSubs = mergeByKey(this.getSubmissions(), remote, (s) => s.id);
                mergedSubs.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
                safeSet(KEYS.SUBMISSIONS, mergedSubs);
                notify();
              }
            },
            handleSnapshotError
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, 'published_questions'),
            (snap) => {
              const remote = snap.docs.map((d) => d.data() as QuestionItem);
              if (remote.length > 0) {
                const mergedQ = mergeByKey(this.getQuestions(), remote, (q) => String(q.id));
                mergedQ.sort((a, b) => a.order - b.order);
                safeSet(KEYS.QUESTIONS, mergedQ);
                notify();
              }
            },
            () => {}
          )
        );
      } else {
        // ================= LISTENER REAL-TIME PENUH PANEL GURU =================
        unsubs.push(
          onSnapshot(
            collection(db, 'students'),
            (snap) => {
              const remote = snap.docs.map((d) => d.data() as StudentItem);
              if (remote.length > 0) {
                safeSet(KEYS.STUDENTS, mergeStudentsSmart(this.getStudents(), remote));
                notify();
              }
            },
            handleSnapshotError
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, 'users'),
            (snap) => {
              const userDocs = snap.docs.map(
                (d) =>
                  d.data() as {
                    uid?: string;
                    name?: string;
                    email?: string;
                    kelas?: string;
                    identityCompleted?: boolean;
                    lastSessionMode?: string;
                    lastLoginAt?: string;
                  }
              );
              const derived: StudentItem[] = userDocs
                .filter((u) => u.uid && (u.identityCompleted || u.lastSessionMode !== 'guru'))
                .map((u) => ({
                  id: String(u.uid),
                  nis: '',
                  nisn: '',
                  name: u.name || u.email?.split('@')[0] || 'Peserta Didik',
                  kelas: u.kelas || '',
                  email: u.email || '',
                  identityCompleted: Boolean(u.identityCompleted),
                  createdAt: u.lastLoginAt,
                }));
              if (derived.length > 0) {
                safeSet(KEYS.STUDENTS, mergeStudentsSmart(this.getStudents(), derived));
                notify();
              }
            },
            () => {}
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, 'student_progress'),
            (snap) => {
              const remote = snap.docs.map((d) => d.data() as StudentLearningProgress);
              if (remote.length > 0) {
                safeSet(KEYS.PROGRESS, mergeProgressSmart(this.getAllProgress(), remote));
                this.reconcileGradesFromProgress(true);
                notify();
              }
            },
            handleSnapshotError
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, 'grades'),
            (snap) => {
              const remote = snap.docs.map((d) => d.data() as StudentGrade);
              if (remote.length > 0) {
                safeSet(KEYS.GRADES, mergeGradesSmart(this.getGrades(), remote));
                notify();
              }
            },
            handleSnapshotError
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, 'submissions'),
            (snap) => {
              const remote = snap.docs.map((d) => d.data() as StudentSubmission);
              if (remote.length > 0) {
                const mergedSubs = mergeByKey(this.getSubmissions(), remote, (s) => s.id);
                mergedSubs.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
                safeSet(KEYS.SUBMISSIONS, mergedSubs);
                notify();
              }
            },
            handleSnapshotError
          )
        );
        unsubs.push(
          onSnapshot(
            collection(db, 'questions'),
            (snap) => {
              const remote = snap.docs.map((d) => d.data() as QuestionItem);
              if (remote.length > 0) {
                const mergedQ = mergeByKey(this.getQuestions(), remote, (q) => String(q.id));
                mergedQ.sort((a, b) => a.order - b.order);
                safeSet(KEYS.QUESTIONS, mergedQ);
                notify();
              }
            },
            () => {}
          )
        );
      }
    } catch (err) {
      console.warn('Listener real-time Firestore dilewati:', err);
    }

    return () => {
      unsubs.forEach((unsub) => {
        try {
          unsub();
        } catch {
          // ignore
        }
      });
    };
  },

  // ================= 8. KOSONGKAN SEMUA DATA LOKAL (CLEAR) =================
  clearAllLocalData(): void {
    safeSet(KEYS.STUDENTS, []);
    safeSet(KEYS.GRADES, []);
    safeSet(KEYS.CONFIG, DEFAULT_GRADING_CONFIG);
    safeSet(KEYS.QUESTIONS, []);
    safeSet(KEYS.SUBMISSIONS, []);
    safeSet(KEYS.ACTIVITIES, []);
    safeSet(KEYS.PROGRESS, []);
    emitDataUpdated();
  },
};
