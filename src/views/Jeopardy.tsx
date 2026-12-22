import { useEffect, useState } from 'react';
import { useGame } from '../lib/socket';
import { navigate } from '../components/common';
import { JeoColumnPicker } from '../components/JeoColumnPicker';
import { DEFAULT_JEO_COLUMNS } from '../../shared/jeopardy';

/** Jeopardy: vælg kolonnerne, byg tavlen, og redigér felterne i quizmaster før start. Eller start en gemt quiz. */
export default function Jeopardy() {
  const { view, send } = useGame('qm');
  const [keys, setKeys] = useState<string[]>(DEFAULT_JEO_COLUMNS);
  const [saved, setSaved] = useState<{ id: string; name: string; savedAt: number }[]>([]);
  useEffect(() => {
    document.title = 'QUIZ MASTERS – Jeopardy';
    fetch('/api/quizzes').then((r) => r.json()).then(setSaved).catch(() => setSaved([]));
  }, []);

  const confirmReplace = () => !view?.state.gameId || view.state.phase === 'winner' || confirm('Der er et spil i gang. Vil du starte en ny tavle i stedet? (Det gamle spil overskrives)');

  const build = async () => {
    if (!confirmReplace()) return;
    await send('game:new', { mode: 'free', plan: [{ categoryId: 'jeopardy', jeoColumns: keys }] });
    navigate('/qm');
  };

  const start = async (id: string) => {
    if (!confirmReplace()) return;
    await send('quiz:load', { id });
    navigate('/qm');
  };

  return (
    <div className="page setup-page">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>🎯 Jeopardy</h1>
      </header>

      <section className="panel">
        <h3>Vælg kolonnerne</h3>
        <JeoColumnPicker value={keys} onChange={setKeys} />
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn gold big" disabled={keys.length === 0} onClick={build}>Byg tavlen og redigér i quizmaster ▶</button>
        </div>
      </section>

      <section className="panel">
        <h3>Gemte quizzer</h3>
        {saved.length === 0 && <p className="muted">Ingen gemte quizzer endnu. Gem en tavle i quizmaster med 💾, eller importér en fil i menuen.</p>}
        <div className="m-grid">
          {saved.map((qz) => (
            <div key={qz.id} className="m-card" style={{ '--c': '#ffd84d' } as any}>
              <span className="m-icon">🎯</span>
              <b>{qz.name}</b>
              <small>Gemt {new Date(qz.savedAt).toLocaleDateString('da-DK')}</small>
              <div className="row">
                <button className="btn sm gold" onClick={() => start(qz.id)}>Åbn</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
