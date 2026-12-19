// Getting to know a new learner: NewLearner.tsx, SignIn.tsx, introduction.ts; UX S31.
const LX = 60, LW = 290; // the notes
const MX = 420, MW = 440, MC = MX + MW / 2; // the pages
const TRUNK = 930; // where the ways out meet
const RW = 430, RC = 1270, RX = RC - RW / 2; // the way out
const page = (id, below, title, text, ids, extra = {}) => ({ id, kind: 'screen', x: MX, below, gap: 64, w: MW, title, text: [text], code: 'built', ux: 'designed', ids, ...extra });
window.SPEC = {
  id: 'new-learner',
  name: 'Getting to know a new learner',
  title: 'Getting to know a new learner (S31)',
  subtitle: 'Once for each new account, right after its right code, in place of S03 (D-140, D-141): a welcome, five optional questions and an end, while the learner\'s licence card fills in. Drawn from the learner app (NewLearner.tsx, SignIn.tsx and introduction.ts) and from the UX specification (S31) with its drawing new-learner-flow-v2.png.',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 380, title: 'Sign-in: the right code of a new account', link: 'sign-in.drawio.svg' },
    page('w', 'in', 'S31 Welcome', '"Kul att ha dig här." and "Ditt konto är klart. Svara på fem korta frågor, så gör vi appen till din." The blank licence card stands large on a soft hill. No back button.', 'SWR-APP-154, D-140, WP-096'),
    page('q1', 'w', 'Question 1: "Ditt namn"', 'The field "Förnamn eller smeknamn". The letter keyboard opens when the page has come in, and the name and its initial show on the card at once. No back button.', 'SWR-APP-154, WP-096'),
    page('q2', 'q1', 'Question 2: "Din bild"', 'The initial, a plain picture or one of eight drawn pictures, three by three, never a photo. The choice takes the card\'s photo.', 'SWR-APP-154, D-140, WP-097'),
    page('q3', 'q2', 'Question 3: "Ditt körkort"', 'The six package cards of the tour. Car B is chosen, and the others say "Kommer". The card shows "B Bil" and the car.', 'SWR-APP-154, D-141, WP-098'),
    page('q4', 'q3', 'Question 4: "Din nivå"', '"Jag har precis börjat", "Jag har pluggat en del" or "Jag gör provet snart", none chosen until the learner taps one.', 'SWR-APP-154, SWR-APP-158, WP-098'),
    page('q5', 'q4', 'Question 5: "Ditt prov"', 'The field "Provdag" opens the app\'s own calendar in a sheet (C31, C32), and "Klar" closes it. Or "Jag har inte bokat provet än".', 'SWR-APP-049, D-141, WP-099'),
    page('end', 'q5', 'S31 End: "Nu kör vi, Amina."', 'The card is large again, and its green check comes on with the success haptic. "Körkort B, och provet är om 86 dagar." or "Boka provet när du känner dig redo.", and "Du kan ändra dina svar i Inställningar."', 'SWR-APP-154, WP-099'),
    { id: 'done', kind: 'step', x: MX, below: 'end', gap: 72, w: MW, text: ['S31 ends. The answers stay on this phone as they were given, and the next start opens Home.'] },
    { id: 'out', kind: 'connector', cx: MC, below: 'done', gap: 56, w: 440, title: 'Home (S01), or the locked function when a lock opened the sign-in (SWR-APP-152)', link: 'home.drawio.svg' },
    { id: 'account', kind: 'step', x: LX, alignMid: 'done', w: LW, code: 'missing', text: ['The answers go with the account to the API, so that another phone gets them (SWR-API-106).'], ids: 'WP-095' },

    { id: 'dWhy', kind: 'decision', cx: RC, alignMid: 'q1', w: 270, h: 124, html: 'Has the why sheet<br>shown in this S31?' },
    { id: 'why', kind: 'screen', x: RX, below: 'dWhy', gap: 64, w: RW, title: 'Sheet: "Därför frågar vi"', text: ['"Vi kallar dig vid namn.", "Övningen börjar på din nivå." and "Vi räknar ner till ditt prov.", and "Det tar en minut, och du kan ändra svaren i Inställningar."', '"Svara nu" closes it: from the welcome to question 1, and on a question the learner stays. A tap outside it, or the phone\'s Back, closes it too.'], code: 'built', ux: 'designed', ids: 'D-141, WP-096' },

    { id: 'nOptional', kind: 'note', x: LX, alignTop: 'q1', dy: 0, w: LW, text: ['Every answer is optional. "Fortsätt" without an answer keeps the default: the initial, car B, from the basics and no test day (SWR-APP-155).'] },
    { id: 'nRing', kind: 'note', x: LX, alignTop: 'q3', dy: -20, w: LW, text: ['The ring round the card fills a fifth with each question, and the quiet row says "Fråga 2 av 5".'] },
    { id: 'nBack', kind: 'note', x: LX, alignTop: 'q4', dy: 10, w: LW, text: ['Back goes to the question before, which keeps its answer, and stops at question 1. There the phone\'s Back does what "Hoppa över" does, and on the welcome what "Svara senare" does.'] },
    { id: 'gUse', kind: 'gap', x: LX, alignTop: 'end', dy: -10, w: LW, title: 'Not built yet', text: ['The settings do not show the answers (SWR-APP-157), and Home does not use them for the name, the days to the test or the first step (SWR-APP-158). The Home and Settings charts show it.'] },
    { id: 'nClose', kind: 'note', x: LX, alignTop: 'w', dy: 10, w: LW, text: ['If the app closes during S31, the next start opens Home, signed in, with the answers given so far. An account that exists never gets S31.'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'w', ts: 't' },
    { from: 'w', fs: 'b', to: 'q1', ts: 't', label: { text: 'Börja', kind: 'button' } },
    { from: 'q1', fs: 'b', to: 'q2', ts: 't', label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'q2', fs: 'b', to: 'q3', ts: 't', label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'q3', fs: 'b', to: 'q4', ts: 't', label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'q4', fs: 'b', to: 'q5', ts: 't', label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'q5', fs: 'b', to: 'end', ts: 't', label: { text: 'Fortsätt', kind: 'button' } },
    { from: 'end', fs: 'b', to: 'done', ts: 't', label: { text: 'Till hemskärmen', kind: 'button' } },
    { from: 'done', fs: 'b', to: 'out', ts: 't' },
    { from: 'done', fs: 'l', to: 'account', ts: 'r', style: 'missing', straight: true },
    { from: 'q2', fs: 'l', fa: 0.3, to: 'q1', ts: 'l', ta: 0.72, style: 'back', via: [{ x: MX - 34 }] },
    { from: 'q3', fs: 'l', fa: 0.3, to: 'q2', ts: 'l', ta: 0.72, style: 'back', via: [{ x: MX - 34 }] },
    { from: 'q4', fs: 'l', fa: 0.3, to: 'q3', ts: 'l', ta: 0.72, style: 'back', via: [{ x: MX - 34 }] },
    { from: 'q5', fs: 'l', fa: 0.3, to: 'q4', ts: 'l', ta: 0.72, style: 'back', via: [{ x: MX - 34 }] },
    { from: 'w', fs: 'r', to: 'dWhy', ts: 'l', via: [{ x: TRUNK }] },
    { from: 'q1', fs: 'r', to: 'dWhy', ts: 'l', via: [{ x: TRUNK }], label: { text: 'Svara senare,<br>Hoppa över', kind: 'link', seg: 9, t: 0.58 } },
    { from: 'q2', fs: 'r', to: 'dWhy', ts: 'l', via: [{ x: TRUNK }] },
    { from: 'q3', fs: 'r', to: 'dWhy', ts: 'l', via: [{ x: TRUNK }] },
    { from: 'q4', fs: 'r', to: 'dWhy', ts: 'l', via: [{ x: TRUNK }] },
    { from: 'q5', fs: 'r', to: 'dWhy', ts: 'l', via: [{ x: TRUNK }] },
    { from: 'dWhy', fs: 'b', to: 'why', ts: 't', label: { text: 'No' } },
    { from: 'dWhy', fs: 'r', to: 'done', ts: 'r', ta: 0.35, via: [{ x: 1530 }], label: { text: 'Yes: at once', seg: 1, t: 0.08 } },
    { from: 'why', fs: 'b', fa: 0.3, to: 'done', ts: 'r', ta: 0.7, via: [{ y: (N) => N.done.y + N.done.h * 0.7 }], label: { text: 'Svara senare, Hoppa över', kind: 'link', seg: 0, t: 0.62 } },
  ],
};
