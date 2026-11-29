import { maker, E, M, H } from './util';

// Film-jeopardy: fem kolonner med 100–500 point.
// Klip-kolonnen har endnu ingen klip – tilføj YouTube-klip til felterne i spørgsmålseditoren (Medie → YouTube-klip).
const q = maker('filmjeopardy');

export const FILMJEOPARDY = [
  // Citater
  q('open', E, 'Hvilken film er citatet fra? "I\'ll be back."', 'Terminator', { subtype: 'Citater', points: 100 }),
  q('open', E, 'Hvilken film er citatet fra? "May the Force be with you."', 'Star Wars', { subtype: 'Citater', points: 200 }),
  q('open', M, 'Hvilken film er citatet fra? "Life is like a box of chocolates."', 'Forrest Gump', { subtype: 'Citater', points: 300 }),
  q('open', M, 'Hvilken film er citatet fra? "Houston, we have a problem."', 'Apollo 13', { subtype: 'Citater', points: 400 }),
  q('open', H, 'Hvilken film er citatet fra? "Why so serious?"', 'The Dark Knight', { subtype: 'Citater', points: 500 }),

  // Emojis
  q('open', E, 'Hvilken film er det? 🦁👑🌅', 'Løvernes Konge', { subtype: 'Emojis', points: 100 }),
  q('open', E, 'Hvilken film er det? 🚢🧊💔', 'Titanic', { subtype: 'Emojis', points: 200 }),
  q('open', M, 'Hvilken film er det? 🦈🏖️🎶', 'Dødens Gab (Jaws)', { subtype: 'Emojis', points: 300 }),
  q('open', M, 'Hvilken film er det? 🧸🚀🤠', 'Toy Story', { subtype: 'Emojis', points: 400 }),
  q('open', H, 'Hvilken film er det? 🦖🏝️🚙', 'Jurassic Park', { subtype: 'Emojis', points: 500 }),

  // Beskrivelse
  q('open', E, 'Hvilken film handler om legetøj, der bliver levende, når ingen ser?', 'Toy Story', { subtype: 'Beskrivelse', points: 100 }),
  q('open', M, 'En mand vågner op samme dag igen og igen i en lille by i Pennsylvania. Hvilken film?', 'En ny dag truer (Groundhog Day)', { subtype: 'Beskrivelse', points: 300 }),
  q('open', H, 'En gruppe tyve bryder ind i drømme for at plante en idé. Hvilken film?', 'Inception', { subtype: 'Beskrivelse', points: 400 }),
  q('open', H, 'To kongelige søstre, hvor den ene har iskræfter og kaster riget ud i evig vinter. Hvilken film?', 'Frost (Frozen)', { subtype: 'Beskrivelse', points: 500 }),

  // Skuespillere
  q('open', E, 'Hvilken skuespiller spillede Jack i Titanic?', 'Leonardo DiCaprio', { subtype: 'Skuespillere', points: 100 }),
  q('open', E, 'Hvem spillede Neo i The Matrix?', 'Keanu Reeves', { subtype: 'Skuespillere', points: 200 }),
  q('open', M, 'Hvem spillede Buddy i Elf?', 'Will Ferrell', { subtype: 'Skuespillere', points: 300 }),
  q('open', M, 'Hvem spillede Kevin i Alene hjemme?', 'Macaulay Culkin', { subtype: 'Skuespillere', points: 400 }),
  q('open', H, 'Hvilken skuespiller spillede Alex i A Clockwork Orange (1971)?', 'Malcolm McDowell', { subtype: 'Skuespillere', points: 500 }),

  // Filmklip (klip tilføjes i editoren)
  q('open', E, 'Hvilken film er klippet fra?', 'Titanic', { subtype: 'Filmklip', points: 100, media: { kind: 'youtube', src: 'https://www.youtube.com/watch?v=Kiz8svSUs10', start: 0, end: 25 } }),
  q('open', M, 'Hvilken film er klippet fra?', 'Terminator', { subtype: 'Filmklip', points: 200, media: { kind: 'youtube', src: 'https://www.youtube.com/watch?v=Lj5bciUc1G0', start: 0, end: 25 } }),
  q('open', M, 'Hvilken film er klippet fra?', 'Forrest Gump', { subtype: 'Filmklip', points: 300, media: { kind: 'youtube', src: 'https://www.youtube.com/watch?v=4pfFRYH4UPk', start: 0, end: 25 } }),
  q('open', H, 'Hvilken film er klippet fra?', 'Apollo 13', { subtype: 'Filmklip', points: 400, media: { kind: 'youtube', src: 'https://www.youtube.com/watch?v=YwG4F-16Tno', start: 0, end: 25 } }),
  q('open', H, 'Hvilken film er klippet fra?', 'Star Wars', { subtype: 'Filmklip', points: 500, media: { kind: 'youtube', src: 'https://www.youtube.com/watch?v=pOVnogzqkXw', start: 0, end: 25 } }),
  // Dansk film
  q('open', E, 'Hvilken dansk film fra 2005 har Mads Mikkelsen som præsten Ivan?', 'Adams æbler', { subtype: 'Dansk film', points: 100 }),
  q('open', E, 'Hvem spillede Egon Olsen i Olsen-banden?', 'Ove Sprogøe', { subtype: 'Dansk film', points: 200 }),
  q('open', M, 'Hvilken dansk film vandt Oscar for bedste udenlandske film i 1988?', 'Babettes gæstebud', { subtype: 'Dansk film', points: 300 }),
  q('open', H, 'Hvem instruerede Festen (1998)?', 'Thomas Vinterberg', { subtype: 'Dansk film', points: 400 }),
  q('open', H, 'Hvem instruerede Italiensk for begyndere (2000)?', 'Lone Scherfig', { subtype: 'Dansk film', points: 500 }),
  q('open', E, 'Hvilken film handler om en lille robot, der samler affald på en øde planet?', 'WALL·E', { subtype: 'Beskrivelse', points: 100 }),
  q('open', M, 'Hvilken animationsfilm handler om en rotte, der drømmer om at blive kok i Paris?', 'Ratatouille', { subtype: 'Beskrivelse', points: 200 }),
];
