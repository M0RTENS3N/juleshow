import { useEffect, useRef, useState } from 'react';
import type { Settings, Song } from '../../shared/types';
import { resolveSongUri, spotifyApi, spotifyPlayer } from './spotify';

export interface MusicStatus {
  playing: boolean;
  seconds: number; // længden på det aktuelle klip (0 = hele sangen)
  startedAt: number | null;
  error: string;
  source: Settings['musicSource'];
}

/**
 * Afspiller sangklip fra Spotify, lokale filer eller "manuel" (kun nedtælling).
 * Klippets længde styres her: vi starter afspilning, venter til Spotify melder "spiller",
 * og pauser præcist efter N sekunder.
 */
export function useMusic(source: Settings['musicSource'], onState: (s: { playing: boolean; seconds: number }) => void) {
  const [status, setStatus] = useState<MusicStatus>({ playing: false, seconds: 0, startedAt: null, error: '', source });
  const audio = useRef<HTMLAudioElement | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const token = useRef(0);
  const cb = useRef(onState);
  cb.current = onState;
  const [, force] = useState(0);

  useEffect(() => spotifyPlayer.subscribe(() => force((n) => n + 1)) as () => void, []);
  useEffect(() => {
    if (source === 'spotify') spotifyPlayer.init();
  }, [source]);
  useEffect(() => () => void stop(), []);

  const set = (s: Partial<MusicStatus>) => setStatus((old) => ({ ...old, ...s, source }));

  async function stop() {
    token.current++;
    if (stopTimer.current) clearTimeout(stopTimer.current);
    stopTimer.current = null;
    audio.current?.pause();
    if (source === 'spotify' && spotifyPlayer.player) await spotifyPlayer.player.pause().catch(() => {});
    set({ playing: false, startedAt: null });
    cb.current({ playing: false, seconds: 0 });
  }

  /** seconds = 0 betyder spil videre (hele sangen) */
  async function play(song: Song, seconds: number, fromMs?: number) {
    await stop();
    const my = ++token.current;
    const startMs = fromMs ?? song.startMs ?? 0;
    set({ error: '' });
    try {
      if (source === 'local') {
        if (!song.localFile) throw new Error('Sangen har ingen lokal fil (vælg en under Musikindstillinger)');
        if (!audio.current) audio.current = new Audio();
        const a = audio.current;
        a.src = `/music/${encodeURIComponent(song.localFile)}`;
        await new Promise<void>((res, rej) => {
          a.onloadedmetadata = () => res();
          a.onerror = () => rej(new Error('Kunne ikke indlæse lydfilen'));
          a.load();
        });
        a.currentTime = startMs / 1000;
        await a.play();
      } else if (source === 'spotify') {
        spotifyPlayer.activate();
        if (spotifyPlayer.status !== 'ready' || !spotifyPlayer.deviceId) throw new Error(spotifyPlayer.error || 'Spotify-afspilleren er ikke klar endnu');
        const uri = await resolveSongUri(song);
        if (!uri) throw new Error(`Fandt ikke "${song.title}" på Spotify`);
        const waiting = spotifyPlayer.waitForPlaying(uri);
        await spotifyApi(`/me/player/play?device_id=${spotifyPlayer.deviceId}`, 'PUT', { uris: [uri], position_ms: startMs });
        await waiting;
      }
      if (my !== token.current) return;
      set({ playing: true, seconds, startedAt: Date.now() });
      cb.current({ playing: true, seconds });
      if (seconds > 0) {
        stopTimer.current = setTimeout(() => {
          if (my === token.current) stop();
        }, seconds * 1000);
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
    spotifyStatus: spotifyPlayer.status,
    spotifyError: spotifyPlayer.error,
    retrySpotify: () => {
      spotifyPlayer.status = 'off';
      spotifyPlayer.init();
    },
  };
}
