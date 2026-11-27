import { describe, it, expect, beforeEach } from 'vitest';
import { Store } from './db';
import { GameEngine } from './game';
import { SEED_QUESTIONS, SEED_SONGS } from './seed/index';
import { FULL_GAME_ORDER } from '../shared/categories';

let t = 1_000_000;
const now = () => t;
let store: Store;
let g: GameEngine;

beforeEach(() => {
  t = 1_000_000;
  store = new Store(':memory:');
  g = new GameEngine(store, () => {}, now);
});

describe('spørgsmålsdatabase', () => {
  it('har unikke ID\'er og gyldige data', () => {
    const ids = SEED_QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of SEED_QUESTIONS) {
      expect(q.question.length).toBeGreaterThan(3);
      expect(q.answer.length).toBeGreaterThan(0);
      if (q.type === 'mc') expect(q.options).toContain(q.answer);
      if (q.type === 'clues') expect(q.clues!.length).toBeGreaterThanOrEqual(3);
      if (q.songId) expect(SEED_SONGS.find((s) => s.id === q.songId)).toBeTruthy();
    }
  });
  it('har nok spørgsmål til mindst to fulde spil i hver kategori', () => {
    for (const cat of FULL_GAME_ORDER) expect(g.pool(cat).length, cat).toBeGreaterThanOrEqual(12);
  });
  it('CS:GO-runden nævner ikke CS2', () => {
    for (const q of SEED_QUESTIONS.filter((q) => q.category === 'csgo'))
      expect(JSON.stringify(q)).not.toMatch(/\bCS2\b|Counter-Strike 2/);
  });
});

describe('fuldt spil', () => {
  it('opretter 10 runder uden gentagelser og kan spilles igennem', () => {
    g.dispatch('game:new', { mode: 'full', teams: { red: { name: 'Nisserne' } } });
    expect(g.state.rounds).toHaveLength(10);
    expect(g.state.teams.red.name).toBe('Nisserne');
    const all = g.state.rounds.flatMap((r) => r.questionIds);
    expect(new Set(all).size).toBe(all.length);
    expect(g.state.phase).toBe('intro');
    let guard = 0;
    while (g.state.phase !== 'final' && guard++ < 500) {
      if (g.state.phase === 'question') g.dispatch('q:correct', { team: 'red' });
      g.dispatch('flow:next');
    }
    expect(g.state.phase).toBe('final');
    expect(g.state.winner).toBe('red');
    g.dispatch('flow:next');
    expect(g.state.phase).toBe('winner');
  });

  it('starter sudden death ved uafgjort', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'jul', count: 1 }] });
    g.dispatch('flow:final');
    expect(g.state.winner).toBe('tie');
    g.dispatch('flow:next');
    expect(g.state.phase).toBe('suddenDeath');
    expect(g.state.current.questionId).toBeTruthy();
    g.dispatch('buzz', { team: 'blue' });
    g.dispatch('q:correct', { team: 'blue' });
    expect(g.state.phase).toBe('winner');
    expect(g.state.winner).toBe('blue');
  });
});

