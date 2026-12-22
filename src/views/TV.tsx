import { useEffect, useState, type ReactElement } from 'react';
import type { ClientView, PublicQuestion, TeamId } from '../../shared/types';
import { turnTeam, jeoTurnTeam } from '../../shared/types';
import { TEAM_HEX } from '../../shared/board';
import { isJeopardyCat } from '../../shared/categories';
import { useCountdown, useGame } from '../lib/socket';
import { useSfx } from '../lib/sfx';
import { AnimatedNumber, catOf, CountdownRing, Lights, Snow, useNow } from '../components/common';
import { roundIntro } from '../../shared/scripts';
import { songCatNames } from '../../shared/music';
import { ClipPlayer, isClip } from '../components/Clip';
import { SoloBadge } from '../components/SoloBadge';
import { BoardCardPop, BoardFull, BoardStrip, BoardSweep, DiceRoll } from '../components/Board';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

import { JoinQr, PollBars } from '../components/JoinQr';

export default function TV() {
  const { view, connected, clockOffset } = useGame('tv');
  useSfx(view);
  const [fs, setFs] = useState(!!document.fullscreenElement);
  // Browsere tillader først lyd, når der er klikket/tastet i vinduet
  const [activated, setActivated] = useState(false);
  useEffect(() => {
    const on = () => {
      setActivated(true);
      keepAudioAlive();
    };
    window.addEventListener('pointerdown', on, { once: true });
    window.addEventListener('keydown', on, { once: true });
    return () => {
      window.removeEventListener('pointerdown', on);
      window.removeEventListener('keydown', on);
    };
  }, []);

  useEffect(() => {
    document.title = 'QUIZ MASTERS – TV';
    const onFs = () => setFs(!!document.fullscreenElement);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyF') toggleFs();
    };
    document.addEventListener('fullscreenchange', onFs);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  if (!view) return <div className="tv"><div className="tv-center"><h1 className="logo">QUIZ MASTERS</h1><p className="muted">Forbinder…</p></div></div>;

  const st = view.state;
  const s = view.settings;
  const round = st.rounds[st.roundIndex];
  const cat = catOf(view, view.question?.category ?? round?.categoryId);
  const showScores = !['menu', 'intro', 'winner'].includes(st.phase);

  return (
    <div className={`tv theme-${s.theme}`} style={{ ['--cat' as any]: cat?.color ?? 'var(--gold)' }}>
      <div className="tv-bg" />
      {s.theme === 'jul' && <Snow />}
      {s.theme === 'jul' && <Lights />}

      {st.buzzQuiz && st.phase === 'roundIntro' && <div key={`wipe${st.roundIndex}`} className="round-wipe" />}
      <header className="tv-top">
        <div className="tv-brand">{s.showTitle}</div>
        {cat && ['roundIntro', 'question', 'roundSummary'].includes(st.phase) && (
          <div className="tv-round">
            <span>Runde {st.roundIndex + 1}{st.mode === 'full' ? ` / ${st.rounds.length}` : ''}</span>
            <b>{cat.icon} {round?.label ?? cat.name}</b>
          </div>
        )}
        {st.phase === 'question' && round && !isJeopardyCat(round.categoryId) && (
          <div className="tv-qcount">Spørgsmål {st.questionIndex + 1} / {round.questionIds.length}</div>
        )}
        {st.phase === 'question' && st.pointPick?.picked != null && (
          <div className="tv-qcount tv-pickval">Værdi: {st.pointPick.picked} point</div>
        )}
      </header>

      <main className="tv-main" key={`${st.phase}-${st.roundIndex}-${st.current.questionId}`}>
        <Stage view={view} offset={clockOffset} />
      </main>

      {st.board?.enabled && ['roundIntro', 'question', 'suddenDeath'].includes(st.phase) && <BoardStrip view={view} />}
      {showScores && (view.state.freeForAll ? <PlayerRanking view={view} /> : <Scoreboard view={view} />)}
      {st.phase === 'question' && st.current.solo && s.soloEnabled !== false && view.question && !view.question.concealed && (
        <SoloBadge key={`${st.current.questionId}-${st.current.solo.x}-${st.current.solo.y}`} seed={st.current.solo} />
      )}
      {st.board?.enabled && <DiceRoll roll={st.board.roll} teamName={(t) => view.state.teams[t].name} />}
      {st.board?.enabled && st.phase === 'roundIntro' && <BoardSweep key={st.roundIndex} label={'🎲 BRÆTSPILLET · RUNDE ' + (st.roundIndex + 1)} />}
      {st.board?.enabled && <BoardCardPop card={st.board.card} teamName={(t) => view.state.teams[t].name} />}
      {st.buzzQuiz && <BuzzOverlay view={view} />}
      {st.challenge.questionId && view.challenge && <ChallengeOverlay view={view} offset={clockOffset} />}
      {st.paused && <div className="overlay pause"><h1>PAUSE</h1><p>Vi er straks tilbage ☕</p></div>}
      {!connected && <div className="conn-lost">Forbindelsen til serveren er afbrudt – prøver igen…</div>}
      {!fs && <button className="fs-btn" onClick={toggleFs}>⛶ Fuld skærm (F)</button>}
      {!activated && <div className="sound-hint">🔊 Klik én gang på TV-skærmen for at tillade lyd og klip</div>}
      {st.buzzQuiz && <PlayerStrip view={view} />}
      {st.freeForAll && <Top5 view={view} offset={clockOffset} />}
      {st.buzzQuiz && st.music.countdownUntil && <BigCountdown until={st.music.countdownUntil} total={3000} label="Sangen starter" offset={clockOffset} />}
      {st.buzzQuiz && st.startCountdownUntil && <BigCountdown until={st.startCountdownUntil} total={10000} label="Spillet starter" offset={clockOffset} />}
      {/* Join-QR skal vises i lobby og før første spørgsmål – ikke kun, når et spørgsmålskort er på skærmen */}
      {st.buzzQuiz && (['menu', 'lobby', 'intro'].includes(st.phase) || (st.phase === 'roundIntro' && st.roundIndex === 0)) && <BuzzJoin view={view} />}
    </div>
  );
}

function toggleFs() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
}

