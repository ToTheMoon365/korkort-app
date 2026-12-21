// Boken: the book, a lesson and the check of a moment. Approved for WP-132 (#285) on 2026-12-21 and built in its first
// part; what later work adds stays marked as approved (D-153); UX S39 to S41 and C33 to C35, D-152, D-154 to D-157,
// D-159 and D-160.
const MC = 790; // the main way
const LX = 60, LW = 360; // the entries from the left
const RX = 1200, RW = 380; // the entries on the right
const RAIL = 1612; // the way from Boken to a check, right of the notes
window.SPEC = {
  id: 'home-book',
  name: 'Home: Boken',
  title: 'Boken: the book, a lesson and the check of a moment',
  subtitle: 'The flow and the design that the PO approved on 2026-12-21 in WP-132 (#285), built in its first part (D-157). Read-aloud, the way from an explanation, Din plan, the practice after a check, the meaning of a state on a tap (D-159) and the easier reading of a lesson (D-160) are approved and not built yet (D-153). Boken is Kortklar\'s own digital book, which Home opens with a button until Home gets its door of its own in a colour that no other part shares (D-154, WP-060). Its chapters are the five test areas in the order Trafikverket gives them, each with its moments in the order of the book (WP-124). Each moment has a lesson in our own words and a check of three to five questions (D-152), and the check sets the moment\'s state, which Din plan shows too (D-155). The lessons and checks come with WP-129 (#282).',
  nodes: [
    { id: 'home', kind: 'start', cx: MC, y: 0, w: 400, html: 'Home (S01): the button "Boken"' },

    { id: 'book', kind: 'screen', cx: MC, below: 'home', gap: 50, w: 640, title: 'S39 Boken', items: ['"Boken" in a tag of the part\'s own colour, next to the back button', 'On top, the lesson to read next: the lesson that the learner opened last, until its moment is understood, and otherwise the next moment of the plan', 'The five test areas as chapters, in the order Trafikverket gives them, all closed until a tap opens one, each with its moments in the order of the book', 'Each moment with its state as a symbol whose shape tells it, full in green, half in orange, a quarter in red and empty in grey (C33), and the word for the screen reader', 'Without an account, or from the launch without a pass, the first three moments of the plan are open and the others show a lock (D-156)', 'A moment whose lesson is not written yet shows "Snart" (WP-129)', 'At the end, the symbols of the states with their words, until a tap on a symbol explains its state (D-159)'], ux: 'designed', ids: 'SWR-APP-047, SWR-APP-164, SWR-APP-183' },
    { id: 'meaning', kind: 'screen', x: RX, alignTop: 'book', w: RW, title: 'C34 The meaning of a state', items: ['A dialog over Boken, its head in the state\'s colour', 'The moment, its latest result and what it means', 'The questions answered wrong, without the answers', '"Läs lektionen", or "Klar" when understood, and "Gör om kontrollen" or "Gör kontrollen"', 'The cross, a tap outside and back close it'], ux: 'approved', ids: 'SWR-APP-184' },
    { id: 'signIn', kind: 'connector', x: LX, alignTop: 'book', dy: 40, w: 330, title: 'Without an account: the sign-in (S02)', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'buy', kind: 'connector', x: LX, below: 'signIn', gap: 60, w: 330, title: 'Without a pass, from the launch: the passes (S28)', link: '../10-access-and-purchase/flowchart.drawio.svg' },

    { id: 'lesson', kind: 'screen', cx: MC, below: 'book', gap: 120, w: 640, title: 'S40 A lesson', items: ['The moment\'s name and its test area', 'The text in short paragraphs, with pictures. Each scene shows its description until the scenes play, and with reduced motion it will stand still (WP-110)', 'Under each paragraph its sources, where a provision opens its wording', 'A line under the tag shows how far the learner has read', 'At the end, "Gör kontrollen"', 'Approved and not built yet: the sources in one quiet line each, by a short name for a long one, and 22 dp between the paragraphs (D-160)', 'Approved and not built yet: "Gör kontrollen" opens when the learner has read to the end and fills in Boken\'s colour until then, with the hint "Läs till slutet, så öppnas kontrollen", and the line under the tag goes (D-160)', 'Approved and not built yet: "Lyssna" reads the lesson aloud'], ux: 'designed', ids: 'SWR-APP-159, SWR-APP-160, SWR-APP-185, SWR-APP-186' },
    { id: 'fromPlan', kind: 'connector', x: LX, alignMid: 'lesson', w: LW, title: 'Din plan (S32): a moment. Approved, not built yet (WP-125)', link: 'next-step.drawio.svg' },
    { id: 'fromExpl', kind: 'connector', x: RX, alignTop: 'lesson', dy: 24, w: RW, title: 'An explanation (S08): "Läs om regeln". Approved, not built yet (SWR-APP-048)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'law', kind: 'connector', x: RX, below: 'fromExpl', gap: 56, w: RW, title: 'The wording of a provision (S10)', link: '../05-practice/flowchart.drawio.svg' },

    { id: 'check', kind: 'screen', cx: MC, below: 'lesson', gap: 120, w: 640, title: 'S41 The check of a moment', items: ['Three to five questions, one at a time, as in practice (S07)', 'After each answer, right or wrong, with the explanation of the right answer', 'At the end, the moment\'s new state', 'The cross closes the check, and the answers given so far set no state'], ux: 'designed', ids: 'SWR-APP-161, SWR-APP-162, SWR-APP-163' },

    { id: 'dRight', kind: 'decision', cx: MC, below: 'check', gap: 56, w: 300, h: 120, html: 'Every answer<br>right?' },
    { id: 'gap', kind: 'step', x: 250, below: 'dRight', gap: 80, w: 470, title: '"Delvis" or "Inte förstått"', text: ['At least half right is "Delvis", in orange, and fewer is "Inte förstått", in red (SWR-APP-163).', '"Läs igen" opens the lesson, and "Gör om kontrollen" starts the check again (SWR-APP-177).'] },
    { id: 'ok', kind: 'ok', x: 860, alignTop: 'gap', w: 470, title: '"Förstått", in green', text: ['The moment is understood, in Boken and in Din plan alike.', '"Klar" goes back to Boken.'] },
    { id: 'practice', kind: 'connector', cx: MC, below: ['gap', 'ok'], gap: 120, w: 520, title: 'A session with the moment\'s questions (S07, S08). Approved, not built yet (SWR-APP-176)', link: '../05-practice/flowchart.drawio.svg' },

    { id: 'nFree', kind: 'note', x: LX, below: 'practice', gap: 56, w: 740, text: ['Without an account, only a few very basic moments are open, to show a new or doubtful learner what a lesson is (D-156): the first three moments of the plan, "Grundregler och polisens anvisningar", "Förarplatsen, reglage och varningslampor" and "Varningsmärken". They are the first three of the package\'s plan, so a new plan changes them without a new app. The other moments show a lock, which opens the sign-in. In the pilot, an account opens every moment (SYS-159). From the launch, a learner who is signed in without a pass has the same free moments, and the lock opens the purchase view with the passes (S28, D-145).'] },
    { id: 'nPlan', kind: 'note', x: 866, alignTop: 'nFree', w: 740, text: ['Din plan opens the same lessons and checks, so a moment has the same state in Boken and in Din plan. A moment\'s row in both starts its check without the lesson (SWR-APP-162). When the learner starts the moment of now, the app opens its check first for the levels "Jag har pluggat en del" and "Jag gör provet snart", and its lesson otherwise (SWR-APP-168).'] },
    { id: 'nState', kind: 'note', x: LX, below: ['nFree', 'nPlan'], gap: 26, w: 740, text: ['The latest check sets the state (SWR-APP-163). A moment without a check is "Inte gjort". The practice after a check uses the questions of the moment\'s knowledge points (SWR-APP-176).'] },
    { id: 'nEvents', kind: 'note', x: 866, alignTop: 'nState', w: 740, text: ['The answers of a check are answer events marked as check answers, and stay out of the likely score, the readiness and the progress per test area (SWR-APP-178, SWR-APP-179). Approved and not built yet: they reach the learner\'s other devices like the other answers (SWR-API-109).'] },
    { id: 'nBack', kind: 'note', x: LX, below: ['nState', 'nEvents'], gap: 26, w: 740, text: ['Back goes one step up: from a lesson or a check to where it was opened, which is Boken, and later Din plan or the explanation. Boken is one step from Home, and a lesson two.'] },
  ],
  edges: [
    { from: 'home', fs: 'b', to: 'book', ts: 't' },
    { from: 'book', fs: 'l', to: 'signIn', ts: 'r', straight: true, style: 'green', label: { text: 'A lock' } },
    { from: 'book', fs: 'l', to: 'buy', ts: 'r', straight: true, label: { text: 'A lock' } },
    { from: 'book', fs: 'r', to: 'meaning', ts: 'l', straight: true, style: 'twoWay', label: { text: 'A symbol' } },
    { from: 'book', fs: 'b', to: 'lesson', ts: 't', label: { text: 'A moment, or the lesson on top' } },
    { from: 'book', fs: 'r', fa: 0.96, to: 'check', ts: 'r', ta: 0.2, via: [{ x: RAIL }], label: { text: 'Kontroll', kind: 'link', seg: 0, t: 0.5 } },
    { from: 'fromPlan', fs: 'r', to: 'lesson', ts: 'l', straight: true },
    { from: 'fromExpl', fs: 'l', to: 'lesson', ts: 'r', straight: true },
    { from: 'lesson', fs: 'r', to: 'law', ts: 'l', straight: true, style: 'twoWay', label: { text: 'A source' } },
    { from: 'lesson', fs: 'b', to: 'check', ts: 't', label: { text: 'Gör kontrollen', kind: 'button' } },
    { from: 'check', fs: 'b', to: 'dRight', ts: 't', label: { text: 'The last answer' } },
    { from: 'dRight', fs: 'l', to: 'gap', ts: 't', label: { text: 'No' } },
    { from: 'dRight', fs: 'r', to: 'ok', ts: 't', label: { text: 'Yes' } },
    { from: 'gap', fs: 'l', fa: 0.35, to: 'lesson', ts: 'l', ta: 0.75, via: [{ x: 30 }], style: 'back', label: { text: 'Läs igen', kind: 'button', seg: 2, t: 0.6 } },
    { from: 'gap', fs: 'l', fa: 0.65, to: 'check', ts: 'l', ta: 0.6, via: [{ x: 120 }], style: 'back', label: { text: 'Gör om kontrollen', kind: 'link', seg: 2, t: 0.55 } },
    { from: 'gap', fs: 'b', to: 'practice', ts: 't', ta: 0.25, straight: true, label: { text: 'Öva frågorna', kind: 'link' } },
    { from: 'ok', fs: 'b', to: 'practice', ts: 't', ta: 0.75, straight: true, label: { text: 'Öva frågorna', kind: 'button' } },
  ],
};
