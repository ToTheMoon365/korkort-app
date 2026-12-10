---
id: ADR-010
title: Over-the-air updates and the pilot APK from the EU
status: accepted; the PO decided section 3 with D-110
date: 2026-12-10
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-027, D-038, D-039, D-040, D-103, D-104, A-001, ADR-002, ADR-003
traces to: SYS-138, SYS-139, SYS-161, SYS-168
---

# ADR-010 Over-the-air updates and the pilot APK from the EU

## Context

- **Data stays in the EU/EEA.** SYS-138 allows personal data to be stored and processed only in data centres within the EU/EEA (D-027). SYS-139 requires a data processing agreement that keeps the processing there for every service that processes personal data for the system.
- **The plan used Expo's services.** ADR-002 sends code changes to the Android testers as over-the-air updates, and SWR-APP-136 names EAS Update for them. ADR-002 also lets iPhone testers open the pilot in Expo Go.
- **EAS Update would send personal data to the United States.** The data inventory found this (gap G-1):
  - Every update request reveals the device's IP address, and expo-updates adds a random installation ID.
  - Expo stores both with each request record and uses them to count installations.
  - Expo is a US company. Its privacy policy says that data is transferred to the United States, and it relies on the EU-U.S. Data Privacy Framework. It publishes no data processing agreement.
  - EAS Update would therefore break SYS-138 and SYS-139. Updates are off in the app today (`app.json`), so no tester data has reached Expo.
- **The pilot needs updates.** The content ships inside the app's JavaScript bundle (ADR-003). Every reported content error must be resolved within 7 days (D-040), and fixes should reach testers without a new installation (SWR-APP-136).
- **The update protocol is open.** Version 1 of the Expo Updates protocol is public. expo-updates can load updates from any server that implements it: the app's `updates.url` names the server. The protocol has the following features:
  - The app sends its platform, its runtime version and its current update.
  - The server answers with a manifest of the newest update, whose files the app checks by their SHA-256 hashes.
  - The app can verify a signature of each manifest with a certificate that is built into the app.
  - The server can tell the app to roll back to the update built into the app (`rollBackToEmbedded`).

  Expo publishes an example server under the MIT licence.
- **Expo Go needs Expo's servers.** Expo Go loads only EAS Update projects of an Expo organisation that the user belongs to (ADR-002). An iPhone tester in Expo Go therefore always loads the pilot through Expo, with their own Expo account.
- **The APK download.** Testers download the APK, and EAS Build's download page is on Expo's servers.

## Decision

### 1. Our own update server in the API

- The API serves the app's updates with version 1 of the Expo Updates protocol, from Scaleway in Paris (ADR-003). The app's `updates.url` points to it. EAS Update is not used, in the pilot or later. The pilot's content ships inside these updates (SWR-APP-112), where ADR-003 planned EAS Update.
- The database stores each update's manifest and files. Only CI and the PO can publish an update. The publish command in `tools/`:
  1. exports the update with `expo export`;
  2. signs the manifest;
  3. stores the update in the database.
- For each request, the server answers with the newest update for the platform and the runtime version. It answers with no update when the app already runs the newest one. It can send `rollBackToEmbedded` to undo a bad update.
- No update and no rollback may lower the schema version of the app's local store (`packages/local-store`). An app whose store has a newer schema than its code cannot open the store. The publish command records the schema version with each update and refuses an update or rollback that would lower it.
- Every manifest is signed with `rsa-v1_5-sha256`, and the app's configuration holds the certificate. The app therefore installs only updates that we signed. The private key is kept outside the repository, as the signing key for content releases is (SWR-CMS-044).
- The server does not log or store the IP address or the installation ID of a request (data inventory, PD-023). It counts the requests per update without any ID of the device, which shows how many testers have an update.

### 2. The APK from the web pages

- EAS Build still builds the pilot APK (SWR-APP-135). It receives the repository and no tester data (data inventory, section 6.3).
- Each new APK is downloaded from EAS Build and added to the web pages on Scaleway (SWR-WEB-018). Testers download it from there, as the installation instructions say (SWR-APP-137).

### 3. iPhone in the pilot is the PO's decision

Expo Go sends the same data to Expo, so iPhone testers cannot join the pilot through Expo Go without breaking SYS-138 and SYS-139. Claude proposes that iPhone waits for the launch, as D-103 allows. SYS-168 and SWR-APP-138 would then be deprecated, because from the launch iPhone users install the app from the App Store (STK-041).

The other option is for the PO to accept that Expo in the United States processes the data of iPhone testers, under the Data Privacy Framework, and that the privacy notice tells them so. That needs a change request that makes an exception to SYS-138 and SYS-139 for the pilot.

The requirement changes for either option follow the PO's decision.

## Consequences

- **Easier:**
  - The updates and the APK stay with Scaleway in the EU, with no new processor and no Expo account for testers.
  - The same server serves the store apps after the launch.
  - We control which update reaches which app, and how to roll back.
- **Harder:** We build and run the update server. It needs two endpoints, two tables, the publish command and code signing, which is about two days of work. This adds to WP-012, whose estimate grows from 2 days to about 4. Rollouts to a share of the testers are not needed in the pilot.
- **Risk: a fault in our server stops updates.** The protocol is small, tests cover the headers, the manifest and the signature, and the app keeps running its current update when the server fails. A tester can always install the newest APK.
- **Cost:** There is no new service. Each update adds a few MB to the managed database. Each APK adds about 60 MB to a container image of the web pages, which costs a few cents per month, as D-104 allows.
- **Tools landscape:** EAS Update moves to Hold, and expo-updates stays with our own server. #65 and #71 both change the landscape, so this change follows once they have merged.

## Alternatives considered

- **EAS Update.** Rejected: it would break SYS-138 and SYS-139.
- **No over-the-air updates in the pilot.** Every content fix would need every tester to download and install a new APK, and each new APK uses one of the 15 Android builds a month on Expo's free plan (ADR-002). Rejected: testers would run old content and old code for weeks (D-040).
- **Content releases from the API in the pilot**, as at the launch (SWR-API-060). Not chosen now: they fix content but not code, and they would move a launch feature into the pilot. They remain the launch design for content (SYS-112).
- **Static update files in Object Storage.** Rejected: the protocol needs response headers that Object Storage cannot set, and the pilot does not use Object Storage (ADR-003).
- **Other hosted update services.** Rejected: each would add a processor, and none was found that keeps the data in the EU at no cost.

## Sources

- [Expo: Expo Updates protocol, version 1](https://docs.expo.dev/technical-specs/expo-updates-1/)
- [Expo: store privacy declarations for EAS Update](https://docs.expo.dev/eas-update/store-privacy-declarations/)
- [Expo: privacy policy, updated 10 November 2026](https://expo.dev/privacy)
- [Expo: code signing for updates](https://docs.expo.dev/eas-update/code-signing/)
- [Expo: example of a custom updates server (MIT licence)](https://github.com/expo/custom-expo-updates-server)
