import type { CategoryId, Settings } from './types';
import { categoryById } from './categories';

/** Det quizmaster læser højt før en runde – og de korte regler, TV'et viser. */
export interface RoundIntro {
  script: string;
  rules: string[];
  points: string[];
}

const WORDS = ['nul', 'ét', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni', 'ti'];
const pl = (n: number) => `${n >= 0 && n <= 10 ? WORDS[n] : n} point`;
const ord = ['ét', 'to', 'tre', 'fire', 'fem', 'seks'];

export function roundIntro(cat: CategoryId, s: Settings, count: number): RoundIntro {
  const p = s.categories[cat]?.points ?? categoryById(cat)?.points ?? 1;
  const n = `${count} spørgsmål`;
  switch (cat) {
    case 'musik': {
      const [s1, s2, s3, s4] = s.musicSnippets;
      const [p1, p2, p3, p4] = s.musicPoints;
      return {
        script: `Så er det tid til musikquiz! Her handler det om at have gode ører og kende sine sange.

Vi starter med at afspille ${s1 === 1 ? 'ét sekund' : `${s1} sekunder`} af en sang. Hvis I kan gætte sangen allerede dér, får I ${pl(p1)}.

Hvis I ikke kan gætte den, får I mulighed for at høre ${s2} sekunder. Så kan I få ${pl(p2)}. Derefter ${s3} sekunder for ${pl(p3)} og til sidst ${s4} sekunder for ${pl(p4)}.

I skal gætte både kunstner og sangtitel. I må gerne snakke sammen på holdet, men det er quizmaster, der afgør, om svaret er korrekt.

Så spids ørerne – nu skal vi se, hvem der egentlig har hørt efter gennem årene!`,
        rules: ['Gæt kunstner og sangtitel', 'Jo kortere klip, jo flere point', 'Quizmaster dømmer svaret'],
        points: s.musicSnippets.map((sec, i) => `${sec} sek = ${pl(s.musicPoints[i] ?? 1)}`),
      };
    }
    case 'csgo':
      return {
        script: `Nu skal vi tilbage i tiden – til dengang man købte AWP på eco-runder og råbte ad sine venner over Teamspeak. Det her er CS:GO-runden!

Og lad mig sige det med det samme: Det handler om Counter-Strike: Global Offensive. Ikke CS2. Hvis nogen begynder at snakke om CS2, mister de respekt – ikke point, men respekt.

Der kommer ${n} om maps, våben, priser, pro-spillere, Majors og legendariske øjeblikke. Nogle er multiple choice, andre skal I selv komme på svaret til.

Hvert rigtigt svar giver ${pl(p)}. I må gerne snakke sammen på holdet, men der er kun ét svar per hold – så bliv enige, før I råber noget.

Rush B, ingen stop!`,
        rules: ['Kun CS:GO – ikke CS2!', 'Snak sammen – ét svar pr. hold', 'Multiple choice og åbne spørgsmål'],
        points: [`Rigtigt svar = ${pl(p)}`],
      };
    case 'foerefter':
      return {
        script: `Nu bliver det lidt snedigt. Det her er "Før eller efter"!

Jeg spiller en sang, og på skærmen kommer der et årstal. I skal så svare på ét eneste spørgsmål: Er sangen udgivet FØR eller EFTER det årstal?

Det lyder nemt, men vent bare, til årstallet ligger lige op ad det rigtige. Så begynder folk pludselig at svede.

Begge hold svarer hver gang – skriv det ned eller råb det, når jeg siger til. Hvert hold, der har ret, får ${pl(p)}. Og nej, I må ikke google det. Jeg kan se jer.`,
        rules: ['Hør sangen og se årstallet', 'Svar FØR eller EFTER', 'Begge hold svarer hver gang'],
        points: [`Rigtigt svar = ${pl(p)} til hvert hold`],
      };
    case 'jul':
      return {
        script: `Så er vi nået til juleafdelingen – men glem alt om kedelige skolespørgsmål om, hvornår Jesus blev født.

Her får I ${n} om juletraditioner, julefilm, julemad og en hel del mærkelig juleviden, som I aldrig har haft brug for – før nu.

Pas på: Der gemmer sig også et par trickspørgsmål. Så hvis svaret virker alt for nemt, så tænk lige en ekstra gang.

Hvert rigtigt svar giver ${pl(p)}. Snak sammen på holdet, og husk: Den, der svarer "risalamande" på alle spørgsmål, har kun ret én gang. Måske.`,
        rules: ['Skøre og overraskende julespørgsmål', 'Pas på trickspørgsmålene!', 'Ét svar pr. hold'],
        points: [`Rigtigt svar = ${pl(p)}`],
      };
    case 'film':
      return {
        script: `Popcorn frem – det er tid til "Gæt filmen"!

I får filmene på forskellige måder: Nogle gange som en stribe emojis, nogle gange som et kendt citat, og nogle gange som en beskrivelse, hvor vi omhyggeligt har undgået at nævne titlen.

Der er både julefilm og helt almindelige film imellem, så alle har en chance – også dem, der kun har set "Alene hjemme" tyve gange.

Hvert rigtigt svar giver ${pl(p)}. Det er filmens titel, jeg skal høre – dansk eller engelsk titel er lige godt. Lad os rulle filmen!`,
        rules: ['Emojis, citater og beskrivelser', 'Sig filmens titel – dansk eller engelsk', 'Ét svar pr. hold'],
        points: [`Rigtigt svar = ${pl(p)}`],
      };
    case 'hvemerjeg': {
      const cp = s.cluePoints;
      return {
        script: `Nu skal vi lege detektiver. Det her er "Hvem er jeg?"!

På skærmen kommer der en ledetråd om en kendt person. Det kan være en sportsstjerne, en musiker, en skuespiller, en gamer, en internetkendis – eller en kendt dansker.

Gætter I personen efter den første ledetråd, får I ${pl(cp[0] ?? 3)}. Skal I bruge ${ord[1]} ledetråde, får I ${pl(cp[1] ?? 2)}, og skal I have alle ${ord[cp.length - 1] ?? cp.length}, får I ${pl(cp[cp.length - 1] ?? 1)}.

Men pas på – gætter I forkert, er det det andet holds tur. Så tænk jer om, før I råber "Cristiano Ronaldo" på det hele.`,
        rules: ['Gæt personen ud fra ledetrådene', 'Færre ledetråde = flere point', 'Forkert gæt = det andet hold får chancen'],
        points: cp.map((x, i) => `Ledetråd ${i + 1} = ${pl(x)}`),
      };
    }
    case 'sandtfalsk':
      return {
        script: `Sandt eller falsk! Den her runde er simpel: Jeg viser et udsagn, og I skal bare sige, om det er sandt eller løgn.

Udsagnene handler om mærkelige fakta, verdensrekorder, dyr, historie og popkultur – og nogle af dem lyder så skøre, at de simpelthen må være løgn. Men det er de ikke altid.

Begge hold svarer hver gang, og hvert hold, der har ret, får ${pl(p)}. Efter hvert svar får I en lille forklaring, så I kan gå hjem fra juleaften og være dem, der ved alt.

Så: Stol på jeres mavefornemmelse – eller lad være. Det er sandt.`,
        rules: ['Er udsagnet SANDT eller FALSK?', 'Begge hold svarer hver gang', 'Forklaring efter hvert svar'],
        points: [`Rigtigt svar = ${pl(p)} til hvert hold`],
      };
    case 'reaktion':
      return {
        script: `Nu bliver der skruet op for tempoet! Det her er Reaktionskampen – og nu kommer buzzeren i spil.

Jeg læser et hurtigt spørgsmål op. Det hold, der trykker først på buzzeren, får lov til at svare. Det andet hold skal holde mund – også selvom de kender svaret og er ved at revne.

Svarer I rigtigt, får I ${pl(p)}. Svarer I forkert, går chancen videre til det andet hold.

Og et lille tip: Tryk ikke på buzzeren, før I faktisk har et svar. "Øhhh…" er ikke et svar. Fingrene klar – nu går det stærkt!`,
        rules: ['Første hold på buzzeren svarer', 'Det andet hold må ikke svare', 'Forkert svar = modstanderen får chancen'],
        points: [`Rigtigt svar = ${pl(p)}`],
      };
    case 'nostalgi':
      return {
        script: `Okay, nu skal vi tilbage til dengang, vi havde Silly Bandz på armene, spillede Club Penguin efter skole og troede, Nokia-telefoner var uforgængelige. For det var de.

Det her er Nostalgirunden 03!

Spørgsmålene handler om vores barndom og ungdom i 00'erne og 10'erne: Disney Channel, Nickelodeon, Minecraft, YouTube, gamle memes, musik og de trends, vi helst ikke vil indrømme, at vi var med på.

Der kommer ${n}, og hvert rigtigt svar giver ${pl(p)}. Hvis I på noget tidspunkt råber "DET KAN JEG GODT HUSKE!", så har runden virket. Lad os tage hjem til barndommen!`,
        rules: ['Barndom og ungdom i 00\'erne og 10\'erne', 'Billeder, musik og quizspørgsmål', 'Ét svar pr. hold'],
        points: [`Rigtigt svar = ${pl(p)}`],
      };
    case 'umulige':
      return {
        script: `Så er vi nået til sidste runde – de umulige spørgsmål!

Her kommer spørgsmål, der lyder fuldstændig umulige. Hvor mange tænder har en snegl? Hvor længe varede verdens korteste krig? Den slags. Men rolig – der er altid et rigtigt svar.

Et rigtigt svar giver ${pl(p)}. Og fordi det er så svært, kan jeg dele bonuspoint ud, hvis I rammer helt præcist eller kommer imponerende tæt på.

Det er nu, man kan vende hele spillet. Så selvom I ligger bagud: Giv den alt, hvad I har – og gæt hellere vildt end slet ikke!`,
        rules: ['Bizarre og nærmest umulige spørgsmål', 'Gæt hellere vildt end slet ikke', 'Bonus for ekstra præcise svar'],
        points: [`Rigtigt svar = ${pl(p)}`, `Bonus = ${pl(s.bonusPoints)} ekstra`],
      };
    case 'udfordring':
      return {
        script: `Nu bliver det personligt! Det her er en individuel udfordring.

Når udfordringen står på skærmen, gælder det om at trykke på buzzeren først. Men husk: Det er KUN den person, der trykker, der må svare. Resten af holdet skal være helt stille – ingen hvisken, ingen hjælp, ingen dramatiske ansigtsudtryk.

Klarer du udfordringen, får dit hold ${pl(p)}. Fejler du, kan det andet hold få chancen.

Så hvem tør? Fingeren på buzzeren…`,
        rules: ['Kun den, der trykker, må svare', 'Resten af holdet skal være stille', 'Fejl = det andet hold får chancen'],
        points: [`Klaret udfordring = ${pl(p)}`],
      };
  }
}
