import { ALL_TEAM_IDS, type TeamId } from '../../shared/types';

export type TeamRow = { name: string; players: string };

export const toRows = (teams: { name: string; players: string[] }[]): TeamRow[] => teams.map((t) => ({ name: t.name, players: t.players.join(', ') }));
export const toPayload = (rows: TeamRow[]) => rows.map((t) => ({ name: t.name, players: t.players.split(',').map((x) => x.trim()).filter(Boolean) }));

/** Hold: 2 til 6, navne og spillere (spillere adskilt med komma) */
export function TeamsEditor({ teams, onChange }: { teams: TeamRow[]; onChange: (t: TeamRow[]) => void }) {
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
