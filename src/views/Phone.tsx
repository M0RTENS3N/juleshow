import { useEffect, useRef, useState, type FormEvent, type PointerEvent as PE } from 'react';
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
        <h1 className="phone-title">🎄 QUIZ MASTERS</h1>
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
  // Buzzer Ultimate Quiz: deltageren tegner sin karakter og trykker Klar, før spillet starter
  if (st.buzzQuiz && !me.ready) {
    const done = (avatar: string, newName: string) => {
      localStorage.setItem(NAME_KEY, newName);
      setName(newName);
      send('phone:character', { id, name: newName, avatar });
      send('phone:ready', { id, ready: true });
    };
    return <CharacterForm name={me.name} onDone={done} />;
  }
  const team = me.team;
  // Alle mod alle: ingen holdfarver på telefonen
  const teamColor = st.freeForAll ? '#ffd84d' : team ? TEAM_HEX[team] : '#888';
  const q = view.question;
  const shown = !!q && !q.concealed;
  const poll = st.poll;
  const voting = shown && !!q?.options?.length && poll.open && poll.qid === q?.id;
  const myVote = poll.answers[id];
  const buzzOpen = shown && (st.phase === 'question' || st.phase === 'suddenDeath') && !st.paused;
  const lockedOut = team ? st.buzzer.lockedOut.includes(team) : false;
  // Alle mod alle: den, der har svaret forkert, må ikke buzze mere til dette spørgsmål
  const lockedPlayer = st.freeForAll && st.buzzer.lockedPlayers.includes(id);
  const locked = lockedOut || lockedPlayer;
  const canBuzz = buzzOpen && !st.buzzer.winner && !locked && !!team;

  const changeTeam = (t: TeamId) => send('phone:team', { id, team: t });
  const buzz = () => send('phone:buzz', { id });
  const vote = (option: number) => send('phone:vote', { id, option });

  let status = '';
  if (buzzOpen && st.buzzer.winner) {
    status = st.buzzer.winner === team ? 'Jeres hold buzzede først! 🔔' : `${st.buzzer.player ?? 'Det andet hold'} var hurtigst`;
  } else if (buzzOpen && lockedPlayer) {
    status = 'Du svarede forkert – du må ikke buzze mere til dette spørgsmål';
  } else if (buzzOpen && lockedOut) {
    status = 'Jeres hold er låst ude til dette spørgsmål';
  }

  return (
    <div className="phone-page" style={{ borderTop: `8px solid ${teamColor}` }}>
      <header className="phone-head">
        <b>{me.name}</b>
        {me.avatar && <img className="phone-avatar" src={me.avatar} alt="" />}
        {!st.freeForAll && (
          <span className="phone-team" style={{ color: teamColor }}>
            {st.teams[team!]?.name ?? (team ? TEAM_COLOR_NAME[team] : 'Ingen hold')}
          </span>
        )}
      </header>

      {st.buzzQuiz && (
        <p className="phone-status">
          ✔ Du er klar – venter på start{' '}
          <button className="btn sm ghost" onClick={() => send('phone:ready', { id, ready: false })}>Ret karakter</button>
        </p>
      )}

      {!st.freeForAll && <div className="phone-team-pick">
        {st.teamIds.map((t) => (
          <button key={t} className={`btn sm ${team === t ? 'gold' : 'ghost'}`} onClick={() => changeTeam(t)} style={{ borderColor: TEAM_HEX[t] }}>
            {st.teams[t].name}
          </button>
        ))}
      </div>}

      {voting && (
        <div className="phone-vote">
          {q!.options!.map((o, i) => (
            <button key={o} className={`vote-btn ps2 c${i} ${myVote === i ? 'picked' : ''}`} onClick={() => vote(i)} aria-label={`Svar ${LETTERS[i]}`} />
          ))}
          <p className="phone-status">{myVote !== undefined ? 'Dit svar er sendt – du kan skifte, indtil afstemningen lukkes' : 'Vælg dit svar'}</p>
        </div>
      )}

      {canBuzz && (
        <button className="buzz-btn" style={{ background: teamColor }} onClick={buzz}>
          BUZZ!
        </button>
      )}

      {/* Tydeligt låst: knappen står der, men er slukket, så man kan se, at man ikke må buzze */}
      {buzzOpen && locked && !st.buzzer.winner && (
        <div className="buzz-locked">
          <div className="buzz-locked-btn">🔒 LÅST</div>
          <p>{lockedPlayer ? 'Du svarede forkert – du må ikke buzze mere til dette spørgsmål' : 'Jeres hold er låst ude til dette spørgsmål'}</p>
        </div>
      )}

      {!canBuzz && !voting && (
        <p className="phone-status">{status || (shown ? 'Vent – quizmaster styrer spillet' : 'Vent på næste spørgsmål…')}</p>
      )}

      {st.freeForAll ? (
        <p className="phone-score">Dine point: <b>{me.score}</b></p>
      ) : (
        <p className="phone-score">
          {st.teamIds.map((t) => (
            <span key={t} style={{ color: TEAM_HEX[t] }}>
              {st.teams[t].name}: <b>{st.teams[t].score}</b>{' '}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

const CHAR_COLORS = ['#000000', '#e5484d', '#2d6cff', '#ff8a1f', '#2fbf71', '#ffd21f'];

/** Karakter-skærmen i Buzzer Ultimate Quiz: først tegningen, derefter navn og Klar på næste side */
function CharacterForm({ name, onDone }: { name: string; onDone: (avatar: string, name: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState(CHAR_COLORS[0]);
  const [nm, setNm] = useState(name);
  const [drawn, setDrawn] = useState(false);
  const [step, setStep] = useState<'draw' | 'confirm'>('draw');
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const clear = () => {
    const c = canvas.current!;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    setDrawn(false);
  };
  useEffect(clear, []);

  const point = (e: PE<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) };
  };
  const down = (e: PE<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = point(e);
  };
  const move = (e: PE<HTMLCanvasElement>) => {
    if (!last.current) return;
    const ctx = e.currentTarget.getContext('2d')!;
    const p = point(e);
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    setDrawn(true);
  };
  const up = () => {
    last.current = null;
  };

  // Selfie: billedet beskæres til kvadrat og lægges på lærredet, så det kan tegnes videre på
  const selfie = (file: File) => {
    const img = new Image();
    img.onload = () => {
      const c = canvas.current!;
      const ctx = c.getContext('2d')!;
      const k = Math.max(c.width / img.width, c.height / img.height);
      const w = img.width * k;
      const h = img.height * k;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
      URL.revokeObjectURL(img.src);
      setDrawn(true);
    };
    img.src = URL.createObjectURL(file);
  };

  const next = () => {
    if (!drawn) return setErr('Tegn eller tag en selfie først');
    setPreview(canvas.current!.toDataURL('image/jpeg', 0.8));
    setErr('');
    setStep('confirm');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!nm.trim()) return setErr('Skriv dit navn');
    if (!preview) return setStep('draw');
    onDone(preview, nm.trim());
  };

  return (
    <div className="phone-page">
      <h1 className="phone-title">{step === 'draw' ? 'Din karakter' : 'Klar?'}</h1>
      <form className="phone-character" onSubmit={submit}>
        {/* Lærredet bliver mounted hele tiden, så tegningen ikke forsvinder, når man går tilbage */}
        <div style={{ display: step === 'draw' ? 'flex' : 'none', flexDirection: 'column', gap: 12 }}>
          <canvas
            ref={canvas}
            width={200}
            height={200}
            className="phone-canvas"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          />
          <div className="phone-colors">
            {CHAR_COLORS.map((c) => (
              <button key={c} type="button" className={`phone-swatch ${color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />
            ))}
            <button type="button" className="btn sm ghost" onClick={clear}>Ryd</button>
            <label className="btn sm ghost">
              📷 Selfie
              <input type="file" accept="image/*" capture="user" hidden onChange={(e) => e.target.files?.[0] && selfie(e.target.files[0])} />
            </label>
          </div>
          {err && <p className="phone-status">{err}</p>}
          <button type="button" className="btn gold big" onClick={next}>Næste →</button>
        </div>

        {step === 'confirm' && preview && (
          <div className="phone-confirm">
            <img className="phone-preview" src={preview} alt="Din karakter" />
            <label>
              Dit navn
              <input value={nm} onChange={(e) => setNm(e.target.value)} maxLength={20} />
            </label>
            {err && <p className="phone-status">{err}</p>}
            <button type="button" className="btn ghost" onClick={() => setStep('draw')}>← Tegn igen</button>
            <button className="btn gold big" type="submit">Klar ✔</button>
          </div>
        )}
      </form>
    </div>
  );
}
