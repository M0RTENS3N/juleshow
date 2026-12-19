import { useEffect, useRef } from 'react';
import type { ClientView, FxType } from '../../shared/types';

// Lydfiler ligger i public/sounds/sfx_<type>.mp3 (eller .wav). Mangler en fil, springes lyden bare over.
const cache = new Map<string, HTMLAudioElement>();

export function playSfx(type: FxType | 'tick', volume = 0.8) {
  const name = `sfx_${type === 'reveal' ? 'correct' : type}`;
  let base = cache.get(name);
  if (!base) {
    base = new Audio(`/sounds/${name}.mp3`);
    base.preload = 'auto';
    // Findes der ingen .mp3, prøves .wav – findes heller ingen, springes lyden over
    base.onerror = () => {
      if (base!.src.endsWith('.mp3')) base!.src = `/sounds/${name}.wav`;
    };
    cache.set(name, base);
  }
  const a = base.cloneNode(true) as HTMLAudioElement;
  a.volume = Math.max(0, Math.min(1, volume));
  a.play().catch(() => {});
}

/** Afspiller lydeffekter, når serveren sender en ny fx-hændelse. */
export function useSfx(view: ClientView | null) {
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!view) return;
    const { fx } = view.state;
    const s = view.settings;
    if (last.current === null) {
      last.current = fx.seq; // ingen lyd ved første indlæsning/genindlæsning
      return;
    }
    if (fx.seq === last.current) return;
    last.current = fx.seq;
    const out = s.sfxOutput;
    if (!s.sfxEnabled || !fx.type) return;
    if (out !== 'both' && out !== view.role) return;
    playSfx(fx.type, s.sfxVolume);
  }, [view]);
}
