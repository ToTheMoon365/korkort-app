// Lists the native libraries of the learner app's Android build, with their
// licences, licence texts and the notices of their NOTICE files, in
// apps/learner/src/legal/native-libraries.json, which the open-source notices
// in the app's settings show (SWR-APP-142).
//
// Usage: pnpm notices:native
//
// Run it when the licence check says that the npm packages with native code
// have changed. It needs Java 17 and the Android SDK: JAVA_HOME and
// ANDROID_HOME, or on a Mac openjdk@17 from Homebrew and the SDK of Android
// Studio in ~/Library/Android/sdk. It runs `expo prebuild` for Android,
// which writes apps/learner/android, and Gradle, which downloads the
// libraries the first time, so it takes a few minutes. Afterwards it puts
// back app.json and package.json, which prebuild changes, and deletes the
// generated folder.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

import { isRecord } from './guards.ts';
import {
  buildNativeNotices,
  formatNativeNotices,
  nativeNoticesFile,
  nativePackagesOf,
  parseNativeModules,
  parseNativeTextSources,
} from './native.ts';
import { licenceText } from './notices.ts';
import { findNativePackages } from './shipped.ts';

const depsFolder = import.meta.dirname;
const appRoot = path.resolve(depsFolder, '..', '..', 'apps', 'learner');
const androidFolder = path.join(appRoot, 'android');

/** Java 17 for Gradle: JAVA_HOME, or openjdk@17 from Homebrew. */
function javaHome(): string {
  const candidates = [
    process.env.JAVA_HOME,
    '/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home',
    '/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home',
  ];
  const found = candidates.find(
    (folder) =>
      folder !== undefined && folder !== '' && existsSync(path.join(folder, 'bin', 'java')),
  );
  if (found === undefined)
    throw new Error('Java 17 was not found. Set JAVA_HOME, or install openjdk@17.');
  return found;
}

/** The Android SDK: ANDROID_HOME, or the folder where Android Studio puts it. */
function androidHome(): string {
  const candidates = [
    process.env.ANDROID_HOME,
    path.join(homedir(), 'Library', 'Android', 'sdk'),
    path.join(homedir(), 'Android', 'Sdk'),
  ];
  const found = candidates.find(
    (folder) => folder !== undefined && folder !== '' && existsSync(path.join(folder, 'platforms')),
  );
  if (found === undefined) {
    throw new Error('The Android SDK was not found. Set ANDROID_HOME, or install Android Studio.');
  }
  return found;
}

/**
 * Generates the Android project, and lists the external modules of the
 * app's release runtime classpath with the init script.
 */
function listModules(): unknown {
  const env = { ...process.env, JAVA_HOME: javaHome(), ANDROID_HOME: androidHome() };
  const appJson = path.join(appRoot, 'app.json');
  const packageJson = path.join(appRoot, 'package.json');
  const saved = [appJson, packageJson].map((file) => [file, readFileSync(file, 'utf8')] as const);
  const outputFolder = mkdtempSync(path.join(tmpdir(), 'teoriproffs-native-'));
  const output = path.join(outputFolder, 'native-libraries.json');
  try {
    // Prebuild needs an Android package name. The name does not change the
    // libraries, and this one keeps the name of anyone's Expo account out.
    const app: unknown = JSON.parse(saved[0]?.[1] ?? '');
    if (!isRecord(app) || !isRecord(app.expo)) throw new Error('app.json has no "expo" object');
    const android = isRecord(app.expo.android) ? app.expo.android : {};
    app.expo.android = { ...android, package: 'se.teoriproffs.notices' };
    writeFileSync(appJson, `${JSON.stringify(app, null, 2)}\n`);

    execFileSync(
      process.execPath,
      [
        path.join(appRoot, 'node_modules', 'expo', 'bin', 'cli'),
        'prebuild',
        '--platform',
        'android',
        '--no-install',
        '--clean',
      ],
      { cwd: appRoot, env: { ...env, CI: '1', EXPO_NO_TELEMETRY: '1' }, stdio: 'inherit' },
    );
    const gradlew = path.join(
      androidFolder,
      process.platform === 'win32' ? 'gradlew.bat' : 'gradlew',
    );
    execFileSync(
      gradlew,
      [
        '--no-daemon',
        '--quiet',
        '--init-script',
        path.join(depsFolder, 'native-libraries.gradle'),
        ':app:teoriproffsNativeLibraries',
      ],
      {
        cwd: androidFolder,
        env: { ...env, TEORIPROFFS_NATIVE_LIBRARIES: output },
        stdio: 'inherit',
        shell: process.platform === 'win32',
      },
    );
    return JSON.parse(readFileSync(output, 'utf8'));
  } finally {
    for (const [file, text] of saved) writeFileSync(file, text);
    rmSync(androidFolder, { recursive: true, force: true });
    rmSync(outputFolder, { recursive: true, force: true });
  }
}

const modules = parseNativeModules(listModules());
const packages = findNativePackages();
const sources = parseNativeTextSources(
  JSON.parse(readFileSync(path.join(depsFolder, 'native-licence-texts.json'), 'utf8')),
);
const { notices, problems, unused } = buildNativeNotices(
  modules,
  nativePackagesOf(packages),
  sources,
  {
    packageText: (name) => {
      const item = packages.find((candidate) => candidate.name === name);
      return item === undefined ? undefined : licenceText(item.folder);
    },
    file: (file) => readFileSync(path.join(depsFolder, file), 'utf8'),
  },
);
for (const entry of unused) {
  console.warn(
    `The licence text source of ${entry} is no longer needed; remove it from tools/deps/native-licence-texts.json.`,
  );
}
if (problems.length > 0) {
  console.error('These native libraries have no licence text:');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
} else {
  writeFileSync(nativeNoticesFile, formatNativeNotices(notices));
  console.log(
    `Wrote the notices of ${String(notices.libraries.length)} native libraries to ${path.relative(process.cwd(), nativeNoticesFile)}.`,
  );
}
