---
id: INC-002
titel: Frågor och antaganden inför systemkraven
typ: underlag
iteration: 0
status: besvarad
version: 0.4
datum: 2026-12-05
författare: Claude (utkast)
granskare: Produktägare
---

# Frågor och antaganden inför systemkraven

Alla svar från 2026-12-05 är införda, även uppföljningen i avsnitt H, och beslutsloggen finns i [decision-log.md](../decisions/decision-log.md). Svara i chatten med frågans nummer. Skriv "ok" om du godtar förslaget, annars ditt eget svar. Svaren förs in under **Svar** och blir spårbara beslut med ID D-xxx som systemkraven hänvisar till.

Frågorna Q-005, Q-006, Q-010, Q-012, Q-016, Q-019 och Q-035 styr systemkraven mest.

## A. Vision och affär

### Q-001 Produktnamn och bolag
- **Fråga:** Har du ett produktnamn och ett bolag, eller kör vi arbetsnamn tills vidare?
- **Varför:** Ett publiceringskonto som organisation i App Store kräver ett D-U-N-S-nummer. Bolaget påverkar också betallösningar, moms och avtal.
- **Förslag:** Kortklar som paraplyvarumärke, se [namnforslag.md](namnforslag.md). Arbetsnamnet korkort-app gäller tills beslut är fattat.
- **Svar (2026-12-05):** Bolag kan startas när som helst. Målet är att pilota. Vi kör med Kortklar, men namnet är inte slutgiltigt. Beslut: D-001.

### Q-002 Mål för första året
- **Fråga:** Vilka mål ska vi styra mot under första året?
- **Varför:** Affärsmålen är toppen av spårbarhetskedjan. Varje krav ska kunna motiveras av ett mål.
- **Förslag:** Tre mätbara mål, till exempel antal betalande användare, andel av våra användare som klarar provet och betyg i butikerna.
- **Svar (2026-12-05):** Håller med. Lägg också till antal nedladdningar, användning av gratisversionen och varför folk väljer att inte fortsätta. Beslut: D-002.

### Q-003 Tidplan
- **Fråga:** Finns ett datum du siktar på för första release i butikerna?
- **Varför:** Datumet styr hur stor första releasen kan bli.
- **Förslag:** Vi sätter datum när systemkraven är prioriterade.
- **Svar (2026-12-05):** Så snart som möjligt. Projektet är inte komplicerat, men det ska levereras med kvalitet. Beslut: D-003.

### Q-004 Resurser och budget
- **Fråga:** Är det bara du och jag, eller finns budget för trafiklärare, illustratör, översättare, designer och jurist?
- **Varför:** Innehållet är den största kostnaden och den viktigaste kvalitetsfaktorn.
- **Förslag:** –
- **Svar (2026-12-05):** Du och jag och många andra AI-agenter. Beslut: D-004.

## B. Målgrupp och marknad

### Q-005 Målgrupper i första releasen
- **Fråga:** Vilka målgrupper gäller första releasen: privatister, elever via trafikskola, handledare och föräldrar, trafikskolor eller yrkesförare?
- **Varför:** Varje målgrupp ger egna roller, behörigheter och flöden.
- **Förslag:** Privatister och handledare först. Arkitekturen ska klara trafikskolor senare.
- **Svar (2026-12-05):** Målet är att på lång sikt sälja produkten som affärssystem till trafikskolor. Jag vill utmana Teoricentralen och få skolor att välja oss. Det är ett viktigt långsiktigt mål. Beslut: D-005.

### Q-006 Länder och ordning
- **Fråga:** I vilken ordning ska vi ta länderna?
- **Varför:** Provformat, regler, språk och betalvanor skiljer sig mellan länderna.
- **Förslag:** Sverige först, därefter Norge, Danmark och Finland. Varje land får egna paket.
- **Svar (2026-12-05):** Håller med. Beslut: D-006.

