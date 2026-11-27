import { useEffect, useRef, useState } from 'react';
import type { Settings, Song } from '../../shared/types';
import { resolveSongUri, spotifyApi, spotifyPlayer } from './spotify';

export interface MusicStatus {
  playing: boolean;
  seconds: number; // længden på det aktuelle klip (0 = hele sangen)
  startedAt: number | null;
  error: string;
  source: Settings['musicSource'];
  primed: boolean;
}

const VOLUME = 0.9;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Afspiller sangklip fra Spotify, lokale filer eller "manuel" (kun nedtælling).
 * - Sangen forudindlæses lydløst, når spørgsmålet vises (prime), så 1-sekunds-klip starter med det samme.
 * - Klippets nedtælling starter først, når lyden faktisk kører.
 */
export function useMusic(source: Settings['musicSource'], onState: (s: { playing: boolean; seconds: number }) => void) {
  const [status, setStatus] = useState<MusicStatus>({ playing: false, seconds: 0, startedAt: null, error: '', source, primed: false });
  const audio = useRef<HTMLAudioElement | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const token = useRef(0);
  const priming = useRef<Promise<void> | null>(null);
  const primedKey = useRef<string | null>(null);
  const cb = useRef(onState);
  cb.current = onState;
  const [, force] = useState(0);

  useEffect(() => spotifyPlayer.subscribe(() => force((n) => n + 1)) as () => void, []);
  useEffect(() => {
    if (source === 'spotify') spotifyPlayer.init();
  }, [source]);
  useEffect(() => () => void stop(), []);

  const set = (s: Partial<MusicStatus>) => setStatus((old) => ({ ...old, ...s, source }));
  const keyOf = (song: Song) => `${song.id}:${song.startMs ?? 0}`;

  function clearTimer() {
    if (stopTimer.current) clearTimeout(stopTimer.current);
    stopTimer.current = null;
  }

  async function stop() {
    token.current++;
    clearTimer();
    audio.current?.pause();
    if (source === 'spotify' && spotifyPlayer.player) await spotifyPlayer.player.pause().catch(() => {});
    set({ playing: false, startedAt: null });
    cb.current({ playing: false, seconds: 0 });
  }

  /** Venter til Spotify-afspilleren faktisk er kommet i gang fra startpositionen (lyd kører). */
  async function waitForAudio(startMs: number, timeoutMs = 3000) {
    const t0 = performance.now();
    while (performance.now() - t0 < timeoutMs) {
      const s = await spotifyPlayer.player?.getCurrentState?.().catch(() => null);
      if (s && !s.paused && s.position >= startMs + 120) return s.position - startMs;
      await sleep(40);
    }
    return 0;
  }

  /** Indlæser sangen lydløst, så den er klar til et præcist klip. Kaldes når et musikspørgsmål vises. */
  async function prime(song: Song) {
    const key = keyOf(song);
    if (primedKey.current === key || priming.current) return;
    const startMs = song.startMs ?? 0;
    const job = (async () => {
      try {
        if (source === 'local' && song.localFile) {
          if (!audio.current) audio.current = new Audio();
          const a = audio.current;
          a.preload = 'auto';
          a.src = `/music/${encodeURIComponent(song.localFile)}`;
          await new Promise<void>((res) => {
            a.onloadedmetadata = () => res();
            a.onerror = () => res();
            a.load();
          });
          a.currentTime = startMs / 1000;
          primedKey.current = key;
        } else if (source === 'spotify' && spotifyPlayer.status === 'ready' && spotifyPlayer.deviceId) {
          const uri = await resolveSongUri(song);
          if (!uri) return;
          const p = spotifyPlayer.player;
          await p.setVolume(0);
          const waiting = spotifyPlayer.waitForPlaying(uri);
          await spotifyApi(`/me/player/play?device_id=${spotifyPlayer.deviceId}`, 'PUT', { uris: [uri], position_ms: startMs });
          await waiting;
          await waitForAudio(startMs, 2000);
          await p.pause();
          await p.seek(startMs);
          primedKey.current = key;
        }
        set({ primed: primedKey.current === key });
      } catch {
        primedKey.current = null;
      } finally {
        await spotifyPlayer.player?.setVolume?.(VOLUME).catch(() => {});
        priming.current = null;
      }
    })();
    priming.current = job;
    await job;
  }

  /** seconds = 0 betyder spil videre (hele sangen) */
  async function play(song: Song, seconds: number, fromMs?: number) {
    // Skal ske synkront i klikket – ellers blokerer browseren lyden ved første klik
    if (source === 'spotify') spotifyPlayer.activate();
    if (priming.current) await priming.current;
    clearTimer();
    const my = ++token.current;
    const startMs = fromMs ?? song.startMs ?? 0;
    const key = keyOf(song);
    set({ error: '' });
    try {
      let lag = 0;
      if (source === 'local') {
        if (!song.localFile) throw new Error('Sangen har ingen lokal fil (vælg en under Musikindstillinger)');
        if (!audio.current) audio.current = new Audio();
        const a = audio.current;
        const src = `/music/${encodeURIComponent(song.localFile)}`;
        if (!a.src.endsWith(src) || a.readyState < 1) {
          a.src = src;
          await new Promise<void>((res, rej) => {
            a.onloadedmetadata = () => res();
            a.onerror = () => rej(new Error('Kunne ikke indlæse lydfilen'));
            a.load();
          });
        }
        a.currentTime = startMs / 1000;
        await a.play();
      } else if (source === 'spotify') {
        if (spotifyPlayer.status !== 'ready' || !spotifyPlayer.deviceId) throw new Error(spotifyPlayer.error || 'Spotify-afspilleren er ikke klar endnu');
        const p = spotifyPlayer.player;
        await p.setVolume(VOLUME).catch(() => {});
        if (primedKey.current === key) {
          // Sangen er allerede indlæst – start direkte fra positionen
          await p.seek(startMs);
          await p.resume();
        } else {
          const uri = await resolveSongUri(song);
          if (!uri) throw new Error(`Fandt ikke "${song.title}" på Spotify`);
          const waiting = spotifyPlayer.waitForPlaying(uri);
          await spotifyApi(`/me/player/play?device_id=${spotifyPlayer.deviceId}`, 'PUT', { uris: [uri], position_ms: startMs });
          await waiting;
          primedKey.current = key;
        }
        lag = await waitForAudio(startMs);
      }
      if (my !== token.current) return;
      set({ playing: true, seconds, startedAt: Date.now() });
      cb.current({ playing: true, seconds });
      if (seconds > 0) {
        // Træk den tid fra, der allerede er spillet, mens vi ventede på lyden
        stopTimer.current = setTimeout(() => {
          if (my === token.current) stop();
        }, Math.max(150, seconds * 1000 - lag));
      }
    } catch (e: any) {
      set({ playing: false, error: e.message });
      cb.current({ playing: false, seconds: 0 });
    }
  }

  return {
    status,
    play,
    stop,
    prime,
    spotifyStatus: spotifyPlayer.status,
    spotifyError: spotifyPlayer.error,
    retrySpotify: () => {
      spotifyPlayer.status = 'off';
      spotifyPlayer.init();
    },
  };
}
