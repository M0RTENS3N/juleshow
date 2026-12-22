import { DEFAULT_JEO_COLUMNS, GAK_SUBTYPES, FILM_SUBTYPES } from '../../shared/jeopardy';
import { JeoColumnPicker } from '../components/JeoColumnPicker';
import { TEAM_HEX } from '../../shared/board';
import { PollBars } from '../components/JoinQr';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CategoryId, ClientView, PublicQuestion, Song, TeamId } from '../../shared/types';
import { TEAM_COLOR_NAME, TEAM_KEYS, turnTeam, jeoTurnTeam, buzzSpeedPoints } from '../../shared/types';
import { MODE_INFO, isJeopardyCat } from '../../shared/categories';
import { api, useCountdown, useGame, type Send } from '../lib/socket';
import { useSfx } from '../lib/sfx';
import { setMusicVolume, useMusic } from '../lib/music';
import { catOf, CountdownRing, navigate, useNow, useShortcuts } from '../components/common';
import { roundIntro } from '../../shared/scripts';
import { BoardPanel } from '../components/Board';
import { songCatNames } from '../../shared/music';
import { SongCatPicker } from '../components/SongCatPicker';
import { TeamsEditor, toPayload, toRows, type TeamRow } from '../components/TeamsEditor';
import { clipLabel, isClip, youtubeId } from '../components/Clip';

export async function openTV() {
  let features = 'popup,width=1280,height=720';
  try {
    if ('getScreenDetails' in window) {
      const d = await (window as any).getScreenDetails();
      const other = d.screens.find((s: any) => s !== d.currentScreen);
      if (other) features = `popup,left=${other.availLeft},top=${other.availTop},width=${other.availWidth},height=${other.availHeight}`;
    }
  } catch {
    /* brugeren afviste skærmadgang – åbn normalt vindue */
  }
  window.open('/tv', 'juleshow-tv', features);
}

const PHASE_LABEL: Record<string, string> = {
  menu: 'Ingen aktivt spil', intro: 'Intro', roundIntro: 'Rundeintro', question: 'Spørgsmål', roundSummary: 'Rundeoversigt',
  lobby: 'Lobby (fri spiltilstand)', final: 'Finale', suddenDeath: 'Sudden death', winner: 'Vinderkåring',
};

export default function Quizmaster() {
  const { view, connected, presence, send, clockOffset } = useGame('qm');
  useSfx(view);
  useShortcuts(send);
  const music = useMusic(view?.settings.musicSource ?? 'manual', (m) => send('music:state', m));
  const qid = view?.state.current.questionId;

  useEffect(() => {
    document.title = 'QUIZ MASTERS – Quizmaster';
  }, []);
  // Stop musikken, når spørgsmålet, runden eller fasen skifter (fx til rundeopsummering)
  useEffect(() => {
    music.stop();
  }, [qid, view?.state.roundIndex, view?.state.phase]);

  if (!view) return <div className="qm"><p className="muted pad">Forbinder til serveren…</p></div>;
  const st = view.state;

  if (!st.gameId) {
    return (
      <div className="qm empty-state">
        <h1>Intet aktivt spil</h1>
        <button className="btn gold" onClick={() => navigate('/setup?mode=full')}>Start fuldt spil</button>
        <button className="btn" onClick={() => navigate('/setup?mode=free')}>Fri spiltilstand</button>
        <button className="btn ghost" onClick={() => navigate('/')}>Til menuen</button>
      </div>
    );
  }

  return (
    <div className="qm">
      <header className="qm-top">
        <button className="btn ghost sm" onClick={() => navigate('/')}>☰ Menu</button>
        <div className="qm-brand">{view.settings.showTitle} <small>Quizmaster</small></div>
        <span className={`dot ${connected ? 'ok' : 'bad'}`}>{connected ? 'Server forbundet' : 'Ingen forbindelse!'}</span>
        <span className={`dot ${presence.tv ? 'ok' : 'warn'}`}>{presence.tv ? `TV forbundet (${presence.tv})` : 'TV ikke åbent'}</span>
        <div className="spacer" />
        <button className="btn sm" onClick={openTV}>📺 Åbn TV-visning</button>
        <button className={`btn sm ${st.paused ? 'gold' : ''}`} onClick={() => send('game:pause')}>{st.paused ? '▶ Genoptag' : '⏸ Pause'}</button>
        <MusicVolume view={view} />
        <button className="btn sm ghost" onClick={() => fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sfxEnabled: !view.settings.sfxEnabled }) })}>
          {view.settings.sfxEnabled ? '🔊 Lyd' : '🔇 Lyd fra'}
        </button>
      </header>

      <GuideBar view={view} send={send} />
      <div className="qm-grid">
        <aside className="qm-left">
          <RoundList view={view} send={send} />
        </aside>

        <section className="qm-center">
          <div className="phase-bar">
            <span className="phase-label">{PHASE_LABEL[st.phase]}</span>
            <FlowButton view={view} send={send} />
          </div>
          {st.rounds[st.roundIndex] && ['roundIntro', 'question', 'roundSummary'].includes(st.phase) && (
            <IntroScript view={view} defaultOpen={st.phase === 'roundIntro'} key={`${st.roundIndex}-${st.phase === 'roundIntro'}`} />
          )}
          <CenterPanel view={view} send={send} music={music} />
        </section>

        <aside className="qm-right">
          {!view.state.buzzQuiz && !isJeopardyCat(view.state.rounds[view.state.roundIndex]?.categoryId) && <BuzzerPanel view={view} send={send} />}
          {!isJeopardyCat(view.state.rounds[view.state.roundIndex]?.categoryId) && <PhonePanel view={view} send={send} />}
          {view.state.board?.enabled && <BoardPanel view={view} />}
          <ScorePanel view={view} send={send} />
          <TimerPanel view={view} send={send} offset={clockOffset} />
          <details className="qm-fold">
            <summary>⚡ Udfordringer</summary>
            <ChallengePanel view={view} send={send} />
          </details>
          <details className="qm-fold">
            <summary>📜 Historik og fortryd</summary>
            <LogPanel view={view} send={send} />
          </details>
        </aside>
      </div>
    </div>
  );
}

function FlowButton({ view, send }: { view: ClientView; send: Send }) {
  const st = view.state;
  const round = st.rounds[st.roundIndex];
  const last = round && st.questionIndex >= round.questionIds.length - 1;
  const lastRound = st.roundIndex >= st.rounds.length - 1;
  let label = 'Næste ▶';
  switch (st.phase) {
    case 'intro': label = 'Start runde 1 ▶'; break;
    case 'roundIntro': label = 'Start runden – første spørgsmål ▶'; break;
    case 'question':
      if (isJeopardyCat(round?.categoryId)) label = st.jeopardy?.active ? '↩ Tilbage til tavlen' : 'Afslut jeopardy-runden ▶';
      else label = last ? 'Afslut runden ▶' : 'Næste spørgsmål ▶';
      break;
    case 'roundSummary': label = lastRound ? (st.mode === 'full' ? 'Til finalen ▶' : 'Tilbage til lobby ▶') : `Runde ${st.roundIndex + 2} ▶`; break;
    case 'lobby': label = lastRound ? 'Afslut spillet – finale ▶' : `Start runde ${st.roundIndex + 2} ▶`; break;
    case 'final': label = st.winner === 'tie' ? 'Start sudden death ⚡' : 'Kår vinderen 🏆'; break;
    case 'suddenDeath': return <span className="muted">Giv point til det hold, der svarer rigtigt først</span>;
    case 'winner': return <button className="btn gold" onClick={() => navigate('/setup?mode=full')}>Nyt spil</button>;
  }
  return <button className="btn gold big" onClick={() => send('flow:next')}>{label}</button>;
}