### Q-007 Språk
- **Fråga:** Vilka språk ska finnas i första releasen och i vilken ordning därefter?
- **Varför:** Språkstödet påverkar innehållsmodellen, översättningsflödet och kostnaden.
- **Förslag:** Svenska och engelska först. Därefter arabiska, persiska, somaliska och tigrinja, sedan övriga provspråk. Uppläsning och byte av språk per fråga byggs in från start.
- **Svar (2026-12-05):** Svenska och engelska, och arabiska och somaliska primärt. Beslut: D-007.

### Q-008 Främsta konkurrensfördel
- **Fråga:** Vad ska vara vår främsta konkurrensfördel?
- **Varför:** Konkurrensfördelen styr prioriteringen i backloggen.
- **Förslag:** Innehållskvalitet, språkbredd och en AI-coach.
- **Svar (2026-12-05):** Håller med. AI är nyckeln till framgång. Beslut: D-008.

### Q-009 Konkurrenternas svagheter
- **Fråga:** Vad tycker du att iKörkort, Trafiko och de andra gör dåligt i dag?
- **Varför:** Din erfarenhet av produkterna är ett viktigt underlag för intressentbehoven.
- **Förslag:** –
- **Svar (2026-12-05):** Vet inte, men själv blir jag uttråkad av statiska frågor som upprepar sig. Avsaknaden av AI gör att man tröttnar. Beslut: D-009.

### Q-035 Trafikskolekanalen och affärssystem
- **Fråga:** Ska vi på sikt sälja via trafikskolor och bygga ett affärssystem för dem, så som Teoricentralen gör?
- **Varför:** Teoricentralen omsatte 31,0 MSEK 2025 med 37 % vinstmarginal genom att kombinera teoriappen med bokning, betalning och kommunikation för trafikskolor. Konsumentappen iKörkort omsatte 8,3 MSEK. Valet påverkar systemgränsen och arkitekturen från start. Se [konkurrent-teoricentralen.md](konkurrent-teoricentralen.md).
- **Förslag:** Börja med direktförsäljning till elever, men bygg in stöd för skollicenser, aktiveringskoder och en enkel lärarvy från start. Ett fullständigt affärssystem för trafikskolor blir ett eget beslut efter första releasen.
- **Svar (2026-12-05):** Besvarad i Q-005: ja, på lång sikt. Kortsiktigt direktförsäljning till privatister. Beslut: D-035.

## C. Innehåll och paket

### Q-010 Paket
- **Fråga:** Vilka paket ska finnas i första releasen och vilka senare?
- **Varför:** Paketen styr innehållsproduktionen och hur generisk plattformen måste vara.
- **Förslag:** Personbil B först, därefter moped AM och MC. Plattformen byggs generisk så att vilket teoriprov som helst kan bli ett paket, till exempel tunga fordon, taxi, YKB (yrkeskompetensbevis), båt eller jakt.
- **Svar (2026-12-05):** Bil, moped, MC, buss och lastbil är de kategorier som efterfrågas oftast. Beslut: D-010.

### Q-011 Innehåll i ett paket
- **Fråga:** Vad ska ett paket innehålla?
- **Varför:** Varje innehållstyp ger egna krav på redaktörsverktyg, lagring och nedladdning.
- **Förslag:** Frågor med förklaringar, teoriavsnitt, vägmärken, bilder, uppläsning och en provsimulering som efterliknar myndighetens prov. Video kommer senare.
- **Svar (2026-12-05):** Håller med. Beslut: D-011.

### Q-012 Innehållsproduktion
- **Fråga:** Vem skriver frågorna och vem granskar dem?
- **Varför:** Trafikverkets provfrågor är inte offentliga, så vi måste skriva egna. Fel i frågor är den vanligaste kritiken mot konkurrenterna.
- **Förslag:** En legitimerad trafiklärare granskar varje fråga före publicering. Varje fråga kopplas till ett moment i Transportstyrelsens kursplan.
- **Svar (2026-12-05):** Jag har inte råd att anlita en trafiklärare. Vi ska använda allt gratis material vi kan få tag på för att pilota, sedan har vi arkitekturen när riktiga data kommer in. Jag har konto hos Teoricentralen som har allt innehåll vi kan använda. Kommentar: Teoricentralens innehåll får inte användas, se Q-037. Beslut: D-012.

