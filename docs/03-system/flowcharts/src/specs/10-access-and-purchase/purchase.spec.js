// Hela vägen: from a lock to the opened road. Proposed for WP-080 on 2026-12-24, before its design and its code (D-142).
const LX = 60, LW = 380; // the other ways and the notes
const MX = 580, MW = 480; // the main way
const RX = 1180, RW = 400; // the states and the web
window.SPEC = {
  id: 'purchase',
  name: 'Hela vägen: the offer, the purchase and the guarantee',
  title: 'Hela vägen: the offer, the purchase and the guarantee',
  subtitle: 'A proposal for the PO, not built. The PO chose the name Hela vägen and the guarantee as a free extension in chat on 2026-12-24. The prices and what is marked as a question are proposals. Purchases open at the launch (D-145).',
  nodes: [
    { id: 'lock', kind: 'screen', x: MX, y: 0, w: MW, title: 'C52 The popup of a lock', text: ['What is locked, and what Hela vägen gives in this part, in one short row.'], ux: 'proposed', ids: 'D-193' },
    { id: 'other', kind: 'connector', x: RX, alignTop: 'lock', w: RW, title: 'Settings, or the popup of the free version', link: '../11-settings/flowchart.drawio.svg' },

    { id: 'dDay', kind: 'decision', cx: MX + MW / 2, below: 'lock', gap: 76, w: 300, h: 124, html: 'Does the app know<br>the test day?' },
    { id: 'ask', kind: 'screen', x: LX, alignMid: 'dDay', w: LW, title: '"När är ditt prov?"', text: ['The learner picks the day, or says "Inte bokat än". The answer is also saved in Din plan.'], ux: 'proposed' },
    { id: 'pick', kind: 'step', x: MX, below: ['dDay', 'ask'], gap: 72, w: MW, title: 'The app recommends the shortest package that lasts', items: ['The test within 3 weeks: 1 månad', 'Within 11 weeks, or no day yet: 3 månader', 'Later: Tills du klarar det'], text: ['The price is the same for everyone. Only the recommendation is personal.'] },

    { id: 'offer', kind: 'screen', x: MX, below: 'pick', gap: 60, w: MW, title: 'S28 The offer: "Hela vägen till godkänt, Elin"', items: ['Why this package: "Ditt prov är om 47 dagar. 3 månader räcker, med marginal."', 'What opens: every question and whole exams, Din plan day by day, how close to a pass the learner is, and the AI coach', 'The three packages: 1 månad 199 kr, 3 månader 349 kr, Tills du klarar det 599 kr, at most 12 months', 'The last day of the access, and "Du betalar en gång. Inget förnyas."', 'The guarantee in one sentence, with "Så fungerar garantin"'], ux: 'proposed', ids: 'SYS-084, SYS-085, WP-080' },
    { id: 'stay', kind: 'step', x: LX, alignTop: 'offer', dy: 24, w: LW, text: ['Back to the page where the learner was. No second popup, and no discount that runs out.'] },
    { id: 'nTerms', kind: 'note', x: LX, below: 'stay', gap: 60, w: LW, title: 'The guarantee', text: ['"Säger appen att du är provklar men du inte klarar provet, förlänger vi gratis tills du gör det."', 'It holds for all three packages.'] },
    { id: 'has', kind: 'state', x: RX, alignTop: 'offer', dy: 24, w: RW, title: 'The learner already has Hela vägen', text: ['The page says the last day in place of the offer. "Förläng" adds a package after that day (SYS-087).'] },

    { id: 'dSigned', kind: 'decision', cx: MX + MW / 2, below: 'offer', gap: 76, w: 290, h: 120, html: 'Is anyone<br>signed in?' },
    { id: 'signIn', kind: 'connector', x: LX, alignMid: 'dSigned', w: LW, title: 'Sign-in, and back to the chosen package', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'confirm', kind: 'screen', x: MX, below: 'dSigned', gap: 72, w: MW, title: '"Det här köper du"', items: ['The package, its last day and the price with VAT', '"Du betalar en gång. Inget förnyas."', 'The guarantee and its terms', 'The right of withdrawal: a box, not ticked, where the learner agrees that the access starts at once and the right ends (SYS-092)', 'The button says what it costs: "Betala 349 kr"'], ux: 'proposed', ids: 'SYS-091, SYS-092' },
    { id: 'nId', kind: 'note', x: LX, alignTop: 'confirm', dy: 10, w: LW, title: 'A question for the PO: BankID', text: ['Today\'s requirement asks for BankID before the access opens (SYS-070, D-019). Some of our learners are new in Sweden and may not have one. Claude proposes the account alone, with a limit on the number of devices.'] },
    { id: 'web', kind: 'external', x: RX, alignTop: 'confirm', w: RW, title: 'On the web: Swish, card and Klarna', text: ['The same packages and prices at the website. A parent can pay there for someone else, and the learner gets a code by email, which is redeemed on the web (SYS-097).', 'The app does not link to it, by the rules of the app stores (ADR-009).'] },

    { id: 'pay', kind: 'external', x: MX, below: ['confirm', 'nId'], gap: 72, w: MW, title: 'The payment box of Apple or Google', text: ['It belongs to the phone, with Face ID or the fingerprint. For a child in a family group, it can ask a parent to approve.'] },
    { id: 'stop', kind: 'state', x: LX, alignTop: 'pay', w: LW, title: 'Stopped, or declined', text: ['Back to the confirmation with everything still chosen. Nothing is charged, and the page says so.'] },
    { id: 'wait', kind: 'state', x: RX, below: ['web', 'confirm'], gap: 72, w: RW, title: 'Waits for a parent or the network', text: ['"Köpet är på väg." The learner goes on with what is free. The app tries again by itself, so no paid purchase is lost.'] },
    { id: 'verify', kind: 'step', x: MX, below: ['pay', 'stop', 'wait'], gap: 72, w: MW, text: ['The API checks the payment with the store, or with Mollie, and opens the package for the account on all its devices (SYS-090).'] },
    { id: 'open', kind: 'screen', x: MX, below: 'verify', gap: 60, w: MW, title: '"Vägen är öppen, Elin"', items: ['The locks open and the road goes on to the test day', 'What the learner bought and the last day', 'The button goes on with what the learner was about to do when the lock came'], ux: 'proposed', ids: 'WP-080' },
    { id: 'study', kind: 'ok', x: MX, below: 'open', gap: 60, w: MW, title: 'The learner studies with everything open', text: ['Seven days before the last day, the app says so once. Nothing renews (SYS-086).'] },

    { id: 'dPass', kind: 'decision', cx: MX + MW / 2, below: 'study', gap: 76, w: 300, h: 124, html: 'How did the<br>real test go?' },
    { id: 'passed', kind: 'ok', x: RX, alignMid: 'dPass', w: RW, title: 'Passed', text: ['"Grattis, Elin!" The learner has gone the whole way, and is asked how it was.'] },
    { id: 'dReady', kind: 'decision', cx: MX + MW / 2, below: ['dPass', 'passed'], gap: 80, w: 320, h: 130, html: 'Did the app say provklar<br>in the last 7 days?' },
    { id: 'free', kind: 'ok', x: LX, below: 'dReady', gap: 80, w: 480, title: 'The guarantee: 60 more days, free', text: ['It opens at once, from the report of the result, without a form or a proof. It holds again at the next try, until the learner passes.'] },
    { id: 'plan', kind: 'step', x: 1060, alignTop: 'free', w: 520, title: 'What was missing', text: ['Din plan shows the areas to practise before the next try. The learner keeps the access that is left, and hears kindly why the guarantee does not hold.'] },
    { id: 'nSure', kind: 'note', x: LX, alignMid: 'dReady', w: LW, title: 'Provklar has to hold', text: ['WP-163 checks and corrects it with real test results before the guarantee is sold.'] },
  ],
  edges: [
    { from: 'lock', fs: 'b', to: 'dDay', ts: 't', label: { text: 'Se Hela vägen', kind: 'button' } },
    { from: 'other', fs: 'b', to: 'dDay', ts: 'r', label: { text: 'Hela vägen', kind: 'link', seg: 0, t: 0.4 } },
    { from: 'dDay', fs: 'l', to: 'ask', ts: 'r', label: { text: 'No' } },
    { from: 'dDay', fs: 'b', to: 'pick', ts: 't', label: { text: 'Yes' } },
    { from: 'ask', fs: 'b', to: 'pick', ts: 'l' },
    { from: 'pick', fs: 'b', to: 'offer', ts: 't' },
    { from: 'offer', fs: 'l', to: 'stay', ts: 'r', straight: true, label: { text: 'Inte nu', kind: 'link' } },
    { from: 'offer', fs: 'r', to: 'has', ts: 'l', straight: true },
    { from: 'offer', fs: 'b', to: 'dSigned', ts: 't', label: { text: 'Välj 3 månader', kind: 'button' } },
    { from: 'dSigned', fs: 'l', to: 'signIn', ts: 'r', label: { text: 'No' } },
    { from: 'dSigned', fs: 'b', to: 'confirm', ts: 't', label: { text: 'Yes' } },
    { from: 'confirm', fs: 'b', to: 'pay', ts: 't', label: { text: 'Betala 349 kr', kind: 'button' } },
    { from: 'pay', fs: 'l', to: 'stop', ts: 'r', straight: true },
    { from: 'pay', fs: 'r', to: 'wait', ts: 'l', straight: true },
    { from: 'pay', fs: 'b', to: 'verify', ts: 't', label: { text: 'Paid' } },
    { from: 'wait', fs: 'b', to: 'verify', ts: 'r' },
    { from: 'verify', fs: 'b', to: 'open', ts: 't' },
    { from: 'open', fs: 'b', to: 'study', ts: 't', label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'study', fs: 'b', to: 'dPass', ts: 't' },
    { from: 'dPass', fs: 'r', to: 'passed', ts: 'l', label: { text: 'Passed' } },
    { from: 'dPass', fs: 'b', to: 'dReady', ts: 't', label: { text: 'Not this time' } },
    { from: 'dReady', fs: 'b', to: 'free', ts: 't', via: [{ y: (N) => N.free.y - 40 }], label: { text: 'Yes', seg: 1 } },
    { from: 'dReady', fs: 'r', to: 'plan', ts: 't', label: { text: 'No', seg: 0 } },
  ],
};
