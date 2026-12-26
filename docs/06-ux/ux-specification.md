---
id: UXS-001
title: UX Specification
type: specification
status: draft
version: 0.71
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
---

# UX Specification

This document is a brief for a UX designer. It describes the screens, flows and components of the Teoriproffs learner app and of the pilot's web pages. A designer can turn it into flows, wireframes, a visual design and a component library.

The document says what each screen must show and do, and in which states. It does not say how anything should look: that is the designer's work.

Each screen names the software requirements that it serves: SWR-APP for the app and SWR-WEB for the web pages, in [docs/04-software/](../04-software/). The PO has approved the requirements, and tests check them. Where this document and a requirement differ, the requirement applies and this document is corrected. Text marked **Proposal** is a suggestion that the designer may change.

## 1. Scope

| In scope | Out of scope |
|---|---|
| The learner app: on Android for the pilot, and also on iPhone from the launch (D-110) | The admin tools, which are command-line scripts in the pilot |
| The pilot's web pages: the checkout, the privacy notice and terms, and the open-source notices | The content tool (EP-017) and the system for driving schools (EP-020) |
| The launch screens in short (section 9), so that the design leaves room for them | Logo, brand, marketing site and store listings, unless the PO adds them (section 15) |

The work has three phases:

- **Pilot:** a closed test with invited testers, car B only, on Android (D-036, D-038, D-110).
- **Launch:** the public launch in Sweden, in both app stores.
- **Later:** after the launch.

## 2. The product in brief

Teoriproffs is the name of the app (D-198). It helps learners in Sweden pass Trafikverket's theory test (kunskapsprov) for the car licence, category B.

The official test has 70 multiple-choice questions. 65 of them are scored and 5 are trial questions, and the learner cannot tell which ones are trial questions. A learner passes with at least 52 correct answers of the 65. The time limit is 50 minutes, or 75 or 90 minutes for learners with extended time. The questions come from five test areas:

- Fordonskännedom och manövrering (vehicle knowledge and manoeuvring);
- Miljö (environment);
- Trafiksäkerhet (traffic safety);
- Trafikregler (traffic rules);
- Personliga förutsättningar (personal conditions).

The app offers:

- **Practice** with an explanation for every option and the legal source behind it. The learner can open the wording of the law.
- **Adaptive practice.** The app chooses the questions that the learner most needs, and repeats them at growing intervals.
- **An exam simulation** that follows the official format and time limit.
- **A readiness estimate:** the chance to pass the official test, and the expected result per test area.
- **An AI coach.** The learner can ask a follow-up question about any question. The answers cite the law and are always marked as AI.
- **Road signs:** a library and practice.
- **Four languages:** Swedish, English, Arabic and Somali, with a switch of language per question and read-aloud.
- **Offline use.** Everything except the coach works without a connection.

The PO sees the main advantages in AI, content quality and the breadth of languages (D-008). The main pain of learners today is static, repetitive questions (D-009).

## 3. Users and how they use the app

| User | Who they are | What they need | Phase |
|---|---|---|---|
| Learner | 15 years or older (D-021) and preparing for the car theory test. Many read Swedish as a second language and prefer Arabic, Somali or English (D-007). | Practise in short sessions, understand why an answer is right, know when they are ready, and study in their own language. | Pilot |
| Pilot tester | A learner whom the PO invites. The pilot needs at least 20 testers for four weeks (D-040). | Install the app, sign in with the invited email address, report errors and answer surveys. | Pilot |
| Buyer | A learner, or a guardian who buys for a learner aged 15 to 17 (D-043). | Choose a package and an access period, and pay. | Pilot in test mode, launch |
| Guardian or supervisor | A person whom a learner links to their account (D-021). | Follow the learner's progress. They get no study functions (SWR-APP-092). | Launch |

How the app is used:

- **On a phone**, often in one hand and in short sessions: on the bus, in a break or in the evening.
- **Often offline** or on a weak connection. Study never waits for the network (SWR-APP-127, SWR-APP-130).
- **On mid-range Android phones.** The reference device for the performance requirements is a Samsung Galaxy A14 (SWR-APP-126, SWR-APP-128).
- **By people with different reading skills.** Some read slowly in the language they study in, and they use read-aloud or switch the language of a question.
- **With TalkBack, VoiceOver or large text** (SWR-APP-069 to SWR-APP-075).

## 4. Design principles

1. **Learning comes first.** A question screen shows the question and its options and nothing that competes with them. Each screen has one main task.
2. **The app shows why.** Every explanation shows its legal source, and the learner can read the law with one tap.
3. **Every language is equal.** Arabic, read from right to left, and Somali get the same quality as Swedish. A learner who has chosen a secondary language can switch a question to it with one action and keep the answer (SWR-APP-062).
4. **The app is honest about AI.** Every coach answer is marked as generated by AI (SWR-APP-039, SWR-APP-040).
5. **The exam is like the real test.** It gives no sign of right or wrong until the learner submits it (SWR-APP-015).
6. **The app is accessible from the start.** It meets WCAG 2.2 AA in a light and a dark appearance (SWR-APP-069 to SWR-APP-075).
7. **The app is calm and respectful.** It has no ads and no tracking (D-017, SWR-APP-140). **Proposal:** no streaks, badges or pressure to come back. The app encourages with facts, such as "12 more answers until your readiness estimate".

## 5. Rules for every screen

### 5.1 Interface language and content language

The app has two kinds of language, and a screen can show both at once.

- **The interface language** is the language of buttons, headings and messages. The learner chooses Swedish, English, Arabic or Somali in the settings. At the first start, the app uses the device language when it is one of the four, and Swedish otherwise (SWR-APP-058).
- **The content language** is the language of a question, its options and explanations, and the names and meanings of road signs. The learner chooses a primary language, which is the interface language, and the content shows in it. The learner may also choose one secondary language in the settings, or none (SWR-APP-145, D-117). With a secondary language, a question switches between the two with one action, and the answer already given stays (SWR-APP-062). Without one, the question has no switch.
- **The wording of the law is always the official Swedish text**, also when the question is shown in another language. The law has no official translation. The screen must make clear that the text is the Swedish original.
- The language list shows each language's name in the language itself, such as "العربية" and "Soomaali", and also in the interface language when the two differ. The settings work like this today.

### 5.2 Right to left

- **In Arabic, every screen is mirrored** (SWR-APP-060). This covers the reading order, the back arrow, chevrons, progress bars, lists and swipe gestures.
- **Arabic content reads right to left also in a left-to-right interface** (SWR-APP-061). A question in Arabic is right-aligned inside a Swedish screen, and a Swedish question is left-aligned inside an Arabic screen. Every content component must handle both directions.
- **Mixed text keeps its order.** References such as "Trafikförordningen (1998:1276) 3 kap. 17 §" and speeds such as "50 km/tim" appear inside Arabic text.
- **Icons that point in a direction are mirrored**, such as arrows and chevrons. Icons that show an object are not, such as a clock or a speaker.

### 5.3 Text length

The questions are long, and the screens must never cut a question, an option or an explanation. These are the lengths in characters of the first 60 car B questions, which are drafts, and of their first translations:

| Text | Median | 90th percentile | Longest |
|---|---|---|---|
| Question, Swedish | 106 | 158 | 186 |
| Answer option, Swedish | 56 | 83 | 150 |
| Explanation of one option, Swedish | 139 | 211 | 541 |
| Question, English | 133 | 158 | 177 |
| Explanation of one option, English | 149 | 204 | 276 |
| Wording of one provision, Swedish | 409 | 912 | 1,324 |

- English texts are about 11 % longer than Swedish ones, and Arabic texts about 5 % shorter. Somali texts are not measured yet. **Proposal:** test the layouts with 1.4 times the Swedish length.
- Every text wraps, and every screen scrolls when its content does not fit.
- Buttons grow with their label. Nothing has a fixed width that a translation could overflow.
- Swedish and Somali have long words, such as "trafiksäkerhetsföreskrifter". Long words must not overflow at 200 % text size.
- The interface texts are in [apps/learner/src/i18n/texts/](../../apps/learner/src/i18n/texts/). Use the real texts in the designs, and the longest language when you test a layout.

### 5.4 Accessibility

