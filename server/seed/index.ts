import type { Question } from '../../shared/types';
import { JUL } from './jul.ts';
import { FILM } from './film.ts';
import { HVEMERJEG } from './hvemerjeg.ts';
import { SANDTFALSK } from './sandtfalsk.ts';
import { REAKTION } from './reaktion.ts';
import { NOSTALGI } from './nostalgi.ts';
import { UMULIGE } from './umulige.ts';
import { FOEREFTER } from './foerefter.ts';
import { UDFORDRING } from './udfordring.ts';
import { JULEKALENDER } from './julekalender.ts';
import { GAK } from './gak.ts';
import { FILMJEOPARDY } from './filmjeopardy.ts';
import { ULTIMATE_QUESTIONS } from './ultimate.ts';

export { SEED_SONGS } from './songs.ts';
export { REMOVED_SEED_IDS } from './util.ts';
export { ULTIMATE_QUIZ } from './ultimate.ts';

/** Hæves når standardspørgsmålene ændres – så opdateres eksisterende databaser */
export const SEED_VERSION = 24;

export const SEED_QUESTIONS: Question[] = [
  ...FOEREFTER, ...JUL, ...FILM, ...HVEMERJEG, ...SANDTFALSK, ...REAKTION, ...NOSTALGI, ...UMULIGE, ...UDFORDRING, ...JULEKALENDER, ...GAK, ...FILMJEOPARDY, ...ULTIMATE_QUESTIONS,
];
