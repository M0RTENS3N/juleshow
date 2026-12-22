import { maker, E, M, H, REMOVED_SEED_IDS } from './util';

// Film-jeopardy: fem kolonner med 100–500 point. Sværhedsgraden stiger med point.
// Filmklip: YouTube-klip, 5 sekunder hver. Alle gamle spørgsmål (filmjeopardy-001 til -040) fjernes.
for (let i = 1; i <= 40; i++) REMOVED_SEED_IDS.push('filmjeopardy-' + String(i).padStart(3, '0'));

const q = maker('filmjeopardy', 'fjp');

export const FILMJEOPARDY = [
  // Citater
  q('open', E, 'Hvilken film er citatet fra? "I\'ll be back."', 'Terminator', { subtype: 'Citater', points: 100 }),
  q('open', E, 'Hvilken film er citatet fra? "Here\'s looking at you, kid."', 'Casablanca', { subtype: 'Citater', points: 200 }),
  q('open', M, 'Hvilken film er citatet fra? "Life is like a box of chocolates."', 'Forrest Gump', { subtype: 'Citater', points: 300 }),
  q('open', H, 'Hvilken film er citatet fra? "Carpe diem. Seize the day, boys."', 'Døde Digtere Selskab (Dead Poets Society)', { subtype: 'Citater', points: 400 }),
  q('open', H, 'Hvilken film er citatet fra? "Fasten your seatbelts, it\'s going to be a bumpy night."', 'Alt om Eva (All About Eve)', { subtype: 'Citater', points: 500 }),

  // Emojis
  q('open', E, 'Hvilken film er det? 🦁👑🌅', 'Løvernes Konge (The Lion King)', { subtype: 'Emojis', points: 100 }),
  q('open', E, 'Hvilken film er det? 🚢🧊💔', 'Titanic', { subtype: 'Emojis', points: 200 }),
  q('open', M, 'Hvilken film er det? 🦈🏖️🎶', 'Dødens Gab (Jaws)', { subtype: 'Emojis', points: 300 }),
  q('open', M, 'Hvilken film er det? 🧙‍♂️💍🌋', 'Ringenes Herre (The Lord of the Rings)', { subtype: 'Emojis', points: 400 }),
  q('open', H, 'Hvilken film er det? 🧞🪔🐒', 'Aladdin', { subtype: 'Emojis', points: 500 }),

  // Beskrivelse
  q('open', E, 'Hvilken film handler om en lille robot, der samler affald på en øde planet og bliver forelsket i en robot, der leder efter tegn på liv?', 'WALL·E', { subtype: 'Beskrivelse', points: 100 }),
  q('open', E, 'Hvilken film handler om en otteårig dreng, der bliver glemt hjemme alene i juleferien og må forsvare huset mod to indbrydere?', 'Alene hjemme (Home Alone)', { subtype: 'Beskrivelse', points: 200 }),
  q('open', M, 'Hvilken film handler om en mand, der vågner op samme dag igen og igen i en lille by i Pennsylvania?', 'En ny dag truer (Groundhog Day)', { subtype: 'Beskrivelse', points: 300 }),
  q('open', H, 'Hvilken film handler om en gruppe tyve, der bryder ind i folks drømme for at plante en idé, og hvor en snurretop afslører, om man er vågen?', 'Inception', { subtype: 'Beskrivelse', points: 400 }),
  q('open', H, 'Hvilken film handler om en mand, der fødes som et gammelt menneske og bliver yngre med årene?', 'Den mærkelige historie om Benjamin Button (The Curious Case of Benjamin Button)', { subtype: 'Beskrivelse', points: 500 }),

  // Skuespillere
  q('open', E, 'Hvilken skuespiller spillede Jack i Titanic?', 'Leonardo DiCaprio', { subtype: 'Skuespillere', points: 100 }),
  q('open', E, 'Hvem spillede Neo i The Matrix?', 'Keanu Reeves', { subtype: 'Skuespillere', points: 200 }),
  q('open', M, 'Hvem spillede Joker i The Dark Knight (2008)?', 'Heath Ledger', { subtype: 'Skuespillere', points: 300 }),
  q('open', M, 'Hvem spillede Tyler Durden i Fight Club?', 'Brad Pitt', { subtype: 'Skuespillere', points: 400 }),
  q('open', H, 'Hvilken skuespiller spillede J. Robert Oppenheimer i Christopher Nolans film fra 2023?', 'Cillian Murphy', { subtype: 'Skuespillere', points: 500 }),

  // Dansk film
  q('open', E, 'Hvilken dansk film fra 2005 har Mads Mikkelsen som præsten Ivan?', 'Adams æbler', { subtype: 'Dansk film', points: 100 }),
  q('open', E, 'Hvem spillede Egon Olsen i Olsen-banden?', 'Ove Sprogøe', { subtype: 'Dansk film', points: 200 }),
  q('open', M, 'Hvilken dansk film vandt Oscar for bedste udenlandske film i 1988?', 'Babettes gæstebud', { subtype: 'Dansk film', points: 300 }),
  q('open', H, 'Hvem instruerede Festen (1998)?', 'Thomas Vinterberg', { subtype: 'Dansk film', points: 400 }),
  q('open', H, 'Hvilken dansk komedie fra 2011 handler om et klassemøde?', 'Klassefesten', { subtype: 'Dansk film', points: 500 }),

  // Filmklip: klippet vælges i menuen Klip-valg (start og slut)
  q('open', M, 'Hvilken film er klippet fra?', "Scary Movie", { subtype: 'Filmklip', points: 400 }),
  q('open', M, 'Hvilken film er klippet fra?', "Daddy's Home", { subtype: 'Filmklip', points: 500 }),
  q('open', M, 'Hvilken film er klippet fra?', "Ærlighed ved Første Hik", { subtype: 'Filmklip', points: 200 }),
  q('open', M, 'Hvilken film er klippet fra?', "James Bond: No Time to Die", { subtype: 'Filmklip', points: 300 }),
  q('open', M, 'Hvilken film er klippet fra?', "Adams æbler", { subtype: 'Filmklip', points: 100 }),
];

// Filmklip: YouTube-links og klippets start og slut (sekunder). Så de følger med i et nyt spil.
const CLIPS: Record<string, { src: string; start: number; end: number }> = {
  'fjp-026': { src: 'https://www.youtube.com/watch?v=d4y0GlZEikQ', start: 81.8, end: 105.3 },
  'fjp-027': { src: 'https://www.youtube.com/watch?v=juIpbNu-3L8', start: 175, end: 213.4 },
  'fjp-028': { src: 'https://www.youtube.com/watch?v=Ki3eC6FjAOI', start: 0, end: 2 },
  'fjp-029': { src: 'https://www.youtube.com/watch?v=nM_KQNNe-E4', start: 308.1, end: 327.3 },
  'fjp-030': { src: 'https://www.youtube.com/watch?v=MPFNRyADpN4', start: 9, end: 26 },
};
for (const x of FILMJEOPARDY) {
  const c = CLIPS[x.id];
  if (c) x.media = { kind: 'youtube', src: c.src, start: c.start, end: c.end };
}
