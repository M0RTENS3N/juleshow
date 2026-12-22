/** Op til 6 hold. De to første (rød/blå) er standard. */
export type TeamId = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange';
export const ALL_TEAM_IDS: TeamId[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];
/** Bruges som standard og i tests – i spillet bruges state.teamIds */
export const TEAM_IDS: TeamId[] = ['red', 'blue'];
export const TEAM_COLOR_NAME: Record<TeamId, string> = {
  red: 'Rød', blue: 'Blå', green: 'Grøn', yellow: 'Gul', purple: 'Lilla', orange: 'Orange',
};
export const TEAM_KEYS: Record<TeamId, string> = { red: 'R', blue: 'B', green: 'G', yellow: 'Y', purple: 'P', orange: 'O' };

export type CategoryId =
  | 'musik'
  | 'foerefter'
  | 'jul'
  | 'film'
  | 'hvemerjeg'
  | 'sandtfalsk'
  | 'reaktion'
  | 'nostalgi'
  | 'umulige'
  | 'julekalender'
  | 'jeopardy'
  // Spørgsmålspuljer til jeopardy-tavlen (vises ikke i menuen)
  | 'gak'
  | 'filmjeopardy'
  | 'udfordring';

export type QType = 'open' | 'mc' | 'truefalse' | 'music' | 'beforeafter' | 'clues' | 'buzzer' | 'challenge';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ScoringMode = 'standard' | 'music' | 'clues' | 'buzzer' | 'jeopardy';
/** Hvordan spørgsmålene i en kategori stilles */
export type AnswerMode = 'buzz' | 'write' | 'alternate';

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
  /** Underkategori, fx "Maps" eller "Tabu" (udfordringer) */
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
  /** Manuelt valgte sangkategorier (ud over dem der følger af tags og år) */
  categories?: string[];
  spotifyUri?: string;
  /** Filnavn i ./music til lokal afspilning */
  localFile?: string;
  /** Hvor i nummeret klippet starter (ms) – bruges til at springe stille intro over */
  startMs?: number;
  inMusicQuiz: boolean;
  /** Fx "jul" eller "dansk" – bruges til kategorier i musik-jeopardy */
  tags?: string[];
  /** Hvor omkvædet starter (ms). Afsløring af svaret spiller herfra. */
  chorusMs?: number;
}

