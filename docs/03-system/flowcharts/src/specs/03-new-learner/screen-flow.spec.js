// The screens of getting to know a new learner, from the approved screenshots in docs/06-ux/mockups/03-new-learner; UX S31.
const PICS = '../../../06-ux/mockups/03-new-learner/'; // seen from src/page.html, and from the chart in 03-new-learner
const W = 208; // the width of a screen
const X = [80, 398, 716, 1034, 1352]; // the five columns: the first row goes right, the second comes back
const ROW = 112; // the room for the group's title above the screens
const GAP = 150; // between the two rows
// Where the learner taps, as parts of a picture.
const BUTTON = { x: 0.05, y: 0.851, w: 0.9, h: 0.053 }; // the primary button: Börja, Fortsätt, Klar, Svara nu, Till hemskärmen
const BUTTON_KB = { x: 0.05, y: 0.566, w: 0.9, h: 0.054 }; // Fortsätt on the keyboard
const LATER = { x: 0.36, y: 0.918, w: 0.28, h: 0.042 }; // Svara senare
const FIELD = { x: 0.05, y: 0.414, w: 0.9, h: 0.056 }; // the field Provdag
const MID = BUTTON.y + BUTTON.h / 2;
const pic = (id, x, y, file, hot) => ({ id, kind: 'shot', x, y, w: W, src: PICS + file, link: PICS + file, hot });
const bottom1 = (N) => N.w.y + N.w.h;
const row2 = (N) => bottom1(N) + GAP;
const bottom2 = (N) => N.why.y + N.why.h;
window.SPEC = {
  id: 'new-learner-screens',
  name: 'Getting to know a new learner: the screens',
  title: 'Getting to know a new learner: the screens',
  subtitle: 'The screens of S31 as the app shows them today, in the order that the learner meets them: the first row from the left, and the second back from the right. They are the approved screenshots in <span style="white-space:nowrap;">docs/06-ux/mockups/03-new-learner</span>, of the app in Swedish on a phone of 448 × 997 dp, and a tap on a screen opens its picture. A blue frame marks where the learner taps. The flowchart of S31 holds the rules.',
  nodes: [
    { id: 'rules', kind: 'connector', x: 1280, y: () => 44, w: 300, title: 'The rules of S31', link: 'flowchart.drawio.svg' },
    { id: 'in', kind: 'connector', x: 1280, y: () => 108, w: 300, title: 'From the sign-in: the right code of a new account', link: '../02-sign-in/screen-flow.drawio.svg' },
    pic('w', X[0], ROW, 's31-welcome.png', [{ id: 'begin', ...BUTTON }, { id: 'later', ...LATER }]),
    pic('q1', X[1], ROW, 's31-1-name.png', [{ id: 'f1', ...BUTTON_KB }]),
    pic('q2', X[2], ROW, 's31-2-picture.png', [{ id: 'f2', ...BUTTON }]),
    pic('q3', X[3], ROW, 's31-3-licence.png', [{ id: 'f3', ...BUTTON }]),
    pic('q4', X[4], ROW, 's31-4-level.png', [{ id: 'f4', ...BUTTON }]),
    pic('why', X[0], row2, 's31-why-sheet.png', [{ id: 'now', ...BUTTON }, { id: 'later2', ...LATER }]),
    pic('end', X[1], row2, 's31-end.png', [{ id: 'home', ...BUTTON }]),
    pic('day', X[2], row2, 's31-5-test-day.png', [{ id: 'f5', ...BUTTON }]),
    pic('cal', X[3], row2, 's31-5-calendar.png', [{ id: 'done', ...BUTTON }]),
    pic('q5', X[4], row2, 's31-5-test.png', [{ id: 'field', ...FIELD }]),

    { id: 'out', kind: 'connector', x: X[0], y: (N) => bottom2(N) + 100, w: X[1] + W - X[0], h: 56, title: 'Home (S01), or on to the locked function or the offer', link: '../04-home/flowchart.drawio.svg' },

    { id: 'nOptional', kind: 'note', x: 700, y: (N) => bottom2(N) + 72, w: 400, text: ['Every answer is optional: "Fortsätt" without an answer keeps the default. From question 2 on, the back button goes to the question before, with its answer kept.'] },
    { id: 'nSkip', kind: 'note', x: 1160, alignTop: 'nOptional', w: 400, text: ['The first "Svara senare" or "Hoppa över" opens the sheet "Därför frågar vi". After it, both open Home at once. "Jag har inte bokat provet än" leaves the day empty.'] },
  ],
  groups: [
    { x: 60, x2: 1580, top: (N) => N.w.y - ROW, bottom: (N) => bottom2(N) + 20, title: 'S31 Getting to know a new learner', text: ['A welcome, five questions and an end, while the learner\'s card fills in. The calendar is the app\'s own sheet (C31, C32).'], ux: 'designed', ids: 'SWR-APP-049, SWR-APP-154, SWR-APP-155, D-140, D-141, WP-096, WP-097, WP-098, WP-099' },
  ],
  edges: [
    { from: 'begin', fs: 'r', to: 'q1', ts: 'l', ta: MID, straight: true, label: { text: 'Börja', kind: 'button' } },
    { from: 'f1', fs: 'r', to: 'q2', ts: 'l', ta: BUTTON_KB.y + BUTTON_KB.h / 2, straight: true, label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'f2', fs: 'r', to: 'q3', ts: 'l', ta: MID, straight: true, label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'f3', fs: 'r', to: 'q4', ts: 'l', ta: MID, straight: true, label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'f4', fs: 'b', to: 'q5', ts: 't', straight: true, label: { text: 'Fortsätt', kind: 'button', t: 0.6 } },
    { from: 'field', fs: 'l', to: 'cal', ts: 'r', ta: FIELD.y + FIELD.h / 2, straight: true, label: { text: 'Taps<br>the field' } },
    { from: 'done', fs: 'l', to: 'day', ts: 'r', ta: MID, straight: true, label: { text: 'Klar', kind: 'button' } },
    { from: 'f5', fs: 'l', to: 'end', ts: 'r', ta: MID, straight: true, label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'home', fs: 'b', to: 'out', ts: 't', ta: (X[1] + W / 2 - X[0]) / (X[1] + W - X[0]), straight: true, label: { text: 'Till hemskärmen', kind: 'button', t: 0.55 } },
    { from: 'later', fs: 'b', to: 'why', ts: 't', straight: true, label: { text: 'Svara senare', kind: 'link' } },
    { from: 'later2', fs: 'b', to: 'out', ts: 't', ta: (W / 2) / (X[1] + W - X[0]), straight: true, label: { text: 'Svara senare', kind: 'link', t: 0.55 } },
    { from: 'now', fs: 'r', to: 'q1', ts: 'b', via: [{ x: X[1] - 55 }, { y: (N) => bottom1(N) + 40 }], label: { text: 'Svara nu', kind: 'button', seg: 1, t: 0.5 } },
  ],
};
