import type { Settings } from '../shared/types';
import { CATEGORIES, FULL_GAME_ORDER } from '../shared/categories';
import type { Store } from './db';

export function defaultSettings(): Settings {
  return {
    showTitle: 'JULESHOW',
    theme: 'jul',
    sfxEnabled: true,
    sfxVolume: 0.8,
    sfxOutput: 'tv',
    difficulty: 'mixed',
    defaultTeamNames: { red: 'Hold Rød', blue: 'Hold Blå' },
    categoryOrder: [...FULL_GAME_ORDER],
    categories: Object.fromEntries(CATEGORIES.map((c) => [c.id, { points: c.points, count: c.count, seconds: c.seconds }])),
    musicPoints: [4, 3, 2, 1],
    musicSnippets: [1, 5, 10, 20],
    cluePoints: [3, 2, 1],
    bonusPoints: 1,
    buzzerLockMs: 300,
    buzzer: { keyboard: { red: ['KeyR'], blue: ['KeyB'] }, gamepad: {}, hid: {} },
    musicSource: 'spotify',
    spotifyClientId: process.env.SPOTIFY_CLIENT_ID || '',
    playedHistory: [],
  };
}

export function loadSettings(store: Store): Settings {
  const saved = store.getKV<Partial<Settings>>('settings') ?? {};
  const d = defaultSettings();
  return {
    ...d,
    ...saved,
    categories: { ...d.categories, ...(saved.categories ?? {}) },
    buzzer: { ...d.buzzer, ...(saved.buzzer ?? {}) },
    defaultTeamNames: { ...d.defaultTeamNames, ...(saved.defaultTeamNames ?? {}) },
    spotifyClientId: saved.spotifyClientId || d.spotifyClientId,
  };
}

export function saveSettings(store: Store, patch: Partial<Settings>): Settings {
  const next = { ...loadSettings(store), ...patch };
  store.setKV('settings', next);
  return next;
}
