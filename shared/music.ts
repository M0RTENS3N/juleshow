import type { Song } from './types';

/** Sangkategorier til musikquiz og musik-jeopardy. Bygger på sangens år og tags. */
const AUTO_CATEGORIES: { id: string; name: string; short?: string; icon: string; match: (s: Song) => boolean }[] = [
  { id: 'jul', name: 'Julesange', short: 'Jul', icon: '🎄', match: (s) => !!s.tags?.includes('jul') },
  { id: 'dansk', name: 'Dansk', short: 'Dansk', icon: '🇩🇰', match: (s) => !!s.tags?.includes('dansk') },
  { id: 'dansksproget', name: 'Dansksproget', short: 'Dansk tekst', icon: '🗣️', match: (s) => !!s.tags?.includes('dansksproget') },
  { id: 'mgp', name: 'MGP-bangers (børne-MGP)', short: 'MGP', icon: '🎤', match: (s) => !!s.tags?.includes('mgp') },
  { id: 'rock', name: 'Rock', short: 'Rock', icon: '🤘', match: (s) => !!s.tags?.includes('rock') },
  { id: 'foer2000', name: 'Før 2000', short: 'Før 2000', icon: '📻', match: (s) => s.year < 2000 && !s.tags?.includes('jul') },
  { id: '90erne', name: "90'erne", short: "90'erne", icon: '📼', match: (s) => s.year >= 1990 && s.year < 2000 && !s.tags?.includes('jul') },
  { id: '00erne', name: "00'erne", short: "00'erne", icon: '💿', match: (s) => s.year >= 2000 && s.year < 2010 && !s.tags?.includes('jul') },
  { id: '10erne', name: "10'erne", short: "10'erne", icon: '📱', match: (s) => s.year >= 2010 && s.year < 2020 && !s.tags?.includes('jul') },
  { id: '2026', name: '2026', short: '2026', icon: '🎉', match: (s) => s.year === 2026 && !s.tags?.includes('jul') },
  { id: '2020erne', name: "2020'erne og frem", short: '2020+', icon: '🆕', match: (s) => s.year >= 2020 && !s.tags?.includes('jul') },
];

/** Sangkategorier: automatisk efter tags og år, og kan desuden tilføjes manuelt pr. sang */
export const SONG_CATEGORIES = AUTO_CATEGORIES.map((c) => ({ ...c, match: (s: Song) => !!s.categories?.includes(c.id) || c.match(s) }));

/** Passer sangen til mindst én af de valgte kategorier? (ingen valgt = alle) */
export const ALL_SONGS = 'alle';
export const songMatches = (s: Song, cats?: string[]) =>
  !cats?.length || cats.includes(ALL_SONGS) || SONG_CATEGORIES.some((c) => cats.includes(c.id) && c.match(s));

export const songCatNames = (cats?: string[]) =>
  cats?.includes(ALL_SONGS) ? '🔀 Alle sange (blandet)' : SONG_CATEGORIES.filter((c) => cats?.includes(c.id)).map((c) => `${c.icon} ${c.name}`).join(' · ');
