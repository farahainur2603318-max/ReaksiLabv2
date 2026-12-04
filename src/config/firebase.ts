/**
 * config/firebase.ts
 * Inisialisasi dan Layanan Firebase (Auth + Cloud Firestore) untuk ReaksiLab XI.
 */
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  browserSessionPersistence,
  setPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  onAuthStateChanged as fbOnAuthStateChanged,
  type User,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import type { UserProfile } from '../types';
import {
  verifyTeacherPasswordWithBackend,
  clearTeacherSession,
  getStoredTeacherSession,
} from '../services/teacherAuthService';

const cleanEnv = (val?: string): string => {
  if (!val) return '';
  return val.replace(/^["']|["']$/g, '').trim();
};

export const firebaseConfig = {
  apiKey: cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY) || 'AIzaSyBVBDxu7pNV9xCL3iW9CPDyjiUhQO3BeLE',
  authDomain: cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) || 'reaksilab-xi-laju-reaksi.firebaseapp.com',
  projectId: cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID) || 'reaksilab-xi-laju-reaksi',
  storageBucket: cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) || 'reaksilab-xi-laju-reaksi.firebasestorage.app',
  messagingSenderId: cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID) || '806016842549',
  appId: cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID) || '1:806016842549:web:2053b74b83739b7af16a7c',
  measurementId: cleanEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) || 'G-GCZYY4LYJD',
};

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let isInitialized = false;
let persistencePromise: Promise<void> | null = null;

export const ensureSessionPersistence = async (): Promise<void> => {
  if (!authInstance || !isInitialized) return;
  if (!persistencePromise) {
    persistencePromise = setPersistence(authInstance, browserSessionPersistence).catch((err) => {
      console.warn('Session persistence fallback:', err);
    });
  }
  await persistencePromise;
};

export const waitForFirebaseAuthReady = async (): Promise<User | null> => {
  if (!authInstance || !isInitialized) return null;
  try {
    if (typeof authInstance.authStateReady === 'function') {
      await authInstance.authStateReady();
    }
    return authInstance.currentUser;
  } catch {
    return authInstance.currentUser;
  }
};

try {
  if (firebaseConfig.apiKey && firebaseConfig.apiKey.length > 10) {
    appInstance = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    authInstance = getAuth(appInstance);
    try {
      dbInstance = initializeFirestore(appInstance, {
        experimentalAutoDetectLongPolling: true,
      });
    } catch {
      dbInstance = getFirestore(appInstance);
    }
    isInitialized = true;
    void ensureSessionPersistence();
  } else {
    console.warn('Firebase API Key belum terkonfigurasi. Mode fallback lokal aktif.');
  }
} catch (err) {
  console.warn('Peringatan inisialisasi Firebase (Safe Mode aktif):', err);
}

export const app = appInstance as FirebaseApp;
export const auth = authInstance as Auth;
export const db = dbInstance as Firestore | null;
export const isFirebaseConfigured = isInitialized;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

const USER_ACCOUNTS_CACHE_KEY = 'reaksilab_user_accounts_v2';
const FIRESTORE_META_TIMEOUT_MS = 1500;
const FIRESTORE_BACKOFF_MS = 60_000;

let firestoreUnavailableUntil = 0;

interface StoredAccountMeta {
  role?: 'siswa' | 'guru';
  kelas?: string;
  name?: string;
  email?: string;
  identityCompleted?: boolean;
}

const pendingAccountMetaByEmail = new Map<string, StoredAccountMeta>();
let pendingTeacherAuthCount = 0;

export const isTeacherAuthVerificationPending = (): boolean => pendingTeacherAuthCount > 0;

export const setPendingRegistrationMeta = (email: string, meta: StoredAccountMeta): void => {
  const key = email.trim().toLowerCase();
  if (key) {
    pendingAccountMetaByEmail.set(key, meta);
  }
};

export const getPendingRegistrationMeta = (email?: string | null): StoredAccountMeta | null => {
  if (!email) return null;
  return pendingAccountMetaByEmail.get(email.trim().toLowerCase()) || null;
};

export const clearPendingRegistrationMeta = (email?: string | null): void => {
  if (!email) return;
  pendingAccountMetaByEmail.delete(email.trim().toLowerCase());
};

