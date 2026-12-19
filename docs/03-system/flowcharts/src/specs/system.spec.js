// The whole system: the six subsystems of ADR-001 and the services outside them, drawn from the
// code (apps/learner, services/api, packages, content) and from the UX specification.
const COL = [60, 280, 500, 720, 940]; // the API's modules, and the app's clients above them
const CW = 200;
const AIX = 1220, AIW = 360; // the AI and ADM column
const FX = (i) => 60 + i * 220; // the app's functions
const bottom = (N, ids) => Math.max(...ids.map((k) => N[k].y + N[k].h));
const clients = ['cSignIn', 'cSync', 'cUpdate', 'cPurchase', 'cReports', 'cCoach'];
const modules = ['mSignIn', 'mSync', 'mContent', 'mAccess', 'mReports'];
const services = ['xMail', 'xDb', 'xMollie', 'xCockpit', 'xBedrock'];
const fns = ['fPractice', 'fExam', 'fSigns', 'fProgress', 'fCoach', 'fAccess', 'fSettings'];
window.SPEC = {
  id: 'system',
  name: 'The whole system',
  title: 'The whole system',
  subtitle: 'The six subsystems of the pilot (ADR-001) and the services outside them: what each part does, how the parts talk, what is built and what is missing. The API runs on Scaleway in Paris (ADR-003). Each part of the app links to its own chart. "n of m built" counts the subsystem\'s pilot requirements that are implemented or verified. Drawn from the code (apps/learner, services/api, packages and content) and from the UX specification.',
  nodes: [
    // APP: the way in, and the functions from Home.
    { id: 'learner', kind: 'start', x: 60, y: 102, w: 160, h: 56, title: 'A learner opens the app' },
    { id: 'firstStart', kind: 'subsystem', x: 260, y: 60, w: 240, h: 140, title: 'First start', text: ['S29, S30: the launch screen and the welcome tour'], code: 'built', ux: 'designed', link: '01-first-start/flowchart.drawio.svg' },
    { id: 'signIn', kind: 'subsystem', x: 540, y: 60, w: 240, h: 140, title: 'Sign-in', text: ['S02 to S04. S05, the restore, is not built (WP-059)'], code: 'partly', ux: 'designed', link: 'sign-in.drawio.svg' },
    { id: 'newLearner', kind: 'subsystem', x: 920, y: 60, w: 240, h: 140, title: 'Getting to know a new learner', text: ['S31. The answers stay on the phone (WP-095)'], code: 'partly', ux: 'designed', link: 'new-learner.drawio.svg' },
    { id: 'home', kind: 'subsystem', x: 1200, y: 60, w: 380, h: 140, title: 'Home', text: ['S01, S22, S23. Not yet built from the learner\'s answers (SWR-APP-158)'], code: 'partly', ux: 'described', link: 'home.drawio.svg' },

    { id: 'fPractice', kind: 'subsystem', x: FX(0), y: (N) => N.home.y + N.home.h + 110, w: CW, h: 140, title: 'Practice', text: ['S06 to S10, S20. No Somali audio yet (WP-031)'], code: 'partly', ux: 'described', link: 'practice.drawio.svg' },
    { id: 'fExam', kind: 'subsystem', x: FX(1), alignTop: 'fPractice', w: CW, h: 140, title: 'Exam', text: ['S11 to S15'], code: 'built', ux: 'described', link: 'exam.drawio.svg' },
    { id: 'fSigns', kind: 'subsystem', x: FX(2), alignTop: 'fPractice', w: CW, h: 140, title: 'Road signs', text: ['S18, S19. No sign detail or search'], code: 'partly', ux: 'described', link: 'road-signs.drawio.svg' },
    { id: 'fProgress', kind: 'subsystem', x: FX(3), alignTop: 'fPractice', w: CW, h: 140, title: 'Progress', text: ['S16, S21'], code: 'built', ux: 'described', link: 'progress.drawio.svg' },
    { id: 'fCoach', kind: 'subsystem', x: FX(4), alignTop: 'fPractice', w: CW, h: 140, title: 'Coach', text: ['S17. Off until the gate'], code: 'built', ux: 'described', link: 'coach.drawio.svg' },
    { id: 'fAccess', kind: 'subsystem', x: FX(5), alignTop: 'fPractice', w: CW, h: 140, title: 'Access and purchase', text: ['S28. Payments are off'], code: 'partly', ux: 'described', link: 'access-and-purchase.drawio.svg' },
    { id: 'fSettings', kind: 'subsystem', x: FX(6), alignTop: 'fPractice', w: CW, h: 140, title: 'Settings', text: ['S24 to S27. No appearance'], code: 'partly', ux: 'described', link: 'settings.drawio.svg' },

    // APP: what every function stands on.
    { id: 'store', kind: 'step', x: 60, y: (N) => bottom(N, fns) + 40, w: 1080, title: 'The local store on the phone (SQLite)', text: ['Every function reads and writes it, also offline, since all study logic runs on the phone (ADR-001): the content releases, the answers, the exams and the settings, kept apart for each account (packages/local-store).'] },
    { id: 'voice', kind: 'step', x: 1160, alignTop: 'store', w: 420, title: 'Read-aloud', text: ['The phone\'s own voices for Swedish, English and Arabic (ADR-006). Somali audio is not built (SWR-APP-066, WP-031).'] },
    { id: 'cSignIn', kind: 'step', x: COL[0], y: (N) => bottom(N, ['store', 'voice']) + 30, w: CW, title: 'The sign-in client', text: ['The codes, the session and the change of address'] },
    { id: 'cSync', kind: 'step', x: COL[1], alignTop: 'cSignIn', w: CW, title: 'The sync client', text: ['At the start, on return and while open (SWR-APP-086, SWR-APP-087)'] },
    { id: 'cUpdate', kind: 'step', x: COL[2], alignTop: 'cSignIn', w: CW, title: 'The update client', text: ['A new version at each start, with the content inside (SWR-APP-146 to SWR-APP-149)'] },
    { id: 'cPurchase', kind: 'step', x: COL[3], alignTop: 'cSignIn', w: CW, title: 'The purchase client', text: ['The checkout token for the web checkout'] },
    { id: 'cReports', kind: 'step', x: COL[4], alignTop: 'cSignIn', w: CW, title: 'The reports client', text: ['Error reports, test results, surveys, session events and crashes'] },
    { id: 'cCoach', kind: 'step', x: AIX, alignTop: 'cSignIn', w: AIW, title: 'The coach client', text: ['The learner\'s question about the question on the screen, and the answer'] },

    // API and AI.
    { id: 'mSignIn', kind: 'step', x: COL[0], y: (N) => bottom(N, clients) + 128, w: CW, title: 'Sign-in and accounts', text: ['Codes of 6 digits by email (SWR-API-009), sessions, the change of address and the invitations'] },
    { id: 'mSync', kind: 'step', x: COL[1], alignTop: 'mSignIn', w: CW, title: 'Sync', text: ['The answers, the exams, the study days and the settings between the learner\'s phones (SWR-API-068). Not yet the answers of S31 (SWR-API-106, WP-095)'] },
    { id: 'mContent', kind: 'step', x: COL[2], alignTop: 'mSignIn', w: CW, title: 'Content and updates', text: ['The catalogue, the content releases (WP-086) and the app\'s updates by the Expo Updates protocol (ADR-010)'] },
    { id: 'mAccess', kind: 'step', x: COL[3], alignTop: 'mSignIn', w: CW, title: 'Access and purchase', text: ['Entitlements, the price table (SWR-API-033), checkout tokens and orders. Payments are off: no Mollie keys (WP-028)'] },
    { id: 'mReports', kind: 'step', x: COL[4], alignTop: 'mSignIn', w: CW, title: 'Reports and measures', text: ['Error reports and test results (WP-023), surveys (WP-035), session events and crashes (WP-034), and the daily metrics (SWR-API-069)'] },
    { id: 'mGate', kind: 'step', x: AIX, alignTop: 'mSignIn', w: AIW, title: 'The coach gateway', text: ['Grounds the answer in the question, keeps the safety rules, the daily limit and the monthly cap (packages/coach). The running API keeps it off until the gate.'] },
    { id: 'mEval', kind: 'step', x: AIX + 100, below: 'mGate', gap: 24, w: AIW - 100, code: 'missing', title: 'The quality and safety gate', text: ['The evaluation sets and their run in CI (SWR-AI-015 to SWR-AI-021, WP-016, WP-021)'] },

    // The services outside.
    { id: 'xMail', kind: 'external', x: COL[0], y: (N) => bottom(N, [...modules, 'mEval']) + 90, w: CW, title: 'Scaleway Transactional Email', text: ['The codes, the notice of a new address and the coach\'s cost alert'] },
    { id: 'xDb', kind: 'external', x: COL[1], alignTop: 'xMail', w: CW, title: 'Scaleway Managed PostgreSQL in Paris', text: ['Accounts, entitlements, orders, the synced data, the updates and the reports'] },
    { id: 'xMollie', kind: 'external', x: 680, alignTop: 'xMail', w: 180, title: 'Mollie, in test mode', text: ['The hosted payment and its webhook. Off: no keys'] },
    { id: 'xCockpit', kind: 'external', x: COL[4], alignTop: 'xMail', w: CW, title: 'Scaleway Cockpit', text: ['The API\'s logs and metrics'] },
    { id: 'xBedrock', kind: 'external', x: AIX, alignTop: 'xMail', w: AIW, title: 'Amazon Bedrock in Paris (eu-west-3)', text: ['The model Claude Haiku 5.5 (ADR-005). Not called until the gate'] },

    // CMS, WEB and ADM.
    { id: 'kContent', kind: 'step', x: 60, y: (N) => bottom(N, services) + 114, w: 170, title: 'content/', text: ['The questions, the road signs and the SVG images (ADR-011), reviewed in pull requests'] },
    { id: 'kBuild', kind: 'step', x: 250, alignTop: 'kContent', w: 170, title: 'The content build', text: ['The schema and the checks in CI (packages/content-schema)'] },
    { id: 'kPublish', kind: 'step', x: 440, alignTop: 'kContent', w: 180, title: 'Publish an update', text: ['Only CI and the PO may publish (ADR-010)'] },
    { id: 'kMissing', kind: 'step', x: 60, below: ['kContent', 'kBuild', 'kPublish'], gap: 24, w: 560, code: 'missing', title: 'Not built yet', items: ['The car B question bank (SWR-CMS-052, WP-049), after the logic (D-119)', 'The car B free tier (SWR-CMS-054, WP-089)', 'Somali audio (SWR-CMS-016 to SWR-CMS-020, WP-031)', 'The pilot package, its release approval and the checks on every pull request (SWR-CMS-030, SWR-CMS-035, SWR-CMS-037)', 'Withdrawing a question (SWR-CMS-034)'] },

    { id: 'w01', kind: 'screen', x: 680, alignTop: 'kContent', w: 240, title: 'W01 Checkout', text: ['The packages and periods with their prices. Makes the order at the API and sends the browser to Mollie (SWR-WEB-001 to SWR-WEB-005)'], code: 'missing', ux: 'described', ids: 'WP-030' },
    { id: 'w02', kind: 'screen', x: 940, alignTop: 'kContent', w: 200, title: 'W02 Payment result', text: ['After the payment: the access is ready in the app (SWR-WEB-006)'], code: 'missing', ux: 'described', ids: 'WP-030' },
    { id: 'w03', kind: 'screen', x: 680, below: ['w01', 'w02'], gap: 20, w: 240, title: 'W03 Privacy notice and terms', text: ['SWR-WEB-014'], code: 'missing', ux: 'described', ids: 'WP-029' },
    { id: 'w04', kind: 'screen', x: 940, alignTop: 'w03', w: 200, title: 'W04 Open-source notices', text: ['SWR-WEB-020'], code: 'missing', ux: 'described', ids: 'WP-029' },

    { id: 'aRoutes', kind: 'step', x: AIX, alignTop: 'kContent', w: AIW, title: 'The admin routes of the API', text: ['/api/admin with a staff session: invitations, entitlements, prices, error reports, surveys, metrics, the coach\'s limits and the updates'] },
    { id: 'aScripts', kind: 'step', x: AIX, below: 'aRoutes', gap: 20, w: AIW, title: 'Staff scripts on the server', text: ['add-staff, migrate, daily-metrics, coach-retention and crash-retention'] },
    { id: 'aMissing', kind: 'step', x: AIX, below: 'aScripts', gap: 20, w: AIW, code: 'missing', title: 'Not built yet', items: ['The pilot exit report (SWR-ADM-012, SWR-API-071, WP-035)', 'Two-factor authentication and an access log for the staff (SWR-API-088, SWR-API-089, WP-036)'] },

    // At the launch.
    { id: 'lEid', kind: 'step', x: 60, y: (N) => bottom(N, ['kMissing', 'w03', 'w04', 'aMissing']) + 108, w: 250, code: 'launch', title: 'BankID and other eIDs', text: ['Through the broker Idura Verify (ADR-004)'] },
    { id: 'lIap', kind: 'step', x: 330, alignTop: 'lEid', w: 250, code: 'launch', title: 'In-app purchases and notifications', text: ['ADR-009'] },
    { id: 'lPayload', kind: 'step', x: 600, alignTop: 'lEid', w: 250, code: 'launch', title: 'A web tool for the content', text: ['Payload CMS 3 (ADR-008)'] },
    { id: 'lKlarna', kind: 'step', x: 870, alignTop: 'lEid', w: 270, code: 'launch', title: 'Klarna in the checkout', text: ['WP-050, D-127'] },
    { id: 'gLag', kind: 'gap', x: AIX, alignTop: 'lEid', dy: -44, w: AIW, title: 'The status lags the code', text: ['SWR-APP-154 to SWR-APP-156, SWR-API-009 and SWR-API-107 have code and tests, but their status still says approved, so the counts leave them out.'] },
  ],
  groups: [
    { id: 'gApp', label: 'APP, the learner app on the phone (Expo, React Native, ADR-002): 101 of 113 built', x: 40, x2: 1600, top: (N) => N.firstStart.y - 96, bottom: (N) => bottom(N, clients) + 20 },
    { id: 'gApi', label: 'API: 40 of 55 built', x: 40, x2: 1160, top: (N) => N.mSignIn.y - 44, bottom: (N) => bottom(N, modules) + 20 },
    { id: 'gAi', label: 'AI, the coach: 19 of 26 built', x: 1200, x2: 1600, top: (N) => N.mGate.y - 44, bottom: (N) => N.mEval.y + N.mEval.h + 20 },
    { id: 'gCms', label: 'CMS, the content: 28 of 39 built', x: 40, x2: 640, top: (N) => N.kContent.y - 44, bottom: (N) => N.kMissing.y + N.kMissing.h + 20 },
    { id: 'gWeb', label: 'WEB: 0 of 12 built', x: 660, x2: 1160, top: (N) => N.w01.y - 44, bottom: (N) => N.kMissing.y + N.kMissing.h + 20 },
    { id: 'gAdm', label: 'ADM, the staff\'s tools: 15 of 16 built', x: 1200, x2: 1600, top: (N) => N.aRoutes.y - 44, bottom: (N) => Math.max(N.kMissing.y + N.kMissing.h, N.aMissing.y + N.aMissing.h) + 20 },
    { id: 'gLaunch', label: 'At the launch, not in the pilot', x: 40, x2: 1160, top: (N) => N.lEid.y - 44, bottom: (N) => bottom(N, ['lEid', 'lIap', 'lPayload', 'lKlarna']) + 20 },
  ],
  edges: [
    { from: 'learner', fs: 'r', to: 'firstStart', ts: 'l' },
    { from: 'firstStart', fs: 'r', to: 'signIn', ts: 'l' },
    { from: 'signIn', fs: 'r', to: 'newLearner', ts: 'l', label: { text: 'A new account' } },
    { from: 'newLearner', fs: 'r', to: 'home', ts: 'l' },
    { from: 'signIn', fs: 't', fa: 0.7, to: 'home', ts: 't', ta: 0.3, via: [{ y: (N) => N.signIn.y - 36 }], label: { text: 'An account seen before', seg: 1, t: 0.5 } },
    { from: 'signIn', fs: 'b', fa: 0.7, to: 'home', ts: 'b', ta: 0.15, style: 'green', via: [{ y: (N) => N.signIn.y + N.signIn.h + 34 }], label: { text: 'Prova gratis utan konto', kind: 'green', seg: 1, t: 0.5 } },
    ...fns.map((f) => ({ from: 'home', fs: 'b', to: f, ts: 't', via: [{ y: (N) => N.home.y + N.home.h + 72 }] })),

    { from: 'cSignIn', fs: 'b', fa: 0.85, to: 'mSignIn', ts: 't', ta: 0.85, style: 'data' },
    { from: 'cSync', fs: 'b', fa: 0.85, to: 'mSync', ts: 't', ta: 0.85, style: 'data' },
    { from: 'cUpdate', fs: 'b', fa: 0.85, to: 'mContent', ts: 't', ta: 0.85, style: 'data' },
    { from: 'cPurchase', fs: 'b', fa: 0.85, to: 'mAccess', ts: 't', ta: 0.85, style: 'data' },
    { from: 'cReports', fs: 'b', fa: 0.85, to: 'mReports', ts: 't', ta: 0.85, style: 'data' },
    { from: 'cCoach', fs: 'b', fa: 0.75, to: 'mGate', ts: 't', ta: 0.75, style: 'data' },
    { from: 'mEval', fs: 't', to: 'mGate', ts: 'b', ta: (AIW - 130) / AIW, straight: true, style: 'missing' },

    { from: 'mSignIn', fs: 'b', to: 'xMail', ts: 't', style: 'data' },
    { from: 'gApi', fs: 'b', to: 'xDb', ts: 't', straight: true, style: 'data', label: { text: 'All the modules' } },
    { from: 'mAccess', fs: 'b', to: 'xMollie', ts: 't', ta: 80 / 180, straight: true, style: 'data' },
    { from: 'gApi', fs: 'b', to: 'xCockpit', ts: 't', straight: true, style: 'data' },
    { from: 'mGate', fs: 'b', to: 'xBedrock', ts: 't', ta: 0.15, straight: true, style: 'data' },

    { from: 'kContent', fs: 'r', to: 'kBuild', ts: 'l', straight: true },
    { from: 'kBuild', fs: 'r', to: 'kPublish', ts: 'l', straight: true },
    { from: 'kPublish', fs: 't', to: 'mContent', ts: 'b', ta: 0.15, straight: true, style: 'data' },
    { from: 'w01', fs: 't', to: 'xMollie', ts: 'b', ta: 165 / 180, straight: true, style: 'missing' },
    { from: 'w01', fs: 't', to: 'mAccess', ts: 'b', ta: 0.925, straight: true, style: 'missing' },
    { from: 'aRoutes', fs: 'l', fa: 0.3, to: 'gApi', ts: 'r', ta: 0.85, via: [{ x: 1180 }], style: 'data' },
  ],
};
