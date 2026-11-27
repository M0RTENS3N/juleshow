import type { CategoryId, Difficulty, Question, QType } from '../../shared/types';

/** ID'er på standardspørgsmål, der er fjernet – slettes fra databasen ved opdatering */
export const REMOVED_SEED_IDS: string[] = [];

/**
 * Lille hjælper så spørgsmålsfilerne kan skrives kompakt med stabile ID'er.
 * Fjern aldrig en linje – brug q.removed(), så de efterfølgende ID'er ikke rykker sig.
 */
export function maker(cat: CategoryId, prefix: string = cat) {
  let n = 0;
  const q = (type: QType, difficulty: Difficulty, question: string, answer: string, extra: Partial<Question> = {}): Question => ({
    id: `${prefix}-${String(++n).padStart(3, '0')}`,
    category: cat,
    type,
    difficulty,
    question,
    answer,
    ...extra,
  });
  /** Markér et udgået spørgsmål (bevarer nummereringen). Returnerer null – filtreres fra. */
  q.removed = (..._old: unknown[]): null => {
    REMOVED_SEED_IDS.push(`${prefix}-${String(++n).padStart(3, '0')}`);
    return null;
  };
  return q;
}

export const keep = <T,>(list: (T | null)[]): T[] => list.filter((x): x is T => x !== null);

export const E = 'easy' as const;
export const M = 'medium' as const;
export const H = 'hard' as const;
export type D = Difficulty;
