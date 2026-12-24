import { describe, expect, it } from '@jest/globals';
import type { ExpoConfig } from 'expo/config';

import { appConfig } from '../../app.config';

const base: ExpoConfig = {
  name: 'Teoriproffs',
  slug: 'teoriproffs',
  extra: { supportsRTL: false },
};
const controller = {
  EXPO_PUBLIC_CONTROLLER_NAME: 'Controller',
  EXPO_PUBLIC_CONTROLLER_EMAIL: 'controller@example.org',
};

describe('the updates over the air (SWR-APP-136, SWR-APP-143)', () => {
  it('loads no updates and has no account without the address of the API', () => {
    const config = appConfig(base, {});
    expect(config.updates).toEqual({ enabled: false });
    expect(config.extra).toEqual({ supportsRTL: false });
  });

  it('loads the updates from the API over https, and never on its own', () => {
    const config = appConfig(base, {
      TEORIPROFFS_API_URL: 'https://api.example.org/',
      ...controller,
    });
    expect(config.extra).toEqual({ supportsRTL: false, apiUrl: 'https://api.example.org' });
    expect(config.updates).toEqual({
      enabled: true,
      url: 'https://api.example.org/api/updates/manifest',
      checkAutomatically: 'NEVER',
      codeSigningCertificate: './certs/code-signing-certificate.pem',
      // The key ID and the algorithm of signManifest in tools/admin/updates.ts.
      codeSigningMetadata: { keyid: 'main', alg: 'rsa-v1_5-sha256' },
    });
  });

  it('loads no updates from an API over http, which only a development build uses', () => {
    const config = appConfig(base, { TEORIPROFFS_API_URL: 'http://192.168.1.20:8080' });
    expect(config.updates).toEqual({ enabled: false });
    expect(config.extra).toEqual({ supportsRTL: false, apiUrl: 'http://192.168.1.20:8080' });
  });

  it('refuses a build with EAS that could never receive an update', () => {
    for (const address of [undefined, '', 'http://api.example.org']) {
      expect(() =>
        appConfig(base, {
          EAS_BUILD_PROFILE: 'preview',
          TEORIPROFFS_API_URL: address,
          ...controller,
        }),
      ).toThrow('TEORIPROFFS_API_URL');
    }
    expect(
      appConfig(base, {
        EAS_BUILD_PROFILE: 'preview',
        TEORIPROFFS_API_URL: 'https://api.example.org',
        ...controller,
      }).updates?.enabled,
    ).toBe(true);
  });

  it('refuses an app on the real API whose privacy notice would not name the controller', () => {
    const address = { TEORIPROFFS_API_URL: 'https://api.example.org' };
    expect(() => appConfig(base, address)).toThrow('EXPO_PUBLIC_CONTROLLER_NAME');
    expect(() =>
      appConfig(base, { ...address, ...controller, EXPO_PUBLIC_CONTROLLER_EMAIL: ' ' }),
    ).toThrow('EXPO_PUBLIC_CONTROLLER_EMAIL');
  });
});
