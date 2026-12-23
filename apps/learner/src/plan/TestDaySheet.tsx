import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { dateOf } from '../dates';
import { Calendar } from '../design/Calendar';
import { Sheet } from '../design/Sheet';
import { learnerAnswers } from '../newLearner/answers';

/**
 * The day of the real test in the app's calendar (C32, SWR-APP-049), in a
 * sheet over Din plan and over Prov (D-184), the same in both: a tap on a day
 * chooses it at once, Klar closes the sheet, and Ta bort provdagen takes the
 * day away, for a test that is moved or not booked yet.
 */
export function TestDaySheet({
  open,
  onClose,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  /** Called after each change, for what the page reads from the day. */
  onChange?: () => void;
}) {
  const { t } = useTranslation();
  const { test } = useSyncExternalStore(learnerAnswers.subscribe, learnerAnswers.get);

  function choose(day: string) {
    learnerAnswers.set({ test: day });
    onChange?.();
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('newLearner.testLabel')}
      action={{ label: t('newLearner.testDone'), onPress: onClose, testID: 'test-day-done' }}
      quiet={
        test === ''
          ? undefined
          : {
              label: t('newLearner.testRemove'),
              onPress: () => {
                onClose();
                choose('');
              },
              testID: 'test-day-remove',
            }
      }
      testID="test-day-sheet"
    >
      <Calendar day={test} first={dateOf(new Date())} onDay={choose} />
    </Sheet>
  );
}
