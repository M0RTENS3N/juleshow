import { useState } from 'react';
import { api } from '../lib/socket';
import { navigate } from '../components/common';

/** Download alle spørgsmål, sange og indstillinger som én JSON-fil – så den kan bruges til udgivelse */
export default function Export() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const download = async () => {
    setBusy(true);
    setMsg('');
    try {
      const [questions, songs, settings] = await Promise.all([
        api<unknown[]>('/api/questions'),
        api<unknown[]>('/api/songs'),
        api<Record<string, unknown>>('/api/settings'),
      ]);
      // Wi-Fi-kodeordet og andre hemmeligheder udelades
      const { wifiPassword: _omit, ...safeSettings } = settings;
      const data = { exportedAt: new Date().toISOString(), questions, songs, settings: safeSettings };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `juleshow-eksport-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg(`Eksporteret: ${questions.length} spørgsmål og ${songs.length} sange.`);
    } catch (e: any) {
      setMsg('Fejl: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>💾 Eksportér alt</h1>
      </header>
      <p className="muted">Downloader spørgsmål, sange og indstillinger som én fil. Wi-Fi-kodeordet er ikke med.</p>
      <button className="btn gold big" disabled={busy} onClick={download}>{busy ? 'Eksporterer…' : '💾 Download eksport'}</button>
      {msg && <p className="muted">{msg}</p>}
    </div>
  );
}
