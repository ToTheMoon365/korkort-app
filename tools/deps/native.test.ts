// The native libraries of the learner app's Android build in its open-source
// notices (SWR-APP-142): reading what native-libraries.gradle lists, the
// licences that the POMs state, and the licence texts and NOTICE files.
import { describe, expect, it } from 'vitest';

import {
  buildNativeNotices,
  formatNativeNotices,
  licenceOfModule,
  nativePackagesOf,
  parseNativeModules,
  parseNativeNotices,
  parseNativeTextSources,
  type NativeModule,
  type NativeTextSources,
} from './native.ts';
import type { FoundPackage } from './shipped.ts';

function module(
  group: string,
  name: string,
  licences: { name: string; url?: string }[],
  version = '1.0.0',
  files: Record<string, string> = {},
): NativeModule {
  return {
    group,
    name,
    version,
    licences: licences.map((licence) => ({ name: licence.name, url: licence.url ?? '' })),
    files,
  };
}

const apache = { name: 'The Apache Software License, Version 2.0' };
const mit = { name: 'MIT License' };
const apacheText = '  Apache License\n  Version 2.0  \n';

describe('the output of native-libraries.gradle', () => {
  it('reads each module with its licences and files', () => {
    expect(
      parseNativeModules([
        {
          group: 'androidx.core',
          name: 'core',
          version: '1.13.1',
          licences: [{ name: ' Apache 2.0 ', url: 'https://www.apache.org/licenses/LICENSE-2.0' }],
          files: {},
        },
        {
          group: 'com.example',
          name: 'bare',
          version: '2.0',
          licences: [{ url: 'https://x.test' }],
          files: { 'META-INF/NOTICE': 'Example\nCopyright 2026' },
        },
      ]),
    ).toEqual([
      {
        group: 'androidx.core',
        name: 'core',
        version: '1.13.1',
        licences: [{ name: 'Apache 2.0', url: 'https://www.apache.org/licenses/LICENSE-2.0' }],
        files: {},
      },
      {
        group: 'com.example',
        name: 'bare',
        version: '2.0',
        licences: [{ name: '', url: 'https://x.test' }],
        files: { 'META-INF/NOTICE': 'Example\nCopyright 2026' },
      },
    ]);
  });

  it('rejects a module without its coordinates, licences or files', () => {
    expect(() => parseNativeModules({})).toThrow(/JSON array/);
    expect(() =>
      parseNativeModules([{ group: 'a', name: 'b', version: '1', licences: [] }]),
    ).toThrow(/native library 0 needs/);
    expect(() =>
      parseNativeModules([
        { group: 'a', name: 'b', version: '1', licences: [], files: { LICENSE: 1 } },
      ]),
    ).toThrow(/LICENSE of a:b is not a text/);
  });
});

describe('the licence of a native library', () => {
  it.each([
    'The Apache Software License, Version 2.0',
    'Apache License, Version 2.0',
    'Apache License Version 2.0',
    'Apache-2.0',
    'Apache 2.0',
    'Apache-2',
    'APACHE-2',
    'ASL, version 2',
    'The Apache License, Version 2.0',
  ])('reads "%s" as Apache-2.0', (name) => {
    expect(licenceOfModule(module('g', 'a', [{ name }]))).toBe('Apache-2.0');
  });

  it('reads the MIT and BSD licences by their names and addresses', () => {
    expect(licenceOfModule(module('g', 'a', [mit]))).toBe('MIT');
    expect(licenceOfModule(module('g', 'a', [{ name: 'The MIT License' }]))).toBe('MIT');
    expect(licenceOfModule(module('g', 'a', [{ name: 'MIT license' }]))).toBe('MIT');
    expect(
      licenceOfModule(
        module('g', 'a', [{ name: 'Custom', url: 'https://opensource.org/licenses/MIT' }]),
      ),
    ).toBe('MIT');
    expect(
      licenceOfModule(
        module('g', 'a', [{ name: 'Custom', url: 'https://opensource.org/license/mit' }]),
      ),
    ).toBe('MIT');
    expect(licenceOfModule(module('g', 'a', [{ name: 'New BSD License' }]))).toBe('BSD-3-Clause');
    expect(licenceOfModule(module('g', 'a', [{ name: 'BSD 2-Clause License' }]))).toBe(
      'BSD-2-Clause',
    );
  });

  it("reads Google's licence of Play services by its name and address (D-182)", () => {
    const android = 'LicenseRef-Android-SDK-License';
    expect(
      licenceOfModule(
        module('com.google.android.gms', 'play-services-base', [
          {
            name: 'Android Software Development Kit License',
            url: 'https://developer.android.com/studio/terms.html',
          },
        ]),
      ),
    ).toBe(android);
    expect(
      licenceOfModule(
        module('g', 'a', [
          { name: 'SDK terms', url: 'https://developer.android.com/studio/terms' },
        ]),
      ),
    ).toBe(android);
  });

  it('joins several licences with OR, as Maven lets the user choose', () => {
    expect(licenceOfModule(module('g', 'a', [apache, mit]))).toBe('Apache-2.0 OR MIT');
    expect(licenceOfModule(module('g', 'a', [apache, { name: 'Apache 2.0' }]))).toBe('Apache-2.0');
  });

  it('marks a licence that it does not know, and a module without one', () => {
    expect(licenceOfModule(module('g', 'a', [{ name: 'GNU General Public License v2' }]))).toBe(
      'UNKNOWN (GNU General Public License v2)',
    );
    expect(licenceOfModule(module('g', 'a', [{ name: 'BSD License' }]))).toBe(
      'UNKNOWN (BSD License)',
    );
    expect(licenceOfModule(module('g', 'a', []))).toBe('UNKNOWN');
  });
});

