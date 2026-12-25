---
id: SYRS-001.3
title: System Requirements - Accounts and Purchases
type: specification
part of: SYRS-001
status: approved
version: 1.14
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# System Requirements: Accounts and Purchases

Definitions are in [syrs.md](syrs.md) section 5.

Learner accounts have no passwords. The learner signs in with a one-time code sent by email, in the pilot and from the launch (D-102, D-203). There is therefore no password to forget: a learner with a new phone signs in again and gets everything back (SYS-074), and a lost phone can be signed out from another device (SYS-075). Nobody needs BankID, so the requirements on eIDs are deprecated and stay for traceability (D-203).

## 1. Identity and sign-in

### SYS-070 BankID verification

The system shall verify the learner's identity with Swedish BankID, through the eID broker, before granting access to a paid package.

```req
id: SYS-070
title: BankID verification
type: constraint
status: deprecated
priority: must
phase: launch
parents: STK-021
sources: D-019, D-043, D-102, D-203
verification: test
rationale: Access tied to a verified person cannot be passed on when the learner is done (D-019). BankID comes at the public launch (D-102). Learners without BankID are covered in section 5 (D-043). Deprecated by D-203: learners who are new in Sweden may not have BankID, so the account is enough (STK-021).
```

### SYS-071 Nordic eIDs

The system shall accept the national eID of Norway, Denmark and Finland for learners who buy packages for those countries.

```req
id: SYS-071
title: Nordic eIDs
type: constraint
status: deprecated
priority: must
phase: later
parents: STK-021, STK-042
sources: D-006, D-019, D-203
verification: test
rationale: D-019 chose an eID broker that also covers the other Nordic eIDs, for the expansion in D-006. Deprecated by D-203: the account is enough in every country (STK-021).
```

### SYS-072 One account per person

The system shall link at most one learner account to each verified person.

```req
id: SYS-072
title: One account per person
type: functional
status: deprecated
priority: must
phase: launch
parents: STK-021
sources: D-019, D-203
verification: test
rationale: One account per person makes the identity check meaningful. Deprecated by D-203: nothing verifies the person any more. The limit on signed-in devices makes an account harder to share instead (SYS-076).
```

### SYS-073 No passwords for learners

Learner accounts shall have no password; the learner shall sign in with a one-time code sent to the account's verified email address.

```req
id: SYS-073
title: No passwords for learners
type: constraint
status: approved
priority: must
phase: launch
parents: STK-021, STK-057
sources: D-203
verification: test
rationale: There is no password to forget, reuse or share, and no eID that a learner may lack (D-203). The pilot signs in the same way (SYS-157).
```

### SYS-074 Restore on a new device

When the learner signs in on a new or reset device, the system shall restore their purchases, progress and settings within 60 seconds on a connection of at least 10 Mbit/s.

```req
id: SYS-074
title: Restore on a new device
type: functional
status: approved
priority: must
phase: pilot
parents: STK-022
sources: D-020
verification: test
rationale: This replaces the usual "forgot password" flow: changing or losing a phone loses nothing.
```

### SYS-075 Signed-in devices

The system shall show the learner the devices that are signed in to their account and let the learner sign out any of them.

```req
id: SYS-075
title: Signed-in devices
type: functional
status: approved
priority: should
phase: launch
parents: STK-057, STK-022
verification: test
rationale: A learner who loses a phone can lock it out from another device.
```

### SYS-076 Device limit

The system shall allow at most 3 devices to be signed in at the same time to a learner account, and shall sign out the least recently used device when a fourth device signs in.

```req
id: SYS-076
title: Device limit
type: functional
status: approved
priority: should
phase: launch
parents: STK-021, STK-022
sources: D-020, D-203
verification: test
rationale: Three devices cover a phone, a tablet and a replacement phone, while making it harder to share an account. The limit holds for every account since D-203, because the account is all that access is tied to.
```

