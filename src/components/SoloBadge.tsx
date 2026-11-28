import { useLayoutEffect, useRef, useState } from 'react';

/**
 * SOLO-skilt et tilfældigt sted på TV'et – men aldrig oven i tekst.
 * Serveren giver et tilfældigt frø (x, y i 0–100). TV'et måler selv, hvor spørgsmålskortet,
 * overskriften og pointtavlen er, og placerer skiltet i et frit område.
 */
export function SoloBadge({ seed }: { seed: { x: number; y: number } }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current;
      if (!el) return;
      const W = window.innerWidth;
      const H = window.innerHeight;
      const bw = el.offsetWidth * 1.15; // lidt luft til vippe-animationen
      const bh = el.offsetHeight * 1.4;
      const gap = H * 0.015;
      const rect = (sel: string) => document.querySelector(sel)?.getBoundingClientRect() ?? null;
      // Alt med tekst, skiltet ikke må dække
      const blockers = ['.tv-top', '.qcard', '.scoreboard', '.turn-banner', '.jeo-active', '.buzz-banner', '.sound-hint', '.board-strip']
        .flatMap((sel) => Array.from(document.querySelectorAll(sel)).map((n) => n.getBoundingClientRect()))
        .filter((r) => r.width > 0 && r.height > 0);
      const header = rect('.tv-top');
      const card = rect('.qcard');
      const board = rect('.scoreboard');
      const topMin = (header?.bottom ?? H * 0.1) + gap;
      const bottomMax = (board?.top ?? H * 0.85) - gap;
      const fx = seed.x / 100;
      const fy = seed.y / 100;

      // Mulige frie bånd: over kortet, under kortet, til venstre og højre for kortet
      const zones: { x0: number; x1: number; y0: number; y1: number }[] = [];
      if (card) {
        zones.push({ x0: 0, x1: W, y0: topMin, y1: card.top - gap });
        zones.push({ x0: 0, x1: W, y0: card.bottom + gap, y1: bottomMax });
        zones.push({ x0: 0, x1: card.left - gap, y0: topMin, y1: bottomMax });
        zones.push({ x0: card.right + gap, x1: W, y0: topMin, y1: bottomMax });
      } else zones.push({ x0: 0, x1: W, y0: topMin, y1: bottomMax });

      const fits = zones.filter((z) => z.x1 - z.x0 >= bw && z.y1 - z.y0 >= bh);
      const overlaps = (l: number, t: number) =>
        blockers.some((r) => l < r.right && l + bw > r.left && t < r.bottom && t + bh > r.top);
      // Frøet afgør, hvilket frit bånd og hvor i båndet – prøv flere kandidater
      const order = fits.length ? [...fits.slice(Math.floor(fy * fits.length)), ...fits] : [];
      for (const z of order) {
        for (let i = 0; i < 8; i++) {
          const kx = (fx + i * 0.37) % 1;
          const ky = (fy + i * 0.53) % 1;
          const left = z.x0 + kx * (z.x1 - z.x0 - bw);
          const top = z.y0 + ky * (z.y1 - z.y0 - bh);
          if (!overlaps(left, top)) return setPos({ left, top });
        }
      }
      // Ingen plads: læg skiltet helt ude i hjørnet over kortet
      setPos({ left: fx < 0.5 ? W * 0.02 : W - bw - W * 0.02, top: topMin });
    };
    place();
    // Kortet animerer ind – placér igen, når det har fundet sin plads
    const t1 = setTimeout(place, 800);
    window.addEventListener('resize', place);
    return () => {
      clearTimeout(t1);
      window.removeEventListener('resize', place);
    };
  }, [seed.x, seed.y]);

  return (
    <div ref={ref} className="solo-badge" style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: -9999 }}>
      SOLO
    </div>
  );
}
