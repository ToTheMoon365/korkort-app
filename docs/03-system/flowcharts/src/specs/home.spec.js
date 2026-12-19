// Home: StartScreen.tsx, access/, prompts/, updates/ and SyncProvider.tsx; UX S01, S22, S23, C25.
const LX = 60, LW = 380; // the notes
const MC = 820; // the main way
const RX = 1140, RW = 380, RC = RX + RW / 2; // the exam in progress
const VW = 460, VA = 80, VB = 590, VC = 1100; // the three ways Home shows
const GX = 60, GX2 = 1580; // the groups
const at = (x) => (x - GX) / (GX2 - GX);
const bottomOf = (N, ...ids) => Math.max(...ids.map((i) => N[i].y + N[i].h));
const entriesTop = (N) => bottomOf(N, 'va', 'vb', 'vc') + 72;
const entriesBottom = (N) => bottomOf(N, 'toPurchase', 'locked') + 30;
const noticesTop = (N) => entriesBottom(N) + 56;
const noticesBottom = (N) => bottomOf(N, 'updOk', 'uNo', 'gDiffer') + 30;
const promptsTop = (N) => noticesBottom(N) + 56;
const promptsBottom = (N) => bottomOf(N, 'pSent', 'pNo', 'pNone', 'nReasons') + 30;
const entry = (id, title, link, extra) => ({ id, kind: 'connector', w: 262, title, link, ...extra });
window.SPEC = {
  id: 'home',
  name: 'Home',
  title: 'Home (S01)',
  subtitle: 'Where the learner starts to study: what Home shows for each access, the exam that was in progress, the locks, the notices over Home and the questions at the start. Drawn from the learner app (StartScreen.tsx, access/, prompts/, updates/ and SyncProvider.tsx) and from the UX specification (S01, S22, S23 and C25).',
  nodes: [
    { id: 'in1', kind: 'connector', cx: 600, y: 0, w: 380, title: 'First start: Home, with or without an account', link: '01-first-start/flowchart.drawio.svg' },
    { id: 'in2', kind: 'connector', cx: 1040, y: 0, w: 380, title: 'Sign-in or S31: Home, signed in', link: 'sign-in.drawio.svg' },
    { id: 'open', kind: 'step', cx: MC, below: ['in1', 'in2'], gap: 56, w: 460, text: ['Home opens from the data on the phone, also without a connection (SWR-APP-127).'] },
    { id: 'dExam', kind: 'decision', cx: MC, below: 'open', gap: 56, w: 300, h: 124, html: 'An exam in progress<br>when the app starts?' },
    { id: 'dTime', kind: 'decision', cx: RC, alignMid: 'dExam', w: 260, h: 124, html: 'Has its time<br>run out?' },
    { id: 'exCont', kind: 'connector', cx: RC, below: 'dTime', gap: 50, w: 360, title: 'Exam: it goes on, with the answers and the time left (S12, SWR-APP-018)', link: 'exam.drawio.svg' },
    { id: 'submit', kind: 'step', x: RX, below: 'exCont', gap: 40, w: RW - 10, text: ['The app submits it with the answers given (SWR-APP-017).'] },
    { id: 'exResult', kind: 'connector', cx: RC - 5, below: 'submit', gap: 44, w: 360, title: 'Exam: its result (S14)', link: 'exam.drawio.svg' },
    { id: 'dContent', kind: 'decision', cx: MC, below: 'dExam', gap: 64, w: 300, h: 124, html: 'Questions<br>on the phone?' },
    { id: 'noContent', kind: 'state', x: LX, alignMid: 'dContent', w: LW, title: '"Det finns inga frågor på enheten ännu."', text: ['Only a broken installation shows it. The settings stay.'] },
    { id: 'dOffer', kind: 'decision', cx: MC, below: 'dContent', gap: 64, minY: (N) => N.exResult.y + N.exResult.h + 30, w: 300, h: 124, html: 'What may the<br>learner study?' },
    { id: 'nOffer', kind: 'note', x: LX, alignTop: 'dOffer', dy: -34, w: LW, text: ['The access and the free tier of the release decide (offerOf). The access comes only from the entitlements of the last sync (SWR-APP-100).'] },

    { id: 'va', kind: 'screen', x: VA, below: 'dOffer', gap: 84, w: VW, title: 'S01 with the whole package', text: ['An entitlement holds today, or the build has no server (D-116).'], items: ['"Öva" and "Gör ett prov" on the whole package', '"Framsteg" and "Vägmärken"', 'The link "Inställningar"'], code: 'partly', ux: 'described', ids: 'SWR-APP-001, SWR-APP-100, D-116' },
    { id: 'vb', kind: 'screen', x: VB, below: 'dOffer', gap: 84, w: VW, title: 'S01 with the free tier', text: ['Nobody is signed in, or no entitlement of the account holds, and the release has a free tier.'], items: ['"Öva" and "Gör ett prov" on the free questions and the free exam', 'Signed out: "Du provar appen gratis, med några övningsfrågor och ett kortare prov. Logga in …"', 'With an account: "Ditt konto har ingen åtkomst till alla övningar just nu. Du kan öva på gratisfrågorna och göra gratisprovet."', '"Framsteg", locked when signed out, and "Vägmärken", locked'], code: 'built', ux: 'none', ids: 'SWR-APP-095, SWR-APP-096, D-134, WP-087, WP-088' },
    { id: 'vc', kind: 'screen', x: VC, below: 'dOffer', gap: 84, w: VW, title: 'S01 with nothing to study', text: ['The app still checks the account, the phone holds another account\'s study, or the release has no free tier.'], items: ['Signed out: "Logga in med din e-postadress för att öva." and "Logga in"', 'No entitlement: "Ditt konto har ingen åtkomst till övningarna just nu." and "Åtkomst och köp"', 'Another account: "Studierna på den här enheten hör till ett annat konto. Logga ut i inställningarna …"', '"Framsteg", and "Vägmärken" locked, or hidden for another account'], code: 'built', ux: 'described', ids: 'SWR-APP-100, SWR-APP-152' },

    entry('cPractice', 'Practice (S06 to S10, S20)', 'practice.drawio.svg', { x: 109, y: (N) => entriesTop(N) + 58 }),
    entry('cExam', 'Exam (S11 to S15)', 'exam.drawio.svg', { rightOf: 'cPractice', gapX: 28, alignTop: 'cPractice' }),
    entry('cSigns', 'Road signs (S18, S19)', 'road-signs.drawio.svg', { rightOf: 'cExam', gapX: 28, alignTop: 'cPractice' }),
    entry('cProgress', 'Progress (S16, S21)', 'progress.drawio.svg', { rightOf: 'cSigns', gapX: 28, alignTop: 'cPractice' }),
    entry('cSettings', 'Settings (S24 to S27)', 'settings.drawio.svg', { rightOf: 'cProgress', gapX: 28, alignTop: 'cPractice' }),
    { id: 'locked', kind: 'step', x: 109, below: 'cPractice', gap: 60, w: 440, text: ['A locked entry: "Vägmärken. Låst, logga in för att låsa upp.", or with an account "Vägmärken. Låst, kräver åtkomst till paketet." (D-134)'] },
    { id: 'dSigned', kind: 'decision', cx: MC, alignMid: 'locked', w: 270, h: 110, html: 'Is anyone<br>signed in?' },
    { id: 'toSignIn', kind: 'connector', x: 1097, alignMid: 'dSigned', w: 420, title: 'Sign-in, and then the locked function (SWR-APP-152)', link: 'sign-in.drawio.svg' },
    { id: 'toPurchase', kind: 'connector', x: 1097, below: 'dSigned', gap: 34, w: 420, title: 'Access and purchase (S28)', link: 'access-and-purchase.drawio.svg' },

    { id: 'uCheck', kind: 'step', x: 109, y: (N) => noticesTop(N) + 58, w: 440, text: ['At each start, the app asks the update server whether there is another version (ADR-010).'] },
    { id: 'dMode', kind: 'decision', cx: 329, below: 'uCheck', gap: 50, w: 300, h: 120, html: 'Which update<br>mode is set?' },
    { id: 'uAuto', kind: 'step', x: 680, alignMid: 'dMode', w: 360, text: ['The app downloads it in the background, and runs it from the next start (SWR-APP-149).'] },
    { id: 'upd', kind: 'screen', x: 109, below: 'dMode', gap: 70, w: 440, title: 'C25: "Det finns en ny version av appen."', text: ['At each start until the learner updates (SWR-APP-147).'], code: 'built', ux: 'described', ids: 'SWR-APP-147, SWR-APP-148, D-125' },
    { id: 'uLater', kind: 'step', x: 680, alignMid: 'upd', w: 360, text: ['The notice goes, and the next start offers the version again.'] },
    { id: 'updDown', kind: 'step', x: 109, below: 'upd', gap: 64, w: 440, text: ['"Hämtar den nya versionen. Appen startar om när den är klar."', 'If it fails: "Det gick inte att hämta den nya versionen. Kontrollera anslutningen och försök igen.", with "Uppdatera nu" again.'] },
    { id: 'updOk', kind: 'ok', x: 109, below: 'updDown', gap: 50, w: 440, text: ['The app restarts with the new version.'] },
    { id: 'uNo', kind: 'note', x: 680, alignTop: 'updDown', dy: 4, w: 360, text: ['Without a connection, or with an update that the app refuses, the app keeps its version, and the next start asks again.'] },
    { id: 'aSync', kind: 'step', x: 1110, alignTop: 'uCheck', w: 430, text: ['A sync finds that an access to a package has ended (SWR-APP-144).'] },
    { id: 'aEnded', kind: 'screen', x: 1110, below: 'aSync', gap: 56, w: 430, title: 'Dialog: "Din åtkomst till Körkort B har upphört."', text: ['"OK" closes it. Home then shows the free tier or the reason.'], code: 'built', ux: 'described', ids: 'SWR-APP-144' },
    { id: 'gDiffer', kind: 'gap', x: 1110, below: 'aEnded', gap: 40, w: 430, title: 'The code and the UX differ', text: ['The UX specification asks for notices on Home (C25) when the access has ended and when an exam is in progress. The app tells an ended access in a dialog over any screen after the sync, and goes on with an exam at once, with no notice.'] },

    { id: 'dReach', kind: 'decision', cx: 560, y: (N) => promptsTop(N) + 64, w: 250, h: 124, html: 'Can an answer<br>reach the API?' },
    { id: 'pStart', kind: 'step', x: 109, alignMid: 'dReach', w: 300, text: ['The app starts, or comes back after 30 minutes or more in the background.'] },
    { id: 'dBreak', kind: 'decision', cx: 870, alignMid: 'dReach', w: 260, h: 124, html: '14 days or more<br>since the last use?' },
    { id: 'dSurvey', kind: 'decision', cx: 1180, alignMid: 'dReach', w: 260, h: 124, html: 'A survey that<br>has not shown?' },
    { id: 'pNone', kind: 'step', x: 1372, alignMid: 'dSurvey', w: 172, text: ['No question at this start.'] },
    { id: 'pNo', kind: 'step', x: 425, below: 'dReach', gap: 56, w: 270, text: ['No question: nobody is signed in, there is no server, or the study on the phone is another account\'s.'] },
    { id: 's23', kind: 'screen', x: 720, below: 'dBreak', gap: 56, w: 300, title: 'S23 "Välkommen tillbaka!"', text: ['"Varför tog du ett uppehåll?" One or more of five reasons, and "Berätta gärna mer (valfritt)". Or "Hoppa över".'], code: 'built', ux: 'described', ids: 'SWR-APP-121, D-002' },
    { id: 's22', kind: 'screen', x: 1030, below: 'dSurvey', gap: 56, w: 300, title: 'S22 "En kort enkät"', text: ['Once, at the first start after it arrives: its questions, which may stay empty. Or "Hoppa över enkäten".'], code: 'built', ux: 'described', ids: 'SWR-APP-120, D-040' },
    { id: 'pSent', kind: 'step', x: 720, below: ['s23', 's22'], gap: 64, w: 610, text: ['The answers wait on the phone and go to the API when it can be reached: "Tack för ditt svar! Det skickas när appen är ansluten."'] },
    { id: 'nReasons', kind: 'gap', x: 109, below: 'pNo', gap: 40, w: 440, title: 'Not decided yet', text: ['The five reasons of S23 are the proposal of the UX specification, which the PO has not confirmed (section 15).'] },

    { id: 'gPersonal', kind: 'gap', x: LX, alignTop: 'open', dy: -4, w: LW, title: 'Not built yet', text: ['Home does not show the package, the name, the picture or the days to the test, nor the first step that the level gives (SWR-APP-158, D-140). The answers of S31 wait on the phone.'] },
    { id: 'nNav', kind: 'note', x: LX, below: 'gPersonal', gap: 24, w: LW, text: ['Open in the UX specification: a home screen that leads to every function, or a tab bar (section 15), and a summary of the progress on Home (a proposal).'] },
  ],
  groups: [
    { id: 'gEntries', label: 'Where Home leads', x: GX, x2: GX2, top: entriesTop, bottom: entriesBottom },
    { id: 'gNotices', label: 'Notices over Home', x: GX, x2: GX2, top: noticesTop, bottom: noticesBottom },
    { id: 'gPrompts', label: 'Questions at the start', x: GX, x2: GX2, top: promptsTop, bottom: promptsBottom },
  ],
  edges: [
    { from: 'in1', fs: 'b', to: 'open', ts: 't', ta: 0.3 },
    { from: 'in2', fs: 'b', to: 'open', ts: 't', ta: 0.7 },
    { from: 'open', fs: 'b', to: 'dExam', ts: 't' },
    { from: 'dExam', fs: 'r', to: 'dTime', ts: 'l', label: { text: 'Yes' } },
    { from: 'dTime', fs: 'b', to: 'exCont', ts: 't', label: { text: 'No' } },
    { from: 'dTime', fs: 'r', to: 'submit', ts: 'r', via: [{ x: 1556 }], label: { text: 'Yes', seg: 1, t: 0.12 } },
    { from: 'submit', fs: 'b', to: 'exResult', ts: 't' },
    { from: 'dExam', fs: 'b', to: 'dContent', ts: 't', label: { text: 'No' } },
    { from: 'dContent', fs: 'l', to: 'noContent', ts: 'r', label: { text: 'No' } },
    { from: 'dContent', fs: 'b', to: 'dOffer', ts: 't', label: { text: 'Yes' } },
    { from: 'dOffer', fs: 'l', to: 'va', ts: 't', label: { text: 'The whole package', seg: 0, t: 0.45 } },
    { from: 'dOffer', fs: 'b', to: 'vb', ts: 't', label: { text: 'The free tier' } },
    { from: 'dOffer', fs: 'r', to: 'vc', ts: 't', label: { text: 'Nothing', seg: 0, t: 0.45 } },
    { from: 'va', fs: 'b', to: 'gEntries', ts: 't', ta: at(VA + VW / 2) },
    { from: 'vb', fs: 'b', to: 'gEntries', ts: 't', ta: at(VB + VW / 2) },
    { from: 'vc', fs: 'b', to: 'gEntries', ts: 't', ta: at(VC + VW / 2) },
    { from: 'locked', fs: 'r', to: 'dSigned', ts: 'l' },
    { from: 'dSigned', fs: 'r', to: 'toSignIn', ts: 'l', label: { text: 'No' } },
    { from: 'dSigned', fs: 'b', to: 'toPurchase', ts: 'l', label: { text: 'Yes', seg: 0, t: 0.5 } },

    { from: 'uCheck', fs: 'b', to: 'dMode', ts: 't', label: { text: 'A new version' } },
    { from: 'dMode', fs: 'r', to: 'uAuto', ts: 'l', label: { text: '"Uppdatera automatiskt"' } },
    { from: 'dMode', fs: 'b', to: 'upd', ts: 't', label: { text: '"Fråga mig före varje uppdatering", the default' } },
    { from: 'upd', fs: 'b', to: 'updDown', ts: 't', label: { text: 'Uppdatera nu', kind: 'button' } },
    { from: 'upd', fs: 'r', to: 'uLater', ts: 'l', label: { text: 'Inte nu', kind: 'button' } },
    { from: 'updDown', fs: 'b', to: 'updOk', ts: 't' },
    { from: 'aSync', fs: 'b', to: 'aEnded', ts: 't' },

    { from: 'pStart', fs: 'r', to: 'dReach', ts: 'l' },
    { from: 'dReach', fs: 'r', to: 'dBreak', ts: 'l', label: { text: 'Yes' } },
    { from: 'dReach', fs: 'b', to: 'pNo', ts: 't', label: { text: 'No' } },
    { from: 'dBreak', fs: 'b', to: 's23', ts: 't', label: { text: 'Yes' } },
    { from: 'dBreak', fs: 'r', to: 'dSurvey', ts: 'l', label: { text: 'No' } },
    { from: 'dSurvey', fs: 'b', to: 's22', ts: 't', label: { text: 'Yes' } },
    { from: 'dSurvey', fs: 'r', to: 'pNone', ts: 'l', label: { text: 'No' } },
    { from: 's23', fs: 'b', to: 'pSent', ts: 't', ta: (870 - 720) / 610, label: { text: 'Skicka', kind: 'button' } },
    { from: 's22', fs: 'b', to: 'pSent', ts: 't', ta: (1180 - 720) / 610, label: { text: 'Skicka svaren', kind: 'button' } },
  ],
};
