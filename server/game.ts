import type {
  CategoryId, ClientView, Difficulty, FxType, GameState, JeopardyState, PublicQuestion, Question, RoundPlan, Settings, TeamId,
} from '../shared/types';
import { ALL_TEAM_IDS, TEAM_IDS } from '../shared/types';
import { CATEGORIES, categoryById, FULL_GAME_ORDER, isJeopardyCat } from '../shared/categories';
import { DEFAULT_JEO_COLUMNS, JEO_COLUMNS, JEO_POINTS, JEO_SECONDS, LEGACY_JEO_CATEGORIES, legacyJeoColumns } from '../shared/jeopardy';
import type { Store } from './db';
import { SONG_CATEGORIES, songMatches } from '../shared/music';
import { squareType, CARD_DECK } from '../shared/board';
import type { CardKind, SavedQuiz, Song } from '../shared/types';
import { buzzSpeedPoints, jeoTurnTeam } from '../shared/types';
import { loadSettings, saveSettings } from './settings';

const DIFF_ORDER: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

const emptyCurrent = () => ({ questionId: null, shown: false, revealed: false, clueIndex: 0, attempt: 1, awarded: {}, wrong: [], solo: null });

export function initialState(settings?: Settings): GameState {
  const names = settings?.defaultTeamNames;
  const teams = {} as GameState['teams'];
  for (const t of TEAM_IDS) teams[t] = { id: t, name: names?.[t] ?? (t === 'red' ? 'Hold Rød' : 'Hold Blå'), score: 0, players: [] };
  return {
    gameId: null,
    phase: 'menu',
    mode: null,
    paused: false,
    teamIds: [...TEAM_IDS],
    teams,
    rounds: [],
    roundIndex: 0,
    questionIndex: 0,
    current: emptyCurrent(),
    buzzer: { mode: 'team', winner: null, player: null, lockedOut: [], at: null, steal: false, speedMs: null, playerId: null, lockedPlayers: [] },
    players: [],
    winnerStays: false,
    stayTeam: null,
    buzzQuiz: false,
    freeForAll: false,
    top5Until: null,
    startCountdownUntil: null,
    pointPick: null,
    poll: { qid: null, open: false, answers: {}, times: {}, openedAt: null, scored: false },
    timer: { duration: 30, endsAt: null, remaining: 30, running: false },
    music: { playing: false, attempt: 1, seconds: 0, startedAt: null, resumeMs: null, countdownUntil: null },
    clip: { playing: false, seq: 0 },
    challenge: { questionId: null, shown: false, revealed: false },
    jeopardy: null,
    usedQuestionIds: [],
    log: [],
    winner: null,
    board: { enabled: false, size: 40, pos: {}, card: null, finished: null, roll: null },
    fx: { seq: 0, type: null, team: null },
    updatedAt: Date.now(),
  };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type TeamInput = { id?: TeamId; name?: string; players?: string[] };

export interface NewGameOptions {
  mode: 'full' | 'free';
  /** 2–6 hold. Kan også gives som { red: {...}, blue: {...} } */
  teams?: TeamInput[] | Partial<Record<TeamId, TeamInput>>;
  plan?: { categoryId: CategoryId; count?: number; songCats?: string[]; jeoColumns?: string[]; pointPick?: boolean; countdown?: boolean; songChoice?: boolean; label?: string }[];
  /** Buzzer Ultimate Quiz: slår karakter-skærmen, Pointvælger og Final Countdown til */
  buzzQuiz?: boolean;
  /** Alle mod alle: hver telefon-deltager har sin egen score (kræver buzzQuiz) */
  freeForAll?: boolean;
  /** Spil som brætspil: point omsættes til skridt */
  board?: boolean;
  /** Vinderen bliver: holdet der svarer rigtigt, er alene om næste spørgsmål */
  winnerStays?: boolean;
  difficulty?: Settings['difficulty'];
}

type Payload = Record<string, any>;

/** Højeste point for et hurtigt rigtigt svar i Buzz-runden (falder mod 1 point) */
const BUZZ_MAX_POINTS = 10;
/** Buzzer Ultimate Quiz: nedtællingen før spillet starter, når alle er klar */
const START_SECONDS = 10;
/** Jeopardy: så lang tid der er til hvert spørgsmål */
const JEO_TIMER_SECONDS = 120;

export class GameEngine {
  state: GameState;
  private timerHandle: ReturnType<typeof setTimeout> | null = null;
  private startTimerHandle: ReturnType<typeof setTimeout> | null = null;
  private jeoStartHandle: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private store: Store,
    private onChange: () => void = () => {},
    private now: () => number = Date.now,
  ) {
    const saved = store.getKV<GameState>('game');
    this.state = saved ? { ...initialState(this.settings), ...saved } : initialState(this.settings);
    // Ældre gemte spil havde kun rød/blå og intet teamIds-felt
    if (!this.state.teamIds?.length) this.state.teamIds = ALL_TEAM_IDS.filter((t) => this.state.teams[t]);
    if (this.state.jeopardy === undefined) this.state.jeopardy = null;
    // Gemte spil fra de gamle, separate jeopardy-kategorier samles i den nye
    for (const r of this.state.rounds) {
      if (LEGACY_JEO_CATEGORIES.includes(r.categoryId as string)) {
        r.jeoColumns = legacyJeoColumns(r.categoryId as string);
        r.categoryId = 'jeopardy';
        this.state.jeopardy = null;
        if (r === this.currentRound && ['roundIntro', 'question'].includes(this.state.phase)) this.state.jeopardy = this.buildJeopardy(r.jeoColumns);
      }
    }
    if (!this.state.board) this.state.board = initialState(this.settings).board;
    if (this.state.timer.running) this.scheduleTimer();
  }

  get settings(): Settings {
    return loadSettings(this.store);
  }

  get teamIds(): TeamId[] {
    return this.state.teamIds;
  }

  // ---------- Spørgsmål ----------

  resolveQuestion(id: string | null | undefined): Question | null {
    if (!id) return null;
    if (id.startsWith('song:')) {
      const song = this.store.getSong(id.slice(5));
      if (!song) return null;
      return {
        id, category: 'musik', type: 'music', difficulty: 'medium', songId: song.id,
        question: 'Gæt sangen!', answer: `${song.title} – ${song.artist}`,
        explanation: `Udgivet i ${song.year}.`,
      };
    }
    return this.store.getQuestion(id);
  }

  pool(cat: CategoryId, songCats?: string[]): Question[] {
    if (cat === 'musik' && songCats?.length) {
      // Valgt sangkategori: alle sange i kategorien (uanset "med i musikquiz")
      return this.store.listSongs().filter((s) => songMatches(s, songCats)).map((s) => this.resolveQuestion('song:' + s.id)!);
    }
    const list = this.store.listQuestions(cat);
    if (cat === 'musik') {
      for (const s of this.store.listSongs()) if (s.inMusicQuiz) list.push(this.resolveQuestion('song:' + s.id)!);
    }
    return list;
  }

  pickQuestions(cat: CategoryId, count: number, difficulty: Settings['difficulty'], exclude: Set<string>, songCats?: string[]): string[] {
    const history = new Set(this.settings.playedHistory);
    let pool = this.pool(cat, songCats).filter((q) => !exclude.has(q.id));
    if (difficulty !== 'mixed') {
      const filtered = pool.filter((q) => q.difficulty === difficulty);
      if (filtered.length >= count) pool = filtered;
    }
    // Foretræk spørgsmål, der ikke er spillet i tidligere spil
    const fresh = shuffle(pool.filter((q) => !history.has(q.id)));
    const old = shuffle(pool.filter((q) => history.has(q.id)));
    const picked = [...fresh, ...old].slice(0, count);
    picked.sort((a, b) => DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty]);
    return picked.map((q) => q.id);
  }

  private allPlannedIds(): Set<string> {
    return new Set([...this.state.usedQuestionIds, ...this.state.rounds.flatMap((r) => r.questionIds)]);
  }

  private buildRound(categoryId: CategoryId, count?: number, difficulty?: Settings['difficulty'], songCats?: string[], jeoColumns?: string[]): RoundPlan {
    const cats = categoryId === 'musik' ? songCats?.filter(Boolean) : undefined;
    // Jeopardy: tavlen bygges, når runden starter
    if (categoryId === 'jeopardy') return { categoryId, questionIds: [], jeoColumns: jeoColumns?.length ? jeoColumns : DEFAULT_JEO_COLUMNS };
    const s = this.settings;
    const n = count ?? s.categories[categoryId]?.count ?? categoryById(categoryId)?.count ?? 8;
    return { categoryId, songCats: cats, questionIds: this.pickQuestions(categoryId, n, difficulty ?? s.difficulty, this.allPlannedIds(), cats) };
  }

  get currentRound(): RoundPlan | null {
    return this.state.rounds[this.state.roundIndex] ?? null;
  }

  get currentQuestion(): Question | null {
    const q = this.resolveQuestion(this.state.current.questionId);
    const choices = this.currentRound?.choices?.[this.state.current.questionId ?? ''];
    return q && choices ? { ...q, options: choices } : q;
  }

  /** Sangvalg: rigtigt svar + tre forkerte titler. De forkerte ligner helst det rigtige: samme artist først, derefter samme kategori/tags */
  private songChoices(ids: string[]): Record<string, string[]> {
    const songs = this.store.listSongs();
    const answerOf = (songId: string) => this.resolveQuestion('song:' + songId)?.answer ?? '';
    const shuffle = (a: string[]) => [...a].sort(() => Math.random() - 0.5);
    return Object.fromEntries(ids.map((id) => {
      const cur = this.store.getSong(id.slice(5));
      const correct = this.resolveQuestion(id)?.answer ?? '';
      const curTags = new Set([...(cur?.categories ?? []), ...(cur?.tags ?? [])]);
      const scored = songs
        .filter((x) => x.id !== cur?.id && answerOf(x.id) !== correct)
        .map((x) => ({
          answer: answerOf(x.id),
          // Samme artist vejer tungest, derefter antal fælles kategorier. Tilfældigt blandt ens.
          score: (cur && x.artist === cur.artist ? 4 : 0) + [...(x.categories ?? []), ...(x.tags ?? [])].filter((c) => curTags.has(c)).length + Math.random(),
        }))
        .sort((a, b) => b.score - a.score);
      const others = [...new Set(scored.map((x) => x.answer))].slice(0, 3);
      return [id, shuffle([correct, ...others])];
    }));
  }

  get isJeopardyRound() {
    const jc = this.currentRound?.categoryId;
    return isJeopardyCat(jc) && this.state.phase === 'question';
  }

  categorySeconds(cat?: CategoryId): number {
    if (!cat) return 30;
    return this.settings.categories[cat]?.seconds ?? categoryById(cat)?.seconds ?? 30;
  }

  pointsFor(q: Question | null): number {
    const s = this.settings;
    const jeo = this.state.jeopardy;
    if (this.currentRound?.pointPick && this.state.pointPick?.picked) return this.state.pointPick.picked;
    if (jeo?.active && this.isJeopardyRound) return jeo.columns[jeo.active.col]?.cells[jeo.active.row]?.points ?? 1;
    if (!q) return 1;
    const cat = categoryById(q.category);
    if (q.type === 'music' && q.category === 'musik') return s.musicPoints[this.state.current.attempt - 1] ?? 1;
    if (q.type === 'clues') return s.cluePoints[this.state.current.clueIndex] ?? 1;
    return q.points ?? s.categories[q.category]?.points ?? cat?.points ?? 1;
  }

  private randomSolo() {
    // Et tilfældigt sted på skærmen – over eller under spørgsmålskortet, så teksten ikke dækkes
    return { x: Math.round(Math.random() * 100), y: Math.round(Math.random() * 100) };
  }

  private loadQuestion(id: string | null) {
    const st = this.state;
    const s = this.settings;
    // Musikspørgsmål vises altid på TV med det samme – sangtitel og facit vises dog først ved afsløring
    st.current = { ...emptyCurrent(), questionId: id, shown: s.autoShowQuestion || this.resolveQuestion(id)?.type === 'music' };
    st.music = { playing: false, attempt: 1, seconds: 0, startedAt: null, resumeMs: null, countdownUntil: null };
    st.clip = { playing: false, seq: st.clip?.seq ?? 0 };
    st.top5Until = null;
    this.resetBuzzer();
    // Pointvælger: værdierne 1…N er fælles for runden, men valget nulstilles for hvert spørgsmål
    if (this.currentRound?.pointPick) {
      const same = st.pointPick?.round === st.roundIndex;
      const n = this.currentRound.questionIds.length;
      st.pointPick = { round: st.roundIndex, available: same && st.pointPick ? st.pointPick.available : Array.from({ length: n }, (_, i) => i + 1), picked: null };
    } else st.pointPick = null;
    // Sangvalg: afstemningen åbner med det samme, og de hurtigste rigtige svar får flest point
    if (this.currentRound?.songChoice && id) st.poll = { qid: id, open: true, answers: {}, times: {}, openedAt: this.now(), scored: false };
    const q = this.resolveQuestion(id);
    if (q?.category === 'reaktion' && st.phase === 'question' && s.soloEnabled !== false && Math.random() < (s.soloChance ?? 0.35)) st.current.solo = this.randomSolo();
    const secs = this.currentRound?.countdown ? 8 : (q?.seconds ?? this.categorySeconds(q?.category));
    this.stopTimer(secs);
    if (id) {
      if (!st.usedQuestionIds.includes(id)) st.usedQuestionIds.push(id);
      if (!s.playedHistory.includes(id)) saveSettings(this.store, { playedHistory: [...s.playedHistory, id].slice(-3000) });
      this.fx('question');
    }
  }

  // ---------- Jeopardy (samlet tavle) ----------

  /** Tavlen: én kolonne pr. valgt kategori (musik, Året der Gak eller Film) med felterne 100–500 point */
  private buildJeopardy(keys: string[]): JeopardyState {
    const used = new Set(this.state.usedQuestionIds);
    const history = new Set(this.settings.playedHistory);
    const songs = this.store.listSongs().filter((x) => !used.has('song:' + x.id));
    const takenSongs = new Set<string>();
    const takenQuestions = new Set<string>();
    const columns: JeopardyState['columns'] = [];
    for (const key of [...new Set(keys)]) {
      const def = JEO_COLUMNS.find((c) => c.key === key);
      if (!def) continue;
      const songCat = key.startsWith('song:') ? SONG_CATEGORIES.find((c) => 'song:' + c.id === key) : undefined;
      const subtype = key.slice(key.indexOf(':') + 1);
      const questions = songCat ? [] : this.store.listQuestions(key.startsWith('gak:') ? 'gak' : 'filmjeopardy').filter((q) => q.subtype === subtype && !used.has(q.id));
      const cells = JEO_POINTS.map((points, row) => {
        if (songCat) {
          const candidates = songs.filter((x) => songCat.match(x) && !takenSongs.has(x.id));
          const ordered = [...shuffle(candidates.filter((x) => !history.has('song:' + x.id))), ...shuffle(candidates.filter((x) => history.has('song:' + x.id)))];
          const song = ordered[0];
          if (song) takenSongs.add(song.id);
          return { seconds: JEO_SECONDS[row], points, songId: song?.id ?? null, used: !song };
        }
        const q = shuffle(questions.filter((x) => x.points === points && !takenQuestions.has(x.id)))[0];
        if (q) takenQuestions.add(q.id);
        return { seconds: 0, points, songId: null, questionId: q?.id ?? null, label: '?', used: !q };
      });
      columns.push({ key, name: def.name, cells });
    }
    return { columns, active: null };
  }

  private jeopardyBack() {
    const jeo = this.state.jeopardy;
    if (jeo?.active) {
      const cell = jeo.columns[jeo.active.col]?.cells[jeo.active.row];
      if (cell) cell.used = true;
      // Næste hold vælger felt
      jeo.turn = (jeo.turn ?? 0) + 1;
      jeo.active = null;
    }
    this.state.current = emptyCurrent();
    this.state.music = { playing: false, attempt: 1, seconds: 0, startedAt: null, resumeMs: null, countdownUntil: null };
    this.resetBuzzer();
    this.stopTimer();
  }

  // ---------- Brætspil ----------

  /** Flyt et hold på brættet. Lander holdet på et kortfelt, trækkes der et kort. */
  private boardMove(team: TeamId, steps: number, allowCard = true) {
    const b = this.state.board;
    if (!b.enabled || !steps) return;
    const from = b.pos[team] ?? 0;
    const to = Math.max(0, Math.min(b.size - 1, from + steps));
    b.pos[team] = to;
    if (to === b.size - 1 && !b.finished) b.finished = team;
    const t = squareType(to, b.size);
    if (allowCard && steps > 0 && (t === 'gave' || t === 'snestorm')) this.drawCard(team, t);
  }

  private drawCard(team: TeamId, kind: CardKind) {
    const deck = CARD_DECK[kind];
    const card = deck[Math.floor(Math.random() * deck.length)];
    const b = this.state.board;
    b.card = { ...card, kind, seq: (b.card?.seq ?? 0) + 1, team };
    if (card.effectType === 'move') this.boardMove(team, card.amount, false);
    else if (card.effectType === 'points') this.addScore(team, card.amount, 'Kort: ' + card.title);
    else this.boardMove(team, -(this.state.board.pos[team] ?? 0), false);
  }

  // ---------- Hjælpere ----------

  /** Når svaret afsløres, afspilles spørgsmålets klip på TV'et (sange afspilles af quizmaster-klienten) */
  private playClipOnReveal(q: Question | null) {
    const kind = q?.media?.kind;
    if (!this.settings.playOnReveal || !(kind === 'video' || kind === 'audio' || kind === 'youtube')) return;
    this.state.clip = { playing: true, seq: (this.state.clip?.seq ?? 0) + 1 };
  }

  private fx(type: FxType, team: TeamId | null = null) {
    this.state.fx = { seq: this.state.fx.seq + 1, type, team };
  }

  private addScore(team: TeamId, delta: number, reason: string) {
    if (!delta || !this.state.teams[team]) return;
    this.state.teams[team].score += delta;
    const id = (this.state.log.at(-1)?.id ?? 0) + 1;
    this.state.log.push({ id, team, delta, reason, round: this.state.roundIndex, at: this.now() });
  }

  /** Hold med højeste score */
  private leaders(): TeamId[] {
    const max = Math.max(...this.teamIds.map((t) => this.state.teams[t].score));
    return this.teamIds.filter((t) => this.state.teams[t].score === max);
  }

  /** Først til buzz: der må ikke buzzes, mens sangens 3-2-1 tæller ned */
  private buzzBlockedByCountdown(): boolean {
    const u = this.state.music.countdownUntil;
    return u != null && this.now() < u;
  }

  /** Hvor længe sangen har spillet i alt, da der blev buzzet (ms) */
  private musicElapsedMs(): number {
    const m = this.state.music;
    return (m.startedAt != null ? this.now() - m.startedAt : 0) + (m.resumeMs ?? 0);
  }

  /** Buzzer Ultimate Quiz, Først til buzz: 100 point ved et buzz med det samme, og 0 ved slutningen af den tid, der er sat */
  private speedPoints(q: Question | null): number | null {
    if (!this.state.buzzQuiz || !q || q.type !== 'music' || q.category !== 'musik' || this.currentRound?.songChoice) return null;
    if (this.state.buzzer.speedMs == null) return null;
    return buzzSpeedPoints(this.state.buzzer.speedMs);
  }

  /** Alle mod alle: point går til den deltager, der buzzede */
  private addPlayerPoints(playerId: string | null, pts: number) {
    if (!playerId) return;
    const pl = this.state.players.find((x) => x.id === playerId);
    if (pl) pl.score = (pl.score ?? 0) + pts;
  }

  private resetBuzzer() {
    const b = this.state.buzzer;
    // I sudden death må kun de hold, der står lige i toppen, buzze
    let lockedOut = this.state.phase === 'suddenDeath' ? this.teamIds.filter((t) => !this.leaders().includes(t)) : [];
    // Vinderen bliver: kun holdet, der svarede rigtigt sidst, må svare på næste spørgsmål
    if (this.state.winnerStays && this.state.stayTeam) lockedOut = this.teamIds.filter((t) => t !== this.state.stayTeam);
    this.state.buzzer = { mode: b.mode, winner: null, player: null, lockedOut, at: null, steal: false, speedMs: null, playerId: null, lockedPlayers: [] };
  }

  private stopTimer(duration?: number) {
    const d = duration ?? this.state.timer.duration;
    this.state.timer = { duration: d, endsAt: null, remaining: d, running: false };
    this.clearTimerHandle();
  }

  private clearTimerHandle() {
    if (this.timerHandle) clearTimeout(this.timerHandle);
    this.timerHandle = null;
  }

  private scheduleTimer() {
    this.clearTimerHandle();
    const t = this.state.timer;
    if (!t.running || !t.endsAt) return;
    this.timerHandle = setTimeout(() => {
      const tt = this.state.timer;
      if (tt.running && tt.endsAt && tt.endsAt <= this.now() + 50) {
        this.state.timer = { ...tt, running: false, endsAt: null, remaining: 0 };
        this.fx('timeup');
        this.commit();
      }
    }, Math.max(0, t.endsAt - this.now()));
  }

  private pauseTimer() {
    const t = this.state.timer;
    if (!t.running || !t.endsAt) return;
    this.state.timer = { ...t, running: false, remaining: Math.max(0, (t.endsAt - this.now()) / 1000), endsAt: null };
    this.clearTimerHandle();
  }

  /** Jeopardy: de spørgsmål og sange, der kan stå på et felt i en kolonne (til at skifte et felt) */
  jeoOptions(key: string): { id: string; label: string; answer: string; points?: number; song?: Song }[] {
    const songCat = key.startsWith('song:') ? SONG_CATEGORIES.find((c) => 'song:' + c.id === key) : undefined;
    if (songCat) {
      return this.store.listSongs().filter((x) => songCat.match(x)).map((x) => ({
        id: 'song:' + x.id,
        label: `${x.title} – ${x.artist}`,
        answer: this.resolveQuestion('song:' + x.id)?.answer ?? '',
        song: x,
      }));
    }
    const subtype = key.slice(key.indexOf(':') + 1);
    return this.store.listQuestions(key.startsWith('gak:') ? 'gak' : 'filmjeopardy')
      .filter((q) => q.subtype === subtype)
      .map((q) => ({ id: q.id, label: q.question, answer: q.answer, points: q.points }));
  }

  /** Jeopardy: 2 minutter til hvert spørgsmål. Ved tekst starter tiden med det samme. Ved sang eller filmklip starter den, når klippet er færdigt. */
  private setJeoTimer(cell: { seconds?: number }) {
    if (this.jeoStartHandle) clearTimeout(this.jeoStartHandle);
    this.jeoStartHandle = null;
    const q = this.currentQuestion;
    this.stopTimer(JEO_TIMER_SECONDS);
    const m = q?.media;
    const clipLen = m && m.kind !== 'emoji' && m.kind !== 'image' ? (m.end != null ? Math.max(0, m.end - (m.start ?? 0)) : 5) : 0;
    const playLen = q?.type === 'music' ? (cell.seconds ?? 15) : clipLen;
    if (playLen <= 0) {
      this.startTimer(JEO_TIMER_SECONDS);
      return;
    }
    const id = q?.id;
    this.jeoStartHandle = setTimeout(() => {
      this.jeoStartHandle = null;
      if (this.state.jeopardy?.active && this.state.current.questionId === id) {
        this.startTimer(JEO_TIMER_SECONDS);
        this.commit();
      }
    }, playLen * 1000);
  }

  private startTimer(seconds?: number) {
    const t = this.state.timer;
    const secs = seconds ?? (t.remaining > 0 ? t.remaining : t.duration);
    this.state.timer = { duration: seconds ?? t.duration, remaining: secs, running: true, endsAt: this.now() + secs * 1000 };
    this.scheduleTimer();
  }

  scoreTotals(): Partial<Record<TeamId, number>> {
    return Object.fromEntries(this.teamIds.map((t) => [t, this.state.teams[t].score]));
  }

  roundScores(round: number): Partial<Record<TeamId, number>> {
    const res: Partial<Record<TeamId, number>> = Object.fromEntries(this.teamIds.map((t) => [t, 0]));
    for (const e of this.state.log) if (e.round === round) res[e.team] = (res[e.team] ?? 0) + e.delta;
    return res;
  }

  private gotoRound(index: number) {
    const st = this.state;
    st.roundIndex = index;
    st.questionIndex = 0;
    st.phase = 'roundIntro';
    st.current = emptyCurrent();
    const jc = this.currentRound?.categoryId;
    st.jeopardy = jc === 'jeopardy' ? this.buildJeopardy(this.currentRound?.jeoColumns ?? []) : null;
    this.resetBuzzer();
    this.stopTimer(this.categorySeconds(this.currentRound?.categoryId));
    this.fx('start');
  }

  private gotoQuestion(index: number) {
    const round = this.currentRound;
    if (!round) return;
    this.state.phase = 'question';
    if (isJeopardyCat(round.categoryId)) {
      // Jeopardy: tavlen vises – quizmaster vælger felt
      this.state.questionIndex = 0;
      this.jeopardyBack();
      return;
    }
    const i = Math.max(0, Math.min(index, round.questionIds.length - 1));
    this.state.questionIndex = i;
    this.loadQuestion(round.questionIds[i] ?? null);
  }

  private endRound() {
    this.state.phase = 'roundSummary';
    if (this.state.jeopardy) this.state.jeopardy.active = null;
    this.state.stayTeam = null;
    this.resetBuzzer();
    this.stopTimer();
    this.fx('roundend');
  }

  private finish() {
    // Brætspil: den første i mål vinder
    const top = this.state.board.finished ? [this.state.board.finished] : this.leaders();
    this.state.winner = top.length === 1 ? top[0] : 'tie';
    this.state.phase = 'final';
    this.fx('roundend');
  }

  private startSuddenDeath() {
    const st = this.state;
    st.phase = 'suddenDeath';
    st.buzzer.mode = 'team';
    const ids = this.pickQuestions('reaktion', 1, 'mixed', new Set(st.usedQuestionIds));
    const fallback = ids.length ? ids : this.pickQuestions('umulige', 1, 'mixed', new Set(st.usedQuestionIds));
    this.loadQuestion(fallback[0] ?? null);
  }

  private declareWinner(team: TeamId | 'tie') {
    this.state.winner = team;
    this.state.phase = 'winner';
    this.resetBuzzer();
    this.stopTimer();
    this.fx('winner', team === 'tie' ? null : team);
  }

  newGame(opts: NewGameOptions) {
    const s = this.settings;
    const st = initialState(s);
    st.gameId = Math.random().toString(36).slice(2, 10);
    st.mode = opts.mode;
    // Hold: liste (2–6) eller { red, blue }
    const list: TeamInput[] = Array.isArray(opts.teams)
      ? opts.teams
      : TEAM_IDS.map((id) => ({ id, ...((opts.teams as Partial<Record<TeamId, TeamInput>>)?.[id] ?? {}) }));
    const count = Math.max(2, Math.min(ALL_TEAM_IDS.length, list.length || 2));
    st.teamIds = ALL_TEAM_IDS.slice(0, count);
    st.teams = {} as GameState['teams'];
    st.teamIds.forEach((id, i) => {
      const o = list[i] ?? {};
      st.teams[id] = {
        id,
        name: o.name?.trim() || s.defaultTeamNames[id],
        score: 0,
        players: (o.players ?? []).map((p) => p.trim()).filter(Boolean),
      };
    });
    st.fx = { seq: this.state.fx.seq + 1, type: 'start', team: null };
    this.state = st;
    const plan: { categoryId: CategoryId; count?: number; songCats?: string[]; jeoColumns?: string[]; pointPick?: boolean; countdown?: boolean; songChoice?: boolean; label?: string }[] = opts.plan?.length
      ? opts.plan
      : opts.mode === 'full'
        ? (s.categoryOrder.length ? s.categoryOrder : FULL_GAME_ORDER).map((categoryId) => ({ categoryId }))
        : [];
    this.state.board.enabled = !!opts.board;
    this.state.winnerStays = !!opts.winnerStays;
    this.state.stayTeam = null;
    this.state.buzzQuiz = !!opts.buzzQuiz;
    this.state.freeForAll = !!opts.buzzQuiz && !!opts.freeForAll;
    // Klar fra et tidligere spil gælder ikke længere – alle skal trykke Klar igen
    this.state.players.forEach((p) => (p.ready = false));
    this.state.pointPick = null;
    this.state.board.size = s.boardSize ?? 40;
    this.state.board.pos = Object.fromEntries(this.state.teamIds.map((t) => [t, 0]));
    this.state.board.card = null;
    this.state.board.finished = null;
    for (const p of plan) {
      const round = this.buildRound(p.categoryId, p.count, opts.difficulty, p.songCats, p.jeoColumns);
      // Specialrunder gælder kun i Buzzer Ultimate Quiz
      if (this.state.buzzQuiz) Object.assign(round, { pointPick: !!p.pointPick, countdown: !!p.countdown });
      if (this.state.buzzQuiz && p.songChoice && round.categoryId === 'musik') Object.assign(round, { songChoice: true, choices: this.songChoices(round.questionIds) });
      if (p.label) round.label = p.label;
      this.state.rounds.push(round);
    }
    if (opts.mode === 'full') this.state.phase = 'intro';
    else if (this.state.rounds.length) this.gotoRound(0);
    else this.state.phase = 'lobby';
  }

  // ---------- Handlinger ----------

  /** Buzzer Ultimate Quiz: når alle deltagere er klar, starter spillet selv efter 10 sekunder */
  private updateStartCountdown() {
    const st = this.state;
    const waiting = st.buzzQuiz && (['menu', 'lobby', 'intro'].includes(st.phase) || (st.phase === 'roundIntro' && st.roundIndex === 0));
    const allReady = st.players.length > 0 && st.players.every((p) => p.ready);
    if (!waiting || !allReady) return this.cancelStart();
    if (st.startCountdownUntil) return;
    st.startCountdownUntil = this.now() + START_SECONDS * 1000;
    this.startTimerHandle = setTimeout(() => this.autoStart(), START_SECONDS * 1000);
    this.startTimerHandle.unref?.();
  }

  private cancelStart() {
    if (this.startTimerHandle) clearTimeout(this.startTimerHandle);
    this.startTimerHandle = null;
    this.state.startCountdownUntil = null;
  }

  private autoStart() {
    this.startTimerHandle = null;
    this.state.startCountdownUntil = null;
    if (this.state.phase === 'intro') this.dispatch('flow:next');
    if (this.state.phase === 'roundIntro' && this.state.roundIndex === 0) this.dispatch('flow:next');
    this.commit();
  }

  /** Holdet med færrest telefon-deltagere – bruges, når en ny deltager ikke har valgt hold */
  private smallestTeam(): TeamId {
    const count = (t: TeamId) => this.state.players.filter((x) => x.team === t).length;
    return [...this.teamIds].sort((a, b) => count(a) - count(b))[0];
  }

  dispatch(type: string, p: Payload = {}): boolean {
    const st = this.state;
    const q = this.currentQuestion;
    switch (type) {
      case 'game:new':
        this.cancelStart();
        this.newGame(p as NewGameOptions);
        break;
      case 'game:reset':
        this.clearTimerHandle();
        this.cancelStart();
        this.state = { ...initialState(this.settings), fx: st.fx };
        break;
      case 'game:pause':
        st.paused = p.paused ?? !st.paused;
        if (st.paused) this.pauseTimer();
        break;

      case 'flow:next':
        if (st.phase === 'intro') this.gotoRound(0);
        else if (st.phase === 'roundIntro') this.gotoQuestion(0);
        else if (st.phase === 'question') {
          const round = this.currentRound;
          if (isJeopardyCat(round?.categoryId)) {
            if (st.jeopardy?.active) this.jeopardyBack();
            else this.endRound();
          } else if (round && st.questionIndex < round.questionIds.length - 1) this.gotoQuestion(st.questionIndex + 1);
          else this.endRound();
        } else if (st.phase === 'roundSummary') {
          if (st.roundIndex < st.rounds.length - 1) this.gotoRound(st.roundIndex + 1);
          else if (st.mode === 'full') this.finish();
          else st.phase = 'lobby';
        } else if (st.phase === 'lobby') {
          if (st.roundIndex < st.rounds.length - 1) this.gotoRound(st.roundIndex + 1);
          else this.finish();
        } else if (st.phase === 'final') {
          if (st.winner === 'tie') this.startSuddenDeath();
          else this.declareWinner(st.winner ?? 'tie');
        } else return false;
        break;
      case 'flow:final':
        this.finish();
        break;
      case 'flow:suddenDeath':
        this.startSuddenDeath();
        break;
      case 'flow:winner':
        this.declareWinner(p.team);
        break;
      case 'flow:lobby':
        st.phase = 'lobby';
        this.resetBuzzer();
        this.stopTimer();
        break;

      case 'round:goto':
        if (st.rounds[p.index]) this.gotoRound(p.index);
        break;
      case 'round:end':
        this.endRound();
        break;
      case 'round:add': {
        // Jeopardy er én samlet tavle – den kan ikke kombineres med andre runder
        const jeoIn = st.rounds.some((r) => isJeopardyCat(r.categoryId)) || isJeopardyCat(p.categoryId);
        if (jeoIn && st.rounds.length && (st.rounds.some((r) => r.categoryId !== p.categoryId) || !isJeopardyCat(p.categoryId))) return false;
        st.rounds.push(this.buildRound(p.categoryId, p.count, p.difficulty, p.songCats, p.jeoColumns));
        if (p.start) this.gotoRound(st.rounds.length - 1);
        break;
      }
      case 'round:remove':
        if (p.index > st.roundIndex || st.phase === 'lobby') st.rounds.splice(p.index, 1);
        break;
      case 'round:move': {
        const { from, to } = p;
        if (from <= st.roundIndex || to <= st.roundIndex || !st.rounds[from] || !st.rounds[to]) break;
        const [r] = st.rounds.splice(from, 1);
        st.rounds.splice(to, 0, r);
        break;
      }

      // ---- Musik-jeopardy ----
      case 'jeo:pick': {
        const jeo = st.jeopardy;
        const cell = jeo?.columns[p.col]?.cells[p.row];
        if (!jeo || !cell || cell.used || (!cell.songId && !cell.questionId) || !this.isJeopardyRound) return false;
        if (jeo.active) this.jeopardyBack();
        jeo.active = { col: p.col, row: p.row };
        this.loadQuestion(cell.questionId ?? 'song:' + (cell.songId ?? ''));
        this.setJeoTimer(cell);
        st.current.shown = true;
        break;
      }
      case 'jeo:swap': {
        // Quizmaster skifter spørgsmålet eller sangen på et felt – kun felter der ikke er brugt endnu
        const jeo = st.jeopardy;
        const cell = jeo?.columns[p.col]?.cells[p.row];
        if (!jeo || !cell || cell.used || this.currentRound?.categoryId !== 'jeopardy') return false;
        const id = String(p.id ?? '');
        if (!id) return false;
        const taken = jeo.columns.some((c) => c.cells.some((x) => x !== cell && (x.questionId === id || (x.songId && 'song:' + x.songId === id))));
        if (taken) return false;
        if (id.startsWith('song:')) {
          cell.songId = id.slice(5);
          cell.questionId = null;
        } else {
          cell.questionId = id;
          cell.songId = null;
        }
        break;
      }
      case 'quiz:save': {
        const jeo = st.jeopardy;
        const name = String(p.name ?? '').trim().slice(0, 60);
        if (!jeo || !name) return false;
        const saved = this.store.getKV<SavedQuiz[]>('savedQuizzes') ?? [];
        const quiz: SavedQuiz = {
          id: 'q' + Date.now().toString(36),
          name,
          savedAt: this.now(),
          keys: jeo.columns.map((c) => c.key ?? ''),
          cells: jeo.columns.map((c) => c.cells.map((x) => ({ songId: x.songId ?? null, questionId: x.questionId ?? null }))),
          teams: this.state.teamIds.map((t) => ({ name: this.state.teams[t].name, players: this.state.teams[t].players })),
        };
        this.store.setKV('savedQuizzes', [...saved, quiz]);
        break;
      }
      case 'quiz:teams': {
        // Rettet antal hold og holdnavne i en gemt quiz (2 til 6 hold)
        const saved = this.store.getKV<SavedQuiz[]>('savedQuizzes') ?? [];
        const quiz = saved.find((x) => x.id === p.id);
        const list = Array.isArray(p.teams) ? p.teams.slice(0, 6) : [];
        if (!quiz || list.length < 2 || list.length > 6) return false;
        quiz.teams = list.map((t: any) => ({
          name: String(t?.name ?? '').trim().slice(0, 40) || 'Hold',
          players: (Array.isArray(t?.players) ? t.players : []).map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 20),
        }));
        this.store.setKV('savedQuizzes', saved);
        break;
      }
      case 'quiz:load': {
        const quiz = (this.store.getKV<SavedQuiz[]>('savedQuizzes') ?? []).find((x) => x.id === p.id);
        if (!quiz) return false;
        const teams = quiz.teams ?? this.state.teamIds.map((t) => ({ name: this.state.teams[t].name, players: this.state.teams[t].players }));
        this.newGame({ mode: 'free', teams, plan: [{ categoryId: 'jeopardy', jeoColumns: quiz.keys }] });
        // Felterne får de gemte spørgsmål og sange
        quiz.cells.forEach((col, ci) => col.forEach((c, ri) => {
          const cell = this.state.jeopardy?.columns[ci]?.cells[ri];
          if (cell && !cell.used) {
            cell.questionId = c.questionId;
            cell.songId = c.songId;
          }
        }));
        break;
      }
      case 'quiz:delete': {
        const saved = this.store.getKV<SavedQuiz[]>('savedQuizzes') ?? [];
        this.store.setKV('savedQuizzes', saved.filter((x) => x.id !== p.id));
        break;
      }
      case 'jeo:back':
        this.jeopardyBack();
        break;

      case 'q:goto':
        this.gotoQuestion(p.index);
        break;
      case 'q:prev':
        if (st.questionIndex > 0) this.gotoQuestion(st.questionIndex - 1);
        break;
      case 'q:repeat':
        this.loadQuestion(st.current.questionId);
        if (st.jeopardy?.active) st.current.shown = true;
        break;
      case 'q:skip': {
        const jeo = st.jeopardy;
        if (jeo?.active && this.isJeopardyRound && jeo.columns[jeo.active.col]?.cells[jeo.active.row]?.questionId) return false;
        if (jeo?.active && this.isJeopardyRound) {
          // Jeopardy: find en anden sang til samme felt
          const key = jeo.columns[jeo.active.col].key;
          const col = SONG_CATEGORIES.find((c) => 'song:' + c.id === key);
          const onBoard = new Set(jeo.columns.flatMap((c) => c.cells.map((x) => x.songId)));
          const used = new Set(st.usedQuestionIds);
          const next = shuffle(this.store.listSongs().filter((x) => col?.match(x) && !onBoard.has(x.id) && !used.has('song:' + x.id)))[0];
          if (!next) return false;
          jeo.columns[jeo.active.col].cells[jeo.active.row].songId = next.id;
          this.loadQuestion('song:' + next.id);
          st.current.shown = true;
          break;
        }
        // Erstat spørgsmålet med et nyt, ubrugt fra samme kategori
        const cat = st.phase === 'question' ? this.currentRound?.categoryId ?? q?.category : q?.category;
        if (!cat) break;
        const [next] = this.pickQuestions(cat, 1, 'mixed', this.allPlannedIds(), st.phase === 'question' ? this.currentRound?.songCats : undefined);
        if (!next) return false;
        if (st.phase === 'question' && this.currentRound) this.currentRound.questionIds[st.questionIndex] = next;
        this.loadQuestion(next);
        break;
      }
      case 'q:show':
        st.current.shown = p.shown ?? !st.current.shown;
        if (st.current.shown) this.fx('question');
        break;
      case 'q:reveal': {
        const was = st.current.revealed;
        st.current.revealed = p.revealed ?? !st.current.revealed;
        if (st.current.revealed) {
          st.current.shown = true;
          this.fx('reveal');
          if (!was) this.playClipOnReveal(q);
          // Alle mod alle: top 5 vises på TV'et efter hvert svar
          if (st.freeForAll) st.top5Until = this.now() + 5000;
          // Sangvalg: point uddeles, når svaret afsløres
          if (this.currentRound?.songChoice && st.poll.qid === q?.id && !st.poll.scored) {
            this.dispatch('poll:score');
            st.poll.open = false;
          }
        }
        break;
      }
      case 'q:solo':
        // Reaktionskamp: SOLO til/fra (nyt tilfældigt sted hver gang)
        st.current.solo = p.on ? this.randomSolo() : null;
        break;
      case 'q:clueShow':
        // Hvem er jeg: vis ledetråd nr. index på TV (og alle før den)
        if (q?.clues) {
          st.current.clueIndex = Math.max(0, Math.min(q.clues.length - 1, Number(p.index) || 0));
          st.current.shown = true;
          this.fx('question');
        }
        break;
      case 'clip:play':
        st.current.shown = true;
        st.clip = { playing: true, seq: (st.clip?.seq ?? 0) + 1 };
        break;
      case 'clip:stop':
        st.clip = { playing: false, seq: st.clip?.seq ?? 0 };
    st.top5Until = null;
        break;
      case 'q:clue':
        if (q?.clues) {
          st.current.clueIndex = Math.max(0, Math.min(q.clues.length - 1, st.current.clueIndex + (p.delta ?? 1)));
          this.fx('question');
        }
        break;
      case 'q:attempt':
        st.current.attempt = Math.max(1, Math.min(this.settings.musicSnippets.length, p.attempt));
        st.music.attempt = st.current.attempt;
        break;
      case 'q:correct': {
        const team = p.team as TeamId;
        if (!st.teams[team]) return false;
        // Jeopardy: kun holdet med tur kan få point
        if (st.jeopardy?.active && this.isJeopardyRound && team !== jeoTurnTeam(st)) return false;
        // Pointvælger: der skal vælges en værdi først. Final Countdown giver dobbelt point.
        if (this.currentRound?.pointPick && st.pointPick?.picked == null) return false;
        const pts = (p.points ?? this.speedPoints(q) ?? this.pointsFor(q)) * (this.currentRound?.countdown ? 2 : 1);
        this.addScore(team, pts, `${q?.question?.slice(0, 50) ?? 'Korrekt svar'}`);
        this.addPlayerPoints((p.playerId as string | undefined) ?? st.buzzer.playerId, pts);
        if (st.board.enabled) st.board.roll = { seq: (st.board.roll?.seq ?? 0) + 1, team, steps: pts * this.settings.boardStepsPerPoint };
        this.boardMove(team, pts * this.settings.boardStepsPerPoint);
        st.current.awarded[team] = (st.current.awarded[team] ?? 0) + pts;
        if (!st.current.revealed) this.playClipOnReveal(q);
        st.current.revealed = true;
        st.current.shown = true;
        this.pauseTimer();
        // Alle mod alle: top 5 vises på TV'et, også når svaret rettes med "Rigtigt"
        if (st.freeForAll) st.top5Until = this.now() + 5000;
        st.stayTeam = st.winnerStays ? team : null;
        this.fx('correct', team);
        if (st.phase === 'suddenDeath') this.declareWinner(team);
        break;
      }
      case 'q:wrong': {
        const jeoOn = !!st.jeopardy?.active && this.isJeopardyRound;
        // Jeopardy: forkert svar gælder holdet med tur
        const team = (jeoOn ? jeoTurnTeam(st) : (p.team ?? st.buzzer.winner)) as TeamId | null;
        if (team && !st.current.wrong.includes(team)) st.current.wrong.push(team);
        if (team && p.penalty) this.addScore(team, -Math.abs(p.penalty), 'Forkert svar (minuspoint)');
        // Jeopardy: forkert svar trækker feltets point fra
        if (team && st.jeopardy?.active && this.isJeopardyRound) this.addScore(team, -this.pointsFor(q), 'Jeopardy: forkert svar');
        // Svaret vises på TV'et med det samme
        if (jeoOn) {
          st.current.revealed = true;
          st.current.shown = true;
          this.pauseTimer();
        }
        // Alle mod alle: kun den, der svarede forkert, er låst – de andre deltagere må buzze
        if (st.freeForAll && st.buzzer.playerId) {
          st.buzzer.lockedPlayers = [...new Set([...st.buzzer.lockedPlayers, st.buzzer.playerId])];
          st.buzzer.winner = null;
          st.buzzer.player = null;
          st.buzzer.playerId = null;
          st.buzzer.steal = false;
          this.fx('wrong', team);
          break;
        }
        if (team && st.buzzer.winner === team) {
          st.buzzer.lockedOut = [...new Set([...st.buzzer.lockedOut, team])];
          const remaining = this.teamIds.filter((t) => !st.buzzer.lockedOut.includes(t));
          st.buzzer.player = null;
          if (remaining.length === 1) {
            // Kun ét hold tilbage: det får chancen direkte
            st.buzzer.winner = remaining[0];
            st.buzzer.steal = true;
            st.buzzer.at = this.now();
        st.buzzer.speedMs = this.musicElapsedMs();
          } else {
            // Flere hold tilbage: buzzeren åbnes igen for dem
            st.buzzer.winner = null;
            st.buzzer.steal = false;
          }
        }
        this.fx('wrong', team);
        break;
      }

      case 'score:adjust': {
        const delta = Number(p.delta) || 0;
        this.addScore(p.team, delta, p.reason ?? (delta > 0 ? 'Bonuspoint' : 'Minuspoint'));
        this.fx(delta >= 0 ? 'points' : 'wrong', p.team);
        break;
      }
      case 'score:set': {
        if (!st.teams[p.team as TeamId]) return false;
        const delta = Number(p.score) - st.teams[p.team as TeamId].score;
        this.addScore(p.team, delta, 'Manuel justering');
        break;
      }
      case 'score:undo': {
        const ev = st.log.pop();
        if (!ev) return false;
        if (st.teams[ev.team]) st.teams[ev.team].score -= ev.delta;
        break;
      }

      case 'teams:set': {
        // Antal hold og navne kan ændres, før tavlen er startet (ingen felter er spillet endnu)
        const jeo = st.jeopardy;
        const list = Array.isArray(p.teams) ? p.teams.slice(0, 6) : [];
        if (!jeo || st.phase !== 'roundIntro' || list.length < 2 || list.length > 6) return false;
        if (jeo.columns.some((c) => c.cells.some((x) => x.used))) return false;
        const ids = ALL_TEAM_IDS.slice(0, list.length);
        const teams = {} as GameState['teams'];
        ids.forEach((id, i) => {
          const o = list[i] ?? {};
          teams[id] = {
            id,
            name: String(o.name ?? '').trim().slice(0, 40) || this.settings.defaultTeamNames[id],
            score: 0,
            players: (Array.isArray(o.players) ? o.players : []).map((x: unknown) => String(x).trim()).filter(Boolean).slice(0, 20),
          };
        });
        st.teams = teams;
        st.teamIds = ids;
        st.board.pos = Object.fromEntries(ids.map((t) => [t, 0]));
        // Spillere på et hold, der er fjernet, flyttes til et af de nye hold
        st.players.forEach((pl, i) => {
          if (pl.team && !ids.includes(pl.team)) pl.team = ids[i % ids.length];
        });
        break;
      }
      case 'teams:update':
        for (const t of this.teamIds) {
          if (p[t]?.name !== undefined) st.teams[t].name = String(p[t].name);
          if (p[t]?.players !== undefined) st.teams[t].players = p[t].players;
        }
        break;

      case 'pp:pick': {
        // Holdet med tur vælger en værdi, før spørgsmålet afsløres
        const pp = st.pointPick;
        const value = Number(p.value);
        if (!st.buzzQuiz || !this.currentRound?.pointPick || st.phase !== 'question' || !pp || pp.picked !== null) return false;
        if (!pp.available.includes(value)) return false;
        pp.picked = value;
        pp.available = pp.available.filter((v) => v !== value);
        break;
      }
      case 'phone:character': {
        // Deltageren tegner sin karakter og vælger navn – ændringer fjerner Klar igen
        if (!st.buzzQuiz) return false;
        const pl = st.players.find((x) => x.id === p.id);
        const avatar = typeof p.avatar === 'string' ? p.avatar : '';
        if (!pl || !/^data:image\/(png|jpeg);base64,/.test(avatar) || avatar.length > 60000) return false;
        const name = String(p.name ?? pl.name).trim().slice(0, 20);
        if (!name) return false;
        pl.name = name;
        pl.avatar = avatar;
        pl.ready = false;
        this.updateStartCountdown();
        break;
      }
      case 'phone:ready': {
        if (!st.buzzQuiz) return false;
        const pl = st.players.find((x) => x.id === p.id);
        if (!pl || (p.ready && !pl.avatar)) return false;
        pl.ready = !!p.ready;
        this.updateStartCountdown();
        break;
      }
      case 'phone:join': {
        const id = String(p.id ?? '').slice(0, 64);
        const name = String(p.name ?? '').trim().slice(0, 20);
        if (!id || !name) return false;
        const team = this.teamIds.includes(p.team) ? (p.team as TeamId) : null;
        const existing = st.players.find((x) => x.id === id);
        if (existing) {
          existing.name = name;
          if (team) existing.team = team;
          if (!existing.team) existing.team = this.smallestTeam();
        } else {
          st.players.push({ id, name, team: team ?? this.smallestTeam(), avatar: null, ready: false, score: 0 });
          this.cancelStart();
        }
        break;
      }
      case 'phone:team': {
        const pl = st.players.find((x) => x.id === p.id);
        if (!pl || !this.teamIds.includes(p.team)) return false;
        pl.team = p.team;
        break;
      }
      case 'phone:buzz': {
        // Telefon-buzz er en almindelig buzz for deltagerens hold – samme regler, første tryk vinder
        const pl = st.players.find((x) => x.id === p.id);
        if (!pl?.team) return false;
        if (!st.freeForAll) return this.dispatch('buzz', { team: pl.team, player: pl.name });
        // Alle mod alle: den første, der buzzer, vinder – men en deltager, der har svaret forkert, er låst
        const active = st.phase === 'question' || st.phase === 'suddenDeath' || !!st.challenge.questionId;
        if (!active || st.paused || this.buzzBlockedByCountdown() || st.buzzer.winner || st.buzzer.lockedPlayers.includes(pl.id)) return false;
        st.buzzer.winner = pl.team;
        st.buzzer.player = pl.name;
        st.buzzer.playerId = pl.id;
        st.buzzer.at = this.now();
        st.buzzer.speedMs = this.musicElapsedMs();
        st.buzzer.steal = false;
        this.pauseTimer();
        this.fx('buzzer', pl.team);
        break;
      }
      case 'phone:vote': {
        const pl = st.players.find((x) => x.id === p.id);
        const opt = Number(p.option);
        const n = q?.options?.length ?? 0;
        if (!pl || !q || !st.poll.open || st.poll.qid !== q.id) return false;
        if (!Number.isInteger(opt) || opt < 0 || opt >= n) return false;
        if (this.buzzBlockedByCountdown()) return false;
        if (!(pl.id in st.poll.times)) st.poll.times[pl.id] = this.now();
        if (!(pl.id in (st.poll.songMs ?? {}))) st.poll.songMs = { ...(st.poll.songMs ?? {}), [pl.id]: this.musicElapsedMs() };
        st.poll.answers[pl.id] = opt;
        // Buzz-rigtigt: så snart alle har svaret, vises svaret
        if (this.currentRound?.songChoice && !st.current.revealed && st.players.length > 0 && st.players.every((x) => x.id in st.poll.answers)) this.dispatch('q:reveal', { revealed: true });
        break;
      }
      case 'poll:open': {
        if (!q?.options?.length) return false;
        st.poll = {
          qid: q.id,
          open: true,
          answers: st.poll.qid === q.id ? st.poll.answers : {},
          times: st.poll.qid === q.id ? st.poll.times : {},
          openedAt: this.now(),
          scored: false,
        };
        break;
      }
      case 'poll:close':
        st.poll.open = false;
        break;
      case 'poll:score': {
        // Buzz-point: rigtige svar giver flere point, jo hurtigere de kom
        if (!q?.options?.length || st.poll.qid !== q.id || st.poll.scored || st.poll.openedAt === null) return false;
        const correct = q.options.indexOf(q.answer);
        const limit = Math.max(1, this.categorySeconds(q.category)) * 1000;
        for (const [id, option] of Object.entries(st.poll.answers)) {
          const pl = st.players.find((x) => x.id === id);
          if (!pl?.team || option !== correct) continue;
          const pts = this.currentRound?.songChoice
            ? buzzSpeedPoints(st.poll.songMs?.[id] ?? 0)
            : Math.max(1, Math.round(BUZZ_MAX_POINTS * (1 - Math.min(limit, Math.max(0, (st.poll.times[id] ?? st.poll.openedAt) - st.poll.openedAt)) / limit)));
          if (pts <= 0) continue;
          this.addScore(pl.team, pts, `Buzz-svar: ${pl.name}`);
          this.addPlayerPoints(pl.id, pts);
        }
        st.poll.scored = true;
        break;
      }
      case 'poll:clear':
        st.poll = { qid: null, open: false, answers: {}, times: {}, openedAt: null, scored: false };
        break;
      case 'players:balance':
        // Fordel deltagerne jævnt på holdene i den rækkefølge, de meldte sig til
        st.players.forEach((pl, i) => {
          pl.team = this.teamIds[i % this.teamIds.length];
        });
        break;
      case 'players:remove':
        st.players = st.players.filter((x) => x.id !== p.id);
        this.updateStartCountdown();
        break;

      case 'buzz': {
        const team = p.team as TeamId;
        if (!this.teamIds.includes(team)) return false;
        const active = st.phase === 'question' || st.phase === 'suddenDeath' || !!st.challenge.questionId;
        if (!active || st.paused || this.buzzBlockedByCountdown()) return false;
        if (st.buzzer.winner) return false; // Første tryk vinder – låst indtil nulstilling
        if (st.buzzer.lockedOut.includes(team)) return false;
        st.buzzer.winner = team;
        st.buzzer.player = p.player ?? null;
        st.buzzer.at = this.now();
        st.buzzer.speedMs = this.musicElapsedMs();
        st.buzzer.steal = false;
        this.pauseTimer();
        this.fx('buzzer', team);
        break;
      }
      case 'buzzer:reset':
        this.resetBuzzer();
        break;
      case 'buzzer:mode':
        st.buzzer.mode = p.mode === 'individual' ? 'individual' : 'team';
        this.resetBuzzer();
        break;
      case 'buzzer:player': {
        st.buzzer.player = p.player || null;
        // Alle mod alle: quizmaster vælger, hvilken deltager der svarede – så får deltageren point
        const pl = st.freeForAll && st.buzzer.winner ? st.players.find((x) => x.team === st.buzzer.winner && x.name === st.buzzer.player) : undefined;
        st.buzzer.playerId = pl?.id ?? null;
        break;
      }
      case 'buzzer:give': {
        if (!this.teamIds.includes(p.team)) return false;
        st.buzzer.winner = p.team;
        st.buzzer.at = this.now();
        st.buzzer.speedMs = this.musicElapsedMs();
        this.fx('buzzer', p.team);
        break;
      }

      case 'timer:start':
        this.startTimer(p.seconds);
        break;
      case 'timer:toggle':
        if (st.timer.running) this.pauseTimer();
        else this.startTimer();
        break;
      case 'timer:reset':
        this.stopTimer(p.seconds ?? st.timer.duration);
        break;

      case 'music:state':
        st.music = {
          playing: !!p.playing,
          attempt: p.attempt ?? st.music.attempt,
          seconds: p.seconds ?? st.music.seconds,
          // Starttidspunktet bevares, mens sangen spiller – en ny "spil" besked må ikke nulstille tiden
          startedAt: p.playing ? (st.music.playing ? st.music.startedAt : this.now()) : null,
          // Når sangen stopper (fx ved buzz), gemmes hvor langt den nåede, så den kan fortsætte
          resumeMs: p.playing ? st.music.resumeMs : (st.music.startedAt != null ? this.now() - st.music.startedAt + (st.music.resumeMs ?? 0) : st.music.resumeMs),
          countdownUntil: p.playing ? null : st.music.countdownUntil,
        };
        break;
      case 'music:countdown':
        // Nedtælling på TV'et, før sangen starter (kun Buzzer Ultimate Quiz)
        st.music.countdownUntil = this.now() + Math.max(1, Math.min(10, Number(p.seconds) || 3)) * 1000;
        break;

      case 'challenge:open': {
        const id = p.questionId ?? this.pickQuestions('udfordring', 1, 'mixed', new Set(st.usedQuestionIds))[0]
          ?? this.pickQuestions('udfordring', 1, 'mixed', new Set())[0];
        if (!id) return false;
        st.challenge = { questionId: id, shown: this.settings.autoShowQuestion, revealed: false };
        if (!st.usedQuestionIds.includes(id)) st.usedQuestionIds.push(id);
        st.buzzer.mode = 'individual';
        this.resetBuzzer();
        const cq = this.resolveQuestion(id);
        this.stopTimer(cq?.seconds ?? 10);
        this.fx('question');
        break;
      }
      case 'challenge:show':
        st.challenge.shown = p.shown ?? !st.challenge.shown;
        if (st.challenge.shown) this.fx('question');
        break;
      case 'challenge:reveal':
        st.challenge.revealed = !st.challenge.revealed;
        if (st.challenge.revealed) st.challenge.shown = true;
        break;
      case 'challenge:close':
        st.challenge = { questionId: null, shown: false, revealed: false };
        st.buzzer.mode = 'team';
        this.resetBuzzer();
        this.stopTimer(this.categorySeconds(q?.category));
        break;

      case 'fx':
        this.fx(p.type);
        break;
      default:
        return false;
    }
    this.commit();
    return true;
  }

  commit() {
    this.state.updatedAt = this.now();
    this.store.setKV('game', this.state);
    this.onChange();
  }

  // ---------- Visninger ----------

  publicQuestion(q: Question | null, role: 'qm' | 'tv', revealed: boolean, clueIndex: number, shown = true): PublicQuestion | null {
    if (!q) return null;
    const song = q.songId ? this.store.getSong(q.songId) : null;
    if (role === 'qm') return { ...q, song };
    // Quizmaster læser spørgsmålet op – TV'et får kun kategori og type, indtil det vises
    if (!shown && !revealed) {
      return { id: q.id, category: q.category, type: q.type, difficulty: q.difficulty, subtype: q.subtype, question: '', seconds: q.seconds, hidden: true, concealed: true };
    }
    const pub: PublicQuestion = {
      id: q.id, category: q.category, type: q.type, question: q.question, difficulty: q.difficulty,
      options: q.options, media: q.media, subtype: q.subtype, year: q.year, forbidden: q.forbidden,
      seconds: q.seconds, points: q.points,
    };
    if (q.clues) pub.clues = q.clues.slice(0, clueIndex + 1);
    if (revealed) {
      pub.answer = q.answer;
      pub.explanation = q.explanation;
      pub.song = song;
      pub.clues = q.clues;
    } else pub.hidden = true;
    return pub;
  }

  view(role: 'qm' | 'tv'): ClientView {
    const st = this.state;
    const round = this.currentRound;
    const nextId = st.phase === 'roundIntro' ? round?.questionIds[0] : round?.questionIds[st.questionIndex + 1];
    const settings = this.settings;
    // TV må ikke kende sangene bag jeopardy-felterne
    const state = role === 'tv' && st.jeopardy
      ? { ...st, jeopardy: { ...st.jeopardy, columns: st.jeopardy.columns.map((c) => ({ ...c, cells: c.cells.map((x) => ({ ...x, songId: x.songId ? 'skjult' : null, questionId: x.questionId ? 'skjult' : null })) })) } }
      : st;
    return {
      role,
      state,
      question: this.publicQuestion(this.currentQuestion, role, st.current.revealed, st.current.clueIndex, st.current.shown),
      nextQuestion: role === 'qm' ? this.publicQuestion(this.resolveQuestion(nextId), 'qm', true, 0) : null,
      challenge: this.publicQuestion(this.resolveQuestion(st.challenge.questionId), role, st.challenge.revealed, 0, st.challenge.shown),
      settings: role === 'qm' ? settings : { ...settings, playedHistory: [], spotifyClientId: '', wifiPassword: '' },
      categories: CATEGORIES,
      serverTime: this.now(),
    };
  }
}
