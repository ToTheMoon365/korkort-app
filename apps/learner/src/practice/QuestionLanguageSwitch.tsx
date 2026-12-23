import type { StoredQuestion } from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet } from 'react-native';

import { AppText } from '../design/AppText';
import { RoundTool } from '../design/RoundTool';
import { ownNames, type Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';

/** What the switch needs of a question, or of a road sign, whose text is its name (S19). */
type Translated = Pick<StoredQuestion, 'id' | 'text'>;

/**
 * The languages between which a question switches (D-117): the primary
 * language and the secondary language, each as the question shows it.
 * Swedish, the original, stands in for a language that the question lacks
 * (SWR-CMS-013). The question offers no switch when the learner has no
 * secondary language, or when both would show the same text.
 */
export function switchLanguages(
  question: Translated,
  primary: Language,
  secondary: Language | undefined,
): Language[] {
  if (secondary === undefined) return [];
  const shown = [primary, secondary].map((language) =>
    question.text[language] === undefined ? 'sv' : language,
  );
  return shown[0] === shown[1] ? [] : shown;
}

interface QuestionLanguage {
  /** The content language in which the question shows now. */
  language: Language;
  /** The languages that the switch offers, none when the question has no switch. */
  options: Language[];
  /** The learner's secondary language when the question lacks it, so that a session can say so. */
  lacking: Language | undefined;
  choose: (language: Language) => void;
}

/**
 * The content language of the question on the screen (SWR-APP-062). It is
 * the primary language until the learner switches the question to the
 * secondary language. The next question starts in the primary language
 * again.
 */
export function useQuestionLanguage(question: Translated | undefined): QuestionLanguage {
  const { language, secondary } = useLanguage();
  const [choice, setChoice] = useState<{ questionId: string; language: Language }>();
  const options = question === undefined ? [] : switchLanguages(question, language, secondary);
  const lacking =
    question !== undefined &&
    options.length === 0 &&
    secondary !== undefined &&
    secondary !== language &&
    question.text[secondary] === undefined
      ? secondary
      : undefined;
  const chosen =
    question !== undefined && choice?.questionId === question.id ? choice.language : language;
  return {
    language: chosen,
    options,
    lacking,
    choose: (next) => {
      if (question !== undefined) setChoice({ questionId: question.id, language: next });
    },
  };
}

interface LanguageButtonProps {
  question: QuestionLanguage;
  /** What the button says about a question that is not translated, or about a road sign in its round. */
  missing?: string;
  /**
   * Shows what the button says on a question that lacks the learner's
   * secondary language. The button keeps its place there, in practice, in an
   * exam and in its review, and says so on a tap (D-187).
   */
  onMissing: (notice: string) => void;
}

/**
 * One round button among the tools of a question (C12, D-175), only when the
 * learner has a secondary language: it names the other language by its short
 * name, such as AR while the question shows in Swedish and SV while it shows
 * in Arabic, and switches the question, its options and its explanation to it
 * with one tap, keeping the answer (SWR-APP-062, SWR-APP-216). Screen readers
 * hear the language's own name.
 */
export function LanguageButton({ question, missing, onMissing }: LanguageButtonProps) {
  const { t } = useTranslation();
  const { options, choose, lacking } = question;
  if (options.length < 2) {
    if (lacking === undefined) return null;
    return (
      <RoundTool
        label={ownNames[lacking]}
        labelLanguage={lacking}
        hint={t('practice.showIn')}
        onPress={() => {
          const notice = missing ?? t('practice.notTranslated');
          AccessibilityInfo.announceForAccessibility(notice);
          onMissing(notice);
        }}
        testID={`question-language-${lacking}`}
      >
        <AppText style={styles.short}>{lacking.toUpperCase()}</AppText>
      </RoundTool>
    );
  }
  const shown = options.includes(question.language) ? question.language : options[0];
  const other = options.find((option) => option !== shown);
  if (other === undefined) return null;
  return (
    <RoundTool
      label={ownNames[other]}
      labelLanguage={other}
      hint={t('practice.showIn')}
      onPress={() => {
        choose(other);
      }}
      testID={`question-language-${other}`}
    >
      <AppText style={styles.short}>{other.toUpperCase()}</AppText>
    </RoundTool>
  );
}

const styles = StyleSheet.create({
  short: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
});
