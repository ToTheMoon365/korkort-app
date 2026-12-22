// What rises from the foot after an answer in practice (S08, D-175), in the
// colour of right or wrong as in Teorikunskap's check: Rätt or Inte riktigt
// with its symbol, the explanation of the chosen option in the content
// language shown (SWR-APP-009), the sources of the question, which open the
// wording of each provision (SWR-APP-010, SWR-APP-011), and Fråga coachen
// (SWR-APP-035) and Rapportera fel (SWR-APP-053).
import type { Provision } from '@kortklar/content-schema';
import type { StoredAnswer, StoredQuestion } from '@kortklar/local-store';
import FlagIcon from 'lucide-react-native/icons/flag';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { SourceLine } from '../book/SourceLine';
import { CoachButton } from '../coach/CoachButton';
import { RightMark, WrongMark } from '../design/AnswerMarks';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours, minTouchSize } from '../design/tokens';
import type { PartColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';

interface PracticeFeedbackProps {
  question: StoredQuestion;
  answer: StoredAnswer;
  language: Language;
  provisions: readonly Provision[];
  look: PartColours;
  onOpenProvision: (provisionId: string) => void;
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
  onOpenProvision,
  onReport,
  reported,
}: PracticeFeedbackProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const chosen = question.options.find((option) => option.id === answer.answer);
  const explanation =
    chosen?.explanation === undefined ? undefined : textIn(chosen.explanation, language);
  return (
    <View testID="practice-feedback-content">
      <View accessibilityLiveRegion="polite" style={[styles.head, { gap: 10 * fit }]}>
        {answer.correct ? <RightMark /> : <WrongMark />}
        <AppText
          accessibilityRole="header"
          style={[styles.title, { color: answer.correct ? colours.correct : colours.incorrect }]}
        >
          {answer.correct ? t('book.right') : t('book.notQuite')}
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
      <View style={{ marginTop: 2 * fit }}>
        <SourceLine
          sources={question.sources}
          provisions={provisions}
          onOpen={onOpenProvision}
          ink={look.ink}
          testID="practice-sources"
        />
      </View>
      <View style={[styles.actions, { marginTop: 14 * fit, gap: 12 * fit }]}>
        <CoachButton question={question} language={language} ink={look.ink} />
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
            style={({ pressed }) => [
              styles.report,
              {
                minHeight: minTouchSize * fit,
                minWidth: minTouchSize * fit,
                gap: 6 * fit,
                paddingHorizontal: 4 * fit,
              },
              pressed && styles.pressed,
            ]}
            testID="report-error"
          >
            <Icon icon={FlagIcon} colour={colours.mutedText} size={16} />
            <AppText style={styles.reportText}>{t('report.open')}</AppText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
    borderRadius: 12,
  },
  pressed: {
    backgroundColor: colours.pressed,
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
