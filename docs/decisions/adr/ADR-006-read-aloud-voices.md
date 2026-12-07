---
id: ADR-006
title: Read-aloud voices
status: accepted
date: 2026-12-07
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-007, D-011, D-023, D-039, ADR-001, ADR-002, ADR-003
traces to: SYS-054, SYS-056, SYS-059 to SYS-061, SYS-063, SYS-066, SYS-108, SYS-112, SYS-138, SYS-139, SYS-162
---

# ADR-006 Read-aloud voices

## Context

- **What read-aloud does.** On request, the app reads the question, each answer option and the explanation in the language shown (SYS-059), at a speed from 0.75 to 1.5 times normal (SYS-060). From the launch, read-aloud works offline for packages stored on the device (SYS-061).
- **Four languages.** All content exists in Swedish, English, Arabic and Somali from the pilot (SYS-054, D-007).
- **Device voices.** The app can speak with the voices of the device through `expo-speech` (ADR-002). iOS and Android include voices for Swedish, English and Arabic, but many devices have no Somali voice (ADR-001). An Android phone may also lack a voice that the learner has not downloaded.
- **Costs.** The pilot uses free plans (SYS-162), and any cost needs the PO's approval first (D-039).
- **No personal data.** A voice service that turns published content into audio receives only content text, never data about learners. SYS-138 and SYS-139 therefore do not apply to it.
- **Vendor facts, December 2026:**
  - Microsoft's Azure AI Speech has two neural voices for Somali, `so-SO-UbaxNeural` (female) and `so-SO-MuuseNeural` (male). It also has neural voices for Swedish, English and Arabic. Custom pronunciation lexicons are not supported for the Somali voices.
  - Its free tier includes 0.5 million characters a month for neural voices.
  - Google Cloud Text-to-Speech lists no Somali voice.

## Decision

### 1. Two ways of speaking

| Language | How it is spoken | Library |
|---|---|---|
| Swedish, English, Arabic | The device's own voice for the language | `expo-speech` |
| Somali | Audio generated in the content build and played as files | `expo-audio` |

- **Checking the device first.** Before it speaks Swedish, English or Arabic, the app checks that the device has a voice for the language. If it has none, the app explains how to install one in the system settings. It never reads a text with a voice of another language.
- **Speed.** Both ways support the speeds in SYS-060. Generated audio is played faster or slower with pitch correction.
- **The same controls.** The learner sees one read-aloud control. The app chooses the way from the language shown, so switching the language of a question (SYS-056) also switches the voice.

### 2. Generating the Somali audio

- **Service.** Azure AI Speech, in an EU region, with the voice `so-SO-UbaxNeural`. Only one voice is used, so the content always sounds the same.
- **What is generated.** One file for the question text, one for each answer option and one for each explanation. Image-only options are read from their text alternative (SYS-063).
- **Speech text.** The build turns symbols and abbreviations into words before synthesis. For example, "3 kap. 18 §" becomes the Somali words for chapter and section. This replaces the pronunciation lexicon that the Somali voices do not support.
- **Format.** MP3, mono, 16 kHz at 32 kbit/s, which Azure produces directly and every supported device plays. That is about 4 KB per second of speech.
- **Only changes are generated.** Each file is named by a hash of its speech text and voice. A content release generates audio only for new or changed texts, and older versions stay available for the content versions that use them (SYS-108).
- **Checks.** The content build fails if a published Somali text lacks its audio file. The audio file's hash is part of the release manifest, so the app can verify it (ADR-001, principle 2).

### 3. Delivery and offline use

- **Pilot.** The API serves the Somali audio files as static files, and the app downloads a file the first time it is played and keeps it. Only testers who use Somali download them. Content and audio stay out of EAS Update, so other testers do not download them.
- **Launch.** The Somali audio of a package is a separate, optional download from Object Storage (ADR-003), shown with its size. Once downloaded, read-aloud works offline (SYS-061). It is updated with each content release.
- **Size.** About 900 characters of Somali per question, including options and explanations, give about one minute of speech and about 240 KB of audio. 100 questions need about 24 MB.

### 4. Costs and limits

- **Free in the pilot.** 100 questions need about 90,000 characters, so the free 0.5 million characters a month cover about 550 new or changed questions a month. The content build stops before it would exceed the free allowance, and the rest is generated the next month.
- **Paid use needs approval.** If a content release needs more characters than the free allowance in time for a deadline, Claude presents the cost from Azure's price list, and the PO decides (D-039).
- **PO action before the read-aloud work:** create an Azure account with a free Speech resource in an EU region. The key is stored as a CI secret and is never in the repository.

### 5. Quality

- Somali-speaking testers in the pilot rate read-aloud in the pilot survey, and mispronunciations are reported like other content errors. A word that is read wrongly is fixed in the speech text.
- When there is revenue, a Somali speaker reviews a sample of the audio before each larger release.

## Consequences

- **Easier:** Three languages need no audio files, no download and no cost. Somali gets a good neural voice, and the audio works offline from the launch.
- **Easier:** The voice service never sees personal data.
- **Harder:** The content build gets an extra step with an external service, a cache and a monthly limit.
- **Harder:** Read-aloud depends on the device for three languages, so it sounds different on different phones.
- **Risk: Somali voice quality.** Only one vendor offers Somali neural voices. If it withdraws them, the generated files keep working, and only new content lacks audio until another source is found.
- **Risk: download size.** A full Somali package can become a few hundred megabytes. It is optional and shown with its size, and files are compressed for speech.

## Alternatives considered

- **Generated audio for all four languages.** One way of speaking and the same voice everywhere, but four times the characters, far beyond the free allowance, and a large download for every language. Kept as an option if device voices prove poor in the pilot.
- **Device voices only.** No cost and no files, but most learners who choose Somali could not use read-aloud (SYS-059).
- **Google Cloud Text-to-Speech.** It lists no Somali voice.
- **An open speech model run in our own build.** Meta's MMS model for Somali is published under CC BY-NC 4.0, which does not allow commercial use.
- **Recording a human speaker.** Natural, but every content change would need a new recording. Not possible within the pilot's budget.

## Sources

- [Microsoft: Azure AI Speech language and voice support](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts)
- [Microsoft: Azure AI Speech pricing, including the free tier](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/)
- [Google Cloud: Text-to-Speech voices](https://docs.cloud.google.com/text-to-speech/docs/voices)
- [Hugging Face: Meta's MMS text-to-speech model for Somali](https://huggingface.co/facebook/mms-tts-som)
