// Road signs: SignLibraryScreen.tsx and SignPracticeScreen.tsx; UX S18, S19.
const LX = 60, LW = 300; // the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the library and the practice
const RX = 1060, RW = 470, RC = RX + RW / 2; // the ends
window.SPEC = {
  id: 'road-signs',
  name: 'Road signs',
  title: 'Road signs (S18, S19)',
  subtitle: 'The library of the package\'s road signs and the two kinds of sign practice. Drawn from the learner app (SignLibraryScreen.tsx and SignPracticeScreen.tsx) and from the UX specification (S18 and S19).',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 440, title: 'Home: "Vägmärken", or the sign-in after a lock', link: 'home.drawio.svg' },
    { id: 'dGate', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 300, h: 124, html: 'Access to<br>the package?' },
    { id: 'gate', kind: 'state', x: RX, alignMid: 'dGate', w: RW, title: 'The reason, as on Home', text: ['With "Logga in" when nobody is signed in, or "Åtkomst och köp" when the account has no access. The free tier has no road signs (D-134).'] },
    { id: 'toAccess', kind: 'connector', cx: RC, below: 'gate', gap: 44, w: 430, title: 'Access and purchase: the sign-in or S28', link: 'access-and-purchase.drawio.svg' },
    { id: 'dSigns', kind: 'decision', cx: MC, below: 'dGate', gap: 64, w: 300, h: 124, html: 'Road signs in<br>the package?' },
    { id: 'none', kind: 'state', x: LX, alignMid: 'dSigns', w: LW, title: '"Paketet har inga vägmärken ännu."' },
    { id: 's18', kind: 'screen', x: MX, below: 'dSigns', gap: 64, w: MW, title: 'S18 "Vägmärken"', text: ['Every road sign of the package, in its categories in the package\'s order, each with its image, code, name and meaning in the content language.'], items: ['"Öva: märke till namn"', '"Öva: namn till märke"', 'With fewer than four signs: "Det behövs minst 4 vägmärken för att öva.", and no practice'], code: 'built', ux: 'described', ids: 'SWR-APP-043, SWR-APP-100, WP-014, WP-074' },
    { id: 's19', kind: 'screen', x: MX, below: 's18', gap: 72, w: MW, title: 'S19 "Märke 3 av 40"', text: ['Each sign of the package once, in random order, with four choices: "Vad heter märket?" shows the sign and four names, and "Vilket märke är det?" the name and four signs.', '"Svara", then "Rätt!" or "Fel". After a wrong choice, "Rätt märke" with its name and meaning. "Avsluta" goes back to S18.'], code: 'built', ux: 'described', ids: 'SWR-APP-044, SWR-APP-045, SWR-APP-046, D-134, WP-014, WP-075' },
    { id: 'dLeft', kind: 'decision', cx: MC, below: 's19', gap: 72, w: 280, h: 120, html: 'A sign left?' },
    { id: 'done', kind: 'ok', x: MX, below: 'dLeft', gap: 64, w: MW, title: '"Klart! Du hade 35 av 40 rätt."', text: ['"Öva igen" starts the same practice again in a new order, and "Tillbaka" goes back to S18.'] },

    { id: 'gDiffer', kind: 'gap', x: LX, alignTop: 's18', dy: 6, w: LW, title: 'The code and the UX differ', text: ['The UX specification lets the learner open a sign, and proposes a search by name. The app shows every sign with its meaning in one list, with no search.'] },
    { id: 'nLink', kind: 'note', x: LX, alignTop: 's19', dy: 10, w: LW, text: ['The practice needs access to the package also when a link opens it, and the sign-in then opens the same practice (SWR-APP-152).'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dGate', ts: 't' },
    { from: 'dGate', fs: 'r', to: 'gate', ts: 'l', label: { text: 'No' } },
    { from: 'gate', fs: 'b', to: 'toAccess', ts: 't' },
    { from: 'dGate', fs: 'b', to: 'dSigns', ts: 't', label: { text: 'Yes' } },
    { from: 'dSigns', fs: 'l', to: 'none', ts: 'r', label: { text: 'No' } },
    { from: 'dSigns', fs: 'b', to: 's18', ts: 't', label: { text: 'Yes' } },
    { from: 's18', fs: 'b', to: 's19', ts: 't', style: 'twoWay', label: { text: 'One of the two practices' } },
    { from: 's19', fs: 'b', to: 'dLeft', ts: 't', label: { text: 'Nästa märke', kind: 'button' } },
    { from: 'dLeft', fs: 'r', to: 's19', ts: 'r', via: [{ x: MX + MW + 60 }], label: { text: 'Yes', seg: 1, t: 0.5 } },
    { from: 'dLeft', fs: 'b', to: 'done', ts: 't', label: { text: 'No' } },
    { from: 'done', fs: 'l', to: 's19', ts: 'l', ta: 0.6, via: [{ x: MX - 34 }], label: { text: 'Öva igen', kind: 'button', seg: 1, t: 0.5 } },
  ],
};
