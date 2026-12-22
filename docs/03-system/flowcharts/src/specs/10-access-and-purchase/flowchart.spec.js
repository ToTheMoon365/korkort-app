// Access and purchase: access/, PurchaseScreen.tsx and purchase/ in the learner app, orders.ts
// in the API; UX S28.
const LX = 60, LW = 420; // the notes
const MX = 580, MW = 480; // the main way
const SW = 480; // what S28 shows when the API refuses
window.SPEC = {
  id: 'access-and-purchase',
  name: 'Access and purchase',
  title: 'Access and purchase (S28)',
  subtitle: 'Where a locked function leads, and S28, which shows the learner\'s access and starts a purchase. Drawn from the learner app (access/, PurchaseScreen.tsx and purchase/) and the API (orders.ts) as they are today, with the screen ID of the UX specification. S28 is still a plain version for testing the functions.',
  nodes: [
    { id: 'e1', kind: 'connector', cx: 330, y: 0, w: 440, title: 'A lock on Home, S43, S11, S18 or the coach', link: '../04-home/flowchart.drawio.svg' },
    { id: 'e2', kind: 'connector', cx: 820, y: 0, w: 440, title: 'Practice, the exam or the road signs without access', link: '../05-practice/flowchart.drawio.svg' },
    { id: 'e3', kind: 'connector', cx: 1310, y: 0, w: 440, title: 'Settings: the account', link: '../11-settings/flowchart.drawio.svg' },
    { id: 'dSigned', kind: 'decision', cx: 600, below: ['e1', 'e2'], gap: 64, w: 290, h: 120, html: 'Is anyone<br>signed in?' },
    { id: 'toSignIn', kind: 'connector', x: LX, alignMid: 'dSigned', w: 320, title: 'Sign-in, and then the function after the first sync (SWR-APP-152)', link: '../02-sign-in/flowchart.drawio.svg' },
    { id: 's28', kind: 'screen', x: MX, below: 'dSigned', gap: 84, w: MW, title: 'S28 "Åtkomst och köp"', items: ['With an access: "Du har tillgång till Körkort B till och med 30 juni 2027."', 'Without: "Du har ingen tillgång till Körkort B just nu."', '"Under piloten är köpet ett test. Inga pengar dras." and "Köp tillgång"', 'Signed out: "Logga in för att se din tillgång och köpa." and "Logga in". Another account\'s study, or no server, says so.'], ux: 'plain', ids: 'SWR-APP-099, SWR-APP-100' },
    { id: 'token', kind: 'step', x: MX, below: 's28', gap: 64, w: MW, text: ['The app asks the API for a checkout token for the signed-in account (POST /api/checkout-tokens).'] },
    { id: 'rOff', kind: 'state', x: 60, below: 'token', gap: 100, w: SW, title: '"Köp är inte öppet ännu."', text: ['Payments are off in the API (503), so today every purchase ends here.'] },
    { id: 'rSession', kind: 'state', x: 580, alignTop: 'rOff', w: SW, title: '"Din inloggning har gått ut. Logga in igen för att köpa."', text: ['The session has ended (401).'] },
    { id: 'rOffline', kind: 'state', x: 1100, alignTop: 'rOff', w: SW, title: '"Det gick inte att nå servern. Kontrollera anslutningen och försök igen."', text: ['The app cannot reach the API.'] },

    { id: 'nAccess', kind: 'note', x: LX, alignTop: 's28', dy: 4, w: LW - 40, text: ['The app decides the access only from the entitlements that the API returns (SWR-APP-100). In the pilot, an invitation gives the tester car B (SWR-API-013).'] },
  ],
  groups: [
    { id: 'gRefused', label: 'The API refuses, and S28 stays and shows', x: 40, x2: 1600, top: (N) => N.rOff.y - 44, bottom: (N) => Math.max(...['rOff', 'rSession', 'rOffline'].map((k) => N[k].y + N[k].h)) + 20 },
  ],
  edges: [
    { from: 'e1', fs: 'b', to: 'dSigned', ts: 't', via: [{ y: (N) => N.e1.y + N.e1.h + 30 }] },
    { from: 'e2', fs: 'b', to: 'dSigned', ts: 'r', label: { text: 'The reason, with "Logga in" or "Åtkomst och köp"', seg: 0, t: 0.45 } },
    { from: 'dSigned', fs: 'l', to: 'toSignIn', ts: 'r', label: { text: 'No' } },
    { from: 'dSigned', fs: 'b', to: 's28', ts: 't', ta: 0.2, via: [{ y: (N) => N.s28.y - 34 }], label: { text: 'Yes' } },
    { from: 'e3', fs: 'b', to: 's28', ts: 't', ta: 0.8, via: [{ y: (N) => N.s28.y - 34 }], label: { text: 'Åtkomst och köp', kind: 'link', seg: 0, t: 0.5 } },
    { from: 's28', fs: 'b', to: 'token', ts: 't', label: { text: 'Köp tillgång', kind: 'button' } },
    { from: 'token', fs: 'b', to: 'gRefused', ts: 't', ta: 0.5, straight: true },
  ],
};
