import type { CategorySettings, Settings } from '../shared/types';
import { ALL_TEAM_IDS, TEAM_COLOR_NAME } from '../shared/types';
import { CATEGORIES, FULL_GAME_ORDER } from '../shared/categories';
import type { Store } from './db';

export function defaultSettings(): Settings {
  return {
    showTitle: 'QUIZ MASTERS',
    theme: 'jul',
    sfxEnabled: true,
    sfxVolume: 0.8,
    musicVolume: 0.9,
    sfxOutput: 'tv',
    difficulty: 'mixed',
    defaultTeamNames: Object.fromEntries(ALL_TEAM_IDS.map((t) => [t, `Hold ${TEAM_COLOR_NAME[t]}`])) as Settings['defaultTeamNames'],
    categoryOrder: [...FULL_GAME_ORDER],
    categories: Object.fromEntries(CATEGORIES.map((c) => [c.id, { points: c.points, count: c.count, seconds: c.seconds, mode: c.mode }])),
    musicPoints: [4, 3, 2, 1],
    musicSnippets: [1, 5, 10, 20],
    cluePoints: [3, 2, 1],
    bonusPoints: 1,
    soloChance: 0.35,
    soloEnabled: true,
    autoShowQuestion: false,
    playOnReveal: true,
    boardSize: 40,
    boardStepsPerPoint: 3,
    musicSource: 'spotify',
    spotifyClientId: process.env.SPOTIFY_CLIENT_ID || '',
    wifiSsid: '',
    wifiPassword: '',
    joinHost: '',
    playedHistory: [],
  };
}

export function loadSettings(store: Store): Settings {
  const saved = store.getKV<Partial<Settings>>('settings') ?? {};
  const d = defaultSettings();
  // Kategorier flettes enkeltvis, så nye felter (fx svarform) får standardværdier
  const categories: Record<string, CategorySettings> = {};
  for (const id of new Set([...Object.keys(d.categories), ...Object.keys(saved.categories ?? {})])) {
    categories[id] = { ...d.categories[id], ...(saved.categories?.[id] ?? {}) };
  }
  return {
    ...d,
    ...saved,
    categories,
    defaultTeamNames: { ...d.defaultTeamNames, ...(saved.defaultTeamNames ?? {}) },
    spotifyClientId: saved.spotifyClientId || d.spotifyClientId,
  };
}

export function saveSettings(store: Store, patch: Partial<Settings>): Settings {
  const next = { ...loadSettings(store), ...patch };
  store.setKV('settings', next);
  return next;
}
