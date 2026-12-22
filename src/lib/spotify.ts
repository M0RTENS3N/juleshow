import { api } from './socket';
import type { Song } from '../../shared/types';

// Spotify Web API + Web Playback SDK (kræver Spotify Premium).
// OAuth: Authorization Code med PKCE. Tokens gemmes af den lokale server.
const SCOPES = ['streaming', 'user-read-email', 'user-read-private', 'user-read-playback-state', 'user-modify-playback-state', 'playlist-read-private', 'playlist-read-collaborative'];

export const redirectUri = () => `${window.location.origin}/callback`;

const b64url = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function spotifyLogin(clientId: string) {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)).buffer);
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  localStorage.setItem('spotify_verifier', verifier);
  const params = new URLSearchParams({
    client_id: clientId, response_type: 'code', redirect_uri: redirectUri(),
    code_challenge_method: 'S256', code_challenge: challenge, scope: SCOPES.join(' '),
  });
  window.location.href = `https://accounts.spotify.com/authorize?${params}`;
}

export async function finishLogin(code: string) {
  const verifier = localStorage.getItem('spotify_verifier') || '';
  await api('/api/spotify/token', 'POST', { code, verifier, redirectUri: redirectUri() });
  localStorage.removeItem('spotify_verifier');
}

let cached: { token: string; at: number } | null = null;
export async function getToken(): Promise<string | null> {
  if (cached && Date.now() - cached.at < 5 * 60_000) return cached.token;
  const { token } = await api<{ token: string | null }>('/api/spotify/access-token');
  cached = token ? { token, at: Date.now() } : null;
  return token;
}

export async function spotifyApi<T = any>(path: string, method = 'GET', body?: unknown): Promise<T | null> {
  const token = await getToken();
  if (!token) throw new Error('Ikke logget ind på Spotify');
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const j = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401) cached = null;
    const msg = j?.error?.message || `Spotify-fejl ${res.status}`;
    throw new Error(res.status === 403 ? `${msg} (kræver Spotify Premium / godkendt bruger i Developer Dashboard)` : msg);
  }
  return j as T;
}

export interface TrackHit {
  uri: string;
  name: string;
  artists: string;
  year: number;
  image?: string;
}

export async function searchTracks(query: string, limit = 5): Promise<TrackHit[]> {
  const j = await spotifyApi<any>(`/search?type=track&limit=${limit}&q=${encodeURIComponent(query)}`);
  return (j?.tracks?.items ?? []).map((t: any) => ({
    uri: t.uri,
    name: t.name,
    artists: t.artists.map((a: any) => a.name).join(', '),
    year: Number(String(t.album?.release_date ?? '').slice(0, 4)) || 0,
    image: t.album?.images?.at(-1)?.url,
  }));
}

export async function resolveSongUri(song: Song): Promise<string | null> {
  if (song.spotifyUri) return song.spotifyUri;
  const clean = song.artist.split(/ ft\.| feat\.|&|,/)[0].trim();
  const hits = await searchTracks(`track:${song.title} artist:${clean}`, 1).catch(() => []);
  const hit = hits[0] ?? (await searchTracks(`${song.title} ${clean}`, 1))[0];
  if (!hit) return null;
  await api(`/api/songs/${song.id}`, 'PUT', { ...song, spotifyUri: hit.uri });
  return hit.uri;
}

// ---------- Web Playback SDK ----------

declare global {
  interface Window {
    Spotify?: any;
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

type Listener = () => void;

class SpotifyPlayerManager {
  player: any = null;
  deviceId: string | null = null;
  status: 'off' | 'loading' | 'ready' | 'error' = 'off';
  error = '';
  private listeners = new Set<Listener>();
  private stateWaiters: ((s: any) => void)[] = [];

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private emit() {
    this.listeners.forEach((l) => l());
  }

  async init() {
    if (this.status === 'loading' || this.status === 'ready') return;
    this.status = 'loading';
    this.error = '';
    this.emit();
    try {
      if (!(await getToken())) throw new Error('Log ind på Spotify under Indstillinger > Musik');
      await new Promise<void>((resolve, reject) => {
        if (window.Spotify) return resolve();
        window.onSpotifyWebPlaybackSDKReady = () => resolve();
        const s = document.createElement('script');
        s.src = 'https://sdk.scdn.co/spotify-player.js';
        s.onerror = () => reject(new Error('Kunne ikke hente Spotify SDK (internet?)'));
        document.body.appendChild(s);
      });
      const player = new window.Spotify.Player({
        name: 'QUIZ MASTERS',
        volume: 0.9,
        getOAuthToken: (cb: (t: string) => void) => getToken().then((t) => cb(t || '')),
      });
      player.addListener('ready', ({ device_id }: any) => {
        this.deviceId = device_id;
        this.status = 'ready';
        this.emit();
      });
      player.addListener('not_ready', () => {
        this.status = 'loading';
        this.emit();
      });
      const fail = (msg: string) => ({ message }: any) => {
        this.status = 'error';
        this.error = `${msg}: ${message}`;
        this.emit();
      };
      player.addListener('initialization_error', fail('Initialisering fejlede'));
      player.addListener('authentication_error', fail('Login fejlede'));
      player.addListener('account_error', fail('Kræver Spotify Premium'));
      player.addListener('player_state_changed', (s: any) => {
        const w = this.stateWaiters;
        this.stateWaiters = [];
        w.forEach((fn) => fn(s));
      });
      this.player = player;
      const ok = await player.connect();
      if (!ok) throw new Error('Spotify-afspilleren kunne ikke forbinde');
      setTimeout(() => {
        if (this.status === 'loading') {
          this.status = 'error';
          this.error = 'Spotify-afspilleren svarer ikke. Brug evt. "Spotify Connect" eller lokale filer.';
          this.emit();
        }
      }, 15000);
    } catch (e: any) {
      this.status = 'error';
      this.error = e.message;
      this.emit();
    }
  }

  /** Venter på at afspilningen faktisk er gået i gang (giver præcise klip). */
  waitForPlaying(uri: string, timeoutMs = 4000) {
    return new Promise<void>((resolve) => {
      const t = setTimeout(resolve, timeoutMs);
      const check = (s: any) => {
        if (s && !s.paused && s.track_window?.current_track?.uri === uri) {
          clearTimeout(t);
          resolve();
        } else this.stateWaiters.push(check);
      };
      this.stateWaiters.push(check);
    });
  }

  activate() {
    try {
      this.player?.activateElement?.();
    } catch {
      /* ignoreres */
    }
  }
}

export const spotifyPlayer = new SpotifyPlayerManager();

export async function listDevices(): Promise<{ id: string; name: string; type: string; is_active: boolean }[]> {
  const j = await spotifyApi<any>('/me/player/devices');
  return j?.devices ?? [];
}
