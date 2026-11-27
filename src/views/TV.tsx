import { useEffect, useState } from 'react';
import type { ClientView, PublicQuestion, TeamId } from '../../shared/types';
import { TEAM_IDS } from '../../shared/types';
import { useCountdown, useGame } from '../lib/socket';
import { useSfx } from '../lib/sfx';
import { AnimatedNumber, catOf, CountdownRing, Lights, Snow, useNow } from '../components/common';
import { roundIntro } from '../../shared/scripts';
import { ClipPlayer, isClip } from '../components/Clip';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function TV() {
  const { view, connected, clockOffset } = useGame('tv');
  useSfx(view);
  const [fs, setFs] = useState(!!document.fullscreenElement);
  // Browsere tillader først lyd, når der er klikket/tastet i vinduet
  const [activated, setActivated] = useState(false);
  useEffect(() => {
    const on = () => setActivated(true);
    window.addEventListener('pointerdown', on, { once: true });
    window.addEventListener('keydown', on, { once: true });
    return () => {
      window.removeEventListener('pointerdown', on);
      window.removeEventListener('keydown', on);
    };
  }, []);

  useEffect(() => {
    document.title = 'JULESHOW – TV';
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

  if (!view) return <div className="tv"><div className="tv-center"><h1 className="logo">JULESHOW</h1><p className="muted">Forbinder…</p></div></div>;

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

      <header className="tv-top">
        <div className="tv-brand">{s.showTitle}</div>
        {cat && ['roundIntro', 'question', 'roundSummary'].includes(st.phase) && (
          <div className="tv-round">
            <span>Runde {st.roundIndex + 1}{st.mode === 'full' ? ` / ${st.rounds.length}` : ''}</span>
            <b>{cat.icon} {cat.name}</b>
          </div>
        )}
        {st.phase === 'question' && round && (
          <div className="tv-qcount">Spørgsmål {st.questionIndex + 1} / {round.questionIds.length}</div>
        )}
      </header>

      <main className="tv-main" key={`${st.phase}-${st.roundIndex}-${st.current.questionId}`}>
        <Stage view={view} offset={clockOffset} />
      </main>

      {showScores && <Scoreboard view={view} />}
      <BuzzOverlay view={view} />
      {st.challenge.questionId && view.challenge && <ChallengeOverlay view={view} offset={clockOffset} />}
      {st.paused && <div className="overlay pause"><h1>PAUSE</h1><p>Vi er straks tilbage ☕</p></div>}
      {!connected && <div className="conn-lost">Forbindelsen til serveren er afbrudt – prøver igen…</div>}
      {!fs && <button className="fs-btn" onClick={toggleFs}>⛶ Fuld skærm (F)</button>}
      {!activated && <div className="sound-hint">🔊 Klik én gang på TV-skærmen for at tillade lyd og klip</div>}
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
          <div className="versus">
            <TeamName team="red" view={view} />
            <span className="vs">VS</span>
            <TeamName team="blue" view={view} />
          </div>
          <p className="tagline">{st.rounds.length} runder · Kun ét hold kan vinde</p>
        </div>
      );
    case 'roundIntro':
      return (
        <div className="tv-center round-intro">
          <div className="round-no">RUNDE {st.roundIndex + 1}</div>
          <div className="round-icon">{cat?.icon}</div>
          <h1 className="round-name">{cat?.name}</h1>
          <p className="round-desc">{cat?.description}</p>
          <RoundRules view={view} />
          <p className="intro-wait">Gør jer klar – quizmaster starter runden om lidt…</p>
        </div>
      );
    case 'question':
    case 'suddenDeath':
      return (
        <>
          {st.phase === 'suddenDeath' && <div className="sd-banner">⚡ SUDDEN DEATH ⚡ Første rigtige svar vinder!</div>}
          {view.question ? <QuestionCard view={view} q={view.question} offset={offset} /> : <div className="tv-center"><p className="muted">Ingen flere spørgsmål</p></div>}
        </>
      );
    case 'roundSummary':
    case 'lobby':
      return <Summary view={view} />;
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
  const intro = roundIntro(round.categoryId, view.settings, round.questionIds.length);
  return (
    <div className="intro-board">
      <div className="intro-col">
        <h4>Sådan spiller I</h4>
        {intro.rules.map((r, i) => (
          <div key={r} className="intro-rule" style={{ animationDelay: 1 + i * 0.25 + "s" }}><span>{i + 1}</span>{r}</div>
        ))}
      </div>
      <div className="intro-col">
        <h4>Point</h4>
        {intro.points.map((r, i) => (
          <div key={r} className="intro-points" style={{ animationDelay: 1.4 + i * 0.2 + "s" }}>★ {r}</div>
        ))}
        <div className="intro-count">{round.questionIds.length} spørgsmål</div>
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
      </div>
    );
  }

  return (
    <div className={`qcard type-${q.type} ${revealed ? 'revealed' : ''}`}>
      <div className="qmeta">
        <span className="chip" style={{ background: cat?.color }}>{cat?.icon} {q.subtype ?? cat?.short}</span>
        <span className={`diff ${q.difficulty}`}>{q.difficulty === 'easy' ? '●○○' : q.difficulty === 'medium' ? '●●○' : '●●●'}</span>
      </div>
      {showTimer && <div className="qtimer"><CountdownRing seconds={secs} total={st.timer.duration} size={130} /></div>}

      {q.type === 'beforeafter' && <div className="big-year">{q.year}</div>}
      {q.media?.kind === 'emoji' && <div className="emoji-media">{q.media.src}</div>}
      {q.media?.kind === 'image' && <img className="img-media" src={q.media.src} alt="" />}
      {isClip(q.media) && <ClipPlayer media={q.media!} clip={st.clip ?? { playing: false, seq: 0 }} />}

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

      {q.options && q.options.length > 0 && (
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

      {revealed && (
        <div className="answer">
          <div className="answer-label">Svar</div>
          <div className="answer-text">{q.song && q.type !== 'music' ? `${q.answer} – ${q.song.title} (${q.song.artist}, ${q.song.year})` : q.answer}</div>
          {q.type === 'music' && q.song && <div className="answer-sub">Udgivet {q.song.year}</div>}
          {q.explanation && q.type !== 'music' && <div className="answer-sub">{q.explanation}</div>}
        </div>
      )}

      <Awarded view={view} />
    </div>
  );
}

function MusicPanel({ view }: { view: ClientView }) {
  const st = view.state;
  const s = view.settings;
  const isMusicRound = view.question?.category === 'musik';
  return (
    <div className="music-panel">
      <div className={`eq ${st.music.playing ? 'on' : ''}`}>
        {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ animationDelay: `${(i * 0.07) % 0.9}s` }} />)}
      </div>
      {isMusicRound && (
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
      {TEAM_IDS.filter((t) => a[t]).map((t) => (
        <div key={t} className={`award ${t}`}>+{a[t]} {view.state.teams[t].name}</div>
      ))}
    </div>
  );
}

function Scoreboard({ view }: { view: ClientView }) {
  const st = view.state;
  const lead = st.teams.red.score === st.teams.blue.score ? null : st.teams.red.score > st.teams.blue.score ? 'red' : 'blue';
  return (
    <footer className="scoreboard">
      {TEAM_IDS.map((t) => (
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
  const fresh = b.at ? now + 0 - b.at < 2200 : false;
  const label = b.steal ? 'FÅR CHANCEN!' : b.mode === 'individual' ? 'HAR BUZZEREN!' : 'BUZZEDE FØRST!';
  return (
    <>
      {fresh && (
        <div className={`buzz-flash ${b.winner}`}>
          <div className="buzz-burst" />
          <h1>{b.player ? `${b.player} (${team.name})` : team.name}</h1>
          <h2>{label}</h2>
        </div>
      )}
      <div className={`buzz-banner ${b.winner}`}>🔔 {b.player ?? team.name} {b.steal ? 'får chancen' : 'svarer'}</div>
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
  const rs = { red: 0, blue: 0 };
  for (const e of st.log) if (e.round === st.roundIndex) rs[e.team] += e.delta;
  const cat = catOf(view, st.rounds[st.roundIndex]?.categoryId);
  return (
    <div className="tv-center summary">
      <div className="round-no">{isLobby ? 'STILLINGEN' : `EFTER RUNDE ${st.roundIndex + 1}`}</div>
      {!isLobby && <h1 className="round-name small">{cat?.icon} {cat?.name}</h1>}
      <div className="summary-grid">
        {TEAM_IDS.map((t) => (
          <div key={t} className={`summary-team ${t}`}>
            <h3>{st.teams[t].name}</h3>
            {!isLobby && <div className="round-pts">{rs[t] >= 0 ? '+' : ''}{rs[t]} i runden</div>}
            <div className="total"><AnimatedNumber value={st.teams[t].score} /></div>
            <small>point i alt</small>
          </div>
        ))}
      </div>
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
      <div className="summary-grid">
        {TEAM_IDS.map((t, i) => (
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
        <h1 className="winner-name">Begge hold vinder! 🎉</h1>
      )}
      <div className="final-score">
        <span className="red">{st.teams.red.score}</span> – <span className="blue">{st.teams.blue.score}</span>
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
