// Locks, the free version and premium: access/, PurchaseScreen.tsx and purchase/ in the learner app,
// orders.ts in the API; UX C52, C53 and S28.
const LX = 60, LW = 360; // the ways out of a lock, and the notes
const MX = 580, MW = 480; // the main way
const RX = 1160, RW = 420; // the free version on Home, and the settings
const SW = 480; // what S28 shows when the API refuses
window.SPEC = {
  id: 'access-and-purchase',
  name: 'Locks, the free version and premium',
  title: 'Locks, the free version and premium (C52, C53, S28)',
  subtitle: 'What a lock says, what the free version holds and when it is used up, and S28, which compares the free version with premium and starts a purchase. Drawn from the learner app (access/, PurchaseScreen.tsx and purchase/) and the API (orders.ts) as they are today, with the IDs of the UX specification. The design of S28 comes with WP-080.',
  nodes: [
    { id: 'e1', kind: 'connector', cx: MX + MW / 2, y: 0, w: MW, title: 'A press on a lock: Home, S32, S39, S43, S33, S14, S18 or the coach', link: '../04-home/flowchart.drawio.svg' },
    { id: 'e2', kind: 'step', x: LX, alignTop: 'e1', w: 290, title: 'What is free is used up', text: ['Every free question has an answer, the free exam is submitted, or the coach has answered the last question of the day (SWR-APP-264).'] },
    { id: 'e4', kind: 'connector', x: RX, alignTop: 'e1', w: RW, title: 'Home (S01) without premium', link: '../04-home/flowchart.drawio.svg' },

    { id: 'c52', kind: 'screen', x: MX, below: ['e1', 'e2'], gap: 64, w: MW, title: 'C52 The popup of a lock', text: ['The same sheet over the page for every lock, in the colour of its part (SWR-APP-262).'], items: ['What is locked, in one line, and one short row under it: "Alla frågor ingår i premium" and "Med premium övar du på alla."', 'The free version and premium side by side, in the numbers of the release: "Gratis 5 frågor" and "Premium 304 frågor" (SWR-APP-263)', 'Framsteg and the coach need only an account: "Framsteg kräver ett konto"', 'Used up: "Gratisfrågorna är slut", "Gratisprovet är gjort" or "Dagens frågor är slut"'], ux: 'designed', ids: 'SWR-APP-262 to SWR-APP-264, D-193' },
    { id: 'stay', kind: 'step', x: LX, alignTop: 'c52', dy: 26, w: LW, text: ['The popup closes, and the page stays.'] },
    { id: 'again', kind: 'step', x: LX, below: 'stay', gap: 66, w: LW, text: ['The same free questions, or the same free exam, once more. They stay free. A popup that comes by itself, after the last free question, has "Inte nu" here.'] },
    { id: 'c53', kind: 'screen', x: RX, alignTop: 'c52', w: RW, title: 'C53 The popup of the free version', text: ['Once without an account, "Du provar Teoriproffs gratis", and once for each account, "Du har gratisversionen" (SWR-APP-265).'], items: ['"Du får en provsmak av varje del:" the free questions, exam, moments and road signs, and with an account the coach', '"Fortsätt" closes it'], ux: 'designed', ids: 'SWR-APP-265, D-193' },

    { id: 'dSigned', kind: 'decision', cx: MX + MW / 2, below: ['c52', 'c53'], gap: 72, w: 290, h: 120, html: 'Is anyone<br>signed in?' },
    { id: 'toSignIn', kind: 'connector', x: LX, alignMid: 'dSigned', w: LW, title: 'Sign-in, and then what was locked, after the first sync (SWR-APP-152)', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 'nBack', kind: 'note', x: LX, below: 'toSignIn', gap: 24, w: LW, text: ['An account with premium comes to what the learner chose. One without comes back to the page, where the popup says what premium holds.'] },
    { id: 's28', kind: 'screen', x: MX, below: 'dSigned', gap: 72, w: MW, title: 'S28 "Premium"', items: ['With premium: "Du har premium till och med 30 juni 2027."', 'Without: "Du har gratisversionen.", what both versions hold of each part, and "Skaffa premium"', 'Signed out: the same numbers, "Premium hör till ditt konto, så logga in." and "Logga in"'], ux: 'plain', ids: 'SWR-APP-099, SWR-APP-100, SWR-APP-263, WP-080' },
    { id: 'e3', kind: 'connector', x: RX, alignMid: 's28', w: RW, title: 'Settings: the account', link: '../11-settings/flowchart.drawio.svg' },
    { id: 'nAccess', kind: 'note', x: LX, below: 'nBack', gap: 26, w: LW, text: ['Only an entitlement that the API returns opens the package, in every build (SWR-APP-100, D-191). Without one, the learner has the free version. In the pilot, an invitation gives the tester car B (SWR-API-013).'] },
    { id: 'token', kind: 'step', x: MX, below: ['s28', 'nAccess'], gap: 64, w: MW, text: ['The app asks the API for a checkout token for the signed-in account (POST /api/checkout-tokens).'] },
    { id: 'nTest', kind: 'note', x: RX, below: 'e3', gap: 40, w: RW, text: ['A development build without the API\'s address has a test server. There, haidar@test.se, saif@test.se and test_tp@test.se have premium, and every other address the free version (SWR-APP-269, D-191). A release has no test server.'] },
    { id: 'rOff', kind: 'state', x: 60, below: ['token', 'nTest'], gap: 100, w: SW, title: '"Premium går inte att köpa än. Köpet öppnar när Teoriproffs lanseras."', text: ['Payments are off in the API (503), so today every purchase ends here (D-145).'] },
    { id: 'rSession', kind: 'state', x: 580, alignTop: 'rOff', w: SW, title: '"Din inloggning har gått ut. Logga in igen för att köpa."', text: ['The session has ended (401).'] },
    { id: 'rOffline', kind: 'state', x: 1100, alignTop: 'rOff', w: SW, title: '"Det gick inte att nå servern. Kontrollera anslutningen och försök igen."', text: ['The app cannot reach the API.'] },
  ],
  groups: [
    { id: 'gRefused', label: 'The API refuses, and S28 stays and shows', x: 40, x2: 1600, top: (N) => N.rOff.y - 44, bottom: (N) => Math.max(...['rOff', 'rSession', 'rOffline'].map((k) => N[k].y + N[k].h)) + 20 },
  ],
  edges: [
    { from: 'e1', fs: 'b', to: 'c52', ts: 't', straight: true },
    { from: 'e2', fs: 'b', to: 'c52', ts: 't', ta: 0.08, via: [{ y: (N) => N.c52.y - 30 }], label: { text: 'By itself, or at the next try', seg: 1, t: 0.4 } },
    { from: 'e4', fs: 'b', to: 'c53', ts: 't' },
    { from: 'c52', fs: 'l', to: 'stay', ts: 'r', straight: true, label: { text: 'Inte nu', kind: 'link' } },
    { from: 'c52', fs: 'l', to: 'again', ts: 'r', straight: true, label: { text: 'Öva på dem igen', kind: 'link' } },
    { from: 'c52', fs: 'b', to: 'dSigned', ts: 't', label: { text: 'Se premium', kind: 'button' } },
    { from: 'c53', fs: 'b', to: 'dSigned', ts: 'r', label: { text: 'Se premium, or Logga in', kind: 'link', seg: 0, t: 0.4 } },
    { from: 'dSigned', fs: 'l', to: 'toSignIn', ts: 'r', label: { text: 'No: "Logga in"' } },
    { from: 'dSigned', fs: 'b', to: 's28', ts: 't', label: { text: 'Yes' } },
    { from: 'e3', fs: 'l', to: 's28', ts: 'r', straight: true, label: { text: 'Premium', kind: 'link' } },
    { from: 's28', fs: 'b', to: 'token', ts: 't', label: { text: 'Skaffa premium', kind: 'button' } },
    { from: 'token', fs: 'b', to: 'gRefused', ts: 't', ta: 0.5, straight: true },
  ],
};
