// The privacy notice and the terms of use of the pilot (SYS-144,
// SWR-APP-082, SWR-APP-083). During the pilot, they are in Swedish only, as
// the content is (D-115). The privacy notice follows section 4 of the data
// inventory (docs/decisions/data-inventory.md) and changes with it: a change
// gets a new version and date. Testers under 18 are invited only after a
// guardian has accepted the terms (D-123).
import type { Controller } from './controller';

/** The legal documents that the app shows. */
export type LegalDocumentId = 'privacy' | 'terms';

interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export interface LegalDocument {
  version: string;
  /** The date from which this version applies, such as 2026-12-13. */
  date: string;
  sections: LegalSection[];
}

/** What a build without the controller's name and address shows in their place. */
const missing = {
  name: 'den personuppgiftsansvarige (namnet saknas i den här versionen av appen)',
  email: 'adressen som saknas i den här versionen av appen',
};

/** A legal document, with the controller's name and address in it. */
export function legalDocument(
  id: LegalDocumentId,
  responsible: Controller | undefined,
): LegalDocument {
  const { name, email } = responsible ?? missing;
  return id === 'terms' ? termsOfUse(name, email) : privacyNotice(name, email);
}

function privacyNotice(name: string, email: string): LegalDocument {
  return {
    version: '1.13',
    date: '2026-12-25',
    sections: [
      {
        heading: 'Vem som ansvarar',
        paragraphs: [
          `Teoriproffs är en app som hjälper dig att plugga till kunskapsprovet för körkort B. Under piloten finns inget företag bakom appen. ${name} driver piloten som privatperson och är personuppgiftsansvarig för dina personuppgifter.`,
          `Du når ${name} på ${email}.`,
        ],
      },
      {
        heading: 'Ditt konto och din inloggning',
        paragraphs: [
          'När du blir inbjuden sparar vi din e-postadress och hur länge din åtkomst gäller. När du loggar in första gången skapas ett konto med din e-postadress och ett slumpat konto-id. Vi använder uppgifterna för att logga in dig med engångskoder och för att skicka meddelanden om ditt konto. Byter du e-postadress får den gamla adressen ett meddelande om bytet, och sedan sparas den inte.',
          'En inloggningskod skickas med e-post, gäller i 10 minuter och sparas bara som ett kontrollvärde (en hash). Vi sparar också när du ber om en kod, i en timme, så att ingen kan skicka fler än fem koder i timmen till din adress. En inloggning på en telefon gäller tills du loggar ut, eller tills 90 dagar har gått sedan appen senast kontaktade servern.',
        ],
      },
      {
        heading: 'Ditt plugg',
        paragraphs: [
          'Appen sparar dina svar på frågorna, med tiden och om svaret var rätt, dina provsimuleringar, de frågor som du har sparat och dina inställningar, till exempel språk och uppläsningens hastighet. Vi använder dem för att visa hur det går för dig, välja frågor åt dig, uppskatta hur redo du är för provet och synka mellan dina enheter. Dina svar och inställningar synkas till servern när du är inloggad. De frågor som du har sparat finns bara på telefonen.',
          'I Teorikunskap sparar appen dina svar i kontrollerna, med tiden och om svaret var rätt, för att visa vilka moment du har förstått, och vilken lektion du senast öppnade, för att visa den överst. Båda finns än så länge bara på telefonen.',
          'I Vägmärken sparar appen dina svar om skyltarna, med tiden, vilken skylt frågan gällde och vilken du valde, för att visa vilka skyltar du kan, välja vilka som kommer härnäst och ställa skyltar som du har blandat ihop mot varandra. Svaren finns än så länge bara på telefonen.',
          'Appen räknar hur länge du pluggar varje dag och i vilken del av appen, till exempel Teorikunskap eller Övning, för att planera din dag och visa hur dina dagar har gått. Tiden räknas medan du har en lektion, en kontroll, en övning eller ett prov framför dig, och den stannar efter tre minuter utan att du rör skärmen. Uppgiften finns än så länge bara på telefonen.',
          'Medan du gör ett prov sparar appen vilka frågor du har markerat för att se dem igen. Markeringarna tas bort när du lämnar in eller avslutar provet. Appen minns också vilken provtid du valde senast, så att du slipper välja om. Uppgifterna finns bara på telefonen.',
          'Din plan sparar den ordning och det dagsmål som planen satte när du började dagen, så att de gäller hela dagen, vilken dag du blev provklar, för att visa det överst, och att du har sett din första bild av var du står, så att den bara visas en gång. Uppgifterna hör till ditt konto och finns än så länge bara på telefonen.',
          'Provar du appen utan konto finns dina svar bara på telefonen. När du loggar in skickas dina svar på gratisfrågorna till ditt konto, så att du behåller det du har gjort.',
          'Efter din första inloggning kan du berätta vad du vill att appen kallar dig, till exempel ditt förnamn eller ett smeknamn, välja en tecknad bild som står för dig, och säga vilket körkort du pluggar för, hur långt du har kommit med teorin och vilken dag ditt prov är. Appen tar inga foton. Svaren är frivilliga. Appen använder dem för att hälsa på dig, för att välja var din övning börjar och för att räkna ner till provet, och bara du ser dem. De sparas på telefonen och med ditt konto, så att de följer med till varje telefon där du loggar in, och de raderas med kontot.',
          'Rapporterar du resultatet från ditt riktiga kunskapsprov sparar vi datumet, behörigheten, vilket försök det var, om du klarade provet och appens uppskattning av hur redo du var den dagen. Det gör du frivilligt. Vi använder uppgifterna för att mäta hur många som klarar provet och för att göra uppskattningen bättre.',
        ],
      },
      {
        heading: 'AI-coachen',
        paragraphs: [
          'När du ställer en fråga till coachen tar vi först bort e-postadresser, telefonnummer och personnummer ur den. Frågan skickas sedan till en AI-modell hos Amazon Web Services i EU, tillsammans med övningsfrågan, dess förklaringar och de lagtexter som den hänvisar till. Ditt namn, din e-postadress och ditt konto-id skickas inte med, och Amazon sparar inte frågan.',
          'Vi sparar dina frågor och coachens svar i 90 dagar efter det senaste meddelandet, så att du kan ställa följdfrågor. De sparas också på telefonen, så att du kan läsa dem igen. Vi räknar också hur många frågor du har ställt under dagen, för att kunna begränsa antalet.',
        ],
      },
      {
        heading: 'Felrapporter, enkäter och uppehåll',
        paragraphs: [
          'Felrapporter om frågor, svar på enkäter och skälet till att du tog ett uppehåll lämnar du frivilligt. De sparas med ett slumpat analys-id i stället för ditt konto-id. Ur fritexterna i enkätsvar och i skälen till ett uppehåll tar vi bort e-postadresser, telefonnummer och personnummer.',
          'Vi använder uppgifterna för att rätta fel i innehållet, mäta vad testarna tycker om appen och förstå varför någon slutar använda den.',
        ],
      },
      {
        heading: 'Hur appen fungerar',
        paragraphs: [
          'När appen startar skickar den appens version, telefonens plattform och dess systemversion med ditt analys-id, så att vi kan mäta hur appen används under piloten. Om appen kraschar skickar den en kraschrapport, som inte innehåller e-postadresser, koder eller text som du har skrivit. Kraschrapporter raderas efter 90 dagar.',
          'Servern sparar loggar över sina anrop i 7 dagar, utan din IP-adress. Din IP-adress syns för servern när appen kontaktar den, när du laddar ner appen och när appen letar efter uppdateringar, men den sparas inte.',
          'Appen innehåller inget annons-id och inga verktyg som spårar dig.',
        ],
      },
      {
        heading: 'E-post',
        paragraphs: [
          'Inbjudningar, inloggningskoder och meddelanden om ditt konto skickas med Scaleways e-posttjänst. Scaleway raderar innehållet i ett mejl när det har levererats. Mottagaren, ämnesraden, tiden och om mejlet kom fram sparas hos Scaleway så länge vi skickar från samma avsändardomän. Raderas ditt konto ber vi Scaleway att radera även de uppgifterna.',
        ],
      },
      {
        heading: 'På din telefon',
        paragraphs: [
          'På telefonen sparar appen dina svar, dina svar i kontrollerna i Teorikunskap, dina svar om skyltarna i Vägmärken och den lektion som du senast öppnade, hur länge du har pluggat varje dag, din plan för dagen, den provtid som du senast valde, dina inställningar, de frågor som du har sparat, dina frågor till coachen med svaren, dina svar om dig själv, dina köp och vilken dag din tillgång tog slut. Rapporter som väntar på att skickas ligger kvar tills servern har tagit emot dem. Appen sparar också när du senast använde den, för att kunna fråga varför efter ett uppehåll, och den uppgiften lämnar aldrig telefonen. Din inloggning sparas i telefonens säkra lagring.',
          'Loggar flera personer in på samma telefon har varje konto sina egna uppgifter där, och de blandas aldrig. Det första kontot tar med sig det som har gjorts utan konto. När du loggar ut visar appen dina uppgifter tills någon annan loggar in.',
          'Laddar du ner ett kvitto får du en fil med köpet och din e-postadress. Appen gör filen på telefonen, och den skickas bara dit du själv väljer.',
          'Uppgifterna på telefonen finns kvar tills du tar bort appen eller rensar dess data.',
        ],
      },
      {
        heading: 'Rättslig grund',
        paragraphs: [
          'Det som behövs för att appen ska fungera enligt användarvillkoren, alltså kontot, inloggningen, dina svar, dina inställningar, dina svar om dig själv och coachen, behandlar vi för att fullgöra avtalet med dig (artikel 6.1 b i dataskyddsförordningen).',
          'Inbjudningarna, gränsen för antalet koder, felrapporterna, provresultaten, enkäterna, uppgifterna om appstarter och krascher och loggarna behandlar vi med stöd av vårt berättigade intresse av att driva piloten, rätta fel och göra appen bättre (artikel 6.1 f). De är frivilliga, pseudonyma eller sparas en kort tid. Du kan invända mot dem.',
          'Vi använder inte samtycke som rättslig grund.',
        ],
      },
      {
        heading: 'Hur länge vi sparar uppgifterna',
        paragraphs: [
          'Ditt konto och dina uppgifter på servern sparas tills 24 månader har gått sedan din sista åtkomst tog slut, eller tills du ber oss att radera kontot. Kortare tider gäller för inloggningskoder (10 minuter), förfrågningar om koder (en timme), loggar (7 dagar), coachens samtal (90 dagar efter det senaste meddelandet) och kraschrapporter (90 dagar). En inbjudan som aldrig används raderas 60 dagar efter att den skickades.',
          'När kontot raderas tas analys-id:t bort, och det som sparats under det kan inte längre kopplas till dig. Kommentarerna i dina felrapporter och fritexterna i dina enkätsvar raderas då. Resten av felrapporterna sparas utan koppling till dig, som en del av innehållets historik.',
        ],
      },
      {
        heading: 'Vilka som tar del av uppgifterna',
        paragraphs: [
          'Scaleway SAS i Frankrike driver servern, databasen, e-posten och loggarna åt oss, och allt lagras i Paris. Amazon Web Services tar emot frågorna till coachen och besvarar dem med AI-modeller i EU. Båda är personuppgiftsbiträden: de får bara behandla uppgifterna enligt våra instruktioner och sina personuppgiftsbiträdesavtal.',
          'Uppgifterna behandlas inom EU. För Amazon Web Services gäller EU:s standardavtalsklausuler om uppgifterna någon gång skulle nås från ett land utanför EU och EES.',
          'Vi säljer aldrig dina uppgifter och lämnar dem inte till annonsörer.',
        ],
      },
      {
        heading: 'Automatiska bedömningar',
        paragraphs: [
          'Appen väljer frågor åt dig och uppskattar hur redo du är för provet utifrån dina svar. Bedömningarna påverkar bara vad appen visar och har inga rättsliga följder för dig.',
        ],
      },
      {
        heading: 'Om du är under 18 år',
        paragraphs: [
          'Du kan vara testare från 15 års ålder. Är du under 18 år bjuder vi in dig först när din vårdnadshavare har godkänt användarvillkoren. Rättigheterna nedan är dina, och din vårdnadshavare kan hjälpa dig att använda dem.',
        ],
      },
      {
        heading: 'Dina rättigheter',
        paragraphs: [
          'Du har rätt att få veta vilka personuppgifter vi har om dig och få en kopia av dem, att få felaktiga uppgifter rättade, att få dina uppgifter raderade, att begränsa behandlingen och att invända mot behandling som bygger på vårt berättigade intresse. Du har också rätt att få ut de uppgifter som du själv har lämnat i ett maskinläsbart format.',
          `Skriv till ${email} för att använda dina rättigheter. Under piloten hanteras förfrågningarna för hand, och du får svar inom en månad.`,
          'Tycker du att vi behandlar dina personuppgifter fel kan du klaga hos Integritetsskyddsmyndigheten (IMY), www.imy.se.',
        ],
      },
      {
        heading: 'Ändringar',
        paragraphs: [
          'Ändras det här meddelandet får det en ny version och ett nytt datum. Den gällande versionen finns alltid i appens inställningar.',
        ],
      },
    ],
  };
}

