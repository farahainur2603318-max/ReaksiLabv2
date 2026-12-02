/**
 * App.tsx
 * Komponen utama (Root Component) ReaksiLab XI.
 * Mengontrol autentikasi wajib akun terdaftar, navigasi Beranda, Bab 1–5, dan Panel Guru.
 */
import React, { useState, useEffect, useRef } from 'react';
import type { ViewMode, UserProfile } from './types';
import { AuthPage } from './components/auth/AuthPage';
import { StudentIdentityModal } from './components/auth/StudentIdentityModal';
import { isStudentIdentityComplete } from './utils/studentIdentity';
import {
  auth,
  onAuthStateChanged,
  formatFirebaseUser,
  fetchStoredAccountMeta,
  getPendingRegistrationMeta,
  persistUserAccountMeta,
  saveStudentIdentityProfile,
  logoutFromFirebase,
  isTeacherAuthVerificationPending,
  resolveActiveSessionRole,
} from './config/firebase';
import { getStoredTeacherSession, clearTeacherSession } from './services/teacherAuthService';
import { teacherStorageService } from './services/teacherStorageService';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ThreeLevelsSection } from './components/ThreeLevelsSection';
import { ModuleRoadmap } from './components/ModuleRoadmap';
import { CtaSection } from './components/CtaSection';
import { Chapter1 } from './components/chapters/Chapter1';
import { Chapter2 } from './components/chapters/Chapter2';
import { Chapter3 } from './components/chapters/Chapter3';
import { Chapter4 } from './components/chapters/Chapter4';
import { Chapter5 } from './components/chapters/Chapter5';
import { TeacherDashboard } from './components/teacher/TeacherDashboard';
import { Footer } from './components/Footer';
import './App.css';

function loadValidStoredUser(): UserProfile | null {
  try {
    const saved = localStorage.getItem('reaksilab_user_profile');
    if (!saved) return null;
    const parsed = JSON.parse(saved) as Partial<UserProfile>;
    if (!parsed || !parsed.isLoggedIn || (parsed.role !== 'siswa' && parsed.role !== 'guru')) {
      localStorage.removeItem('reaksilab_user_profile');
      return null;
    }
    if (parsed.role === 'guru' && !getStoredTeacherSession(parsed.uid)) {
      // Sesi guru baru wajib melalui verifikasi sandi khusus via backend
      localStorage.removeItem('reaksilab_user_profile');
      return null;
    }
    return parsed as UserProfile;
  } catch {
    return null;
  }
}

