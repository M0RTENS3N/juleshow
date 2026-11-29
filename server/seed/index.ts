import type { Question } from '../../shared/types';
import { CSGO } from './csgo.ts';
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
import { AAR2026 } from './aar2026.ts';
import { FILMJEOPARDY } from './filmjeopardy.ts';

export { SEED_SONGS } from './songs.ts';
export { REMOVED_SEED_IDS } from './util.ts';

/** Hæves når standardspørgsmålene ændres – så opdateres eksisterende databaser */
export const SEED_VERSION = 10;

export const SEED_QUESTIONS: Question[] = [
  ...CSGO, ...FOEREFTER, ...JUL, ...FILM, ...HVEMERJEG, ...SANDTFALSK, ...REAKTION, ...NOSTALGI, ...UMULIGE, ...UDFORDRING, ...JULEKALENDER, ...AAR2026, ...FILMJEOPARDY,
];
