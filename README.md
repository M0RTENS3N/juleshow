# 🎄 JULESHOW – interaktivt julequiz-gameshow

Et gameshow til juleaftenen med to hold, en quizmaster, et fjernsyn og en computer.
Quizmaster styrer alt fra sin computer, mens TV'et viser selve showet. Begge skærme er synkroniserede via en lokal server.

## Hurtigst: Juleshow.exe

Hent **Juleshow.exe** under *Releases* på GitHub, eller byg den selv med `npm run build:exe` (den lægges i `release/`).

- Læg exe-filen i sin egen mappe, fx `Skrivebord\JULESHOW\`, og dobbeltklik. Serveren starter, og browseren åbner automatisk.
- Database (`data/`), uploads og `music/` gemmes i samme mappe som exe-filen, så point og spørgsmål bliver liggende.
- Luk det sorte vindue for at stoppe JULESHOW. Dobbeltklikker man igen, mens den kører, åbnes bare browseren.
- Kræver ikke Node.js. Filen fylder ca. 96 MB, fordi Node.js er bygget ind.
- Windows SmartScreen kan advare, fordi filen ikke er kodesigneret. Vælg *Flere oplysninger → Kør alligevel*.
- Egne lydeffekter: læg `sfx_<navn>.wav` i en `sounds/`-mappe ved siden af exe-filen.

## Kom i gang fra kildekoden (Windows)

Kræver **Node.js 22.5 eller nyere** (bruger den indbyggede `node:sqlite`, så intet skal kompileres).

```bash
npm install
npm run build
npm start
```

Eller dobbeltklik på **`start.bat`**.

Åbn derefter **http://127.0.0.1:3000** i Chrome eller Edge (brug `127.0.0.1` og ikke `localhost` – Spotify-login kræver det).

1. Klik **📺 Åbn TV-visning**. Har du to skærme, åbner Chrome vinduet direkte på den anden skærm (giv adgang til "vinduesplacering" første gang).
2. Træk TV-vinduet over på fjernsynet, og tryk **F** for fuld skærm.
3. Vælg **Start fuldt spil** eller **Vælg enkelte runder** i quizmaster-vinduet.

Udvikling med hot reload: `npm run dev` (åbn http://127.0.0.1:5173).

## Funktioner

| | |
|---|---|
| **Quizmaster-visning** (`/qm`) | Facit, næste spørgsmål, point (+/−, bonus, sæt, fortryd), buzzer, nedtælling, musik, pause, spring over, gentag, gå til runde/spørgsmål |
| **TV-visning** (`/tv`) | Store spørgsmål, animationer, sne og julelys, scoreboard, buzzer-animation, nedtælling, rundeintro, pointoversigt, finale, konfetti |
| **Fuldt spil** | Intro → 10 runder → pointoversigt efter hver runde → finale → sudden death ved uafgjort → vinderkåring |
| **Fri spiltilstand** | Vælg kategorier, rækkefølge og antal; tilføj runder undervejs fra lobbyen; pointene bevares |
| **Individuelle udfordringer** | Tænk hurtigt, Ingen må grine, Tabu, Kategori-kaos, Hurtige tal – kun personen, der buzzer, må svare |
| **Spørgsmålseditor** (`/editor`) | Opret/redigér/slet, billeder (upload), emojis, import/eksport som JSON, gendan standard |
| **Indstillinger** (`/settings`) | Holdnavne, titel, tema (jul/neutral), point, antal, tid, rækkefølge, sværhedsgrad, lyd, buzzer, musik |

Spillet gemmes i SQLite (`data/juleshow.db`) efter hver handling. Lukkes et vindue, eller genstartes serveren, fortsætter spillet med alle point via **Fortsæt tidligere spil**.

Spørgsmål, der er spillet før, bliver fravalgt i nye spil, til alle er brugt (kan nulstilles under Indstillinger).

### Runderne

1. **Musikquiz** – 1/5/10/20 sek. klip = 4/3/2/1 point
2. **CS:GO Quiz** – kun Counter-Strike: Global Offensive (2012–2023), ingen CS2
3. **Før eller efter** – udkom sangen før eller efter årstallet?
4. **Julespørgsmål** – skøre og overraskende
5. **Gæt filmen** – emojis, citater og beskrivelser
6. **Hvem er jeg?** – 3/2/1 point efter antal ledetråde
7. **Sandt eller falsk** – med forklaring efter afsløring
8. **Reaktionskamp** – buzzerrunde; forkert svar giver modstanderen chancen
9. **Nostalgirunden 03** – 00'erne og 10'erne
10. **Umulige spørgsmål** – med bonuspoint for præcision

Databasen har ca. 400 spørgsmål og 85 sange, nok til flere spil.

## Buzzer (fysisk, batteridrevet – manuel registrering)

Buzzeren har ingen forbindelse til computeren, så quizmaster registrerer selv, hvem der trykkede først:

- Tryk **HOLD RØD BUZZER** eller **HOLD BLÅ BUZZER** i quizmaster-panelet (eller tast `R` / `B`). Buzzeren låses, og TV'et viser en stor animation. Det andet hold må ikke svare.
- Svarer holdet forkert: **"Forkert – giv det andet hold chancen"**. Holdet, der svarede forkert, låses ude.
- **Nulstil buzzer** (`ESC`). Den nulstilles også automatisk ved nyt spørgsmål.
- **Individuel buzzer-mode** (til drillerunderne): klik på personens navn eller skriv det. TV'et viser, at kun den person må svare.
- `SPACE` starter og pauser nedtællingen. `F` giver fuld skærm i TV-vinduet.

TV-vinduet er kun en visning. Alle handlinger sendes fra quizmaster-vinduet.

## Hold og svarformer

- **2–6 hold** (rød, blå, grøn, gul, lilla, orange). Tilføj hold i opsætningen. Flere hold giver automatisk flere spørgsmål pr. kategori, og antallet kan stadig ændres. Buzzertaster: R, B, G, Y, P, O eller 1–6.
- **Svarform pr. kategori** (kan ændres under Indstillinger → Hold & spil):

| Kategori | Svarform |
|---|---|
| Musikquiz, Julespørgsmål, Gæt filmen, Hvem er jeg, Reaktionskamp, Nostalgi, Julekalender | ⚡ Først til at buzze |
| CS:GO, Sandt eller falsk | ✍️ Alle hold skriver svaret ned |
| Før eller efter, Umulige spørgsmål (dobbelt point) | 🔁 Holdene skiftes til at svare. TV'et viser, hvis tur det er |

- TV'ets rundeintro viser kun, hvordan spørgsmålene stilles. Regler og point forklarer quizmaster via manuskriptet.
- **Reaktionskamp – SOLO:** Ca. hvert tredje spørgsmål får et SOLO-skilt et tilfældigt sted på TV'et. Så må kun personen, der buzzede, svare. SOLO-skiltet placeres altid i et frit område, så det aldrig dækker tekst. SOLO kan slås helt fra med kontakten i quizmaster-panelet eller under Indstillinger. Så forsvinder det også fra manuskriptet. Quizmaster kan også gøre et enkelt spørgsmål til SOLO, flytte skiltet eller fjerne det.

## Musik-jeopardy

Vælg **🎹 Musik-jeopardy** i menuen, eller tilføj runden i fri spiltilstand. Tavlen har kategorierne *Julesange, Dansk, Før 2000, 00'erne og 10'erne og frem*, og hver kategori har felterne 20/10/5/1 sekund til 1/2/3/4 point. Klik på et felt, så spiller sangen automatisk i præcis så mange sekunder. Kategorierne bygger på sangenes år og tags (`jul`, `dansk`), som kan redigeres i sanglisten.

## Vælg sangkategori

Når du vælger Musikquiz eller Musik-jeopardy i opsætningen eller under "Tilføj runde" i lobbyen, kan du vælge en eller flere sangkategorier: **Julesange, Dansk, MGP-bangers (børnenes MGP-vindere 2002–2015), Før 2000, 00'erne og 10'erne og frem**. Antallet af sange står ved hver kategori.
- Musikquiz: Runden bruger kun sange fra de valgte kategorier, også sange der ikke er markeret "med i musikquiz". *Spring over* henter også fra samme kategori.
- Musik-jeopardy: De valgte kategorier bliver kolonnerne på tavlen.
- **🔀 Alle sange** (standard i musikquizzen) bruger hele sangbiblioteket i tilfældig rækkefølge. *Udvalgte* bruger kun sange, der er markeret "med i musikquizzen". I sanglisten kan alle vælges eller fravælges med ét klik.

## Afspil ved afsløring

Når quizmaster trykker **Afslør svar**, eller når der gives point, og svaret dermed vises, afspilles sangen automatisk videre fra sit startpunkt. Klip (YouTube, video og lyd) afspilles på TV'et. Det kan slås fra under Indstillinger → Hold & spil.

## Musik: præcise klip

- Musikken starter aldrig af sig selv – kun når quizmaster klikker. Sangen findes på Spotify på forhånd, så et klik starter den hurtigt.
- Klippets nedtælling starter først, når lyden faktisk kører.
- Har en sang en stille intro, kan du rykke starten med **+1 s / +5 s** direkte i quizmaster-panelet (gemmes) eller trykke **⏭ Spring sangen over**.

## Quizmaster læser spørgsmålene op

Spørgsmålet står kun på quizmasterens skærm. TV'et viser "🎙️ Lyt godt efter… Quizmaster læser spørgsmålet op" med kategori, nedtælling og (ved musik) lydvisning.
Når spørgsmålet er læst op, trykker quizmaster **📺 Vis spørgsmål på TV** (eller tasten `V`), og spørgsmålet, svarmulighederne og billederne kommer frem på TV'et.
Det samme gælder de individuelle udfordringer. Ved Tabu kan man lade ordet blive på quizmasterens skærm.
Når svaret afsløres, eller der gives point, vises spørgsmålet automatisk. Under Indstillinger → Hold & spil kan man vælge at vise spørgsmålene med det samme.

### Hvem er jeg? – én ledetråd ad gangen

Hver ledetråd har sin egen knap: **Vis ledetråd 1 (3p)**, **Vis ledetråd 2 (2p)** osv. Læs ledetråden højt, og vis den på TV'et. Pointene følger den sidst viste ledetråd.

### Filmklip

Filmspørgsmål (og alle andre spørgsmål) kan have et klip. Opret eller redigér spørgsmålet i editoren, og vælg under *Medie*:

- **YouTube-klip:** indsæt et link, fx filmens officielle trailer. Afspilleren beskæres, så YouTubes titel ikke afslører svaret. Kræver internet, og nogle videoer tillader ikke afspilning uden for YouTube, så test klippet i forvejen.
- **Videoklip:** upload en videofil (mp4/webm) eller angiv en URL.
- **Lydklip:** upload en lydfil, fx en kendt filmreplik.

Angiv *start* og *slut* i sekunder for at vise et bestemt udsnit. Under spillet trykker quizmaster **▶ Afspil klip på TV**, og klippet afspilles med lyd på TV'et.
Browsere tillader først lyd, når der er klikket én gang i TV-vinduet. Klik derfor på TV-skærmen, fx på fuldskærmsknappen, før showet starter.
Brug kun klip, du har ret til at vise. YouTube-indlejring og egne optagelser er fint til privat brug.

## Introduktion før hver runde

Før hver runde viser TV'et en introskærm med rundens navn, beskrivelse, regler og pointmuligheder.
Quizmaster-panelet viser samtidig et manuskript, der kan læses højt. Det har knapperne **Vis introduktion** og **Kopiér tekst**.
Manuskripterne ligger i `shared/scripts.ts` og bruger de aktuelle pointindstillinger. Ændrer du fx musikquizzens point, ændres teksten også.

## Musik og Spotify

Vælg kilde under **Indstillinger → Musik**:

1. **Spotify** (Web API + Web Playback SDK)
   - Opret en app på https://developer.spotify.com/dashboard (Web API + Web Playback SDK).
   - Redirect URI: `http://127.0.0.1:3000/callback` (og `http://127.0.0.1:5173/callback` til udvikling).
   - Indsæt Client ID og log ind. OAuth bruger PKCE, så der er ingen client secret, og refresh-token gemmes lokalt.
   - Sangene findes automatisk på Spotify første gang de spilles, eller med "Find alle på Spotify".
   - Klippene er præcise: appen starter nummeret, venter til Spotify melder "spiller", og pauser efter 1/5/10/20 sekunder. Afvigelsen er typisk under ca. 0,2 sek.
