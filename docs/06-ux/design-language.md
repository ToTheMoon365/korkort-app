---
id: UXS-002
title: Design language of the learner app
type: specification
status: draft
version: 0.1
date: 2026-12-14
owner: Claude (senior UX designer)
approver: Product Owner
---

# Design language of the learner app

The [UX specification](ux-specification.md) (UXS-001) says what each screen of the learner app shows and does. This document says how the app looks and feels: the read of the app and its navigation, the tokens, the typeface, the components and the designed screens. Claude designs the app with the design skills that the PO gave (D-128), and the PO reviews each group of screens on a phone. The design skills look for a committed design document, which `mobile-taste` calls `MOBILE-DESIGN.md`. This is that document.

Where this document and a requirement differ, the requirement applies and this document is corrected. The tokens and components named here are in [apps/learner/src/design/](../../apps/learner/src/design/).

## 1. The app read

- **What it is.** Kortklar prepares learners for the theory test of the Swedish driving licence, car B first. The learner practises questions with explanations and the law behind them, takes exams like the real test, and sees how ready they are.
- **Who uses it.** Learners in Sweden from 15 years. Many read Swedish as a second language and use the app in Arabic, which reads from right to left, in Somali or in English. Most use a mid-range Android phone, one-handed, in short sessions.
- **How it feels.** Calm and trustworthy, like the road signs it borrows from: plain words, clear shapes and one strong colour. It encourages with facts, such as the answers still needed for the readiness estimate, and never with streaks, badges or pressure (UXS-001, principle 7).
- **Platform posture.** One brand on both platforms, with each platform's conventions where the learner expects them: the back gesture and the hardware back button, the keyboard, the text size and the screen reader. The pilot runs on Android (D-110), and the design serves iOS too, which comes at the launch.
- **Dials.** The `mobile-taste` skill sets three dials from 1 to 10:

| Dial | Value | Meaning here |
|---|---|---|
| Expression | 5 | One bold idea per screen, the road sign, and everything around it quiet. |
| Motion | 3 | Motion only answers the learner: a new screen slides in along the reading direction, and a press shows at once. No decorative animation. |
| Density | 4 | Room to read: one main action per screen, lists with clear rows, text that wraps rather than shrinks. |

## 2. The navigation read

- **Home is a hub on a stack.** The home screen (S01) leads to practice, the exam, the road signs, the progress and the settings. Each opens on top of it, and the back button and the system back return to it. The app has no tab bar.
- **Why no tab bar.** The app has five places of equal weight at most, and a tab bar would need five labels in four languages that stay whole at 200 % text size (SWR-APP-073). Practice and the exam are focused sessions that fill the screen, where a tab bar would compete with the question (UXS-001, principle 1). A hub keeps one way back from everywhere.
- **The welcome sign is the home while nobody is signed in.** It is the first screen of every new learner, so it also offers the four interface languages.
- **Flows are pushed screens.** The sign-in is a flow of two steps on one screen, opened on top of whatever asked for it: the welcome sign, the settings, or a guarded screen such as practice. When it is done, it returns there.
- **Back.** Every screen but the home has a back button with a word and an arrow at the top, because many learners read slowly in the interface language. The arrow points to the start edge, so it mirrors in Arabic. The system back gesture and button do the same.
- **Deep links.** Every screen has its path in Expo Router, such as `/practice` or `/sign-in`. A screen that opens first goes back to the home.

## 3. The signature

The design borrows from Swedish road signs, which every learner studies for the test and which are designed to be read at a glance:

- **The blue information sign.** Road blue is the brand colour, and the welcome sign is a blue sign with a white border inside its edge, like the signs that give information on Swedish roads.
- **The road.** Readiness is a road: asphalt with a yellow centre line behind the learner, grey road ahead, and a car between. Warning yellow appears only there and in the mark.
- **The mark.** A road with a yellow centre line bends into a check mark: the road to the licence, done. It is a working mark for the working name Kortklar (D-001, D-128), and it changes with the name.

Each screen spends its boldness in one place: the sign on the welcome, the road on the home, the cells of the code on the sign-in. Everything else is quiet: white or tinted surfaces, no shadows, no gradients.

## 4. Tokens

The tokens have three layers in [tokens.ts](../../apps/learner/src/design/tokens.ts):

