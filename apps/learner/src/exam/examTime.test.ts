import { beforeEach, describe, expect, it } from '@jest/globals';
import Storage from 'expo-sqlite/kv-store';

import { readExamTime, writeExamTime } from './examTime';

beforeEach(() => {
  Storage.clearSync();
});

describe('the chosen time of an exam (SWR-APP-022)', () => {
  it('is the normal time until the learner chooses another, which the next exam keeps', () => {
    expect(readExamTime('elin@example.com', 3)).toBe(0);
    writeExamTime('elin@example.com', 2);
    expect(readExamTime('elin@example.com', 3)).toBe(2);
    writeExamTime('elin@example.com', 0);
    expect(readExamTime('elin@example.com', 3)).toBe(0);
  });

  it('never shows for another learner on the same phone', () => {
    writeExamTime('elin@example.com', 1);
    expect(readExamTime('amina@example.com', 3)).toBe(0);
    expect(readExamTime('', 3)).toBe(0);
  });

  it('is the normal time for an exam without that time, and after a text that the app cannot read', () => {
    writeExamTime('', 2);
    expect(readExamTime('', 2)).toBe(0);
    for (const text of ['2', 'null', '{"account":"","place":"2"}', '{"account":""', '[]']) {
      Storage.setItemSync('examTime', text);
      expect(readExamTime('', 3)).toBe(0);
    }
  });
});
