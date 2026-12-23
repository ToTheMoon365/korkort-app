// The popup of an exam that the learner left (C51, D-188). The app follows an
// exam in progress wherever the learner is. When the app opens and the exam
// has time left, it asks whether to go on with it now or later (SWR-APP-258).
// When the time runs out while the learner does something else, or has run
// out while the app was closed, it submits the exam and offers the result
// (SWR-APP-259). It says nothing while the exam's own page is open.
import { ongoingExam, submitExam, type Database, type StoredExam } from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Keyboard, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Fit, useFit } from '../design/fit';
import { examStepHaptic } from '../design/haptics';
import { Sheet } from '../design/Sheet';
import { pageMargin } from '../design/tokens';
import { useWindowTurn } from '../design/windowTurn';
import { useLaunched } from '../launch/LaunchCover';
import { useStore } from '../store/StoreProvider';
import { noteBehindPages, noteChange } from '../sync/changes';

import { ExamArt } from './ExamArt';
import { ExamClock } from './ExamClock';
import { examPageOpen, useExamPageOpen } from './examPages';
import { useTimeLimit } from './timeLeft';

/** How long the popup takes no tap, because one in its first moment was meant for the page under it, in ms. */
const calmMs = 500;

interface LeftExam {
  exam: StoredExam;
  /** Whether its time ran out, after which the app submitted it. */
  over: boolean;
  /** Whether the popup shows or waits for its turn, until the learner has chosen. */
  open: boolean;
}

/** The exam in progress whose page is not open. */
function leftExam(db: Database): StoredExam | undefined {
  const exam = ongoingExam(db);
  return exam === undefined || examPageOpen(exam.id) ? undefined : exam;
}

/** What the popup asks as the app opens. An exam whose time has run out is submitted first. */
function readLeft(db: Database): LeftExam | undefined {
  const exam = leftExam(db);
  return exam === undefined ? undefined : { exam, over: false, open: Date.now() < exam.endsAt };
}

/** Runs `onEnd` when the time of the exam is over, wherever the learner is. */
function TimeLimit({ until, onEnd }: { until: number; onEnd: () => void }) {
  useTimeLimit(until, onEnd);
  return null;
}

export function ExamPrompt() {
  const { t } = useTranslation();
  const router = useRouter();
  const db = useStore();
  const launched = useLaunched();
  const [left, setLeft] = useState(() => readLeft(db));
  // The learner went to the exam or to its result another way.
  const pageOpen = useExamPageOpen(left?.exam.id);
  if (pageOpen && left !== undefined) setLeft(undefined);
  const shown = useWindowTurn(launched && left?.open === true, true);
  const over = left?.over === true;
  const ready = useRef(false);

  useEffect(() => {
    let away = false;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') away = true;
      if (state !== 'active' || !away) return;
      away = false;
      const now = readLeft(db);
      // Without an exam in progress, the popup of one that is over stays.
      if (now !== undefined) setLeft(now);
    });
    return () => {
      subscription.remove();
    };
  }, [db]);

  useEffect(() => {
    if (!shown) return undefined;
    // The learner may be writing, and the keyboard would cover the buttons.
    Keyboard.dismiss();
    const timer = setTimeout(() => {
      ready.current = true;
      // The pages behind it show the exam that is over, now that nothing moves.
      if (over) noteBehindPages();
    }, calmMs);
    return () => {
      clearTimeout(timer);
      ready.current = false;
    };
  }, [shown, over]);

  if (left === undefined) return null;
  const { exam } = left;
  const counts = { answered: Object.keys(exam.answers).length, total: exam.questionIds.length };

  function handIn() {
    const now = Date.now();
    const ended = leftExam(db);
    if (ended === undefined || now < ended.endsAt) {
      setLeft(undefined);
      return;
    }
    setLeft({
      exam: submitExam(db, ended.id, { now, randomBytes: getRandomBytes }),
      over: true,
      open: true,
    });
    noteChange();
  }

  function close() {
    if (ready.current) setLeft({ exam, over, open: false });
  }

  /** Closes the popup, with the haptic of an exam's buttons. */
  function later() {
    if (!ready.current) return;
    examStepHaptic();
    close();
  }

  /** Goes on with the exam, or to its result. The popup goes at once, as the page comes in. */
  function go() {
    if (!ready.current) return;
    examStepHaptic();
    setLeft(undefined);
    router.push(
      over
        ? { pathname: '/exam/result', params: { id: exam.id, fresh: '1' } }
        : { pathname: '/exam/session', params: { id: exam.id } },
    );
  }

  return (
    <Fit>
      {over ? null : <TimeLimit until={exam.endsAt} onEnd={handIn} />}
      <Sheet
        open={shown}
        onClose={close}
        title={t(over ? 'exam.left.overTitle' : 'exam.left.title')}
        art={<ExamArt />}
        action={{
          label: t(over ? 'exam.left.result' : 'exam.continue'),
          onPress: go,
          testID: 'left-exam-go',
        }}
        quiet={{
          label: t(over ? 'exam.left.close' : 'exam.left.later'),
          onPress: later,
          testID: 'left-exam-later',
        }}
        testID="left-exam"
      >
        {over ? (
          <Text text={t('exam.left.over', counts)} />
        ) : (
          <>
            <Text text={`${t('exam.left.answered', counts)}\n${t('exam.left.runs')}`} />
            <Clock exam={exam} />
          </>
        )}
      </Sheet>
    </Fit>
  );
}

function Text({ text }: { text: string }) {
  const fit = useFit();
  return (
    <AppText style={{ marginTop: 6 * fit }} testID="left-exam-text">
      {text}
    </AppText>
  );
}

/** The exam's own clock, as wide as the text of the popup. */
function Clock({ exam }: { exam: StoredExam }) {
  const fit = useFit();
  return (
    <View style={{ marginHorizontal: -pageMargin * fit, marginTop: 16 * fit }}>
      <ExamClock startedAt={exam.startedAt} endsAt={exam.endsAt} />
    </View>
  );
}
