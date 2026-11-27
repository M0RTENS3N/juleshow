import type { CategoryDef, CategoryId } from './types';

export const CATEGORIES: CategoryDef[] = [
  { id: 'musik', name: 'Musikquiz', short: 'Musik', icon: '🎵', description: 'Gæt sangen så hurtigt som muligt – 1, 5, 10 eller 20 sekunder.', scoring: 'music', points: 4, count: 8, seconds: 30, color: '#e5484d' },
  { id: 'csgo', name: 'CS:GO Quiz', short: 'CS:GO', icon: '💣', description: 'Counter-Strike: Global Offensive (2012–2023). Ingen CS2!', scoring: 'standard', points: 1, count: 8, seconds: 30, color: '#f5a524' },
  { id: 'foerefter', name: 'Før eller efter', short: 'Før/efter', icon: '⏳', description: 'Er sangen udgivet før eller efter årstallet?', scoring: 'standard', points: 1, count: 8, seconds: 20, color: '#3e63dd' },
  { id: 'jul', name: 'Julespørgsmål', short: 'Jul', icon: '🎄', description: 'Dumme, skøre og overraskende spørgsmål om julen.', scoring: 'standard', points: 1, count: 8, seconds: 30, color: '#30a46c' },
  { id: 'film', name: 'Gæt filmen', short: 'Film', icon: '🎬', description: 'Emojis, citater og beskrivelser – hvilken film er det?', scoring: 'standard', points: 1, count: 8, seconds: 30, color: '#8e4ec6' },
  { id: 'hvemerjeg', name: 'Hvem er jeg?', short: 'Hvem er jeg', icon: '🕵️', description: 'Gæt personen. Jo færre ledetråde, jo flere point.', scoring: 'clues', points: 3, count: 6, seconds: 30, color: '#12a594' },
  { id: 'sandtfalsk', name: 'Sandt eller falsk', short: 'Sandt/falsk', icon: '⚖️', description: 'Er udsagnet sandt eller falsk?', scoring: 'standard', points: 1, count: 8, seconds: 15, color: '#d6409f' },
  { id: 'reaktion', name: 'Reaktionskamp', short: 'Reaktion', icon: '⚡', description: 'Buzzerrunde! Første hold på knappen svarer.', scoring: 'buzzer', points: 1, count: 10, seconds: 10, color: '#ffc53d' },
  { id: 'nostalgi', name: 'Nostalgirunden 03', short: 'Nostalgi', icon: '📼', description: '00\'erne og 10\'erne – DET KAN JEG GODT HUSKE!', scoring: 'standard', points: 1, count: 10, seconds: 30, color: '#0090ff' },
  { id: 'umulige', name: 'Umulige spørgsmål', short: 'Umulige', icon: '🤯', description: 'Bizarre og nærmest umulige spørgsmål. Bonus for præcision!', scoring: 'standard', points: 2, count: 6, seconds: 40, color: '#e54666' },
  { id: 'udfordring', name: 'Individuelle udfordringer', short: 'Udfordring', icon: '🔴', description: 'Kun den der trykker på buzzeren må svare.', scoring: 'buzzer', points: 1, count: 6, seconds: 10, color: '#ff6b35' },
];

export const FULL_GAME_ORDER: CategoryId[] = ['musik', 'csgo', 'foerefter', 'jul', 'film', 'hvemerjeg', 'sandtfalsk', 'reaktion', 'nostalgi', 'umulige'];

export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id);
