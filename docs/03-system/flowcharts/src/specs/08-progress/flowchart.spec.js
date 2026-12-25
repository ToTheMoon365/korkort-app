// Framsteg: where the learner stands (S16), a test area in its sheet (S48) and the report of an official result (S21).
// The PO approved the flow of S16 and S48 on 2026-12-24 for WP-073 (#203, D-199), and their design the same day (D-200):
// ProgressScreen.tsx and progress/. S21 is ResultReportScreen.tsx, whose design comes with WP-081 (#211); UX S16, S21 and S48.
const LX = 60, LW = 300; // the free version, how the app counts, and the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the page
const RX = 1060, RW = 470, RC = RX + RW / 2; // the sign-in, the first answers and a test area
const HALF = 228; // the two ways of the page's button, side by side
window.SPEC = {
  id: 'progress',
  name: 'Progress',
  title: 'Framsteg (S16, S48, S21)',
  subtitle: 'From the head of Home to what raises the score: where the learner stands, how it has gone since the first picture, each test area, and the moments behind its mistakes. The PO approved the flow (D-199) and the design (D-200) on 2026-12-24 for WP-073 (#203), in the pattern of Övning, Prov, Teorikunskap and Vägmärken. The report of an official result (S21) gets its design in WP-081 (#211).',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 440, title: 'Home: a tap on the head. Din plan: "Framsteg"', link: '../04-home/hub.drawio.svg' },
    { id: 'dAccount', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 300, h: 124, html: 'Is anyone<br>signed in?' },
    { id: 'gate', kind: 'state', x: RX, alignMid: 'dAccount', w: RW, title: '"Framsteg kräver ett konto"', text: ['The popup of the lock (C52) over the page where the learner pressed: "Med ett gratis konto ser du hur det går.", with "Logga in" and "Inte nu". A link to Framsteg opens a page with the same words (SWR-APP-262).'] },
    { id: 'toSignIn', kind: 'connector', cx: RC, below: 'gate', gap: 44, w: 430, title: 'Sign-in, and then Framsteg (SWR-APP-152)', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'dContent', kind: 'decision', cx: MC, below: 'dAccount', gap: 64, w: 300, h: 124, html: 'Questions in every<br>test area?' },
    { id: 'noPicture', kind: 'state', x: LX, alignMid: 'dContent', w: LW, title: '"Din första bild kommer när alla områden har frågor."', text: ['As on Home. Without any questions on the phone: "Det finns inga frågor på enheten ännu."'] },
    { id: 'dAnswers', kind: 'decision', cx: MC, below: 'dContent', gap: 64, w: 320, h: 124, html: 'Has the learner<br>given 20 answers?' },

    { id: 'first', kind: 'screen', x: RX, alignMid: 'dAnswers', minY: (N) => N.toSignIn.y + N.toSignIn.h + 44, w: RW, title: 'S16 before the first picture', items: ['The head counts the answers in the place of the score: "6\u00a0av\u00a020\u00a0svar" and "14\u00a0svar till din första bild", on a bar, with about how many minutes are left', '"Så växer bilden", what comes in three steps, as Prov says how an exam goes: the likely score after 20 answers, the curve as the days go, and the chance to pass after 150 answers', 'The test areas, each with the answers given so far'], ux: 'designed', ids: 'D-200, SWR-APP-175, SWR-APP-292' },
    { id: 'toMixed', kind: 'connector', cx: RC, below: 'first', gap: 56, w: 430, title: 'Practice: mixed questions (S07)', link: '../05-practice/flowchart.drawio.svg' },

    { id: 'free', kind: 'screen', x: LX, below: 'noPicture', gap: 64, w: LW, title: 'S16 in the free version', items: ['The head with a lock on the ring: "Med Hela vägen ser du hur nära godkänt du är.", because the free questions are too few for a likely score (SWR-APP-175)', 'The right answers so far in each test area, such as "2\u00a0av\u00a03\u00a0rätt"'], ux: 'designed', ids: 'D-200, SWR-APP-175, SWR-APP-262, SWR-APP-293' },
    { id: 'toFree', kind: 'connector', x: LX, below: 'free', gap: 60, w: LW, title: 'Practice: the free questions (S07)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'toLock', kind: 'connector', x: LX, below: 'toFree', gap: 28, w: LW, title: 'The popup of the lock (C52), with the way to Hela vägen', link: '../10-access-and-purchase/flowchart.drawio.svg' },

    { id: 's16', kind: 'screen', x: MX, below: 'dAnswers', gap: 84, w: MW, title: 'S16 Framsteg: "Här står du"', items: [
      'The head of Home, grown down over the page (C57): the likely score, "46\u00a0av\u00a065", beside the ring, what is left, "6\u00a0rätt\u00a0kvar\u00a0till\u00a0godkänt", and its range with the pass mark',
      'Ten parts, one for each time of ten that the learner would pass today (C58), with a line where the learner is provklar, and in words: "Idag skulle du klara provet 3\u00a0gånger av\u00a010." It needs 150 answers, with 10 in each test area; until then a bar and "Svara på 96\u00a0frågor till, så ser du din chans."',
      'From 9 of 10, "Provklar" and since when, as in Din plan. It never says 10 of 10, because nobody can promise that',
      '"Din utveckling": the likely score from the first picture to today as a curve against the pass mark, with the exams as dots (C59), and the change: "Upp 9\u00a0rätt på 30\u00a0dagar"',
      '"Dina områden": each test area with Övning\'s figure and bar, the weakest first, and its change in the same time. An area with fewer than 10 answers says how many are left',
      '"Ditt riktiga prov" from the test day on, or when there is no test day, and the quiet link "Så räknar vi" at the end',
      'The button, as in Övning: the weakest test area, or a whole exam once every area is at or over the pass mark',
    ], ux: 'designed', ids: 'D-200, SWR-APP-031 to SWR-APP-034, SWR-APP-171, SWR-APP-174, SWR-APP-212, SWR-APP-255, SWR-APP-286 to SWR-APP-288, SWR-APP-291, SWR-APP-294' },
    { id: 'toExam', kind: 'connector', x: MX, below: 's16', gap: 92, w: HALF, title: 'Exam: the start of an exam (S11)', link: '../06-exam/flowchart.drawio.svg' },
    { id: 'toWeakest', kind: 'connector', x: MX + MW - HALF, alignTop: 'toExam', w: HALF, title: 'Practice: the weakest test area (S07)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'again', kind: 'start', cx: MC, below: ['toExam', 'toWeakest'], gap: 56, w: 420, title: 'Back to Framsteg, with the new figures' },

    { id: 's48', kind: 'screen', x: RX, below: 'toMixed', gap: 84, w: RW, title: 'S48 "Trafikregler", a test area in its sheet', items: [
      'Its share of right answers on the bar against the pass mark, and what it was: "Upp från 55\u00a0%" "sedan 2\u00a0december"',
      'How many of its questions the learner has answered: "96\u00a0av\u00a0112" "frågor besvarade"',
      '"Här sitter felen": the moments with the most questions in Dina fel, at most three, each with the symbol of its state (C33) and "6\u00a0fel" in the red flag (C42), as the result of an exam shows them (S14). Without mistakes left: "Inga fel kvar här"',
    ], ux: 'designed', ids: 'D-200, SWR-APP-034, SWR-APP-212, SWR-APP-289, SWR-APP-290' },
    { id: 'toArea', kind: 'connector', cx: RC, below: 's48', gap: 60, w: 430, title: 'Practice: this test area (S07)', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'toLesson', kind: 'connector', cx: RC, below: 'toArea', gap: 28, w: 430, title: 'Teorikunskap: the lesson of the moment (S40)', link: '../04-home/book.drawio.svg' },

    { id: 'how', kind: 'screen', x: LX, below: 'toLock', gap: 72, w: LW, title: '"Så räknar vi", a sheet', text: ['What the figures rest on, in three short rows: "Dina svar", where the newest weigh most, "Dina prov" of the last 30 days, and "Varför 9 av 10?". Under them, that every answer makes the picture surer, and that it is an estimate and no promise.'], ux: 'designed', ids: 'D-200, SWR-APP-295' },

    { id: 's21', kind: 'screen', x: MX, below: 'again', gap: 96, w: MW, title: 'S21 "Rapportera ditt provresultat"', text: ['"Berätta hur det gick på kunskapsprovet hos Trafikverket." "Datum för provet (ÅÅÅÅ-MM-DD)", today or earlier, "Behörighet: B", "Försök nummer 1" with minus and plus, and "Resultat": "Godkänd" or "Underkänd".', '"Skicka" when the date and the result are given. Prov leads here too, from the test day on (D-184).'], ux: 'plain', ids: 'SWR-APP-056, WP-024, WP-081' },
    { id: 'bad', kind: 'state', x: RX, alignMid: 's21', w: RW, title: '"Skriv ett datum som 2027-03-31, idag eller tidigare."', text: ['Under the field, until the date is right.'] },
    { id: 'sent', kind: 'ok', x: MX, below: 's21', gap: 64, w: MW, title: '"Tack! Resultatet skickas när appen är ansluten."', text: ['The report keeps the readiness estimate at the end of the test date, and waits on the phone for the next sync (SWR-APP-054).'] },

    { id: 'nOne', kind: 'note', x: LX, below: 'how', gap: 48, w: LW - 20, title: 'One figure for each thing', text: ['The likely score is Home\'s, an area\'s share is Övning\'s and provklar is Din plan\'s, so that no two pages show two numbers for the same thing. What the parts already show, such as today\'s minutes and the moments understood, is not repeated here.'] },
    { id: 'nNever', kind: 'note', x: LX, below: 'nOne', gap: 26, w: LW - 20, text: ['The page says what holds now and how it has gone. The curve ends today: it never forecasts, and never advises against the test (D-167). A fall stands as a fact, without a word of blame.'] },
    { id: 'nCurve', kind: 'note', x: LX, below: 'nNever', gap: 26, w: LW - 20, text: ['The curve stores nothing new. The app estimates the score again from the answers that the learner had given by then, at about ten points from the first picture to today.'] },
    { id: 'nEnded', kind: 'note', x: LX, below: 'nCurve', gap: 26, w: LW - 20, text: ['A learner whose Hela vägen has ended keeps the picture, because the progress is the learner\'s own (D-134).'] },
    { id: 'nSync', kind: 'note', x: LX, below: 'nEnded', gap: 26, w: LW - 20, text: ['Everything comes from the data on the phone, and every answer counts. The page shows each new one when it comes into view, and those from another phone when a sync brings them (D-201, SWR-APP-300). In the pilot, the exams and their dots stay on the phone where they were taken.'] },
    { id: 'nBack', kind: 'note', x: RX, below: 'toLesson', gap: 44, w: RW, text: ['Back goes to where Framsteg was opened: Home or Din plan. The page grows out of the head of Home, and goes back into it the same way (C57, D-200).'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dAccount', ts: 't' },
    { from: 'dAccount', fs: 'r', to: 'gate', ts: 'l', label: { text: 'No' } },
    { from: 'gate', fs: 'b', to: 'toSignIn', ts: 't', label: { text: 'Logga in', kind: 'button' } },
    { from: 'dAccount', fs: 'b', to: 'dContent', ts: 't', label: { text: 'Yes' } },
    { from: 'dContent', fs: 'l', to: 'noPicture', ts: 'r', label: { text: 'No' } },
    { from: 'dContent', fs: 'b', to: 'dAnswers', ts: 't', label: { text: 'Yes' } },
    { from: 'dAnswers', fs: 'r', to: 'first', ts: 'l', level: true, label: { text: 'No, not yet' } },
    { from: 'dAnswers', fs: 'l', to: 'free', ts: 'r', level: true, label: { text: 'No, free version' } },
    { from: 'dAnswers', fs: 'b', to: 's16', ts: 't', label: { text: 'Yes' } },
    { from: 'first', fs: 'b', to: 'toMixed', ts: 't', label: { text: 'Öva blandade frågor', kind: 'button' } },
    { from: 'free', fs: 'b', to: 'toFree', ts: 't', label: { text: 'Öva på gratisfrågorna', kind: 'button' } },
    { from: 'free', fs: 'l', fa: 0.9, to: 'toLock', ts: 'l', via: [{ x: LX - 24 }], label: { text: 'The lock', seg: 1, t: 0.28 } },
    { from: 's16', fs: 'l', to: 'how', ts: 'r', straight: true, style: 'twoWay' },
    { from: 's16', fs: 'r', to: 's48', ts: 'l', straight: true, style: 'twoWay', label: { text: 'A test area' } },
    { from: 's16', fs: 'b', fa: HALF / 2 / MW, to: 'toExam', ts: 't', label: { text: 'Starta ett helt prov', kind: 'button' } },
    { from: 's16', fs: 'b', fa: 1 - HALF / 2 / MW, to: 'toWeakest', ts: 't', label: { text: 'Öva Trafikregler', kind: 'button' } },
    { from: 'toExam', fs: 'b', to: 'again', ts: 't', ta: 0.2, straight: true },
    { from: 'toWeakest', fs: 'b', to: 'again', ts: 't', ta: 0.8, straight: true },
    { from: 's48', fs: 'b', to: 'toArea', ts: 't', label: { text: 'Öva Trafikregler', kind: 'button' } },
    { from: 's48', fs: 'r', fa: 0.86, to: 'toLesson', ts: 'r', via: [{ x: RX + RW + 26 }], label: { text: 'A moment', seg: 1, t: 0.5 } },
    { from: 's16', fs: 'r', fa: 0.95, to: 's21', ts: 'r', ta: 0.2, style: 'twoWay', via: [{ x: 990 }], label: { text: 'Berätta hur det gick', kind: 'link', seg: 1, t: 0.68 } },
    { from: 's21', fs: 'r', to: 'bad', ts: 'l', style: 'problem', straight: true, label: { text: 'A wrong date' } },
    { from: 's21', fs: 'b', to: 'sent', ts: 't', label: { text: 'Skicka', kind: 'button' } },
  ],
};
