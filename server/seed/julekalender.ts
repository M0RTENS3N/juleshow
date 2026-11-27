import { maker, keep, E, M, H } from './util';

// Julekalendere 2008–2016. Årstal og kanaler er tjekket mod lex.dk/tv-julekalender.
// Sange og klip (fx titelmelodier fra YouTube) kan tilføjes i spørgsmålseditoren.
const q = maker('julekalender');

export const JULEKALENDER = keep([
  q('mc', E, 'Hvilken julekalender sendte TV 2 for børn i 2008?', 'Mikkel og Guldkortet', { subtype: '2008', options: ['Mikkel og Guldkortet', 'Pagten', 'Juleønsket', 'Tidsrejsen'] }),
  q('mc', M, 'Hvilket år sendte DR1 "Pagten" for første gang?', '2009', { subtype: 'Årstal', options: ['2007', '2009', '2011', '2013'], explanation: 'Den blev genudsendt på DR1 i 2013.' }),
  q('mc', M, 'Hvilken kanal sendte "Ludvig og Julemanden" i 2011?', 'TV 2', { subtype: 'Kanal', options: ['DR1', 'TV 2', 'DR Ramasjang', 'Kanal 5'], explanation: 'Den blev genudsendt på TV 2 i 2016.' }),
  q('mc', E, 'Hvad hed DR1\'s julekalender i 2014?', 'Tidsrejsen', { subtype: '2014', options: ['Tidsrejsen', 'Julestjerner', 'Den Anden Verden', 'Sebastians Jul'] }),
  q('mc', M, 'Hvad hed TV 2\'s nye julekalender i 2013?', 'Tvillingerne og Julemanden', { subtype: '2013', options: ['Tvillingerne og Julemanden', 'Ludvig og Julemanden', 'Juleønsket', 'Mikkel og Guldkortet'] }),
  q('mc', M, 'Hvad hed TV 2\'s julekalender i 2015?', 'Juleønsket', { subtype: '2015', options: ['Juleønsket', 'Julestjerner', 'Pagten', 'Hotel Krølle på halen'] }),
  q('mc', M, 'Hvilken DR1-julekalender havde premiere i 2016?', 'Den Anden Verden', { subtype: '2016', options: ['Den Anden Verden', 'Tidsrejsen', 'Absalons Hemmelighed', 'Nissebanden i Grønland'] }),
  q('mc', H, 'Hvad hed DR1\'s nye julekalender i 2012?', 'Julestjerner', { subtype: '2012', options: ['Julestjerner', 'Jul i Svinget', 'Sebastians Jul', 'Pagten'] }),
  q('mc', H, 'Hvilken DR1-julekalender havde premiere i 2010?', 'Sebastians Jul', { subtype: '2010', options: ['Sebastians Jul', 'Julestjerner', 'Den Anden Verden', 'Jul på Slottet'] }),
  q('mc', H, 'Hvilken julekalender sendte DR Ramasjang i 2011?', 'Hotel Krølle på halen', { subtype: 'Kanal', options: ['Hotel Krølle på halen', 'Jullerup Færgeby', 'Bamses Julerejse', 'Piratskatten'] }),
  q('open', H, 'Hvilken sanger var vært i DR Ultras julekalendere "JULTRA" i 2014–2016?', 'Bubber', { subtype: 'DR Ultra', explanation: 'JULTRA: Sofie og Bubbers Jul (2014) og JULTRA: Bubbers Juleshow (2015).' }),
  q('mc', M, 'Kom "Pagten" før eller efter "Tidsrejsen"?', 'Før', { subtype: 'Før eller efter', options: ['Før', 'Efter'], explanation: 'Pagten: 2009 – Tidsrejsen: 2014.' }),
  q('mc', M, 'Kom "Mikkel og Guldkortet" før eller efter "Ludvig og Julemanden"?', 'Før', { subtype: 'Før eller efter', options: ['Før', 'Efter'], explanation: 'Mikkel og Guldkortet: 2008 – Ludvig og Julemanden: 2011.' }),
  q('mc', H, 'Kom "Juleønsket" før eller efter "Tvillingerne og Julemanden"?', 'Efter', { subtype: 'Før eller efter', options: ['Før', 'Efter'], explanation: 'Tvillingerne og Julemanden: 2013 – Juleønsket: 2015.' }),
  q('mc', M, 'Hvilken "voksenkalender" fra 1991 genudsendte TV 2 i 2008, 2010, 2011, 2012 og 2013?', 'The Julekalender', { subtype: 'Klassikere', options: ['The Julekalender', 'Jul på Vesterbro', 'Andersens Julehemmelighed', 'Jul i den gamle trædemølle'] }),
  q('mc', H, 'Hvilken nissebande-julekalender blev genudsendt på DR1 i 2011 – men blev sendt første gang i 1989?', 'Nissebanden i Grønland', { subtype: 'Klassikere', options: ['Nissebanden i Grønland', 'Nissernes Ø', 'Jul i Gammelby', 'Jullerup Færgeby'] }),
  q('mc', H, 'Hvilken julekalender sendte TV 2 i 2014 som genudsendelse – oprindeligt fra 1997?', 'Alletiders Julemand', { subtype: 'Klassikere', options: ['Alletiders Julemand', 'Alletiders Jul', 'Jesus & Josefine', 'Jul i Valhal'] }),
  q('mc', M, 'Hvilken DR1-julekalender fra 2006 blev genudsendt både i 2010 og 2015?', 'Absalons Hemmelighed', { subtype: 'Klassikere', options: ['Absalons Hemmelighed', 'Pagten', 'Jul i Valhal', 'Nissernes Ø'] }),
  q('mc', H, 'Hvilken voksenkalender havde premiere på DR2 i 2012?', 'Jul i Kommunen', { subtype: 'Voksen', options: ['Jul i Kommunen', 'Hjælp, det er jul', 'Steno og Stilling', 'Yallahrup Færgeby'] }),
  q('mc', H, 'Hvilken julekalender sendte Kanal 5 i 2010?', 'Den Unge Fleksnes', { subtype: 'Kanal', options: ['Den Unge Fleksnes', 'Sebastians Jul', 'Piratskatten', 'Berthelsen på Caminoen'] }),
  q('open', M, 'Hvor mange låger har en klassisk tv-julekalender?', '24', { subtype: 'Jul', explanation: 'Én for hver dag fra 1. til 24. december.' }),
  q('mc', H, 'Hvilken julekalender sendte DR Ultra i 2015 ved siden af JULTRA?', 'Piratskatten', { subtype: 'DR Ultra', options: ['Piratskatten', 'Hotel Krølle på halen', 'Julestjerner', 'Sebastians Jul'] }),
]);
