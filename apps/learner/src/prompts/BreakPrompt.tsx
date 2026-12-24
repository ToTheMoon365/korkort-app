import {
  maxFreeTextLength,
  stopReasonOptions,
  type StopReasonOption,
} from '@teoriproffs/local-store';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../design/AppText';
import { Button } from '../design/Button';
import { Choice } from '../design/Choice';
import { FreeText } from '../design/FreeText';
import { spacing } from '../design/tokens';

/** The interface texts of the reasons, as the UX specification proposes them in S23. */
const reasonTexts = {
  'passed-the-test': 'breakReason.passed-the-test',
  'took-a-break': 'breakReason.took-a-break',
  'did-not-help': 'breakReason.did-not-help',
  'other-app-or-book': 'breakReason.other-app-or-book',
  'something-else': 'breakReason.something-else',
} as const satisfies Record<StopReasonOption, string>;

/**
 * S23: the question why after a break of 14 days or more (SWR-APP-121). The
 * learner chooses any of the reasons, may add their own words, and sends the
 * answer or skips the question. A skip sends nothing.
 */
export function BreakPrompt({
  onAnswer,
}: {
  /** Takes the reasons and the text, or null when the learner skipped the question. */
  onAnswer: (answer: { reasons: StopReasonOption[]; text: string } | null) => void;
}) {
  const { t } = useTranslation();
  const [reasons, setReasons] = useState<StopReasonOption[]>([]);
  const [text, setText] = useState('');

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <AppText variant="title" accessibilityRole="header">
        {t('breakReason.title')}
      </AppText>
      <AppText style={styles.question}>{t('breakReason.question')}</AppText>
      <AppText variant="muted">{t('breakReason.hint')}</AppText>
      <View accessibilityLabel={t('breakReason.question')} style={styles.choices}>
        {stopReasonOptions.map((option) => (
          <Choice
            key={option}
            role="checkbox"
            label={t(reasonTexts[option])}
            checked={reasons.includes(option)}
            onPress={() => {
              setReasons((current) =>
                current.includes(option)
                  ? current.filter((chosen) => chosen !== option)
                  : [...current, option],
              );
            }}
            testID={`break-${option}`}
          />
        ))}
      </View>
      <FreeText
        label={t('breakReason.text')}
        value={text}
        onChangeText={setText}
        maxLength={maxFreeTextLength}
        counter={t('breakReason.characters', { used: text.length, max: maxFreeTextLength })}
        testID="break-text"
      />
      <Button
        label={t('breakReason.send')}
        disabled={reasons.length === 0 && text.trim() === ''}
        onPress={() => {
          onAnswer({ reasons, text });
        }}
        testID="break-send"
      />
      <Button
        label={t('breakReason.skip')}
        variant="secondary"
        onPress={() => {
          onAnswer(null);
        }}
        testID="break-skip"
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
    fontWeight: '600',
  },
  choices: {
    gap: spacing.s,
  },
});
