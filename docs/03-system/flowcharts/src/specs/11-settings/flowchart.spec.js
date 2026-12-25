// Settings: S24 and what each row opens, as the app has it. The PO approved the flow for WP-076 to WP-079 (#206 to #209) on
// 2026-12-25 (D-206), before the design and the code (D-142). The PO asked for the purchases and their receipts (S51, WP-167)
// later the same day, and for a first row that says whether the learner has the free version (D-208).
const LX = 60, LW = 400; // without an account, and the pages
const MX = 540, MW = 560, MC = MX + MW / 2; // the page and the updates
const RX = 1180, RW = 400; // the sheets and the sign-out
const THIRD = 176; // the three answers about a newer version, side by side
window.SPEC = {
  id: 'settings',
  name: 'Settings',
  title: 'Settings (S24 to S27)',
  subtitle: 'The flow that the PO approved in chat on 2026-12-25 (D-206), as the app has it (WP-076 to WP-079), with the purchases and their receipts (S51, WP-167). Every row says what holds now. A choice opens in a sheet and holds at once, and something to read opens as a page of its own. The settings of a tester have a chart of their own.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 360, title: 'Home: the gear "Inställningar"', link: '../04-home/hub.drawio.svg' },
    { id: 'dWho', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 280, h: 120, html: 'Who is<br>signed in?' },

    { id: 'guest', kind: 'step', x: LX, alignMid: 'dWho', w: LW, title: 'Nobody', text: ['"Logga in" stands in the head, in the place of the card, with what an account is for. "Ditt plugg" and "Konto" come with the account, and the rest is the same.'] },
    { id: 'toSignIn', kind: 'connector', x: LX, below: 'guest', gap: 48, w: LW, title: 'Sign-in, and back to the settings', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'tester', kind: 'step', x: RX, alignMid: 'dWho', w: RW, title: 'A tester: haidar@test.se', text: ['The same page as a learner, with one more row at the end. No other account sees a word about tests.'] },
    { id: 'toTester', kind: 'connector', x: RX, below: 'tester', gap: 48, w: RW, title: '"Test och utveckling" (S50)', link: 'tester.drawio.svg' },

    { id: 's24', kind: 'screen', x: MX, below: ['dWho', 'toSignIn', 'toTester'], gap: 64, w: MW, title: 'S24 "Inställningar"', items: [
      'The head: the learner\'s own card with the name and the picture. A tap opens "Ditt kort"',
      '"Du har Hela vägen" and its last day, or "Du har gratisversionen", which leads to the offer',
      '"Köp och kvitton": "349 kr, 20 december 2026", for a learner who has bought',
      '"Ditt plugg": "Körkort", "Nivå" and "Provdag"',
      '"Språk och ljud": "Appens språk", "Andra språk", "Uppläsning" and "Vibrationer", which is a switch in its row',
      '"Konto": "Allt är sparat" or how many answers wait, "E-postadress" and, apart from the rest, "Logga ut"',
      '"Appen": "Version 1.0.0" with "Senaste versionen" or "Ny version finns", and "Se touren igen"',
      'At the foot: "Integritet", "Användarvillkor" and "Öppen källkod"',
    ], ux: 'designed', ids: 'D-207, D-208, SWR-APP-107, SWR-APP-227, SWR-APP-316 to SWR-APP-318, SWR-APP-324, SWR-APP-327, SWR-APP-348' },

    { id: 'way', kind: 'connector', x: LX, alignTop: 's24', dy: 44, w: LW, title: '"Hela vägen" (S28): the last day and everything that is included, or the offer', link: '../10-access-and-purchase/purchase.drawio.svg' },
    { id: 's51', kind: 'screen', x: LX, below: 'way', gap: 20, w: LW, title: 'S51 "Köp och kvitton"', text: ['The newest purchase as an open receipt, with the day and the time, and the others under it. "Ladda ner kvitto" makes a PDF, which the phone saves, sends or prints. "Se köpet i App Store" leads to the store\'s own receipt.'], ux: 'designed', ids: 'SWR-APP-327 to SWR-APP-333' },
    { id: 's26', kind: 'screen', x: LX, below: 's51', gap: 20, w: LW, title: 'S26 "Integritet" or "Användarvillkor"', text: ['"Version 1.1, gäller från 24 december 2026", and the text with its headings.'], ux: 'designed', ids: 'SWR-APP-083' },
    { id: 's27', kind: 'screen', x: LX, below: 's26', gap: 20, w: LW, title: 'S27 "Öppen källkod"', text: ['Each package and library with its version and licence. A tap opens the whole licence.'], ux: 'designed', ids: 'SWR-APP-142' },
    { id: 'tour', kind: 'connector', x: LX, below: 's27', gap: 20, w: LW, title: '"Se touren igen": the tour, and back here', link: '../01-welcome-tour/flowchart.drawio.svg' },

    { id: 'card', kind: 'screen', x: RX, alignTop: 's24', dy: 44, w: RW, title: '"Ditt kort"', text: ['"Förnamn eller smeknamn" and the nine pictures of the first questions (S31). The card over them changes with each choice.'], ux: 'designed', ids: 'SWR-APP-157' },
    { id: 'plug', kind: 'screen', x: RX, below: 'card', gap: 20, w: RW, title: '"Körkort", "Nivå" or "Provdag"', items: ['The licences of S31: the car now, and the others when they come', 'The three levels, each with what it changes in Din plan. "Jag gör provet snart" says "Nästa steg blir ett helt prov."', 'The calendar of Din plan (C32)'], ux: 'designed', ids: 'SWR-APP-049, SWR-APP-157, SWR-APP-319' },
    { id: 'lang', kind: 'screen', x: RX, below: 'plug', gap: 20, w: RW, title: '"Appens språk" or "Andra språk"', text: ['Each language by its own name. Every text changes at once. "Andra språk" can be "Inget".'], ux: 'designed', ids: 'SWR-APP-058, SWR-APP-145' },
    { id: 'voice', kind: 'screen', x: RX, below: 'lang', gap: 20, w: RW, title: '"Uppläsning"', text: ['Four speeds. Each one reads a short sentence as it is chosen, so that the learner hears the difference.'], ux: 'designed', ids: 'SWR-APP-067, SWR-APP-325' },

    { id: 's25', kind: 'screen', x: LX, below: ['s24', 'tour', 'voice'], gap: 130, w: LW, title: 'S25 "Byt e-post"', text: ['A page in the shape of the sign-in (S02): the address, "Skicka kod", and what is wrong under the field.'], ux: 'designed', ids: 'SWR-APP-088, SWR-APP-326' },
    { id: 'code', kind: 'screen', x: LX, below: 's25', gap: 64, w: LW, title: 'S25, the code', text: ['As at the sign-in (S03). The address changes only when the code is right.'], ux: 'designed', ids: 'SWR-APP-088' },
    { id: 'done', kind: 'ok', x: LX, below: 'code', gap: 56, w: LW, title: 'Back in the settings, with the new address', text: ['The old address gets an email about the change.'] },

    { id: 'ver', kind: 'screen', x: MX, alignTop: 's25', w: MW, title: '"Version 1.0.0", a sheet', items: ['"Uppdaterad 24 december 2026"', 'The app asks for a newer version as the sheet opens', '"Uppdatera automatiskt": a switch, off until the learner turns it on (D-125)'], ux: 'designed', ids: 'SWR-APP-146 to SWR-APP-149, SWR-APP-321, SWR-APP-322' },
    { id: 'dNew', kind: 'decision', cx: MC, below: 'ver', gap: 56, w: 230, h: 116, html: 'Is there a<br>newer version?' },
    { id: 'latest', kind: 'ok', x: MX, below: 'dNew', gap: 64, w: THIRD, title: '"Du har den senaste versionen"' },
    { id: 'offered', kind: 'screen', x: MC - THIRD / 2, alignTop: 'latest', w: THIRD, title: '"Det finns en ny version"', text: ['"Appen startar om, och allt finns kvar."'] },
    { id: 'noNet', kind: 'state', x: MX + MW - THIRD, alignTop: 'latest', w: THIRD, title: '"Ingen uppkoppling"', text: ['The app keeps its version, and "Försök igen" asks again.'] },
    { id: 'again', kind: 'start', cx: MC, below: 'offered', gap: 64, w: 300, title: 'The app starts again, updated' },

    { id: 'out', kind: 'screen', x: RX, alignTop: 's25', w: RW, title: '"Vill du logga ut?", a sheet', text: ['"Allt du har gjort finns kvar på ditt konto." Answers that have not been sent say so: "12 svar skickas när du loggar in här."', '"Avbryt" stands quiet under the button.'], ux: 'designed', ids: 'SWR-APP-268, SWR-APP-323' },
    { id: 'gone', kind: 'ok', x: RX, below: 'out', gap: 64, w: RW, title: 'Signed out', text: ['The settings stay open, and the head has "Logga in". The study goes on showing on the phone until another account signs in.'] },

    { id: 'nFollows', kind: 'note', x: LX, below: ['done', 'again', 'gone'], gap: 72, w: LW - 20, title: 'What follows the learner', text: ['The card, "Ditt plugg", the languages and the speed follow the account to other phones. "Vibrationer" and the updates belong to the phone. Every change holds at once, also without a network.'] },
    { id: 'nLater', kind: 'note', x: MX, alignTop: 'nFollows', w: MW - 20, title: 'Rows that come later, each in its place', text: ['"Påminnelser" in "Ditt plugg" (WP-139) and "Utseende", light or dark, in "Appen" (WP-052). With the launch, "Konto" gets the signed-in devices, the learner\'s data to download and "Radera kontot", which Apple and Google ask for (SWR-APP-090, SWR-APP-123, SWR-APP-125).'] },
    { id: 'nResult', kind: 'note', x: RX, alignTop: 'nFollows', w: RW - 20, title: 'What has its place elsewhere', text: ['How the official test went is told in Prov and Framsteg (D-205), and never here.'] },
  ],
  groups: [
    { id: 'gPages', label: 'Something to read: a page of its own', x: LX - 20, x2: LX + LW + 20, top: (N) => N.way.y - 44, bottom: (N) => N.tour.y + N.tour.h + 20 },
    { id: 'gSheets', label: 'A choice: a sheet over the page', x: RX - 20, x2: RX + RW + 20, top: (N) => N.card.y - 44, bottom: (N) => N.voice.y + N.voice.h + 20 },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dWho', ts: 't' },
    { from: 'dWho', fs: 'l', to: 'guest', ts: 'r', label: { text: 'Nobody' } },
    { from: 'guest', fs: 'b', to: 'toSignIn', ts: 't', label: { text: 'Logga in', kind: 'button' } },
    { from: 'dWho', fs: 'r', to: 'tester', ts: 'l', label: { text: 'A tester' } },
    { from: 'tester', fs: 'b', to: 'toTester', ts: 't' },
    { from: 'dWho', fs: 'b', to: 's24', ts: 't', label: { text: 'A learner' } },
    { from: 's24', fs: 'l', to: 'gPages', ts: 'r', ta: 0.32, style: 'twoWay', straight: true },
    { from: 's24', fs: 'r', to: 'gSheets', ts: 'l', ta: 0.22, style: 'twoWay', straight: true },
    { from: 's24', fs: 'b', fa: 0.12, to: 's25', ts: 't', via: [{ y: (N) => N.s25.y - 56 }], label: { text: 'E-postadress', kind: 'link', seg: 0, t: 0.5 } },
    { from: 's24', fs: 'b', to: 'ver', ts: 't', label: { text: 'Version 1.0.0', kind: 'link' } },
    { from: 's24', fs: 'b', fa: 0.88, to: 'out', ts: 't', via: [{ y: (N) => N.s25.y - 56 }], label: { text: 'Logga ut', kind: 'link', seg: 0, t: 0.5 } },
    { from: 's25', fs: 'b', to: 'code', ts: 't', label: { text: 'Skicka kod', kind: 'button' } },
    { from: 'code', fs: 'b', to: 'done', ts: 't' },
    { from: 'ver', fs: 'b', to: 'dNew', ts: 't' },
    { from: 'dNew', fs: 'l', to: 'latest', ts: 't', label: { text: 'No', seg: 1, t: 0.4 } },
    { from: 'dNew', fs: 'b', to: 'offered', ts: 't', label: { text: 'Yes' } },
    { from: 'dNew', fs: 'r', to: 'noNet', ts: 't', style: 'problem', label: { text: 'No answer', seg: 1, t: 0.4 } },
    { from: 'offered', fs: 'b', to: 'again', ts: 't', label: { text: 'Uppdatera nu', kind: 'button' } },
    { from: 'out', fs: 'b', to: 'gone', ts: 't', label: { text: 'Logga ut', kind: 'button' } },
  ],
};
