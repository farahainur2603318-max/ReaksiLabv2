/**
 * App.tsx
 * Komponen utama (Root Component) ReaksiLab XI.
 * Mengontrol autentikasi wajib akun terdaftar, navigasi Beranda, Bab 1–5, dan Panel Guru.
 */
import React, { useState, useEffect, useRef } from 'react';
import type { ViewMode, UserProfile } from './types';
import { AuthPage } from './components/auth/AuthPage';
import {
  auth,
  onAuthStateChanged,
  formatFirebaseUser,
  fetchStoredAccountMeta,
  getPendingRegistrationMeta,
  persistUserAccountMeta,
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

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => loadValidStoredUser());

  const [currentView, setCurrentView] = useState<ViewMode>(() =>
    loadValidStoredUser() ? 'home' : 'auth'
  );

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
    void teacherStorageService.syncAllFromFirestore();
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

      let fallbackKelas = 'XI MIPA 1';
      let fallbackName: string | undefined;
      try {
        const saved = localStorage.getItem('reaksilab_user_profile');
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<UserProfile>;
          if (parsed.uid === firebaseUser.uid) {
            if (parsed.kelas) fallbackKelas = parsed.kelas;
            if (parsed.name) fallbackName = parsed.name;
          }
        }
      } catch {
        // ignore storage errors
      }

      // Peran guru hanya berlaku jika sesi backend guru terverifikasi aktif di sessionStorage
      const resolvedRole: 'siswa' | 'guru' = pendingMeta?.role
        ? pendingMeta.role
        : resolveActiveSessionRole(firebaseUser.uid);
      const resolvedKelas = pendingMeta?.kelas || storedMeta?.kelas || fallbackKelas;
      const resolvedMethod: 'google' | 'email' = firebaseUser.providerData.some(
        (p) => p.providerId === 'google.com'
      )
        ? 'google'
        : 'email';

      const baseProfile = formatFirebaseUser(firebaseUser, resolvedRole, resolvedMethod, resolvedKelas);
      const resolvedName = pendingMeta?.name || storedMeta?.name || fallbackName || baseProfile.name;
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
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (user: UserProfile) => {
    isLoggingOutRef.current = false;
    setCurrentUser(user);
    try {
      localStorage.setItem('reaksilab_user_profile', JSON.stringify(user));
    } catch {
      // localStorage handling
    }
    setCurrentView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    isLoggingOutRef.current = true;
    syncedUidRef.current = null;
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
    </div>
  );
};

export default App;
