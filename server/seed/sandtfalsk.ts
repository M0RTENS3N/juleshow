import { maker, E, M, H, type D } from './util';

const q = maker('sandtfalsk');
const tf = (d: D, subtype: string, statement: string, isTrue: boolean, explanation: string) =>
  q('truefalse', d, statement, isTrue ? 'Sandt' : 'Falsk', { subtype, options: ['Sandt', 'Falsk'], explanation });

export const SANDTFALSK = [
  tf(E, 'Dyr', 'En blæksprutte har tre hjerter.', true, 'To pumper blod til gællerne, ét til resten af kroppen. Og blodet er blåt!'),
  tf(M, 'Dyr', 'Isbjørne har hvid hud under pelsen.', false, 'Huden er sort – og hårene er faktisk gennemsigtige.'),
  tf(M, 'Dyr', 'Wombatter laver terningformede efterladenskaber.', true, 'Ja, firkantede lorte. Så triller de ikke væk fra territoriet.'),
  tf(E, 'Dyr', 'Guldfisk har en hukommelse på kun tre sekunder.', false, 'En myte! Guldfisk kan huske ting i flere måneder.'),
  tf(M, 'Dyr', 'Flamingoer er lyserøde, fordi de spiser rejer og alger.', true, 'Farvestoffer i maden gør dem lyserøde. Ellers ville de være gråhvide.'),
  tf(M, 'Dyr', 'Hajer har ingen knogler.', true, 'Deres skelet består af brusk – ligesom dine ører.'),
  tf(E, 'Dyr', 'Strudse stikker hovedet i sandet, når de er bange.', false, 'En myte. De lægger sig fladt ned – det ser bare sådan ud på afstand.'),
  tf(M, 'Historie', 'Kleopatra levede tættere på månelandingen end på opførelsen af den store pyramide i Giza.', true, 'Pyramiden blev bygget ca. 2560 f.Kr., Kleopatra døde 30 f.Kr. – og månelandingen var i 1969.'),
  tf(H, 'Historie', 'Oxford Universitet er ældre end Aztekerriget.', true, 'Der blev undervist i Oxford fra ca. 1096. Tenochtitlán blev grundlagt i 1325.'),
  tf(M, 'Historie', 'Vikingerne havde horn på hjelmene.', false, 'Det er en opfindelse fra 1800-tallets operaer og malerier.'),
  tf(H, 'Historie', 'Napoleon var usædvanligt lav.', false, 'Han var ca. 169 cm – helt normalt for tiden. Myten skyldes bl.a. forskel på franske og engelske tommer.'),
  tf(M, 'Historie', 'Hundredårskrigen varede 100 år.', false, 'Den varede 116 år, fra 1337 til 1453.'),
  tf(E, 'Verdensrekorder', 'Den Kinesiske Mur kan ses med det blotte øje fra Månen.', false, 'Den er alt for smal. Selv fra lav jordbane er det næsten umuligt.'),
  tf(M, 'Verdensrekorder', 'Verdens korteste krig varede under en time.', true, 'Krigen mellem Storbritannien og Zanzibar i 1896 varede ca. 38–45 minutter.'),
  tf(H, 'Verdensrekorder', 'Sverige er det land i verden med flest øer.', true, 'Med over 260.000 øer. Danmark har "kun" ca. 1.400.'),
  tf(M, 'Absurd viden', 'Bananer er bær, men jordbær er ikke.', true, 'Botanisk set er bananen et bær. Jordbærret er en "falsk frugt".'),
  tf(E, 'Absurd viden', 'Honning kan holde sig i tusindvis af år.', true, 'Man har fundet spiselig honning i egyptiske grave.'),
  tf(M, 'Absurd viden', 'En dag på Venus er længere end et år på Venus.', true, 'Venus roterer så langsomt, at én rotation tager længere tid end en tur rundt om Solen.'),
  tf(M, 'Absurd viden', 'Eiffeltårnet bliver højere om sommeren.', true, 'Metallet udvider sig i varmen – op til ca. 15 cm.'),
  tf(E, 'Absurd viden', 'Lyn rammer aldrig samme sted to gange.', false, 'Empire State Building rammes omkring 20–25 gange om året.'),
  tf(H, 'Absurd viden', 'Det er umuligt at slikke sig selv på albuen.', false, 'Svært for de fleste – men nogle få mennesker kan faktisk godt. Prøv bare!'),
  tf(M, 'Popkultur', 'Mario fra Super Mario hed oprindeligt "Jumpman".', true, 'I Donkey Kong (1981) hed han Jumpman.'),
  tf(E, 'Popkultur', 'Minecraft er verdens bedst sælgende videospil.', true, 'Med over 300 millioner solgte eksemplarer.'),
  tf(M, 'Popkultur', 'Pikachu er en Pokémon af typen Elektrisk.', true, 'Pika-pika! Den er Electric-type.'),
  tf(H, 'Popkultur', 'Darth Vader siger "Luke, I am your father" i Star Wars.', false, 'Han siger: "No, I am your father."'),
  tf(M, 'Jul', 'Coca-Cola opfandt julemandens røde dragt.', false, 'Julemanden blev tegnet i rødt længe før Coca-Colas reklamer i 1930\'erne – men de gjorde den berømt.'),
  tf(E, 'Jul', 'Det første julemærke blev udgivet i Danmark.', true, 'I 1904 – idéen kom fra postmester Einar Holbøll.'),
  tf(M, 'Jul', 'Rudolf med den røde tud er et af julemandens oprindelige rensdyr fra digtet fra 1823.', false, 'Rudolf blev opfundet i 1939 til en reklame for varehuset Montgomery Ward.'),
  tf(H, 'Jul', '"Jingle Bells" var den første sang, der blev spillet i rummet.', true, 'Astronauterne på Gemini 6 spillede den på mundharmonika og bjælder i 1965.'),
  tf(M, 'Jul', 'I Tyskland gemmer man traditionelt en sylteagurk i juletræet.', false, 'Den såkaldte "Weihnachtsgurke" er mest en amerikansk myte – de fleste tyskere har aldrig hørt om den.'),
  tf(E, 'Jul', 'Grinchen er grøn.', true, 'I dag i hvert fald – i Dr. Seuss’ bog fra 1957 var han tegnet i sort/hvidt med lidt rødt og lyserødt.'),
];