export const hasLocalRegisteredEmail = (email: string): boolean => {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const registry = readLocalAccountRegistry();
  return Object.values(registry).some(
    (entry) => entry.email && entry.email.trim().toLowerCase() === normalized
  );
};

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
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

export function readLocalAccountRegistry(): Record<string, StoredAccountMeta> {
  try {
    const raw = localStorage.getItem(USER_ACCOUNTS_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalAccountRegistry(uid: string, data: StoredAccountMeta) {
  try {
    const map = readLocalAccountRegistry();
    map[uid] = data;
    localStorage.setItem(USER_ACCOUNTS_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export const formatFirebaseUser = (
  user: User,
  role: 'siswa' | 'guru' = 'siswa',
  method: 'google' | 'email' = 'email',
  kelas = '',
  identityCompleted = false
): UserProfile => {
  const isGoogle = method === 'google' || user.providerData.some((p) => p.providerId === 'google.com');
  return {
    uid: user.uid,
    name: user.displayName || user.email?.split('@')[0] || 'Pengguna ReaksiLab',
    email: user.email || '',
    role,
    kelas,
    identityCompleted,
    avatar: isGoogle ? '🧪' : role === 'guru' ? '👨‍🏫' : '🧑‍🔬',
    photoURL: user.photoURL || undefined,
    isLoggedIn: true,
    loginMethod: isGoogle ? 'google' : 'email',
  };
};

/**
 * Mengambil metadata identitas & kelas akun dari cache lokal atau Firestore (dengan timeout singkat agar login tidak macet).
 */
export const fetchStoredAccountMeta = async (
  uid: string
): Promise<StoredAccountMeta | null> => {
  const localMap = readLocalAccountRegistry();
  const localMeta = localMap[uid] || null;

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (!dbInstance || isOffline || Date.now() < firestoreUnavailableUntil) {
    return localMeta;
  }

  try {
    const snap = await withTimeout(
      getDoc(doc(dbInstance, 'users', uid)),
      FIRESTORE_META_TIMEOUT_MS,
      'Firestore read user meta'
    );
    if (snap.exists()) {
      const data = snap.data() as {
        kelas?: string;
        name?: string;
        email?: string;
        identityCompleted?: boolean;
      };
      const meta: StoredAccountMeta = {
        kelas: data.kelas || localMeta?.kelas || '',
        name: data.name || localMeta?.name,
        email: data.email || localMeta?.email,
        identityCompleted: Boolean(data.identityCompleted || localMeta?.identityCompleted),
      };
      writeLocalAccountRegistry(uid, meta);
      return meta;
    }
  } catch (err) {
    firestoreUnavailableUntil = Date.now() + FIRESTORE_BACKOFF_MS;
    console.warn('Firestore read user meta fallback ke lokal:', err);
  }

  return localMeta;
};

/**
 * Menyimpan identitas akun terdaftar secara sinkron ke cache lokal dan sinkronisasi latar belakang ke Firestore.
 * Tidak menyimpan hak akses guru permanen agar sesi guru selalu melalui verifikasi backend.
 */
export const persistUserAccountMeta = async (profile: UserProfile): Promise<void> => {
  if (!profile.uid) return;
  const existing = readLocalAccountRegistry()[profile.uid];
  const preservedIdentityCompleted = Boolean(profile.identityCompleted || existing?.identityCompleted);
  const preservedKelas = (profile.kelas || existing?.kelas || '').trim();
  const preservedName =
    profile.identityCompleted && profile.name
      ? profile.name.trim()
      : existing?.identityCompleted && existing?.name
      ? existing.name.trim()
      : (profile.name || existing?.name || 'Pengguna ReaksiLab').trim();

  writeLocalAccountRegistry(profile.uid, {
    kelas: preservedKelas,
    name: preservedName,
    email: profile.email || existing?.email,
    identityCompleted: preservedIdentityCompleted,
  });

  if (!dbInstance || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return;
  }

  // Jangan pernah menimpa `kelas` / `identityCompleted` di Firestore dengan nilai kosong/false
  // jika user login dari perangkat baru atau saat pembacaan awal sempat timeout.
  const payload: Record<string, unknown> = {
    uid: profile.uid,
    email: profile.email || existing?.email || '',
    loginMethod: profile.loginMethod || 'email',
    lastLoginAt: new Date().toISOString(),
  };

  if (preservedName) {
    payload.name = preservedName;
  }
  if (preservedKelas) {
    payload.kelas = preservedKelas;
  }
  if (preservedIdentityCompleted) {
    payload.identityCompleted = true;
  }
  if (profile.role === 'siswa') {
    payload.lastSessionMode = 'siswa';
  }

  void withTimeout(
    setDoc(doc(dbInstance, 'users', profile.uid), payload, { merge: true }),
    4000,
    'Firestore write user meta'
  ).catch((err) => {
    firestoreUnavailableUntil = Date.now() + FIRESTORE_BACKOFF_MS;
    console.warn('Firestore write user meta ditunda/gagal:', err);
  });
};

/**
 * Menyimpan pembaruan identitas resmi siswa (Nama Lengkap & Kelas) secara permanen ke akun & Firestore.
 */
export const saveStudentIdentityProfile = async (profile: UserProfile): Promise<UserProfile> => {
  const finalized: UserProfile = {
    ...profile,
    name: profile.name.trim(),
    kelas: (profile.kelas || '').trim(),
    identityCompleted: true,
  };

  if (finalized.uid) {
    writeLocalAccountRegistry(finalized.uid, {
      kelas: finalized.kelas,
      name: finalized.name,
      email: finalized.email,
      identityCompleted: true,
    });
  }

  if (authInstance?.currentUser && finalized.name) {
    void updateProfile(authInstance.currentUser, { displayName: finalized.name }).catch(() => {
      // ignore non-critical display name sync error
    });
  }

  if (finalized.uid && dbInstance && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
    try {
      firestoreUnavailableUntil = 0;
      await withTimeout(waitForFirebaseAuthReady(), 2500, 'Firebase Auth ready');
      await withTimeout(
        setDoc(
          doc(dbInstance, 'users', finalized.uid),
          {
            uid: finalized.uid,
            name: finalized.name,
            email: finalized.email,
            kelas: finalized.kelas,
            identityCompleted: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        ),
        3500,
        'Firestore save student identity'
      );
    } catch (err) {
      console.warn('Firestore save identity fallback lokal:', err);
    }
  }

  return finalized;
};

export const getFirebaseAuthErrorMessage = (errorCode: string, fallbackMessage?: string): string => {
  switch (errorCode) {
    case 'auth/invalid-api-key':
      return 'Kunci API Firebase tidak valid atau belum diatur.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/invalid-login-credentials':
      return 'Email atau kata sandi yang Anda masukkan salah. Silakan periksa kembali.';
    case 'auth/user-not-found':
      return 'Akun dengan email ini belum terdaftar. Silakan daftar terlebih dahulu.';
    case 'auth/email-already-in-use':
      return 'Alamat email ini sudah terdaftar. Silakan masuk atau gunakan email lain.';
    case 'auth/weak-password':
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter kombinasi huruf dan angka.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum proses selesai. Silakan coba lagi.';
    case 'auth/cancelled-popup-request':
      return 'Permintaan pop-up Google dibatalkan karena ada jendela masuk lain yang aktif. Silakan klik tombol masuk satu kali lagi.';
    case 'auth/popup-blocked':
      return 'Jendela pop-up login Google diblokir oleh peramban (browser). Harap izinkan pop-up untuk situs ini.';
    case 'auth/unauthorized-domain':
      return 'Domain website ini belum diizinkan di Firebase Console (Authentication -> Settings -> Authorized domains).';
    case 'auth/operation-not-allowed':
      return 'Metode login ini belum diaktifkan di Firebase Console.';
    case 'auth/account-exists-with-different-credential':
      return 'Email akun Google ini sudah terdaftar menggunakan metode masuk lain (misalnya email & kata sandi). Silakan masuk dengan metode sebelumnya.';
    case 'auth/user-disabled':
      return 'Akun ini sedang dinonaktifkan. Silakan hubungi pengelola atau guru.';
    case 'auth/network-request-failed':
      return 'Gagal terhubung ke server Firebase. Periksa koneksi internet Anda.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat sebelum mencoba kembali.';
    case 'auth/web-storage-unsupported':
      return 'Penyimpanan browser diblokir sehingga sesi login tidak dapat disimpan. Aktifkan cookies/storage browser Anda.';
    case 'auth/internal-error':
      return 'Terjadi kesalahan internal saat autentikasi. Periksa koneksi internet, izin pop-up browser, atau coba muat ulang halaman.';
    case 'auth/teacher-password-required':
    case 'auth/teacher-access-denied':
    case 'auth/teacher-access-locked':
      return fallbackMessage || 'Verifikasi sandi khusus Panel Guru gagal.';
    default: {
      const codeHint = errorCode ? ` (${errorCode})` : '';
      if (fallbackMessage && !fallbackMessage.includes('Firebase:')) {
        return `Gagal melakukan autentikasi${codeHint}: ${fallbackMessage}`;
      }
      return `Terjadi kendala saat autentikasi${codeHint}. Silakan periksa koneksi internet Anda atau coba lagi.`;
    }
  }
};

export const resolveActiveSessionRole = (uid: string): 'siswa' | 'guru' => {
  return getStoredTeacherSession(uid) ? 'guru' : 'siswa';
};

async function verifyGuruAccessForUser(user: User, teacherPassword: string): Promise<void> {
  const trimmedCode = teacherPassword.trim();
  if (!trimmedCode) {
    try {
      if (authInstance) await signOut(authInstance);
    } catch {
      // ignore
    }
    throw {
      code: 'auth/teacher-password-required',
      message: 'Sandi khusus Panel Guru wajib diisi untuk memulai sesi sebagai Guru.',
    };
  }

  const idToken = await user.getIdToken();
  const verification = await verifyTeacherPasswordWithBackend(idToken, teacherPassword);
  if (!verification.verified) {
    clearTeacherSession();
    try {
      if (authInstance) await signOut(authInstance);
    } catch {
      // ignore
    }
    throw {
      code: verification.locked ? 'auth/teacher-access-locked' : 'auth/teacher-access-denied',
      message: verification.message,
      locked: verification.locked,
      remainingAttempts: verification.remainingAttempts,
      retryAfterSeconds: verification.retryAfterSeconds,
    };
  }

  // Segarkan Firebase ID Token jika backend baru saja menetapkan Custom Claim role: 'guru'
  if (verification.teacherClaimGranted) {
    try {
      await withTimeout(user.getIdToken(true), 3500, 'Refresh Firebase ID Token guru');
    } catch {
      // Tetap lanjut; sesi backend & teachers/{uid} tetap dapat digunakan
    }
  }
}

/**
 * 1. Masuk dengan Akun Google (mendukung peran Siswa atau Guru dengan verifikasi sandi backend)
 */
export const signInWithGoogle = async (
  requestedRole: 'siswa' | 'guru' = 'siswa',
  teacherPassword = ''
): Promise<UserProfile> => {
  if (!authInstance || !isInitialized) {
    throw { code: 'auth/invalid-api-key', message: 'Layanan Firebase belum siap.' };
  }
  if (requestedRole === 'guru' && !teacherPassword.trim()) {
    throw {
      code: 'auth/teacher-password-required',
      message: 'Silakan masukkan sandi khusus Panel Guru terlebih dahulu sebelum masuk sebagai Guru.',
    };
  }

  if (requestedRole === 'guru') {
    pendingTeacherAuthCount += 1;
  }

  try {
    await ensureSessionPersistence();
    const result = await signInWithPopup(authInstance, googleProvider);
    if (requestedRole === 'guru') {
      await verifyGuruAccessForUser(result.user, teacherPassword);
    } else {
      clearTeacherSession();
    }

    const stored = await fetchStoredAccountMeta(result.user.uid);
    const kelas = stored?.kelas || '';
    const identityCompleted = Boolean(stored?.identityCompleted);
    const baseProfile = formatFirebaseUser(
      result.user,
      requestedRole,
      'google',
      kelas,
      identityCompleted
    );
    const profile: UserProfile = {
      ...baseProfile,
      name:
        identityCompleted && stored?.name
          ? stored.name
          : result.user.displayName || stored?.name || baseProfile.name,
    };
    void persistUserAccountMeta(profile);
    return profile;
  } finally {
    if (requestedRole === 'guru') {
      pendingTeacherAuthCount = Math.max(0, pendingTeacherAuthCount - 1);
    }
  }
};

/**
 * 2. Masuk dengan Email & Kata Sandi (mendukung peran Siswa atau Guru dengan verifikasi sandi backend)
 */
export const signInWithEmail = async (
  email: string,
  pass: string,
  requestedRole: 'siswa' | 'guru' = 'siswa',
  teacherPassword = ''
): Promise<UserProfile> => {
  if (!authInstance || !isInitialized) {
    throw { code: 'auth/invalid-api-key', message: 'Layanan Firebase belum siap.' };
  }
  if (requestedRole === 'guru' && !teacherPassword.trim()) {
    throw {
      code: 'auth/teacher-password-required',
      message: 'Silakan masukkan sandi khusus Panel Guru terlebih dahulu sebelum masuk sebagai Guru.',
    };
  }

  if (requestedRole === 'guru') {
    pendingTeacherAuthCount += 1;
  }

  try {
    await ensureSessionPersistence();
    const result = await signInWithEmailAndPassword(authInstance, email, pass);
    if (requestedRole === 'guru') {
      await verifyGuruAccessForUser(result.user, teacherPassword);
    } else {
      clearTeacherSession();
    }

    const stored = await fetchStoredAccountMeta(result.user.uid);
    const kelas = stored?.kelas || '';
    const identityCompleted = Boolean(stored?.identityCompleted);
    const baseProfile = formatFirebaseUser(
      result.user,
      requestedRole,
      'email',
      kelas,
      identityCompleted
    );
    const profile: UserProfile = {
      ...baseProfile,
      name:
        identityCompleted && stored?.name
          ? stored.name
          : result.user.displayName || stored?.name || baseProfile.name,
    };
    void persistUserAccountMeta(profile);
    return profile;
  } finally {
    if (requestedRole === 'guru') {
      pendingTeacherAuthCount = Math.max(0, pendingTeacherAuthCount - 1);
    }
  }
};

/**
 * 3. Daftar Akun Baru dengan Email & Kata Sandi (akun tunggal, mencegah duplikasi)
 */
export const registerWithEmail = async (
  email: string,
  pass: string,
  fullName: string,
  kelas = ''
): Promise<UserProfile> => {
  if (!authInstance || !isInitialized) {
    throw { code: 'auth/invalid-api-key', message: 'Layanan Firebase belum siap.' };
  }
  const cleanName = fullName.trim();
  const normalizedEmail = email.trim().toLowerCase();
  clearTeacherSession();
  setPendingRegistrationMeta(normalizedEmail, {
    role: 'siswa',
    kelas,
    name: cleanName,
    email: normalizedEmail,
    identityCompleted: false,
  });
  try {
    await ensureSessionPersistence();
    const result = await createUserWithEmailAndPassword(authInstance, normalizedEmail, pass);
    writeLocalAccountRegistry(result.user.uid, {
      kelas,
      name: cleanName || result.user.email?.split('@')[0],
      email: normalizedEmail,
      identityCompleted: false,
    });
    if (cleanName) {
      void updateProfile(result.user, { displayName: cleanName }).catch(() => {
        // ignore non-critical profile update error
      });
    }
    const profile = formatFirebaseUser(
      { ...result.user, displayName: cleanName || result.user.displayName } as User,
      'siswa',
      'email',
      kelas,
      false
    );
    void persistUserAccountMeta(profile);
    return profile;
  } finally {
    clearPendingRegistrationMeta(normalizedEmail);
  }
};

/**
 * 4. Kirim Tautan Reset Kata Sandi
 */
export const resetUserPassword = async (email: string): Promise<void> => {
  if (!authInstance || !isInitialized) {
    throw { code: 'auth/invalid-api-key', message: 'Layanan Firebase belum siap.' };
  }
  await sendPasswordResetEmail(authInstance, email);
};

/**
 * 5. Keluar dari Akun
 */
export const logoutFromFirebase = async (): Promise<void> => {
  clearTeacherSession();
  if (authInstance && isInitialized) {
    await signOut(authInstance);
  }
};

/**
 * Wrapper Aman untuk onAuthStateChanged
 */
export const onAuthStateChanged = (
  authObj: Auth,
  callback: (user: User | null) => void
): (() => void) => {
  if (!authObj || !isInitialized) {
    return () => {};
  }
  try {
    return fbOnAuthStateChanged(authObj, callback);
  } catch (err) {
    console.warn('onAuthStateChanged safe error catch:', err);
    return () => {};
  }
};
