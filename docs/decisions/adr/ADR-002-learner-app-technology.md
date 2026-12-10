---
id: ADR-002
title: Technology for the learner app and shared code
status: accepted; decisions 5 and 6 amended by ADR-010; decision 6 withdrawn by D-110
date: 2026-12-05
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-007, D-023, D-026, D-038, D-039, D-103, ADR-001
traces to: SYS-053, SYS-055, SYS-059, SYS-066, SYS-067, SYS-129 to SYS-132, SYS-150, SYS-161, SYS-168
---

# ADR-002 Technology for the learner app and shared code

## Context

- **Expo is the starting point.** The PO accepted Expo and asked for current technology and an app that feels outstanding. The pilot shall be built on the production stack, not on a throwaway prototype (D-026).
- **The pilot runs on Android and costs nothing.** It is installed without store accounts (D-038, D-039). iPhone is best effort through Expo Go, with little time spent on it (D-103).
- **The app must work offline, in four languages and fast.** It shall work fully offline (D-023), in four languages including Arabic from right to left (D-007), with read-aloud, and within the response times in SYS-130 and SYS-131.
- **One language across the system.** ADR-001 puts the study logic in a shared TypeScript core that the app, the backend and the content tools all use.
- **Expo changed what Expo Go can open.** Since 12 May 2026, Expo Go only loads EAS Update projects that the user owns or that belong to an Expo organisation the user is a member of. Expo's free plan allows unlimited organisation members, up to 15 Android and 15 iOS builds, and unlimited updates for up to 1,000 monthly active users (see Sources).

## Decision

1. **TypeScript in strict mode for all code.** The app, backend, shared core and tools use one language. Any developer can work across the whole repository, and the shared core needs no translation.
2. **React Native with Expo for the learner app**, on the newest Expo SDK that Expo Go supports, with Expo Router for navigation. This gives one code base for Android and iOS (SYS-129).
3. **Only Expo Go's built-in native libraries during the pilot.** The app uses `expo-sqlite` for the local content and answer store (SYS-066, SYS-067), `expo-secure-store` for sign-in credentials (SYS-150), `expo-speech` for read-aloud where the device has a voice (SYS-059), `expo-localization` with an i18n library for the four languages and right-to-left layout (SYS-053, SYS-055), and `expo-file-system` for content bundles.
4. **Rule for features that need custom native code.** If a feature in the pilot needs native code that Expo Go lacks, the Android pilot moves to its own build of the app and iPhone leaves the pilot. This follows D-103 and is not a reason to spend time on iPhone workarounds.
5. **Android pilot distribution:** an installable APK from Expo's build service using a preview profile (SYS-161). Code changes reach testers through over-the-air updates, so new builds are rarely needed and the free plan's build allowance is enough.
6. **iPhone pilot, as best effort (SYS-168):** testers who want to use an iPhone create a free Expo account and are added to the project's Expo organisation with the lowest role. They then open the pilot in Expo Go. The first iPhone tester confirms on a real device that this works. If it does not, iPhone waits for the launch.
7. **The shared core** in `packages/core` is plain TypeScript without React or platform code. It holds the content schema types, exam assembly, mastery, spaced repetition and readiness, and it has full unit test coverage.
8. **Validation:** content files and data that cross the network are validated against one schema in `packages/content-schema`.
9. **Testing:** unit tests for the shared core, component tests for the app, and end-to-end tests that drive the Android app in an emulator for the system test cases.

## Consequences

- **One code base for both platforms.** iOS at the launch needs a store account and a build, not a rewrite.
- **The pilot app is the real app.** Moving from Expo Go to own builds later is a configuration change.
- **The pilot cannot use native features outside Expo Go.** The libraries listed above cover the pilot's requirements.
- **iPhone testers need an Expo account and organisation membership,** and as members they can see the project's builds and updates on expo.dev. The source code is not there. This is acceptable for a closed pilot.
- **Expo Go supports only recent SDKs,** so the pilot must follow the SDK that the current Expo Go supports.
- **Somali read-aloud** depends on device voices, which many devices lack. ADR-006 decides how Somali is voiced.

## Alternatives considered

- **Native apps in Swift and Kotlin.** Rejected: two code bases for a team of one PO and AI agents, and no shared core with the backend.
- **Flutter.** Rejected: a different language from the backend and tools, and the PO accepted Expo (D-026).
- **Own builds for iPhone in the pilot.** Rejected: installing on iPhones outside Expo Go needs a paid Apple developer account, which the pilot does not have (D-039, D-103).
- **Expo Go also for Android testers.** Rejected: testers would need Expo accounts, and an APK behaves like the real app.

## Sources

- [Expo changelog: changes to project loading behaviour in Expo Go, May 2026](https://expo.dev/changelog/expo-go-loading-changes-may-2026)
- [Expo pricing](https://expo.dev/pricing)
- [Expo: share previews with your team](https://docs.expo.dev/review/share-previews-with-your-team/)
