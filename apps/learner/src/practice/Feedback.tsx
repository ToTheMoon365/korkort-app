import {
  formatSourceReference,
  type Provision,
  type SourceReference,
} from '@kortklar/content-schema';
import type { StoredAnswer, StoredQuestion } from '@kortklar/local-store';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleDashed from 'lucide-react-native/icons/circle-dashed';
import CircleX from 'lucide-react-native/icons/circle-x';
import Scale from 'lucide-react-native/icons/scale';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Icon } from '../design/Icon';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

interface FeedbackProps {
  question: StoredQuestion;
  /**
   * The stored answer, from which the feedback comes, or undefined for a
   * question that the learner left without an answer in an exam.
   */
  answer: StoredAnswer | undefined;
  /** The content language. */
  language: Language;
  /** The wording of the provisions in the release on the device. */
  provisions: readonly Provision[];
  onOpenProvision: (provisionId: string) => void;
}

/**
 * What the learner sees after an answer in practice mode: whether it was
 * correct, the explanation of the option they chose in the content language
 * shown (SWR-APP-009), and every source reference of the question
 * (SWR-APP-010). Tapping a reference opens the wording of the provision from
 * the release on the device (SWR-APP-011). The review of an exam shows the
 * same for each question (SWR-APP-021), and for a question left without an
 * answer the explanation of the correct option.
 */
export function Feedback({
  question,
  answer,
  language,
  provisions,
  onOpenProvision,
}: FeedbackProps) {
  const { t } = useTranslation();
  const explained =
    answer === undefined
      ? question.options.find((option) => option.correct)
      : question.options.find((option) => option.id === answer.answer);
  const explanation =
    explained?.explanation === undefined ? undefined : textIn(explained.explanation, language);
  const result =
    answer === undefined
      ? { icon: CircleDashed, colour: colours.incorrect, text: t('exam.notAnswered') }
      : answer.correct
        ? { icon: CircleCheck, colour: colours.correct, text: t('practice.correct') }
        : { icon: CircleX, colour: colours.incorrect, text: t('practice.incorrect') };

  return (
    <View style={styles.feedback}>
      <View
        accessibilityLiveRegion="polite"
        style={[styles.result, answer?.correct === true ? styles.correct : styles.incorrect]}
      >
        <Icon icon={result.icon} colour={result.colour} />
        <AppText variant="title" accessibilityRole="header" style={{ color: result.colour }}>
          {result.text}
        </AppText>
      </View>
      {explanation !== undefined && (
        <View style={styles.section}>
          <AppText accessibilityRole="header" style={styles.heading}>
            {t('practice.explanation')}
          </AppText>
          <ContentText language={explanation.language} style={styles.explanation}>
            {explanation.text}
          </ContentText>
        </View>
      )}
      <View style={styles.section}>
        <AppText accessibilityRole="header" style={styles.heading}>
          {t('practice.legalBasis')}
        </AppText>
        {question.sources.map((source) => (
          <SourceLink
            key={formatSourceReference(source)}
            source={source}
            provision={provisionOf(provisions, source)}
            onOpen={onOpenProvision}
          />
        ))}
      </View>
    </View>
  );
}

/** The provision that a source reference cites, matched by its name, number and section. */
function provisionOf(
  provisions: readonly Provision[],
  source: SourceReference,
): Provision | undefined {
  return provisions.find(
    (provision) =>
      provision.name === source.name &&
      provision.number === source.number &&
      provision.section === source.section,
  );
}

interface SourceLinkProps {
  source: SourceReference;
  provision: Provision | undefined;
  onOpen: (provisionId: string) => void;
}

/**
 * A source reference, such as "Trafikförordningen (1998:1276) 3 kap. 18 §".
 * References are Swedish law, so they are written in Swedish in every
 * language. Each release carries the wording of every provision that its
 * questions cite (SWR-CMS-004), so every reference opens.
 */
function SourceLink({ source, provision, onOpen }: SourceLinkProps) {
  const { t } = useTranslation();
  const reference = formatSourceReference(source);
  if (provision === undefined) {
    return (
      <View style={styles.source}>
        <Icon icon={Scale} colour={colours.mutedText} />
        <ContentText language="sv" style={styles.sourceText}>
          {reference}
        </ContentText>
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={reference}
      accessibilityHint={t('practice.openProvision')}
      onPress={() => {
        onOpen(provision.id);
      }}
      style={({ pressed }) => [styles.source, pressed && styles.pressed]}
    >
      <Icon icon={Scale} colour={colours.accent} />
      <ContentText language="sv" style={[styles.sourceText, styles.link]}>
        {reference}
      </ContentText>
      <Icon icon={ChevronRight} directional colour={colours.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  feedback: {
    gap: spacing.m,
  },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    padding: spacing.m,
    borderRadius: radius,
  },
  correct: {
    backgroundColor: colours.correctBackground,
  },
  incorrect: {
    backgroundColor: colours.incorrectBackground,
  },
  section: {
    gap: spacing.xs,
  },
  heading: {
    fontWeight: '700',
  },
  explanation: {
    alignSelf: 'stretch',
    lineHeight: 24,
  },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    minHeight: minTouchSize,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  sourceText: {
    flex: 1,
  },
  link: {
    color: colours.accent,
    textDecorationLine: 'underline',
  },
});
