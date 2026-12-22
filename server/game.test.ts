import { describe, it, expect, beforeEach } from 'vitest';
import { Store } from './db';
import { GameEngine } from './game';
import { buzzSpeedPoints } from '../shared/types';
import { SEED_QUESTIONS, SEED_SONGS } from './seed/index';
import { FULL_GAME_ORDER } from '../shared/categories';
import { SONG_CATEGORIES } from '../shared/music';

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
  it('afslør svar afspiller klippet på TV', () => {
    startRound('film');
    const q = g.currentQuestion!;
    store.upsertQuestion({ ...q, media: { kind: 'youtube', src: 'dQw4w9WgXcQ' } });
    g.dispatch('q:reveal');
    expect(g.state.clip.playing).toBe(true);
    const seq = g.state.clip.seq;
    g.dispatch('q:correct', { team: 'red' });
    expect(g.state.clip.seq).toBe(seq); // ikke igen, når svaret allerede er vist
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
    startRound('film');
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
    startRound('film');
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
  it('alle kategorier har manuskript og svarform', async () => {
    const { roundIntro } = await import('../shared/scripts');
    const { CATEGORIES } = await import('../shared/categories');
    for (const c of CATEGORIES) {
      const intro = roundIntro(c.id, g.settings, 8);
      expect(intro.script.length, c.id).toBeGreaterThan(200);
      expect(intro.how.title.length, c.id).toBeGreaterThan(5);
    }
    expect(roundIntro('musik', g.settings, 8).script).toContain('fire point');
    expect(roundIntro('reaktion', g.settings, 8).script).toContain('SOLO');
    expect(roundIntro('sandtfalsk', g.settings, 8).mode).toBe('write');
    expect(roundIntro('umulige', g.settings, 8).mode).toBe('alternate');
  });
});

describe('flere hold', () => {
  it('opretter 4 hold og skalerer ikke automatisk – antal styres af planen', () => {
    g.dispatch('game:new', { mode: 'free', teams: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }], plan: [{ categoryId: 'jul', count: 6 }] });
    expect(g.state.teamIds).toEqual(['red', 'blue', 'green', 'yellow']);
    expect(g.state.teams.green.name).toBe('C');
    expect(g.state.rounds[0].questionIds).toHaveLength(6);
  });
  it('forkert svar med 3 hold åbner buzzeren igen for de resterende', () => {
    g.dispatch('game:new', { mode: 'free', teams: [{}, {}, {}], plan: [{ categoryId: 'reaktion', count: 3 }] });
    g.dispatch('flow:next');
    t += 1000;
    g.dispatch('buzz', { team: 'green' });
    g.dispatch('q:wrong');
    expect(g.state.buzzer.winner).toBe(null);
    expect(g.state.buzzer.lockedOut).toEqual(['green']);
    expect(g.dispatch('buzz', { team: 'green' })).toBe(false);
    expect(g.dispatch('buzz', { team: 'red' })).toBe(true);
    g.dispatch('q:wrong');
    expect(g.state.buzzer.winner).toBe('blue');
  });
  it('vinderen er holdet med flest point', () => {
    g.dispatch('game:new', { mode: 'free', teams: [{}, {}, {}], plan: [{ categoryId: 'jul', count: 1 }] });
    g.dispatch('score:adjust', { team: 'green', delta: 3 });
    g.dispatch('flow:final');
    expect(g.state.winner).toBe('green');
  });
  it('holdene skiftes til at svare', async () => {
    const { turnTeam } = await import('../shared/types');
    g.dispatch('game:new', { mode: 'free', teams: [{}, {}, {}], plan: [{ categoryId: 'umulige', count: 4 }] });
    g.dispatch('flow:next');
    const turns = [turnTeam(g.state)];
    g.dispatch('flow:next');
    turns.push(turnTeam(g.state));
    g.dispatch('flow:next');
    turns.push(turnTeam(g.state));
    expect(new Set(turns).size).toBe(3);
  });
});

describe('reaktionskamp SOLO slået fra', () => {
  it('giver aldrig SOLO og manuskriptet nævner det ikke', async () => {
    const { saveSettings } = await import('./settings');
    const { roundIntro } = await import('../shared/scripts');
    saveSettings(store, { soloEnabled: false, soloChance: 1 });
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'reaktion', count: 5 }] });
    for (let i = 0; i < 5; i++) {
      g.dispatch('flow:next');
      expect(g.state.current.solo ?? null).toBe(null);
    }
    expect(roundIntro('reaktion', g.settings, 5).script).not.toContain('SOLO');
  });
});