function Stage({ view, offset }: { view: ClientView; offset: number }) {
  const st = view.state;
  const s = view.settings;
  const round = st.rounds[st.roundIndex];
  const cat = catOf(view, round?.categoryId);
  switch (st.phase) {
    case 'menu':
      return (
        <div className="tv-center">
          <h1 className="logo big">{s.showTitle}</h1>
          <p className="tagline">Gør jer klar…</p>
        </div>
      );
    case 'intro':
      return (
        <div className="tv-center intro">
          <div className="intro-stars">✦ ✦ ✦</div>
          <h1 className="logo huge">{s.showTitle}</h1>
          <div className={`versus ${st.teamIds.length > 2 ? 'many' : ''}`}>
            {st.teamIds.map((t, i) => (
              <span key={t} className="versus-item">
                {i > 0 && <span className="vs">VS</span>}
                <TeamName team={t} view={view} />
              </span>
            ))}
          </div>
          <p className="tagline">{st.teamIds.length} hold · {st.rounds.length} runder · Kun ét hold kan vinde</p>
        </div>
      );
    case 'roundIntro':
      return (
        <div className="tv-center round-intro">
          <div className="round-no">RUNDE {st.roundIndex + 1}</div>
          <div className="round-icon">{cat?.icon}</div>
          <h1 className="round-name">{cat?.name}</h1>
          <p className="round-desc">{cat?.description}</p>
          {round?.songCats?.length ? <div className="tv-songcats">{songCatNames(round.songCats)}</div> : null}
          <RoundRules view={view} />
          <p className="intro-wait">Gør jer klar – quizmaster starter runden om lidt…</p>
        </div>
      );
    case 'question':
    case 'suddenDeath':
      return (
        <>
          {st.phase === 'suddenDeath' && <div className="sd-banner">⚡ SUDDEN DEATH ⚡ Første rigtige svar vinder!</div>}
          {isJeopardyCat(round?.categoryId) && st.phase === 'question' && !st.jeopardy?.active ? (
            <JeopardyBoard view={view} />
          ) : view.question ? (
            <QuestionCard view={view} q={view.question} offset={offset} />
          ) : (
            <div className="tv-center"><p className="muted">Ingen flere spørgsmål</p></div>
          )}
        </>
      );
    case 'roundSummary':
    case 'lobby':
      return st.board?.enabled ? <BoardFull view={view} /> : <Summary view={view} />;
    case 'final':
      return <Final view={view} />;
    case 'winner':
      return <Winner view={view} />;
  }
}

function TeamName({ team, view }: { team: TeamId; view: ClientView }) {
  const t = view.state.teams[team];
  return (
    <div className={`team-name ${team}`}>
      <b>{t.name}</b>
      {t.players.length > 0 && <small>{t.players.join(' · ')}</small>}
    </div>
  );
}