function termsOfUse(name: string, email: string): LegalDocument {
  return {
    version: '1.1',
    date: '2026-12-24',
    sections: [
      {
        heading: 'Om tjänsten',
        paragraphs: [
          'Teoriproffs är en app som hjälper dig att plugga till kunskapsprovet för körkort B. Appen finns just nu som en sluten pilot för inbjudna testare, och piloten kostar ingenting.',
          `${name} driver piloten som privatperson. Du når ${name} på ${email}.`,
        ],
      },
      {
        heading: 'Vem som kan vara testare',
        paragraphs: [
          'Du behöver en inbjudan till din e-postadress, och du måste vara minst 15 år. Är du under 18 år måste din vårdnadshavare godkänna de här villkoren innan du blir inbjuden.',
          'Kontot är personligt. Låt ingen annan använda dina inloggningskoder eller ditt konto.',
        ],
      },
      {
        heading: 'Din åtkomst',
        paragraphs: [
          'Din inbjudan anger hur länge du har åtkomst till appens innehåll. Piloten kan ändras, pausas eller avslutas. Om det går får du veta det i förväg.',
        ],
      },
      {
        heading: 'Så får du använda appen',
        paragraphs: [
          'Appen är till för ditt eget plugg. Du får inte kopiera, sälja eller sprida frågorna, förklaringarna eller annat innehåll i appen.',
          'Du får inte försöka komma åt delar av tjänsten som du inte har tillgång till, belasta den onormalt eller använda AI-coachen till annat än frågor om körkortsteori.',
        ],
      },
      {
        heading: 'Innehållet och AI-coachen',
        paragraphs: [
          'Frågorna och förklaringarna bygger på lagar och föreskrifter, men de kan innehålla fel. Rapportera gärna fel i appen, så rättar vi dem.',
          'AI-coachens svar skapas av en AI-modell och kan vara fel. Det är lagtexten som gäller.',
          'Appen är ett stöd för ditt plugg. Den ersätter inte körskolan eller ditt eget ansvar i trafiken, och den lovar inte att du klarar provet.',
        ],
      },
      {
        heading: 'Ansvar',
        paragraphs: [
          'Under piloten tillhandahålls appen i befintligt skick och utan garantier. Vi ansvarar inte för skador som uppstår för att appen inte fungerar eller innehåller fel, utom när lagen säger något annat.',
        ],
      },
      {
        heading: 'Dina personuppgifter',
        paragraphs: [
          'Hur vi behandlar dina personuppgifter står i integritetsmeddelandet, som du hittar i appens inställningar.',
        ],
      },
      {
        heading: 'Ändringar av villkoren',
        paragraphs: [
          'Ändras villkoren får de en ny version och ett nytt datum. Om en ändring är viktig för dig får du veta det i appen eller med e-post innan den börjar gälla.',
        ],
      },
      {
        heading: 'Om du vill sluta',
        paragraphs: [
          `Du kan sluta använda appen när du vill. Vill du att ditt konto raderas skriver du till ${email}. Vi kan stänga ett konto som används i strid med de här villkoren.`,
        ],
      },
      {
        heading: 'Lag',
        paragraphs: ['Svensk lag gäller för de här villkoren.'],
      },
    ],
  };
}
