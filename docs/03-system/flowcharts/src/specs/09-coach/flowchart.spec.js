// The coach: CoachScreen.tsx and coach/ in the learner app, coach.ts and bedrock.ts in the API; UX S17.
const LX = 60, LW = 300; // the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the coach
const RX = 1080, RW = 450, RC = RX + RW / 2; // what S17 shows
const state = (id, below, title, text) => ({ id, kind: 'state', x: RX, below, gap: 18, w: RW, title, text: text ? [text] : undefined });
window.SPEC = {
  id: 'coach',
  name: 'Coach',
  title: 'The coach (S17)',
  subtitle: 'The learner asks the coach a follow-up question about a practice question, and reads the answer as it arrives. Drawn from the learner app (CoachScreen.tsx and coach/) and the API (coach.ts and bedrock.ts) as they are today, with the screen ID of the UX specification. S17 is built as the PO approved it in WP-137 (D-175), with the tag and the colours of the part that opens it, Övning or Prov, or Vägmärken through a conversation of AI-coachen (S45, D-180); the AI notice is still a plain version. A development build without the API\'s address has a test coach on the phone, so that the coach can be tried before the pilot\'s server runs (D-177, WP-149).',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 560, title: 'Practice S08, the exam review S15 or a conversation of S45', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'dLock', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 300, h: 124, html: 'Is anyone<br>signed in?' },
    { id: 'locked', kind: 'state', x: RX, alignMid: 'dLock', w: RW, title: '"Fråga coachen" shows a lock', text: ['A press opens the popup of the lock (C52): "AI-coachen kräver ett konto". Its "Logga in" opens the coach about the question after the sign-in (SWR-APP-152, SWR-APP-262). The coach needs an account, but not Hela vägen (D-178).'] },
    { id: 'toAccess', kind: 'connector', cx: RC, below: 'locked', gap: 44, w: 420, title: 'Locks and Hela vägen: C52 and the sign-in', link: '../10-access-and-purchase/flowchart.drawio.svg' },
    { id: 'dCan', kind: 'decision', cx: MC, below: 'dLock', gap: 64, w: 300, h: 124, html: 'Can the learner<br>ask?' },
    { id: 'cannot', kind: 'state', x: LX, alignMid: 'dCan', w: LW + 20, title: 'S17 says why', items: ['A release build without the API\'s address: "Coachen öppnar när pilotens server är i drift." (D-116)', 'Signed out, as from a link: "Logga in för att fråga coachen." and "Logga in"', 'A question that is not on the phone: "Frågan finns inte."'] },
    { id: 'dNotice', kind: 'decision', cx: MC, below: 'dCan', gap: 64, minY: (N) => N.toAccess.y + N.toAccess.h + 30, w: 300, h: 124, html: 'Has the learner<br>accepted the notice?' },
    { id: 'notice', kind: 'screen', x: RX, alignMid: 'dNotice', w: RW, title: 'C26 "Svaren skapas av AI"', text: ['"Coachens svar skapas av AI utifrån frågan, förklaringen och lagtexten. Svaren kan innehålla fel, så kontrollera dem mot lagtexten." Once for each learner on a phone.'], ux: 'plain', ids: 'SWR-APP-039' },
    { id: 's17', kind: 'screen', x: MX, below: 'dNotice', gap: 72, w: MW, title: 'S17 "Fråga coachen"', text: ['Under the title: "Coachen svarar bara om frågan och teorin för körkortet." The practice question with its right answer, "Vad undrar du om frågan?" with the count of its 500 characters, the send button, and "18 frågor kvar i dag". The earlier questions and answers of the question show under their day, "I dag" or "I går", from the phone (D-179).'], ux: 'designed', ids: 'D-175, SWR-APP-035, SWR-APP-041, SWR-APP-222, SWR-APP-233, WP-022' },
    { id: 'api', kind: 'step', x: MX, below: 's17', gap: 64, w: MW, text: ['The API\'s coach checks the session, the question, the access, the daily limit and the monthly cap, and asks the model with the question, its explanation, its law and the last three turns, in the content language shown (SWR-APP-036, ADR-005). A development build without the API\'s address asks the test coach on the phone instead (D-177).'] },
    { id: 'model', kind: 'external', x: LX, alignTop: 'api', dy: -30, w: LW, title: 'Claude Haiku 5.5', text: ['Through Amazon Bedrock\'s EU profile from Paris (SWR-AI-026).'] },
    { id: 'testCoach', kind: 'step', x: LX, below: 'model', gap: 20, w: LW, title: 'The test coach (D-177)', text: ['After 1.5 seconds it writes, word by word, that the AI coach is not set up yet. 3 questions a day in the free version and 20 with Hela vägen, which the phone counts (SWR-APP-228, SWR-APP-229).'] },
    { id: 'dApi', kind: 'decision', cx: MC, below: 'api', gap: 56, w: 300, h: 124, html: 'The answer<br>of the coach' },
    { ...state('p401', 'notice', '"Din inloggning gäller inte längre. Logga in igen för att fråga coachen."'), below: undefined, alignTop: 's17', dy: 104 },
    state('p403', 'p401', '"Ditt konto har inte tillgång till coachen för det här paketet."'),
    state('p503', 'p403', '"Coachen är inte tillgänglig just nu. Försök igen senare. Allt annat i appen fungerar som vanligt."', 'The coach is off, the cap is reached, or there is no connection (SWR-APP-042).'),
    state('pLimit', 'p503', '"Du har ställt dagens alla frågor till coachen. Du kan fråga igen i morgon."', 'After 20 questions a day by default (SWR-APP-041, SWR-AI-009).'),
    state('pDeclined', 'pLimit', '"Coachen kan inte svara på den frågan. Försök att fråga på ett annat sätt."'),
    state('pInvalid', 'pDeclined', '"Coachen kan inte svara om den här frågan just nu."'),
    { id: 'answer', kind: 'screen', x: MX, below: 'dApi', gap: 72, minY: (N) => N.pInvalid.y + N.pInvalid.h + 70, w: MW, title: 'S17 with the answer', text: ['Three dots rise in the coach\'s bubble until the answer starts to arrive (SWR-APP-230), and then the answer with "Svar skapat av AI", or "Förhandsvisning" from the test coach, and the provisions it cites, which open their wording (S10). "17 frågor kvar i dag". Skicka and the finished answer give haptics, the answer is kept on the phone, and in the background a notification says "Coachen har svarat" (D-179).', 'A question about another topic gets a short answer that the coach helps only with the theory for the licence (SWR-AI-005).'], ux: 'designed', ids: 'SWR-APP-037, SWR-APP-038, SWR-APP-040, SWR-APP-230, SWR-APP-232, SWR-APP-234' },
    { id: 'freeSheet', kind: 'screen', x: RX, alignMid: 'answer', w: RW, title: 'C52 "Dagens frågor är slut"', text: ['In the free version "Du får nya imorgon, eller fler redan nu.", with 3 and 20 a day side by side and "Se Hela vägen". With Hela vägen "Du får nya frågor imorgon." and "OK". The field stays closed until the next day.'], ux: 'designed', ids: 'D-193, SWR-APP-231, SWR-APP-264' },

    { id: 'nOff', kind: 'note', x: LX, below: 'testCoach', gap: 36, w: LW, title: 'The coach is off today', text: ['It stays off until it passes its quality and safety gate (ADR-005), so the API answers 503, and the app says "Coachen är inte tillgänglig just nu."'] },
    { id: 'nCap', kind: 'note', x: LX, alignTop: 's17', dy: -6, w: LW, text: ['The business owner sets the daily limit and the monthly cap of at most 36 US dollars, and gets an email at 80 % of the cap (SWR-AI-014, D-042).'] },
  ],
  groups: [
    { id: 'gProblems', label: 'S17 stays, with the question, and shows', x: RX - 20, x2: RX + RW + 20, top: (N) => N.p401.y - 44, bottom: (N) => N.pInvalid.y + N.pInvalid.h + 20 },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dLock', ts: 't' },
    { from: 'dLock', fs: 'r', to: 'locked', ts: 'l', label: { text: 'No' } },
    { from: 'locked', fs: 'b', to: 'toAccess', ts: 't' },
    { from: 'dLock', fs: 'b', to: 'dCan', ts: 't', label: { text: 'Yes' } },
    { from: 'dCan', fs: 'l', to: 'cannot', ts: 'r', label: { text: 'No' } },
    { from: 'dCan', fs: 'b', to: 'dNotice', ts: 't', label: { text: 'Yes' } },
    { from: 'dNotice', fs: 'r', to: 'notice', ts: 'l', label: { text: 'No' } },
    { from: 'notice', fs: 'b', fa: 0.2, to: 's17', ts: 'r', ta: 0.2, label: { text: 'Jag förstår', kind: 'button', seg: 0, t: 0.45 } },
    { from: 'dNotice', fs: 'b', to: 's17', ts: 't', label: { text: 'Yes' } },
    { from: 's17', fs: 'b', to: 'api', ts: 't', label: { text: 'Skicka', kind: 'button' } },
    { from: 'api', fs: 'l', to: 'model', ts: 'r', straight: true, style: 'data' },
    { from: 'api', fs: 'l', fa: 0.76, to: 'testCoach', ts: 'r', level: true, style: 'data' },
    { from: 'api', fs: 'b', to: 'dApi', ts: 't' },
    { from: 'dApi', fs: 'r', to: 'gProblems', ts: 'l', ta: 0.5, via: [{ x: 1000 }], label: { text: 'No answer', seg: 0, t: 0.45 } },
    { from: 'dApi', fs: 'b', to: 'answer', ts: 't', label: { text: 'The answer streams' } },
    { from: 'answer', fs: 'r', to: 'freeSheet', ts: 'l', label: { text: 'The last today' } },
    { from: 'answer', fs: 'l', to: 's17', ts: 'l', ta: 0.7, via: [{ x: MX - 34 }], label: { text: 'Ask again', seg: 1, t: 0.5 } },
  ],
};
