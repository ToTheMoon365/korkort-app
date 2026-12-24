import type { InstalledRelease } from '@teoriproffs/local-store';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useOffer } from '../access/useAccess';
import { BookFooter } from '../book/BookFooter';
import { examOfferOf } from '../exam/examOffer';
import { useExamStart } from '../exam/useExamStart';
import { areaNameIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import type { PracticePage } from './practicePage';
import { useStartPractice } from './useStartPractice';

interface StartFooterProps {
  release: InstalledRelease;
  page: PracticePage;
  /** How many questions the learner may practise. Without any, the button waits. */
  offered: number;
  /** What lies over the button while the page comes in. */
  over?: ReactNode;
  /** The start of the button's test IDs, which names the page. */
  testID: string;
}

/**
 * The button of Övning (S43), which starts what helps most now: the weakest
 * test area, mixed questions, or a whole exam once every area reaches the
 * pass mark (SWR-APP-213). Framsteg (S16) has the same button, so that no two
 * pages give two pieces of advice (SWR-APP-291).
 */
export function StartFooter({ release, page, offered, over, testID }: StartFooterProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const offer = useOffer();
  const examStart = useExamStart(release);
  const practise = useStartPractice(release.package);
  const { start, card } = page;
  if (start === 'exam') {
    return (
      <>
        <BookFooter
          label={t(examOfferOf(release, offer).free ? 'exam.page.startFree' : 'exam.page.start')}
          onPress={() => {
            examStart.open();
          }}
          over={over}
          testID={`${testID}-exam`}
        />
        {examStart.sheet}
      </>
    );
  }
  return (
    <BookFooter
      label={
        start.kind === 'area'
          ? t('practice.page.practiseArea', {
              area: areaNameIn(release.definition.testAreas, start.testArea, language).text,
            })
          : t(card.kind === 'free' ? 'practice.page.practiseFree' : 'practice.page.practiseMixed')
      }
      oneLine
      disabled={offered === 0}
      onPress={() => {
        practise(start);
      }}
      over={over}
      testID={`${testID}-start`}
    />
  );
}
