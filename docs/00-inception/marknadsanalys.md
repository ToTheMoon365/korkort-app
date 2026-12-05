---
id: INC-001
titel: Marknadsanalys och inspiration
typ: underlag
iteration: 0
status: utkast
version: 0.2
datum: 2026-12-05
författare: Claude (utkast)
granskare: Produktägare
---

# Marknadsanalys och inspiration

Underlag för Iteration 0. Dokumentet är källa när vi formulerar affärsmål, intressentbehov och systemkrav. Siffrorna hämtades 2026-12-05. Uppgifter som bygger på aktörernas egna påståenden eller på sekundära källor är markerade och ska verifieras innan de används i affärsbeslut.

## 1. Sammanfattning

- **Sverige har en stor olöst smärtpunkt.** Under 2025 gjordes 370 861 kunskapsprov för behörighet B och bara 40,6 % godkändes. Varje nytt försök kostar 420 kr dagtid och 520 kr kvällar och helger.
- **Privatister är den mest utsatta gruppen.** Enligt en sekundär källa godkänns 36 % av alla prov nationellt, mot 72 % för elever som läst teori på trafikskola.
- **Marknaden har fyra typer av aktörer:** konsumentappar (iKörkort, Zutobi, Körkortonline), digitala trafikskolor med egen app (Trafiko, My Driving Academy), plattformar som säljs via trafikskolor (STR:s Körkortsboken och Elevcentralen, Teoricentralen) samt små appar för enskilda språk.
- **Trafikskolekanalen är mest lönsam.** Teoricentralen omsatte 31,0 MSEK 2025 med 37 % vinstmarginal och sex anställda. Konsumentappen iKörkort omsatte 8,3 MSEK. Se avsnitt 3.1 och [konkurrent-teoricentralen.md](konkurrent-teoricentralen.md).
- **Klara-provet-garanti är standard i Norden.** Trafiko, danska Teorikortet och flera norska appar lämnar pengarna tillbaka om eleven inte klarar provet.
- **Gamification finns hos de ledande** i form av poäng, nivåer, topplistor och spellägen. AI används än så länge sparsamt, främst av Simply Teori i Danmark och Drivly i Norge.
- **Språk är den största luckan.** Trafikverkets B-prov finns på 15 språk utöver svenska. De stora apparna täcker i regel svenska och engelska, ibland arabiska och persiska. Övriga språk täcks av små separata appar.
- **Ingen aktör täcker hela Norden med lokalt anpassat innehåll.** Zutobi är svenskt men satsar främst på USA, Storbritannien och Australien.
- **Kvalitet är en möjlig differentiering.** Flera aktörer har låga betyg på Trustpilot med klagomål på fel i frågorna.
- **Regelverket förändras.** Godkänt kunskapsprov gäller ett år sedan 19 augusti 2026. Introduktionsutbildningen för privat övningskörning är slopad sedan 1 augusti 2026. EU:s nya körkortsdirektiv inför nya provområden som ska vara på plats senast i november 2028.

## 2. Provformat och volymer per land

| Land | Ansvarig myndighet | Teoriprov behörighet B | Volym | Andel godkända |
|---|---|---|---|---|
| Sverige | Trafikverket (prov), Transportstyrelsen (regler) | 70 flervalsfrågor, minst 52 poäng, 50 minuter. Ett prov per dag och behörighet. Svenska plus 15 språk, svensk uppläsning kan väljas. | 370 861 prov 2025 | 40,6 % 2025 |
| Norge | Statens vegvesen | 45 frågor, minst 38 rätt, 90 minuter. Två veckors väntan efter underkänt. Bokmål, nynorsk, nordsamiska, engelska, arabiska, sorani och turkiska. | 137 772 B-prov 2025, 205 615 prov totalt | ca 60 % 2025, alla klasser |
| Danmark | Færdselsstyrelsen | 25 bildbaserade frågor, högst 5 fel. Myndighetens testprov utökades från 10 till 25 frågor i april 2026. | Ingen teorisiffra hittad. Ca 158 000 praktiska prov för B 2024. | Ej hittat |
| Finland | Traficom, prov hos Ajovarma | Görs på surfplatta: textfrågor, bildsituationer och riskidentifiering, ca 30 minuter. Strukturen måste verifieras hos Traficom. Godkänt prov gäller ett år. | Ej hittat | 77 % efter skärpt prov, tidigare nästan 90 % (odaterad källa) |