describe('reaktionskamp SOLO', () => {
  it('SOLO kan slås til og får en position på skærmen', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'reaktion', count: 2 }] });
    g.dispatch('flow:next');
    g.dispatch('q:solo', { on: true });
    const solo = g.state.current.solo!;
    expect(solo.x).toBeGreaterThanOrEqual(0);
    expect(solo.y).toBeLessThanOrEqual(100);
    g.dispatch('q:solo', { on: false });
    expect(g.state.current.solo).toBe(null);
  });
});

describe('sangkategorier', () => {
  it('musikquiz med kun danske sange', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'musik', count: 6, songCats: ['dansk'] }] });
    const ids = g.state.rounds[0].questionIds;
    expect(ids).toHaveLength(6);
    for (const id of ids) expect(store.getSong(id.slice(5))!.tags).toContain('dansk');
    g.dispatch('flow:next');
    g.dispatch('q:skip');
    expect(store.getSong(g.state.current.questionId!.slice(5))!.tags).toContain('dansk');
  });
  it('alle sange (blandet) bruger hele biblioteket', () => {
    const total = store.listSongs().length;
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'musik', count: total, songCats: ['alle'] }] });
    expect(g.state.rounds[0].questionIds.length).toBe(total);
  });
});

describe('databaseopdatering', () => {
  it('fjerner udgåede standardspørgsmål og har julekalender-spørgsmål', () => {
    expect(store.getQuestion('nostalgi-003')).toBe(null);
    expect(store.listQuestions('julekalender').length).toBeGreaterThanOrEqual(15);
    expect(store.listQuestions('nostalgi').some((q) => /Bieber/.test(q.question))).toBe(false);
    expect(store.getSong('lastchristmas')!.tags).toContain('jul');
    expect(store.listSongs().filter((s) => s.tags?.includes('dansk')).length).toBeGreaterThanOrEqual(25);
    const mgp = store.listSongs().filter((s) => s.tags?.includes('mgp'));
    expect(mgp.length).toBe(13);
    for (const s of mgp) expect(s.year >= 2002 && s.year <= 2015, s.title).toBe(true);
    expect(store.getSong('clichelove')!.tags).toEqual(['dansk']);
    expect(store.getSong('flyonwings')!.tags).toEqual(['dansk']);
  });
});

describe('musikspørgsmål på TV', () => {
  it('spørgsmålet vises på TV med det samme, men sangen og facit skjules', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'musik', count: 2 }] });
    g.dispatch('flow:next');
    const tv = g.view('tv').question!;
    expect(tv.concealed).toBeUndefined();
    expect(tv.question).toBe('Gæt sangen!');
    expect(tv.answer).toBeUndefined();
    expect(tv.song).toBeUndefined();
  });
});

describe('brætspil', () => {
  it('point giver skridt og trækker kort på et gavefelt', () => {
    g.dispatch('game:new', { mode: 'free', board: true, teams: [{}, {}], plan: [{ categoryId: 'jul', count: 2 }] });
    g.dispatch('flow:next');
    g.state.board.pos.red = 1;
    g.dispatch('q:correct', { team: 'red', points: 1 });
    expect(g.state.board.card?.kind).toBe('gave');
  });
  it('først i mål vinder finalen', () => {
    g.dispatch('game:new', { mode: 'free', board: true, teams: [{}, {}], plan: [{ categoryId: 'jul', count: 2 }] });
    g.dispatch('flow:next');
    g.state.board.pos.blue = 36;
    g.dispatch('q:correct', { team: 'blue', points: 1 });
    expect(g.state.board.finished).toBe('blue');
    g.dispatch('flow:final');
    expect(g.state.winner).toBe('blue');
  });
  it('uden brætspil flyttes ingen brikker', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'jul', count: 2 }] });
    g.dispatch('flow:next');
    g.dispatch('q:correct', { team: 'red', points: 2 });
    expect(g.state.board.enabled).toBe(false);
    expect(g.state.board.pos.red ?? 0).toBe(0);
  });
});

describe('sangtekster', () => {
  it('der er mindst 8 fortsæt-sangen-spørgsmål', () => {
    expect(store.listQuestions('nostalgi').filter((q) => q.subtype === 'Sangtekst').length).toBeGreaterThanOrEqual(8);
  });
});

describe('flere sange', () => {
  it('nye ikke-julesange er i sangbiblioteket og ikke tagget jul', () => {
    for (const id of ['allstar', 'billiejean', 'macarena']) {
      const song = store.getSong(id)!;
      expect(song, id).toBeTruthy();
      expect(song.tags ?? []).not.toContain('jul');
      expect(song.inMusicQuiz).toBe(true);
    }
  });
});

