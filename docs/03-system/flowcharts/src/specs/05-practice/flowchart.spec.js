// Practice: Övning's page S43 and a session, designed and approved in WP-137 (#304, D-175, D-176) and built:
// PracticeScreen.tsx (S43), PracticeSessionScreen.tsx, practice/ and ImageScreen.tsx; UX S43, S07 to S10, S20 and S44.
const LX = 60, LW = 300; // the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the session
const RX = 1060, RW = 470, RC = RX + RW / 2; // what opens beside it
const LOOP = MX - 34; // the way to the next question
window.SPEC = {
  id: 'practice',
  name: 'Practice',
  title: 'Practice (S43, S07 to S10, S20, S44)',
  subtitle: 'From Övning\'s page to the end of a session: the question, the answer with its explanation, the image, the law, the error report, the coach and the end. S43 Övning and the screens of a session are built in Övning\'s turquoise, as the PO approved them in WP-137 (#304, D-175) and after the test on the phone (D-176). S43 replaced S06, the plain choice of what to practise. Drawn from the learner app (PracticeScreen.tsx, PracticeSessionScreen.tsx, practice/ and ImageScreen.tsx) and the approved design, with the screen IDs of the UX specification.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 420, title: 'Home: the door Övning, or the sign-in after a lock', link: '../04-home/flowchart.drawio.svg' },
    { id: 'dGate', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 300, h: 124, html: 'May the learner<br>practise?' },
    { id: 'gate', kind: 'state', x: RX, alignMid: 'dGate', w: RW, title: 'The page says why', text: ['A package without a free tier: the words of the lock, with "Logga in" when nobody is signed in and "Se Hela vägen" for an account (SWR-APP-100, SWR-APP-262). Also when a link opens practice.'] },
    { id: 'toAccess', kind: 'connector', cx: RC, below: 'gate', gap: 44, w: 430, title: 'Locks and Hela vägen: C52, the sign-in or S28', link: '../10-access-and-purchase/flowchart.drawio.svg' },
    { id: 'scope', kind: 'screen', x: MX, below: 'dGate', gap: 64, w: MW, title: 'S43 Övning: "Öva inför provet"', items: ['Under the title, how many questions the package has, and that the app chooses the next question from the answers', 'A card on top names what the button starts: "Öva härnäst" on the weakest test area, with its share of right answers against the pass mark; before the first picture, "Börja här" with "Blandade frågor"', '"Dina områden": each test area with a bar of its expected share of right answers, orange under the pass mark and green at or over it, the weakest first (SWR-APP-212); before the first picture, in the package\'s order with their questions', '"Fler sätt att öva": "Dina fel" with its questions in the red flag, "Sparade frågor", "Blandade frågor" and "AI-coachen" with the number of conversations, grey without them (D-180)', 'In the free version: "Gratisfrågorna" on the card with "2 av 5", the free questions of each area, and the row "Lås upp alla 304 frågor", which opens the popup of the lock (C52)'], text: ['A tap on an area or a way to practise starts its session, and the button starts the session of the card on top, which it names: "Öva Trafikregler" or "Öva blandade frågor" (D-185). A choice without questions is grey and cannot be chosen.'], ux: 'designed', ids: 'D-163, D-175, SWR-APP-001, SWR-APP-007, SWR-APP-008, SWR-APP-096, SWR-APP-213, SWR-APP-239, SWR-APP-262' },
    { id: 'ready', kind: 'ok', x: RX, alignMid: 'scope', dy: 40, w: RW, title: 'Every area at or over the pass mark', text: ['The card on top offers a whole exam: "Redo för ett helt prov? Alla områden når godkänt." "Starta ett helt prov" opens its start as a sheet, and the areas stay below it, the weakest first.'], ux: 'designed' },
    { id: 'toExam', kind: 'connector', cx: RC, below: 'ready', gap: 62, w: 430, title: 'Exam: the start of an exam (S11)', link: '../06-exam/flowchart.drawio.svg' },
    { id: 'toConversations', kind: 'connector', cx: RC, below: 'toExam', gap: 28, w: 430, title: 'Coach: AI-coachen (S45), the conversations', link: '../09-coach/conversations.drawio.svg' },
    { id: 'pick', kind: 'step', x: MX, below: 'scope', gap: 64, w: MW, title: 'The app chooses the next question', items: ['A new one two times of three, while there are new ones in the choice. The third is a mistake, or else one that is due for repetition (SWR-APP-025)', 'No question comes again until 20 others have come, also when the learner goes out and begins again (SWR-APP-027, SWR-APP-028)', 'Two about the same rule have 10 others between them, and the test areas take turns as in the exam (SWR-APP-296)', 'Its answer options stand in a new order each time (SWR-APP-298)', 'The free version asks each free question once, and goes on with those that are left (SWR-APP-264)'], ids: 'D-202, SWR-APP-002' },
    { id: 'dLeft', kind: 'decision', cx: MC, below: 'pick', gap: 56, w: 280, h: 120, html: 'A question<br>left?' },
    { id: 'none', kind: 'screen', x: RX, alignMid: 'dLeft', w: RW, title: 'S44 "Inga fel kvar"', text: ['After the last mistake of Dina fel: "Bra jobbat! Du har svarat rätt på alla dina fel.", the answers of the session, and Dina fel empty and grey. "Klar" goes back to where the session began.'], ux: 'designed', ids: 'D-175' },
    { id: 'q', kind: 'screen', x: MX, below: 'dLeft', gap: 64, w: MW, title: 'S07 The question', text: ['At the top: the close button, after it the title of the session in small type, such as "Blandade frågor" or a test area, with the tally under it from the first answer, such as "7 av 9 rätt", and round tools. With a secondary language (D-117), one button names the other language: "AR" while the question shows in Swedish, "SV" while it shows in Arabic. Then "Spara" and "Lyssna", which reads aloud with the phone\'s voices.', 'In a session of mixed questions, the question\'s test area as a tag over it. The image, or a calm drawing in its place until it has one (D-176), with the question under it, as in the real test (D-181), and three options, of which the learner selects one; "Svara" waits until then, and gives the haptic of a right or of a wrong answer. Every choice clicks, and every button gives a soft thud (D-190).'], ux: 'designed', ids: 'D-175, D-176, SWR-APP-003, SWR-APP-006, SWR-APP-062, SWR-APP-064, SWR-APP-072, SWR-APP-129, SWR-APP-224 to SWR-APP-227, D-181' },
    { id: 'store', kind: 'step', x: MX, below: 'q', gap: 64, w: MW, text: ['The answer is stored on the phone as an event before the feedback shows, and goes to the API with the next sync (SWR-APP-077). An answer without an account waits for the sync after the sign-in (SWR-APP-097).'] },
    { id: 'fb', kind: 'screen', x: MX, below: 'store', gap: 56, w: MW, title: 'S08 The answer and its explanation', text: ['It rises from the foot in the colour of right or wrong: "Rätt" or "Inte riktigt", "Ditt svar" and "Rätt svar", the explanation of the chosen option, and one link to its legal basis, which names the first section and how many more, the rules before the course plan (D-176).', '"Fråga coachen" and "Rapportera fel", and the tools at the top as on S07.'], ux: 'designed', ids: 'D-175, D-176, SWR-APP-005, SWR-APP-009, SWR-APP-010, SWR-APP-011, SWR-APP-035' },
    { id: 'sum', kind: 'screen', x: MX, below: 'fb', gap: 64, w: MW, title: 'S44 "Passet är klart"', text: ['The close button of S07 or S08 shows it: the answers in the order they came, the area\'s share before and after the session against the pass mark, Dina fel with the new mistakes, and Din plan with today\'s minutes. A session without answers goes back without it.', 'After the last free question, a popup (C52) says a moment later that they are used up (SWR-APP-264).'], ux: 'designed', ids: 'D-175' },
    { id: 'end', kind: 'start', cx: MC, below: 'sum', gap: 64, w: 420, title: 'Back to where the session began' },

    { id: 'img', kind: 'screen', x: RX, alignMid: 'q', w: RW, title: 'S09 The image in full screen', text: ['On black, with a hint and buttons that zoom out and in. The learner zooms it to four times its size, moves it, and closes it.'], ux: 'designed', ids: 'SWR-APP-004, SWR-APP-072, SWR-APP-223' },
    { id: 'rep', kind: 'screen', x: RX, below: 'img', gap: 48, w: RW, title: 'S20 "Rapportera ett fel", a sheet over the answer', text: ['"Vad är fel i frågan?" One of five categories (D-118): "Rätt svar är fel", "Förklaringen är fel eller oklar", "Översättningen är fel", "Bilden är fel eller oklar" or "Något annat", and "Kommentar (valfri)", up to 500 characters.', '"Skicka" keeps it on the phone with the question\'s ID, the content version and the language: "Tack! Rapporten skickas när appen är ansluten."'], ux: 'designed', ids: 'SWR-APP-053, SWR-APP-054, D-118, D-175' },
    { id: 'prov', kind: 'screen', x: RX, below: 'rep', gap: 48, minY: (N) => N.fb.y + 20, w: RW, title: 'S10 The wording of a provision, a sheet over the answer', text: ['Such as "3 kap. 18 §" of Trafikförordningen, SFS 1998:1276, in the official Swedish in every language, with where and when it was taken. It comes from the release on the phone, so it opens without a connection. "Kopiera texten" copies it, and "Tillbaka till frågan" closes it.'], ux: 'designed', ids: 'SWR-APP-011, D-175' },
    { id: 'coach', kind: 'connector', cx: RC, below: 'prov', gap: 44, w: 430, title: 'Coach (S17), only about this question', link: '../09-coach/flowchart.drawio.svg' },

    { id: 'nFirst', kind: 'note', x: LX, alignTop: 'scope', dy: 8, w: LW, text: ['Övning knows the learner\'s strength from the 20th answer, once every test area of the exam has questions: the same estimate as the likely score on Home (SWR-APP-175). It is new after every session.'] },
    { id: 'nWeak', kind: 'note', x: LX, below: 'nFirst', gap: 26, w: LW, text: ['The weakest area is the one with the lowest expected share of right answers. Its bar has the colours of meaning against the pass mark, as in Framsteg (SWR-APP-212).'] },
    { id: 'nCount', kind: 'note', x: LX, alignTop: 'q', dy: 8, w: LW, text: ['The tally counts the right answers of the session, such as "7 av 9 rätt".'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dGate', ts: 't' },
    { from: 'dGate', fs: 'r', to: 'gate', ts: 'l', label: { text: 'No' } },
    { from: 'gate', fs: 'b', to: 'toAccess', ts: 't' },
    { from: 'dGate', fs: 'b', to: 'scope', ts: 't', label: { text: 'Yes: the whole package, or the free tier' } },
    { from: 'scope', fs: 'r', fa: 0.12, to: 'toAccess', ts: 'b', label: { text: 'Lås upp alla 304 frågor', kind: 'link', seg: 0, t: 0.42 } },
    { from: 'scope', fs: 'r', fa: 0.5, to: 'ready', ts: 'l', label: { text: 'Every area green' } },
    { from: 'ready', fs: 'b', to: 'toExam', ts: 't', label: { text: 'Starta ett helt prov', kind: 'button' } },
    { from: 'scope', fs: 'r', fa: 0.86, to: 'toConversations', ts: 'l', via: [{ x: 990 }], label: { text: 'AI-coachen', kind: 'link', seg: 1, t: 0.5 } },
    { from: 'scope', fs: 'b', to: 'pick', ts: 't', label: { text: 'The button, an area or a way to practise' } },
    { from: 'pick', fs: 'b', to: 'dLeft', ts: 't' },
    { from: 'dLeft', fs: 'r', to: 'none', ts: 'l', label: { text: 'No' } },
    { from: 'dLeft', fs: 'b', to: 'q', ts: 't', label: { text: 'Yes' } },
    { from: 'q', fs: 'b', to: 'store', ts: 't', label: { text: 'Svara', kind: 'button' } },
    { from: 'store', fs: 'b', to: 'fb', ts: 't' },
    { from: 'fb', fs: 'l', fa: 0.5, to: 'pick', ts: 'l', via: [{ x: LOOP }], label: { text: 'Nästa fråga', kind: 'button', seg: 1, t: 0.8 } },
    { from: 'fb', fs: 'b', to: 'sum', ts: 't', label: { text: 'The close button' } },
    { from: 'sum', fs: 'b', to: 'end', ts: 't', label: { text: 'Klar', kind: 'button' } },
    { from: 'sum', fs: 'l', fa: 0.5, to: 'pick', ts: 'l', ta: 0.75, via: [{ x: LOOP - 26 }], label: { text: 'Öva vidare', kind: 'link', seg: 1, t: 0.2 } },
    { from: 'q', fs: 'r', to: 'img', ts: 'l', style: 'twoWay', straight: true, label: { text: 'The image' } },
    { from: 'fb', fs: 'r', fa: 0.12, to: 'rep', ts: 'l', style: 'twoWay', via: [{ x: 990 }], label: { text: 'Rapportera fel', kind: 'link', seg: 1, t: 0.5 } },
    { from: 'fb', fs: 'r', to: 'prov', ts: 'l', style: 'twoWay', straight: true, label: { text: 'A source', kind: 'link' } },
    { from: 'fb', fs: 'r', fa: 0.88, to: 'coach', ts: 'l', via: [{ x: 990 }], label: { text: 'Fråga coachen', kind: 'button', seg: 1, t: 0.5 } },
  ],
};
