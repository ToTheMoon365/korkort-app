---
id: ADR-009
title: In-app purchases and notifications
status: accepted; amended by D-203
date: 2026-12-07
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-016, D-018, D-020, D-038, D-039, D-103, ADR-001, ADR-002, ADR-003, ADR-004, ADR-007
traces to: SYS-046, SYS-070, SYS-084 to SYS-087, SYS-089, SYS-090, SYS-094, SYS-138, SYS-139, SYS-153, SYS-154
---

# ADR-009 In-app purchases and notifications

## Context

- **In-app purchase from the launch.** The packages are offered as in-app purchases in the App Store and Google Play (SYS-089), because the stores require it for digital content used in the app (D-018). The web checkout stays the main and cheapest channel (ADR-007).
- **One entitlement.** A purchase through any channel gives the same access on all the learner's devices (SYS-090, ADR-001, principle 4). Access lasts 3, 6 or 12 months without renewal (SYS-084, SYS-085), and buying again extends it (SYS-087).
- **Refunds.** The business owner can refund a purchase in full (SYS-094).
- **Notifications.** The app reminds the learner on days with a planned session that has not started (SYS-046), and notifies the learner 7 days before an access ends (SYS-086).
- **The pilot has no stores.** It runs as an Android APK, with iPhone through Expo Go as best effort (D-038, D-103).
- **Privacy.** Personal data stays in the EU/EEA (SYS-138, SYS-139), and the app has no third-party tracking components (SYS-154).
- **Vendor facts, December 2026:**
  - Apple's App Store Small Business Program has a commission of 15% for developers with up to USD 1 million in proceeds a year. Apple offers 10% to members of the program who use its alternative terms for the EU.
  - Since 30 June 2026, Google Play's fee for users in the EEA depends on when the app was installed and on which Google Play programmes the developer joins. A billing fee of 5% is added when Google Play's billing is used.
  - expo-iap is an open-source library under the MIT licence, built on StoreKit 2 and Google Play Billing 8. Its latest version is from 1 December 2026, and the same team maintains react-native-iap. It needs our own app build and does not run in Expo Go.
  - Expo Go has not supported push notifications on Android since SDK 53, but local notifications still work there.

## Decision

### 1. In-app purchases with our own verification

From the launch, the app sells through the stores with expo-iap. The API verifies every purchase with the store and creates the entitlement. No third-party purchase service is used.

| Part | App Store | Google Play |
|---|---|---|
| Product type | Non-renewing subscription, one product per package or bundle and period | One-time consumable product, one per package or bundle and period |
| Link to the account | `appAccountToken` with the account's ID | `obfuscatedAccountId` with the account's ID |
| Verification | App Store Server API checks the signed transaction | Google Play Developer API checks the purchase token |
| Completion | The app finishes the transaction after the API confirms | The API consumes the purchase after it has created the entitlement, so the learner can buy again to extend |
| Refunds and reversals | App Store Server Notifications version 2 report refunds | The Voided Purchases API is read daily |

### 2. The purchase flow

1. The learner signs in with their eID before buying (SYS-070, ADR-004).
2. The app starts the store purchase with the account's ID attached.
3. After the store confirms, the app sends the signed transaction or the purchase token to the API.
4. The API verifies it with the store, checks that the product and the account match, and creates the entitlement from the time of purchase or extends an existing one (SYS-085, SYS-087). The store's transaction ID makes the step safe to repeat.
5. The app completes the transaction and shows the access. Other devices see it at their next sync (SYS-090).

If the app closes during a purchase, it sends unfinished transactions to the API at its next start, so no paid purchase is lost.

### 3. Refunds of store purchases

- When a store reports a refund, the API ends the access that the purchase gave.
- The business owner can refund a Google Play purchase from the admin through Google Play's API.
- Apple does not let developers refund App Store purchases. Learners ask Apple for a refund. SYS-094 can therefore only be met for web and Google Play purchases. A separate pull request clarifies SYS-094 for this.

### 4. The apps do not point to the web checkout

The store apps do not link to the web checkout or mention it in the purchase flow, so they follow the stores' rules without extra fees or review risk. A learner who has bought on the web signs in and gets the access in the app (SYS-090). The web checkout is reached from the website. If a store's terms later make links to the web checkout worthwhile, this is reconsidered with the fees.

### 5. Notifications on the device only

- Study reminders (SYS-046) and the notice 7 days before an access ends (SYS-086) are local notifications, scheduled by the app with `expo-notifications`. The app already has the study plan and the end dates, and the notifications also work offline.
- The app asks for permission only when the learner turns on reminders.
- There are no push notifications, so no push tokens are stored and no push service processes our data. Push is on Hold until a requirement needs a message started by the server, and is then decided in a new ADR.

### 6. Secrets and logs

- The App Store Server API key and the Google service account key are secret environment variables of the container (ADR-003).
- Logs contain transaction IDs but no receipts or purchase tokens (SYS-153).

### 7. Costs and steps before the launch

- Apple's developer program has a yearly fee, and Google Play a one-time registration fee. The PO approves them before the store accounts are created (D-039).
- The stores take their commission from every in-app purchase. Prices in the stores are set by the business owner per store (SYS-084). Whether they equal the web prices is a business decision before the launch.
- The pilot has no in-app purchases and no store accounts.

## Consequences

- **Easier:** One entitlement model for all channels, and no extra service that receives purchase data.
- **Easier:** Local notifications need no server, no push tokens and no consent from a push provider.
- **Harder:** We maintain the store verification ourselves, including refunds on both platforms.
- **Harder:** In-app purchases need our own builds and store accounts, so they cannot be tried in the pilot.
- **Risk: store rules change.** The fee rules changed in 2026 and may change again. The purchase code sits behind the entitlement model, so rules about links or prices do not change the rest of the system.
- **Risk: independent controllers.** Apple and Google sell the products to the learner and process the purchase data as independent controllers, outside our data processing agreements. A separate pull request clarifies SYS-139 for such services. We send the stores only the account's random ID.

## Alternatives considered

- **RevenueCat or a similar purchase service.** Less code for verification and refunds, but a US service would receive the account IDs and purchase data, which conflicts with SYS-138 and SYS-139.
- **react-native-iap.** The same team and the same native code. expo-iap is chosen because it is built as an Expo module, which fits our Expo setup (ADR-002).
- **Remote push through Expo's push service or directly through FCM and APNs.** Not needed for any current requirement, and it would add push tokens and a US processor.
- **Links from the apps to the web checkout.** Possible in the EU, but both stores charge fees on purchases made through such links and set conditions for them. Not used at the launch.

## Sources

- [Apple: App Store Small Business Program](https://developer.apple.com/app-store/small-business-program/)
- [Apple: App Review Guidelines, section 3.1](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase)
- [Apple: App Store Server API](https://developer.apple.com/documentation/appstoreserverapi)
- [Apple: App Store Server Notifications](https://developer.apple.com/documentation/appstoreservernotifications)
- [Google Play: service fees](https://support.google.com/googleplay/android-developer/answer/112622?hl=en)
- [Google Play: Voided Purchases API](https://developers.google.com/android-publisher/voided-purchases)
- [expo-iap documentation](https://hyochan.github.io/expo-iap)
- [Expo: notifications](https://docs.expo.dev/versions/latest/sdk/notifications)