describe('dansksprogede sange og omkvæd', () => {
  it('der er mindst 8 dansksprogede sange, og Kun for mig er med', () => {
    expect(store.listSongs().filter((x) => x.tags?.includes('dansksproget')).length).toBeGreaterThanOrEqual(8);
    expect(store.getSong('kunformig')!.tags).toContain('dansksproget');
  });
});

describe('telefoner', () => {
  const startRound = (cat: any) => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: cat, count: 3 }] });
    g.dispatch('flow:next');
  };
  // Går til første spørgsmål i runden, der har valgmuligheder (multiple choice)
  const mcQuestion = () => {
    for (let i = 0; i < 60 && !g.currentQuestion?.options?.length; i++) g.dispatch('flow:next');
    return g.currentQuestion;
  };

  it('nye deltagere placeres i det hold med færrest', () => {
    g.dispatch('phone:join', { id: 'a', name: 'Ann', team: 'red' });
    g.dispatch('phone:join', { id: 'b', name: 'Bo' });
    expect(g.state.players.find((x) => x.id === 'b')!.team).toBe('blue');
  });

  it('afviser tomt navn, ukendt hold og ukendt deltager', () => {
    expect(g.dispatch('phone:join', { id: 'c', name: '   ' })).toBe(false);
    g.dispatch('phone:join', { id: 'a', name: 'Ann', team: 'red' });
    expect(g.dispatch('phone:team', { id: 'a', team: 'xx' })).toBe(false);
    expect(g.dispatch('phone:team', { id: 'nogen', team: 'blue' })).toBe(false);
  });

  it('genindmelding beholder holdet', () => {
    g.dispatch('phone:join', { id: 'a', name: 'Ann', team: 'red' });
    g.dispatch('phone:join', { id: 'a', name: 'Anna' });
    expect(g.state.players).toHaveLength(1);
    expect(g.state.players[0]).toMatchObject({ name: 'Anna', team: 'red' });
  });

  it('første telefon-buzz vinder, og det andet hold kan ikke buzze', () => {
    startRound('film');
    g.dispatch('phone:join', { id: 'a', name: 'Ann', team: 'red' });
    g.dispatch('phone:join', { id: 'b', name: 'Bo', team: 'blue' });
    expect(g.dispatch('phone:buzz', { id: 'a' })).toBe(true);
    expect(g.dispatch('phone:buzz', { id: 'b' })).toBe(false);
    expect(g.state.buzzer.winner).toBe('red');
    expect(g.state.buzzer.player).toBe('Ann');
  });

  it('afstemning tæller kun med åben afstemning og for det aktuelle spørgsmål', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'nostalgi', count: 10 }] });
    g.dispatch('flow:next');
    const first = mcQuestion();
    expect(first?.options?.length).toBeGreaterThan(1);
    g.dispatch('phone:join', { id: 'a', name: 'Ann', team: 'red' });
    expect(g.dispatch('phone:vote', { id: 'a', option: 0 })).toBe(false);
    expect(g.dispatch('poll:open')).toBe(true);
    expect(g.dispatch('phone:vote', { id: 'a', option: 1 })).toBe(true);
    expect(g.dispatch('phone:vote', { id: 'a', option: 99 })).toBe(false);
    expect(g.state.poll.answers).toEqual({ a: 1 });
    g.dispatch('poll:close');
    expect(g.dispatch('phone:vote', { id: 'a', option: 0 })).toBe(false);

    // Næste spørgsmål med valgmuligheder: stemmerne fra det første må ikke følge med
    let next = null as typeof first;
    for (let i = 0; i < 60 && !next; i++) {
      g.dispatch('flow:next');
      const cur = g.currentQuestion;
      if (cur && cur.id !== first!.id && cur.options?.length) next = cur;
    }
    expect(next).toBeTruthy();
    expect(g.dispatch('poll:open')).toBe(true);
    expect(g.state.poll.qid).toBe(next!.id);
    expect(g.state.poll.answers).toEqual({});
  });
  it('afstemning kan ikke åbnes på spørgsmål uden valgmuligheder', () => {
    startRound('film');
    if (g.currentQuestion?.options?.length) return;
    expect(g.dispatch('poll:open')).toBe(false);
  });

  it('telefon-deltagere kan fjernes', () => {
    g.dispatch('phone:join', { id: 'a', name: 'Ann', team: 'red' });
    g.dispatch('players:remove', { id: 'a' });
    expect(g.state.players).toHaveLength(0);
  });
});

