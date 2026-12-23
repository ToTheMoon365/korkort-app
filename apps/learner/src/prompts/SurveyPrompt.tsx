import { maxFreeTextLength, type DeviceSurvey, type SurveyAnswer } from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Choice } from '../design/Choice';
import { ContentText } from '../design/ContentText';
import { FreeText } from '../design/FreeText';
import { spacing } from '../design/tokens';

/** The ratings of a rating question, from the worst to the best. */
const ratings = [1, 2, 3, 4, 5] as const;

/** The answers as the API takes them: a text without spaces at its ends, and an empty text as none. */
function repliesOf(survey: DeviceSurvey, answers: readonly SurveyAnswer[]): SurveyAnswer[] {
  return survey.questions.map((_, index) => {
    const answer = answers[index] ?? null;
    if (typeof answer !== 'string') return answer;
    const text = answer.trim();
    return text === '' ? null : text;
  });
}

/**
 * S22: a survey of the pilot (SWR-APP-120). The business owner writes its
 * questions, in Swedish, and the learner may leave any of them blank. The
 * learner sends the answers or dismisses the survey; either reply goes to
 * the API with the next sync.
 */
export function SurveyPrompt({
  survey,
  onReply,
}: {
  survey: DeviceSurvey;
  /** Takes the answers, or null when the learner dismissed the survey. */
  onReply: (answers: SurveyAnswer[] | null) => void;
}) {
  const { t } = useTranslation();
  const [answers, setAnswers] = useState<SurveyAnswer[]>(() => survey.questions.map(() => null));
  const replies = repliesOf(survey, answers);

  function answer(index: number, value: SurveyAnswer) {
    setAnswers((current) => current.map((old, at) => (at === index ? value : old)));
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <AppText variant="title" accessibilityRole="header">
        {t('survey.title')}
      </AppText>
      <AppText>{t('survey.intro')}</AppText>
      {survey.questions.map((question, index) => {
        const given = answers[index] ?? null;
        const key = `${String(index)}-${question.text}`;
        return (
          <View key={key} style={styles.question}>
            <ContentText language="sv" style={styles.questionText}>
              {question.text}
            </ContentText>
            {question.kind === 'single-choice' && (
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={question.text}
                style={styles.choices}
              >
                {question.options.map((option, number) => (
                  <Choice
                    key={`${String(number)}-${option}`}
                    role="radio"
                    label={option}
                    checked={given === number}
                    onPress={() => {
                      answer(index, number);
                    }}
                    testID={`survey-${String(index)}-option-${String(number)}`}
                  />
                ))}
              </View>
            )}
            {question.kind === 'rating' && (
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={question.text}
                style={styles.choices}
              >
                <AppText variant="muted">{t('survey.ratingHint')}</AppText>
                {ratings.map((rating) => (
                  <Choice
                    key={rating}
                    role="radio"
                    label={String(rating)}
                    accessibilityLabel={t('survey.rating', { value: rating })}
                    checked={given === rating}
                    onPress={() => {
                      answer(index, rating);
                    }}
                    testID={`survey-${String(index)}-rating-${String(rating)}`}
                  />
                ))}
              </View>
            )}
            {question.kind === 'free-text' && (
              <FreeText
                label={question.text}
                value={typeof given === 'string' ? given : ''}
                onChangeText={(text) => {
                  answer(index, text);
                }}
                maxLength={maxFreeTextLength}
                counter={t('survey.characters', {
                  used: typeof given === 'string' ? given.length : 0,
                  max: maxFreeTextLength,
                })}
                testID={`survey-${String(index)}-text`}
              />
            )}
          </View>
        );
      })}
      <Button
        label={t('survey.send')}
        disabled={replies.every((reply) => reply === null)}
        onPress={() => {
          onReply(replies);
        }}
        testID="survey-send"
      />
      <Button
        label={t('survey.dismiss')}
        variant="secondary"
        onPress={() => {
          onReply(null);
        }}
        testID="survey-dismiss"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.m,
    paddingVertical: spacing.l,
  },
  question: {
    gap: spacing.s,
  },
  questionText: {
    fontWeight: '600',
  },
  choices: {
    gap: spacing.s,
  },
});
