import { useEffect, useMemo, useRef, useState } from 'react';
import type { CategoryDef, ClientView, TeamId } from '../../shared/types';
import { ALL_TEAM_IDS, TEAM_KEYS } from '../../shared/types';
import { categoryById } from '../../shared/categories';
import type { Send } from '../lib/socket';

export function navigate(path: string) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function Snow({ count = 70 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        size: 2 + Math.random() * 5,
        delay: -Math.random() * 20,
        dur: 10 + Math.random() * 14,
        drift: (Math.random() - 0.5) * 80,
        o: 0.3 + Math.random() * 0.6,
        key: i,
      })),
    [count],
  );
  return (
    <div className="snow" aria-hidden>
      {flakes.map((f) => (
        <span
          key={f.key}
          style={{
            left: `${f.left}%`, width: f.size, height: f.size, opacity: f.o,
            animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`,
            ['--drift' as any]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

export function Lights() {
  return (
    <div className="lights" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 4) * 0.4}s` }} />)}
    </div>
  );
}

export function CountdownRing({ seconds, total, size = 120 }: { seconds: number; total: number; size?: number }) {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const frac = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0;
  const urgent = seconds <= 5;
  return (
    <div className={`ring ${urgent && seconds > 0 ? 'urgent' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <span style={{ fontSize: size * 0.36 }}>{Math.ceil(seconds)}</span>
    </div>
  );
}

/** Animeret tal, der tæller op/ned når pointene ændres. */
export function AnimatedNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 700);
      const v = Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3)));
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value]);
  return <>{shown}</>;
}

export function catOf(view: ClientView | null, id?: string): CategoryDef | undefined {
  return id ? view?.categories.find((c) => c.id === id) ?? categoryById(id) : undefined;
}

export const teamColor = (t: TeamId) => (t === 'red' ? 'var(--red)' : 'var(--blue)');

const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
};

/**
 * Tastaturgenveje for quizmaster. Buzzeren er fysisk og batteridrevet, så quizmaster
 * registrerer selv vinderen: R = Hold Rød, B = Hold Blå, ESC = nulstil, SPACE = nedtælling,
 * V = vis/skjul spørgsmålet på TV.
 */
export function useShortcuts(send: Send) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      const byKey = (Object.keys(TEAM_KEYS) as TeamId[]).find((t) => e.code === 'Key' + TEAM_KEYS[t]);
      const byDigit = /^Digit[1-6]$/.test(e.code) ? ALL_TEAM_IDS[Number(e.code.slice(5)) - 1] : undefined;
      if (byKey || byDigit) send('buzz', { team: byKey ?? byDigit });
      else if (e.code === 'Escape') send('buzzer:reset');
      else if (e.code === 'KeyV') send('q:show');
      else if (e.code === 'Space') {
        (document.activeElement as HTMLElement | null)?.blur?.();
        send('timer:toggle');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [send]);
}

export function useNow(intervalMs = 250) {
  const [n, setN] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setN(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return n;
}
