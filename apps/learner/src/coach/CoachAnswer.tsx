import type { Provision, SourceReference } from '@kortklar/content-schema';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { SourceLine } from '../book/SourceLine';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import type { PartColours } from '../home/parts';
import type { Language } from '../i18n/languages';
import { coachAvatar } from '../welcome/art';

import type { Exchange } from './conversation';
import { TypingDots } from './TypingDots';

interface CoachAnswerProps {
  exchange: Exchange;
  /** The content language, in which the coach answers (SWR-APP-036). */
  language: Language;
  /** Whether the answer is still arriving. */
  arriving: boolean;
  /** The wording of the provisions in the release on the device. */
  provisions: readonly Provision[];
  /** The colours of the part that the coach opens from: the learner's question stands in its pill, and the cited sections in its ink. */
  look: PartColours;
  onOpenProvision: (provisionId: string) => void;
  /** Whether the answer comes from the test coach of a development build, whose fixed text no AI wrote (D-177). */
  preview?: boolean;
}

/**
 * A question of the learner with the coach's answer (UXS C29), as the
 * flow of practice draws them (practice-flow.png, D-175): the question as a
 * bubble at the end edge in the part's colour, and the answer as a white
 * bubble at the start edge beside the coach's face from the welcome tour
 * (D-133). Until the first part of the answer arrives, a small bubble shows
 * three dots that rise in turn (SWR-APP-230). The answer shows from its first
 * part and grows as the rest arrives (SWR-APP-037). It carries a label saying
 * that AI generated it (SWR-APP-040), or Förhandsvisning from the test coach,
 * whose fixed text no AI wrote (D-177), and the provisions that it cites
 * stand under it as a source line, whose sections open their wording
 * (SWR-APP-038).
 */
export function CoachAnswer({
  exchange,
  language,
  arriving,
  provisions,
  look,
  onOpenProvision,
  preview = false,
}: CoachAnswerProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const cited = exchange.sources.flatMap((id): SourceReference[] => {
    const provision = provisions.find((candidate) => candidate.id === id);
    return provision === undefined
      ? []
      : [{ name: provision.name, number: provision.number, section: provision.section }];
  });
  return (
    <View>
      <View
        accessible
        accessibilityLabel={t('coach.yourQuestion', { question: exchange.question })}
        style={[
          styles.mine,
          {
            marginTop: 18 * fit,
            paddingVertical: 12 * fit,
            paddingHorizontal: 14 * fit,
            borderRadius: 20 * fit,
            borderBottomEndRadius: 6 * fit,
            backgroundColor: look.pill,
          },
        ]}
        testID="coach-sent"
      >
        <AppText style={styles.mineText}>{exchange.question}</AppText>
      </View>
      <View style={[styles.row, { marginTop: 14 * fit, gap: 10 * fit }]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SvgXml xml={coachAvatar} width={36 * fit} height={36 * fit} />
        </View>
        {arriving && exchange.answer === '' ? (
          <View
            accessible
            accessibilityLabel={t('coach.answering')}
            accessibilityLiveRegion="polite"
            style={[
              styles.typing,
              {
                minHeight: 44 * fit,
                paddingHorizontal: 16 * fit,
                borderRadius: 20 * fit,
                borderBottomStartRadius: 6 * fit,
              },
            ]}
            testID="coach-typing"
          >
            <TypingDots ink={look.ink} />
          </View>
        ) : (
          <View
            style={[
              styles.bubble,
              {
                paddingVertical: 12 * fit,
                paddingHorizontal: 14 * fit,
                borderRadius: 20 * fit,
                borderBottomStartRadius: 6 * fit,
              },
            ]}
            testID="coach-answer"
          >
            <AppText style={styles.label}>
              {t(preview ? 'coach.previewLabel' : 'coach.aiLabel')}
            </AppText>
            <ContentText
              language={language}
              selectable
              style={[styles.text, { marginTop: 4 * fit }]}
              testID="coach-text"
            >
              {exchange.answer}
            </ContentText>
            <SourceLine
              sources={cited}
              provisions={provisions}
              onOpen={onOpenProvision}
              ink={look.ink}
              pill={look.pill}
              testID="coach-sources"
            />
          </View>
        )}
      </View>
    </View>
  );
}

/** The soft shadow of the coach's bubbles, as the cards of practice have. */
const shadow = '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)';

const styles = StyleSheet.create({
  mine: {
    alignSelf: 'flex-end',
    maxWidth: '78%',
  },
  mineText: {
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  bubble: {
    flex: 1,
    backgroundColor: colours.surface,
    boxShadow: shadow,
  },
  typing: {
    justifyContent: 'center',
    backgroundColor: colours.surface,
    boxShadow: shadow,
  },
  label: {
    color: colours.mutedText,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  text: {
    alignSelf: 'stretch',
    fontSize: 16,
  },
});