Trafikverket publicerar inte provfrågorna. Alla aktörer skriver egna frågor utifrån Transportstyrelsens kursplaner.

## 3. Konkurrenter i Sverige

| Aktör | Typ | Affärsmodell och pris | Styrkor | Svagheter och luckor |
|---|---|---|---|---|
| iKörkort (Boboshi AB) | Konsumentapp | Engångsköp med livstidsåtkomst, inga köp i appen och ingen reklam. 14,99 USD respektive 17,99 € i utländska butiker. Separata appar för moped (149 kr) och MC. | Starkt varumärke och utmärkelser enligt egen uppgift. Smarta övningsprov, temaprov, vägmärkesprov, egna prov och spelläget "Körkortsspelet". Familjedelning för upp till sex personer. | En app per behörighet. Ingen synlig kanal mot trafikskolor. |
| Trafiko (Trafiko AB) | Digital trafikskola | Gratis att ladda ner, full teoriåtkomst 299 kr enligt App Store. Intensivkurser, körlektioner med upphämtning och riskutbildning på 33 orter. | Klara-provet-garanti med pengarna tillbaka för teorin. Ljudbok, vägmärkesspel och poäng. Teori på svenska, engelska, arabiska och persiska enligt appbeskrivning. Över 30 000 elever per år och betyg 4,8 enligt egen uppgift. | Bara B och AM. Konkurrerar med trafikskolorna, vilket öppnar för oss att bli trafikskolornas partner. |
| Körkortsboken (STR) | Branschförbundets officiella app | 48 timmar gratis, därefter åtkomst i 1, 3, 6 eller 12 månader. | Branschens officiella material och nära koppling till trafikskolorna. | Enstaka omdömen om krascher och inloggningsproblem (anekdotiskt). |
| Elevcentralen (STR Service AB) | Plattform för trafikskolor | Säljs via trafikskolan. | Bokning, meddelanden, uppföljning av utbildningen och betalningar. Stark inlåsning hos trafikskolorna. | Inte i första hand teoriträning. |
| Teoricentralen (Teoricentralen Sverige AB) | Plattform och affärssystem för trafikskolor | Trafikskolan aktiverar elevens konto och köper ett affärssystem för bokning, betalning och kommunikation. Inga publika priser. | Täcker nästan alla behörigheter, även tunga fordon, taxi och YKB. Video, AI-vägledning, uppläsning och BankID. 4,7 i betyg från cirka 6 700 betyg. | Färska omdömen om instabilitet och upprepade frågor. Bara svenska och engelska i appen. Ingen direktförsäljning till privatister. |
| Zutobi (Gävle, grundat 2018) | Konsumentapp och B2B | Freemium med prenumeration. I USA ca 4,99 USD per vecka eller 9,99 USD per månad enligt tredjepartsanalys. B2B-produkten Zutobi Instructor för trafikskolor. | Sammanfattad körkortsbok, provsimulator och hundratals bilder. Poäng, nivåer och tävling mot vänner. Synk mellan webb och mobil. Finns i SE, US, UK, AU, DE och FR. | I Sverige bara B. Fokus på andra marknader. |
| Körkortonline.se | Webbtjänst sedan 2007 | Gratis demo, köp av 1000 frågor med förklaringar. Pengarna tillbaka om högst tre prov är gjorda. | Följer kursplanen enligt egen uppgift. Svenska, engelska och arabiska. | Webbfokus. |
| Mitt Körkort (My Driving Academy) | Trafikskolekedjans app | Kopplad till kedjans utbildningar. | 1000 frågor kvalitetssäkrade av legitimerade trafiklärare. Betyg 4,5. | Knuten till en kedja. |
| Övriga konsumentappar | Konsumentappar | Varierar. | Körkort Idag: gratis, inget konto, broms- och reaktionssimulator. Fixa Körkort: över 850 frågor med förklaringar. Även Körkortsfrågor, Ta Körkort Nu, Körkorttesten och Körkortssidan. | Små aktörer med begränsad bredd. |
| Språkappar | Nischappar | Ofta 19,99 USD per app. | SETR AB (persiska, somaliska, tigrinja), Teori på Arabiska, Somaliska och Tigrinja, TeoriArabiska (gratis). | En app per språk, ingen samlad lösning. |

