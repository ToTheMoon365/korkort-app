// Progress: ProgressScreen.tsx, progress/ and ResultReportScreen.tsx; UX S16, S21.
const LX = 60, LW = 300; // the notes
const MX = 440, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1060, RW = 470, RC = RX + RW / 2; // beside it
const VW = 470, VA = MC - 40 - VW, VB = MC + 40; // the two states of S16
window.SPEC = {
  id: 'progress',
  name: 'Progress',
  title: 'Progress (S16, S21)',
  subtitle: 'How ready the learner is for the official test, the progress in each test area, and the report of an official result. Drawn from the learner app (ProgressScreen.tsx, progress/ and ResultReportScreen.tsx) and from the UX specification (S16 and S21).',
  nodes: [
    { id: 'in', kind: 'connector', cx: MC, y: 0, w: 440, title: 'Home: "Framsteg", or the sign-in after a lock', link: 'home.drawio.svg' },
    { id: 'dAccount', kind: 'decision', cx: MC, below: 'in', gap: 56, w: 300, h: 124, html: 'Is anyone<br>signed in?' },
    { id: 'gate', kind: 'state', x: RX, alignMid: 'dAccount', w: RW, title: '"Logga in med din e-postadress för att se dina framsteg."', text: ['With "Logga in". The progress belongs to an account, also without access to the package (D-134).'] },
    { id: 'toSignIn', kind: 'connector', cx: RC, below: 'gate', gap: 44, w: 430, title: 'Sign-in, and then the progress (SWR-APP-152)', link: 'sign-in.drawio.svg' },
    { id: 'dContent', kind: 'decision', cx: MC, below: 'dAccount', gap: 64, w: 300, h: 124, html: 'Questions<br>on the phone?' },
    { id: 'noContent', kind: 'state', x: LX, alignMid: 'dContent', w: LW, title: '"Det finns inga frågor på enheten ännu."' },
    { id: 'dEnough', kind: 'decision', cx: MC, below: 'dContent', gap: 64, minY: (N) => N.toSignIn.y + N.toSignIn.h + 40, w: 320, h: 124, html: 'Enough answers<br>for the estimate?' },
    { id: 's16a', kind: 'screen', x: VA, below: 'dEnough', gap: 80, w: VW, title: 'S16 "Framsteg", before the estimate', items: ['"Svara på 23 frågor till, så ser du din chans att klara provet."', '"Uppskattningen kräver svar på minst 150 frågor, varav minst 10 i varje provområde." (SWR-APP-033)', '"Dina svar per provområde", as on the right', '"Rapportera provresultat"'], code: 'built', ux: 'described', ids: 'SWR-APP-033, SWR-APP-034, WP-047, WP-073' },
    { id: 's16b', kind: 'screen', x: VB, below: 'dEnough', gap: 80, w: VW, title: 'S16 "Framsteg", with the estimate', items: ['"Chans att klara provet": "78 %", and "En uppskattning från dina svar och dina prov de senaste 30 dagarna. Den är ingen garanti."', '"Väntat resultat per provområde": "84 % rätt väntas"', '"Dina svar per provområde": "42 frågor besvarade", "86 % rätt i det senaste svaret" and "Upp 4 procentenheter på 30 dagar"', '"Rapportera provresultat"'], code: 'built', ux: 'described', ids: 'SWR-APP-031, SWR-APP-032, SWR-APP-034, WP-047, WP-073' },
    { id: 's21', kind: 'screen', x: MX, below: ['s16a', 's16b'], gap: 84, w: MW, title: 'S21 "Rapportera ditt provresultat"', text: ['"Berätta hur det gick på kunskapsprovet hos Trafikverket." "Datum för provet (ÅÅÅÅ-MM-DD)", today or earlier, "Behörighet: B", "Försök nummer 1" with minus and plus, and "Resultat": "Godkänd" or "Underkänd".', '"Skicka" when the date and the result are given.'], code: 'built', ux: 'described', ids: 'SWR-APP-056, WP-024, WP-081' },
    { id: 'bad', kind: 'state', x: RX, alignMid: 's21', w: RW, title: '"Skriv ett datum som 2027-03-31, idag eller tidigare."', text: ['Under the field, until the date is right.'] },
    { id: 'sent', kind: 'ok', x: MX, below: 's21', gap: 64, w: MW, title: '"Tack! Resultatet skickas när appen är ansluten."', text: ['The report keeps the readiness estimate at the end of the test date, and waits on the phone for the next sync (SWR-APP-054).'] },

    { id: 'nSync', kind: 'note', x: LX, alignTop: 'dEnough', dy: -10, w: LW, text: ['From the data on the phone. A sync that brings answers from another phone shows them at once (WP-026).'] },
    { id: 'gFrom', kind: 'gap', x: LX, alignTop: 's21', dy: 6, w: LW, title: 'The code and the UX differ', text: ['The UX specification proposes S21 also from the settings. The app opens it only from S16.'] },
  ],
  edges: [
    { from: 'in', fs: 'b', to: 'dAccount', ts: 't' },
    { from: 'dAccount', fs: 'r', to: 'gate', ts: 'l', label: { text: 'No' } },
    { from: 'gate', fs: 'b', to: 'toSignIn', ts: 't' },
    { from: 'dAccount', fs: 'b', to: 'dContent', ts: 't', label: { text: 'Yes' } },
    { from: 'dContent', fs: 'l', to: 'noContent', ts: 'r', label: { text: 'No' } },
    { from: 'dContent', fs: 'b', to: 'dEnough', ts: 't', label: { text: 'Yes' } },
    { from: 'dEnough', fs: 'l', to: 's16a', ts: 't', label: { text: 'No' } },
    { from: 'dEnough', fs: 'r', to: 's16b', ts: 't', label: { text: 'Yes' } },
    { from: 's16a', fs: 'b', to: 's21', ts: 't', ta: 0.25, style: 'twoWay', straight: true, label: { text: 'Rapportera provresultat', kind: 'button' } },
    { from: 's16b', fs: 'b', to: 's21', ts: 't', ta: 0.75, style: 'twoWay', straight: true },
    { from: 's21', fs: 'r', to: 'bad', ts: 'l', style: 'problem', straight: true, label: { text: 'A wrong date' } },
    { from: 's21', fs: 'b', to: 'sent', ts: 't', label: { text: 'Skicka', kind: 'button' } },
  ],
};
