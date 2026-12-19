import { useEffect, useState, type FormEvent } from 'react';
import { useGame } from '../lib/socket';
import { TEAM_HEX } from '../../shared/board';
import { TEAM_COLOR_NAME, type TeamId } from '../../shared/types';

const ID_KEY = 'juleshow-phone-id';
const NAME_KEY = 'juleshow-phone-name';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// crypto.randomUUID findes kun i sikre forbindelser (https/localhost), så telefoner på http://192.168.x.x har brug for en reserve
const makeId = () => Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2);

/** Deltagerens telefon: navn, hold, buzzer og afstemning. Kører på /p */
export default function Phone() {
  const { view, connected, send } = useGame('phone');
  const [id] = useState(() => {
    let v = localStorage.getItem(ID_KEY);
    if (!v) {
      v = makeId();
      localStorage.setItem(ID_KEY, v);
    }
    return v;
  });
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  const [joined, setJoined] = useState(() => !!localStorage.getItem(NAME_KEY));

  // Melder sig til igen, hver gang forbindelsen genoprettes (fx efter Wi-Fi-afbrydelse)
  useEffect(() => {
    if (connected && joined) send('phone:join', { id, name: localStorage.getItem(NAME_KEY) ?? name });
  }, [connected, joined]);

  const join = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    localStorage.setItem(NAME_KEY, n);
    setName(n);
    setJoined(true);
  };

  if (!joined) {
    return (
      <div className="phone-page">
        <h1 className="phone-title">🎄 JULESHOW</h1>
        <form className="phone-join" onSubmit={join}>
          <label>
            Dit navn
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoFocus placeholder="Fx Mathias" />
          </label>
          <button className="btn gold" type="submit" disabled={!name.trim()}>Deltag</button>
        </form>
      </div>
    );
  }

  const me = view?.state.players.find((p) => p.id === id);
  if (!view || !connected || !me) {
    return <div className="phone-page"><p className="phone-status">Forbinder…</p></div>;
  }

  const st = view.state;
  const team = me.team;
  const teamColor = team ? TEAM_HEX[team] : '#888';
  const q = view.question;
  const shown = !!q && !q.concealed;
  const poll = st.poll;
  const voting = shown && !!q?.options?.length && poll.open && poll.qid === q?.id;
  const myVote = poll.answers[id];
  const buzzOpen = shown && (st.phase === 'question' || st.phase === 'suddenDeath') && !st.paused;
  const lockedOut = team ? st.buzzer.lockedOut.includes(team) : false;
  const canBuzz = buzzOpen && !st.buzzer.winner && !lockedOut && !!team;

  const changeTeam = (t: TeamId) => send('phone:team', { id, team: t });
  const buzz = () => send('phone:buzz', { id });
  const vote = (option: number) => send('phone:vote', { id, option });

  let status = '';
  if (buzzOpen && st.buzzer.winner) {
    status = st.buzzer.winner === team ? 'Jeres hold buzzede først! 🔔' : `${st.buzzer.player ?? 'Det andet hold'} var hurtigst`;
  } else if (buzzOpen && lockedOut) {
    status = 'Jeres hold er låst ude til dette spørgsmål';
  }

  return (
    <div className="phone-page" style={{ borderTop: `8px solid ${teamColor}` }}>
      <header className="phone-head">
        <b>{me.name}</b>
        <span className="phone-team" style={{ color: teamColor }}>
          {st.teams[team!]?.name ?? (team ? TEAM_COLOR_NAME[team] : 'Ingen hold')}
        </span>
      </header>

      <div className="phone-team-pick">
        {st.teamIds.map((t) => (
          <button key={t} className={`btn sm ${team === t ? 'gold' : 'ghost'}`} onClick={() => changeTeam(t)} style={{ borderColor: TEAM_HEX[t] }}>
            {st.teams[t].name}
          </button>
        ))}
      </div>

      {voting && (
        <div className="phone-vote">
          {q!.options!.map((o, i) => (
            <button key={o} className={`vote-btn ${myVote === i ? 'picked' : ''}`} onClick={() => vote(i)}>
              <span className="letter">{LETTERS[i]}</span> {o}
            </button>
          ))}
          <p className="phone-status">{myVote !== undefined ? 'Dit svar er sendt – du kan skifte, indtil afstemningen lukkes' : 'Vælg dit svar'}</p>
        </div>
      )}

      {canBuzz && (
        <button className="buzz-btn" style={{ background: teamColor }} onClick={buzz}>
          BUZZ!
        </button>
      )}

      {!canBuzz && !voting && (
        <p className="phone-status">{status || (shown ? 'Vent – quizmaster styrer spillet' : 'Vent på næste spørgsmål…')}</p>
      )}

      <p className="phone-score">
        {st.teamIds.map((t) => (
          <span key={t} style={{ color: TEAM_HEX[t] }}>
            {st.teams[t].name}: <b>{st.teams[t].score}</b>{' '}
          </span>
        ))}
      </p>
    </div>
  );
}
