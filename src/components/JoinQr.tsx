import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { api } from '../lib/socket';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

interface JoinInfo {
  url: string;
  wifi: { ssid: string; password: string } | null;
}

/** Wi-Fi-QR-koden, som telefonens kamera kan bruge til at forbinde med det samme */
export function wifiPayload(ssid: string, password: string) {
  const esc = (v: string) => v.replace(/[\\;,:"]/g, (c) => '\\' + c);
  return password ? `WIFI:T:WPA;S:${esc(ssid)};P:${esc(password)};;` : `WIFI:T:nopass;S:${esc(ssid)};;`;
}

function useQr(text: string | null) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!text) {
      setSrc(null);
      return;
    }
    let alive = true;
    QRCode.toDataURL(text, { margin: 1, width: 360, errorCorrectionLevel: 'M' }).then((url) => alive && setSrc(url));
    return () => {
      alive = false;
    };
  }, [text]);
  return src;
}

/** Wi-Fi-QR (hvis indstillet) først, derefter QR-koden til at deltage */
export function JoinQr({ size = 'md' }: { size?: 'md' | 'sm' }) {
  const [info, setInfo] = useState<JoinInfo | null>(null);
  useEffect(() => {
    api<JoinInfo>('/api/join').then(setInfo).catch(() => setInfo(null));
  }, []);
  const joinSrc = useQr(info?.url ?? null);
  const wifiSrc = useQr(info?.wifi ? wifiPayload(info.wifi.ssid, info.wifi.password) : null);
  if (!info) return null;
  return (
    <div className={`join-qr ${size}`}>
      {info.wifi && wifiSrc && (
        <div className="join-item">
          <img src={wifiSrc} alt="Wi-Fi-QR-kode" />
          <div>
            <b>1. Forbind til Wi-Fi</b>
            <small>{info.wifi.ssid}</small>
          </div>
        </div>
      )}
      {joinSrc && (
        <div className="join-item">
          <img src={joinSrc} alt="QR-kode til at deltage" />
          <div>
            <b>{info.wifi ? '2. ' : ''}Scan for at deltage</b>
            <small>{info.url}</small>
          </div>
        </div>
      )}
    </div>
  );
}

/** Søjlediagram over stemmerne på en afstemning. correct markeres grønt, når svaret er afsløret. */
export function PollBars({ options, answers, correct }: { options: string[]; answers: Record<string, number>; correct?: string }) {
  const counts = options.map((_, i) => Object.values(answers).filter((v) => v === i).length);
  const total = Object.keys(answers).length;
  const max = Math.max(1, ...counts);
  return (
    <div className="poll-bars">
      {options.map((o, i) => (
        <div key={o} className={`poll-row ${correct === o ? 'correct' : ''}`}>
          <span className="poll-label">
            {LETTERS[i]} {o}
          </span>
          <div className="poll-track">
            <div className="poll-fill" style={{ width: `${(counts[i] / max) * 100}%` }} />
          </div>
          <b>{counts[i]}</b>
        </div>
      ))}
      <small className="muted">{total} svar</small>
    </div>
  );
}
