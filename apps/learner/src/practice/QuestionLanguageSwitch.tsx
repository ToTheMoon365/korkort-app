import type { StoredQuestion } from '@kortklar/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { ContentText } from '../design/ContentText';
import { colours, minTouchSize, radius, spacing } from '../design/tokens';
import { ownNames, type Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';

/**
 * The languages between which a question switches (D-117): the primary
 * language and the secondary language, each as the question shows it.
 * Swedish, the original, stands in for a language that the question lacks
 * (SWR-CMS-013). The question offers no switch when the learner has no
 * secondary language, or when both would show the same text.
 */
export function switchLanguages(
  question: StoredQuestion,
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
  choose: (language: Language) => void;
}

/**
 * The content language of the question on the screen (SWR-APP-062). It is
 * the primary language until the learner switches the question to the
 * secondary language. The next question starts in the primary language
 * again.
 */
export function useQuestionLanguage(question: StoredQuestion | undefined): QuestionLanguage {
  const { language, secondary } = useLanguage();
  const [choice, setChoice] = useState<{ questionId: string; language: Language }>();
  const options = question === undefined ? [] : switchLanguages(question, language, secondary);
  const chosen =
    question !== undefined && choice?.questionId === question.id ? choice.language : language;
  return {
    language: chosen,
    options,
    choose: (next) => {
      if (question !== undefined) setChoice({ questionId: question.id, language: next });
    },
  };
}

interface QuestionLanguageSwitchProps {
  question: QuestionLanguage;
}

/**
 * Switches the question, its options and its explanation between the primary
 * and the secondary language with one tap, and keeps the answer
 * (SWR-APP-062). Each language is named in that language.
 */
export function QuestionLanguageSwitch({ question }: QuestionLanguageSwitchProps) {
  const { t } = useTranslation();
  const { options, choose } = question;
  if (options.length < 2) return null;
  const shown = options.includes(question.language) ? question.language : options[0];
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('practice.questionLanguage')}
      style={styles.row}
      testID="question-language"
    >
      {options.map((option) => (
        <Pressable
          key={option}
          accessibilityRole="radio"
          accessibilityLabel={ownNames[option]}
          accessibilityLanguage={option}
          accessibilityState={{ checked: option === shown }}
          onPress={() => {
            choose(option);
          }}
          style={[styles.option, option === shown && styles.chosen]}
          testID={`question-language-${option}`}
        >
          <ContentText language={option}>{ownNames[option]}</ContentText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  option: {
    justifyContent: 'center',
    minHeight: minTouchSize,
    paddingHorizontal: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
  },
  chosen: {
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
});
