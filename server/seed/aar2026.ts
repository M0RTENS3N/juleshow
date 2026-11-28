import { maker, E, M, H } from './util';

// 2026-jeopardy: fem kolonner (underkategorier) med 100–500 point pr. felt.
// Fakta er slået op i nyhedskilder i november 2026 (Folketingets valgresultat, DMGP, ESC, VM, Tour, Oscar, Grammy, Super Bowl, GTA VI).
const q = maker('aar2026');

export const AAR2026 = [
  // Dansk politik
  q('open', E, 'Hvem er statsminister efter folketingsvalget i marts 2026?', 'Mette Frederiksen', { subtype: 'Dansk politik', points: 100 }),
  q('open', E, 'Hvilket parti fik flest stemmer ved folketingsvalget den 24. marts 2026?', 'Socialdemokratiet', { subtype: 'Dansk politik', points: 200 }),
  q('open', M, 'Hvilken dato blev folketingsvalget i 2026 afholdt?', '24. marts 2026', { subtype: 'Dansk politik', points: 300 }),
  q('open', M, 'Hvilke fire partier dannede regeringen, der tiltrådte 3. juni 2026?', 'Socialdemokratiet, SF, Moderaterne og Radikale Venstre', { subtype: 'Dansk politik', points: 400 }),
  q('open', H, 'Socialdemokratiet fik sit dårligste valgresultat siden hvilket år?', '1903', { subtype: 'Dansk politik', points: 500 }),

  // Dansk musik & ESC
  q('open', E, 'Hvem vandt Dansk Melodi Grand Prix 2026?', 'Søren Torpegaard Lund', { subtype: 'Dansk musik & ESC', points: 100 }),
  q('open', E, 'Hvad hed Danmarks sang ved Eurovision 2026?', '"Før vi går hjem"', { subtype: 'Dansk musik & ESC', points: 200 }),
  q('open', M, 'Hvilken plads blev Danmarks bidrag ved Eurovision 2026?', '7. pladsen', { subtype: 'Dansk musik & ESC', points: 300 }),
  q('open', M, 'Hvilket land vandt Eurovision 2026 med sangen "Bangaranga"?', 'Bulgarien', { subtype: 'Dansk musik & ESC', points: 400 }),
  q('open', H, 'Hvilket land blev nummer to ved Eurovision 2026?', 'Israel', { subtype: 'Dansk musik & ESC', points: 500 }),

  // Sport
  q('open', E, 'Kvalificerede Danmark sig til VM i fodbold 2026?', 'Nej – Danmark tabte playoff-finalen til Tjekkiet', { subtype: 'Sport', points: 100 }),
  q('open', M, 'Hvilket hold vandt Super Bowl LX i februar 2026?', 'Seattle Seahawks', { subtype: 'Sport', points: 200 }),
  q('open', M, 'Hvem vandt Tour de France 2026?', 'Tadej Pogačar', { subtype: 'Sport', points: 300 }),
  q('open', H, 'Hvilken dansker vandt den grønne sprinttrøje i Tour de France 2026?', 'Mads Pedersen', { subtype: 'Sport', points: 400 }),
  q('open', H, 'Hvilket land vandt VM i fodbold 2026?', 'Spanien', { subtype: 'Sport', points: 500 }),

  // Film & serier
  q('open', E, 'Hvilken film vandt Oscar for bedste film i marts 2026?', 'One Battle After Another', { subtype: 'Film & serier', points: 100 }),
  q('open', E, 'Hvilken dansk komedie er årets største biograffilm i 2026 indtil nu?', 'Klassefesten 4', { subtype: 'Film & serier', points: 200 }),
  q('open', M, 'Hvem instruerede One Battle After Another?', 'Paul Thomas Anderson', { subtype: 'Film & serier', points: 300 }),
  q('open', H, 'Hvilken film fik fire Oscars, heriblandt bedste mandlige hovedrolle?', 'Sinners', { subtype: 'Film & serier', points: 400 }),
  q('open', H, 'Hvilken Pixar-film passerede 1 milliard dollar i biografen i 2026?', 'Toy Story 5', { subtype: 'Film & serier', points: 500 }),

  // Verden & gaming
  q('open', E, 'Hvilket spil skulle udkomme 19. november 2026?', 'Grand Theft Auto VI', { subtype: 'Verden & gaming', points: 100 }),
  q('open', E, 'Hvilket firma udgiver GTA-serien?', 'Rockstar Games', { subtype: 'Verden & gaming', points: 200 }),
  q('open', M, 'Til hvilke to platforme kom GTA VI først?', 'PlayStation 5 og Xbox Series X|S', { subtype: 'Verden & gaming', points: 300 }),
  q('open', M, 'Hvilken dato blev VM-finalen i fodbold 2026 spillet?', '19. juli 2026', { subtype: 'Verden & gaming', points: 400 }),
  q('open', H, 'Til hvilken dato blev GTA VI udskudt i november 2025?', '19. november 2026', { subtype: 'Verden & gaming', points: 500 }),
];
