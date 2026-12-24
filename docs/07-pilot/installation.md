---
id: PILOT-001
title: Installation Guide for Testers
type: guide
status: draft
version: 0.2
date: 2026-12-24
owner: Claude (senior systems engineer)
approver: Product Owner
---

<!--
This guide is in Swedish, because the pilot's testers read it (SWR-APP-137).
The rest of the repository is in English (D-100). The names of the buttons
and the messages are the app's Swedish texts in
apps/learner/src/i18n/texts/sv.json, and the subjects of the emails come from
services/api/src/mail.ts. Change the guide when they change. TC-APP-103
follows the guide on a clean Android 9 phone.
-->

# Installera Teoriproffs

Den här guiden visar hur du laddar ned Teoriproffs till din Android-telefon, installerar appen och loggar in.

## Innan du börjar

- Du behöver en Android-telefon med Android 9 eller senare. Vilken version telefonen har ser du i telefonens inställningar under **Om telefonen**.
- Piloten finns bara för Android. Teoriproffs kommer till iPhone först när appen lanseras.
- Du behöver mejlet med inbjudan. Det har ämnet "Inbjudan att testa Teoriproffs".
- Telefonen behöver internet när du laddar ned appen och loggar in.
- Är du under 18 år ska din vårdnadshavare ha godkänt användarvillkoren innan du blev inbjuden.

## 1. Ladda ned appen

1. Öppna inbjudan på telefonen.
2. Tryck på länken efter "Ladda ned appen". Sidan öppnas i webbläsaren.
3. Ladda ned appen från sidan. Filen slutar på .apk.
4. Varnar webbläsaren för att filen kan skada telefonen? Välj då att ladda ned den ändå.

Ladda bara ned Teoriproffs från länken i inbjudan.

## 2. Installera appen

1. Öppna filen när den har laddats ned. Tryck på **Öppna** i meddelandet från webbläsaren, eller öppna filen bland dina nedladdningar, till exempel i appen **Filer**.
2. Första gången frågar telefonen om webbläsaren får installera okända appar. Tryck på **Inställningar**, slå på **Tillåt från den här källan** och gå sedan tillbaka. Namnen kan skilja sig lite mellan olika telefoner.
3. Tryck på **Installera**.
4. Google Play Protect kan fråga om den ska söka igenom appen. Det går bra att låta den göra det. Varnar Play Protect för att appen är okänd kan du installera den ändå, ibland under **Mer information** och sedan **Installera ändå**.
5. Tryck på **Öppna** när installationen är klar. Appen heter Teoriproffs bland dina appar.

När appen är installerad kan du stänga av **Tillåt från den här källan** igen.

## 3. Logga in

Appen visar sina texter på telefonens språk om det är svenska, engelska, arabiska eller somaliska, och annars på svenska. Du kan byta språk under **Inställningar**. Den här guiden använder de svenska namnen.

1. Tryck på **Logga in** på startsidan.
2. Skriv e-postadressen som fick inbjudan.
3. Läs **Integritetsmeddelande** och **Användarvillkor**. Du öppnar dem med ett tryck.
4. Kryssa i rutan "Jag godkänner användarvillkoren. Är jag under 18 år har min vårdnadshavare också godkänt dem."
5. Tryck på **Skicka kod**.
6. Öppna mejlet med ämnet "Din inloggningskod till Teoriproffs". Skriv koden med sex siffror i appen och tryck på **Logga in**. Koden gäller i 10 minuter och kan användas en gång.
7. Appen visar "Du är inloggad." Tryck på **Tillbaka**. Nu kan du öva och göra prov.

Logga in innan inbjudan går ut. Hur länge den gäller står i inbjudan.

## Uppdateringar

Appen uppdaterar sig själv. Den hämtar en uppdatering när telefonen har internet och använder den nästa gång du startar appen.

Blir du ombedd att installera en ny version av appen laddar du ned den från samma sida och installerar den på samma sätt. Det du har pluggat finns kvar.

## Om något går fel

| Det här händer | Gör så här |
|---|---|
| Ingen kod kommer. | Titta i skräpposten. Kontrollera att du skrev adressen som fick inbjudan, för bara den får en kod. Be sedan om en ny kod. |
| "Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod." | Skriv koden igen, eller be om en ny kod. |
| "För många fel försök. Be om en ny kod." | Be om en ny kod. |
| "Du har bett om för många koder. Vänta en stund och försök igen." | Du kan be om högst fem koder i timmen. Vänta en stund och försök igen. |
| "Det gick inte att nå servern. Kontrollera anslutningen och försök igen." | Kontrollera att telefonen har internet och försök igen. |
| "Ditt konto har ingen åtkomst till övningarna just nu." | Kontakta den som bjöd in dig. |
| Telefonen installerar inte appen. | Kontrollera att telefonen har Android 9 eller senare och tillräckligt med ledigt lagringsutrymme. |

Så ber du om en ny kod: tryck på **Använd en annan adress**, kontrollera adressen och tryck på **Skicka kod** igen.

## Hjälp

Kontakta den som bjöd in dig. Skriv vilken telefon och vilken Android-version du har, vilket steg du var på och vad som stod på skärmen.
