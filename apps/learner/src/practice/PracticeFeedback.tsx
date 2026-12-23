// What rises from the foot after an answer in practice (S08, D-175) and in
// the review of an exam (S15, D-184), in the colour of right or wrong as in
// Teorikunskap's check: Rätt or Inte riktigt with its symbol, the explanation
// of the chosen option in the content language shown (SWR-APP-009), the legal
// basis of the question as one quiet link that opens the wording of all its
// provisions (SWR-APP-010, SWR-APP-011), and Fråga coachen (SWR-APP-035) and
// Rapportera fel (SWR-APP-053). A question of an exam without an answer says
// Inget svar and explains the right option (SWR-APP-021).
import { formatSourceReference, type Provision } from '@kortklar/content-schema';
import type { StoredAnswer, StoredQuestion } from '@kortklar/local-store';
import MessageCircleExclamationPoint from 'lucide-react-native/icons/message-circle-exclamation-point';
import Scale from 'lucide-react-native/icons/scale';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { sourceGroups } from '../book/SourceLine';
import { CoachButton } from '../coach/CoachButton';
import { RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize, partSizes } from '../design/tokens';
import type { PartColours } from '../home/parts';
import type { Language } from '../i18n/languages';

import { explanationOf } from './explanation';
import { provisionOf, rulesFirst } from './legalBasis';

interface PracticeFeedbackProps {
  question: StoredQuestion;
  /** The learner's answer, or undefined for a question of an exam that they left without one. */
  answer: StoredAnswer | undefined;
  language: Language;
  provisions: readonly Provision[];
  look: PartColours;
  /** The part that the coach opens from. */
  part: 'practice' | 'exam';
  /** Opens the wording of the question's provisions, all together. */
  onOpenLaw: () => void;
  onReport: () => void;
  /** Whether the learner has reported an error in the question, which the link then thanks for. */
  reported: boolean;
}

export function PracticeFeedback({
  question,
  answer,
  language,
  provisions,
  look,
  part,
  onOpenLaw,
  onReport,
  reported,
}: PracticeFeedbackProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const right = answer?.correct === true;
  const explanation = explanationOf(question, answer?.answer, language);
  return (
    <View testID="practice-feedback-content">
      <View accessibilityLiveRegion="polite" style={[styles.head, { gap: 10 * fit }]}>
        {right ? <RightMark /> : <WrongMark />}
        <AppText
          accessibilityRole="header"
          style={[styles.title, { color: right ? colours.correct : colours.incorrect }]}
        >
          {answer === undefined
            ? t('exam.answers.none')
            : right
              ? t('book.right')
              : t('book.notQuite')}
        </AppText>
      </View>
      {explanation === undefined ? null : (
        <ContentText
          language={explanation.language}
          style={[styles.explanation, { marginTop: 8 * fit }]}
          testID="practice-explanation"
        >
          {explanation.text}
        </ContentText>
      )}
      <LawLink question={question} provisions={provisions} ink={look.ink} onOpen={onOpenLaw} />
      <View style={[styles.actions, { marginTop: 14 * fit, gap: 12 * fit }]}>
        <CoachButton question={question} language={language} ink={look.ink} part={part} />
        {reported ? (
          <AppText
            accessibilityLiveRegion="polite"
            style={[styles.reportText, styles.sent]}
            testID="report-sent"
          >
            {t('report.sent')}
          </AppText>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={onReport}
            style={[
              styles.report,
              {
                minHeight: minTouchSize * fit,
                minWidth: minTouchSize * fit,
                gap: 6 * fit,
                paddingHorizontal: 4 * fit,
              },
            ]}
            testID="report-error"
          >
            {({ pressed }) => (
              <>
                <PressGround
                  pressed={pressed}
                  start={-6}
                  end={-6}
                  top={4}
                  bottom={4}
                  radius={12}
                  onTint
                />
                <Icon icon={MessageCircleExclamationPoint} colour={colours.mutedText} size={17} />
                <AppText style={styles.reportText}>{t('report.open')}</AppText>
              </>
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}

/**
 * The legal basis of the question as one quiet link under the explanation:
 * the first section with its statute, and how many more the question cites.
 * It opens the wording of every provision together, because a link for each
 * of up to eight sections was too many to be of use (the PO, 2026-12-22).
 */
function LawLink({
  question,
  provisions,
  ink,
  onOpen,
}: {
  question: StoredQuestion;
  provisions: readonly Provision[];
  ink: string;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  // The rules first, so that the link names the rule behind the answer and
  // not the course plan.
  const sources = rulesFirst(question.sources);
  const first = sourceGroups(sources, provisions)[0];
  const section = first?.sections[0]?.source.section;
  if (first === undefined || section === undefined) return null;
  const others = sources.length - 1;
  const references = sources.map((source) => formatSourceReference(source));
  const opens = sources.some((source) => provisionOf(provisions, source) !== undefined);
  const content = (
    <>
      <Icon icon={Scale} colour={ink} size={14} />
      <AppText style={styles.law}>
        <AppText style={styles.lawName}>{`${first.name} `}</AppText>
        <AppText style={[styles.lawSection, { color: ink }]}>
          {others === 0 ? section : `${section} ${t('practice.moreSources', { count: others })}`}
        </AppText>
      </AppText>
    </>
  );
  const label =
    others === 0
      ? references.join('')
      : t('practice.sourcesSpoken', { sources: references.join(', ') });
  const place = { minHeight: minTouchSize * fit, gap: 6 * fit, marginTop: 2 * fit };
  if (!opens) {
    return (
      <View accessible accessibilityLabel={label} style={[styles.lawLine, place]}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint={t('practice.openProvision')}
      onPress={onOpen}
      style={[styles.lawLine, place, { minWidth: minTouchSize * fit }]}
      testID="practice-sources"
    >
      {({ pressed }) => (
        <>
          <PressGround
            pressed={pressed}
            start={-10}
            end={-10}
            top={4}
            bottom={4}
            radius={12}
            onTint
          />
          {content}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lawLine: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  law: {
    flexShrink: 1,
    fontSize: partSizes.source,
  },
  lawName: {
    color: colours.mutedText,
    fontSize: partSizes.source,
  },
  lawSection: {
    fontSize: partSizes.source,
    fontWeight: '600',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
  },
  explanation: {
    fontSize: 16,
    lineHeight: 24,
    alignSelf: 'stretch',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  report: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sent: {
    flex: 1,
  },
  reportText: {
    color: colours.mutedText,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
