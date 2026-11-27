import type { Store } from './db';
import { loadSettings } from './settings';

interface Tokens {
  access: string;
  refresh: string;
  expiresAt: number;
  scope?: string;
}

const TOKEN_URL = 'https://accounts.spotify.com/api/token';

async function tokenRequest(body: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error_description || json.error || `Spotify svarede ${res.status}`);
  return json;
}

/** Spotify OAuth (Authorization Code + PKCE). Refresh-token gemmes lokalt, så login overlever genstart. */
export class SpotifyAuth {
  constructor(private store: Store) {}

  private get tokens() {
    return this.store.getKV<Tokens>('spotify');
  }

  status() {
    const t = this.tokens;
    return { connected: !!t?.refresh, scope: t?.scope ?? null, clientId: loadSettings(this.store).spotifyClientId };
  }

  async exchange(code: string, verifier: string, redirectUri: string) {
    const clientId = loadSettings(this.store).spotifyClientId;
    if (!clientId) throw new Error('Spotify Client ID mangler');
    const j = await tokenRequest({
      grant_type: 'authorization_code', code, redirect_uri: redirectUri, client_id: clientId, code_verifier: verifier,
    });
    this.store.setKV('spotify', { access: j.access_token, refresh: j.refresh_token, expiresAt: Date.now() + j.expires_in * 1000, scope: j.scope });
  }

  async accessToken(): Promise<string | null> {
    const t = this.tokens;
    if (!t) return null;
    if (t.expiresAt - 60_000 > Date.now()) return t.access;
    const clientId = loadSettings(this.store).spotifyClientId;
    const j = await tokenRequest({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: clientId });
    const next = { ...t, access: j.access_token, refresh: j.refresh_token || t.refresh, expiresAt: Date.now() + j.expires_in * 1000 };
    this.store.setKV('spotify', next);
    return next.access;
  }

  logout() {
    this.store.setKV('spotify', null);
  }
}
