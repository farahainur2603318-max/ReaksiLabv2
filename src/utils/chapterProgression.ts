import type { StudentLearningProgress, UserProfile, ViewMode } from '../types';

export const CHAPTER_PASSING_SCORE = 75;

export type LearningChapterKey = 'bab1' | 'bab2' | 'bab3' | 'bab4' | 'bab5';

export const ORDERED_LEARNING_CHAPTERS: readonly LearningChapterKey[] = [
  'bab1',
  'bab2',
  'bab3',
  'bab4',
  'bab5',
] as const;

const PREREQUISITE_MAP: Record<
  Exclude<LearningChapterKey, 'bab1'>,
  { prevChapter: 'bab1' | 'bab2' | 'bab3' | 'bab4'; prevLabel: string; targetLabel: string }
> = {
  bab2: {
    prevChapter: 'bab1',
    prevLabel: 'Bab 1',
    targetLabel: 'Bab 2',
  },
  bab3: {
    prevChapter: 'bab2',
    prevLabel: 'Bab 2',
    targetLabel: 'Bab 3',
  },
  bab4: {
    prevChapter: 'bab3',
    prevLabel: 'Bab 3',
    targetLabel: 'Bab 4',
  },
  bab5: {
    prevChapter: 'bab4',
    prevLabel: 'Bab 4',
    targetLabel: 'Bab 5',
  },
};

export interface ChapterLockStatus {
  locked: boolean;
  prerequisiteChapter?: 'bab1' | 'bab2' | 'bab3' | 'bab4';
  requiredScore: number;
  currentScore?: number;
  requirementText: string;
}

export function isLearningChapterView(view: ViewMode): view is LearningChapterKey {
  return (ORDERED_LEARNING_CHAPTERS as readonly string[]).includes(view);
}

/**
 * Menghitung daftar bab yang sudah terbuka secara berurutan dari riwayat nilai formatif & status tersimpan.
 * Bab 1 selalu terbuka; Bab 2..5 terbuka setelah bab sebelumnya mencapai nilai formatif >= 75.
 */
export function deriveUnlockedChapters(
  progress?: Pick<StudentLearningProgress, 'formativeScores' | 'unlockedChapters'> | null
): LearningChapterKey[] {
  const unlocked = new Set<LearningChapterKey>(['bab1']);
  const storedList = Array.isArray(progress?.unlockedChapters) ? progress.unlockedChapters : [];
  const scores = progress?.formativeScores || {};

  // Evaluasi berurutan Bab 1 -> 2 -> 3 -> 4 -> 5
  const pairs: Array<['bab1' | 'bab2' | 'bab3' | 'bab4', LearningChapterKey]> = [
    ['bab1', 'bab2'],
    ['bab2', 'bab3'],
    ['bab3', 'bab4'],
    ['bab4', 'bab5'],
  ];

  for (const [prevKey, nextKey] of pairs) {
    const prevUnlocked = unlocked.has(prevKey);
    const passedPrev = (scores[prevKey]?.score ?? 0) >= CHAPTER_PASSING_SCORE;
    const savedUnlocked = storedList.includes(nextKey);
    if (prevUnlocked && (passedPrev || savedUnlocked)) {
      unlocked.add(nextKey);
    }
  }

  return ORDERED_LEARNING_CHAPTERS.filter((k) => unlocked.has(k));
}

export function getChapterLockStatus(
  view: ViewMode,
  user: UserProfile | null | undefined,
  progress?: StudentLearningProgress | null
): ChapterLockStatus {
  if (!isLearningChapterView(view) || view === 'bab1') {
    return {
      locked: false,
      requiredScore: CHAPTER_PASSING_SCORE,
      requirementText: '',
    };
  }

  // Akun Guru tetap dapat membuka seluruh bab untuk meninjau materi
  if (user?.role === 'guru') {
    return {
      locked: false,
      requiredScore: CHAPTER_PASSING_SCORE,
      requirementText: '',
    };
  }

  const unlockedList = deriveUnlockedChapters(progress);
  if (unlockedList.includes(view)) {
    return {
      locked: false,
      requiredScore: CHAPTER_PASSING_SCORE,
      requirementText: '',
    };
  }

  const meta = PREREQUISITE_MAP[view];
  const prevScore = progress?.formativeScores?.[meta.prevChapter]?.score;

  return {
    locked: true,
    prerequisiteChapter: meta.prevChapter,
    requiredScore: CHAPTER_PASSING_SCORE,
    currentScore: typeof prevScore === 'number' ? prevScore : undefined,
    requirementText: `Selesaikan Evaluasi Formatif ${meta.prevLabel} dengan nilai minimal ${CHAPTER_PASSING_SCORE} untuk membuka ${meta.targetLabel}.`,
  };
}
