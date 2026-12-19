// The screens of First start, from the approved screenshots in docs/06-ux/mockups/01-first-start; UX S29, S30.
const PICS = '../../../06-ux/mockups/01-first-start/'; // seen from src/page.html, and from the chart in 01-first-start
const W = 220; // the width of a screen
const X = [80, 440, 740, 1040, 1340]; // S29 and the four pages of the tour
const ROW = 112; // the room for a group's title above its screens
// Where the learner taps, as parts of a picture: Skip and Next on pages 1 to 3, and Get started on page 4.
const SKIP = { x: 0.045, y: 0.913, w: 0.265, h: 0.047 };
const NEXT = { x: 0.746, y: 0.913, w: 0.197, h: 0.047 };
const START = { x: 0.043, y: 0.837, w: 0.914, h: 0.063 };
const pic = (id, x, file, hot) => ({ id, kind: 'shot', x, y: ROW, w: W, src: PICS + file, link: PICS + file, hot });
const bottom = (N) => N.s29.y + N.s29.h;
window.SPEC = {
  id: 'first-start-screens',
  name: 'First start: the screens',
  title: 'First start: the screens',
  subtitle: 'The screens of First start as the app shows them today, in the order that the learner meets them. They are the approved screenshots in <span style="white-space:nowrap;">docs/06-ux/mockups/01-first-start</span>, of the app in Swedish on a phone of 393 × 852 dp, and a tap on a screen opens its picture. A blue frame marks where the learner taps. The flowchart of First start holds the rules.',
  nodes: [
    { id: 'rules', kind: 'connector', x: 1280, y: () => 44, w: 300, title: 'The rules of First start', link: 'flowchart.drawio.svg' },
    pic('s29', X[0], 's29-launch-screen.png'),
    pic('p1', X[1], 's30-tour-1-crossroads.png', [{ id: 'skip1', ...SKIP }, { id: 'next1', ...NEXT }]),
    pic('p2', X[2], 's30-tour-2-question.png', [{ id: 'skip2', ...SKIP }, { id: 'next2', ...NEXT }]),
    pic('p3', X[3], 's30-tour-3-coach.png', [{ id: 'skip3', ...SKIP }, { id: 'next3', ...NEXT }]),
    pic('p4', X[4], 's30-tour-4-packages.png', [{ id: 'start4', ...START }]),

    { id: 'homeIn', kind: 'connector', x: X[0], y: (N) => bottom(N) + 170, w: W, h: 56, title: 'Home (S01), signed in', link: '../home.drawio.svg' },
    { id: 'homeOut', kind: 'connector', x: X[1], alignTop: 'homeIn', w: W, h: 56, title: 'Home (S01) without an account', link: '../home.drawio.svg' },
    { id: 'signIn', kind: 'connector', x: X[4], alignTop: 'homeIn', w: W, h: 56, title: 'Sign-in (S02, S03)', link: '../sign-in.drawio.svg' },

    { id: 'nHome', kind: 'note', x: 60, below: 'homeIn', gap: 64, w: 560, title: 'Home has no picture yet', text: ['Home is a plain version for testing the functions until WP-060 designs it. Its flowchart shows what it does.'] },
    { id: 'gSeen', kind: 'gap', x: 680, alignTop: 'nHome', w: 560, title: 'Not in the UX specification', text: ['The tour counts as left as soon as the sign-in opens. A learner who closes the app on the sign-in gets Home without an account at the next start, not the tour.'] },
  ],
  groups: [
    { x: 60, x2: 320, top: (N) => N.s29.y - ROW, bottom: (N) => bottom(N) + 20, title: 'S29 Launch screen', text: ['About 5 seconds, or until a tap.'], code: 'built', ux: 'designed', ids: 'SWR-APP-150' },
    { x: 420, x2: 1580, top: (N) => N.s29.y - ROW, bottom: (N) => bottom(N) + 20, title: 'S30 Welcome tour', text: ['Four pages. A swipe also turns the page.'], code: 'built', ux: 'designed', ids: 'SWR-APP-151, D-133, D-135, WP-055' },
  ],
  edges: [
    { from: 's29', fs: 'r', to: 'p1', ts: 'l', label: { text: 'Not signed in,<br>tour not left' } },
    { from: 'next1', fs: 'r', to: 'p2', ts: 'l', ta: NEXT.y + NEXT.h / 2, label: { text: 'Nästa', kind: 'button' } },
    { from: 'next2', fs: 'r', to: 'p3', ts: 'l', ta: NEXT.y + NEXT.h / 2, label: { text: 'Nästa', kind: 'button' } },
    { from: 'next3', fs: 'r', to: 'p4', ts: 'l', ta: NEXT.y + NEXT.h / 2, label: { text: 'Nästa', kind: 'button' } },
    { from: 'start4', fs: 'b', to: 'signIn', ts: 't', ta: 0.726, straight: true, label: { text: 'Kom igång', kind: 'button', t: 0.55 } },
    { from: 'skip1', fs: 'b', to: 'signIn', ts: 't', ta: 0.2, via: [{ y: (N) => bottom(N) + 56 }], label: { text: 'Hoppa över', kind: 'button', seg: 1, t: 0.17 } },
    { from: 'skip2', fs: 'b', to: 'signIn', ts: 't', ta: 0.2, via: [{ y: (N) => bottom(N) + 56 }] },
    { from: 'skip3', fs: 'b', to: 'signIn', ts: 't', ta: 0.2, via: [{ y: (N) => bottom(N) + 56 }] },
    { from: 'signIn', fs: 'r', to: 'p4', ts: 'r', style: 'back', via: [{ x: 1610 }], label: { text: 'Back', seg: 1, t: 0.5 } },
    { from: 'signIn', fs: 'l', to: 'homeOut', ts: 'r', style: 'green', label: { text: 'Prova gratis utan konto', kind: 'green' } },
    { from: 's29', fs: 'b', to: 'homeIn', ts: 't', label: { text: 'Signed in' } },
    { from: 's29', fs: 'b', fa: 0.85, to: 'homeOut', ts: 't', via: [{ y: (N) => bottom(N) + 100 }], label: { text: 'Not signed in, tour left before', seg: 1, t: 0.5 } },
  ],
};