### Q-013 Redaktörsverktyg
- **Fråga:** Behöver vi ett eget webbverktyg för att skriva, granska, versionera och publicera innehåll?
- **Varför:** Utan verktyg blir innehållsflödet varken spårbart eller skalbart.
- **Förslag:** Ja, som ett eget delsystem med granskningsflöde.
- **Svar (2026-12-05):** Ja, utöver appen. Beslut: D-013.

### Q-014 AI
- **Fråga:** Hur ska AI användas i produkten?
- **Varför:** AI kan ge stort värde för eleven men också felaktigt innehåll.
- **Förslag:** En AI-coach som förklarar fel och skapar adaptiva prov. AI får föreslå innehåll men aldrig publicera något utan mänsklig granskning.
- **Svar (2026-12-05):** AI är vår nyckelspelare. Om den fallerar, fallerar allt annat. Vi ska ha något som de andra inte har. Beslut: D-014.

### Q-015 Klara-provet-garanti
- **Fråga:** Ska vi erbjuda pengarna tillbaka om eleven inte klarar provet?
- **Varför:** Det är standard hos de ledande i Norden och kräver regler för vad som räknas som tillräckligt pluggat.
- **Förslag:** Ja, med tydliga villkor, till exempel att eleven har klarat ett visst antal provsimuleringar.
- **Svar (2026-12-05):** Håller med, men då ska vi logga elevens engagemang. Annars förlorar vi pengar när folk köper men inte pluggar och sedan vill ha pengarna tillbaka. Beslut: D-015.

## D. Köp och konton

### Q-016 Prismodell
- **Fråga:** Vilken prismodell vill du ha?
- **Varför:** Prismodellen styr köpflöden, behörighetslogik och integrationen med butikerna.
- **Förslag:** Tidsbegränsad åtkomst per paket på 3, 6 eller 12 månader, ett paket med allt och inga automatiska förnyelser.
- **Svar (2026-12-05):** Kortsiktigt till privatister, innan vi når det ultimata målet att trafikskolor köper vårt system. Då kör vi Teoricentralens modell. Beslut: D-016.

### Q-017 Gratisnivå
- **Fråga:** Ska det finnas en gratisnivå eller en provperiod?
- **Varför:** Smakprov är vanligt hos konkurrenterna och påverkar hur många som köper.
- **Förslag:** Ett smakprov med ett begränsat antal frågor och ett prov, utan reklam.
- **Svar (2026-12-05):** Ja. Beslut: D-017.

### Q-018 Betalväg
- **Fråga:** Hur ska man kunna betala?
- **Varför:** Apple och Google kräver i regel sina egna betalsystem för digitalt innehåll i appen. Webbköp ger lägre avgifter och möjliggör Swish och Klarna.
- **Förslag:** Köp i appen från start. Webbköp med Swish, Klarna och kort när trafikskolor och presentkoder kommer.
- **Svar (2026-12-05):** Vilken typ sparar oss mest pengar? Beslutet delegerat till Claude. Beslut: D-018.

### Q-019 Inloggning
- **Fråga:** Du skrev att man får inloggning som i andra körkortsappar. Menar du ett konto man skapar själv, eller inloggningsuppgifter man får efter köp eller från en trafikskola? Vilka inloggningssätt vill du ha?
- **Varför:** Inloggningen styr identitetslösning, säkerhetskrav och kopplingen till köp.
- **Förslag:** Eget konto med e-post, Apple eller Google. BankID först när vi behöver stark identifiering, till exempel mot trafikskolor.
- **Svar (2026-12-05):** BankID, eftersom man då inte kan ge bort sitt konto till någon annan när man är klar. Annars förlorar vi kunder. Beslut: D-019.

