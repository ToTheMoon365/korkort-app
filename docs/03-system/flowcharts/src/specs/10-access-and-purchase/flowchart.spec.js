// Locks, the free version and Hela vägen: access/, purchase/LastDaysPrompt.tsx and sync/SyncProvider.tsx in the
// learner app; UX C52, C53 and C63. The offer and the purchase (S28, S49) have a chart of their own, purchase.spec.js.
const LX = 60, LW = 360; // the ways out of a lock, and the notes
const MX = 580, MW = 480; // the main way
const RX = 1160, RW = 420; // the popups that come by themselves on Home
window.SPEC = {
  id: 'access-and-purchase',
  name: 'Locks, the free version and Hela vägen',
  title: 'Locks, the free version and Hela vägen (C52, C53, C63)',
  subtitle: 'What a lock says, what the free version holds and when it is used up, and what the app says when the access is about to end. Drawn from the learner app (access/ and purchase/) as it is today, with the IDs of the UX specification. The offer and the purchase (S28, S49) have a flowchart of their own.',
  nodes: [
    { id: 'e1', kind: 'connector', cx: MX + MW / 2, y: 0, w: MW, title: 'A press on a lock: Home, S32, S39, S43, S33, S14, S18, S16 or the coach', link: '../04-home/flowchart.drawio.svg' },
    { id: 'e2', kind: 'step', x: LX, alignTop: 'e1', w: 290, title: 'What is free is used up', text: ['Every free question has an answer, the free exam is submitted, or the coach has answered the last question of the day (SWR-APP-264).'] },
    { id: 'e4', kind: 'connector', x: RX, alignTop: 'e1', w: RW, title: 'Home (S01) without Hela vägen', link: '../04-home/flowchart.drawio.svg' },

    { id: 'c52', kind: 'screen', x: MX, below: ['e1', 'e2'], gap: 64, w: MW, title: 'C52 The popup of a lock', text: ['The same sheet over the page for every lock, in the colour of its part (SWR-APP-262).'], items: ['What the learner gets, in one line, and one short row under it: "Alla 304 frågor" and "Du får förklaringen till varje svar."', 'The free version and Hela vägen side by side, in the numbers of the release: "Gratis 5 frågor" and "Hela vägen 304 frågor" (SWR-APP-263)', 'Framsteg and the coach need only an account: "Framsteg kräver ett konto"', 'Used up: "Gratisfrågorna är slut", "Gratisprovet är gjort" or "Dagens frågor är slut"'], ux: 'designed', ids: 'SWR-APP-262 to SWR-APP-264, D-193, D-204' },
    { id: 'stay', kind: 'step', x: LX, alignTop: 'c52', dy: 26, w: LW, text: ['The popup closes, and the page stays.'] },
    { id: 'again', kind: 'step', x: LX, below: 'stay', gap: 66, w: LW, text: ['The same free questions, or the same free exam, once more. They stay free. A popup that comes by itself, after the last free question, has "Inte nu" here.'] },
    { id: 'c53', kind: 'screen', x: RX, alignTop: 'c52', w: RW, title: 'C53 The popup of the free version', text: ['Once without an account, "Du provar Teoriproffs gratis", and once for each account, "Du har gratisversionen" (SWR-APP-265).'], items: ['"Du får en provsmak av varje del:" the free questions, exam, moments and road signs, and with an account the coach', '"Fortsätt" closes it'], ux: 'designed', ids: 'SWR-APP-265, D-193' },

    { id: 'dOpens', kind: 'decision', cx: MX + MW / 2, below: ['c52', 'c53'], gap: 72, w: 290, h: 120, html: 'What opens<br>it?' },
    { id: 'toSignIn', kind: 'connector', x: LX, alignMid: 'dOpens', w: LW, title: 'Sign-in, and then what was locked, after the first sync (SWR-APP-152)', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'nAccess', kind: 'note', x: LX, below: 'toSignIn', gap: 34, w: LW, text: ['Only an entitlement that the API returns opens the package, in every build (SWR-APP-100, D-191). Without one, the learner has the free version. In the pilot, an invitation gives the tester car B (SWR-API-013).'] },
    { id: 'nTest', kind: 'note', x: LX, below: 'nAccess', gap: 26, w: LW, text: ['A development build without the API\'s address has a test server. There, haidar@test.se, saif@test.se and test_tp@test.se have Hela vägen, and every other address the free version (SWR-APP-269, D-191). A purchase there costs nothing (SWR-APP-315). A release has no test server.'] },

    { id: 'e5', kind: 'connector', x: RX, below: 'dOpens', gap: 24, w: RW, title: 'Home (S01) with Hela vägen, when seven days or fewer are left', link: '../04-home/flowchart.drawio.svg' },
    { id: 'c63', kind: 'screen', x: RX, below: 'e5', gap: 56, w: RW, title: 'C63 The popup of the last seven days', text: ['Once for each last day. More time says it once more before its own end.'], items: ['"7 dagar kvar av Hela vägen", or "Hela vägen tar slut idag"', '"Dina framsteg är kvar också efteråt.", with the last day, and that nothing renews', '"Inte nu" closes it. Before the launch it has only "OK"'], ux: 'designed', ids: 'SWR-APP-108, D-204' },
    { id: 's28', kind: 'connector', cx: MX + MW / 2, alignMid: 'c63', w: 360, title: 'S28 Hela vägen: the offer and the purchase, with or without an account', link: 'purchase.drawio.svg' },
    { id: 'ended', kind: 'state', x: MX, below: 's28', gap: 92, w: MW, title: '"Hela vägen har tagit slut"', text: ['When a sync finds that the access has ended, a sheet over the page says so once (SWR-APP-144). "OK" closes it. The answers and the progress stay, and the learner has the free version.'] },
  ],
  edges: [
    { from: 'e1', fs: 'b', to: 'c52', ts: 't', straight: true },
    { from: 'e2', fs: 'b', to: 'c52', ts: 't', ta: 0.08, via: [{ y: (N) => N.c52.y - 30 }], label: { text: 'By itself, or at the next try', seg: 1, t: 0.4 } },
    { from: 'e4', fs: 'b', to: 'c53', ts: 't' },
    { from: 'c52', fs: 'l', to: 'stay', ts: 'r', straight: true, label: { text: 'Inte nu', kind: 'link' } },
    { from: 'c52', fs: 'l', to: 'again', ts: 'r', straight: true, label: { text: 'Öva på dem igen', kind: 'link' } },
    { from: 'c52', fs: 'b', to: 'dOpens', ts: 't' },
    { from: 'c53', fs: 'b', to: 'dOpens', ts: 'r', label: { text: 'The link under it', seg: 0, t: 0.5 } },
    { from: 'dOpens', fs: 'l', to: 'toSignIn', ts: 'r', label: { text: 'Logga in', kind: 'button' } },
    { from: 'dOpens', fs: 'b', to: 's28', ts: 't', label: { text: 'Se Hela vägen', kind: 'button' } },
    { from: 'e5', fs: 'b', to: 'c63', ts: 't' },
    { from: 'c63', fs: 'l', to: 's28', ts: 'r', label: { text: 'Lägg till mer tid', kind: 'button' } },
    { from: 'ended', fs: 't', to: 's28', ts: 'b', label: { text: 'Se Hela vägen', kind: 'link' } },
  ],
};