- Every screen meets the WCAG 2.2 success criteria of levels A and AA, as EN 301 549 clause 11 applies them to apps. The app is tested with TalkBack in the pilot, and also with VoiceOver from the launch (SWR-APP-069).
- Every control has an accessible name, role and state that the screen reader announces (SWR-APP-070). For example, an answer option is a radio button with a checked state, and the save control announces whether the question is saved.
- Every touch target is at least 44 by 44 dp (SWR-APP-071). The app uses 48 dp today, and the designs should too.
- Images that carry information needed to answer, and image answer options, have a text alternative from the content (SWR-APP-072).
- All text scales with the system text size up to 200 %, and every screen keeps all its content and functions at 200 % (SWR-APP-073). Layouts that sit side by side at 100 % must stack at 200 %.
- The app has a light and a dark appearance. It follows the system setting, and the learner can choose either one in the settings (SWR-APP-074).
- Text and control borders meet the WCAG 2.2 AA contrast ratios in both appearances (SWR-APP-075): 4.5:1 for normal text, 3:1 for large text and 3:1 for the borders of controls.
- Colour is never the only sign of a state. Right and wrong always show an icon and a word as well (WCAG 1.4.1).
- **Colours of meaning (D-166).** Wherever a screen flags the state of an answer, a moment, a step or the plan, the state takes the colour of its meaning, with a dot, or for a moment the symbol of its state (C33), beside its words (C42, SWR-APP-203): red for a wrong answer and a moment not understood; orange for a moment partly understood and the checks of the moments behind wrong answers; green for a right answer, a moment understood and a step done; and grey for a moment not done and a pause. The plan's green stays the colour of progress and of Din plan, each part keeps its colour, and the app's blue marks the step that Börja starts. WP-141 (#310) brings the screens already built to the rule.
- The focus order follows the reading order, and it is mirrored in Arabic.
- **Proposal:** the screen reader announces the result of an answer when it appears, and animations follow the system's setting for reduced motion.

### 5.5 Offline use and the network

- **Without a connection**, practice, the exam simulation, explanations, provisions, road signs and progress all work (SWR-APP-130).
- **With a connection only:** sign-in, the coach, a purchase and the sending of reports. A report waits on the device until a connection returns (SWR-APP-054).
- The app syncs in the background (SWR-APP-086, SWR-APP-087), and the learner never has to wait for it. The one exception is the restore after sign-in on a new device (screen S05).
- **Proposal:** show that the device is offline only where it matters: on the coach, on a report that waits to be sent, and at sign-in. Study screens show no offline banner.

### 5.6 Feedback, sound and vibration

- **In practice**, the app marks the chosen option as right or wrong, and highlights the correct option, within 300 ms of the answer (SWR-APP-005).
- **In the exam**, no screen, sound or vibration may show whether an answer is right before the exam is submitted (SWR-APP-015). Choosing an option gives the same click for every option, and every button the same thud (SWR-APP-257, D-188).
- **Haptics** follow one rule in the whole app (D-190, SWR-APP-261). A press of a button, an icon, a row or a link gives one soft thud, also close, back and a tap outside a sheet. A choice, such as an answer, a language, a day or a checkbox, gives one short click, the same for every option, and none when the option is chosen already. What a press leads to has a haptic of its own: a right or a wrong answer to Svara in practice and in a check, in place of the thud, a sign-in code, the end of the first questions, a passed exam and a finished answer from the coach. A control that waits, a swipe and the phone's own Back give none. Vibrationer in S24 turns all of them off.
- **A press** has the shape of what the learner presses (D-186). A control with a shape of its own, such as a button, a pill or a card, changes its fill. A row or a link has no shape, so it gets a soft rounded ground behind its words (C49). No square corner sticks out past the round corners of a card, on any page.
- **One window at a time** (D-188). A sheet or a dialog that comes by itself waits until none has been open for half a second, so that it never comes over what the learner opened: first the popup of an exam that the learner left (C51) and the one that says that the free version is used up (C52), and then the popup of the free version (C53), Här står du (C44), the end of the access, its last seven days (C63), the survey (S22) and the reason after a break (S23) (SWR-APP-260, SWR-APP-264, SWR-APP-265, SWR-APP-108).
- **A lock explains itself** (D-193). What the learner cannot open shows a small lock, and a press on it opens a popup that says why and what opens it (C52), on every page. No page asks the learner to sign in or to pay in a notice that always stands there. A popup has one short row of text under its title, without a line break in it.
- **Proposal:** no sound effects in the pilot.

### 5.7 Interface texts

- The texts are plain, short and friendly, and they address the learner directly ("du" in Swedish).
- Claude writes the interface texts in all four languages. A native speaker reads the Arabic and Somali before the pilot (RISK-004).
- No text is part of an image, so that every text can be translated and read aloud.

### 5.8 Screen sizes

- The designs are drawn for 393 × 852 dp, the size of an iPhone 15. On a larger phone a screen grows its texts, controls, icons, corners and spaces by as much as the phone is larger in both directions, at most by a fifth, and the system text size applies on top. On a smaller phone it keeps the sizes of the design, and its texts wrap into more lines (D-136).
- A tall phone shows no empty space. A screen uses its extra height for larger texts and more room between its groups, and a short phone closes those gaps first, so that nothing scrolls at the normal text size. Home is the exception: it scrolls to its last door, so that each door keeps its room (D-157).
- Texts break into lines of even length. A text under a title never ends in a short line, a line never ends with a word of one letter, such as "i", and a short phrase never breaks: a non-breaking space binds its words.
- Every screen is checked at 360 × 720, 393 × 852, 412 × 920 and 448 × 997 dp, and at 200 % text size.

### 5.9 Pages follow the study

- Every page that shows the learner's study shows it as it is now (D-201, SWR-APP-300): when it comes into view after practice, an exam, a check, a lesson or a round of road signs, when a sync brings data from another device, and on a new day, also when the app has been open in the background. The learner never reloads a page, and no page says when it was last updated.
- Every answer counts, also a new one to a question that has come before, so a number on one page is the same on the others and grows with everything that the learner does.

## 6. Navigation and the map of screens

Today the app is a stack of screens. Home (S01) leads to the seven doors of D-163, to Framsteg with a tap on its head and to Inställningar, and every other screen has a back button.

**Decided (D-148):** Home is a hub, with no tab bar. Home shows where the learner stands, the next step with Börja, and one door to each part of the app, and scrolls to its last door under the next step and Börja, which stand still (D-157). The doors lead to Din plan, Teorikunskap, Vägmärken, Övning, Prov, Simulator and Övningskörning, in that order (D-163). Teorikunskap, Teoriproffs' own digital book, got its door on 2026-12-20 as Boken (D-154) and its name on 2026-12-21. Övning, where the learner practises many questions, sees their strong and weak test areas and gets ready for Prov, got its door on 2026-12-21 (D-163). Each part has a page of its own with its sub-pages. Each part has a colour of its own, which no other part shares, and every page of the part follows it. Din plan is green, the colour of progress, and its green deepens as the learner comes closer to provklar, from light at the start; the road of the plan is green behind the car, light where the plan begins and deeper up to the car. Every page shows its part's name at the top, next to the back button, in a tag of that colour, and is at most two steps from Home. The PO approved the design of Home and of the pages of the parts on 2026-12-20, and the [chart of the hub](../03-system/flowcharts/04-home/hub.drawio.svg) shows it. The pages of the parts are saved before their code, so the app does not have them yet (D-153). The PO approved the door of Boken and its pages on 2026-12-21, with Home's top as one card in the plan's green (D-157). The same day the PO approved a new design of Home (D-162, D-163): a head in the wave's blue that ends in an arc with the learner's card in its ring on its edge (C36), Din plan as a wide card with the road of the plan, the other parts as the rows of one white card (C37), and the foot as a white sheet with the next step over Börja (C38). WP-060 (#190) built Home with this design, with a head that shrinks to a slim bar as Home scrolls, which the PO approved on the phone (D-164), and WP-074, WP-125 to WP-128, WP-132 and WP-137 build the pages of the parts. The home screen must appear from the data on the device within 2.5 seconds of a cold start (SWR-APP-126, SWR-APP-127).

**Decided (D-161):** Until a part has its page, its door opens S42, a plain page that says that the part is under development, with the part's tag and the back button. Vägmärken opens the road signs (S18) as the app has them today, until the designed S18 is built. Simulator and Övningskörning open S42 until WP-127 and WP-128 build their pages. Din plan opens its page S32, Teorikunskap S39 and Övning S43 (D-163), and Prov S33, which WP-126 built in place of the start of an exam (S11, D-184).

The table lists the pilot's screens. "Built" means that a working version exists in the app today. "With its design" means that the screen is built as its screenshots in [mockups](mockups/README.md) show it; the other screens are plain test versions of their functions until their design is made (D-143). The designer may change everything about how a test version looks, and its flow where this document allows it. The [flowcharts](../03-system/flowcharts/README.md) show what each screen does today.

| ID | Screen | Built today | Work package |
|---|---|---|---|
| S01 | Home | Yes, with its design: the head, the seven doors and the foot, with the free tier and the locks | WP-060 (#190) |
| S02 | Sign-in: email address | Yes, with the terms of S04, and with its design | WP-011 (#46), WP-057 (#187) |
| S03 | Sign-in: code | Yes, with its design | WP-011 (#46), WP-058 (#188) |
| S04 | Accept the terms | Yes, as part of S02, with its design | WP-011 (#46), WP-057 (#187) |
| S05 | Restore after sign-in | No: the app goes straight on, and the first sync restores the data in the background | WP-026 (#87), WP-059 (#189) |
| S06 | Choose what to practise | Replaced by S43 | WP-007 (#42), WP-037 (#98), WP-137 (#304) |
| S07 | Practice question | Yes, without read-aloud in Somali | WP-007, WP-032 (#93), WP-037, WP-024 (#85), WP-031 |
| S08 | Answer and explanation | Yes | WP-007, WP-022 (#83) |
| S09 | Image in full screen | Yes | WP-007 (#42) |
| S10 | Wording of a provision | Yes | WP-007 (#42) |
| S11 | Exam start | Yes, with its design, as a sheet over the page where the exam starts | WP-008 (#43), WP-126 (#279) |
| S12 | Exam question | Yes, with its design | WP-008 (#43), WP-126 (#279) |
| S13 | Exam overview and submission | Yes, with its design | WP-008 (#43), WP-126 (#279) |
| S14 | Exam result | Yes, with its design | WP-008 (#43), WP-126 (#279) |
| S15 | Exam review | Yes, with its design | WP-008 (#43), WP-126 (#279) |
| S16 | Framsteg: where the learner stands, how it has gone and what raises the score | Yes, with its design (D-199, D-200) | WP-047 (#122), WP-073 (#203) |
| S17 | Coach | Yes, with its design apart from the AI notice, with the test coach of a development build and the history on the phone | WP-022 (#83), WP-137 (#304), WP-149 (#325) |
| S18 | Vägmärken: the groups, the signs that come next and the search | Yes, with its design (D-196) | WP-074 (#204) |
| S19 | A round of ten road signs, with its end in the pattern of S44 | Yes, with its design (D-196) | WP-075 (#205) |
| S20 | Report an error | Yes | WP-024 (#85) |
| S21 | Report an official result | Yes, from the progress and from Prov | WP-024 (#85), WP-126 (#279) |
| S22 | Survey | Yes | WP-035 (#96) |
| S23 | Reason after a break | Yes | WP-035 (#96) |
| S24 | Settings | Yes, with its design (D-207), without the reminders and the appearance | WP-076 (#206) |
| S25 | Change the email address | Yes, with its design (D-207) | WP-027 (#88), WP-077 (#207) |
| S26 | Privacy notice and terms | Yes, with its design (D-207), in Swedish | WP-011 (#46), WP-078 (#208) |
| S27 | Open-source notices | Yes, with its design (D-207) | WP-013 (#54), WP-079 (#209) |
| S28 | Hela vägen, the offer | Yes, with its design (D-204). The purchase opens at the launch (D-145), and a development build buys on its test server without money | WP-080 (#210) |
| S29 | Launch screen | Yes, with its design | WP-053 (#182) |
| S30 | Welcome tour | Yes, with its design | WP-055 (#185) |
| S31 | Getting to know a new learner | Yes, every page, with its design; the answers follow the account to every phone | WP-096 to WP-099 (#239 to #242), WP-095 (#238), WP-134 (#293) |
| S32 | Din plan: where the learner stands and the phase, today's session, Din vecka, and the plan moment by moment with every moment, the mistakes and the saved questions | Yes, with its design (D-165, D-166), without the forecast and the statuses that D-167 removed | WP-125 (#278) |
| S33 | Prov: the learner's exams, the start of the next one and the real test | Yes, with its design (D-184) | WP-126 (#279) |
| S34 | Simulator: the situation of the day, the ways to a scene of one's own, the kinds of situation and the learner's own scenes | No: designed and approved on 2026-12-26 (D-211), for the flow of D-209 and D-210 | WP-102 (#253), WP-127 (#280), EP-023 (#252) |
| S35 | Övningskörning: the recorded drives, and before a driving lesson | No: designed and approved on 2026-12-20 (D-148, D-153); the recorded drives come in the pilot (D-149) | WP-128 (#281), EP-024 (#271) |
| S36 | A situation of the simulator: who drives first, the learner who drives with a teacher, and the way to a stop | No: designed and approved on 2026-12-26 (D-213) | WP-102 (#253), WP-103 (#254), WP-104 (#255) |
| S37 | Recording a practice drive | No | WP-119 (#272) |
| S38 | A recorded drive: the route, the driving and its questions | No | WP-122 (#275) |
| S39 | Teorikunskap, named Boken until D-163: the test areas as chapters, with every moment and its state | Yes, with its design, and with the meaning of a state on a tap (C34, D-159) | WP-132 (#285), WP-152 (#329) |
| S40 | A lesson | Yes, with its design, without read-aloud, and with the description of each scene until the scenes play (WP-110), and with the easier reading of D-160 | WP-132 (#285), WP-129 (#282) |
| S41 | The check of a moment | Yes, with its design, without the practice of the moment after the check | WP-132 (#285), WP-129 (#282) |
| S42 | A part under development | Yes, for Simulator and Övningskörning (D-161) | WP-060 (#190) |
| S43 | Övning: the strong and weak test areas, and practice in each before an exam | Yes, with its design (D-175, D-176) | WP-137 (#304) |
| S44 | The end of a practice session: the answers, the area's share before and after, and where the mistakes and the minutes went. A round of the simulator has the same end, in coral | Yes, with its design (D-175), and for the simulator designed and approved on 2026-12-26 (D-213) | WP-137 (#304), WP-104 (#255) |
| S45 | AI-coachen: the coach's conversations, with a search and choices | Yes, with its design, which the PO approved on the phone on 2026-12-22 (D-180); its pictures come with WP-153 (#330) | WP-151 (#327) |
| S46 | A group of road signs, as a poster | Yes, with its design (D-196) | WP-074 (#204) |
| S47 | A road sign, in a sheet over the page | Yes, with its design (D-196) | WP-074 (#204) |
| S48 | A test area of Framsteg, in a sheet over the page | Yes, with its design (D-200) | WP-073 (#203) |
| S49 | The opened road, after a purchase of Hela vägen | Yes, with its design (D-204) | WP-080 (#210) |
| S50 | Settings of a tester, only in a development build | Yes, with its design (D-207); how the test went and its picture come with WP-081 (#211) | WP-166 (#349) |
| S51 | Purchases and receipts | Yes, with its design (D-207). The purchases of the stores come at the launch | WP-167 (#350) |

## 7. The screens of the pilot

Each screen lists what it is for, what it shows, what the learner can do, its states and its requirements. The components in brackets, such as (C07), are described in section 10.

### S01 Home

- **Purpose:** the place to start studying and to see how far the learner has come.
- **Shows:**
  - the package that the learner studies, such as car B;
  - the name and the picture that the learner chose, and the days left to the test (D-140);
  - the first step that the learner's level gives: the plan's first moment, questions from all test areas, or an exam simulation (SWR-APP-158);
  - where the learner stands, in the head (C36): the likely score with its range and the pass mark from the 20th answer, and before it how many answers are left (SWR-APP-174, SWR-APP-175). A tap on the head opens Framsteg (S16), which grows out of it (C57);
  - the seven doors, one to each part of the app (C37), and the settings button (D-163). The door of Vägmärken says how many signs the learner knows, "Du kan 84 av 324 skyltar", or "84 av 324" with "12 att öva igen" in the flag of wrong answers (C42, SWR-APP-284);
  - **Built by WP-136 (D-172):** the next step in the foot (C38), which is the step of now of today's session, the same step as Din plan's Börja (D-167), with its reason and Börja (SWR-APP-169, SWR-APP-170); once today's session is done, the foot's label asks Mer idag? over the step that comes next, with the reason Om du vill göra mer idag. On the test day, after the warm-up, Mer idag? offers another warm-up, since the plan has no new questions and no exam that day. Din plan's door (C37) shows the minutes studied today against the daily goal: Idag 7 av 30 min on a thin track in the plan's green, Klart för idag · 34 min in green once the goal is reached, and Provet idag on the test day, which has no goal (SWR-APP-211). After the 20th answer, Här står du (C44) shows the first result once (SWR-APP-182). The image is `docs/06-ux/mockups/04-home/s01-home-next.png`. The reasons:
    - the first step that the level gives: Här börjar planen. for the first moment, Så ser planen var du står. for questions from all areas, and Provet är snart. Se var du står. for an exam simulation (SWR-APP-158);
    - the warm-up on the test day: Lycka till idag. Bara frågor du kan. Under it, what to bring: Ta med giltig legitimation till provet. (SWR-APP-181);
    - the warm-up after a break: Välkommen tillbaka. Vi börjar med det du kunde.
    - the wrong answers of the latest exam simulation: Mest Fordonskännedom, från dagens prov., or från gårdagens prov. or från ditt senaste prov., and Frågorna du fick fel på i provet. when the release no longer has any of their questions;
    - the checks of the moments behind them: Momenten bakom felen i provet.
    - provklar: Du är provklar. Håll kunskapen varm. Without a test day: Du är provklar. Dags att boka provet.
    - the first moment of a day that a check showed not understood: Kontrollen visade en lucka. Läs igen.
    - 10 weak questions, the first step of a day (D-167): Frågor du har svarat fel på eller är osäker på.
    - an exam simulation: Nu övar du på hela prov.
    - the exam simulation in progress, which Fortsätt provet, in place of Börja, opens again (D-188): Provet som du har börjat på.
    - the moment of now in the plan's order, before the 20th answer: Nästa moment i planen.
    - the moment of now in the weakest test area: Trafiksäkerhet är ditt svagaste område.
    - the moment of now in another test area, by the order of the areas: Planen tar dina svagaste områden först.
  - a notice (C25) when a new version of the app is available, with Update now and Not now (SWR-APP-147, SWR-APP-148).
- **Actions:** open a part through its door, start the next step with Börja, open Framsteg with a tap on the head, and open the settings.
- **States:**
  - first start with no answers;
  - normal;
  - an exam in progress: as the app opens, a popup (C51) asks whether to go on with it, or says that its time is over and offers the result. After Senare, the exam is the next step, and the button says Fortsätt provet (D-188);
  - the free version (D-191, D-193): nobody is signed in, or the account has no entitlement that holds today, and the release has a free tier (SWR-APP-095, SWR-APP-096). Every part gives a taste: the free questions, the short free exam, the first three moments of the plan and the first group of road signs, so no door is locked. Once without an account, and once for each account, a popup (C53) says what the free version holds. The foot leads first through what is free. When nothing free is left to do, the next step shows a small lock and "Ingår i Hela vägen", with "Med Hela vägen fortsätter planen här." and the button "Lås upp", which opens the popup of the lock (C52) (SWR-APP-266). The head says "Med Hela vägen ser du hur nära godkänt du är.", because the free questions are too few for a likely score. Without an account, a tap on the head opens the popup that says that Framsteg needs one;
  - no access to the package and no free tier: instead of the entries to practice, the exam and the road signs, the reason: nobody is signed in, with the button to sign in (S02), or the account has no entitlement that holds today, with the button to Hela vägen (S28). The settings stay;
  - the access has ended (SWR-APP-144): a sheet (C31) over any page, "Hela vägen har tagit slut", says that the answers and the progress are still there, and the free version goes on;
  - the last seven days of the access: a popup (C63) says once how many days are left (SWR-APP-108);
  - no content on the device, which only a broken installation shows;
  - a new version offered: downloading it, which ends with a restart; or the download failed, with a new try.
- **Design:** the drawings in [mockups/04-home](mockups/04-home/README.md), which the PO approved on 2026-12-20, and with Boken's door, the green card on top and the doors that scroll on 2026-12-21 (D-153, D-157). The PO approved a new design the same day, which replaces the green card on top (D-162, D-163): the head (C36), the doors (C37) and the foot (C38) in `home-doors-c.png`. WP-060 built it, with a head that shrinks to a slim bar as Home scrolls, which the PO approved on the phone (D-164), and the screenshots `s01-home.png`, `s01-home-scrolling.png` and `s01-home-end.png` show it. They show Home before the likely score, which the app shows once every test area of the package has questions, so `home-doors-c.png` keeps the drawing of it. `exam-left.png` in [mockups/06-exam](mockups/06-exam/README.md) shows Home with an exam in progress (D-188).
- **Requirements:** SWR-APP-001, SWR-APP-095, SWR-APP-096, SWR-APP-100, SWR-APP-126, SWR-APP-127, SWR-APP-144, SWR-APP-152, SWR-APP-017, SWR-APP-147, SWR-APP-148, SWR-APP-158, SWR-APP-174, SWR-APP-175, SWR-APP-258 to SWR-APP-260, SWR-APP-262, SWR-APP-265, SWR-APP-266, SWR-APP-268.

### S02 Sign-in: email address

- **Purpose:** the first step of signing in. In the pilot, only invited email addresses can create an account (SWR-API-012).
- **Shows:** an email field (C24), a short explanation that a code is sent by email, links to the privacy notice and the terms (S26), and the acceptance of the terms (S04).
- **Actions:** enter the email address and send the code, or try the app without an account with "Prova gratis utan konto", which opens Home with the free tier (SWR-APP-153).
- **States:** empty; invalid address; sending; sent; no connection; too many codes, at most 5 per hour (SWR-API-011); the address has no invitation. The app does not reveal an invitation: S03 says that a code went out if the address has one.
- **Design:** the screenshots in [mockups/02-sign-in](mockups/02-sign-in/README.md), which the PO approved on 2026-12-20: at rest, with the errors of an empty form, and while the learner types. The screen keeps the tour's wave, and its button stands where the tour's Get started stood.
- **Changed on the phone:** the PO settled three changes to the first drawings on 2026-12-17, and the screenshots show them. A small still picture of a sent letter, tilted over a soft hill, stands beside the title under the wave: from 84 dp wide on a screen 720 dp tall to 124 dp on one 1000 dp tall, and smaller where the wave or the title leaves less room. It never moves when an error appears. The privacy notice stands under the terms, apart from the acceptance. On a tall phone the content stands up to 24 dp lower, and its groups stand from 20 dp apart on a short phone to 28 dp on a tall one (5.8). With the keyboard open on a small phone, the round back button stays where it stands and the field stops under it, while the title, the picture, the explanation and the links fade where they would pass behind the back button or the button (WP-058).
- **Requirements:** SWR-APP-081, SWR-APP-153.

### S03 Sign-in: code

- **Purpose:** prove that the learner owns the email address.
- **Shows:** the address that the code went to, and a field for the 6-digit code (C24), which is valid for 10 minutes and for one use (SWR-API-009).
- **Actions:** enter the code, send a new code, change the address.
- **States:** empty; checking; the code is right; wrong code; expired code; the code is blocked after 5 wrong attempts (SWR-API-010); no connection. A new code can be sent 60 seconds after the last one, and at once after a wrong or blocked code.
- **Proposal:** fill in the code from the email when the platform offers it.
- **Design:** the screenshots in [mockups/02-sign-in](mockups/02-sign-in/README.md), which the PO approved on 2026-12-20: at rest with the number keyboard, a wrong code, and the right code of an account that exists. They show the changes below.
- **Changed on the phone:** the PO settled S03 on 2026-12-18 by the rule of flow and symmetry (D-138), which changes the first drawings.
  - **What stays from S02:** S03 keeps S02's wave, round back button, title line and picture box. Beside the title, an open envelope with the letter half out and the code as a row of six stars stands where S02's sent letter stands, at the same size, which both steps take from the wider of their two titles. The letter keyboard closes when the code goes out, so that S03 comes in where S02 stands: its content, with its button, moves in with the tour's page motion while S02's button fades out, and the number keyboard opens when S03 has come in.
  - **Under the cells:** a small timer, a ring that empties and "Koden går ut om 9:41", shows how long the code still signs in. When it runs out, S03 says that the code has expired, and the button sends a new code, as for a blocked code.
  - **The button and the advice:** the button stands under the timer with room above it, and the advice to look in the spam folder stands under the button with an icon of an envelope and a magnifier. Change address and the wait for a new code stand at the bottom, where the tour's dots stood.
  - **Typing:** the sixth digit signs in, also from autofill or a pasted code. With the number keyboard open, the title stays where S02's stands, and only the cells and what is under them rise, as far as the button needs to stay clear of the keyboard. On a small screen the rest moves up too, while the back button stays where it stands.
- **The right code:** after one second, a new account goes on to S31 (D-140). An account that exists is greeted by the name that its learner chose, "Välkommen tillbaka, Amina.", instead of "Du är inloggad." (SWR-APP-156), and goes on to S05 on a new device, or to Home.
- **More than one account on a phone:** each account has its own study. The first account on the phone takes over what the learner did without one, and another account starts with its own. After a sign-out, the study of that account stays in view until another account signs in (D-192, SWR-APP-268).
- **Trying it on a phone:** a development build without the API's address answers with a test server (D-137). The code 123456 signs in, 000000 is blocked, 111111 gets no answer, and every other code is wrong. The first right code for an address creates its account, so S31 follows, and a later one finds the account, until the app is reset in the settings. Three accounts, haidar@test.se, saif@test.se and test_tp@test.se, have Hela vägen, and every other address has the free version (D-191, SWR-APP-269) and can buy it on the test server (S28).
- **Requirements:** SWR-APP-081, SWR-APP-156, SWR-APP-268, SWR-APP-269.

### S04 Accept the terms

- **Purpose:** before the API creates an account, the person reads the privacy notice and the terms of use and accepts the terms. The API creates the account when it first takes a code, so the acceptance comes before the code is sent. In the pilot, it is part of S02.
- **Shows:** links to the privacy notice and the terms (S26), and an unchecked choice to accept the terms.
- **Actions:** accept and continue, or go back.
- **States:** not accepted: the button that sends the code stays enabled, and a tap on it shows an error at the choice and sends nothing; accepted.
- **Requirements:** SWR-APP-082.

### S05 Restore after sign-in

- **Purpose:** on a new device, bring back the learner's access, settings and progress.
- **Shows:** that the app is restoring the learner's data, and how far it has come.
- **States:** restoring, which may take up to 60 seconds (SWR-APP-085); done; no connection; error with retry.
- **Requirements:** SWR-APP-085.

### S06 Choose what to practise

- **Purpose:** choose the questions of a practice session.
- **Shows:** four kinds of session, each with its number of questions:
  - all test areas;
  - one test area, chosen from the five;
  - my mistakes: the questions whose latest answer was wrong, their number in the red flag of wrong answers (C42, D-173);
  - saved questions.
- **Actions:** start a session.
- **States:**
  - normal;
  - no mistakes yet, or no saved questions yet (C27);
  - a test area without questions;
  - no access to the package: the reason, as on S01, also when the screen is opened from elsewhere.
- **Notes:** the app chooses the questions adaptively within the chosen scope (SWR-APP-025 to SWR-APP-028). The learner does not choose single questions.
- **Requirements:** SWR-APP-001, SWR-APP-007, SWR-APP-008, SWR-APP-025.

### S07 Practice question

- **Purpose:** answer one question.
- **Shows** (D-175), in Övning's turquoise:
  - at the top, the close button and after it, in small type, a title of one line that names what the session practises: Blandade frågor, the name of the test area, Dina fel, Sparade frågor or Dagens pass (D-176), with the tally of the session under it from the first answer, such as "7 av 9 rätt"; and round tools at the right: only when the learner has a secondary language, one button that names the other language, AR while the question shows in Swedish and SV while it shows in Arabic (C12, D-117); then Spara (C14) and Lyssna (C13), which keep their places without it;
  - the test area of the question as a tag in Övning's colours, with room before the question; a session of one test area leaves the tag out, because its title names the area;
  - the question image (C08), with a button that opens it in full screen (S09), and under it the question text, as in the real test (D-181). Every question shall have a picture (D-176): until it has one, a drawing in Övning's colours holds the picture's frame, a road to the horizon with the sign of the question's test area, which screen readers skip;
  - the answer options, of which the learner selects exactly one (C07). The car B questions so far have three, and an option can be a text or an image. They stand in a new order each time that the question comes up, with the right one at another place than the last time, and stand still while the answer shows (D-202). The selected option takes Övning's turquoise.
- **Actions:**
  - select an option and answer with Svara;
  - switch the language;
  - read aloud;
  - save the question;
  - end the session with the close button, which shows its end (S44).
- **Haptics:** as in the whole app (section 5.6), the click for the option that the learner chooses and the thud for every button and round tool. Svara gives one of its own in place of the thud, for a right answer and a softer one for a wrong one (D-176, D-190).
- **States:** no option selected, with Svara dimmed; an option selected; answered, which leads to S08.
- **Notes:** the learner selects an option and then taps Svara, so that a slip of the finger does not count. The report of an error opens from the answer (S08).
- **Requirements:** SWR-APP-003, SWR-APP-005, SWR-APP-006, SWR-APP-062, SWR-APP-064, SWR-APP-072, SWR-APP-128, SWR-APP-129, SWR-APP-215, SWR-APP-216, SWR-APP-224, SWR-APP-225, SWR-APP-298.

### S08 Answer and explanation

- **Purpose:** show whether the answer was right, and why.
- **Shows** (D-175): the answer rises from the foot in the colour of right or wrong, as in Teorikunskap's check (S41):
  - "Rätt" or "Inte riktigt", with its symbol (C09);
  - the chosen option marked as right or wrong, and the right option in green with "Rätt svar" (C07);
  - the explanation of the chosen option (C10);
  - the legal basis of the question as one quiet link: its first section, with how many more it cites, such as "Trafikförordningen 3 kap. 69 § och 2 till", which opens the wording of all of them together (C11, S10, D-176). The rules come before the course plan, which says what the learner shall know and not why the answer is right;
  - "Fråga coachen" (S17) and "Rapportera fel" (C15, S20);
  - the tools at the top, as on S07;
  - "Nästa fråga", where Svara stood.
- **Actions:** read the explanation or the law, ask the coach, report an error, save, read aloud, switch the language, go to the next question, end the session.
- **States:** right; wrong; the coach unavailable (SWR-APP-042).
- **Notes:** the explanation of each option says why it is right or wrong. **Proposal:** let the learner also read the explanations of the options they did not choose.
- **Requirements:** SWR-APP-005, SWR-APP-006, SWR-APP-009, SWR-APP-010, SWR-APP-011, SWR-APP-035, SWR-APP-053, SWR-APP-062, SWR-APP-064, SWR-APP-215, SWR-APP-216, SWR-APP-221.

### S09 Image in full screen

- **Purpose:** look at a question image in detail.
- **Shows:** the image on black, as large as the screen allows, with the close button, a hint on how to zoom, and buttons that zoom out and in with the size between them, such as "200 %" (D-175).
- **Actions:** zoom to at least three times the size with the fingers or the buttons, pan, close.
- **States:** loading; shown; zoomed.
- **Requirements:** SWR-APP-004, SWR-APP-072, SWR-APP-223.

### S10 Wording of a provision

- **Purpose:** read the law that an explanation rests on.
- **Shows:** a sheet over the answer (C31, D-175), so that the learner keeps their place. The section is its title, such as "3 kap. 18 §", with the statute under it, such as "Trafikförordningen, SFS 1998:1276", then the full Swedish wording, and where and when it was taken. When the question cites more than one section, the title is "Lagstöd", and each section heads its own statute and wording, in the order the question cites them (D-176). Some sections are over 1,300 characters long and have numbered lists, and the sheet scrolls.
- **Actions:** read, scroll, copy the text with "Kopiera texten", go back with "Tillbaka till frågan".
- **States:** shown, also without a connection.
- **Requirements:** SWR-APP-011, SWR-APP-221.

### S11 Exam start

- **Purpose:** prepare the learner for an exam simulation, and keep a tap by mistake from starting one (D-184).
- **Reached from:** "Starta ett helt prov" on Prov (S33) and Övning (S43), and Börja on Din plan (S32) and Home (S01) when an exam is the next step. It is the same sheet (C31) over each of them.
- **Shows**, under Prov's drawing and "Ett helt prov":
  - "Som det riktiga provet." and "Frågor från alla fem områden.", or from Din plan and Home why the plan has an exam today (D-170);
  - the facts, one on each row: Frågor "70, varav 65 räknas", För godkänt "52 rätt" and Tid "50 minuter". A tap on Tid opens the three times, 50, 75 and 90 minutes, with "75 och 90 är till för förlängd provtid." and "Appen minns ditt val.";
  - the rules: "Rätt och fel ser du när du har lämnat in." and "Tiden går även om du lämnar appen.";
  - for the free exam, "Gratisprovet" with its own numbers and times.
- **Actions:** Starta provet; Inte nu, which closes the sheet; choose the time.
- **States:** the times closed or open; the free exam, before which a popup (C52) says that it is taken when the learner has submitted it already, with "Gör om gratisprovet" quiet under Se Hela vägen (SWR-APP-264).
- **Requirements:** SWR-APP-012, SWR-APP-013, SWR-APP-022, SWR-APP-100, SWR-APP-208, SWR-APP-246.

### S12 Exam question

- **Purpose:** answer the questions of the exam under time pressure, like the real test.
- **Shows** (D-184, D-187), in Prov's purple:
  - at the top, the close button, "Fråga 12" with "av 70" under it (C17), and round tools at the right: Översikt (C50), the other language (C12), Markera (C47) and Lyssna (C13);
  - under them, in the middle of the page, the time left in large type, such as 42:18 (C16);
  - the image, the question under it, as in the real test (D-181), and its options (C07) in an order of their own for each exam (D-202), of which the chosen one takes Prov's purple;
  - Föregående and the way on side by side, as two halves at the place of the main button: Hoppa över in white until the question has an answer, then Nästa, and Till översikten on the last question.
- **Actions:** select or change an option, mark the question or take the mark away, go to the previous or next question, open the overview, read aloud, switch the content language, leave the exam.
- **States:** not answered; answered; marked, with the note "Markerad, finns i översikten" for a moment; the first question, where Föregående waits, dimmed; the last question, which has no Översikt at the top, so that its button is the only way there; a question that is not translated, whose language button says so on a tap; the time that runs out, in colours that warm up. The exam shows no right or wrong, anywhere (SWR-APP-015).
- **Haptics:** as in the whole app (section 5.6), a short click when the learner chooses an option, the same whether the answer is right or wrong, and one deeper, softer thud for every button: those at the top and at the bottom, those of the overview (S13) and its bubbles, and those of the exam's sheets, unless Vibrationer is off (D-186 to D-188).
- **Motion:** a question changes at once. The overview comes in from the side while the question leaves to the other, side by side, with the spring of the welcome tour in 400 ms (D-135). The round button and the clock stand still, and the words between them fade out and the new ones in, where they stand. The overview stands ready before the tap, so that nothing is built while the two change places. With reduced motion the pages only fade.
- **Leaving:** the close button opens a sheet (C31): "Vill du avsluta provet?", "Du får inget resultat.", "Dina svar räknas som övning." and "Felen hamnar i Dina fel.", with Fortsätt provet and, quiet under it, Avsluta utan resultat, which goes back to where the exam began.
- **Notes:** every answer and mark is stored at once, so the exam survives a restart of the app (SWR-APP-018, SWR-APP-247). When the time runs out, the app submits the exam with the answers given (SWR-APP-017). When the learner closes the app in the middle of an exam, a popup (C51) asks about it the next time that it opens (D-188), and an exam still on the screen goes on without a question. The phone's Back goes between the question and the overview, so that an exam is never left by mistake.
- **Requirements:** SWR-APP-015 to SWR-APP-019, SWR-APP-062, SWR-APP-064, SWR-APP-216, SWR-APP-247, SWR-APP-249, SWR-APP-250, SWR-APP-257 to SWR-APP-259, SWR-APP-298.

### S13 Exam overview and submission

- **Purpose:** see which questions are answered, go to any question, and submit.
- **Shows** (D-184, D-187): at the top the way back, and "Översikt" with "64 av 70 besvarade" under it; the time left (C16), at the same place as over a question; how many questions have no answer and how many are marked, and "Tryck på en fråga för att gå till den."; and the answer sheet (C18), a bubble for each question in rows of seven, with its legend: Besvarad, Utan svar and Markerad.
- **Actions:** go to a question; "Svara på de 6 som är kvar", which opens the first question without an answer, with Lämna in provet quiet over it; and once every question has an answer, Lämna in provet as the button. Submitting asks in a sheet (C31): "Vill du lämna in provet?", how many questions have no answer and count as wrong, or "Du har svarat på alla frågor.", and the minutes left, with Lämna in and Fortsätt provet.
- **States:** some not answered; all answered; the confirmation; the time that runs out.
- **Motion:** as S12, back the other way.
- **Requirements:** SWR-APP-016, SWR-APP-019, SWR-APP-247, SWR-APP-248, SWR-APP-250.

### S14 Exam result

- **Purpose:** tell the learner whether they passed, and lead to what they missed.
- **Reached from:** the submission, the end of the time, Visa resultatet in the popup that says that the time ran out while the learner did something else (C51, D-188), and an exam in Dina prov (S33).
- **Shows** (D-184), under Prov's tag:
  - the title, one word with its symbol: "Godkänd" in green or "Underkänd" in orange, and under it what the learner gained since the exam before, such as "3 rätt bättre än förra provet.", or that the time ran out and the exam was submitted with the answers given;
  - the card on top: "Ditt resultat", "47 av 65 rätt", the bar against the pass mark across the card, "Godkänt är 52 rätt." and "Du var klar på 41 av 50 minuter.";
  - "Dina områden": each test area's share of right answers on its bar, the weakest first (C19);
  - "Momenten bakom felen": the three moments with the most missed questions, each with the symbol of its state (C33) and its number in red, and "Visa alla 12 moment". A tap opens the moment's lesson (S40);
  - "Gå igenom svaren": "Fel svar" with their number and "Alla frågor", which open the review (S15);
  - "Öva på de 20 felen" as the button while the exam has missed questions left to practise, with Klar quiet over it, and Klar as the button after that.
- **Motion:** the bar runs to the score in less than a second, and then the word comes in; a passed exam gives the haptic of a right answer. With reduced motion everything stands still at once. An exam opened from Dina prov stands still too.
- **States:** passed; failed; submitted when the time ran out; without missed questions; the free exam, where the row "Lås upp hela provet" leads on to the whole exam (C52).
- **Requirements:** SWR-APP-020, SWR-APP-212, SWR-APP-245, SWR-APP-251 to SWR-APP-255.

### S15 Exam review

- **Purpose:** learn from the exam.
- **Shows** (D-184, D-187), as practice shows an answer (S08) in Prov's purple: "Fråga 12" with "Fel 3 av 20" under it (C17), or "av 70" when every question is gone through; the image first as in S12 (D-181), the options in the order of the exam, the learner's answer, the right answer, the explanation with its one link to the legal basis, Fråga coachen and Rapportera fel. A question without an answer says "Inget svar". The tools at the top are Översikt (C50), the other language, Spara (C14) and Lyssna. Föregående and Nästa stand side by side as in the exam, with Klar on the last one. The buttons at the top and at the bottom give the thud of the exam's buttons (D-188).
- **The corrected overview**, which "Alla frågor" opens, and Översikt over a missed question; from a question of the whole exam, Back leads there: "18 fel, 2 utan svar" over the answer sheet (C18) with the legend Fel, Utan svar and Rätt. A tap opens a question, and the button goes through the missed ones.
- **Actions:** go through the questions, open the overview, save a question, open the law, ask the coach, report an error.
- **Motion:** the question and the overview change places as in the exam (S12). The feedback stands in place when a question comes.
- **Requirements:** SWR-APP-006, SWR-APP-021, SWR-APP-035, SWR-APP-053, SWR-APP-254, SWR-APP-257, SWR-APP-298.

### S16 Framsteg

- **Purpose:** show the learner where they stand, how it has gone since the first picture, and what raises the score (D-199).
- **Reached from:** the head of Home (S01), which grows down into the page (C57), and the tile Framsteg of Din plan (S32).
- **Shows** (D-200), in the blue of Home's head under its tag:
  - the head (C57) with the title "Här står du": the likely score as one big number with the points it is out of, how far it is from the pass mark, such as "6 rätt kvar till godkänt", "3 rätt över godkänt" or "Precis på godkänt", and its range with the pass mark. The learner's card stands in its ring where it stands on Home;
  - how often the learner would pass an exam today, on ten parts and in words (C58), such as "Idag skulle du klara provet 1 gång av 10.", from 150 answers on with at least 10 in each test area. Until then a bar shows how far that is, with "Svara på 96 frågor till, så ser du din chans.";
  - "Din utveckling": the likely score as a curve from the first picture to today, with the exams as dots (C59), and over it how much the score has changed, such as "Upp 17 rätt sedan 2 december", or "Upp 9 rätt på 30 dagar" once the first picture is older than that;
  - "Dina områden": each test area with the share, the bar and the order that it has in Övning (S43), and with how many percentage points it has changed in the same time, such as "+9" (C20). While an area has fewer than 10 answers, that place says how many each area lacks, such as "3 svar till";
  - "Ditt riktiga prov" with "Berätta hur det gick", the row of Prov (S33), from the test day on, and always without a test day;
  - "Så räknar vi", a quiet link last on the page.
- **Actions:** the button is the one of Övning (S43): the weakest test area, such as "Öva Trafikregler", or "Starta ett helt prov" once every area is at or over the pass mark. A session goes back to Framsteg when it ends, and the page has its new figures. A tap on a test area opens its sheet (S48), and a tap on the row of the real test opens the report (S21). "Så räknar vi" opens a sheet (C31) with "Dina svar", "Dina prov" and "Varför 9 av 10?" on a row each, and under them that the picture is an estimate and no promise.
- **States:**
  - before the 20th answer: the head counts the answers in the place of the score, "6 av 20 svar" with "14 svar till din första bild", a bar, and about how long is left, "Ungefär 7 minuter till, så ser du var du står.". A card, "Så växer bilden", says what comes after 20 answers, day by day and after 150 answers, and each test area says how many answers the learner has given in it (D-201);
  - a likely score without the chance to pass;
  - on the way, with both;
  - provklar: "Provklar sedan 27 dec" with a green tick in the place of the points to the pass mark, with the day that Din plan has;
  - the first day, when the curve is one dot: "Kurvan växer för varje dag du övar.";
  - a fall: "Ner 3 rätt" in the colour of the text, without a word of blame, or no change: "Samma som den 2 december";
  - the free version: the head says "Med Hela vägen ser du hur nära godkänt du är." and "Du ser också hur ofta du skulle klara provet.", with a lock on the ring, and a tap on it opens the popup of the lock (C52). Each test area says how many of its free questions have a right answer, such as "2 av 3 rätt", and the button is "Öva på gratisfrågorna";
  - the access has ended: the learner keeps the whole page, because the progress is their own (D-134), and the button practises what is free;
  - nobody is signed in: the page needs an account, which the popup of the lock says (C52).
- **Notes:** each thing has one figure in the whole app: the likely score is Home's, the share of a test area is Övning's, and provklar is Din plan's. The page says what holds now and how it has gone. It never forecasts, never promises that the learner will pass, and never advises against the test (D-167).
- **Design:** `s16-progress.png` and `progress-flow.png` in [mockups/08-progress](mockups/08-progress/README.md), which the PO approved on 2026-12-24 (D-200).
- **Requirements:** SWR-APP-031 to SWR-APP-034, SWR-APP-286 to SWR-APP-288, SWR-APP-291 to SWR-APP-295.

### S17 Coach

- **Purpose:** let the learner ask a follow-up question about the current question, for example "Why does the right-hand rule not apply here?".
- **Reached from:** the explanation (S08), the exam review (S15) and a conversation of AI-coachen (S45), with the tag and the colours of the part that opens it: Övning, Prov or Vägmärken (D-180).
- **Shows:**
  - **Before the first question:** a notice that the answers are generated by AI, which the learner must accept (C26).
  - **Under the title**, what the coach answers about: "Coachen svarar bara om frågan och teorin för körkortet." (D-175)
  - **The question** that the coach is about, with its right answer.
  - **A text field** that asks "Vad undrar du om frågan?", for the learner's question of up to 500 characters, with a counter (C24).
  - **The earlier questions and answers** of the question, kept on the phone, under a line with the day on which they were asked, such as "Idag" or "Igår" (D-179).
  - **Until the answer starts to arrive**, three dots that rise in turn in the coach's bubble, which stand still with reduced motion (D-177).
  - **The answer**, which appears as it arrives (C29). It has a label that says it is generated by AI, and the provisions that it cites appear under it and open their wording.
  - **The number of questions left today:** 3 a day in the free version and 20 with Hela vägen (D-178, SWR-AI-009).
- **Actions:** accept the AI notice, write and send a question, open a cited provision, go back. Skicka gives the thud of a button and a finished answer a success haptic, unless Vibrationer is off; an answer that finishes while the app is in the background gives a notification "Coachen har svarat", without the question or the answer. The app asks for leave to notify at the first question (D-179).
- **States:**
  - the AI notice;
  - empty;
  - sending, with the typing dots;
  - the answer arriving;
  - the answer complete;
  - the daily limit reached;
  - the questions of the day used up: a popup (C52) "Dagens frågor är slut". In the free version it says "Du får nya imorgon, eller fler redan nu.", with 3 and 20 a day side by side and Se Hela vägen. With Hela vägen it says "Du får nya frågor imorgon.", with OK (SWR-APP-231, SWR-APP-264);
  - without an account: "Fråga coachen" on the answer (S08, S15) shows a small lock, and a press opens the popup "AI-coachen kräver ett konto" (C52). After the sign-in, the coach opens about the same question (SWR-APP-152);
  - the coach unavailable, because of the network, the service or the monthly cost cap (SWR-APP-042). Everything else keeps working.
- **Notes:** the coach answers in the content language shown (SWR-APP-036). It answers only about the question and the theory for the licence, and declines any other topic in a sentence or two (SWR-AI-005), so that it is no general chat. A development build without the API's address has a test coach on the phone, so that the coach can be tried before the pilot's server runs (D-177): it writes word by word after 1.5 seconds that the AI coach is not set up yet, under the label "Förhandsvisning" instead of "Svar skapat av AI". The phone counts the questions of the day, and the count shows from the start. A release build without the address says that the coach opens when the pilot's server runs (D-116).
- **Requirements:** SWR-APP-035 to SWR-APP-042, SWR-APP-222, SWR-APP-228 to SWR-APP-235, SWR-APP-262, SWR-APP-264.

### S18 Vägmärken

- **Purpose:** learn what every road sign says, a round at a time, and look up a sign (D-189, D-196).
- **Shows**, in the yellow of the part under its tag:
  - the title "Vad skylten säger", and under it on a row each, the number of signs and groups, and that the app chooses the next sign from the learner's answers;
  - a card on top that names what the button starts, with the signs that the learner knows of all those that the learner may study on a bar, and five of the signs that come next as small pictures with the number of the others, such as "+5":
    - before the first answer: "Börja här" with the first group;
    - with signs to practise again: "Att öva igen" with their number, such as "12 skyltar";
    - on the way: "Öva härnäst" with the group of most of the coming signs;
    - when the learner knows every sign: "Du kan alla skyltar" with "Håll dem i minnet";
  - "Grupperna": the sign categories in the order of the package, each with its typical sign, its name, a bar and how many of its signs the learner knows;
  - the row "AI-coachen" with the number of the conversations about road signs, once the learner has any, which opens S45 with "Vägmärken" chosen (D-180);
  - in the free version, the row "Lås upp alla 324 skyltar", and a lock on the corner of the groups after the first (SWR-APP-267).
- **The search:** the magnifier in the bar gives its place to a field with the keyboard up, in the same bar, and the page fades in. It finds a sign by its name, its code, such as C39, or a word of its meaning. Each hit has its picture, its name, its code and group, and the symbol of its state, and opens in S47. A word that begins with the text comes before one that only holds it. In the free version, a hit in a locked group has the lock on its corner.
- **Actions:** "Öva skyltar" starts a round (S19). A tap on a group opens S46, and on a locked one the popup of the lock (C52).
- **States:** the four of the card; the free version; the search empty, with hits and without.
- **Design:** the drawings in [mockups/07-road-signs](mockups/07-road-signs/README.md), which the PO approved on 2026-12-23 (D-196).
- **Requirements:** SWR-APP-043, SWR-APP-100, SWR-APP-239, SWR-APP-262, SWR-APP-267, SWR-APP-272, SWR-APP-277 to SWR-APP-279.

### S46 A group of road signs

- **Purpose:** see a whole group at once, and where the gaps are.
- **Reached from:** a group of S18.
- **Shows:** the name of the group, and how to know its signs on the road, with a row for each sentence; a card with how many of its signs the learner knows, a bar with a stretch for each state, and the number of signs in each state (C55); the row "Läs lektionen" when the group's moment has a lesson in the package; and the signs as a poster (C54).
- **Actions:** a tap on a sign opens S47, the row opens the lesson (S40), and the button starts a round with the signs of the group, such as "Öva förbudsmärken".
- **States:** every sign new; on the way; every sign known; locked, when a link leads to a group that comes with Hela vägen.
- **Requirements:** SWR-APP-043, SWR-APP-267, SWR-APP-270, SWR-APP-280.

### S47 A road sign

- **Purpose:** one sign, large, with what it means and what it is easily taken for.
- **Opened from:** the poster of S46, a hit of the search in S18, and a sign at the end of a round.
- **Shows:** the code in a tag, the state with its symbol and its word, Lyssna, the picture on a tile, the name, the meaning, the paragraph behind it, and the card "Lätt att blanda ihop med": the signs that this learner has mixed it up with, and then those that look like it.
- **Actions:** "Föregående" and "Nästa", or a swipe, go through the signs of the page behind. The old sign fades out as the new one comes, and the tile, the texts and the buttons keep their places. "Klar" on the last sign closes the sheet. A tap on a sign of the card opens the two side by side (C56), and a tap on the paragraph opens its wording: the sign moves aside and the sheet takes the height that they need, and "Klar" brings the sign back.
- **States:** first, in the middle and last in the list; without signs that look like it; beside another sign; the wording of the law.
- **Requirements:** SWR-APP-043, SWR-APP-281, SWR-APP-282.

### S48 A test area

- **Purpose:** one test area: how strong the learner is in it, and where its mistakes are.
- **Opened from:** a test area on Framsteg (S16).
- **Shows**, in a sheet (C31):
  - the name of the area with its share of right answers, and the bar of S16 against the pass mark;
  - on two tiles, what the share was, such as "Upp från 55 %" with "sedan 2 december", and "96 av 112" with "frågor besvarade";
  - "Här sitter felen": the moments with the most of the area's questions in Dina fel, at most three, each with the symbol of its state (C33) and its questions in the red flag (C42), such as "6 fel", as under the result of an exam (S14).
- **Actions:** the button practises the area, such as "Öva Trafikregler" (S07), whose end goes back to Framsteg. A tap on a moment opens its lesson (S40), or the popup of the lock (C52) for a moment that comes with Hela vägen. "Stäng" closes the sheet.
- **States:** normal; "Oförändrat" without a change; "Första bilden" with "kom idag" on the first day; "3 svar till" with "behövs i området" for an area with fewer than 10 answers; "Inga fel kvar här" with a green tick; and without the card while no moment behind the mistakes has a lesson yet.
- **Requirements:** SWR-APP-034, SWR-APP-289, SWR-APP-290.

### S19 A round of road signs

- **Purpose:** learn ten signs at a time, those that the learner needs most (D-189).
- **Reached from:** the buttons of S18 and S46, "Öva skyltarna" at the end of the check of a moment about signs (S41), and "Öva 10 till" at the end of a round.
- **Shows:** the close button, the name of the part or of the group with how far the round has come, such as "3 av 10", the language button (C12) and Lyssna, and under the bar ten small parts that fill with each sign (D-196). Then one of two kinds of question:
  - the picture on a tile, "Vad betyder skylten?" and four names;
  - "Vilken skylt är det?" with the name, and four pictures, two on a row.
- **Actions:** choose, then "Svara". The feedback rises from the foot as in practice (S08): after a right answer the meaning and the paragraph, and after a wrong one "Inte riktigt" with the two signs side by side under "Du valde" and "Rätt svar" (C56). "Nästa skylt" goes on, and "Se resultatet" after the last sign.
- **States:** before a choice, chosen, right and wrong, for both kinds; a missed sign that comes back, with "en gång till" after its number; a text that is not translated, in Swedish with a note; the free version, which asks only about the signs of the first group.
- **The end**, in the pattern of S44: the title "Omgången är klar" with the signs and the minutes; a card with how many were right at the first try, how many signs the learner knows now, and what the round gave, such as "Du kan 3 skyltar till."; "Skyltarna i omgången" with the symbol of their new state on the corner, the missed ones first, where a tap opens S47, and "De du missade kommer igen nästa gång." under them; and Din plan with today's minutes. "Klar" goes back to where the round began, or to Teorikunskap after a check, and "Öva 10 till" over it starts the next round. The close button shows the end too, and a round without answers goes back without it.
- **Requirements:** SWR-APP-044 to SWR-APP-046, SWR-APP-267, SWR-APP-272 to SWR-APP-276, SWR-APP-282, SWR-APP-283.

### S20 Report an error

- **Purpose:** let a learner report a suspected error in a question. The PO fixes the content, and the reports improve its quality.
- **Reached from:** the answer in practice (S08), as a sheet over it (C31, D-175), and the review of an exam (S15), as a sheet too (D-184).
- **Shows:** one category from a fixed list, the chosen one in Övning's turquoise, and a comment of up to 500 characters, which is optional, with its counter.
- **Categories** (D-118):
  - the right answer is wrong;
  - the explanation is wrong or unclear;
  - the translation is wrong;
  - the image is wrong or unclear;
  - something else.
- **Actions:** choose a category, write a comment, send, cancel.
- **States:** not complete; sending; sent; saved to send later, when there is no connection (SWR-APP-054).
- **Requirements:** SWR-APP-053, SWR-APP-054, SWR-APP-221.

### S21 Report an official result

- **Purpose:** after the official test, the learner tells the app how it went. The PO uses the results to check the readiness estimate.
- **Reached from:** the row "Ditt riktiga prov" of Prov (S33), from the test day on (D-184), and of Framsteg (S16), from the test day on and always without a test day (D-199).
- **Shows:** the date of the test, the licence category (B), the number of the attempt, and the result, passed or failed.
- **Actions:** fill in and send, cancel.
- **States:** not complete; sending; sent; no connection.
- **Requirements:** SWR-APP-056.

### S22 Survey

- **Purpose:** the PO's short surveys during the pilot. The pilot's success criteria include a survey answer (D-040).
- **Shows:** once, at the first app start after the survey arrives without an exam in progress (D-188): its questions and their answer options.
- **Actions:** answer, or dismiss.
- **Requirements:** SWR-APP-120.

### S23 Reason after a break

- **Purpose:** learn why learners stop (D-002).
- **Shows:** when the learner opens the app after 14 days or more without use, the question why, with options and a free text field.
- **Actions:** answer, or skip.
- **Proposal:** these options, which the PO confirms (section 15):
  - I have passed the test;
  - I took a break;
  - the app did not help me;
  - I use another app or book;
  - something else.
- **Requirements:** SWR-APP-121.

### S24 Settings

- **Purpose:** the learner sees what holds now, and changes it with one press (D-206, D-207).
- **Reached from:** the gear in the head of Home (S01).
- **Shows:** every row has a drawing of its own on neutral linen, its name and what holds now (C64):
  - the head of Home, which stands still as the page opens: the blue, the arc and the learner's card in its ring, with the name and "Ändra namn och bild". Without an account, "Spara det du gör" and "Logga in" stand at the same places (SWR-APP-318);
  - a card whose first row says what the learner has (D-208, SWR-APP-348): "Du har Hela vägen" with "Till och med 20 mars 2027" or "7 dagar kvar, till och med 1 januari" (SWR-APP-107), or "Du har gratisversionen" with "Se vad som ingår i Hela vägen", "Köpet väntar på godkännande" or "Hela vägen tog slut 20 mars 2027". It opens S28, and it stands there without an account too. Under it "Köp och kvitton" for a learner who has bought something: "349 kr, 20 december 2026", "Väntar på godkännande" or "Återbetalt 22 december 2026" (SWR-APP-327). It opens S51;
  - "Ditt plugg": Körkort, Nivå and Provdag, "5 februari, om 42 dagar", "Idag, 5 februari", "Var 5 februari" or "Inget prov bokat än", with the day on the drawing of a calendar;
  - "Språk och ljud": Appens språk, Andra språk, Uppläsning, and Vibrationer, whose row is itself a switch (C65);
  - "Konto": the email address and Logga ut, with "Allt är sparat" or "12 svar väntar" beside the title (SWR-APP-324);
  - "Appen": "Version 1.0.0" with "Senaste versionen", or "Ny version finns" with a mark on its drawing, and "Se touren igen" (SWR-APP-320);
  - for a tester, "Test och utveckling", which opens S50;
  - three small links at the foot: Integritet and Användarvillkor (S26), and Öppen källkod (S27).
- **Sheets (C31):** a choice opens in a sheet over the page and holds at once. The button is Klar, and closing the sheet in any other way keeps the choice too (SWR-APP-317).
  - "Ditt kort": Förnamn eller smeknamn and the nine pictures of S31, with the learner's card beside the title, which follows every letter and press;
  - "Ditt körkort": the licences of S31, "Fler körkort kommer efter hand.";
  - "Din nivå": "Din plan ändras direkt." Each level says what it does: "Varje moment börjar med texten.", "Varje moment börjar med frågor." and "Nästa steg blir ett helt prov." (SWR-APP-319). In the free version, once its exam is taken, the third says "Varje moment börjar med frågor.", because the next whole exam comes with Hela vägen;
  - the app's calendar (C32) for the test day, with "Ta bort provdagen";
  - "Appens språk": each language by its own name;
  - "Andra språk": "Byt språk på en fråga med ett tryck.", Inget and the other three languages;
  - "Uppläsning": four speeds, and each is heard as it is chosen, in the sentence that stands above them (SWR-APP-325);
  - "Version 1.0.0": the day of the latest update and what the update server answers, always in the same places: "Letar efter en ny version", "Du har den senaste versionen" with Leta igen, "Det finns en ny version" with Uppdatera nu and Inte nu, or "Ingen uppkoppling" with Försök igen; and the switch "Uppdatera automatiskt", off until the learner turns it on (SWR-APP-146, SWR-APP-321, SWR-APP-322);
  - "Vill du logga ut?": "Allt du har gjort finns kvar på ditt konto.", and how many answers are sent at the next sign-in (SWR-APP-323). The settings stay open after it.
- **Motion:** from Home, the words of its head and the gear go out while the name and the way back come where they were, the two white cards of Home become the first two of the page, and the sheet at the foot goes down (C57). As the page scrolls, the head shrinks to a slim bar with the learner's card in it.
- **Later, each in its place:** the reminders in Ditt plugg (WP-139, SWR-APP-051), light or dark in Appen (WP-052, SWR-APP-074), and with the launch the signed-in devices, the learner's data to download and "Radera kontot" in Konto (SWR-APP-090, SWR-APP-123, SWR-APP-125).
- **Requirements:** SWR-APP-049, SWR-APP-058, SWR-APP-067, SWR-APP-083, SWR-APP-107, SWR-APP-142, SWR-APP-145 to SWR-APP-149, SWR-APP-157, SWR-APP-227, SWR-APP-316 to SWR-APP-327, SWR-APP-348.

### S25 Change the email address

- **Purpose:** change the address that the learner signs in with.
- **Shows:** the two steps of the sign-in (S02, S03) with other words, so that a learner who has signed in knows the way. "Byt e-post": "Vi skickar en kod till din nya adress.", the address of now, and the field of the new one. "Kolla din e-post": the six digits, how long the code holds and "Titta i skräpposten.". The API never says that somebody else has the address, so the text is "Om ingen annan använder adressen har vi skickat en kod till …" (D-138).
- **States:** as on S02 and S03. The learner's own address: "Det är redan din adress." (SWR-APP-326).
- **After it:** "Din adress är bytt.", and the learner is back in the settings (S24), whose row shows the new address with a check on its drawing.
- **Requirements:** SWR-APP-088, SWR-APP-326.

### S26 Privacy notice and terms

- **Shows:** the current privacy notice or terms of use under the slim bar of the settings, in the type of a lesson (S40): first "Version 1.1, gäller från 24 december 2026", then the title and the text with its headings. During the pilot they are in Swedish only, and another interface language says so.
- **Reached from:** the links at the foot of S24, and the sign-in (S02), where the page has no slim bar of the settings but its own way back.
- **Requirements:** SWR-APP-082, SWR-APP-083.

### S27 Open-source notices

- **Shows:** under the slim bar of the settings, "77 paket och 189 bibliotek", the title Öppen källkod and one line on what the page is. A white card has a row for each package with its name, version and licence, and another card each native library of the Android build with its Maven name. The full licence text opens under each row, in its original language, which is usually English, and a library's text ends with the notices of its NOTICE files.
- **Requirements:** SWR-APP-142.

### S51 Purchases and receipts

- **Purpose:** the learner finds what they have paid, and takes the receipt with them (D-207).
- **Reached from:** the row "Köp och kvitton" in the settings (S24).
- **Shows:** under the slim bar of the settings, "Betalt en gång, inget förnyas" and "Ditt köp", or "Dina köp" with more than one:
  - the latest purchase, open as a paper receipt (C66);
  - "Tidigare köp": a row for each earlier one, "1 månad" and "199 kr, 20 november 2026". A press opens its receipt in the place of the one above.
- **Actions:** the button "Ladda ner kvitto" makes a PDF named "Kvitto Teoriproffs 2026-12-20" and gives it to the phone, which saves, sends or prints it (SWR-APP-330). Under it "Se köpet i App Store" or "Se köpet i Google Play", for a purchase in a store (SWR-APP-333).
- **States:** refunded: "Återbetalt" on the paper, "Gällde till och med …" and "Återbetalt 22 december 2026" in the place of the VAT. A purchase on the test server: "Test" and "Inga pengar drogs". A purchase that waits: "Väntar", and that the receipt comes once the purchase is approved, without the button. Everything but the store's page works without a connection (SWR-APP-332).
- **The file:** the seller, the buyer, the number with the day and the time, the package with its last day, the price without VAT, the VAT and the total, how it was paid, and under "Det här gäller" the three sentences that the buyer agreed to (SWR-APP-331).
- **Requirements:** SWR-APP-327 to SWR-APP-333.

### S50 Settings of a tester

- **Purpose:** the PO tests the whole app from the first start to the day after the real test, without waiting and without paying (D-206). Only haidar@test.se has the page, also once its address has changed, in a development build. A release does not contain it (SWR-APP-334, SWR-APP-335).
- **Reached from:** the last row of the settings (S24), and the tag on Home (C67).
- **Shows:** the shape of the settings in their linen, with a road cone in the place of the learner's card. The title is "Appen idag", or the moment that holds, with "Se appen", which leads to Home:
  - "Kontot": Gratis or Köpt with one press, "Tid kvar" with Hela tiden, 7 dagar kvar and Har tagit slut, and "Simulera ett köp" with the package and how it ends, Betalt, Väntar på godkännande or Återbetalt. The receipt (S51) opens at once;
  - "Hoppa till": Första starten, Dag 1, Två veckor in, Provklar, Provdagen and Dagen efter, on a line, with "Nu" at the one that holds. Each asks first and lists what the app will hold;
  - "Ändra en sak": Dag, Innehåll, Uppdatering, and "Utan uppkoppling", whose row is a switch (C65) and puts the app as in flight mode (D-208, SWR-APP-349). What is not as in the real app stands in orange;
  - "Om bygget": the version, the content with its day, the answers to its questions on the phone and how many wait to be sent, with Dela, which hands them to the phone's own sheet as text (SWR-APP-345);
  - at the foot, "Nollställ appen", which asks first.
- **Requirements:** SWR-APP-334 to SWR-APP-347, SWR-APP-349.

### S28 Hela vägen

- **Purpose:** show what access to the package gives, which access period lasts until the test, and what it costs, and start the purchase (D-203, D-204). In the pilot nobody pays, and the purchase opens at the launch (D-145).
- **Opened from:** the popups of a lock (C52), of the free version (C53) and of the last seven days (C63), the notice that the access has ended, the page of a locked part, and the account in the settings (S24).
- **Shows:**
  - the head at night (C60): under the tag Hela vägen the title "Elins väg till godkänt", or "Din väg till godkänt" without a name that fits, and a row each "Alla frågor, hela prov och din egen plan." and "Du betalar en gång och inget förnyas."; and the learner's road with the car at a closed barrier and the flag on the test day, "Ditt prov 5 februari", or with "Välj provdag" at the flag;
  - the three access periods with their prices (C61), with the one that fits chosen and marked "Passar dig";
  - how far the chosen one lasts, "Räcker till provet och 43 dagar till" with a green check, or "Tar slut 16 dagar före ditt prov" with an orange mark, and under it "Gäller till och med 20 mars 2027."; without a test day "Välj provdag, så ser du vad som räcker";
  - "Det här öppnas": a row for each part that opens, with its drawing, what it gives and its number in the package's release, such as "2 140 frågor" (SWR-APP-306);
  - "Du vet när du är redo": Din plan, "Säger vad du gör idag", and Framsteg, "Visar din chans att klara provet", with the ten parts of Framsteg (C58);
  - the guarantee on the learner's own card: "Provklar men inte godkänd?", "Då får du 60 dagar till, gratis." and "Det gäller tills du klarar det.", with "Så fungerar garantin", which opens its three steps in a sheet (C31): "Appen säger provklar", "Inom 7 dagar före provet."; "Du laddar upp ditt resultat", "En bild från Trafikverket räcker."; and "Du får 60 dagar till", "Direkt, och igen vid nästa prov."; and under them "Garantin gäller alla tre paketen.";
  - "Bra att veta": the progress stays when the time has run out, the learner can sign in on 3 devices, and who is under 18 asks a parent before buying;
  - "Villkor", "Integritet" and "Återställ köp" as quiet links, and without an account "Har du redan Hela vägen? Logga in".
- **Actions:** choose an access period; choose, change or remove the test day in the sheet of the calendar (C32), which is the day of Din plan too; go on with "Köp 3 månader för 349 kr", which first signs in a learner without an account and then opens the sheet "Det här köper du"; restore a purchase.
- **The sheet "Det här köper du"** (C31): Hela vägen 3 månader, Gäller till och med, Förnyas Aldrig, Garanti 60 dagar till, which opens its terms, and "Att betala, med moms"; the box "Jag vill börja direkt och vet att ångerrätten på 14 dagar då inte gäller.", never ticked beforehand; "Betala 349 kr", which opens the store's own payment sheet, and Inte nu quiet under it.
- **States:**
  - a period that lasts until the test, one that ends before it, and no test day or one that has passed;
  - without an account, with the way to the sign-in; after the sign-in, the period that the learner chose is still chosen;
  - with access: by day, "Allt är öppet till och med 20 mars 2027." and "Det är 43 dagar efter ditt prov.", with "Det här är ditt" in place of the periods, and "Lägg till mer tid" quiet at the foot while a purchase can be made (SWR-APP-313);
  - more time, "Lägg till mer tid": "Du har redan till och med 20 mars 2027." and "Den nya tiden läggs till efter den dagen.", with the periods counted from that day, 1 month as the one that fits when the access already lasts until the test, and "Lägg till 1 månad för 199 kr" (SWR-APP-314);
  - the box is missed: "Kryssa i rutan för att gå vidare." in red under it;
  - the purchase was cancelled, was declined or found no connection: one row on top of the sheet, such as "Köpet avbröts. Inget har dragits." (SWR-APP-310);
  - the purchase waits for a parent: dawn, "Köpet är på väg", "En förälder behöver godkänna det.", "Sedan öppnas allt av sig självt.", and the period with "Väntar på godkännande" in place of the others. The road opens by itself when the answer comes. A purchase without an answer gives way to the offer after a day, and it belongs to the account, so that the page shows the offer when nobody is signed in (SWR-APP-311);
  - before the launch: "Köpet öppnar när Teoriproffs lanseras." over the button, which says "Fortsätt med det som är gratis" (SWR-APP-309);
  - a development build without the API's address: the test server asks, in a sheet that says that no money is drawn, how the purchase shall end (SWR-APP-315).
- **Words of the buttons:** "Se Hela vägen" leads to this page from a lock or a popup, because the learner has not seen the price there. "Köp" stands on this page, where the purchase begins, and "Betala" on the last button, which costs money.
- **Notes:** the page has no countdown, no price crossed out, no review and no promise to pass, and it never proposes a longer period than the learner needs. The app decides the access only from what the API returns, in every build (SWR-APP-100, D-191). A store app never names or links to the web checkout (SWR-APP-106).
- **Design:** `s28-hela-vagen.png` and `hela-vagen-purchase.png` in [mockups/10-access-and-purchase](mockups/10-access-and-purchase/README.md), which the PO approved on 2026-12-24 (D-204).
- **Requirements:** SWR-APP-100, SWR-APP-104, SWR-APP-105, SWR-APP-301 to SWR-APP-311, SWR-APP-313 to SWR-APP-315.

### S49 The opened road

- **Purpose:** the moment after the purchase: the learner sees that the road is open and has what the offer promised (D-204).
- **Reached from:** a purchase that was paid or approved (S28).
- **Shows:** by day, the head (C60) with "Vägen är öppen, Elin", "Allt är upplåst till och med 20 mars 2027." and "Du får kvittot på mejl.", the open barrier and the car on its way; and "Det här är ditt nu" with the rows of the offer, each with a green check on the corner of its drawing. After more time, the title is "Nu har du mer tid, Elin", the barrier is open from the start and the rows are "Det här är ditt", without the checks.
- **Motion:** in two seconds the barrier opens, it turns day and the car drives on, while the list of the offer rises to the place of the access periods and each part gets its check. With reduced motion the finished page shows at once.
- **Actions:** one button, which goes on with what the lock had stopped, such as "Fortsätt öva", or to Home with "Fortsätt". Back leads to the page that the learner came from, and never to the offer or a lock.
- **Requirements:** SWR-APP-312.

### S29 Launch screen

- **Purpose:** covers the cold start until the first screen is ready, and gives the brand a short moment, so the learner never sees a blank or jumping frame.
- **Shows:** the logo of Teoriproffs in the middle of the screen (D-198), on the app's milk white background, which fills the whole screen with no wave. The logo is a check mark whose long stroke is a green road with white lane lines, over the name in navy and green. At the bottom, a short line in the interface language says what the app is for: "Appen som hjälper dig att klara kunskapsprovet". It has no buttons.
- **Motion:** while the app loads, the system shows the plain background. The launch screen takes over in the same colour, which never moves or changes. Then the check is drawn in one sweep: its short stroke down to the turn, and from there the road and its edges up towards the horizon. The lane lines stream towards the viewer and slow down into their places, as when a car rolls to a stop. Meanwhile a brush paints the name below it, letter by letter, with a wet tip in a lighter colour, and the line at the bottom comes in with the last letter. The logo settles into its size as it is drawn. The finished logo stands still for 2 seconds and then fades into the first screen: under 5 seconds in all (D-132). A tap skips it. With reduced motion, the finished logo shows still for 2 seconds and then fades.
- **Notes:** screen readers skip it, and the popup of an exam (C51) or a prompt at the start (S22, S23) opens after it. The first screen renders below it from the start, and the 2.5 seconds of SWR-APP-126 count until it has rendered. The logo takes 76 % of the width of a phone and at most 460 dp, and the line at the bottom has room for twice the text size without touching it. The status bar has dark icons. The logo reads from left to right in every language. The app has only its light appearance until WP-052, and so has the launch screen, also when the phone is in dark mode.
- **Design:** the picture of the finished logo in [mockups/01-welcome-tour](mockups/01-welcome-tour/README.md). The PO approved the launch screen on 2026-12-24.
- **Requirements:** SWR-APP-150, SWR-APP-126.

### S30 Welcome tour

- **Purpose:** shows a new learner what the app gives before the sign-in (D-133).
- **Shows:** four pages under the raised brand wave, each with a picture, a title and a text. 1: the crossroads where every kind of vehicle meets, under the label "Körkortsteori". 2: a practice question, labelled "Scenariofrågor", with the right answer in green and the law. 3: the learner's question to the coach and the coach's answer, marked as made by AI, labelled "Skräddarsydd coach". 4: the six packages, of which car is here now, labelled "Allt i en app". At the bottom stand Skip, the dots and Next, and on the last page Get started above the dots.
- **Texts:** the titles stand in the middle, all on one line in one size: the largest at which the longest fits, at most the display size. Where that size would be less than 1.25 times the size of the text under the titles, as on a narrow screen, in a long language or at a large text size, every title breaks into its two lines instead. The text under a title starts at the page's margin, as the sign-in's texts do, and holds two sentences in three lines of even length. It grows from 16 sp on a screen 740 dp tall to 18 sp on one 880 dp tall (5.8).
- **Labels:** each names what its page shows, in a soft blue pill: a book on page 1, a signpost on page 2, the coach's own picture on page 3 and a grid on page 4. The label of page 1 is part of the picture and stands at its top, in the middle. The labels of pages 2 to 4 stand at the right, halfway between the wave and the page, where the wave rises and leaves more room than in the middle. Such a label fades out in the first 15 % of a swipe, before it reaches the wave, and the next page's label fades in at the end of the swipe.
- **Design:** the screenshots of the four pages in [mockups/01-welcome-tour](mockups/01-welcome-tour/README.md), which the PO approved on 2026-12-18 with the labels, the texts and the titles described here.
- **Motion:** the pages stand side by side and move with the finger. A page that leaves fades out and shrinks a little, while the next fades in. Skip and Get started hand over to S02 in place (D-135).
- **Notes:** the tour counts as seen as soon as the sign-in opens. A learner who closes the app on the sign-in gets Home without an account at the next start, not the tour.
- **From the settings:** "Se touren igen" (S24) opens the same tour. Its last page says Klar in the place of Kom igång, and Skip, Klar and Back all lead back to the settings (SWR-APP-320).
- **Requirements:** SWR-APP-151, SWR-APP-320.

### S31 Getting to know a new learner

- **Purpose:** once, right after the first sign-in of a new account, the app asks the learner five optional questions, so that it greets them by the name they chose and starts their practice where they stand (D-140).
- **Shows:** under the brand wave, a welcome, five questions, one to a page, and an end.
  - **The welcome:** "Kul att ha dig här." with the learner's licence card, still blank, large on a soft hill with confetti, Börja, and Svara senare in the middle of the quiet row. It has no back button.
  - **The questions:** each keeps the wave, the title line and the picture box of the sign-in (D-138), and from question 2 on the round back button. In the picture box, the learner's card stands in a ring of 104 dp: a track of 4 dp and an arc in the accent from the top, clockwise, which fills a fifth with each question and is full on question 5. The quiet row shows Hoppa över at the left and "Fråga 2 av 5" at the right, in the muted text colour.
    1. "Ditt namn": the field "Förnamn eller smeknamn". The letter keyboard opens when the page has come in, and the button stays above the keyboard.
    2. "Din bild": the initial and eight drawn pictures in the style of the coach, three by three. There are no photos.
    3. "Ditt körkort": the six package cards of the welcome tour. Car B is chosen, and the others are marked "Kommer" and cannot be chosen.
    4. "Din nivå": three choices, none chosen until the learner taps: "Jag har precis börjat" with "Vi börjar med grunderna.", "Jag har pluggat en del" with "Vi blandar frågor från alla områden.", and "Jag gör provet snart" with "Vi börjar med hela prov.".
    5. "Ditt prov": the field Provdag opens the app's own calendar (C32) in a sheet (C31) titled Provdag, the same on Android and iOS (D-141). It shows one month, Monday first, with today ringed and the days before today faded, and the arrows go to the months ahead, up to a year. A tap chooses the day, which the field and the card show at once, and Klar, where Fortsätt stands, closes the sheet. The choice "Jag har inte bokat provet än" rests the field.
  - **The card:** the licence card of D-130, which is the learner's own card, fills in with the answers: the picture, the name on its first line, "B Bil" on its second and "Prov 14 mars" on its third. Under the lines, inside the card's frame, stands the vehicle of the licence, the car for B, drawn as on its package card (D-141).
  - **The end:** "Nu kör vi, Amina." with "Körkort B, och provet är om 86 dagar. Du kan ändra dina svar i Inställningar.", or "Körkort B. Boka provet när du känner dig redo." without a day for the test. The card is large again and its green check comes on. The button is Till hemskärmen, or Fortsätt when S31 leads on to the offer (S28) or to what a lock had stopped.
- **Actions:** answer, Fortsätt, back, Hoppa över or Svara senare, and Till hemskärmen.
- **Rules:**
  - Every answer is optional. Fortsätt without an answer goes on, and the answer keeps its default: the initial, or a plain picture without a name, car B, from the basics, and no day for the test (SWR-APP-155). The first Svara senare or Hoppa över opens a sheet (C31) that says why S31 asks: "Därför frågar vi", three reasons with icons, "Vi kallar dig vid namn.", "Övningen börjar på din nivå." and "Vi räknar ner till ditt prov.", and the note "Det tar en minut, och du kan ändra svaren i Inställningar.". Its button, Svara nu, stands where Börja and Fortsätt stand, and the skip is its link, where and as the page shows it: Svara senare in the middle in the accent, and Hoppa över at the start in the muted text. Svara nu on the welcome goes to the first question, and on a question stays there. The sheet shows once in an introduction, and a later Hoppa över opens Home at once (D-141).
  - Back goes to the question before, which keeps its answer, and stops at the first question, which has no back button. There the phone's Back does what Hoppa över does, and on the welcome what Svara senare does (D-141).
  - S31 shows once for each account. If the app closes during it, the next start opens Home with the answers given so far. An account that exists never gets it (SWR-API-107).
  - A learner who signed in from a locked function gets that function at the end instead of Home (SWR-APP-152).
  - The answers are kept with the account (SWR-API-106) and can be changed in S24.
- **Motion:** between the questions, the tour's page motion. The wave, the ring, the button and the quiet row stand still, and only the card's content changes. As a question comes in, the ring grows by a fifth in 400 ms, eased out, and back takes the fifth away. From the welcome, the large card shrinks into the ring. From question 5, it grows out of the full ring, and its check comes on with the success haptic. While S03 says that the code was right, S31 is drawn, hidden, under it, and it moves in once it is laid out, so that it comes in whole. A sheet rises in 320 ms on the curve of the system's sheets over a screen that dims. Whatever closes it, it goes down in 280 ms from rest, speeding up and then slowing, while the dimming lifts with it. With reduced motion, only the fades remain.
- **Design:** the screenshots in [mockups/03-new-learner](mockups/03-new-learner/README.md), which the PO approved on 2026-12-20: the design with the ring, which the PO chose on 2026-12-18 over dots (D-140), with the changes of D-141. The content stands where S03's built content stands.
- **Requirements:** SWR-APP-154, SWR-APP-155, SWR-APP-049.

### S32 Din plan

- **Purpose:** the learner's own way to the test, made from the answers of S31, and the plan follower, which reads the learner's data after every step, goes to the weak spots first and says what holds now (D-148, D-155, D-165, D-167).
- **Shows**, in the order in which a learner asks: where do I stand, what do I do today, what did I do this week, and how far is the way to the test (D-166, D-167):
  - the part's name in the tag of its green next to the back button, as on every page of a part;
  - beside the title, the learner's own test day on the leaf of a calendar in the plan's green, which opens the calendar of the test date until the test day (SWR-APP-256, D-185);
  - the title, which says what holds now and never forecasts (SWR-APP-194, D-167): "Lycka till idag" on the test day; "Provklar" once the learner is provklar, with since when under it, such as "Sedan 27 december." and "Provet om 2 dagar.", or without a test date "Sedan 22 januari." and "Inget provdatum än.", each on a line of its own (D-168); the test date, such as "Provet 5 februari", with "Om 47 dagar." under it; and without a test date "Inget provdatum än", with "Planen säger till när du är provklar." under it;
  - the pause (C40), when the learner has studied before but not today or on the 3 days before: Paus as a flag in grey (C42), with two short lines of facts: Du pluggade senast i onsdags. Dagens pass är 20 minuter. Börja at the bottom starts today's session (SWR-APP-193). The plan has no other status: it never says whether the learner will make the test, and never advises the learner against taking it (D-167);
  - the phase, on the plan's green with the wave's contour lines: its name, "Fas 2 av 5", what the learner does in it, and the way through the five phases, the phases done in the plan's green and the phase of now filled as far as the learner has come in it: the answers out of 20 in Kom igång, the moments understood in Momenten, the days of the exam training gone in Provträning, and in full in Håll formen and Provdagen (SWR-APP-191, SWR-APP-192):
    - Kom igång: De första passen visar var du står.
    - Momenten: Ett moment i taget, ditt svagaste område först.
    - Provträning: Hela prov, och felen från dem.
    - Håll formen: Du är provklar. Håll kunskapen varm.
    - Provdagen: Lycka till. Bara frågor du kan.
  - the suggestion to book the test, for a learner without a test date who is provklar, as a white card with the plan's calendar over the phase: Dags att boka provet? Du är provklar: du skulle klara provet 9 gånger av 10. Välj en dag som passar dig, så följer planen dig dit. With Lägg in provdatum, which opens the test date (SWR-APP-196);
  - today's session (C41): "Dagens pass" with the minutes of the day against the daily goal, such as "7 av 20 min", and a line in the plan's green. Each step has the drawing of the part where it is done, its name, what it holds, such as "Kontroll och 10 frågor" or "Lektion, kontroll och 10 frågor", or for a moment about road signs "Lektion, kontroll och 10 skyltar" (SWR-APP-285), a flag where it is due (C42), such as "21 fel" in red on "Felen från provet igår", "6 med luckor" in orange on "Momenten bakom felen", and "10 frågor" on "Dina svaga frågor", which holds "Frågor du har svarat fel på eller är osäker på", and its minutes. The step that Börja starts stands on the app's light blue with "Nu" over its minutes. A moment done shows the state that its check gave (C33), such as Förstått, and another step done shows Klart in green. From the second step done in a day, the steps done fold into one row, "Gjort idag · 7 steg", with the drawings of the two latest parts as a stack, the latest in front, and, as flags (C42), how many checks gave each state, such as "3 förstådda" in green and "1 delvis" in orange; a day without a check has no flags. A tap opens the steps done, each as above, the chevron turns and they fade in, as a chapter of Boken opens, and a tap closes them again. The row is closed each time Din plan comes into view (D-169, SWR-APP-205). When an exam would follow the planned steps: "Imorgon väntar ett helt prov, 50 min." When no further step fits: "Klart för idag", the minutes of the day, and "Mer idag?" with the next step and its minutes, which "Ett steg till" at the bottom starts. A learner who is provklar keeps the knowledge warm with "Repetition", which holds "20 frågor": the plan's steps of repetition as one step (D-168). On the test day: the warm-up alone, "Uppvärmning", flagged "10 frågor du kan" in green, with its minutes and without the daily goal, and "Ta med giltig legitimation till provet." (SWR-APP-181, SWR-APP-187, SWR-APP-190, SWR-APP-205);
  - Din vecka (C39): the week's study time and the mean a day, the bars of the 7 days by part, the daily goal, where the time went, and the weeks before (SWR-APP-197 to SWR-APP-200). Before the first study: "Här ser du hur länge du pluggar varje dag, och i vilka delar av appen.";
  - the road of the plan, "Vägen till provet", with "16 av 60 moment förstådda": drawn as Home draws it, in one drawing, so that the road, its stops and the car share one centre line. Green behind the car, with the moments understood and those partly and not understood counted in flags with their symbols (C42), such as "2 delvis" and "1 inte förstått"; the car at the moment of now, in a white card outlined in the app's blue with "Nu", its minutes and its test area; the next moments with their test areas; "och 36 moment till"; and the finish line with the flag at the test, such as "Provet 5 februari" with "Provträning från 22 januari" (SWR-APP-165);
  - the plan's own pages as tiles: Alla moment ("60 i 5 områden"), Framsteg ("Trolig poäng 46 av 65"), Dina fel ("14 frågor", flagged in red) and Sparade frågor ("6 frågor"). A tile without questions, such as Dina fel with "Inga än", does not open (SWR-APP-210);
  - Börja at the bottom, which starts the first planned step of today's session (D-162). An exam in progress is the step of now, and not among those done, and the button says Fortsätt provet (D-188).
- **Actions:** start today's session; open a step of today's session with a tap: a step to come in its sheet (C43), with Börja for that step, a moment done in what its state means (C34) and a whole exam done in its review (S15) (D-170); open a moment of the road that is not understood in its sheet (C43); open a page of the plan; act on the suggestion to book the test; step Din vecka back and forward.
- **States:** before the first step, in the phase Kom igång with the first step from the level; the three learners of D-165: Noah without a test date, Elin in the phase Momenten and Amina in Provträning; a day that starts with a weak spot; paused; today's session done; provklar, with and without a test date; the test day; the free version, where the first three moments of the plan are open (D-156), today's session holds first the free steps that are left, a step that comes with Hela vägen shows a small lock in the place of its minutes, and the button says "Lås upp" when the step of now is one of them (SWR-APP-266); without animations; at 200 % text size.
- **Sheets (C31):**
  - The offer of reminders, once, the first time that today's session is done, at the time when the learner began that day, rounded to the quarter (SWR-APP-201): "En påminnelse varje dag?" Du började plugga kl. 19.08 idag. Vill du få en påminnelse kl. 19.15 varje dag? With Ja tack and Inte nu, and under them: Du ändrar det när du vill under Inställningar. The settings change it (S24).
  - The sheet of a step (C43), when the learner taps a step to come (SWR-APP-206 to SWR-APP-208, D-170). For Elin's moment after the step of now: "Cirkulationsplatser", Inte gjort, 7 min. Ett moment i Trafikregler, ditt svagaste område. Du gör kontrollen och sedan 10 frågor om momentet. With Börja and Inte nu, and under them: Anvisningsmärken står före i planen, men du väljer själv. A whole exam opens the start of an exam (S11) with the plan's reason (D-184). The practice of an exam's mistakes adds the test areas of its questions, the most first, such as Trafikregler 8 fel, and Se de 21 frågorna, which opens them in the exam's review.
- **Notes:**
  - The follower states facts and never presses: no exclamation marks and no words of blame (D-165). It never forecasts when the learner will be provklar, and never advises the learner against taking the test: whether to take it is up to the learner (D-167). Its colours follow their meaning, so red marks only what is wrong (D-166, section 5.4).
  - The time of a part goes to the part where the learner studied, wherever the learner started it, so Din plan has no colour of its own in Din vecka (SWR-APP-197).
- **Design:** `s32-plan.png` and `s32-plan-states.png` in [mockups/04-home](mockups/04-home/README.md), which the PO approved on 2026-12-21 (D-166). They replace the S32 of `home-parts.png`, approved on 2026-12-20, and are saved before the code of WP-125 (D-153). WP-125 drew the head, the suggestion to book and the states again for D-167, and the PO approved them on 2026-12-21 (D-168). `s32-plan-fold.png` shows the steps done of a long day folded into one row, which the PO approved on 2026-12-22 (D-169), and `s32-plan-step.png` a tap on a step, which the PO approved the same day (D-170).
- **Requirements:** SWR-APP-165 to SWR-APP-167, SWR-APP-181, SWR-APP-187 to SWR-APP-203, SWR-APP-205 to SWR-APP-210, SWR-APP-262, SWR-APP-266.

### S33 Prov

- **Purpose:** the page of the exams: how the latest one went, the way towards the pass mark, the day of the real test, and the start of the next exam (D-184).
- **Shows**, in Prov's purple under its tag, with the pattern of Övning (S43):
  - the title "Som det riktiga provet", and under it "70 frågor på 50 minuter." and "Du klarar det med 52 rätt av 65.";
  - a card on top: "Senaste provet" with "Godkänd" or "Underkänd" and its symbol, the score on a bar against the pass mark, such as "44 av 65", "Godkänt är 52 rätt." and "Du var klar på 41 av 50 minuter."; before the first exam "Börja här", "Ditt första prov", "Gör det när du vill." and "Din plan säger till när det är dags.";
  - "Ditt riktiga prov" with the day on the leaf of a calendar and the days left, such as "5 februari, 47 dagar kvar"; without a day "Välj dagen när du har bokat"; on the day "Idag, berätta sedan hur det gick"; and after it "Berätta hur det gick";
  - "Dina prov": each exam with its day, its minutes and its score on a bar, the newest first, with the legend "Godkänt 52" and a check beside a passed score. Up to four exams show whole. From the fifth, the three newest show, and "Visa alla 12 prov" under them opens the rest, which "Visa färre" folds again, so that the list never makes the page long; it is folded each time the page comes into view;
  - before the first exam, in the place of Dina prov, "Så går det till" in three steps: "Svara på 70 frågor", "Lämna in provet" and "Öva på felen";
  - "AI-coachen" with the number of conversations, when there are any (D-180).
- **Actions:** "Starta ett helt prov" opens the start (S11). While the latest exam has missed questions left to practise, "Öva på de 23 felen" stands quiet over it. A tap on an exam opens its result (S14). A tap on the real test opens the calendar (C32) in a sheet with Klar and "Ta bort provdagen", and from the test day on the report of its result (S21).
- **States:** before the first exam; after an exam, passed or not; the free version, with the free exam, its own numbers, "Starta gratisprovet" and the row "Lås upp hela provet", which opens the popup of the lock (C52); too few questions in the package for an exam, where the card says so and the button waits in grey. An exam in progress opens at once in place of the page.
- **Design:** `s33-exam.png` and `exam-flow.png` in [mockups/06-exam](mockups/06-exam/README.md), which the PO approved on 2026-12-23 (D-184).
- **Notes:** in the pilot the exams stay on the phone where they were taken.
- **Requirements:** SWR-APP-049, SWR-APP-056, SWR-APP-096, SWR-APP-239, SWR-APP-241 to SWR-APP-245, SWR-APP-251, SWR-APP-255, SWR-APP-262, SWR-APP-264.

### S34 Simulator

- **Purpose:** the page of the traffic simulator, where the learner acts in a situation, asks for a scene of their own, and sees how far they have come (D-144, D-211). It is designed and approved, and not built yet (WP-127).
- **Shows**, in Simulator's coral under its tag, with the pattern of Övning (S43):
  - the title "Du väljer, bilarna kör", and under it "En situation tar en minut." and "Sedan ser du vad som hände och varför.";
  - a card on top with the situation that comes next. Its picture is a window into the world in 3D, where time stands still. Under it stand why the app chose it, what it asks, and where it is, such as "Dagens situation", "Vem kör först?" and "Tre möts i en korsning utan skyltar.". The reason is "Börja här" the first time, then "Dagens situation", "Nästa situation" after a right answer and "Att öva igen" after a mistake. The card never names the rule, because the rule is the answer;
  - "Fråga simulatorn" and "Kör din väg", the two ways to a scene of one's own, side by side with a picture each. The first one to be built has the whole row until the other comes;
  - "Situationerna" with "9 av 34", and a row for each kind with its picture, its question, a bar and a figure: "Vem kör först?", "Vad gör du?" and "Hinner du stanna?";
  - "Dina scener", the scenes that the learner has asked for, the newest first, when there are any;
  - "AI-coachen" with the number of conversations about situations, when there are any.
- **Actions:** "Börja" and a tap on the card open the window to the whole screen, and the situation goes on from the moment that the card showed (S36). A kind opens its next situation. "Klar" and the close button fly back into the card, which gets a check after a right answer and turns to the next situation. A situation that the learner missed comes back in a new picture.
- **Fråga simulatorn** is a sheet (C31) with a field that stands on the keyboard, and three proposals from what the learner has missed. While the learner writes, a scene that the app already has is offered as "Finns redan" and plays at once. The arrow asks for a new scene. The learner waits in the sheet, "Läser din fråga …", and the scene opens only when it holds: the road is drawn, and three checks say what is ready. A question that the simulator cannot show gets "Det kan jag inte visa än" with what is nearest and the coach. One line under it always says how many questions are left: "5 nya scener kvar idag", "Du får fem nya scener imorgon" or "Du behöver internet för en ny scen".
- **States:** before the first situation; the situation of the day; after a mistake; every situation solved; the free version, with one situation of each kind open, "1 av 14 är fri" in the rows, one question a day, and the row "Lås upp alla 34 situationer". When its three are played, the next situation has a lock on the corner of its picture and the button is "Lås upp", which opens the popup of the lock (C52). Without internet, everything on the phone plays, and only a new scene has to wait.
- **Notes:** when the world is not built yet, the still picture of the card grows to the whole screen, and the world comes in its place. With less motion, the card and the scene change places without a flight.
- **Design:** `s34-simulator.jpg`, `s34-window.jpg` and `s34-ask.jpg` in [mockups/13-simulator](mockups/13-simulator/README.md), which the PO approved on 2026-12-26 (D-211).
- **Requirements:** SYS-190, SYS-192, SYS-203, SYS-245 to SYS-249, SYS-260 and SYS-261. The software requirements come with the code (WP-127, WP-171).

### S36 A situation of the simulator

- **Purpose:** the learner acts in a scene in traffic, sees what the choice leads to, and learns the rule behind it (D-209, D-212, D-213). It is designed and approved, and not built yet (WP-102 to WP-104).
- **Shows**, over the whole screen:
  - the scene in 3D, from above until the learner chooses another view. The chosen view stays from scene to scene (SYS-236, SYS-254);
  - the close button at the top, and on the right the buttons of the views, from above, behind the car and the driver's seat, with "Ljus och väder" and the speaker under them. The scene of a stop has no "Ljus och väder", because the light is one of its facts;
  - a white sheet at the bottom with the question, two short rows and the buttons. Which one of the round it is stands beside the title, "2 av 5", or "En gång till" when a missed rule has come back.
- **Vem kör först?** The learner taps the road users in the order that they may drive.
  - "Du" stands over the learner's own car, and the learner's own sign stands large beside it. One row says what to go by, such as "Inga skyltar, och alla ska rakt fram.", and it never names the rule. Who the picture does not show has a name at its edge, on the side where they are. A tap there gives the number too, and from the seat the head turns there for a moment. From the seat, "Du" stands on the wheel (SYS-275).
  - A tap on a number takes it back. "Kör" is grey until everyone has one.
  - After a mistake everyone drives as the learner said, and the scene stops just before two would touch. A red ring shows where, a blue way belongs to the one who drives first with two words over them, such as "Från höger", "Mötande" or "Huvudled", and a yellow line shows where the other one waits, "Här väntar du". "Se rätt ordning" plays it right, with the numbers in green, and then one reason for each road user stands under "Rätt ordning".
  - After a right answer the same reasons stand under "Rätt". When two may drive at the same time, a row says so.
- **Vad gör du?** The learner drives, with a teacher in the seat beside (D-212).
  - The wide button "Håll in för att köra" drives while it is held, and the car brakes when it is let go. Two arrows are the turn signals. The car follows its lane by itself. Time stands still until the learner drives off.
  - The teacher speaks in a pill at the top, with the coach's portrait and a small drawing of the way: "Ta tredje avfarten", "Vänta på en lucka", "Nästa är din, blinka höger". It is white for what is good to know, yellow for what has to be done now and red for "Stopp!". The button to press has a ring round it. The more the learner knows, the less the teacher says.
  - The result is "Bra kört", "Bra, med lite hjälp" or "Jag bromsade". What was not so good comes first, one row for each, with its provision and a button that shows the moment again. What went well stands in a row under it: Väjning, Körfält, Blinkers, Flyt and Avfart.
- **Hinner du stanna?** A ball rolls out, time stands still, and the learner says whether the car stops in time.
  - The view shows the whole stretch, with a white line and "35 m" over it. Fart, Väg, Ljus and Förare stand in four white tiles. "Nej" and "Ja" look alike.
  - The answer says "Du behöver 39 meter och har 35." and "Du når barnet i 20 km/h.". The reaction and the braking lie on the road in the same colours as in the bar under the text, and a line in the bar is the child.
  - Then a tap on one of the four tiles shows its choices, in the place of the row with the provision, and the scene plays again with what the learner changed. Only the first answer counts.
  - The street has no lamps at night, so the headlights show how far one sees.
- **After every answer** one row has the provision, which opens its wording (S10), the coach (S17) and the report of an error (S20). "Se igen", "Kör igen" or "Försök igen" stands beside "Nästa".
- **A round** has five situations of one kind. A missed rule comes back after two others, in a new picture. Between two situations the sheet says what comes, while the lines of the next place are drawn where it will stand. After the last one "Se resultatet" opens the end of the round (S44). The situation of the day is one situation, and it ends with "Klar".
- **A scene that explains** has a line of steps at the top, one sentence and its provision for each step, and ends with "Nu är det din tur" and "Prova själv". A tap on the scene stops the time.
- **Ljus och väder** is a sheet with Dag, Skymning and Natt, and with Torrt, Regn, Snö and Dimma. The scene changes behind it, and everyone waits until it is closed.
- **Actions:** the close button and the phone's Back lead to the end of the round when something is answered, and otherwise back to where the situation opened.
- **States:** each kind before and after the answer, right and wrong; each view; the light and the weather; the lines of a place that is not built yet; the list. With a screen reader or less motion, the phone gives the list by itself: the same sheet with a row for each road user or action, and the scene as a still picture (SYS-193, SYS-194).
- **Design:** `s36-order.jpg`, `s36-drive.jpg`, `s36-stop.jpg`, `s36-round.jpg` and `s36-calm.jpg` in [mockups/13-simulator](mockups/13-simulator/README.md), which the PO approved on 2026-12-26 (D-213).
- **Requirements:** SYS-180 to SYS-188, SYS-193 to SYS-195, SYS-236 to SYS-244, SYS-254 to SYS-259, SYS-262 to SYS-273 and SYS-275. The software requirements come with the code (WP-102 to WP-104, WP-170).

### S39 Teorikunskap

- **Purpose:** Teoriproffs' own digital book, in which the learner reads any moment (D-152, D-154). It was named Boken until the PO named it Teorikunskap on 2026-12-21 (D-163).
- **Shows:** the part's name in the tag of its colour next to the back button; the five test areas as chapters in the order Trafikverket gives them, each with its moments in the order of the book, and each moment with its state (C33); on top, the lesson to read next, which is the moment of now or the lesson last opened, in the card on top of Övning (S43) in Teorikunskap's colours: Börja här or Läs härnäst, the moment's name, the part's drawing, a green bar of the package's moments understood out of all with the figure, such as 12 av 48, full when every moment is understood, and the lesson's chapter and minutes (D-183). The chapters are closed when Teorikunskap opens, and each shows its number, its title and the count of the moments understood beside a small ring.
- **Actions:** open or close a chapter, open the lesson of a moment (S40), start its check without the lesson (S41), or tap the state's symbol to see what the state means (C34, D-159).
- **States:** no moment done; some moments done; every moment understood; the free version, where the first three moments of the plan are open (D-156), the others show a lock, and a press on one, or on the row "Lås upp alla 60 moment", opens the popup of the lock (C52).
- **Design:** the drawings in [mockups/04-home](mockups/04-home/README.md), which the PO approved on 2026-12-21 (D-157). The app has them since WP-132. The card on top follows Övning's card since WP-152, as `s39-book-card.png` shows it, which the PO approved on the phone on 2026-12-22 (D-183). The meaning of a state replaces the symbols explained at the end of the book, as the drawing of the four states shows it, which the PO approved on the same day (D-159). The app has it since WP-132.
- **Requirements:** SWR-APP-047, SWR-APP-162, SWR-APP-164, SWR-APP-183, SWR-APP-184, SWR-APP-240, SWR-APP-262.

### S40 A lesson

- **Purpose:** the theory of one moment, in Teoriproffs' own words, with animated pictures (D-152).
- **Shows:** the moment's name and its test area; the text in paragraphs 22 dp apart with its pictures and animated scenes, and under each paragraph its sources (C35), where a section opens the wording of its provision (S10); the read-aloud control; at the end, the way to the check (S41). The button "Gör kontrollen" opens when the learner has scrolled to the end. Until then it is dimmed and fills in the part's colour as the learner reads, with the hint "Läs till slutet, så öppnas kontrollen" over it (D-160, D-162).
- **Actions:** read, listen, open a source, start the check.
- **States:** read for the first time, before the end and at the end; a lesson that fits on the screen, whose check opens at once; read again after a check with a gap; opened from a question's explanation (SWR-APP-048); without animations, each scene stands still; at 200 % text size.
- **Design:** the drawings in [mockups/04-home](mockups/04-home/README.md), which the PO approved on 2026-12-21 (D-157). The texts in them are samples until WP-129 (#282). The sources in a line, the space between the paragraphs and the check that opens at the end follow the drawing of the reading, which the PO approved on the same day (D-160), and the line under the tag that showed how far the learner had read goes. The app has them since WP-132.
- **Requirements:** SWR-APP-048, SWR-APP-159, SWR-APP-160, SWR-APP-185, SWR-APP-186.

### S41 The check of a moment

- **Purpose:** three to five questions that show whether the learner has understood the lesson (D-152).
- **Shows:** one question at a time as in practice (S07), with its picture or scene first and the question under it (D-181), and after each answer whether it was right, with the explanation; the haptics are those of practice (SWR-APP-226, SWR-APP-261). At the end, the moment's new state (C33), and after a gap Läs igen and Gör om kontrollen. After a moment about road signs, Öva skyltarna starts a round of its signs (S19): it is the button once the moment is understood, with Klar as the quiet link over it, and after a gap it is the quiet link over Läs igen (SWR-APP-285). The practice with the questions of the other moments comes later (SWR-APP-176).
- **States:** understood, partly understood or not understood; started without the lesson (SWR-APP-162, SWR-APP-168).
- **Design:** the drawings in [mockups/04-home](mockups/04-home/README.md), which the PO approved on 2026-12-21 (D-157).
- **Requirements:** SWR-APP-161, SWR-APP-163, SWR-APP-176, SWR-APP-177, SWR-APP-178, SWR-APP-285.

### S42 A part under development

- **Purpose:** a door on Home whose part has no page yet leads somewhere honest, so that the learner sees every part that is coming and always gets back (D-161).
- **Opened from:** the doors of Din plan, Simulator and Övningskörning on Home (S01), until WP-125, WP-127 and WP-128 build S32, S34 and S35.
- **Shows:** the back button with the part's name in a tag of the part's colour, as on every page of a part; the part's drawing from its door; the title Under utveckling; and one line on what the part will hold. The page is milk white, with nothing else on it.
- **Actions:** back to Home, with the button or the phone's Back.
- **States:** one for each of the three parts.
- **Requirements:** none of its own. It stands in for the pages of the parts until they are built.

### S43 Övning

- **Purpose:** the place where the learner practises many questions, sees their strong and weak test areas, and gets ready for Prov, the exam simulation (D-163).
- **Shows** (D-175), in Övning's turquoise under its tag:
  - the title "Öva inför provet", and under it on a row each, the number of questions in the package and that the app chooses the next question from the learner's answers;
  - a card on top that names what the page's button starts, with its figure on a bar and Övning's drawing, and each of its sentences on a row of its own (D-185):
    - before the first picture, at the 20th answer: "Börja här" with "Blandade frågor" and the answers so far of 20;
    - after it: "Öva härnäst" on the weakest test area, with its share of right answers against the pass mark;
    - when every area is at or over the pass mark: "Redo för ett helt prov?" with the areas as green segments, and "Starta ett helt prov";
  - "Dina områden": each test area on a bar of its share of right answers, orange under the pass mark, with the stretch up to it in a pale tone (SWR-APP-255), and green at or over it, with the pass mark marked (SWR-APP-212), the weakest first; before the first picture, in the package's order with their questions;
  - "Fler sätt att öva": "Dina fel" with its questions in the red flag (C42), "Sparade frågor", "Blandade frågor" and "AI-coachen" with the number of the learner's conversations with the coach, such as "5 samtal", which opens S45 (D-180), each with its drawing;
  - in the free version, the card "Gratisfrågorna" with the free questions answered, such as "2 av 5", and the button "Öva på gratisfrågorna"; the areas with their free questions; and the row "Lås upp alla 304 frågor", which opens the popup of the lock (C52) (SWR-APP-096, SWR-APP-213).
- **Actions:** the button names and starts the session of the card on top, such as "Öva Trafikregler" or "Öva blandade frågor", and "Starta ett helt prov" opens the start of an exam (S11) (D-185). A tap on an area or a way to practise starts its session, and a tap on AI-coachen opens S45.
- **States:** before the first picture; a week in; every area at or over the pass mark; the free version, with free questions left, and with every one answered, when the button first opens a popup (C52) that says so, with "Öva på dem igen" quiet under it (SWR-APP-264); a way to practise without questions, in grey, which cannot be chosen, and AI-coachen without conversations, in grey: "Inga samtal med coachen än".
- **Notes:** the share of each area comes from the same mastery estimates as the likely score (SWR-APP-175). S43 replaced S06, the plain choice of what to practise.
- **Requirements:** SWR-APP-001, SWR-APP-007, SWR-APP-008, SWR-APP-096, SWR-APP-212, SWR-APP-213, SWR-APP-214, SWR-APP-239, SWR-APP-262, SWR-APP-264.

### S44 The end of a session

- **Purpose:** close a practice session with what it gave, and say where its mistakes and minutes went (D-175).
- **Reached from:** the close button of S07 and S08, and the last question of Dina fel.
- **Shows**, in Övning's turquoise:
  - the title "Passet är klart", with the questions, the area and the minutes, such as "12 frågor i Trafikregler på 9 minuter";
  - a card with the right answers of the session, such as "9 av 12 rätt", the answers in the order they came as green and red segments, and where the mistakes went, such as "De tre felen ligger nu i Dina fel.";
  - the area's share of right answers before and after the session, on its bar against the pass mark, such as "64 % till 67 % rätt" with "+3", or once with "±0" when the session left it as it was, "Fortsatt 64 % rätt";
  - Dina fel with its questions and the new ones, and Din plan with today's minutes against the daily goal;
  - after the last mistake of Dina fel: "Inga fel kvar", with "Bra jobbat! Du har svarat rätt på alla dina fel.", and Dina fel empty and grey.
- **After a round of the simulator** (S36), in Simulator's coral and in the same places: the title "Omgången är klar" with the situations and the minutes; a card with how many were right at the first try, such as "4 av 5 rätt", and a green bar of the solved situations of the kind with "9 av 14" and "Lösta situationer, 4 fler än förut"; "Reglerna i omgången" with the state of each rule (C33), the missed one first with the way to its lesson; and Din plan. "Fem till" stands over "Klar" (D-213). It is not built yet (WP-104).
- **Actions:** Klar goes back to where the session began, and Öva vidare over it goes on practising (D-162). A tap on Dina fel or Din plan opens it.
- **States:** a session of an area or a mix; the end of Dina fel; a session without answers, which goes back without S44; the last free question answered, when a popup (C52) says a moment later that the free questions are used up (SWR-APP-264).
- **Requirements:** SWR-APP-217 to SWR-APP-220.

### S45 AI-coachen

- **Purpose:** find a conversation with the coach again, without answering its question first, as the PO asked on 2026-12-22 (D-180).
- **Reached from:** the row "AI-coachen" of Övning (S43), Prov (S33) and the road sign library (S18).
- **Shows**, in the colours of the part that opens it, under its tag:
  - the title "AI-coachen", and under it "Läs coachens svar igen utan att fråga på nytt.";
  - a search field (C45), "Sök i frågor och svar";
  - a row of choices (C46): "Alla", "Vägmärken" when a conversation is about road signs, and each test area with conversations, in the package's order. From S18, "Vägmärken" is chosen, and otherwise "Alla";
  - the conversations, one for each practice question, the newest first under a line with the day of its latest exchange, as in S17: "Idag", "Igår" or "Måndag 21 december". Each is a white card with the whole practice question, and under it the learner's latest question in up to two muted lines after "Du:".
- **Actions:** search, make a choice, and open a conversation, which opens the coach (S17) for its question with all its questions and answers, in the same part's colours. Back goes to the part.
- **States:**
  - conversations;
  - a search that no conversation matches: "Inget samtal innehåller ”parkering”.";
  - a choice without conversations: "Inga samtal om vägmärken än" or "Inga samtal med coachen än", with "Fråga coachen om en fråga efter ditt svar i Övning eller Prov, så sparas samtalet här.".
- **Design:** built in WP-151 without a drawing, and approved by the PO on the phone on 2026-12-22. Its pictures come with WP-153 (#330).
- **Notes:** the conversations stay on the phone (PD-031). A question is about road signs when its picture or an option's picture is a road sign of the package, or when it cites a provision that a road sign of the package cites (D-180). The search ignores capitals and runs on the phone.
- **Requirements:** SWR-APP-235 to SWR-APP-239.

## 8. Flows of the pilot

These flows join the screens into the learner's main tasks. The designer turns them into flow diagrams.

1. **First start and sign-in**
   1. Install the APK (SWR-APP-137).
   2. The app starts in the device language, behind the launch screen (S29).
   3. Enter the email address (S02) and accept the terms (S04).
   4. Enter the code from the email (S03).
   5. A new account answers the first questions, or leaves them for later (S31).
   6. The app restores the learner's data on a new device (S05).
   7. Home (S01).
2. **A practice session**
   1. Home.
   2. Övning (S43).
   3. Answer a question (S07), read the answer and explanation (S08), and open the law (S10) or ask the coach (S17) if needed.
   4. Go to the next question, and end the session when the learner wants, with its summary (S44).
3. **An exam simulation**
   1. Home, and Prov (S33).
   2. Exam start (S11), a sheet.
   3. Answer the questions (S12), mark those to see again, and use the overview (S13) to move between them.
   4. Submit, or the time runs out. A learner who closed the app in the middle meets the popup (C51) the next time that it opens, which offers to go on, or the result once the time has run out.
   5. See the result (S14), go through the missed questions (S15) and practise them (S07).
4. **Asking the coach**
   1. From an explanation (S08) or the exam review (S15), open the coach (S17).
   2. Accept the AI notice the first time.
   3. Write a question.
   4. Read the answer as it arrives, and open a cited provision (S10) if needed.
   5. Later, find the conversation again in AI-coachen (S45), from Övning, Prov or Vägmärken, and open it.
5. **Reporting an error**
   1. From an explanation, in practice (S08) or in the review of an exam (S15), open the report (S20).
   2. Choose a category, write a comment if needed, and send.
   3. Without a connection, the report is sent later.
6. **From a lock to the opened road** (the purchase opens at the launch)
   1. A lock explains itself (C52), and "Se Hela vägen" opens the offer (S28).
   2. Choose an access period, or keep the one that fits.
   3. Without an account, sign in (S02, S03), and come back to the same choice.
   4. Read and accept what the purchase gives in the sheet "Det här köper du".
   5. Pay in the store's own payment sheet.
   6. The road opens (S49), and its button goes on with what the lock had stopped.
7. **After the official test**
   1. Prov (S33) or Framsteg (S16), whose row Ditt riktiga prov asks how it went from the test day on.
   2. Report the result (S21).
8. **From where the learner stands to a higher score**
   1. Home, and a tap on its head.
   2. Framsteg (S16).
   3. A test area in its sheet (S48).
   4. Practise the area (S07), or read a lesson behind its mistakes (S40).
   5. The end of the session (S44), and back to Framsteg with its new figures.

## 9. The screens of the launch

The launch adds these screens and functions. The pilot design does not need them, but it should leave room for them, for example in the settings and on the home screen.

| Function | What it needs | Requirements |
|---|---|---|
| In-app purchase | The store's own payment box and its prices, in place of the test purchase of S28 | SWR-APP-101 to SWR-APP-103 |
| End of access | A notification 7 days before the last day, besides C63 and the row in the settings | SWR-APP-109 |
| Pass guarantee | The picture of the official result, and the 60 free days (WP-081) | SWR-APP-111 |
| Guardians | Invite and remove a guardian, and a view with progress only | SWR-APP-092, SWR-APP-093, SWR-APP-094 |
| Devices | A list of signed-in devices that the learner can sign out | SWR-APP-090, SWR-APP-091 |
| Two languages at once | The question in a second language below the first | SWR-APP-063 |
| A guess | Marking an answer as a guess | SWR-APP-029 |
| Notice of a fixed error | The outcome of an error that the learner reported | SWR-APP-055 |
| Somali audio offline | A download that shows its size first | SWR-APP-068 |
| Own data | Download, correct and delete own data, with a reason for deleting | SWR-APP-122 to SWR-APP-125 |

Later: video in questions (SWR-APP-052), a catalogue of packages (SWR-APP-118) and a link to a driving school (SWR-APP-098).

## 10. Components

These are the building blocks that the designer specifies with all their variants and states. The names in brackets are the components that exist in [apps/learner/src/design/](../../apps/learner/src/design/) today.

| ID | Component | Used on | Variants and states | Requirements |
|---|---|---|---|---|
| C01 | Screen frame (Screen) | All | With and without a back button and a title; scrolling content; light and dark | SWR-APP-073, SWR-APP-074 |
| C02 | Back button (BackButton) | All but the home screen | Mirrored in Arabic; pressed | SWR-APP-060 |
| C03 | Button (Button) | All | Primary, secondary and text; pressed, disabled and working; two halves side by side, as Föregående and Nästa in an exam (D-187) | SWR-APP-070, SWR-APP-071 |
| C04 | Text styles (AppText) | All | Display, title, question, body, small and muted, each at 100 % and 200 % | SWR-APP-073 |
| C05 | Content text (ContentText) | Questions, options, explanations and signs | Left to right and right to left in either kind of interface | SWR-APP-061 |
| C06 | Icon (Icon) | All | Mirrored when directional | SWR-APP-060 |
| C07 | Answer option | S07, S08, S12, S15, S19 | Text or image option. States: not selected, pressed, selected, chosen and right, chosen and wrong, right but not chosen, after the answer, and in the exam | SWR-APP-003, SWR-APP-005, SWR-APP-015, SWR-APP-072 |
| C08 | Question with image | S07, S12, S15, S41 | The image first and the question under it, whose text fills each line before it breaks (D-181). Without an image, which in practice shows the drawing that holds its place (D-176), with an image, and with an image that is loading | SWR-APP-003, SWR-APP-004, SWR-APP-224 |
| C09 | Result of an answer | S08 | Right and wrong, each with an icon and a word | SWR-APP-005 |
| C10 | Explanation | S08, S15 | The explanation text, the sources, and its actions | SWR-APP-009, SWR-APP-010 |
| C11 | Legal source | S08, S15, S17 | A link with the name, number and section | SWR-APP-010, SWR-APP-011, SWR-APP-038 |
| C12 | Language switch for a question | S07, S08, S12, S15 | One button, only when the learner has a secondary language: it names the other language, AR while the question shows in Swedish and SV while it shows in Arabic. It stands on every question, and on one without a translation a tap says "Frågan finns inte översatt än, så den visas på svenska." (D-117, D-175, D-187) | SWR-APP-062, SWR-APP-216 |
| C13 | Read-aloud | S07, S08, S12 | Ready, reading, paused, and no voice installed, with help to install one | SWR-APP-064, SWR-APP-065, SWR-APP-066, SWR-APP-067 |
| C14 | Save control | S07, S08 | Saved and not saved. Saved, the round fills in the part's ink with a white bookmark, and a note under the bar says "Sparad i Sparade frågor" for a moment, or "Borttagen från Sparade frågor" (the PO, 2026-12-22) | SWR-APP-006 |
| C15 | Report control | S08, S15 | Rapportera fel with a speech bubble that holds an exclamation mark, because the flag means Markera (D-185). It opens S20 as a sheet over the answer (D-175) | SWR-APP-053 |
| C16 | Remaining time | S12, S13, C51 | A white pill of 46 dp across the page with a soft shadow, and in its middle the time in type of 28 dp, such as 42:18, between two thin lines that shorten toward it with the time left. Black on white until three tenths of the time are left. Then the time, the lines and the pill go straight to red, deep at first and clearer and clearer to the end, on a ground that turns a pale red, with no orange or brown on the way, and without animation, sound or haptic. It reads from left to right in every language (D-187, D-194) | SWR-APP-016, SWR-APP-250 |
| C17 | Question position | S12, S15 | "Fråga 12" beside the round button, and under it in Prov's ink "av 70", or "Fel 3 av 20" in the review of the missed questions. Two short lines, so that four round tools have room beside them on a phone of 360 dp too. A screen reader hears "Fråga 12 av 70" (D-187) | SWR-APP-019, SWR-APP-254 |
| C18 | Answer sheet | S13, S15 | A bubble for each question in rows of seven, with its number: filled in Prov's purple when it is answered, white with a line when it is not, with a flag on its corner when it is marked, and with a ring for the question of now. Corrected: red for wrong, white with a red line without an answer, and pale green for right. A legend names the kinds, and the screen reader reads each question with its state (D-184) | SWR-APP-019, SWR-APP-247, SWR-APP-254 |
| C19 | Result per test area | S14 | Five areas with the share of correct answers, each on a bar that is orange under the pass mark's share of the scored questions and green at or over it, with the pass mark marked on the bar and said in words, as in Här står du (C44, D-173), and with the stretch up to the pass mark in a pale tone (D-185) | SWR-APP-020, SWR-APP-212, SWR-APP-255 |
| C20 | Test areas over time | S16 | The rows of Övning (S43): the name, the bar of the area's share of right answers against the pass mark (D-173), with the stretch up to it in a pale tone (D-185), and the share. Between the bar and the share stands the change in percentage points, a rise in green and a fall in muted text, or the answers that an area lacks. A row without a share has the answers of the area only, or in the free version its right answers. The screen reader reads a row as one sentence | SWR-APP-032, SWR-APP-034, SWR-APP-212, SWR-APP-255, SWR-APP-292, SWR-APP-293 |
| C21 | Readiness | S16 | Replaced by the head of Framsteg (C57) and the ten parts (C58), which say the chance to pass in words in place of a percentage (D-199) | SWR-APP-031, SWR-APP-033 |
| C22 | List row | S06, S24 | Label, value and chevron; with a switch; with a count | SWR-APP-070 |
| C23 | Choice group | S20, S21, S24 | Radio buttons for one choice; a stepper for the read-aloud speed | SWR-APP-022, SWR-APP-067, SWR-APP-070 |
| C24 | Text field | S02, S03, S17, S20, S25 | Email, a 6-digit code, and free text with a counter; with a hint and an error | SWR-APP-035, SWR-APP-053, SWR-APP-081 |
| C25 | Notice | S01, S17, S20 | Information, warning and error, with or without a close control | SWR-APP-042, SWR-APP-144 |
| C26 | Dialog | S17 | An acknowledgement, such as the AI notice. The confirmation of an exam's submission is a sheet (C31) since D-184 | SWR-APP-039 |
| C27 | Empty state | S06, S18 | No mistakes, no saved questions, no content | |
| C28 | Loading | S05 and wherever data loads | A short wait, and a long wait with progress | SWR-APP-085 |
| C29 | Coach answer | S17 | The learner's question, the line with the day over the first exchange of each day, three dots that rise in turn until the answer arrives, the answer arriving and complete, the AI label, and the cited provisions | SWR-APP-037, SWR-APP-038, SWR-APP-040, SWR-APP-230, SWR-APP-233 |
| C30 | Road sign | S18, S19, S46, S47 | The official picture on a tile with round corners, in the largest size that fits, so that a wide plate and a round sign look as large (D-196). As an answer option it has the round of an option on its corner, and the states of C07 | SWR-APP-043 to SWR-APP-046 |
| C31 | Sheet (Sheet) | S01, S08, S11 to S13, S15, S16, S31 to S33, S43, S47, S48, and over any page (C51, C52) | Rises from the bottom over the dimmed screen with a title, content that scrolls, a button where the screen's main button stands, and in the quiet row under it a link where and as the screen shows its own, or nothing. Its button, a tap on the dimmed screen, the phone's Back and the screen reader's escape gesture close it | SWR-APP-049, SWR-APP-154, SWR-APP-231 |
| C32 | Calendar (Calendar) | S31, S32, S33 | One month, Monday first, in six weeks. Today is ringed, the chosen day filled, and days that cannot be chosen faded. The arrows to the month before and after are mirrored in Arabic, and are disabled at the limits | SWR-APP-049 |
| C33 | Moment state | S14, S32, S39, S41, S48 | A symbol whose shape tells the state: full in green for understood, half in orange for partly understood, a quarter in red for not understood and empty in grey for not done, so that the colour is never the only sign (D-152). A row shows the symbol only, the screen reader reads the state's word, and in Boken a tap on the symbol opens what the state means (C34, D-159) | SWR-APP-164, SWR-APP-184 |
| C34 | Meaning of a state | S39 | A dialog in the middle of the screen over a dimmed Teorikunskap, 24 dp from the edges. Its head has the light colour of the state, with the symbol and the state's word in the state's colour, and a cross. Under it come the moment's name, the result of the latest check and what the state means, and the questions answered wrong in the latest check under "Det här behöver du öva på", without their right answers. The button is "Läs lektionen", with the link "Gör om kontrollen", or "Gör kontrollen" when the moment is not done; when it is understood, the button is "Klar" and the link "Gör om kontrollen". The cross, a tap outside and back close it (D-159) | SWR-APP-184 |
| C36 | Head of Home | S01 | The blue of the wave from the top edge, ending in an arc that rises to the right, with the wave's contour lines. The greeting, the days to the test, the likely score as one big number with the points it is out of, and its range with the pass mark; before the 20th answer, when the first picture comes. The learner's card in its ring on a white collar on the edge of the arc, with the pass mark as a dot on the ring, green when the likely score passes it, and the settings button. As Home scrolls, the head shrinks with the doors to a slim bar in the same blue, at least 52 dp under the status bar: the contour lines fade over the first 16 dp; the words shrink with the room that the blue leaves them, down to the size of the greeting in the bar, and then each line goes, from the bottom up, as the edge of the blue reaches it, so that the greeting alone stays in the bar; and the ring shrinks from a collar of 102 dp to 40 dp beside the settings button (D-163, D-164, D-171). A tap on the head opens Framsteg, which grows out of it (C57) | SWR-APP-174, SWR-APP-175 |
| C37 | Doors of Home | S01 | Din plan as a wide white card with the road of the plan: light black asphalt ahead of the learner's car, green with a white centre line behind it, and a flag in black and white. The other parts as the rows of one white card, each with its drawing on a tile in the part's colour, its name, its line and a chevron in the part's ink, at least 78 dp tall, in a card with 8 dp at its top and bottom; a part that the package's free version does not hold shows a lock in the chevron's place; pressed. At rest the card runs on under the foot, and scrolled to its end it stands 16 dp over it (D-163, D-164). Teorikunskap's line says how many moments are understood, with the moments to read again in the orange flag (C42, D-173). Din plan's line is the minutes of today against the daily goal, beside a thin track 72 dp long in the plan's green, Klart för idag with the minutes in green once the goal is reached, and Provet idag on the test day (D-172) | SWR-APP-152, SWR-APP-211 |
| C38 | Foot of Home | S01 | A white sheet on the bottom edge, with round corners at its top and a soft shadow upwards, that grows upwards with its text: "Nästa steg", or "Mer idag?" once the daily goal is reached, with the time it takes, the step's title and its reason, and on the test day what to bring in a light box with an ID card, over Börja at the bottom, or Fortsätt provet while an exam is in progress. A step that comes with Hela vägen has a small lock and "Ingår i Hela vägen" where its time stands, and the button says Lås upp (D-162, D-163, D-172, D-188, D-193) | SWR-APP-169, SWR-APP-170, SWR-APP-181, SWR-APP-266 |
| C35 | Sources of a paragraph | S40 | A quiet line under the paragraph for each source, in a smaller type in the deep colour of Teorikunskap: the scale, the source's short name or its name, and its sections, each a link with a touch target of at least 48 dp that opens the wording of its provision with the full name (D-160) | SWR-APP-186 |
| C39 | Din vecka | S32 | The week's study time as one large number, such as 2 h 47 min, with the dates and the mean a day. Seven bars, today last, each a capsule made of the parts where the learner studied, in the part's colour from light at its top to deep at its foot, with a 2 dp white gap between two parts and a soft shadow; a day without study as a grey stub. Today's minutes in a dark bubble over its bar, which moves toward the start as far as it must to stay clear of the labels at the right, and Idag as a dark tag. Gridlines every 30 minutes and the daily goal as a dashed line, labelled at the right. Under the bars, the week split by part as one bar, and each part with its drawing, its name and its minutes, the most first. Round arrows to the weeks before and back. Variants: an empty week, low, with its text; a day over the goal; the test day without a goal (D-165, D-166) | SWR-APP-198 to SWR-APP-200 |
| C40 | Plan status | S32 | Paus as a flag (C42) in grey under the title, with two short lines of facts: the last day of study and the minutes of today's session. Variants: paused and none, which shows nothing. The statuses Före, I fas, Efter and Hinner inte went with D-167 (D-165, D-166, D-167) | SWR-APP-193, SWR-APP-194 |
| C41 | Today's session | S32 | A white card: Dagens pass with the minutes of the day against the goal and a line in the plan's green; the steps, each with its part's drawing, its name, what it holds, a flag where it is due (C42) and its minutes; the step that Börja starts on the app's light blue with Nu over its minutes; a moment done with the state that its check gave (C33), and another step done with Klart in green; from the second step done, one row, Gjort idag, with the number of steps and the flags of the checks, which opens on a tap; a note when an exam comes the next day. A tap on a step opens it: a step to come in its sheet (C43), a moment done in what its state means (C34) and a whole exam done in its review (D-170). Variants: before the first step, under way, Klart för idag with Mer idag?, a long day folded and opened, a day that is one exam, and the test day with the warm-up alone and what to bring (D-165, D-166, D-169) | SWR-APP-187, SWR-APP-190, SWR-APP-205, SWR-APP-209 |
| C42 | Flag | S32, S43's Dina fel, Teorikunskap's door on Home (C37), and every screen that flags a state | A short word or count in the colour of its meaning on a light ground of the same colour, with a dot before it, or for a moment the symbol of its state (C33): red for a wrong answer and a moment not understood; orange for a moment partly understood and the checks of the moments behind wrong answers; green for a right answer, a moment understood and a step done; grey for a moment not done and a pause. On a tile, the dot and the words without the ground. The screen reader reads the words (D-166) | SWR-APP-203 |
| C43 | Sheet of a step | S32 | A sheet (C31) that a tap on a step to come in today's session, or on a moment of the road that is not understood, opens: the drawing of the step's part, its name, what it holds and its minutes, with its flag (C42) where it is due, and why the plan has it today. A whole exam opens the start of an exam (S11) in its place, with why the plan has it today (D-184). The practice of an exam's mistakes adds the test areas of its questions, the most first, and a link to the questions. Börja for that step in the app's blue, Inte nu quiet under it, and for a step later than the step of now a quiet note that the learner chooses (D-170) | SWR-APP-206 to SWR-APP-208 |
| C44 | Här står du | S01 | A sheet (C31) over Home, once after the 20th answer, when no other window is open (D-188): Här står du, a line on what it rests on, the likely score as one big number with the points it is out of, a track with its range, the learner's dot and the pass mark, the expected share of right answers of each test area on a thin bar with the pass mark, orange under it and green at or over it, the number of rules answered unevenly and the daily goal on a light box, and Fortsätt. TalkBack reads it as a dialog with its header (D-172) | SWR-APP-182 |
| C45 | Search field | S45 | Empty with its hint and a magnifying glass; with text and a button that clears it; the keyboard's search key closes the keyboard | SWR-APP-236 |
| C46 | Choices | S45 | A row of rounded choices that scrolls sideways when it is wider than the screen: the chosen one in the part's ink with white text, the others white with a line in the part's colour; pressed. A screen reader hears each as a button that is selected or not | SWR-APP-237 |
| C47 | Markera | S12 | A round tool with a flag. Marked, the round fills in Prov's ink with a white flag, and a note under the bar says "Markerad, finns i översikten" for a moment, as Spara does in practice (C14, D-184) | SWR-APP-247 |
| C48 | Day on a leaf | S32, S33 | The leaf of a calendar with the learner's own test day, in the part's colours. Without a day, the calendar without a number (D-184, D-185) | SWR-APP-244, SWR-APP-256 |
| C49 | Ground of a press (PressGround) | All | The soft rounded ground behind a row or a link while the learner presses it, under its words, which stand still. In a card it keeps 8 dp from the card's sides, as the step of now does in Din plan, with corners of 16 dp in a card of 24 dp, and 3 dp clear of the lines between the rows. Behind a link it reaches past the words by 10 to 16 dp. It has the warm grey of a pressed button on white and on milk white, and on a ground with a colour of its own, such as the green of a right answer, it deepens that colour. Every text keeps 4.5 to 1 on it (D-186) | SWR-APP-075 |
| C50 | Overview button (OverviewButton) | S12, S15 | A round tool with a grid of four, which stands for the overview. It is the first of the tools, so that the others keep the places that they have in practice. It is not there where another way leads to the overview: the button of the exam's last question, and Back in the review of every question (D-187) | SWR-APP-019, SWR-APP-254 |
| C51 | Popup of an exam (ExamPrompt) | Any page | A sheet (C31) about an exam that the learner left, with Prov's drawing. **Time left**, when the app opens or comes back from the background: "Provet pågår fortfarande", "Du har svarat på 45 av 70 frågor.", "Tiden går även om du väntar." and the exam's own clock (C16), with Fortsätt provet, which opens the first question without an answer, and Senare quiet under it. **Time over**, when it runs out while the learner does something else, or ran out while the app was closed: "Tiden för provet är slut", "Provet lämnades in med dina svar.", "Du hann svara på 45 av 70 frågor." and "Resultatet finns också i Prov.", with Visa resultatet (S14) and Stäng quiet under it. It does not say whether the learner passed. When the time runs out while it is open, it changes in place. It never shows while the exam's page is open, waits until no other window is open, closes the keyboard, takes no tap in its first half second, and gives the thud of the exam's buttons (D-188) | SWR-APP-257 to SWR-APP-260 |
| C52 | Popup of a lock (LockProvider) | Any page | A sheet (C31) that says why something is locked and what opens it, or that the free version is used up. It has the drawing of the part, with a lock on its corner while it is locked, a title of one line that names what the learner gets, such as "Alla 304 frågor" or "Hela provet", or for what an account opens "AI-coachen kräver ett konto", and one short row under it, such as "Du får förklaringen till varje svar." For what comes with Hela vägen, Gratis and Hela vägen stand under it as two equal halves with what each holds, "5 frågor" and "304 frågor". The button is Se Hela vägen (S28), with or without an account, or Logga in for what an account opens, which leads to the sign-in and then to what was locked. Inte nu stands quiet under it. **Used up:** "Gratisfrågorna är slut", "Gratisprovet är gjort" and "Dagens frågor är slut", without the lock, and with "Öva på dem igen" or "Gör om gratisprovet" quiet under the button after a press. A popup that comes by itself takes no tap in its first half second. A learner who comes to something locked from a link gets a page that says the same, with the button at its foot (LockedPage) (D-193, D-204) | SWR-APP-262 to SWR-APP-264 |
| C53 | Popup of the free version (FreeVersionPrompt) | S01 | A sheet (C31) over Home, once without an account, "Du provar Teoriproffs gratis", and once for each account without access, "Du har gratisversionen". Under "Du får en provsmak av varje del:", a white card has a row for each part with its drawing and what it holds, such as "5 övningsfrågor", "Ett prov med 10 frågor", "3 moment i Teorikunskap" and "41 vägmärken", and with an account "3 frågor om dagen till AI-coachen". Then one line, "Med ett konto får du framsteg och AI-coachen." or "Med Hela vägen öppnas alla delar helt.", the button Fortsätt, which closes it, and Logga in or Se Hela vägen quiet under it (D-193) | SWR-APP-265 |
| C54 | Poster (SignPoster) | S46 | The signs of a group in three columns, each on a white tile, with the symbol of its state (C33) on the outer corner of the tile. A new sign has no symbol. The name is in the sheet of the sign (S47), and a screen reader reads each tile as its name and its state | SWR-APP-280 |
| C55 | Tally of states (SignTally) | S46, S19 | The symbol, the number and the word of each state, such as "26 kan", from side to side of the card, and two by two where they do not fit on one row | SWR-APP-280, SWR-APP-283 |
| C56 | Two signs side by side (SignPair) | S47, S19 | Two equal halves, each with its picture, its name and what it means, and after a wrong answer with "Du valde" and "Rätt svar" over them in the colours of their meaning | SWR-APP-282 |
| C57 | Head of Framsteg (ProgressHead) | S16 | The head of Home (C36), grown down over the page: the same blue, contour lines and arc, with the back button and the tag at the top, the title, the likely score, what is left to the pass mark and the range beside the ring, and under them the ten parts (C58) or a bar with their two lines. In the free version a lock (C52) stands on the corner of the ring. The screen reader reads the head as one sentence. As the page scrolls, the head shrinks to a slim bar as on Home (D-164): each line goes as it reaches the bar, and the score comes back small beside the small ring. **From Home:** Home's own words and drawings go out, while the ring, the likely score and the button at the foot stand still. The blue then goes down to its place in about half a second, and the two white cards of Home follow its edge and become the first two of the page. The score makes room for the title, each line of the head comes in as the blue reaches under it, and the words of the cards, the back button, the tag and the word of the button come in last. Nothing overlaps, and no frame is empty. **Back to Home**, with the button or the phone's Back, goes the same way in the other direction and a little quicker, also from a page that has scrolled or after a session, when Home already has its new figures. On an iPhone the swipe from the edge goes back as on every page. With reduced motion the page opens and closes as any other | SWR-APP-287, SWR-APP-292, SWR-APP-293 |
| C58 | Ten parts (TenParts) | S16 | Ten parts in a row across the head, one for each time of ten that the learner would pass today, the ones that they would pass in green. A line after the ninth, with the word Provklar under it, shows where the learner is provklar. At most nine are green, because nobody can promise the tenth. Under them two short lines, "Idag skulle du klara provet" and "2 gånger av 10.", "mindre än 1 gång av 10." or "mer än 9 gånger av 10.". In the free version every part is empty | SWR-APP-286, SWR-APP-293 |
| C59 | Curve of the likely score (DevelopmentCard) | S16 | A white card with the change in words over a curve of at most ten points, from the day of the first picture to today. A green field begins at the pass mark, "Godkänt från 52". The first value stands small at its start and the value of today large at its end, on a filled dot. Each whole exam is a ring on its day at its score, with "Dina prov" as the key, and the first day and "Idag" stand under the curve. It never goes on past today. The screen reader reads the curve as one sentence with the first score, the last one and the exams | SWR-APP-288 |
| C60 | Head of Hela vägen (WayHead) | S28, S49 | A field whose lower edge is the learner's own road, with the grass of what they have driven, the car and the flag of the test day. **At night**, before the purchase, it is the app's navy with white words, and the car stands at a closed barrier in its headlights. **At dawn**, while a purchase waits, the barrier is still closed. **By day**, with access, it is the blue of Home's head, the barrier is open and the car is on its way. The road goes as far as the chosen access period lasts: past the flag, or to an end before it, after which only its outline goes on. The test day stands beside the flag in two rows, or "Välj provdag" on a white pill. As the page scrolls, the head shrinks to a slim bar with the back button and the tag, as on Framsteg. The screen reader passes over the drawing of the road, because the row under the access periods says how far the chosen one lasts | SWR-APP-304, SWR-APP-305 |
| C61 | Access periods (Periods) | S28 | Three white cards side by side as one choice, each with its length and its price in one figure, "3 månader" and "349 kr". The chosen one has a ring in the accent colour, and "Passar dig" stands on the edge of the one that lasts until the test. At a large text size they stand one under the other | SWR-APP-301, SWR-APP-302 |
| C62 | What opens (OpensCard) | S28, S49 | A white card with a row for each part that access opens: the drawing of the part, its name, what it gives in one short line, and at the end its number over its unit, such as 60 over "moment". On S49 and for a learner with access, the same rows say what is theirs, on S49 with a green check on the corner of each drawing | SWR-APP-306, SWR-APP-312, SWR-APP-313 |
| C63 | Popup of the last seven days (LastDaysPrompt) | S01 | A sheet (C31) over Home, once for each last day: the drawing of the road, "7 dagar kvar av Hela vägen", or "Hela vägen tar slut idag" on the last day, "Dina framsteg är kvar också efteråt.", and "Sista dagen" and "Förnyas Aldrig" on a white card. The button is "Lägg till mer tid" with Inte nu quiet under it while a purchase can be made, and otherwise OK | SWR-APP-108 |
| C64 | Row of the settings (SettingRow) | S24, S50, S51 | A drawing of its own on a linen tile, a name, what holds now in one line, and a chevron or a switch (C65). A mark sits on the corner of the tile: a check after a change of address, and an arrow for a new version. What a tester has changed stands in orange | SWR-APP-316 |
| C65 | Switch (Switch) | S24, S50 | Filled with a large knob at its end when it is on, and an outline with a small knob at its start when it is off, so that the shape says it as well as the colour. The whole row turns it | SWR-APP-227, SWR-APP-146 |
| C66 | Receipt (Receipt) | S51 | A white paper with a torn lower edge: the app's logo, Teoriproffs and Kvitto with the state, "Hela vägen, 3 månader" and its last day, Köpt with the day and the time, Betalsätt and Köpnummer, and under a dashed line Totalt with the VAT in it. The state has a word and a colour: Betalt in green, Återbetalt in grey, Väntar in orange and Test in the orange of a tester | SWR-APP-328, SWR-APP-329 |
| C67 | Tag of a tester (TestTag) | S01 | A small orange tag beside the gear on Home as long as a tester has changed anything: "Test: gratis", "Test: dag 14" or "Test: 5 februari". A press leads to S50. No release has it | SWR-APP-346 |

## 11. The web pages of the pilot

The pilot's web pages let a learner try the purchase in test mode and read the legal texts. They have no account area, and students use the app (D-022).

| ID | Page | Shows and does | Requirements |
|---|---|---|---|
| W01 | Checkout | The packages and the access periods of 1, 3 and 12 months, with their prices from the API. It accepts a purchase only with a checkout token of the API, which the app no longer asks for (D-204), and then sends the buyer to Mollie's hosted payment page with Swish and card. It has no fields for card details. | SWR-WEB-001, SWR-WEB-002, SWR-WEB-004, SWR-WEB-005 |
| W02 | Payment result | Whether the payment succeeded, and that the access is ready in the app | SWR-WEB-006 |
| W03 | Privacy notice and terms | The current texts, each with its version and date | SWR-WEB-014 |
| W04 | Open-source notices | The open-source software that the pages send to the browser, with the name, version and full licence text of each package and font | SWR-WEB-020 |

Every page:

- says that payments are made in test mode and that no money is charged (SWR-WEB-003);
- links to the open-source notices (SWR-WEB-020);
- is available in Swedish, English, Arabic and Somali, with a right-to-left layout in Arabic (SWR-WEB-015);
- loads no scripts, fonts, images or tracking pixels from third parties (SWR-WEB-016). Fonts are served from our own host.

## 12. Requirements without a screen of their own

These pilot requirements shape the design, but no screen shows them on its own:

- **Core logic:** SWR-APP-002, SWR-APP-012, SWR-APP-013, SWR-APP-014, SWR-APP-023, SWR-APP-024, SWR-APP-026, SWR-APP-027, SWR-APP-028.
- **Data and sync:** SWR-APP-077, SWR-APP-078, SWR-APP-084, SWR-APP-086, SWR-APP-087, SWR-APP-112, SWR-APP-113.
- **Speed:** SWR-APP-126, SWR-APP-127, SWR-APP-128 and SWR-APP-129. Screens must not need data from the network to appear, and question screens must appear within 300 ms.
- **Reports and updates:** SWR-APP-131, SWR-APP-132, SWR-APP-133, SWR-APP-135, SWR-APP-136, SWR-APP-137, SWR-APP-143.
- **Security:** SWR-APP-139, SWR-APP-140, SWR-WEB-017, SWR-WEB-018.
- **The build:** SWR-APP-059, which fails the build when an interface text lacks a translation.

## 13. What exists today

- **The app runs** in the development build with `pnpm demo` (see the README). It holds the real car B questions as a preview, and a synthetic test package. The PO can show the designer the current screens on a phone.
- **Design tokens.** [tokens.ts](../../apps/learner/src/design/tokens.ts) holds the colours, spacing, font sizes, corner radius, touch size and icon size. Today the app has only a light appearance, on milk white (D-131). Its colours meet the AA contrast ratios: text 16.6:1, muted text 7.1:1, accent 6.3:1, right 6.8:1 and wrong 5.9:1. They follow the design language that the PO approved on 2026-12-15 in [design-language-board.png](mockups/design-language-board.png) (WP-054).
- **Icons** come from Lucide, through lucide-react-native. The designer may choose another set, if its licence is on the allow-list in [licence-allowlist.json](../../tools/deps/licence-allowlist.json).
- **Fonts.** The app uses Readex Pro in the weights 400 and 600, one design of Latin and Arabic letters (ADR-012). It covers the Swedish and Somali letters and Arabic script, and it is under the SIL Open Font License 1.1, which is on the allow-list.
- **Technology.** The app is built with Expo and React Native. Standard platform behaviour is cheap to build. Custom gestures, animations and effects cost more, and they must not slow down the question screens (SWR-APP-128).

## 14. What the designer delivers

The designer delivers in this order, so that the screens being built can follow the design:

1. **Flows and wireframes for the pilot:** the flows of section 8, and simple wireframes of S01 to S28. The PO approves the navigation (section 15) at this step.
2. **The visual design of the question screens:** S07, S08, S12 and S13, in light and dark, in Swedish and Arabic, and at 100 % and 200 % text size.
3. **The component library:** C01 to C30 with every variant and state, in light and dark.
4. **The design tokens** as named values in light and dark: colours, type sizes, spacing, corner radii and elevation. The names should match [tokens.ts](../../apps/learner/src/design/tokens.ts), or come with a mapping to it. Every colour pair is checked against the contrast ratios of section 5.4.
5. **The other screens of the pilot,** and the web pages W01 to W04.
6. **Room for the launch:** the places where the screens of section 9 will go.

Practical notes:

- **Tool.** A design tool that the PO chooses. The free tier of Figma or Penpot is enough for the pilot. Any cost needs the PO's approval first (D-039).
- **Real texts.** Use the texts in [apps/learner/src/i18n/texts/](../../apps/learner/src/i18n/texts/), and real questions from [content/se-b/questions/](../../content/se-b/questions/).
- **Images.** Export icons and illustrations as SVG. Images must not contain text.
- **Review.** Claude checks the designs against the requirements, contrast and right-to-left layout, and the PO approves them.

## 15. Decisions for the PO

| Decision | Options | Needed before |
|---|---|---|
| Navigation | Decided: a home screen as a hub, with a page for each part of the app and no tab bar (D-148), a door of its own for the book (D-154), and a door to Övning, with the book named Teorikunskap (D-163) | Done |
| The reasons after a break | The proposal in S23, or another list | WP-035 (#96) |
| The brand | Decided: the name Teoriproffs and its logo, which the PO chose (D-198), with the milk white background and the blue wave of D-131 | Done |

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-11 | First draft for the PO's review (WP-046). |
| 0.2 | 2026-12-12 | D-117: the learner chooses a primary language and at most one secondary language, and a question switches between the two (SWR-APP-062, SWR-APP-145). |
| 0.3 | 2026-12-12 | D-118: the PO chose the five proposed categories of error reports (S20). |
| 0.4 | 2026-12-13 | WP-022 builds the coach (S17) and its entry from the explanation (S08) and the exam review (S15). |
| 0.5 | 2026-12-13 | WP-027 builds S25. |
| 0.6 | 2026-12-13 | WP-011 builds the states without access of S01, S06, S11 and S18. |
| 0.7 | 2026-12-13 | WP-011 builds S26 and the acceptance of the terms (S04) on the email step of the sign-in (S02), before the code, because the API creates the account at the first code. The table now also shows that S02, S03, S22 and S23 are built. |
| 0.8 | 2026-12-13 | D-125: S01 offers a new version of the app at each launch, with Update now and Not now, and S24 lets the learner choose between asking before each update and automatic updates. |
| 0.9 | 2026-12-13 | WP-030 builds S28, opened from the account in S24 and from S01 when the account has no access. The web checkout (W01) that it opens follows. |
| 0.10 | 2026-12-14 | WP-013: S27 also lists the native libraries of the Android build under their own heading, and a library's licence text ends with the notices of its NOTICE files. |
| 0.11 | 2026-12-14 | WP-053 builds the launch screen (S29) with the brand mark of D-130 and the brand of D-131, which also settles the brand in section 15. The app's background is now milk white. |
| 0.12 | 2026-12-17 | The PO's design of the sign-in (S02, S03): every state in the mockups, the state where the code is right, when a new code can be sent, and S04's button, which stays enabled and shows an error instead. |
| 0.13 | 2026-12-18 | D-136: screens fill every size of phone (5.8). WP-057 builds S02 with the changes that the PO settled on the phone, and S30 describes the welcome tour with the labels, texts and titles that the PO chose there. New screenshots of the tour in the mockups show them. |
| 0.14 | 2026-12-18 | WP-058 builds S03 with the changes that the PO settled on the phone by the rule of flow and symmetry (D-138): the envelope in S02's picture box, the timer of the code, the button under the texts, the advice under the button and the sixth digit signing in. S03 can be tried on a phone with the test server of D-137. On a small phone with the keyboard open, the back button of S02 and S03 stays where it stands, and S02's title and links fade instead of passing behind it. |
| 0.15 | 2026-12-18 | D-140: S31 gets to know a new learner after the first sign-in, as the PO approved in `new-learner-flow-v2.png`. S03 greets an existing learner by the chosen name, S01 shows the answers and starts from the level, S24 lets the learner change them, and the first flow includes S31. The table of screens now lists S30 and S31. |
| 0.16 | 2026-12-18 | WP-096: S31's welcome and name are built. On S03, the test server creates an account at the first right code for an address, so that S31 can be tried on a phone. |
| 0.17 | 2026-12-18 | WP-097: S31's picture is built. |
| 0.18 | 2026-12-18 | WP-098: S31's licence and level are built. The options of a choice group (C23) stand white on the background, and may have a line under the label that says what the option means. |
| 0.19 | 2026-12-18 | WP-099: S31's test day and end are built. The test day opens the phone's own date picker, and the end pops the card's check with a success haptic when the page has come in. S03 greets an existing learner by the chosen name on the same phone; on a new phone this waits for WP-095. |
| 0.20 | 2026-12-18 | D-141, from the PO's first test of S31 on a phone: the test day is picked in the app's own calendar (C32) in a sheet (C31), the first Svara senare or Hoppa över opens a sheet that says why S31 asks, back stops at the first question, the card shows the vehicle of the licence, and S31 is drawn hidden under S03 so that it comes in whole. |
| 0.21 | 2026-12-19 | WP-101: the mockups get a folder for each part of the app, as the flowcharts do. The images of S29 and S30 move to `mockups/01-welcome-tour`, and S29 links its image. S02, S03 and S31 link their screenshots in `mockups/02-sign-in` and `mockups/03-new-learner`, which replace the drawings of the sign-in and of S31 (D-143). |
| 0.22 | 2026-12-20 | WP-101: the facts follow the app as it is today. Section 6 says which screens are built with their design and which are test versions, and that S09, S16, S18 to S21 and the saved questions are built. S01 shows the free tier and its locks, and S02 offers to try without an account, which leave the table of the launch's functions; the test day of S31 also leaves it. S24 has the other language of the questions, S30 counts as seen when the sign-in opens, and section 13 names Readex Pro and the approved design language. |
| 0.23 | 2026-12-20 | D-148: Home is a hub with a page for each part of the app and no tab bar. Section 6 records the decision, section 15 closes it, and the table of screens proposes S32 to S36 for the pages of the parts and a situation of the simulator. Each part has a colour of its own, which every page of the part follows, and Din plan's green deepens with the learner's progress. D-149: S37 and S38 for the recorded practice drives. D-153: the PO approved the design of the hub on 2026-12-20, and it is saved before its code. |
| 0.24 | 2026-12-20 | D-154: the book gets a door of its own on Home, so section 6 has six doors and the table of screens proposes S39 Boken, S40 a lesson and S41 the check of a moment, which section 7 describes. D-155: S01 starts a beginner with the plan's first moment and lists what the hub's Home shows, with proposals for the reasons of the next step. C33 shows the state of a moment. The theory, the study plan and the result prompt leave the table of the launch's functions, because they are in the pilot, and the study reminders stay there. |
| 0.25 | 2026-12-21 | D-157: the PO approved the design of Boken, its lessons and checks, S39 to S41, and of Home with its sixth door. Home scrolls to its last door, which amends section 6 and the rule of section 5.8 for Home, and S01, S39, S40 and S41 link their drawings. D-156: without an account, the first three moments of the plan are open in Boken, which S39's states describe. |
| 0.26 | 2026-12-21 | Change request for D-156 and D-157: C33 shows the state as a symbol only in a row, with its word for the screen reader and explained at the end of Boken (SWR-APP-184), and S39 names the free moments (SWR-APP-183). |
| 0.27 | 2026-12-21 | WP-134: the answers of S31 follow the account to every phone with the sync, and S03 greets an account by the name that the answer to the code gives, also on a new phone. |
| 0.28 | 2026-12-21 | WP-132 builds S39, S40 and S41 with their design. Home opens Boken with a button until it has its door, a lesson shows the description of each scene until the scenes play, and read-aloud and the practice after a check come later. |
| 0.29 | 2026-12-21 | Change request for D-159 and D-160. In Boken a tap on a state's symbol opens what the state means (C34), which replaces the symbols explained at the end of Boken. A lesson names its sources in a quiet line under each paragraph (C35), with a short name for a long one, has 22 dp between its paragraphs, and opens the check when the learner has read to the end, with a button that fills as the learner reads; the line under the tag that showed how far the learner had read goes. |
| 0.30 | 2026-12-21 | WP-132 builds C34, C35 and the check that opens at the end of a lesson (D-159, D-160). Section 6 says that S39 and S40 have them. |
| 0.31 | 2026-12-21 | D-161: until a part has its page, its door on Home opens S42, a page that says that the part is under development, and Prov and Vägmärken open the screens that the app has today. WP-060 was split, and WP-136 (#302) builds the next step by its chart, the study time and the first result. |
| 0.32 | 2026-12-21 | D-162 and D-163: the PO approved a new design of Home, with the head in the wave's blue (C36), Din plan as a wide card and the other parts as the rows of one card (C37), and the foot as a sheet with the next step over Börja at the bottom (C38). Home has a seventh door, to Övning (S43, WP-137), which opens S06 until its page is built. Boken is named Teorikunskap. The button of each page of the book stands at the bottom, with its quiet line or hint over it. |
| 0.33 | 2026-12-21 | WP-060 builds Home with its design (C36, C37, C38), and S01 has its screenshots. D-164: the head shrinks to a slim bar as Home scrolls, with the ring and the likely score in it, instead of fading out (C36), and the rows of the doors have more air (C37). |
| 0.34 | 2026-12-21 | D-165: S32 Din plan gets a section of its own, with the plan follower: the plan's status, the phase, today's session, Din vecka and the suggestions to move or book the test, and proposed texts. Its drawing of 2026-12-20 gives way to a new design. C39 Din vecka, C40 the plan status and C41 today's session are proposed. S24 gets the study reminders, which move from the launch (section 9) to the pilot. |
| 0.35 | 2026-12-21 | D-166: the PO approved the design of S32 Din plan for the plan and its follower, with its images in `mockups/04-home`. S32 has its texts: the title, the statuses in two short lines without the forecast, the phase filled as far as the learner has come, today's session done when no further step fits and the warm-up alone on the test day, Din vecka with the week's time and where it went, the road in one drawing, and the two sheets. C39 to C41 have their design, and C42, the flag, is new. Section 5.4 gives the colours of meaning for the whole app, and the note that the follower never shows red goes. |
| 0.36 | 2026-12-21 | D-167: the plan follows the learner's data and never forecasts. S32's title says what holds now, the test date or since when the learner is provklar, in place of the forecast; the plan's status is only the pause (C40); the suggestion to book the test comes once the learner is provklar; and the sheet to move the test goes. Today's session may start with the learner's weak questions, and S01 has their reason. The colours of meaning (section 5.4, C42) drop the statuses that went. The images of S32 are drawn again before the code of WP-125. |
| 0.37 | 2026-12-21 | WP-125: the head of S32, the suggestion to book the test and the states of the plan follower are drawn again for D-167, and the PO approved them. The title of a learner who is provklar is Provklar, with since when under it, and the repetition of a learner who is provklar shows as one step (D-168). |
| 0.38 | 2026-12-22 | D-169: from the second step done in a day, today's session (C41) folds the steps done into one row, Gjort idag, with the number of steps and the flags of the checks, which opens on a tap. Its image is `s32-plan-fold.png` in `mockups/04-home`. |
| 0.39 | 2026-12-22 | D-170: a tap on a step of today's session (C41) opens it: a step to come in its sheet (C43), with why the plan has it today and Börja for that step, a moment done in what its state means (C34) and a whole exam done in its review. Its image is `s32-plan-step.png` in `mockups/04-home`. |
| 0.40 | 2026-12-22 | S32: a tap on a moment of the road that is not understood opens its sheet (C43), and the tiles name the pages as the app does: Mina fel, as in Öva, with the numbers in digits. A tile without questions does not open (SWR-APP-210). The sheet of a moment that the plan takes in its order says why in words that hold for every moment of the road: Planen tar momenten i tur och ordning tills den vet var du står. In Din vecka (C39), today's bubble moves toward the start as far as it must to stay clear of the labels at the right. |
| 0.41 | 2026-12-22 | D-171: the words of Home's head (C36) shrink with the room that the blue leaves them as Home scrolls, and then go line by line from the bottom up, so that the greeting alone stays in the bar. |
| 0.42 | 2026-12-22 | D-172: Home's next step is the step of now of today's session with the plan's reasons, Din plan's door shows today's minutes against the daily goal (C37), the foot asks Mer idag? once the goal is reached and shows what to bring on the test day (C38), and Här står du (C44) shows the first result once. |
| 0.43 | 2026-12-22 | WP-136 built the next step of S01 with the plan's reasons, today's minutes on Din plan's door (C37), Mer idag? and what to bring in the foot (C38), and Här står du (C44). On the test day, after the warm-up, Mer idag? offers another warm-up. The PO approved these states, which the design did not draw, on 2026-12-22. |
| 0.44 | 2026-12-22 | D-173: the test areas of S14 (C19) and S16 (C20, C21) on a bar that is orange under the pass mark and green at or over it, with the pass mark marked; Mina fel in S06 and the moments to read again on Teorikunskap's door (C37) in the flag of their meaning (C42). |
| 0.45 | 2026-12-22 | D-175: the design of Övning (S43) and of a practice session, as the PO approved it: S07 with the tally and the tools at the top and one language button (C12), S08 rising from the foot with Rätt or Inte riktigt, S09 with the zoom's buttons, S10 and S20 as sheets over the answer, S17 answering only about the question, and S44, the end of a session, which is new. |
| 0.46 | 2026-12-22 | The software requirements of S43 and S44 (SWR-APP-213 to SWR-APP-220), and those of S07 to S10, S17 and S20 that came with them (WP-137). After the PO's test on the phone: C14's note and filled round, and in practice the language button stays on a question that is not yet translated. |
| 0.47 | 2026-12-22 | D-176, after the PO's test on the phone: S07 gets a title after the close button that names what the session practises, with the tally under it, the test area as a tag, and a drawing in the place of a missing picture, because every question shall have a picture (SWR-APP-224, SWR-APP-225). S08 shows the legal basis as one link that opens the wording of every section in S10, the rules before the course plan (SWR-APP-010). Svara gives a haptic for right and wrong in S07 and S41, and S24 gets Vibrationer, on or off (SWR-APP-226, SWR-APP-227). |
| 0.48 | 2026-12-22 | D-177: S17 shows three dots that rise in turn until the answer arrives (C29), and in a development build without the API's address a test coach answers, with 3 questions a day and a sheet (C31) when they are used up (WP-149). |
| 0.49 | 2026-12-22 | D-179: S17 shows the earlier questions and answers of the question under the day, gives haptics on Skicka and on a finished answer, and a notification when an answer finishes in the background (WP-149). |
| 0.50 | 2026-12-22 | D-180: S45 AI-coachen lists the coach's conversations with a search (C45) and choices (C46), all, road signs and each test area; Övning (S43), the start of an exam (S11) and the road sign library (S18) lead to it, and its conversations open S17 in the part's colours (WP-151). The table of screens says that S43 and S44 are built (WP-137, #324). |
| 0.51 | 2026-12-22 | D-181: the picture comes first and the question under it in S07, S12, S15 and S41 (C08), as in the real test, and a question's text fills each line before it breaks; S45 shows the whole question. |
| 0.52 | 2026-12-22 | S45 AI-coachen is built in WP-151, and the PO approved it on the phone on 2026-12-22. Its pictures come with WP-153 (#330). |
| 0.53 | 2026-12-22 | D-183: the card on top of S39 Teorikunskap takes the shape of Övning's card, with a green bar of the moments understood out of all (WP-152). | The PO approved it on the phone the same day, and `s39-book-card.png` shows it.
| 0.54 | 2026-12-23 | D-184: the design of Prov and of a whole exam, as the PO approved it: S33 is new, S11 is one sheet wherever an exam starts, S12 has Markera (C47) and an end without a result, S13 and S15 share the answer sheet (C18), S14 says Godkänd or Underkänd and leads to the moments behind the mistakes and to their practice, and S15 goes through the missed questions or all of them. D-185: each sentence of a head or a card on a row of its own, the stretch up to the pass mark in a pale tone, godkänt as the one name of the pass mark, buttons that name what they start (S43), Dina fel in place of Mina fel, idag and igår in one word, the test day on a leaf (C48) beside Din plan's title, and a speech bubble for Rapportera fel (C15). |
| 0.55 | 2026-12-23 | D-186, after the PO's first test of Prov on the phone: a press has the shape of what the learner presses, with the ground of a press (C49) behind a row or a link, and S12 gives a click for each choice and a softer thud for Hoppa över, which do not tell the answer. |
| 0.56 | 2026-12-23 | D-187, after the PO's second test of Prov on the phone: the time left (C16) is a clock of its own in the middle of S12 and S13, black at first, which warms up as the time runs out; Föregående and Nästa stand side by side (C03) with the haptic of Hoppa över, also in S15; the overview is a round tool (C50, new) beside the other language, Markera and Lyssna, and the number of the question (C17) stands on two short lines; the button of the other language (C12) stands on every question; and S12 and S13 change places with the motion of the welcome tour. |
| 0.57 | 2026-12-23 | D-188, as the PO asked after testing Prov on the phone: a popup (C51, new) follows an exam that the learner left, on any page. With time left it asks whether to go on, and when the time has run out it offers the result. After Senare, the button of S01 and S32 says Fortsätt provet, and the exam is the step of now. A window that comes by itself waits until no other is open (section 5.6), and a survey (S22) waits until no exam is in progress. Every button of an exam and of its review gives the thud of Hoppa över (S12, S13, S15), and the round tools of practice (S07) give the light tick of Spara. |
| 0.58 | 2026-12-23 | D-190, as the PO asked in chat: one rule for the haptics of the whole app (section 5.6). Every button, icon, row and link gives the thud of Hoppa över and every choice the click of an exam's option, also in practice (S07), in a check (S41) and in the coach (S17), whose light tick and light knock go. |
| 0.59 | 2026-12-23 | WP-156 (#335), as the PO asked in chat. D-191: a learner without an account, an account with the free version and an account with premium get what they shall, in every build, and the test server has three accounts with premium (S03). D-192: each account on a phone has its own study (S03). D-193: a lock explains itself in a popup (C52, new), also when the free version is used up, and a popup says once what the free version holds (C53, new), in place of the notices on Home. Every part gives a taste, so the first group of road signs is open for everybody (S18). S28 is named Premium and compares the two versions, and its design waits for WP-080. S01, S32, S33, S39, S43 and S17 follow. D-194: the clock of an exam (C16) goes from black straight to red. |
| 0.60 | 2026-12-23 | WP-074 and WP-075, the flow of D-189 and the design of D-196, which the PO approved in chat: S18 becomes Vägmärken with the signs that come next, the groups and the search, S19 a round of ten signs with its end, and S46 and S47 a group and a sign. C30 is the sign on its tile, and C54 to C56 are the poster, the tally and the two signs side by side. The door of Vägmärken on Home (S01) says how many signs the learner knows, with the signs to practise again in a red flag, Din plan (S32) says how many signs a moment about signs asks about, and its check (S41) ends with Öva skyltarna. |
| 0.61 | 2026-12-24 | WP-158 (#337), D-198: the app is named Teoriproffs. S29 has the logo that the PO chose on one colour without the wave, where the check and its road are drawn and a brush paints the name. A learner who would pass the test is provklar. The PO approved the launch screen and the word in chat on 2026-12-24. |
| 0.62 | 2026-12-24 | WP-073 (#203), D-199 and D-200, which the PO approved in chat: S16 becomes Framsteg, where the learner stands, how it has gone and what raises the score, and S48 (new) is a test area in its sheet. The page grows out of the head of Home and goes back into it (C57). The chance to pass stands on ten parts and in words (C58) in place of a percentage (C21), and a curve shows the likely score over time (C59). A test area has the one share that Övning shows, with its change (C20). |
| 0.63 | 2026-12-24 | WP-073 (#203) and WP-162, D-201 and D-202, which the PO asked for in chat after a test on the phone: every page shows the study as it is now (section 5.9, new), and before the first picture Framsteg (S16) counts answers in each test area. The answer options stand in a new order each time (S07, S12, S15). The end of a session (S44) says a share that did not change once, and the end of a round of road signs (S19) says that the missed ones come back the next time. |
| 0.64 | 2026-12-24 | WP-080 (#210), D-203 and D-204, which the PO approved in chat: S28 becomes Hela vägen, the offer, with the learner's own road (C60), three access periods (C61), what opens (C62), the guarantee and the sheet of what the learner buys, and S49 (new) is the opened road after the purchase. Hela vägen replaces premium on every page. The popup of a lock (C52) names what the learner gets and leads to the offer with or without an account, and a popup says once when seven days are left (C63). Flow 6 goes from a lock to the opened road, and the app no longer opens the web checkout (W01). |
| 0.65 | 2026-12-25 | WP-080 (#210) builds S28 and S49 in the app. The button of the offer says "Köp 3 månader för 349 kr", as the PO asked for the word on 2026-12-25, while a lock still says "Se Hela vägen". Seven lines are shorter than on the pictures of D-204, so that each stands on one row at 360 dp. S28 also describes more time and a purchase that waits, S24 the row of Hela vägen, S31 the button that leads on, and C63 the last day. Section 9 has what the launch still adds, without BankID (D-203). |
| 0.66 | 2026-12-25 | WP-076 to WP-079 (#206 to #209), WP-166 (#349) and WP-167 (#350), D-206 and D-207, which the PO approved in chat: S24 is the page of the settings with what holds now in every row, its choices in sheets, the version with its updates and the question before a sign-out. S25 has the two steps of the sign-in, and S26 and S27 the type of a lesson under the slim bar of the settings. S51 (new) has the purchases and their receipts with a file to keep, and S50 (new) the settings of a tester. C64 to C67 are new. |
| 0.67 | 2026-12-25 | D-208, which the PO asked for in chat while the settings are built: the first row of S24 says whether the learner has the free version or Hela vägen, and S50 has a switch that puts the app without a connection (WP-076, WP-166). |
| 0.68 | 2026-12-25 | WP-076 to WP-079, WP-166 and WP-167 are built. S30 says how the tour opens from the settings. S50 shares the facts of the build in place of copying them, and its page follows the account to a new address. The title of S32 has a line for each sentence once the learner is provklar. |
| 0.69 | 2026-12-26 | WP-102 (#253): section 6 says that S34 is drawn again for the flow of the simulator (D-209) and its two ways to a scene of one's own (D-210). The new design is in mockups/13-simulator and waits for the PO, and the description of the page follows its approval. |
| 0.70 | 2026-12-26 | D-211: the PO approved the design of S34, and section 7 describes the page with its window into the world, the two ways to a scene of one's own, the kinds of situation and Fråga simulatorn. D-212: the learner drives with a teacher in S36, whose design comes next (WP-102). |
| 0.71 | 2026-12-26 | D-213: the PO approved the design of the situations of the simulator. Section 7 describes S36 with its three kinds, the round, the scene that explains and the list, and S44 after a round of the simulator (WP-102). |