describe('the sources of the licence texts', () => {
  it('reads texts by licence, and texts and licences by group', () => {
    expect(
      parseNativeTextSources({
        byLicence: { 'Apache-2.0': 'licence-texts/apache-2.0.txt' },
        byGroup: {
          'com.facebook.react': { fromPackage: 'react-native' },
          'com.facebook.fresco': { fromFile: 'licence-texts/fresco.txt' },
          'com.parse.bolts': { licence: 'BSD-3-Clause' },
        },
      }),
    ).toEqual({
      byLicence: { 'Apache-2.0': 'licence-texts/apache-2.0.txt' },
      byGroup: {
        'com.facebook.react': { fromPackage: 'react-native' },
        'com.facebook.fresco': { fromFile: 'licence-texts/fresco.txt' },
        'com.parse.bolts': { licence: 'BSD-3-Clause' },
      },
    });
  });

  it('rejects a group with nothing, two texts or an unknown field', () => {
    const group = (source: unknown) => () =>
      parseNativeTextSources({ byLicence: {}, byGroup: { g: source } });
    expect(group({})).toThrow(/byGroup\.g/);
    expect(group({ fromPackage: 'a', fromFile: 'b' })).toThrow(/byGroup\.g/);
    expect(group({ fromPackage: 'a', other: 'b' })).toThrow(/byGroup\.g/);
    expect(group({ licence: '' })).toThrow(/byGroup\.g/);
    expect(() => parseNativeTextSources({ byLicence: [] })).toThrow(/"byLicence"/);
  });
});

