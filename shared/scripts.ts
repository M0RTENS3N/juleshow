import type { AnswerMode, CategoryId, Settings } from './types';
import { categoryById, MODE_INFO } from './categories';

/** Det quizmaster læser højt før en runde – og hvordan spørgsmålene stilles (vises på TV). */
export interface RoundIntro {
  script: string;
  mode: AnswerMode;
  how: { icon: string; title: string; sub: string };
}

const WORDS = ['nul', 'ét', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni', 'ti'];
const pl = (n: number) => `${n >= 0 && n <= 10 ? WORDS[n] : n} point`;
const num = (n: number) => (n >= 0 && n <= 10 ? WORDS[n] : String(n));

/** Afsnit, der forklarer svarformen – sættes ind i alle manuskripter */
function howText(mode: AnswerMode): string {
  switch (mode) {
    case 'buzz':
      return 'Det er først til buzzeren: Det hold, der trykker først, får lov til at svare. Svarer I forkert, går chancen videre til de andre.';
    case 'write':
      return 'Her skriver alle hold svaret ned – i stilhed og uden at kigge over til naboen. Når alle har skrevet, afslører jeg svaret, og alle hold med det rigtige svar får point.';
    case 'alternate':
      return 'Her skiftes holdene til at svare. Skærmen viser, hvilket hold der er på, og kun det hold må svare – resten må sidde på hænderne.';
  }
}

export function roundIntro(cat: CategoryId, s: Settings, count: number): RoundIntro {
  const cs = s.categories[cat];
  const def = categoryById(cat);
  const p = cs?.points ?? def?.points ?? 1;
  const mode: AnswerMode = cs?.mode ?? def?.mode ?? 'buzz';
  const how = howText(mode);
  const n = `${count} spørgsmål`;
  const pts = `Hvert rigtigt svar giver ${pl(p)}.`;
  let script = '';

  switch (cat) {
    case 'musik': {
      const [s1, s2, s3, s4] = s.musicSnippets;
      const [p1, p2, p3, p4] = s.musicPoints;
      script = `Så er det tid til musikquiz! Her handler det om at have gode ører og kende sine sange.

Vi starter med at afspille ${s1 === 1 ? 'ét sekund' : `${s1} sekunder`} af en sang. Kan I gætte sangen allerede dér, får I ${pl(p1)}.

Kan I ikke, får I lov at høre ${s2} sekunder for ${pl(p2)}. Derefter ${s3} sekunder for ${pl(p3)} og til sidst ${s4} sekunder for ${pl(p4)}.

${how} I skal gætte både kunstner og sangtitel, og det er quizmaster, der afgør, om svaret er godt nok.

Så spids ørerne – nu skal vi se, hvem der egentlig har hørt efter gennem årene!`;
      break;
    }
    case 'csgo':
      script = `Nu skal vi tilbage til dengang, man købte AWP på eco-runder og råbte ad hinanden over Teamspeak. Det her er CS:GO-runden!

Og lad mig sige det med det samme: Det handler om Counter-Strike: Global Offensive. Ikke CS2. Nævner nogen CS2, mister de respekt – ikke point, men respekt.

I har alle spillet i årevis, så spørgsmålene er derefter: Majors, finaler, pro-spillere, priser og mekanik helt ned i detaljen.

${how} ${pts}

Rush B, ingen stop!`;
      break;
    case 'foerefter':
      script = `Nu bliver det lidt snedigt. Det her er "Før eller efter"!

Jeg spiller en sang, og så får I et årstal. I skal svare på ét eneste spørgsmål: Er sangen udgivet FØR eller EFTER det årstal?

Det lyder nemt, men vent bare, til årstallet ligger lige op ad det rigtige. Så begynder folk pludselig at svede.

${how} ${pts} Og nej, I må ikke google det. Jeg kan se jer.`;
      break;
    case 'jul':
      script = `Så er vi nået til juleafdelingen – men glem alt om kedelige skolespørgsmål om, hvornår Jesus blev født.

Her får I ${n} om juletraditioner, julefilm, julemad og en hel del mærkelig juleviden, som I aldrig har haft brug for – før nu.

Pas på: Der gemmer sig også et par trickspørgsmål. Så hvis svaret virker alt for nemt, så tænk lige en ekstra gang.

${how} ${pts}`;
      break;
    case 'film':
      script = `Popcorn frem – det er tid til "Gæt filmen"!

I får filmene på forskellige måder: som en stribe emojis, som et kendt citat, som et klip eller som en beskrivelse, hvor vi omhyggeligt har undgået at nævne titlen.

Der er både julefilm og helt almindelige film, så alle har en chance – også dem, der kun har set "Alene hjemme" tyve gange.

${how} ${pts} Dansk eller engelsk titel er lige godt. Lad os rulle filmen!`;
      break;
    case 'hvemerjeg': {
      const cp = s.cluePoints;
      script = `Nu skal vi lege detektiver. Det her er "Hvem er jeg?"!

Jeg læser ledetråde op om en kendt person – én ad gangen. Det kan være en sportsstjerne, en musiker, en skuespiller, en gamer, en internetkendis eller en kendt dansker.

Gætter I personen efter første ledetråd, får I ${pl(cp[0] ?? 3)}. Efter anden ledetråd er den ${pl(cp[1] ?? 2)} værd, og skal I bruge alle ${num(cp.length)}, giver den ${pl(cp[cp.length - 1] ?? 1)}.

${how} Så tænk jer om, før I råber "Cristiano Ronaldo" på det hele.`;
      break;
    }
    case 'sandtfalsk':
      script = `Sandt eller falsk! Den her runde er simpel: Jeg læser et udsagn op, og I skal afgøre, om det er sandt eller løgn.

Udsagnene handler om mærkelige fakta, verdensrekorder, dyr, historie og popkultur – og nogle af dem lyder så skøre, at de simpelthen må være løgn. Men det er de ikke altid.

${how} ${pts} Efter hvert svar får I en lille forklaring, så I kan gå hjem og være dem, der ved alt.

Så: Stol på jeres mavefornemmelse – eller lad være. Det er sandt.`;
      break;
    case 'reaktion':
      script = `Nu bliver der skruet op for tempoet! Det her er Reaktionskampen.

Jeg læser lynhurtige spørgsmål op. ${how} ${pts}

${s.soloEnabled === false ? '' : 'Men pas på! Nogle gange dukker der et lille SOLO-skilt op et tilfældigt sted på skærmen – og det flytter sig hver gang. Står der SOLO, er det KUN den person, der trykkede på buzzeren, der må svare. Ingen hvisken, ingen hjælp fra holdet. Så hold øje med skærmen!\n\n'}Og et lille tip: Tryk ikke på buzzeren, før I faktisk har et svar. "Øhhh…" er ikke et svar. Fingrene klar – nu går det stærkt!`;
      break;
    case 'nostalgi':
      script = `Okay, nu skal vi tilbage til dengang, vi samlede Pokémon-kort, spillede RuneScape efter skole og troede, Nokia-telefoner var uforgængelige. For det var de.

Det her er Nostalgirunden 03!

Spørgsmålene handler om vores barndom og ungdom i 00'erne og 10'erne: Cartoon Network, Minecraft, Call of Duty, FIFA, YouTube, gamle memes og de trends, vi helst ikke vil indrømme, at vi var med på.

${how} ${pts} Råber I "DET KAN JEG GODT HUSKE!", så har runden virket. Lad os tage hjem til barndommen!`;
      break;
    case 'umulige':
      script = `Så er vi nået til de umulige spørgsmål!

Her kommer spørgsmål, der lyder fuldstændig umulige. Hvor mange tænder har en snegl? Hvor længe varede verdens korteste krig? Den slags. Men rolig – der er altid et rigtigt svar.

${how}

Og fordi det er så svært, er der dobbelt point: Et rigtigt svar giver ${pl(p)}. Rammer I helt præcist, kan der vanke bonuspoint oveni.

Det er nu, man kan vende hele spillet. Så selvom I ligger bagud: Gæt hellere vildt end slet ikke!`;
      break;
    case 'julekalender':
      script = `Sæt jer godt til rette i sofaen med en kop kakao – nu skal vi tilbage til julekalenderne fra 2008 til 2016!

Det var dengang, man skyndte sig hjem fra skole for at se dagens afsnit, og hvor Pagten, Tidsrejsen og Ludvig og Julemanden var det vigtigste i hele december.

Der kommer spørgsmål om titler, kanaler og årstal – og måske lidt musik og klip undervejs.

${how} ${pts} Lad os se, hvem der har fulgt bedst med!`;
      break;
    case 'filmjeopardy': {
      script = 'Velkommen til film-jeopardy! Citater, emojis, skuespillere og klip – og ingen må sige titlen højt, før det er jeres tur.' + '\n\n' + how + ' ' + pts + ' Holdene skiftes til at vælge felt. Svarer I forkert, trækkes feltets point fra.';
      break;
    }
    case 'aar2026': {
      script = 'Velkommen til 2026-jeopardy! Vi kigger tilbage på året, der lige er gået, og det handler om alt fra dansk politik og Eurovision til sport, film og gaming.' + '\n\n' + how + ' ' + pts + ' Vælg et felt på tavlen – jo højere point, jo sværere spørgsmål. Holdene skiftes til at vælge felt.';
      break;
    }
    case 'musikjeopardy': {
      const pairs = s.musicSnippets.map((sec, i) => `${sec === 1 ? 'ét sekund' : `${sec} sekunder`} giver ${pl(s.musicPoints[i] ?? 1)}`);
      script = `Velkommen til musik-jeopardy!

På tavlen står der en række kategorier – julesange, danske hits og sange fra forskellige årtier. Under hver kategori vælger I, hvor mange sekunder af sangen I tør nøjes med at høre.

Jo færre sekunder, jo flere point: ${pairs.join(', ')}.

Holdene skiftes til at vælge et felt på tavlen. Når sangen spiller, gælder det: ${how.charAt(0).toLowerCase() + how.slice(1)}

Så vælg med omhu – er I modige nok til ét sekund?`;
      break;
    }
    case 'udfordring':
      script = `Nu bliver det personligt! Det her er en individuel udfordring.

Når udfordringen er læst op, gælder det om at trykke på buzzeren først. Men husk: Det er KUN den person, der trykker, der må svare. Resten af holdet skal være helt stille – ingen hvisken, ingen hjælp, ingen dramatiske ansigtsudtryk.

Klarer du udfordringen, får dit hold ${pl(p)}. Fejler du, kan de andre hold få chancen.

Så hvem tør? Fingeren på buzzeren…`;
      break;
  }
  return { script, mode, how: MODE_INFO[mode] };
}
