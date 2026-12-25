// Din plan: the plan and the plan follower. Approved with the design of S32 on 2026-12-21 (D-165, D-166), changed by D-167 the same day, with the rules of D-155; the engine is built in the core (WP-140) and the page in WP-125; UX S32, S24.
const LX = 60, LW = 420; // the notes
const MC = 790; // the main way
const RX = 1020, RW = 560; // what the checks lead to
const SW = 290, SX = [60, 370, 680, 990, 1300]; // the five phases of the plan
const RAIL = 1606; // the way from the boxes at the right down to Din plan
const PH = 226; // the phases have one height, so that their ways to today's session run under all of them
const BUS = (N) => N.pStart.y + PH + 30; // the height at which those ways turn
window.SPEC = {
  id: 'home-plan',
  name: 'Din plan: the plan and its follower',
  title: 'Din plan: the plan and the plan follower',
  subtitle: 'Approved by the PO on 2026-12-21 with the requirements of the plan follower and the design of S32 (D-165, D-166), and changed by D-167 the same day: the plan follows the learner\'s data and never forecasts. WP-125 (#278) built its page with that design. Every day the plan sets the daily goal, the phase and today\'s session from the work that the data shows is left, and after every step it plans again from all of the learner\'s answers, with the weak spots first. It says what holds now, and never whether the learner will make the test. WP-140 (#308) built the engine in the core and the study time on the phone, WP-125 (#278) the page that shows them, and WP-136 (#302) builds the study time and the daily goal on Home.',
  nodes: [
    { id: 'start', kind: 'start', cx: MC, y: 0, w: 380, html: 'The first start of the day, or the end of a step' },
    { id: 'goal', kind: 'step', cx: MC, below: 'start', gap: 50, w: 560, title: 'The daily goal', text: ['The minutes of the work that the learner\'s data shows is left, divided by the days left before the test. Provklar: 10 minutes. Without a test date: 15 minutes. Always 10 to 120 minutes, in steps of 5, and it holds for the day.'], ux: 'designed', ids: 'SWR-APP-050, SWR-APP-189' },
    { id: 'dPhase', kind: 'decision', cx: MC, below: 'goal', gap: 56, w: 300, h: 120, html: 'Which phase<br>is the learner in?' },
    { id: 'pStart', kind: 'step', x: SX[0], below: 'dPhase', gap: 96, w: SW, h: PH, title: 'Kom igång', text: ['Before the 20th answer.', 'The first step that the level gives: the first moment, 20 questions from all areas, or an exam (SWR-APP-158).'], ux: 'designed' },
    { id: 'pMoments', kind: 'step', x: SX[1], alignTop: 'pStart', w: SW, h: PH, title: 'Momenten', text: ['The test is more than 14 days away, the likely score is under the pass mark, and a moment is not done.', 'One moment at a time, the weakest area first, and each day first a weak spot (SWR-APP-166 to SWR-APP-169).'], ux: 'designed' },
    { id: 'pExam', kind: 'step', x: SX[2], alignTop: 'pStart', w: SW, h: PH, title: 'Provträning', text: ['The test is 14 days away or less, the likely score has reached the pass mark, or every moment has been checked.', 'An exam, then its mistakes, then the checks of the moments behind them as one step (SWR-APP-169).'], ux: 'designed' },
    { id: 'pForm', kind: 'ok', x: SX[3], alignTop: 'pStart', w: SW, h: PH, title: 'Håll formen', text: ['The learner is provklar (SWR-APP-171).', 'Each day, 10 questions, those due for repetition first.'], ux: 'designed' },
    { id: 'pDay', kind: 'step', x: SX[4], alignTop: 'pStart', w: SW, h: PH, title: 'Provdagen', text: ['The planned test day.', 'A warm-up of 10 questions that the learner knows, and what to bring (SWR-APP-180, SWR-APP-181).'], ux: 'designed' },
    { id: 'session', kind: 'step', cx: MC, below: ['pStart', 'pMoments', 'pExam', 'pForm', 'pDay'], gap: 64, w: 800, title: 'Today\'s session', text: ['The next step, then the steps that the plan puts after it, as if each step went well, while their minutes and the minutes studied today are under the daily goal and no step takes them more than 5 minutes over it. At most 4 steps. The first step of a day is never cut, so a day that starts with an exam is that exam, and after it a step comes only when it fits. The exam that a level changed to "Jag gör provet snart" asks for is never cut either. On the test day, the warm-up alone. The session is planned again after each step, and when no step fits, the day is done.'], ux: 'designed', ids: 'SWR-APP-187, SWR-APP-188, SWR-APP-191, SWR-APP-319' },

    { id: 'head', kind: 'screen', cx: MC, below: 'session', gap: 56, w: 560, title: 'The title says what holds now', items: ['On the test day: "Lycka till idag"', 'Once the learner is provklar: "Provklar", and "Sedan 27 december."', 'With a test date: "Provet 5 februari", and "Om 47 dagar."', 'Without one: "Inget provdatum än", and "Planen säger till när du är provklar."'], ux: 'designed', ids: 'SWR-APP-194' },
    { id: 'dPause', kind: 'decision', cx: MC, below: 'head', gap: 60, w: 300, h: 120, html: 'Studied before, but not<br>today or the 3 days before?' },
    { id: 'pause', kind: 'screen', x: RX, alignMid: 'dPause', w: RW, title: 'Paus', text: ['In grey under the title: "Du pluggade senast i onsdags. Dagens pass är 20 minuter." Börja starts today\'s session.'], ux: 'designed', ids: 'SWR-APP-193, SWR-APP-194' },
    { id: 'dBook', kind: 'decision', cx: MC, below: 'dPause', gap: 56, w: 300, h: 120, html: 'Provklar, without<br>a test date?' },
    { id: 'book', kind: 'screen', x: RX, alignMid: 'dBook', w: RW, title: '"Dags att boka provet?"', text: ['"Du är provklar: du skulle klara provet 9 gånger av 10. Välj en dag som passar dig, så följer planen dig dit." Lägg in provdatum opens the test date (SWR-APP-049).'], ux: 'designed', ids: 'SWR-APP-196' },

    { id: 'nLeft', kind: 'note', x: LX, alignTop: 'goal', w: LW, text: ['The minutes left in the plan: each moment whose check showed a gap, with its lesson; the questions answered wrongly or weakly, half a minute each; before the exam training, each moment not done, with its check and 10 questions, and its lesson for a learner who reads first; and 35 minutes for each of the last 14 days, the exam training (SWR-APP-189, SWR-APP-204).'] },
    { id: 'nMinutes', kind: 'note', x: LX, below: 'nLeft', gap: 26, w: LW, text: ['The minutes of a step: 6 for a lesson, 2 for a check, half a minute for a question, and the time limit for an exam. Once the learner has done three of a kind in 14 days, the learner\'s own mean (SWR-APP-188).'] },
    { id: 'nData', kind: 'note', x: LX, alignTop: 'head', w: LW, text: ['The plan reads all of the learner\'s data after every step, wherever the learner took it: the moments and their checks, practice and its mistakes, and the exams that the learner starts on their own. It never forecasts and never guesses, and it never advises the learner against taking the test: that is up to the learner (D-167).'] },
    { id: 'nNoah', kind: 'note', x: LX, below: 'nData', gap: 26, w: LW, text: ['Noah has just begun and has no test date. His goal is 15 minutes: the first moment with its lesson, its check and 10 questions takes 13, and after it no second moment fits, so he does about a moment a day. His first result comes on the second day, and the plan tells him to book the test once he is provklar.'] },
    { id: 'nElin', kind: 'note', x: LX, below: 'nNoah', gap: 26, w: LW, text: ['Elin has studied some, and her test is 35 days away. Her goal is 30 minutes: 910 minutes left over 35 days. She starts each moment with its check, the weakest area first, and each day first what she has not understood or the questions she missed. She turns to whole exams in the last 14 days. Four days off give her Paus, with the minutes of today\'s session.'] },
    { id: 'nAmina', kind: 'note', x: LX, below: 'nElin', gap: 26, w: LW, text: ['Amina\'s test is 10 days away, and her goal is 35 minutes. She starts with an exam, then its mistakes and the checks behind them, and the next exam when they are done. On the test day she gets the warm-up. The plan never tells her that she cannot make it.'] },
    { id: 'nValid', kind: 'note', x: LX, below: 'nAmina', gap: 26, w: LW, text: ['The rules of the plan are tested by simulation and promised to nobody: of 1,000 simulated learners at each level who take today\'s session every day and whose test is 21 days away or more, at least 9 in 10 are provklar by the test day (SYS-224). The learners and the bank are synthetic, so the numbers are tuned again on the real bank and from the data of all learners (WP-143). In the pilot, provklar is compared with the results that the learners report (SYS-052).'] },

    { id: 'show', kind: 'screen', cx: MC, below: 'dBook', gap: 56, minY: (N) => N.nValid.y + N.nValid.h + 40, w: 800, title: 'S32 Din plan shows the plan and its follower', items: ['The title, which says what holds now, and Paus when the learner has paused', 'The phase, what the learner does in it, and the way through the five', 'Today\'s session: its steps with their minutes and flags, the steps done with what their checks gave, from the second folded into one row, Gjort idag, that opens on a tap, and "7 av 20 min"; when no step fits, "Klart för idag", with the next step for a learner who wants more. A tap on a step opens it', 'Din vecka: the week\'s time, the bars of the 7 days by part in the parts\' colours, the goal, where the time went, and the weeks before', 'The road: the moments behind counted by state, the moment of now and the next ones; the plan\'s own pages; Börja at the bottom'], ux: 'designed', ids: 'SWR-APP-165, SWR-APP-190, SWR-APP-192, SWR-APP-194, SWR-APP-198 to SWR-APP-200, SWR-APP-203, SWR-APP-205, SWR-APP-210' },
    { id: 'doStep', kind: 'step', cx: MC, below: 'show', gap: 56, w: 420, text: ['The learner does the step. Its study time goes to the part where the learner studied, wherever the learner started it (SWR-APP-197).'] },
    { id: 'nTime', kind: 'note', x: LX, alignTop: 'doStep', dy: -8, w: 360, text: ['Lessons and checks count for Teorikunskap; practice, warm-ups, mistakes and saved questions for Övning; road sign practice for Vägmärken; exams and their review for Prov; traffic situations for Simulator. Din plan has no time of its own, and in the pilot the time stays on the phone.'] },
    { id: 'stepSheet', kind: 'screen', x: RX + 90, alignTop: 'doStep', w: RW - 90, title: 'A tap on a step', text: ['A step to come, or a moment of the road not understood, opens its sheet: what it holds and why the plan has it today, such as "Ett moment i Trafikregler, ditt svagaste område.", with Börja for that step and Inte nu. An exam opens its start (S11) with the plan\'s reason, and the mistakes of an exam show their test areas and a link to the questions. A moment done opens what its state means (C34), and an exam done its review.'], ux: 'designed', ids: 'SWR-APP-206 to SWR-APP-209' },
    { id: 'dGoal', kind: 'decision', cx: MC, below: 'doStep', gap: 56, minY: (N) => N.stepSheet.y + N.stepSheet.h + 40, w: 300, h: 120, html: 'Today\'s session done<br>for the first time?' },
    { id: 'remind', kind: 'screen', x: RX, alignMid: 'dGoal', w: RW, title: '"En påminnelse varje dag?"', text: ['A sheet, once: "Vill du få en påminnelse kl. 19.15 varje dag?", with the time when the learner began that day. Ja tack asks the phone for leave to notify, and Inte nu does not ask again. The settings (S24) turn the reminders on or off and change their time.'], ux: 'approved', ids: 'SWR-APP-201, SWR-APP-202' },
    { id: 'again', kind: 'step', cx: MC, below: 'dGoal', gap: 56, minY: (N) => N.remind.y + N.remind.h + 40, w: 420, text: ['The plan reads the learner\'s data again and sets today\'s session again.'] },
  ],
  edges: [
    { from: 'start', fs: 'b', to: 'goal', ts: 't' },
    { from: 'goal', fs: 'b', to: 'dPhase', ts: 't' },
    { from: 'dPhase', fs: 'b', to: 'pStart', ts: 't' },
    { from: 'dPhase', fs: 'b', to: 'pMoments', ts: 't' },
    { from: 'dPhase', fs: 'b', to: 'pExam', ts: 't' },
    { from: 'dPhase', fs: 'b', to: 'pForm', ts: 't' },
    { from: 'dPhase', fs: 'b', to: 'pDay', ts: 't' },
    { from: 'pStart', fs: 'b', to: 'session', ts: 't', ta: 0.04, via: [{ y: BUS }] },
    { from: 'pMoments', fs: 'b', to: 'session', ts: 't', ta: 0.27, via: [{ y: BUS }] },
    { from: 'pExam', fs: 'b', to: 'session', ts: 't', ta: 0.5, via: [{ y: BUS }] },
    { from: 'pForm', fs: 'b', to: 'session', ts: 't', ta: 0.73, via: [{ y: BUS }] },
    { from: 'pDay', fs: 'b', to: 'session', ts: 't', ta: 0.96, via: [{ y: BUS }] },
    { from: 'session', fs: 'b', to: 'head', ts: 't' },
    { from: 'head', fs: 'b', to: 'dPause', ts: 't' },
    { from: 'dPause', fs: 'r', to: 'pause', ts: 'l', label: { text: 'Yes' } },
    { from: 'dPause', fs: 'b', to: 'dBook', ts: 't', label: { text: 'No' } },
    { from: 'dBook', fs: 'r', to: 'book', ts: 'l', label: { text: 'Yes' } },
    { from: 'dBook', fs: 'b', to: 'show', ts: 't', label: { text: 'No' } },
    { from: 'pause', fs: 'r', to: 'show', ts: 'r', fa: 0.5, ta: 0.3, via: [{ x: RAIL }] },
    { from: 'book', fs: 'r', to: 'show', ts: 'r', fa: 0.5, ta: 0.3, via: [{ x: RAIL }] },
    { from: 'show', fs: 'b', to: 'doStep', ts: 't', label: { text: 'Börja', kind: 'button' } },
    { from: 'show', fs: 'b', fa: 0.92, to: 'stepSheet', ts: 't', ta: 16 / 470, label: { text: 'A tap on a step' } },
    { from: 'stepSheet', fs: 'l', straight: true, to: 'doStep', ts: 'r', label: { text: 'Börja', kind: 'button' } },
    { from: 'doStep', fs: 'b', to: 'dGoal', ts: 't' },
    { from: 'dGoal', fs: 'r', to: 'remind', ts: 'l', label: { text: 'Yes' } },
    { from: 'dGoal', fs: 'b', to: 'again', ts: 't', label: { text: 'No' } },
    { from: 'remind', fs: 'b', to: 'again', ts: 'r' },
    { from: 'again', fs: 'l', to: 'start', ts: 'l', via: [{ x: 30 }], style: 'back', label: { text: 'The next step', seg: 0, t: 0.5 } },
  ],
};
