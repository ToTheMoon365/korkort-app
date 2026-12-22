// Practice: Övning's page S43, proposed in WP-137 (#304) to replace PracticeScopeScreen.tsx (S06),
// PracticeSessionScreen.tsx, practice/, ImageScreen.tsx, ProvisionScreen.tsx and ReportScreen.tsx;
// UX S43, S07 to S10 and S20.
const LX = 60, LW = 300; // the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the session
const RX = 1060, RW = 470, RC = RX + RW / 2; // what opens beside it
const LOOP = MX - 34; // the way to the next question
window.SPEC = {
  id: 'practice',
  name: 'Practice',
  title: 'Practice (S43, S07 to S10, S20)',
  subtitle: 'From Övning\'s page to the end of a session: the question, the answer with its explanation, the image, the law, the error report and the coach. S43 Övning is proposed in WP-137 (#304) for the PO\'s approval (D-163). It replaces S06, the plain choice of what to practise, which Övning\'s door opens until S43 is built, with the same choices in a list. Drawn from the learner app (PracticeScopeScreen.tsx, PracticeSessionScreen.tsx, practice/, ImageScreen.tsx, ProvisionScreen.tsx and ReportScreen.tsx), with the screen IDs of the UX specification. The screens of the session are still plain versions for testing the functions.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 420, title: 'Home: the door Övning, or the sign-in after a lock', link: '../04-home/flowchart.drawio.svg' },
    { id: 'dGate', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 300, h: 124, html: 'May the learner<br>practise?' },
    { id: 'gate', kind: 'state', x: RX, alignMid: 'dGate', w: RW, title: 'The reason, as on Home', text: ['With "Logga in" when nobody is signed in, or "Åtkomst och köp" when the account has no access (SWR-APP-100). Also when a link opens practice.'] },
    { id: 'toAccess', kind: 'connector', cx: RC, below: 'gate', gap: 44, w: 430, title: 'Access and purchase: the sign-in or S28', link: '../10-access-and-purchase/flowchart.drawio.svg' },
    { id: 'scope', kind: 'screen', x: MX, below: 'dGate', gap: 64, w: MW, title: 'S43 Övning: "Öva inför provet"', items: ['Under the title, how many questions the package has, in how many test areas', '"Öva härnäst" on top: the weakest test area, with its share of right answers against the pass mark; before the first picture, "Börja här" with a session from every area', '"Dina områden": each test area with a bar of its expected share of right answers, orange under the pass mark and green at or over it, the weakest first (SWR-APP-212); before the first picture, in the package\'s order with their questions', '"Mina fel" with its questions in the red flag, "Sparade frågor", and "Blandat från alla områden"', 'With the free tier: "Du övar på gratisfrågorna.", and "Hela paketet" locked'], text: ['A tap on a row starts its session, and "Börja öva" starts the session of "Öva härnäst". A choice without questions cannot be chosen.'], ux: 'proposed', ids: 'D-163, SWR-APP-001, SWR-APP-007, SWR-APP-008, SWR-APP-096' },
    { id: 'ready', kind: 'ok', x: RX, alignMid: 'scope', dy: 40, w: RW, title: 'Every area at or over the pass mark', text: ['"Öva härnäst" offers a whole exam: "Redo för ett helt prov? Alla områden är över gränsen." "Gör ett prov" opens its start, and the areas stay below it, the weakest first.'], ux: 'proposed' },
    { id: 'toExam', kind: 'connector', cx: RC, below: 'ready', gap: 44, w: 430, title: 'Exam: the start of an exam (S11)', link: '../06-exam/flowchart.drawio.svg' },
    { id: 'pick', kind: 'step', x: MX, below: 'scope', gap: 64, w: MW, text: ['The app takes the questions of the choice from the release on the phone, and picks each next question adaptively, never the same one twice in a row (SWR-APP-002, SWR-APP-025, SWR-APP-028).'] },
    { id: 'dLeft', kind: 'decision', cx: MC, below: 'pick', gap: 56, w: 280, h: 120, html: 'A question<br>left?' },
    { id: 'none', kind: 'state', x: RX, alignMid: 'dLeft', w: RW, title: '"Det finns inga frågor att öva på här."', text: ['After the last mistake: "Bra jobbat! Du har svarat rätt på alla dina fel." "Tillbaka" goes back to Övning.'] },
    { id: 'q', kind: 'screen', x: MX, below: 'dLeft', gap: 64, w: MW, title: 'S07 The question', text: ['The bar: "Avsluta" and "Besvarade: 3 · Rätt: 2". "Frågans språk" when the learner has a secondary language (D-117), the question with its image, and three options, of which the learner selects one.', 'The tools: "Spara frågan", "Rapportera fel", and read-aloud with the phone\'s voices.'], ux: 'plain', ids: 'SWR-APP-003, SWR-APP-006, SWR-APP-062, SWR-APP-064, SWR-APP-072, SWR-APP-129' },
    { id: 'store', kind: 'step', x: MX, below: 'q', gap: 64, w: MW, text: ['The answer is stored on the phone as an event before the feedback shows, and goes to the API with the next sync (SWR-APP-077). An answer without an account waits for the sync after the sign-in (SWR-APP-097).'] },
    { id: 'fb', kind: 'screen', x: MX, below: 'store', gap: 56, w: MW, title: 'S08 The answer and its explanation', text: ['"Rätt!" or "Fel", "Ditt svar" and "Rätt svar", the "Förklaring" of the chosen option, and "Lagstöd" with each source of the question.', '"Fråga coachen", and the bar and the tools as on S07.'], ux: 'plain', ids: 'SWR-APP-005, SWR-APP-009, SWR-APP-010, SWR-APP-011, SWR-APP-035' },
    { id: 'end', kind: 'start', cx: MC, below: 'fb', gap: 64, w: 420, title: 'The session ends: back to S43, or to where it began' },

    { id: 'img', kind: 'screen', x: RX, alignMid: 'q', w: RW, title: 'S09 The image in full screen', text: ['The learner zooms it to four times its size, moves it, and closes it.'], ux: 'plain', ids: 'SWR-APP-004, SWR-APP-072' },
    { id: 'rep', kind: 'screen', x: RX, below: 'img', gap: 48, w: RW, title: 'S20 "Rapportera ett fel"', text: ['"Vad är fel i frågan?" One of five categories (D-118): "Rätt svar är fel", "Förklaringen är fel eller oklar", "Översättningen är fel", "Bilden är fel eller oklar" or "Något annat", and "Kommentar (valfri)", up to 500 characters.', '"Skicka" keeps it on the phone with the question\'s ID, the content version and the language: "Tack! Rapporten skickas när appen är ansluten."'], ux: 'plain', ids: 'SWR-APP-053, SWR-APP-054, D-118' },
    { id: 'prov', kind: 'screen', x: RX, below: 'rep', gap: 48, minY: (N) => N.fb.y + 20, w: RW, title: 'S10 The wording of a provision', text: ['Such as "Trafikförordningen (1998:1276) 3 kap. 17 §", in the official Swedish in every language. It comes from the release on the phone, so it opens without a connection, and its text can be copied.'], ux: 'plain', ids: 'SWR-APP-011' },
    { id: 'coach', kind: 'connector', cx: RC, below: 'prov', gap: 44, w: 430, title: 'Coach (S17), about this question', link: '../09-coach/flowchart.drawio.svg' },

    { id: 'nFirst', kind: 'note', x: LX, alignTop: 'scope', dy: 8, w: LW, text: ['Övning knows the learner\'s strength from the 20th answer, once every test area of the exam has questions: the same estimate as the likely score on Home (SWR-APP-175). It is new after every session.'] },
    { id: 'nWeak', kind: 'note', x: LX, below: 'nFirst', gap: 26, w: LW, text: ['The weakest area is the one with the lowest expected share of right answers. Its bar has the colours of meaning against the pass mark, as in Framsteg (SWR-APP-212).'] },
    { id: 'nCount', kind: 'note', x: LX, alignTop: 'q', dy: 8, w: LW, text: ['The app counts the answers and the right ones.'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dGate', ts: 't' },
    { from: 'dGate', fs: 'r', to: 'gate', ts: 'l', label: { text: 'No' } },
    { from: 'gate', fs: 'b', to: 'toAccess', ts: 't' },
    { from: 'dGate', fs: 'b', to: 'scope', ts: 't', label: { text: 'Yes: the whole package, or the free tier' } },
    { from: 'scope', fs: 'r', fa: 0.12, to: 'toAccess', ts: 'b', label: { text: '"Hela paketet", locked', kind: 'link', seg: 0, t: 0.42 } },
    { from: 'scope', fs: 'r', fa: 0.5, to: 'ready', ts: 'l', label: { text: 'Every area green' } },
    { from: 'ready', fs: 'b', to: 'toExam', ts: 't', label: { text: 'Gör ett prov', kind: 'button' } },
    { from: 'scope', fs: 'b', to: 'pick', ts: 't', label: { text: 'A row, or Börja öva' } },
    { from: 'pick', fs: 'b', to: 'dLeft', ts: 't' },
    { from: 'dLeft', fs: 'r', to: 'none', ts: 'l', label: { text: 'No' } },
    { from: 'dLeft', fs: 'b', to: 'q', ts: 't', label: { text: 'Yes' } },
    { from: 'q', fs: 'b', to: 'store', ts: 't', label: { text: 'Svara', kind: 'button' } },
    { from: 'store', fs: 'b', to: 'fb', ts: 't' },
    { from: 'fb', fs: 'l', fa: 0.5, to: 'pick', ts: 'l', via: [{ x: LOOP }], label: { text: 'Nästa fråga', kind: 'button', seg: 1, t: 0.8 } },
    { from: 'fb', fs: 'b', to: 'end', ts: 't', label: { text: 'Avsluta', kind: 'link' } },
    { from: 'q', fs: 'r', to: 'img', ts: 'l', style: 'twoWay', straight: true, label: { text: 'The image' } },
    { from: 'q', fs: 'r', fa: 0.86, to: 'rep', ts: 'l', ta: 0.25, style: 'twoWay', via: [{ x: 990 }] },
    { from: 'fb', fs: 'r', fa: 0.12, to: 'rep', ts: 'l', ta: 0.75, style: 'twoWay', via: [{ x: 990 }], label: { text: 'Rapportera fel', kind: 'link', seg: 1, t: 0.5 } },
    { from: 'fb', fs: 'r', to: 'prov', ts: 'l', style: 'twoWay', straight: true, label: { text: 'A source', kind: 'link' } },
    { from: 'fb', fs: 'r', fa: 0.88, to: 'coach', ts: 'l', via: [{ x: 990 }], label: { text: 'Fråga coachen', kind: 'button', seg: 1, t: 0.5 } },
  ],
};
