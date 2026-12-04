/**
 * services/teacherAuthService.ts
 * Layanan klien untuk verifikasi akses Panel Guru melalui endpoint backend `/api/verify-teacher`.
 * Tidak pernah menyimpan atau menyertakan sandi guru di frontend.
 */

const TEACHER_SESSION_STORAGE_KEY = 'reaksilab_teacher_session_v1';

export interface TeacherSessionProof {
  uid: string;
  email: string;
  sessionToken: string;
  expiresAt: number;
}

export interface VerifyTeacherPasswordResult {
  verified: boolean;
  sessionToken?: string;
  expiresAt?: number;
  teacherClaimGranted?: boolean;
  locked?: boolean;
  remainingAttempts?: number;
  maxAttempts?: number;
  retryAfterSeconds?: number;
  message: string;
}

export function getStoredTeacherSession(expectedUid?: string): TeacherSessionProof | null {
  try {
    const raw = sessionStorage.getItem(TEACHER_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TeacherSessionProof>;
    if (
      !parsed ||
      typeof parsed.uid !== 'string' ||
      typeof parsed.sessionToken !== 'string' ||
      typeof parsed.expiresAt !== 'number'
    ) {
      return null;
    }
    if (parsed.expiresAt <= Date.now()) {
      sessionStorage.removeItem(TEACHER_SESSION_STORAGE_KEY);
      return null;
    }
    if (expectedUid && parsed.uid !== expectedUid) {
      return null;
    }
    return parsed as TeacherSessionProof;
  } catch {
    return null;
  }
}

export function saveTeacherSession(proof: TeacherSessionProof): void {
  try {
    sessionStorage.setItem(TEACHER_SESSION_STORAGE_KEY, JSON.stringify(proof));
  } catch {
    // ignore storage quota errors
  }
}

export function clearTeacherSession(): void {
  try {
    sessionStorage.removeItem(TEACHER_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function verifyTeacherPasswordWithBackend(
  idToken: string,
  teacherPassword: string
): Promise<VerifyTeacherPasswordResult> {
  try {
    const response = await fetch('/api/verify-teacher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        action: 'verify_password',
        idToken,
        teacherPassword,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as Partial<VerifyTeacherPasswordResult> & {
      uid?: string;
      email?: string;
      teacherClaimGranted?: boolean;
    };

    if (!response.ok || !data.verified || !data.sessionToken || !data.uid) {
      return {
        verified: false,
        locked: Boolean(data.locked || response.status === 429),
        remainingAttempts: data.remainingAttempts,
        maxAttempts: data.maxAttempts,
        retryAfterSeconds: data.retryAfterSeconds,
        message:
          data.message ||
          'Verifikasi sandi khusus Panel Guru ditolak oleh server. Periksa kembali sandi Anda.',
      };
    }

    saveTeacherSession({
      uid: data.uid,
      email: data.email || '',
      sessionToken: data.sessionToken,
      expiresAt: data.expiresAt || Date.now() + 8 * 60 * 60 * 1000,
    });

    return {
      verified: true,
      sessionToken: data.sessionToken,
      expiresAt: data.expiresAt,
      teacherClaimGranted: Boolean(data.teacherClaimGranted),
      message: data.message || 'Verifikasi sandi guru berhasil.',
    };
  } catch {
    return {
      verified: false,
      message:
        'Gagal menghubungi server verifikasi Panel Guru. Pastikan server backend aktif dan koneksi internet tersedia.',
    };
  }
}

export async function verifyTeacherSessionWithBackend(
  uid?: string
): Promise<{ valid: boolean; reason?: string }> {
  const proof = getStoredTeacherSession(uid);
  if (!proof) {
    return { valid: false, reason: 'Sesi guru belum terverifikasi. Silakan masuk sebagai Guru.' };
  }

  try {
    const response = await fetch('/api/verify-teacher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        action: 'verify_session',
        sessionToken: proof.sessionToken,
        uid: proof.uid,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      verified?: boolean;
      message?: string;
    };

    if (!response.ok || !data.verified) {
      clearTeacherSession();
      return {
        valid: false,
        reason: data.message || 'Sesi guru tidak valid atau telah berakhir.',
      };
    }

    return { valid: true };
  } catch {
    return {
      valid: false,
      reason: 'Gagal memverifikasi sesi guru ke backend.',
    };
  }
}
