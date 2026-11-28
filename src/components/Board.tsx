import { useEffect, useState, type CSSProperties } from 'react';
import type { BoardState, ClientView, TeamId } from '../../shared/types';
import { boardCell, boardCols, CARD_KIND, cardEffectLabel, RING_COLS, ringCells, ringRows, squareType, TEAM_HEX, type SquareType } from '../../shared/board';

/** Ventetid (ms) før brikkerne går – så terningen når at lande først */
const MOVE_DELAY = 1300;

/** Brikkerne glider felt for felt til den nye position, så det ser ud som om de går selv */
export function useAnimatedPos(target: Partial<Record<TeamId, number>>, stepMs = 230, delayMs = 0) {
  const [shown, setShown] = useState<Partial<Record<TeamId, number>>>(target);
  const [ref] = useState(() => ({ current: shown }));
  ref.current = shown;
  const key = JSON.stringify(target);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    (Object.keys(target) as TeamId[]).forEach((t) => {
      const to = target[t] ?? 0;
      const from = ref.current[t] ?? to;
      const dir = to >= from ? 1 : -1;
      for (let i = 1; i <= Math.abs(to - from); i++) {
        timers.push(setTimeout(() => setShown((p) => ({ ...p, [t]: from + dir * i })), delayMs + i * stepMs));
      }
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return shown;
}

type Pawn = { team: TeamId; name: string };

function Tile({ i, t, style, pawns }: { i: number; t: SquareType; style: CSSProperties; pawns: Pawn[] }) {
  const icon = t === 'start' ? '🏠' : t === 'maal' ? '🏁' : t === 'gave' ? CARD_KIND.gave.icon : t === 'snestorm' ? CARD_KIND.snestorm.icon : '';
  return (
    <div className={`rsq ${t}`} style={style}>
      {icon ? <span className="rsq-icon">{icon}</span> : <span className="rsq-n">{i}</span>}
      <div className="rpawns">
        {pawns.map((p) => (
          <span key={`${p.team}-${i}`} className="rpawn" style={{ ['--tc' as string]: TEAM_HEX[p.team] } as CSSProperties}>
            {p.name.charAt(0).toUpperCase()}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Midten af ringen: førende hold, sidste terningeslag og kort */
function CenterInfo({ view }: { view: ClientView }) {
  const b = view.state.board;
  const teams = view.state.teamIds;
  const max = Math.max(...teams.map((t) => b.pos[t] ?? 0));
  const leaders = teams.filter((t) => (b.pos[t] ?? 0) === max);
  const last = b.card;
  const roll = b.roll;
  return (
    <div className="ring-center-in">
      <div className="rc-title">🎲 BRÆTSPILLET</div>
      <div className="rc-leader">Forrest: {leaders.map((t) => view.state.teams[t].name).join(' & ')} ({max})</div>
      {roll && <div className="rc-roll" style={{ color: TEAM_HEX[roll.team] }}>{view.state.teams[roll.team].name} slog {roll.steps}</div>}
      {last && <div className="rc-card">{CARD_KIND[last.kind].icon} {last.title}</div>}
    </div>
  );
}

/** Selve brættet. full = 3D-ring med midte, ellers en smal bane nederst. */
export function BoardView({ view, full = false }: { view: ClientView; full?: boolean }) {
  const b = view.state.board;
  const shown = useAnimatedPos(b.pos, 230, MOVE_DELAY);
  const teams = view.state.teamIds;
  const pawnsAt = (i: number): Pawn[] =>
    teams.filter((tm) => (shown[tm] ?? 0) === i).map((tm) => ({ team: tm, name: view.state.teams[tm].name }));

  if (full) {
    const C = RING_COLS;
    const R = ringRows(b.size);
    const cells = ringCells(b.size);
    return (
      <div className="ring-wrap">
        <div className="ring-board" style={{ gridTemplateColumns: `repeat(${C}, 1fr)`, gridTemplateRows: `repeat(${R}, 1fr)` }}>
          {cells.map((c, i) => (
            <Tile key={i} i={i} t={squareType(i, b.size)} style={{ gridRow: c.row + 1, gridColumn: c.col + 1 }} pawns={pawnsAt(i)} />
          ))}
          <div className="ring-center" style={{ gridRow: `2 / span ${R - 2}`, gridColumn: `2 / span ${C - 2}` }}>
            <CenterInfo view={view} />
          </div>
        </div>
      </div>
    );
  }

  const cols = boardCols(b.size, false);
  const rows = Math.ceil(b.size / cols);
  return (
    <div className="ring-strip" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
      {Array.from({ length: b.size }, (_, i) => {
        const { row, col } = boardCell(i, cols);
        return <Tile key={i} i={i} t={squareType(i, b.size)} style={{ gridRow: row + 1, gridColumn: col + 1 }} pawns={pawnsAt(i)} />;
      })}
    </div>
  );
}

/** Nederst på TV'et under spørgsmål */
export function BoardStrip({ view }: { view: ClientView }) {
  return (
    <div className="board-strip">
      <BoardView view={view} />
    </div>
  );
}

/** Stor tavle i pausen mellem runder og i finalen */
export function BoardFull({ view }: { view: ClientView }) {
  const b = view.state.board;
  return (
    <div className="tv-center board-full">
      <div className="round-no">BRÆTSPILLET</div>
      <BoardView view={view} full />
      <div className="board-legend">
        {view.state.teamIds.map((t) => (
          <span key={t} style={{ color: TEAM_HEX[t] }}>
            {view.state.teams[t].name}: {b.pos[t] ?? 0} / {b.size - 1}{b.finished === t ? ' 🏁' : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Terningen triller og lander på det slåede antal felter */
export function DiceRoll({ roll, teamName }: { roll: BoardState['roll']; teamName: (t: TeamId) => string }) {
  const [shown, setShown] = useState(false);
  const [num, setNum] = useState(1);
  const [landed, setLanded] = useState(false);
  const seq = roll?.seq;
  useEffect(() => {
    if (!roll) return;
    setShown(true);
    setLanded(false);
    const iv = setInterval(() => setNum(1 + Math.floor(Math.random() * 12)), 80);
    const stop = setTimeout(() => {
      clearInterval(iv);
      setNum(roll.steps);
      setLanded(true);
    }, 1000);
    const hide = setTimeout(() => setShown(false), 2600);
    return () => {
      clearInterval(iv);
      clearTimeout(stop);
      clearTimeout(hide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq]);
  if (!roll || !shown) return null;
  return (
    <div className="dice-pop">
      <div className="dice-team" style={{ color: TEAM_HEX[roll.team] }}>{teamName(roll.team)} slår</div>
      <div className={`dice ${landed ? 'landed' : 'rolling'}`}>{num}</div>
      <div className="dice-sub">{landed ? `${roll.steps} felter!` : ''}</div>
    </div>
  );
}

/** Overgangsskilt når brætrunden starter */
export function BoardSweep({ label }: { label: string }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 2000);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="board-sweep">
      <span>{label}</span>
    </div>
  );
}

/** Kortet vendes og vises på TV'et i nogle sekunder */
export function BoardCardPop({ card, teamName }: { card: BoardState['card']; teamName: (t: TeamId) => string }) {
  const [show, setShow] = useState(false);
  const seq = card?.seq;
  useEffect(() => {
    if (!card) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 12000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq]);
  if (!card || !show) return null;
  const meta = CARD_KIND[card.kind];
  return (
    <div className={`board-card-pop ${card.kind}`}>
      <div className="bc-flip" key={card.seq}>
        <div className="bc-icon">{meta.icon}</div>
        <div className="bc-kind">{meta.name} · {teamName(card.team)}</div>
        <h2>{card.title}</h2>
        <p>{card.text}</p>
        <div className={`bc-effect ${card.effectType}`}>{cardEffectLabel(card)}</div>
      </div>
    </div>
  );
}

/** Quizmaster: positioner og sidste kort */
export function BoardPanel({ view }: { view: ClientView }) {
  const b = view.state.board;
  const last = b.card;
  return (
    <div className="panel board-panel">
      <h3>🎲 Brætspil <small className="muted">{b.size - 1} felter · mål 🏁</small></h3>
      {view.state.teamIds.map((t) => {
        const p = b.pos[t] ?? 0;
        const pct = Math.round((p / (b.size - 1)) * 100);
        return (
          <div key={t} className="bp-row">
            <span className="bp-name" style={{ color: TEAM_HEX[t] }}>{view.state.teams[t].name}</span>
            <div className="bp-bar"><i style={{ width: `${pct}%`, background: TEAM_HEX[t] }} /></div>
            <b>{p}{b.finished === t ? ' 🏁' : ''}</b>
          </div>
        );
      })}
      {last && (
        <div className="bp-last">
          {CARD_KIND[last.kind].icon} <b>{last.title}</b> ({view.state.teams[last.team].name}): {cardEffectLabel(last)}
        </div>
      )}
      <small className="muted">Hver point = {view.settings.boardStepsPerPoint ?? 3} skridt på brættet.</small>
    </div>
  );
}
