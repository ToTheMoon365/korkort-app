// Home as the hub: one door to each part of the app, and the pages of each part. Approved for WP-060 on 2026-12-20 (D-153),
// drawn on its branch (D-143, D-148); UX S01 and the new pages S32 to S36. The door of Boken came with WP-132 (D-154), and
// on 2026-12-21 the PO approved a new design of Home with a door to Övning and Boken named Teorikunskap (D-163),
// which WP-060 built with a head that shrinks to a bar (D-164).
const MC = 833; // the main way
const HW = 204, HX = (i) => 60 + i * 221; // the seven parts, in the order of the doors (D-163)
window.SPEC = {
  id: 'home-hub',
  name: 'Home: the hub',
  title: 'Home: one door to each part of the app',
  subtitle: 'Home as WP-060 (#190) built it, with the design that the PO approved on 2026-12-21 (D-162, D-163) and the head that shrinks to a bar as Home scrolls, its words with it (D-164, D-171). The pages S34 to S38 are approved and saved before their code, so the app does not have them yet (D-153). S32 Din plan, designed again for the plan follower (D-165, D-166), is built by WP-125 (#278), and S33 Prov, designed again with its whole exam (D-184), by WP-126 (#279). Home is a hub (D-148): it has a door to each part of the app, and scrolls to the last door (D-157). Each part has a page of its own with its sub-pages and a colour of its own, which no other part shares and every page of the part follows. Every page shows the name of its part at the top in a tag of that colour, and every page is at most two steps from Home. The new pages have the IDs S32 to S38. The book got a door of its own after the approval (D-154), and the PO approved it with its pages S39 to S41 on 2026-12-21 in WP-132 (#285). The same day the PO approved a new design of Home, a door to Övning, the order of the doors, and the name Teorikunskap for the book (D-162, D-163). The texts of the pages of the parts are the design\'s Swedish texts, from the sketches in docs/06-ux/mockups/04-home.',
  nodes: [
    { id: 'start', kind: 'start', cx: MC, y: 0, w: 430, html: 'The app opens, or the learner goes back to Home' },
    { id: 'home', kind: 'screen', cx: MC, below: 'start', gap: 50, w: 700, title: 'S01 Home: the doors scroll under the foot', items: ['The head in the wave\'s blue: "Hej Elin", the days to the test, the likely score with its range and the pass mark, or before it how many answers are left, the card in its ring on the edge of the arc, and the settings button (C36)', 'Din plan as a wide card with the road of the plan and today\'s minutes against the daily goal, "Idag 7 av 30 min", and the six other parts as the rows of one white card, each with its drawing and a line made for the learner (C37)', 'The foot: "Nästa steg", the step of now of today\'s session with its reason, or "Mer idag?" once the session is done, and on the test day what to bring, over Börja at the bottom (C38)', '"Här står du" once after the 20th answer (C44)'], ux: 'designed', ids: 'SWR-APP-158, SWR-APP-170, SWR-APP-175, SWR-APP-182, SWR-APP-211, D-148, D-163, D-164, D-171, D-172' },
    { id: 'next', kind: 'connector', x: 60, alignMid: 'home', w: 300, title: 'The next step: a session (S07, S08)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'settings', kind: 'connector', x: 1286, alignTop: 'home', dy: 6, w: 320, title: 'Settings (S24)', link: '../11-settings/flowchart.drawio.svg' },
    { id: 'progress', kind: 'connector', x: 1286, below: 'settings', gap: 30, w: 320, title: 'Progress (S16)', link: '../08-progress/flowchart.drawio.svg' },

    { id: 'plan', kind: 'screen', x: HX(0), below: 'home', gap: 130, w: HW, title: 'S32 Din plan', items: ['The plan\'s status, its phase and today\'s session (D-165, D-166)', 'Din vecka: the study time of the last 7 days by part', 'The road of moments to kortklar, with the learner\'s car, what is done and what comes next', 'The plan\'s pages: "Alla moment" (S39), "Framsteg" (S16), "Dina fel" and "Sparade frågor"'], ux: 'designed', ids: 'SWR-APP-050, SWR-APP-158, SWR-APP-165, SWR-APP-190 to SWR-APP-200, SWR-APP-203, SWR-APP-205 to SWR-APP-210' },
    { id: 'book', kind: 'screen', x: HX(1), alignTop: 'plan', w: HW, title: 'S39 Teorikunskap', items: ['On top, the lesson to read next', 'The five test areas as chapters, each with its moments and their states', 'Each moment opens its lesson, or starts its check'], ux: 'designed', ids: 'D-154, D-157, D-163, D-183' },
    { id: 'signs', kind: 'screen', x: HX(2), alignTop: 'plan', w: HW, title: 'S18 Vägmärken', items: ['"Att öva igen": the signs answered wrong, which the practice takes first', 'Every sign by group, with a page for each sign', '"Öva skyltar" (S19)'], ux: 'approved' },
    { id: 'practice', kind: 'screen', x: HX(3), alignTop: 'plan', w: HW, title: 'S43 Övning', items: ['The test areas, the weakest first, each with the learner\'s strength in it', 'The questions answered wrong, and a mixed session', 'Its flow and design are in WP-137 (#304, D-175)'], ux: 'designed', ids: 'D-163, D-175' },
    { id: 'exam', kind: 'screen', x: HX(4), alignTop: 'plan', w: HW, title: 'S33 Prov', items: ['The latest exam against the pass mark, "Godkänd" or "Underkänd"', '"Ditt riktiga prov": the learner\'s test day, and after it the report of its result (S21)', '"Dina prov": each exam with its result (S14)', '"Starta ett helt prov": 70 frågor på 50 minuter'], ux: 'designed', ids: 'D-184' },
    { id: 'sim', kind: 'screen', x: HX(5), alignTop: 'plan', w: HW, title: 'S34 Simulator', items: ['"Dagens situation" (SYS-192)', 'Three kinds: "Turordning", "Beslut" and "Stoppsträcka" (SYS-181 to SYS-183)', '"Mina resultat" (SYS-190)'], ux: 'approved', ids: 'EP-023' },
    { id: 'drive', kind: 'screen', x: HX(6), alignTop: 'plan', w: HW, title: 'S35 Övningskörning', items: ['"Mina körningar": each recorded drive, with its route, its driving against the map, and questions from it (D-149, EP-024)', '"Inför nästa lektion": six kinds of lesson, each with the moments that apply there', '"Spela in nästa körning" (S37)'], ux: 'approved' },

    { id: 'aPlan', kind: 'connector', x: HX(0), below: ['plan', 'book', 'signs', 'practice', 'exam', 'sim', 'drive'], gap: 70, w: HW, title: 'A session (S07, S08)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'aBook', kind: 'connector', x: HX(1), alignTop: 'aPlan', w: HW, title: 'A lesson and its check (S40, S41)', link: 'book.drawio.svg' },
    { id: 'aSigns', kind: 'connector', x: HX(2), alignTop: 'aPlan', w: HW, title: 'Sign practice (S19)', link: '../07-road-signs/flowchart.drawio.svg' },
    { id: 'aPractice', kind: 'connector', x: HX(3), alignTop: 'aPlan', w: HW, title: 'A session (S07, S08)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'aExam', kind: 'connector', x: HX(4), alignTop: 'aPlan', w: HW, title: 'The exam (S11 to S15)', link: '../06-exam/flowchart.drawio.svg' },
    { id: 'aSim', kind: 'step', x: HX(5), alignTop: 'aPlan', w: HW, text: ['A situation (S36): act, see what happens, the explanation and a variant. Its flow comes with WP-102 (#253).'] },
    { id: 'aDrive', kind: 'step', x: HX(6), alignTop: 'aPlan', w: HW, text: ['A recorded drive and its questions (S38), or a lesson\'s moments as a session (S07, S08).'] },

    { id: 'nWhere', kind: 'note', x: 60, below: ['aPlan', 'aBook', 'aSigns', 'aPractice', 'aExam', 'aSim', 'aDrive'], gap: 56, w: 740, text: ['The learner always knows where they are. Each part has a colour of its own, which no other part shares, and its door, its page and every page under it follow that colour. Every page shows the part\'s name at the top in a tag of that colour. The back button, and Android\'s back, go one step up.'] },
    { id: 'nScroll', kind: 'note', x: 866, alignTop: 'nWhere', w: 740, text: ['Home scrolls to its last door under the foot, where the next step and Börja stand still, and the head shrinks with the doors to a slim bar that keeps the learner\'s card in its ring, the greeting and the settings button, while its words shrink with the room and then go line by line from the bottom up (D-157, D-164, D-171). Long lists scroll within their own page, such as every moment or every sign. A session, an exam or a situation runs over the pages and goes back to the page it started from. The coach stays in each question (S17).'] },
    { id: 'nSoon', kind: 'note', x: 60, below: ['nWhere', 'nScroll'], gap: 26, w: 1546, text: ['Until a part has its page (D-161): Simulator and Övningskörning open S42, a page with the part\'s tag that says "Under utveckling" and what the part will hold, and Back goes to Home. Vägmärken opens the road signs (S18) as the app has them today, until the designed S18 is built (D-163). Din plan opens S32, Teorikunskap S39, Övning S43 (D-175) and Prov S33 (D-184).'] },
  ],
  edges: [
    { from: 'start', fs: 'b', to: 'home', ts: 't' },
    { from: 'home', fs: 'l', to: 'next', ts: 'r', label: { text: 'Börja', kind: 'button' } },
    { from: 'home', fs: 'r', fa: 0.2, to: 'settings', ts: 'l', straight: true },
    { from: 'home', fs: 'r', fa: 0.55, to: 'progress', ts: 'l' },
    { from: 'home', fs: 'b', fa: 1 / 14, to: 'plan', ts: 't', label: { text: 'Din plan', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 3 / 14, to: 'book', ts: 't', label: { text: 'Teorikunskap', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 5 / 14, to: 'signs', ts: 't', label: { text: 'Vägmärken', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 7 / 14, to: 'practice', ts: 't', label: { text: 'Övning', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 9 / 14, to: 'exam', ts: 't', label: { text: 'Prov', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 11 / 14, to: 'sim', ts: 't', label: { text: 'Simulator', seg: 2, t: 0.5 } },
    { from: 'home', fs: 'b', fa: 13 / 14, to: 'drive', ts: 't', label: { text: 'Övningskörning', seg: 2, t: 0.5 } },
    { from: 'plan', fs: 'b', to: 'aPlan', ts: 't', label: { text: 'Börja', kind: 'button' } },
    { from: 'book', fs: 'b', to: 'aBook', ts: 't', label: { text: 'Läs vidare', kind: 'button' } },
    { from: 'exam', fs: 'b', to: 'aExam', ts: 't', label: { text: 'Starta provet', kind: 'button' } },
    { from: 'sim', fs: 'b', to: 'aSim', ts: 't' },
    { from: 'signs', fs: 'b', to: 'aSigns', ts: 't', label: { text: 'Öva skyltar', kind: 'button' } },
    { from: 'practice', fs: 'b', to: 'aPractice', ts: 't', label: { text: 'Öva', kind: 'button' } },
    { from: 'drive', fs: 'b', to: 'aDrive', ts: 't', label: { text: 'Öva på rutten', kind: 'button' } },
  ],
};
