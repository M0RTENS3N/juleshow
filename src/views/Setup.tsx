import { DEFAULT_JEO_COLUMNS } from '../../shared/jeopardy';
import { JeoColumnPicker } from '../components/JeoColumnPicker';
import { useEffect, useState } from 'react';
import type { CategoryId, Settings } from '../../shared/types';
import { ALL_TEAM_IDS, scaledCount, TEAM_COLOR_NAME } from '../../shared/types';
import { MODE_INFO } from '../../shared/categories';
import { api, useGame } from '../lib/socket';
import { navigate } from '../components/common';
import { SongCatPicker } from '../components/SongCatPicker';

interface PlanItem {
  categoryId: CategoryId;
  count: number;
  on: boolean;
  /** Buzzer Ultimate Quiz: holdet med tur vælger værdien */
  pointPick?: boolean;
  /** Buzzer Ultimate Quiz: Final Countdown */
  countdown?: boolean;
  /** Buzzer Ultimate Quiz: sangvalg med fire svar på telefonen */
  songChoice?: boolean;
  /** true hvis quizmaster selv har ændret antallet – så skaleres det ikke længere med holdene */
  custom: boolean;
  /** Musikquiz / jeopardy: valgte sangkategorier (tom = alle) */
  songCats: string[];
  /** Jeopardy: valgte kolonner */
  jeoColumns: string[];
  /** Visningsnavn, når samme kategori bruges flere gange (musikquiz-spil) */
  label?: string;
}

interface TeamDraft {
  name: string;
  players: string;
}