describe('jeopardy (samlet tavle)', () => {
  const keys = ['song:jul', 'gak:Politik', 'film:Citater', 'song:dansk', 'gak:Sport'];
  const start = (cols: string[] = keys) => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'jeopardy', jeoColumns: cols }] });
    g.dispatch('flow:next');
    return g.state.jeopardy!;
  };

  it('en kolonne pr. valgt kategori, fem felter med 100–500 point', () => {
    const jeo = start();
    expect(jeo.columns.map((c) => c.key)).toEqual(keys);
    for (const c of jeo.columns) expect(c.cells.map((x) => x.points)).toEqual([100, 200, 300, 400, 500]);
  });

  it('musikfelterne spiller 15, 10, 5, 3 og 1 sekunder – det korteste klip giver flest point', () => {
    const jeo = start(['song:jul']);
    expect(jeo.columns[0].cells.map((x) => x.seconds)).toEqual([15, 10, 5, 3, 1]);
    expect(jeo.columns[0].cells.map((x) => x.points)).toEqual([100, 200, 300, 400, 500]);
    expect(jeo.columns[0].cells.every((x) => !!x.songId)).toBe(true);
  });

  it('alle felter er fyldt: sange i musikkolonner, spørgsmål i de andre', () => {
    const jeo = start();
    for (const c of jeo.columns) {
      for (const x of c.cells) {
        expect(x.used).toBe(false);
        expect((c.key ?? '').startsWith('song:') ? x.songId : x.questionId).toBeTruthy();
      }
    }
  });

  it('spørgsmålsfelt viser spørgsmålet og giver feltets point', () => {
    const jeo = start();
    const col = jeo.columns.findIndex((c) => (c.key ?? '').startsWith('gak:'));
    const cell = jeo.columns[col].cells[2];
    expect(g.dispatch('jeo:pick', { col, row: 2 })).toBe(true);
    expect(g.currentQuestion!.id).toBe(cell.questionId);
    expect(g.pointsFor(g.currentQuestion)).toBe(300);
  });

  it('musikfelt spiller sangen og giver feltets point til holdet med tur', () => {
    const jeo = start(['song:jul']);
    const cell = jeo.columns[0].cells[4]; // 500 point = 1 sekund
    expect(g.dispatch('jeo:pick', { col: 0, row: 4 })).toBe(true);
    expect(g.currentQuestion!.type).toBe('music');
    const turn = g.state.teamIds[0];
    g.dispatch('q:correct', { team: turn });
    expect(g.state.teams[turn].score).toBe(cell.points);
    g.dispatch('jeo:back');
    expect(g.state.jeopardy!.columns[0].cells[4].used).toBe(true);
  });

  it('forkert svar trækker feltets point fra holdet med tur, og turen går videre', () => {
    start(['gak:Politik']);
    g.dispatch('jeo:pick', { col: 0, row: 0 });
    const pts = g.pointsFor(g.currentQuestion);
    g.dispatch('q:wrong', { team: g.state.teamIds[0] });
    expect(g.state.teams[g.state.teamIds[0]].score).toBe(-pts);
    g.dispatch('jeo:back');
    expect(g.state.jeopardy!.turn).toBe(1);
  });

  it('kun holdet med tur kan få point', () => {
    start(['gak:Politik']);
    g.dispatch('jeo:pick', { col: 0, row: 0 });
    expect(g.dispatch('q:correct', { team: g.state.teamIds[1] })).toBe(false);
  });

  it('uden valgte kolonner bruges standardvalget', () => {
    const jeo = start([]);
    expect(jeo.columns).toHaveLength(6);
  });

  it('gemte spil fra de gamle jeopardy-kategorier samles i den nye', () => {
    const legacy = { ...g.state, rounds: [{ categoryId: 'gak', questionIds: [] }] } as any;
    store.setKV('game', legacy);
    const g2 = new GameEngine(store, () => {}, now);
    expect(g2.state.rounds[0].categoryId).toBe('jeopardy');
    expect(g2.state.rounds[0].jeoColumns!.every((k) => k.startsWith('gak:'))).toBe(true);
  });
});

describe('manuelle sangkategorier', () => {
  it('en sang kan tilføjes til en kategori manuelt', () => {
    const song = { id: 'x', title: 'x', artist: 'x', year: 1950, inMusicQuiz: true, startMs: 0, tags: [] } as any;
    const rock = SONG_CATEGORIES.find((c) => c.id === 'rock')!;
    expect(rock.match(song)).toBe(false);
    expect(rock.match({ ...song, categories: ['rock'] })).toBe(true);
  });
});

