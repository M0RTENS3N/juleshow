import { maker, E, M, H, REMOVED_SEED_IDS } from './util';

// Året der Gak: alle spørgsmål handler om 2026. Syv underkategorier med 100–500 point.
// Alle gamle spørgsmål (gak-001 til gak-035) er fjernet og erstattet af gak26-serien.
for (let i = 1; i <= 35; i++) REMOVED_SEED_IDS.push('gak-' + String(i).padStart(3, '0'));

const q = maker('gak', 'gak26');

export const GAK = [
  // Politik (dansk politik i 2026)
  q('open', E, 'Hvem er Danmarks statsminister i 2026?', 'Mette Frederiksen', { subtype: 'Politik', points: 100 }),
  q('open', E, 'I hvilken måned tiltrådte regeringen Mette Frederiksen III?', 'Juni 2026', { subtype: 'Politik', points: 200 }),
  q('open', M, 'Hvor mange ministre havde regeringen Mette Frederiksen III ved dannelsen?', '21', { subtype: 'Politik', points: 300 }),
  q('open', M, 'Hvor mange mandater fik Socialdemokratiet ved folketingsvalget 24. marts 2026?', '38', { subtype: 'Politik', points: 400 }),
  q('open', H, 'Hvor mange gange indrømmede Alex Vanopslagh at have taget kokain?', 'En eller to gange', { subtype: 'Politik', points: 500 }),

  // Skandaler (skandalesager i 2026)
  q('open', E, 'Hvilken byrådspolitiker fra Gladsaxe trak sig i december 2026 efter en skandale?', 'Ricco Clausen', { subtype: 'Skandaler', points: 100 }),
  q('open', M, 'Hvor mange millioner kroner blev en Venstre-politiker fra Hillerød dømt for at hvidvaske?', '12 millioner', { subtype: 'Skandaler', points: 200 }),
  q('open', M, 'Hvor mange familier står med en ubeboelig bolig i boligskandalen, hvor undervisningsminister Magnus Heunicke er nævnt?', '172', { subtype: 'Skandaler', points: 300 }),
  q('open', H, 'Hvor mange dage gik der fra Nvidia fyrede Jensen Huang, til bestyrelsen genindsatte ham som CEO?', '11 dage', { subtype: 'Skandaler', points: 400 }),
  q('open', H, 'Hvilken dato blev Jensen Huang genindsat som CEO i Nvidia?', '23. november 2026', { subtype: 'Skandaler', points: 500 }),

  // Sport (sport i 2026)
  q('open', E, 'Hvem vandt VM i fodbold 2026?', 'Spanien', { subtype: 'Sport', points: 100 }),
  q('open', M, 'Hvilket land slog Danmark på straffespark i playoff-finalen til VM 2026?', 'Tjekkiet', { subtype: 'Sport', points: 200 }),
  q('open', M, 'Hvem vandt Tour de France 2026?', 'Tadej Pogačar', { subtype: 'Sport', points: 300 }),
  q('open', M, 'Hvor mange Tour de France-sejre har Tadej Pogačar nu?', '5', { subtype: 'Sport', points: 400 }),
  q('open', H, 'Hvilket land spillede Danmark mod, da Christian Eriksen besvimede på banen i juni 2026?', 'Ukraine', { subtype: 'Sport', points: 500 }),

  // Film (film i 2026)
  q('open', E, 'Hvilken film vandt Oscar for bedste film ved ceremonien i marts 2026?', 'One Battle After Another', { subtype: 'Film', points: 100 }),
  q('open', M, 'Hvilken film vandt bedste film ved Bodilprisen 2026?', 'Det andet offer', { subtype: 'Film', points: 200 }),
  q('open', M, 'Hvem instruerede One Battle After Another?', 'Paul Thomas Anderson', { subtype: 'Film', points: 300 }),
  q('open', M, 'Hvem vandt Oscar for bedste mandlige hovedrolle i 2026?', 'Michael B. Jordan', { subtype: 'Film', points: 400 }),
  q('open', H, 'Hvilken film handler om Niels, Andreas og Thomas, der laver en overraskelsesfest for Niels\' 50-års fødselsdag?', 'Klassefesten 4 (Venner for livet)', { subtype: 'Film', points: 500 }),

  // Kultur (kulturpriser i 2026)
  q('open', E, 'Hvem fik De Gyldne Laurbær i 2026?', 'Niels Krause-Kjær', { subtype: 'Kultur', points: 100 }),
  q('open', M, 'Hvem fik DR\'s romanpris i 2026?', 'Kim Fupz Aakeson', { subtype: 'Kultur', points: 200 }),
  q('open', M, 'Hvem vandt Wegner-prisen i 2026?', 'Hanne Vedel', { subtype: 'Kultur', points: 300 }),
  q('open', H, 'Hvor mange instruktører modtog Dreyer Prisen i 2026?', 'Fire', { subtype: 'Kultur', points: 400 }),
  q('open', H, 'Hvem fik Prins Henrik Prisen i 2026?', 'Pia Tafdrup', { subtype: 'Kultur', points: 500 }),

  // Kendte (kendte i 2026)
  q('open', E, 'Hvilken film med Mads Mikkelsen havde premiere i 2026 om to søskende på jagt efter røveripenge?', 'Den sidste viking', { subtype: 'Kendte', points: 100 }),
  q('open', E, 'Hvilken Martin Scorsese-film medvirker Mads Mikkelsen i?', 'What Happens at Night', { subtype: 'Kendte', points: 200 }),
  q('open', M, 'Hvem blev årets mandlige skuespiller ved SVEND Awards 2026?', 'Mads Mikkelsen', { subtype: 'Kendte', points: 300 }),
  q('open', M, 'Hvem vandt Robertprisen for bedste mandlige hovedrolle i 2026 for "Pigen med nålen"?', 'Besir Zeciri', { subtype: 'Kendte', points: 400 }),
  q('open', H, 'Hvem stopper som administrerende direktør for TV 2 i december 2026?', 'Anne Engdal Stig Christensen', { subtype: 'Kendte', points: 500 }),

  // Verden (verden i 2026)
  q('open', E, 'Hvor mange lande var værter for VM i fodbold 2026?', 'Tre (USA, Mexico og Canada)', { subtype: 'Verden', points: 100 }),
  q('open', E, 'Hvor blev VM-finalen i fodbold 2026 spillet?', 'MetLife Stadium i New Jersey', { subtype: 'Verden', points: 200 }),
  q('open', M, 'I hvilket land blev en supermarkedskæde bødelagt, efter at en viral video viste en kat i delikatesse-disken?', 'Georgien', { subtype: 'Verden', points: 300 }),
  q('open', M, 'Hvor mange hold deltog i VM i fodbold 2026?', '48', { subtype: 'Verden', points: 400 }),
  q('open', H, 'Hvilken dato startede VM i fodbold 2026?', '11. juni', { subtype: 'Verden', points: 500 }),
];
