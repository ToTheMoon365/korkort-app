---
id: TOOLS
title: Tools Landscape
type: register
status: living document
version: 1.29
date: 2026-12-25
owner: Claude (senior systems engineer)
approver: Product Owner
sources: D-004, D-007, D-023, D-026, D-039, D-042, D-103, D-104, D-105, D-110, D-128, ADR-001 to ADR-013
---

# Tools Landscape

This register lists the languages, libraries, services and tools the system uses, and the ones it avoids. It is the technology radar for all subsystems. ADRs record the large decisions ([ADR-001](adr/ADR-001-system-architecture.md), [ADR-002](adr/ADR-002-learner-app-technology.md), [ADR-003](adr/ADR-003-backend-and-hosting.md), [ADR-004](adr/ADR-004-eid-broker.md), [ADR-005](adr/ADR-005-ai-provider.md), [ADR-006](adr/ADR-006-read-aloud-voices.md), [ADR-007](adr/ADR-007-payment-provider.md), [ADR-008](adr/ADR-008-web-content-tool.md), [ADR-009](adr/ADR-009-in-app-purchases-and-notifications.md)). This register records the choices within them. A pull request that adds, removes or replaces a dependency updates this register in the same change ([process handbook](../01-process/process-handbook.md), section 12).

## 1. How to read it

| Ring | Meaning |
|---|---|
| Adopt | The default. Use it for new work. |
| Trial | Used in one place, with an exit criterion that decides between Adopt and Hold. |
| Assess | Worth watching. Not used until a pull request moves it to Trial or Adopt. |
| Hold | Not used for new work, for the reason given. |

ADR-003 decides sections 6 and 8, including the hosting, and ADR-005 decides section 7. ADR-004, ADR-006, ADR-007, ADR-008 and ADR-009 add the eID broker, the read-aloud voices, the payment provider, the web content tool, and in-app purchases and notifications. ADR-010 moves the over-the-air updates from EAS Update to our own server.

In the learner app tables, the column **Expo Go** says whether a library runs in Expo Go. **built in** means Expo Go includes it. **JS** means it is plain JavaScript and runs anywhere. **no** means it needs our own build.

## 2. Principles

1. **A proven core on the newest stable versions.** The product rests on mature, widely used tools, kept on their newest stable versions. New tools enter through Trial with an exit criterion, never straight into the core.
2. **Few dependencies.** A platform feature or a little code of our own comes before a new library.
3. **One language.** TypeScript in strict mode for all code (ADR-002).
4. **Only Expo Go libraries in the pilot app.** A runtime library in the learner app must be built into Expo Go or be plain JavaScript (ADR-002). The Android APK is already our own build, and iPhone waits for the launch (D-110). The limit keeps development and the demo in Expo Go (`pnpm demo`), on any phone and without a build of our own.
5. **The feel is measured, not guessed.** Animations run on the UI thread and are measured on the reference devices against SYS-004, SYS-130 and SYS-131.
6. **Privacy and the EU by default.** No advertising or tracking components (SYS-154). A service that processes personal data needs a data processing agreement that keeps the processing in the EU/EEA (SYS-139).
7. **Free during the pilot.** Every tool and service is open source or on a free plan (D-039, SYS-162). A paid plan needs the PO's approval first.

## 3. Languages and runtimes

| Tool | Ring | Use | Notes |
|---|---|---|---|
| TypeScript 6.0, strict | Adopt | All code | `strict` and `noUncheckedIndexedAccess` in one base config, `tsconfig.base.json`. `any` only with a comment that says why. Version 6.0, because typescript-eslint supports only versions below 6.1. |
| TypeScript 7, native compiler | Trial | Type checking | Stable since July 2026 and about ten times faster than TypeScript 6. Its programmatic API is not stable until 7.1. Exit: lint, tests and Expo tooling all work with it. Until then TypeScript 6 is the project compiler, and Dependabot proposes only its patch versions. |
| SQL | Adopt | SQLite on the device, PostgreSQL in the backend | In the backend, queries through Drizzle and plain SQL only in migrations. In the app, plain SQL in `packages/local-store`, which expo-sqlite runs on the device and Node.js's built-in SQLite runs in the tests. |
| Hermes | Adopt | JavaScript engine of the app | The React Native default. |
| Node.js 26 | Adopt | Backend, tools and CI | The current LTS line, named in `.node-version` for local machines and CI. The checks in `tools/deps/` are TypeScript that Node.js runs directly through type stripping. Expo SDK 58 needs at least 22.13. |
| YAML | Adopt | Pilot content files | Validated against the content schema in CI. |
| Kotlin, Swift | Hold | Native modules | Only through the Expo Modules API, and not in the pilot (ADR-002). |
| Other languages | Hold | – | One language for a small team (D-004). |

## 4. Learner app (APP)

### 4.1 Platform