### SYS-077 Same data on all devices

The system shall show a change in purchases or progress on the learner's other signed-in devices within 60 seconds when the devices are online.

```req
id: SYS-077
title: Same data on all devices
type: functional
status: approved
priority: must
phase: pilot
parents: STK-022
sources: D-020
verification: test
rationale: Learners switch between devices during the day.
```

### SYS-078 Verified email address

The system shall verify an email address with a one-time code before using it, and shall let the learner change their email address in the same way.

```req
id: SYS-078
title: Verified email address
type: functional
status: approved
priority: must
phase: pilot
parents: STK-054, STK-053
sources: D-102
verification: test
rationale: Receipts and notices must reach the right person. In the pilot, the email address is also how the tester signs in (D-102).
```

### SYS-079 Minimum age

The system shall create a learner account only for a person who has confirmed that they are at least 15 years old.

```req
id: SYS-079
title: Minimum age
type: functional
status: approved
priority: must
phase: launch
parents: STK-023
sources: D-021, D-203
verification: test
rationale: D-021 sets 15 as the lower limit. Without an eID, the learner's own confirmation is what the system can ask for (D-203). In the pilot, the PO chooses whom to invite.
```

### SYS-080 Free tier without an account

The system shall let a learner use the free tier without creating an account.

```req
id: SYS-080
title: Free tier without an account
type: functional
status: approved
priority: must
phase: pilot
parents: STK-025
sources: D-017, D-134
verification: test
rationale: Asking for an account before trying would stop many from trying (BG-005). Free progress stays on the device and carries over (SYS-096).
```

### SYS-177 Getting to know a new learner

After the first sign-in of a new account, the system shall ask the learner once, with every answer optional, for a name to call them by, a picture, a licence package, a level and the date of the planned theory test.

```req
id: SYS-177
title: Getting to know a new learner
type: functional
status: approved
priority: should
phase: pilot
parents: STK-064
sources: D-140
verification: test
rationale: The PO wants the app to know the learner after the first sign-in (D-140). The pictures are drawn and chosen, never uploaded, so that no photo of the learner is collected (STK-045).
```

### SYS-178 Answers kept with the account

The system shall keep the learner's answers to the questions of SYS-177 with the account, so that a device where the learner signs in shows them.

```req
id: SYS-178
title: Answers kept with the account
type: functional
status: approved
priority: should
phase: pilot
parents: STK-022, STK-064
sources: D-140
verification: test
rationale: A new phone greets the learner by name and starts where the old one did (SYS-074). The answers are personal data, deleted with the account.
```

## 2. Guardians and supervisors

### SYS-081 Invite a guardian or supervisor

The system shall let the learner invite a guardian or supervisor with a link, and revoke the access at any time.

```req
id: SYS-081
title: Invite a guardian or supervisor
type: functional
status: approved
priority: should
phase: launch
parents: STK-024
sources: D-021, OPP-05
verification: test
rationale: The learner decides who sees their progress.
```

### SYS-082 Guardian sign-in

A guardian or supervisor shall sign in with a one-time code sent to the email address that received the invitation.

```req
id: SYS-082
title: Guardian sign-in
type: functional
status: approved
priority: should
phase: launch
parents: STK-024, STK-057
sources: D-203
verification: test
rationale: The access is read-only, so an email code is enough. There is no password here either, and no eID (D-203).
```

### SYS-083 What a guardian or supervisor sees

A guardian or supervisor shall see only the learner's progress per test area, readiness estimate, exam simulation results and study plan.

```req
id: SYS-083
title: What a guardian or supervisor sees
type: functional
status: approved
priority: should
phase: launch
parents: STK-024, STK-045
verification: test
rationale: Coach conversations and personal data stay private.
```

## 3. Purchases

### SYS-084 Package offer

The system shall offer each package with access periods of 1, 3 and 12 months at prices set by the business owner.

