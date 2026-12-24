import { useTranslation } from 'react-i18next';

import { Steps } from '../design/Steps';
import { WhiteCard } from '../design/WhiteCard';

import { examLook, filledColour } from './examLook';

/**
 * How an exam goes, on Prov before the learner's first one (SWR-APP-243): the
 * questions, the submission with its result, and the practice of the
 * mistakes, as three numbered steps down a line, where Dina prov will stand.
 */
export function HowItGoes({ questions }: { questions: number }) {
  const { t } = useTranslation();
  return (
    <WhiteCard title={t('exam.page.how')} padded testID="exam-how">
      <Steps
        steps={[
          { name: t('exam.page.howAnswer', { questions }), line: t('exam.page.howAnswerLine') },
          { name: t('exam.page.howSubmit'), line: t('exam.page.howSubmitLine') },
          { name: t('exam.page.howPractise'), line: t('exam.page.howPractiseLine') },
        ]}
        look={{ round: filledColour, line: examLook.pill }}
      />
    </WhiteCard>
  );
}
