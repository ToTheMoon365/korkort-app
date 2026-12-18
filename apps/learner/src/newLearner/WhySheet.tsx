import type { LucideIcon } from 'lucide-react-native';
import CalendarIcon from 'lucide-react-native/icons/calendar';
import Level from 'lucide-react-native/icons/chart-no-axes-column-increasing';
import UserRound from 'lucide-react-native/icons/user-round';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Sheet } from '../design/Sheet';
import { colours, spacing } from '../design/tokens';

/** What the answers give the learner, each with its sign, in the order of the questions. */
const reasons: readonly { icon: LucideIcon; text: 'whyName' | 'whyLevel' | 'whyTest' }[] = [
  { icon: UserRound, text: 'whyName' },
  { icon: Level, text: 'whyLevel' },
  { icon: CalendarIcon, text: 'whyTest' },
];

/**
 * Why S31 asks (D-141): the sheet that the first Svara senare or Hoppa över
 * opens, which says what the answers give the learner, that they take a
 * minute and can be changed. Svara nu stays with the questions, and the link
 * under it, named as the link that opened the sheet and standing where it
 * stands, leaves them.
 */
export function WhySheet({
  open,
  leaving,
  onAnswer,
  onLeave,
  onClose,
}: {
  open: boolean;
  /** The link that opened the sheet: Svara senare on the welcome, Hoppa över on a question. */
  leaving: 'later' | 'skip';
  onAnswer: () => void;
  onLeave: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('newLearner.whyTitle')}
      action={{ label: t('newLearner.answerNow'), onPress: onAnswer, testID: 'why-answer' }}
      quiet={{
        label: leaving === 'skip' ? t('newLearner.skip') : t('newLearner.later'),
        onPress: onLeave,
        testID: 'why-leave',
        at: leaving === 'skip' ? 'start' : 'middle',
      }}
      testID="why-sheet"
    >
      <View style={{ marginTop: spacing.m * fit, gap: spacing.m * fit }}>
        {reasons.map(({ icon, text }) => (
          <View key={text} style={[styles.reason, { gap: (spacing.m - spacing.xs) * fit }]}>
            <Icon icon={icon} colour={colours.accent} />
            <AppText style={styles.text}>{t(`newLearner.${text}`)}</AppText>
          </View>
        ))}
        <AppText style={styles.note}>{t('newLearner.whyNote')}</AppText>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
  },
  note: {
    color: colours.mutedText,
  },
});