function RoundRules({ view }: { view: ClientView }) {
  const st = view.state;
  const round = st.rounds[st.roundIndex];
  if (!round) return null;
  const { how } = roundIntro(round.categoryId, view.settings, round.questionIds.length);
  return (
    <div className="how-board">
      <span className="how-icon">{how.icon}</span>
      <div>
        <h4>Sådan stilles spørgsmålene</h4>
        <b>{how.title}</b>
        <p>{how.sub}</p>
      </div>
    </div>
  );
}

/** Viser hvem der skal svare: holdets tur (skiftes) eller "alle skriver ned" */
function TurnBanner({ view }: { view: ClientView }) {
  const st = view.state;
  const round = st.rounds[st.roundIndex];
  if (st.phase !== 'question' || !round || st.current.revealed) return null;
  const mode = view.settings.categories[round.categoryId]?.mode;
  if (mode === 'alternate') {
    const t = turnTeam(st);
    return <div className={`turn-banner ${t}`}>🎯 {st.teams[t].name} svarer</div>;
  }
  if (mode === 'write') return <div className="turn-banner write">✍️ Alle hold skriver svaret ned</div>;
  return null;
}

/** Tema over hver kolonne: musik, Året der Gak eller film */
const JEO_THEME: Record<string, string> = { song: 'Musik', gak: 'Året der Gak', film: 'Film' };

function JeopardyBoard({ view }: { view: ClientView }) {
  const jeo = view.state.jeopardy;
  if (!jeo) return null;
  const rows = jeo.columns[0]?.cells.length ?? 0;
  return (
    <div className="jeo-wrap">
    <div className="jeo-turn">🎯 Tur: {view.state.teams[jeoTurnTeam(view.state)].name}</div>
    <div className="jeo-board" style={{ gridTemplateColumns: `repeat(${jeo.columns.length}, 1fr)` }}>
      {jeo.columns.map((c, ci) => (
        <div key={c.name} className="jeo-head" style={{ animationDelay: ci * 0.08 + 's', fontSize: Math.max(1.1, Math.min(2.2, 14 / jeo.columns.length)) + 'vw' }}>
          <small className="jeo-theme">{JEO_THEME[(c.key ?? '').split(':')[0]] ?? ''}</small>
          {c.name}
        </div>
      ))}
      {Array.from({ length: rows }, (_, r) =>
        jeo.columns.map((c, ci) => {
          const cell = c.cells[r];
          return (
            <div key={ci + '-' + r} className={`jeo-cell ${cell.used ? 'used' : ''}`} style={{ animationDelay: 0.3 + (r * jeo.columns.length + ci) * 0.03 + 's' }}>
              {!cell.used && (
                <>
                  <b style={{ fontSize: Math.max(1.6, Math.min(3.4, 22 / jeo.columns.length)) + 'vw' }}>{cell.label ?? (cell.seconds + ' sek')}</b>
                  <small>{cell.points} point</small>
                </>
              )}
            </div>
          );
        }),
      )}
    </div>
    </div>
  );
}