export default function Setup() {
  const mode = new URLSearchParams(location.search).get('mode') === 'free' ? 'free' : 'full';
  const preset = new URLSearchParams(location.search).get('round') as CategoryId | null;
  const musicPreset = new URLSearchParams(location.search).get('preset') === 'musik';
  const buzzPreset = new URLSearchParams(location.search).get('preset') === 'buzz';
  const [stay, setStay] = useState(false);
  // Buzz-quiz: musik og multiple choice, hvor første buzz svarer, og musikken stopper af sig selv
  // Buzzer Ultimate Quiz: kun musikrunderne – Nostalgirunden og Julekalender-quizzen er fjernet
  const BUZZ_CATS = ['musik'];
  const MUSIC_PRESET: CategoryId[] = ['musik', 'foerefter', 'jeopardy'];
  const MUSIC_ROUNDS: { label: string; songCats: string[] }[] = [
    { label: 'Gæt sangen – alle sange', songCats: ['alle'] },
    { label: 'Gæt sangen – dansk', songCats: ['dansk'] },
    { label: 'Gæt sangen – MGP-bangers', songCats: ['mgp'] },
    { label: 'Gæt sangen – før 2000', songCats: ['foer2000'] },
    { label: 'Gæt sangen – 00\'erne', songCats: ['00erne'] },
    { label: 'Gæt sangen – 10\'erne og frem', songCats: ['10erne'] },
  ];
  const { view, send } = useGame('qm');
  const [teams, setTeams] = useState<TeamDraft[]>([]);
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [difficulty, setDifficulty] = useState<Settings['difficulty']>('mixed');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [board, setBoard] = useState(new URLSearchParams(location.search).get('board') === '1');

  useEffect(() => {
    api('/api/categories/stats').then(setStats);
  }, []);

  useEffect(() => {
    if (!view || plan.length) return;
    const s = view.settings;
    const prev = view.state.teamIds?.length ? view.state.teamIds : ALL_TEAM_IDS.slice(0, 2);
    setTeams(prev.map((t) => ({ name: s.defaultTeamNames[t], players: view.state.teams[t]?.players.join(', ') ?? '' })));
    setDifficulty(s.difficulty);
    if (buzzPreset) {
      // Buzzer Ultimate Quiz: "Først til buzz" er musikrunden, og "Buzz-rigtigt" er en egen runde med fire valg
      setPlan([
        ...view.categories.filter((c) => BUZZ_CATS.includes(c.id)).map((c) => ({
          categoryId: c.id,
          count: scaledCount(s.categories[c.id]?.count ?? 8, prev.length),
          on: true,
          custom: false,
          songCats: c.id === 'musik' ? ['alle'] : [],
          jeoColumns: [],
          label: c.id === 'musik' ? 'Først til buzz' : undefined,
        })),
        { categoryId: 'musik' as CategoryId, count: 8, on: false, custom: true, songCats: ['alle'], jeoColumns: [], label: '🎯 Buzz-rigtigt (4 valg)', songChoice: true },
      ]);
      return;
    }
    if (musicPreset) {
      setPlan(MUSIC_ROUNDS.map((r) => ({ categoryId: 'musik' as CategoryId, count: 8, on: true, custom: true, songCats: r.songCats, jeoColumns: [], label: r.label })));
      return;
    }
    const base = mode === 'full' ? s.categoryOrder : view.categories.map((c) => c.id).filter((c) => c !== 'udfordring');
    const order = musicPreset ? [...MUSIC_PRESET, ...base.filter((c) => !MUSIC_PRESET.includes(c))] : base;
    const rows = order.map((id) => ({
      categoryId: id,
      count: scaledCount(s.categories[id]?.count ?? 8, prev.length),
      on: musicPreset ? MUSIC_PRESET.includes(id) : mode === 'full' || id === preset,
      custom: false,
      songCats: id === 'musik' ? ['alle'] : [],
      jeoColumns: id === 'jeopardy' ? DEFAULT_JEO_COLUMNS : [],
      label: buzzPreset && id === 'musik' ? 'Først til buzz' : undefined,
    }));
    setPlan(buzzPreset
      ? [...rows, { categoryId: 'musik' as CategoryId, count: 8, on: false, custom: true, songCats: ['alle'], jeoColumns: [], label: '🎯 Buzz-rigtigt (4 valg)', songChoice: true }]
      : rows);
  }, [view]);

  if (!view) return <div className="page"><p>Forbinder…</p></div>;
  const s = view.settings;

  // Flere hold = flere spørgsmål pr. kategori (medmindre antallet er ændret manuelt)
  const setTeamCount = (n: number) => {
    const next = Array.from({ length: n }, (_, i) => teams[i] ?? { name: s.defaultTeamNames[ALL_TEAM_IDS[i]], players: '' });
    setTeams(next);
    setPlan(plan.map((p) => (p.custom ? p : { ...p, count: scaledCount(s.categories[p.categoryId]?.count ?? 8, n) })));
  };
  const move = (i: number, d: number) => {
    const p = [...plan];
    const j = i + d;
    if (j < 0 || j >= p.length) return;
    [p[i], p[j]] = [p[j], p[i]];
    setPlan(p);
  };
  const chosen = plan.filter((p) => p.on);
  const totalQ = chosen.reduce((a, p) => a + (p.categoryId === 'jeopardy' ? (p.jeoColumns.length || DEFAULT_JEO_COLUMNS.length) * 5 : p.count), 0);

  const start = async () => {
    if (view.state.gameId && view.state.phase !== 'winner' && !confirm('Der er et igangværende spil. Vil du starte et nyt? (Det gamle spil og dets point overskrives)')) return;
    setBusy(true);
    // Buzz-look og buzz-regler gælder kun for Buzzer Ultimate Quiz
    const theme = buzzPreset ? 'buzz' : view.settings.theme === 'buzz' ? 'jul' : null;
    if (theme) await api('/api/settings', 'PUT', { theme });
    const ok = await send('game:new', {
      mode,
      board,
      winnerStays: buzzPreset && stay,
      difficulty,
      teams: teams.map((t) => ({ name: t.name, players: t.players.split(',').map((x) => x.trim()).filter(Boolean) })),
      buzzQuiz: buzzPreset,
      freeForAll: buzzPreset,
      plan: chosen.map(({ categoryId, count, songCats, jeoColumns, pointPick, countdown, songChoice, label }) => ({ categoryId, count, songCats, jeoColumns, pointPick: buzzPreset && pointPick, countdown: buzzPreset && countdown, songChoice: buzzPreset && songChoice, label })),
    });
    setBusy(false);
    if (ok) navigate('/qm');
    else alert('Kunne ikke starte spillet – er serveren forbundet?');
  };

  return (
    <div className="page setup-page">
      <header className="page-head">
        <button className="btn ghost sm" onClick={() => navigate('/')}>← Menu</button>
        <h1>{buzzPreset ? '🔴 Buzzer Ultimate Quiz' : musicPreset ? '🎧 Musik-quiz-spil' : mode === 'full' ? '🎄 Fuldt spil' : '🎯 Fri spiltilstand'}</h1>
        {buzzPreset && <label className="check"><input type="checkbox" checked={stay} onChange={(e) => setStay(e.target.checked)} /> 🏆 Vinderen bliver (holdet der svarer rigtigt, er alene om næste spørgsmål)</label>}
        <label className="check"><input type="checkbox" checked={board} onChange={(e) => setBoard(e.target.checked)} /> 🎲 Spil som brætspil (hver point = skridt på brættet)</label>
      </header>

      {!buzzPreset && <section className="panel">
        <h3>
          Hold ({teams.length})
          <span className="row">
            <button className="btn sm" disabled={teams.length <= 2} onClick={() => setTeamCount(teams.length - 1)}>− Fjern hold</button>
            <button className="btn sm gold" disabled={teams.length >= ALL_TEAM_IDS.length} onClick={() => setTeamCount(teams.length + 1)}>+ Tilføj hold</button>
          </span>
        </h3>

        <div className="team-setup">
          {teams.map((t, i) => {
            const id = ALL_TEAM_IDS[i];
            return (
              <div key={id} className={`team-box ${id}`}>
                <label>Holdnavn ({TEAM_COLOR_NAME[id]})<input value={t.name} onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></label>
                <label>Spillere (valgfrit, adskilt med komma)<input value={t.players} placeholder="Anna, Bo, Carl" onChange={(e) => setTeams(teams.map((x, j) => (j === i ? { ...x, players: e.target.value } : x)))} /></label>
              </div>
            );
          })}
        </div>
      </section>}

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
            // Jeopardy er én samlet tavle – den kan ikke kombineres med andre runder
            const jeoOn = plan.some((x) => x.on && x.categoryId === 'jeopardy');
            const blocked = jeoOn && p.categoryId !== 'jeopardy';
            // Når jeopardy er valgt, vises kun tavlen – de andre runder skjules helt
            if (blocked) return null;
            const c = view.categories.find((x) => x.id === p.categoryId)!;
            // Jeopardy bruger ikke buzzeren – holdet med tur svarer
            const m = c.id === 'jeopardy' ? { ...MODE_INFO.alternate, icon: '🎯', short: 'Holdet med tur svarer' } : MODE_INFO[s.categories[c.id]?.mode ?? c.mode];
            return (
              <li key={i} className={p.on ? 'on' : ''}>
                <input
                  type="checkbox"
                  checked={p.on}
                  disabled={blocked}
                  onChange={(e) => setPlan(plan.map((x, j) => (j === i ? { ...x, on: e.target.checked } : e.target.checked && p.categoryId === 'jeopardy' ? { ...x, on: false } : x)))}
                />
                <span className="plan-icon">{c.icon}</span>
                <b>{p.label ?? c.name}</b>
                <small className="muted">{m.icon} {m.short} · {stats[c.id] ?? '…'} i databasen</small>
                <div className="spacer" />
                {c.id === 'jeopardy' ? (
                  <small className="muted">Tavle med 5 felter pr. kolonne</small>
                ) : (
                  <label className="inline">Antal
                    <input type="number" min={1} max={60} value={p.count} onChange={(e) => setPlan(plan.map((x, j) => (j === i ? { ...x, count: Math.max(1, +e.target.value), custom: true } : x)))} />
                  </label>
                )}
                <button className="btn sm ghost" onClick={() => move(i, -1)}>▲</button>
                <button className="btn sm ghost" onClick={() => move(i, 1)}>▼</button>
                {p.on && buzzPreset && (
                  <span className="buzz-flags">
                    <label className="inline"><input type="checkbox" checked={!!p.pointPick} onChange={(e) => setPlan(plan.map((x, j) => (j === i ? { ...x, pointPick: e.target.checked } : x)))} /> Pointvælger</label>
                    <label className="inline"><input type="checkbox" checked={!!p.countdown} onChange={(e) => setPlan(plan.map((x, j) => (j === i ? { ...x, countdown: e.target.checked } : x)))} /> Final Countdown</label>
                  </span>
                )}
                {p.on && c.id === 'musik' && (
                  <SongCatPicker value={p.songCats} onChange={(v) => setPlan(plan.map((x, j) => (j === i ? { ...x, songCats: v } : x)))} />
                )}
                {p.on && c.id === 'jeopardy' && (
                  <JeoColumnPicker value={p.jeoColumns} onChange={(v) => setPlan(plan.map((x, j) => (j === i ? { ...x, jeoColumns: v } : x)))} />
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <div className="row">
        <button className="btn gold big" disabled={busy || (mode === 'full' && !chosen.length)} onClick={start}>
          {mode === 'full' ? 'Start QUIZ MASTERS ▶' : chosen.length ? 'Start de valgte runder ▶' : 'Gå til lobby ▶'}
        </button>
      </div>
    </div>
  );
}
