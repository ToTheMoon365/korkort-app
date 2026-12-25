// A moment behind the learner's mistakes, as a row of a white card: under the
// result of an exam (S14, SWR-APP-253) and in the sheet of a test area on
// Framsteg (S48, SWR-APP-290). It has the symbol of the moment's state (C33),
// its number of mistakes in red and the way to its lesson.
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { fontSizes } from '../design/tokens';
import { Hairline, RowGround } from '../design/WhiteCard';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { Flag } from '../plan/Flag';

import type { MissedMoment } from './momentsBehind';
import { LockMark, StateSymbol } from './StateSymbol';
import { useStateWord } from './stateWords';

/** Where the names start, after the symbol of the state, in dp at a fit of 1. */
export const missedNameStart = 54;

interface MissedMomentRowProps extends MissedMoment {
  /** The ink of the page's part, which draws the chevron. */
  ink: string;
  /** Whether a hairline parts it from the row over it. */
  first: boolean;
  /** Opens the lesson of the moment, or says why it is locked. */
  onPress: () => void;
}

export function MissedMomentRow({ first, ...moment }: MissedMomentRowProps) {
  return (
    <>
      {first ? null : <Hairline start={missedNameStart} />}
      <Row {...moment} />
    </>
  );
}

function Row({ item, missed, ink, onPress }: Omit<MissedMomentRowProps, 'first'>) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useStateWord();
  const name = textIn(item.moment.name, language);
  const count = t('plan.steps.mistakesFlag', { count: missed });
  const locked = item.lock === 'locked';
  const label = locked
    ? `${t('access.lockedWholeWay', { name: name.text })} ${count}`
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
        <Icon icon={ChevronRight} directional colour={ink} size={20} strokeWidth={2.2} />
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
