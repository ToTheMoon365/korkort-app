// Hela vägen: from a lock to the opened road. The PO approved the flow for WP-080 on 2026-12-24 (D-203) and its design
// later the same day (D-204), before the code (D-142). What happens after the real test is in 12-after-the-test.
const LX = 60, LW = 380; // the other ways and the notes
const MX = 580, MW = 480; // the main way
const RX = 1180, RW = 400; // the states and the web
window.SPEC = {
  id: 'purchase',
  name: 'Hela vägen: the offer and the purchase',
  title: 'Hela vägen: the offer and the purchase',
  subtitle: 'The flow and the design that the PO approved in chat on 2026-12-24 (D-203, D-204), from a lock to the opened road, as WP-080 built them. The purchase opens at the launch (D-145).',
  nodes: [
    { id: 'lock', kind: 'screen', x: MX, y: 0, w: MW, title: 'C52 The popup of a lock', text: ['What Hela vägen gives in this part, in one short row, beside what the free version has.'], ux: 'designed', ids: 'D-193, D-204, SWR-APP-262' },
    { id: 'other', kind: 'connector', x: RX, alignTop: 'lock', w: RW, title: 'Settings, or the popup of the free version or of the last seven days', link: '../11-settings/flowchart.drawio.svg' },

    { id: 'pick', kind: 'step', x: MX, below: 'lock', gap: 72, w: MW, title: 'The app recommends the shortest package that lasts', items: ['The test within 3 weeks: 1 månad', 'Within 11 weeks, or no day yet: 3 månader', 'Later: 12 månader'], text: ['The price is the same for everyone. Only the recommendation is personal.'] },
    { id: 'day', kind: 'screen', x: LX, alignTop: 'pick', w: LW, title: 'C32 The calendar in a sheet', text: ['Without a test day, the flag on the road asks for it. The day is saved in Din plan too, and the recommendation follows it.'], ux: 'designed', ids: 'SWR-APP-305' },

    { id: 'offer', kind: 'screen', x: MX, below: ['pick', 'day'], gap: 72, w: MW, title: 'S28 The offer: "Elins väg till godkänt"', items: ['The head is the learner\'s own road at night, with a closed barrier where the free version ends and the flag on the test day', 'The three packages: 1 månad 199 kr, 3 månader 349 kr and 12 månader 599 kr. The road goes as far as the chosen one lasts, with "Räcker till provet och 43 dagar till" and its last day', 'What opens in each part, with the numbers of the release', 'Din plan and Framsteg, which say when the learner is provklar', 'The guarantee: "Då får du 60 dagar till, gratis.", with "Så fungerar garantin"'], ux: 'designed', ids: 'SYS-084, SYS-085, SWR-APP-301 to SWR-APP-307' },
    { id: 'stay', kind: 'step', x: LX, alignTop: 'offer', dy: 78, w: LW, text: ['Back to the page where the learner was. No second popup, and no discount that runs out.'] },
    { id: 'nTerms', kind: 'note', x: LX, below: 'stay', gap: 44, w: LW, title: 'The guarantee', text: ['It holds for all three packages, and again at each new try until the learner passes. It holds when the app has said provklar on one of the last 7 days before the test.'] },
    { id: 'has', kind: 'state', x: RX, alignTop: 'offer', dy: 24, w: RW, title: 'The learner already has Hela vägen', text: ['The same page in daylight, "Det här är ditt", with the last day. "Lägg till mer tid" adds a package after that day (SYS-087, SWR-APP-313, SWR-APP-314).'] },
    { id: 'soon', kind: 'state', x: RX, below: 'has', gap: 34, w: RW, title: 'Before the launch', text: ['"Köpet öppnar när Teoriproffs lanseras." over "Fortsätt med det som är gratis" (SWR-APP-309). A development build buys on its test server, without money (SWR-APP-315).'] },

    { id: 'dSigned', kind: 'decision', cx: MX + MW / 2, below: 'offer', gap: 76, w: 290, h: 120, html: 'Is anyone<br>signed in?' },
    { id: 'signIn', kind: 'connector', x: LX, alignMid: 'dSigned', w: LW, title: 'Sign-in, and back to the chosen package', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'confirm', kind: 'screen', x: MX, below: 'dSigned', gap: 72, w: MW, title: '"Det här köper du", a sheet over the offer', items: ['The package, its last day, that it never renews, and the price with VAT', 'The guarantee and its terms', 'The right of withdrawal: a box, not ticked, where the learner agrees that the access starts at once and the right ends (SYS-092)', 'The button says what it costs: "Betala 349 kr"'], ux: 'designed', ids: 'SYS-091, SYS-092, SWR-APP-104, SWR-APP-105' },
    { id: 'nId', kind: 'note', x: LX, alignTop: 'confirm', dy: 10, w: LW, title: 'The account is enough', text: ['No BankID before the purchase, because learners who are new in Sweden may not have one (D-203). At most 3 devices are signed in to an account at the same time (SYS-076).'] },
    { id: 'web', kind: 'external', x: RX, alignTop: 'confirm', w: RW, title: 'On the web: Swish, card and Klarna', text: ['The same packages and prices at the website. A parent can pay there for someone else, and the learner gets a code by email, which is redeemed on the web (SYS-097).', 'The app does not link to it, by the rules of the app stores (ADR-009).'] },

    { id: 'pay', kind: 'external', x: MX, below: ['confirm', 'nId'], gap: 72, w: MW, title: 'The payment box of Apple or Google', text: ['It belongs to the phone, with Face ID or the fingerprint. For a child in a family group, it can ask a parent to approve.'] },
    { id: 'stop', kind: 'state', x: LX, alignTop: 'pay', w: LW, title: 'Stopped, declined or no network', text: ['Back to the sheet with everything still chosen. One row says what happened, and "Inget har dragits." (SWR-APP-310)'] },
    { id: 'wait', kind: 'state', x: RX, below: ['web', 'confirm'], gap: 72, w: RW, title: 'Waits for a parent to approve', text: ['"Köpet är på väg", at dawn with the barrier still closed. The learner goes on with what is free, and the road opens by itself, so no paid purchase is lost (SWR-APP-311).'] },
    { id: 'verify', kind: 'step', x: MX, below: ['pay', 'stop', 'wait'], gap: 72, w: MW, text: ['The API checks the payment with the store, or with Mollie, and opens the package for the account on all its devices (SYS-090).'] },
    { id: 'open', kind: 'screen', x: MX, below: 'verify', gap: 60, w: MW, title: 'S49 "Vägen är öppen, Elin"', items: ['The barrier opens, it turns day and the car drives on', 'The list of the offer becomes "Det här är ditt nu", with a check on each part and the last day', 'The button goes on with what the learner was about to do when the lock came'], ux: 'designed', ids: 'D-204, SWR-APP-312' },
    { id: 'study', kind: 'ok', x: MX, below: 'open', gap: 60, w: MW, title: 'The learner studies with everything open', text: ['Seven days before the last day, the app says so once (C63). Nothing renews (SYS-086, SWR-APP-108).'] },
    { id: 'after', kind: 'connector', cx: MX + MW / 2, below: 'study', gap: 60, w: 400, title: 'After the real test, with the guarantee', link: '../12-after-the-test/flowchart.drawio.svg' },
  ],
  edges: [
    { from: 'lock', fs: 'b', to: 'pick', ts: 't', label: { text: 'Se Hela vägen', kind: 'button' } },
    { from: 'other', fs: 'b', to: 'pick', ts: 'r', label: { text: 'Hela vägen', kind: 'link', seg: 0, t: 0.4 } },
    { from: 'pick', fs: 'b', to: 'offer', ts: 't' },
    { from: 'offer', fs: 'l', fa: 0.12, to: 'day', ts: 'b', label: { text: 'Välj provdag', kind: 'button', seg: 0 } },
    { from: 'day', fs: 'r', to: 'pick', ts: 'l', straight: true },
    { from: 'offer', fs: 'l', to: 'stay', ts: 'r', straight: true, label: { text: 'Inte nu', kind: 'link' } },
    { from: 'offer', fs: 'r', to: 'has', ts: 'l', straight: true },
    { from: 'offer', fs: 'r', to: 'soon', ts: 'l', straight: true },
    { from: 'offer', fs: 'b', to: 'dSigned', ts: 't', label: { text: 'Köp 3 månader', kind: 'button' } },
    { from: 'dSigned', fs: 'l', to: 'signIn', ts: 'r', label: { text: 'No' } },
    { from: 'dSigned', fs: 'b', to: 'confirm', ts: 't', label: { text: 'Yes' } },
    { from: 'confirm', fs: 'b', to: 'pay', ts: 't', label: { text: 'Betala 349 kr', kind: 'button' } },
    { from: 'pay', fs: 'l', to: 'stop', ts: 'r', straight: true },
    { from: 'pay', fs: 'r', to: 'wait', ts: 'l', straight: true },
    { from: 'pay', fs: 'b', to: 'verify', ts: 't', label: { text: 'Paid' } },
    { from: 'wait', fs: 'b', to: 'verify', ts: 'r' },
    { from: 'verify', fs: 'b', to: 'open', ts: 't' },
    { from: 'open', fs: 'b', to: 'study', ts: 't', label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'study', fs: 'b', to: 'after', ts: 't' },
  ],
};
