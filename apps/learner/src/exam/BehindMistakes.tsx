// Momenten bakom felen in the result of an exam (S14, SWR-APP-253, D-184): the
// moments with the most missed questions, each with the symbol of its state
// (C33), its number in red and the way to its lesson. From the fifth moment
// on, the first three show and the rest opens in place.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { BookMoment } from '../book/book';
import { missedNameStart as nameStart, MissedMomentRow } from '../book/MissedMomentRow';
import type { MissedMoment } from '../book/momentsBehind';
import { FoldRow } from '../design/FoldRow';
import { Hairline, WhiteCard } from '../design/WhiteCard';

import { examLook } from './examLook';
import { foldList } from './exams';

interface BehindMistakesProps {
  /** The moments, those with the most missed questions first. */
  moments: readonly MissedMoment[];
  /** Opens the lesson of a moment, or says why it is locked. */
  onOpen: (item: BookMoment) => void;
}

export function BehindMistakes({ moments, onOpen }: BehindMistakesProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { shown, folded } = foldList(moments);
  const row = ({ item, missed }: MissedMoment, index: number) => (
    <MissedMomentRow
      key={item.moment.id}
      item={item}
      missed={missed}
      ink={examLook.ink}
      first={index === 0}
      onPress={() => {
        onOpen(item);
      }}
    />
  );
  return (
    <WhiteCard title={t('plan.steps.checks')} testID="behind-mistakes">
      {shown.map(row)}
      {folded.length === 0 ? null : (
        <>
          {open ? (
            <Animated.View entering={FadeIn.duration(180)}>
              {folded.map((moment, index) => row(moment, shown.length + index))}
            </Animated.View>
          ) : null}
          <Hairline start={nameStart} />
          <FoldRow
            open={open}
            more={t('exam.result.allMoments', { number: moments.length })}
            fewer={t('exam.page.fewer')}
            onToggle={() => {
              setOpen(!open);
            }}
            start={nameStart}
            testID="behind-mistakes-fold"
          />
        </>
      )}
    </WhiteCard>
  );
}
