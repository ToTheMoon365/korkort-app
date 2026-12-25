---
id: ADR-007
title: Payment provider for the web checkout
status: accepted; amended by D-127 and D-203
date: 2026-12-07
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-016, D-018, D-038, D-039, D-043, ADR-001, ADR-003, ADR-004
traces to: SYS-070, SYS-084, SYS-085, SYS-087, SYS-088, SYS-090 to SYS-094, SYS-116, SYS-138, SYS-139, SYS-149, SYS-152, SYS-153, SYS-160, SYS-164, SYS-175
---

# ADR-007 Payment provider for the web checkout

## Context

- **The web checkout is the main channel.** Learners buy packages with access periods of 3, 6 or 12 months, without renewal (SYS-084, SYS-085). The checkout outside the app stores takes Swish and cards (SYS-088), because it is the cheapest channel (D-018).
- **Rules for the purchase.** Before payment, the buyer sees the price including VAT, the access period, the guarantee conditions and the right of withdrawal (SYS-091), and agrees to immediate access (SYS-092). The buyer gets a receipt by email (SYS-093), and the business owner can refund a purchase in full (SYS-094). A guardian can buy for a learner aged 15 to 17 (SYS-164).
- **No card data.** The system never receives or stores card numbers (SYS-152).
- **Test mode in the pilot.** The pilot handles no real money, and real payments need a company (SYS-160, D-038).
- **Personal data in the EU.** SYS-138 and SYS-139 keep personal data in the EU/EEA.
- **Vendor facts, December 2026:**
  - Mollie is a Dutch payment provider that entered Sweden in April 2025. It offers Swish and cards through its Payments API and a hosted checkout page.
  - Mollie's prices for Swedish merchants are 0.90% plus SEK 3 for Swish, 1.20% plus SEK 2.80 for Swedish consumer cards and 1.80% plus SEK 2.80 for other consumer cards from the EEA. There is no monthly fee, setup fee or minimum. The hosted checkout is included.
  - Swish through Mollie supports SEK, full and partial refunds within 13 months, and no recurring payments. Payouts follow three business days after the payment.
  - Mollie has a test mode with its own API key. Test payments show a test checkout page where the result is chosen, and test data is kept apart from live data. In test mode, payment methods work even while their activation is still pending. Mollie's testing guide says that only EUR is supported for testing, in its section on simulated card failures, and does not say whether this applies to Swish.
  - Mollie's privacy statement names Mollie as the controller of the payment data. It says that third parties may in some cases process the data outside the EEA, under transfer mechanisms such as the EU standard contractual clauses.
  - Stripe also offers Swish, cards and a hosted checkout, and documents how to test Swish in test mode. Stripe's privacy policy describes transfers of personal data to the United States and India.
  - Adyen lists Swish at €0.11 plus 0.60% plus SEK 2, but its minimum monthly invoice for small merchants is not published. Nexi Checkout requires the merchant's own Swish agreement with a bank.

## Decision

### 1. Provider

The web checkout uses Mollie's Payments API with Mollie's hosted checkout page, for Swish and cards.

### 2. The purchase flow

1. **Choice.** On the checkout page (WEB), the buyer chooses a package and an access period. The page shows the information in SYS-091 and asks for the consent in SYS-092.
2. **Order.** The API creates an order with the price from its own price table, never from the browser. It records the consent with the order and creates a Mollie payment with the amount including VAT, a description, the order ID and the return and webhook addresses.
3. **Payment.** The browser goes to Mollie's checkout page. The buyer pays with Swish in the Swish app, or with a card. Card details are entered only on Mollie's page (SYS-152).
4. **Confirmation.** Mollie calls our webhook with the payment ID only. The API then fetches the payment from Mollie with its API key and trusts nothing else. Repeated calls change nothing (ADR-001, principle 3).
5. **Access.** When the payment is paid, the API creates the entitlement from the time of payment (SYS-085), or extends an existing access from its end date (SYS-087). It then sends the receipt (SYS-093). The app shows the access at its next sync (SYS-090).

**Who the buyer is.** In the pilot, the app opens the checkout with a short-lived checkout token that identifies the tester's account. From the launch, the buyer signs in on the checkout page with BankID through the eID broker (ADR-004), so the purchase is bound to a verified person (SYS-070). A guardian signs in the same way and names the learner (SYS-164).

### 3. What Mollie receives

Mollie receives the amount, the currency, a description such as "Car B, 6 months", our order ID and the two addresses. It does not receive the buyer's name, email address, identity number or account ID from us. Whatever the buyer enters on Mollie's page, such as card details, stays with Mollie. From the launch, a payment by Klarna also carries the billing data of section 9.

### 4. Test mode in the pilot

- The pilot uses only Mollie's test API key (SYS-160). No live key is created before the launch.
- Automated tests in CI never call Mollie. They replace it with recorded responses.
- **Exit check.** The first checkout work package confirms that a Swish payment in SEK completes in Mollie's test mode. If it does not, the pilot tests card payments in test mode and shows Swish only on Mollie's test checkout page. Claude then tells the PO, together with Stripe's test mode as the alternative for the pilot.

### 5. Refunds, VAT and receipts

