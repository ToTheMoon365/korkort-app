import {
  answerEvents,
  ongoingExam,
  publishedQuestions,
  submittedExamIds,
  submitExam,
  type Database,
  type InstalledRelease,
} from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Access } from '../access/access';
import { useAccess } from '../access/useAccess';
import { usePackageName } from '../content/packageNames';
import { HomeView } from '../home/HomeView';
import type { ReadinessFacts } from '../home/ReadinessPanel';
import { WelcomeView } from '../home/WelcomeView';
import { useStudyPackage } from '../practice/useStudyPackage';
import { progressSummary } from '../progress/summary';
import { useStore } from '../store/StoreProvider';
import { useSyncRevision } from '../sync/SyncProvider';
import { UpdateNotice } from '../updates/UpdateNotice';

/**
 * The home screen (S01): the welcome sign while nobody is signed in, and
 * otherwise the home of the study.
 */
export function StartScreen() {
  const router = useRouter();
  const db = useStore();
  const release = useStudyPackage();
  const access = useAccess();
  // A sync that brings answers from another device shows them at once (WP-026).
  const revision = useSyncRevision();

  // An exam in progress when the app starts continues at once, with the
  // answers given and the time left (SWR-APP-018). One whose time ran out
  // while the app was closed is submitted with the answers given, and the
  // learner sees its result (SWR-APP-017).
  const [examAtStart] = useState(() => ongoingExam(db));
  useEffect(() => {
    if (examAtStart === undefined) return;
    const { id, endsAt } = examAtStart;
    const now = Date.now();
    if (now < endsAt) {
      router.push({ pathname: '/exam/session', params: { id } });
      return;
    }
    if (ongoingExam(db)?.id === id) submitExam(db, id, { now, randomBytes: getRandomBytes });
    router.push({ pathname: '/exam/result', params: { id } });
  }, [db, examAtStart, router]);

  if (access === 'signed out') return <WelcomeView notice={<UpdateNotice />} />;
  return <Home key={revision} release={release} access={access} />;
}

function Home({ release, access }: { release: InstalledRelease | undefined; access: Access }) {
  const db = useStore();
  const packageName = usePackageName();
  const [readiness, setReadiness] = useState(() => readinessOf(db, release));
  // The learner answers on other screens, so the readiness is read again
  // each time the home screen comes back into view.
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (seen.current) setReadiness(readinessOf(db, release));
      seen.current = true;
    }, [db, release]),
  );
  return (
    <HomeView
      packageName={release === undefined ? undefined : packageName(release.package)}
      readiness={readiness}
      access={access}
      notice={<UpdateNotice />}
    />
  );
}

/** The learner's readiness in the package, from the data on the device (SWR-APP-031, SWR-APP-033). */
function readinessOf(db: Database, release: InstalledRelease | undefined): ReadinessFacts {
  if (release === undefined) return { answered: 0, needed: 0, probability: undefined };
  const { data, readiness } = progressSummary({
    questions: publishedQuestions(db, release.package),
    events: answerEvents(db, release.package),
    examSessionIds: submittedExamIds(db, release.package),
    format: release.definition.examFormat,
    now: Date.now(),
  });
  return { answered: data.answered, needed: data.needed, probability: readiness?.probability };
}