### 3.1 Omsättning hos svenska aktörer

| Aktör | Bolag | Modell | Omsättning | Resultat efter finansnetto | Anställda |
|---|---|---|---|---|---|
| Trafiko | Trafiko AB | Digital trafikskola med körlektioner och teori | 80,3 MSEK 2025 | 5,1 MSEK | 51 |
| Teoricentralen | Teoricentralen Sverige AB | Plattform och affärssystem via trafikskolor | 31,0 MSEK 2025 | 11,5 MSEK | 6 |
| iKörkort | Boboshi AB | Konsumentapp med engångsköp | 8,3 MSEK, räkenskapsår till augusti 2025 | 1,7 MSEK | 3 |

Källa: allabolag.se. Trafiko AB:s registrering beskriver körkortsutbildning och utbildningsmaterial men nämner inte trafiko.se, så kopplingen är trolig men inte bekräftad. Trafikos omsättning består sannolikt till största delen av körlektioner och är inte jämförbar med ren teoriförsäljning. Bolagen bakom Zutobi och STR:s appar hittades inte.

## 4. Konkurrenter i Norge, Danmark och Finland

### Norge

- **Teoriappen / teoritentamen.no** marknadsför sig som Norges mest sålda övningsapp och är utvecklad med Norges Trafikkskoleforbund. Den täcker B, A1, A2, A, AM, S, C, C1, D och D1 samt skyltprov. Betyget på Trustpilot är cirka 2,4 av 5.
- **Teoriprøven – bil** har klara-provet-garanti, snabbquiz, fullständiga prov, statistik och historik med förklaringar.
- **Drivly** är en ny app med garanti, spel, priser och AI. Den täcker bil, MC och moped.
- **Teoriprøven Nå** kräver prenumeration för full användning.

### Danmark

- **Teorikortet** kallar sig Danmarks mest använda teoriapp med över 445 000 användare sedan 2022 (egen uppgift). Den täcker bil, MC och liten moped på danska och engelska, med prenumeration och pengarna tillbaka-garanti. Omdömena på Trustpilot är övervägande positiva.
- **Teoriundervisning.dk** riktar sig till körskolor, kopplar eleven till körläraren och är utvecklad i dialog med Færdselsstyrelsen.
- **Simply Teori** är gratis och låter AI sätta ihop prov utifrån elevens svagheter. Den täcker bara B än så länge.
- **McTeori** har 2,6 på Trustpilot med klagomål på fel i proven.

### Finland

- Utbudet av kvalitetsappar är svagt. Easy Quizzz är en generisk tjänst för många länder med tveksam kvalitet. Därutöver finns små appar som Ajokortti Harjoitus 2026 och CodeFI.
- Provet innehåller riskidentifiering och bildsituationer, vilket kräver mer avancerat innehåll än textfrågor.
- Finland har två officiella språk, finska och svenska.

## 5. Internationell inspiration

