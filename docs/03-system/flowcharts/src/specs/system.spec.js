// The whole system as it runs today: the subsystems of ADR-001 that exist and the services
// outside them, drawn from the code (apps/learner, services/api, packages, content).
const COL = [60, 280, 500, 720, 940]; // the API's modules, and the app's clients above them
const CW = 200;
const AIX = 1220, AIW = 360; // the AI and ADM column
const FX = (i) => 60 + i * 192; // the app's functions
const FW = 172;
const KW = 346; // the steps of the content
const bottom = (N, ids) => Math.max(...ids.map((k) => N[k].y + N[k].h));
const clients = ['cSignIn', 'cSync', 'cUpdate', 'cPurchase', 'cReports', 'cCoach'];
const modules = ['mSignIn', 'mSync', 'mContent', 'mAccess', 'mReports', 'mGate'];
const services = ['xMail', 'xDb', 'xMollie', 'xCockpit', 'xBedrock'];
const content = ['kContent', 'kBuild', 'kPublish'];
const fns = ['fBook', 'fPractice', 'fExam', 'fSigns', 'fProgress', 'fCoach', 'fAccess', 'fSettings'];
window.SPEC = {
  id: 'system',
  name: 'The whole system',
  title: 'The whole system',
  subtitle: 'The parts of the pilot that run today (ADR-001) and the services outside them: what each part does and how the parts talk. The API runs on Scaleway in Paris (ADR-003). Each part of the app links to its own chart. Drawn from the code as it is today (apps/learner, services/api, packages and content). The web pages of the purchase (WEB) are not built yet, and the README of the flowcharts lists what the system still lacks.',
  nodes: [
    // APP: the way in, and the functions from Home.
    { id: 'learner', kind: 'start', x: 60, y: 102, w: 160, h: 56, title: 'A learner opens the app' },
    { id: 'firstStart', kind: 'subsystem', x: 260, y: 60, w: 240, h: 140, title: 'Welcome tour', text: ['S29, S30: the launch screen and the welcome tour'], ux: 'designed', link: '01-welcome-tour/flowchart.drawio.svg' },
    { id: 'signIn', kind: 'subsystem', x: 540, y: 60, w: 240, h: 140, title: 'Sign-in', text: ['S02 to S04: the email address, the terms and the code'], ux: 'designed', link: '02-sign-in/flowchart.drawio.svg' },
    { id: 'newLearner', kind: 'subsystem', x: 920, y: 60, w: 240, h: 140, title: 'Getting to know a new learner', text: ['S31: a welcome, five optional questions and an end'], ux: 'designed', link: '03-new-learner/flowchart.drawio.svg' },
    { id: 'home', kind: 'subsystem', x: 1200, y: 60, w: 380, h: 140, title: 'Home', text: ['S01, where the learner starts to study, and the questions at the start, S22 and S23, still test versions'], ux: 'designed', link: '04-home/flowchart.drawio.svg' },

    { id: 'fBook', kind: 'subsystem', x: FX(0), y: (N) => N.home.y + N.home.h + 110, w: FW, h: 140, title: 'Teorikunskap', text: ['S39 to S41'], ux: 'designed', link: '04-home/book.drawio.svg' },
    { id: 'fPractice', kind: 'subsystem', x: FX(1), alignTop: 'fBook', w: FW, h: 140, title: 'Practice', text: ['S43, S07 to S10, S20, S44'], ux: 'designed', link: '05-practice/flowchart.drawio.svg' },
    { id: 'fExam', kind: 'subsystem', x: FX(2), alignTop: 'fBook', w: FW, h: 140, title: 'Exam', text: ['S33, S11 to S15'], ux: 'designed', link: '06-exam/flowchart.drawio.svg' },
    { id: 'fSigns', kind: 'subsystem', x: FX(3), alignTop: 'fBook', w: FW, h: 140, title: 'Road signs', text: ['S18, S46, S47, S19, S44'], ux: 'designed', link: '07-road-signs/flowchart.drawio.svg' },
    { id: 'fProgress', kind: 'subsystem', x: FX(4), alignTop: 'fBook', w: FW, h: 140, title: 'Progress', text: ['S16, S21, S48'], ux: 'designed', link: '08-progress/flowchart.drawio.svg' },
    { id: 'fCoach', kind: 'subsystem', x: FX(5), alignTop: 'fBook', w: FW, h: 140, title: 'Coach', text: ['S17. Off until its gate'], ux: 'designed', link: '09-coach/flowchart.drawio.svg' },
    { id: 'fAccess', kind: 'subsystem', x: FX(6), alignTop: 'fBook', w: FW, h: 140, title: 'Locks and premium', text: ['C52, C53, S28. Payments are off'], ux: 'plain', link: '10-access-and-purchase/flowchart.drawio.svg' },
    { id: 'fSettings', kind: 'subsystem', x: FX(7), alignTop: 'fBook', w: FW, h: 140, title: 'Settings', text: ['S24 to S27'], ux: 'plain', link: '11-settings/flowchart.drawio.svg' },

    // APP: what every function stands on.
    { id: 'store', kind: 'step', x: 60, y: (N) => bottom(N, fns) + 40, w: 1080, title: 'The local store on the phone (SQLite)', text: ['Every function reads and writes it, also offline, since all study logic runs on the phone (ADR-001): the content releases with their moments and lessons, the answers and the answers of the checks, the exams and the settings, kept apart for each account (packages/local-store).'] },
    { id: 'voice', kind: 'step', x: 1160, alignTop: 'store', w: 420, title: 'Read-aloud', text: ['The phone\'s own voices for Swedish, English and Arabic (ADR-006).'] },
    { id: 'cSignIn', kind: 'step', x: COL[0], y: (N) => bottom(N, ['store', 'voice']) + 30, w: CW, title: 'The sign-in client', text: ['The codes, the session and the change of address'] },
    { id: 'cSync', kind: 'step', x: COL[1], alignTop: 'cSignIn', w: CW, title: 'The sync client', text: ['At the start, on return and while open (SWR-APP-086, SWR-APP-087)'] },
    { id: 'cUpdate', kind: 'step', x: COL[2], alignTop: 'cSignIn', w: CW, title: 'The update client', text: ['A new version at each start, with the content inside (SWR-APP-146 to SWR-APP-149)'] },
    { id: 'cPurchase', kind: 'step', x: COL[3], alignTop: 'cSignIn', w: CW, title: 'The purchase client', text: ['Asks for a checkout token, which the API refuses while payments are off'] },
    { id: 'cReports', kind: 'step', x: COL[4], alignTop: 'cSignIn', w: CW, title: 'The reports client', text: ['Error reports, test results, surveys, session events and crashes'] },
    { id: 'cCoach', kind: 'step', x: AIX, alignTop: 'cSignIn', w: AIW, title: 'The coach client', text: ['The learner\'s question about the question on the screen, and the answer'] },

    // API and AI.
    { id: 'mSignIn', kind: 'step', x: COL[0], y: (N) => bottom(N, clients) + 128, w: CW, title: 'Sign-in and accounts', text: ['Codes of 6 digits by email (SWR-API-009), sessions, the change of address and the invitations'] },
    { id: 'mSync', kind: 'step', x: COL[1], alignTop: 'mSignIn', w: CW, title: 'Sync', text: ['The answers, the exams, the study days and the settings between the learner\'s phones (SWR-API-068)'] },
    { id: 'mContent', kind: 'step', x: COL[2], alignTop: 'mSignIn', w: CW, title: 'Content and updates', text: ['The catalogue, the content releases (WP-086) and the app\'s updates by the Expo Updates protocol (ADR-010)'] },
    { id: 'mAccess', kind: 'step', x: COL[3], alignTop: 'mSignIn', w: CW, title: 'Access and purchase', text: ['Entitlements, the price table (SWR-API-033), checkout tokens and orders. Payments are off: no Mollie keys'] },
    { id: 'mReports', kind: 'step', x: COL[4], alignTop: 'mSignIn', w: CW, title: 'Reports and measures', text: ['Error reports and test results (WP-023), surveys, session events and crashes, and the daily metrics (SWR-API-069)'] },
    { id: 'mGate', kind: 'step', x: AIX, alignTop: 'mSignIn', w: AIW, title: 'The coach gateway', text: ['Grounds the answer in the question, keeps the safety rules, the daily limit and the monthly cap (packages/coach). The running API keeps it off until the gate.'] },

    // The services outside.
    { id: 'xMail', kind: 'external', x: COL[0], y: (N) => bottom(N, modules) + 90, w: CW, title: 'Scaleway Transactional Email', text: ['The codes, the notice of a new address and the coach\'s cost alert'] },
    { id: 'xDb', kind: 'external', x: COL[1], alignTop: 'xMail', w: CW, title: 'Scaleway Managed PostgreSQL in Paris', text: ['Accounts, entitlements, orders, the synced data, the updates and the reports'] },
    { id: 'xMollie', kind: 'external', x: 680, alignTop: 'xMail', w: 180, title: 'Mollie', text: ['The hosted payment and its webhook, in test mode. Off: no keys'] },
    { id: 'xCockpit', kind: 'external', x: COL[4], alignTop: 'xMail', w: CW, title: 'Scaleway Cockpit', text: ['The API\'s logs and metrics'] },
    { id: 'xBedrock', kind: 'external', x: AIX, alignTop: 'xMail', w: AIW, title: 'Amazon Bedrock in Paris (eu-west-3)', text: ['The model Claude Haiku 5.5 (ADR-005). Not called until the gate'] },

    // CMS and ADM.
    { id: 'kContent', kind: 'step', x: 60, y: (N) => bottom(N, services) + 114, w: KW, title: 'content/', text: ['The questions, the road signs and the SVG images (ADR-011), reviewed in pull requests'] },
    { id: 'kBuild', kind: 'step', x: 60 + KW + 20, alignTop: 'kContent', w: KW, title: 'The content build', text: ['The schema and the checks in CI (packages/content-schema)'] },
    { id: 'kPublish', kind: 'step', x: 60 + 2 * (KW + 20), alignTop: 'kContent', w: 1140 - (60 + 2 * (KW + 20)), title: 'Publish an update', text: ['Only CI and the PO may publish (ADR-010)'] },

    { id: 'aRoutes', kind: 'step', x: AIX, alignTop: 'kContent', w: AIW, title: 'The admin routes of the API', text: ['/api/admin with a staff session: invitations, entitlements, prices, error reports, surveys, metrics, the coach\'s limits and the updates'] },
    { id: 'aScripts', kind: 'step', x: AIX, below: 'aRoutes', gap: 20, w: AIW, title: 'Staff scripts on the server', text: ['add-staff, migrate, daily-metrics, coach-retention and crash-retention'] },
  ],
  groups: [
    { id: 'gApp', label: 'APP, the learner app on the phone (Expo, React Native, ADR-002)', x: 40, x2: 1600, top: (N) => N.firstStart.y - 96, bottom: (N) => bottom(N, clients) + 20 },
    { id: 'gApi', label: 'API, the server', x: 40, x2: 1160, top: (N) => N.mSignIn.y - 44, bottom: (N) => bottom(N, modules.slice(0, 5)) + 20 },
    { id: 'gAi', label: 'AI, the coach', x: 1200, x2: 1600, top: (N) => N.mGate.y - 44, bottom: (N) => N.mGate.y + N.mGate.h + 20 },
    { id: 'gCms', label: 'CMS, the content', x: 40, x2: 1160, top: (N) => N.kContent.y - 44, bottom: (N) => bottom(N, content) + 20 },
    { id: 'gAdm', label: 'ADM, the staff\'s tools', x: 1200, x2: 1600, top: (N) => N.aRoutes.y - 44, bottom: (N) => N.aScripts.y + N.aScripts.h + 20 },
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

    { from: 'mSignIn', fs: 'b', to: 'xMail', ts: 't', style: 'data' },
    { from: 'gApi', fs: 'b', to: 'xDb', ts: 't', straight: true, style: 'data', label: { text: 'All the modules' } },
    { from: 'mAccess', fs: 'b', to: 'xMollie', ts: 't', ta: 80 / 180, straight: true, style: 'data' },
    { from: 'gApi', fs: 'b', to: 'xCockpit', ts: 't', straight: true, style: 'data' },
    { from: 'mGate', fs: 'b', to: 'xBedrock', ts: 't', ta: 0.15, straight: true, style: 'data' },

    { from: 'kContent', fs: 'r', to: 'kBuild', ts: 'l', straight: true },
    { from: 'kBuild', fs: 'r', to: 'kPublish', ts: 'l', straight: true },
    { from: 'kPublish', fs: 't', fa: 0.12, to: 'mContent', ts: 'b', ta: 0.45, style: 'data', via: [{ y: (N) => N.kContent.y - 79 }] },
    { from: 'aRoutes', fs: 'l', fa: 0.3, to: 'gApi', ts: 'r', ta: 0.85, via: [{ x: 1180 }], style: 'data' },
  ],
};
