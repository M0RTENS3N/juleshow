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

export { SEED_SONGS } from './songs.ts';

export const SEED_QUESTIONS: Question[] = [
  ...CSGO, ...FOEREFTER, ...JUL, ...FILM, ...HVEMERJEG, ...SANDTFALSK, ...REAKTION, ...NOSTALGI, ...UMULIGE, ...UDFORDRING,
];