- **Zutobi** i USA, Storbritannien och Australien använder freemium med vecko- eller månadsprenumeration, gamification och en B2B-produkt för trafikskolor. UK-appen anger över 250 000 användare per månad.
- **Storbritannien:** den officiella appen från DVSA nådde en miljon användare redan 2017. Brittiska appar kombinerar övningsfrågor med videoklipp för riskprovet (hazard perception).
- **Återkommande mönster:** klara-provet-garantier, veckoprenumerationer i USA, adaptiv träning och tydlig progress mot att vara redo för provet.

## 6. Regelverk och omvärld som påverkar kraven

| Område | Vad som gäller | Påverkan på kraven |
|---|---|---|
| Kunskapsprov B (SE) | 70 frågor, minst 52 poäng, 50 minuter, ett prov per dag och behörighet. | Provsimuleringen ska efterlikna formatet och kunna uppdateras när det ändras. |
| Giltighet (SE) | Godkänt kunskapsprov gäller ett år från 19 augusti 2026, tidigare fyra månader. | Längre studiefönster. Påverkar paketens längd och prissättning. |
| Introduktionsutbildning (SE) | Kravet för privat övningskörning B är slopat från 1 augusti 2026. Handledaren måste fortfarande godkännas av Transportstyrelsen. | Handledare får mindre stöd, vilket öppnar för ett handledarläge i appen. |
| Riskutbildning (SE) | Riskutbildning krävs före prov för B och MC. | Innehåll och påminnelser om riskutbildning, eventuellt bokning senare. |
| Provspråk (SE) | Albanska, arabiska, BKS, engelska, finska, franska, persiska, ryska, somaliska, sorani, spanska, thailändska, tigrinja, turkiska och tyska. Anpassade prov med förlängd tid, muntligt prov eller tolk finns. | Flerspråksstöd och uppläsning bör finnas i arkitekturen från start. |
| Taxiförarlegitimation (SE) | Kräver B-körkort och 21 års ålder. Delprov 1 har 70 frågor med minst 48 rätt och delprov 2 har 50 frågor med minst 34 rätt, 50 minuter vardera, enligt Teoricentralen. | Kandidat för ett eget paket. Uppgifterna verifieras hos Trafikverket innan de blir krav. |
| EU:s körkortsdirektiv (EU) 2025/2205 | I kraft 25 november 2025 och ska vara nationellt infört senast 26 november 2028. Nya provområden: döda vinklar, förarstödsystem, säker dörröppning, distraktion från mobiltelefon och oskyddade trafikanter. Övningskörning från 17 år i hela EU, minst två års prövotid och digitalt körkort senast 2030. | Innehållsplattformen måste klara snabba uppdateringar och nya områden per land. |
| Tillgänglighetslagen (2023:254) | Gäller e-handelstjänster i appar sedan 28 juni 2025. Mikroföretag med färre än 10 anställda och högst 2 miljoner euro i omsättning eller balansomslutning är undantagna för tjänster. | Tillgänglighetskrav enligt WCAG och EN 301 549, även som konkurrensfördel. |
| App Store och Google Play | Digitalt innehåll som används i appen säljs i regel via butikernas betalsystem. I EU tillåter Apple länkar till köp utanför appen, men med avgifter och rapporteringskrav. Reglerna prövas fortfarande av EU-kommissionen. | Betalarkitekturen måste kunna hantera både köp i appen och webbköp. |
| GDPR | Barns samtycke till informationssamhällets tjänster gäller från 13 år i Sverige. Många elever är 15 till 17 år. | Krav på dataskydd, samtycke och koppling till förälder. |

## 7. Möjligheter

