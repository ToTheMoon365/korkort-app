---
id: ADR-012
title: Design tokens and typeface of the learner app
status: accepted
date: 2026-12-15
deciders: Claude (senior systems engineer and UX designer); approved by the PO's merge (D-101)
sources: D-110, D-124, D-128, D-130, D-131, ADR-002, ADR-010
traces to: SYS-053, SYS-055, SYS-062, SYS-064, SYS-065, SYS-169
---

# ADR-012 Design tokens and typeface of the learner app

## Context

- **Claude designs the app (D-128).** The PO reviewed the design language on 2026-12-15 with a board of its colours, type and components, which is saved in [docs/06-ux/mockups](../../06-ux/mockups/README.md). The app takes it over before any screen is redesigned, so that every later screen only applies it (WP-054).
- **The colours must meet WCAG 2.2 AA** in a light and a dark appearance (SYS-062, SYS-065, SWR-APP-075): 4.5:1 for text and 3:1 for the edges of controls. Until now, `tokens.ts` held working values, and the contrast was checked by hand. The edges of fields and options used the colour of dividers, about 1.3:1 on the background.
- **Four interface languages share one look.** Swedish, English and Somali use Latin letters, and Arabic uses Arabic script from right to left (SYS-053, SYS-055). The system fonts differ: Roboto with an Arabic font that varies with the maker of the Android phone, and SF Pro with SF Arabic on iOS. Two designs of letters on one screen look like two apps. The wordmark is drawn from Readex Pro SemiBold (D-130).
- **Arabic needs taller lines.** Its dots and marks reach above and below the Latin letters, and Android clips glyphs that leave the line.
- **Text follows the system text size** up to 200 % (SYS-064).
- **The pilot runs in Expo Go, and testers get an APK (D-110, D-124, ADR-010).** A runtime library must be built into Expo Go or be plain JavaScript (ADR-002). Fonts ship under the SIL Open Font License or another licence on the allow-list, and the app shows their licences (SYS-169, SWR-APP-142).

## Decision

1. **Semantic colour tokens.** [tokens.ts](../../../apps/learner/src/design/tokens.ts) names each colour by its role, such as `background`, `surface`, `text`, `mutedText`, `border`, `accent` and `warning`, with the values of the reviewed design language. The names that the app already used keep their meaning. Components use only these tokens. The dark palette follows in WP-052.
2. **Edges by role.** The edge of a field or an option that the learner can use has the colour `border`, 3.4:1 on the background. `divider` only separates rows and panels, and marks disabled controls, which WCAG exempts.
3. **A test measures the contrast.** [tokens.test.ts](../../../apps/learner/src/design/tokens.test.ts) computes the WCAG contrast ratio of every pair of colours that the components use: at least 4.5:1 for text and 3:1 for the edges of controls and for bars. It is the automated part of TC-APP-057 and runs in CI.
4. **Readex Pro is the typeface.** It has Latin and Arabic letters of one design, and its Latin letters follow Lexend, which was made for easy reading. The app takes two weights from `@expo-google-fonts/readex-pro`: 400 to read, and 600 for titles, labels and buttons. Each weight is imported on its own, so that the app holds only these two files.
5. **One family with two weights.** `useTypeface` loads the files with expo-font's `useFonts` as one family, `ReadexPro`, with a file per weight. A style picks the weight with `fontWeight` on Android and iOS alike. The root layout renders nothing until the fonts are loaded, and the native splash screen stays meanwhile, so that no text first shows in the system font and then changes. If a file fails to load, the app shows the system font.
6. **A type scale with line heights per script.** Display 32/40, title 24/32, question 20/28, body and label 16/24, and small 14/20, in dp before the system text size. Arabic gets lines 4 dp taller, and the display size 8. `AppText` and `ContentText` set the line height of the final font size in the script of their language, unless a style sets one.
7. **The fonts come with the app.** The files are assets of the app, which reach a phone like the rest of it: from the development server in Expo Go, and inside the APK or an update from our own server (ADR-010). Nothing loads from Google or another third party.
8. **Digits that stand still.** The digits of Readex Pro differ in width, and the font has no tabular figures, so `fontVariant: ['tabular-nums']` does nothing. The exam clock therefore gives each digit a box as wide as the widest digit, 0.65 em in the 600 weight, which grows with the system text size. The clock stands still while it counts down, and reads from left to right in every language.

## Consequences

- **Size.** The two font files add 196 KB to the app. Another weight or an italic needs a new file and a reason.
- **Start.** The first frame waits for the fonts, behind the native splash screen. In the APK they load from the device, so the wait is short and needs no network, and the start-time requirements (SWR-APP-126, SWR-APP-127) are measured with them.
- **A safe palette.** A change of a token that breaks a contrast ratio fails in CI, not on a tester's phone. A new pair of colours in a component needs a line in the test.
- **The screens change a little.** Every text is in Readex Pro, bold text is 600 instead of 700, the question is 20 dp instead of 18, fields and options have darker edges, and the main button turns a deeper blue when pressed. The screens get their full design one per pull request (EP-021).
- **Old Android.** Below Android 10, expo-font loads only the regular weight, so text at 600 shows at 400 there.
- **Building the APK.** When the first APK is built (D-124), the fonts can be embedded at build time with the config plugin of expo-font instead of loading at the start. This ADR is reviewed then.

## Alternatives considered

- **The system fonts.** No files and no wait. Rejected: two designs of letters per platform, an Arabic font that varies with the phone, and no look of its own.
- **Noto Sans with Noto Sans Arabic.** Both under the SIL Open Font License, with wide coverage. Rejected: two families to balance and load, and the look of the Android system font.
- **IBM Plex Sans with IBM Plex Sans Arabic.** Rejected: two families to balance and load, and a technical tone that suits tools more than learning.
- **Vazirmatn.** One family for Arabic and Latin. Rejected: its Latin letters come from Roboto, so the Latin text looks like the Android system font.
- **Lexend** and **Inter.** Rejected: no Arabic letters, so Arabic would fall back to the system font.
- **Four weights of Readex Pro**, as the first proposal in WP-051 had. Rejected: the design language uses two, and two files are half the size.
- **One line height factor for every size.** Simpler, but 1.5 makes titles loose, and Arabic still needs more room than Latin at the same size.

## Sources

- [Google Fonts: Readex Pro](https://fonts.google.com/specimen/Readex+Pro)
- [Readex Pro](https://github.com/ThomasJockin/readexpro): the expansion of Lexend to Arabic script
- [Lexend](https://www.lexend.com/)
- [Expo: expo-font](https://docs.expo.dev/versions/latest/sdk/font/)
- [expo/google-fonts](https://github.com/expo/google-fonts)
- [WCAG 2.2: 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [Vazirmatn](https://github.com/rastikerdar/vazirmatn): its Latin letters come from Roboto
