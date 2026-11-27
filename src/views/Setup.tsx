import { useEffect, useState } from 'react';
import type { CategoryId, Settings, TeamId } from '../../shared/types';
import { TEAM_IDS } from '../../shared/types';
import { api, useGame } from '../lib/socket';
import { navigate } from '../components/common';

interface PlanItem {
  categoryId: CategoryId;
  count: number;
  on: boolean;
}

export default function Setup() {
  const mode = new URLSearchParams(location.search).get('mode') === 'free' ? 'free' : 'full';
  const { view, send } = useGame('qm');
  const [teams, setTeams] = useState<Record<TeamId, { name: string; players: string }>>({ red: { name: '', players: '' }, blue: { name: '', players: '' } });
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [difficulty, setDifficulty] = useState<Settings['difficulty']>('mixed');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/api/categories/stats').then(setStats);
  }, []);

  useEffect(() => {
    if (!view || plan.length) return;
    const s = view.settings;
    setTeams({
      red: { name: s.defaultTeamNames.red, players: view.state.teams.red.players.join(', ') },
      blue: { name: s.defaultTeamNames.blue, players: view.state.teams.blue.players.join(', ') },
    });
    setDifficulty(s.difficulty);
    const order = mode === 'full' ? s.categoryOrder : view.categories.map((c) => c.id).filter((c) => c !== 'udfordring');
    setPlan(order.map((id) => ({ categoryId: id, count: s.categories[id]?.count ?? 8, on: mode === 'full' })));
  }, [view]);

  if (!view) return <div className="page"><p>Forbinder…</p></div>;

  const move = (i: number, d: number) => {
    const p = [...plan];
    const j = i + d;
    if (j < 0 || j >= p.length) return;
    [p[i], p[j]] = [p[j], p[i]];
    setPlan(p);
  };
  const chosen = plan.filter((p) => p.on);
  const totalQ = chosen.reduce((a, p) => a + p.count, 0);

  const start = async () => {
    if (view.state.gameId && view.state.phase !== 'winner' && !confirm('Der er et igangværende spil. Vil du starte et nyt? (Det gamle spil og dets point overskrives)')) return;
    setBusy(true);
    const ok = await send('game:new', {
      mode,
      difficulty,
      teams: Object.fromEntries(TEAM_IDS.map((t) => [t, { name: teams[t].name, players: teams[t].players.split(',').map((x) => x.trim()).filter(Boolean) }])),
      plan: chosen.map(({ categoryId, count }) => ({ categoryId, count })),
    });
    setBusy(false);
    if (ok) navigate('/qm');
    else alert('Kunne ikke starte spillet – er serveren forbundet?');
  };

  return (
    <div className="page">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>{mode === 'full' ? '🎄 Fuldt spil' : '🎯 Fri spiltilstand'}</h1>
      </header>

      <section className="panel">
        <h3>Hold</h3>
        <div className="team-setup">
          {TEAM_IDS.map((t) => (
            <div key={t} className={`team-box ${t}`}>
              <label>Holdnavn<input value={teams[t].name} onChange={(e) => setTeams({ ...teams, [t]: { ...teams[t], name: e.target.value } })} /></label>
              <label>Spillere (valgfrit, adskilt med komma)<input value={teams[t].players} placeholder="Anna, Bo, Carl" onChange={(e) => setTeams({ ...teams, [t]: { ...teams[t], players: e.target.value } })} /></label>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>Runder {mode === 'full' ? '(fast rækkefølge – kan justeres)' : '(vælg en eller flere og bestem rækkefølgen)'}</h3>
        <div className="row">
          <label>Sværhedsgrad
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Settings['difficulty'])}>
              <option value="mixed">Blandet (let → svær)</option>
              <option value="easy">Let</option>
              <option value="medium">Middel</option>
              <option value="hard">Svær</option>
            </select>
          </label>
          <span className="muted">{chosen.length} runder · {totalQ} spørgsmål · ca. {Math.round(totalQ * 0.6)} min</span>
        </div>
        <ol className="plan-list">
          {plan.map((p, i) => {
            const c = view.categories.find((x) => x.id === p.categoryId)!;
            return (
              <li key={p.categoryId} className={p.on ? 'on' : ''}>
                <input type="checkbox" checked={p.on} onChange={(e) => setPlan(plan.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} />
                <span className="plan-icon">{c.icon}</span>
                <b>{c.name}</b>
                <small className="muted">{stats[c.id] ?? '…'} i databasen</small>
                <div className="spacer" />
                <label className="inline">Antal
                  <input type="number" min={1} max={50} value={p.count} onChange={(e) => setPlan(plan.map((x, j) => (j === i ? { ...x, count: Math.max(1, +e.target.value) } : x)))} />
                </label>
                <button className="btn sm ghost" onClick={() => move(i, -1)}>▲</button>
                <button className="btn sm ghost" onClick={() => move(i, 1)}>▼</button>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="row">
        <button className="btn gold big" disabled={busy || (mode === 'full' && !chosen.length)} onClick={start}>
          {mode === 'full' ? 'Start JULESHOW ▶' : chosen.length ? 'Start de valgte runder ▶' : 'Gå til lobby ▶'}
        </button>
      </div>
    </div>
  );
}