| Tool | Ring | Expo Go | Use | Notes |
|---|---|---|---|---|
| Expo SDK 58 (React Native 0.88, React 19.3) | Adopt | built in | App platform | The newest SDK that Expo Go supports (ADR-002). New Architecture only. The SDK sets the versions of React, React Native and the Expo packages, and react-dom is declared with the SDK's version because Expo Router needs it as a peer. |
| Expo Router | Adopt | built in | Navigation and deep links | Typed routes and native stack transitions. Needs react-native-screens, expo-linking and expo-constants. |
| expo-status-bar | Adopt | built in | Status bar style | – |
| expo-splash-screen | Adopt | built in | Launch screen | The native splash screen shows the app's milk white background from the first frame, and the app hides it when its own launch screen has taken over on the same background (SWR-APP-150). |
| React Compiler | Adopt | JS | Automatic memoisation | Fewer re-renders without hand-written `useMemo` and `useCallback`. |
| @shopify/flash-list 2 | Adopt | built in | Long lists | Recycles rows, so lists of hundreds of questions scroll smoothly. |
| expo-image | Adopt | built in | Images | Disk cache, placeholders and cross-fades. Content images in WebP or AVIF. |
| react-native-safe-area-context | Adopt | built in | Edge-to-edge layout | – |
| expo-secure-store | Adopt | built in | Sign-in tokens | SYS-150. |
| expo-web-browser | Adopt | built in | Web checkout, privacy notice and terms | Opens pages in the system browser. |
| expo-network | Adopt | built in | Online state for sync | – |
| expo-updates with our own update server | Adopt | built in | Over-the-air updates | The app loads updates from the API with version 1 of the Expo Updates protocol and installs only updates that we signed (ADR-010). Runtime version policy `fingerprint`, so an update only reaches builds with matching native code. A bad update is rolled back to the APK's own code, never below the schema version of the local store. |
| expo-notifications | Trial | built in | Local notifications: study reminders (SYS-046) and the notice before an access ends (SYS-086) | Local notifications only (ADR-009). Exit: reminders fire reliably on the reference Android device. |
| expo-iap | Adopt | no | In-app purchases from the launch (SYS-089) | StoreKit 2 and Google Play Billing 8, MIT licence. Not in the pilot app, which sells nothing through the stores (ADR-009). |
| Push notifications through Expo's push service, FCM or APNs | Hold | – | Messages started by the server | No requirement needs them, and local notifications cover the reminders (ADR-009). |
| @expo/ui | Assess | check | SwiftUI and Jetpack Compose controls | Beta. For native controls that React Native lacks. |

### 4.2 Design system and styling

| Tool | Ring | Expo Go | Use | Notes |
|---|---|---|---|---|
| Own design system on `StyleSheet` | Adopt | built in | All screens | Typed tokens for colour, spacing, type, radius and motion in `apps/learner/src/design/`, named by their role, and a small set of own components (ADR-012). A test measures the WCAG 2.2 AA contrast of every pair of colours that the components use (SYS-062, SYS-065); the dark palette follows with WP-052. Shadows and filters are plain style props on the New Architecture, so no styling library is needed. |
| Logical layout properties | Adopt | built in | Right-to-left layout | `marginStart`, `paddingEnd`, `start` and `end` instead of left and right, so Arabic mirrors without extra code (SYS-055). |
| Scalable text | Adopt | built in | Accessibility | All text follows the system text size up to 200% (SYS-064), and layouts are tested at 200%. |
| react-native-svg | Adopt | built in | Vector graphics and icons | Draws the Lucide icons and the SVG images of the content (ADR-011). Declared in the app with the Expo SDK's version, because it is native code. |
| Lucide (lucide-react-native) | Adopt | JS | Icon set | One consistent style, and each icon is imported on its own from `lucide-react-native/icons/<name>`, so the bundle holds only the icons in use. ISC licence. |
| Readex Pro (@expo-google-fonts/readex-pro) | Adopt | JS | Brand typography | One design of Latin and Arabic letters, the expansion of Lexend to Arabic script (ADR-012). The weights 400 and 600 are imported one by one, 196 KB in all. The package is MIT and the fonts SIL Open Font License 1.1. |
| expo-font | Adopt | built in | Loads the fonts | Loads the two weights of Readex Pro as one family before the launch screen. Its config plugin can embed them at build time when the first APK is built (D-124). |
| Storybook for React Native | Assess | JS | Component catalogue | Useful once the design system has more than a handful of components. |
| NativeWind | Assess | JS | Tailwind classes in React Native | Fast to write, but adds a build step and a runtime layer that must follow every SDK upgrade. |
| Unistyles 3 | Assess | no | Styling with a native core | Very fast, but needs our own build. An option for the launch. |
| Tamagui, React Native Paper, gluestack UI | Hold | – | Component kits | They bring their own look or compiler. The product needs its own look and only a small set of components. |

### 4.3 Animation and feel

| Tool | Ring | Expo Go | Use | Notes |
|---|---|---|---|---|
| react-native-reanimated 4 | Adopt | built in | All animation | Runs on the UI thread. CSS-style transitions and keyframes for state changes, springs for gestures, and layout animations for lists and panels. Declared in the app with the Expo SDK's version, because the drawer in Expo Router needs it as a peer (process handbook, section 12). |
| react-native-worklets | Adopt | built in | Code on the UI thread | Required by Reanimated 4. Declared in the app with the Expo SDK's version, because Reanimated needs it as a peer (process handbook, section 12). |
| react-native-gesture-handler | Adopt | built in | Gestures and touch feedback | Native gesture recognition, for example the pinch, pan and taps of the image zoom (ADR-011), swiping between questions in review and dragging to dismiss. Declared in the app with the Expo SDK's version, because the drawer in Expo Router needs it as a peer (process handbook, section 12). |
| @shopify/react-native-skia | Adopt | built in | Custom graphics | Readiness gauge, progress charts and celebration particles, drawn on the GPU. |
| expo-haptics | Adopt | built in | Haptic feedback | See the motion rules below. |
| expo-notifications | Adopt | built in | Notifications on the phone | Only local notifications in the pilot, such as the coach's answer that arrives while the app is in the background (SWR-APP-234, D-179). Push from the server needs a development build (ADR-002). In the Android build it brings Google's Play services and Firebase libraries under the Android SDK License, which D-182 accepts. |
| Native stack and form sheets | Adopt | built in | Screen transitions and bottom sheets | Expo Router's native transitions, and sheets with snap points, without an extra library. |
| Lottie files played by Skia | Trial | built in | Designer-made animations | Skia can play Lottie files (Skottie). The lottie-react-native module is not confirmed in Expo Go. Exit: the first animation plays smoothly on the reference Android device. |
| @gorhom/bottom-sheet | Assess | JS | Custom sheets | Only if native form sheets cannot meet a design. |
| Rive | Assess | no | Interactive animation, such as a mascot that reacts | Made for interactive character animation, but needs our own build. An option for the launch. |
| Moti, react-native-animatable, React Native's Animated API | Hold | – | Other animation APIs | One animation system. Reanimated 4 covers them. |
| Motion (motion.dev) | Hold | no | Web animation library | It animates HTML, SVG and WebGL, not React Native views. Reanimated 4 covers the same needs in the app. Motion is assessed for the web pages in section 8. |

