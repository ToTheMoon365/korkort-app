// The answers of the first questions as the sync carries them (WP-134).
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { moveLearner } from '../account/moveLearner';
import { readExamTime, writeExamTime } from '../exam/examTime';
import { learnerAnswers } from '../newLearner/answers';
import { keepPlan, readKeptPlan } from '../plan/keptPlan';

import { onChange } from './changes';
import { localProfile, takeProfile } from './profile';

const email = 'amina@exempel.se';

beforeEach(() => {
  learnerAnswers.begin(email);
});

describe('the answers of the first questions in the sync (SWR-APP-154)', () => {
  it('sends nothing before the account has given an answer on the phone', () => {
    expect(learnerAnswers.changedAt()).toBeNull();
    expect(localProfile(email)).toBeNull();
  });

  it('sends every answer with the time of the last change, and an answer not given as null', () => {
    const changes = jest.fn();
    const stop = onChange(changes);
    jest.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    learnerAnswers.set({ name: ' Amina ', level: 'some' });
    stop();
    jest.restoreAllMocks();

    expect(changes).toHaveBeenCalledTimes(1);
    expect(localProfile('Amina@Exempel.se')).toEqual({
      values: { name: 'Amina', picture: null, licence: null, level: 'some', testDate: null },
      changedAt: 1_800_000_000_000,
    });
  });

  it("never sends another account's answers", () => {
    learnerAnswers.set({ name: 'Amina' });
    expect(localProfile('haidar@exempel.se')).toBeNull();
  });

  it('takes the answers from another phone with their time, keeping only known values', () => {
    learnerAnswers.begin('haidar@exempel.se');
    learnerAnswers.set({ name: 'Haidar' });

    takeProfile(
      {
        values: {
          name: 'Amina',
          picture: 'scarf',
          licence: 'B',
          level: 'expert',
          testDate: '2027-03-14',
        },
        changedAt: 1_800_000_000_000,
      },
      email,
    );

    expect(learnerAnswers.get()).toEqual({
      account: email,
      name: 'Amina',
      picture: 'scarf',
      licence: 'B',
      level: '',
      test: '2027-03-14',
    });
    expect(learnerAnswers.changedAt()).toBe(1_800_000_000_000);
    expect(localProfile(email)?.changedAt).toBe(1_800_000_000_000);
  });

  it('goes on with the answers, the plan and the time for the exam at the new address of the account (SWR-APP-088)', () => {
    const to = 'amina@example.org';
    learnerAnswers.set({ name: 'Amina', test: '2027-03-14' });
    const before = localProfile(email);
    const plan = {
      account: email,
      order: undefined,
      goal: undefined,
      provklarSince: '2026-12-22',
      firstResult: true,
    };
    keepPlan(plan);
    writeExamTime(email, 2);

    moveLearner(email, to);

    expect(before).not.toBeNull();
    expect(localProfile(to)).toEqual(before);
    expect(readKeptPlan(to)).toEqual({ ...plan, account: to });
    expect(readExamTime(to, 3)).toBe(2);
    learnerAnswers.set({ level: 'soon' });
    expect(localProfile(to)?.values).toMatchObject({ name: 'Amina', level: 'soon' });
  });

  it('gives the answers from before the sign-in to the account, whose own answers win', () => {
    learnerAnswers.begin('');
    learnerAnswers.set({ test: '2027-03-14' });

    moveLearner('', email);
    expect(learnerAnswers.get()).toMatchObject({ account: email, test: '2027-03-14' });
    // Without a time of their own they are not sent, so nothing of the account's is overwritten.
    expect(localProfile(email)).toBeNull();
    // What the learner changes from then on goes with the sync.
    learnerAnswers.set({ level: 'some' });
    expect(localProfile(email)?.values).toMatchObject({ level: 'some', testDate: '2027-03-14' });
  });

  it('TC-APP-264 asks for a whole exam once the level has become "test soon" on another phone (SWR-APP-319)', () => {
    const from = (level: string, changedAt: number) => {
      takeProfile(
        { values: { name: null, picture: null, licence: null, level, testDate: null }, changedAt },
        email,
      );
    };
    // A phone that has no answers yet cannot tell when the level was chosen.
    from('soon', 1_800_000_000_000);
    expect(learnerAnswers.examAskedAt()).toBeUndefined();

    from('some', 1_800_000_001_000);
    from('soon', 1_800_000_002_000);
    expect(learnerAnswers.examAskedAt()).toBe(1_800_000_002_000);
    // Another change there keeps the time of the level's change.
    from('soon', 1_800_000_003_000);
    expect(learnerAnswers.examAskedAt()).toBe(1_800_000_002_000);
    from('begun', 1_800_000_004_000);
    expect(learnerAnswers.examAskedAt()).toBeUndefined();
  });
});