describe('buzz-point', () => {
  it('hurtigere rigtigt svar giver flere point til holdet', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'nostalgi', count: 10 }] });
    g.dispatch('flow:next');
    for (let i = 0; i < 60 && !g.currentQuestion?.options?.length; i++) g.dispatch('flow:next');
    const q = g.currentQuestion!;
    const correct = q.options!.indexOf(q.answer);
    g.dispatch('phone:join', { id: 'a', name: 'Ann', team: 'red' });
    g.dispatch('phone:join', { id: 'b', name: 'Bo', team: 'blue' });
    g.dispatch('poll:open');
    t += 1000;
    g.dispatch('phone:vote', { id: 'a', option: correct });
    t += 9000;
    g.dispatch('phone:vote', { id: 'b', option: correct });
    g.dispatch('poll:score');
    expect(g.state.teams.red.score).toBeGreaterThan(g.state.teams.blue.score);
    expect(g.state.teams.blue.score).toBeGreaterThan(0);
  });
});

describe('vinderen bliver', () => {
  it('holdet der svarede rigtigt er alene om næste spørgsmål', () => {
    g.dispatch('game:new', { mode: 'free', winnerStays: true, plan: [{ categoryId: 'film', count: 5 }] });
    g.dispatch('flow:next');
    g.dispatch('q:correct', { team: 'red' });
    g.dispatch('flow:next');
    expect(g.state.buzzer.lockedOut).toEqual(['blue']);
  });
});

describe('Buzzer Ultimate Quiz', () => {
  it('Pointvælger: holdet med tur vælger værdien, og den bliver til point', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, plan: [{ categoryId: 'film', count: 3, pointPick: true }] });
    g.dispatch('flow:next');
    expect(g.dispatch('q:correct', { team: 'red' })).toBe(false);
    expect(g.dispatch('pp:pick', { value: 2 })).toBe(true);
    expect(g.dispatch('pp:pick', { value: 2 })).toBe(false);
    expect(g.dispatch('q:correct', { team: 'red' })).toBe(true);
    expect(g.state.teams.red.score).toBe(2);
  });

  it('Final Countdown: 8 sekunder og dobbelt point', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, plan: [{ categoryId: 'film', count: 3, countdown: true }] });
    g.dispatch('flow:next');
    expect(g.state.timer.duration).toBe(8);
    g.dispatch('q:correct', { team: 'blue', points: 3 });
    expect(g.state.teams.blue.score).toBe(6);
  });

  it('specialrunder slås ikke til uden for Buzzer Ultimate Quiz', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'film', count: 3, countdown: true }] });
    expect(g.state.rounds[0].countdown).toBeFalsy();
    expect(g.state.buzzQuiz).toBe(false);
  });

  it('telefonen: karakter og Klar kræver en tegning og kun i Buzzer Ultimate Quiz', () => {
    const png = 'data:image/png;base64,AAAA';
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, plan: [{ categoryId: 'film', count: 3 }] });
    g.dispatch('phone:join', { id: 'a', name: 'Anna' });
    expect(g.dispatch('phone:ready', { id: 'a', ready: true })).toBe(false);
    expect(g.dispatch('phone:character', { id: 'a', avatar: 'ikke-et-billede' })).toBe(false);
    expect(g.dispatch('phone:character', { id: 'a', name: 'Anna Bo', avatar: png })).toBe(true);
    expect(g.dispatch('phone:ready', { id: 'a', ready: true })).toBe(true);
    expect(g.state.players[0]).toMatchObject({ name: 'Anna Bo', ready: true, avatar: png });
    g.dispatch('phone:character', { id: 'a', avatar: png });
    expect(g.state.players[0].ready).toBe(false);

    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'film', count: 3 }] });
    g.dispatch('phone:join', { id: 'b', name: 'Bo' });
    expect(g.dispatch('phone:character', { id: 'b', avatar: png })).toBe(false);
  });
});

describe('jeopardy kan ikke kombineres', () => {
  it('round:add afviser andre runder, når jeopardy er med', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'jeopardy' }] });
    expect(g.dispatch('round:add', { categoryId: 'film', count: 3 })).toBe(false);
    expect(g.state.rounds.length).toBe(1);
  });
  it('round:add afviser jeopardy, når andre runder er med', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'film', count: 3 }] });
    expect(g.dispatch('round:add', { categoryId: 'jeopardy' })).toBe(false);
    expect(g.state.rounds.length).toBe(1);
  });
});