| ID | Möjlighet | Underlag |
|---|---|---|
| OPP-01 | Spårbar innehållskvalitet: varje fråga kopplad till ett kursplanemoment, granskad av trafiklärare, versionerad och med felrapportering i appen. | Låga Trustpilot-betyg och klagomål på fel hos flera aktörer. |
| OPP-02 | Språkbredd: alla Trafikverkets 15 provspråk med granskade översättningar, uppläsning och byte mellan svenska och modersmål per fråga. | Stora appar täcker få språk och språkapparna är splittrade. |
| OPP-03 | Redo för provet: en mätare som visar sannolikheten att klara provet utifrån resultat per kursplaneområde. | Låg andel godkända, särskilt bland privatister. |
| OPP-04 | AI-coach som förklarar fel och skapar adaptiva prov, med mänsklig granskning av allt innehåll. | Få aktörer använder AI och de som gör det är nya. |
| OPP-05 | Handledarläge där elev och handledare kopplas ihop, delar progress och får stöd för övningskörningen. | Introduktionsutbildningen är slopad sedan augusti 2026. |
| OPP-06 | En plattform för hela Norden med landsspecifika paket. | Ingen aktör täcker alla fyra länderna och Finland saknar en kvalitetsledare. |
| OPP-07 | Trafikskolekanal med licenser och lärarvy för trafikskolor som inte vill vara beroende av STR eller av konkurrenten Trafiko. | Plattformar via trafikskolor är en etablerad kanal i alla nordiska länder. |
| OPP-08 | Fler paket än körkort: tunga fordon, taxi, YKB, båt, jakt och drönare på samma plattform. | Produktägarens vision och en generisk innehållsmodell. |
| OPP-09 | Snabb uppdatering av innehåll vid regeländringar, till exempel EU-direktivets nya provområden. | Direktiv (EU) 2025/2205 och svenska ändringar 2026. |
| OPP-10 | Tydlig prissättning med tidsbegränsad åtkomst utan dolda förnyelser och en klara-provet-garanti. | Garantier är standard i Norden och prismodellerna spretar mellan engångsköp, tidsbegränsad åtkomst och prenumeration. |

## 8. Källor

