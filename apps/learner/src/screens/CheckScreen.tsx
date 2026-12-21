import type { CheckQuestion, Provision } from '@kortklar/content-schema';
import { momentState } from '@kortklar/core';
import {
  recordCheckAnswer,
  uuidV7,
  type InstalledRelease,
  type StoredCheckAnswer,
} from '@kortklar/local-store';
import { getRandomBytes } from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useWithoutAccount } from '../access/useAccess';
import { checkMinutes } from '../book/book';
import { BookBar, BookTag } from '../book/BookBar';
import { bookColours, stateLooks } from '../book/bookColours';
import { BookFooter } from '../book/BookFooter';
import { MomentGate, type OpenMoment } from '../book/MomentGate';
import { SourceTags } from '../book/SourceTags';
import { StateSymbol } from '../book/StateSymbol';
import { useStateWord } from '../book/stateWords';
import { ContentImage } from '../content/ContentImage';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { MessageScreen } from '../design/MessageScreen';
import { sheetRise } from '../design/Sheet';
import { colours, fontSizes, minTouchSize, pageMargin, partSizes, spacing } from '../design/tokens';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

/** The random bytes of an event ID (UUID version 7). */
const idBytes = 10;

/** A new ID of a check, the same for each of its answers. */
function newCheckId(): string {
  return uuidV7(Date.now(), getRandomBytes(idBytes));
}

/**
 * S41 The check of a moment (SWR-APP-161, SWR-APP-177): the questions of the
 * moment's lesson one at a time, as in practice. After each answer, the
 * feedback rises from the foot, with whether it was right, the explanation
 * of the right answer and its sources, and each answer is stored as a check
 * answer before it shows (SWR-APP-178). The end shows the moment's new state
 * (SWR-APP-163) with what the learner missed, and when a gap remains, offers
 * to read the lesson again and to take the check again. The check goes back
 * to where it started: the lesson or Boken.
 */
export function CheckScreen() {
  const { t } = useTranslation();
  const { moment, from } = useLocalSearchParams<{ moment?: string; from?: string }>();
  const release = useStudyPackage();
  if (release === undefined || moment === undefined) {
    return <MessageScreen message={t('book.missing')} />;
  }
  return (
    <Fit>
      <MomentGate
        release={release}
        momentId={moment}
        target={{ pathname: '/book/check', params: { moment } }}
      >
        {(open) => <Check release={release} open={open} fromLesson={from === 'lesson'} />}
      </MomentGate>
    </Fit>
  );
}

interface CheckProps {
  release: InstalledRelease;
  open: OpenMoment;
  /** Whether the check started from the lesson, to which it then goes back. */
  fromLesson: boolean;
}

