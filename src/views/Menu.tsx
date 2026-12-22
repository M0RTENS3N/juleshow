import { useEffect, useState } from 'react';
import { useGame } from '../lib/socket';
import { navigate, Snow } from '../components/common';
import { openTV } from './Quizmaster';

type Item = { icon: string; title: string; desc: string; go: () => void; color: string };

export default function Menu() {
  const { view, connected, send } = useGame('qm');
  const [saved, setSaved] = useState<{ id: string; name: string; savedAt: number; keys: string[]; cells: unknown[][] }[]>([]);
  useEffect(() => {
    fetch('/api/quizzes').then((r) => r.json()).then(setSaved).catch(() => setSaved([]));
  }, []);
  useEffect(() => {
    document.title = 'QUIZ MASTERS – Menu';
  }, []);
  const [version, setVersion] = useState('');
  useEffect(() => {
    fetch('/api/version').then((r) => r.json()).then((j) => setVersion(j.version)).catch(() => setVersion('?'));
  }, []);
  const st = view?.state;
  const canResume = !!st?.gameId;
  const s = view?.settings;
  const scores = st?.teamIds?.map((t) => `${st.teams[t].name} ${st.teams[t].score}`).join(' · ') ?? '';

  const games: Item[] = [
    { icon: '🎄', title: 'Start fuldt spil', desc: 'Alle 10 runder i fast rækkefølge – ca. 30–45 min.', go: () => navigate('/setup?mode=full'), color: '#ff4d8d' },
    { icon: '🎯', title: 'Vælg enkelte runder', desc: 'Fri spiltilstand: vælg kategorier, rækkefølge og antal.', go: () => navigate('/setup?mode=free'), color: '#ffb020' },
    { icon: '🔴', title: 'Buzzer Ultimate Quiz', desc: 'Musik og multiple choice – første buzz svarer, og musikken stopper af sig selv.', go: () => navigate('/setup?mode=free&preset=buzz'), color: '#ff3b3b' },
    { icon: '🎧', title: 'Musik-quiz-spil', desc: 'Et helt spil kun med musikquiz – alle sange, dansk, MGP og årtier.', go: () => navigate('/setup?mode=full&preset=musik'), color: '#b06bff' },
    { icon: '🧩', title: 'Jeopardy', desc: 'Én samlet tavle med musik, Året der Gak og film. Du vælger kolonnerne.', go: () => navigate('/setup?mode=free&round=jeopardy'), color: '#3e7bfa' },
    { icon: '🎲', title: 'Brætspil-mode', desc: 'Hver point giver skridt på brættet – chance- og uheldskort undervejs.', go: () => navigate('/setup?mode=free&board=1'), color: '#2fbf71' },
    { icon: '⏯', title: 'Fortsæt tidligere spil', desc: canResume ? scores : 'Intet gemt spil', go: () => canResume && navigate('/qm'), color: '#ffd84d' },
  ];
  const tools: Item[] = [
    { icon: '🎞️', title: 'Klip-valg', desc: 'Start og slut for filmklip – YouTube eller uploadet fil, maks. 5 sekunder.', go: () => navigate('/klip'), color: '#00d2ff' },
    { icon: '📚', title: 'Gennemse spørgsmål', desc: 'Se alle spørgsmål og svar – filtrér på kategori eller søg.', go: () => navigate('/spoergsmaal'), color: '#00e0b0' },
    { icon: '📝', title: 'Spørgsmålseditor', desc: 'Opret, redigér, importér og eksportér spørgsmål.', go: () => navigate('/editor'), color: '#7ad7ff' },
    { icon: '💾', title: 'Eksportér alt', desc: 'Download spørgsmål, sange og indstillinger som én fil.', go: () => navigate('/eksport'), color: '#8f9bff' },
  ];
  const settings: Item[] = [
    { icon: '🎵', title: 'Musikindstillinger', desc: 'Spotify-login, sangliste og lokale lydfiler.', go: () => navigate('/settings?tab=musik'), color: '#ff7ab6' },
    { icon: '🔴', title: 'Buzzer', desc: 'Sådan registrerer quizmaster buzzertryk og genveje.', go: () => navigate('/settings?tab=buzzer'), color: '#ff5d5d' },
    { icon: '🔊', title: 'Lydindstillinger', desc: 'Lydeffekter, lydstyrke og hvor lyden afspilles.', go: () => navigate('/settings?tab=lyd'), color: '#f0a500' },
    { icon: '👥', title: 'Hold- og spilindstillinger', desc: 'Holdnavne, point, tid, sværhedsgrad og rækkefølge.', go: () => navigate('/settings?tab=spil'), color: '#5ee6a0' },
  ];

  const section = (title: string, items: Item[]) => (
    <section className="m-section">
      <h2 className="m-title">{title}</h2>
      <div className="m-grid">
        {items.map((it) => (
          <button
            key={it.title}
            className={`m-card ${it.title.startsWith('Fortsæt') && !canResume ? 'disabled' : ''}`}
            style={{ '--c': it.color } as any}
            onClick={it.go}
          >
            <span className="m-icon">{it.icon}</span>
            <b>{it.title}</b>
            <small>{it.desc}</small>
          </button>
        ))}
      </div>
    </section>
  );

  return (
    <div className={`menu m-root theme-${s?.theme ?? 'jul'}`}>
      {s?.theme !== 'neutral' && <Snow count={50} />}
      <div className="menu-inner m-inner">
        <header className="m-hero">
          <h1 className="m-logo">{s?.showTitle ?? 'QUIZ MASTERS'}</h1>
          <p className="m-tag">Det interaktive gameshow · Quizmaster-kontrol</p>
          <div className="m-status">
            <span className={`m-pill ${connected ? 'ok' : 'bad'}`}>{connected ? '● Server kører' : '● Server ikke fundet – kør "npm start"'}</span>
            <button className="m-tv" onClick={openTV}>📺 Åbn TV-visning</button>
          </div>
        </header>
        {section('🎮 Spil', games)}
        {section('🛠 Værktøjer', tools)}
        <section className="m-section">
            <h2 className="m-title">📚 Gemte quizzer</h2>
            <div className="row wrap" style={{ marginBottom: 12 }}>
              <label className="btn sm gold">
                ⬆ Importér quiz (.json)
                <input type="file" accept="application/json,.json" hidden onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const body = JSON.parse(await file.text());
                    const res = await fetch('/api/quizzes/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
                    if (!res.ok) throw new Error((await res.json()).error ?? 'Fejl');
                    setSaved(await (await fetch('/api/quizzes')).json());
                  } catch (err) {
                    alert('Quizzen kunne ikke importeres: ' + (err instanceof Error ? err.message : 'ukendt fejl'));
                  }
                  e.target.value = '';
                }} />
              </label>
            </div>
            {saved.length === 0 && <p className="muted">Ingen gemte quizzer endnu. Gem en jeopardy-tavle under Jeopardy, eller importér en fil.</p>}
            <div className="m-grid">
              {saved.map((qz) => (
                <div key={qz.id} className="m-card" style={{ '--c': '#ffd84d' } as any}>
                  <span className="m-icon">🎯</span>
                  <b>{qz.name}</b>
                  <small>Gemt {new Date(qz.savedAt).toLocaleDateString('da-DK')}</small>
                  <div className="row">
                    <button className="btn sm" onClick={() => {
                      const blob = new Blob([JSON.stringify(qz, null, 2)], { type: 'application/json' });
                      const a = document.createElement('a');
                      a.href = URL.createObjectURL(blob);
                      a.download = qz.name.replace(/[^\wæøåÆØÅ -]/g, '') + '.quiz.json';
                      a.click();
                      URL.revokeObjectURL(a.href);
                    }}>⬇ Eksportér</button>
                    <button className="btn sm gold" onClick={async () => {
                      if (view?.state.gameId && !confirm('Der er et spil i gang. Vil du starte den gemte quiz i stedet?')) return;
                      await send('quiz:load', { id: qz.id });
                      navigate('/qm');
                    }}>Start</button>
                    <button className="btn sm ghost" onClick={async () => {
                      if (!confirm(`Slet "${qz.name}"?`)) return;
                      await send('quiz:delete', { id: qz.id });
                      setSaved(saved.filter((x) => x.id !== qz.id));
                    }}>Slet</button>
                  </div>
                </div>
              ))}
            </div>
        </section>
        {section('⚙️ Indstillinger', settings)}
        <p className="m-tip">Tip: Åbn TV-visningen, træk vinduet over på fjernsynet og tryk F for fuld skærm.</p>
        <p className="m-tip">QUIZ MASTERS version {version}</p>
      </div>
    </div>
  );
}
