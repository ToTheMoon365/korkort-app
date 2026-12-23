// The two sheets of an exam in progress (S12, S13, D-184), with Prov's
// drawing. The close button never ends the exam at once: its sheet says what
// leaving does, and the way on stands first. Lämna in provet asks before it
// submits, and says how many questions count as wrong without an answer.
import { useTranslation } from 'react-i18next';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Sheet } from '../design/Sheet';

import { ExamArt } from './ExamArt';

interface ExamSheetProps {
  open: boolean;
  /** Goes on with the exam. */
  onClose: () => void;
}

/** Whether the learner wants to end the exam without a result (SWR-APP-249). */
export function LeaveSheet({
  open,
  onClose,
  onLeave,
}: ExamSheetProps & {
  onLeave: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('exam.during.leaveTitle')}
      art={<ExamArt />}
      action={{ label: t('exam.continue'), onPress: onClose, testID: 'stay-in-exam' }}
      quiet={{ label: t('exam.during.leave'), onPress: onLeave, testID: 'leave-exam' }}
      testID="leave-sheet"
    >
      <AppText style={{ marginTop: 6 * fit }}>{t('exam.during.leaveText')}</AppText>
    </Sheet>
  );
}

/** Whether the learner wants to submit the exam, with the questions left and the time left. */
export function SubmitSheet({
  open,
  onClose,
  onSubmit,
  left,
  remainingMs,
}: ExamSheetProps & {
  onSubmit: () => void;
  /** The number of questions without an answer. */
  left: number;
  remainingMs: number;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const minutes = Math.floor(remainingMs / 60_000);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('exam.confirmTitle')}
      art={<ExamArt />}
      action={{ label: t('exam.confirm'), onPress: onSubmit, testID: 'confirm-submit' }}
      quiet={{ label: t('exam.continue'), onPress: onClose, testID: 'back-to-overview' }}
      testID="submit-sheet"
    >
      <AppText style={{ marginTop: 6 * fit }} testID="submit-sheet-text">
        {`${left === 0 ? t('exam.allAnswered') : t('exam.during.submitOpen', { count: left })}\n${
          minutes === 0
            ? t('exam.during.lastMinute')
            : t('exam.during.minutesLeft', { count: minutes })
        }`}
      </AppText>
    </Sheet>
  );
}
