/**
 * components/teacher/TeacherDashboard.tsx
 * Komponen Utama Panel Guru (Teacher Dashboard) ReaksiLab XI.
 * Hanya dapat diakses oleh akun dengan hak akses guru (`role === 'guru'`).
 * Menampilkan data pengguna sebenarnya tanpa data dummy dan mendukung sinkronisasi database.
 */
import React, { useState, useEffect, useCallback } from 'react';
import type {
  UserProfile,
  StudentItem,
  StudentGrade,
  QuestionItem,
  GradingWeightConfig,
  StudentLearningProgress,
} from '../../types';
import { teacherStorageService, type FirestoreSyncStatus } from '../../services/teacherStorageService';
import {
  getStoredTeacherSession,
  verifyTeacherSessionWithBackend,
  clearTeacherSession,
} from '../../services/teacherAuthService';
import { StudentManagerTab } from './tabs/StudentManagerTab';
import { GradeManagerTab } from './tabs/GradeManagerTab';
import { QuestionManagerTab } from './tabs/QuestionManagerTab';
import { DataExportImportTab } from './tabs/DataExportImportTab';

interface TeacherDashboardProps {
  currentUser: UserProfile | null;
  onBackToHome: () => void;
  onRevokeTeacherAccess?: () => void;
}

type TabType = 'students' | 'grades' | 'questions' | 'export';

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  currentUser,
  onBackToHome,
  onRevokeTeacherAccess,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('students');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [sessionVerification, setSessionVerification] = useState<{
    uid: string;
    valid: boolean;
    reason?: string;
  } | null>(null);

  const hasLocalTeacherProof = Boolean(
    currentUser?.isLoggedIn &&
      currentUser?.role === 'guru' &&
      getStoredTeacherSession(currentUser.uid)
  );
  const currentUid = currentUser?.uid || '';
  const sessionCheckStatus: 'checking' | 'verified' | 'denied' = !hasLocalTeacherProof
    ? 'denied'
    : sessionVerification && sessionVerification.uid === currentUid
    ? sessionVerification.valid
      ? 'verified'
      : 'denied'
    : 'checking';
  const sessionDenyReason =
    sessionVerification && sessionVerification.uid === currentUid && !sessionVerification.valid
      ? sessionVerification.reason || ''
      : '';

  const [students, setStudents] = useState<StudentItem[]>(() => teacherStorageService.getStudents());
  const [grades, setGrades] = useState<StudentGrade[]>(() => teacherStorageService.getGrades());
  const [config, setConfig] = useState<GradingWeightConfig>(() => teacherStorageService.getGradingConfig());
  const [questions, setQuestions] = useState<QuestionItem[]>(() => teacherStorageService.getQuestions());
  const [submissions, setSubmissions] = useState(() => teacherStorageService.getSubmissions());
  const [progressList, setProgressList] = useState<StudentLearningProgress[]>(() =>
    teacherStorageService.getAllProgress()
  );
  const [syncStatus, setSyncStatus] = useState<FirestoreSyncStatus>(() =>
    teacherStorageService.getSyncStatus()
  );

  const refreshData = useCallback(() => {
    setStudents(teacherStorageService.getStudents());
    setGrades(teacherStorageService.getGrades());
    setConfig(teacherStorageService.getGradingConfig());
    setQuestions(teacherStorageService.getQuestions());
    setSubmissions(teacherStorageService.getSubmissions());
    setProgressList(teacherStorageService.getAllProgress());
    setSyncStatus(teacherStorageService.getSyncStatus());
  }, []);

  const handleSyncDatabase = useCallback(async () => {
    setIsSyncing(true);
    try {
      await teacherStorageService.syncAllFromFirestore();
      refreshData();
    } finally {
      setIsSyncing(false);
    }
  }, [refreshData]);

  // Verifikasi ulang token sesi guru ke backend setiap Panel Guru diakses
  useEffect(() => {
    let active = true;
    if (!hasLocalTeacherProof) {
      return;
    }

    void verifyTeacherSessionWithBackend(currentUser?.uid).then((result) => {
      if (!active) return;
      setSessionVerification({
        uid: currentUid,
        valid: result.valid,
        reason: result.reason,
      });
      if (!result.valid) {
        clearTeacherSession();
        onRevokeTeacherAccess?.();
      }
    });

    return () => {
      active = false;
    };
  }, [hasLocalTeacherProof, currentUid, currentUser?.uid, onRevokeTeacherAccess]);

  // Sinkronisasi otomatis saat Panel Guru dibuka & dengarkan pembaruan data real-time lintas tab & perangkat
  useEffect(() => {
    let active = true;
    let unsubscribeRealtime: () => void = () => {};
    if (currentUser?.role === 'guru' && sessionCheckStatus === 'verified') {
      void teacherStorageService.syncAllFromFirestore().then(() => {
        if (active) refreshData();
      });
      unsubscribeRealtime = teacherStorageService.subscribeToFirestoreRealtime(() => {
        if (active) refreshData();
      });
    }
    const onDataUpdated = () => refreshData();
    const onSyncStatusUpdated = () => setSyncStatus(teacherStorageService.getSyncStatus());
    const onStorageSync = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('reaksilab_')) {
        refreshData();
      }
    };
    const onOnlineReconnect = () => {
      if (currentUser?.role === 'guru' && sessionCheckStatus === 'verified') {
        void handleSyncDatabase();
      }
    };
    window.addEventListener('reaksilab-data-updated', onDataUpdated);
    window.addEventListener('reaksilab-sync-status', onSyncStatusUpdated);
    window.addEventListener('storage', onStorageSync);
    window.addEventListener('online', onOnlineReconnect);
    return () => {
      active = false;
      unsubscribeRealtime();
      window.removeEventListener('reaksilab-data-updated', onDataUpdated);
      window.removeEventListener('reaksilab-sync-status', onSyncStatusUpdated);
      window.removeEventListener('storage', onStorageSync);
      window.removeEventListener('online', onOnlineReconnect);
    };
  }, [currentUser?.role, sessionCheckStatus, refreshData, handleSyncDatabase]);

  // Handlers untuk Siswa
  const handleSaveStudent = (student: StudentItem) => {
    const updated = teacherStorageService.saveStudent(student);
    setStudents(updated);
    refreshData();
  };

  const handleDeleteStudent = (studentId: string) => {
    const updated = teacherStorageService.deleteStudent(studentId);
    setStudents(updated);
    refreshData();
  };

  const handleImportStudents = (newStudents: StudentItem[]) => {
    const updated = teacherStorageService.importStudents(newStudents);
    setStudents(updated);
    refreshData();
  };

  // Handlers untuk Nilai
  const handleSaveGrade = (grade: StudentGrade) => {
    const updated = teacherStorageService.saveGrade(grade);
    setGrades(updated);
    refreshData();
  };

  const handleBulkSaveGrades = (newGrades: StudentGrade[]) => {
    const updated = teacherStorageService.bulkSaveGrades(newGrades);
    setGrades(updated);
    refreshData();
  };

  const handleSaveConfig = (newConfig: GradingWeightConfig) => {
    const updated = teacherStorageService.saveGradingConfig(newConfig);
    setConfig(updated);
    refreshData();
  };

  // Handlers untuk Soal
  const handleSaveQuestion = (question: QuestionItem) => {
    const updated = teacherStorageService.saveQuestion(question);
    setQuestions(updated);
    refreshData();
  };

  const handleDeleteQuestion = (questionId: number) => {
    const updated = teacherStorageService.deleteQuestion(questionId);
    setQuestions(updated);
    refreshData();
  };

  const handleTogglePublish = (questionId: number) => {
    const updated = teacherStorageService.togglePublishQuestion(questionId);
    setQuestions(updated);
    refreshData();
  };

  // ================= ROLE-BASED ACCESS CONTROL (RBAC) GATE =================
  const isTeacher = Boolean(
    currentUser?.isLoggedIn &&
      currentUser?.role === 'guru' &&
      sessionCheckStatus === 'verified'
  );

  if (currentUser?.isLoggedIn && currentUser?.role === 'guru' && sessionCheckStatus === 'checking') {
    return (
      <div className="teacher-access-gate-container animate-fade-in">
        <div className="gate-card">
          <div className="gate-icon-bubble">🛡️</div>
          <span className="gate-badge">VERIFIKASI SESI GURU</span>
          <h2 className="gate-title">Memverifikasi Akses Panel Guru...</h2>
          <p className="gate-desc">
            Memeriksa keabsahan sesi Guru Anda melalui server backend.
          </p>
        </div>
      </div>
    );
  }

  if (!isTeacher) {
    return (
      <div className="teacher-access-gate-container animate-fade-in">
        <div className="gate-card">
          <div className="gate-icon-bubble">🔒</div>
          <span className="gate-badge">HAK AKSES KHUSUS GURU</span>
          <h2 className="gate-title">Akses Panel Guru Dibatasi</h2>
          <p className="gate-desc">
            {sessionDenyReason ||
              'Panel Guru hanya dapat diakses dengan memilih Masuk sebagai Guru dan memasukkan sandi khusus yang terverifikasi backend.'}
          </p>

          <div className="gate-status-box">
            <span>Status Akun Anda Saat Ini:</span>
            <strong>
              {currentUser?.isLoggedIn
                ? `${currentUser.name} (${currentUser.email} — Role: ${currentUser.role.toUpperCase()})`
                : 'Belum Masuk'}
            </strong>
          </div>

          <div className="gate-actions-row">
            <button
              type="button"
              className="btn-gate-back"
              onClick={onBackToHome}
            >
              ← Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
    );
  }

  const tabTitles: Record<TabType, string> = {
    students: 'Data & Progres Siswa',
    grades: 'Input & Rekap Nilai',
    questions: 'Manajemen Bank Soal',
    export: 'Ekspor & Impor Data',
  };

  return (
    <div className="teacher-dashboard-layout">
      {/* SIDEBAR NAVIGASI PANEL GURU */}
      <aside className={`teacher-sidebar ${isMobileSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-block">
          <div className="sidebar-brand-top">
            <span className="sidebar-logo">⚗️</span>
            <div>
              <h3 className="sidebar-title">ReaksiLab<span className="xi-tag">XI</span></h3>
              <span className="sidebar-role-badge">PANEL GURU</span>
            </div>
          </div>
          <p className="sidebar-sub">Sistem Manajemen Evaluasi &amp; Laboratorium Kimia</p>
        </div>

        <nav className="sidebar-nav-menu" role="navigation">
          <button
            type="button"
            className={`nav-menu-item ${activeTab === 'students' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('students');
              setIsMobileSidebarOpen(false);
            }}
          >
            <span className="nav-icon">👥</span>
            <span className="nav-text">Data &amp; Progres Siswa</span>
            <span className="nav-count-badge">{students.length}</span>
          </button>

          <button
            type="button"
            className={`nav-menu-item ${activeTab === 'grades' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('grades');
              setIsMobileSidebarOpen(false);
            }}
          >
            <span className="nav-icon">📝</span>
            <span className="nav-text">Input &amp; Rekap Nilai</span>
          </button>

          <button
            type="button"
            className={`nav-menu-item ${activeTab === 'questions' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('questions');
              setIsMobileSidebarOpen(false);
            }}
          >
            <span className="nav-icon">❓</span>
            <span className="nav-text">Manajemen Bank Soal</span>
            <span className="nav-count-badge purple">{questions.filter((q) => q.isPublished).length}</span>
          </button>

          <button
            type="button"
            className={`nav-menu-item ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('export');
              setIsMobileSidebarOpen(false);
            }}
          >
            <span className="nav-icon">💾</span>
            <span className="nav-text">Ekspor &amp; Impor Data</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="teacher-profile-card">
            <span className="teacher-avatar">👩‍🏫</span>
            <div className="teacher-info">
              <strong className="teacher-name">{currentUser?.name}</strong>
              <span className="teacher-email">{currentUser?.email}</span>
            </div>
          </div>

          <div className="sidebar-action-buttons">
            <div
              style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '0.45rem 0.65rem',
                borderRadius: '8px',
                backgroundColor:
                  syncStatus.state === 'error'
                    ? '#fef2f2'
                    : syncStatus.state === 'synced'
                    ? '#ecfdf5'
                    : '#eff6ff',
                color:
                  syncStatus.state === 'error'
                    ? '#b91c1c'
                    : syncStatus.state === 'synced'
                    ? '#047857'
                    : '#1d4ed8',
                border:
                  syncStatus.state === 'error'
                    ? '1px solid #fecaca'
                    : syncStatus.state === 'synced'
                    ? '1px solid #a7f3d0'
                    : '1px solid #bfdbfe',
              }}
              title={syncStatus.errorMessage || 'Status koneksi database Cloud Firestore'}
            >
              {syncStatus.state === 'error'
                ? `🔴 Cloud Sync: ${syncStatus.errorCode || 'Gagal'}`
                : syncStatus.state === 'syncing'
                ? '⏳ Menyinkronkan Cloud...'
                : `🟢 Cloud Tersinkron${syncStatus.lastSyncedAt ? ` (${syncStatus.lastSyncedAt.slice(11)})` : ''}`}
            </div>
            <button
              type="button"
              className="btn-sidebar-reset"
              onClick={() => void handleSyncDatabase()}
              disabled={isSyncing}
              title="Sinkronkan ulang data terbaru dari database"
            >
              {isSyncing ? '⏳ Menyinkronkan...' : '🔄 Sinkronkan Database'}
            </button>
            <button
              type="button"
              className="btn-sidebar-home"
              onClick={onBackToHome}
              title="Kembali ke Beranda Pembelajaran"
            >
              ← Kembali ke Beranda
            </button>
          </div>
        </div>
      </aside>

      {isMobileSidebarOpen && (
        <div
          className="mobile-sidebar-overlay"
          onClick={() => setIsMobileSidebarOpen(false)}
        ></div>
      )}

      <div className="teacher-main-wrapper">
        <header className="teacher-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-mobile-menu-toggle"
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              aria-label="Buka Menu Sidebar"
            >
              ☰
            </button>
            <div className="teacher-breadcrumbs">
              <span className="crumb-root">ReaksiLab XI</span>
              <span className="crumb-separator">/</span>
              <span className="crumb-parent">Panel Guru</span>
              <span className="crumb-separator">/</span>
              <strong className="crumb-active">{tabTitles[activeTab]}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="kkm-pill-nav">
              <span>KKM Aktif:</span>
              <strong>{config.kkm}</strong>
            </div>
            <button
              type="button"
              className="btn-topbar-return"
              onClick={onBackToHome}
            >
              🏠 Beranda Belajar
            </button>
          </div>
        </header>

        <div className="teacher-content-container">
          {syncStatus.state === 'error' && (
            <div
              className="auth-feedback-banner feedback-error"
              role="alert"
              style={{ marginBottom: '1rem', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="feedback-icon" aria-hidden="true">⚠️</span>
                <span className="feedback-text">
                  <strong>Sinkronisasi Cloud Firestore Terhambat:</strong>{' '}
                  {syncStatus.errorMessage}
                  {syncStatus.pendingCount > 0
                    ? ` (${syncStatus.pendingCount} data menunggu antrean unggah).`
                    : ''}
                </span>
              </div>
              <button
                type="button"
                className="btn-empty-reset"
                onClick={() => void handleSyncDatabase()}
                disabled={isSyncing}
                style={{ flexShrink: 0 }}
              >
                🔄 Coba Ulang
              </button>
            </div>
          )}

          {activeTab === 'students' && (
            <StudentManagerTab
              students={students}
              progressList={progressList}
              onSaveStudent={handleSaveStudent}
              onDeleteStudent={handleDeleteStudent}
            />
          )}

          {activeTab === 'grades' && (
            <GradeManagerTab
              students={students}
              grades={grades}
              config={config}
              onSaveGrade={handleSaveGrade}
              onBulkSaveGrades={handleBulkSaveGrades}
              onSaveConfig={handleSaveConfig}
            />
          )}

          {activeTab === 'questions' && (
            <QuestionManagerTab
              questions={questions}
              onSaveQuestion={handleSaveQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onTogglePublish={handleTogglePublish}
            />
          )}

          {activeTab === 'export' && (
            <DataExportImportTab
              students={students}
              grades={grades}
              submissions={submissions}
              questions={questions}
              config={config}
              onImportStudents={handleImportStudents}
              onBulkSaveGrades={handleBulkSaveGrades}
            />
          )}
        </div>
      </div>
    </div>
  );
};