function RoundList({ view, send }: { view: ClientView; send: Send }) {
  const st = view.state;
  return (
    <div className="panel">
      <h3>Runder</h3>
      <ol className="round-list">
        {st.rounds.map((r, i) => {
          const c = catOf(view, r.categoryId);
          const active = i === st.roundIndex;
          return (
            <li key={i} className={`${active ? 'active' : ''} ${i < st.roundIndex ? 'done' : ''}`}>
              <button onClick={() => confirm(`Gå til runde ${i + 1}: ${c?.name}?`) && send('round:goto', { index: i })}>
                <span>{c?.icon}</span> {r.label ?? c?.name} <small>{isJeopardyCat(r.categoryId) ? 'tavle' : `${r.questionIds.length} sp.`}</small>
                {r.songCats?.length ? <div className="round-songcats">{songCatNames(r.songCats)}</div> : null}
              </button>
              {active && st.phase === 'question' && (
                <ol className="q-list">
                  {r.questionIds.map((id, qi) => (
                    <li key={id} className={qi === st.questionIndex ? 'active' : qi < st.questionIndex ? 'done' : ''}>
                      <button onClick={() => send('q:goto', { index: qi })}>Spørgsmål {qi + 1}</button>
                    </li>
                  ))}
                </ol>
              )}
              {i > st.roundIndex && st.mode === 'free' && (
                <button className="x" title="Fjern runde" onClick={() => send('round:remove', { index: i })}>✕</button>
              )}
            </li>
          );
        })}
      </ol>
      <div className="row wrap">
        {st.phase === 'question' && <button className="btn sm" onClick={() => send('round:end')}>Afslut runde nu</button>}
        {st.mode === 'full' && st.phase !== 'final' && st.phase !== 'winner' && (
          <button className="btn sm ghost" onClick={() => confirm('Spring direkte til finalen?') && send('flow:final')}>Til finale</button>
        )}
        {st.mode === 'free' && st.phase !== 'lobby' && <button className="btn sm ghost" onClick={() => send('flow:lobby')}>Til lobby</button>}
      </div>
      {(st.mode === 'free' || st.phase === 'lobby') && <AddRound view={view} send={send} />}
    </div>
  );
}