#### Motion rules

1. **The UI thread does the work.** Animations use Reanimated, Skia or native transitions, never state updates on the JavaScript thread.
2. **Feedback starts at once.** Touch feedback starts on touch-down. Answer feedback shows within 300 ms (SYS-004), and so does the next question (SYS-131).
3. **Full frame rate.** The study flow keeps the display's frame rate on the reference devices, 60 Hz or 120 Hz where the screen supports it, without dropped frames. Flashlight measures this on Android.
4. **Motion has a job.** It confirms an answer, shows progress or guides the eye. The exam simulation stays calm like the real test, with no celebrations or effects until the result.
5. **Tokens set the timing.** Touch and selection take 100 to 150 ms and transitions 200 to 300 ms. Gestures use springs. Celebrations last at most about 1.2 s, and a tap skips them. The launch screen plays for about 5 s, which the PO chose, and a tap skips it too (D-132).
6. **Nothing blocks.** Every animation can be interrupted, and input is never locked while one runs.
7. **Haptics with restraint.** A light tick on selection, and a success or error pattern on answer feedback. Haptics follow the system setting and can be turned off in the app.
8. **Reduce motion is respected.** When the system setting is on, movement becomes a fade.
9. **No waiting for local content.** Study screens render from the local store in their first frame, without spinners or empty placeholders (SYS-131). Skeletons are only for network content, and coach replies appear as they stream in.
10. **Motion follows the reading direction.** What slides in from the start edge comes from the right in Arabic.

### 4.4 Data, state and offline

| Tool | Ring | Expo Go | Use | Notes |
|---|---|---|---|---|
| expo-sqlite | Adopt | built in | Local store | Content, answer events, exam sessions and settings (SYS-066, SYS-067). |
| Drizzle ORM | Hold | JS | Typed queries and migrations in the app | The local store needs few queries, and its schema needs triggers that refuse changes to answer events, which are plain SQL in any case. Plain SQL behind the synchronous interface of expo-sqlite runs the same statements on the device and in Vitest, without an ORM or migration files to bundle. The store's migrations are numbered steps that ship in the app. Revisit when the queries grow or screens need live queries. The backend keeps Drizzle. |
| expo-sqlite key-value store | Adopt | built in | Small preferences | Replaces AsyncStorage. Keeps the interface language, and reads synchronously, so the first frame shows the right language. |
| TanStack Query | Adopt | JS | Server calls | Sync, entitlements, surveys and the coach, with retries and online and offline handling. |
| Zustand | Adopt | JS | Shared UI state | Anything that must survive a restart, such as an exam in progress, is stored in SQLite instead. |
| Zod 4 | Adopt | JS | Validation at every boundary | Content bundles, API responses and stored preferences are parsed, never trusted. `parseRelease` in the content schema reads every content release, and the local store reads back only what it wrote from a parsed release. |
| Own event sync | Adopt | JS | Sync of answers | Append-only events with time-ordered UUIDv7 IDs and idempotent upload (ADR-001, principle 3). |
| expo-crypto and @noble/curves | Adopt | built in, JS | Random bytes for the IDs of answers and sessions, and checking signed content releases | Random bytes from the platform's secure generator. SHA-256 hashes natively, and Ed25519 signatures with an audited library without dependencies. |
| expo-print | Adopt | built in | The receipt of a purchase as a PDF (SWR-APP-330) | The phone's own web view prints a page of HTML that the app writes, so the file is made on the phone and nothing is sent. It lays the page out 793 pixels wide on Android and in points on iOS, so every length on the page follows its width. |
| expo-file-system | Adopt | built in | The receipt's file with its name, in the app's cache | The app writes the PDF from the content that expo-print gives. In Expo Go on Android, no app inside it may read the file that expo-print keeps. |
| expo-sharing | Adopt | built in | Handing a file to the phone's own sheet, which saves, sends or prints it (SWR-APP-330) | React Native's `Share` takes a text or an address, and on Android no file. The learner chooses who gets the file. |
| react-hook-form | Trial | JS | Forms: sign-in code, error report and survey | Exit: kept if it makes validation with Zod simpler than plain state. |
| react-native-mmkv | Hold | no | Fast key-value store | Needs our own build. The SQLite key-value store is enough. |
| PowerSync, ElectricSQL, WatermelonDB | Hold | – | Sync engines and offline databases | They add a vendor or native code for a problem that append-only events already solve. |
| Redux, AsyncStorage for data | Hold | – | Older state and storage patterns | Zustand, TanStack Query and SQLite cover them. |

### 4.5 Languages and read-aloud