describe('buzzer-musik', () => {
  it('nedtælling sættes og ryddes, når sangen starter', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, plan: [{ categoryId: 'musik', count: 3, songCats: ['alle'] }] });
    g.dispatch('flow:next');
    g.dispatch('music:countdown', { seconds: 3 });
    expect(g.state.music.countdownUntil).not.toBeNull();
    g.dispatch('music:state', { playing: true, seconds: 0 });
    expect(g.state.music.countdownUntil).toBeNull();
  });
});

describe('automatisk start i Buzzer Ultimate Quiz', () => {
  it('starter nedtælling, når alle er klar, og annulleres, når én fortryder', () => {
    const png = 'data:image/png;base64,AAAA';
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, plan: [{ categoryId: 'film', count: 3 }] });
    g.dispatch('phone:join', { id: 'a', name: 'Anna' });
    g.dispatch('phone:join', { id: 'b', name: 'Bo' });
    g.dispatch('phone:character', { id: 'a', avatar: png });
    g.dispatch('phone:ready', { id: 'a', ready: true });
    expect(g.state.startCountdownUntil).toBeNull();
    g.dispatch('phone:character', { id: 'b', avatar: png });
    g.dispatch('phone:ready', { id: 'b', ready: true });
    expect(g.state.startCountdownUntil).not.toBeNull();
    g.dispatch('phone:ready', { id: 'b', ready: false });
    expect(g.state.startCountdownUntil).toBeNull();
  });
});


describe('alle mod alle', () => {
  it('den der svarer forkert er låst, og point går til den deltager, der svarer rigtigt', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, freeForAll: true, plan: [{ categoryId: 'film', count: 3 }] });
    g.dispatch('phone:join', { id: 'a', name: 'Anna', team: 'red' });
    g.dispatch('phone:join', { id: 'b', name: 'Bo', team: 'blue' });
    g.dispatch('flow:next');
    expect(g.dispatch('phone:buzz', { id: 'a' })).toBe(true);
    expect(g.dispatch('phone:buzz', { id: 'b' })).toBe(false);
    g.dispatch('q:wrong');
    expect(g.dispatch('phone:buzz', { id: 'a' })).toBe(false);
    expect(g.dispatch('phone:buzz', { id: 'b' })).toBe(true);
    g.dispatch('q:correct', { team: 'blue' });
    const bo = g.state.players.find((p) => p.id === 'b')!;
    const anna = g.state.players.find((p) => p.id === 'a')!;
    expect(bo.score).toBeGreaterThan(0);
    expect(anna.score).toBe(0);
  });
});

describe('sangvalg i buzzer-quizzen', () => {
  it('fire svar, afstemningen åbner automatisk, og hurtigste rigtige svar får flest point', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, freeForAll: true, plan: [{ categoryId: 'musik', count: 3, songChoice: true }] });
    g.dispatch('phone:join', { id: 'a', name: 'Anna', team: 'red' });
    g.dispatch('phone:join', { id: 'b', name: 'Bo', team: 'blue' });
    g.dispatch('flow:next');
    const q = g.currentQuestion!;
    expect(q.options?.length).toBe(4);
    expect(q.options).toContain(q.answer);
    expect(g.state.poll.open).toBe(true);
    const correct = q.options!.indexOf(q.answer as string);
    g.dispatch('phone:vote', { id: 'a', option: correct });
    g.dispatch('q:reveal');
    expect(g.state.players.find((p) => p.id === 'a')!.score).toBeGreaterThan(0);
    expect(g.state.poll.open).toBe(false);
  });
});

describe('først til buzz: point efter hastighed', () => {
  it('et hurtigt buzz giver næsten 100 point, og et sent buzz giver færre', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, plan: [{ categoryId: 'musik', count: 3, songCats: ['alle'] }] });
    g.dispatch('phone:join', { id: 'a', name: 'Anna', team: 'red' });
    g.dispatch('flow:next');
    g.dispatch('music:state', { playing: true, seconds: 0 });
    t += 1000;
    g.dispatch('buzz', { team: 'red' });
    const expected = buzzSpeedPoints(1000);
    g.dispatch('q:correct', { team: 'red' });
    expect(g.state.teams.red.score).toBe(expected);
  });

  it('et forkert svar sætter sangen i gang igen fra det sted, den stoppede', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, plan: [{ categoryId: 'musik', count: 3, songCats: ['alle'] }] });
    g.dispatch('phone:join', { id: 'a', name: 'Anna', team: 'red' });
    g.dispatch('flow:next');
    g.dispatch('music:state', { playing: true, seconds: 0 });
    t += 4000;
    g.dispatch('buzz', { team: 'red' });
    g.dispatch('music:state', { playing: false, seconds: 0 });
    expect(g.state.music.resumeMs).toBe(4000);
    g.dispatch('q:wrong');
    expect(g.state.buzzer.lockedOut).toContain('red');
    expect(g.state.music.resumeMs).toBe(4000);
  });
});