- **Refunds.** The admin function refunds a purchase in full through Mollie's refund API, which also ends the access (SYS-094).
- **VAT.** Prices include Swedish VAT of 25%. The API stores the price before VAT and the VAT amount with each order for the receipt. When other Nordic countries are added (SYS-116), VAT through the EU's One Stop Shop is set up with an accountant.
- **Receipts.** The API sends its own receipt with the seller's details, the package, the period, the price and the VAT (SYS-093). Mollie's own emails are not used.

### 6. Security

- The API keys are secret environment variables of the container (ADR-003), with one key per environment.
- Logs contain the order ID and the payment ID, never payment details (SYS-153).
- The PO's Mollie account and every staff account in Mollie's dashboard use two-factor authentication (SYS-149).

### 7. Costs

There is no fixed cost. For a package price of SEK 499, a Swish payment costs about SEK 7.50, and a payment with a Swedish consumer card about SEK 8.80. The pilot has no costs, because test mode is free. Live payments start only after the company is formed and the PO approves the go-live (D-038, D-039).

From the launch, Klarna through Mollie costs 2.99 % plus €0.40 per payment in the Nordic countries, about SEK 19 for a package of SEK 499. Mollie also charges SEK 250 for each Klarna dispute that is lost. The PO approves these costs with the go-live.

### 8. Portability

The API calls the payment provider through a small interface: create a payment, fetch its status and refund it. Another provider, such as Stripe, needs a new adapter and new keys, but no change to the checkout pages or the app.

### 9. Klarna from the launch (D-127)

From the launch, the checkout also takes Klarna, through the same Mollie account and Payments API (SYS-175). The pilot keeps Swish and card.

- **Billing data.** Mollie requires order lines and the buyer's billing address for Klarna: the given and family name, the street address, the postal code, the city, the country and the email address. The API sends them only with a payment by Klarna (SWR-API-104), and the web checkout asks for the address only when the buyer chooses Klarna (SWR-WEB-023). The name can come from the eID sign-in.
- **Klarna decides.** Mollie passes the data to Klarna, which checks each payment and may refuse it. Klarna's invoice needs a buyer of at least 18 and a credit check. In Sweden, Klarna takes payments in SEK up to SEK 150,000, and it has no recurring payments.
- **A new recipient.** Klarna decides itself how it uses the data, so the data inventory lists it as an independent controller (SVC-007), and the privacy notice names it before the launch.

## Consequences

- **Easier:** Swish and cards through one EU provider, with a hosted checkout that keeps card data out of the system and no monthly cost.
- **Easier:** The fees are a fraction of the app stores' fees, which confirms the web checkout as the main channel (D-018).
- **Harder:** Mollie has no built-in tax calculation, so the API handles VAT itself.
- **Risk: Swish in test mode.** Mollie's documentation does not confirm Swish payments in test mode. The exit check in section 4 settles it in the first checkout work package.
- **Risk: an independent controller.** Mollie is the controller of the payment data and offers no data processing agreement for it. Card networks also process card payments as independent controllers. A separate pull request clarifies SYS-139 for such services. Mollie is an EU company, and we send it no personal data of our own.
- **Harder (D-127):** Klarna adds personal data to the payment, a second recipient in the privacy notice and the highest fee of the three ways to pay.
- **PO actions:** create a Mollie account for test mode before the checkout work. Before the launch, complete Mollie's onboarding with the company's details and bank account.

## Alternatives considered

- **Stripe.** Excellent documentation, Swish in test mode and tax calculation, at similar fees. Not chosen because it is a US company whose privacy policy describes transfers to the United States and India. It is the first alternative if Mollie does not work out.
- **Adyen.** An EU provider with low Swish fees, but built for large merchants, with an unpublished minimum invoice.
- **Nexi Checkout.** A Nordic provider, but Swish requires our own agreement with a bank, which adds a contract and annual fees.
- **Swish directly with a separate card provider.** Lowest fees for Swish, but two agreements and two integrations, and Swish Handel needs a company and a bank from the start.

## Sources

- [Mollie: Swish](https://www.mollie.com/en/payments/swish/)
- [Mollie documentation: Swish](https://docs.mollie.com/docs/swish)
- [Mollie: pricing for Sweden](https://www.mollie.com/se/pricing)
- [Mollie: testing](https://docs.mollie.com/docs/testing)
- [Mollie: expansion into Sweden](https://www.mollie.com/en/news/sweden-expansion)
- [Mollie: privacy statement](https://www.mollie.com/en/legal/privacy)
- [Stripe documentation: Swish payments](https://docs.stripe.com/payments/swish)
- [Stripe: privacy policy](https://stripe.com/privacy)
- [Adyen: Swish](https://www.adyen.com/payment-methods/swish)
- [Nexi Checkout documentation: Swish](https://developer.nexigroup.com/nexi-checkout/en-EU/docs/swish/)
- [Mollie documentation: Klarna](https://docs.mollie.com/docs/klarna)
- [Mollie: pricing](https://www.mollie.com/pricing)
- [Mollie: fees for disputes](https://help.mollie.com/hc/en-us/articles/35795203499154-What-fees-do-I-pay-for-disputes)
- [Klarna: vem kan använda Klarna?](https://www.klarna.com/se/kundservice/vem-kan-anvanda-klarna/)
