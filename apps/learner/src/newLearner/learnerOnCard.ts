import { useTranslation } from 'react-i18next';

import { dayAndMonth } from '../dates';
import { useLanguage } from '../i18n/LanguageProvider';

import { initialOf } from './answers';
import type { AvatarId } from './avatars';

/** What a learner's card shows of the learner. */
export interface OnCard {
  name: string;
  picture: AvatarId | '';
  /** The day of the test, such as 2027-03-14, or an empty string. */
  test: string;
}

/** The learner's answers as the card draws them, in the interface language: the licence is car B, which is here now. */
export function useLearnerOnCard({ name, picture, test }: OnCard) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return {
    name,
    letter: initialOf(name),
    picture,
    licence: { mark: 'B', name: t('welcome.packages.car'), vehicle: 'car' },
    test: test === '' ? '' : t('newLearner.testOnCard', { day: dayAndMonth(test, language) }),
  } as const;
}
