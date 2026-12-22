import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import type { Question, SavedQuiz, Song } from '../shared/types';
import { REMOVED_SEED_IDS, SEED_QUESTIONS, SEED_SONGS, SEED_VERSION, ULTIMATE_QUIZ } from './seed/index.ts';

export class Store {
  private db: DatabaseSync;

  constructor(file: string) {
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS questions (id TEXT PRIMARY KEY, category TEXT NOT NULL, data TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS idx_q_cat ON questions(category);
      CREATE TABLE IF NOT EXISTS songs (id TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
    const count = (this.db.prepare('SELECT COUNT(*) AS n FROM questions').get() as { n: number }).n;
    if (count === 0) this.restoreDefaults();
    this.migrateSeed();
  }

  /**
   * Opdaterer en eksisterende database til nyeste standardspørgsmål:
   * nye spørgsmål/sange tilføjes, udgåede slettes, og sange får nye tags.
   * Spørgsmål, som brugeren selv har ændret eller oprettet, røres ikke.
   */
  migrateSeed() {
    const current = this.getKV<number>('seedVersion') ?? 1;
    if (current >= SEED_VERSION) return;
    // Filmklip: nye point (klip og andre valg bevares)
    if (current < 21) {
      this.db.prepare("UPDATE questions SET data = json_set(data, '$.points', 100) WHERE id = 'fjp-030'").run();
      this.db.prepare("UPDATE questions SET data = json_set(data, '$.points', 200) WHERE id = 'fjp-028'").run();
      this.db.prepare("UPDATE questions SET data = json_set(data, '$.points', 300) WHERE id = 'fjp-029'").run();
      this.db.prepare("UPDATE questions SET data = json_set(data, '$.points', 400) WHERE id = 'fjp-026'").run();
      this.db.prepare("UPDATE questions SET data = json_set(data, '$.points', 500) WHERE id = 'fjp-027'").run();
    }
    // Film-quizzen: rettet sværhedsgrad, og filmklip i Film-jeopardy er kortet til 5 sekunder
    if (current < 18) {
      this.db.prepare("DELETE FROM questions WHERE id IN ('film-008', 'film-022', 'film-023')").run();
      this.db.prepare("DELETE FROM questions WHERE category = 'filmjeopardy' AND json_extract(data, '$.subtype') = 'Filmklip'").run();
    }
    // CS:GO-kategorien er fjernet fra den offentlige version
    if (current < 15) this.db.prepare("DELETE FROM questions WHERE category = 'csgo'").run();
    // Rettede spørgsmål: gamle rækker slettes, så de indsættes igen med ny tekst
    if (current < 14) this.db.prepare("DELETE FROM questions WHERE id IN ('gak-034', 'filmjeopardy-019')").run();
    // Filmklip-felterne har fået rigtige klip – de gamle rækker slettes, så de indsættes igen med klip
    if (current < 11) this.db.prepare("DELETE FROM questions WHERE category = 'filmjeopardy' AND json_extract(data, '$.subtype') = 'Filmklip'").run();
    // Despacito: den rigtige Daddy Yankee-version. Burhan G's julesange er fjernet.
    if (current < 22) {
      this.db.prepare("UPDATE songs SET data = json_set(data, '$.spotifyUri', 'spotify:track:6habFhsOp2NvshLv26DqMb') WHERE id = 'despacito'").run();
      this.db.prepare("DELETE FROM songs WHERE id IN ('jegsaajulemandenkyssemor', 'nuerdetjulnissebanden', 'saablevdetjul')").run();
    }
    // Ultimate Jeopardy: den færdige quiz lægges ind hos alle én gang (sletter man den, kommer den ikke igen)
    if (current < 24) {
      const saved = this.getKV<SavedQuiz[]>('savedQuizzes') ?? [];
      if (!saved.some((x) => x.id === ULTIMATE_QUIZ.id)) this.setKV('savedQuizzes', [...saved, ULTIMATE_QUIZ]);
    }
    this.restoreDefaults();
    const del = this.db.prepare('DELETE FROM questions WHERE id = ?');
    this.tx(() => {
      for (const id of REMOVED_SEED_IDS) del.run(id);
      for (const seed of SEED_SONGS) {
        const s = this.getSong(seed.id);
        if (!s) continue;
        const missing = (seed.tags ?? []).filter((t) => !s.tags?.includes(t));
        // 'mgp' styres af standarddata (kun børne-MGP)
        const stale = (s.tags ?? []).filter((t) => t === 'mgp' && !seed.tags?.includes(t));
        if (missing.length || stale.length) this.upsertSong({ ...s, tags: [...(s.tags ?? []).filter((t) => !stale.includes(t)), ...missing] });
      }
    });
    this.setKV('seedVersion', SEED_VERSION);
  }

  /** Indsætter standardspørgsmål og -sange, der mangler. Eksisterende ændringer bevares. */
  restoreDefaults() {
    const qs = this.db.prepare('INSERT OR IGNORE INTO questions (id, category, data) VALUES (?, ?, ?)');
    const ss = this.db.prepare('INSERT OR IGNORE INTO songs (id, data) VALUES (?, ?)');
    let added = 0;
    this.tx(() => {
      for (const q of SEED_QUESTIONS) added += Number(qs.run(q.id, q.category, JSON.stringify(q)).changes);
      for (const s of SEED_SONGS) added += Number(ss.run(s.id, JSON.stringify(s)).changes);
    });
    return added;
  }

  private tx(fn: () => void) {
    this.db.exec('BEGIN');
    try {
      fn();
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  listQuestions(category?: string): Question[] {
    const rows = (category
      ? this.db.prepare('SELECT data FROM questions WHERE category = ? ORDER BY id').all(category)
      : this.db.prepare('SELECT data FROM questions ORDER BY category, id').all()) as { data: string }[];
    return rows.map((r) => JSON.parse(r.data));
  }

  getQuestion(id: string): Question | null {
    const row = this.db.prepare('SELECT data FROM questions WHERE id = ?').get(id) as { data: string } | undefined;
    return row ? JSON.parse(row.data) : null;
  }

  upsertQuestion(q: Question) {
    this.db.prepare('INSERT OR REPLACE INTO questions (id, category, data) VALUES (?, ?, ?)').run(q.id, q.category, JSON.stringify(q));
    return q;
  }

  importQuestions(list: Question[]) {
    this.tx(() => list.forEach((q) => this.upsertQuestion(q)));
    return list.length;
  }

  deleteQuestion(id: string) {
    this.db.prepare('DELETE FROM questions WHERE id = ?').run(id);
  }

  listSongs(): Song[] {
    return (this.db.prepare('SELECT data FROM songs').all() as { data: string }[])
      .map((r) => JSON.parse(r.data) as Song)
      .sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
  }

  getSong(id: string): Song | null {
    const row = this.db.prepare('SELECT data FROM songs WHERE id = ?').get(id) as { data: string } | undefined;
    return row ? JSON.parse(row.data) : null;
  }

  upsertSong(s: Song) {
    this.db.prepare('INSERT OR REPLACE INTO songs (id, data) VALUES (?, ?)').run(s.id, JSON.stringify(s));
    return s;
  }

  deleteSong(id: string) {
    this.db.prepare('DELETE FROM songs WHERE id = ?').run(id);
  }

  getKV<T>(key: string): T | null {
    const row = this.db.prepare('SELECT value FROM kv WHERE key = ?').get(key) as { value: string } | undefined;
    return row ? (JSON.parse(row.value) as T) : null;
  }

  setKV(key: string, value: unknown) {
    this.db.prepare('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)').run(key, JSON.stringify(value));
  }
}
