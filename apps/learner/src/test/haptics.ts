// What the learner feels, in the tests: the names of the haptics that the app
// gave to the phone. On iPhone, a button gives `soft` and a choice `rigid`.
import { jest } from '@jest/globals';

const { mockGiven: given } = jest.requireMock<{ mockGiven: string[] }>('expo-haptics');

/** The haptics since the last call, in the order in which they came. */
export function takeHaptics(): string[] {
  return given.splice(0);
}
