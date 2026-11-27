import { maker, E, M, H, type D } from './util';

// Individuelle buzzer- og drillerunder: kun personen, der trykker, må svare.
const q = maker('udfordring');
const c = (d: D, subtype: string, question: string, answer: string, extra = {}) =>
  q('challenge', d, question, answer, { subtype, seconds: 10, ...extra });

export const UDFORDRING = [
  c(E, 'Tænk hurtigt', 'Nævn fem ting, der hører julen til!', 'Fx juletræ, nisse, gaver, risalamande, sne'),
  c(E, 'Tænk hurtigt', 'Nævn tre bilmærker!', 'Fx Ford, Audi, Kia', { seconds: 5 }),
  c(E, 'Tænk hurtigt', 'Nævn fem lande!', 'Fx Danmark, Norge, Japan, Peru, Kenya'),
  c(M, 'Tænk hurtigt', 'Nævn fire julefilm!', 'Fx Elf, Alene hjemme, Grinchen, Love Actually'),
  c(M, 'Tænk hurtigt', 'Nævn fem Pokémon!', 'Fx Pikachu, Charmander, Bulbasaur, Squirtle, Eevee'),
  c(M, 'Tænk hurtigt', 'Nævn fem fodboldklubber!', 'Fx FCK, Brøndby, Real Madrid, Liverpool, Bayern München'),
  c(E, 'Ingen må grine', 'Quizmaster læser højt med dyb, alvorlig stemme: "Jeg er en lille kartoffel, og jeg drømmer om at blive pommes frites." Hold masken i 10 sekunder!', 'Point, hvis spilleren ikke griner'),
  c(E, 'Ingen må grine', 'Se quizmaster dybt i øjnene i 10 sekunder, mens quizmaster laver sin bedste nisse-imitation.', 'Point, hvis spilleren ikke griner'),
  c(M, 'Ingen må grine', 'Sig "Jeg elsker risalamande" fem gange med den mest seriøse nyhedsoplæser-stemme – uden at grine.', 'Point, hvis spilleren holder masken'),
  c(M, 'Ingen må grine', 'Holdkammeraterne må prøve at få dig til at grine i 10 sekunder (uden at røre dig).', 'Point, hvis spilleren holder masken'),
  c(M, 'Tabu', 'Forklar ordet: JULEMAND', 'Holdet skal gætte ordet', { forbidden: ['Jul', 'Gaver', 'Skæg', 'Rød', 'Nordpolen'], seconds: 30 }),
  c(M, 'Tabu', 'Forklar ordet: RISALAMANDE', 'Holdet skal gætte ordet', { forbidden: ['Ris', 'Mandel', 'Kirsebær', 'Dessert', 'Juleaften'], seconds: 30 }),
  c(H, 'Tabu', 'Forklar ordet: MINECRAFT', 'Holdet skal gætte ordet', { forbidden: ['Spil', 'Firkant', 'Creeper', 'Blokke', 'Bygge'], seconds: 30 }),
  c(H, 'Tabu', 'Forklar ordet: SNEMAND', 'Holdet skal gætte ordet', { forbidden: ['Sne', 'Gulerod', 'Vinter', 'Hvid', 'Kugle'], seconds: 30 }),
  c(M, 'Tabu', 'Forklar ordet: YOUTUBE', 'Holdet skal gætte ordet', { forbidden: ['Video', 'Internet', 'Google', 'Kanal', 'Abonnere'], seconds: 30 }),
  c(H, 'Tabu', 'Forklar ordet: KALENDERLYS', 'Holdet skal gætte ordet', { forbidden: ['December', 'Brænde', 'Tal', 'Stearin', 'Dag'], seconds: 30 }),
  c(E, 'Kategori-kaos', 'Nævn tre ting, der er røde!', 'Fx brandbil, jordbær, julemandens dragt', { seconds: 5 }),
  c(M, 'Kategori-kaos', 'Nævn tre ting, man kan finde i et køleskab!', 'Fx mælk, smør, ost', { seconds: 5 }),
  c(M, 'Kategori-kaos', 'Nævn tre dyr, der starter med K!', 'Fx kat, ko, kanin, krokodille', { seconds: 5 }),
  c(H, 'Kategori-kaos', 'Nævn tre ting, der er kolde og IKKE sne eller is!', 'Fx køleskab, Grønland, sodavand fra køleskabet', { seconds: 5 }),
  c(M, 'Kategori-kaos', 'Nævn tre YouTubere!', 'Fx MrBeast, PewDiePie, Mark Rober', { seconds: 5 }),
  c(E, 'Hurtige tal', 'Hvad er 12 × 12?', '144', { seconds: 5 }),
  c(M, 'Hurtige tal', 'Hvad er 17 + 26?', '43', { seconds: 5 }),
  c(M, 'Hurtige tal', 'Hvor mange dage er der i alt i november og december?', '61', { seconds: 5 }),
  c(H, 'Hurtige tal', 'Hvad er 25 % af 360?', '90', { seconds: 5 }),
  c(H, 'Hurtige tal', 'Gæt et tal: Hvor mange julekalenderlåger er der fra 1. december til juleaften?', '24', { seconds: 5 }),
];