```req
id: SYS-084
title: Package offer
type: functional
status: approved
priority: must
phase: pilot
parents: STK-026
sources: D-016, D-145, D-203, D-204
verification: test
rationale: This is the pricing model in D-016 with the access periods of D-203. Prices are a business setting. A bundle of several packages waits until there is more than one to sell. The pilot shows the offer and takes no payments (D-145, D-204).
```

### SYS-085 Access period

Access shall start at payment and end when the access period ends, without renewal or further charge.

```req
id: SYS-085
title: Access period
type: functional
status: approved
priority: must
phase: launch
parents: STK-026
sources: D-016, D-145, OPP-10
verification: test
rationale: No hidden renewal builds trust. The pilot takes no payments (D-145).
```

### SYS-086 Access end notice

The system shall show the end date of each access and notify the learner 7 days before it ends.

```req
id: SYS-086
title: Access end notice
type: functional
status: approved
priority: should
phase: pilot
parents: STK-026
sources: D-204
verification: test
rationale: Without renewal, learners need to know when their access ends. The access of an invitation ends too, so the pilot needs it (SYS-159).
```

### SYS-087 Extending access

When the learner buys access to a package they already have access to, the system shall extend the access from its current end date.

```req
id: SYS-087
title: Extending access
type: functional
status: approved
priority: should
phase: launch
parents: STK-026
verification: test
rationale: A learner who extends early shall not lose the remaining days.
```

### SYS-088 Web checkout

The system shall offer a checkout outside the app stores with payment by Swish and by card.

```req
id: SYS-088
title: Web checkout
type: functional
status: approved
priority: must
phase: launch
parents: STK-027
sources: D-018, D-145
verification: test
rationale: Web checkout is the cheapest channel (D-018). The pilot takes no payments, so the web checkout comes with the launch (D-145).
```

### SYS-089 In-app purchase

The system shall offer the packages as in-app purchases in the App Store and Google Play.

```req
id: SYS-089
title: In-app purchase
type: functional
status: approved
priority: must
phase: launch
parents: STK-028
sources: D-018
verification: test
rationale: The stores require in-app purchase for consumer digital content used in the app (D-018).
```

### SYS-090 One entitlement for all channels

A purchase made through any channel shall give the same access on all of the learner's devices.

```req
id: SYS-090
title: One entitlement for all channels
type: functional
status: approved
priority: must
phase: launch
parents: STK-022, STK-027, STK-028
sources: D-020
verification: test
rationale: A learner who buys on the web shall have access in the app, and the reverse.
```

### SYS-091 Information before payment

Before the buyer pays, the system shall show the price including VAT, the access period, the conditions of the pass guarantee and the information on the right of withdrawal.

```req
id: SYS-091
title: Information before payment
type: constraint
status: approved
priority: must
phase: launch
parents: STK-054, STK-029
verification: inspection
rationale: Swedish consumer law requires this information before a distance contract is made.
```

### SYS-092 Consent to immediate access

Before payment, the system shall ask the buyer to agree to immediate access and to confirm that the right of withdrawal is thereby lost, and shall record the answer with the purchase.

```req
id: SYS-092
title: Consent to immediate access
type: constraint
status: approved
priority: must
phase: launch
parents: STK-054
verification: test
rationale: Without this consent, the buyer keeps a 14-day right of withdrawal after using the content.
```

### SYS-093 Receipt

For a purchase outside the app stores, the system shall send the buyer a receipt by email with the seller's details, the package, the access period, the price and the VAT amount.

```req
id: SYS-093
title: Receipt
type: constraint
status: approved
priority: must
phase: launch
parents: STK-054
sources: ADR-009
verification: test
rationale: Consumer law requires a confirmation on a durable medium, and bookkeeping requires a receipt. For in-app purchases, the app store sends the receipt (ADR-009).
```

### SYS-094 Refund

