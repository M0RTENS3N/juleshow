import { SONG_CATEGORIES } from './music';

/** Hver kategori har fem felter. Point er rækkerne, fra øverst (100) til nederst (500). */
export const JEO_POINTS = [100, 200, 300, 400, 500];
/** Musik-felterne: det sværeste (500 point) er det korteste klip. 500 point = 1 sekund … 100 point = 15 sekunder */
export const JEO_SECONDS = [15, 10, 5, 3, 1];

export const GAK_SUBTYPES = ['Politik', 'Skandaler', 'Sport', 'Film', 'Kultur', 'Kendte', 'Verden'];
// Filmklip kommer tilbage, når klip er uploadet i editoren
export const FILM_SUBTYPES = ['Citater', 'Emojis', 'Beskrivelse', 'Skuespillere', 'Dansk film'];

export interface JeoColumnDef {
  /** Stabil nøgle, fx "song:jul", "gak:Politik" eller "film:Citater" */
  key: string;
  /** Kort navn på tavlen */
  name: string;
  group: 'Musik' | 'Året der Gak' | 'Film';
}

/** Alle kolonner, der kan vælges på den samlede jeopardy-tavle */
export const JEO_COLUMNS: JeoColumnDef[] = [
  ...SONG_CATEGORIES.map((c) => ({ key: 'song:' + c.id, name: c.short ?? c.name, group: 'Musik' as const })),
  ...GAK_SUBTYPES.map((s) => ({ key: 'gak:' + s, name: s === 'Film' ? 'Gak-film' : s, group: 'Året der Gak' as const })),
  ...FILM_SUBTYPES.map((s) => ({ key: 'film:' + s, name: s, group: 'Film' as const })),
];

/** Standardvalg, når ingen kolonner er valgt */
export const DEFAULT_JEO_COLUMNS = ['song:jul', 'song:dansk', 'song:mgp', 'gak:Politik', 'gak:Sport', 'film:Citater'];

/** Gamle, separate jeopardy-kategorier, der nu er samlet i den nye (bruges ved indlæsning af gemte spil) */
export const LEGACY_JEO_CATEGORIES = ['musikjeopardy', 'gak', 'filmjeopardy'];
export const legacyJeoColumns = (cat: string): string[] =>
  JEO_COLUMNS.filter((c) =>
    cat === 'musikjeopardy' ? c.group === 'Musik' : cat === 'gak' ? c.key.startsWith('gak:') : c.key.startsWith('film:'),
  ).map((c) => c.key);
