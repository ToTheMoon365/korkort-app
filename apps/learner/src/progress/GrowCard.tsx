import { readinessMinimumAnswered } from '@teoriproffs/core';
import { useTranslation } from 'react-i18next';

import { Steps } from '../design/Steps';
import { WhiteCard } from '../design/WhiteCard';
import { likelyScoreFrom } from '../home/home';

import { progressLook as look } from './progressLook';

/** Så växer bilden: what Framsteg shows and when, before the learner's first picture (SWR-APP-292). */
export function GrowCard() {
  const { t } = useTranslation();
  return (
    <WhiteCard title={t('progress.grow.title')} padded testID="progress-grow">
      <Steps
        steps={[
          {
            name: t('progress.grow.after', { count: likelyScoreFrom }),
            line: t('progress.grow.score'),
          },
          { name: t('progress.grow.daily'), line: t('progress.grow.curve') },
          {
            name: t('progress.grow.after', { count: readinessMinimumAnswered }),
            line: t('progress.grow.chance'),
          },
        ]}
        look={{ round: look.mark, line: look.pill }}
      />
    </WhiteCard>
  );
}