function Check({ release, open, fromLesson }: CheckProps) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const router = useRouter();
  const db = useStore();
  const fit = useFit();
  const withoutAccount = useWithoutAccount();
  const window = useWindowDimensions();
  const { moment, lesson } = open;
  const questions = lesson.check;

  const [checkId, setCheckId] = useState(newCheckId);
  useStudyActivity({ package: release.package, activity: 'check', id: checkId });
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | undefined>(undefined);
  const [answers, setAnswers] = useState<readonly StoredCheckAnswer[]>([]);
  const [ended, setEnded] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const [feedbackHeight, setFeedbackHeight] = useState(0);

  const question = questions[index];
  const answer = answers.length > index ? answers[index] : undefined;
  const last = index + 1 >= questions.length;

  function openProvision(id: string) {
    router.push({ pathname: '/book/provision', params: { id } });
  }

  function submit() {
    if (question === undefined || selected === undefined) return;
    // Stored before the feedback shows, which comes from the stored event.
    const event = recordCheckAnswer(
      db,
      {
        package: release.package,
        moment: moment.id,
        question: question.id,
        answer: selected,
        checkId,
        withoutAccount,
      },
      { now: Date.now(), random: getRandomBytes(idBytes) },
    );
    setAnswers([...answers, event]);
  }

  function next() {
    if (last) {
      setEnded(true);
      return;
    }
    setIndex(index + 1);
    setSelected(undefined);
  }

  function again() {
    setCheckId(newCheckId());
    setIndex(0);
    setSelected(undefined);
    setAnswers([]);
    setEnded(false);
  }

  function readAgain() {
    if (fromLesson) router.back();
    else router.replace({ pathname: '/book/lesson', params: { moment: moment.id } });
  }

  if (ended || question === undefined) {
    return (
      <CheckEnd
        open={open}
        answers={answers}
        provisions={release.provisions}
        onOpenProvision={openProvision}
        onAgain={again}
        onReadAgain={readAgain}
        onDone={() => {
          router.dismissTo('/book');
        }}
      />
    );
  }

  const text = textIn(question.text, language);
  const shownFeedback = answer === undefined ? 0 : feedbackHeight - footerHeight;
  return (
    <View style={[styles.screen, { direction }]} testID="check">
      <BookBar kind="close" scrolled={false}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.segments, { gap: 6 * fit }]}
          testID="check-progress"
        >
          {questions.map((candidate, place) => (
            <View
              key={candidate.id}
              style={[
                styles.segment,
                { height: 6 * fit, borderRadius: 3 * fit },
                place < answers.length && styles.segmentDone,
              ]}
            />
          ))}
        </View>
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.m * fit,
          paddingBottom: spacing.l * fit + Math.max(0, shownFeedback),
        }}
      >
        <AppText style={styles.label}>
          {t('book.questionOf', { number: index + 1, total: questions.length })}
        </AppText>
        <ContentText
          language={text.language}
          accessibilityRole="header"
          style={[styles.question, { marginTop: spacing.xs * fit }]}
        >
          {text.text}
        </ContentText>
        <QuestionMedia packageId={release.package} question={question} language={language} />
        <View
          accessibilityRole="radiogroup"
          style={{ marginTop: spacing.m * fit - spacing.xs * fit, gap: spacing.s * fit }}
        >
          {question.options.map((option) => {
            const state =
              answer === undefined
                ? option.id === selected
                  ? 'selected'
                  : 'open'
                : option.correct
                  ? 'right'
                  : option.id === answer.answer
                    ? 'wrong'
                    : 'closed';
            return (
              <CheckOption
                key={option.id}
                text={textIn(option.text, language)}
                state={state}
                onPress={
                  answer === undefined
                    ? () => {
                        setSelected(option.id);
                      }
                    : undefined
                }
                testID={`check-option-${option.id}`}
              />
            );
          })}
        </View>
      </ScrollView>
      {answer === undefined ? null : (
        <RisingFeedback
          key={`feedback-${String(index)}`}
          onHeight={setFeedbackHeight}
          style={[
            styles.feedback,
            answer.correct ? styles.feedbackRight : styles.feedbackWrong,
            {
              paddingBottom: footerHeight,
              borderTopStartRadius: spacing.l * fit,
              borderTopEndRadius: spacing.l * fit,
            },
          ]}
          testID="check-feedback"
        >
          {/* With a large text size, the feedback scrolls in at most half the screen. */}
          <ScrollView
            style={{ maxHeight: window.height / 2 }}
            contentContainerStyle={{
              paddingTop: spacing.l * fit - spacing.xs * fit,
              paddingHorizontal: pageMargin * fit,
            }}
          >
            <View accessibilityLiveRegion="polite" style={[styles.feedbackHead, { gap: 10 * fit }]}>
              {answer.correct ? <RightMark /> : <WrongMark />}
              <AppText
                accessibilityRole="header"
                style={[
                  styles.feedbackTitle,
                  { color: answer.correct ? colours.correct : colours.incorrect },
                ]}
              >
                {answer.correct ? t('book.right') : t('book.notQuite')}
              </AppText>
            </View>
            <Explanation question={question} language={language} />
            <SourceTags
              sources={question.sources}
              provisions={release.provisions}
              onOpen={openProvision}
              onFeedback
            />
          </ScrollView>
        </RisingFeedback>
      )}
      <View
        onLayout={(event) => {
          setFooterHeight(event.nativeEvent.layout.height);
        }}
      >
        {answer === undefined ? (
          <BookFooter
            label={t('practice.answer')}
            disabled={selected === undefined}
            onPress={submit}
            testID="check-answer"
          />
        ) : (
          <BookFooter
            label={last ? t('book.seeResult') : t('practice.next')}
            onPress={next}
            onFeedback
            testID="check-next"
          />
        )}
      </View>
    </View>
  );
}