The business owner shall be able to refund in full a purchase made outside the App Store, and every refund shall end the access that the purchase gave.

```req
id: SYS-094
title: Refund
type: functional
status: approved
priority: must
phase: launch
parents: STK-054
sources: D-203, ADR-007, ADR-009
verification: test
rationale: Refunds are needed for consumer complaints. The pass guarantee gives more time in place of money back (D-203). Only Apple can refund App Store purchases, so the business owner refers those buyers to Apple (ADR-009).
```

### SYS-095 Free tier contents

The free tier shall give access to a set of questions and one exam simulation per package, both chosen by the business owner.

```req
id: SYS-095
title: Free tier contents
type: functional
status: approved
priority: must
phase: pilot
parents: STK-025
sources: D-017, D-134
verification: test
rationale: The size of the free tier is a business setting that the PO can tune.
```

### SYS-096 Free progress carries over

When a free-tier learner creates an account or buys, the system shall keep the progress they made in the free tier.

```req
id: SYS-096
title: Free progress carries over
type: functional
status: approved
priority: must
phase: pilot
parents: STK-025
sources: D-134
verification: test
rationale: Losing progress at purchase would punish the learners we want to convert.
```

### SYS-176 Car B free tier

The car B package for Sweden shall give its free tier five practice questions and an exam simulation of ten other questions, two from each test area, with a pass mark of eight correct answers, a time limit of seven minutes and extended time limits of 11 and 13 minutes.

```req
id: SYS-176
title: Car B free tier
type: constraint
status: approved
priority: must
phase: pilot
parents: STK-025
sources: D-134
verification: inspection
rationale: The PO set the free taste (D-134). Seven minutes for ten questions keeps the pace of the full test, 50 minutes for 70 questions, and a pass at eight is its share of 80 %. The extended limits keep the ratio of SYS-018, 1.5 and 1.8 times the time limit. The values are content data and can change with the package.
```

### SYS-203 Free situations

The free tier of each package shall hold three traffic situations: one right-of-way order, one decision and one stopping distance.

```req
id: SYS-203
title: Free situations
type: functional
status: approved
priority: should
phase: pilot
parents: STK-025, STK-065
sources: D-146
verification: test
rationale: The situations are what makes Teoriproffs different, so a learner who tries it for free meets one of each kind of the pilot (D-146). They are marked as free in the content, as the free questions are (SYS-095).
```

### SYS-219 Free moments

The free tier of each package shall give access to the lessons and checks of the first three moments of the package's plan.

```req
id: SYS-219
title: Free moments
type: functional
status: approved
priority: should
phase: pilot
parents: STK-025
sources: D-156
verification: test
rationale: A new or doubtful learner sees what a lesson and its check are before signing in or buying (D-156). The first three moments of the plan are the most basic, so they show the book without giving it away. They follow from the plan's order and need no mark in the content.
```

### SYS-226 Free road signs

The free tier of each package shall give access to the road signs of the package's first sign category that has signs.

```req
id: SYS-226
title: Free road signs
type: functional
status: approved
priority: should
phase: pilot
parents: STK-025
sources: D-189, D-193
verification: test
rationale: A learner gets a taste of every part before signing in or buying, the road signs too (D-193). In car B, the first category is the warning signs. It follows from the order of the package's categories and needs no mark in the content.
```

### SYS-230 Recommended access period

The system shall recommend one access period to the learner: one that lasts until the planned test date, or the one of 3 months when no test date is planned.

```req
id: SYS-230
title: Recommended access period
type: functional
status: approved
priority: must
phase: pilot
parents: STK-026
sources: D-203, D-204
verification: test
rationale: The learner buys what lasts until the test and no more than that, which is the opposite of how a subscription is sold, and costs the learner less (D-203).
```

### SYS-231 Access period against the test date

For the access period that the learner chooses, the system shall show its last day and whether it lasts until the planned test date.

