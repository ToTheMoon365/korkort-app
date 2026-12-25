// The settings of a tester (S50): the whole app from the first start to the day after the test, without waiting. The PO
// asked for settings of a tester beside those of a real learner, for haidar@test.se, and approved the flow on 2026-12-25 (D-206).
const LX = 60, PW = 1520; // the page
const MW = 600, MX = LX + (PW - MW) / 2, MC = MX + MW / 2; // the page of the tester
const GAP = 28, SW = (PW - 5 * GAP) / 6; // the six moments, side by side
const TW = (PW - 2 * 40) / 3; // three boxes, side by side
const step = (n) => LX + n * (SW + GAP);
const third = (n) => LX + n * (TW + 40);
window.SPEC = {
  id: 'tester-settings',
  name: 'Tester settings',
  title: 'The settings of a tester (S50)',
  subtitle: 'The flow that the PO approved in chat on 2026-12-25 (D-206), not built yet (WP-166). haidar@test.se can test the whole app from the first start to the day after the real test, without waiting for the days to pass. No learner ever sees this page.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 420, title: 'The settings (S24): the last row, "Test och utveckling"', link: 'flowchart.drawio.svg' },
    { id: 'dTester', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 320, h: 132, html: 'A tester\'s account, in a<br>development build?' },
    { id: 'none', kind: 'step', x: third(2), alignMid: 'dTester', w: TW, title: 'The row is not there', text: ['saif@test.se and test_tp@test.se see what a learner sees. A released app does not even contain the page, and "pnpm check:licences" fails if it gets in.'] },

    { id: 's50', kind: 'screen', x: MX, below: 'dTester', gap: 64, w: MW, title: 'S50 "Test och utveckling"', items: [
      '"Hoppa till": six moments on a learner\'s way, in order',
      '"Ändra en sak": "Åtkomst", "Dag" or "Innehåll"',
      '"Servern svarar": what an update and a purchase end with',
      '"Om bygget": the version and what is on the phone, to copy into a report',
      '"Nollställ appen", which asks first',
    ], ux: 'approved' },

    { id: 'm1', kind: 'step', x: step(0), below: 's50', gap: 128, w: SW, title: '1. "Första starten"', text: ['As on a new phone: the tour, the sign-in and the five questions.'] },
    { id: 'm2', kind: 'step', x: step(1), alignTop: 'm1', w: SW, title: '2. "Dag 1"', text: ['An account with its answers, the first step and nothing studied.'] },
    { id: 'm3', kind: 'step', x: step(2), alignTop: 'm1', w: SW, title: '3. "Två veckor in"', text: ['Moments understood, Dina fel, two exams and a likely score under the mark.'] },
    { id: 'm4', kind: 'step', x: step(3), alignTop: 'm1', w: SW, title: '4. "Provklar"', text: ['Every area over the mark, exams passed and five days left.'] },
    { id: 'm5', kind: 'step', x: step(4), alignTop: 'm1', w: SW, title: '5. "Provdagen"', text: ['The warm-up, and then Home asks "Hur gick provet?" (WP-081).'] },
    { id: 'm6', kind: 'step', x: step(5), alignTop: 'm1', w: SW, title: '6. "Dagen efter"', text: ['How the test went, the result and the plan that goes on from it (WP-081).'] },

    { id: 'one', kind: 'screen', x: third(0), below: ['m1', 'm3', 'm6'], gap: 124, w: TW, title: '"Ändra en sak"', items: ['"Åtkomst": "Hela vägen", "7 dagar kvar", "Har tagit slut" or "Gratisversionen"', '"Dag": "Imorgon", "Om en vecka" or a day in the calendar. The whole app follows', '"Innehåll": "Bil B" or "Testpaketet", as today'], ux: 'approved' },
    { id: 'server', kind: 'screen', x: third(1), alignTop: 'one', w: TW, title: '"Servern svarar"', items: ['"Uppdatering": "Senaste versionen", "Ny version" or "Ingen uppkoppling", because Expo Go loads no updates', '"Köp": chosen at the payment, as today', '"Provresultat": what the picture shows, with WP-081'], ux: 'approved', ids: 'SWR-APP-315' },
    { id: 'about', kind: 'screen', x: third(2), alignTop: 'one', w: TW, title: '"Om bygget"', text: ['The version, the content and its day, how many answers are on the phone and when they were last sent. "Kopiera" takes it all to a message, without the learner\'s answers.'], ux: 'approved' },

    { id: 'home', kind: 'screen', cx: MC, below: ['one', 'server', 'about'], gap: 84, w: MW, title: 'S01 Home, with a small tag: "Test: 5 februari"', text: ['The tag is there as long as something is changed, so that nobody takes it for the real app. A tap on it leads back here.'], ux: 'approved' },

    { id: 'nOwn', kind: 'note', x: third(0), below: 'home', gap: 72, w: TW - 20, title: 'Only this account', text: ['A moment takes the place of what haidar@test.se has done on the phone, so the app asks first. What the other accounts have done stays.'] },
    { id: 'nDay', kind: 'note', x: third(1), alignTop: 'nOwn', w: TW - 20, title: 'The day only goes forward', text: ['Answers from a day that has not come would confuse the plan. A new moment, or "Nollställ appen", brings today back.'] },
    { id: 'nServer', kind: 'note', x: third(2), alignTop: 'nOwn', w: TW - 20, title: 'The accounts are only for tests', text: ['They exist on the test server of the development build (D-137, D-191). No code is ever sent to them.'] },
  ],
  groups: [
    { id: 'gWay', label: '"Hoppa till": the whole way, from start to finish', x: LX - 20, x2: LX + PW + 20, top: (N) => N.m1.y - 44, bottom: (N) => Math.max(N.m1.y + N.m1.h, N.m2.y + N.m2.h, N.m3.y + N.m3.h, N.m6.y + N.m6.h) + 20 },
    { id: 'gOne', label: 'Or one thing at a time', x: LX - 20, x2: LX + PW + 20, top: (N) => N.one.y - 44, bottom: (N) => Math.max(N.one.y + N.one.h, N.server.y + N.server.h, N.about.y + N.about.h) + 20 },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dTester', ts: 't' },
    { from: 'dTester', fs: 'r', to: 'none', ts: 'l', label: { text: 'No' } },
    { from: 'dTester', fs: 'b', to: 's50', ts: 't', label: { text: 'Yes' } },
    { from: 's50', fs: 'b', to: 'gWay', ts: 't', label: { text: 'Hoppa till', kind: 'link' } },
    { from: 'm1', fs: 'r', to: 'm2', ts: 'l', straight: true },
    { from: 'm2', fs: 'r', to: 'm3', ts: 'l', straight: true },
    { from: 'm3', fs: 'r', to: 'm4', ts: 'l', straight: true },
    { from: 'm4', fs: 'r', to: 'm5', ts: 'l', straight: true },
    { from: 'm5', fs: 'r', to: 'm6', ts: 'l', straight: true },
    { from: 'gWay', fs: 'b', to: 'gOne', ts: 't' },
    { from: 'gOne', fs: 'b', to: 'home', ts: 't' },
  ],
};
