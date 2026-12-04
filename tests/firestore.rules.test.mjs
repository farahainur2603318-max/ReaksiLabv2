/**
 * tests/firestore.rules.test.mjs
 * Pengujian otomatis Firestore Security Rules ReaksiLab XI dengan Firebase Emulator Suite.
 *
 * Prasyarat menjalankan secara lokal:
 *   1. Install Java JDK (17+) dan Firebase CLI (`npm i -D firebase-tools @firebase/rules-unit-testing`)
 *   2. Jalankan: `npx firebase emulators:exec --only firestore "node --test tests/firestore.rules.test.mjs"`
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const PROJECT_ID = 'reaksilab-xi-laju-reaksi';
const UID_SISWA_A = 'siswa-a-uid';
const UID_SISWA_B = 'siswa-b-uid';
const UID_GURU_CLAIM = 'guru-claim-uid';
const UID_GURU_DOC = 'guru-doc-uid';

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'teachers', UID_GURU_DOC), {
      uid: UID_GURU_DOC,
      email: 'guru.doc@reaksilab.id',
      role: 'guru',
    });
    await setDoc(doc(db, 'users', UID_SISWA_B), {
      uid: UID_SISWA_B,
      name: 'Siswa B',
      email: 'siswab@reaksilab.id',
      kelas: 'XI MIPA 2',
      identityCompleted: true,
      lastSessionMode: 'siswa',
    });
    await setDoc(doc(db, 'student_progress', UID_SISWA_B), {
      uid: UID_SISWA_B,
      studentName: 'Siswa B',
      email: 'siswab@reaksilab.id',
      kelas: 'XI MIPA 2',
      visitedSections: ['bab1:sec-1-1'],
      completedChapters: [],
      unlockedChapters: ['bab1'],
      progressPercent: 5,
      formativeScores: {},
      updatedAt: '2026-12-04T00:00:00.000Z',
    });
    await setDoc(doc(db, 'grades', UID_SISWA_B), {
      studentId: UID_SISWA_B,
      tugas: 80,
      kuis: 85,
      pretest: 70,
      posttest: 88,
      ujian: 90,
      finalScore: 84.3,
      isPassed: true,
    });
    await setDoc(doc(db, 'submissions', 'sub-b-1'), {
      id: 'sub-b-1',
      studentId: UID_SISWA_B,
      studentName: 'Siswa B',
      kelas: 'XI MIPA 2',
      score: 85,
    });
    await setDoc(doc(db, 'questions', '1'), {
      id: 1,
      order: 1,
      question: 'Apa definisi laju reaksi?',
      options: [{ key: 'A', text: 'Perubahan konsentrasi per waktu' }],
      correctKey: 'A',
      explanation: 'Laju reaksi diukur dari Δ[Zat]/Δt.',
      isPublished: true,
    });
    await setDoc(doc(db, 'published_questions', '1'), {
      id: 1,
      order: 1,
      question: 'Apa definisi laju reaksi?',
      options: [{ key: 'A', text: 'Perubahan konsentrasi per waktu' }],
      isPublished: true,
    });
  });
});

describe('Firestore Security Rules ReaksiLab XI', () => {
  it('1. Pengguna belum login ditolak pada semua koleksi', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, 'users', UID_SISWA_B)));
    await assertFails(getDoc(doc(anonDb, 'published_questions', '1')));
    await assertFails(getDoc(doc(anonDb, 'questions', '1')));
    await assertFails(setDoc(doc(anonDb, 'users', 'anon'), { uid: 'anon', name: 'Anon' }));
    await assertFails(setDoc(doc(anonDb, 'grades', 'anon'), { studentId: 'anon', finalScore: 100 }));
  });

  it('2. Siswa A hanya boleh akses miliknya, dilarang baca/tulis data Siswa B', async () => {
    const dbA = testEnv.authenticatedContext(UID_SISWA_A).firestore();

    await assertSucceeds(
      setDoc(doc(dbA, 'users', UID_SISWA_A), {
        uid: UID_SISWA_A,
        name: 'Siswa A',
        email: 'siswaa@reaksilab.id',
        kelas: 'XI MIPA 1',
        identityCompleted: true,
        lastSessionMode: 'siswa',
      })
    );
    await assertSucceeds(getDoc(doc(dbA, 'users', UID_SISWA_A)));

    await assertFails(getDoc(doc(dbA, 'users', UID_SISWA_B)));
    await assertFails(getDoc(doc(dbA, 'student_progress', UID_SISWA_B)));
    await assertFails(getDoc(doc(dbA, 'grades', UID_SISWA_B)));
    await assertFails(getDoc(doc(dbA, 'submissions', 'sub-b-1')));
    await assertFails(updateDoc(doc(dbA, 'users', UID_SISWA_B), { name: 'Diretas' }));
  });

  it('3. Siswa A dilarang eskalasi role guru dan memanipulasi skor/submisi/kunci soal', async () => {
    const dbA = testEnv.authenticatedContext(UID_SISWA_A).firestore();

    // Dilarang eskalasi role guru
    await assertFails(
      setDoc(doc(dbA, 'users', UID_SISWA_A), {
        uid: UID_SISWA_A,
        name: 'Siswa A',
        email: 'siswaa@reaksilab.id',
        role: 'guru',
      })
    );
    await assertFails(setDoc(doc(dbA, 'teachers', UID_SISWA_A), { uid: UID_SISWA_A, role: 'guru' }));

    // Boleh buat progres awal valid, tapi dilarang manipulasi skor/unlockedChapters
    await assertSucceeds(
      setDoc(doc(dbA, 'student_progress', UID_SISWA_A), {
        uid: UID_SISWA_A,
        studentName: 'Siswa A',
        email: 'siswaa@reaksilab.id',
        kelas: 'XI MIPA 1',
        visitedSections: ['bab1:sec-1-1'],
        completedChapters: [],
        unlockedChapters: ['bab1'],
        progressPercent: 5,
        formativeScores: {},
        updatedAt: '2026-12-04T00:00:00.000Z',
      })
    );
    await assertFails(
      updateDoc(doc(dbA, 'student_progress', UID_SISWA_A), {
        formativeScores: { bab1: { score: 100 } },
      })
    );
    await assertFails(
      updateDoc(doc(dbA, 'student_progress', UID_SISWA_A), {
        unlockedChapters: ['bab1', 'bab2', 'bab3', 'bab4', 'bab5'],
      })
    );

    // Dilarang tulis grades & submissions langsung
    await assertFails(setDoc(doc(dbA, 'grades', UID_SISWA_A), { studentId: UID_SISWA_A, finalScore: 100 }));
    await assertFails(setDoc(doc(dbA, 'submissions', 'sub-fake'), { id: 'sub-fake', studentId: UID_SISWA_A, score: 100 }));

    // Dilarang baca kunci jawaban di `questions`, tapi boleh baca `published_questions`
    await assertFails(getDoc(doc(dbA, 'questions', '1')));
    const pubSnap = await assertSucceeds(getDoc(doc(dbA, 'published_questions', '1')));
    assert.equal(pubSnap.data()?.correctKey, undefined);

    // Aktivitas hanya boleh bertipe 'student' milik sendiri
    await assertSucceeds(
      setDoc(doc(dbA, 'activities', 'act-a-1'), {
        id: 'act-a-1',
        timestamp: '2026-12-04 10:00',
        title: 'Siswa Masuk',
        description: 'Siswa A masuk',
        type: 'student',
        actorUid: UID_SISWA_A,
      })
    );
    await assertFails(
      setDoc(doc(dbA, 'activities', 'act-fake-eval'), {
        id: 'act-fake-eval',
        timestamp: '2026-12-04 10:00',
        title: 'Fake Eval',
        description: 'Siswa B 100',
        type: 'eval',
        actorUid: UID_SISWA_B,
      })
    );
  });

  it('4. Guru terverifikasi (via Custom Claim & via teachers/{uid}) boleh kelola data siswa & nilai', async () => {
    const dbGuruClaim = testEnv.authenticatedContext(UID_GURU_CLAIM, { role: 'guru' }).firestore();
    const dbGuruDoc = testEnv.authenticatedContext(UID_GURU_DOC).firestore();

    for (const dbGuru of [dbGuruClaim, dbGuruDoc]) {
      await assertSucceeds(getDoc(doc(dbGuru, 'users', UID_SISWA_B)));
      await assertSucceeds(getDoc(doc(dbGuru, 'student_progress', UID_SISWA_B)));
      await assertSucceeds(getDoc(doc(dbGuru, 'questions', '1')));
      await assertSucceeds(
        setDoc(doc(dbGuru, 'grades', UID_SISWA_B), {
          studentId: UID_SISWA_B,
          tugas: 92,
          kuis: 85,
          pretest: 75,
          posttest: 88,
          ujian: 90,
          finalScore: 87.5,
          isPassed: true,
        })
      );
      await assertFails(
        setDoc(doc(dbGuru, 'published_questions', '2'), {
          id: 2,
          question: 'Soal bocor?',
          correctKey: 'A',
        })
      );
      await assertFails(deleteDoc(doc(dbGuru, 'teachers', UID_GURU_DOC)));
    }
  });
});