1. **The primitive palette**: raw colours that only tokens.ts uses.
2. **The semantic colours**: the roles that the components use, in a light and a dark palette.
3. **The component values**: spacing, type sizes, line heights, radii and sizes.

A component never uses a raw colour. The app shows the light palette until WP-052 brings the dark appearance to every screen at once (SWR-APP-074).

### 4.1 Colours

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | #FFFFFF | #0E1622 | The screen |
| `surface` | #F3F5F9 | #172232 | Panels and notices on the screen |
| `text` | #132033 | #E9EEF5 | Text and icons |
| `mutedText` | #4D5B70 | #A9B5C6 | Hints and secondary text |
| `accent` | #0C5BB0 | #8DB7F2 | Road blue: the main action, links, focus and selection |
| `accentPressed` | #094A90 | #B0CEF7 | The main action while pressed |
| `onAccent` | #FFFFFF | #0A1D38 | Text and icons on the accent |
| `onAccentMuted` | #DBE6F3 | #1B3050 | Secondary text on the accent |
| `selected` | #E5EEF9 | #1B3050 | A selected option, a secondary button while pressed |
| `onSelected` | #0A3F7A | #CFE0F8 | Text on the selected background |
| `border` | #7A889D | #7D8CA2 | The border of a control, such as a text field |
| `divider` | #DCE2EA | #283447 | Lines that only separate, and disabled buttons |
| `pressed` | #E9EDF3 | #1E2A3C | A row or a quiet button while pressed |
| `correct` | #1A7A3E | #74D08F | Right, always with an icon and a word |
| `correctBackground` | #E6F4EA | #11301D | The background of a right answer |
| `incorrect` | #B42318 | #FF9B90 | Wrong and errors, always with an icon and a word |
| `incorrectBackground` | #FCEBE9 | #3A1614 | The background of a wrong answer or a failed action |
| `overlay` | 50 % ink | 60 % black | Dims the screen behind a dialog |
| `signal` | #FFC72C | #FFD35C | Warning yellow: only the mark and the road |
| `sign` | #0C5BB0 | #0B3F7E | The welcome sign |
| `onSign` | #FFFFFF | #FFFFFF | Text, icons and the white button on the sign |
| `onSignMuted` | #DBE6F3 | #CED9E5 | Secondary text and chip borders on the sign |
| `signPressed` | #094A90 | #08305F | A quiet control on the sign while pressed |
| `onSignPressed` | #E5EEF9 | #CFE0F8 | The white button on the sign while pressed |

The ink and the greys come from one cool family, so that every grey belongs with road blue. Colour is never the only sign of a state: right, wrong, selected and errors always show an icon and a word as well (WCAG 1.4.1).

### 4.2 Contrast

Every pair of text and background, and every control border, meets the WCAG 2.2 AA contrast ratios in both palettes (SWR-APP-075): 4.5:1 for text and 3:1 for borders. [tokens.test.ts](../../apps/learner/src/design/tokens.test.ts) measures each pair that the components use, in CI, as the automated part of TC-APP-057. The main pairs:

| Pair | Light | Dark |
|---|---|---|
| `text` on `background` | 16.38 | 15.58 |
| `text` on `surface` | 15.01 | 13.74 |
| `mutedText` on `background` | 6.89 | 8.74 |
| `mutedText` on `surface` | 6.32 | 7.71 |
| `accent` on `background` | 6.69 | 8.81 |
| `onAccent` on `accent` | 6.69 | 8.18 |
| `onAccentMuted` on `accent` | 5.30 | 6.43 |
| `onSelected` on `selected` | 8.94 | 9.89 |
| `correct` on `background` | 5.39 | 9.65 |
| `incorrect` on `background` | 6.57 | 8.94 |
| `onSign` on `sign` | 6.69 | 10.36 |
| `onSignMuted` on `sign` | 5.30 | 7.24 |
| `border` on `background` | 3.60 | 5.31 |
| `border` on `surface` | 3.30 | 4.69 |

Disabled controls are exempt from the ratios in WCAG, but they still say that they are disabled to the screen reader.

### 4.3 Spacing, shape and size

| Token | Values |
|---|---|
| `spacing` | xs 4, s 8, sm 12, m 16, l 24, xl 32, xxl 48 dp |
| `radii` | control 12, panel 20, pill 999 dp, with the continuous curve of iOS (`borderCurve: 'continuous'`) |
| `minTouchSize` | 48 dp: every control is at least this high and wide (SWR-APP-071 asks for 44) |
| `controlHeight` | 52 dp: buttons and text fields |
| `iconSize` | 24 dp |