interface RisingFeedbackProps {
  children: ReactNode;
  /** Tells the check how high the feedback is, so that the question can scroll above it. */
  onHeight: (height: number) => void;
  style: StyleProp<ViewStyle>;
  testID: string;
}

/**
 * The feedback after an answer, which rises from the foot on the curve of
 * the app's sheets, and stands still with reduced motion. It shows from the
 * first frame in which its height is known, so that it never jumps.
 */
function RisingFeedback({ children, onHeight, style, testID }: RisingFeedbackProps) {
  const [height, setHeight] = useState<number | undefined>(undefined);
  const progress = useSharedValue(0);
  useEffect(() => {
    if (height !== undefined) {
      progress.set(withTiming(1, { ...sheetRise, reduceMotion: ReduceMotion.System }));
    }
  }, [height, progress]);
  const rising = useAnimatedStyle(() => ({
    opacity: height === undefined ? 0 : 1,
    transform: [{ translateY: (1 - progress.get()) * (height ?? 0) }],
  }));
  return (
    <Animated.View
      onLayout={(event) => {
        const measured = event.nativeEvent.layout.height;
        setHeight((current) => current ?? measured);
        onHeight(measured);
      }}
      style={[style, rising]}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}

/** The explanation of the right answer of a check question. */
function Explanation({ question, language }: { question: CheckQuestion; language: Language }) {
  const fit = useFit();
  const explanation = textIn(question.explanation, language);
  return (
    <ContentText
      language={explanation.language}
      style={{ marginTop: spacing.s * fit }}
      testID="check-explanation"
    >
      {explanation.text}
    </ContentText>
  );
}

/** The picture or the scene of a check question, if it has one. A scene shows its text alternative until the scenes move. */
function QuestionMedia({
  packageId,
  question,
  language,
}: {
  packageId: string;
  question: CheckQuestion;
  language: Language;
}) {
  const fit = useFit();
  const card = [
    styles.media,
    {
      marginTop: spacing.m * fit - spacing.xs * fit,
      borderRadius: 20 * fit,
      padding: spacing.m * fit,
    },
  ];
  if (question.picture !== undefined) {
    return (
      <View style={[card, styles.picture]}>
        <ContentImage
          packageId={packageId}
          file={question.picture.file}
          alt={textIn(question.picture.alt, language)}
          style={[styles.image, { height: 108 * fit }]}
        />
      </View>
    );
  }
  if (question.scene !== undefined) {
    const alt = textIn(question.scene.alt, language);
    return (
      <View style={[card, styles.scene, { gap: spacing.m * fit - spacing.xs * fit }]}>
        <Icon icon={Clapperboard} colour={bookColours.ink} />
        <ContentText language={alt.language} style={styles.sceneText}>
          {alt.text}
        </ContentText>
      </View>
    );
  }
  return null;
}

/** How an answer option of a check shows: before an answer, chosen, and after it. */
type OptionState = 'open' | 'selected' | 'right' | 'wrong' | 'closed';

interface CheckOptionProps {
  text: { text: string; language: Language };
  state: OptionState;
  /** Chooses the option, until the learner has answered. */
  onPress: (() => void) | undefined;
  testID: string;
}

/**
 * An answer option of a check. After the answer, the right option shows in
 * green with the word Rätt svar, and a wrong answer in red with Ditt svar,
 * each with a symbol, so that the colour is never the only sign.
 */
function CheckOption({ text, state, onPress, testID }: CheckOptionProps) {
  const { t } = useTranslation();
  const fit = useFit();
  const word =
    state === 'right'
      ? t('practice.correctOption')
      : state === 'wrong'
        ? t('practice.yourAnswer')
        : undefined;
  const marked = state === 'right' || state === 'wrong';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: state === 'selected', disabled: onPress === undefined }}
      accessibilityLabel={word === undefined ? text.text : `${text.text}, ${word}`}
      disabled={onPress === undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          minHeight: 52 * fit,
          gap: spacing.m * fit - spacing.xs * fit,
          borderRadius: 14 * fit,
          paddingVertical: spacing.s * fit,
          paddingHorizontal: (marked || state === 'selected' ? 13 : 14) * fit,
        },
        state === 'selected' && styles.optionSelected,
        state === 'right' && styles.optionRight,
        state === 'wrong' && styles.optionWrong,
        pressed && styles.optionPressed,
      ]}
      testID={testID}
    >
      {state === 'right' ? (
        <RightMark />
      ) : state === 'wrong' ? (
        <WrongMark />
      ) : (
        <Radio chosen={state === 'selected'} />
      )}
      <ContentText language={text.language} style={styles.optionText}>
        {text.text}
      </ContentText>
      {word === undefined ? null : (
        <AppText
          style={[
            styles.optionWord,
            { color: state === 'right' ? colours.correct : colours.incorrect },
          ]}
        >
          {word}
        </AppText>
      )}
    </Pressable>
  );
}