```req
id: SYS-231
title: Access period against the test date
type: functional
status: approved
priority: must
phase: pilot
parents: STK-026
sources: D-203, D-204
verification: test
rationale: The learner sees before the payment, and not after it, that an access period is too short.
```

### SYS-232 Way on after a purchase

After a purchase, the system shall show what the purchase opened and until when, and shall let the learner go on with what was locked.

```req
id: SYS-232
title: Way on after a purchase
type: functional
status: approved
priority: should
phase: launch
parents: STK-026
sources: D-203, D-204
verification: test
rationale: The learner gets what the offer promised, line by line, and does not have to find the way back to what they were about to do.
```

### SYS-097 Gift codes

The system shall let a buyer buy a gift code that gives a package with a stated access period to the person who redeems it.

```req
id: SYS-097
title: Gift codes
type: functional
status: approved
priority: should
phase: launch
parents: STK-031, STK-058
sources: D-020, D-203
verification: test
rationale: Parents and relatives often pay for a licence. The buyer pays on the web and sends the code, and the learner redeems it on the web, because a store app may not take codes from elsewhere (D-203, ADR-009).
```

### SYS-173 Free access codes

The system shall let the business owner create codes that each give one package for a stated access period, without payment, to the account that redeems the code.

```req
id: SYS-173
title: Free access codes
type: functional
status: approved
priority: must
phase: launch
parents: STK-061
sources: D-114
verification: test
rationale: A code can be given through any channel and works with every sign-in method (D-114). In the pilot, the invitations give the access (SYS-159).
```

### SYS-174 Ending given access

The system shall let the business owner end an access that an invitation or a free access code gave, before its end date.

```req
id: SYS-174
title: Ending given access
type: functional
status: approved
priority: must
phase: pilot
parents: STK-062
sources: D-114
verification: test
rationale: The business owner can take back access that was given by mistake or misused (D-114). Purchased access ends only through a refund (SYS-094).
```

### SYS-175 Klarna payment

The system shall offer payment by Klarna in the checkout outside the app stores.

```req
id: SYS-175
title: Klarna payment
type: functional
status: approved
priority: must
phase: launch
parents: STK-063
sources: D-127
verification: test
rationale: The PO wants Klarna next to Swish and card (D-127). It comes at the launch, because the pilot takes no money (D-039) and Klarna needs the buyer's billing data (ADR-007).
```

### SYS-233 Purchases and receipts

The system shall show the learner a receipt for each purchase of their account, and shall let the learner keep the receipt as a file.

```req
id: SYS-233
title: Purchases and receipts
type: functional
status: approved
priority: should
phase: pilot
parents: STK-054, STK-022
sources: D-206, D-207
verification: test
rationale: The buyer has to get a confirmation of the agreement in a form that can be kept (lag 2005:59, 2 kap. 4 §), and finds what they paid without looking for an email. The pilot takes no payments (D-145), so the PO tries it with made-up purchases (SYS-235).
```

### SYS-234 Settings in one place

The system shall show in one place every setting that the learner can change, together with what holds now.

```req
id: SYS-234
title: Settings in one place
type: functional
status: approved
priority: should
phase: pilot
parents: STK-016, STK-053, STK-064
sources: D-206, D-207
verification: test
rationale: The learner sees what holds without opening anything, and corrects what they have told the system in the same place.
```

## 4. Pass guarantee

### SYS-098 Engagement log

The system shall log, per learner and package, each question answered, each exam simulation taken with its result, and the study time per day.

```req
id: SYS-098
title: Engagement log
type: functional
status: approved
priority: must
phase: launch
parents: STK-030
sources: D-015
verification: test
rationale: Guarantee claims are judged against logged engagement (D-015).
```

### SYS-099 Guarantee eligibility

The system shall decide guarantee eligibility from the engagement log, using the guarantee conditions that applied when the package was bought.

