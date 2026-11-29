import type { AnswerMode, CategoryDef, CategoryId } from './types';

export const CATEGORIES: CategoryDef[] = [
  { id: 'musik', name: 'Musikquiz', short: 'Musik', icon: '🎵', description: 'Gæt sangen så hurtigt som muligt – 1, 5, 10 eller 20 sekunder.', scoring: 'music', mode: 'buzz', points: 4, count: 8, seconds: 30, color: '#e5484d' },
  { id: 'csgo', name: 'CS:GO Quiz', short: 'CS:GO', icon: '💣', description: 'Counter-Strike: Global Offensive (2012–2023). Ingen CS2 – og ingen nåde.', scoring: 'standard', mode: 'write', points: 1, count: 8, seconds: 30, color: '#f5a524' },
  { id: 'foerefter', name: 'Før eller efter', short: 'Før/efter', icon: '⏳', description: 'Er sangen udgivet før eller efter årstallet?', scoring: 'standard', mode: 'alternate', points: 1, count: 8, seconds: 20, color: '#3e63dd' },
  { id: 'jul', name: 'Julespørgsmål', short: 'Jul', icon: '🎄', description: 'Dumme, skøre og overraskende spørgsmål om julen.', scoring: 'standard', mode: 'buzz', points: 1, count: 8, seconds: 30, color: '#30a46c' },
  { id: 'film', name: 'Gæt filmen', short: 'Film', icon: '🎬', description: 'Emojis, citater, klip og beskrivelser – hvilken film er det?', scoring: 'standard', mode: 'buzz', points: 1, count: 8, seconds: 30, color: '#8e4ec6' },
  { id: 'hvemerjeg', name: 'Hvem er jeg?', short: 'Hvem er jeg', icon: '🕵️', description: 'Gæt den kendte person ud fra ledetrådene.', scoring: 'clues', mode: 'buzz', points: 3, count: 6, seconds: 30, color: '#12a594' },
  { id: 'sandtfalsk', name: 'Sandt eller falsk', short: 'Sandt/falsk', icon: '⚖️', description: 'Er udsagnet sandt eller falsk?', scoring: 'standard', mode: 'write', points: 1, count: 8, seconds: 15, color: '#d6409f' },
  { id: 'reaktion', name: 'Reaktionskamp', short: 'Reaktion', icon: '⚡', description: 'Lynhurtige spørgsmål – første hold på buzzeren svarer.', scoring: 'buzzer', mode: 'buzz', points: 1, count: 10, seconds: 10, color: '#ffc53d' },
  { id: 'nostalgi', name: 'Nostalgirunden 03', short: 'Nostalgi', icon: '📼', description: '00\'erne og 10\'erne – DET KAN JEG GODT HUSKE!', scoring: 'standard', mode: 'buzz', points: 1, count: 10, seconds: 30, color: '#0090ff' },
  { id: 'umulige', name: 'Umulige spørgsmål', short: 'Umulige', icon: '🤯', description: 'Bizarre, overraskende og nærmest umulige spørgsmål.', scoring: 'standard', mode: 'alternate', points: 2, count: 6, seconds: 40, color: '#e54666' },
  { id: 'julekalender', name: 'Julekalender-quiz 2008–2016', short: 'Julekalender', icon: '📺', description: 'Kan I huske julekalenderne fra jeres barndom?', scoring: 'standard', mode: 'buzz', points: 1, count: 8, seconds: 30, color: '#c2410c' },
  { id: 'musikjeopardy', name: 'Musik-jeopardy', short: 'Jeopardy', icon: '🎹', description: 'Vælg en kategori og et antal sekunder – så spiller sangen!', scoring: 'jeopardy', mode: 'buzz', points: 1, count: 20, seconds: 30, color: '#7c3aed' },
  { id: 'gak', name: 'Året der Gak', short: 'Gak', icon: '🤪', description: 'Politik, skandaler, sport, film, kultur, kendte og verden – med både sjove ting og de kedelige, vi burde kunne.', scoring: 'jeopardy', mode: 'buzz', points: 1, count: 25, seconds: 30, color: '#0ea5e9' },
  { id: 'filmjeopardy', name: 'Film-jeopardy', short: 'Film-JP', icon: '🎞️', description: 'Gæt filmen – citater, emojis, skuespillere og klip.', scoring: 'jeopardy', mode: 'buzz', points: 1, count: 25, seconds: 30, color: '#8e4ec6' },
  { id: 'udfordring', name: 'Individuelle udfordringer', short: 'Udfordring', icon: '🔴', description: 'Kun den der trykker på buzzeren, må svare.', scoring: 'buzzer', mode: 'buzz', points: 1, count: 6, seconds: 10, color: '#ff6b35' },
];

export const FULL_GAME_ORDER: CategoryId[] = ['musik', 'csgo', 'foerefter', 'jul', 'film', 'hvemerjeg', 'sandtfalsk', 'reaktion', 'nostalgi', 'umulige'];

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id);

export const MODE_INFO: Record<AnswerMode, { icon: string; title: string; sub: string; short: string }> = {
  buzz: { icon: '⚡', title: 'Først til at buzze', sub: 'Det hold, der trykker først på buzzeren, får lov at svare', short: 'Først til at buzze' },
  write: { icon: '✍️', title: 'Alle hold skriver svaret ned', sub: 'Svaret afsløres bagefter – alle hold med det rigtige svar får point', short: 'Alle skriver ned' },
  alternate: { icon: '🔁', title: 'Holdene skiftes til at svare', sub: 'Skærmen viser hvert spørgsmål, hvilket hold der er på', short: 'Skiftes til at svare' },
};

/** Jeopardy-runder: tavle med felter og tur-skift */
export const isJeopardyCat = (c?: string) => c === 'musikjeopardy' || c === 'gak' || c === 'filmjeopardy';
/** Jeopardy med spørgsmål (ikke sange) på felterne */
export const isQuestionJeopardy = (c?: string) => c === 'gak' || c === 'filmjeopardy';
