import { queueReport, storedQuestion } from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '../design/AppText';
import { BackButton } from '../design/BackButton';
import { Button } from '../design/Button';
import { ContentText } from '../design/ContentText';
import { Screen } from '../design/Screen';
import { colours, fontSizes, minTouchSize, radius, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import { languages, type Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStore } from '../store/StoreProvider';

/** The categories of an error report (D-118), as the API takes them. */
const reportCategories = ['wrong-answer', 'explanation', 'translation', 'image', 'other'] as const;
type ReportCategory = (typeof reportCategories)[number];

/** The longest comment (SWR-APP-053). */
const maxComment = 500;

const idBytes = 10;

/**
 * The error report of a question (SWR-APP-053): one category from a fixed
 * list and an optional comment of up to 500 characters. The report waits on
 * the device, with the question ID, the content version and the content
 * language shown, until the next sync sends it (SWR-APP-054). The question
 * comes from the route: `/report?package=…&question=…&language=…`.
 */
export function ReportScreen() {
  const { t } = useTranslation();
  const { language: interfaceLanguage } = useLanguage();
  const params = useLocalSearchParams<{ package?: string; question?: string; language?: string }>();
  const db = useStore();
  const question =
    params.package === undefined || params.question === undefined
      ? undefined
      : storedQuestion(db, params.package, params.question);
  const language: Language =
    languages.find((candidate) => candidate === params.language) ?? interfaceLanguage;
  const [category, setCategory] = useState<ReportCategory>();
  const [comment, setComment] = useState('');
  const [sent, setSent] = useState(false);

  if (question === undefined) {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText style={styles.message}>{t('report.missing')}</AppText>
      </Screen>
    );
  }
  if (sent) {
    return (
      <Screen>
        <BackButton label={t('common.back')} />
        <AppText accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.message}>
          {t('report.sent')}
        </AppText>
      </Screen>
    );
  }

  const text = textIn(question.text, language);
  return (
    <Screen>
      <BackButton label={t('common.back')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText variant="title" accessibilityRole="header">
          {t('report.title')}
        </AppText>
        <ContentText language={text.language} style={styles.question}>
          {text.text}
        </ContentText>
        <AppText style={styles.label}>{t('report.intro')}</AppText>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('report.intro')}
          style={styles.choices}
        >
          {reportCategories.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: option === category }}
              onPress={() => {
                setCategory(option);
              }}
              style={[styles.choice, option === category && styles.chosen]}
              testID={`category-${option}`}
            >
              <AppText>{t(`report.${option}`)}</AppText>
            </Pressable>
          ))}
        </View>
        <AppText style={styles.label}>{t('report.comment')}</AppText>
        <TextInput
          accessibilityLabel={t('report.comment')}
          value={comment}
          onChangeText={setComment}
          maxLength={maxComment}
          multiline
          style={styles.comment}
          testID="report-comment"
        />
        <AppText variant="muted" testID="report-characters">
          {t('report.characters', { used: comment.length, max: maxComment })}
        </AppText>
        <Button
          label={t('report.send')}
          disabled={category === undefined}
          onPress={() => {
            if (category === undefined) return;
            queueReport(
              db,
              {
                kind: 'error-report',
                report: {
                  questionId: question.id,
                  contentVersion: question.version,
                  contentLanguage: language,
                  category,
                  comment: comment.trim(),
                },
              },
              { now: Date.now(), random: getRandomBytes(idBytes) },
            );
            setSent(true);
          }}
          testID="send-report"
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: {
    marginTop: spacing.m,
  },
  content: {
    gap: spacing.m,
    paddingBottom: spacing.xl,
  },
  question: {
    fontWeight: '600',
  },
  label: {
    fontWeight: '700',
  },
  choices: {
    gap: spacing.s,
  },
  choice: {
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
  comment: {
    minHeight: 96,
    padding: spacing.m,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colours.divider,
    fontSize: fontSizes.body,
    color: colours.text,
    textAlignVertical: 'top',
  },
});
