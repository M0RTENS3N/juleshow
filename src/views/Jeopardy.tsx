import { useEffect, useState } from 'react';
import { useGame } from '../lib/socket';
import { navigate } from '../components/common';
import { JeoColumnPicker } from '../components/JeoColumnPicker';
import { DEFAULT_JEO_COLUMNS } from '../../shared/jeopardy';
import { ALL_TEAM_IDS, type TeamId } from '../../shared/types';

type TeamRow = { name: string; players: string };
type SavedQuiz = { id: string; name: string; savedAt: number; teams?: { name: string; players: string[] }[] };

const toRows = (teams: { name: string; players: string[] }[]): TeamRow[] => teams.map((t) => ({ name: t.name, players: t.players.join(', ') }));
const toPayload = (rows: TeamRow[]) => rows.map((t) => ({ name: t.name, players: t.players.split(',').map((x) => x.trim()).filter(Boolean) }));

/** Hold: 2 til 6, navne og spillere (spillere adskilt med komma) */
function TeamsEditor({ teams, onChange }: { teams: TeamRow[]; onChange: (t: TeamRow[]) => void }) {
  return (
    <>
      <div className="row wrap" style={{ marginBottom: 12 }}>
        <button className="btn sm" disabled={teams.length <= 2} onClick={() => onChange(teams.slice(0, -1))}>– Fjern hold</button>
        <button className="btn sm gold" disabled={teams.length >= 6} onClick={() => onChange([...teams, { name: 'Hold ' + (teams.length + 1), players: '' }])}>+ Tilføj hold</button>
      </div>
      <div className="teams-grid">
        {teams.map((t, i) => (
          <div key={i} className={`team-box ${ALL_TEAM_IDS[i] as TeamId}`} style={{ padding: 12, borderRadius: 14 }}>
            <label style={{ display: 'block' }}>Holdnavn
              <input className="search" style={{ width: '100%' }} value={t.name} onChange={(e) => onChange(teams.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            </label>
            <label style={{ display: 'block', marginTop: 8 }}>Spillere (valgfrit, adskilt med komma)
              <input className="search" style={{ width: '100%' }} value={t.players} placeholder="Anna, Bo, Carl" onChange={(e) => onChange(teams.map((x, j) => (j === i ? { ...x, players: e.target.value } : x)))} />
            </label>
          </div>
        ))}
      </div>
    </>
  );
}

/** Jeopardy: vælg kolonnerne, byg tavlen, og redigér felterne i quizmaster før start. Eller start en gemt quiz. */
export default function Jeopardy() {
  const { view, send } = useGame('qm');
  const [keys, setKeys] = useState<string[]>(DEFAULT_JEO_COLUMNS);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  useEffect(() => {
    if (teams.length || !view) return;
    const d = view.settings.defaultTeamNames;
    setTeams(ALL_TEAM_IDS.slice(0, 2).map((t) => ({ name: d[t], players: '' })));
  }, [view]);
  const [saved, setSaved] = useState<SavedQuiz[]>([]);
  // Den gemte quiz hvis hold der redigeres lige nu
  const [editId, setEditId] = useState<string | null>(null);
  const [editTeams, setEditTeams] = useState<TeamRow[]>([]);
  useEffect(() => {
    document.title = 'QUIZ MASTERS – Jeopardy';
    fetch('/api/quizzes').then((r) => r.json()).then(setSaved).catch(() => setSaved([]));
  }, []);

  const confirmReplace = () => !view?.state.gameId || view.state.phase === 'winner' || confirm('Der er et spil i gang. Vil du starte en ny tavle i stedet? (Det gamle spil overskrives)');

  const build = async () => {
    if (!confirmReplace()) return;
    await send('game:new', { mode: 'free', teams: toPayload(teams), plan: [{ categoryId: 'jeopardy', jeoColumns: keys }] });
    navigate('/qm');
  };

  const start = async (id: string) => {
    if (!confirmReplace()) return;
    await send('quiz:load', { id });
    navigate('/qm');
  };

  const startEdit = (qz: SavedQuiz) => {
    setEditId(qz.id);
    // Ældre quizzer har ingen hold gemt, så der startes med to standardhold
    setEditTeams(qz.teams ? toRows(qz.teams) : ALL_TEAM_IDS.slice(0, 2).map((t) => ({ name: view?.settings.defaultTeamNames[t] ?? 'Hold', players: '' })));
  };

  const saveTeams = async (id: string) => {
    const payload = toPayload(editTeams);
    await send('quiz:teams', { id, teams: payload });
    setSaved(saved.map((x) => (x.id === id ? { ...x, teams: payload } : x)));
    setEditId(null);
  };

  return (
    <div className="page setup-page">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>🎯 Jeopardy</h1>
      </header>

      <section className="panel">
        <h3>Hold ({teams.length})</h3>
        <TeamsEditor teams={teams} onChange={setTeams} />
      </section>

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
              <small>Gemt {new Date(qz.savedAt).toLocaleDateString('da-DK')}{qz.teams ? ` · ${qz.teams.length} hold` : ''}</small>
              <div className="row">
                <button className="btn sm gold" onClick={() => start(qz.id)}>Åbn</button>
                <button className="btn sm" onClick={() => (editId === qz.id ? setEditId(null) : startEdit(qz))}>{editId === qz.id ? 'Luk' : '✏️ Hold'}</button>
              </div>
              {editId === qz.id && (
                <div style={{ width: '100%', marginTop: 10 }}>
                  <TeamsEditor teams={editTeams} onChange={setEditTeams} />
                  <div className="row" style={{ marginTop: 10 }}>
                    <button className="btn sm gold" onClick={() => saveTeams(qz.id)}>Gem hold</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
