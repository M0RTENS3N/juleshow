import { maker, E, M, H } from './util';

// Året der Gak: syv kategorier med 100–500 point. Blanding af kedelige spørgsmål, vi burde kunne, og lidt sjov.
const q = maker('gak');

export const GAK = [
  // Politik
  q('open', E, 'Hvem er Danmarks statsminister?', 'Mette Frederiksen', { subtype: 'Politik', points: 100 }),
  q('open', E, 'Hvem blev Danmarks første kvindelige statsminister i 2011?', 'Helle Thorning-Schmidt', { subtype: 'Politik', points: 200 }),
  q('open', M, 'Hvilken dato blev folketingsvalget i 2026 afholdt?', '24. marts 2026', { subtype: 'Politik', points: 300 }),
  q('open', M, 'Hvilke fire partier danner regeringen, der tiltrådte 3. juni 2026?', 'Socialdemokratiet, SF, Moderaterne og Radikale Venstre', { subtype: 'Politik', points: 400 }),
  q('open', H, 'Socialdemokratiet fik sit dårligste valgresultat siden hvilket år?', '1903', { subtype: 'Politik', points: 500 }),

  // Skandaler
  q('open', E, 'Hvilken amerikansk præsident gik af efter Watergate-skandalen?', 'Richard Nixon', { subtype: 'Skandaler', points: 100 }),
  q('open', E, 'Hvilket bilfirma stod bag dieselskandalen "Dieselgate" i 2015?', 'Volkswagen', { subtype: 'Skandaler', points: 200 }),
  q('open', M, 'Hvilken cykelrytter blev frataget sine Tour de France-sejre for doping?', 'Lance Armstrong', { subtype: 'Skandaler', points: 300 }),
  q('open', H, 'Hvilket sociale medie stod i centrum for Cambridge Analytica-skandalen i 2018?', 'Facebook', { subtype: 'Skandaler', points: 400 }),
  q('open', H, 'Hvilket amerikansk energiselskab krakkede i 2001 på grund af en regnskabsskandale?', 'Enron', { subtype: 'Skandaler', points: 500 }),

  // Sport
  q('open', E, 'Hvem vandt fodbold-VM 2026?', 'Spanien', { subtype: 'Sport', points: 100 }),
  q('open', E, 'Kvalificerede Danmark sig til fodbold-VM 2026?', 'Nej', { subtype: 'Sport', points: 200 }),
  q('open', M, 'Hvem vandt Tour de France 2026?', 'Tadej Pogačar', { subtype: 'Sport', points: 300 }),
  q('open', H, 'Hvilken dansker vandt den grønne sprinttrøje i Tour de France 2026?', 'Mads Pedersen', { subtype: 'Sport', points: 400 }),
  q('open', H, 'Hvilket år vandt Danmark EM i fodbold?', '1992', { subtype: 'Sport', points: 500 }),

  // Film
  q('open', E, 'Hvilken film vandt Oscar for bedste film i marts 2026?', 'One Battle After Another', { subtype: 'Film', points: 100 }),
  q('open', E, 'Hvilken dansk komedie var årets største biograffilm i 2026 indtil nu?', 'Klassefesten 4', { subtype: 'Film', points: 200 }),
  q('open', M, 'Hvem instruerede One Battle After Another?', 'Paul Thomas Anderson', { subtype: 'Film', points: 300 }),
  q('open', H, 'Hvilken film fik fire Oscars i 2026, heriblandt bedste mandlige hovedrolle?', 'Sinners', { subtype: 'Film', points: 400 }),
  q('open', H, 'Hvilken Pixar-film passerede 1 milliard dollar i biografen i 2026?', 'Toy Story 5', { subtype: 'Film', points: 500 }),

  // Kultur
  q('open', E, 'Hvem skrev eventyret "Den lille havfrue"?', 'H.C. Andersen', { subtype: 'Kultur', points: 100 }),
  q('open', E, 'Hvilket år åbnede Tivoli i København?', '1843', { subtype: 'Kultur', points: 200 }),
  q('open', M, 'Hvilket dansk firma har lavet klodser siden 1932?', 'LEGO', { subtype: 'Kultur', points: 300 }),
  q('open', H, 'I hvilken by ligger Louisiana Museum of Modern Art?', 'Humlebæk', { subtype: 'Kultur', points: 400 }),
  q('open', H, 'Hvem komponerede operaen "Maskarade"?', 'Carl Nielsen', { subtype: 'Kultur', points: 500 }),

  // Kendte
  q('open', E, 'Hvilken dansk skuespiller spillede skurken Le Chiffre i Casino Royale (2006)?', 'Mads Mikkelsen', { subtype: 'Kendte', points: 100 }),
  q('open', E, 'Hvilken dansk-født musiker er trommeslager i Metallica?', 'Lars Ulrich', { subtype: 'Kendte', points: 200 }),
  q('open', M, 'Hvilken dansk målmand var en del af Manchester United, da de vandt Champions League i 1999?', 'Peter Schmeichel', { subtype: 'Kendte', points: 300 }),
  q('open', H, 'Hvilken dansk tennisspiller vandt Australian Open i 2018?', 'Caroline Wozniacki', { subtype: 'Kendte', points: 400 }),
  q('open', H, 'Hvem spiller hovedrollen som statsminister i den danske serie Borgen?', 'Sidse Babett Knudsen', { subtype: 'Kendte', points: 500 }),

  // Verden
  q('open', E, 'Hvilket land har flest indbyggere?', 'Indien', { subtype: 'Verden', points: 100 }),
  q('open', E, 'Hvad er hovedstaden i Australien?', 'Canberra', { subtype: 'Verden', points: 200 }),
  q('open', M, 'Hvilket år faldt Berlinmuren?', '1989', { subtype: 'Verden', points: 300 }),
  q('open', H, 'Hvilket land har verdens længste kystlinje?', 'Canada', { subtype: 'Verden', points: 400 }),
  q('open', H, 'Hvilken by lå VM-finalen i fodbold 2026 i?', 'New York / New Jersey (MetLife Stadium)', { subtype: 'Verden', points: 500 }),
];
