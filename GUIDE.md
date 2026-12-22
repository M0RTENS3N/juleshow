# 🎄 QUIZ MASTERS – opsætningsguide

Denne guide tager dig fra en tom computer til et kørende spil. Den tager ca. 10 minutter første gang. Der er to dele: en engangsinstallation af **Node.js**, og derefter en dobbeltklik-start af **QUIZ MASTERS**.

Du skal bruge:
- En computer med **Windows 10/11** eller **macOS** (10.15 eller nyere)
- **Chrome** eller **Edge** (Chrome anbefales)
- Internet, første gang (så installeres pakkerne)
- Valgfrit: et **Spotify Premium**-abonnement, hvis musikken skal komme fra Spotify

---

## Trin 1: Installer Node.js (én gang)

QUIZ MASTERS kører på Node.js, som er et gratis program. Du behøver ikke at kende det.

1. Gå til **https://nodejs.org**
2. Download den anbefalede **LTS**-version (grøn knap). Vælg den version, der passer til din computer:
   - **Windows:** installer `.msi`-filen, og tryk *Next* hele vejen igennem.
   - **Mac:** installer `.pkg`-filen, og tryk *Continue* / *Install* hele vejen igennem. Du skal måske give computeren dit kodeord.
3. Genstart computeren, hvis installationen beder om det. Det sikrer, at Node.js bliver fundet.

Tjek at det virker: Åbn **Kommandoprompt** (Windows) eller **Terminal** (Mac), skriv `node -v` og tryk Enter. Du skal se et versionsnummer, fx `v24.x.x`.

---

## Trin 2: Hent QUIZ MASTERS

1. Download projektet som en zip-fil (på GitHub: grøn knap **Code → Download ZIP**), eller få mappen af den, der har lavet spillet.
2. **Pak zip-filen ud** i en mappe, fx `Skrivebordet\QUIZ MASTERS`.
   - Vigtigt: Pak den ud, og kør den ikke direkte fra zip-filen.
   - Undgå mapper i OneDrive eller iCloud, hvis du kan. Det kan give problemer med databasen.

---

## Trin 3: Start QUIZ MASTERS

### Windows
Dobbeltklik på **`start.bat`**.

Første gang installerer den pakkerne og bygger spillet. Det tager et par minutter. Derefter åbner browseren automatisk.

### Mac
Dobbeltklik på **`start.command`**.

Første gang kan macOS stoppe filen med en advarsel om, at den er fra en "uidentificeret udvikler". Gør sådan her:
1. **Højreklik** (eller Ctrl-klik) på `start.command`, og vælg **Åbn**.
2. Klik **Åbn** i dialogen.

Kan filen slet ikke køres, så åbn **Terminal**, skriv `chmod +x ` (med et mellemrum til sidst), træk `start.command` ind i Terminal-vinduet, og tryk Enter. Dobbeltklik derefter på filen igen.

Første gang installerer den pakkerne og bygger spillet, og derefter åbner browseren.

---

## Trin 4: Brug spillet

Browseren åbner **http://127.0.0.1:3000**. Adressen skal være `127.0.0.1` og ikke `localhost`. Spotify-login kræver det.

1. Klik **📺 Åbn TV-visning**. Har du to skærme, så træk TV-vinduet over på fjernsynet og tryk **F** for fuld skærm.
2. Vælg **Start fuldt spil** eller **Vælg enkelte runder** i quizmaster-vinduet.
3. Quizmaster-vinduet bliver på din computer, mens TV-vinduet viser showet.

**Stop spillet:** Luk det sorte vindue (Windows) eller tryk **Ctrl+C** i Terminal-vinduet (Mac).

**Næste gang:** Dobbeltklik på `start.bat` eller `start.command` igen. Spillet fortsætter, hvor I slap, via **Fortsæt tidligere spil**.

---

## Trin 5 (valgfrit): Musik fra Spotify

Uden Spotify kan du stadig spille med spørgsmålene. Musikken kan så komme fra egne filer (se nederst i dette afsnit), eller I kan afspille sangen selv og bruge spillet til at styre point og nedtælling.

1. Gå til **https://developer.spotify.com/dashboard** og log ind med din Spotify-konto.
2. Opret en app. Under *Redirect URI* skriver du: `http://127.0.0.1:3000/callback`. Vælg **Web API** og **Web Playback SDK**.
3. Kopiér **Client ID** fra appen.
4. I QUIZ MASTERS: Gå til **Indstillinger → Musik**, indsæt Client ID, og klik **Log ind med Spotify**.