export interface CategoryDef {
  id: CategoryId;
  name: string;
  short: string;
  icon: string;
  description: string;
  scoring: ScoringMode;
  mode: AnswerMode;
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
  /** Musikquiz / musik-jeopardy: valgte sangkategorier (tom = alle) */
  songCats?: string[];
  /** Jeopardy: de valgte kolonner (nøgler fra shared/jeopardy.ts) */
  jeoColumns?: string[];
  /** Buzzer Ultimate Quiz: holdet med tur vælger værdien af hvert spørgsmål */
  pointPick?: boolean;
  /** Buzzer Ultimate Quiz: Final Countdown – 8 sekunder pr. spørgsmål og dobbelt point */
  countdown?: boolean;
  /** Buzzer Ultimate Quiz: sangvalg – fire svar på telefonen, point efter hvor hurtigt man svarer */
  songChoice?: boolean;
  /** Visningsnavn for runden, fx "Buzz-rigtigt" (standard er kategoriens navn) */
  label?: string;
  /** Sangvalg: de fire svar (rigtigt + tre forkerte) for hvert spørgsmål */
  choices?: Record<string, string[]>;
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
  /** true når et forkert svar har givet et andet hold chancen */
  steal: boolean;
  /** Hvor mange ms inde i sangen der blev buzzet (til point efter hastighed) */
  speedMs: number | null;
  /** Alle mod alle: den deltager, der buzzer */
  playerId: string | null;
  /** Alle mod alle: deltagere, der har svaret forkert på dette spørgsmål */
  lockedPlayers: string[];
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
  /** Hvor længe sangen har spillet i alt før pause (ms) – så den kan fortsætte, hvor den stoppede */
  resumeMs: number | null;
  /** Buzzer Ultimate Quiz: nedtællingen før sangen starter (server-tid i ms) */
  countdownUntil: number | null;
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
  /** Reaktionskamp: SOLO-skilt et tilfældigt sted på TV (procent af skærmen) */
  solo?: { x: number; y: number } | null;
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

export interface JeopardyCell {
  seconds: number;
  points: number;
  songId: string | null;
  /** Spørgsmålsfelter (2026-jeopardy) */
  questionId?: string | null;
  /** Teksten på feltet, fx "?" */
  label?: string;
  used: boolean;
}

/** En gemt jeopardy-quiz: hvilke kolonner, og hvilket spørgsmål/sang der står på hvert felt */
export interface SavedQuiz {
  id: string;
  name: string;
  savedAt: number;
  keys: string[];
  cells: { songId: string | null; questionId: string | null }[][];
  /** Holdene i quizzen (2 til 6). Mangler i ældre quizzer: så bruges de aktuelle hold */
  teams?: { name: string; players: string[] }[];
}

export interface JeopardyState {
  columns: { key?: string; name: string; cells: JeopardyCell[] }[];
  active: { col: number; row: number } | null;
  /** Hvilken tur det er at vælge felt (holdene skiftes) */
  turn?: number;
}

export type CardKind = 'gave' | 'snestorm';
export interface CardDef {
  title: string;
  text: string;
  effectType: 'move' | 'points' | 'reset';
  amount: number;
}
/** Brætspil: holdenes felter og det sidst trukne kort */
export interface BoardState {
  enabled: boolean;
  size: number;
  pos: Partial<Record<TeamId, number>>;
  card: (CardDef & { kind: CardKind; seq: number; team: TeamId }) | null;
  finished: TeamId | null;
  /** Sidste terningeslag – bruges til animationen */
  roll: { seq: number; team: TeamId; steps: number } | null;
}

/** Deltager med telefon. team er null, indtil de er placeret på et hold. */
export interface PhonePlayer {
  id: string;
  name: string;
  team: TeamId | null;
  /** Karakteren deltageren har tegnet på telefonen (PNG som data-URL) */
  avatar: string | null;
  /** Deltageren har trykket Klar */
  ready: boolean;
  /** Alle mod alle: deltagerens egne point */
  score: number;
}

/** Afstemning på det aktuelle multiple choice-spørgsmål. Stemmer gælder kun for qid. */
export interface PollState {
  qid: string | null;
  open: boolean;
  answers: Record<string, number>;
  /** Hvornår hver deltager svarede første gang (ms) */
  times: Record<string, number>;
  /** Hvornår afstemningen blev åbnet (ms) */
  openedAt: number | null;
  /** Point er allerede uddelt for denne afstemning */
  scored: boolean;
  /** Buzz-rigtigt: hvor mange ms inde i sangen hver deltager svarede første gang (point efter hastighed) */
  songMs?: Record<string, number>;
}

export interface GameState {
  gameId: string | null;
  phase: Phase;
  mode: 'full' | 'free' | null;
  paused: boolean;
  /** Holdenes rækkefølge (2–6 hold) */
  teamIds: TeamId[];
  teams: Record<TeamId, Team>;
  rounds: RoundPlan[];
  roundIndex: number;
  questionIndex: number;
  current: CurrentQuestionState;
  buzzer: BuzzerState;
  players: PhonePlayer[];
  poll: PollState;
  /** Vinderen bliver: spillet har denne regel slået til */
  winnerStays: boolean;
  /** Holdet der svarede rigtigt sidst – alene om næste spørgsmål når winnerStays er slået til */
  stayTeam: TeamId | null;
  /** Buzzer Ultimate Quiz: reglerne og karakter-skærmen gælder kun for denne quiz */
  buzzQuiz: boolean;
  /** Alle mod alle: hver deltager har sin egen score i stedet for holdets */
  freeForAll: boolean;
  /** Alle mod alle: top 5 vises på TV'et til dette tidspunkt (server-tid i ms) */
  top5Until: number | null;
  /** Buzzer Ultimate Quiz: nedtælling før spillet starter af sig selv, når alle deltagere er klar (server-tid i ms) */
  startCountdownUntil: number | null;
  /** Pointvælger: de værdier, der endnu ikke er valgt i runden, og værdien for det aktuelle spørgsmål */
  pointPick: { round: number; available: number[]; picked: number | null } | null;
  timer: TimerState;
  music: MusicState;
  clip: ClipState;
  challenge: ChallengeState;
  jeopardy: JeopardyState | null;
  board: BoardState;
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
  mode: AnswerMode;
}

export interface Settings {
  showTitle: string;
  theme: 'jul' | 'neutral' | 'buzz';
  sfxEnabled: boolean;
  sfxVolume: number;
  /** Musikkens lydstyrke (0–1). Kan ændres live fra Quizmaster-menuen. */
  musicVolume: number;
  sfxOutput: 'tv' | 'qm' | 'both';
  difficulty: 'mixed' | Difficulty;
  defaultTeamNames: Record<TeamId, string>;
  categoryOrder: CategoryId[];
  categories: Record<string, CategorySettings>;
  musicPoints: number[];
  musicSnippets: number[];
  cluePoints: number[];
  bonusPoints: number;
  /** Reaktionskamp: sandsynlighed for et SOLO-spørgsmål (0–1) */
  soloChance: number;
  /** Reaktionskamp: SOLO-spørgsmål slået til */
  soloEnabled: boolean;
  /** Vis spørgsmål på TV med det samme i stedet for at quizmaster læser op først */
  autoShowQuestion: boolean;
  /** Afspil sangen/klippet, når svaret afsløres */
  playOnReveal: boolean;
  /** Brætspil: antal felter og skridt pr. point */
  boardSize: number;
  boardStepsPerPoint: number;
  musicSource: 'spotify' | 'local' | 'manual';
  spotifyClientId: string;
  /** Wi-Fi-QR-kode til telefonerne (tomt = ingen Wi-Fi-kode) */
  wifiSsid: string;
  wifiPassword: string;
  /** Valgfri adresse telefonerne skal bruge, fx 192.168.1.20 (tomt = find automatisk) */
  joinHost: string;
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

/** Hvilket hold har turen, når holdene skiftes til at svare */
export function turnTeam(state: Pick<GameState, 'teamIds' | 'questionIndex' | 'roundIndex'>): TeamId {
  const ids = state.teamIds?.length ? state.teamIds : TEAM_IDS;
  return ids[(state.questionIndex + state.roundIndex) % ids.length];
}

/** Antal spørgsmål skaleret efter antal hold (basis er 2 hold) */
export const scaledCount = (base: number, teams: number) => Math.max(1, Math.round((base * Math.max(2, teams)) / 2));

/** Det hold, der har turen til at vælge felt på jeopardy-tavlen */
export const jeoTurnTeam = (st: { teamIds: TeamId[]; jeopardy: JeopardyState | null }): TeamId =>
  st.teamIds[(st.jeopardy?.turn ?? 0) % st.teamIds.length];

/** Først til buzz: det vindue, point regnes ud fra (ms) */
export const BUZZ_SONG_MS = 60_000;

/**
 * Først til buzz: 100 point ved sangens start. De første 40 point forsvinder hurtigt
 * (de første 25 % af vinduet, 15 sekunder), og de resterende 60 point falder langsomt ud til 0.
 */
export function buzzSpeedPoints(elapsedMs: number, lengthMs = BUZZ_SONG_MS): number {
  const f = Math.min(1, Math.max(0, elapsedMs / lengthMs));
  const Q = 0.25;
  const pts = f <= Q ? 100 - 40 * (f / Q) : 60 * (1 - (f - Q) / (1 - Q));
  return Math.max(0, Math.round(pts));
}
