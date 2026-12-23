import { describe, expect, it } from '@jest/globals';

import { allowedApiUrl } from './config';

describe('the address of the API (SWR-APP-139)', () => {
  it('TC-APP-105: takes an https address in every build', () => {
    for (const development of [false, true]) {
      expect(allowedApiUrl('https://api.teoriproffs.se', development)).toBe(
        'https://api.teoriproffs.se',
      );
      expect(allowedApiUrl('HTTPS://api.teoriproffs.se/', development)).toBe(
        'HTTPS://api.teoriproffs.se/',
      );
    }
  });

  it('TC-APP-105: takes an http address only in a development build', () => {
    expect(allowedApiUrl('http://api.teoriproffs.se', false)).toBeUndefined();
    expect(allowedApiUrl('http://192.168.1.20:8080', false)).toBeUndefined();
    expect(allowedApiUrl('http://192.168.1.20:8080', true)).toBe('http://192.168.1.20:8080');
  });

  it('takes no address without a host or with another scheme', () => {
    for (const address of [
      '',
      'api.teoriproffs.se',
      'https://',
      'http://',
      'ftp://api.teoriproffs.se',
    ]) {
      expect(allowedApiUrl(address, true)).toBeUndefined();
    }
  });
});