### Konkurrenter i Sverige
- [iKörkort i App Store](https://apps.apple.com/us/app/ikorkort/id356462130?l=en)
- [iKörkort Moped Lite i App Store](https://apps.apple.com/us/app/id1566838047)
- [Trafiko webbplats](https://trafiko.se/en)
- [Trafiko i App Store](https://apps.apple.com/se/app/trafiko/id1553065037?l=en)
- [Körkortsboken (STR) i App Store](https://apps.apple.com/us/app/id6450051169)
- [Elevcentralen i App Store](https://apps.apple.com/no/app/elevcentralen/id6448748865)
- [Teoricentralen](https://teoricentralen.se/en)
- [Zutobi Sverige](https://zutobi.com/se)
- [Zutobi i App Store](https://apps.apple.com/app/id1394069110)
- [Zutobi om företaget](https://zutobi.com/uk/about)
- [Zutobi prismodell, tredjepartsanalys](https://marlvel.ai/apps/com-waldenback-driverlicenseapp)
- [Zutobi Instructor, tredjepartskatalog](https://sourceforge.net/software/product/Zutobi-Instructor)
- [Körkortonline](https://korkortonline.se/en)
- [Mitt Körkort i App Store](https://apps.apple.com/se/app/mitt-k%C3%B6rkort/id1334597383)
- [Körkort Idag](https://mwm.ai/apps/krkort-idag/6670756283)
- [Fixa Körkort](https://mwm.ai/apps/fixa-krkort-frgor-teori/1455678857)
- [M3: fem appar för att plugga körkortsteorin](https://www.m3.se/article/1822383/5-appar-for-att-plugga-korkortsteorin.html)
- [Teori på Somaliska i App Store](https://apps.apple.com/us/app/id6475090124)
- [Teori på Tigrinja i App Store](https://apps.apple.com/us/app/id6755410517)
- [SETR AB på Google Play](https://play.google.com/store/apps/developer?id=SETR+AB)
- [TeoriArabiska i App Store](https://apps.apple.com/us/app/teoriarabiska/id1261100846?l=en)

### Norge
- [Teoriappen i App Store](https://apps.apple.com/us/app/-/id1397455462)
- [Teoriprøven – bil i App Store](https://apps.apple.com/no/app/teoripr%C3%B8ven-bil/id1558362529)
- [Drivly i App Store](https://apps.apple.com/no/app/drivly-best%C3%A5-teoripr%C3%B8ven/id6749489549?l=nb)
- [Teoriprøven Nå i App Store](https://apps.apple.com/us/app/-/id1550722990)
- [teoritentamen.no på Trustpilot](https://au.trustpilot.com/review/teoritentamen.no)
- [Statens vegvesen: gjennomføring av teoriprøven](https://www.vegvesen.no/forerkort/ta-forerkort/teoriprove/gjennomforing-av-teoriproven/)
- [Statens vegvesen: statistik 2025](https://www.vegvesen.no/om-oss/presse/aktuelt/2026/01/nesten-150-000-oppkjoringer-i-fjor/)
- [Provformat Norge, privat övningssida](https://autoviatest.com/no-NO/driving-test/norway)

### Danmark
- [Teorikortet i App Store](https://apps.apple.com/app/id1601922953)
- [Teorikortet på Trustpilot](https://www.trustpilot.com/review/teorikortet.dk)
- [Teoriundervisning.dk i App Store](https://apps.apple.com/dk/app/teoriundervisning-dk/id6467764463)
- [Simply Teori i App Store](https://apps.apple.com/ch/app/simply-teori/id6444752775)
- [McTeori på Trustpilot](https://www.trustpilot.com/review/www.mcteori.dk)
- [FDM: så blir du klar till teoriprøven](https://fdm.dk/guides/regler/saadan-bliver-du-klar-til-teoriproeven)
- [Lovguiden: testprøven utökas till 25 frågor](https://lovguiden.dk/det-offentlige/faerdselsstyrelsen/2026-04-14-teoriproeve-til-koerekort-test-udvides-fra-10-til-25-spoergsmaal)
- [Folketinget: antal praktiska prov](https://www.ft.dk/samling/20241/almdel/tru/spm/226/svar/2129063/3003983.pdf)

### Finland
- [MTV Uutiset om teoriprovet](https://www.mtvuutiset.fi/artikkeli/tallainen-autokoulun-teoriakoe-on-nykyisin-testaa-paasisitko-lapi/8711614)
- [A-Katsastus om teoriprovet](https://www.a-katsastus.fi/en/driving-licences-and-permits/what-happens-during-the-theory-test/)
- [Traficom statistik](https://tieto.traficom.fi/en/statistics/statistics-driving-and-theory-tests)
- [Traficom om ändrat teoriprov](https://www.traficom.fi/en/news/change-driver-training-evident-statistics-instruction-permit-teaching-provides-clear-benefits)
- [Easy Quizzz Finland](https://www.easy-quizzz.com/fi/ajokortti-teoriakoe/)

### Regelverk och statistik i Sverige
- [Trafikverket: kunskapsprov B](https://www.trafikverket.se/korkort/korkortsprov/personbil-och-latt-lastbil/kunskapsprov-b/)
- [Trafikverket: teoriprovet på annat språk](https://www.trafikverket.se/korkort/korkortsprov/personbil-och-latt-lastbil/teoriprovet-pa-annat-sprak/)
- [Trafikverket: anpassade teoriprov](https://www.trafikverket.se/korkort/ta-korkort/anpassade-teoriprov/)
- [Trafikverket: priser för prov](https://www.trafikverket.se/korkort/priser/)
- [Transportstyrelsen: körkortsprovet giltigt i ett år](https://www.transportstyrelsen.se/sv/om-oss/pressrum/nyhetsarkiv/2026/korkortsprovet-giltigt-i-ett-ar/)
- [Transportstyrelsen: introduktionsutbildningen tas bort](https://www.transportstyrelsen.se/sv/om-oss/pressrum/nyhetsarkiv/2026/introduktionsutbildningen-tas-bort--det-har-behover-du-ha-koll-pa/)
- [Riksdagen: beslut om slopad introduktionsutbildning](https://www.riksdagen.se/en/news/articles/2026/apr/22/the-requirement-for-an-introductory-course-for_cmsca322209-983c-4b8d-80e0-e0d7a160213cen/)
- [Transportstyrelsen: riskutbildning](https://www.transportstyrelsen.se/sv/vagtrafik/korkort/ta-korkort/riskutbildning/)
- [Börskollen: statistik 2025](https://www.borskollen.se/nyheter/27/77-000-underkandes-for-samma-misstag-pa-uppkorningen-nu-pekar-experterna-ut-orsaken)
- [Dagens PS: statistik 2025](https://www.dagensps.se/motor/sa-manga-tusentals-misslyckas-nar-de-ska-ta-korkort/)
- [TSFS 2012:41](https://transportstyrelsen.se/TSFS/TSFS%202012_41.pdf)

### EU, tillgänglighet och appbutiker
- [Direktiv (EU) 2025/2205 på EUR-Lex](https://eur-lex.europa.eu/eli/dir/2025/2205/oj/eng)
- [Europaparlamentet: moderniserade körkortsregler](https://www.europarl.europa.eu/news/en/press-room/20251016IPR30947/modernising-eu-driving-rules-to-increase-road-safety)
- [EU-kommissionen: reglerna träder i kraft](https://transport.ec.europa.eu/news-events/news/modernised-eu-rules-driving-licences-and-driving-disqualifications-enter-force-2025-11-25_en)
- [Europaparlamentets lagstiftningsobservatorium](https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1858724)
- [Lag (2023:254) om vissa produkters och tjänsters tillgänglighet](https://lagen.nu/2023:254)
- [Svensk Handel: vägledning om tillgänglighetslagen](https://www.svenskhandel.se/api/documents/tillganglighetslagen-vagledning.pdf)
- [Apple: DMA och appar i EU](https://developer.apple.com/support/dma-and-apps-in-the-eu)
- [MacRumors: Apples EU-regler juni 2025](https://www.macrumors.com/2025/06/26/app-store-eu-rule-change-dma)
- [RevenueCat: Apples EU-regler juni 2025](https://revenuecat.com/blog/growth/apple-eu-dma-update-june-2025)

### Företagsdata och Teoricentralen
- [Allabolag: Teoricentralen Sverige AB](https://www.allabolag.se/5590680848)
- [Allabolag: Trafiko AB](https://www.allabolag.se/5590695408)
- [Allabolag: Boboshi AB](https://www.allabolag.se/5593416547)
- [Teoricentralen i svenska App Store](https://apps.apple.com/se/app/teoricentralen-k%C3%B6rkort/id6470160190)
- [Teoricentralen: för trafiklärare](https://teoricentralen.se/en/educators)
- [Teoricentralen: vanliga frågor](https://teoricentralen.se/en/faq)
- [Teoricentralen: taxi](https://teoricentralen.se/en/taxi)

### Internationellt
- [DVSA: en miljon appanvändare](https://dvsadigital.blog.gov.uk/2017/01/20/one-million-appy-users/)
- [Driving Theory Test Kit UK i App Store](https://apps.apple.com/gb/app/driving-theory-test-kit-car-uk/id473919194)
- [Howden: bästa teoriapparna i Storbritannien](https://www.howdeninsurance.co.uk/personal/motor/young-driver/guides/best-theory-test-apps-for-learners-2025/)

## Ändringslogg

| Version | Datum | Ändring |
|---|---|---|
| 0.1 | 2026-12-05 | Första utkast. |
| 0.2 | 2026-12-05 | Fördjupning om Teoricentralen, omsättning hos svenska aktörer och taxiprovet. |