2. **Lokale filer:** læg mp3/ogg/wav i `music/` og vælg filen ud for sangen.
3. **Manuel:** afspil selv sangen (fx i Spotify-appen). Quizzen styrer kun visning og nedtælling.

### Begrænsninger hos Spotify (pr. 2026)

- Web Playback SDK og afspilningsstyring kræver **Spotify Premium**.
- Siden februar 2026 skal ejeren af en app i Development Mode have Premium. Der må højst være 5 godkendte brugere, så husk at tilføje din konto under "User Management". Hver udvikler kan have én Client ID.
- Spotify kræver `127.0.0.1` (loopback-IP) i redirect URI'er. `localhost` virker ikke.
- Download eller udtræk af lyd fra Spotify bruges ikke.
- Svarer afspilleren ikke, så brug "Lokale filer" eller "Manuel".

## Lydeffekter

Lydeffekterne lægges i `public/sounds/sfx_<navn>.wav`: `start, question, correct, wrong, buzzer, points, roundend, winner, timeup`. Mangler en fil, springes lyden over. Lyden kan slås fra og afspilles fra TV-vinduet, quizmaster-vinduet eller begge.

## Teknik

- **Frontend:** React 19 + TypeScript + Vite, egen CSS
- **Backend:** Node.js + Express + Socket.IO (`server/`)
- **Database:** SQLite via `node:sqlite` (`data/juleshow.db`)
- **Delte typer:** `shared/`
- **Spørgsmålsdata:** `server/seed/*.ts` (lægges i databasen ved første start)