export function QuestionCard({ view, q, offset }: { view: ClientView; q: PublicQuestion; offset: number }) {
  const st = view.state;
  const s = view.settings;
  const revealed = !!q.answer;
  const secs = useCountdown(st.timer, offset);
  const showTimer = st.timer.running || (st.timer.remaining < st.timer.duration && st.timer.remaining >= 0);
  const cat = catOf(view, q.category);
  // Svarmulighederne skjules, mens sangens 3-2-1 tæller ned
  const now = useNow(200);
  const countingDown = st.music.countdownUntil != null && now + offset < st.music.countdownUntil;
  // Buzz-rigtigt: statistikken vises først, når svaret er afsløret
  const songChoice = !!st.rounds[st.roundIndex]?.songChoice;

  if (q.concealed) {
    // Quizmaster læser spørgsmålet op – TV'et viser først indholdet, når quizmaster trykker "Vis spørgsmål"
    return (
      <div className={`qcard concealed type-${q.type}`}>
        <div className="qmeta">
          <span className="chip" style={{ background: cat?.color }}>{cat?.icon} {q.subtype ?? cat?.short}</span>
        </div>
        {showTimer && <div className="qtimer"><CountdownRing seconds={secs} total={st.timer.duration} size={130} /></div>}
        <div className="listen-icon">{q.type === 'clues' ? '🕵️' : '🎙️'}</div>
        <h2 className="listen-title">{q.type === 'clues' ? 'Hvem er jeg?' : 'Lyt godt efter…'}</h2>
        <p className="listen-sub">{q.type === 'clues' ? 'Første ledetråd kommer nu – lyt godt efter' : 'Quizmaster læser spørgsmålet op'}</p>
        {(q.type === 'music' || q.type === 'beforeafter') && <MusicPanel view={view} />}
        <Awarded view={view} />
        <TurnBanner view={view} />
      </div>
    );
  }

  const jeo = st.jeopardy?.active ? st.jeopardy.columns[st.jeopardy.active.col] : null;
  const jeoCell = jeo && st.jeopardy?.active ? jeo.cells[st.jeopardy.active.row] : null;

  return (
    <div className={`qcard type-${q.type} ${revealed ? 'revealed' : ''}`}>
      {st.current.wrong.length > 0 && <div className="wrong-banner">❌ Forkert: {st.current.wrong.map((t) => st.teams[t].name).join(', ')}</div>}
      {jeo && jeoCell && <div className="jeo-active">🎹 {jeo.name} · {jeoCell.label ?? (jeoCell.seconds + ' sek')} · {jeoCell.points} point · 🎯 Tur: {view.state.teams[jeoTurnTeam(view.state)].name}</div>}
      <div className="qmeta">
        <span className="chip" style={{ background: cat?.color }}>{cat?.icon} {q.subtype ?? cat?.short}</span>
        <span className={`diff ${q.difficulty}`}>{q.difficulty === 'easy' ? '●○○' : q.difficulty === 'medium' ? '●●○' : '●●●'}</span>
      </div>
      {showTimer && <div className="qtimer"><CountdownRing seconds={secs} total={st.timer.duration} size={130} /></div>}

      {q.type === 'beforeafter' && <div className="big-year">{q.year}</div>}
      {q.media?.kind === 'emoji' && <div className="emoji-media">{q.media.src}</div>}
      {q.media?.kind === 'image' && <img className="img-media" src={q.media.src} alt="" />}
      {isClip(q.media) && <ClipPlayer media={q.media!} clip={st.clip ?? { playing: false, seq: 0 }} volume={view.settings.musicVolume ?? 0.9} />}

      {q.type !== 'clues' && <h2 className="qtext">{q.question}</h2>}

      {(q.type === 'music' || q.type === 'beforeafter') && <MusicPanel view={view} />}

      {q.type === 'clues' && (
        <div className="clues">
          <h2 className="qtext">Hvem er jeg?</h2>
          {(q.clues ?? []).map((c, i) => (
            <div key={i} className={`clue ${i === st.current.clueIndex && !revealed ? 'current' : ''}`} style={{ animationDelay: `${i * 0.05}s` }}>
              <span className="clue-no">{i + 1}</span>
              <span>{c}</span>
              {!revealed && i === st.current.clueIndex && <span className="clue-pts">{s.cluePoints[i] ?? 1} point</span>}
            </div>
          ))}
        </div>
      )}

      {q.options && q.options.length > 0 && !countingDown && (
        <div className={`options n${q.options.length} ${q.type}`}>
          {q.options.map((o, i) => {
            const correct = revealed && o === q.answer;
            return (
              <div key={o} className={`option ${correct ? 'correct' : revealed ? 'dim' : ''}`} style={{ animationDelay: `${0.15 + i * 0.1}s` }}>
                {q.type === 'mc' && <span className="letter">{LETTERS[i]}</span>}
                <span>{o}</span>
              </div>
            );
          })}
        </div>
      )}

      {q.options && q.options.length > 0 && !countingDown && (!songChoice || revealed) && view.state.poll.qid === q.id && Object.keys(view.state.poll.answers).length > 0 && (
        <PollBars options={q.options} answers={view.state.poll.answers} correct={revealed ? q.answer : undefined} />
      )}

      {revealed && (
        <div className="answer">
          <div className="answer-label">Svar</div>
          <div className="answer-text">{q.song && q.type !== 'music' ? `${q.answer} – ${q.song.title} (${q.song.artist}, ${q.song.year})` : q.answer}</div>
          {q.type === 'music' && q.song && <div className="answer-sub">Udgivet {q.song.year}</div>}
          {q.explanation && q.type !== 'music' && <div className="answer-sub">{q.explanation}</div>}
        </div>
      )}

      <Awarded view={view} />
      <TurnBanner view={view} />
    </div>
  );
}

