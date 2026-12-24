---
id: INC-004
title: Competitor Analysis Teoricentralen
type: input
iteration: 0
status: draft
version: 0.6
date: 2026-12-24
author: Claude (draft)
reviewer: Product Owner
traces to: INC-001, OPP-07, Q-005, Q-035
---

# Competitor Analysis: Teoricentralen

## 1. Summary

- **Teoricentralen sells through driving schools.** The driving school activates the learner's account and at the same time buys a business system for booking, payment and communication.
- **The model is very profitable.** The company had revenue of SEK 31.0 million in 2025 with SEK 11.5 million in profit after financial items and six employees. The profit margin rose from 6.8% in 2024 to 37.2% in 2025.
- **The app is popular.** It has a 4.7 rating from about 6,700 ratings in the Swedish App Store and ranks 16th among free apps in the Education category.
- **Coverage is broad.** The product covers essentially all licence categories, including heavy vehicles, taxi and professional driver competence (YKB).
- **Weaknesses show in recent reviews.** They concern operational stability, repeated questions in final exams and an unclear interface. Our walkthrough in section 8 adds static explanations without sources and no visible AI.

## 2. The company

| Item | Value |
|---|---|
| Company | Teoricentralen Sverige AB, reg. no. 559068-0848 |
| Registered office | Eskilstuna |
| Registered | 2016 |
| Revenue 2025 | SEK 30,973 thousand |
| Profit after financial items 2025 | SEK 11,519 thousand |
| Net profit 2025 | SEK 9,165 thousand |
| Profit margin | 6.8% in 2024 and 37.2% in 2025 |
| Employees | 6 |
| Business according to the registration | Software for driver training, film, training material, advertising sales, business systems and e-commerce |

## 3. Business model

