import { useEffect, useRef, useState } from 'react';
import type { ClipState, Media } from '../../shared/types';

export const isClip = (m?: Media) => !!m && (m.kind === 'video' || m.kind === 'audio' || m.kind === 'youtube');

/** Finder YouTube-video-ID i et link (watch, youtu.be, shorts, embed) eller et rent ID. */
export function youtubeId(src: string): string | null {
  const s = src.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export const clipLabel = (m: Media) => {
  const span = m.start || m.end ? ` (${m.start ?? 0}s${m.end ? `–${m.end}s` : ''})` : '';
  return (m.kind === 'youtube' ? 'YouTube-klip' : m.kind === 'audio' ? 'Lydklip' : 'Videoklip') + span;
};

/**
 * Afspiller filmklip på TV'et. Quizmaster styrer afspilningen via clip.seq/clip.playing.
 * Klippet starter ved media.start og stopper ved media.end (sekunder).
 */
export function ClipPlayer({ media, clip, volume = 0.9 }: { media: Media; clip: ClipState; volume?: number }) {
  const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [started, setStarted] = useState(false);
  // Klippet er slut: skærmen gøres sort, så browserens ↺-knap ikke vises
  const [done, setDone] = useState(false);
  const start = media.start ?? 0;
  const frame = useRef<HTMLIFrameElement>(null);

  // Lydstyrken følger Quizmaster-skyderen live – også for YouTube-klip (via YouTubes afspiller-API)
  const postVolume = () => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [Math.round(volume * 100)] }), '*');
  useEffect(() => {
    const el = ref.current;
    if (el) el.volume = volume;
    postVolume();
  }, [volume]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (clip.playing) {
      setDone(false);
      el.currentTime = start;
      el.muted = false;
      setMuted(false);
      el.play().catch(() => {
        // Browseren tillader ikke lyd før der er klikket på TV-vinduet – afspil uden lyd
        el.muted = true;
        setMuted(true);
        el.play().catch(() => {});
      });
    } else el.pause();
  }, [clip.seq, clip.playing]);

  // YouTube har ingen videoelement at følge. Slutningen regnes ud fra klippets længde, og tiden starter, når iframe'en er indlæst.
  const endTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    setDone(false);
    return () => clearTimeout(endTimer.current);
  }, [clip.seq, clip.playing]);
  const startEndTimer = () => {
    if (!media.end) return;
    clearTimeout(endTimer.current);
    // Et halvt sekund før slut, så YouTubes slutskærm aldrig når at vises
    endTimer.current = setTimeout(() => setDone(true), Math.max(0, media.end - start) * 1000 - 500);
  };

  const onTime = () => {
    const el = ref.current;
    if (el && media.end && el.currentTime >= media.end) {
      el.pause();
      setDone(true);
    }
  };
  const common = {
    ref,
    src: media.src,
    preload: 'auto' as const,
    playsInline: true,
    onTimeUpdate: onTime,
    onEnded: () => setDone(true),
    onPlay: () => {
      setPlaying(true);
      setStarted(true);
    },
    onPause: () => setPlaying(false),
    onLoadedMetadata: () => {
      if (ref.current && !clip.playing) ref.current.currentTime = start;
    },
  };

  if (media.kind === 'youtube') {
    const id = youtubeId(media.src);
    if (!id) return <div className="clip-box">⚠ Ugyldigt YouTube-link</div>;
    if (!clip.playing) return <div className="clip-box"><span>🎬</span><b>Klippet starter om lidt…</b></div>;
    const params = new URLSearchParams({ autoplay: '1', controls: '0', rel: '0', modestbranding: '1', playsinline: '1', enablejsapi: '1', start: String(Math.floor(start)) });
    if (media.end) params.set('end', String(Math.floor(media.end)));
    // Browseren stopper autoplay med lyd, hvis TV-vinduet ikke har fået et klik endnu. Så starter klippet uden lyd i stedet for at vise YouTubes play-knap.
    const hasClick = typeof navigator !== 'undefined' && !!(navigator as any).userActivation?.hasBeenActive;
    params.set('mute', hasClick ? '0' : '1');
    // Beskåret, så YouTubes titel og logoer (som kan afsløre svaret) ikke ses
    return (
      <div className="clip-yt">
      <iframe
        ref={frame}
        onLoad={() => {
          postVolume();
          startEndTimer();
        }}
        key={clip.seq}
        src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
        allow="autoplay; encrypted-media; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        title="Filmklip"
      />
      {/* YouTubes slutskærm (med ↺) må ikke ses på TV'et */}
      {done && <div className="clip-black" />}
      </div>
    );
  }

  if (media.kind === 'audio') {
    return (
      <div className="clip-audio">
        <audio {...common} />
        <div className={`eq ${playing ? 'on' : ''}`}>{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 0.07) % 0.9}s` }} />)}</div>
        <b>🔊 Lydklip</b>
        {muted && <small className="clip-muted">Klik på TV-skærmen én gang for at tillade lyd</small>}
      </div>
    );
  }

  return (
    <div className="clip-wrap">
      <video {...common} className="clip-video" />
      {done && <div className="clip-black" />}
      {!started && <div className="clip-box clip-cover"><span>🎬</span><b>Klippet starter om lidt…</b></div>}
      {muted && <small className="clip-muted">🔇 Klik på TV-skærmen én gang for at tillade lyd</small>}
    </div>
  );
}