| Tool | Ring | Expo Go | Use | Notes |
|---|---|---|---|---|
| i18next with react-i18next | Adopt | JS | Interface texts in Swedish, English, Arabic and Somali (SYS-053) | One JSON file per language in `apps/learner/src/i18n/texts/`, with the keys typed from the Swedish file. Plural rules use `Intl.PluralRules`, which Hermes provides, so no polyfill is needed. Arabic has six plural forms, and tests cover all of them. `pnpm check:texts` fails the build when a text or a plural form is missing (SWR-APP-059). |
| expo-localization | Adopt | built in | Device language and region | – |
| Writing direction per text block | Adopt | built in | Content in mixed directions | The layout direction follows the interface language. The app sets it on the root view of each screen and in Expo Router's `LocaleProvider`, so it changes at once without a restart, also in Expo Go, which resets React Native's own right-to-left setting (`I18nManager`). The native setting stays left to right (`supportsRTL: false` for expo-localization). Text in a given language carries that language's direction, so a learner can switch a question's language (SYS-056) or show Swedish and Arabic side by side (SYS-057). |
| expo-speech | Adopt | built in | Read-aloud in Swedish, English and Arabic with the device's voices (SYS-059) | The app checks that the device has a voice for the language before it speaks (ADR-006). |
| expo-audio | Adopt | built in | Read-aloud in Somali from generated audio (SYS-059, SYS-061) | MP3 files from the content build, played at the speeds in SYS-060 (ADR-006). |
| Lingui | Assess | JS | Compile-time translations with ICU messages | Smaller runtime, but i18next has the larger ecosystem. |

### 4.6 The simulator

ADR-013 is proposed. Nothing here is in the app, and the rows move when the scene has been measured on a phone.

