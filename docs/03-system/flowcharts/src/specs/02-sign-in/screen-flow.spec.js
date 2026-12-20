// The screens of the sign-in, from the approved screenshots in docs/06-ux/mockups/02-sign-in; UX S02, S03, S04.
const PICS = '../../../06-ux/mockups/02-sign-in/'; // seen from src/page.html, and from the chart in 02-sign-in
const W = 220; // the width of a screen
const X = [400, 870, 1340]; // the three screens of each row
const ROW = 112; // the room for a group's title above its screens
const GAP = 140; // between the two rows, where the ways between them run
// Where the learner taps, as parts of a picture.
const BACK = { x: 0.042, y: 0.036, w: 0.095, h: 0.043 };
const SEND = { x: 0.05, y: 0.851, w: 0.9, h: 0.053 }; // Skicka kod
const SEND_KB = { x: 0.05, y: 0.607, w: 0.9, h: 0.053 }; // Skicka kod on the keyboard
const TRY = { x: 0.267, y: 0.919, w: 0.466, h: 0.042 }; // Prova gratis utan konto
const NEW_CODE = { x: 0.655, y: 0.918, w: 0.29, h: 0.042 }; // Skicka ny kod
const pic = (id, x, y, file, hot) => ({ id, kind: 'shot', x, y, w: W, src: PICS + file, link: PICS + file, hot });
const bottom1 = (N) => N.s02.y + N.s02.h;
const mid = (N) => bottom1(N) + 20 + GAP / 2;
const row2 = (N) => bottom1(N) + 20 + GAP + ROW;
const bottom2 = (N) => N.wrong.y + N.wrong.h;
window.SPEC = {
  id: 'sign-in-screens',
  name: 'Sign-in: the screens',
  title: 'Sign-in: the screens',
  subtitle: 'The screens of the sign-in as the app shows them today, in the order that the learner meets them. They are the approved screenshots in <span style="white-space:nowrap;">docs/06-ux/mockups/02-sign-in</span>, of the app in Swedish on a phone of 448 × 997 dp, and a tap on a screen opens its picture. A blue frame marks where the learner taps. The flowchart of the sign-in holds every message and problem.',
  nodes: [
    { id: 'rules', kind: 'connector', x: 1280, y: () => 44, w: 300, title: 'The rules of the sign-in', link: 'flowchart.drawio.svg' },
    pic('s02', X[0], ROW, 's02-sign-in.png', [{ id: 'back02', ...BACK }, { id: 'send02', ...SEND }, { id: 'try02', ...TRY }]),
    pic('err', X[1], ROW, 's02-sign-in-errors.png'),
    pic('typing', X[2], ROW, 's02-sign-in-typing.png', [{ id: 'sendKb', ...SEND_KB }]),
    pic('wrong', X[0], row2, 's03-code-wrong.png', [{ id: 'newCode', ...NEW_CODE }]),
    pic('s03', X[1], row2, 's03-code.png', [{ id: 'back03', ...BACK }]),
    pic('right', X[2], row2, 's03-code-right.png'),

    { id: 'tour', kind: 'connector', x: 60, y: (N) => N.back02.y + N.back02.h / 2 - 16, w: 260, h: 64, title: 'The welcome tour: "Hoppa över" or "Kom igång"', link: '../01-welcome-tour/screen-flow.drawio.svg' },
    { id: 'own', kind: 'connector', x: 60, below: 'tour', gap: 36, w: 260, h: 64, title: 'A lock, the settings, the coach or the purchase', link: 'flowchart.drawio.svg' },
    { id: 'homeOut', kind: 'connector', x: 60, y: (N) => mid(N) - 28, w: 260, h: 56, title: 'Home (S01) without an account', link: '../04-home/flowchart.drawio.svg' },
    { id: 's31', kind: 'connector', x: 1040, y: (N) => bottom2(N) + 110, w: 260, h: 56, title: 'Getting to know a new learner (S31)', link: '../03-new-learner/screen-flow.drawio.svg' },
    { id: 'home', kind: 'connector', x: X[2], alignTop: 's31', w: W, h: 56, title: 'Home (S01), or the locked function', link: '../04-home/flowchart.drawio.svg' },

    { id: 'nRight', kind: 'note', x: 60, alignTop: 'wrong', w: 290, text: ['The right code says "Du är inloggad." for a new account, which then gets to know the learner (S31). An account that exists is greeted by its name, as here, and goes on to Home or the locked function.'] },
    { id: 'nChange', kind: 'note', x: 60, below: 'nRight', gap: 28, w: 290, text: ['"Ändra adress" and the back button of S03 go back to S02 with the address kept. While the number keyboard is open, it covers "Ändra adress" and the wait for a new code.'] },
    { id: 'nOwn', kind: 'note', x: 60, below: 'nChange', gap: 28, w: 290, text: ['As a screen of its own, the sign-in looks the same. Its back button closes it.'] },
  ],
  groups: [
    { x: 380, x2: 1580, top: (N) => N.s02.y - ROW, bottom: (N) => bottom1(N) + 20, title: 'S02 Sign-in: email address, with S04', text: ['The box and the two links are S04, the acceptance of the terms.'], ux: 'designed', ids: 'SWR-APP-081, SWR-APP-082, SWR-APP-153, D-135, D-138, WP-057' },
    { x: 380, x2: 1580, top: (N) => N.wrong.y - ROW, bottom: (N) => bottom2(N) + 20, title: 'S03 Sign-in: code', text: ['The sixth digit signs in.'], ux: 'designed', ids: 'SWR-APP-081, SWR-APP-156, D-138, WP-058' },
  ],
  edges: [
    { from: 'tour', fs: 'r', to: 's02', ts: 'l', ta: 0.125, straight: true },
    { from: 'back02', fs: 'l', to: 'tour', ts: 'r', ta: 0.25, straight: true, style: 'back' },
    { from: 'own', fs: 'r', to: 's02', ts: 'l', ta: 0.3, straight: true },
    { from: 'send02', fs: 'r', to: 'err', ts: 'l', ta: SEND.y + SEND.h / 2, straight: true, label: { text: 'Skicka kod', kind: 'button' } },
    { from: 'err', fs: 'r', to: 'typing', ts: 'l', ta: 0.3, straight: true, label: { text: 'Writes the address<br>and accepts the terms' } },
    { from: 'try02', fs: 'b', fa: 0.2, to: 'homeOut', ts: 'r', via: [{ y: mid }], style: 'green', label: { text: 'Prova gratis utan konto', kind: 'green', t: 0.45 } },
    { from: 'sendKb', fs: 'r', to: 's03', ts: 't', via: [{ x: 1566 }, { y: (N) => mid(N) - 16 }], label: { text: 'Skicka kod', kind: 'button', seg: 2, t: 0.5 } },
    { from: 'back03', fs: 't', to: 's02', ts: 'b', ta: 0.85, via: [{ y: (N) => mid(N) + 16 }], style: 'back' },
    { from: 's03', fs: 'l', to: 'wrong', ts: 'r', ta: 0.4, straight: true, label: { text: 'A wrong code' } },
    { from: 's03', fs: 'r', to: 'right', ts: 'l', ta: 0.4, straight: true, label: { text: 'The right code' } },
    { from: 'newCode', fs: 'b', to: 's03', ts: 'b', ta: 0.3, via: [{ y: (N) => bottom2(N) + 46 }], label: { text: 'Skicka ny kod', kind: 'button', seg: 1, t: 0.5 } },
    { from: 'right', fs: 'l', fa: 0.95, to: 's31', ts: 't', label: { text: 'A new account', seg: 1, t: 0.6 } },
    { from: 'right', fs: 'b', fa: 0.5, to: 'home', ts: 't', straight: true, label: { text: 'An account<br>that exists', t: 0.5 } },
  ],
};
