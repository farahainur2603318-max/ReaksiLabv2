/**
 * App.tsx
 * Komponen utama (Root Component) ReaksiLab XI.
 * Mengontrol autentikasi wajib akun terdaftar, navigasi Beranda, Bab 1–5, dan Panel Guru.
 */
import React, { useState, useEffect, useRef } from 'react';
import type { ViewMode, UserProfile, StudentLearningProgress } from './types';
import { AuthPage } from './components/auth/AuthPage';
import { StudentIdentityModal } from './components/auth/StudentIdentityModal';
import { isStudentIdentityComplete } from './utils/studentIdentity';
import { getChapterLockStatus, type ChapterLockStatus } from './utils/chapterProgression';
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

const TAB_USER_PROFILE_KEY = 'reaksilab_tab_user_profile_v2';

function saveTabUserProfile(user: UserProfile | null): void {
  try {
    if (!user) {
      sessionStorage.removeItem(TAB_USER_PROFILE_KEY);
    } else {
      sessionStorage.setItem(TAB_USER_PROFILE_KEY, JSON.stringify(user));
    }
    // Pastikan sisa profil global lama tidak menyebabkan konflik sesi lintas tab
    localStorage.removeItem('reaksilab_user_profile');
  } catch {
    // ignore storage errors
  }
}

