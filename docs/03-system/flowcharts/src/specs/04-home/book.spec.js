// Teorikunskap, named Boken until D-163: the book, a lesson and the check of a moment. Approved for WP-132 (#285) on 2026-12-21 and built in its first
// part, with D-159 and D-160; what later work adds stays marked as approved (D-153); UX S39 to S41 and C33 to C35,
// D-152, D-154 to D-157, D-159, D-160 and D-163.
const MC = 790; // the main way
const LX = 60, LW = 360; // the entries from the left
const RX = 1200, RW = 380; // the entries on the right
const RAIL = 1612; // the way from Teorikunskap to a check, right of the notes
window.SPEC = {
  id: 'home-book',
  name: 'Home: Teorikunskap',
  title: 'Teorikunskap: the book, a lesson and the check of a moment',
  subtitle: 'The flow and the design that the PO approved on 2026-12-21 in WP-132 (#285), built in its first part (D-157), with the meaning of a state on a tap (D-159) and the easier reading of a lesson (D-160). Read-aloud, the way from an explanation, Din plan and the practice after a check are approved and not built yet (D-153). Teorikunskap, named Boken until D-163, is Teoriproffs\' own digital book, which Home opens with its door, in a colour that no other part shares (D-154, D-163). Its chapters are the five test areas in the order Trafikverket gives them, each with its moments in the order of the book (WP-124). Each moment has a lesson in our own words and a check of three to five questions (D-152), and the check sets the moment\'s state, which Din plan shows too (D-155). The lessons and checks come with WP-129 (#282).',
  nodes: [
    { id: 'home', kind: 'start', cx: MC, y: 0, w: 400, html: 'Home (S01): the door "Teorikunskap"' },

    { id: 'book', kind: 'screen', cx: MC, below: 'home', gap: 50, w: 640, title: 'S39 Teorikunskap', items: ['"Teorikunskap" in a tag of the part\'s own colour, next to the back button', 'On top, Övning\'s card in the part\'s colours with the lesson to read next: the lesson that the learner opened last, until its moment is understood, and otherwise the next moment of the plan; a green bar of the moments understood out of all, full when every one is', 'The five test areas as chapters, in the order Trafikverket gives them, all closed until a tap opens one, each with its moments in the order of the book', 'Each moment with its state as a symbol whose shape tells it, full in green, half in orange, a quarter in red and empty in grey (C33), and the word for the screen reader', 'In the free version, the first three moments of the plan are open and the others show a lock (D-156). A press on one, or on the row "Lås upp alla 60 moment", opens the popup of the lock (C52)', 'A moment whose lesson is not written yet shows "Snart" (WP-129)'], ux: 'designed', ids: 'SWR-APP-047, SWR-APP-164, SWR-APP-183, SWR-APP-240, SWR-APP-262, D-183' },
    { id: 'meaning', kind: 'screen', x: RX, alignTop: 'book', w: RW, title: 'C34 The meaning of a state', items: ['A dialog over Teorikunskap, its head in the state\'s colour', 'The moment, its latest result and what it means', 'The questions answered wrong, without the answers', '"Läs lektionen", or "Klar" when understood, and "Gör om kontrollen" or "Gör kontrollen"', 'The cross, a tap outside and back close it'], ux: 'designed', ids: 'SWR-APP-184' },
    { id: 'toLock', kind: 'connector', x: LX, alignTop: 'book', dy: 40, w: 330, title: 'The popup of the lock (C52), with the ways to sign in and to premium', link: '../10-access-and-purchase/flowchart.drawio.svg' },

    { id: 'lesson', kind: 'screen', cx: MC, below: 'book', gap: 120, w: 640, title: 'S40 A lesson', items: ['The moment\'s name and its test area', 'The text in short paragraphs, with pictures. Each scene shows its description until the scenes play, and with reduced motion it will stand still (WP-110)', 'Under each paragraph a quiet line of its sources, by a short name for a long one, where a section opens its wording, and 22 dp between the paragraphs (D-160)', 'At the end, "Gör kontrollen", which opens when the learner has read to the end and fills in Teorikunskap\'s colour until then, with the hint "Läs till slutet, så öppnas kontrollen" (D-160)', 'Approved and not built yet: "Lyssna" reads the lesson aloud'], ux: 'designed', ids: 'SWR-APP-159, SWR-APP-160, SWR-APP-185, SWR-APP-186' },
    { id: 'fromPlan', kind: 'connector', x: LX, alignMid: 'lesson', w: LW, title: 'Din plan (S32): a moment (WP-125)', link: 'next-step.drawio.svg' },
    { id: 'fromExpl', kind: 'connector', x: RX, alignTop: 'lesson', dy: 24, w: RW, title: 'An explanation (S08): "Läs om regeln". Approved, not built yet (SWR-APP-048)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'law', kind: 'connector', x: RX, below: 'fromExpl', gap: 56, w: RW, title: 'The wording of a provision (S10)', link: '../05-practice/flowchart.drawio.svg' },

    { id: 'check', kind: 'screen', cx: MC, below: 'lesson', gap: 120, w: 640, title: 'S41 The check of a moment', items: ['Three to five questions, one at a time, as in practice (S07), each with its picture first (D-181)', 'After each answer, right or wrong, with the explanation of the right answer', 'At the end, the moment\'s new state', 'The cross closes the check, and the answers given so far set no state'], ux: 'designed', ids: 'SWR-APP-161, SWR-APP-162, SWR-APP-163' },

    { id: 'dRight', kind: 'decision', cx: MC, below: 'check', gap: 56, w: 300, h: 120, html: 'Every answer<br>right?' },
    { id: 'gap', kind: 'step', x: 250, below: 'dRight', gap: 80, w: 470, title: '"Delvis" or "Inte förstått"', text: ['At least half right is "Delvis", in orange, and fewer is "Inte förstått", in red (SWR-APP-163).', '"Läs igen" opens the lesson, and "Gör om kontrollen" starts the check again (SWR-APP-177). After a moment about road signs, the quiet link "Öva skyltarna" starts a round of its signs.'] },
    { id: 'ok', kind: 'ok', x: 860, alignTop: 'gap', w: 470, title: '"Förstått", in green', text: ['The moment is understood, in Teorikunskap and in Din plan alike.', '"Klar" goes back to Teorikunskap. After a moment about road signs, "Öva skyltarna" is the button and starts a round of its signs (S19, SWR-APP-285), with "Klar" as the quiet link over it.'] },
    { id: 'practice', kind: 'connector', cx: MC, below: ['gap', 'ok'], gap: 120, w: 520, title: 'A session with the moment\'s questions (S07, S08). Approved, not built yet (SWR-APP-176)', link: '../05-practice/flowchart.drawio.svg' },

    { id: 'nFree', kind: 'note', x: LX, below: 'practice', gap: 56, w: 740, text: ['In the free version, only a few very basic moments are open, to show a new or doubtful learner what a lesson is (D-156): the first three moments of the plan, "Grundregler och polisens anvisningar", "Förarplatsen, reglage och varningslampor" and "Varningsmärken". They are the first three of the package\'s plan, so a new plan changes them without a new app. The other moments show a lock, whose popup says that they come with premium and leads to the sign-in, or for an account to S28 (D-193). In the pilot, an invited account has premium, which opens every moment (SYS-159).'] },
    { id: 'nPlan', kind: 'note', x: 866, alignTop: 'nFree', w: 740, text: ['Din plan opens the same lessons and checks, so a moment has the same state in Teorikunskap and in Din plan. A moment\'s row in both starts its check without the lesson (SWR-APP-162). When the learner starts the moment of now, the app opens its check first for the levels "Jag har pluggat en del" and "Jag gör provet snart", and its lesson otherwise (SWR-APP-168).'] },
    { id: 'nState', kind: 'note', x: LX, below: ['nFree', 'nPlan'], gap: 26, w: 740, text: ['The latest check sets the state (SWR-APP-163). A moment without a check is "Inte gjort". The practice after a check uses the questions of the moment\'s knowledge points (SWR-APP-176).'] },
    { id: 'nEvents', kind: 'note', x: 866, alignTop: 'nState', w: 740, text: ['The answers of a check are answer events marked as check answers, and stay out of the likely score, the readiness and the progress per test area (SWR-APP-178, SWR-APP-179). Approved and not built yet: they reach the learner\'s other devices like the other answers (SWR-API-109).'] },
    { id: 'nBack', kind: 'note', x: LX, below: ['nState', 'nEvents'], gap: 26, w: 740, text: ['Back goes one step up: from a lesson or a check to where it was opened, which is Teorikunskap or Din plan, and later the explanation. Teorikunskap is one step from Home, and a lesson two.'] },
  ],
  edges: [
    { from: 'home', fs: 'b', to: 'book', ts: 't' },
    { from: 'book', fs: 'l', to: 'toLock', ts: 'r', straight: true, label: { text: 'A lock' } },
    { from: 'book', fs: 'r', to: 'meaning', ts: 'l', straight: true, style: 'twoWay', label: { text: 'A symbol' } },
    { from: 'book', fs: 'b', to: 'lesson', ts: 't', label: { text: 'A moment, or the button at the foot' } },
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
