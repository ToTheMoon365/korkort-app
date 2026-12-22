# Licence texts from repositories

Some packages that ship in the learner app carry no licence file in their npm package, although their package.json states a licence. The open-source notices of the app (SWR-APP-142) need the full text, so [licence-texts.json](../licence-texts.json) says where it comes from:

- `fromPackage` names another shipped package from the same repository whose licence file covers the package. The packages of the React Native repository take the text of `react-native`, and `expo-router` takes the text of `expo` from the Expo repository. The notices check that both packages name the same repository.
- `fromFile` names a file in this folder with the licence file of the package's repository.

| File | Source |
|---|---|
| `standard-navigation.txt` | The LICENSE file of github.com/react-navigation/standard-navigation, commit 33f3d3c976 of 6 August 2026. Version 0.0.5 states MIT in its package.json. |

When a package stops shipping or starts to carry its own licence file, the licence check says that its entry is no longer needed.

## Native libraries of the Android build

`pnpm notices:native` lists the libraries that Gradle adds to the Android build of the app, such as React Native's Android libraries, Hermes, Fresco, AndroidX and Kotlin. For each, it reads the licences that its Maven POM states and the licence and NOTICE files in its JAR or AAR. A library takes its licence text from the first of these that it has:

1. The entry of the library alone, as `group:name`, or else of its Maven group, under `byGroup` in [native-licence-texts.json](../native-licence-texts.json): the shipped npm package from the same repository whose licence file covers the group (`fromPackage`), or a file in this folder with the licence file of the group's repository (`fromFile`). An entry can also give the SPDX identifier (`licence`) when the POMs name the licence too vaguely to tell which it is, such as "BSD License".
2. The licence files in its JAR or AAR, after the standard text of its licence when it has one. A licence file that the standard text already holds, such as AndroidX's copy of Apache-2.0 without its appendix, adds nothing.
3. The standard text of its licence under `byLicence`, which only a licence whose text names no copyright holder has, such as Apache-2.0, or one licence text that a company gives for all its libraries, such as Google's Android Software Development Kit License.

A library under MIT or BSD whose artifact has no licence file therefore needs an entry for its group, because the text of those licences names the copyright holders. A library with none of the three stops `pnpm notices:native` with a message that names it.

The app shows the NOTICE files of a library after its licence text, because Apache-2.0 asks every copy to show their attribution notices, and the Android build leaves the NOTICE files in `META-INF` out of the APK. Commons IO, Commons Codec and OkHttp have such files.

| File | Source |
|---|---|
| `apache-2.0.txt` | The Apache License 2.0 as www.apache.org/licenses/LICENSE-2.0.txt has it, with the SHA-256 checksum cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30. It is the LICENSE file of the npm package xcode 4.0.0, byte for byte. |
| `fresco.txt` | The LICENSE file of github.com/facebook/fresco at tag v3.7.0 (git blob b93be90515), for com.facebook.fresco 3.7.0. |
| `hermes.txt` | The LICENSE file of github.com/facebook/hermes on its branch static_h, which the POM names, at commit 942bdabdc8 of 11 December 2026 (git blob b93be90515), for com.facebook.hermes. |
| `yoga.txt` | The LICENSE file of github.com/facebook/yoga at tag v1.19.0 (git blob b96dcb0480), for com.facebook.yoga 1.19.0. |
| `infer.txt` | The LICENSE file of github.com/facebook/infer at tag v0.17.0 (git blob b96dcb0480), for com.facebook.infer.annotation 0.18.0. The repository has no tag v0.18.0, and its main branch holds the same file. |
| `bolts-android.txt` | The LICENSE file of github.com/BoltsFramework/Bolts-Android at tag 1.4.0 (git blob e1a5831dea), for com.parse.bolts 1.4.0. It is the BSD-3-Clause licence, which the POM calls "BSD License". The repository moved to MIT after that version. |
| `brotli.txt` | The LICENSE file of github.com/google/brotli at tag v0.6.0 (git blob 33b7cdd2db), the release before the JAR of org.brotli:dec 0.1.2 of 7 May 2017. Its main branch holds the same file. |
| `kolibri.txt` | The LICENSE.txt file of github.com/expo/kolibri at commit a9e02fb697 of 4 December 2026 (git blob 30b20e3b5f), for io.github.expo.kolibri. It is the same text as the LICENSE file of the npm package expo. |
| `pika.txt` | The LICENSE.txt file of github.com/expo/pika at commit 03de852136 of 23 November 2026 (git blob ea54a3890e), for io.github.expo.pika. |
| `expo-modules-v2-android.txt` | The LICENSE.txt file of github.com/expo/expo-modules-v2-android at commit 0e1fc5be3e of 10 December 2026 (git blob 16be61fd02), for io.github.expo. |
| `android-sdk-license.txt` | The Android Software Development Kit License Agreement of January 16, 2019, the licence `android-sdk-license` in the package.xml of the Android SDK Platform 36, unescaped from XML (git blob 56b1c6a647). The POMs of Play services, of the Install Referrer library and of two Firebase interop libraries name it with the address developer.android.com/studio/terms.html. It is not open source, so these libraries ship only by D-182, as exceptions in `licence-allowlist.json`. |
| `protobuf.txt` | The licence of Protocol Buffers as the NOTICE.txt of the Android SDK Build-Tools 36.1.0 holds it (git blob 705db579c9), for androidx.datastore:datastore-preferences-external-protobuf, which carries a copy of Protocol Buffers and states BSD-3-Clause. |

Each file from a repository is its licence file byte for byte, so `git hash-object` gives the blob above. The two files from the Android SDK are the texts of its files without the XML or the other notices around them. The libraries of the Expo modules, such as host.exp.exponent, come from the npm packages of the Expo repository and take the text of `expo` or `expo-asset`, and React Native's own libraries take the text of `react-native`.

A Gradle build file that names a dependency with a dynamic version, such as `1.+`, could change the libraries without a change of the npm packages. TC-APP-108 compares the list with the APK of each release for that reason.
