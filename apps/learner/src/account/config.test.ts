import { describe, expect, it } from '@jest/globals';

import { allowedApiUrl } from './config';

describe('the address of the API (SWR-APP-139)', () => {
  it('TC-APP-105: takes an https address in every build', () => {
    for (const development of [false, true]) {
      expect(allowedApiUrl('https://api.kortklar.se', development)).toBe('https://api.kortklar.se');
      expect(allowedApiUrl('HTTPS://api.kortklar.se/', development)).toBe(
        'HTTPS://api.kortklar.se/',
      );
    }
  });

  it('TC-APP-105: takes an http address only in a development build', () => {
    expect(allowedApiUrl('http://api.kortklar.se', false)).toBeUndefined();
    expect(allowedApiUrl('http://192.168.1.20:8080', false)).toBeUndefined();
    expect(allowedApiUrl('http://192.168.1.20:8080', true)).toBe('http://192.168.1.20:8080');
  });

  it('takes no address without a host or with another scheme', () => {
    for (const address of ['', 'api.kortklar.se', 'https://', 'http://', 'ftp://api.kortklar.se']) {
      expect(allowedApiUrl(address, true)).toBeUndefined();
    }
  });
});