describe('ingen buzz under nedtællingen', () => {
  it('buzz afvises, mens sangens 3-2-1 tæller ned', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, plan: [{ categoryId: 'musik', count: 3, songCats: ['alle'] }] });
    g.dispatch('phone:join', { id: 'a', name: 'Anna', team: 'red' });
    g.dispatch('flow:next');
    g.dispatch('music:countdown', { seconds: 3 });
    expect(g.dispatch('buzz', { team: 'red' })).toBe(false);
    t += 3500;
    expect(g.dispatch('buzz', { team: 'red' })).toBe(true);
  });
});

describe('buzz-rigtigt: svaret vises, når alle har svaret', () => {
  it('afslører automatisk, når alle deltagere har svaret', () => {
    g.dispatch('game:new', { mode: 'free', buzzQuiz: true, freeForAll: true, plan: [{ categoryId: 'musik', count: 3, songChoice: true }] });
    g.dispatch('phone:join', { id: 'a', name: 'Anna', team: 'red' });
    g.dispatch('phone:join', { id: 'b', name: 'Bo', team: 'blue' });
    g.dispatch('flow:next');
    const correct = g.currentQuestion!.options!.indexOf(g.currentQuestion!.answer as string);
    g.dispatch('phone:vote', { id: 'a', option: correct });
    expect(g.state.current.revealed).toBe(false);
    g.dispatch('phone:vote', { id: 'b', option: 0 });
    expect(g.state.current.revealed).toBe(true);
  });
});

describe('sangtider', () => {
  it('omkvæd og start er med i det nye sangbibliotek', () => {
    expect(store.getSong('knuserhjerter')!.chorusMs).toBe(29000);
    expect(store.listSongs().filter((s) => (s.chorusMs ?? 0) > 0).length).toBeGreaterThanOrEqual(370);
  });
});

describe('filmklip', () => {
  it('de fem YouTube-klip er med i det nye spørgsmålsbibliotek', () => {
    expect(store.getQuestion('fjp-029')!.answer).toBe('James Bond: No Time to Die');
    expect(store.getQuestion('fjp-029')!.media).toMatchObject({ kind: 'youtube', start: 308.1, end: 327.3 });
    // Kun de faste klip; egne klip i quizzen (fx Ultimate Jeopardy) tæller ikke med her
    expect(store.listQuestions('filmjeopardy').filter((q) => q.id.startsWith('fjp-') && q.media?.kind === 'youtube').length).toBe(5);
  });
});

describe('sange: Despacito og Burhan G', () => {
  it('Despacito peger på Daddy Yankee-versionen, og Burhan G-julesangene er væk', () => {
    expect(store.getSong('despacito')!.spotifyUri).toBe('spotify:track:6habFhsOp2NvshLv26DqMb');
    expect(store.getSong('saablevdetjul')).toBe(null);
    expect(store.getSong('nuerdetjulnissebanden')).toBe(null);
    expect(store.getSong('jegsaajulemandenkyssemor')).toBe(null);
  });
});

describe('jeopardy: 2 minutter pr. spørgsmål', () => {
  it('tekstfelt starter tiden med det samme', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'jeopardy', jeoColumns: ['gak:Politik'] }] });
    g.dispatch('flow:next');
    g.dispatch('jeo:pick', { col: 0, row: 0 });
    expect(g.state.timer.duration).toBe(120);
    expect(g.state.timer.running).toBe(true);
  });
  it('musikfelt starter ikke tiden, før sangen er færdig', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'jeopardy', jeoColumns: ['song:jul'] }] });
    g.dispatch('flow:next');
    g.dispatch('jeo:pick', { col: 0, row: 0 });
    expect(g.state.timer.duration).toBe(120);
    expect(g.state.timer.running).toBe(false);
  });
});