/** The round of an option before the answer, filled at its middle when chosen. */
function Radio({ chosen }: { chosen: boolean }) {
  const fit = useFit();
  return (
    <View
      style={[
        styles.radio,
        { width: 22 * fit, height: 22 * fit, borderRadius: 11 * fit },
        chosen && styles.radioChosen,
      ]}
    >
      {chosen ? (
        <View
          style={[styles.radioDot, { width: 10 * fit, height: 10 * fit, borderRadius: 5 * fit }]}
        />
      ) : null}
    </View>
  );
}

/** The green round with a white check of a right answer. */
function RightMark() {
  const fit = useFit();
  return (
    <Svg width={22 * fit} height={22 * fit} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={12} fill={stateLooks.understood.mark} />
      <Path
        d="M7.2 12.4l3.2 3.2 6.4-6.6"
        fill="none"
        stroke={colours.surface}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** The red round with a white cross of a wrong answer. */
function WrongMark() {
  const fit = useFit();
  return (
    <Svg width={22 * fit} height={22 * fit} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={12} fill={colours.incorrect} />
      <Path
        d="M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6"
        fill="none"
        stroke={colours.surface}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

interface CheckEndProps {
  open: OpenMoment;
  answers: readonly StoredCheckAnswer[];
  provisions: readonly Provision[];
  onOpenProvision: (id: string) => void;
  onAgain: () => void;
  onReadAgain: () => void;
  onDone: () => void;
}

/**
 * The end of a check (SWR-APP-177): the moment's new state as its symbol and
 * its word, how many answers were right, and what the learner missed with
 * the right answer and its sources. With a gap, the button reads the lesson
 * again, and a row takes the check again.
 */
function CheckEnd({
  open,
  answers,
  provisions,
  onOpenProvision,
  onAgain,
  onReadAgain,
  onDone,
}: CheckEndProps) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const fit = useFit();
  const stateWord = useStateWord();
  const { moment, lesson } = open;
  const state = momentState(answers);
  const right = answers.filter((answer) => answer.correct).length;
  const name = textIn(moment.name, language).text;
  const missed = answers
    .filter((answer) => !answer.correct)
    .map((answer) => lesson.check.find((question) => question.id === answer.question))
    .filter((question) => question !== undefined);
  const count = lesson.check.length;
  return (
    <View style={[styles.screen, { direction }]} testID="check-end">
      <BookBar kind="back" scrolled={false}>
        <BookTag />
      </BookBar>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: 14 * fit,
          paddingBottom: spacing.l * fit,
        }}
      >
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={stateWord(state)}
          style={[styles.endTitle, { gap: spacing.m * fit - spacing.xs * fit }]}
        >
          <StateSymbol state={state} size={30} />
          <AppText style={styles.endTitleText}>{stateWord(state)}</AppText>
        </View>
        <AppText style={[styles.endText, { marginTop: spacing.xs * fit }]}>
          {state === 'understood'
            ? t('book.endUnderstood', { total: count, moment: name })
            : t('book.endGap', { right, total: count, moment: name })}
        </AppText>
        {missed.length === 0 ? null : (
          <View
            style={[
              styles.missed,
              {
                marginTop: spacing.m * fit,
                borderRadius: 20 * fit,
                padding: spacing.m * fit,
                gap: spacing.m * fit,
              },
            ]}
            testID="check-missed"
          >
            <AppText style={styles.missedLabel}>{t('book.missed')}</AppText>
            {missed.map((question) => {
              const text = textIn(question.text, language);
              const rightOption = question.options.find((option) => option.correct);
              const rightText =
                rightOption === undefined ? undefined : textIn(rightOption.text, language);
              return (
                <View key={question.id}>
                  <ContentText language={text.language} style={styles.missedQuestion}>
                    {text.text}
                  </ContentText>
                  {rightText === undefined ? null : (
                    <AppText style={[styles.missedAnswer, { marginTop: 6 * fit }]}>
                      <AppText
                        style={styles.missedRight}
                      >{`${t('practice.correctOption')}: `}</AppText>
                      <ContentText language={rightText.language} style={styles.missedAnswer}>
                        {rightText.text}
                      </ContentText>
                    </AppText>
                  )}
                  <SourceTags
                    sources={question.sources}
                    provisions={provisions}
                    onOpen={onOpenProvision}
                  />
                </View>
              );
            })}
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={onAgain}
          style={({ pressed }) => [
            styles.again,
            {
              minHeight: 60 * fit,
              marginTop: spacing.m * fit,
              borderRadius: 16 * fit,
              gap: spacing.m * fit - spacing.xs * fit,
              paddingStart: spacing.m * fit,
              paddingEnd: spacing.m * fit - spacing.xs * fit,
            },
            pressed && styles.againPressed,
          ]}
          testID="check-again"
        >
          <View style={styles.againText}>
            <AppText style={styles.againName}>{t('book.takeAgain')}</AppText>
            <AppText variant="muted">
              {t('book.checkLength', {
                questions: t('practice.questionCount', { count }),
                minutes: checkMinutes(count),
              })}
            </AppText>
          </View>
          <Icon icon={ChevronRight} directional colour={colours.mutedText} size={20} />
        </Pressable>
      </ScrollView>
      {state === 'understood' ? (
        <BookFooter label={t('book.done')} onPress={onDone} testID="check-done" />
      ) : (
        <BookFooter label={t('book.readAgain')} onPress={onReadAgain} testID="check-read-again" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  segments: {
    flex: 1,
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
    backgroundColor: colours.divider,
  },
  segmentDone: {
    backgroundColor: bookColours.line,
  },
  label: {
    color: bookColours.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  question: {
    fontSize: fontSizes.question,
    fontWeight: '600',
  },
  media: {
    backgroundColor: bookColours.tint,
  },
  picture: {
    alignItems: 'center',
  },
  image: {
    maxWidth: '100%',
  },
  scene: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  sceneText: {
    flex: 1,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: minTouchSize,
    backgroundColor: colours.surface,
    borderWidth: 1,
    borderColor: bookColours.optionEdge,
  },
  optionSelected: {
    borderWidth: 2,
    borderColor: colours.accent,
    backgroundColor: colours.selected,
  },
  optionRight: {
    borderWidth: 2,
    borderColor: colours.correct,
    backgroundColor: colours.correctBackground,
  },
  optionWrong: {
    borderWidth: 2,
    borderColor: colours.incorrect,
    backgroundColor: colours.incorrectBackground,
  },
  optionPressed: {
    backgroundColor: colours.pressed,
  },
  optionText: {
    flex: 1,
  },
  optionWord: {
    fontSize: partSizes.source,
    fontWeight: '600',
  },
  radio: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colours.border,
  },
  radioChosen: {
    borderColor: colours.accent,
  },
  radioDot: {
    backgroundColor: colours.accent,
  },
  feedback: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    boxShadow: '0 -6px 18px rgba(30, 42, 59, 0.08)',
  },
  feedbackRight: {
    backgroundColor: colours.correctBackground,
  },
  feedbackWrong: {
    backgroundColor: colours.incorrectBackground,
  },
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedbackTitle: {
    fontSize: fontSizes.question,
    fontWeight: '600',
  },
  endTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  endTitleText: {
    flexShrink: 1,
    fontSize: partSizes.page,
    fontWeight: '600',
  },
  endText: {
    color: colours.mutedText,
  },
  missed: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  missedLabel: {
    color: bookColours.ink,
    fontSize: fontSizes.small,
    fontWeight: '600',
  },
  missedQuestion: {
    fontWeight: '600',
  },
  missedAnswer: {
    fontSize: partSizes.moment,
  },
  missedRight: {
    color: colours.correct,
    fontSize: partSizes.moment,
    fontWeight: '600',
  },
  again: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  againPressed: {
    backgroundColor: colours.pressed,
  },
  againText: {
    flex: 1,
    minWidth: 0,
  },
  againName: {
    fontWeight: '600',
  },
});
