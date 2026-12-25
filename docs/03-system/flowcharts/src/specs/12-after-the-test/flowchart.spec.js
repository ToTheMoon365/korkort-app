// After the real test: how it went, the picture of the result, the 60 free days and the way on. The PO approved the flow for
// WP-081 (#211) on 2026-12-25 (D-205), before the design and the code (D-142). The work waits for a real result to look at.
const LX = 60, LW = 380; // no test yet, and the 60 days
const MX = 590, MW = 460, MC = MX + MW / 2; // the main way
const RX = 1200, RW = 380; // a learner who passes, a picture that shows no result, and the notes
window.SPEC = {
  id: 'after-the-test',
  name: 'After the real test',
  title: 'After the real test',
  subtitle: 'The flow that the PO approved in chat on 2026-12-25 (D-205), not built yet (WP-081, #211). It goes on from Hela vägen (D-203, D-204), and the app takes no result without proof. The design waits until there is a real result from Trafikverket to look at.',
  nodes: [
    { id: 'first', kind: 'start', cx: MC, y: 0, w: 400, title: 'The first start after the test day' },
    { id: 'day', kind: 'connector', x: LX, alignTop: 'first', w: LW, title: 'Home on the test day, once the warm-up is done', link: '../04-home/hub.drawio.svg' },
    { id: 'rows', kind: 'connector', x: RX, alignTop: 'first', w: RW, title: 'Prov and Framsteg: "Ditt riktiga prov", from the test day on, or without a test day', link: '../08-progress/flowchart.drawio.svg' },

    { id: 'ask', kind: 'screen', x: MX, below: 'first', gap: 76, w: MW, title: '"Hur gick provet, Elin?"', items: ['It opens by itself once, over Home. An exam in progress comes first, and no other question comes at the same start', '"Jag klarade det", "Inte den här gången" or "Jag har inte gjort provet"', 'The answer only chooses the next page. It is no result, because a result takes a picture'], ux: 'approved', ids: 'SYS-052, SWR-APP-057, D-204, D-205' },
    { id: 'moved', kind: 'screen', x: LX, alignTop: 'ask', w: LW, title: 'C32 The calendar in a sheet', text: ['A new test day, or no day yet. Din plan follows it.'], ux: 'designed', ids: 'SWR-APP-049' },
    { id: 'close', kind: 'step', x: LX, below: 'moved', gap: 24, w: LW, title: 'Not now', text: ['Home goes on with the plan. The app does not ask again by itself, but the row stays in Prov and Framsteg until there is an answer or a new test day.'] },
    { id: 'passed', kind: 'screen', x: RX, alignTop: 'ask', w: RW, title: '"Grattis, Elin!"', items: ['At once, without a picture: "Nu är det bara körprovet kvar."', 'The learner\'s card gets its check when the result is shown, and "Senare" is always there', '"Jag har klarat provet" after a break leads here too (S23)'], ux: 'approved', ids: 'D-204, D-205' },

    { id: 'upload', kind: 'screen', x: MX, below: ['ask', 'close', 'passed'], gap: 84, w: MW, title: 'S21 "Ladda upp ditt resultat"', items: ['What the picture gives this learner, said before it is chosen: 60 days more and a new plan, a new plan, or the check on the card', '"Så gör du": sign in at Trafikverket, take a screenshot of the result and choose it here. The app never asks for that sign-in', 'There is nothing to fill in. The picture is the only way'], ux: 'approved', ids: 'SYS-051, SYS-100, SWR-APP-056, SWR-APP-111, D-205' },
    { id: 'nProof', kind: 'note', x: LX, alignTop: 'upload', dy: 10, w: LW - 20, title: 'No result without proof', text: ['What a learner says is never saved as a result. Only what the phone has read from a picture counts: for the 60 days, for Din plan and in our own figures of how many pass (D-205).'] },

    { id: 'read', kind: 'step', x: MX, below: 'upload', gap: 72, w: MW, title: 'The phone reads the picture', items: ['On the phone itself, before anything is sent', 'The day, which test it is, the points out of 65 and the right answers in the five areas, which have to add up to the points', 'It covers the personal identity number'] },
    { id: 'dWhole', kind: 'decision', cx: MC, below: 'read', gap: 60, w: 300, h: 124, html: 'A whole result<br>that adds up?' },
    { id: 'bad', kind: 'state', x: RX, alignMid: 'dWhole', w: RW, title: '"Bilden visar inget resultat."', items: ['The same page again, and nothing has been sent. It says when the picture shows another test, or a result that the learner has already shown', 'When the 60 days depend on it, the learner may send the picture anyway, and a person reads it'] },
    { id: 'dSays', kind: 'decision', cx: MC, below: 'dWhole', gap: 72, w: 300, h: 124, html: 'What does<br>the picture say?' },

    { id: 'card', kind: 'screen', x: RX, below: 'bad', gap: 64, w: RW, title: 'The card gets its check', items: ['"Godkänd 5 februari", with the points', '"Provet gäller till 5 februari 2028": a pass holds for one year since 19 August 2026', '"Berätta hur det var": was the real test easier, the same or harder than the exams of the app?'], ux: 'approved', ids: 'D-204, D-205' },
    { id: 'home', kind: 'ok', x: RX, below: 'card', gap: 60, w: RW, title: 'Home, for a learner who has passed', text: ['The next step is the driving test, with the way to book it. There is no plan, no reminder and no word about more time. Everything stays open until the last day.'] },

    { id: 'went', kind: 'screen', x: MX, below: 'dSays', gap: 72, w: MW, title: '"Så gick det"', items: ['The picture with its number covered, the day, "49 av 65" and the right answers in each area, as the phone read them', 'Nothing can be changed here. "Välj en annan bild" when it is the wrong one'], ux: 'approved', ids: 'D-204, D-205' },
    { id: 'dHolds', kind: 'decision', cx: MC, below: 'went', gap: 72, w: 380, h: 150, html: 'Hela vägen bought,<br>provklar in the 7 days before,<br>and at most 30 days ago?' },

    { id: 'send', kind: 'step', x: LX, alignMid: 'dHolds', w: LW, title: 'The picture is sent', text: ['Only now, as the learner has just seen it. Without a network it waits on the phone, and the page says that the 60 days are on their way.'] },
    { id: 'free', kind: 'ok', x: LX, below: 'send', gap: 56, w: LW, title: '"60 dagar till, gratis"', text: ['They open at once, after the learner\'s last day, or from today when the time has ended.'] },
    { id: 'person', kind: 'step', x: LX, below: 'free', gap: 56, w: LW, title: 'A person looks at the picture', text: ['In the admin, afterwards: the picture beside what the phone read, and whether another account has shown the same result. Then the picture is deleted.'] },
    { id: 'again', kind: 'state', x: LX, below: 'person', gap: 56, w: LW, title: '"Vi behöver en ny bild"', text: ['Once, as a popup over Home, with 7 days to choose a new one. Without it, what is left of the 60 days goes back, and the app says so.'] },

    { id: 'left', kind: 'screen', x: RX, alignMid: 'dHolds', minY: (N) => N.home.y + N.home.h + 56, w: RW, title: '"Nu vet vi vad som saknas"', items: ['The picture stays on the phone and is never sent', 'How much time is left, and when the guarantee holds. No blame, and no offer', 'The same in the free version, where the plan opens what is free'], ux: 'approved', ids: 'D-204, D-205' },

    { id: 'plan', kind: 'screen', x: MX, below: ['dHolds', 'free', 'left'], gap: 84, w: MW, title: 'S32 Din plan, from the real result', items: ['The areas under 8 right of 10 come first, the one that went worst at the top', '"Planen utgår från ditt prov 5 februari."', '"Boka ett nytt prov" leads to Trafikverket, and the new day goes into the calendar'], ux: 'approved', ids: 'D-204, D-205' },
    { id: 'ready', kind: 'step', x: MX, below: 'plan', gap: 56, w: MW, title: 'Provklar starts again', text: ['The app says provklar again when the weak areas are over the mark and the learner has passed a whole exam in the app after the real test. From then on, the guarantee holds for the next try too.'] },
    { id: 'next', kind: 'start', cx: MC, below: 'ready', gap: 56, w: 400, title: 'The next test day, and the same way again' },

    { id: 'nPhone', kind: 'note', x: RX, alignTop: 'plan', dy: 6, w: RW - 20, title: 'The picture stays with the learner', text: ['It leaves the phone only when it gives the 60 days, because a person has to look at it then. What the phone read follows the account, so that no other phone asks again.'] },
    { id: 'nCalm', kind: 'note', x: RX, below: 'nPhone', gap: 26, w: RW - 20, title: 'No reminder', text: ['The app asks when the learner opens it, and never sends a notification about the result.'] },
    { id: 'nTry', kind: 'note', x: RX, below: 'nCalm', gap: 26, w: RW - 20, title: 'Until the launch', text: ['Testers have bought nothing, so they never see the guarantee. Expo Go cannot read a picture, so there the tester chooses what it shows, as at a test purchase (SWR-APP-315).'] },
  ],
  edges: [
    { from: 'first', fs: 'b', to: 'ask', ts: 't' },
    { from: 'day', fs: 'b', to: 'ask', ts: 't', ta: 0.2, via: [{ y: (N) => N.first.y + N.first.h + 38 }], label: { text: 'Hur gick provet?', kind: 'button', seg: 1, t: 0.4 } },
    { from: 'rows', fs: 'b', to: 'ask', ts: 't', ta: 0.8, via: [{ y: (N) => N.first.y + N.first.h + 38 }], label: { text: 'Berätta hur det gick', kind: 'link', seg: 1, t: 0.4 } },
    { from: 'ask', fs: 'l', to: 'moved', ts: 'r', straight: true, label: { text: 'Not taken yet' } },
    { from: 'ask', fs: 'l', to: 'close', ts: 'r', straight: true, label: { text: 'Back' } },
    { from: 'ask', fs: 'r', to: 'passed', ts: 'l', straight: true, label: { text: 'Jag klarade det', kind: 'button' } },
    { from: 'ask', fs: 'b', to: 'upload', ts: 't', label: { text: 'Inte den här gången', kind: 'button' } },
    { from: 'passed', fs: 'b', to: 'upload', ts: 'r', label: { text: 'Visa resultatet', kind: 'button' } },
    { from: 'upload', fs: 'b', to: 'read', ts: 't', label: { text: 'Välj bild', kind: 'button' } },
    { from: 'read', fs: 'b', to: 'dWhole', ts: 't' },
    { from: 'dWhole', fs: 'r', to: 'bad', ts: 'l', style: 'problem', label: { text: 'No' } },
    { from: 'dWhole', fs: 'b', to: 'dSays', ts: 't', label: { text: 'Yes' } },
    { from: 'dSays', fs: 'r', to: 'card', ts: 'l', level: true, label: { text: 'Passed' } },
    { from: 'card', fs: 'b', to: 'home', ts: 't', label: { text: 'Klar', kind: 'button' } },
    { from: 'passed', fs: 'r', to: 'home', ts: 'r', via: [{ x: RX + RW + 24 }], label: { text: 'Senare', kind: 'link', seg: 1, t: 0.12 } },
    { from: 'dSays', fs: 'b', to: 'went', ts: 't', label: { text: 'Not this time' } },
    { from: 'went', fs: 'b', to: 'dHolds', ts: 't', label: { text: 'Det stämmer', kind: 'button' } },
    { from: 'dHolds', fs: 'l', to: 'send', ts: 'r', label: { text: 'Yes' } },
    { from: 'dHolds', fs: 'r', to: 'left', ts: 'l', level: true, label: { text: 'No' } },
    { from: 'send', fs: 'b', to: 'free', ts: 't' },
    { from: 'free', fs: 'b', to: 'person', ts: 't' },
    { from: 'person', fs: 'b', to: 'again', ts: 't', style: 'problem', label: { text: 'It shows no result' } },
    { from: 'free', fs: 'r', to: 'plan', ts: 't', ta: 0.3, label: { text: 'Se din nya plan', kind: 'button' } },
    { from: 'left', fs: 'b', to: 'plan', ts: 't', ta: 0.7, via: [{ y: (N) => N.plan.y - 42 }], label: { text: 'Se din nya plan', kind: 'button' } },
    { from: 'plan', fs: 'b', to: 'ready', ts: 't' },
    { from: 'ready', fs: 'b', to: 'next', ts: 't' },
  ],
};
