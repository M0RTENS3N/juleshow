import type { Song } from './types';

/** Sangkategorier til musikquiz og musik-jeopardy. Bygger på sangens år og tags. */
export const SONG_CATEGORIES: { id: string; name: string; icon: string; match: (s: Song) => boolean }[] = [
  { id: 'jul', name: 'Julesange', icon: '🎄', match: (s) => !!s.tags?.includes('jul') },
  { id: 'dansk', name: 'Dansk', icon: '🇩🇰', match: (s) => !!s.tags?.includes('dansk') },
  { id: 'dansksproget', name: 'Dansksproget', icon: '🗣️', match: (s) => !!s.tags?.includes('dansksproget') },
  { id: 'rock', name: 'Rock', icon: '🤘', match: (s) => !!s.tags?.includes('rock') },
  { id: 'mgp', name: 'MGP-bangers (børne-MGP)', icon: '🎤', match: (s) => !!s.tags?.includes('mgp') },
  { id: 'foer2000', name: 'Før 2000', icon: '📻', match: (s) => s.year < 2000 && !s.tags?.includes('jul') },
  { id: '00erne', name: "00'erne", icon: '💿', match: (s) => s.year >= 2000 && s.year < 2010 && !s.tags?.includes('jul') },
  { id: '10erne', name: "10'erne", icon: '📱', match: (s) => s.year >= 2010 && s.year < 2020 && !s.tags?.includes('jul') },
  { id: '90erne', name: "90'erne", icon: '📼', match: (s) => s.year >= 1990 && s.year < 2000 && !s.tags?.includes('jul') },
  { id: '2020erne', name: "2020'erne og frem", icon: '🆕', match: (s) => s.year >= 2020 && !s.tags?.includes('jul') },
];

/** Passer sangen til mindst én af de valgte kategorier? (ingen valgt = alle) */
export const ALL_SONGS = 'alle';
export const songMatches = (s: Song, cats?: string[]) =>
  !cats?.length || cats.includes(ALL_SONGS) || SONG_CATEGORIES.some((c) => cats.includes(c.id) && c.match(s));

export const songCatNames = (cats?: string[]) =>
  cats?.includes(ALL_SONGS) ? '🔀 Alle sange (blandet)' : SONG_CATEGORIES.filter((c) => cats?.includes(c.id)).map((c) => `${c.icon} ${c.name}`).join(' · ');
