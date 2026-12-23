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
const noticesBottom = (N) => bottomOf(N, 'updOk', 'uNo', 'aEnded') + 30;
const promptsTop = (N) => noticesBottom(N) + 56;
const promptsBottom = (N) => bottomOf(N, 'pSent', 'pNo', 'pNone') + 30;
// Six entries of the same size fill the row between the margins of the first and the last.
const entry = (id, title, link, extra) => ({ id, kind: 'connector', w: 219, h: 44, title, link, ...extra });
window.SPEC = {
  id: 'home',
  name: 'Home',
  title: 'Home (S01)',
  subtitle: 'Where the learner starts to study: what Home shows for each access, the exam that was in progress, the locks, the notices over Home and the questions at the start. Drawn from the learner app as it is today (StartScreen.tsx, access/, prompts/, updates/ and SyncProvider.tsx), with the screen IDs of the UX specification. Home is built with its design (D-163, D-164), and the chart of the hub shows where its doors lead.',
  nodes: [
    { id: 'in1', kind: 'connector', cx: 600, y: 0, w: 380, title: 'Welcome tour: Home, with or without an account', link: '../01-welcome-tour/flowchart.drawio.svg' },
    { id: 'in2', kind: 'connector', cx: 1040, y: 0, w: 380, title: 'Sign-in or S31: Home, signed in', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'open', kind: 'step', cx: MC, below: ['in1', 'in2'], gap: 56, w: 460, text: ['Home opens from the data on the phone, also without a connection (SWR-APP-127).'] },
    { id: 'dExam', kind: 'decision', cx: MC, below: 'open', gap: 56, w: 300, h: 124, html: 'An exam in progress<br>when the app starts?' },
    { id: 'dTime', kind: 'decision', cx: RC, alignMid: 'dExam', w: 260, h: 124, html: 'Has its time<br>run out?' },
    { id: 'exCont', kind: 'connector', cx: RC, below: 'dTime', gap: 50, w: 360, title: 'Exam: it goes on, with the answers and the time left (S12, SWR-APP-018)', link: '../06-exam/flowchart.drawio.svg' },
    { id: 'submit', kind: 'step', x: RX, below: 'exCont', gap: 40, w: RW - 10, text: ['The app submits it with the answers given (SWR-APP-017).'] },
    { id: 'exResult', kind: 'connector', cx: RC - 5, below: 'submit', gap: 44, w: 360, title: 'Exam: its result (S14)', link: '../06-exam/flowchart.drawio.svg' },
    { id: 'dContent', kind: 'decision', cx: MC, below: 'dExam', gap: 64, w: 300, h: 124, html: 'Questions<br>on the phone?' },
    { id: 'noContent', kind: 'state', x: LX, alignMid: 'dContent', w: LW, title: '"Det finns inga frågor på enheten ännu."', text: ['Only a broken installation shows it. The settings stay.'] },
    { id: 'dOffer', kind: 'decision', cx: MC, below: 'dContent', gap: 64, minY: (N) => N.exResult.y + N.exResult.h + 30, w: 300, h: 124, html: 'What may the<br>learner study?' },
    { id: 'nOffer', kind: 'note', x: LX, alignTop: 'dOffer', dy: -34, w: LW, text: ['The access and the free tier of the release decide (offerOf). The access comes only from the entitlements of the last sync (SWR-APP-100).'] },

    { id: 'va', kind: 'screen', x: VA, below: 'dOffer', gap: 84, w: VW, title: 'S01 with the whole package', text: ['An entitlement holds today, or the build has no server (D-116).'], items: ['The head: the greeting, the days to the test and the likely score, or how many answers are left, beside the card in its ring; a tap opens Framsteg (C36)', 'The seven doors, from Din plan to Övningskörning (C37), and the settings button', 'The foot: the next step over Börja (C38)'], ux: 'designed', ids: 'SWR-APP-001, SWR-APP-100, SWR-APP-158, SWR-APP-175, D-116' },
    { id: 'vb', kind: 'screen', x: VB, below: 'dOffer', gap: 84, w: VW, title: 'S01 with the free tier', text: ['Nobody is signed in, or no entitlement of the account holds, and the release has a free tier.'], items: ['The same head, doors and foot, with a line over the doors:', 'Signed out: "Du provar appen gratis, med några övningsfrågor och ett kortare prov. Logga in …"', 'With an account: "Ditt konto har ingen åtkomst till alla övningar just nu. Du kan öva på gratisfrågorna och göra gratisprovet."', 'Övning and Prov on the free questions and the free exam, and Teorikunskap with the first three moments of the plan open (D-156)', 'Vägmärken locked, and Framsteg on the head locked when signed out'], ux: 'designed', ids: 'SWR-APP-095, SWR-APP-096, SWR-APP-183, D-134, WP-087, WP-088' },
    { id: 'vc', kind: 'screen', x: VC, below: 'dOffer', gap: 84, w: VW, title: 'S01 with nothing to study', text: ['The app still checks the account, the phone holds another account\'s study, or the release has no free tier.'], items: ['The same head and doors, and in the foot the reason in place of the next step:', 'Signed out: "Logga in med din e-postadress för att öva." and "Logga in"', 'No entitlement: "Ditt konto har ingen åtkomst till övningarna just nu." and "Åtkomst och köp"', 'Another account: "Studierna på den här enheten hör till ett annat konto. Logga ut i inställningarna …"', 'Signed out or without an entitlement: Övning, Prov and Vägmärken locked, and Teorikunskap with the first three moments of the plan open (D-156); for another account, or while the app checks the account, the four are hidden'], ux: 'designed', ids: 'SWR-APP-100, SWR-APP-152, SWR-APP-183' },

    entry('cPractice', 'Practice (S43, S07 to S10, S20, S44)', '../05-practice/flowchart.drawio.svg', { x: 109, y: (N) => entriesTop(N) + 58 }),
    entry('cExam', 'Exam (S33, S11 to S15)', '../06-exam/flowchart.drawio.svg', { rightOf: 'cPractice', gapX: 21.6, alignTop: 'cPractice' }),
    entry('cBook', 'Teorikunskap (S39 to S41)', 'book.drawio.svg', { rightOf: 'cExam', gapX: 21.6, alignTop: 'cPractice' }),
    entry('cSigns', 'Road signs (S18, S19)', '../07-road-signs/flowchart.drawio.svg', { rightOf: 'cBook', gapX: 21.6, alignTop: 'cPractice' }),
    entry('cProgress', 'Progress (S16, S21)', '../08-progress/flowchart.drawio.svg', { rightOf: 'cSigns', gapX: 21.6, alignTop: 'cPractice' }),
    entry('cSettings', 'Settings (S24 to S27)', '../11-settings/flowchart.drawio.svg', { rightOf: 'cProgress', gapX: 21.6, alignTop: 'cPractice' }),
    { id: 'locked', kind: 'step', x: 109, below: 'cPractice', gap: 60, w: 440, text: ['A locked door: "Vägmärken. Låst, logga in för att låsa upp.", or with an account "Vägmärken. Låst, kräver åtkomst till paketet." (D-134)'] },
    { id: 'dSigned', kind: 'decision', cx: MC, alignMid: 'locked', w: 270, h: 110, html: 'Is anyone<br>signed in?' },
    { id: 'toSignIn', kind: 'connector', x: 1097, alignMid: 'dSigned', w: 420, title: 'Sign-in, and then the locked function (SWR-APP-152)', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'toPurchase', kind: 'connector', x: 1097, below: 'dSigned', gap: 34, w: 420, title: 'Access and purchase (S28)', link: '../10-access-and-purchase/flowchart.drawio.svg' },

    { id: 'uCheck', kind: 'step', x: 109, y: (N) => noticesTop(N) + 58, w: 440, text: ['At each start, the app asks the update server whether there is another version (ADR-010).'] },
    { id: 'dMode', kind: 'decision', cx: 329, below: 'uCheck', gap: 50, w: 300, h: 120, html: 'Which update<br>mode is set?' },
    { id: 'uAuto', kind: 'step', x: 680, alignMid: 'dMode', w: 360, text: ['The app downloads it in the background, and runs it from the next start (SWR-APP-149).'] },
    { id: 'upd', kind: 'screen', x: 109, below: 'dMode', gap: 70, w: 440, title: 'C25: "Det finns en ny version av appen."', text: ['At each start until the learner updates (SWR-APP-147).'], ux: 'plain', ids: 'SWR-APP-147, SWR-APP-148, D-125' },
    { id: 'uLater', kind: 'step', x: 680, alignMid: 'upd', w: 360, text: ['The notice goes, and the next start offers the version again.'] },
    { id: 'updDown', kind: 'step', x: 109, below: 'upd', gap: 64, w: 440, text: ['"Hämtar den nya versionen. Appen startar om när den är klar."', 'If it fails: "Det gick inte att hämta den nya versionen. Kontrollera anslutningen och försök igen.", with "Uppdatera nu" again.'] },
    { id: 'updOk', kind: 'ok', x: 109, below: 'updDown', gap: 50, w: 440, text: ['The app restarts with the new version.'] },
    { id: 'uNo', kind: 'note', x: 680, alignTop: 'updDown', dy: 4, w: 360, text: ['Without a connection, or with an update that the app refuses, the app keeps its version, and the next start asks again.'] },
    { id: 'aSync', kind: 'step', x: 1110, alignTop: 'uCheck', w: 430, text: ['A sync finds that an access to a package has ended (SWR-APP-144).'] },
    { id: 'aEnded', kind: 'screen', x: 1110, below: 'aSync', gap: 56, w: 430, title: 'Dialog: "Din åtkomst till Körkort B har upphört."', text: ['"OK" closes it. Home then shows the free tier or the reason.'], ux: 'plain', ids: 'SWR-APP-144' },

    { id: 'dReach', kind: 'decision', cx: 560, y: (N) => promptsTop(N) + 64, w: 250, h: 124, html: 'Can an answer<br>reach the API?' },
    { id: 'pStart', kind: 'step', x: 109, alignMid: 'dReach', w: 300, text: ['The app starts, or comes back after 30 minutes or more in the background.'] },
    { id: 'dBreak', kind: 'decision', cx: 870, alignMid: 'dReach', w: 260, h: 124, html: '14 days or more<br>since the last use?' },
    { id: 'dSurvey', kind: 'decision', cx: 1180, alignMid: 'dReach', w: 260, h: 124, html: 'A survey that<br>has not shown?' },
    { id: 'pNone', kind: 'step', x: 1372, alignMid: 'dSurvey', w: 172, text: ['No question at this start.'] },
    { id: 'pNo', kind: 'step', x: 425, below: 'dReach', gap: 56, w: 270, text: ['No question: nobody is signed in, there is no server, or the study on the phone is another account\'s.'] },
    { id: 's23', kind: 'screen', x: 720, below: 'dBreak', gap: 56, w: 300, title: 'S23 "Välkommen tillbaka!"', text: ['"Varför tog du ett uppehåll?" One or more of five reasons, and "Berätta gärna mer (valfritt)". Or "Hoppa över".'], ux: 'plain', ids: 'SWR-APP-121, D-002' },
    { id: 's22', kind: 'screen', x: 1030, below: 'dSurvey', gap: 56, w: 300, title: 'S22 "En kort enkät"', text: ['Once, at the first start after it arrives: its questions, which may stay empty. Or "Hoppa över enkäten".'], ux: 'plain', ids: 'SWR-APP-120, D-040' },
    { id: 'pSent', kind: 'step', x: 720, below: ['s23', 's22'], gap: 64, w: 610, text: ['The answers wait on the phone and go to the API when it can be reached: "Tack för ditt svar! Det skickas när appen är ansluten."'] },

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
