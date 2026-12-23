import { useRouter } from 'expo-router';
import Bookmark from 'lucide-react-native/icons/bookmark';
import BookmarkCheck from 'lucide-react-native/icons/bookmark-check';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { BookBar } from '../book/BookBar';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { examPress, examStepHaptic } from '../design/haptics';
import { ShortNote, useShortNote } from '../design/ShortNote';
import { colours, pageMargin, spacing } from '../design/tokens';
import { AnswerPanel } from '../practice/AnswerPanel';
import { explanationOf } from '../practice/explanation';
import { PartQuestion } from '../practice/PartQuestion';
import { LanguageButton, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import { QuestionTop } from '../practice/QuestionTop';
import { SaveToggle } from '../practice/SaveToggle';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { readAloudTexts } from '../readAloud/texts';

import { examLook } from './examLook';
import { LevelHeading, LevelPage, type LevelPlace } from './levels';
import { OverviewButton } from './OverviewButton';
import { QuestionHeading } from './QuestionHeading';
import type { ExamReview, ReviewItem } from './review';
import { StepFooter } from './StepFooter';

/** The room between the answers and the panel under them, in dp at a fit of 1. */
const overPanel = 14;

interface ReviewQuestionProps {
  review: ExamReview;
  /** The questions that the learner goes through: the missed ones, or the whole exam. */
  items: readonly ReviewItem[];
  whole: boolean;
  /** Where the learner stands among them, counted from 0. */
  at: number;
  onGo: (to: number) => void;
  onOverview: () => void;
  /** Goes one level up: Back, and Klar on the last question. */
  onBack: () => void;
  place: LevelPlace;
}

/**
 * A question of a submitted exam as practice shows an answer (S15, S08,
 * SWR-APP-021): the learner's answer and the right one over the explanation,
 * its law, Fråga coachen (SWR-APP-035) and Rapportera fel (SWR-APP-053).
 * The foot is that of the exam, so that the review feels like the exam with
 * its answers opened (D-187). The question can be saved for practice
 * (SWR-APP-006).
 */
export function ReviewQuestion({
  review,
  items,
  whole,
  at,
  onGo,
  onOverview,
  onBack,
  place,
}: ReviewQuestionProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const fit = useFit();
  const scroll = useRef<ScrollViewInstance>(null);
  // Each question comes with its answers just over the panel, until the
  // learner scrolls it themselves.
  const [settled, setSettled] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const [panelHeight, setPanelHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  // What the learner just did with Spara, which a note under the bar says for a moment.
  const [note, showNote] = useShortNote();
  const item = items[at];
  const question = item?.question;
  const answer = item?.answer;
  const shown = useQuestionLanguage(question);
  const last = at === items.length - 1;
  const number = item?.number ?? 0;
  const total = review.items.length;

  function go(to: number) {
    onGo(to);
    setSettled(false);
    setNotice(undefined);
    showNote(undefined);
    AccessibilityInfo.announceForAccessibility(
      t('exam.questionOf', { number: items[to]?.number ?? 0, total }),
    );
  }

  /** Says what a tool of the question has to say over the question, where the page then goes. */
  function tell(text: string | undefined) {
    setNotice(text);
    if (text === undefined) return;
    setSettled(true);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  useEffect(() => {
    scroll.current?.scrollToEnd({ animated: false });
  }, [at]);

  return (
    <>
      <View
        onLayout={(event) => {
          setBarHeight(event.nativeEvent.layout.height);
        }}
      >
        <BookBar kind="back" onPress={examPress(onBack)} scrolled={scrolled && place.shown} clear>
          <LevelHeading place={place}>
            <QuestionTop
              heading={
                <QuestionHeading
                  number={number}
                  total={total}
                  missed={whole ? undefined : { number: at + 1, total: items.length }}
                />
              }
              tools={
                <>
                  {/* The whole exam opens from the overview, and Back leads there. */}
                  {whole ? null : <OverviewButton onPress={onOverview} />}
                  {question === undefined ? null : (
                    <>
                      <LanguageButton question={shown} haptic={examStepHaptic} onMissing={tell} />
                      <SaveToggle
                        key={question.id}
                        packageId={review.package}
                        questionId={question.id}
                        ink={examLook.ink}
                        haptic={examStepHaptic}
                        onChange={(saved) => {
                          const text = saved ? t('practice.savedNote') : t('practice.unsavedNote');
                          AccessibilityInfo.announceForAccessibility(text);
                          showNote({ text, icon: saved ? BookmarkCheck : Bookmark });
                        }}
                      />
                      <ReadAloudButton
                        key={`${question.id}-${shown.language}`}
                        {...readAloudTexts(
                          question,
                          shown.language,
                          explanationOf(question, answer?.answer, shown.language),
                        )}
                        haptic={examStepHaptic}
                        onNotice={tell}
                      />
                    </>
                  )}
                </>
              }
            />
          </LevelHeading>
        </BookBar>
      </View>
      <View style={styles.pages}>
        <LevelPage place={place}>
          <ScrollView
            ref={scroll}
            onScroll={(event) => {
              setScrolled(event.nativeEvent.contentOffset.y > 0);
            }}
            onScrollBeginDrag={() => {
              setSettled(true);
            }}
            onContentSizeChange={() => {
              if (!settled) scroll.current?.scrollToEnd({ animated: false });
            }}
            scrollEventThrottle={32}
            contentContainerStyle={{
              paddingHorizontal: pageMargin * fit,
              paddingBottom: overPanel * fit + Math.max(0, panelHeight - footerHeight),
            }}
          >
            {notice === undefined ? null : (
              <AppText
                accessibilityLiveRegion="polite"
                style={[styles.notice, { marginTop: spacing.s * fit }]}
                testID="read-aloud-notice"
              >
                {notice}
              </AppText>
            )}
            {question === undefined ? (
              <AppText style={{ marginTop: spacing.m * fit }}>{t('exam.missing')}</AppText>
            ) : (
              <PartQuestion
                question={question}
                language={shown.language}
                look={examLook}
                selected={undefined}
                answered={answer?.answer}
                revealed
                onSelect={() => undefined}
                onOpenImage={() => {
                  router.push({
                    pathname: '/image',
                    params: { package: question.package, question: question.id },
                  });
                }}
              />
            )}
          </ScrollView>
          {question === undefined ? null : (
            <AnswerPanel
              question={question}
              answer={answer}
              language={shown.language}
              provisions={review.provisions}
              look={examLook}
              part="exam"
              footerHeight={footerHeight}
              onHeight={setPanelHeight}
            />
          )}
          <View
            onLayout={(event) => {
              setFooterHeight(event.nativeEvent.layout.height);
            }}
          >
            <StepFooter
              onPrevious={
                at === 0
                  ? undefined
                  : () => {
                      go(at - 1);
                    }
              }
              next={{
                label: last ? t('exam.done') : t('exam.next'),
                onPress: () => {
                  if (last) onBack();
                  else go(at + 1);
                },
                testID: last ? 'review-done' : 'next',
              }}
              onFeedback={question !== undefined}
            />
          </View>
        </LevelPage>
      </View>
      <ShortNote
        note={place.shown ? note : undefined}
        top={barHeight}
        ground={examLook.ink}
        testID="saved-note"
      />
    </>
  );
}

const styles = StyleSheet.create({
  pages: {
    flex: 1,
  },
  notice: {
    color: colours.mutedText,
  },
});