```req
id: SYS-099
title: Guarantee eligibility
type: functional
status: approved
priority: must
phase: launch
parents: STK-029, STK-030
sources: D-015, D-203
verification: test
rationale: The guarantee holds when the learner was provklar on one of the last 7 days before the test, which the log of answers and exams shows (D-203). Conditions can change, but a buyer keeps the conditions they bought under.
```

### SYS-100 Guarantee claim

The system shall let a learner claim the guarantee by uploading a picture of the result of an official test that they did not pass, within the period stated in the conditions.

```req
id: SYS-100
title: Guarantee claim
type: functional
status: approved
priority: must
phase: launch
parents: STK-029
sources: D-203
verification: test
rationale: The picture proves the result, and its right answers in each test area say what to practise next (D-203). Claiming shall be simple for a learner who meets the conditions.
```

### SYS-101 Claim review

The system shall show the business owner each claim with its picture and the eligibility result, and let the business owner approve it or ask for a new picture.

```req
id: SYS-101
title: Claim review
type: functional
status: approved
priority: must
phase: launch
parents: STK-030
sources: D-015, D-203
verification: test
rationale: The extra time opens at once, and a person looks at the picture afterwards (D-203).
```

## 5. Learners without BankID

These requirements implemented D-043 for a launch with BankID. Since D-203 the account is enough for every learner, so they are deprecated and stay for traceability.

### SYS-163 Freja eID

The system shall accept Freja eID, in addition to BankID, for verifying the identity of a learner aged 18 or older.

```req
id: SYS-163
title: Freja eID
type: constraint
status: deprecated
priority: must
phase: launch
parents: STK-021
sources: D-043, D-203
verification: test
rationale: D-043 lets adults without BankID use another Swedish eID. Freja eID is an approved Swedish eID, and the ADR for the eID broker confirms that the broker covers it. Deprecated by D-203: no eID is needed.
```

### SYS-164 Purchase by a guardian

The system shall let a guardian verified with BankID buy a package for a learner aged 15 to 17 who has no BankID, and link the access to the learner's account.

```req
id: SYS-164
title: Purchase by a guardian
type: functional
status: deprecated
priority: must
phase: launch
parents: STK-058, STK-023
sources: D-021, D-043, D-203
verification: test
rationale: The guardian states the learner's date of birth and confirms that they are the learner's guardian. Checking guardianship against the population register is not planned, so the guardian's verified identity carries the responsibility. A guardian can buy for several learners, for example siblings. Deprecated by D-203: a guardian approves the purchase in the store, or buys a gift code on the web (SYS-097).
```

### SYS-165 Sign-in after a guardian purchase

A learner whose access was bought by a guardian shall sign in with a one-time code sent to the learner's own verified email address.

```req
id: SYS-165
title: Sign-in after a guardian purchase
type: functional
status: deprecated
priority: must
phase: launch
parents: STK-058
sources: D-043, D-203
verification: test
rationale: There is no password here either. The email address is verified as in SYS-078. Deprecated by D-203: every learner signs in with a code by email (SYS-073).
```

### SYS-166 One device after a guardian purchase

The system shall allow only one signed-in device at a time on an account whose access was bought by a guardian, and shall sign out the other device when a new device signs in.

```req
id: SYS-166
title: One device after a guardian purchase
type: functional
status: deprecated
priority: must
phase: launch
parents: STK-058, STK-021
sources: D-043, D-203
verification: test
rationale: Without the learner's own eID, a single device makes the account harder to share (D-043). Moving to a new phone still works: signing in on it signs out the old one. Deprecated by D-203: the same limit of 3 devices holds for every account (SYS-076).
```

### SYS-167 Moving to the learner's own eID

When a learner whose access was bought by a guardian verifies with their own eID, the system shall keep the account's access and progress and apply the rules for eID-verified accounts.

