import { maker, E, M, H, type D } from './util';

const q = maker('umulige');
const u = (d: D, question: string, answer: string, explanation: string, extra = {}) => q('open', d, question, answer, { explanation, ...extra });

export const UMULIGE = [
  u(M, 'Hvor mange hjerter har en blæksprutte?', '3', 'To gællehjerter og ét hovedhjerte.'),
  u(H, 'Hvor mange tænder har en snegl (cirka)?', 'Tusindvis – op til ca. 25.000 hos nogle arter', 'Tænderne sidder på en raspetunge (radula). Bonus til den, der siger "tusinder"!'),
  u(H, 'Hvilket dyr har tre øjenlåg?', 'Kamelen (tredje øjenlåg beskytter mod sand)', 'Mange dyr – bl.a. katte og fugle – har en blinkhinde, men kamelen er det klassiske svar. Godkend gerne andre korrekte dyr.'),
  u(M, 'Hvad er verdens korteste krig, og hvor længe varede den?', 'Krigen mellem Storbritannien og Zanzibar i 1896 – ca. 38–45 minutter', 'Bonus for "under en time" + Zanzibar.'),
  u(H, 'Hvor gammel kan en grønlandshaj blive?', 'Ca. 400 år (estimeret 272–512 år)', 'Det er det længstlevende hvirveldyr, vi kender.'),
  u(M, 'Hvad er Danmarks højeste naturlige punkt?', 'Møllehøj (170,86 m)', 'Yding Skovhøj er højere – men kun pga. en gravhøj bygget af mennesker.'),
  u(H, 'Hvor mange sekunder er der i et (ikke-skud)år?', '31.536.000', 'Bonuspoint, hvis man er inden for 1 million!'),
  u(M, 'Hvilket dyr er det eneste pattedyr, der ikke kan hoppe?', 'Elefanten', 'Den har altid mindst én fod på jorden.'),
  u(H, 'Hvor mange øjne har en bi?', '5', 'To store facetøjne og tre små punktøjne på toppen af hovedet.'),
  u(M, 'Hvor mange knogler har en voksen menneskekrop?', '206', 'En nyfødt baby har omkring 300 – mange vokser sammen.'),
  u(H, 'Hvor langt er der fra Jorden til Månen (cirka, i km)?', 'Ca. 384.400 km', 'Bonus, hvis man er inden for 20.000 km!'),
  u(M, 'Hvilken farve har en isbjørns hud?', 'Sort', 'Og pelsen er faktisk gennemsigtig.'),
  u(H, 'Hvilket land har flest tidszoner?', 'Frankrig (12)', 'Takket være oversøiske territorier. Rusland har 11 og USA 11.'),
  u(H, 'Hvor længe varede Hundredårskrigen?', '116 år (1337–1453)', 'Navnet lyver!'),
  u(M, 'Hvor mange ben har en hummer?', '10', 'Inklusive de to store klosaks-ben.'),
  u(H, 'Hvad er det eneste bogstav, der ikke findes i navnet på nogen amerikansk delstat?', 'Q', 'Tjek bare – ingen stater har et Q.'),
  u(M, 'Hvor mange point er en perfekt serie i bowling?', '300', '12 strikes i træk.'),
  u(H, 'Hvor gammelt er universet (cirka)?', 'Ca. 13,8 milliarder år', 'Bonus for at ramme mellem 13 og 14 milliarder år.'),
  u(H, 'Hvor mange forskellige mulige åbningstræk har hvid i skak?', '20', '16 bondetræk og 4 springertræk.'),
  u(M, 'Hvad er den eneste fødevare, der i praksis aldrig bliver for gammel?', 'Honning', 'Arkæologer har fundet spiselig honning i 3.000 år gamle egyptiske grave.'),
  u(H, 'Hvor mange hjerteslag kan en kolibris hjerte nå op på per minut?', 'Over 1.000 (op til ca. 1.200)', 'Bonus, hvis man rammer over 1.000.'),
  u(M, 'Hvilket organ kan vokse ud igen, hvis man fjerner en del af det?', 'Leveren', 'Den kan regenerere fra helt ned til ca. 25 % af sin størrelse.'),
  u(H, 'Hvad hedder frygten for lange ord?', 'Hippopotomonstrosesquippedaliofobi', 'Ja, det er ondt. Bonuspoint, hvis nogen kan udtale det.'),
  u(H, 'Hvor mange timer sover en koala i døgnet (cirka)?', 'Ca. 18–22 timer', 'Eukalyptusblade giver meget lidt energi.'),
  u(M, 'Hvor lang tid tager det sollys at nå Jorden?', 'Ca. 8 minutter og 20 sekunder', 'Bonus, hvis man rammer mellem 8 og 9 minutter.'),
];