### Q-020 Köp över enheter, gåvor och koder
- **Fråga:** Ska köpet gälla på alla enheter, och ska man kunna ge bort paket eller få en kod från en trafikskola?
- **Varför:** Det påverkar kontomodell, behörigheter och betalintegration.
- **Förslag:** Ett konto som fungerar på alla enheter. Presentkoder och trafikskolekoder senare.
- **Svar (2026-12-05):** Ja. Beslut: D-020.

### Q-021 Minderåriga
- **Fråga:** Hur hanterar vi elever under 18 år?
- **Varför:** Minderåriga påverkar samtycke, köp och koppling till förälder.
- **Förslag:** Elever från 15 år får eget konto och kan koppla en förälder eller handledare som ser progressen.
- **Svar (2026-12-05):** Ja. Beslut: D-021.

## E. Kvalitet och plattform

### Q-022 Webbversion
- **Fråga:** Behövs en webbversion för elever?
- **Varför:** Flera konkurrenter har webb och synk mellan enheter.
- **Förslag:** Inte i första releasen. Redaktörs- och adminverktyg blir webb oavsett.
- **Svar (2026-12-05):** Ja. Förtydligat samma dag: vi kan vänta. Ingen webbversion för elever i första releasen. Beslut: D-022.

### Q-023 Offline
- **Fråga:** Ska appen fungera utan uppkoppling?
- **Varför:** Elever pluggar ofta på buss, tåg och i bilen.
- **Förslag:** Ja. Köpta paket fungerar helt offline och synkar när uppkoppling finns.
- **Svar (2026-12-05):** Ja. Beslut: D-023.

### Q-024 Tillgänglighet
- **Fråga:** Vilken tillgänglighetsnivå siktar vi på?
- **Varför:** Tillgänglighetslagen gäller appar med e-handel sedan juni 2025, med undantag för mikroföretag. Många elever har dyslexi eller svenska som andraspråk.
- **Förslag:** WCAG 2.2 nivå AA som krav oavsett undantaget.
- **Svar (2026-12-05):** Ja. Beslut: D-024.

### Q-025 Volym och prestanda
- **Fråga:** Hur många användare ska systemet klara?
- **Varför:** Volymen styr arkitektur, kostnader och prestandakrav.
- **Förslag:** 50 000 aktiva användare per månad första året, med marginal att växa tio gånger.
- **Svar (2026-12-05):** Ja. Beslut: D-025.

## F. Teknik och verktyg

### Q-026 Teknikstack
- **Fråga:** Ska vi bygga på samma stack som AktivitetsKollen: Expo, React Native, NestJS, Prisma och PostgreSQL?
- **Varför:** En känd stack ger snabbare utveckling och lägre risk.
- **Förslag:** Ja. Beslutet fattas formellt som ett arkitekturbeslut (ADR) efter systemkraven.
- **Svar (2026-12-05):** Vi ska använda den senaste tekniken och appen ska vara oemotståndlig. Vi ska ha ett sätt att pilota. Expo kan användas till att börja med, men den riktiga appen avgör du som vår primära seniora utvecklare. Beslut: D-026.

### Q-027 Drift
- **Fråga:** Har du en preferens för molnleverantör eller driftform?
- **Varför:** Driften påverkar kostnad, dataskydd och vilka tjänster vi kan använda.
- **Förslag:** EU-region hos en större molnleverantör. Beslut i arkitekturfasen.
- **Svar (2026-12-05):** Du vet bäst. Beslut: D-027.

### Q-028 GitHub och backlogg
- **Fråga:** Ska vi använda GitHub för kod, krav, backlogg och CI?
- **Varför:** Spårbarheten blir enklast när krav, ärenden, commits, pull requests och testresultat finns på samma ställe.
- **Förslag:** Ja. Inloggningen i GitHub CLI har gått ut och behöver förnyas med `gh auth login` innan vi kopplar ett fjärr-repo.
- **Svar (2026-12-05):** Du vet bäst. Beslut: D-028.

