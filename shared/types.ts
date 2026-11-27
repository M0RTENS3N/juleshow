export type TeamId = 'red' | 'blue';
export const TEAM_IDS: TeamId[] = ['red', 'blue'];
export const otherTeam = (t: TeamId): TeamId => (t === 'red' ? 'blue' : 'red');

export type CategoryId =
  | 'musik'
  | 'csgo'
  | 'foerefter'
  | 'jul'
  | 'film'
  | 'hvemerjeg'
  | 'sandtfalsk'
  | 'reaktion'
  | 'nostalgi'
  | 'umulige'
  | 'udfordring';

export type QType = 'open' | 'mc' | 'truefalse' | 'music' | 'beforeafter' | 'clues' | 'buzzer' | 'challenge';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ScoringMode = 'standard' | 'music' | 'clues' | 'buzzer';

export interface Media {
  kind: 'image' | 'emoji' | 'audio' | 'video' | 'youtube';
  src: string;
  /** Klip: start og slut i sekunder */
  start?: number;
  end?: number;
}

export interface Question {
  id: string;
  category: CategoryId;
  type: QType;
  question: string;
  answer: string;
  options?: string[];
  difficulty: Difficulty;
  points?: number;
  media?: Media;
  explanation?: string;
  /** Underkategori, fx "Maps" (CS:GO) eller "Tabu" (udfordringer) */
  subtype?: string;
  /** Hvem er jeg? */
  clues?: string[];
  /** Musik / Før eller efter */
  songId?: string;
  /** Før eller efter: det viste årstal */
  year?: number;
  /** Tabu: forbudte ord */
  forbidden?: string[];
  /** Udfordring: sekunder på uret */
  seconds?: number;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  year: number;
  spotifyUri?: string;
  /** Filnavn i ./music til lokal afspilning */
  localFile?: string;
  /** Hvor i nummeret klippet starter (ms) */
  startMs?: number;
  inMusicQuiz: boolean;
}

export interface CategoryDef {
  id: CategoryId;
  name: string;
  short: string;
  icon: string;
  description: string;
  scoring: ScoringMode;
  points: number;
  count: number;
  seconds: number;
  color: string;
}

export interface Team {
  id: TeamId;
  name: string;
  score: number;
  players: string[];
}

export interface RoundPlan {
  categoryId: CategoryId;
  questionIds: string[];
}

export interface ScoreEvent {
  id: number;
  team: TeamId;
  delta: number;
  reason: string;
  round: number;
  at: number;
}

export type Phase =
  | 'menu'
  | 'intro'
  | 'roundIntro'
  | 'question'
  | 'roundSummary'
  | 'lobby'
  | 'final'
  | 'suddenDeath'
  | 'winner';

export type FxType =
  | 'start'
  | 'question'
  | 'correct'
  | 'wrong'
  | 'buzzer'
  | 'points'
  | 'roundend'
  | 'winner'
  | 'timeup'
  | 'reveal';

export interface BuzzerState {
  mode: 'team' | 'individual';
  winner: TeamId | null;
  player: string | null;
  lockedOut: TeamId[];
  at: number | null;
  /** true når et forkert svar har givet modstanderen chancen */
  steal: boolean;
}

export interface TimerState {
  duration: number;
  endsAt: number | null;
  remaining: number;
  running: boolean;
}

export interface MusicState {
  playing: boolean;
  attempt: number;
  seconds: number;
  startedAt: number | null;
}

export interface CurrentQuestionState {
  questionId: string | null;
  /** Er spørgsmålet vist på TV? (quizmaster læser det op først) */
  shown: boolean;
  revealed: boolean;
  clueIndex: number;
  attempt: number;
  awarded: Partial<Record<TeamId, number>>;
  wrong: TeamId[];
}

export interface ClipState {
  playing: boolean;
  seq: number;
}

export interface ChallengeState {
  questionId: string | null;
  shown: boolean;
  revealed: boolean;
}

export interface GameState {
  gameId: string | null;
  phase: Phase;
  mode: 'full' | 'free' | null;
  paused: boolean;
  teams: Record<TeamId, Team>;
  rounds: RoundPlan[];
  roundIndex: number;
  questionIndex: number;
  current: CurrentQuestionState;
  buzzer: BuzzerState;
  timer: TimerState;
  music: MusicState;
  clip: ClipState;
  challenge: ChallengeState;
  usedQuestionIds: string[];
  log: ScoreEvent[];
  winner: TeamId | 'tie' | null;
  fx: { seq: number; type: FxType | null; team?: TeamId | null };
  updatedAt: number;
}

export interface CategorySettings {
  points: number;
  count: number;
  seconds: number;
}

export interface Settings {
  showTitle: string;
  theme: 'jul' | 'neutral';
  sfxEnabled: boolean;
  sfxVolume: number;
  sfxOutput: 'tv' | 'qm' | 'both';
  difficulty: 'mixed' | Difficulty;
  defaultTeamNames: Record<TeamId, string>;
  categoryOrder: CategoryId[];
  categories: Record<string, CategorySettings>;
  musicPoints: number[];
  musicSnippets: number[];
  cluePoints: number[];
  bonusPoints: number;
  /** Vis spørgsmål på TV med det samme i stedet for at quizmaster læser op først */
  autoShowQuestion: boolean;
  musicSource: 'spotify' | 'local' | 'manual';
  spotifyClientId: string;
  playedHistory: string[];
}

/** Det klienterne modtager. TV får en filtreret version uden facit. */
export interface ClientView {
  role: 'qm' | 'tv';
  state: GameState;
  question: PublicQuestion | null;
  nextQuestion: PublicQuestion | null;
  challenge: PublicQuestion | null;
  settings: Settings;
  categories: CategoryDef[];
  serverTime: number;
}

export interface PublicQuestion extends Partial<Question> {
  id: string;
  category: CategoryId;
  type: QType;
  question: string;
  song?: Song | null;
  hidden?: boolean;
  /** TV: spørgsmålet er endnu ikke vist – quizmaster læser det op */
  concealed?: boolean;
}
