// Home as the hub: one door to each part of the app, and the pages of each part. Approved for WP-060 on 2026-12-20 (D-153),
// drawn on its branch (D-143, D-148); UX S01 and the new pages S32 to S36. The door of Boken is proposed in WP-132 (D-154).
const MC = 833; // the main way
const HW = 236, HX = (i) => 60 + i * 258; // the six parts
window.SPEC = {
  id: 'home-hub',
  name: 'Home: the hub',
  title: 'Home: one door to each part of the app',
  subtitle: 'The design that the PO approved on 2026-12-20 for WP-060 (#190), saved before its code, so the app does not have it yet (D-153). Home is a hub (D-148): it has a door to each part of the app, and scrolls to the last door (D-157). Each part has a page of its own with its sub-pages and a colour of its own, which no other part shares and every page of the part follows. Every page shows the name of its part at the top in a tag of that colour, and every page is at most two steps from Home. The new pages have the IDs S32 to S38. The book got a door of its own after the approval (D-154), and the PO approved it with its pages S39 to S41 on 2026-12-21 in WP-132 (#285). The texts are the design\'s Swedish texts, from the sketches in docs/06-ux/mockups/04-home.',
  nodes: [
    { id: 'start', kind: 'start', cx: MC, y: 0, w: 430, html: 'The app opens, or the learner goes back to Home' },
    { id: 'home', kind: 'screen', cx: MC, below: 'start', gap: 50, w: 700, title: 'S01 Home: the doors scroll under the next step', items: ['One card in the plan\'s green: "Hej Elin", the days to the test, the likely score, the card in its ring, and the settings button',  'Six doors, one to each part, each in its part\'s colour with a drawing of its own and a line made for the learner', '"Nästa steg": the plan\'s next step with its reason, just over Börja'], ux: 'approved', ids: 'SWR-APP-158, D-148' },
    { id: 'next', kind: 'connector', x: 60, alignMid: 'home', w: 300, title: 'The next step: a session (S07, S08)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'settings', kind: 'connector', x: 1286, alignTop: 'home', dy: 6, w: 320, title: 'Settings (S24)', link: '../11-settings/flowchart.drawio.svg' },
    { id: 'progress', kind: 'connector', x: 1286, below: 'settings', gap: 30, w: 320, title: 'Progress (S16)', link: '../08-progress/flowchart.drawio.svg' },

    { id: 'plan', kind: 'screen', x: HX(0), below: 'home', gap: 130, w: HW, title: 'S32 Din plan', items: ['The road of moments to kortklar, with the learner\'s car, what is done and what comes next', '"Alla moment": the five areas and their moments (S06)', '"Mina misstag" and "Sparade frågor"', '"Framsteg" (S16)'], ux: 'approved', ids: 'SWR-APP-050, SWR-APP-158' },
    { id: 'book', kind: 'screen', x: HX(1), alignTop: 'plan', w: HW, title: 'S39 Boken', items: ['On top, the lesson to read next', 'The five test areas as chapters, each with its moments and their states', 'Each moment opens its lesson, or starts its check'], ux: 'approved', ids: 'D-154, D-157' },
    { id: 'exam', kind: 'screen', x: HX(2), alignTop: 'plan', w: HW, title: 'S33 Prov', items: ['"Ditt prov": the learner\'s test day, and when the plan wants whole exams', '"Starta ett helt prov": 70 frågor på 50 minuter', '"Mina prov": each result and its review (S14, S15)', '"Mitt riktiga prov": report the result of the authority\'s test (S21)'], ux: 'approved' },
    { id: 'sim', kind: 'screen', x: HX(3), alignTop: 'plan', w: HW, title: 'S34 Simulator', items: ['"Dagens situation" (SYS-192)', 'Three kinds: "Turordning", "Beslut" and "Stoppsträcka" (SYS-181 to SYS-183)', '"Mina resultat" (SYS-190)'], ux: 'approved', ids: 'EP-023' },
    { id: 'signs', kind: 'screen', x: HX(4), alignTop: 'plan', w: HW, title: 'S18 Vägmärken', items: ['"Att öva igen": the signs answered wrong, which the practice takes first', 'Every sign by group, with a page for each sign', '"Öva skyltar" (S19)'], ux: 'approved' },
    { id: 'drive', kind: 'screen', x: HX(5), alignTop: 'plan', w: HW, title: 'S35 Övningskörning', items: ['"Mina körningar": each recorded drive, with its route, its driving against the map, and questions from it (D-149, EP-024)', '"Inför nästa lektion": six kinds of lesson, each with the moments that apply there', '"Spela in nästa körning" (S37)'], ux: 'approved' },

    { id: 'aPlan', kind: 'connector', x: HX(0), below: ['plan', 'book', 'exam', 'sim', 'signs', 'drive'], gap: 70, w: HW, title: 'A session (S07, S08)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'aBook', kind: 'connector', x: HX(1), alignTop: 'aPlan', w: HW, title: 'A lesson and its check (S40, S41)', link: 'book.drawio.svg' },
    { id: 'aExam', kind: 'connector', x: HX(2), alignTop: 'aPlan', w: HW, title: 'The exam (S11 to S15)', link: '../06-exam/flowchart.drawio.svg' },
    { id: 'aSim', kind: 'step', x: HX(3), alignTop: 'aPlan', w: HW, text: ['A situation (S36): act, see what happens, the explanation and a variant. Its flow comes with WP-102 (#253).'] },
    { id: 'aSigns', kind: 'connector', x: HX(4), alignTop: 'aPlan', w: HW, title: 'Sign practice (S19)', link: '../07-road-signs/flowchart.drawio.svg' },
    { id: 'aDrive', kind: 'step', x: HX(5), alignTop: 'aPlan', w: HW, text: ['A recorded drive and its questions (S38), or a lesson\'s moments as a session (S07, S08).'] },

    { id: 'nWhere', kind: 'note', x: 60, below: ['aPlan', 'aBook', 'aExam', 'aSim', 'aSigns', 'aDrive'], gap: 56, w: 740, text: ['The learner always knows where they are. Each part has a colour of its own, which no other part shares, and its door, its page and every page under it follow that colour. Every page shows the part\'s name at the top in a tag of that colour. The back button, and Android\'s back, go one step up.'] },
    { id: 'nScroll', kind: 'note', x: 866, alignTop: 'nWhere', w: 740, text: ['Home scrolls to its last door, and the next step and Börja stand still (D-157). Long lists scroll within their own page, such as every moment or every sign. A session, an exam or a situation runs over the pages and goes back to the page it started from. The coach stays in each question (S17).'] },
    { id: 'nSoon', kind: 'note', x: 60, below: ['nWhere', 'nScroll'], gap: 26, w: 1546, text: ['Until a part has its page (D-161): Din plan, Simulator and Övningskörning open S42, a page with the part\'s tag that says "Under utveckling" and what the part will hold, and Back goes to Home. Prov opens the start of an exam (S11) and Vägmärken the road signs (S18) as the app has them today, until S33 and the designed S18 are built. Boken opens S39.'] },
  ],
  edges: [
    { from: 'start', fs: 'b', to: 'home', ts: 't' },
    { from: 'home', fs: 'l', to: 'next', ts: 'r', label: { text: 'Börja', kind: 'button' } },
    { from: 'home', fs: 'r', fa: 0.2, to: 'settings', ts: 'l', straight: true },
    { from: 'home', fs: 'r', fa: 0.55, to: 'progress', ts: 'l' },
    { from: 'home', fs: 'b', fa: 1 / 12, to: 'plan', ts: 't', label: { text: 'Din plan', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 3 / 12, to: 'book', ts: 't', label: { text: 'Boken', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 5 / 12, to: 'exam', ts: 't', label: { text: 'Prov', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 7 / 12, to: 'sim', ts: 't', label: { text: 'Simulator', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 9 / 12, to: 'signs', ts: 't', label: { text: 'Vägmärken', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 11 / 12, to: 'drive', ts: 't', label: { text: 'Övningskörning', seg: 2, t: 0.5 } },
    { from: 'plan', fs: 'b', to: 'aPlan', ts: 't', label: { text: 'Börja', kind: 'button' } },
    { from: 'book', fs: 'b', to: 'aBook', ts: 't', label: { text: 'Läs vidare', kind: 'button' } },
    { from: 'exam', fs: 'b', to: 'aExam', ts: 't', label: { text: 'Starta provet', kind: 'button' } },
    { from: 'sim', fs: 'b', to: 'aSim', ts: 't' },
    { from: 'signs', fs: 'b', to: 'aSigns', ts: 't', label: { text: 'Öva skyltar', kind: 'button' } },
    { from: 'drive', fs: 'b', to: 'aDrive', ts: 't', label: { text: 'Öva på rutten', kind: 'button' } },
  ],
};
