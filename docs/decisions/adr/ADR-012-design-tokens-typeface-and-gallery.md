---
id: ADR-012
title: Design tokens, typeface and screen gallery of the learner app
status: accepted
date: 2026-12-14
deciders: Claude (senior systems engineer and UX designer); approved by the PO's merge (D-101)
sources: D-110, D-124, D-128, ADR-002, ADR-010
traces to: SYS-053, SYS-055, SYS-062, SYS-064, SYS-065, SYS-169
---

# ADR-012 Design tokens, typeface and screen gallery of the learner app

## Context

- **Claude designs the app (D-128).** The design goes into the [design language](../../06-ux/design-language.md) (UXS-002) and into the code, one group of screens at a time, and the PO reviews each group on a phone.
- **The colours need a system that holds in both appearances.** The app shall meet WCAG 2.2 AA in a light and a dark appearance (SYS-062, SYS-065, SWR-APP-074, SWR-APP-075). Until now, tokens.ts held one light palette of working values, with the contrast checked by hand.
- **Four interface languages share one look.** Swedish, English and Somali use Latin letters, and Arabic uses Arabic script from right to left (SYS-053, SYS-055). The system fonts differ: Roboto with an Arabic font that varies with the maker of the Android phone, and SF Pro with SF Arabic on iOS. Two designs of letters on one screen look like two apps.
- **Text follows the system text size** up to 200 % (SYS-064), so a typeface must not depend on fixed sizes.
- **The pilot develops and demonstrates in Expo Go, and testers get an APK (D-110, D-124, ADR-010).** A runtime library must be built into Expo Go or be plain JavaScript (ADR-002). Fonts ship under the SIL Open Font License or another licence on the allow-list, and the app shows their licences (SYS-169, SWR-APP-142).
- **The PO reviews screens on a phone.** Many states, such as an error from the server or the estimate of readiness, need data or a server that a phone at home does not have.

## Decision

1. **Tokens in three layers.** [tokens.ts](../../../apps/learner/src/design/tokens.ts) holds:
   - a primitive palette that only tokens.ts uses;
   - semantic colours in a light and a dark palette, exported together as `palettes`;
   - component values: spacing, type sizes, line heights, radii and sizes.

   Components use only the semantic colours and the component values. The app shows the light palette until WP-052 brings the dark one to every screen at once.
2. **A test measures the contrast.** [tokens.test.ts](../../../apps/learner/src/design/tokens.test.ts) computes the WCAG contrast ratio of every pair of colours that the components use, in both palettes: at least 4.5:1 for text and 3:1 for the borders of controls. It is the automated part of TC-APP-057 and runs in CI.
3. **Readex Pro is the typeface.** It has Latin and Arabic letters of one design, and its Latin letters follow Lexend. The app takes four weights, 400, 500, 600 and 700, from `@expo-google-fonts/readex-pro`, and imports each weight on its own, so that the bundle holds only these four files.
4. **One family with four weights.** `useTypeface` loads the files with expo-font's `useFonts` as one family, `ReadexPro`, with a file per weight. A style then picks the weight with `fontWeight` on Android and iOS alike. The root layout shows nothing until the fonts are loaded, so that no text first shows in the system font and then changes. If a file fails to load, the app shows the system font.
5. **The fonts come with the app.** The files are assets of the app, which reach a phone like the rest of it: from the development server in Expo Go, and inside the APK or an update from our own server (ADR-010). Nothing loads from Google or another third party.
6. **A screen gallery in the development build.** The routes `/dev/gallery` and `/dev/[state]` show every state of the designed screens with made-up data. The sign-in in the gallery runs against a fake API and keeps no session. The routes require `src/dev/Gallery.tsx` only when `__DEV__` is true, and otherwise lead to the home. `pnpm check:licences` fails if any file under `src/dev/` is in a production bundle.
7. **Icons stay Lucide**, through lucide-react-native, which the app already uses.

## Consequences

- **Size.** The four font files add 401 KB to the app. Other weights or styles need new files and a decision.
- **Start.** The first frame waits for the fonts. In the APK they load from the device, so the wait is short and needs no network, and the start-time requirements (SWR-APP-126, SWR-APP-127) are measured with them.
- **The dark appearance.** Components read `colours`, which is the light palette. WP-052 lets them read the palette of the system appearance, and the contrast test already covers it.
- **A safe palette.** A change of a token that breaks a contrast ratio fails in CI, not on a tester's phone. The test found one such fault while this decision was made: white text on the pressed accent in the dark palette had a ratio of 1.61, and the sign got its own pressed colours.
- **The gallery costs nothing in production,** and the licence check guards that. It grows with each work package that designs screens.
- **Building the APK.** When the first APK is built (D-124), the fonts can be embedded at build time with the config plugin of expo-font instead of loading at the start. This ADR is reviewed then.

## Alternatives considered

- **The system fonts.** No files and no wait. Rejected: two designs of letters per platform, an Arabic font that varies with the phone, and no look of its own.
- **Noto Sans with Noto Sans Arabic.** Both under the SIL Open Font License, with wide coverage. Rejected: two families to balance and load, and the look of the Android system font.
- **IBM Plex Sans with IBM Plex Sans Arabic.** Rejected: two families to balance and load, and a technical tone that suits tools more than learning.
- **Vazirmatn.** One family for Arabic and Latin. Rejected: its Latin letters come from Roboto, so the Latin text looks like the Android system font.
- **Lexend** and **Inter.** Rejected: no Arabic letters, so Arabic would fall back to the system font.
- **Storybook for React Native** instead of the gallery. Rejected for now: a set of new development dependencies and its own set-up, while the gallery shows the real screens with the real router. It stays in Assess for the time when the components outgrow the gallery.
- **Both appearances in WP-051.** Rejected: the screens that WP-051 does not redesign would show the dark appearance with their simple design. WP-052 switches every screen at once.

## Sources

- [Google Fonts: Readex Pro](https://fonts.google.com/specimen/Readex+Pro)
- [Readex Pro](https://github.com/ThomasJockin/readexpro): "the world-script expansion of Lexend", with Latin and Arabic
- [Lexend](https://www.lexend.com/)
- [Expo: expo-font](https://docs.expo.dev/versions/latest/sdk/font/)
- [expo/google-fonts](https://github.com/expo/google-fonts)
- [WCAG 2.2: 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [Vazirmatn](https://github.com/rastikerdar/vazirmatn): its Latin letters come from Roboto