The screens have 16 dp of margin at the sides. Sections are 24 dp apart, and the parts of a section 8 to 16 dp. The app uses no shadows: surfaces separate by their tint, which works in both appearances and keeps the screens calm.

## 5. Typeface and text styles

**Readex Pro** sets every text of the app. It has Latin and Arabic letters of one design, so that Swedish, Somali, English and Arabic look like one app. It is the expansion of Lexend to Arabic script, and Lexend was designed for reading proficiency, with wide letters and open spacing. It is free under the SIL Open Font License, and the open-source notices show the licence (SWR-APP-142). The app loads four weights as one family (ADR-012).

The text styles are the component C04 (`AppText`). The text of a question has its own size in the question card.

| Style | Size | Weight | Line height | Use |
|---|---|---|---|---|
| `display` | 32 | 600 | 42 | The headline of the welcome sign |
| `title` | 24 | 600 | 31 | The title of a screen, and the main action on the home |
| `heading` | 18 | 600 | 27 | Sections and the name of the app |
| Question | 18 | 400 | 27 | The text of a question (`fontSizes.question`) |
| `body` | 16 | 400 | 24 | All other text |
| `muted` | 14 | 400 | 21 | Hints and secondary text, in `mutedText` |

- **Line height** is 1.5 times the size, and 1.3 times from 24 up, where the lines of a heading belong together (`lineHeightFor`).
- **Text grows with the system text size** up to 200 % and more, and nothing caps it (SWR-APP-073). Every text wraps, and every screen scrolls. The line height grows with the text, so that a larger text never clips.
- **Weights.** 400 for reading, 600 for headings, labels and buttons. 500 and 700 are loaded for later use.
- **No all-caps labels** and no letter-spacing on text, because both hurt reading, and Arabic has no capitals.
- **Reading direction.** The interface text follows the interface language. Content in another language, such as an Arabic name in a Swedish interface, follows its own language (`ContentText`, SWR-APP-061). An email address and a code read from left to right in every language.

## 6. Icons and motion

