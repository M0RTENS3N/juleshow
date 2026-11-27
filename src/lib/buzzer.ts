import { useEffect, useRef, useState } from 'react';
import type { BuzzerMapping, TeamId } from '../../shared/types';

export type RawInput =
  | { source: 'keyboard'; code: string }
  | { source: 'gamepad'; index: number; button: number; name: string }
  | { source: 'hid'; vendorId: number; productId: number; signature: string; name: string };

const hex = (d: DataView) => Array.from(new Uint8Array(d.buffer, d.byteOffset, d.byteLength)).map((b) => b.toString(16).padStart(2, '0')).join('');

export const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
};

export function teamForInput(input: RawInput, map: BuzzerMapping): TeamId | null {
  for (const team of ['red', 'blue'] as TeamId[]) {
    if (input.source === 'keyboard' && map.keyboard[team]?.includes(input.code)) return team;
    if (input.source === 'gamepad') {
      const g = map.gamepad[team];
      if (g && g.index === input.index && g.button === input.button) return team;
    }
    if (input.source === 'hid') {
      const h = map.hid[team];
      if (h && h.vendorId === input.vendorId && h.productId === input.productId && h.signature === input.signature) return team;
    }
  }
  return null;
}

export const hidSupported = () => typeof navigator !== 'undefined' && 'hid' in navigator;

/** Lytter på tastatur, gamepads (mange USB-buzzere er gamepads) og WebHID-enheder. */
export function useBuzzerInputs(onInput: (input: RawInput) => void, enabled = true) {
  const cb = useRef(onInput);
  cb.current = onInput;
  const [hidDevices, setHidDevices] = useState<string[]>([]);
  const [gamepads, setGamepads] = useState<string[]>([]);

  // Tastatur
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      cb.current({ source: 'keyboard', code: e.code });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);

  // Gamepad API
  useEffect(() => {
    if (!enabled || !('getGamepads' in navigator)) return;
    const prev = new Map<string, boolean>();
    let raf = 0;
    const loop = () => {
      const pads = navigator.getGamepads();
      const names: string[] = [];
      for (const pad of pads) {
        if (!pad) continue;
        names.push(pad.id);
        pad.buttons.forEach((b, i) => {
          const key = `${pad.index}:${i}`;
          const down = b.pressed || b.value > 0.5;
          if (down && !prev.get(key)) cb.current({ source: 'gamepad', index: pad.index, button: i, name: pad.id });
          prev.set(key, down);
        });
      }
      setGamepads((old) => (old.join() === names.join() ? old : names));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);

  // WebHID: åbner enheder, som brugeren tidligere har givet adgang til
  useEffect(() => {
    if (!enabled || !hidSupported()) return;
    const hid = (navigator as any).hid;
    const attached = new Set<any>();
    const last = new Map<any, string>();
    const onReport = (e: any) => {
      const sig = `${e.reportId}:${hex(e.data)}`;
      if (last.get(e.device) === sig) return;
      last.set(e.device, sig);
      cb.current({ source: 'hid', vendorId: e.device.vendorId, productId: e.device.productId, signature: sig, name: e.device.productName });
    };
    const attach = async () => {
      const devices: any[] = await hid.getDevices();
      for (const d of devices) {
        if (attached.has(d)) continue;
        try {
          if (!d.opened) await d.open();
          d.addEventListener('inputreport', onReport);
          attached.add(d);
        } catch (err) {
          console.warn('Kunne ikke åbne HID-enhed', err);
        }
      }
      setHidDevices([...attached].map((d) => d.productName || `HID ${d.vendorId}:${d.productId}`));
    };
    attach();
    const onConnect = () => attach();
    const onDisconnect = (e: any) => {
      attached.delete(e.device);
      setHidDevices([...attached].map((d) => d.productName));
    };
    hid.addEventListener('connect', onConnect);
    hid.addEventListener('disconnect', onDisconnect);
    window.addEventListener('juleshow-hid-changed', onConnect);
    return () => {
      hid.removeEventListener('connect', onConnect);
      hid.removeEventListener('disconnect', onDisconnect);
      window.removeEventListener('juleshow-hid-changed', onConnect);
      for (const d of attached) d.removeEventListener('inputreport', onReport);
    };
  }, [enabled]);

  return { hidDevices, gamepads };
}

export async function requestHidDevice() {
  if (!hidSupported()) throw new Error('WebHID understøttes ikke i denne browser. Brug Chrome eller Edge.');
  await (navigator as any).hid.requestDevice({ filters: [] });
  window.dispatchEvent(new Event('juleshow-hid-changed'));
}
