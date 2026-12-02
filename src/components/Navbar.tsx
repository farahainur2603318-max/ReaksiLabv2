/**
 * components/Navbar.tsx
 * Bilah navigasi atas ReaksiLab XI.
 * Redesain modern: Minimalis, elegan, bernuansa laboratorium kimia digital,
 * dilengkapi logo interaktif, selektor modul, dan status akses terbuka.
 */
import React from 'react';
import type { ViewMode, UserProfile, StudentLearningProgress } from '../types';
import { getChapterLockStatus } from '../utils/chapterProgression';

interface NavbarProps {
  currentView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  currentUser?: UserProfile | null;
  studentProgress?: StudentLearningProgress | null;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  currentUser,
  studentProgress,
  onLogout,
}) => {
  const bab2Locked = getChapterLockStatus('bab2', currentUser, studentProgress).locked;
  const bab3Locked = getChapterLockStatus('bab3', currentUser, studentProgress).locked;
  const bab4Locked = getChapterLockStatus('bab4', currentUser, studentProgress).locked;
  const bab5Locked = getChapterLockStatus('bab5', currentUser, studentProgress).locked;
  return (
    <header className="modern-navbar" role="banner">
      <div className="navbar-inner">
        {/* Brand: Logo & Identitas */}
        <button
          type="button"
          className="brand-pill"
          onClick={() => onNavigate('home')}
          aria-label="Kembali ke Beranda ReaksiLab XI"
        >
          <div className="brand-logo-flask" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none" className="flask-svg">
              <path
                d="M13 5H19M14 5V12L8 23C7.2 24.5 8.2 26.5 10 26.5H22C23.8 26.5 24.8 24.5 24 23L18 12V5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M10.5 19C12 18 14 20 16 19C18 18 20 20 21.5 19L23 22C23.5 23 22.8 24.5 21.5 24.5H10.5C9.2 24.5 8.5 23 9 22L10.5 19Z"
                fill="currentColor"
                opacity="0.35"
              />
              <circle cx="13" cy="22" r="1" fill="currentColor" />
              <circle cx="18" cy="21" r="1.5" fill="currentColor" />
              <circle cx="15" cy="16" r="0.8" fill="currentColor" />
            </svg>
          </div>
          <div className="brand-titles">
            <span className="brand-name">
              ReaksiLab<span className="brand-badge-xi">XI</span>
            </span>
            <span className="brand-subtitle">Laboratorium Digital Laju Reaksi</span>
          </div>
        </button>

        {/* Center: Dropdown Pemilihan Modul Pembelajaran */}
        <div className="nav-module-picker">
          <label htmlFor="nav-chapter-select" className="picker-label">
            <span className="picker-dot" aria-hidden="true"></span>
            Modul:
          </label>
          <div className="select-wrapper">
            <select
              id="nav-chapter-select"
              className="module-dropdown"
              value={currentView}
              onChange={(e) => onNavigate(e.target.value as ViewMode)}
              aria-label="Pilih Modul Pembelajaran"
            >
              <option value="home">🏠 Beranda Utama</option>
              <option value="roadmap">🗺️ Peta 5 Modul Belajar</option>
              <option value="bab1">🧪 Bab 1: Mengenal Laju Reaksi</option>
              <option value="bab2">
                {bab2Locked ? '🔒 Bab 2: Teori Tumbukan & Ea (Terkunci)' : '⚛️ Bab 2: Teori Tumbukan & Ea'}
              </option>
              <option value="bab3">
                {bab3Locked ? '🔒 Bab 3: Faktor Laju (Terkunci)' : '🔬 Bab 3: Faktor Laju'}
              </option>
              <option value="bab4">
                {bab4Locked ? '🔒 Bab 4: Analisis Data & Hukum Laju (Terkunci)' : '📊 Bab 4: Analisis Data & Hukum Laju'}
              </option>
              <option value="bab5">
                {bab5Locked ? '🔒 Bab 5: Evaluasi Pembelajaran (Terkunci)' : '📝 Bab 5: Evaluasi Pembelajaran'}
              </option>
              {currentUser?.role === 'guru' && (
                <option value="teacherdashboard">👨‍🏫 Panel Guru (Teacher Dashboard)</option>
              )}
            </select>
            <span className="select-arrow" aria-hidden="true">▾</span>
          </div>
        </div>

        {/* Right: Status Akun & Tombol Navigasi Cepat */}
        <div className="navbar-actions">
          {/* User Profile Pill jika sudah masuk / aktif */}
          {currentUser && (
            <div className="user-profile-nav-pill" title={`Akun: ${currentUser.email}`}>
              {currentUser.photoURL ? (
                <img src={currentUser.photoURL} alt="" className="user-nav-photo" />
              ) : (
                <span className="user-nav-avatar" aria-hidden="true">
                  {currentUser.avatar || '🧑‍🔬'}
                </span>
              )}
              <span className="user-nav-name">
                {currentUser.name.length > 15 ? `${currentUser.name.slice(0, 15)}...` : currentUser.name}
              </span>
              <button
                type="button"
                className="btn-user-logout"
                onClick={onLogout}
                title="Keluar / Ganti Akun"
                aria-label="Keluar dari akun"
              >
                Keluar
              </button>
            </div>
          )}

          {!currentUser && (
            <button
              type="button"
              className="btn-nav-login"
              onClick={() => onNavigate('auth')}
              title="Masuk atau Daftar Akun ReaksiLab"
            >
              <span aria-hidden="true">🔐</span> Masuk
            </button>
          )}

          {/* Tombol Akses Panel Guru (Khusus akun dengan role Guru) */}
          {currentUser?.role === 'guru' && (
            <button
              type="button"
              className={`btn-nav-teacher ${currentView === 'teacherdashboard' ? 'active' : ''}`}
              onClick={() => onNavigate('teacherdashboard')}
              title="Buka Panel Guru (Teacher Dashboard)"
            >
              <span aria-hidden="true">👨‍🏫</span>
              <span className="btn-teacher-label">Panel Guru</span>
            </button>
          )}

          {currentView === 'home' && (
            <div className="access-chip" title="Seluruh modul Bab 1 s.d. 5 tersedia bagi akun terdaftar">
              <span className="chip-indicator" aria-hidden="true"></span>
              <span className="chip-text">Bab 1 s.d. 5 Terbuka</span>
            </div>
          )}

          {currentView === 'teacherdashboard' && (
            <div className="nav-actions-group">
              <button
                type="button"
                className="btn-return-home"
                onClick={() => onNavigate('home')}
                title="Kembali ke Beranda Pembelajaran"
              >
                <span aria-hidden="true">←</span> Beranda Siswa
              </button>
            </div>
          )}

          {currentView === 'roadmap' && (
            <div className="nav-actions-group">
              <button
                type="button"
                className="btn-return-home"
                onClick={() => onNavigate('home')}
                title="Kembali ke Beranda"
              >
                <span aria-hidden="true">←</span> Beranda
              </button>
            </div>
          )}

          {currentView !== 'home' && currentView !== 'roadmap' && currentView !== 'auth' && (
            <div className="nav-actions-group">
              <button
                type="button"
                className="btn-return-roadmap"
                onClick={() => onNavigate('roadmap')}
                title="Buka Peta 5 Modul"
              >
                <span aria-hidden="true">🗺️</span> Peta Modul
              </button>
              <button
                type="button"
                className="btn-return-home"
                onClick={() => onNavigate('home')}
                title="Kembali ke Beranda"
              >
                <span aria-hidden="true">←</span> Beranda
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
