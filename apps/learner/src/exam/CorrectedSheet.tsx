import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BookBar } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { dateOf, dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { examPress } from '../design/haptics';
import { colours, pageMargin, partSizes, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { QuestionTop, topType } from '../practice/QuestionTop';

import { AnswerSheet } from './AnswerSheet';
import { examLook } from './examLook';
import { LevelHeading, LevelPage, type LevelPlace } from './levels';
import { standing, type ExamReview } from './review';

interface CorrectedSheetProps {
  review: ExamReview;
  /** The place in the exam of the question that the learner came from, counted from 0, if any. */
  current: number | undefined;
  /** Opens the question at a place in the exam, counted from 0. */
  onOpen: (index: number) => void;
  /** Goes through the missed questions. */
  onMissed: () => void;
  onBack: () => void;
  place: LevelPlace;
}

/**
 * The answer sheet of a submitted exam, corrected (S15, C18, SWR-APP-254):
 * how many answers were wrong and how many questions had none, and a bubble
 * for each question, which opens it with its explanation. The button goes
 * through the missed ones.
 */
export function CorrectedSheet({
  review,
  current,
  onOpen,
  onMissed,
  onBack,
  place,
}: CorrectedSheetProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const [scrolled, setScrolled] = useState(false);
  const { items, missed, notScored } = review;
  const states = new Set(items.map(standing));
  const open = missed.filter((item) => standing(item) === 'none').length;
  const wrong = missed.length - open;
  const wrongText = t('plan.steps.mistakesFlag', { count: wrong });
  const openText = t('exam.answers.openCount', { count: open });
  const title =
    missed.length === 0
      ? t('exam.answers.allRight')
      : open === 0
        ? wrongText
        : wrong === 0
          ? openText
          : t('exam.answers.both', { wrong: wrongText, open: openText });
  return (
    <>
      <BookBar kind="back" onPress={examPress(onBack)} scrolled={scrolled && place.shown} clear>
        <LevelHeading place={place}>
          <QuestionTop
            heading={
              <>
                <AppText accessibilityRole="header" numberOfLines={1} style={topType.title}>
                  {t('exam.overview')}
                </AppText>
                <AppText
                  numberOfLines={1}
                  style={[topType.line, { color: examLook.ink }]}
                  testID="review-exam-day"
                >
                  {t('exam.answers.examOf', {
                    day: dayAndMonth(dateOf(new Date(review.submittedAt)), language),
                  })}
                </AppText>
              </>
            }
          />
        </LevelHeading>
      </BookBar>
      <View style={styles.pages}>
        <LevelPage place={place}>
          <ScrollView
            onScroll={(event) => {
              setScrolled(event.nativeEvent.contentOffset.y > 0);
            }}
            scrollEventThrottle={32}
            contentContainerStyle={{
              paddingHorizontal: pageMargin * fit,
              paddingTop: 14 * fit,
              paddingBottom: spacing.l * fit,
            }}
          >
            <AppText
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={styles.title}
              testID="corrected-count"
            >
              {title}
            </AppText>
            <AppText
              style={[styles.subtitle, { marginTop: spacing.xs * fit }]}
              testID="corrected-text"
            >
              {notScored === 0
                ? t('exam.answers.textAll', { questions: items.length })
                : t('exam.answers.text', { questions: items.length, count: notScored })}
            </AppText>
            <AnswerSheet
              questions={items.map((item) => {
                const state = standing(item);
                const { number } = item;
                return {
                  id: item.id,
                  state,
                  spoken:
                    state === 'right'
                      ? t('exam.answers.right', { number })
                      : state === 'wrong'
                        ? t('exam.answers.wrong', { number })
                        : t('exam.answers.open', { number }),
                };
              })}
              legend={[
                { state: 'wrong' as const, name: t('exam.answers.legendWrong') },
                { state: 'none' as const, name: t('exam.during.legendOpen') },
                { state: 'right' as const, name: t('book.right') },
              ].filter(({ state }) => states.has(state))}
              current={current}
              onOpen={onOpen}
            />
          </ScrollView>
          {missed.length === 0 ? (
            <BookFooter label={t('exam.done')} onPress={examPress(onBack)} testID="review-done" />
          ) : (
            <BookFooter
              label={t('exam.answers.goThrough', { count: missed.length })}
              onPress={examPress(onMissed)}
              testID="review-missed"
            />
          )}
        </LevelPage>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  pages: {
    flex: 1,
  },
  title: {
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  subtitle: {
    color: colours.mutedText,
  },
});