- The driving school is the customer and activates the learner's account. No prices are published.
- The driving school gets a business system with booking, payment, communication and e-commerce for selling material. Teoricentralen calls it Sweden's largest business system for driving instructors (company claim).
- Teoricentralen promises onboarding within one hour, support every day and on-site onboarding when needed (company claim).
- Printed licence books were launched in 2025.
- The app is marketed in the store with the subtitle "Trafikskolans val" (the driving school's choice).

## 4. The product for learners

Based on public sources. Section 8 records what we observed in the web app.

- Practice tests, topic tests and a realistic final exam with a time limit.
- Video questions and video explanations.
- Adaptive tests and AI guidance that steer practice towards the learner's weak areas, according to the company. No AI was visible in our walkthrough.
- A digital theory book with read-aloud per chapter, where the text is highlighted during read-aloud.
- Personal statistics, an interactive checklist for the licence process, booking of driving lessons in the app and messages from the driving school.
- Road sign list, glossary, a free theory test and calculators for reaction, braking and stopping distance on the website.
- Login with Mobile BankID.
- Web, iOS and Android. The store listing states Swedish and English. The web app offers B material in 13 languages.
- Light gamification: a daily streak, a theory duel against other learners and a road sign game with a leaderboard.

## 5. Licence categories covered

B, B96, BE, AM, moped class II, A1, A2, A, C, C1, CE, C1E, D, D1, DE, D1E, snowmobile, taxi and YKB for passenger and goods transport. Also the introductory course and risk training for car and motorcycle.

## 6. Strengths and weaknesses

| Strengths | Weaknesses |
|---|---|
| Lock-in through the driving schools' business system. | Recent reviews describe the app as unstable and sometimes unusable. |
| Broad coverage of categories, including heavy vehicles, taxi and YKB. | Final exams repeat many questions according to reviews. The developer has promised more variety. |
| Video, read-aloud and B material in 13 languages. | Explanations are the same whatever wrong answer was chosen and cite no source. Language is switched for the whole material, only for B. |
| High rating and a large user base. | No visible AI, no forecast for test day and no personal study plan. |
| High profitability that funds further development. | No direct sales to private learners. |

## 7. What it means for us

- **The driving school channel may be larger than the consumer market.** Teoricentralen had revenue of SEK 31.0 million while the consumer app iKörkort had SEK 8.3 million. Whether we enter the channel is Q-035.
- **Competing head-on requires a business system for driving schools.** Booking, payment and communication are a large product of their own.
- **Their weaknesses match our proposed strengths.** Stability and traceable quality (OPP-01), per-question language switching (OPP-02), AI explanations (OPP-04), engagement and direct sales to private learners.
- **Some features become baseline requirements for us.** Realistic exam simulation, adaptive tests, read-aloud, statistics and video explanations.

## 8. Review of the premium account

**Status:** carried out on 2026-12-05 in the Product Owner's logged-in web session through Claude in Chrome, with car B as the active category. The first pass was read-only. The Product Owner then allowed full use of the app, on condition that no messages are sent and no information leaks. We took a 10-question practice test, a complete 70-question final exam, the daily challenge, practice on wrongly answered questions, chapter questions and one round of the road sign game. The theory duel was not started, because it sends a challenge to a named learner. No error reports were sent, no settings were changed, no forms were saved and nothing was bought. No questions, texts or images have been copied, and no personal data from the account is recorded here. The mobile app was not reviewed.

**Review rules:**
- The review is read-only unless the Product Owner says otherwise. We change no settings, send no messages, challenge no other users and buy nothing.
- We describe features and experience in our own words. No questions, texts or images are copied into our material.
- Screenshots are stored only in `.research/teoricentralen/`, which git ignores.

| Area | What we look for | Findings |
|---|---|---|
| Overview | What is shown first: progress, test readiness, recommendations and reminders | A greeting with the driving school's name and a category selector. Three gauges: chapters read, share of questions completed and a test readiness indicator. Below them, shortcuts to reading, practice, games, bookings, training card, road signs, checklist and glossary, plus a link to the Swedish Transport Agency's personal pages. No reminders were visible. |
| Packages and premium | What premium contains compared with the free level, validity and how packages are shown | Theory material is shown per category with an expiry date, so access is time-limited. The platform has material for AM, A, B, BE, C1, C, C1E, CE, D1, D, D1E, DE, professional driver competence for goods and passengers, and taxi. No comparison with a free level and no store were visible. The app is white-labelled: the school's name is in the greeting and the school's company details and contact are in the footer. The learner thus buys through the school. |
| Practice modes | Test types, time limit, exam simulation and topic tests | A carousel of weak topics as image cards. Each topic is a fine-grained tag with the level low, medium or high. The daily challenge is one question per day with immediate feedback and a streak counter. Shortcuts to unanswered, wrongly answered, saved and random questions; practice on wrongly answered questions and chapter questions give immediate feedback. A test builder with three types: practice test with 5, 10, 25, 50 or 70 questions, mixed or per test area; test per tag; and final exam with a time limit of 50, 75 or 90 minutes. A history lists finished tests with date, score, time taken and the pass threshold of 80%. |
| Questions | Text, image and video, explanations, difficulty and error reporting | The question and the answer options are on the left and a large image or video clip on the right, which can be shown full screen. Questions without their own image show a logo. Two to five options with one correct answer; sometimes the options are images labelled with letters. Read-aloud exists for the question, each option and the explanation. The learner can flag a question and move with arrows. In test modes the app moves on immediately after an answer without feedback. The final exam has 70 questions with a countdown, and 65 of them are scored, as in the real test. After grading, the app shows pass or fail, score per test area, tags to practise more and a list that can be filtered by correct, wrong and flagged. In each question the correct answer is marked green and the learner's wrong answer red, and a short explanation is shown, sometimes with an extra illustration or photo. The explanation is the same whatever wrong option the learner chose and cites no source. The question bank holds about 1,265 questions for B, plus 338 chapter questions linked to the book. |
| AI guidance | How AI selects questions and what it recommends | No visible AI. Adaptation consists of the weak-topic carousel and the lists of wrongly answered questions. |
| Theory book | Structure, read-aloud, highlighting and language | One digital book per category with 50 chapters in sections. Chapters have photos, an audio player with recorded read-aloud and speed control, chapter questions at the end and marking of completed chapters. The book is searchable. Personal highlights and notes were not found. |
| Statistics | Results per area, history and test-day forecast | Chapters read, questions answered and share correct, wrongly answered questions now and in total, passed practice tests and final exams, average time and score on final exams. A stacked chart per test area with six areas. They use the term inconsistent answers for questions answered both correctly and incorrectly. No test-day forecast beyond the readiness gauge. |
| Driving school link | Booking, messages and the teacher's insight | The learner books driving lessons and courses and can subscribe to their bookings as a calendar feed. A training card shows the instructor's comments from lessons. Training authorisations are shown per learner. Messages were not visible. |
| Account | Login, profile, notifications and privacy settings | Settings have four parts: general, training, reports and security. The profile holds the personal identity number, contact details, address and a profile picture. According to the Product Owner, this data comes from the enrolment at the driving school, which needs it for its administration. Under training, the theory material and its language are selected. Under reports, the instructor's answers to questions the learner has reported are shown. The security page shows that the account logs in with Mobile BankID. Appearance can be system, light or dark. Notification settings were not visible. |
| Accessibility and language | Language switching, text size, dark mode and read-aloud | Dark and light mode. Read-aloud in the book, in questions, in the checklist and for road sign groups. Extended time on the final exam. Language is selected in settings and switches the whole material: B exists in 13 languages, including Arabic, Somali, Persian, Tigrinya, Kurdish, Turkish and English, while other categories exist only in Swedish. No per-question language switching and no text size setting. Image options have no text for screen readers. |
| Other | Features outside the checklist | Two games. In the theory duel, the learner searches for another learner by name and sends a challenge; it was not started. In the road sign game, the name of a sign is shown and the learner picks the right sign among four before a time bar runs out. Faster answers give more points, and one mistake or a late guess ends the round. A leaderboard with usernames follows, but not which sign was correct. Help is a three-step introduction with a fixed study order: read the book, practise unanswered and wrongly answered questions, take a final exam. There is also a checklist for the whole way to the licence, a searchable glossary and a road sign library per category. |
| Defects | Bugs, slow views and unclear flows | The weak-topic carousel and the test page showed empty boxes for the first seconds. The file picker in the profile shows English default text in a Swedish interface. The number row in the practice test could not be clicked in our test. The final exam contained two questions about the same fact. Small details in images, such as signs at a distance, are hard to see without full screen. Explanations are static and cite no source. The road sign game does not show the correct answer after a mistake. The language setting is hidden in settings. Image options have no text for screen readers. No AI and no explaining coach are visible. |

### 8.1 Lessons for Teoriproffs

1. **Baseline that schools expect:** a book with read-aloud, chapter questions, a test builder with final exam and optional extended time, statistics per test area, a road sign library, a glossary, a checklist, booking and instructor comments. School features are needed only when we sell to schools, but learner features are needed from the start.
2. **Where we can be clearly better:** explanations based on the specific error the learner made and citing the source, AI that answers follow-up questions and selects the next question, per-question language switching for all categories, a test-day forecast, repetition that adapts instead of static lists, and offline use. Language breadth alone is not an advantage: the competitor has B in 13 languages.
3. **Business:** white-labelling per school is part of the offer to schools. Our school model should be able to show the school's brand.
4. **Personal data:** in the school model, the school enrols the learner with personal identity number and address, because the school needs them for its administration. Our school model needs the same data. For private learners we collect only what is needed.
5. **Measures:** the term inconsistent answers is a good measure of uncertain knowledge. We design our own measure of mastery per question and test area.
6. **Two feedback modes:** a test mode without feedback, as in the real test, and a training mode with an explanation right after each answer. Games shall show the correct answer after a mistake.
7. **BankID:** the competitor logs in with Mobile BankID, which confirms our decision D-019 and shows that schools accept it.

### 8.2 Improvement ideas for Teoriproffs

The ideas come from the walkthrough and are our own. They are input to the stakeholder requirements and are prioritised there.

**Explanations and learning**
1. **Explanation per wrong option.** Explain why the specific option chosen is wrong, not one shared text for all errors.
2. **Source in every explanation.** Cite the section of the Swedish Road Traffic Ordinance or the regulation the answer is based on.
3. **Show it in the image.** Highlight the detail in the image that decides the answer, for example a no-overtaking line far ahead or a sign at a distance. The image shall support pinch zoom.
4. **Ask why.** A button that lets the learner ask a follow-up question to an AI coach that answers from the source and in the learner's language.
5. **Practise your mistakes right away.** After a test, a short session with similar questions is created for each error, with a link to the right section of the book.
6. **Sure or unsure.** The learner can mark an answer as a guess. This gives a better measure of mastery than counting right and wrong only.

**Adaptation and motivation**
7. **Repetition that follows forgetting.** Questions return when the learner is at risk of forgetting them, instead of static lists of unanswered and wrongly answered questions.
8. **Personal study plan.** The learner enters the test date and gets a daily plan and reminders, instead of a fixed order in the help.
9. **Test-day forecast.** Show the probability of passing per test area and what is needed to reach a pass.
10. **Games that teach.** Show the correct answer after a mistake, adapt the difficulty and let the learner challenge friends through an invitation link instead of searching for other learners by name.
11. **Hazards in video.** Clips where the learner taps when a hazard appears. This trains hazard perception, not only rule recognition.

**Language and accessibility**
12. **Language per question.** Switch between Swedish and the mother tongue in each question, or show both side by side, for all categories. The competitor switches the whole material in settings and only for B.
13. **Tappable terms.** Traffic terms in questions and explanations can be tapped to show an explanation and a translation.
14. **Text for image options.** Answer options that are images shall have a text description for screen readers. Extended test time is kept, and text size and a reading-friendly typeface can be selected.

**Test quality**
15. **The test follows the authority's distribution.** The generator distributes questions per test area and avoids two questions about the same fact in one test.
16. **Fast start and offline.** Content is stored locally so that views open immediately, without empty boxes.
17. **Navigation that always works.** The number row can be clicked in all modes.

**The school, later**
18. **Insight for the teacher.** The teacher sees which concepts the class misses and gets suggestions for what the next lesson should cover, not only scores per learner.

## 9. Sources

- [Allabolag: Teoricentralen Sverige AB](https://www.allabolag.se/5590680848)
- [Teoricentralen: home page](https://teoricentralen.se/en)
- [Teoricentralen: for driving instructors](https://teoricentralen.se/en/educators)
- [Teoricentralen: theory](https://teoricentralen.se/en/theory)
- [Teoricentralen: about us](https://teoricentralen.se/en/about)
- [Teoricentralen: FAQ](https://teoricentralen.se/en/faq)
- [Teoricentralen: theory book](https://teoricentralen.se/en/theory-book)
- [Teoricentralen: taxi](https://teoricentralen.se/en/taxi)
- [Teoricentralen in the Swedish App Store](https://apps.apple.com/se/app/teoricentralen-k%C3%B6rkort/id6470160190)
- [Allabolag: Boboshi AB](https://www.allabolag.se/5593416547)

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-05 | First draft from public sources. |
| 0.2 | 2026-12-05 | Read-only review of the web app. |
| 0.3 | 2026-12-05 | Practice test and road sign game with PO permission. Corrected the personal data conclusion. |
| 0.4 | 2026-12-05 | Full walkthrough including the final exam, settings and help. Added improvement ideas. |
| 0.5 | 2026-12-05 | Translated to English (D-100). Repaired the front matter broken in 0.4. Sections 1, 4 and 6 aligned with the walkthrough: B in 13 languages, light gamification, no visible AI. |
| 0.6 | 2026-12-24 | D-198: the name is Teoriproffs in place of the working name. (WP-159) |