function AddRound({ view, send }: { view: ClientView; send: Send }) {
  const [cat, setCat] = useState<CategoryId>('jul');
  const [count, setCount] = useState(5);
  const [songCats, setSongCats] = useState<string[]>(['alle']);
  const [jeoColumns, setJeoColumns] = useState<string[]>(DEFAULT_JEO_COLUMNS);
  const isMusic = cat === 'musik';
  const isJeo = cat === 'jeopardy';
  // Jeopardy er én samlet tavle – der kan ikke tilføjes andre runder, når den er med
  if (view.state.rounds.some((r) => isJeopardyCat(r.categoryId))) {
    return <div className="add-round"><h4>Jeopardy-tavlen er med – andre runder kan ikke tilføjes</h4></div>;
  }
  return (
    <div className="add-round">
      <h4>Tilføj runde</h4>
      <select value={cat} onChange={(e) => setCat(e.target.value as CategoryId)}>
        {view.categories.filter((c) => c.id !== 'udfordring').map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
      </select>
      {!isJeopardyCat(cat) && <input type="number" min={1} max={60} value={count} onChange={(e) => setCount(+e.target.value)} />}
      {isMusic && <SongCatPicker value={songCats} onChange={setSongCats} />}
      {isJeo && <JeoColumnPicker value={jeoColumns} onChange={setJeoColumns} />}
      <button className="btn sm" onClick={() => send('round:add', { categoryId: cat, count, songCats: isMusic ? songCats : undefined, jeoColumns: isJeo ? jeoColumns : undefined })}>+ Tilføj</button>
      <button className="btn sm gold" onClick={() => send('round:add', { categoryId: cat, count, songCats: isMusic ? songCats : undefined, jeoColumns: isJeo ? jeoColumns : undefined, start: true })}>Start nu</button>
    </div>
  );
}

type MusicApi = ReturnType<typeof useMusic>;

function CenterPanel({ view, send, music }: { view: ClientView; send: Send; music: MusicApi }) {
  const st = view.state;
  const q = view.question;
  if (['question', 'roundIntro'].includes(st.phase) && isJeopardyCat(st.rounds[st.roundIndex]?.categoryId)) return <JeopardyControl view={view} send={send} music={music} />;
  if (st.phase === 'question' || st.phase === 'suddenDeath') {
    if (!q) return <div className="panel"><p>Ingen spørgsmål i denne runde. <button className="btn sm" onClick={() => send('q:skip')}>Hent et spørgsmål</button></p></div>;
    return <QuestionControl view={view} send={send} q={q} music={music} />;
  }
  const round = st.rounds[st.roundIndex];
  const cat = catOf(view, round?.categoryId);
  return (
    <div className="panel">
      {st.phase === 'intro' && <p className="lead">TV'et viser introen med holdnavnene. Præsentér holdene, og tryk "Start runde 1".</p>}
      {st.phase === 'roundIntro' && <p className="lead">TV'et viser introen til <b>Runde {st.roundIndex + 1} – {cat?.name}</b> og hvordan spørgsmålene stilles. Læs manuskriptet ovenfor højt, og tryk så "Start runden".</p>}
      {st.phase === 'roundSummary' && <p className="lead">Pointoversigt efter runden vises på TV'et.</p>}
      {st.phase === 'lobby' && <p className="lead">Fri spiltilstand: vælg eller tilføj næste runde i venstre side. Pointene gemmes.</p>}
      {st.phase === 'final' && <p className="lead">Finalen: TV'et afslører slutstillingen. {st.winner === 'tie' ? 'Det er uafgjort – start sudden death!' : ''}</p>}
      {st.phase === 'winner' && <p className="lead">🏆 Vinderen er kåret!</p>}
      {view.nextQuestion && st.phase === 'roundIntro' && <NextPreview q={view.nextQuestion} />}
      {st.phase === 'final' && (
        <div className="row wrap">
          {st.teamIds.map((t) => <button key={t} className="btn" onClick={() => send('flow:winner', { team: t })}>Kår {st.teams[t].name}</button>)}
          <button className="btn" onClick={() => send('flow:suddenDeath')}>Sudden death alligevel</button>
        </div>
      )}
    </div>
  );
}

function JeopardyControl({ view, send, music }: { view: ClientView; send: Send; music: MusicApi }) {
  const st = view.state;
  const jeo = st.jeopardy;
  // Før runden starter kan tavlen kun redigeres, ikke spilles
  const preview = st.phase !== 'question';
  // Redigér felterne: klik på et felt for at vælge et andet spørgsmål eller en anden sang
  const [edit, setEdit] = useState(false);
  const [pick, setPick] = useState<{ col: number; row: number } | null>(null);
  const [options, setOptions] = useState<{ id: string; label: string; answer: string; points?: number; song?: Song }[]>([]);
  const [search, setSearch] = useState('');
  // Antal hold og navne kan rettes, før tavlen er startet
  const [teamsOpen, setTeamsOpen] = useState(false);
  const [teamRows, setTeamRows] = useState<TeamRow[]>([]);
  useEffect(() => {
    if (!pick || !jeo) return;
    const key = jeo.columns[pick.col]?.key ?? '';
    fetch('/api/jeo-options?key=' + encodeURIComponent(key)).then((r) => r.json()).then(setOptions).catch(() => setOptions([]));
  }, [pick?.col, pick?.row]);
  const q = view.question;
  const active = jeo?.active;
  const cell = active ? jeo?.columns[active.col]?.cells[active.row] : null;
  const played = useRef<string | null>(null);
  // Når et felt vælges, spilles sangen automatisk i feltets antal sekunder
  useEffect(() => {
    if (active && cell && q?.song && played.current !== q.id) {
      played.current = q.id;
      music.play(q.song, cell.seconds);
    }
  }, [q?.id, active?.col, active?.row]);
  if (!jeo) return <div className="panel"><p>Tavlen er ikke klar. Gå til runden igen.</p></div>;
  const rows = jeo.columns[0]?.cells.length ?? 0;
  const canChangeTeams = st.phase === 'roundIntro' && !jeo.columns.some((c) => c.cells.some((x) => x.used));
  // Hvad der ligger på det valgte felt nu, så man kan se hvad der skal rettes
  const picked = pick ? jeo.columns[pick.col]?.cells[pick.row] : undefined;
  const pickedId = picked?.questionId ?? (picked?.songId ? 'song:' + picked.songId : null);
  const pickedOpt = options.find((o) => o.id === pickedId);
  return (
    <>
      <div className="panel">
        <h3>🎹 Jeopardy {active ? '' : '– vælg et felt'}</h3>
        <p className="lead">🎯 Tur: <b>{st.teams[jeoTurnTeam(st)].name}</b> – vælger felt. Forkert svar trækker feltets point fra.</p>
        <p className="muted small">Klik på et felt. Sangfelter spiller sangen i det valgte antal sekunder; spørgsmålsfelter viser spørgsmålet.</p>
        <div className="row wrap">
          <button className={`btn sm ${edit ? 'gold' : ''}`} onClick={() => { setEdit(!edit); setPick(null); }}>{edit ? '✓ Færdig med at redigere' : '✏️ Redigér felter'}</button>
          <button className="btn sm" onClick={() => { const name = prompt('Navn på quizzen?'); if (name) send('quiz:save', { name }); }}>💾 Gem quizzen</button>
          {canChangeTeams && <button className="btn sm" onClick={() => { setTeamRows(toRows(st.teamIds.map((t) => st.teams[t]))); setTeamsOpen(!teamsOpen); }}>👥 Hold ({st.teamIds.length})</button>}
        </div>
        {canChangeTeams && teamsOpen && (
          <div style={{ marginTop: 12 }}>
            <TeamsEditor teams={teamRows} onChange={setTeamRows} />
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn sm gold" onClick={() => { send('teams:set', { teams: toPayload(teamRows) }); setTeamsOpen(false); }}>Gem hold</button>
            </div>
          </div>
        )}
        <div className="jeo-qm" style={{ gridTemplateColumns: `repeat(${jeo.columns.length}, 1fr)` }}>
          {jeo.columns.map((c) => <div key={c.name} className="jeo-qm-head">{c.name}</div>)}
          {Array.from({ length: rows }, (_, r) =>
            jeo.columns.map((c, ci) => {
              const x = c.cells[r];
              const isActive = active?.col === ci && active?.row === r;
              return (
                <button key={ci + '-' + r} className={`jeo-qm-cell ${isActive ? 'active' : ''} ${edit && pick?.col === ci && pick?.row === r ? 'picking' : ''}`} disabled={!edit && (preview || x.used || (!x.songId && !x.questionId))} onClick={() => (edit ? setPick({ col: ci, row: r }) : send('jeo:pick', { col: ci, row: r }))}>
                  {x.used ? '✓' : <>{x.label ?? (x.seconds + ' sek')}<small>{x.points}p</small></>}
                </button>
              );
            }),
          )}
        </div>
      </div>
      {edit && <AddQuestionForm />}
      {edit && pick && (
        <div className="panel">
          <h3>Vælg til feltet: {jeo.columns[pick.col]?.name} · {jeo.columns[pick.col]?.cells[pick.row]?.points} point</h3>
          <p className="muted small">Nu på feltet: <b>{pickedOpt ? `${pickedOpt.label} – ${pickedOpt.answer}` : (picked?.label ?? 'ingen')}</b></p>
          <input className="search" placeholder="Søg i listen…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '100%', marginBottom: 10 }} />
          {options.length === 0 && <p className="muted">Ingen muligheder i denne kategori.</p>}
          <div className="pick-list">
            {options
              .filter((o) => {
                const t = search.trim().toLowerCase();
                return !t || o.label.toLowerCase().includes(t) || o.answer.toLowerCase().includes(t);
              })
              .map((o) => (
                <div key={o.id} className="pick-row">
                  <div>
                    <b>{o.label}</b>
                    <small>{o.answer}{o.points ? ` · ${o.points} p` : ''}</small>
                  </div>
                  <div className="row">
                    {o.song && (
                      <>
                        <button className="btn sm" title="Afspil 15 sekunder" onClick={() => music.play(o.song!, 15)}>▶ Hør</button>
                        <button className="btn sm ghost" title="Stop" onClick={() => music.stop()}>■</button>
                      </>
                    )}
                    <button className="btn sm gold" onClick={() => { music.stop(); send('jeo:swap', { col: pick.col, row: pick.row, id: o.id }); setPick(null); }}>Vælg</button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
      {active && q && <QuestionControl view={view} send={send} q={q} music={music} />}
    </>
  );
}

const JEO_POINTS = [100, 200, 300, 400, 500];
const JEO_DIFFICULTY = { 100: 'easy', 200: 'easy', 300: 'medium', 400: 'hard', 500: 'hard' } as const;
// Film-kolonnerne til jeopardy, uden Filmklip (dem laver man i klip-valget)
const JEO_FILM = FILM_SUBTYPES.filter((x) => x !== 'Filmklip');

/** Egne spørgsmål til Året der Gak og Film – vises når man redigerer felterne */
function AddQuestionForm() {
  const [column, setColumn] = useState('gak|' + GAK_SUBTYPES[0]);
  const [pts, setPts] = useState(100);
  const [qText, setQText] = useState('');
  const [aText, setAText] = useState('');
  const [msg, setMsg] = useState('');
  const addQuestion = async () => {
    const [cat, sub] = column.split('|');
    if (!qText.trim() || !aText.trim()) return setMsg('Skriv både spørgsmål og svar');
    await fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: cat === 'gak' ? 'gak' : 'filmjeopardy', type: 'open', difficulty: JEO_DIFFICULTY[pts as keyof typeof JEO_DIFFICULTY], question: qText.trim(), answer: aText.trim(), subtype: sub, points: pts }),
    });
    setQText('');
    setAText('');
    setMsg('Spørgsmålet er gemt – det kan nu vælges til et felt med ' + pts + ' point');
  };
  return (
    <div className="panel">
      <h3>Tilføj egne spørgsmål</h3>
      <p className="muted small">Der skal være et felt med samme point, før spørgsmålet kan vælges.</p>
      <div className="row wrap" style={{ marginTop: 10 }}>
        <label>Kolonne
          <select value={column} onChange={(e) => setColumn(e.target.value)}>
            <optgroup label="Året der Gak">
              {GAK_SUBTYPES.map((x) => <option key={x} value={'gak|' + x}>{x}</option>)}
            </optgroup>
            <optgroup label="Film">
              {JEO_FILM.map((x) => <option key={x} value={'film|' + x}>{x}</option>)}
            </optgroup>
          </select>
        </label>
        <label>Point
          <select value={pts} onChange={(e) => setPts(+e.target.value)}>
            {JEO_POINTS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
      </div>
      <label style={{ display: 'block', marginTop: 10 }}>Spørgsmål
        <input className="search" style={{ width: '100%' }} value={qText} onChange={(e) => setQText(e.target.value)} placeholder="Hvem er …?" />
      </label>
      <label style={{ display: 'block', marginTop: 10 }}>Svar
        <input className="search" style={{ width: '100%' }} value={aText} onChange={(e) => setAText(e.target.value)} />
      </label>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn gold" onClick={addQuestion}>Gem spørgsmål</button>
        {msg && <span className="muted">{msg}</span>}
      </div>
    </div>
  );
}

function NextPreview({ q }: { q: PublicQuestion }) {
  return (
    <div className="next-preview">
      <small>Næste spørgsmål</small>
      <div>{q.type === 'music' && q.song ? `🎵 ${q.song.title} – ${q.song.artist}` : q.question}</div>
      <small className="gold-text">Svar: {q.answer}</small>
    </div>
  );
}

function QuestionControl({ view, send, q, music }: { view: ClientView; send: Send; q: PublicQuestion; music: MusicApi }) {
  // Buzz-musik: musikken starter, når spørgsmålet vises, og stopper, så snart nogen buzzer
  const autoPlayed = useRef<string | null>(null);
  const winnerNow = useRef<string | null>(null);
  winnerNow.current = view.state.buzzer.winner;
  useEffect(() => {
    const st = view.state;
    if (view.settings.theme !== 'buzz' || !q.song || q.type !== 'music') return;
    if (st.phase !== 'question' || !st.current.shown || st.buzzer.winner) return;
    if (autoPlayed.current === q.id) return;
    autoPlayed.current = q.id;
    // Nedtælling på TV'et, og sangen spiller hele vejen, indtil nogen buzzer (stoppes i næste effekt)
    send('music:countdown', { seconds: 3 });
    const song = q.song;
    // Hvis nogen buzzer under nedtællingen, starter sangen ikke
    const t = setTimeout(() => {
      if (!winnerNow.current) music.play(song, 0);
    }, 3000);
    return () => clearTimeout(t);
  }, [view.state.current.shown, view.state.buzzer.winner, q.id]);
  useEffect(() => {
    if (view.state.buzzer.winner) music.stop();
  }, [view.state.buzzer.winner]);
  // Først til buzz: et forkert svar fortsætter sangen fra det sted, den stoppede, for dem der ikke har buzzet
  const lastWinner = useRef<string | null>(null);
  useEffect(() => {
    const st = view.state;
    const w = st.buzzer.winner;
    if (lastWinner.current && !w && st.buzzQuiz && q.type === 'music' && q.song && !st.current.revealed && st.phase === 'question' && st.music.resumeMs != null) {
      music.play(q.song, 0, (q.song.startMs ?? 0) + st.music.resumeMs);
    }
    lastWinner.current = w;
  }, [view.state.buzzer.winner]);
  const st = view.state;
  const s = view.settings;
  const cat = catOf(view, q.category);
  const c = st.current;
  const roundCat = st.phase === 'question' ? st.rounds[st.roundIndex]?.categoryId ?? q.category : q.category;
  const mode = st.phase === 'suddenDeath' ? 'buzz' : s.categories[roundCat]?.mode ?? 'buzz';
  const isBuzzer = !isJeopardyCat(roundCat) && (mode === 'buzz' || cat?.scoring === 'buzzer' || st.phase === 'suddenDeath');
  const turn = mode === 'alternate' ? turnTeam(st) : null;
  // Jeopardy: kun holdet med tur kan få point
  const jeoOn = !!st.jeopardy?.active && isJeopardyCat(st.rounds[st.roundIndex]?.categoryId);
  const awardTeams = jeoOn ? [jeoTurnTeam(st)] : st.teamIds;
  const ffa = st.freeForAll;
  const awardList = ffa
    ? st.players.filter((x) => x.team).map((x) => ({ key: x.id, team: x.team!, name: x.name, playerId: x.id }))
    : awardTeams.map((t) => ({ key: t, team: t, name: st.teams[t].name, playerId: undefined as string | undefined }));
  const jeoCell = st.jeopardy?.active ? st.jeopardy.columns[st.jeopardy.active.col]?.cells[st.jeopardy.active.row] : null;
  const pts = (() => {
    if (jeoCell) return jeoCell.points;
    // Først til buzz: point efter hvor hurtigt der buzzes (samme regel som serveren)
    if (st.buzzQuiz && q.type === 'music' && q.category === 'musik' && !st.rounds[st.roundIndex]?.songChoice) {
      return buzzSpeedPoints(st.buzzer.speedMs ?? 0);
    }
    if (q.type === 'music' && q.category === 'musik') return s.musicPoints[c.attempt - 1] ?? 1;
    if (q.type === 'clues') return s.cluePoints[c.clueIndex] ?? 1;
    return q.points ?? s.categories[q.category]?.points ?? cat?.points ?? 1;
  })();

  // Pointvælger: holdet med tur vælger værdien, før spørgsmålet vises
  const pp = view.state.pointPick;
  const ppTurn = view.state.teamIds[(view.state.questionIndex) % view.state.teamIds.length];
  return (
    <>
      {pp && view.state.phase === 'question' && pp.picked == null && (
        <div className="panel pick-panel">
          <b>Pointvælger – {view.state.teams[ppTurn].name} vælger værdi</b>
          <div className="row wrap">
            {pp.available.map((v) => (
              <button key={v} className="btn gold" onClick={() => send('pp:pick', { value: v })}>{v} point</button>
            ))}
          </div>
        </div>
      )}
      <div className="panel qpanel">
        <div className="qhead">
          <span className="chip" style={{ background: cat?.color }}>{cat?.icon} {cat?.short}{q.subtype ? ` · ${q.subtype}` : ''}</span>
          <span className={`diff ${q.difficulty}`}>{q.difficulty === 'easy' ? 'Let' : q.difficulty === 'medium' ? 'Middel' : 'Svær'}</span>
          <span className="pts">Værdi nu: <b>{pts} point</b></span>
          <span className="muted small">ID: {q.id}</span>
        </div>
        {q.media?.kind === 'emoji' && <div className="qm-emoji">{q.media.src}</div>}
        {q.media?.kind === 'image' && <img className="qm-img" src={q.media.src} alt="" />}
        {isClip(q.media) && (
          <div className="clip-ctrl">
            <b>🎬 {clipLabel(q.media!)}</b>
            <button className={`btn big ${st.clip?.playing ? '' : 'gold'}`} onClick={() => send('clip:play')}>{st.clip?.playing ? '↺ Afspil klip igen' : '▶ Afspil klip på TV'}</button>
            <button className="btn" disabled={!st.clip?.playing} onClick={() => send('clip:stop')}>■ Stop klip</button>
            {q.media!.kind === 'youtube' ? (
              <a className="small" href={`https://www.youtube.com/watch?v=${youtubeId(q.media!.src)}&t=${q.media!.start ?? 0}`} target="_blank" rel="noreferrer">Se klippet selv (åbner YouTube)</a>
            ) : (
              <details className="small"><summary>Forhåndsvis klip (uden lyd på TV)</summary>{q.media!.kind === 'audio' ? <audio src={q.media!.src} controls /> : <video className="qm-img" src={q.media!.src} controls />}</details>
            )}
            <span className="muted small">Klippet afspilles på TV'et med lyd. "Afspil" viser også spørgsmålet på TV.</span>
          </div>
        )}
        <div className={`mode-bar mode-${mode}`}>
          <span>{MODE_INFO[mode].icon} {MODE_INFO[mode].title}</span>
          {turn && <b className={`turn-chip ${turn}`}>🎯 Tur: {st.teams[turn].name}</b>}
          {mode === 'write' && <small>Giv point til hvert hold med rigtigt svar</small>}
        </div>
        {roundCat === 'reaktion' && st.phase === 'question' && (
          <div className={`solo-bar ${c.solo && s.soloEnabled !== false ? 'on' : ''}`}>
            <label className="check">
              <input type="checkbox" checked={s.soloEnabled !== false} onChange={async (e) => {
                await api('/api/settings', 'PUT', { soloEnabled: e.target.checked });
                if (!e.target.checked && c.solo) send('q:solo', { on: false });
              }} /> SOLO i Reaktionskampen
            </label>
            {s.soloEnabled !== false && (
              <>
                <span>{c.solo ? '🔴 SOLO-spørgsmål: kun personen, der buzzer, må svare (står på TV)' : 'Almindeligt spørgsmål – holdet må svare'}</span>
                <button className="btn sm" onClick={() => send('q:solo', { on: true })}>{c.solo ? 'Flyt SOLO' : 'Gør til SOLO'}</button>
                {c.solo && <button className="btn sm ghost" onClick={() => send('q:solo', { on: false })}>Fjern SOLO</button>}
              </>
            )}
          </div>
        )}
        <h2 className="qm-question">{q.type === 'beforeafter' ? `${q.question}` : q.question}</h2>
        {q.clues && (
          <div className="clue-ctrl">
            <small className="muted">Læs ledetråden højt, og vis den derefter på TV. Pointene følger den sidst viste ledetråd.</small>
            {q.clues.map((cl, i) => {
              const onTv = (c.shown || c.revealed) && i <= c.clueIndex;
              const next = !onTv && (i === 0 || ((c.shown || c.revealed) && i === c.clueIndex + 1));
              return (
                <div key={i} className={`clue-row ${onTv ? 'on' : ''}`}>
                  <span className="clue-n">{i + 1}</span>
                  <span className="clue-t">{cl}</span>
                  {onTv ? <span className="clue-state">📺 På TV</span> : (
                    <button className={`btn ${next ? 'gold' : 'ghost sm'}`} onClick={() => send('q:clueShow', { index: i })}>Vis ledetråd {i + 1} ({s.cluePoints[i] ?? 1}p)</button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {q.forbidden && <p>Forbudte ord: {q.forbidden.join(', ')}</p>}
        {q.options && <div className="qm-options">{q.options.map((o) => <span key={o} className={o === q.answer ? 'right' : ''}>{o}</span>)}</div>}
        <div className="qm-answer">
          <small>FACIT (kun synligt her)</small>
          <div>{q.answer}</div>
          {q.song && <div className="muted">🎵 {q.song.title} – {q.song.artist} ({q.song.year})</div>}
          {q.explanation && <div className="muted">{q.explanation}</div>}
        </div>
        {!q.clues && q.type !== 'music' && <div className={`show-bar ${c.shown || c.revealed ? 'on' : ''}`}>
          <span>{c.shown || c.revealed ? '📺 Spørgsmålet vises på TV' : '🎙️ Læs spørgsmålet højt – TV\'et viser kun "Lyt godt efter…"'}</span>
          {!c.revealed && (
            <button className={`btn big ${c.shown ? '' : 'gold'}`} onClick={() => send('q:show')}>{c.shown ? 'Skjul spørgsmål på TV' : '📺 Vis spørgsmål på TV (V)'}</button>
          )}
        </div>}
        <div className="row wrap">
          <button className={`btn ${c.revealed ? '' : 'gold'}`} onClick={() => send('q:reveal')}>{c.revealed ? '🙈 Skjul svar på TV' : '👁 Afslør svar på TV'}</button>
          {q.clues && (
            <>
              <button className="btn ghost" disabled={c.clueIndex === 0} onClick={() => send('q:clue', { delta: -1 })}>↩ Træk sidste ledetråd tilbage</button>
              <button className="btn ghost" disabled={!c.shown} onClick={() => send('q:show', { shown: false })}>Skjul ledetråde på TV</button>
            </>
          )}
          {st.jeopardy?.active && <button className="btn" onClick={() => send('jeo:back')}>↩ Tilbage til tavlen</button>}
          {!st.jeopardy?.active && <button className="btn ghost" onClick={() => send('q:prev')} disabled={st.questionIndex === 0 || st.phase !== 'question'}>◀ Forrige</button>}
          <button className="btn ghost" onClick={() => send('q:repeat')}>↺ Gentag</button>
          <button className="btn ghost" onClick={() => send('q:skip')}>⏭ Spring over (nyt spørgsmål)</button>
        </div>
      </div>

      {q.song && <MusicControl view={view} send={send} q={q} music={music} />}

      <div className="panel award-panel">
        <h3>Point for dette spørgsmål</h3>
        {st.buzzQuiz && !st.buzzer.winner && q.type === 'music' && <LivePoints view={view} />}
        {isBuzzer && (
          <p className="muted">
            {st.buzzer.winner
              ? <>🔔 <b style={ffa ? undefined : { color: `var(--${st.buzzer.winner})` }}>{ffa ? (st.buzzer.player ?? st.teams[st.buzzer.winner].name) : st.teams[st.buzzer.winner].name}</b> {st.buzzer.steal ? 'har fået chancen' : 'buzzede først'}.</>
              : st.buzzQuiz ? 'Venter på buzz fra telefonerne…' : `Venter på buzzer… (tast ${st.teamIds.map((t) => TEAM_KEYS[t]).join(' / ')})`}
          </p>
        )}
        {isBuzzer && st.buzzer.winner && !jeoOn && (
          <div className="row">
            <button className="btn correct big" onClick={() => send('q:correct', { team: st.buzzer.winner })}>✔ Rigtigt (+{pts})</button>
            <button className="btn wrong big" onClick={() => send('q:wrong')}>✘ Forkert → {st.teamIds.length - st.buzzer.lockedOut.length <= 1 ? 'ingen flere hold' : st.teamIds.length === 2 ? 'andet hold får chancen' : 'buzzeren åbnes for de andre'}</button>
          </div>
        )}
        <div className={`award-grid ${awardList.length > 2 ? 'many' : ''}`}>
          {!ffa && awardList.map((a) => (
            <div key={a.key} className={`award-col ${a.team} ${turn === a.team ? 'turn' : ''}`}>
              <b>{a.name}{!ffa && c.awarded[a.team] ? ` (+${c.awarded[a.team]})` : ''}{!ffa && c.wrong.includes(a.team) ? ' ✘' : ''}</b>
              <button className="btn correct" onClick={() => send('q:correct', { team: a.team, playerId: a.playerId })}>✔ Rigtigt +{pts}</button>
              <button className="btn wrong" onClick={() => send('q:wrong', { team: a.team })}>✘ Forkert</button>
              {!ffa && (
                <div className="row">
                  <button className="btn sm" onClick={() => send('score:adjust', { team: a.team, delta: s.bonusPoints, reason: 'Bonuspoint' })}>⭐ Bonus +{s.bonusPoints}</button>
                  <button className="btn sm ghost" onClick={() => send('q:wrong', { team: a.team, penalty: 1 })}>Minus −1</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      {view.nextQuestion && <NextPreview q={view.nextQuestion} />}
    </>
  );
}

function MusicControl({ view, send, q, music }: { view: ClientView; send: Send; q: PublicQuestion; music: MusicApi }) {
  const s = view.settings;
  const c = view.state.current;
  const song = q.song!;
  const jeoCell = view.state.jeopardy?.active ? view.state.jeopardy.columns[view.state.jeopardy.active.col]?.cells[view.state.jeopardy.active.row] : null;
  const isMusicRound = q.category === 'musik' && q.type === 'music' && !jeoCell;
  const st = music.status;
  // Forudindlæs sangen, så det første klip starter med det samme
  useEffect(() => {
    music.prime(song);
  }, [song.id, song.startMs, music.spotifyStatus]);
  // Når svaret afsløres (eller der gives point), spilles sangen videre for alle
  const wasRevealed = useRef(c.revealed);
  useEffect(() => {
    // Højst 20 sek. efter afsløring – hele sangen spilles med knappen "Spil hele sangen"
    if (c.revealed && !wasRevealed.current && s.playOnReveal) music.play(song, 20, song.chorusMs);
    wasRevealed.current = c.revealed;
  }, [c.revealed, q.id]);
  const nudge = (deltaSec: number) => api(`/api/songs/${song.id}`, 'PUT', { ...song, startMs: Math.max(0, (song.startMs ?? 0) + deltaSec * 1000) });
  return (
    <div className="panel music-control">
      <h3>🎵 Musik <small className="muted">Kilde: {s.musicSource === 'spotify' ? `Spotify (${music.spotifyStatus === 'ready' ? 'klar' : music.spotifyStatus})` : s.musicSource === 'local' ? 'lokale filer' : 'manuel'}</small></h3>
      {jeoCell ? (
        <div className="row wrap">
          <button className="btn gold big" onClick={() => music.play(song, jeoCell.seconds)}>▶ Afspil {jeoCell.seconds} sek ({jeoCell.points}p)</button>
        </div>
      ) : isMusicRound && s.theme !== 'buzz' ? (
        <div className="row wrap">
          {s.musicSnippets.map((sec, i) => (
            <button
              key={i}
              className={`btn ${c.attempt === i + 1 ? 'gold' : ''}`}
              onClick={() => {
                send('q:attempt', { attempt: i + 1 });
                music.play(song, sec);
              }}
            >
              ▶ Forsøg {i + 1}: {sec}s ({s.musicPoints[i]}p)
            </button>
          ))}
        </div>
      ) : s.theme !== 'buzz' ? (
        <div className="row wrap">
          <button className="btn gold" onClick={() => music.play(song, 20)}>▶ Afspil 20 sek</button>
          <button className="btn" onClick={() => music.play(song, 10)}>▶ 10 sek</button>
        </div>
      ) : null}
      <div className="row wrap">
        <button className="btn" onClick={() => music.play(song, jeoCell ? jeoCell.seconds : isMusicRound ? s.musicSnippets[c.attempt - 1] : 20)}>↺ Genafspil</button>
        <button className="btn" onClick={() => music.stop()} disabled={!st.playing}>■ Stop</button>
        <button className="btn ghost" onClick={() => music.play(song, 0)}>♫ Spil hele sangen</button>
        {st.playing && <span className="playing">● Spiller{st.seconds ? ` ${st.seconds}s-klip` : ''}</span>}
      </div>
      <div className="row wrap small start-row">
        <span>Starter {((song.startMs ?? 0) / 1000).toFixed(1)} s inde i sangen</span>
        <button className="btn sm ghost" onClick={() => nudge(-1)}>−1 s</button>
        <button className="btn sm ghost" onClick={() => nudge(1)}>+1 s</button>
        <button className="btn sm ghost" onClick={() => nudge(5)}>+5 s</button>
        <button className="btn sm" onClick={() => { music.stop(); send('q:skip'); }}>⏭ Spring sangen over</button>
        {st.primed && <span className="muted">✔ Klar</span>}
      </div>
      <p className="muted small">Tip: Har sangen en stille intro, så ryk starten med +1 s / +5 s (gemmes til næste gang) eller spring sangen over.</p>
      {s.musicSource === 'manual' && <p className="muted small">Manuel tilstand: afspil selv sangen (fx i Spotify-appen). Knapperne styrer kun visningen/nedtællingen på TV'et.</p>}
      {(st.error || (s.musicSource === 'spotify' && music.spotifyError)) && (
        <p className="error">⚠ {st.error || music.spotifyError} <button className="btn sm ghost" onClick={music.retrySpotify}>Prøv igen</button></p>
      )}
    </div>
  );
}

/** Telefoner: QR-kode, hold før start og afstemning */
function PhonePanel({ view, send }: { view: ClientView; send: Send }) {
  const st = view.state;
  const q = view.question;
  const canVote = !!q?.options?.length;
  const open = st.poll.open && st.poll.qid === q?.id;
  const onThis = canVote && st.poll.qid === q?.id;
  return (
    <div className="panel phone-panel">
      <h3>📱 Telefoner <small className="muted">{st.players.length} tilsluttet</small></h3>

      <div className="row wrap">
        <button className="btn sm gold" onClick={() => send('players:balance')} disabled={!st.players.length}>⚖️ Fordel jævnt på holdene</button>
      </div>
      <div className="phone-players">
        {st.players.map((p) => (
          <div key={p.id} className="phone-player">
            <span>{p.name}</span>
            <select value={p.team ?? ''} onChange={(e) => send('phone:team', { id: p.id, team: e.target.value })}>
              {st.teamIds.map((t) => <option key={t} value={t}>{st.teams[t].name}</option>)}
            </select>
            <button className="x" title="Fjern" onClick={() => send('players:remove', { id: p.id })}>✕</button>
          </div>
        ))}
        {!st.players.length && <p className="muted small">Ingen har meldt sig endnu. Scan QR-koden på TV'et.</p>}
      </div>
      <div className="row wrap">
        {canVote && !open && <button className="btn sm gold" onClick={() => send('poll:open')}>📊 Åbn afstemning</button>}
        {open && <button className="btn sm" onClick={() => send('poll:close')}>Luk afstemning</button>}
        {onThis && !st.poll.scored && <button className="btn sm gold" onClick={() => send('poll:score')}>🏅 Giv point til rigtige svar</button>}
        {onThis && <button className="btn sm ghost" onClick={() => send('poll:clear')}>Nulstil stemmer</button>}
      </div>
      {!canVote && <p className="muted small">Afstemning findes kun på spørgsmål med svarmuligheder.</p>}
      {onThis && <PollBars options={q!.options!} answers={st.poll.answers} correct={st.current.revealed ? q!.answer : undefined} />}
    </div>
  );
}

function ScorePanel({ view, send }: { view: ClientView; send: Send }) {
  const st = view.state;
  return (
    <div className="panel">
      <h3>Point</h3>
      {st.freeForAll && [...st.players].sort((a, b) => b.score - a.score).map((p) => (
        <div key={p.id} className="score-row">
          <b>{p.name}</b>
          <b className="score-big">{p.score}</b>
        </div>
      ))}
      {!st.freeForAll && st.teamIds.map((t) => (
        <div key={t} className={`score-row ${t}`}>
          <input
            className="team-input"
            defaultValue={st.teams[t].name}
            key={st.teams[t].name}
            onBlur={(e) => e.target.value !== st.teams[t].name && send('teams:update', { [t]: { name: e.target.value } })}
          />
          <b className="score-big">{st.teams[t].score}</b>
          <div className="row">
            <button className="btn sm" onClick={() => send('score:adjust', { team: t, delta: -1, reason: 'Manuel −1' })}>−1</button>
            <button className="btn sm" onClick={() => send('score:adjust', { team: t, delta: 1, reason: 'Manuel +1' })}>+1</button>
            <button className="btn sm" onClick={() => send('score:adjust', { team: t, delta: 5, reason: 'Manuel +5' })}>+5</button>
            <button
              className="btn sm ghost"
              onClick={() => {
                const v = prompt(`Sæt point for ${st.teams[t].name}`, String(st.teams[t].score));
                if (v !== null && !isNaN(+v)) send('score:set', { team: t, score: +v });
              }}
            >
              Sæt…
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function BuzzerPanel({ view, send }: { view: ClientView; send: Send }) {
  const st = view.state;
  const b = st.buzzer;
  const [name, setName] = useState('');
  const individual = b.mode === 'individual';
  const others = b.winner ? st.teamIds.filter((t) => t !== b.winner && !b.lockedOut.includes(t)) : [];
  const canSteal = others.length > 0;
  const press = (team: TeamId, player?: string) => send('buzz', { team, player: player || name.trim() || undefined });
  return (
    <div className="panel buzzer-panel">
      <h3>Buzzer <small className="muted">{individual ? 'individuel – kun personen må svare' : 'hold'}</small></h3>
      <p className="muted small">Den fysiske buzzer er ikke koblet til computeren. Se og hør, hvem der trykker først, og registrér det her (eller tast {st.teamIds.map((t) => TEAM_KEYS[t]).join(" / ")}).</p>
      {b.winner ? (
        <div className={`buzz-status ${b.winner}`}>
          🔔 {b.player ? `${b.player} (${st.teams[b.winner].name})` : st.teams[b.winner].name}
          <small>{b.steal ? 'har fået chancen' : 'har buzzeren – låst'}</small>
        </div>
      ) : (
        <div className="buzz-buttons">
          {st.teamIds.map((t) => (
            <button key={t} className={`buzz-big ${t}`} disabled={b.lockedOut.includes(t)} onClick={() => press(t)}>
              HOLD {TEAM_COLOR_NAME[t].toUpperCase()} BUZZER ({TEAM_KEYS[t]})
              <small>{st.teams[t].name}{b.lockedOut.includes(t) ? ' – låst ude' : ''}</small>
            </button>
          ))}
        </div>
      )}
      {individual && !b.winner && (
        <div className="col">
          {st.teamIds.filter((t) => st.teams[t].players.length).map((t) => (
            <div key={t} className="row wrap">
              <small style={{ color: `var(--${t})` }}>{st.teams[t].name}:</small>
              {st.teams[t].players.map((p) => <button key={p} className={`btn sm player-btn ${t}`} onClick={() => press(t, p)}>{p}</button>)}
            </div>
          ))}
          <input placeholder="…eller skriv navnet på den, der trykkede, og vælg holdet ovenfor" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      )}
      {individual && b.winner && !b.player && (
        <div className="row wrap">
          <small>Hvem trykkede?</small>
          {(st.freeForAll ? st.players.filter((x) => x.team === b.winner).map((x) => x.name) : st.teams[b.winner].players).map((p) => <button key={p} className="btn sm" onClick={() => send('buzzer:player', { player: p })}>{p}</button>)}
          <input placeholder="Navn + Enter" onKeyDown={(e) => e.key === 'Enter' && send('buzzer:player', { player: (e.target as HTMLInputElement).value })} />
        </div>
      )}
      <div className="row wrap">
        <button className="btn big reset-btn" onClick={() => { setName(''); send('buzzer:reset'); }}>↺ Nulstil buzzer (ESC)</button>
        {b.winner && canSteal && (
          <button className="btn wrong" onClick={() => send('q:wrong')}>✘ Forkert – {others.length === 1 ? `giv ${st.teams[others[0]].name} chancen` : 'de andre hold kan buzze'}</button>
        )}
      </div>
      {b.lockedOut.length > 0 && <p className="muted small">Må ikke svare: {b.lockedOut.map((t) => st.teams[t].name).join(', ')}</p>}
      <label className="check">
        <input type="checkbox" checked={individual} onChange={(e) => send('buzzer:mode', { mode: e.target.checked ? 'individual' : 'team' })} />
        Individuel buzzer-mode (registrér personen – kun vedkommende må svare)
      </label>
    </div>
  );
}

function IntroScript({ view, defaultOpen }: { view: ClientView; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [copied, setCopied] = useState(false);
  const st = view.state;
  const round = st.rounds[st.roundIndex];
  const cat = catOf(view, round.categoryId);
  const intro = roundIntro(round.categoryId, view.settings, round.questionIds.length);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(intro.script);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = intro.script;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="panel intro-script">
      <div className="row wrap">
        <h3>📜 Introduktion – {cat?.icon} {cat?.name}</h3>
        <div className="spacer" />
        <button className={`btn ${open ? '' : 'gold'}`} onClick={() => setOpen(!open)}>{open ? 'Skjul introduktion' : 'Vis introduktion'}</button>
        <button className="btn ghost" onClick={copy}>{copied ? '✔ Kopieret' : '📋 Kopiér tekst'}</button>
      </div>
      {open && (
        <>
          <div className="script-text">{intro.script.split('\n\n').map((para, i) => <p key={i}>{para}</p>)}</div>
          <div className="small muted">Vises på TV'et: {intro.how.icon} {intro.how.title} – {intro.how.sub}</div>
        </>
      )}
    </div>
  );
}

function TimerPanel({ view, send, offset }: { view: ClientView; send: Send; offset: number }) {
  const t = view.state.timer;
  const secs = useCountdown(t, offset);
  return (
    <div className="panel timer-panel">
      <h3>Nedtælling</h3>
      <div className="row">
        <CountdownRing seconds={secs} total={t.duration} size={74} />
        <div className="col">
          <button className="btn" onClick={() => send('timer:toggle')}>{t.running ? '⏸ Pause' : '▶ Start'} (SPACE)</button>
          <div className="row">
            <button className="btn sm ghost" onClick={() => send('timer:reset')}>Nulstil</button>
            {[5, 10, 30, 60].map((n) => <button key={n} className="btn sm ghost" onClick={() => send('timer:start', { seconds: n })}>{n}s</button>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChallengePanel({ view, send }: { view: ClientView; send: Send }) {
  const st = view.state;
  const ch = view.challenge;
  return (
    <div className="panel challenge-panel">
      <h3>🔴 Individuelle udfordringer</h3>
      {!st.challenge.questionId ? (
        <>
          <p className="muted small">Viser en drilleudfordring på TV'et (Tænk hurtigt, Ingen må grine, Tabu, Kategori-kaos, Hurtige tal). Buzzeren skifter til individuel mode – registrér personen, der trykker først.</p>
          <details className="small"><summary>Manuskript til udfordringer</summary><p className="script-mini">{roundIntro('udfordring', view.settings, 1).script}</p></details>
          <button className="btn gold" onClick={() => send('challenge:open')}>Start tilfældig udfordring</button>
        </>
      ) : (
        ch && (
          <>
            <p className="qm-question small-q"><b>{ch.subtype}:</b> {ch.question}</p>
            {ch.forbidden && <p className="small">Forbudte ord: {ch.forbidden.join(', ')}</p>}
            <button className={`btn ${st.challenge.shown ? '' : 'gold'}`} onClick={() => send('challenge:show')}>
              {st.challenge.shown ? 'Skjul udfordringen på TV' : '📺 Vis udfordringen på TV'}
            </button>
            {ch.subtype === 'Tabu' && <p className="muted small">Tip til Tabu: Vis kun ordet til den, der forklarer (på din skærm) – ikke på TV'et.</p>}
            <p className="gold-text small">{ch.answer}</p>
            <div className="row wrap">
              <button className="btn" onClick={() => send('timer:toggle')}>{st.timer.running ? '⏸' : '▶'} Ur ({ch.seconds ?? 10}s)</button>
              <button className="btn ghost" onClick={() => send('challenge:reveal')}>{st.challenge.revealed ? 'Skjul' : 'Vis'} svar</button>
              <button className="btn ghost" onClick={() => send('challenge:open')}>Ny udfordring</button>
              <button className="btn wrong" onClick={() => send('challenge:close')}>Luk</button>
            </div>
            {st.buzzer.winner && (
              <div className="row">
                <button className="btn correct" onClick={() => send('score:adjust', { team: st.buzzer.winner, delta: view.settings.categories.udfordring?.points ?? 1, reason: `Udfordring: ${ch.subtype}` })}>
                  ✔ Point til {st.teams[st.buzzer.winner].name}
                </button>
                <button className="btn wrong" onClick={() => send('q:wrong')}>✘ Fejlede</button>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}

function LogPanel({ view, send }: { view: ClientView; send: Send }) {
  const log = view.state.log.slice(-6).reverse();
  return (
    <div className="panel">
      <h3>Pointlog <button className="btn sm ghost" disabled={!log.length} onClick={() => send('score:undo')}>↶ Fortryd sidste</button></h3>
      <ul className="log">
        {log.map((e) => (
          <li key={e.id} className={e.team as TeamId}>
            <b>{e.delta > 0 ? '+' : ''}{e.delta}</b> {view.state.teams[e.team].name} <small>{e.reason}</small>
          </li>
        ))}
        {!log.length && <li className="muted">Ingen point endnu</li>}
      </ul>
    </div>
  );
}

/** Vejledning: hvad skal quizmaster gøre nu, med ét stort knaptryk til næste skridt */
function GuideBar({ view, send }: { view: ClientView; send: Send }) {
  const st = view.state;
  const round = st.rounds[st.roundIndex];
  const q = st.current;
  const onQuestion = st.phase === 'question';
  let title = 'Velkommen';
  let text = 'Tilføj runder i listen nedenfor, og tryk derefter på knappen for at starte.';
  let step = 'Klar';
  if (st.phase === 'intro') { step = 'Start'; title = 'Introduktion'; text = 'Læs velkomsten op for holdene, og tryk på knappen for at starte runde 1.'; }
  else if (st.phase === 'roundIntro') { step = 'Runde ' + (st.roundIndex + 1); title = round?.categoryId ? 'Rundens introduktion' : 'Runden'; text = 'Læs introen op. Den kan du også vise på TV\'et. Tryk på knappen, når du er klar til første spørgsmål.'; }
  else if (onQuestion && round && isJeopardyCat(round.categoryId) && !st.jeopardy?.active) { step = 'Tavlen'; title = 'Vælg felt'; text = 'Holdet med tur vælger et felt på tavlen. Vælg feltet i tavlen nedenfor.'; }
  else if (onQuestion && !q.revealed && !st.current.shown) { step = 'Spørgsmål'; title = 'Læs spørgsmålet op'; text = 'Læs spørgsmålet højt, og tryk derefter "Vis spørgsmål på TV".'; }
  else if (onQuestion && st.current.shown && !st.current.revealed) { step = 'Svar'; title = 'Venter på svar'; text = isJeopardyCat(round?.categoryId) ? 'Holdet med tur svarer. Giv point eller afslør svaret.' : 'Hold med buzzer trykker først. Giv point til det hold, der svarer rigtigt, eller afslør svaret.'; }
  else if (onQuestion && st.current.revealed) { step = 'Facit'; title = 'Svaret er vist'; text = 'Giv point til det rigtige hold, eller gå videre til næste spørgsmål.'; }
  else if (st.phase === 'roundSummary') { step = 'Pause'; title = 'Runden er slut'; text = 'Se pointene på TV\'et, og tryk for at gå videre.'; }
  else if (st.phase === 'final') { step = 'Finale'; title = 'Finalen'; text = 'Tryk for at kåre vinderen.'; }
  else if (st.phase === 'suddenDeath') { step = 'Sudden death'; title = 'Første rigtige svar vinder'; text = 'Giv point til det hold, der svarer først og rigtigt.'; }
  else if (st.phase === 'winner') { step = 'Slut'; title = 'Spillet er slut'; text = 'Tak fordi I spillede! Tryk for at starte et nyt spil.'; }
  return (
    <section className="guide-bar">
      <div className="guide-text">
        <span className="guide-step">{step}</span>
        <b>{title}</b>
        <p>{text}</p>
      </div>
      <FlowButton view={view} send={send} />
    </section>
  );
}

/** Musikkens lydstyrke i menulinjen – ændres live, mens sangen spiller */
function MusicVolume({ view }: { view: ClientView }) {
  const saved = view.settings.musicVolume ?? 0.9;
  const [vol, setVol] = useState(saved);
  useEffect(() => setVol(saved), [saved]);
  useEffect(() => setMusicVolume(saved), [saved]);
  const change = (v: number) => {
    setVol(v);
    setMusicVolume(v);
    fetch('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ musicVolume: v }) });
  };
  return (
    <label className="qm-vol" title="Musikkens lydstyrke">
      🎵
      <input type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => change(+e.target.value)} />
      <b>{Math.round(vol * 100)}%</b>
    </label>
  );
}

/** Først til buzz: point der falder live, mens sangen spiller – det man får, hvis der buzzes nu */
function LivePoints({ view }: { view: ClientView }) {
  const now = useNow(200);
  // Serverens tid er den, der blev sendt sidst, plus det der er gået siden modtagelsen
  const received = useMemo(() => Date.now(), [view]);
  const serverNow = view.serverTime + (now - received);
  const m = view.state.music;
  const elapsed = (m.startedAt != null ? serverNow - m.startedAt : 0) + (m.resumeMs ?? 0);
  const pts = buzzSpeedPoints(elapsed);
  return (
    <p className="live-points">
      Hvis der buzzes nu: <b>+{pts}</b> <small>{Math.round(elapsed / 1000)} s inde i sangen</small>
    </p>
  );
}