| Tool | Ring | Expo Go | Use | Notes |
|---|---|---|---|---|
| three | Assess | JS | Draws the scenes of the simulator in 3D | MIT License. The [playable page](../06-ux/mockups/README.md#sources) uses version 0.188.0 and shows what it can do. |
| react-native-webview | Assess | built in | The page inside the app in which three draws, as a DOM component of Expo | MIT License. Works offline, with everything embedded in the app. |
| expo-gl | Assess | built in | The other way to draw with three | MIT License. three would share the app's own thread. The way back if a web view is too slow or too heavy. |
| NVDB, Trafikverket's road database | Assess | – | The roads, signs and speed limits of a real place | CC0. Checked on a real drive in WP-114. |
| OpenStreetMap | Assess | – | The exact shape of a real place, with its crossings, trees and houses | Open Database License, with a credit line. The playable page has one place from it. |
| osm2streets | Assess | – | Lanes and junctions from OpenStreetMap | Apache License 2.0. Its interface is not stable yet. |
| CARLA, MetaDrive, SUMO, esmini, Scenic | Hold | no | Simulators for self-driving cars | Open source, but made for computers and not for phones (ADR-013). |
| Unity, Godot | Hold | no | Game engines | Make the app large, and cannot be updated over the air (D-113, D-147). |
| Decart Oasis 3 and other AI world models | Hold | – | Film of a world, made by AI as one drives | About SEK 12 a minute, and the world and the rules do not hold (ADR-013). |

## 5. Shared core and content (CMS)

| Tool | Ring | Use | Notes |
|---|---|---|---|
| `packages/core` in plain TypeScript | Adopt | Exam assembly, mastery, spaced repetition and readiness | No React or platform code, and full unit test coverage (ADR-002). |
| FSRS (ts-fsrs) | Trial | Spaced repetition | The open FSRS algorithm that Anki also uses. MIT licence. Exit: it fits the mastery and readiness model in the software requirements. |
| Zod 4 in `packages/content-schema` | Adopt | Content and API contracts | One schema for files, bundles and the API, in Zod 4.6 from the pnpm catalog. Strict objects reject misspelled keys. JSON Schema for editors and the AI gateway comes from the same schema. |
| yaml 2.9 | Adopt | Reading content files, writing the test package | YAML 1.2, so statute numbers such as 1998:1276 stay text, and duplicate keys are errors. It is a separate entry of the content schema, so the app does not bundle it. |
| unified and remark | Adopt | Rich text in explanations | Compiled at build time into a small typed tree that the app renders with its own components. No Markdown parser in the app. |
| sharp | Adopt | Images in the content build | AVIF or WebP at the sizes the app needs. |
| Ed25519 with `node:crypto` | Adopt | Signing content releases | The private key never enters the repository. |
| Payload CMS 3 | Trial | Web content tool from the launch (SYS-111) | MIT licence, on PostgreSQL through Drizzle, in `apps/cms/` (ADR-008). Exit: a release built from the imported pilot content contains the same items as the last release built from the files, and the PO has approved a release in the tool. |
| Next.js | Trial | Framework of Payload in `apps/cms/` | Used only because Payload is built on it. The public web pages use Astro (section 8). Same exit as Payload. |
| Azure AI Speech, voice `so-SO-UbaxNeural` | Adopt | Somali audio in the content build (SYS-059) | Free tier of 0.5 million characters a month, in an EU region. It receives only content text, never learner data (ADR-006). |
| Strapi, Directus, Keystatic, hosted content services | Hold | Web content tool | See the alternatives in ADR-008. Directus's licence is outside the allow-list. |

## 6. Backend (API) and hosting

Decided in ADR-003. All personal data is processed on Scaleway in the Paris region.

| Tool | Ring | Use | Notes |
|---|---|---|---|
| Node.js 26 | Adopt | Runtime | – |
| Hono | Adopt | HTTP framework | Small and built on web standards. It runs on Node.js and on edge runtimes, which keeps the choice of EU host open. Requests are validated with Zod, and the OpenAPI document comes from the same schemas. Version 5.0, which is ESM only and has its runtime adapters in packages of their own. The API already serves it through `@hono/node-server` and uses none of the removed APIs, so the update changed no code. |
| Hono's Node.js adapter (`@hono/node-server`) | Adopt | HTTP server of the API's container | Serves the Hono app with the HTTP server of Node.js (WP-010). Version 2.1. MIT, without dependencies, from the Hono project. |
| PostgreSQL | Adopt | Database | The newest version the chosen EU host offers. |
| Drizzle ORM | Adopt | Data access and migrations | The app's local store uses plain SQL instead (section 4.4). |
| pg-boss | Adopt | Background jobs | Emails, webhooks and aggregations run as jobs in PostgreSQL, without a separate queue service. |
| node-postgres (pg) | Adopt | PostgreSQL driver of the service | The driver that Drizzle uses on Node.js. Plain JavaScript, without the optional native binding. |
| drizzle-kit | Adopt | Migrations of the API | Writes a SQL migration in `services/api/drizzle/` from each change to the schema. A development tool. Its esbuild runs without the install script, which only checks the binary. |
| Better Auth | Trial | Sign-in | Email one-time codes, in the pilot and from the launch (SYS-073, SYS-157). Version 1.7 with its email code and bearer token plugins. Codes are stored hashed, and sessions keep no IP address or user agent. Exit: it passes a security review against ASVS level 2 (SYS-151). |
| pino | Adopt | Structured logs | Logs carry no identity numbers, payment data, sign-in codes or coach texts (SYS-153). |
| Scaleway Serverless Containers | Adopt | API and web pages | Scales to zero in the pilot, within the free allowance. At least two instances from the launch. |
| Scaleway Managed Database for PostgreSQL | Adopt | Database | From the pilot (D-104), with a standby node from the launch. |
| Scaleway Transactional Email | Adopt | Sign-in codes and invitations | Needs our own sending domain. |
| Scaleway Container Registry | Adopt | Private container images | – |
| Scaleway Object Storage | Adopt | Signed content releases from the launch | – |
| Scaleway Cockpit | Adopt | Backend logs and metrics | – |
| Idura Verify | Hold | eID broker for BankID, Freja eID and the Nordic eIDs | The account is enough to buy and use a package, so nothing needs an eID (D-203). ADR-004 keeps the comparison, in case an eID is needed again. |
| Signicat, Scrive eID Hub | Hold | Alternative eID brokers | Nothing needs an eID (D-203). They publish no prices for our eIDs (ADR-004). |
| Mollie | Adopt | Web checkout with Swish and cards (SYS-088) | Hosted checkout, test mode in the pilot (SYS-160) and no monthly fee (ADR-007). |
| Stripe | Assess | Alternative payment provider | A US company whose privacy policy describes transfers outside the EEA (ADR-007). |
| App Store Server API, Google Play Developer API | Adopt | Verification of in-app purchases from the launch | Our own verification without a third-party purchase service (ADR-009). |
| RevenueCat and similar purchase services | Hold | In-app purchase verification | US services that would receive account IDs and purchase data (ADR-009). |
| NestJS | Assess | Alternative framework | A familiar structure, but heavier. Compared in ADR-003. |
| tRPC, oRPC | Hold | TypeScript-only APIs | An OpenAPI contract also serves the schools' systems later. |
| AWS, Google Cloud, Azure, Supabase, Neon, Aiven's free plan | Hold | Hosting | See the alternatives in ADR-003. AWS is used only for the AI calls, through Bedrock (ADR-005). |

## 7. AI services (AI)

Decided in ADR-005. AI processing happens only in EU regions (SYS-138).

| Tool | Ring | Use | Notes |
|---|---|---|---|
| Claude Haiku 5.5 on Amazon Bedrock, EU inference profile | Adopt | The coach | Chosen by the PO (D-105). Processed in six EU regions, and Bedrock stores no prompts or answers. |
| `@anthropic-ai/bedrock-sdk` | Adopt | Calls from the AI gateway | Anthropic's TypeScript SDK for Bedrock, on the `bedrock-runtime` endpoint. The API's Bedrock adapter signs each call with the IAM user's keys (WP-020). |
| `@anthropic-ai/sdk` | Adopt | Types of the model request in the coach core | Anthropic's TypeScript SDK, on which the Bedrock SDK builds. The core in `packages/coach` imports only its types, so that the compiler checks the request and the answer events, and lists it as a development dependency. |
| Claude's citations feature | Adopt | Answers that cite the provision they rely on (SYS-030) | Cannot be combined with structured output. |
| Own evaluation runner in `tools/eval/` | Adopt | Quality and safety tests (SYS-031, SYS-034) | Runs the evaluation sets through the gateway's code in CI. |
| Claude Sonnet 5.5 | Assess | Fallback model | Used if Haiku 5.5 fails the quality tests, after the PO's approval (D-105). |
| Claude on Vertex AI's EU endpoint | Assess | Second route | The same 10% premium for EU processing (ADR-005). |
| Mistral AI, Scaleway Generative APIs | Assess | EU-based alternatives | Compared through the same quality tests if needed (ADR-005). |
| Anthropic's API directly | Hold | – | No EU-only processing (SYS-138). |

These rules apply to all AI work:

- The app never calls an AI provider. All calls go through the gateway (ADR-001, principle 6).
- The gateway checks that each citation points to a source it sent, and validates the events it sends to the app with Zod.
- Replies stream to the app through `expo/fetch`, which supports streamed responses.
- The evaluation sets for answer quality and safety live in the repository and run in CI whenever the instructions or the model change.

## 8. Web pages (WEB) and admin (ADM)

Decided in ADR-003. In the pilot, the API container serves the static pages.

| Tool | Ring | Use | Notes |
|---|---|---|---|
| Astro | Adopt | Public pages: checkout, privacy notice and terms | Static pages with almost no JavaScript, which any EU host can serve. |
| Tailwind CSS 4 | Adopt | Styling of the web pages and the admin | – |
| Motion | Assess | Animation on the web pages and in the admin | Free and open source. Motion+ is a paid add-on and is not needed. |
| Vite, React, TanStack Router and shadcn/ui | Assess | Admin web app at the launch | In the pilot, admin functions are scripts (ADR-001). |

## 9. Testing

| Tool | Ring | Use | Notes |
|---|---|---|---|
| Vitest 5 | Adopt | Unit and integration tests for the core, content schema, backend and tools | Fast, with native TypeScript and ES modules. One run covers every package through the root `projects` setting. |
| fast-check | Adopt | Property-based tests of the core | Checks rules over thousands of generated cases. Examples: an exam never repeats a question and always follows the exam format, and the same events give the same progress in whatever order they arrive. |
| Node.js's built-in SQLite | Adopt | Tests of the local store | `node:sqlite` runs the store's SQL in Vitest without a native build. The app runs the same SQL on expo-sqlite. |
| Jest 30 with jest-expo | Adopt | Component tests in the app | The test setup that Expo supports. jest-expo builds on @react-native/jest-preset, and tests import `describe`, `it` and `expect` from @jest/globals. |
| React Native Testing Library 14 | Adopt | Component tests by role and label | Finding elements by accessibility role also tests what screen readers announce. `render` is async, and it renders through test-renderer, which replaces the react-test-renderer that React 19 deprecated. |
| Mock Service Worker | Adopt | Network mocks | The same request handlers in app and web tests. |
| PGlite | Adopt | Tests of the API on PostgreSQL | PostgreSQL built for WebAssembly, in memory in the test process. The tests run the real migrations and queries, without Docker or a database service in CI. |
| Maestro | Adopt | End-to-end tests of the Android app | Flows in YAML, on the emulator in CI and on the reference device. System test cases are automated here where possible. |
| Playwright | Adopt | End-to-end tests of the web pages and the admin | – |
| Screen reader review | Adopt | TalkBack, and VoiceOver from the launch | Changed screens are checked by ear before each delivery, because tests cannot judge what is spoken. |
| Flashlight | Trial | Performance score on Android | Measures frame rate and CPU during Maestro flows. Exit: stable results on the reference device for SYS-130 and SYS-131. |
| Reassure | Assess | Render-time regression tests | – |
| StrykerJS | Assess | Mutation testing of the core | Shows whether the tests catch real faults. |
| Detox | Hold | End-to-end tests | Maestro needs no changes to the app and is easier to keep green. |

## 10. Code quality

| Tool | Ring | Use | Notes |
|---|---|---|---|
| ESLint 10 with flat config | Adopt | Linting | typescript-eslint with its strict and stylistic type-aware rules, eslint-plugin-react-hooks 7, which includes the React Compiler checks, eslint-plugin-expo, and eslint-config-prettier. eslint-config-expo is not used, because its React and import plugins do not support ESLint 10 yet. |
| Prettier 3 | Adopt | Formatting | Lines of up to 100 characters and single quotes. Markdown is not reformatted. |
| knip 6 | Adopt | Unused files, exports and dependencies | Runs in CI. Its Expo plugin reads the app config. |
| Biome, Oxlint | Assess | Faster linting and formatting | Adopt when they cover the React Compiler and Expo rules. |

## 11. Build, release and CI

| Tool | Ring | Use | Notes |
|---|---|---|---|
| pnpm 12 | Adopt | Package manager and workspaces | Catalogs keep one version of each dependency across the repository. The version is pinned in `packageManager`, and Corepack provides it. Version 12 because it has been the current major since August 2026, it fails on misspelled settings, and Dependabot supports it with lockfile format v9. The supply chain settings are in section 12. |
| GitHub Actions | Adopt | CI | Every action is pinned to a full commit SHA with its version in a comment. The workflow has no permissions by default, and each job may only read the repository. |
| pnpm/action-setup | Adopt | pnpm in CI | Installs the pnpm version in `packageManager` and caches the package store. |
| EAS Build | Adopt | Android APK for the pilot | Preview profile within the free plan (ADR-002). It receives the repository and no tester data, and testers download each APK from the web pages (ADR-010). |
| `expo prebuild` and Gradle with Java 17 and the Android SDK, on a developer computer | Adopt | The native libraries of the Android build for the open-source notices (`pnpm notices:native`, SWR-APP-142) | CI does not run them, so that no build pays the minutes of an Android build. The licence check compares the npm packages with native code that the list was made from instead. |
| EAS Update | Hold | Over-the-air updates | It would send the IP addresses and installation IDs of testers to Expo in the United States, which SYS-138 and SYS-139 do not allow. Our own update server in the API replaces it (ADR-010, WP-012). |
| draw.io (diagrams.net), app.diagrams.net and its desktop app 32.8, on a developer computer | Adopt | The flowcharts in `docs/03-system/flowcharts` (D-142) | Free, under the Apache License 2.0. Each chart is a `.drawio.svg` file: GitHub and VS Code show it as an image, and the editor opens it again. The desktop app exports a chart from the command line; neither the repository nor CI depends on it, and it receives no project data when used offline. |
| Expo Atlas | Adopt | Bundle analysis | Each release stays within a size budget that is set at the first release. |
| Dependabot | Adopt | Security alerts, security updates and weekly grouped version updates | Built into GitHub, with a seven-day cooldown. Packages that the Expo SDK manages are upgraded with the SDK instead. |
| Turborepo | Assess | Task caching | When CI takes more than about ten minutes. |
| Renovate | Assess | Dependency updates | More flexible grouping than Dependabot, but a third-party app with write access to the repository. |

## 12. Security and supply chain

| Tool or setting | Ring | Use | Notes |
|---|---|---|---|
| pnpm `minimumReleaseAge: 10080` | Adopt | No package version younger than seven days is installed | Most malicious versions are found and removed within hours or days. Security fixes have an exception in the process handbook, section 12. |
| pnpm `allowBuilds` and `strictDepBuilds` | Adopt | Only listed packages may run install scripts | Install scripts are a common attack path. |
| pnpm `permissions` for agent skills | Adopt | Packages may not install agent skills | Some packages, such as expo-sqlite, ship instructions for AI agents. Only the repository's own skills apply, so `pnpm-workspace.yaml` denies each package's skills. |
| pnpm `blockExoticSubdeps` | Adopt | No git or tarball URLs among transitive dependencies | On by default since pnpm 11, and set explicitly in `pnpm-workspace.yaml`. |
| pnpm `trustPolicy: no-downgrade` | Trial | Fails an install when a package's publishing trust drops | Catches a version published without the provenance its earlier versions had. Exit: no false alarms in two months. |
| Lockfile with frozen installs | Adopt | Reproducible installs | CI installs with `--frozen-lockfile`. |
| gitleaks | Adopt | Secret scanning | "Process checks" scans the whole git history on every run. CI downloads a pinned version and verifies its SHA-256 checksum. |
| Dependabot alerts and `pnpm audit` | Adopt | Known vulnerabilities | `pnpm check:audit` fails CI on high or critical advisories in any dependency, because development tools run in CI next to the code. |
| Own licence check (`pnpm check:licences`) | Adopt | Licence check | CI fails when a package that ships has a licence outside the allow-list in the process handbook. A package ships if it has code in the Android or iOS JavaScript bundle or native code that autolinking links into the app. It also checks the licences of the native libraries of the Android build, which `pnpm notices:native` lists. |
| Own tracker deny list (`pnpm check:trackers`) | Adopt | No advertising or tracking libraries in the app (SWR-APP-140) | CI fails when the app's dependency tree contains a listed package, and names the path to it. |
| `pnpm licenses list` | Hold | Licence check | It lists the whole dependency tree, build tools included, so it cannot tell what ships. |
| Signed content releases | Adopt | Content integrity | Ed25519, see sections 4.4 and 5 (ADR-001, principle 2). |
| OWASP MASVS (MAS-L1) and ASVS level 2 | Adopt | Security verification (SYS-151) | Checked before the launch. |
| MobSF | Trial | Static scan of the Android APK | Before the pilot starts and before every store release. Exit: the scan runs on every release build. |
| Semgrep Community Edition, OSV-Scanner | Assess | Code and dependency scanning | – |

## 13. Observability

| Tool | Ring | Use | Notes |
|---|---|---|---|
| Own pseudonymous events | Adopt | Product metrics | Built from the answer events (ADR-001, principle 8). No third-party analytics. |
| Own crash and error reports | Adopt | Crash-free sessions (SYS-132) and JavaScript errors in the pilot | Pseudonymous events through the API, so no extra processor (ADR-003). Stack traces are made readable with the source maps of each build. |
| Sentry (EU data region), GlitchTip | Assess | Dedicated crash reporting from the launch | Reconsidered before the launch (ADR-003). Sentry only if its agreement meets SYS-139. GlitchTip can run on Scaleway. |
| Scaleway Cockpit | Adopt | Backend logs and metrics | Platform logs and metrics, with alerts from the launch. |
| OpenTelemetry | Assess | Traces and metrics across services | When there is more than one service. |
| Firebase Analytics and Crashlytics, Google Analytics, Amplitude, Mixpanel, Meta SDK, advertising SDKs | Hold | Third-party analytics, tracking and advertising | SYS-138, SYS-139 and SYS-154. |

## 14. Hold across areas

| Tool | Reason |
|---|---|
| Axios | `fetch` is built in everywhere, so it is one dependency less. |
| Moment.js, Lodash | Replaced by `Intl` and built-in JavaScript methods. |
| expo-av | Replaced by expo-audio and expo-video. |
| Unmaintained packages | No releases or answered issues for a year means no security fixes either. |

## 15. Open decisions

None at the moment. A requirement that needs a new technology decision adds a row here, with the ADR that will decide it.

## Sources

- [Expo SDK reference, v58.0.0](https://docs.expo.dev/versions/latest/)
- [Expo: expo-font](https://docs.expo.dev/versions/latest/sdk/font/)
- [Expo: react-native-reanimated](https://docs.expo.dev/versions/latest/sdk/reanimated/)
- [Expo: @shopify/react-native-skia](https://docs.expo.dev/versions/latest/sdk/skia/)
- [Expo: @shopify/flash-list](https://docs.expo.dev/versions/latest/sdk/flash-list/)
- [Expo: react-native-gesture-handler](https://docs.expo.dev/versions/latest/sdk/gesture-handler/)
- [Expo: the expo package and expo/fetch](https://docs.expo.dev/versions/latest/sdk/expo/)
- [Expo SDK 57 changelog](https://expo.dev/changelog/sdk-57)
- [pnpm: mitigating supply chain attacks](https://pnpm.io/supply-chain-security)
- [Socket: pnpm 10.16 adds a minimum release age](https://socket.dev/blog/pnpm-10-16-adds-new-setting-for-delayed-dependency-updates)
- [GitHub: Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)
- [Microsoft: announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)
- [Node.js: evolving the release schedule](https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule)
- [InfoQ: State of React Native 2024 survey](https://www.infoq.com/news/2025/04/state-react-native-survey-2024)

## Change log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-05 | First version. Approved by the PO's merge. |
| 1.1 | 2026-12-06 | ADR-003 decides the backend and web sections and adds hosting on Scaleway. Own crash and error reports in the pilot. Motion added for the web pages and put on Hold for the app. Approved by the PO's merge. |
| 1.2 | 2026-12-06 | ADR-005 decides the AI section: Claude Haiku 5.5 on Amazon Bedrock's EU inference profile, Claude's citations feature instead of structured output, and an own evaluation runner. Approved by the PO's merge. |
| 1.3 | 2026-12-07 | ADR-004, ADR-006, ADR-007, ADR-008 and ADR-009 add Idura as the eID broker, device voices with generated Somali audio, Mollie for the web checkout, Payload as the web content tool, expo-iap with our own purchase verification, and local notifications only. Approved by the PO's merge. |
| 1.4 | 2026-12-08 | WP-001 sets the versions in use: pnpm 12 instead of 11, TypeScript 6.0, ESLint 10 without eslint-config-expo, Vitest 5, Jest 30 and React Native Testing Library 14. Node.js 26 now runs in CI. Adds pnpm/action-setup, expo-status-bar, the own licence check and the tracker deny list. `pnpm licenses list` moves to Hold. |
| 1.5 | 2026-12-08 | Dependabot proposes only patch versions of TypeScript while TypeScript 7 is in Trial, because typescript-eslint does not support it yet (#53). |
| 1.6 | 2026-12-08 | WP-002 adds Zod 4.6 and yaml 2.9 to the pnpm catalog. The YAML reader is a separate entry of the content schema. |
| 1.7 | 2026-12-09 | WP-009 adds i18next 27, react-i18next 18, expo-localization, the SQLite key-value store, react-native-svg and Lucide to the learner app. Hermes provides `Intl.PluralRules`, so no polyfill is needed. The layout direction now changes without a restart, because Expo Go resets React Native's own right-to-left setting. pnpm denies the agent skills that packages ship. |
| 1.8 | 2026-12-09 | WP-006 moves Drizzle ORM in the app to Hold: the local store uses plain SQL behind the synchronous interface of expo-sqlite, so Node.js's built-in SQLite runs the same SQL in the tests. The content schema adds `parseRelease`, through which the store and the release command read every release. |
| 1.9 | 2026-12-10 | WP-010 adds Hono 4.13, Better Auth 1.7, Drizzle ORM 0.45 with node-postgres, and drizzle-kit to the API, and PGlite to its tests. esbuild, which drizzle-kit brings, runs without its install script. |
| 1.10 | 2026-12-10 | WP-015 adds `@anthropic-ai/sdk` for the types of the model request in the coach core. |
| 1.11 | 2026-12-10 | ADR-010 moves EAS Update to Hold: the app loads signed updates from our own server in the API, and testers download the APK from the web pages. The limit to Expo Go libraries now keeps development and the demo in Expo Go, because iPhone waits for the launch (D-110). |
| 1.12 | 2026-12-10 | WP-007 adds expo-crypto to the learner app for the random bytes of the IDs of answers and sessions. |
| 1.13 | 2026-12-12 | WP-007 uses react-native-svg for the SVG images of the content, and Gesture Handler with Reanimated for the image zoom (ADR-011). No new dependency. |
| 1.14 | 2026-12-12 | WP-032 installs expo-speech, which ADR-006 chose, for read-aloud with the device's voices |
| 1.15 | 2026-12-12 | WP-011 installs expo-secure-store 58.0.3 for the session token. The seven-day rule holds back 58.0.4 until 15 December, and Dependabot then proposes it |
| 1.16 | 2026-12-13 | WP-020 adds `@anthropic-ai/bedrock-sdk` 1.2.1 to the API for the Bedrock adapter. Version 1.3.0 is younger than the seven days of the dependency rules. |
| 1.17 | 2026-12-13 | WP-010 adds `@hono/node-server` 2.1.11 to the API for the HTTP server of its container. |
| 1.18 | 2026-12-14 | WP-013: `expo prebuild` and Gradle on a developer computer list the native libraries of the Android build for the open-source notices, and the licence check covers their licences. |
| 1.19 | 2026-12-14 | WP-053 adds expo-splash-screen 58.0.15 to the app for the launch screen (SWR-APP-150), and motion rule 5 gives the launch screen its longer time of D-132. |
| 1.20 | 2026-12-15 | WP-054 adds Readex Pro through `@expo-google-fonts/readex-pro` 0.4.1 and expo-font 58.0.12 to the learner app (ADR-012). The font pair in Assess is decided. |
| 1.21 | 2026-12-18 | WP-058 adds expo-haptics 58.0.8 to the learner app for the one haptic of a right and of a wrong code in the sign-in (S03). It is built into Expo Go. |
| 1.22 | 2026-12-19 | WP-101 adds draw.io for the flowcharts of every subsystem (D-142). It runs on a developer computer or in the browser, and no package of the repository depends on it. |
| 1.23 | 2026-12-21 | Dependabot's update of the shipped libraries (#294) moves Hono from 4.13 to 5.0, Better Auth to 1.7.30, `@anthropic-ai/bedrock-sdk` to 1.3.0, i18next to 27.2.12 and lucide-react-native to 1.91.0. The lint, the type check and every test pass without a change of code, and the open-source notices name the new versions. |
| 1.24 | 2026-12-22 | WP-149 adds expo-notifications 58.1.11 to the learner app for the notification of a coach answer that arrives in the background (SWR-APP-234). It is built into Expo Go, which keeps local notifications; 58.1.12, which Expo recommends, is newer than the minimum release age of the workspace. |
| 1.25 | 2026-12-22 | D-182: the Google libraries that expo-notifications brings to the Android build ship under the Android SDK License, as exceptions for those libraries only. |
| 1.26 | 2026-12-24 | D-198: the name in the logo is drawn from the PO's picture and no longer from Readex Pro. The launch screen keeps the time of D-132 (WP-158). |
| 1.27 | 2026-12-25 | D-203: Idura Verify, Signicat and Scrive eID Hub move to Hold, because the account is enough and nothing needs an eID (WP-080). |
| 1.28 | 2026-12-25 | WP-167 adds expo-print 58.0.9, expo-file-system 58.0.15 and expo-sharing 58.0.24 to the learner app for the receipt as a PDF. All three are built into Expo Go, under the MIT License, and expo-file-system already came with Expo. |
| 1.29 | 2026-12-25 | ADR-013, proposed: section 4.6 lists what the simulator could be drawn with, the open data of the roads, and what was looked at and left out (WP-102). No dependency in the app. |
