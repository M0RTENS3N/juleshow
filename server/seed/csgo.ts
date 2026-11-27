import { maker, E, M, H } from './util';

// Kun Counter-Strike: Global Offensive (2012–2023). Intet om CS2.
const q = maker('csgo');

export const CSGO = [
  // Maps
  q('mc', E, 'På hvilket map finder man callouten "Banana"?', 'Inferno', { subtype: 'Gæt mappet', options: ['Dust II', 'Inferno', 'Mirage', 'Train'] }),
  q('open', M, 'Gæt mappet: "Long A", "Catwalk", "Xbox" og "Goose".', 'Dust II', { subtype: 'Gæt mappet' }),
  q('open', M, 'Gæt mappet: "Monster", "Connector", "Heaven" og en kanal med vand.', 'Overpass', { subtype: 'Gæt mappet' }),
  q('open', M, 'Gæt mappet: "Outside", "Hut", "Ramp", "Vents" og "Secret". Bombestederne ligger oven på hinanden.', 'Nuke', { subtype: 'Gæt mappet' }),
  q('open', M, 'Gæt mappet: "Palace", "Jungle", "Connector", "Window" og "Ninja".', 'Mirage', { subtype: 'Gæt mappet' }),
  q('open', H, 'Gæt mappet: "Squeaky", "Checkers", "Sun Room" og "Highway".', 'Cache', { subtype: 'Gæt mappet' }),
  q('open', H, 'Gæt mappet: "Ivy", "Popdog" og en masse togvogne.', 'Train', { subtype: 'Gæt mappet' }),
  q('mc', M, 'Hvilket af disse maps er et hostage-map (redning af gidsler)?', 'Office', { subtype: 'Maps', options: ['Office', 'Cobblestone', 'Vertigo', 'Overpass'] }),
  q('mc', H, 'Hvilket map hører den berømte AWP-skin "Dragon Lore" til (Souvenir-kollektion)?', 'Cobblestone', { subtype: 'Maps', options: ['Dust II', 'Cobblestone', 'Inferno', 'Cache'] }),
  q('mc', M, 'Hvilket populært map blev genudgivet i en helt ny, renoveret udgave i oktober 2017?', 'Dust II', { subtype: 'Gamle versioner', options: ['Nuke', 'Dust II', 'Mirage', 'Train'] }),

  // Våben og priser
  q('mc', E, 'Hvad koster en AK-47 i CS:GO?', '$2700', { subtype: 'Våbenpriser', options: ['$2500', '$2700', '$3100', '$3500'] }),
  q('mc', E, 'Hvad koster en AWP i CS:GO?', '$4750', { subtype: 'Våbenpriser', options: ['$4500', '$4750', '$5000', '$5500'] }),
  q('mc', M, 'Hvad koster en M4A4 i CS:GO?', '$3100', { subtype: 'Våbenpriser', options: ['$2900', '$3100', '$3300', '$2700'] }),
  q('mc', M, 'Hvad koster Kevlar + Hjelm?', '$1000', { subtype: 'Våbenpriser', options: ['$650', '$800', '$1000', '$1200'] }),
  q('mc', M, 'Hvor mange penge får du for et knivdrab i competitive?', '$1500', { subtype: 'Spilmekanik', options: ['$300', '$600', '$1000', '$1500'] }),
  q('mc', H, 'Hvor mange penge får du for et drab med AWP i competitive?', '$100', { subtype: 'Spilmekanik', options: ['$100', '$300', '$600', '$50'] }),
  q('mc', E, 'Hvad er det maksimale antal penge man kan have i CS:GO competitive?', '$16.000', { subtype: 'Spilmekanik', options: ['$10.000', '$12.000', '$16.000', '$20.000'] }),
  q('mc', M, 'Hvor lang tid tager det at desarmere bomben UDEN kit?', '10 sekunder', { subtype: 'Spilmekanik', options: ['5 sekunder', '7 sekunder', '10 sekunder', '15 sekunder'], explanation: 'Med defuse kit tager det kun 5 sekunder.' }),
  q('mc', M, 'Hvor mange sekunder går der fra bomben er plantet, til den springer (competitive)?', '40 sekunder', { subtype: 'Spilmekanik', options: ['30 sekunder', '35 sekunder', '40 sekunder', '45 sekunder'] }),
  q('mc', M, 'Hvor mange runder skulle man vinde for at vinde en almindelig competitive-kamp (MR15)?', '16', { subtype: 'Spilmekanik', options: ['13', '15', '16', '19'] }),
  q('open', E, 'Hvilken pistol starter Terroristerne med som standard?', 'Glock-18', { subtype: 'Våben' }),
  q('mc', M, 'Hvilket våben er T-sidens svar på CT-sidens FAMAS?', 'Galil AR', { subtype: 'Våben', options: ['Galil AR', 'SG 553', 'AUG', 'MAC-10'] }),
  q('mc', M, 'Hvilken revolver kom ind i spillet i december 2015 og var så overpowered, at den hurtigt blev nerfet?', 'R8 Revolver', { subtype: 'Gamle opdateringer', options: ['Desert Eagle', 'R8 Revolver', 'CZ75-Auto', 'Dual Berettas'] }),
  q('mc', E, 'Hvad hedder tasergeværet i CS:GO?', 'Zeus x27', { subtype: 'Våben', options: ['Taser 9000', 'Zeus x27', 'Shock-17', 'Volt'] }),
  q('mc', H, 'Hvilken M4A4-skin er den eneste "Contraband"-skin i spillet?', 'Howl', { subtype: 'Våben', options: ['Asiimov', 'Howl', 'Poseidon', 'Dragon King'] }),
  q('truefalse', E, 'Sandt eller falsk: Et AK-47-headshot dræber en modstander med fuld rustning og hjelm med ét skud.', 'Sandt', { subtype: 'Våben', options: ['Sandt', 'Falsk'] }),

  // Spillere
  q('open', E, 'Gæt spilleren: Ukrainsk AWP-geni, spillede for Natus Vincere, kåret som verdens bedste spiller af HLTV flere gange.', 's1mple (Oleksandr Kostyliev)', { subtype: 'Gæt spilleren' }),
  q('open', E, 'Gæt spilleren: Dansk AWP-stjerne fra Astralis, vandt fire Majors med holdet.', 'device (Nicolai Reedtz)', { subtype: 'Gæt spilleren' }),
  q('open', M, 'Gæt spilleren: Fransk superstjerne fra Team Vitality, vandt CS:GO\'s sidste Major i Paris 2023.', 'ZywOo (Mathieu Herbaut)', { subtype: 'Gæt spilleren' }),
  q('open', M, 'Gæt spilleren: Dansk in-game leader, kaldet "karrigan", førte FaZe Clan til Major-sejr i 2022. Hvad er hans rigtige navn?', 'Finn Andersen', { subtype: 'Gæt spilleren' }),
  q('open', M, 'Gæt spilleren: Svensk legende fra Fnatic, lavede den berygtede "boost" på Overpass mod LDLC ved DreamHack Winter 2014.', 'olofmeister (Olof Kajbjer)', { subtype: 'Gæt spilleren' }),
  q('mc', M, 'Hvilken spiller var den første til at vinde fem CS:GO Majors?', 'dupreeh', { subtype: 'Professionelle spillere', options: ['device', 'dupreeh', 'Xyp9x', 'gla1ve'], explanation: 'Fire med Astralis og den femte med Vitality i Paris 2023.' }),
  q('mc', H, 'Hvilket land kommer NiKo fra?', 'Bosnien-Hercegovina', { subtype: 'Professionelle spillere', options: ['Serbien', 'Kroatien', 'Bosnien-Hercegovina', 'Slovenien'] }),
  q('open', H, 'Hvilken brasiliansk spiller lavede en legendarisk hoppende AWP-double kill ved MLG Columbus 2016?', 'coldzera', { subtype: 'Kendte øjeblikke' }),
  q('mc', M, 'Hvilken brasiliansk spiller blev kaldt "The Godfather" af brasiliansk CS?', 'FalleN', { subtype: 'Professionelle spillere', options: ['fer', 'FalleN', 'TACO', 'fnx'] }),

  // Hold og Majors
  q('mc', E, 'Hvilket dansk hold vandt fire CS:GO Majors, heraf tre i træk?', 'Astralis', { subtype: 'Professionelle hold', options: ['Heroic', 'Astralis', 'North', 'MAD Lions'] }),
  q('mc', M, 'Hvem vandt den allerførste CS:GO Major, DreamHack Winter 2013?', 'Fnatic', { subtype: 'Major-turneringer', options: ['Ninjas in Pyjamas', 'Fnatic', 'Virtus.pro', 'Team LDLC'] }),
  q('mc', M, 'Hvilket hold vandt ELEAGUE Major Boston 2018 som det første nordamerikanske hold nogensinde?', 'Cloud9', { subtype: 'Major-turneringer', options: ['Team Liquid', 'Cloud9', 'Evil Geniuses', 'OpTic Gaming'], explanation: 'Finalen mod FaZe blev afgjort i dobbelt overtid på Inferno.' }),
  q('mc', M, 'Hvem vandt PGL Major Stockholm 2021 uden at tabe et eneste map?', 'Natus Vincere', { subtype: 'Major-turneringer', options: ['Natus Vincere', 'G2', 'Gambit', 'Heroic'] }),
  q('mc', M, 'Hvilket hold vandt CS:GO\'s allersidste Major, BLAST.tv Paris 2023?', 'Team Vitality', { subtype: 'Major-turneringer', options: ['Team Vitality', 'GamerLegion', 'FaZe Clan', 'Heroic'] }),
  q('mc', H, 'Hvilket hold vandt IEM Rio Major 2022 under et neutralt navn?', 'Outsiders', { subtype: 'Major-turneringer', options: ['Outsiders', 'Heroic', 'Natus Vincere', 'Cloud9'], explanation: 'Outsiders var Virtus.pro-holdet, der spillede under neutralt navn.' }),
  q('mc', H, 'Hvilket fransk hold vandt DreamHack Winter 2014?', 'Team LDLC', { subtype: 'Major-turneringer', options: ['Team EnVyUs', 'Team LDLC', 'Titan', 'G2'] }),
  q('mc', M, 'Hvilket polsk hold vandt EMS One Katowice 2014?', 'Virtus.pro', { subtype: 'Major-turneringer', options: ['Virtus.pro', 'Universal Soldiers', 'AGO', 'Kinguin'] }),
  q('open', H, 'Hvilket svensk hold startede CS:GO med en LAN-stime på 87 vundne maps i træk uden et eneste nederlag?', 'Ninjas in Pyjamas (NiP)', { subtype: 'Historiske kampe' }),
  q('mc', H, 'Hvilket hold vandt MLG Columbus 2016 – den første Major med en præmiepulje på 1 million dollars?', 'Luminosity Gaming', { subtype: 'Major-turneringer', options: ['SK Gaming', 'Luminosity Gaming', 'Natus Vincere', 'Astralis'] }),
  q('mc', H, 'Hvilket hold tabte finalen mod Astralis ved StarLadder Berlin Major 2019?', 'AVANGAR', { subtype: 'Major-turneringer', options: ['ENCE', 'AVANGAR', 'Natus Vincere', 'Team Liquid'] }),
  q('mc', M, 'Hvilket dansk hold tabte Major-finalen i både Stockholm 2021 og Rio 2022?', 'Heroic', { subtype: 'Professionelle hold', options: ['Astralis', 'Heroic', 'North', 'Copenhagen Flames'] }),
  q('open', M, 'Fnatic forfejtede en kamp ved DreamHack Winter 2014 efter et kontroversielt "boost". Hvilket hold spillede de imod?', 'Team LDLC', { subtype: 'Kendte øjeblikke' }),

  // Gamle versioner og opdateringer
  q('mc', M, 'Hvilket år udkom CS:GO?', '2012', { subtype: 'Gamle versioner', options: ['2010', '2011', '2012', '2014'] }),
  q('mc', M, 'Hvad hed opdateringen fra august 2013, der introducerede våbenskins?', 'The Arms Deal Update', { subtype: 'Gamle opdateringer', options: ['Operation Payback', 'The Arms Deal Update', 'Shattered Web', 'Panorama'] }),
  q('mc', H, 'Hvad hed CS:GO\'s battle royale-tilstand fra december 2018?', 'Danger Zone', { subtype: 'Gamle opdateringer', options: ['Danger Zone', 'Warzone', 'Blackout', 'Last Stand'] }),
  q('mc', M, 'Hvornår blev CS:GO gratis at spille (free-to-play)?', 'December 2018', { subtype: 'Gamle opdateringer', options: ['August 2014', 'December 2016', 'December 2018', 'Marts 2020'] }),
  q('mc', H, 'Hvad hed den allerførste CS:GO-operation (april 2013)?', 'Operation Payback', { subtype: 'Gamle opdateringer', options: ['Operation Bravo', 'Operation Payback', 'Operation Hydra', 'Operation Phoenix'] }),
  q('mc', M, 'Hvad hedder 2v2-spiltilstanden, der kom i 2017?', 'Wingman', { subtype: 'Gamle opdateringer', options: ['Duo', 'Wingman', 'Partners', 'Arms Race'] }),
  q('mc', H, 'Hvilket firma udviklede CS:GO sammen med Valve?', 'Hidden Path Entertainment', { subtype: 'Gamle versioner', options: ['Hidden Path Entertainment', 'Turtle Rock Studios', 'Gearbox', 'DICE'] }),
  q('truefalse', M, 'Sandt eller falsk: I CS:GO kunne man maksimalt bære to flashbangs ad gangen.', 'Sandt', { subtype: 'Spilmekanik', options: ['Sandt', 'Falsk'] }),
];