const LEARNING_VIEW_LABELS: Partial<Record<ViewMode, string>> = {
  bab1: 'Bab 1: Mengenal Laju Reaksi',
  bab2: 'Bab 2: Teori Tumbukan & Energi Aktivasi',
  bab3: 'Bab 3: Faktor Laju',
  bab4: 'Bab 4: Analisis Data & Hukum Laju',
  bab5: 'Bab 5: Evaluasi Pembelajaran',
};

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => loadValidStoredUser());

  const [currentView, setCurrentView] = useState<ViewMode>(() =>
    loadValidStoredUser() ? 'home' : 'auth'
  );
  const [pendingLearningView, setPendingLearningView] = useState<ViewMode | null>(null);

  const syncedUidRef = useRef<string | null>(null);
  const isLoggingOutRef = useRef<boolean>(false);

  // Sinkronisasi sesi awal / akun yang baru login (cukup satu kali per UID aktif)
  useEffect(() => {
    if (!currentUser?.isLoggedIn) {
      syncedUidRef.current = null;
      return;
    }
    const uidKey = currentUser.uid || currentUser.email;
    if (syncedUidRef.current === uidKey) return;
    syncedUidRef.current = uidKey;

    teacherStorageService.syncLoggedInUser(currentUser);
    void teacherStorageService.syncAllFromFirestore().then(() => {
      const syncedStudent = teacherStorageService.getStudentRecordForUser(
        currentUser.uid,
        currentUser.email
      );
      if (syncedStudent?.identityCompleted && syncedStudent.kelas) {
        setCurrentUser((prev) => {
          if (!prev || (prev.uid !== syncedStudent.id && prev.email !== syncedStudent.email)) {
            return prev;
          }
          if (
            prev.identityCompleted &&
            prev.name === syncedStudent.name &&
            prev.kelas === syncedStudent.kelas
          ) {
            return prev;
          }
          const updated: UserProfile = {
            ...prev,
            name: syncedStudent.name || prev.name,
            kelas: syncedStudent.kelas,
            identityCompleted: true,
          };
          try {
            localStorage.setItem('reaksilab_user_profile', JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
      }
    });
  }, [currentUser]);

  // Sinkronisasi status autentikasi real-time dari Firebase tanpa memblokir perpindahan halaman
  useEffect(() => {
    let isActive = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!isActive || isLoggingOutRef.current || isTeacherAuthVerificationPending()) return;
      if (!firebaseUser) return;

      const pendingMeta = getPendingRegistrationMeta(firebaseUser.email);
      const storedMeta = pendingMeta ? null : await fetchStoredAccountMeta(firebaseUser.uid);
      if (!isActive || isLoggingOutRef.current || isTeacherAuthVerificationPending()) return;

      let fallbackKelas = '';
      let fallbackName: string | undefined;
      let fallbackIdentityCompleted = false;
      try {
        const saved = localStorage.getItem('reaksilab_user_profile');
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<UserProfile>;
          if (parsed.uid === firebaseUser.uid) {
            if (parsed.kelas) fallbackKelas = parsed.kelas;
            if (parsed.name) fallbackName = parsed.name;
            if (parsed.identityCompleted) fallbackIdentityCompleted = true;
          }
        }
      } catch {
        // ignore storage errors
      }

      const dbStudent = teacherStorageService.getStudentRecordForUser(
        firebaseUser.uid,
        firebaseUser.email || undefined
      );

      // Peran guru hanya berlaku jika sesi backend guru terverifikasi aktif di sessionStorage
      const resolvedRole: 'siswa' | 'guru' = pendingMeta?.role
        ? pendingMeta.role
        : resolveActiveSessionRole(firebaseUser.uid);
      const resolvedIdentityCompleted = Boolean(
        pendingMeta?.identityCompleted ||
          storedMeta?.identityCompleted ||
          dbStudent?.identityCompleted ||
          fallbackIdentityCompleted
      );
      const resolvedKelas =
        pendingMeta?.kelas || storedMeta?.kelas || dbStudent?.kelas || fallbackKelas;
      const resolvedMethod: 'google' | 'email' = firebaseUser.providerData.some(
        (p) => p.providerId === 'google.com'
      )
        ? 'google'
        : 'email';

      const baseProfile = formatFirebaseUser(
        firebaseUser,
        resolvedRole,
        resolvedMethod,
        resolvedKelas,
        resolvedIdentityCompleted
      );
      const resolvedName = resolvedIdentityCompleted
        ? pendingMeta?.name || storedMeta?.name || dbStudent?.name || fallbackName || baseProfile.name
        : pendingMeta?.name || baseProfile.name || storedMeta?.name || fallbackName || 'Pengguna ReaksiLab';
      const profile: UserProfile = {
        ...baseProfile,
        name: resolvedName,
      };

      setCurrentUser((prev) => {
        if (
          prev &&
          prev.uid === profile.uid &&
          prev.role === profile.role &&
          prev.kelas === profile.kelas &&
          prev.name === profile.name &&
          Boolean(prev.identityCompleted) === Boolean(profile.identityCompleted) &&
          prev.loginMethod === profile.loginMethod
        ) {
          return prev;
        }
        return profile;
      });
      setCurrentView((prev) => (prev === 'auth' ? 'home' : prev));

      try {
        localStorage.setItem('reaksilab_user_profile', JSON.stringify(profile));
      } catch {
        // ignore
      }
      void persistUserAccountMeta(profile);
    });

    return () => {
      isActive = false;
      unsubscribe();
    };
  }, []);

  const handleNavigate = (view: ViewMode) => {
    if (!currentUser?.isLoggedIn && view !== 'auth') {
      setCurrentView('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (
      view === 'teacherdashboard' &&
      (currentUser?.role !== 'guru' || !getStoredTeacherSession(currentUser.uid))
    ) {
      clearTeacherSession();
      setCurrentView('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (
      view in LEARNING_VIEW_LABELS &&
      currentUser?.role === 'siswa' &&
      !isStudentIdentityComplete(currentUser)
    ) {
      setPendingLearningView(view);
      return;
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveStudentIdentity = async (
    fullName: string,
    kelas: string
  ): Promise<UserProfile> => {
    if (!currentUser) {
      throw new Error('Pengguna belum login.');
    }
    const finalProfile = await saveStudentIdentityProfile({
      ...currentUser,
      name: fullName,
      kelas,
      identityCompleted: true,
    });
    teacherStorageService.saveStudentIdentity(finalProfile);
    setCurrentUser(finalProfile);
    try {
      localStorage.setItem('reaksilab_user_profile', JSON.stringify(finalProfile));
    } catch {
      // ignore
    }
    return finalProfile;
  };

  const handleContinueAfterWelcome = () => {
    const destination = pendingLearningView || 'bab1';
    setPendingLearningView(null);
    setCurrentView(destination);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (user: UserProfile) => {
    isLoggingOutRef.current = false;
    setPendingLearningView(null);
    const dbStudent =
      user.role === 'siswa'
        ? teacherStorageService.getStudentRecordForUser(user.uid, user.email)
        : null;
    const hydratedUser: UserProfile =
      dbStudent?.identityCompleted && dbStudent.kelas && !user.identityCompleted
        ? {
            ...user,
            name: dbStudent.name || user.name,
            kelas: dbStudent.kelas,
            identityCompleted: true,
          }
        : user;
    setCurrentUser(hydratedUser);
    try {
      localStorage.setItem('reaksilab_user_profile', JSON.stringify(hydratedUser));
    } catch {
      // localStorage handling
    }
    setCurrentView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    isLoggingOutRef.current = true;
    syncedUidRef.current = null;
    setPendingLearningView(null);
    try {
      await logoutFromFirebase();
    } catch {
      // ignore
    }
    setCurrentUser(null);
    try {
      localStorage.removeItem('reaksilab_user_profile');
    } catch {
      // localStorage handling
    }
    setCurrentView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    isLoggingOutRef.current = false;
  };

  const handleScrollToRoadmap = () => {
    if (!currentUser?.isLoggedIn) {
      setCurrentView('auth');
      return;
    }
    if (currentView !== 'home') {
      setCurrentView('home');
      setTimeout(() => {
        const element = document.getElementById('peta-modul');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      const element = document.getElementById('peta-modul');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const isAuthenticated = Boolean(currentUser?.isLoggedIn);

  return (
    <div className="app-layout">
      {currentView !== 'auth' && isAuthenticated && (
        <Navbar
          currentView={currentView}
          onNavigate={handleNavigate}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      <main className={`main-content ${currentView === 'auth' || !isAuthenticated ? 'main-content-auth' : ''}`}>
        {(currentView === 'auth' || !isAuthenticated) && (
          <div className="view-pane view-auth animate-fade-in">
            <AuthPage onLoginSuccess={handleLoginSuccess} />
          </div>
        )}

        {isAuthenticated && currentView === 'home' && (
          <div className="view-pane view-home animate-fade-in">
            <Hero
              onStartLearning={() => handleNavigate('bab1')}
              onViewRoadmap={handleScrollToRoadmap}
            />
            <ThreeLevelsSection />
            <ModuleRoadmap onOpenModule={(viewKey) => handleNavigate(viewKey)} isFullPage={false} />
            <CtaSection onStartExploration={() => handleNavigate('bab1')} />
          </div>
        )}

        {isAuthenticated && currentView === 'roadmap' && (
          <div className="view-pane view-roadmap animate-fade-in">
            <ModuleRoadmap onOpenModule={(viewKey) => handleNavigate(viewKey)} isFullPage={true} />
          </div>
        )}

        {isAuthenticated && currentView === 'bab1' && (
          <div className="view-pane view-bab1 animate-fade-in">
            <Chapter1
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onNextChapter={() => handleNavigate('bab2')}
            />
          </div>
        )}

        {isAuthenticated && currentView === 'bab2' && (
          <div className="view-pane view-bab2 animate-fade-in">
            <Chapter2
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onPrevChapter={() => handleNavigate('bab1')}
              onNextChapter={() => handleNavigate('bab3')}
            />
          </div>
        )}

        {isAuthenticated && currentView === 'bab3' && (
          <div className="view-pane view-bab3 animate-fade-in">
            <Chapter3
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onPrevChapter={() => handleNavigate('bab2')}
              onNextChapter={() => handleNavigate('bab4')}
            />
          </div>
        )}

        {isAuthenticated && currentView === 'bab4' && (
          <div className="view-pane view-bab4 animate-fade-in">
            <Chapter4
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onPrevChapter={() => handleNavigate('bab3')}
              onNextChapter={() => handleNavigate('bab5')}
            />
          </div>
        )}

        {isAuthenticated && currentView === 'bab5' && (
          <div className="view-pane view-bab5 animate-fade-in">
            <Chapter5
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onPrevChapter={() => handleNavigate('bab4')}
              onJumpChapter={(targetKey) => handleNavigate(targetKey)}
            />
          </div>
        )}

        {isAuthenticated && currentView === 'teacherdashboard' && (
          <div className="view-pane view-teacher animate-fade-in">
            <TeacherDashboard
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onRevokeTeacherAccess={() => {
                clearTeacherSession();
                setCurrentUser((prev) => (prev ? { ...prev, role: 'siswa' } : null));
                setCurrentView('home');
              }}
            />
          </div>
        )}
      </main>

      {isAuthenticated && currentView !== 'auth' && currentView !== 'teacherdashboard' && (
        <Footer onNavigate={handleNavigate} />
      )}

      {isAuthenticated && pendingLearningView && currentUser && (
        <StudentIdentityModal
          user={currentUser}
          targetLabel={LEARNING_VIEW_LABELS[pendingLearningView] || 'Materi Pembelajaran'}
          onSaveIdentity={handleSaveStudentIdentity}
          onContinueLearning={handleContinueAfterWelcome}
          onCancel={() => setPendingLearningView(null)}
        />
      )}
    </div>
  );
};

export default App;
