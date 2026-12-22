// The exam simulation: ExamStartScreen.tsx, ExamSessionScreen.tsx, exam/, ExamResultScreen.tsx
// and ExamReviewScreen.tsx; UX S11 to S15.
const LX = 60, LW = 300; // the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the exam
const RX = 1060, RW = 470, RC = RX + RW / 2; // what opens beside it
window.SPEC = {
  id: 'exam',
  name: 'Exam',
  title: 'The exam simulation (S11 to S15)',
  subtitle: 'From the exam start to the review: the format and the time limit, the questions under time pressure, the overview and the submission, the result and the review. Drawn from the learner app (ExamStartScreen.tsx, ExamSessionScreen.tsx, exam/, ExamResultScreen.tsx and ExamReviewScreen.tsx), with the screen IDs of the UX specification. The screens are still plain versions for testing the functions.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 440, title: 'Home: "Gör ett prov", or the sign-in after a lock', link: '../04-home/flowchart.drawio.svg' },
    { id: 'dGate', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 300, h: 124, html: 'May the learner<br>take an exam?' },
    { id: 'gate', kind: 'state', x: RX, alignMid: 'dGate', w: RW, title: 'The reason, as on Home', text: ['With "Logga in" when nobody is signed in, or "Åtkomst och köp" when the account has no access (SWR-APP-100).'] },
    { id: 'toAccess', kind: 'connector', cx: RC, below: 'gate', gap: 44, w: 430, title: 'Access and purchase: the sign-in or S28', link: '../10-access-and-purchase/flowchart.drawio.svg' },
    { id: 'dEnough', kind: 'decision', cx: MC, below: 'dGate', gap: 64, w: 300, h: 124, html: 'Enough questions<br>for an exam?' },
    { id: 'few', kind: 'state', x: LX, alignMid: 'dEnough', w: LW, title: '"Paketet har ännu inte tillräckligt många frågor för ett prov."', text: ['S11 shows no start, while the content grows.'] },
    { id: 's11', kind: 'screen', x: MX, below: 'dEnough', gap: 64, w: MW, title: 'S11 "Prov"', items: ['The format: "Frågor: 70", "Frågor som räknas: 65", "Rätt svar som krävs för godkänt: 52" and "Provtid: 50 minuter"', 'The rules: no answers until the exam is submitted, and the time runs on when the learner leaves the app', '"Provtid": "50 minuter, ordinarie provtid", or an extended limit of the format, such as 75 minutes', 'With the free tier: "Gratisprovet är kortare än det riktiga provet.", and "Hela provet" locked', 'With coach conversations in the package: "AI-coachen" with their number (D-180)'], ux: 'plain', ids: 'SWR-APP-012, SWR-APP-013, SWR-APP-022, SWR-APP-096, SWR-APP-239' },
    { id: 'assemble', kind: 'step', x: MX, below: 's11', gap: 64, w: MW, text: ['The app assembles the exam by the format from the release on the phone, and stores it with its end time, so it survives a restart (SWR-APP-012, SWR-APP-018).'] },
    { id: 's12', kind: 'screen', x: MX, below: 'assemble', gap: 56, w: MW, title: 'S12 "Fråga 12 av 70"', text: ['The time left on every screen of the exam, "49 minuter och 12 sekunder kvar". The image, the question under it (D-181) and its options, with no right or wrong anywhere (SWR-APP-015). "Föregående" and "Nästa", and on the last question "Översikt".', '"Frågans språk" and read-aloud as in practice. Each answer is stored at once.'], ux: 'plain', ids: 'SWR-APP-015, SWR-APP-016, SWR-APP-018, SWR-APP-062, SWR-APP-064' },
    { id: 's13', kind: 'screen', x: MX, below: 's12', gap: 72, w: MW, title: 'S13 "Översikt"', text: ['"Besvarade: 64 av 70", each question as "besvarad" or "inte besvarad", and the time left. A tap opens a question.', '"Lämna in provet" asks "Vill du lämna in provet?" with "Obesvarade frågor: 6" or "Du har svarat på alla frågor.", and "Lämna in" or "Fortsätt provet".'], ux: 'plain', ids: 'SWR-APP-016, SWR-APP-019' },
    { id: 'submit', kind: 'step', x: MX, below: 's13', gap: 72, w: MW, text: ['The app submits the exam with the answers given, and scores it.'] },
    { id: 's14', kind: 'screen', x: MX, below: 'submit', gap: 56, w: MW, title: 'S14 "Godkänt" or "Underkänt"', text: ['"Rätt svar bland frågorna som räknas: 54 av 65", "Rätt svar som krävs för godkänt: 52", and "Rätt per provområde", such as "12 av 14 rätt (86 %)".', 'After the time ran out: "Tiden tog slut, och provet lämnades in med de svar du hade gett."'], ux: 'plain', ids: 'SWR-APP-020' },
    { id: 'out', kind: 'connector', cx: MC, below: 's14', gap: 64, w: 300, title: 'Home (S01)', link: '../04-home/flowchart.drawio.svg' },

    { id: 'toImage', kind: 'connector', cx: RC, alignMid: 's12', w: 430, title: 'Practice: S09, the image in full screen', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'tOut', kind: 'step', x: RX, alignMid: 's13', w: RW, text: ['The time runs out on any screen of the exam, or while the app is closed (SWR-APP-017).'] },
    { id: 's15', kind: 'screen', x: RX + 30, alignTop: 's14', w: RW - 30, title: 'S15 The review', text: ['Each question in the order of the exam, "Fråga 12 av 70", with the learner\'s answer or "Inte besvarad", the right answer, the explanation and the legal basis, as practice shows them. "Föregående" and "Nästa".', 'Read-aloud, "Fråga coachen" and "Rapportera fel".'], ux: 'plain', ids: 'SWR-APP-021, SWR-APP-035, SWR-APP-053' },
    { id: 'toPractice', kind: 'connector', cx: RC + 15, below: 's15', gap: 56, w: 430, title: 'Practice: S10, the law, and S20, the error report', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'toCoach', kind: 'connector', cx: RC + 15, below: 'toPractice', gap: 28, w: 430, title: 'Coach (S17), about this question', link: '../09-coach/flowchart.drawio.svg' },

    { id: 'nFree', kind: 'note', x: LX, alignTop: 's11', dy: 6, w: LW, text: ['The free exam of the free tier: shorter, with its own format and questions, and "Hela provet" locked (SWR-APP-096, D-134, WP-087).'] },
    { id: 'toConversations', kind: 'connector', cx: LX + LW / 2, alignMid: 's11', w: 300, title: 'Coach: AI-coachen (S45)', link: '../09-coach/conversations.drawio.svg' },
    { id: 'nBack', kind: 'note', x: LX, alignTop: 's12', dy: 30, w: LW, text: ['The phone\'s Back goes between the question and the overview, so an exam is never left by mistake. The learner leaves it only by submitting it, or when its time runs out.'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dGate', ts: 't' },
    { from: 'dGate', fs: 'r', to: 'gate', ts: 'l', label: { text: 'No' } },
    { from: 'gate', fs: 'b', to: 'toAccess', ts: 't' },
    { from: 'dGate', fs: 'b', to: 'dEnough', ts: 't', label: { text: 'Yes: the whole exam, or the free exam' } },
    { from: 'dEnough', fs: 'l', to: 'few', ts: 'r', label: { text: 'No' } },
    { from: 'dEnough', fs: 'b', to: 's11', ts: 't', label: { text: 'Yes' } },
    { from: 's11', fs: 'r', fa: 0.9, to: 'toAccess', ts: 'b', label: { text: '"Hela provet", locked', kind: 'link', seg: 0, t: 0.42 } },
    { from: 's11', fs: 'l', to: 'toConversations', ts: 'r', straight: true, label: { text: 'AI-coachen', kind: 'link' } },
    { from: 's11', fs: 'b', to: 'assemble', ts: 't', label: { text: 'Starta provet', kind: 'button' } },
    { from: 'assemble', fs: 'b', to: 's12', ts: 't' },
    { from: 's12', fs: 'b', to: 's13', ts: 't', label: { text: 'Översikt', kind: 'button' } },
    { from: 's13', fs: 'l', fa: 0.3, to: 's12', ts: 'l', ta: 0.7, style: 'back', via: [{ x: MX - 34 }], label: { text: '"Till frågan", or a question', kind: 'link', seg: 1, t: 0.5 } },
    { from: 's13', fs: 'b', to: 'submit', ts: 't', label: { text: 'Lämna in', kind: 'button' } },
    { from: 'tOut', fs: 'b', to: 'submit', ts: 'r', label: { text: 'The time runs out', seg: 0, t: 0.5 } },
    { from: 'submit', fs: 'b', to: 's14', ts: 't' },
    { from: 's14', fs: 'b', to: 'out', ts: 't', label: { text: 'Klar', kind: 'button' } },
    { from: 's14', fs: 'r', to: 's15', ts: 'l', style: 'twoWay', straight: true, label: { text: 'Gå igenom provet', kind: 'button' } },
    { from: 's12', fs: 'r', to: 'toImage', ts: 'l', style: 'twoWay', straight: true, label: { text: 'The image' } },
    { from: 's15', fs: 'b', to: 'toPractice', ts: 't', style: 'twoWay' },
    { from: 's15', fs: 'r', fa: 0.8, to: 'toCoach', ts: 'r', via: [{ x: 1572 }], label: { text: 'Fråga coachen', kind: 'button', seg: 1, t: 0.3 } },
  ],
};