### Q-029 Dokumentspråk
- **Fråga:** Vilket språk ska krav, kod och commits skrivas på?
- **Varför:** Språket måste bestämmas före första baslinjen.
- **Förslag:** Engelska för krav, kod och commits eftersom vi siktar på hela Norden. Svenska för appens texter. Underlagen i Iteration 0 är skrivna på svenska.
- **Svar (2026-12-05):** Ja. Beslut: D-029.

## G. Process

### Q-030 Kravstruktur
- **Fråga:** Vilken kravstruktur och standard ska vi följa?
- **Varför:** Strukturen avgör hur spårbarheten byggs och kontrolleras.
- **Förslag:** Samma dokumenttyper som i AktivitetsKollen, men med strikt ID-schema och länkar enligt ISO/IEC/IEEE 29148. Se kedjan nedan. Spårbarhetsmatrisen genereras automatiskt och kontrolleras i CI.
- **Svar (2026-12-05):** Håller med. Du ska agera som senior systemingenjör. Beslut: D-030.

### Q-031 Agilt upplägg
- **Fråga:** Hur ska vi jobba agilt?
- **Varför:** Rytmen avgör när krav baslinjeras och när vi visar resultat.
- **Förslag:** Iterationer på två veckor. Varje iteration börjar med planering och slutar med demo, retrospektiv och en taggad baslinje.
- **Svar (2026-12-05):** Vi är två, där du är senior systemingenjör, utvecklare och testare. Vi jobbar kontinuerligt i epics som bryts ner i paket. Jag som intressent och produktägare bestämmer vilka leveranser som skeppas. Beslut: D-031.

### Q-032 Roller och godkännanden
- **Fråga:** Vem godkänner krav, kod och releaser?
- **Varför:** Tydliga roller krävs för spårbara beslut.
- **Förslag:** Du är produktägare och godkänner kravbaslinjer, pull requests och releaser. Claude skriver utkast, kod och tester.
- **Svar (2026-12-05):** Ja. Beslut: D-032.

### Q-033 Git-flöde
- **Fråga:** Vilket git-flöde ska vi följa?
- **Varför:** Flödet avgör hur ändringar granskas och spåras.
- **Förslag:** Skyddad main-gren, korta feature-grenar, pull requests med granskning, Conventional Commits med krav-ID och semantisk versionering.
- **Svar (2026-12-05):** Håller med. Jag vill ha release-brancher, så att jag kan ställa mig på en RBxxx och bygga och demo när som helst. Beslut: D-033.

### Q-034 Process-skills
- **Fråga:** Hur hårt ska skills och kontroller övervaka processen?
- **Varför:** Varningar ger flexibilitet, blockeringar ger garanti.
- **Förslag:** Tre skills: kravgranskning, utvecklingsprocess med Definition of Ready och Definition of Done, samt git-process. De varnar lokalt och blockerar i CI.
- **Svar (2026-12-05):** Du vet bäst. Beslut: D-034.

## H. Uppföljning efter svaren 2026-12-05

### Q-036 Paket i piloten
- **Fråga:** Ska piloten bara innehålla personbil B, eller alla fem kategorierna?
- **Varför:** Varje kategori kräver eget innehåll och en egen provsimulering. Fler kategorier förlänger tiden till pilot.
- **Förslag:** Bara B i piloten. Därefter moped AM och MC A, sist lastbil C och buss D.
- **Svar (2026-12-05):** Ok, bara personbil B i piloten. Därefter moped AM och MC A, sist lastbil C och buss D. Beslut: D-036.

