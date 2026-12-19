import { useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { ClientView } from '../../shared/types';

export type Send = (type: string, payload?: Record<string, any>) => Promise<boolean>;

export function useGame(role: 'qm' | 'tv' | 'phone') {
  const [view, setView] = useState<ClientView | null>(null);
  const [connected, setConnected] = useState(false);
  const [presence, setPresence] = useState({ qm: 0, tv: 0 });
  const [clockOffset, setClockOffset] = useState(0);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const s = io({ query: { role }, reconnection: true, reconnectionDelay: 500, reconnectionDelayMax: 3000 });
    socketRef.current = s;
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('view', (v: ClientView) => {
      setView(v);
      setClockOffset(v.serverTime - Date.now());
    });
    s.on('presence', setPresence);
    return () => {
      s.disconnect();
    };
  }, [role]);

  const send: Send = useMemo(
    () => (type, payload = {}) =>
      new Promise((resolve) => {
        const s = socketRef.current;
        if (!s?.connected) return resolve(false);
        s.timeout(4000).emit('action', { type, payload }, (err: unknown, ok: boolean) => resolve(!err && ok));
      }),
    [],
  );

  return { view, connected, presence, send, socket: socketRef, clockOffset };
}

export async function api<T = any>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Fejl ${res.status}`);
  return json as T;
}

export async function uploadFile(file: File): Promise<string> {
  const res = await fetch('/api/upload', { method: 'POST', headers: { 'x-filename': file.name }, body: file });
  const j = await res.json();
  return j.url;
}

/** Sekunder tilbage på nedtællingen, opdateret løbende. */
export function useCountdown(timer: { endsAt: number | null; remaining: number; running: boolean }, offset: number) {
  const [, force] = useState(0);
  useEffect(() => {
    if (!timer.running) return;
    const id = setInterval(() => force((n) => n + 1), 100);
    return () => clearInterval(id);
  }, [timer.running, timer.endsAt]);
  if (timer.running && timer.endsAt) return Math.max(0, (timer.endsAt - (Date.now() + offset)) / 1000);
  return timer.remaining;
}