describe('the native notices', () => {
  const sources: NativeTextSources = {
    byLicence: { 'Apache-2.0': 'licence-texts/apache-2.0.txt' },
    byGroup: { 'com.facebook.react': { fromPackage: 'react-native' } },
  };
  const read = {
    packageText: (name: string) =>
      name === 'react-native'
        ? 'MIT License\r\n\r\nCopyright (c) Meta Platforms, Inc.\r\n'
        : undefined,
    file: (file: string) => {
      if (file === 'licence-texts/apache-2.0.txt') return apacheText;
      throw new Error(`unexpected file ${file}`);
    },
  };

  it('gives each library the text of its group, or the standard text of its licence, and keeps each text once', () => {
    const { notices, problems, unused } = buildNativeNotices(
      [
        module('com.facebook.react', 'react-android', [mit], '0.85.0'),
        module('androidx.core', 'core', [apache], '1.13.1'),
        module('com.facebook.react', 'hermes-android', [mit], '0.85.0'),
        module('androidx.annotation', 'annotation', [apache], '1.9.1'),
      ],
      ['react-native@0.85.0'],
      sources,
      read,
    );
    expect(problems).toEqual([]);
    expect(unused).toEqual([]);
    expect(notices).toEqual({
      builtWith: ['react-native@0.85.0'],
      libraries: [
        {
          name: 'androidx.annotation:annotation',
          version: '1.9.1',
          licence: 'Apache-2.0',
          text: 'Apache-2.0',
        },
        {
          name: 'androidx.core:core',
          version: '1.13.1',
          licence: 'Apache-2.0',
          text: 'Apache-2.0',
        },
        {
          name: 'com.facebook.react:hermes-android',
          version: '0.85.0',
          licence: 'MIT',
          text: 'react-native',
        },
        {
          name: 'com.facebook.react:react-android',
          version: '0.85.0',
          licence: 'MIT',
          text: 'react-native',
        },
      ],
      texts: {
        'Apache-2.0': 'Apache License\n  Version 2.0',
        'react-native': 'MIT License\n\nCopyright (c) Meta Platforms, Inc.',
      },
    });
  });

  it('takes the licence files of the artifact before the standard text, and shows its NOTICE files', () => {
    const { notices, problems } = buildNativeNotices(
      [
        module('org.brotli', 'dec', [mit], '0.1.2', {
          'META-INF/LICENSE': 'Copyright (c) the Brotli Authors.\n\nPermission is hereby granted',
        }),
        module('commons-codec', 'commons-codec', [apache], '1.10', {
          'META-INF/LICENSE.txt': '\n Apache License\r\n Version 2.0\r\n',
          'META-INF/NOTICE.txt': 'Apache Commons Codec\nCopyright 2002-2014',
        }),
        module('com.squareup.okhttp3', 'okhttp', [apache], '4.9.2', {
          'okhttp3/internal/publicsuffix/NOTICE': 'Note that publicsuffixes.gz is under MPL 2.0',
        }),
        module('com.squareup.okhttp3', 'okhttp-urlconnection', [apache], '4.9.2', {
          'classes.jar!/okhttp3/internal/publicsuffix/NOTICE':
            'Note that publicsuffixes.gz\nis under MPL 2.0\n',
        }),
      ],
      [],
      sources,
      read,
    );
    expect(problems).toEqual([]);
    expect(notices.libraries).toEqual([
      {
        name: 'com.squareup.okhttp3:okhttp',
        version: '4.9.2',
        licence: 'Apache-2.0',
        text: 'Apache-2.0',
        notice: 'com.squareup.okhttp3:okhttp NOTICE',
      },
      {
        name: 'com.squareup.okhttp3:okhttp-urlconnection',
        version: '4.9.2',
        licence: 'Apache-2.0',
        text: 'Apache-2.0',
        notice: 'com.squareup.okhttp3:okhttp NOTICE',
      },
      {
        name: 'commons-codec:commons-codec',
        version: '1.10',
        licence: 'Apache-2.0',
        text: 'Apache-2.0',
        notice: 'commons-codec:commons-codec NOTICE',
      },
      {
        name: 'org.brotli:dec',
        version: '0.1.2',
        licence: 'MIT',
        text: 'org.brotli:dec',
      },
    ]);
    expect(notices.texts).toEqual({
      'Apache-2.0': 'Apache License\n  Version 2.0',
      'com.squareup.okhttp3:okhttp NOTICE': 'Note that publicsuffixes.gz is under MPL 2.0',
      'commons-codec:commons-codec NOTICE': 'Apache Commons Codec\nCopyright 2002-2014',
      'org.brotli:dec': 'Copyright (c) the Brotli Authors.\n\nPermission is hereby granted',
    });
  });

  it('joins the different licence files of one artifact, and lets a group name the licence', () => {
    const { notices } = buildNativeNotices(
      [
        module('com.parse.bolts', 'bolts-tasks', [{ name: 'BSD License' }], '1.4.0', {
          LICENSE: 'BSD License\n\nCopyright (c) Facebook',
          'classes.jar!/META-INF/LICENSE': 'BSD License\nCopyright (c) Facebook',
          'third_party/LICENSE-zlib': 'zlib licence',
        }),
      ],
      [],
      { byLicence: {}, byGroup: { 'com.parse.bolts': { licence: 'BSD-3-Clause' } } },
      read,
    );
    expect(notices.libraries).toEqual([
      {
        name: 'com.parse.bolts:bolts-tasks',
        version: '1.4.0',
        licence: 'BSD-3-Clause',
        text: 'com.parse.bolts:bolts-tasks',
      },
    ]);
    expect(notices.texts['com.parse.bolts:bolts-tasks']).toBe(
      'BSD License\nCopyright (c) Facebook\n\nzlib licence',
    );
  });

  it('leaves out a licence file that the standard text holds, and adds one that it does not after it', () => {
    const { notices } = buildNativeNotices(
      [
        module('androidx.core', 'core', [apache], '1.18.0', {
          'META-INF/androidx/core/core/LICENSE.txt': 'Apache License',
        }),
        module('com.example', 'bundles-zlib', [apache], '2.0', {
          'META-INF/LICENSE': 'Apache License Version 2.0',
          'META-INF/LICENSE-zlib': 'zlib licence',
        }),
      ],
      [],
      sources,
      read,
    );
    expect(notices.libraries.map(({ name, text }) => [name, text])).toEqual([
      ['androidx.core:core', 'Apache-2.0'],
      ['com.example:bundles-zlib', 'com.example:bundles-zlib'],
    ]);
    expect(notices.texts['com.example:bundles-zlib']).toBe(
      'Apache License\n  Version 2.0\n\nzlib licence',
    );
  });

  it("lets one library of a group take its own text before the group's", () => {
    const { notices, problems, unused } = buildNativeNotices(
      [
        module('androidx.datastore', 'datastore-core', [apache], '1.1.7'),
        module('androidx.datastore', 'datastore-preferences-external-protobuf', [
          { name: 'BSD-3-Clause' },
        ]),
      ],
      [],
      {
        byLicence: sources.byLicence,
        byGroup: {
          'androidx.datastore:datastore-preferences-external-protobuf': {
            fromFile: 'licence-texts/protobuf.txt',
          },
        },
      },
      {
        ...read,
        file: (file: string) => (file === 'licence-texts/protobuf.txt' ? 'BSD text' : apacheText),
      },
    );
    expect(problems).toEqual([]);
    expect(unused).toEqual([]);
    expect(notices.libraries.map(({ name, licence, text }) => [name, licence, text])).toEqual([
      ['androidx.datastore:datastore-core', 'Apache-2.0', 'Apache-2.0'],
      ['androidx.datastore:datastore-preferences-external-protobuf', 'BSD-3-Clause', 'protobuf'],
    ]);
  });

  it('needs a text of the group for a licence that names its copyright holders, such as MIT', () => {
    const { notices, problems } = buildNativeNotices(
      [module('com.squareup', 'thing', [mit], '2.0.0')],
      [],
      sources,
      read,
    );
    expect(notices.libraries).toEqual([]);
    expect(problems).toEqual([
      "com.squareup:thing:2.0.0 (MIT) has no licence file; add the source of its group's licence text to tools/deps/native-licence-texts.json",
    ]);
  });

  it('reports a group whose package does not ship with a licence file, and the sources that no library needs', () => {
    const { problems, unused } = buildNativeNotices(
      [module('com.facebook.react', 'react-android', [mit])],
      [],
      {
        byLicence: { 'Apache-2.0': 'licence-texts/apache-2.0.txt', MIT: 'licence-texts/mit.txt' },
        byGroup: {
          'com.facebook.react': { fromPackage: 'other' },
          'org.gone': { fromFile: 'c.txt' },
        },
      },
      {
        ...read,
        file: (file) => (file === 'licence-texts/mit.txt' ? 'MIT text' : read.file(file)),
      },
    );
    expect(problems).toEqual([
      'com.facebook.react:react-android:1.0.0 takes its licence text from other, which does not ship with a licence file',
    ]);
    expect(unused).toEqual(['Apache-2.0', 'MIT', 'org.gone']);
  });

  it('writes and reads the file of the app the same way', () => {
    const { notices } = buildNativeNotices(
      [
        module('androidx.core', 'core', [apache], '1.13.1'),
        module('commons-io', 'commons-io', [apache], '1.4', { 'META-INF/NOTICE.txt': 'Notice' }),
      ],
      ['expo@58.0.0'],
      sources,
      read,
    );
    const text = formatNativeNotices(notices);
    expect(text.endsWith('}\n')).toBe(true);
    expect(parseNativeNotices(JSON.parse(text))).toEqual(notices);
    expect(() => parseNativeNotices({ libraries: [] })).toThrow(/needs "builtWith"/);
    expect(() =>
      parseNativeNotices({
        builtWith: [],
        texts: {},
        libraries: [{ name: 'a', version: '1', licence: 'MIT', text: 'a', notice: 2 }],
      }),
    ).toThrow(/native library 0/);
  });
});

describe('the npm packages that the native libraries are listed from', () => {
  it('names the packages with native code, by name and version', () => {
    const found = (
      name: string,
      version: string,
      delivery: FoundPackage['delivery'],
    ): FoundPackage => ({
      name,
      version,
      licence: 'MIT',
      delivery,
      folder: `/node_modules/${name}`,
    });
    expect(
      nativePackagesOf([
        found('react', '19.2.0', ['JavaScript bundle']),
        found('react-native', '0.85.0', ['JavaScript bundle', 'native code']),
        found('expo-updates', '58.0.23', ['native code']),
      ]),
    ).toEqual(['expo-updates@58.0.23', 'react-native@0.85.0']);
  });
});
