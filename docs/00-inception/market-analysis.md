---
id: INC-001
title: Market Analysis and Inspiration
type: input
iteration: 0
status: draft
version: 0.4
date: 2026-12-05
author: Claude (draft)
reviewer: Product Owner
---

# Market Analysis and Inspiration

Input for Iteration 0. This document is a source when we write business goals, stakeholder needs and system requirements. Figures were collected on 2026-12-05. Data based on the companies' own claims or on secondary sources is marked and shall be verified before it is used in business decisions.

## 1. Summary

- **Sweden has a large unsolved pain point.** In 2025, 370,861 theory tests for category B were taken and only 40.6% passed. Each new attempt costs SEK 420 on weekdays and SEK 520 in the evenings and at weekends.
- **Private learners are the most exposed group.** According to a secondary source, 36% of all tests pass nationally, against 72% for learners who studied theory at a driving school.
- **The market has four types of players:** consumer apps (iKörkort, Zutobi, Körkortonline), digital driving schools with their own app (Trafiko, My Driving Academy), platforms sold through driving schools (STR's Körkortsboken and Elevcentralen, Teoricentralen) and small apps for single languages.
- **The driving school channel is the most profitable.** Teoricentralen had revenue of SEK 31.0 million in 2025 with a 37% profit margin and six employees. The consumer app iKörkort had revenue of SEK 8.3 million. See section 3.1 and [competitor-teoricentralen.md](competitor-teoricentralen.md).
- **A pass guarantee is standard in the Nordics.** Trafiko, the Danish Teorikortet and several Norwegian apps refund the money if the learner does not pass the test.
- **The leaders use gamification** in the form of points, levels, leaderboards and game modes. AI is still used sparingly, mainly by Simply Teori in Denmark and Drivly in Norway.
- **Language coverage is uneven.** The Swedish Transport Administration's B test exists in 15 languages besides Swedish. Most large consumer apps cover Swedish and English, sometimes Arabic and Persian. Teoricentralen offers B material in 13 languages, selected per account, but other categories only in Swedish. Other languages are covered by small separate apps. Nobody offers per-question language switching.
- **No player covers all of the Nordics with locally adapted content.** Zutobi is Swedish but focuses mainly on the USA, the UK and Australia.
- **Quality is a possible differentiator.** Several players have low ratings on Trustpilot with complaints about errors in the questions.
- **The regulations are changing.** A passed theory test has been valid for one year since 19 August 2026. The introductory course for private practice driving was abolished on 1 August 2026. The new EU driving licence directive introduces new test areas that shall be in place by November 2028.

## 2. Test format and volumes per country

| Country | Responsible authority | Theory test category B | Volume | Pass rate |
|---|---|---|---|---|
| Sweden | Trafikverket (tests), Transportstyrelsen (rules) | 70 multiple-choice questions, at least 52 points, 50 minutes. One test per day and category. Swedish plus 15 languages, Swedish read-aloud can be selected. | 370,861 tests in 2025 | 40.6% in 2025 |
| Norway | Statens vegvesen | 45 questions, at least 38 correct, 90 minutes. Two weeks' wait after a fail. Bokmål, Nynorsk, Northern Sami, English, Arabic, Sorani and Turkish. | 137,772 B tests in 2025, 205,615 tests in total | about 60% in 2025, all categories |
| Denmark | Færdselsstyrelsen | 25 image-based questions, at most 5 errors. The authority's practice test was extended from 10 to 25 questions in April 2026. | No theory figure found. About 158,000 practical B tests in 2024. | Not found |
| Finland | Traficom, tests at Ajovarma | Taken on a tablet: text questions, image situations and hazard identification, about 30 minutes. The structure must be verified with Traficom. A passed test is valid for one year. | Not found | 77% after a stricter test, previously almost 90% (undated source) |

Trafikverket does not publish the test questions. All players write their own questions based on Transportstyrelsen's syllabi.

## 3. Competitors in Sweden

| Player | Type | Business model and price | Strengths | Weaknesses and gaps |
|---|---|---|---|---|
| iKörkort (Boboshi AB) | Consumer app | One-off purchase with lifetime access, no in-app purchases and no ads. USD 14.99 and EUR 17.99 in foreign stores. Separate apps for moped (SEK 149) and motorcycle. | Strong brand and awards according to the company. Smart practice tests, topic tests, road sign tests, custom tests and the game mode "Körkortsspelet". Family sharing for up to six people. | One app per category. No visible channel to driving schools. |
| Trafiko (Trafiko AB) | Digital driving school | Free to download, full theory access SEK 299 according to the App Store. Intensive courses, driving lessons with pick-up and risk training in 33 towns. | Pass guarantee with money back for the theory. Audiobook, road sign game and points. Theory in Swedish, English, Arabic and Persian according to the app description. Over 30,000 learners per year and a 4.8 rating according to the company. | Only B and AM. Competes with the driving schools, which opens the way for us to become the driving schools' partner. |
| Körkortsboken (STR) | The trade association's official app | 48 hours free, then access for 1, 3, 6 or 12 months. | The industry's official material and close ties to the driving schools. | Occasional reviews about crashes and login problems (anecdotal). |
| Elevcentralen (STR Service AB) | Platform for driving schools | Sold through the driving school. | Booking, messages, follow-up of training and payments. Strong lock-in at the driving schools. | Not primarily theory practice. |
| Teoricentralen (Teoricentralen Sverige AB) | Platform and business system for driving schools | The driving school activates the learner's account and buys a business system for booking, payment and communication. No public prices. | Covers almost all categories, including heavy vehicles, taxi and YKB. Video, read-aloud and BankID login. B material in 13 languages. Rated 4.7 from about 6,700 ratings. | Recent reviews about instability and repeated questions. Other categories than B only in Swedish. Static explanations without sources and no visible AI in our walkthrough. No direct sales to private learners. |
| Zutobi (Gävle, founded 2018) | Consumer app and B2B | Freemium with subscription. In the USA about USD 4.99 per week or USD 9.99 per month according to a third-party analysis. The B2B product Zutobi Instructor for driving schools. | Summarised licence book, test simulator and hundreds of images. Points, levels and competition with friends. Sync between web and mobile. Available in SE, US, UK, AU, DE and FR. | Only B in Sweden. Focus on other markets. |
| Körkortonline.se | Web service since 2007 | Free demo, purchase of 1,000 questions with explanations. Money back if at most three tests have been taken. | Follows the syllabus according to the company. Swedish, English and Arabic. | Web focus. |
| Mitt Körkort (My Driving Academy) | Driving school chain's app | Tied to the chain's training. | 1,000 questions quality-assured by certified driving instructors. Rated 4.5. | Tied to one chain. |
| Other consumer apps | Consumer apps | Varies. | Körkort Idag: free, no account, braking and reaction simulator. Fixa Körkort: over 850 questions with explanations. Also Körkortsfrågor, Ta Körkort Nu, Körkorttesten and Körkortssidan. | Small players with limited breadth. |
| Language apps | Niche apps | Often USD 19.99 per app. | SETR AB (Persian, Somali, Tigrinya), Teori på Arabiska, Somaliska and Tigrinja, TeoriArabiska (free). | One app per language, no combined solution. |

### 3.1 Revenue of Swedish players

| Player | Company | Model | Revenue | Profit after financial items | Employees |
|---|---|---|---|---|---|
| Trafiko | Trafiko AB | Digital driving school with driving lessons and theory | SEK 80.3 million in 2025 | SEK 5.1 million | 51 |
| Teoricentralen | Teoricentralen Sverige AB | Platform and business system through driving schools | SEK 31.0 million in 2025 | SEK 11.5 million | 6 |
| iKörkort | Boboshi AB | Consumer app with one-off purchase | SEK 8.3 million, financial year to August 2025 | SEK 1.7 million | 3 |

Source: allabolag.se. Trafiko AB's registration describes driver training and training material but does not mention trafiko.se, so the link is likely but not confirmed. Trafiko's revenue probably consists mostly of driving lessons and is not comparable with pure theory sales. The companies behind Zutobi and STR's apps were not found.

## 4. Competitors in Norway, Denmark and Finland

### Norway

- **Teoriappen / teoritentamen.no** markets itself as Norway's best-selling practice app and was developed with Norges Trafikkskoleforbund. It covers B, A1, A2, A, AM, S, C, C1, D and D1 plus a sign test. Its Trustpilot rating is about 2.4 out of 5.
- **Teoriprøven – bil** has a pass guarantee, quick quizzes, full tests, statistics and history with explanations.
- **Drivly** is a new app with a guarantee, games, prizes and AI. It covers car, motorcycle and moped.
- **Teoriprøven Nå** requires a subscription for full use.

### Denmark

- **Teorikortet** calls itself Denmark's most used theory app with over 445,000 users since 2022 (company claim). It covers car, motorcycle and small moped in Danish and English, with a subscription and a money-back guarantee. Reviews on Trustpilot are mostly positive.
- **Teoriundervisning.dk** targets driving schools, links the learner to the driving instructor and was developed in dialogue with Færdselsstyrelsen.
- **Simply Teori** is free and lets AI compose tests from the learner's weaknesses. It covers only B so far.
- **McTeori** is rated 2.6 on Trustpilot with complaints about errors in the tests.

### Finland

- The supply of quality apps is weak. Easy Quizzz is a generic service for many countries with questionable quality. There are also small apps such as Ajokortti Harjoitus 2026 and CodeFI.
- The test contains hazard identification and image situations, which requires more advanced content than text questions.
- Finland has two official languages, Finnish and Swedish.

## 5. International inspiration

- **Zutobi** in the USA, the UK and Australia uses freemium with weekly or monthly subscriptions, gamification and a B2B product for driving schools. The UK app states over 250,000 users per month.
- **United Kingdom:** the official DVSA app reached one million users as early as 2017. British apps combine practice questions with video clips for the hazard perception test.
- **Germany:** the official theory test has had animated situations of about 20 seconds since 1 April 2014. They show the view from the driver's seat, with the dashboard and the mirrors, and the candidate may watch each one up to five times before the question. The official catalogue had 51 such tasks at the start.
- **Poland:** the app Crossroads: Driving Test lets the player drive through 100 junctions built by hand and tap the vehicles in the order in which they may drive, and it explains every mistake, in English and Polish. It is free with purchases in the app, and one developer makes it. Another app, Crossroads situations, trains the same thing. This corrects the picture behind D-144, which says that no app in this analysis lets the learner act in a traffic situation. One search on 2026-12-25 found no Swedish theory app that does.
- **Recurring patterns:** pass guarantees, weekly subscriptions in the USA, adaptive practice and clear progress towards being ready for the test.

## 6. Regulations and environment that affect the requirements

| Area | What applies | Impact on the requirements |
|---|---|---|
| Theory test B (SE) | 70 questions, at least 52 points, 50 minutes, one test per day and category. | The exam simulation shall mirror the format and be updatable when it changes. |
| Validity (SE) | A passed theory test is valid for one year from 19 August 2026, previously four months. | Longer study window. Affects package length and pricing. |
| Introductory course (SE) | The requirement for private practice driving for B was abolished from 1 August 2026. The supervisor must still be approved by Transportstyrelsen. | Supervisors get less support, which opens up a supervisor mode in the app. |
| Risk training (SE) | Risk training is required before the test for B and motorcycle. | Content and reminders about risk training, possibly booking later. |
| Test languages (SE) | Albanian, Arabic, BCS, English, Finnish, French, Persian, Russian, Somali, Sorani, Spanish, Thai, Tigrinya, Turkish and German. Adapted tests with extended time, oral tests or an interpreter exist. | Multilingual support and read-aloud should be in the architecture from the start. |
| Taxi driver licence (SE) | Requires a B licence and age 21. Part test 1 has 70 questions with at least 48 correct and part test 2 has 50 questions with at least 34 correct, 50 minutes each, according to Teoricentralen. | Candidate for a package of its own. The data is verified with Trafikverket before it becomes requirements. |
| EU driving licence directive (EU) 2025/2205 | In force on 25 November 2025 and shall be transposed nationally by 26 November 2028. New test areas: blind spots, driver assistance systems, safe door opening, mobile phone distraction and vulnerable road users. Practice driving from 17 across the EU, a probation period of at least two years and a digital licence by 2030. | The content platform must handle rapid updates and new areas per country. |
| Accessibility Act (2023:254) | Applies to e-commerce services in apps since 28 June 2025. Microenterprises with fewer than 10 employees and at most EUR 2 million in turnover or balance sheet total are exempt for services. | Accessibility requirements according to WCAG and EN 301 549, also as a competitive advantage. |
| App Store and Google Play | Digital content used in the app is generally sold through the stores' payment systems. In the EU, Apple allows links to purchases outside the app, but with fees and reporting requirements. The rules are still being reviewed by the European Commission. | The payment architecture must handle both in-app purchases and web purchases. |
| GDPR | A child's consent to information society services applies from age 13 in Sweden. Many learners are 15 to 17. | Requirements for data protection, consent and linking to a parent. |

## 7. Opportunities

| ID | Opportunity | Basis |
|---|---|---|
| OPP-01 | Traceable content quality: every question linked to a syllabus element, reviewed by driving instructors, versioned and with error reporting in the app. | Low Trustpilot ratings and complaints about errors at several players. |
| OPP-02 | Language flexibility: switching between Swedish and the mother tongue per question, or both side by side, in all categories, with reviewed translations and read-aloud. Coverage grows towards all 15 of Trafikverket's test languages. | Teoricentralen switches the whole material per account and only for B. Large consumer apps cover few languages and the language apps are fragmented. |
| OPP-03 | Ready for the test: a gauge that shows the probability of passing based on results per syllabus area. | Low pass rate, especially among private learners. |
| OPP-04 | AI coach that explains mistakes and creates adaptive tests, with human review of all content. | Few players use AI and those who do are new. |
| OPP-05 | Supervisor mode where learner and supervisor are linked, share progress and get support for practice driving. | The introductory course has been abolished since August 2026. |
| OPP-06 | One platform for all of the Nordics with country-specific packages. | No player covers all four countries and Finland lacks a quality leader. |
| OPP-07 | Driving school channel with licences and a teacher view for driving schools that do not want to depend on STR or on the competitor Trafiko. | Platforms through driving schools are an established channel in all Nordic countries. |
| OPP-08 | More packages than driving licences: heavy vehicles, taxi, YKB, boat, hunting and drones on the same platform. | The Product Owner's vision and a generic content model. |
| OPP-09 | Rapid content updates when rules change, for example the EU directive's new test areas. | Directive (EU) 2025/2205 and Swedish changes in 2026. |
| OPP-10 | Clear pricing with time-limited access without hidden renewals, and a pass guarantee. | Guarantees are standard in the Nordics, and pricing models vary between one-off purchase, time-limited access and subscription. |

## 8. Sources

### Competitors in Sweden
- [iKörkort in the App Store](https://apps.apple.com/us/app/ikorkort/id356462130?l=en)
- [iKörkort Moped Lite in the App Store](https://apps.apple.com/us/app/id1566838047)
- [Trafiko website](https://trafiko.se/en)
- [Trafiko in the App Store](https://apps.apple.com/se/app/trafiko/id1553065037?l=en)
- [Körkortsboken (STR) in the App Store](https://apps.apple.com/us/app/id6450051169)
- [Elevcentralen in the App Store](https://apps.apple.com/no/app/elevcentralen/id6448748865)
- [Teoricentralen](https://teoricentralen.se/en)
- [Zutobi Sweden](https://zutobi.com/se)
- [Zutobi in the App Store](https://apps.apple.com/app/id1394069110)
- [Zutobi about the company](https://zutobi.com/uk/about)
- [Zutobi pricing model, third-party analysis](https://marlvel.ai/apps/com-waldenback-driverlicenseapp)
- [Zutobi Instructor, third-party catalogue](https://sourceforge.net/software/product/Zutobi-Instructor)
- [Körkortonline](https://korkortonline.se/en)
- [Mitt Körkort in the App Store](https://apps.apple.com/se/app/mitt-k%C3%B6rkort/id1334597383)
- [Körkort Idag](https://mwm.ai/apps/krkort-idag/6670756283)
- [Fixa Körkort](https://mwm.ai/apps/fixa-krkort-frgor-teori/1455678857)
- [M3: five apps for studying driving theory](https://www.m3.se/article/1822383/5-appar-for-att-plugga-korkortsteorin.html)
- [Teori på Somaliska in the App Store](https://apps.apple.com/us/app/id6475090124)
- [Teori på Tigrinja in the App Store](https://apps.apple.com/us/app/id6755410517)
- [SETR AB on Google Play](https://play.google.com/store/apps/developer?id=SETR+AB)
- [TeoriArabiska in the App Store](https://apps.apple.com/us/app/teoriarabiska/id1261100846?l=en)

### Norway
- [Teoriappen in the App Store](https://apps.apple.com/us/app/-/id1397455462)
- [Teoriprøven – bil in the App Store](https://apps.apple.com/no/app/teoripr%C3%B8ven-bil/id1558362529)
- [Drivly in the App Store](https://apps.apple.com/no/app/drivly-best%C3%A5-teoripr%C3%B8ven/id6749489549?l=nb)
- [Teoriprøven Nå in the App Store](https://apps.apple.com/us/app/-/id1550722990)
- [teoritentamen.no on Trustpilot](https://au.trustpilot.com/review/teoritentamen.no)
- [Statens vegvesen: taking the theory test](https://www.vegvesen.no/forerkort/ta-forerkort/teoriprove/gjennomforing-av-teoriproven/)
- [Statens vegvesen: statistics 2025](https://www.vegvesen.no/om-oss/presse/aktuelt/2026/01/nesten-150-000-oppkjoringer-i-fjor/)
- [Test format Norway, private practice site](https://autoviatest.com/no-NO/driving-test/norway)

### Denmark
- [Teorikortet in the App Store](https://apps.apple.com/app/id1601922953)
- [Teorikortet on Trustpilot](https://www.trustpilot.com/review/teorikortet.dk)
- [Teoriundervisning.dk in the App Store](https://apps.apple.com/dk/app/teoriundervisning-dk/id6467764463)
- [Simply Teori in the App Store](https://apps.apple.com/ch/app/simply-teori/id6444752775)
- [McTeori on Trustpilot](https://www.trustpilot.com/review/www.mcteori.dk)
- [FDM: how to get ready for the theory test](https://fdm.dk/guides/regler/saadan-bliver-du-klar-til-teoriproeven)
- [Lovguiden: practice test extended to 25 questions](https://lovguiden.dk/det-offentlige/faerdselsstyrelsen/2026-04-14-teoriproeve-til-koerekort-test-udvides-fra-10-til-25-spoergsmaal)
- [Folketinget: number of practical tests](https://www.ft.dk/samling/20241/almdel/tru/spm/226/svar/2129063/3003983.pdf)

### Finland
- [MTV Uutiset on the theory test](https://www.mtvuutiset.fi/artikkeli/tallainen-autokoulun-teoriakoe-on-nykyisin-testaa-paasisitko-lapi/8711614)
- [A-Katsastus on the theory test](https://www.a-katsastus.fi/en/driving-licences-and-permits/what-happens-during-the-theory-test/)
- [Traficom statistics](https://tieto.traficom.fi/en/statistics/statistics-driving-and-theory-tests)
- [Traficom on the changed theory test](https://www.traficom.fi/en/news/change-driver-training-evident-statistics-instruction-permit-teaching-provides-clear-benefits)
- [Easy Quizzz Finland](https://www.easy-quizzz.com/fi/ajokortti-teoriakoe/)

### Regulations and statistics in Sweden
- [Trafikverket: theory test B](https://www.trafikverket.se/korkort/korkortsprov/personbil-och-latt-lastbil/kunskapsprov-b/)
- [Trafikverket: theory test in another language](https://www.trafikverket.se/korkort/korkortsprov/personbil-och-latt-lastbil/teoriprovet-pa-annat-sprak/)
- [Trafikverket: adapted theory tests](https://www.trafikverket.se/korkort/ta-korkort/anpassade-teoriprov/)
- [Trafikverket: test prices](https://www.trafikverket.se/korkort/priser/)
- [Transportstyrelsen: theory test valid for one year](https://www.transportstyrelsen.se/sv/om-oss/pressrum/nyhetsarkiv/2026/korkortsprovet-giltigt-i-ett-ar/)
- [Transportstyrelsen: introductory course abolished](https://www.transportstyrelsen.se/sv/om-oss/pressrum/nyhetsarkiv/2026/introduktionsutbildningen-tas-bort--det-har-behover-du-ha-koll-pa/)
- [Riksdagen: decision to abolish the introductory course](https://www.riksdagen.se/en/news/articles/2026/apr/22/the-requirement-for-an-introductory-course-for_cmsca322209-983c-4b8d-80e0-e0d7a160213cen/)
- [Transportstyrelsen: risk training](https://www.transportstyrelsen.se/sv/vagtrafik/korkort/ta-korkort/riskutbildning/)
- [Börskollen: statistics 2025](https://www.borskollen.se/nyheter/27/77-000-underkandes-for-samma-misstag-pa-uppkorningen-nu-pekar-experterna-ut-orsaken)
- [Dagens PS: statistics 2025](https://www.dagensps.se/motor/sa-manga-tusentals-misslyckas-nar-de-ska-ta-korkort/)
- [TSFS 2012:41](https://transportstyrelsen.se/TSFS/TSFS%202012_41.pdf)

### EU, accessibility and app stores
- [Directive (EU) 2025/2205 on EUR-Lex](https://eur-lex.europa.eu/eli/dir/2025/2205/oj/eng)
- [European Parliament: modernised driving licence rules](https://www.europarl.europa.eu/news/en/press-room/20251016IPR30947/modernising-eu-driving-rules-to-increase-road-safety)
- [European Commission: the rules enter into force](https://transport.ec.europa.eu/news-events/news/modernised-eu-rules-driving-licences-and-driving-disqualifications-enter-force-2025-11-25_en)
- [European Parliament Legislative Observatory](https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1858724)
- [Act (2023:254) on the accessibility of certain products and services](https://lagen.nu/2023:254)
- [Svensk Handel: guidance on the Accessibility Act](https://www.svenskhandel.se/api/documents/tillganglighetslagen-vagledning.pdf)
- [Apple: DMA and apps in the EU](https://developer.apple.com/support/dma-and-apps-in-the-eu)
- [MacRumors: Apple's EU rules June 2025](https://www.macrumors.com/2025/06/26/app-store-eu-rule-change-dma)
- [RevenueCat: Apple's EU rules June 2025](https://revenuecat.com/blog/growth/apple-eu-dma-update-june-2025)

### Company data and Teoricentralen
- [Allabolag: Teoricentralen Sverige AB](https://www.allabolag.se/5590680848)
- [Allabolag: Trafiko AB](https://www.allabolag.se/5590695408)
- [Allabolag: Boboshi AB](https://www.allabolag.se/5593416547)
- [Teoricentralen in the Swedish App Store](https://apps.apple.com/se/app/teoricentralen-k%C3%B6rkort/id6470160190)
- [Teoricentralen: for driving instructors](https://teoricentralen.se/en/educators)
- [Teoricentralen: FAQ](https://teoricentralen.se/en/faq)
- [Teoricentralen: taxi](https://teoricentralen.se/en/taxi)

### International
- [DVSA: one million app users](https://dvsadigital.blog.gov.uk/2017/01/20/one-million-appy-users/)
- [Driving Theory Test Kit UK in the App Store](https://apps.apple.com/gb/app/driving-theory-test-kit-car-uk/id473919194)
- [Howden: best theory test apps in the UK](https://www.howdeninsurance.co.uk/personal/motor/young-driver/guides/best-theory-test-apps-for-learners-2025/)
- [Auto Bild: animated films in the German theory test](https://www.autobild.de/artikel/fuehrerscheinpruefung-5047101.html)
- [Crossroads: Driving Test in the App Store](https://apps.apple.com/us/app/id1541762555)
- [Crossroads situations in the App Store](https://apps.apple.com/us/app/id6449701578)

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-05 | First draft. |
| 0.2 | 2026-12-05 | Deeper look at Teoricentralen, revenue of Swedish players and the taxi test. |
| 0.3 | 2026-12-05 | Translated to English (D-100). Language findings corrected after the Teoricentralen walkthrough: B material in 13 languages, selected per account. OPP-02 adjusted accordingly. |
| 0.4 | 2026-12-25 | Section 5: the animated situations of the German theory test, and two apps with junctions to solve, found when the simulator's flow was drawn (WP-102). |