function MusicPanel({ view }: { view: ClientView }) {
  const st = view.state;
  const s = view.settings;
  const isMusicRound = view.question?.category === 'musik' && !st.jeopardy?.active;
  return (
    <div className="music-panel">
      <div className={`eq ${st.music.playing ? 'on' : ''}`}>
        {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 0.07) % 0.9}s` }} />)}
      </div>
      {isMusicRound && !st.buzzQuiz && (
        <div className="attempts">
          {s.musicSnippets.map((sec, i) => (
            <div key={i} className={`attempt ${i + 1 === st.current.attempt ? 'active' : i + 1 < st.current.attempt ? 'used' : ''}`}>
              <b>{sec}s</b>
              <small>{s.musicPoints[i]} point</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Awarded({ view }: { view: ClientView }) {
  const a = view.state.current.awarded;
  return (
    <div className="awarded">
      {view.state.teamIds.filter((t) => a[t]).map((t) => (
        <div key={t} className={`award ${t} team-award`} style={{ '--tc': TEAM_HEX[t] } as any}>+{a[t]} {view.state.teams[t].name}</div>
      ))}
    </div>
  );
}

function Scoreboard({ view }: { view: ClientView }) {
  const st = view.state;
  const max = Math.max(...st.teamIds.map((t) => st.teams[t].score));
  const leaders = st.teamIds.filter((t) => st.teams[t].score === max);
  const lead = leaders.length === 1 ? leaders[0] : null;
  return (
    <footer className={`scoreboard ${st.teamIds.length > 2 ? 'many' : ''}`}>
      {st.teamIds.map((t) => (
        <div
          key={t}
          className={`score-panel ${t} ${st.buzzer.winner === t ? 'buzzing' : ''} ${lead === t ? 'leading' : ''} ${st.buzzer.lockedOut.includes(t) ? 'locked' : ''}`}
        >
          <span className="score-team">{st.teams[t].name}{lead === t && ' 👑'}</span>
          <span className="score-num" key={st.teams[t].score}><AnimatedNumber value={st.teams[t].score} /></span>
        </div>
      ))}
    </footer>
  );
}

function BuzzOverlay({ view }: { view: ClientView }) {
  const st = view.state;
  const now = useNow(200);
  const b = st.buzzer;
  if (!b.winner || st.challenge.questionId) return null;
  const team = st.teams[b.winner];
  const pl = b.player ? st.players.find((p) => p.name === b.player) : undefined;
  const fresh = b.at ? now + 0 - b.at < 2200 : false;
  const label = b.steal ? 'FÅR CHANCEN!' : b.mode === 'individual' ? 'HAR BUZZEREN!' : 'BUZZEDE FØRST!';
  return (
    <>
      {fresh && (
        <div className={`buzz-flash ${b.winner} team-buzz`} style={{ '--tc': TEAM_HEX[b.winner] } as any}>
          <div className="buzz-burst" />
          <div className="buzz-burst b2" />
          <div className="buzz-burst b3" />
          {pl?.avatar && <img className="buzz-pop" src={pl.avatar} alt="" />}
          <h1>{b.player ? `${b.player} (${team.name})` : team.name}</h1>
          <h2>{label}</h2>
        </div>
      )}
      <div className={`buzz-banner ${b.winner} team-buzz`} style={{ '--tc': TEAM_HEX[b.winner] } as any}>🔔 {b.player ?? team.name} {b.steal ? 'får chancen' : 'svarer'}</div>
    </>
  );
}

function ChallengeOverlay({ view, offset }: { view: ClientView; offset: number }) {
  const st = view.state;
  const c = view.challenge!;
  const secs = useCountdown(st.timer, offset);
  const b = st.buzzer;
  const now = useNow(200);
  const fresh = b.at ? now - b.at < 2500 : false;
  return (
    <div className="overlay challenge">
      <div className="challenge-card">
        <div className="challenge-type">🔴 {c.subtype ?? 'Udfordring'}</div>
        <p className="challenge-rule">Kun den, der trykker på buzzeren, må svare!</p>
        {c.concealed ? (
          <h1 className="listen-title">🎙️ Lyt godt efter – quizmaster læser udfordringen op</h1>
        ) : (
          <h1>{c.question}</h1>
        )}
        {c.forbidden && (
          <div className="forbidden">
            <span>Forbudte ord:</span>
            {c.forbidden.map((w) => <b key={w}>{w}</b>)}
          </div>
        )}
        <CountdownRing seconds={secs} total={st.timer.duration} size={150} />
        {c.answer && <div className="answer"><div className="answer-text">{c.answer}</div></div>}
        {b.winner && (
          <div className={`player-won ${b.winner} ${fresh ? 'fresh' : ''}`}>
            <span>🔔</span>
            <b>{b.player ?? st.teams[b.winner].name}</b>
            <small>{b.player ? st.teams[b.winner].name : 'har buzzeren'} – kun du må svare!</small>
          </div>
        )}
      </div>
    </div>
  );
}

function Summary({ view }: { view: ClientView }) {
  const st = view.state;
  const isLobby = st.phase === 'lobby';
  const rs: Record<string, number> = {};
  for (const e of st.log) if (e.round === st.roundIndex) rs[e.team] = (rs[e.team] ?? 0) + e.delta;
  const cat = catOf(view, st.rounds[st.roundIndex]?.categoryId);
  return (
    <div className="tv-center summary">
      <div className="round-no">{isLobby ? 'STILLINGEN' : `EFTER RUNDE ${st.roundIndex + 1}`}</div>
      {!isLobby && <h1 className="round-name small">{cat?.icon} {cat?.name}</h1>}
      {st.freeForAll ? (
        // Alle mod alle: deltagerne i stedet for holdene
        <div className="summary-players">
          {[...st.players].sort((a, b) => b.score - a.score).map((p, i) => (
            <div key={p.id} className={`summary-player ${i === 0 ? 'first' : ''}`} style={{ '--tc': p.team ? TEAM_HEX[p.team] : '#888' } as any}>
              <span className="summary-pos">{i + 1}</span>
              {p.avatar ? <img src={p.avatar} alt="" /> : <span className="summary-init">{p.name.slice(0, 1).toUpperCase()}</span>}
              <b>{p.name}</b>
              <strong><AnimatedNumber value={p.score} /></strong>
            </div>
          ))}
        </div>
      ) : (
        <div className={`summary-grid ${st.teamIds.length > 2 ? 'many' : ''}`}>
          {st.teamIds.map((t) => (
            <div key={t} className={`summary-team ${t}`}>
              <h3>{st.teams[t].name}</h3>
              {!isLobby && <div className="round-pts">{(rs[t] ?? 0) >= 0 ? '+' : ''}{rs[t] ?? 0} i runden</div>}
              <div className="total"><AnimatedNumber value={st.teams[t].score} /></div>
              <small>point i alt</small>
            </div>
          ))}
        </div>
      )}
      {isLobby && <p className="tagline">Næste runde starter om lidt…</p>}
    </div>
  );
}

function Final({ view }: { view: ClientView }) {
  const st = view.state;
  return (
    <div className="tv-center summary final">
      <div className="round-no">🏆 FINALEN 🏆</div>
      <h1 className="round-name">Det endelige resultat</h1>
      <div className={`summary-grid ${st.teamIds.length > 2 ? 'many' : ''}`}>
        {st.teamIds.map((t, i) => (
          <div key={t} className={`summary-team ${t} drum`} style={{ animationDelay: `${0.6 + i * 0.8}s` }}>
            <h3>{st.teams[t].name}</h3>
            <div className="total"><AnimatedNumber value={st.teams[t].score} /></div>
            <small>point</small>
          </div>
        ))}
      </div>
      {st.winner === 'tie' && <p className="tagline tie">UAFGJORT! Det betyder… SUDDEN DEATH!</p>}
    </div>
  );
}

function Winner({ view }: { view: ClientView }) {
  const st = view.state;
  const w = st.winner;
  return (
    <div className="tv-center winner">
      <Confetti />
      <div className="trophy">🏆</div>
      {w && w !== 'tie' ? (
        <>
          <div className="round-no">VINDERNE AF {view.settings.showTitle}</div>
          <h1 className={`winner-name ${w}`}>{st.teams[w].name}</h1>
          {st.teams[w].players.length > 0 && <p className="tagline">{st.teams[w].players.join(' · ')}</p>}
        </>
      ) : (
        <h1 className="winner-name">Alle er vindere! 🎉</h1>
      )}
      <div className="final-score">
        {st.teamIds.map((t, i) => (
          <span key={t}>{i > 0 && ' – '}<span className={`fs-${t}`}>{st.teams[t].score}</span></span>
        ))}
      </div>
    </div>
  );
}

function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 140 }, (_, i) => ({
      i, left: Math.random() * 100, delay: Math.random() * 4, dur: 3 + Math.random() * 4,
      color: ['#e5484d', '#3e63dd', '#ffd166', '#ffffff', '#30a46c'][i % 5], rot: Math.random() * 360,
    })),
  );
  return (
    <div className="confetti">
      {pieces.map((p) => (
        <i key={p.i} style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, transform: `rotate(${p.rot}deg)` }} />
      ))}
    </div>
  );
}

/** Buzz-quiz: stor "sådan joiner du"-skærm, før spillet starter */
function BuzzJoin({ view }: { view: ClientView }) {
  const ready = view.state.players.filter((p) => p.ready);
  return (
    <div className="buzz-join">
      <h1>Sådan joiner du</h1>
      <div className="buzz-join-row">
        <div className="buzz-join-steps">
          <div><b>1</b> Scan QR-koden og tegn din karakter</div>
          <div><b>2</b> Skriv dit navn og tryk Klar</div>
          <div><b>3</b> Tryk BUZZ, når musikken spiller</div>
        </div>
        <JoinQr size="md" />
      </div>
      {ready.length > 0 && (
        <div className="buzz-players">
          {ready.map((p) => (
            <div key={p.id} className="buzz-player">
              {p.avatar && <img src={p.avatar} alt="" />}
              <b>{p.name}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Buzzer Ultimate Quiz: stor, animeret nedtælling (sang og spilstart) */
function BigCountdown({ until, total, label, offset }: { until: number; total: number; label: string; offset: number }) {
  const now = useNow(100);
  const ms = until - (now + offset);
  const left = Math.ceil(ms / 1000);
  if (left <= 0) return null;
  const frac = Math.max(0, Math.min(1, ms / total));
  return (
    <div className="big-countdown" key={until}>
      <div className="bc-rings"><i /><i /><i /></div>
      <div className="bc-label">{label}</div>
      <span key={left} className="bc-num">{left}</span>
      <div className="bc-bar"><b style={{ transform: `scaleX(${frac})` }} /></div>
    </div>
  );
}
/** Buzzer Ultimate Quiz: alle deltagernes karakterer øverst på skærmen */
function PlayerStrip({ view }: { view: ClientView }) {
  if (!view.state.players.length) return null;
  return (
    <div className="tv-players">
      {view.state.players.map((p) => (
        <div key={p.id} className="tv-player" style={{ '--tc': p.team ? TEAM_HEX[p.team] : '#888' } as any}>
          {p.avatar ? <img src={p.avatar} alt="" /> : <span>{p.name.slice(0, 1).toUpperCase()}</span>}
          <small>{p.name}</small>
        </div>
      ))}
    </div>
  );
}

/** Alle mod alle: rangliste over deltagerne med deres egne point */
function PlayerRanking({ view }: { view: ClientView }) {
  const ranked = [...view.state.players].sort((a, b) => b.score - a.score);
  if (!ranked.length) return null;
  return (
    <div className="tv-ranking">
      {ranked.map((p, i) => (
        <div key={p.id} className={`tv-rank ${i === 0 ? 'first' : ''}`} style={{ '--tc': p.team ? TEAM_HEX[p.team] : '#888' } as any}>
          <span className="tv-rank-pos">{i + 1}</span>
          {p.avatar ? <img src={p.avatar} alt="" /> : <span className="tv-rank-init">{p.name.slice(0, 1).toUpperCase()}</span>}
          <b>{p.name}</b>
          <strong>{p.score}</strong>
        </div>
      ))}
    </div>
  );
}

/** Alle mod alle: top 5 vises i et stort overlay efter hvert svar */
/** Fjernsynets lydudgang går i dvale efter en stilhed. En næsten lydløs tone holder den vågen. */
let keepAlive: AudioContext | null = null;
function keepAudioAlive() {
  if (keepAlive) return;
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = 40;
  gain.gain.value = 0.0005;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  keepAlive = ctx;
}

/** Alle mod alle: placeringerne sidst top 5 blev vist – så vi kan se, hvem der er gået op */
let lastTop5Ranks: Record<string, number> = {};
const TOP5_ANIMS = 8;

/** Alle mod alle: top 5 vises i et stort overlay efter hvert svar */
function Top5({ view, offset }: { view: ClientView; offset: number }) {
  const now = useNow(200);
  const until = view.state.top5Until;
  if (!until || now + offset < until) return null;
  return <Top5Board view={view} />;
}


/** Alle mod alle: otte historier, når en spiller går op og skubber den der var foran ned */
const TOP5_SCENES = 8;
/** Højden af én række på top 5 (ca.), så glidningen passer */
const TOP5_STEP_VH = 13.5;

/** Tegnede historier (ikke emojis), så de vises uanset skrifttype. Ramte karakter reagerer også. */
function SceneGraphic({ k }: { k: number }) {
  const svg: Record<number, ReactElement> = {
    1: (<><rect x="44" y="20" width="12" height="60" fill="#8b5a2b" /><rect x="20" y="10" width="60" height="22" rx="4" fill="#9aa3b5" stroke="#000" strokeWidth="3" /></>),
    2: (<path d="M8 80 Q30 18 50 58 T92 28" stroke="#c9a46b" strokeWidth="8" fill="none" strokeLinecap="round" />),
    3: (<><path d="M50 6 L68 60 L32 60 Z" fill="#e5484d" stroke="#000" strokeWidth="3" /><circle cx="50" cy="40" r="7" fill="#fff" stroke="#000" strokeWidth="3" /><path d="M38 60 L50 96 L62 60 Z" fill="#ffd21f" /></>),
    4: (<path d="M12 34 Q50 96 88 34 Q55 62 12 34 Z" fill="#ffd21f" stroke="#000" strokeWidth="3" />),
    5: (<><circle cx="50" cy="40" r="30" fill="#e5484d" stroke="#000" strokeWidth="4" /><rect x="32" y="62" width="36" height="28" rx="7" fill="#fff" stroke="#000" strokeWidth="4" /></>),
    6: (<><rect x="46" y="6" width="8" height="66" fill="#d9e2f2" stroke="#000" strokeWidth="2" /><rect x="30" y="72" width="40" height="8" fill="#8b5a2b" /><rect x="44" y="80" width="12" height="14" fill="#8b5a2b" /></>),
    7: (<><rect x="28" y="6" width="8" height="88" fill="#a5743f" /><rect x="64" y="6" width="8" height="88" fill="#a5743f" /><rect x="28" y="26" width="44" height="6" fill="#a5743f" /><rect x="28" y="48" width="44" height="6" fill="#a5743f" /><rect x="28" y="70" width="44" height="6" fill="#a5743f" /></>),
    8: (<><ellipse cx="50" cy="38" rx="26" ry="32" fill="#ff3df0" stroke="#000" strokeWidth="3" /><path d="M50 70 Q45 80 52 94" stroke="#000" strokeWidth="2" fill="none" /></>),
  };
  return <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">{svg[k]}</svg>;
}

function Top5Board({ view }: { view: ClientView }) {
  const all = [...view.state.players].sort((a, b) => b.score - a.score);
  const rankOf: Record<string, number> = Object.fromEntries(all.map((p, i) => [p.id, i + 1]));
  const top = all.slice(0, 5);
  // Hvem er gået op siden sidst, og hvem blev skubbet ned? Glidningen starter på den gamle plads
  const [{ movers, victims }] = useState(() => {
    const movers: Record<string, { from: number; to: number; dy: number }> = {};
    const victims: Record<string, { k: number; dy: number }> = {};
    for (const p of top) {
      const from = lastTop5Ranks[p.id];
      const to = rankOf[p.id];
      if (!from || !to || to >= from) continue;
      const k = 1 + Math.floor(Math.random() * TOP5_SCENES);
      movers[p.id] = { from, to, dy: (from - to) * TOP5_STEP_VH };
      const victim = top.find((x) => x.id !== p.id && lastTop5Ranks[x.id] === to);
      if (victim) victims[victim.id] = { k, dy: (to - rankOf[victim.id]) * TOP5_STEP_VH };
    }
    return { movers, victims };
  });
  useEffect(() => {
    lastTop5Ranks = rankOf;
  }, []);
  if (!top.length) return null;
  return (
    <div className="top5">
      <h1>🏆 Top 5</h1>
      <div className="top5-list">
        {top.map((p, i) => {
          const m = movers[p.id];
          const v = victims[p.id];
          // Glidningen (t5slide) bruger translate, så den kan køre sammen med historiens animation
          const style: any = { '--tc': p.team ? TEAM_HEX[p.team] : '#888' };
          if (m) {
            style['--dy'] = `${m.dy}vh`;
            Object.assign(style, { animationName: 't5slide', animationDuration: '1.2s', animationDelay: '0.3s', animationFillMode: 'both' });
          } else if (v) {
            style['--dy'] = `${v.dy}vh`;
            Object.assign(style, {
              animationName: 't5slide',
              animationDuration: '1.2s',
              animationDelay: '0.3s',
              animationFillMode: 'both',
            });
          } else {
            style.animationDelay = `${i * 0.35}s`;
          }
          return (
            <div key={p.id} className={`top5-row ${i === 0 ? 'first' : ''} ${m ? 'mover' : ''} ${v ? `victim s${v.k}` : ''}`} style={style}>
              <span className="top5-pos">{i + 1}</span>
              {p.avatar ? <img src={p.avatar} alt="" /> : <span className="top5-init">{p.name.slice(0, 1).toUpperCase()}</span>}
              <b>{p.name}</b>
              {m && <small className="top5-move">▲ {m.from} → {m.to}</small>}
              {v && <span className={`scene s${v.k}`}><SceneGraphic k={v.k} /></span>}
              <strong>{p.score}</strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}
