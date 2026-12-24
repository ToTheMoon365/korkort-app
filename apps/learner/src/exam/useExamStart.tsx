import { assembleExam, examShortfalls, lastMet } from '@teoriproffs/core';
import {
  answerEvents,
  ongoingExam,
  questionOutcomes,
  startExam,
  submittedExams,
  type Database,
  type InstalledRelease,
} from '@teoriproffs/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';

import { useExplainLock } from '../access/LockProvider';
import { useOffer, useWithoutAccount } from '../access/useAccess';
import { learnerAnswers } from '../newLearner/answers';
import { useStore } from '../store/StoreProvider';

import { examOfferOf, examQuestionsOf, timeLimitsOf, type ExamOffer } from './examOffer';
import { examsOf } from './exams';
import { ExamStartSheet } from './ExamStartSheet';
import { readExamTime, writeExamTime } from './examTime';

/** The random bytes that a UUID version 7 needs. */
const idBytes = 10;

/** What the page that opens the start says in it. */
export interface StartFrom {
  /** Why the plan has an exam now, in place of the text that the start has on Prov (D-170). */
  why?: string;
  /** A note under the ways on, such as which step stands before the exam in the plan. */
  note?: string | undefined;
}

/** When the learner last met each question: as they answered it, or as they left it without an answer in an exam (SWR-APP-297). */
function metQuestions(db: Database, packageId: string): Map<string, number> {
  const leftOpen = submittedExams(db, packageId).flatMap((exam) =>
    [...(questionOutcomes(db, exam.id) ?? [])].flatMap(([questionId, outcome]) =>
      outcome === 'no answer' ? [{ questionId, at: exam.submittedAt }] : [],
    ),
  );
  return lastMet(answerEvents(db, packageId), leftOpen);
}

interface OpenStart extends StartFrom {
  exam: ExamOffer;
  /** Whether the package has enough questions for the exam. */
  ready: boolean;
  /** Whether the sheet is open, or going out. */
  open: boolean;
}

/**
 * The one start of every exam (S11, SWR-APP-246): the same sheet over Prov,
 * Övning, Din plan and Home, with what the exam is and the choice of time
 * (SWR-APP-022), which the app remembers. Starta provet assembles the exam
 * after the format of the package, or of its free tier without access
 * (SWR-APP-012, SWR-APP-096), from the questions that the learner has not met
 * as far as they last (SWR-APP-297), and shows it over the page where it
 * began. An exam in progress opens at once instead, because the app holds one
 * at a time. The free exam has the same questions every time, so once the
 * learner has taken it, a popup says so first, with the way to the whole one
 * (SWR-APP-264).
 */
export function useExamStart(release: InstalledRelease): {
  open: (from?: StartFrom) => void;
  /** The sheet, which the page shows over itself. */
  sheet: ReactNode;
} {
  const db = useStore();
  const router = useRouter();
  const offer = useOffer();
  const withoutAccount = useWithoutAccount();
  const explainLock = useExplainLock();
  const [shown, setShown] = useState<OpenStart>();
  // The place of the chosen time among the times of the exam.
  const [time, setTime] = useState(0);

  function open(from: StartFrom = {}) {
    const ongoing = ongoingExam(db);
    if (ongoing !== undefined) {
      router.push({ pathname: '/exam/session', params: { id: ongoing.id } });
      return;
    }
    const exam = examOfferOf(release, offer);
    if (exam.free && examsOf(db, release.package, true).length > 0) {
      explainLock({
        what: 'examUsedUp',
        target: { pathname: '/exam' },
        again: () => {
          show(exam, from);
        },
      });
      return;
    }
    show(exam, from);
  }

  function show(exam: ExamOffer, from: StartFrom) {
    setTime(readExamTime(learnerAnswers.get().account, timeLimitsOf(exam).length));
    setShown({
      ...from,
      exam,
      ready: examShortfalls(examQuestionsOf(db, release, exam), exam.format).length === 0,
      open: true,
    });
  }

  function start({ exam }: OpenStart) {
    const started = startExam(
      db,
      {
        package: release.package,
        assembled: assembleExam(
          examQuestionsOf(db, release, exam),
          exam.format,
          Math.random,
          metQuestions(db, release.package),
        ),
        timeLimitMinutes: timeLimitsOf(exam)[time] ?? exam.format.timeLimitMinutes,
        free: exam.free,
        withoutAccount,
      },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    // The sheet goes at once, as the exam comes in.
    setShown(undefined);
    router.push({ pathname: '/exam/session', params: { id: started.id } });
  }

  return {
    open,
    sheet:
      shown === undefined ? null : (
        <ExamStartSheet
          open={shown.open}
          exam={shown.exam}
          areas={release.definition.testAreas.length}
          ready={shown.ready}
          why={shown.why}
          note={shown.note}
          time={time}
          onTime={(place) => {
            setTime(place);
            writeExamTime(learnerAnswers.get().account, place);
          }}
          onStart={() => {
            start(shown);
          }}
          onClose={() => {
            setShown({ ...shown, open: false });
          }}
        />
      ),
  };
}
