// Settings: SettingsScreen.tsx, AccountSection.tsx, AboutSection.tsx, ChangeEmailScreen.tsx,
// LegalScreen.tsx and OpenSourceScreen.tsx; UX S24 to S27.
const LX = 60, LW = 380; // the notes and the side ways
const MX = 500, MW = 560, MC = MX + MW / 2; // the main way
const RX = 1120, RW = 440, RC = RX + RW / 2; // beside it
window.SPEC = {
  id: 'settings',
  name: 'Settings',
  title: 'Settings (S24 to S27)',
  subtitle: 'The settings, the account with the change of the email address, the legal texts and the open-source notices. Drawn from the learner app as it is today (SettingsScreen.tsx, account/, legal/, ChangeEmailScreen.tsx and OpenSourceScreen.tsx), with the screen IDs of the UX specification. The screens are still plain versions for testing the functions.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 360, title: 'Home: "Inställningar"', link: '../04-home/flowchart.drawio.svg' },
    { id: 's24', kind: 'screen', x: MX, below: 'in', gap: 56, w: MW, title: 'S24 "Inställningar"', items: ['"Språk": Swedish, English, Arabic or Somali. Every text and the direction change at once, without a restart (SWR-APP-058, SWR-APP-060)', '"Andra språk", or "Inget": a question switches to it with one tap (SWR-APP-145, SWR-APP-062)', '"Uppläsningshastighet": 0,75×, 1×, 1,25× or 1,5× (SWR-APP-067)', '"Uppdateringar": "Fråga mig före varje uppdatering", the default, or "Uppdatera automatiskt". The next start follows it (SWR-APP-146, D-125)', '"Konto": the email address, "Hela vägen" with its last day (SWR-APP-107), "Byt e-postadress" and "Logga ut", or "Logga in"', '"Om appen": "Integritetsmeddelande", "Användarvillkor" and "Öppen källkod"'], ux: 'plain' },

    { id: 'dev', kind: 'state', x: RX, alignTop: 's24', dy: 0, w: RW, title: 'Only in the development build', items: ['"Paket": the content package', '"Välkomsttouren": "Visa touren igen"', 'Without the API\'s address, a test server, in which three accounts have Hela vägen and a purchase costs nothing (SWR-APP-269, SWR-APP-315)', '"Nollställ appen": as on a new phone'] },
    { id: 'toTour', kind: 'connector', cx: RC, below: 'dev', gap: 56, w: 300, title: 'Welcome tour', link: '../01-welcome-tour/flowchart.drawio.svg' },

    { id: 'dServer', kind: 'decision', cx: MC, below: 's24', gap: 72, w: 300, h: 120, html: 'Has the build<br>a server?' },
    { id: 'unavailable', kind: 'state', x: RX, alignMid: 'dServer', w: RW, title: '"Inloggningen öppnar när pilotens server är i drift."', text: ['A learner build without the API\'s address.'] },
    { id: 'dSigned', kind: 'decision', cx: MC, below: 'dServer', gap: 64, w: 300, h: 120, html: 'Is anyone<br>signed in?' },
    { id: 'toSignIn', kind: 'connector', cx: RC, alignMid: 'dSigned', w: 340, title: 'Sign-in, from "Logga in"', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'account', kind: 'state', x: MX, below: 'dSigned', gap: 72, w: MW, title: '"Konto": "Inloggad som anna@exempel.se"', items: ['"Hela vägen" and "Till och med 20 mars 2027", "Väntar på godkännande" or "Alla frågor och hela prov"', '"Byt e-postadress"', '"Logga ut"'] },
    { id: 'toPurchase', kind: 'connector', x: RX + 120, alignMid: 'account', w: RW - 120, title: 'Hela vägen (S28)', link: '../10-access-and-purchase/flowchart.drawio.svg' },
    { id: 'signedOut', kind: 'state', x: LX, below: 'account', gap: 70, minY: (N) => N.account.y + N.account.h + 70, w: LW, title: 'Signed out', text: ['The session leaves the phone and the API. The study stays on the phone with its account and goes on showing, until another account signs in and gets its own (SWR-APP-268). "Konto" shows "Logga in".'] },

    { id: 's25', kind: 'screen', x: MX, below: 'account', gap: 72, w: MW, title: 'S25 "Byt e-postadress"', items: ['"Skriv din nya e-postadress. Vi skickar en kod dit, och adressen byts först när du har skrivit in koden."', '"Ny e-postadress" and "Skicka kod"', 'Without a session: "Logga in för att byta e-postadress."'], ux: 'plain', ids: 'SWR-APP-088' },
    { id: 'p1', kind: 'state', x: RX, alignMid: 's25', w: RW, title: 'Under the field', items: ['"Skriv en giltig e-postadress."', '"Det är redan din adress."', '"Du har bett om för många koder. Vänta en stund och försök igen."', '"Det gick inte att nå servern. Kontrollera anslutningen och försök igen."'] },
    { id: 'code', kind: 'state', x: MX, below: 's25', gap: 72, minY: (N) => N.p1.y + N.p1.h + 40, w: MW, title: 'S25, the code', items: ['"Om ingen annan använder adressen har vi skickat en kod till ny@exempel.se. Koden gäller i 10 minuter."', '"Kod" and "Byt adress"'] },
    { id: 'p2', kind: 'state', x: RX, alignMid: 'code', w: RW, title: 'Under the field', items: ['"Koden stämmer inte eller har gått ut. Försök igen eller be om en ny kod."', '"För många fel försök. Be om en ny kod."', '"Det gick inte att nå servern. Kontrollera anslutningen och försök igen."'] },
    { id: 'done', kind: 'ok', x: MX, below: 'code', gap: 72, minY: (N) => N.p2.y + N.p2.h + 40, w: MW, title: '"Din e-postadress är nu ny@exempel.se. Den gamla adressen får ett mejl om ändringen."', text: ['The phone keeps the session and the answers under the new address (SWR-APP-088).'] },

    { id: 's26', kind: 'screen', x: LX, alignTop: 's24', dy: 44, w: LW, title: 'S26 "Integritetsmeddelande" or "Användarvillkor"', items: ['"Version 1.2, gäller från 2026-12-18"', 'In another interface language: "Under piloten finns den här texten bara på svenska."', 'The text, with headings'], ux: 'plain', ids: 'SWR-APP-082, SWR-APP-083' },
    { id: 's27', kind: 'screen', x: LX, below: 's26', gap: 24, w: LW, title: 'S27 "Öppen källkod"', items: ['Each package: "Version 19.3.0 · Licens: MIT", and the whole licence text, in its original language', '"Bibliotek i Android-appen": each native library with its Maven name, version and licence'], ux: 'plain', ids: 'SWR-APP-142' },

    { id: 'nSync', kind: 'note', x: LX, alignTop: 's25', dy: 0, minY: (N) => N.signedOut.y + N.signedOut.h + 40, w: LW, text: ['The language, the second language and the read-aloud speed follow the account to the learner\'s other phones with the sync (SWR-API-068). The update mode stays on the phone.'] },
  ],
  groups: [
    { id: 'gAbout', label: '"Om appen"', x: LX - 20, x2: LX + LW + 20, top: (N) => N.s26.y - 44, bottom: (N) => N.s27.y + N.s27.h + 20 },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 's24', ts: 't' },
    { from: 's24', fs: 'r', to: 'dev', ts: 'l', straight: true },
    { from: 'dev', fs: 'b', to: 'toTour', ts: 't', label: { text: 'Visa touren igen', kind: 'button' } },
    { from: 's24', fs: 'l', to: 'gAbout', ts: 'r', ta: 0.3, straight: true },
    { from: 's24', fs: 'b', to: 'dServer', ts: 't' },
    { from: 'dServer', fs: 'r', to: 'unavailable', ts: 'l', label: { text: 'No' } },
    { from: 'dServer', fs: 'b', to: 'dSigned', ts: 't', label: { text: 'Yes' } },
    { from: 'dSigned', fs: 'r', to: 'toSignIn', ts: 'l', label: { text: 'No' } },
    { from: 'dSigned', fs: 'b', to: 'account', ts: 't', label: { text: 'Yes' } },
    { from: 'account', fs: 'r', to: 'toPurchase', ts: 'l', straight: true, label: { text: 'Hela vägen', kind: 'button' } },
    { from: 'account', fs: 'l', fa: 0.8, to: 'signedOut', ts: 't', label: { text: 'Logga ut', kind: 'button' } },
    { from: 'account', fs: 'b', to: 's25', ts: 't', label: { text: 'Byt e-postadress', kind: 'button' } },
    { from: 's25', fs: 'r', to: 'p1', ts: 'l', style: 'problem', straight: true },
    { from: 's25', fs: 'b', to: 'code', ts: 't', label: { text: 'Skicka kod', kind: 'button' } },
    { from: 'code', fs: 'r', to: 'p2', ts: 'l', style: 'problem', straight: true },
    { from: 'code', fs: 'b', to: 'done', ts: 't', label: { text: 'Byt adress', kind: 'button' } },
  ],
};
