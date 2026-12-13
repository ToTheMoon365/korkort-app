import type { Provision } from '@kortklar/content-schema';
import Sparkles from 'lucide-react-native/icons/sparkles';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { colours, radius, spacing } from '../design/tokens';
import type { Language } from '../i18n/languages';
import { ProvisionLink } from '../practice/ProvisionLink';

import type { Exchange } from './conversation';

interface CoachAnswerProps {
  exchange: Exchange;
  /** The content language, in which the coach answers (SWR-APP-036). */
  language: Language;
  /** Whether the answer is still arriving. */
  arriving: boolean;
  /** The wording of the provisions in the release on the device. */
  provisions: readonly Provision[];
  onOpenProvision: (provisionId: string) => void;
}

/**
 * A question of the learner with the coach's answer (UXS C29). The answer
 * shows from its first part and grows as the rest arrives (SWR-APP-037). It
 * carries a label saying that AI generated it (SWR-APP-040), and the
 * provisions that it cites follow it and open their wording (SWR-APP-038).
 */
export function CoachAnswer({
  exchange,
  language,
  arriving,
  provisions,
  onOpenProvision,
}: CoachAnswerProps) {
  const { t } = useTranslation();
  const cited = exchange.sources.flatMap((id) => {
    const provision = provisions.find((candidate) => candidate.id === id);
    return provision === undefined ? [] : [provision];
  });
  return (
    <View style={styles.exchange}>
      <View style={styles.question}>
        <AppText variant="muted">{t('coach.yourQuestion')}</AppText>
        <AppText>{exchange.question}</AppText>
      </View>
      <View style={styles.answer} testID="coach-answer">
        <View style={styles.label}>
          <Icon icon={Sparkles} colour={colours.accent} />
          <AppText variant="muted">{t('coach.aiLabel')}</AppText>
        </View>
        {exchange.answer !== '' && (
          <ContentText language={language} selectable style={styles.text} testID="coach-text">
            {exchange.answer}
          </ContentText>
        )}
        {arriving && (
          <AppText variant="muted" accessibilityLiveRegion="polite">
            {t('coach.answering')}
          </AppText>
        )}
        {cited.length > 0 && (
          <View style={styles.sources}>
            <AppText accessibilityRole="header" style={styles.heading}>
              {t('practice.legalBasis')}
            </AppText>
            {cited.map((provision) => (
              <ProvisionLink key={provision.id} provision={provision} onOpen={onOpenProvision} />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  exchange: {
    gap: spacing.s,
  },
  question: {
    gap: spacing.xs,
    padding: spacing.m,
    borderRadius: radius,
    backgroundColor: colours.pressed,
  },
  answer: {
    gap: spacing.s,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
  },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
  },
  text: {
    alignSelf: 'stretch',
    lineHeight: 24,
  },
  sources: {
    gap: spacing.xs,
  },
  heading: {
    fontWeight: '700',
  },
});
