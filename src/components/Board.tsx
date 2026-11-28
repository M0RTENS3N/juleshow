import { useEffect, useRef, useState } from 'react';
import type { BoardState, ClientView, TeamId } from '../../shared/types';
import { boardCell, boardCols, CARD_KIND, cardEffectLabel, squareType, TEAM_HEX } from '../../shared/board';

/** Brikkerne glider felt for felt til den nye position, så det ser ud som om de går selv */
export function useAnimatedPos(target: Partial<Record<TeamId, number>>, stepMs = 230) {
  const [shown, setShown] = useState<Partial<Record<TeamId, number>>>(target);
  const ref = useRef(shown);
  ref.current = shown;
  const key = JSON.stringify(target);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    (Object.keys(target) as TeamId[]).forEach((t) => {
      const to = target[t] ?? 0;
      const from = ref.current[t] ?? to;
      const dir = to >= from ? 1 : -1;
      for (let i = 1; i <= Math.abs(to - from); i++) {
        timers.push(setTimeout(() => setShown((p) => ({ ...p, [t]: from + dir * i })), i * stepMs));
      }
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return shown;
}

/** Selve brættet. full = stor tavle, ellers en smal bane nederst. */
export function BoardView({ view, full = false }: { view: ClientView; full?: boolean }) {
  const b = view.state.board;
  const shown = useAnimatedPos(b.pos);
  const cols = boardCols(b.size, full);
  const rows = Math.ceil(b.size / cols);
  const teams = view.state.teamIds;
  return (
    <div className={`board ${full ? 'full' : 'strip'}`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}>
      {Array.from({ length: b.size }, (_, i) => {
        const { row, col } = boardCell(i, cols);
        const t = squareType(i, b.size);
        const here = teams.filter((tm) => (shown[tm] ?? 0) === i);
        const icon = t === 'start' ? '🏠' : t === 'maal' ? '🏁' : t === 'gave' ? CARD_KIND.gave.icon : t === 'snestorm' ? CARD_KIND.snestorm.icon : '';
        return (
          <div key={i} className={`bsq ${t}`} style={{ gridRow: row + 1, gridColumn: col + 1 }}>
            {icon && <span className="bsq-icon">{icon}</span>}
            {t === 'normal' && <small className="bsq-n">{i}</small>}
            <div className="pawns">
              {here.map((tm) => (
                <span key={`${tm}-${i}`} className="pawn" style={{ background: TEAM_HEX[tm] }} title={view.state.teams[tm].name}>
                  {view.state.teams[tm].name.charAt(0).toUpperCase()}
                </span>
              ))}
            </div>
          </div>
        );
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
