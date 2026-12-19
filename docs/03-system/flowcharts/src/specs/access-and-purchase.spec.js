// Access and purchase: access/, PurchaseScreen.tsx and purchase/ in the learner app, orders.ts
// and mollie.ts in the API; UX S28, W01, W02.
const LX = 60, LW = 420; // the notes
const MX = 580, MW = 480, MC = MX + MW / 2; // the main way
const RX = 1130, RW = 410, RC = RX + RW / 2; // what S28 shows
const LOOP = MX - 36; // back to S28
window.SPEC = {
  id: 'access-and-purchase',
  name: 'Access and purchase',
  title: 'Access and purchase (S28, W01, W02)',
  subtitle: 'Where a locked function leads, and the pilot\'s purchase in test mode: S28 in the app, the web checkout, Mollie\'s payment page and the access that the next sync brings. Drawn from the learner app (access/, PurchaseScreen.tsx and purchase/) and the API (orders.ts and mollie.ts), and from the UX specification (S28, W01 and W02).',
  nodes: [
    { id: 'e1', kind: 'connector', cx: 330, y: 0, w: 440, title: 'A lock on Home, S06, S11, S18 or the coach', link: 'home.drawio.svg' },
    { id: 'e2', kind: 'connector', cx: 820, y: 0, w: 440, title: 'Practice, the exam or the road signs without access', link: 'practice.drawio.svg' },
    { id: 'e3', kind: 'connector', cx: 1310, y: 0, w: 440, title: 'Settings: the account', link: 'settings.drawio.svg' },
    { id: 'dSigned', kind: 'decision', cx: 600, below: ['e1', 'e2'], gap: 64, w: 290, h: 120, html: 'Is anyone<br>signed in?' },
    { id: 'toSignIn', kind: 'connector', x: LX, alignMid: 'dSigned', w: 320, title: 'Sign-in, and then the function after the first sync (SWR-APP-152)', link: 'sign-in.drawio.svg' },
    { id: 's28', kind: 'screen', x: MX, below: 'dSigned', gap: 84, w: MW, title: 'S28 "Åtkomst och köp"', items: ['With an access: "Du har tillgång till Körkort B till och med 30 juni 2027."', 'Without: "Du har ingen tillgång till Körkort B just nu."', '"Under piloten är köpet ett test. Inga pengar dras." and "Köp tillgång"', 'Signed out: "Logga in för att se din tillgång och köpa." and "Logga in". Another account\'s study, or no server, says so.'], code: 'built', ux: 'described', ids: 'SWR-APP-099, SWR-APP-100, WP-030, WP-080' },
    { id: 'token', kind: 'step', x: MX, below: 's28', gap: 64, w: MW, text: ['The app asks the API for a checkout token for the signed-in account (POST /api/checkout-tokens).'] },
    { id: 'dToken', kind: 'decision', cx: MC, below: 'token', gap: 56, w: 290, h: 120, html: 'The answer<br>of the API' },
    { id: 'rOff', kind: 'state', x: RX, below: 'token', gap: 10, w: RW, title: '"Köp är inte öppet ännu."', text: ['Payments are off (503).'] },
    { id: 'rSession', kind: 'state', x: RX, below: 'rOff', gap: 18, w: RW, title: '"Din inloggning har gått ut. Logga in igen för att köpa."' },
    { id: 'rOffline', kind: 'state', x: RX, below: 'rSession', gap: 18, w: RW, title: '"Det gick inte att nå servern. Kontrollera anslutningen och försök igen."' },
    { id: 'opened', kind: 'step', x: MX, below: 'dToken', gap: 64, minY: (N) => N.rOffline.y + N.rOffline.h + 50, w: MW, text: ['The app opens the checkout in the browser with the token: "Köpet öppnades i webbläsaren. När du har betalat och kommer tillbaka hit hämtar appen din tillgång."'] },
    { id: 'w01', kind: 'screen', x: MX, below: 'opened', gap: 64, w: MW, title: 'W01 The checkout', text: ['The packages, the bundle of the country and the access periods of 3, 6 and 12 months, with their prices from the API. It takes a purchase only with the app\'s token.'], code: 'missing', ux: 'described', ids: 'SWR-WEB-001, SWR-WEB-002, SWR-WEB-004, SWR-WEB-005, WP-029, WP-030, WP-084' },
    { id: 'order', kind: 'step', x: MX, below: 'w01', gap: 56, w: MW, text: ['The API makes the order with the price from its price table, and a payment at Mollie (POST /api/orders, SWR-API-033).'] },
    { id: 'mollie', kind: 'external', x: MX, below: 'order', gap: 56, w: MW, title: 'Mollie\'s hosted payment page', text: ['Swish and card, in test mode: no money moves in the pilot (D-039, ADR-007). The pages take no card details.'] },
    { id: 'webhook', kind: 'step', x: MX, below: 'mollie', gap: 56, w: MW, text: ['Mollie tells the API (POST /api/payments/webhook), and the API gives one entitlement for each paid payment, with its access period (SWR-API-036).'] },
    { id: 'w02', kind: 'screen', x: MX, below: 'webhook', gap: 56, w: MW, title: 'W02 The payment result', text: ['Whether the payment went through, and that the access is ready in the app (GET /api/orders/:id).'], code: 'missing', ux: 'described', ids: 'SWR-WEB-006, WP-030' },
    { id: 'back', kind: 'step', x: MX, below: 'w02', gap: 56, w: MW, text: ['The learner comes back to the app, and the sync at once brings the entitlement (SWR-APP-087), so S28 shows the access.'] },

    { id: 'nAccess', kind: 'note', x: LX, alignTop: 's28', dy: 4, w: LW - 40, text: ['The app decides the access only from the entitlements that the API returns (SWR-APP-100). In the pilot, an invitation gives the tester car B (SWR-API-013).'] },
    { id: 'gOff', kind: 'gap', x: LX, alignTop: 'opened', dy: 0, w: LW - 40, title: 'Not built yet', text: ['The API that runs has payments off, since it has no Mollie keys (WP-028), so "Köp tillgång" says "Köp är inte öppet ännu." The web pages W01 and W02 do not exist yet (WP-029, WP-030). The API\'s orders, payments and entitlements are built and tested.'] },
    { id: 'nLaunch', kind: 'note', x: LX, alignTop: 'mollie', dy: 0, w: LW - 40, text: ['For the launch: the purchase in the app, with the access period, the pass guarantee and the right of withdrawal (SWR-APP-101 to SWR-APP-105, ADR-009), and a notice 7 days before the access ends (SWR-APP-107 to SWR-APP-109).'] },
  ],
  groups: [
    { id: 'gRefused', label: 'S28 stays and shows', x: RX - 20, x2: RX + RW + 20, top: (N) => N.rOff.y - 44, bottom: (N) => N.rOffline.y + N.rOffline.h + 20 },
    { id: 'gBrowser', label: 'Outside the app: the web pages, the API and Mollie', x: MX - 20, x2: MX + MW + 20, top: (N) => N.w01.y - 44, bottom: (N) => N.w02.y + N.w02.h + 20 },
  ],
  edges: [
    { from: 'e1', fs: 'b', to: 'dSigned', ts: 't', via: [{ y: (N) => N.e1.y + N.e1.h + 30 }] },
    { from: 'e2', fs: 'b', to: 'dSigned', ts: 'r', label: { text: 'The reason, with "Logga in" or "Åtkomst och köp"', seg: 0, t: 0.45 } },
    { from: 'dSigned', fs: 'l', to: 'toSignIn', ts: 'r', label: { text: 'No' } },
    { from: 'dSigned', fs: 'b', to: 's28', ts: 't', ta: 0.2, via: [{ y: (N) => N.s28.y - 34 }], label: { text: 'Yes' } },
    { from: 'e3', fs: 'b', to: 's28', ts: 't', ta: 0.8, via: [{ y: (N) => N.s28.y - 34 }], label: { text: 'Åtkomst och köp', kind: 'link', seg: 0, t: 0.5 } },
    { from: 's28', fs: 'b', to: 'token', ts: 't', label: { text: 'Köp tillgång', kind: 'button' } },
    { from: 'token', fs: 'b', to: 'dToken', ts: 't' },
    { from: 'dToken', fs: 'r', to: 'gRefused', ts: 'l', ta: 0.5, via: [{ x: 1080 }], label: { text: 'Refused', seg: 0, t: 0.4 } },
    { from: 'dToken', fs: 'b', to: 'opened', ts: 't', label: { text: 'A token' } },
    { from: 'opened', fs: 'b', to: 'w01', ts: 't' },
    { from: 'w01', fs: 'b', to: 'order', ts: 't', label: { text: 'A package and a period' } },
    { from: 'order', fs: 'b', to: 'mollie', ts: 't' },
    { from: 'mollie', fs: 'b', to: 'webhook', ts: 't', label: { text: 'Paid' } },
    { from: 'webhook', fs: 'b', to: 'w02', ts: 't' },
    { from: 'w02', fs: 'b', to: 'back', ts: 't' },
    { from: 'back', fs: 'l', to: 's28', ts: 'l', ta: 0.6, via: [{ x: LOOP }] },
  ],
};
