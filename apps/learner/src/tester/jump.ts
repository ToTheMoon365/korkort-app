// How a tester puts the account at another moment of a learner's way (S50,
// SWR-APP-339): the account gets a new store with the study of a learner who
// is made up (madeUpStudy.ts), in every package of the build, and the app
// shows it at once. The store that it had goes at the next start of the app,
// and no other account's store is touched (SWR-APP-341). A jump keeps the
// free version or the bought account, and takes back every other change, such
// as the day. No release contains this file.
import { installedPackages, installedRelease, type Database } from '@teoriproffs/local-store';
import { DevSettings } from 'react-native';

import { freeVersionTold } from '../access/freeVersionTold';
import { clearSession } from '../account/session';
import { rememberLesson } from '../book/lastLesson';
import { dateOf, localDay } from '../dates';
import { learnerAnswers } from '../newLearner/answers';
import { keepPlan } from '../plan/keptPlan';
import { learnerStorage } from '../store/learnerStorage';
import { deleteStoresFromDevice, openStore, useShowStore, useStore } from '../store/StoreProvider';
import { forgetOwnersOf, rememberStore, replaceStoreOf, storesOfNobody } from '../store/stores';
import { noteBehindPages } from '../sync/changes';
import { tourStore } from '../welcome/tourStore';

import { changes } from './changes';
import { phoneToday } from './clock';
import { giveAccount } from './giveAccount';
import { daysToTest, madeUpStudy, provklarFrom, studyContentOf } from './madeUpStudy';
import type { Moment } from './moments';
import { backToToday, entitlementsOf } from './testAccounts';
import { useTesterAddress } from './tester';
import { forgetAccount } from './testServer';
import { writeStudy } from './writeStudy';

/** What the learner has done in each package on the device after so many days. */
function studiesIn(db: Database, days: number) {
  return installedPackages(db).flatMap((id) => {
    const release = installedRelease(db, id);
    if (release === undefined) return [];
    const content = studyContentOf(db, release);
    return [{ content, study: madeUpStudy(content, days, phoneToday()) }];
  });
}

/** The day so many days after another, or before it with a number below 0. */
function dayAfter(day: string, days: number): string {
  const date = localDay(day);
  date.setDate(date.getDate() + days);
  return dateOf(date);
}

/** The way to put the account of the tester at a moment, which the app shows once it is there. */
export function useJump(): (moment: Moment) => Promise<void> {
  const email = useTesterAddress();
  const db = useStore();
  const showStore = useShowStore();
  return async ({ id, days }) => {
    if (days === undefined) {
      await startOver(email);
      return;
    }
    const studies = studiesIn(db, days);
    const { name, picture } = learnerAnswers.get();
    const store = await replaceStoreOf(email, email);
    backToToday(email);

    // The small choices from here on are those of the new study, which begins today on the phone.
    rememberStore(store);
    learnerAnswers.begin(email);
    changes.set({ moment: id });
    learnerAnswers.set({
      name: name === '' ? 'Testare' : name,
      picture: name === '' && picture === '' ? 'beard' : picture,
      licence: 'B',
      level: 'begun',
      test: dayAfter(phoneToday(), daysToTest - days),
    });
    const next = openStore(store);
    giveAccount(next, email, entitlementsOf(email, Date.now()));
    for (const { content, study } of studies) {
      writeStudy(next, content, study);
      const last = study.checks.at(-1);
      if (last !== undefined) rememberLesson(content.package, last.moment);
    }
    if (days > 0) {
      // What such a learner has seen once does not come again.
      freeVersionTold.note('signed out');
      freeVersionTold.note('none');
      keepPlan({
        account: email,
        order: undefined,
        goal: undefined,
        provklarSince: days < provklarFrom ? '' : dayAfter(phoneToday(), provklarFrom - days),
        firstResult: true,
      });
    }
    showStore(store);
    noteBehindPages();
  };
}

/** Starts the app as on a new phone, for the tester alone: the other accounts find their study when they sign in. */
async function startOver(email: string): Promise<void> {
  await clearSession();
  const store = await replaceStoreOf(email);
  backToToday(email);
  forgetAccount(email);
  rememberStore(store);
  tourStore.reset();
  DevSettings.reload();
}

/** Deletes the stores that jumps have replaced, at a start of the app. */
export async function deleteReplacedStores(): Promise<void> {
  const replaced = await storesOfNobody();
  if (replaced.length === 0) return;
  deleteStoresFromDevice(replaced);
  replaced.forEach(learnerStorage.forget);
  await forgetOwnersOf(replaced);
}
