/**
 * config/firebase.ts
 * Inisialisasi dan Layanan Firebase (Auth + Cloud Firestore) untuk ReaksiLab XI.
 */
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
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
  doc,
  getDoc,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import type { UserProfile } from '../types';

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

try {
  if (firebaseConfig.apiKey && firebaseConfig.apiKey.length > 10) {
    appInstance = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    authInstance = getAuth(appInstance);
    dbInstance = getFirestore(appInstance);
    isInitialized = true;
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

function readLocalAccountRegistry(): Record<string, { role: 'siswa' | 'guru'; kelas?: string; name?: string }> {
  try {
    const raw = localStorage.getItem(USER_ACCOUNTS_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalAccountRegistry(uid: string, data: { role: 'siswa' | 'guru'; kelas?: string; name?: string }) {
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
  kelas = 'XI MIPA 1'
): UserProfile => {
  const isGoogle = method === 'google' || user.providerData.some((p) => p.providerId === 'google.com');
  return {
    uid: user.uid,
    name: user.displayName || user.email?.split('@')[0] || 'Pengguna ReaksiLab',
    email: user.email || '',
    role,
    kelas: role === 'siswa' ? kelas : undefined,
    avatar: isGoogle ? '🧪' : role === 'guru' ? '👨‍🏫' : '🧑‍🔬',
    photoURL: user.photoURL || undefined,
    isLoggedIn: true,
    loginMethod: isGoogle ? 'google' : 'email',
  };
};

/**
 * Mengambil role & kelas akun dari Firestore (fallback cache lokal jika offline)
 */
export const fetchStoredAccountMeta = async (
  uid: string
): Promise<{ role: 'siswa' | 'guru'; kelas?: string; name?: string } | null> => {
  const localMap = readLocalAccountRegistry();
  if (dbInstance) {
    try {
      const snap = await getDoc(doc(dbInstance, 'users', uid));
      if (snap.exists()) {
        const data = snap.data() as { role?: string; kelas?: string; name?: string };
        const resolvedRole: 'siswa' | 'guru' = data.role === 'guru' ? 'guru' : 'siswa';
        const meta = { role: resolvedRole, kelas: data.kelas || 'XI MIPA 1', name: data.name };
        writeLocalAccountRegistry(uid, meta);
        return meta;
      }
    } catch (err) {
      console.warn('Firestore read user meta fallback ke lokal:', err);
    }
  }
  return localMap[uid] || null;
};

/**
 * Menyimpan profil akun terdaftar ke Firestore & cache lokal
 */
export const persistUserAccountMeta = async (profile: UserProfile): Promise<void> => {
  if (!profile.uid) return;
  writeLocalAccountRegistry(profile.uid, {
    role: profile.role,
    kelas: profile.kelas,
    name: profile.name,
  });
  if (dbInstance) {
    try {
      await setDoc(
        doc(dbInstance, 'users', profile.uid),
        {
          uid: profile.uid,
          name: profile.name,
          email: profile.email,
          role: profile.role,
          kelas: profile.kelas || null,
          loginMethod: profile.loginMethod || 'email',
          lastLoginAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firestore write user meta ditunda/gagal:', err);
    }
  }
};

export const getFirebaseAuthErrorMessage = (errorCode: string): string => {
  switch (errorCode) {
    case 'auth/invalid-api-key':
      return 'Kunci API Firebase tidak valid atau belum diatur.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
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
    case 'auth/popup-blocked':
      return 'Jendela pop-up login Google diblokir oleh peramban (browser). Harap izinkan pop-up untuk situs ini.';
    case 'auth/unauthorized-domain':
      return 'Domain ini belum diizinkan di Firebase Console (Authentication -> Settings -> Authorized domains).';
    case 'auth/operation-not-allowed':
      return 'Metode login ini belum diaktifkan di Firebase Console.';
    case 'auth/network-request-failed':
      return 'Gagal terhubung ke server Firebase. Periksa koneksi internet Anda.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat sebelum mencoba kembali.';
    default:
      return 'Terjadi kendala saat autentikasi. Silakan periksa koneksi atau coba lagi.';
  }
};

/**
 * 1. Masuk dengan Akun Google
 */
export const signInWithGoogle = async (): Promise<UserProfile> => {
  if (!authInstance || !isInitialized) {
    throw { code: 'auth/invalid-api-key', message: 'Layanan Firebase belum siap.' };
  }
  const result = await signInWithPopup(authInstance, googleProvider);
  const stored = await fetchStoredAccountMeta(result.user.uid);
  const role: 'siswa' | 'guru' = stored?.role || 'siswa';
  const kelas = stored?.kelas || 'XI MIPA 1';
  const profile = formatFirebaseUser(result.user, role, 'google', kelas);
  await persistUserAccountMeta(profile);
  return profile;
};

/**
 * 2. Masuk dengan Email & Kata Sandi
 */
export const signInWithEmail = async (email: string, pass: string): Promise<UserProfile> => {
  if (!authInstance || !isInitialized) {
    throw { code: 'auth/invalid-api-key', message: 'Layanan Firebase belum siap.' };
  }
  const result = await signInWithEmailAndPassword(authInstance, email, pass);
  const stored = await fetchStoredAccountMeta(result.user.uid);
  const role: 'siswa' | 'guru' = stored?.role || 'siswa';
  const kelas = stored?.kelas || 'XI MIPA 1';
  const profile = formatFirebaseUser(result.user, role, 'email', kelas);
  await persistUserAccountMeta(profile);
  return profile;
};

/**
 * 3. Daftar Akun Baru dengan Email & Kata Sandi
 */
export const registerWithEmail = async (
  email: string,
  pass: string,
  fullName: string,
  role: 'siswa' | 'guru' = 'siswa',
  kelas = 'XI MIPA 1'
): Promise<UserProfile> => {
  if (!authInstance || !isInitialized) {
    throw { code: 'auth/invalid-api-key', message: 'Layanan Firebase belum siap.' };
  }
  const result = await createUserWithEmailAndPassword(authInstance, email, pass);
  if (fullName.trim()) {
    try {
      await updateProfile(result.user, { displayName: fullName.trim() });
    } catch {
      // ignore non-critical profile update error
    }
  }
  const profile = formatFirebaseUser(
    { ...result.user, displayName: fullName.trim() } as User,
    role,
    'email',
    kelas
  );
  await persistUserAccountMeta(profile);
  return profile;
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
