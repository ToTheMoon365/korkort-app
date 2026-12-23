// Momenten bakom felen in the result of an exam (S14, SWR-APP-253, D-184): the
// moments with the most missed questions, each with the symbol of its state
// (C33), its number in red and the way to its lesson. From the fifth moment
// on, the first three show and the rest opens in place.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { BookMoment } from '../book/book';
import { LockMark, StateSymbol } from '../book/StateSymbol';
import { useStateWord } from '../book/stateWords';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { FoldRow } from '../design/FoldRow';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { fontSizes } from '../design/tokens';
import { Hairline, RowGround, WhiteCard } from '../design/WhiteCard';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { Flag } from '../plan/Flag';

import { examLook } from './examLook';
import { foldList } from './exams';

/** Where the names start, after the symbol of the state, in dp at a fit of 1. */
const nameStart = 54;

/** A moment with the number of its questions that the learner missed. */
export interface MissedMoment {
  item: BookMoment;
  missed: number;
}

interface BehindMistakesProps {
  /** The moments, those with the most missed questions first. */
  moments: readonly MissedMoment[];
  signedOut: boolean;
  /** Opens the lesson of a moment, or the way to it when the moment is locked. */
  onOpen: (item: BookMoment) => void;
}

export function BehindMistakes({ moments, signedOut, onOpen }: BehindMistakesProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { shown, folded } = foldList(moments);
  const row = ({ item, missed }: MissedMoment, index: number) => (
    <View key={item.moment.id}>
      {index === 0 ? null : <Hairline start={nameStart} />}
      <MomentRow
        item={item}
        missed={missed}
        signedOut={signedOut}
        onPress={() => {
          onOpen(item);
        }}
      />
    </View>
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

function MomentRow({
  item,
  missed,
  signedOut,
  onPress,
}: MissedMoment & { signedOut: boolean; onPress: () => void }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useStateWord();
  const name = textIn(item.moment.name, language);
  const count = t('plan.steps.mistakesFlag', { count: missed });
  const locked = item.lock === 'locked';
  const label = locked
    ? `${t(signedOut ? 'access.lockedSignedOut' : 'access.lockedNone', { name: name.text })} ${count}`
    : `${name.text}, ${stateWord(item.state)}, ${count}`;
  const content = (
    <>
      {locked ? <LockMark /> : <StateSymbol state={item.state} />}
      <View style={styles.text}>
        <ContentText language={name.language} numberOfLines={1} style={styles.name}>
          {name.text}
        </ContentText>
        <Flag meaning="wrong" text={count} bare />
      </View>
      {item.lock === 'hidden' ? null : (
        <Icon icon={ChevronRight} directional colour={examLook.ink} size={20} strokeWidth={2.2} />
      )}
    </>
  );
  const place = {
    minHeight: 62 * fit,
    gap: 14 * fit,
    paddingVertical: 6 * fit,
    paddingStart: 16 * fit,
    paddingEnd: 14 * fit,
  };
  const testID = `behind-${item.moment.id}`;
  // While the app checks the access, the moment has no way in.
  if (item.lock === 'hidden') {
    return (
      <View accessible accessibilityLabel={label} style={[styles.row, place]} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={locked ? undefined : t('book.opensLesson')}
      onPress={onPress}
      style={[styles.row, place]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          {content}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: fontSizes.body,
    lineHeight: 22,
    fontWeight: '600',
  },
});
