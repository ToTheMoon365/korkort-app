import type { InstalledRelease } from '@teoriproffs/local-store';
import { useTranslation } from 'react-i18next';

import { useExplainLock } from '../access/LockProvider';
import { UnlockRow } from '../access/UnlockRow';

import { examLook } from './examLook';

/** The way from the free exam to the whole one, under the card of Prov (S33) and of a free exam's result (S14). */
export function UnlockExam({ release }: { release: InstalledRelease }) {
  const { t } = useTranslation();
  const explainLock = useExplainLock();
  const { questions, timeLimitMinutes: minutes } = release.definition.examFormat;
  return (
    <UnlockRow
      title={t('exam.page.unlock')}
      line={t('home.doors.exam', { questions, minutes })}
      look={examLook}
      onPress={() => {
        explainLock({ what: 'exam', target: { pathname: '/exam' } });
      }}
      testID="exam-unlock"
    />
  );
}