function loadValidStoredUser(): UserProfile | null {
  try {
    localStorage.removeItem('reaksilab_user_profile');
    const saved = sessionStorage.getItem(TAB_USER_PROFILE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved) as Partial<UserProfile>;
    if (!parsed || !parsed.isLoggedIn || (parsed.role !== 'siswa' && parsed.role !== 'guru')) {
      sessionStorage.removeItem(TAB_USER_PROFILE_KEY);
      return null;
    }
    if (parsed.role === 'guru' && !getStoredTeacherSession(parsed.uid)) {
      // Sesi guru baru wajib melalui verifikasi sandi khusus via backend
      sessionStorage.removeItem(TAB_USER_PROFILE_KEY);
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
  const [lockedChapterPrompt, setLockedChapterPrompt] = useState<{
    view: ViewMode;
    title: string;
    lockStatus: ChapterLockStatus;
  } | null>(null);
  const [studentProgress, setStudentProgress] = useState<StudentLearningProgress | null>(() => {
    const u = loadValidStoredUser();
    return u?.isLoggedIn ? teacherStorageService.getStudentProgress(u.uid, u.email) : null;
  });

  const syncedUidRef = useRef<string | null>(null);
  const isLoggingOutRef = useRef<boolean>(false);

  // Sinkronisasi sesi awal / akun yang baru login & pantau perubahan progres berurutan secara real-time
  useEffect(() => {
    if (!currentUser?.isLoggedIn) {
      syncedUidRef.current = null;
      return;
    }
    const refreshStudentProgress = () => {
      const nextProg = teacherStorageService.getStudentProgress(
        currentUser.uid,
        currentUser.email
      );
      setStudentProgress(nextProg);
    };

    const uidKey = `${currentUser.uid || currentUser.email}:${currentUser.role}`;
    if (syncedUidRef.current !== uidKey) {
      syncedUidRef.current = uidKey;
      teacherStorageService.syncLoggedInUser(currentUser);
      void teacherStorageService.flushUserRecordsToFirestore(currentUser).then(() => {
        void teacherStorageService.syncAllFromFirestore(currentUser).then(() => {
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
              saveTabUserProfile(updated);
              return updated;
            });
          }
          refreshStudentProgress();
        });
      });
    }

    const unsubscribeRealtime = teacherStorageService.subscribeToFirestoreRealtime(
      refreshStudentProgress,
      currentUser
    );
    const onStorageSync = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('reaksilab_')) {
        refreshStudentProgress();
      }
    };
    const onOnlineReconnect = () => {
      void teacherStorageService.flushPendingWrites(currentUser).then(() => {
        void teacherStorageService.syncAllFromFirestore(currentUser).then(refreshStudentProgress);
      });
    };
    window.addEventListener('reaksilab-data-updated', refreshStudentProgress);
    window.addEventListener('storage', onStorageSync);
    window.addEventListener('online', onOnlineReconnect);

    return () => {
      unsubscribeRealtime();
      window.removeEventListener('reaksilab-data-updated', refreshStudentProgress);
      window.removeEventListener('storage', onStorageSync);
      window.removeEventListener('online', onOnlineReconnect);
    };
  }, [currentUser]);

  // Sinkronisasi status autentikasi per-tab dari Firebase tanpa memblokir tab/pengguna lain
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
        const saved = sessionStorage.getItem(TAB_USER_PROFILE_KEY);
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

      // Peran guru hanya berlaku jika sesi backend guru terverifikasi aktif di sessionStorage tab ini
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

      saveTabUserProfile(profile);
      void persistUserAccountMeta(profile);
      void teacherStorageService.flushPendingWrites(profile).then(() => {
        void teacherStorageService.flushUserRecordsToFirestore(profile).then(() => {
          void teacherStorageService.syncAllFromFirestore(profile);
        });
      });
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
    const latestProgress = currentUser
      ? teacherStorageService.getStudentProgress(currentUser.uid, currentUser.email) || studentProgress
      : null;
    const lockStatus = getChapterLockStatus(view, currentUser, latestProgress);
    if (lockStatus.locked) {
      setLockedChapterPrompt({
        view,
        title: LEARNING_VIEW_LABELS[view] || view,
        lockStatus,
      });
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
    saveTabUserProfile(finalProfile);
    return finalProfile;
  };

  const handleContinueAfterWelcome = () => {
    const destination = pendingLearningView || 'bab1';
    setPendingLearningView(null);
    const latestProgress = currentUser
      ? teacherStorageService.getStudentProgress(currentUser.uid, currentUser.email) || studentProgress
      : null;
    const lockStatus = getChapterLockStatus(destination, currentUser, latestProgress);
    if (lockStatus.locked) {
      setLockedChapterPrompt({
        view: destination,
        title: LEARNING_VIEW_LABELS[destination] || destination,
        lockStatus,
      });
      return;
    }
    setCurrentView(destination);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (user: UserProfile) => {
    isLoggingOutRef.current = false;
    setPendingLearningView(null);
    setLockedChapterPrompt(null);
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
    setStudentProgress(
      hydratedUser.isLoggedIn
        ? teacherStorageService.getStudentProgress(hydratedUser.uid, hydratedUser.email)
        : null
    );
    saveTabUserProfile(hydratedUser);
    setCurrentView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    isLoggingOutRef.current = true;
    syncedUidRef.current = null;
    setPendingLearningView(null);
    setLockedChapterPrompt(null);
    setStudentProgress(null);
    try {
      await logoutFromFirebase();
    } catch {
      // ignore
    }
    setCurrentUser(null);
    saveTabUserProfile(null);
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
  const bab2Unlocked = !getChapterLockStatus('bab2', currentUser, studentProgress).locked;
  const bab3Unlocked = !getChapterLockStatus('bab3', currentUser, studentProgress).locked;
  const bab4Unlocked = !getChapterLockStatus('bab4', currentUser, studentProgress).locked;
  const bab5Unlocked = !getChapterLockStatus('bab5', currentUser, studentProgress).locked;

  return (
    <div className="app-layout">
      {currentView !== 'auth' && isAuthenticated && (
        <Navbar
          currentView={currentView}
          onNavigate={handleNavigate}
          currentUser={currentUser}
          studentProgress={studentProgress}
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
            <ModuleRoadmap
              onOpenModule={(viewKey) => handleNavigate(viewKey)}
              isFullPage={false}
              currentUser={currentUser}
              studentProgress={studentProgress}
            />
            <CtaSection onStartExploration={() => handleNavigate('bab1')} />
          </div>
        )}

        {isAuthenticated && currentView === 'roadmap' && (
          <div className="view-pane view-roadmap animate-fade-in">
            <ModuleRoadmap
              onOpenModule={(viewKey) => handleNavigate(viewKey)}
              isFullPage={true}
              currentUser={currentUser}
              studentProgress={studentProgress}
            />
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

        {isAuthenticated && currentView === 'bab2' && bab2Unlocked && (
          <div className="view-pane view-bab2 animate-fade-in">
            <Chapter2
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onPrevChapter={() => handleNavigate('bab1')}
              onNextChapter={() => handleNavigate('bab3')}
            />
          </div>
        )}

        {isAuthenticated && currentView === 'bab3' && bab3Unlocked && (
          <div className="view-pane view-bab3 animate-fade-in">
            <Chapter3
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onPrevChapter={() => handleNavigate('bab2')}
              onNextChapter={() => handleNavigate('bab4')}
            />
          </div>
        )}

        {isAuthenticated && currentView === 'bab4' && bab4Unlocked && (
          <div className="view-pane view-bab4 animate-fade-in">
            <Chapter4
              currentUser={currentUser}
              onBackToHome={() => handleNavigate('home')}
              onPrevChapter={() => handleNavigate('bab3')}
              onNextChapter={() => handleNavigate('bab5')}
            />
          </div>
        )}

        {isAuthenticated && currentView === 'bab5' && bab5Unlocked && (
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

      {isAuthenticated && lockedChapterPrompt && (
        <div
          className="student-identity-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="locked-chapter-modal-title"
          onClick={() => setLockedChapterPrompt(null)}
        >
          <div
            className="student-identity-dialog locked-chapter-dialog animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="identity-welcome-pane">
              <div className="locked-padlock-icon" aria-hidden="true">🔒</div>
              <span className="identity-eyebrow locked-eyebrow">AKSES BERURUTAN</span>
              <h2 id="locked-chapter-modal-title" className="identity-welcome-title">
                {lockedChapterPrompt.title} Terkunci
              </h2>
              <p className="identity-welcome-desc">
                {lockedChapterPrompt.lockStatus.requirementText}
                {typeof lockedChapterPrompt.lockStatus.currentScore === 'number' && (
                  <>
                    <br />
                    <strong>
                      Nilai tertinggi Anda saat ini: {lockedChapterPrompt.lockStatus.currentScore} /{' '}
                      {lockedChapterPrompt.lockStatus.requiredScore}
                    </strong>
                  </>
                )}
              </p>
              <div className="identity-modal-actions">
                <button
                  type="button"
                  className="btn-identity-cancel"
                  onClick={() => setLockedChapterPrompt(null)}
                >
                  Tutup
                </button>
                {lockedChapterPrompt.lockStatus.prerequisiteChapter && (
                  <button
                    type="button"
                    className="btn-auth-submit identity-submit-btn"
                    onClick={() => {
                      const prev = lockedChapterPrompt.lockStatus.prerequisiteChapter!;
                      setLockedChapterPrompt(null);
                      handleNavigate(prev);
                    }}
                  >
                    <span>
                      Buka{' '}
                      {lockedChapterPrompt.lockStatus.prerequisiteChapter === 'bab1'
                        ? 'Bab 1'
                        : lockedChapterPrompt.lockStatus.prerequisiteChapter === 'bab2'
                        ? 'Bab 2'
                        : lockedChapterPrompt.lockStatus.prerequisiteChapter === 'bab3'
                        ? 'Bab 3'
                        : 'Bab 4'}
                    </span>
                    <span className="btn-arrow" aria-hidden="true">→</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
