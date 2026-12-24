// The answers of a new learner's first questions (S31) as the sync carries
// them between the account's devices (SWR-APP-154, SWR-API-106): the chosen
// name, the picture, the licence package, the level and the planned test
// date, with the time of their last change. The API refuses values that it
// does not know, and the app keeps only the values that this version knows.
import type { SettingsSnapshot } from '@teoriproffs/local-store';

import {
  dayPattern,
  learnerAnswers,
  levels,
  licences,
  nameMaxLength,
  type LearnerAnswers,
} from '../newLearner/answers';
import { avatars } from '../newLearner/avatars';

/** Whether the answers on the phone are those of the signed-in account. */
function ofAccount(answers: LearnerAnswers, email: string): boolean {
  return answers.account.toLowerCase() === email.toLowerCase();
}

/**
 * The answers to send for the signed-in account, or null when the phone
 * holds none of its changes. An answer not given goes as null.
 */
export function localProfile(email: string): SettingsSnapshot | null {
  const answers = learnerAnswers.get();
  const changedAt = learnerAnswers.changedAt();
  if (changedAt === null || !ofAccount(answers, email)) return null;
  const name = answers.name.trim();
  return {
    values: {
      name: name === '' ? null : name.slice(0, nameMaxLength),
      picture: answers.picture === '' ? null : answers.picture,
      licence: answers.licence === '' ? null : answers.licence,
      level: answers.level === '' ? null : answers.level,
      testDate: answers.test === '' ? null : answers.test,
    },
    changedAt,
  };
}

/**
 * Takes the answers that the account got from another phone, in place of
 * those on this phone, keeping only the values that this version knows.
 */
export function takeProfile(snapshot: SettingsSnapshot, email: string): void {
  const { name, picture, licence, level, testDate } = snapshot.values;
  learnerAnswers.adopt(
    {
      account: email,
      name: typeof name === 'string' ? name.slice(0, nameMaxLength) : '',
      picture: avatars.find(({ id }) => id === picture)?.id ?? '',
      licence: licences.find((known) => known === licence) ?? '',
      level: levels.find((known) => known === level) ?? '',
      test: typeof testDate === 'string' && dayPattern.test(testDate) ? testDate : '',
    },
    snapshot.changedAt,
  );
}
