import { useTranslation } from 'react-i18next';

import { AppText } from '../design/AppText';
import { topType } from '../practice/QuestionTop';

import { examLook } from './examLook';

interface QuestionHeadingProps {
  /** The question's place in the exam, counted from 1. */
  number: number;
  /** How many questions the exam has. */
  total: number;
  /** Which of the missed questions it is, when the review goes through them. */
  missed?: { number: number; total: number };
}

/**
 * What the top of a question says in an exam (S12) and in its review (S15):
 * Fråga 12 with av 70 under it, or with Fel 3 av 20 when the learner goes
 * through the missed questions (D-187). The two lines are short, so that four
 * round tools have room beside them on a small phone too. Screen readers hear
 * the number and the total as one.
 */
export function QuestionHeading({ number, total, missed }: QuestionHeadingProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppText
        accessibilityRole="header"
        accessibilityLabel={t('exam.questionOf', { number, total })}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={topType.title}
        testID="question-number"
      >
        {t('exam.questionNumber', { number })}
      </AppText>
      <AppText
        accessibilityElementsHidden={missed === undefined}
        importantForAccessibility={missed === undefined ? 'no' : 'auto'}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[topType.line, { color: examLook.ink }]}
        testID="question-line"
      >
        {missed === undefined ? t('exam.ofTotal', { total }) : t('exam.answers.wrongOf', missed)}
      </AppText>
    </>
  );
}