describe('point', () => {
  const startRound = (cat: any) => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: cat, count: 3 }] });
    g.dispatch('flow:next');
  };
  it('musikquiz giver 4/3/2/1 point efter forsøg', () => {
    startRound('musik');
    g.dispatch('q:correct', { team: 'red' });
    expect(g.state.teams.red.score).toBe(4);
    g.dispatch('flow:next');
    g.dispatch('q:attempt', { attempt: 3 });
    g.dispatch('q:correct', { team: 'blue' });
    expect(g.state.teams.blue.score).toBe(2);
  });
  it('hvem er jeg viser én ledetråd ad gangen på TV', () => {
    startRound('hvemerjeg');
    expect(g.view('tv').question!.concealed).toBe(true);
    g.dispatch('q:clueShow', { index: 0 });
    expect(g.view('tv').question!.clues).toHaveLength(1);
    g.dispatch('q:clueShow', { index: 1 });
    expect(g.view('tv').question!.clues).toHaveLength(2);
    expect(g.pointsFor(g.currentQuestion)).toBe(2);
  });
  it('filmklip: afspil viser spørgsmålet og tæller seq op', () => {
    startRound('film');
    g.dispatch('clip:play');
    expect(g.state.clip).toEqual({ playing: true, seq: 1 });
    expect(g.state.current.shown).toBe(true);
    g.dispatch('clip:stop');
    expect(g.state.clip.playing).toBe(false);
    g.dispatch('flow:next');
    expect(g.state.clip.playing).toBe(false);
  });
  it('hvem er jeg giver 3/2/1 point efter ledetråde', () => {
    startRound('hvemerjeg');
    g.dispatch('q:clue');
    g.dispatch('q:correct', { team: 'red' });
    expect(g.state.teams.red.score).toBe(2);
  });
  it('bonus, minuspoint og fortryd', () => {
    startRound('umulige');
    g.dispatch('q:correct', { team: 'red' });
    expect(g.state.teams.red.score).toBe(2);
    g.dispatch('score:adjust', { team: 'red', delta: 1 });
    g.dispatch('score:adjust', { team: 'blue', delta: -2 });
    expect(g.state.teams.blue.score).toBe(-2);
    g.dispatch('score:undo');
    expect(g.state.teams.blue.score).toBe(0);
    expect(g.state.teams.red.score).toBe(3);
    expect(g.roundScores(0).red).toBe(3);
  });
  it('TV ser ikke spørgsmålet, før quizmaster viser det', () => {
    startRound('csgo');
    const hidden = g.view('tv').question!;
    expect(hidden.concealed).toBe(true);
    expect(hidden.question).toBe('');
    expect(hidden.options).toBeUndefined();
    expect(g.view('qm').question!.question.length).toBeGreaterThan(5);
    g.dispatch('q:show');
    expect(g.view('tv').question!.question.length).toBeGreaterThan(5);
    expect(g.view('tv').question!.answer).toBeUndefined();
  });
  it('TV får ikke facit før afsløring', () => {
    startRound('csgo');
    g.dispatch('q:show');
    expect(g.view('tv').question!.answer).toBeUndefined();
    expect(g.view('qm').question!.answer).toBeTruthy();
    g.dispatch('q:reveal');
    expect(g.view('tv').question!.answer).toBeTruthy();
  });
  it('TV ser ikke sangen i musikquizzen', () => {
    startRound('musik');
    const tv = g.view('tv');
    expect(tv.question!.song).toBeUndefined();
    expect(tv.question!.answer).toBeUndefined();
  });
});

describe('buzzer', () => {
  beforeEach(() => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'reaktion', count: 3 }] });
    g.dispatch('flow:next');
    t += 1000;
  });
  it('første tryk vinder og låser', () => {
    expect(g.dispatch('buzz', { team: 'blue' })).toBe(true);
    expect(g.dispatch('buzz', { team: 'red' })).toBe(false);
    expect(g.dispatch('buzz', { team: 'blue' })).toBe(false);
    expect(g.state.buzzer.winner).toBe('blue');
  });
  it('forkert svar giver modstanderen chancen', () => {
    g.dispatch('buzz', { team: 'red' });
    g.dispatch('q:wrong');
    expect(g.state.buzzer.winner).toBe('blue');
    expect(g.state.buzzer.steal).toBe(true);
    g.dispatch('q:wrong');
    expect(g.state.buzzer.winner).toBe(null);
  });
  it('nulstilling åbner buzzeren igen', () => {
    g.dispatch('buzz', { team: 'red' });
    g.dispatch('buzzer:reset');
    expect(g.dispatch('buzz', { team: 'blue' })).toBe(true);
  });
  it('pause blokerer buzzer', () => {
    g.dispatch('game:pause');
    expect(g.dispatch('buzz', { team: 'red' })).toBe(false);
  });
  it('individuel udfordring', () => {
    g.dispatch('challenge:open');
    expect(g.state.buzzer.mode).toBe('individual');
    t += 1000;
    g.dispatch('buzz', { team: 'red', player: 'Mathias' });
    expect(g.state.buzzer.player).toBe('Mathias');
    expect(g.view('tv').challenge!.answer).toBeUndefined();
    expect(g.view('tv').challenge!.concealed).toBe(true);
    g.dispatch('challenge:show');
    expect(g.view('tv').challenge!.question.length).toBeGreaterThan(5);
  });
});

describe('persistens', () => {
  it('genopretter spillet efter genstart', () => {
    g.dispatch('game:new', { mode: 'full' });
    g.dispatch('flow:next');
    g.dispatch('score:adjust', { team: 'blue', delta: 5 });
    const g2 = new GameEngine(store, () => {}, now);
    expect(g2.state.teams.blue.score).toBe(5);
    expect(g2.state.phase).toBe('roundIntro');
  });
});

describe('rundeintroduktioner', () => {
  it('alle kategorier har manuskript, regler og point', async () => {
    const { roundIntro } = await import('../shared/scripts');
    const { CATEGORIES } = await import('../shared/categories');
    for (const c of CATEGORIES) {
      const intro = roundIntro(c.id, g.settings, 8);
      expect(intro.script.length, c.id).toBeGreaterThan(200);
      expect(intro.rules.length, c.id).toBeGreaterThanOrEqual(3);
      expect(intro.points.length, c.id).toBeGreaterThanOrEqual(1);
    }
    expect(roundIntro('musik', g.settings, 8).script).toContain('fire point');
  });
});