```req
id: SYS-167
title: Moving to the learner's own eID
type: functional
status: deprecated
priority: should
phase: launch
parents: STK-058, STK-022
sources: D-043, D-203
verification: test
rationale: Learners often get BankID later, for example at 18, and shall lose nothing when they do. Deprecated by D-203: no eID is needed.
```

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version with SYS-070 to SYS-101, approved by the PO's merge. |
| 1.1 | 2026-12-05 | Change request for D-043: SYS-163 to SYS-167 added for learners without BankID. SYS-070 now cites D-043, and SYS-076 applies to accounts verified with the learner's own eID. |
| 1.2 | 2026-12-07 | Clarification: SYS-093 applies to purchases outside the app stores, and the business owner refunds purchases outside the App Store (SYS-094). The stores send their own receipts, and only Apple can refund App Store purchases (ADR-009). |
| 1.3 | 2026-12-10 | Change request for D-114: SYS-173 adds free access codes, and SYS-174 lets the business owner end access that an invitation or a code gave. |
| 1.4 | 2026-12-14 | Change request for D-127: SYS-175 offers payment by Klarna from the launch. SYS-088 keeps Swish and card for the pilot. |
| 1.5 | 2026-12-16 | Change request for D-134: the free tier without an account comes into the pilot. SYS-080, SYS-095 and SYS-096 move from the launch to the pilot, and SYS-080 becomes a must. SYS-176 is new: the free tier of car B gives five practice questions and an exam simulation of ten other questions in seven minutes, with a pass mark of eight. |
| 1.6 | 2026-12-18 | Change request for D-140: SYS-177 gets to know a new learner once after the first sign-in, and SYS-178 keeps the answers with the account. |
| 1.7 | 2026-12-20 | Change request for D-145 and D-146: SYS-084, SYS-085 and SYS-088 move from the pilot to the launch, because payments wait until all functions work well. SYS-203 puts three traffic situations in the free tier of each package. |
| 1.8 | 2026-12-21 | Change request for D-156: SYS-219 gives the free tier the lessons and checks of the first three moments of the plan. |
| 1.9 | 2026-12-23 | Change request for D-189 and D-193: SYS-226 gives the free tier the road signs of the first sign category, so that it has a taste of every part. |
| 1.10 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. No requirement changes its meaning (WP-159). |
| 1.11 | 2026-12-24 | Change request for D-203 and D-204: SYS-084 offers 1, 3 and 12 months in place of 3, 6 and 12, without a bundle until there is more than one package, and moves to the pilot, which shows the offer without taking payments. SYS-086 moves to the pilot, because the access of an invitation ends too. SYS-230 recommends an access period, SYS-231 shows whether it lasts until the test, and SYS-232 leads the learner on after a purchase. They are in review until the PO has accepted them (WP-080). |
| 1.12 | 2026-12-25 | Change request for D-203, which the PO decided in chat: the account is enough to buy and use a package, without BankID or another eID, and the pass guarantee gives more time in place of money back. SYS-070 to SYS-072 and SYS-163 to SYS-167 are deprecated. SYS-073 signs in with a code by email, SYS-076 limits the devices of every account, SYS-079 asks the learner to confirm the age, and SYS-082 needs no BankID. SYS-099 to SYS-101 take the picture of the result, and SYS-094 no longer serves the guarantee. SYS-097 moves to the launch, because a guardian buys a gift code on the web. The PO's merge approves them (WP-080). |
| 1.13 | 2026-12-25 | SYS-084, SYS-086 and SYS-230 to SYS-232 are approved, as the PO approved the flow and the design of Hela vägen in chat (D-203, D-204). The PO's merge baselines them (WP-080). |
| 1.14 | 2026-12-25 | Change request for the settings (D-206, D-207): SYS-233 shows the purchases and their receipts, which the learner can keep as a file, and SYS-234 has every setting in one place with what holds now. The PO approved the flow and the design in chat, and the merge baselines them (WP-076, WP-167). |