### Q-037 Innehåll utan trafiklärare
- **Fråga:** Godkänner du att AI skriver egna frågor utifrån offentliga källor, att en andra AI-agent verifierar varje fråga mot källan och att du som produktägare godkänner stickprov före publicering?
- **Varför:** Teoricentralens frågor och texter är upphovsrättsskyddade, och en frågebank skyddas dessutom som sammanställning enligt 49 § upphovsrättslagen. Kontot kan användas för att analysera funktioner, men inte innehållet. Lagar, förordningar och myndighetsföreskrifter, där kursplanerna och vägmärkena ingår, har inget upphovsrättsskydd enligt 9 § upphovsrättslagen.
- **Förslag:** Varje fråga hänvisar till den paragraf den bygger på. Det gör innehållet spårbart och förklaringarna trovärdiga. En trafiklärare granskar när intäkterna tillåter.
- **Svar (2026-12-05):** Godkänt, i alla fall under pilotfasen så att vi får en känsla för appen. Upplägget prövas igen före publik lansering. Beslut: D-037.

### Q-038 Pilotens form och bolaget
- **Fråga:** Ska piloten vara sluten med inbjudna testare via TestFlight och Google Plays interna test, eller publik i butikerna? När startar vi bolaget?
- **Varför:** BankID i produktion, betalning med Swish och kort och ett App Store-konto som organisation kräver ett bolag. I en sluten pilot kan testarna logga in med e-post eller test-BankID.
- **Förslag:** Sluten pilot med 20 till 50 elever i fyra till sex veckor. Bolaget startas före den publika lanseringen.
- **Svar (2026-12-05):** Jag vet inte. Beslutet delegeras därför till Claude utifrån svaret på Q-039: sluten pilot med inbjudna testare, distribuerad gratis via Expo Go på iPhone och installationsfil på Android. Inget bolag behövs under piloten. Bolaget blir en beslutspunkt före publik lansering. Beslut: D-038.

### Q-039 Driftbudget i piloten
- **Fråga:** Hur mycket får driften kosta per månad under piloten?
- **Varför:** AI-anrop, BankID-inloggningar, molndrift och utvecklarkonton kostar löpande. Budgeten styr modellval och arkitektur för AI-funktionerna.
- **Förslag:** Ett tak per månad som AI-funktionerna designas för att hålla sig under.
- **Svar (2026-12-05):** Allt ska börja gratis. Med pilot menas en demo och en testversion. Beslut: D-039.

## Antaganden

Antagandena gäller tills produktägaren säger emot. De blir krav eller beslut när de bekräftas.

| ID | Antagande |
|---|---|
| A-001 | All användardata lagras inom EU/EES och hanteras enligt GDPR. |
| A-002 | Vi skriver eget innehåll. Inga frågor kopieras från myndigheter eller konkurrenter. |
| A-003 | Appen visar ingen reklam. |
| A-004 | Provsimuleringar följer respektive myndighets aktuella format och uppdateras när formatet ändras. |
| A-005 | Systemet består av mobilappar, ett backend med API, ett webbaserat redaktörsverktyg och integrationer mot betalning. |

## Förslag på kravkedja och spårbarhet

```
Affärsmål (BG)
  └─ Intressentbehov (STK)
       └─ Systemkrav (SYS)
            └─ Mjukvarukrav per delsystem (SWR-APP, SWR-API, SWR-CMS, SWR-ADM)
                 ├─ User stories i backloggen
                 ├─ Kod: commits och pull requests med krav-ID
                 └─ Testfall (TC) ─ Testresultat (TR)
```

- Varje element har ett unikt ID, en status och länkar uppåt och nedåt.
- Beslut (D), frågor (Q), antaganden (A), möjligheter (OPP) och arkitekturbeslut (ADR) har egna ID och kan refereras från kraven.
- Ett skript genererar spårbarhetsmatrisen och stoppar bygget i CI om något krav saknar förälder, test eller verifieringsmetod.
- Kraven baslinjeras per iteration med en git-tagg. Ändringar efter baslinje går via pull request.
- Varje krav ska uppfylla kvalitetskriterierna i ISO/IEC/IEEE 29148: nödvändigt, entydigt, verifierbart, genomförbart, spårbart, konsistent, komplett och singulärt.