Husk:
- Afspilning kræver **Spotify Premium**.
- Spotify kræver `127.0.0.1` og ikke `localhost`.
- Siden 2026 må en app i udviklingstilstand højst have 5 brugere. Tilføj din konto under *User Management* i Spotify-dashboardet.

**Lokale filer:** Læg mp3-, ogg- eller wav-filer i mappen **`music`** i QUIZ MASTERS-mappen, og vælg dem i sanglisten.

---

## Hvor gemmes data?

Dine spørgsmål, sange, point og spil gemmes udenfor programmappen, så de ikke forsvinder, når du henter en ny version:

| Computer | Mappe |
|---|---|
| Windows | `%APPDATA%\QUIZ MASTERS` (skriv `%APPDATA%` i stifinderens adresselinje) |
| Mac | `~/Library/Application Support/QUIZ MASTERS` |

I den mappe ligger `juleshow.db` (spørgsmål, sange, indstillinger og spil) og `uploads/` (klip og filer fra editoren). **Sikkerhedskopiér `juleshow.db`**, hvis du vil gemme dine ændringer.

Har du tidligere haft data i programmappens `data/`-mappe, kopieres de automatisk til den nye mappe første gang, du starter. Den gamle mappe slettes ikke.

Egne musikfiler lægger du i `music/`-mappen i programmappen, og egne lydeffekter i `public/sounds/` (`sfx_<navn>.wav`).

Vil du starte forfra, så slet mappen med dine data, mens QUIZ MASTERS er lukket. Den oprettes igen, og standardspørgsmålene indlæses.

## Afinstallér

Kør **uninstall.bat** (Windows) eller **uninstall.command** (Mac) i programmappen. Den sletter programmet og alle data, og den spørger først, om du er sikker. Skriv `JA` for at fortsætte. Det kan ikke fortrydes.

---

## Problemer?

| Problem | Løsning |
|---|---|
| "Node.js mangler" | Installer Node.js fra nodejs.org (trin 1), og genstart computeren. |
| Windows: "Windows har beskyttet din pc" | Klik **Flere oplysninger → Kør alligevel**. |
| Mac: "kan ikke åbnes, fordi den er fra en uidentificeret udvikler" | Højreklik på filen, og vælg **Åbn** (trin 3). |
| "Port 3000 er optaget" / "QUIZ MASTERS kører allerede" | QUIZ MASTERS kører allerede. Luk det andet vindue, eller tryk Ctrl+C i det, og prøv igen. Dobbeltklik på start-filen igen åbner blot browseren. |
| Browseren åbner ikke automatisk | Åbn selv **http://127.0.0.1:3000** i Chrome eller Edge. |
| Spotify-login giver en fejl | Tjek at redirect-adressen er præcis `http://127.0.0.1:3000/callback`, og at du bruger `127.0.0.1` og ikke `localhost`. |
| Lyd på TV'et virker ikke | Klik én gang på TV-skærmen. Browseren kræver et klik, før den må spille lyd. |
| Noget er gået helt galt | Luk QUIZ MASTERS, slet mappen `node_modules` og `dist`, og start igen med start-filen. |

Har du stadig problemer, så tag et billede af fejlbeskeden i det sorte vindue (Windows) eller Terminal-vinduet (Mac), og send det.

## Telefoner (deltagere med mobil)

Deltagerne kan svare og buzze fra deres egen telefon. Ingen app er nødvendig.

**Opsætning (én gang):**
1. Gå til **Indstillinger → Hold & spil → Telefoner og Wi-Fi**.
2. Skriv navnet på Wi-Fi-netværket og kodeordet. Så forbinder telefonerne automatisk, når de scanner QR-koden.
3. Telefonerne skal være på samme Wi-Fi som computeren. Gæste-Wi-Fi, der isolerer enheder fra hinanden, virker ikke.

**Under spillet:**
- TV'et viser to QR-koder i hjørnet, når der ikke er et spørgsmål oppe: først Wi-Fi, derefter "Scan for at deltage".
- Deltagerne skriver et navn og bliver placeret i det hold, der har færrest.
- **Buzz:** Når et spørgsmål vises, kan deltagerne trykke på den store BUZZ-knap. Første tryk vinder, ligesom den fysiske buzzer.
- **Afstemning:** Quizmaster trykker **Åbn afstemning** på et spørgsmål med svarmuligheder. Deltagerne vælger A, B, C eller D på telefonen, og resultatet vises live på TV'et.

**Firewall:** Første gang spillet starter, kan Windows eller macOS spørge, om Node må modtage forbindelser. Vælg **Tillad**, ellers kan telefonerne ikke nå spillet.