Serveren holder hele spiltilstanden. Klienterne sender handlinger og modtager tilstanden. TV-klienten får en filtreret udgave uden facit, sangtitler eller forklaringer, indtil quizmaster afslører svaret. TV-vinduet må kun sende buzzer- og timerhandlinger.

```bash
npm test          # spilmotor, point, buzzer, persistens, datavalidering
npm run typecheck
npm run build
```

Konfiguration: kopiér `.env.example` til `.env` (PORT, SPOTIFY_CLIENT_ID, DB_PATH).

## Brætspil-mode

Vælg **🎲 Brætspil-mode** i menuen, eller tilføj "🎲 Spil som brætspil" i opsætningen. Så er point ikke længere det eneste, der tæller: **hver point giver skridt på brættet** (standard 3 skridt pr. point, kan ændres under Indstillinger). Alle spørgsmål, kategorier og svarformer virker som før.

- **Brættet:** 40 felter (kan ændres). 🏠 er start, 🏁 er mål. Brikkerne går felt for felt på TV'et.
- **Gavefelter 🎁 (julegave):** Lander et hold her, trækkes et tilfældigt kort. Kortet kan give ekstra felter eller bonuspoint.
- **Snestorm-felter ❄️:** Lander et hold her, trækkes et uheldskort. Kortet kan sende holdet tilbage, koste point eller sende det helt tilbage til start.
- **Vinderen:** Den første i mål bliver vinder, når finalen kåres. Er ingen i mål, vinder det hold med flest point.
- Kortenes navne og tekster ligger i `shared/board.ts`, så de let kan ændres.

**Drik er altid valgfrit:** Kortene med "tag en tår" nævner også vand som et lige så godt valg. Kortenes tekster ligger i `shared/board.ts`.