- **Icons** are [Lucide](https://lucide.dev) outlines at 24 dp with a stroke of 2. An icon next to a word is decoration, and the screen reader skips it. An icon without a word, such as the settings gear, has a name for the screen reader. Icons that point, such as arrows and chevrons, mirror in Arabic, and icons of objects do not, except the car on the road, which drives the way the road fills.
- **Motion.** A new screen slides in from the end edge of the reading direction, and back slides out to it. A pressed control changes its colour at once. Nothing moves by itself. When animations come, they follow the system setting for reduced motion.

## 7. Components

| Component | Code | Variants and states | Rules |
|---|---|---|---|
| Screen (C01) | `Screen` | Plain; sign | Lays out in the reading direction; sets the status bar for its background. |
| Button (C03) | `Button` | Primary, secondary, quiet, on the sign, quiet on the sign; pressed, disabled, busy | At least 52 dp high; grows with its label; one primary per screen; busy shows a spinner and tells the screen reader. |
| Back button (C02) | `BackButton` | Pressed | A word and an arrow; mirrors in Arabic. |
| Icon button | `IconButton` | Pressed; on the sign | 48 by 48 dp; only for icons that every phone uses, such as the gear; has a name. |
| Menu row (C22) | `MenuRow` | Pressed | An icon, a title, one line of description and a chevron; rows sit in a list with lines between them, not in cards. The title is the name and the description the hint. |
| Link row (C22) | `LinkRow` | Pressed | A label and a chevron, for links to other screens. |
| Text field (C24) | `TextField` | Empty, focused, filled, with a hint, with an error | The label stays above the field and is its name, never a placeholder. Focus shows as a thicker accent border, an error as a red border with an icon and words under the field. Every field sets its keyboard and its autofill. |
| Code field (C24) | `CodeField` | Empty, focused, filled, with an error | One cell per digit over one real field, which takes typing, a paste and the code that the phone offers from the email. The screen reader meets one field with its label. The cells read from left to right in every language. |
| Step indicator | `StepIndicator` | Each step | "Steg 1 av 2" in words and one segment per step; the segments fill from the start edge. |
| Error message | `ErrorMessage` | | An icon and words in `incorrect`, which the screen reader announces. It says what happened and what to do. |
| Choice (C23) | `Choice` | Radio, checkbox; checked, pressed | A row at least 48 dp high. When chosen, it has an accent border, the `selected` background and a check mark. |
| Content text (C05) | `ContentText` | Left to right, right to left | Text in the language of the content, which can differ from the interface language. |
| Icon (C06) | `Icon` | Directional | See section 6. |
| Road meter (C21) | `RoadMeter` | From 0 to 100 % | Decoration: the words next to it say the same. |
| Readiness panel (C21) | `ReadinessPanel` | Without answers, with answers, with the estimate | See S01. |
| Notice (C25) | `AccessNotice`, `UpdateNoticeView` | Information, error | A panel with an icon and words, and its actions. |
| Brand lockup | `BrandLockup` | Plain, on the sign | The mark and the name; the name is the first heading of the screen. |

## 8. The designed screens

### S01 Home: the welcome sign

While nobody is signed in, the home is the welcome sign.

```
┌─────────────────────────────────────┐  road blue
│┌───────────────────────────────────┐│  white border inside the edge
││ [mark] Kortklar               [⚙] ││
││                                   ││
││ Bli redo för                      ││  display, white
││ kunskapsprovet                    ││
││                                   ││
││ Öva på frågor med förklaringar    ││  body, light blue-white
││ och lagen bakom svaret. Gör prov  ││
││ med samma tid och lika många      ││
││ frågor som det riktiga.           ││
││                                   ││
││ Språk                             ││
││ (✓ Svenska) (English) (العربية)   ││  radio chips, own names
││ (Soomaali)                        ││
││                                   ││
││ Logga in med din e-postadress för ││  why to sign in
││ att öva. Piloten är öppen för     ││
││ inbjudna testare.                 ││
││───────────────────────────────────││
││ [           Logga in            ] ││  white button
││ [           Framsteg            ] ││  quiet, on the sign
│└───────────────────────────────────┘│
└─────────────────────────────────────┘
```

- **The languages** are radio buttons in their own names, and a press switches the whole app at once, also to right to left. The chosen one is white with a check mark.
- **The actions stay at the bottom**, where the thumb reaches them; the content above them scrolls at large text sizes.
- **A new version** shows as a notice under the name, with Update now and Not now (SWR-APP-147).

### S01 Home

```
┌─────────────────────────────────────┐
│ [mark] Kortklar                 [⚙] │
│                                     │
│ Kunskapsprovet för körkort B        │  muted
│ ┌─────────────────────────────────┐ │  surface panel, opens S16
│ │ Din väg till provet             │ │  heading
│ │  ▬▬▬▬▬▬▬▬🚗─────────────────     │ │  the road meter
│ │ 38 frågor besvarade             │ │
│ │ Svara på 112 frågor till, så    │ │  muted
│ │ ser du din chans att klara      │ │
│ │ provet.                         │ │
│ │ Framsteg ›                      │ │  accent
│ └─────────────────────────────────┘ │
│ ┌─────────────────────────────────┐ │  road blue, the one filled block
│ │ Öva                           → │ │  title, white
│ │ Appen väljer de frågor du       │ │
│ │ behöver öva mest.               │ │
│ └─────────────────────────────────┘ │
│  ⏱  Gör ett prov                  › │  menu rows
│     Samma tid och lika många        │
│     frågor som det riktiga provet.  │
│ ─────────────────────────────────── │
│  ⚑  Vägmärken                     › │
│     Lär dig vad märkena betyder.    │
└─────────────────────────────────────┘
```

- **The readiness panel.** Until the learner has answered enough for the estimate (SWR-APP-033), the road shows the way to it: the share of the answers that the estimate needs. The words say how many questions are answered and how many more answers the estimate needs. With the estimate, the road shows the chance to pass, and the words say it with its note that the estimate is no guarantee (SWR-APP-031). The panel opens the progress screen, so its name is "Framsteg" and its words are its hint. It reads the answers again whenever the home comes back into view.
- **Practice is the main action**, so it is the one filled block. The exam and the road signs are rows below it, each with one line on what it is.
- **States.** No answers; answers; the estimate; a new version offered, downloading or failed; no access, where the notice says why and offers the sign-in or the purchase (S28) instead of the study, and the progress and the settings stay; the study of another account; no content. An exam in progress continues at the start (SWR-APP-018).

### S02 Sign-in: email address

```
┌─────────────────────────────────────┐
│ ← Tillbaka                          │
│ Steg 1 av 2                         │
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬ ────────────────   │
│ Logga in                            │  title
│ Skriv din e-postadress. Vi skickar  │
│ en kod på sex siffror dit.          │
│ E-postadress                        │  label above the field
│ ┌─────────────────────────────────┐ │
│ │ namn@exempel.se                 │ │  left to right in every language
│ └─────────────────────────────────┘ │
│ Läs hur vi behandlar dina person-   │  muted
│ uppgifter och vilka villkor som     │
│ gäller innan du ber om en kod.      │
│ Integritetsmeddelande             › │
│ Användarvillkor                   › │
│ ┌─────────────────────────────────┐ │
│ │ Jag godkänner användarvillkoren…│ │  checkbox
│ └─────────────────────────────────┘ │
│ [          Skicka kod           ]   │  above the keyboard
└─────────────────────────────────────┘
```

- The field sets the email keyboard and the autofill of the email address.
- The button waits until there is an address and the terms are accepted (SWR-APP-082), and tells the screen reader why.
- A wrong address shows under the field. Too many codes and no connection show under the form, with what to do.

### S03 Sign-in: code

```
┌─────────────────────────────────────┐
│ ← Tillbaka                          │
│ Steg 2 av 2                         │
│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬   │
│ Logga in                            │
│ Om adressen har en inbjudan har vi  │
│ skickat en kod till namn@exempel.se.│
│ Koden gäller i 10 minuter.          │
│ Kod                                 │
│ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐ ┌──┐       │  one cell per digit
│ │ 4│ │ 7│ │ 1│ │  │ │  │ │  │       │
│ └──┘ └──┘ └──┘ └──┘ └──┘ └──┘       │
│ [            Logga in           ]   │
│   Skicka en ny kod   Använd en      │  quiet buttons
│                      annan adress   │
└─────────────────────────────────────┘
```

- The phone offers the code from the email, and a pasted code keeps its digits only.
- The learner sends the code with the button. The form does not send itself when the sixth digit comes, because a change that the learner did not ask for surprises (WCAG 3.2.2).
- A wrong or expired code and too many attempts show under the cells, with what to do. A new code can be sent from here.
- When the sign-in works, the screen says "Du är inloggad." with a check, and Klar returns to where the sign-in started.

## 9. The screen gallery

The development build has a screen gallery in the settings, in a section of its own above the account. It shows every state of the designed screens with made-up data, so that the PO can review them on a phone in Expo Go, also without the pilot's server. Its sign-in runs against a fake API:

- Any valid address gets a code. An address that starts with `many` has asked for too many codes, and one that starts with `offline` has no connection.
- The code 123456 signs in, 000000 answers as if the code were blocked after too many attempts, and any other code is wrong.
- The gallery keeps no session, so the app stays signed out.

A production build holds none of the gallery (ADR-012), and its routes lead to the home.

## 10. Words

The words are part of the design (UXS-001, section 5.7):

- Plain, short sentences that a second-language reader understands, with "du" in Swedish.
- An action keeps its name through the flow: "Logga in" ends in "Du är inloggad."
- An error says what happened and what to do, and never apologises.
- No marketing words, and no claims that the app does not keep.

## 11. Known gaps

- **The dark appearance.** The dark palette is defined and its contrast checked, but the screens show the light palette until WP-052 brings the dark one to every screen at once (SWR-APP-074).
- **Right after the sign-in,** the first sync brings the account's access and study (SWR-APP-085). It starts at once, and the done step of S03 gives it time, but on a slow connection the home can say for a moment that the account has no access. S05 restores in the background today, without a screen of its own. **Proposal:** S05 shows a short wait (C28) until the first sync has finished, when the design reaches it.
- **Inspiration.** Mobbin needs an account and shows apps only as pictures, so the design builds on the platform guidelines of Apple and Material, the design skills and the road signs, not on other apps.
- **The other screens** of the pilot keep their simple design until the next work packages of EP-021 design them, and the components of this document apply to them as they come.

## Change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-14 | First version with the tokens, the typeface, the components and the designed S01, S02 and S03 (WP-051, D-128). |