describe('jeopardy: skift felt og gem quiz', () => {
  it('et felt kan skiftes til et andet spørgsmål, og quizzen kan gemmes og indlæses igen', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'jeopardy', jeoColumns: ['gak:Politik'] }] });
    const opts = g.jeoOptions('gak:Politik');
    expect(opts.length).toBeGreaterThan(1);
    const cell0 = g.state.jeopardy!.columns[0].cells[0];
    const pick = opts.find((o) => o.id !== cell0.questionId && o.points === cell0.points) ?? opts[0];
    expect(g.dispatch('jeo:swap', { col: 0, row: 0, id: pick.id })).toBe(true);
    expect(g.state.jeopardy!.columns[0].cells[0].questionId).toBe(pick.id);
    expect(g.dispatch('quiz:save', { name: 'Min quiz' })).toBe(true);
    const saved = store.getKV<any[]>('savedQuizzes')!.find((x) => x.name === 'Min quiz');
    expect(saved).toBeTruthy();
    const g2 = new GameEngine(store, () => {}, now);
    g2.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'film', count: 2 }] });
    expect(g2.dispatch('quiz:load', { id: saved.id })).toBe(true);
    expect(g2.state.jeopardy!.columns[0].cells[0].questionId).toBe(pick.id);
  });

  it('antal hold kan ændres i tavlen før start, men ikke når et felt er spillet', () => {
    g.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'jeopardy', jeoColumns: ['gak:Politik'] }] });
    expect(g.state.phase).toBe('roundIntro');
    expect(g.dispatch('teams:set', { teams: [{ name: 'A', players: [] }, { name: 'B', players: [] }, { name: 'C', players: [] }] })).toBe(true);
    expect(g.teamIds.length).toBe(3);
    expect(g.state.teams[g.teamIds[2]].name).toBe('C');
    expect(g.dispatch('teams:set', { teams: [{ name: 'Kun en', players: [] }] })).toBe(false);
    g.state.jeopardy!.columns[0].cells[0].used = true;
    expect(g.dispatch('teams:set', { teams: [{ name: 'A', players: [] }, { name: 'B', players: [] }] })).toBe(false);
    expect(g.teamIds.length).toBe(3);
  });

  it('antal hold i en gemt quiz kan rettes, og ældre quizzer uden hold virker stadig', () => {
    g.dispatch('game:new', { mode: 'free', teams: [{ name: 'A', players: [] }, { name: 'B', players: [] }, { name: 'C', players: [] }], plan: [{ categoryId: 'jeopardy', jeoColumns: ['gak:Politik'] }] });
    g.dispatch('quiz:save', { name: 'Holdquiz' });
    const id = store.getKV<any[]>('savedQuizzes')!.at(-1).id;
    expect(store.getKV<any[]>('savedQuizzes')!.at(-1).teams.length).toBe(3);
    expect(g.dispatch('quiz:teams', { id, teams: [{ name: 'Rød', players: ['Anna'] }, { name: 'Blå', players: [] }] })).toBe(true);
    expect(g.dispatch('quiz:teams', { id, teams: [{ name: 'Kun en', players: [] }] })).toBe(false);
    const g2 = new GameEngine(store, () => {}, now);
    g2.dispatch('game:new', { mode: 'free', plan: [{ categoryId: 'film', count: 2 }] });
    expect(g2.dispatch('quiz:load', { id })).toBe(true);
    expect(g2.state.teamIds.length).toBe(2);
    expect(g2.state.teams[g2.state.teamIds[0]].name).toBe('Rød');
    // En gammel quiz uden hold: den bruger de hold der er i gang
    store.setKV('savedQuizzes', store.getKV<any[]>('savedQuizzes')!.map((x) => ({ ...x, teams: undefined })));
    expect(g2.dispatch('quiz:load', { id })).toBe(true);
    expect(g2.state.teamIds.length).toBe(2);
  });
});

describe('Ultimate Jeopardy: færdig quiz', () => {
  it('quizzen ligger i alles quiz-liste, og dens egne spørgsmål findes', () => {
    const quiz = store.getKV<any[]>('savedQuizzes')!.find((x) => x.id === 'ultimate-jeopardy');
    expect(quiz?.name).toBe('Ultimate Jeopardy');
    for (const col of quiz.cells) for (const c of col) {
      if (c.questionId) expect(store.getQuestion(c.questionId)).not.toBeNull();
    }
  });
});

describe('film-jeopardy: emoji-spørgsmål', () => {
  it('der er 40 emoji-spørgsmål, 8 pr. pointværdi, og de gamle er væk', () => {
    const emo = store.listQuestions('filmjeopardy').filter((q) => q.subtype === 'Emojis');
    expect(emo.length).toBe(40);
    for (const p of [100, 200, 300, 400, 500]) expect(emo.filter((q) => q.points === p).length).toBe(8);
    expect(emo.every((q) => q.id.startsWith('fjpe-'))).toBe(true);
  });
});
