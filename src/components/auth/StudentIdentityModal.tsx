/**
 * components/auth/StudentIdentityModal.tsx
 * Modal pengisian identitas resmi siswa (Nama Lengkap & Kelas XI MIPA 1–4)
 * sebelum mengakses materi pembelajaran, serta pop-up sambutan setelah tersimpan.
 */
import React, { useState } from 'react';
import type { UserProfile } from '../../types';
import { ALLOWED_STUDENT_CLASSES } from '../../utils/studentIdentity';

interface StudentIdentityModalProps {
  user: UserProfile;
  targetLabel: string;
  onSaveIdentity: (fullName: string, kelas: string) => Promise<UserProfile>;
  onContinueLearning: () => void;
  onCancel: () => void;
}

const FULLNAME_PATTERN = /^[a-zA-Z\u00C0-\u024F\s.'-]{3,80}$/;

export const StudentIdentityModal: React.FC<StudentIdentityModalProps> = ({
  user,
  targetLabel,
  onSaveIdentity,
  onContinueLearning,
  onCancel,
}) => {
  const initialClass = (ALLOWED_STUDENT_CLASSES as readonly string[]).includes(user.kelas || '')
    ? user.kelas || ''
    : '';

  const [step, setStep] = useState<'form' | 'welcome'>('form');
  const [fullName, setFullName] = useState(user.name || '');
  const [kelas, setKelas] = useState(initialClass);
  const [savedProfile, setSavedProfile] = useState<UserProfile | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const cleanName = fullName.trim();
    const cleanClass = kelas.trim();

    if (!cleanName) {
      setErrorMsg('Nama lengkap wajib diisi sebelum mulai belajar.');
      return;
    }
    if (!FULLNAME_PATTERN.test(cleanName)) {
      setErrorMsg('Nama lengkap minimal 3 huruf dan gunakan karakter huruf yang valid.');
      return;
    }
    if (!(ALLOWED_STUDENT_CLASSES as readonly string[]).includes(cleanClass)) {
      setErrorMsg('Silakan pilih kelas Anda (XI MIPA 1, XI MIPA 2, XI MIPA 3, atau XI MIPA 4).');
      return;
    }

    setErrorMsg('');
    setIsSaving(true);
    try {
      const updated = await onSaveIdentity(cleanName, cleanClass);
      setSavedProfile(updated);
      setStep('welcome');
    } catch {
      setErrorMsg('Terjadi kendala saat menyimpan identitas Anda. Silakan coba lagi.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="student-identity-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-identity-modal-title"
    >
      <div className="student-identity-dialog animate-fade-in">
        {step === 'form' ? (
          <>
            <div className="identity-modal-header">
              <div className="identity-icon-badge" aria-hidden="true">🧪</div>
              <div>
                <span className="identity-eyebrow">IDENTITAS PESERTA DIDIK</span>
                <h2 id="student-identity-modal-title" className="identity-modal-title">
                  Lengkapi Data Diri Anda
                </h2>
              </div>
              <button
                type="button"
                className="btn-identity-close"
                onClick={onCancel}
                aria-label="Tutup formulir identitas"
                disabled={isSaving}
              >
                ✕
              </button>
            </div>

            <p className="identity-modal-desc">
              Sebelum mengakses <strong>{targetLabel}</strong>, lengkapi nama lengkap dan kelas Anda.
              Data ini disimpan permanen ke akun <strong>{user.email}</strong> dan otomatis tampil di Panel Guru.
            </p>

            {errorMsg && (
              <div className="auth-feedback-banner feedback-error animate-fade-in" role="alert">
                <span className="feedback-icon" aria-hidden="true">⚠️</span>
                <span className="feedback-text">{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="identity-modal-form">
              <div className="form-group">
                <label htmlFor="student-identity-name" className="field-label">
                  Nama Lengkap
                </label>
                <div className="input-wrap">
                  <span className="input-icon" aria-hidden="true">👤</span>
                  <input
                    id="student-identity-name"
                    type="text"
                    className="auth-input"
                    placeholder="Contoh: Ahmad Farhan Pratama"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="student-identity-class" className="field-label">
                  Kelas
                </label>
                <div className="input-wrap">
                  <span className="input-icon" aria-hidden="true">🏫</span>
                  <select
                    id="student-identity-class"
                    className="auth-input"
                    value={kelas}
                    onChange={(e) => setKelas(e.target.value)}
                    required
                  >
                    <option value="">-- Pilih Kelas --</option>
                    {ALLOWED_STUDENT_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="identity-modal-actions">
                <button
                  type="button"
                  className="btn-identity-cancel"
                  onClick={onCancel}
                  disabled={isSaving}
                >
                  Nanti Saja
                </button>
                <button
                  type="submit"
                  className="btn-auth-submit identity-submit-btn"
                  disabled={isSaving}
                >
                  <span>{isSaving ? 'Menyimpan...' : 'Simpan & Mulai Belajar'}</span>
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="identity-welcome-pane">
            <div className="welcome-celebration-icon" aria-hidden="true">🎉</div>
            <span className="identity-eyebrow">IDENTITAS TERSIMPAN</span>
            <h2 id="student-identity-modal-title" className="identity-welcome-title">
              Selamat belajar, {savedProfile?.name || fullName.trim()}!
            </h2>
            <p className="identity-welcome-desc">
              Profil Anda ({savedProfile?.kelas || kelas}) telah tersimpan ke database dan terhubung
              dengan progres pembelajaran serta seluruh nilai evaluasi Anda.
            </p>
            <button
              type="button"
              className="btn-auth-submit identity-welcome-btn"
              onClick={onContinueLearning}
            >
              <span>Mulai Belajar</span>
              <span className="btn-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
