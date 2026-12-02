import type { UserProfile } from '../types';

export const ALLOWED_STUDENT_CLASSES = [
  'XI MIPA 1',
  'XI MIPA 2',
  'XI MIPA 3',
  'XI MIPA 4',
] as const;

export function isStudentIdentityComplete(user: UserProfile | null | undefined): boolean {
  if (!user || !user.isLoggedIn) return false;
  if (user.role === 'guru') return true;
  const cleanName = (user.name || '').trim();
  const cleanClass = (user.kelas || '').trim();
  return Boolean(
    user.identityCompleted &&
      cleanName.length >= 3 &&
      (ALLOWED_STUDENT_CLASSES as readonly string[]).includes(cleanClass)
  );
}
