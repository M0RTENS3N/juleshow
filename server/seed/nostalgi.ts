import { maker, keep, E, M, H } from './util';

const q = maker('nostalgi');

export const NOSTALGI = keep([
  // Disney Channel / Nickelodeon / Cartoon Network
  q('open', E, 'Hvad hedder Phineas og Ferbs næbdyr?', 'Perry (Agent P)', { subtype: 'Disney Channel', media: { kind: 'emoji', src: '🦆🕵️‍♂️' } }),
  q('mc', M, 'Hvad hedder den onde videnskabsmand i "Phineas og Ferb"?', 'Dr. Heinz Doofenshmirtz', { subtype: 'Disney Channel', options: ['Dr. Heinz Doofenshmirtz', 'Dr. Drakken', 'Professor Poopypants', 'Dr. Evil'] }),
  q.removed('mc', E, 'Hvad hedder Hannah Montana, når hun ikke er popstjerne?', 'Miley Stewart', { subtype: 'Disney Channel', options: ['Lilly Truscott', 'Miley Stewart', 'Alex Russo', 'Carly Shay'] }),
  q.removed('mc', M, 'Hvilken skuespiller spillede Alex Russo i "Magi på Waverly Place"?', 'Selena Gomez', { subtype: 'Disney Channel', options: ['Demi Lovato', 'Selena Gomez', 'Miley Cyrus', 'Debby Ryan'] }),
  q('mc', M, 'Hvad hedder hotellet, hvor Zack og Cody bor?', 'Tipton Hotel', { subtype: 'Disney Channel', options: ['Hotel Waverly', 'Tipton Hotel', 'Grand Budapest', 'Bayside Hotel'] }),
  q.removed('open', E, 'Hvad hedder de to hovedpersoner i "High School Musical"?', 'Troy og Gabriella', { subtype: 'Disney Channel' }),
  q('mc', E, 'Hvor bor SvampeBob Firkant?', 'I en ananas under havet', { subtype: 'Nickelodeon', options: ['I en kokosnød', 'I en ananas under havet', 'I et skib', 'Under en sten'] }),
  q('mc', M, 'Hvad hedder Timmys to gudforældre i "Fairly OddParents"?', 'Cosmo og Wanda', { subtype: 'Nickelodeon', options: ['Cosmo og Wanda', 'Jorgen og Poof', 'Tom og Jerry', 'Ed og Eddy'] }),
  q.removed('mc', H, 'Hvilken figur spillede Ariana Grande i Nickelodeon-serien "Victorious"?', 'Cat Valentine', { subtype: 'Nickelodeon', options: ['Tori Vega', 'Cat Valentine', 'Jade West', 'Sam Puckett'] }),
  q('open', E, 'Hvad hedder den sidste luftbetvinger i "Avatar: The Last Airbender"?', 'Aang', { subtype: 'Nickelodeon' }),
  q('mc', E, 'Hvad hedder den hund, der er bedste ven med Finn i "Adventure Time"?', 'Jake', { subtype: 'Cartoon Network', options: ['Jake', 'Courage', 'Scooby', 'Snoopy'] }),
  q('mc', E, 'Hvad hedder det ur, der kan forvandle Ben Tennyson til aliens?', 'Omnitrix', { subtype: 'Cartoon Network', options: ['Omnitrix', 'Ultratrix', 'Alienwatch', 'Plumber-uret'] }),

  // Spil og konsoller
  q('mc', E, 'Hvilket år udkom fuldversionen (1.0) af Minecraft?', '2011', { subtype: 'Gaming', options: ['2008', '2009', '2011', '2013'], explanation: 'Den første tidlige version kom i 2009, fuldversionen den 18. november 2011.' }),
  q('open', E, 'Hvad hedder den grønne Minecraft-figur, der sniger sig ind på dig og eksploderer?', 'Creeper', { subtype: 'Gaming', explanation: 'Fun fact: Creeperen opstod ved en fejl, da Notch prøvede at lave en gris.' }),
  q('open', E, 'Hvad hedder den gule Pokémon, som alle kender?', 'Pikachu', { subtype: 'Gaming', media: { kind: 'emoji', src: '⚡🐭' } }),
  q('open', E, 'Hvad hedder den blå pindsvinefigur fra SEGA?', 'Sonic', { subtype: 'Gaming', media: { kind: 'emoji', src: '🦔💨' } }),
  q('mc', M, 'Hvilket år udkom Roblox?', '2006', { subtype: 'Gaming', options: ['2004', '2006', '2010', '2012'] }),
  q('mc', M, 'Hvilken konsol udkom i 2006 og blev kendt for "Wii Sports" og bevægelsesstyring?', 'Nintendo Wii', { subtype: 'Gaming', options: ['Xbox 360', 'Nintendo Wii', 'PlayStation 3', 'GameCube'] }),
  q('mc', H, 'Hvilket land kommer mobilspillet "Subway Surfers" fra?', 'Danmark', { subtype: 'Apps', options: ['Sverige', 'Finland', 'Danmark', 'USA'], explanation: 'Det blev udviklet af de danske studier Kiloo og SYBO i 2012.' }),
  q('mc', M, 'Hvilket spil blev fjernet fra App Store af sin skaber i 2014, fordi det var for vanedannende?', 'Flappy Bird', { subtype: 'Apps', options: ['Angry Birds', 'Flappy Bird', 'Doodle Jump', 'Temple Run'] }),
  q('mc', M, 'Hvilket land kommer Angry Birds fra?', 'Finland', { subtype: 'Apps', options: ['Sverige', 'Finland', 'Japan', 'USA'] }),
  q('open', M, 'Hvad hed spillet på Nokia-telefonerne, hvor en streg spiste prikker og blev længere?', 'Snake', { subtype: 'Mobiltelefoner' }),
  q('mc', M, 'I hvilket år udkom Pokémon GO og fik alle til at gå rundt i parkerne?', '2016', { subtype: 'Apps', options: ['2014', '2015', '2016', '2018'] }),
  q('mc', M, 'Hvad hed det populære online-spil fra Disney, hvor man var en pingvin?', 'Club Penguin', { subtype: 'Gaming', options: ['Penguin World', 'Club Penguin', 'Toontown', 'Habbo'] }),
  q('mc', H, 'Hvem var på forsiden af FIFA 13 (globalt)?', 'Lionel Messi', { subtype: 'Gaming', options: ['Cristiano Ronaldo', 'Lionel Messi', 'Wayne Rooney', 'Kaká'] }),
  q('mc', M, 'Hvad hedder hovedpersonen i GTA: San Andreas?', 'CJ (Carl Johnson)', { subtype: 'Gaming', options: ['Tommy Vercetti', 'CJ (Carl Johnson)', 'Niko Bellic', 'Franklin'] }),
  q('mc', M, 'Hvilken LEGO-serie fra 2011 handler om ninjaer og Spinjitzu?', 'Ninjago', { subtype: 'LEGO', options: ['Bionicle', 'Ninjago', 'Hero Factory', 'Chima'] }),

  // Internet, memes og sociale medier
  q('mc', E, 'Hvad var Vine kendt for?', 'Videoer på maks. 6 sekunder', { subtype: 'Internettet', options: ['Billeder med filter', 'Videoer på maks. 6 sekunder', 'Livestreams', 'Beskeder der forsvinder'] }),
  q('mc', M, 'Hvilken app blev slået sammen med TikTok i 2018?', 'Musical.ly', { subtype: 'Internettet', options: ['Vine', 'Musical.ly', 'Dubsmash', 'Snapchat'] }),
  q('mc', E, 'Hvilken video var den første på YouTube med 1 milliard visninger?', 'Gangnam Style', { subtype: 'Internettet', options: ['Baby', 'Gangnam Style', 'Charlie Bit My Finger', 'Despacito'] }),
  q('mc', M, 'Hvad hedder den allerførste video på YouTube (2005)?', 'Me at the zoo', { subtype: 'Internettet', options: ['Me at the zoo', 'Hello World', 'Charlie Bit My Finger', 'First Video'] }),
  q('open', M, 'Hvilken udfordring fra 2014 gik ud på at hælde en spand iskoldt vand over hovedet?', 'Ice Bucket Challenge', { subtype: 'Trends' }),
  q('open', E, 'Hvad kaldte man det, når man narrede nogen til at se musikvideoen til "Never Gonna Give You Up"?', 'Rickroll', { subtype: 'Memes' }),
  q('mc', M, 'Hvad lavede den flyvende "Nyan Cat" bag sig?', 'En regnbue', { subtype: 'Memes', options: ['Stjerner', 'En regnbue', 'Ild', 'Bobler'] }),
  q('mc', H, 'Hvilket år lukkede MSN Messenger (Windows Live Messenger) for de fleste brugere?', '2013', { subtype: 'Internettet', options: ['2010', '2013', '2015', '2017'] }),
  q('open', E, 'Hvilket legetøj snurrede alle med i skolen i 2017 – indtil lærerne forbød det?', 'Fidget spinner', { subtype: 'Trends' }),
  q('open', M, 'Hvilken trend gik ud på at kaste en halvfyldt vandflaske, så den landede stående?', 'Bottle flip', { subtype: 'Trends' }),
  q('mc', M, 'Hvilken dans var en kæmpe trend i 2015–2016, hvor man gemmer ansigtet i albuen?', 'The Dab', { subtype: 'Trends', options: ['The Floss', 'The Dab', 'The Whip', 'Gangnam'] }),
  q('mc', M, 'Hvad var "Silly Bandz"?', 'Elastikarmbånd formet som dyr og ting', { subtype: 'Trends', options: ['Klistermærker', 'Elastikarmbånd formet som dyr og ting', 'Sutsko', 'Samlekort'] }),

  // Musik og Danmark
  q('mc', M, 'Hvem vandt Eurovision for Danmark i 2013?', 'Emmelie de Forest', { subtype: 'Popmusik', options: ['Emmelie de Forest', 'Anja Nissen', 'Rasmussen', 'Medina'] }),
  q.removed('open', E, 'Hvad hedder Justin Biebers store gennembrudshit fra 2010, hvor han synger "Baby, baby, baby, oh"?', 'Baby', { subtype: 'Popmusik' }),
  q('mc', M, 'Hvilken sang var VM-sangen i Sydafrika 2010?', 'Waka Waka (This Time for Africa)', { subtype: 'Popmusik', options: ['Waka Waka (This Time for Africa)', 'La La La', 'We Are One', 'Wavin\' Flag'] }),
  q('mc', M, 'Hvilket år gik DR Ramasjang i luften?', '2009', { subtype: 'Børneprogrammer', options: ['2005', '2009', '2012', '2014'] }),
  q('mc', E, 'Hvilket år kom den første iPhone?', '2007', { subtype: 'Mobiltelefoner', options: ['2005', '2007', '2009', '2010'] }),
  q('mc', H, 'Hvilken Nokia-model blev kendt som næsten umulig at ødelægge?', 'Nokia 3310', { subtype: 'Mobiltelefoner', options: ['Nokia 3310', 'Nokia N95', 'Nokia Lumia', 'Nokia 6230'] }),
  q('music', M, 'Hvem synger sangen? (Musikspørgsmål)', 'Party Rock Anthem – LMFAO', { subtype: 'Popmusik', songId: 'partyrock' }),
  q('music', M, 'Hvem synger sangen? (Musikspørgsmål)', 'Call Me Maybe – Carly Rae Jepsen', { subtype: 'Popmusik', songId: 'callmemaybe' }),
  q('music', E, 'Hvad hedder sangen? (Musikspørgsmål)', 'Gangnam Style – PSY', { subtype: 'Popmusik', songId: 'gangnam' }),
  // Drenge-nostalgi (tilføjet)
  q('mc', M, 'Hvad hedder Pokémon nr. 1 i den originale Pokédex?', 'Bulbasaur', { subtype: 'Gaming', options: ['Pikachu', 'Bulbasaur', 'Charmander', 'Mew'] }),
  q('mc', E, 'Hvad råbte man, når man sendte sin snurretop af sted i Beyblade?', '"Let it rip!"', { subtype: 'Legetøj', options: ['"Let it rip!"', '"Go go go!"', '"Spin to win!"', '"It\'s time to duel!"'] }),
  q('open', M, 'Hvad hedder det berømte Yu-Gi-Oh!-kort med en hvid drage og blå øjne?', 'Blue-Eyes White Dragon', { subtype: 'Samlekort' }),
  q('mc', M, 'Hvilken LEGO-serie havde Toa-helte med magiske masker (Kanohi)?', 'Bionicle', { subtype: 'LEGO', options: ['Ninjago', 'Bionicle', 'Hero Factory', 'Exo-Force'] }),
  q('mc', M, 'Hvilket Call of Duty-spil fra 2009 indeholdt den kontroversielle mission "No Russian"?', 'Modern Warfare 2', { subtype: 'Gaming', options: ['Modern Warfare', 'World at War', 'Modern Warfare 2', 'Black Ops'] }),
  q('open', E, 'Hvad hedder hovedpersonen i Halo, der altid bærer grøn rustning?', 'Master Chief', { subtype: 'Gaming' }),
  q('mc', M, 'Hvilket år udkom GTA IV med Niko Bellic?', '2008', { subtype: 'Gaming', options: ['2006', '2008', '2010', '2013'] }),
  q('open', M, 'Hvad hedder FIFA-spiltilstanden, hvor man åbner pakker og samler spillerkort?', 'Ultimate Team (FUT)', { subtype: 'Gaming' }),
  q('mc', M, 'I hvilket browserspil fra Jagex startede man i byen Lumbridge?', 'RuneScape', { subtype: 'Gaming', options: ['Habbo', 'RuneScape', 'World of Warcraft', 'Club Penguin'] }),
  q('mc', H, 'Hvilket år kom Fortnite Battle Royale?', '2017', { subtype: 'Gaming', options: ['2015', '2016', '2017', '2019'] }),
]);
