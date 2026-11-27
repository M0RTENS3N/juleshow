import type {
  CategoryId, ClientView, Difficulty, FxType, GameState, PublicQuestion, Question, RoundPlan, Settings, TeamId,
} from '../shared/types';
import { otherTeam, TEAM_IDS } from '../shared/types';
import { CATEGORIES, categoryById, FULL_GAME_ORDER } from '../shared/categories';
import type { Store } from './db';
import { loadSettings, saveSettings } from './settings';

const DIFF_ORDER: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

export function initialState(settings?: Settings): GameState {
  const names = settings?.defaultTeamNames ?? { red: 'Hold Rød', blue: 'Hold Blå' };
  return {
    gameId: null,
    phase: 'menu',
    mode: null,
    paused: false,
    teams: {
      red: { id: 'red', name: names.red, score: 0, players: [] },
      blue: { id: 'blue', name: names.blue, score: 0, players: [] },
    },
    rounds: [],
    roundIndex: 0,
    questionIndex: 0,
    current: { questionId: null, shown: false, revealed: false, clueIndex: 0, attempt: 1, awarded: {}, wrong: [] },
    buzzer: { mode: 'team', winner: null, player: null, lockedOut: [], at: null, steal: false },
    timer: { duration: 30, endsAt: null, remaining: 30, running: false },
    music: { playing: false, attempt: 1, seconds: 0, startedAt: null },
    clip: { playing: false, seq: 0 },
    challenge: { questionId: null, shown: false, revealed: false },
    usedQuestionIds: [],
    log: [],
    winner: null,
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

export interface NewGameOptions {
  mode: 'full' | 'free';
  teams?: Partial<Record<TeamId, { name?: string; players?: string[] }>>;
  plan?: { categoryId: CategoryId; count?: number }[];
  difficulty?: Settings['difficulty'];
}

type Payload = Record<string, any>;

export class GameEngine {
  state: GameState;
  private timerHandle: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private store: Store,
    private onChange: () => void = () => {},
    private now: () => number = Date.now,
  ) {
    const saved = store.getKV<GameState>('game');
    this.state = saved ? { ...initialState(this.settings), ...saved } : initialState(this.settings);
    if (this.state.timer.running) this.scheduleTimer();
  }

  get settings(): Settings {
    return loadSettings(this.store);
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

  pool(cat: CategoryId): Question[] {
    const list = this.store.listQuestions(cat);
    if (cat === 'musik') {
      for (const s of this.store.listSongs()) if (s.inMusicQuiz) list.push(this.resolveQuestion('song:' + s.id)!);
    }
    return list;
  }

  pickQuestions(cat: CategoryId, count: number, difficulty: Settings['difficulty'], exclude: Set<string>): string[] {
    const history = new Set(this.settings.playedHistory);
    let pool = this.pool(cat).filter((q) => !exclude.has(q.id));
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

  private buildRound(categoryId: CategoryId, count?: number, difficulty?: Settings['difficulty']): RoundPlan {
    const s = this.settings;
    const n = count ?? s.categories[categoryId]?.count ?? categoryById(categoryId)?.count ?? 8;
    return { categoryId, questionIds: this.pickQuestions(categoryId, n, difficulty ?? s.difficulty, this.allPlannedIds()) };
  }

  get currentRound(): RoundPlan | null {
    return this.state.rounds[this.state.roundIndex] ?? null;
  }

  get currentQuestion(): Question | null {
    return this.resolveQuestion(this.state.current.questionId);
  }

  categorySeconds(cat?: CategoryId): number {
    if (!cat) return 30;
    return this.settings.categories[cat]?.seconds ?? categoryById(cat)?.seconds ?? 30;
  }

  pointsFor(q: Question | null): number {
    const s = this.settings;
    if (!q) return 1;
    const cat = categoryById(q.category);
    if (q.type === 'music' && q.category === 'musik') return s.musicPoints[this.state.current.attempt - 1] ?? 1;
    if (q.type === 'clues') return s.cluePoints[this.state.current.clueIndex] ?? 1;
    return q.points ?? s.categories[q.category]?.points ?? cat?.points ?? 1;
  }

  private loadQuestion(id: string | null) {
    const st = this.state;
    st.current = { questionId: id, shown: this.settings.autoShowQuestion, revealed: false, clueIndex: 0, attempt: 1, awarded: {}, wrong: [] };
    st.music = { playing: false, attempt: 1, seconds: 0, startedAt: null };
    st.clip = { playing: false, seq: st.clip?.seq ?? 0 };
    this.resetBuzzer();
    const q = this.resolveQuestion(id);
    const secs = q?.seconds ?? this.categorySeconds(q?.category);
    this.stopTimer(secs);
    if (id) {
      if (!st.usedQuestionIds.includes(id)) st.usedQuestionIds.push(id);
      const s = this.settings;
      if (!s.playedHistory.includes(id)) saveSettings(this.store, { playedHistory: [...s.playedHistory, id].slice(-3000) });
      this.fx('question');
    }
  }

  // ---------- Hjælpere ----------

  private fx(type: FxType, team: TeamId | null = null) {
    this.state.fx = { seq: this.state.fx.seq + 1, type, team };
  }

  private addScore(team: TeamId, delta: number, reason: string) {
    if (!delta) return;
    this.state.teams[team].score += delta;
    const id = (this.state.log.at(-1)?.id ?? 0) + 1;
    this.state.log.push({ id, team, delta, reason, round: this.state.roundIndex, at: this.now() });
  }

  private resetBuzzer() {
    const b = this.state.buzzer;
    this.state.buzzer = { mode: b.mode, winner: null, player: null, lockedOut: [], at: null, steal: false };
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

  private startTimer(seconds?: number) {
    const t = this.state.timer;
    const secs = seconds ?? (t.remaining > 0 ? t.remaining : t.duration);
    this.state.timer = { duration: seconds ?? t.duration, remaining: secs, running: true, endsAt: this.now() + secs * 1000 };
    this.scheduleTimer();
  }

  scoreTotals() {
    return { red: this.state.teams.red.score, blue: this.state.teams.blue.score };
  }

  roundScores(round: number): Record<TeamId, number> {
    const res = { red: 0, blue: 0 };
    for (const e of this.state.log) if (e.round === round) res[e.team] += e.delta;
    return res;
  }

  private gotoRound(index: number) {
    const st = this.state;
    st.roundIndex = index;
    st.questionIndex = 0;
    st.phase = 'roundIntro';
    st.current = { questionId: null, shown: false, revealed: false, clueIndex: 0, attempt: 1, awarded: {}, wrong: [] };
    this.resetBuzzer();
    this.stopTimer(this.categorySeconds(this.currentRound?.categoryId));
    this.fx('start');
  }

  private gotoQuestion(index: number) {
    const round = this.currentRound;
    if (!round) return;
    const i = Math.max(0, Math.min(index, round.questionIds.length - 1));
    this.state.phase = 'question';
    this.state.questionIndex = i;
    this.loadQuestion(round.questionIds[i] ?? null);
  }

  private endRound() {
    this.state.phase = 'roundSummary';
    this.resetBuzzer();
    this.stopTimer();
    this.fx('roundend');
  }

  private finish() {
    const { red, blue } = this.scoreTotals();
    this.state.winner = red === blue ? 'tie' : red > blue ? 'red' : 'blue';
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
    for (const t of TEAM_IDS) {
      const o = opts.teams?.[t];
      if (o?.name?.trim()) st.teams[t].name = o.name.trim();
      if (o?.players) st.teams[t].players = o.players.map((p) => p.trim()).filter(Boolean);
    }
    st.fx = { seq: this.state.fx.seq + 1, type: 'start', team: null };
    this.state = st;
    const plan: { categoryId: CategoryId; count?: number }[] = opts.plan?.length
      ? opts.plan
      : opts.mode === 'full'
        ? (s.categoryOrder.length ? s.categoryOrder : FULL_GAME_ORDER).map((categoryId) => ({ categoryId }))
        : [];
    for (const p of plan) this.state.rounds.push(this.buildRound(p.categoryId, p.count, opts.difficulty));
    this.state.phase = opts.mode === 'full' ? 'intro' : this.state.rounds.length ? 'roundIntro' : 'lobby';
    if (this.state.phase === 'roundIntro') this.stopTimer(this.categorySeconds(this.currentRound?.categoryId));
  }

  // ---------- Handlinger ----------

  dispatch(type: string, p: Payload = {}): boolean {
    const st = this.state;
    const q = this.currentQuestion;
    switch (type) {
      case 'game:new':
        this.newGame(p as NewGameOptions);
        break;
      case 'game:reset':
        this.clearTimerHandle();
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
          if (round && st.questionIndex < round.questionIds.length - 1) this.gotoQuestion(st.questionIndex + 1);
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
        st.rounds.push(this.buildRound(p.categoryId, p.count, p.difficulty));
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

      case 'q:goto':
        this.gotoQuestion(p.index);
        break;
      case 'q:prev':
        if (st.questionIndex > 0) this.gotoQuestion(st.questionIndex - 1);
        break;
      case 'q:repeat':
        this.loadQuestion(st.current.questionId);
        break;
      case 'q:skip': {
        // Erstat spørgsmålet med et nyt, ubrugt fra samme kategori
        const cat = q?.category ?? this.currentRound?.categoryId;
        if (!cat) break;
        const [next] = this.pickQuestions(cat, 1, 'mixed', this.allPlannedIds());
        if (!next) return false;
        if (st.phase === 'question' && this.currentRound) this.currentRound.questionIds[st.questionIndex] = next;
        this.loadQuestion(next);
        break;
      }
      case 'q:show':
        st.current.shown = p.shown ?? !st.current.shown;
        if (st.current.shown) this.fx('question');
        break;
      case 'q:reveal':
        st.current.revealed = p.revealed ?? !st.current.revealed;
        if (st.current.revealed) {
          st.current.shown = true;
          this.fx('reveal');
        }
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
        const pts = p.points ?? this.pointsFor(q);
        this.addScore(team, pts, `${q?.question?.slice(0, 50) ?? 'Korrekt svar'}`);
        st.current.awarded[team] = (st.current.awarded[team] ?? 0) + pts;
        st.current.revealed = true;
        st.current.shown = true;
        this.pauseTimer();
        this.fx('correct', team);
        if (st.phase === 'suddenDeath') this.declareWinner(team);
        break;
      }
      case 'q:wrong': {
        const team = (p.team ?? st.buzzer.winner) as TeamId | null;
        if (team && !st.current.wrong.includes(team)) st.current.wrong.push(team);
        if (team && p.penalty) this.addScore(team, -Math.abs(p.penalty), 'Forkert svar (minuspoint)');
        if (team && st.buzzer.winner === team) {
          // Forkert svar giver det andet hold chancen
          st.buzzer.lockedOut = [...new Set([...st.buzzer.lockedOut, team])];
          const other = otherTeam(team);
          if (!st.buzzer.lockedOut.includes(other)) {
            st.buzzer.winner = other;
            st.buzzer.player = null;
            st.buzzer.steal = true;
            st.buzzer.at = this.now();
          } else {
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
        const delta = Number(p.score) - st.teams[p.team as TeamId].score;
        this.addScore(p.team, delta, 'Manuel justering');
        break;
      }
      case 'score:undo': {
        const ev = st.log.pop();
        if (!ev) return false;
        st.teams[ev.team].score -= ev.delta;
        break;
      }

      case 'teams:update':
        for (const t of TEAM_IDS) {
          if (p[t]?.name !== undefined) st.teams[t].name = String(p[t].name);
          if (p[t]?.players !== undefined) st.teams[t].players = p[t].players;
        }
        break;

      case 'buzz': {
        const team = p.team as TeamId;
        if (!TEAM_IDS.includes(team)) return false;
        const active = st.phase === 'question' || st.phase === 'suddenDeath' || !!st.challenge.questionId;
        if (!active || st.paused) return false;
        if (st.buzzer.winner) return false; // Første tryk vinder – låst indtil nulstilling
        if (st.buzzer.lockedOut.includes(team)) return false;
        st.buzzer.winner = team;
        st.buzzer.player = p.player ?? null;
        st.buzzer.at = this.now();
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
      case 'buzzer:player':
        st.buzzer.player = p.player || null;
        break;
      case 'buzzer:give': {
        // Quizmaster giver manuelt buzzeren til et hold
        st.buzzer.winner = p.team;
        st.buzzer.at = this.now();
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
          startedAt: p.playing ? this.now() : null,
        };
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
    return {
      role,
      state: st,
      question: this.publicQuestion(this.currentQuestion, role, st.current.revealed, st.current.clueIndex, st.current.shown),
      nextQuestion: role === 'qm' ? this.publicQuestion(this.resolveQuestion(nextId), 'qm', true, 0) : null,
      challenge: this.publicQuestion(this.resolveQuestion(st.challenge.questionId), role, st.challenge.revealed, 0, st.challenge.shown),
      settings: role === 'qm' ? settings : { ...settings, playedHistory: [], spotifyClientId: '' },
      categories: CATEGORIES,
      serverTime: this.now(),
    };
  }
}
