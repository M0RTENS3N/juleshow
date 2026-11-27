import type { CategoryId, Difficulty, Question, QType } from '../../shared/types';

/** Lille hjælper så spørgsmålsfilerne kan skrives kompakt med stabile ID'er. */
export function maker(cat: CategoryId, prefix: string = cat) {
  let n = 0;
  return (type: QType, difficulty: Difficulty, question: string, answer: string, extra: Partial<Question> = {}): Question => ({
    id: `${prefix}-${String(++n).padStart(3, '0')}`,
    category: cat,
    type,
    difficulty,
    question,
    answer,
    ...extra,
  });
}

export const E = 'easy' as const;
export const M = 'medium' as const;
export const H = 'hard' as const;
export type D = Difficulty;
