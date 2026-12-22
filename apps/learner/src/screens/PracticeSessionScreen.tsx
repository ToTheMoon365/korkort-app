import type { Provision } from '@kortklar/content-schema';
import type { InstalledRelease, StoredQuestion } from '@kortklar/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Bookmark from 'lucide-react-native/icons/bookmark';
import BookmarkCheck from 'lucide-react-native/icons/bookmark-check';
import { useEffect, useRef, useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AccessGate } from '../access/AccessGate';
import { BookBar, PartTag } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { answerHaptic } from '../design/haptics';
import { Icon } from '../design/Icon';
import { RisingFeedback } from '../design/RisingFeedback';
import { colours, pageMargin, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { ProvisionSheet, ReportSheet } from '../practice/AnswerSheets';
import { EndOfSession } from '../practice/EndOfSession';
import { provisionOf } from '../practice/Feedback';
import { rulesFirst } from '../practice/legalBasis';
import { PartQuestion } from '../practice/PartQuestion';
import { PracticeFeedback } from '../practice/PracticeFeedback';
import { LanguageButton, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import { SaveToggle } from '../practice/SaveToggle';
import {
  scopeFromParams,
  scopeParams,
  studyActivityOf,
  type PracticeScope,
} from '../practice/session';
import { usePracticeSession } from '../practice/usePracticeSession';
import { useStudyPackage } from '../practice/useStudyPackage';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { readAloudTexts } from '../readAloud/texts';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

const look = partColours.practice;

/**
 * A practice session in Övning's turquoise (S07, S08, D-175): one question at
 * a time, and after each answer the feedback rises from the foot with the
 * explanation, the sources, the coach and the report of an error. The learner
 * selects an option and answers with the main button, so a slip of the finger
 * is not an answer, and ends the session whenever they like, which shows what
 * the session gave (S44). Without access to the package, it practises the
 * free tier's questions, also when a link opens it (SWR-APP-096).
 */
export function PracticeSessionScreen() {
  return (
    <AccessGate freeTier>
      <PracticeSessionOfPackage />
    </AccessGate>
  );
}

/** Leaves the session for the page it came from, or for Övning when a link opened it. */
function useLeave() {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace('/practice');
  };
}

function PracticeSessionOfPackage() {
  const { t } = useTranslation();
  const { direction } = useLanguage();
  const fit = useFit();
  const leave = useLeave();
  const release = useStudyPackage();
  const scope = scopeFromParams(useLocalSearchParams());

  if (release === undefined) {
    return (
      <View style={[styles.screen, { direction }]}>
        <BookBar kind="close" label={t('practice.end')} onPress={leave} scrolled={false} />
        <AppText style={[styles.message, { paddingHorizontal: pageMargin * fit }]}>
          {t('start.noContent')}
        </AppText>
      </View>
    );
  }
  return <Session release={release} scope={scope} />;
}

function Session({ release, scope }: { release: InstalledRelease; scope: PracticeScope }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { direction, language } = useLanguage();
  const fit = useFit();
  const window = useWindowDimensions();
  const leave = useLeave();
  const session = usePracticeSession(release.package, scope);
  const [ended, setEnded] = useState(false);
  const { question, answer } = session;
  // The end shows once the learner closes a session with answers, or when a
  // session of mistakes or a step of Din plan has no question left.
  const showsEnd = session.answered > 0 && (ended || question === undefined);
  // The session's study time is kept as the end shows, so that the end can
  // say its minutes.
  useStudyActivity(
    showsEnd
      ? undefined
      : {
          package: release.package,
          activity: studyActivityOf(scope),
          id: session.sessionId,
          questions: session.answered,
        },
  );
  const scroll = useRef<ScrollViewInstance>(null);
  const [scrolled, setScrolled] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const [feedbackHeight, setFeedbackHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  // What the learner just did with Spara, which a note under the bar says
  // for a moment (the PO, 2026-12-22).
  const [savedNote, setSavedNote] = useState<{ saved: boolean; at: number }>();
  const [barHeight, setBarHeight] = useState(0);
  useEffect(() => {
    if (savedNote === undefined) return undefined;
    const timer = setTimeout(() => {
      setSavedNote(undefined);
    }, 1800);
    return () => {
      clearTimeout(timer);
    };
  }, [savedNote]);
  const [lawOpen, setLawOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const shown = useQuestionLanguage(question);
  const title = titleOf(scope, release, language, t);

  function close() {
    if (session.answered > 0) setEnded(true);
    else leave();
  }

  function submit() {
    const event = session.submit();
    if (event === undefined) return;
    answerHaptic(event.correct);
    AccessibilityInfo.announceForAccessibility(
      event.correct ? t('book.right') : t('book.notQuite'),
    );
  }

  function next() {
    session.next();
    setNotice(undefined);
    setReported(false);
    setSavedNote(undefined);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  if (showsEnd) {
    return (
      <EndOfSession
        release={release}
        scope={scope}
        sessionId={session.sessionId}
        questions={session.questions}
        onDone={() => {
          router.dismissTo('/practice');
        }}
        onGoOn={() => {
          // A new session of the same kind, or of mixed questions after a
          // step or once no mistake is left.
          const again =
            scope.kind === 'step' || scope.kind === 'mistakes' ? { kind: 'all' as const } : scope;
          router.replace({ pathname: '/practice/session', params: scopeParams(again) });
        }}
        onMistakes={() => {
          router.replace({ pathname: '/practice/session', params: { scope: 'mistakes' } });
        }}
        onPlan={() => {
          router.dismissTo('/plan');
        }}
      />
    );
  }

  if (question === undefined) {
    return (
      <View style={[styles.screen, { direction }]} testID="practice-session">
        <BookBar kind="close" label={t('practice.end')} onPress={leave} scrolled={false} />
        <AppText
          accessibilityRole="header"
          style={[styles.message, { paddingHorizontal: pageMargin * fit }]}
        >
          {t('practice.noQuestions')}
        </AppText>
      </View>
    );
  }

  const area = release.definition.testAreas.find((candidate) => candidate.id === question.testArea);
  const shownFeedback = answer === undefined ? 0 : feedbackHeight - footerHeight;
  return (
    <View style={[styles.screen, { direction }]} testID="practice-session">
      <View
        onLayout={(event) => {
          setBarHeight(event.nativeEvent.layout.height);
        }}
      >
        <BookBar
          kind="close"
          label={t('practice.end')}
          onPress={close}
          scrolled={scrolled || answer !== undefined}
        >
          <View style={[styles.top, { gap: spacing.s * fit }]}>
            {/* The title stands after the close button in small type, so
                that the question keeps the room (the PO, 2026-12-22), and
                the tally under it from the first answer. */}
            <View style={styles.heading}>
              {title.language === undefined ? (
                <AppText
                  accessibilityRole="header"
                  numberOfLines={1}
                  style={styles.title}
                  testID="session-title"
                >
                  {title.text}
                </AppText>
              ) : (
                <ContentText
                  language={title.language}
                  accessibilityRole="header"
                  numberOfLines={1}
                  style={styles.title}
                  testID="session-title"
                >
                  {title.text}
                </ContentText>
              )}
              {session.answered === 0 ? null : (
                <AppText style={[styles.tally, { color: look.ink }]} testID="session-tally">
                  {t('practice.tally', { right: session.correct, total: session.answered })}
                </AppText>
              )}
            </View>
            <View style={[styles.tools, { gap: spacing.s * fit }]}>
              <LanguageButton question={shown} onMissing={setNotice} />
              <SaveToggle
                key={question.id}
                packageId={release.package}
                questionId={question.id}
                roundInk={look.ink}
                onChange={(saved) => {
                  AccessibilityInfo.announceForAccessibility(
                    saved ? t('practice.savedNote') : t('practice.unsavedNote'),
                  );
                  setSavedNote({ saved, at: Date.now() });
                }}
              />
              <ReadAloudButton
                key={`${question.id}-${shown.language}-${answer?.answer ?? ''}`}
                {...readAloudTexts(question, shown.language, answer?.answer)}
                round={{ onNotice: setNotice }}
              />
            </View>
          </View>
        </BookBar>
      </View>
      <ScrollView
        ref={scroll}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.s * fit,
          paddingBottom: spacing.l * fit + Math.max(0, shownFeedback),
        }}
      >
        {/* The question's test area, as a tag like those that name what a
            page shows, unless the session practises only that area and its
            title names it (the PO, 2026-12-22). */}
        {area === undefined || scope.kind === 'area' ? null : (
          <View style={styles.areaPlace}>
            <PartTag
              label={textIn(area.name, shown.language).text}
              pill={look.pill}
              ink={look.ink}
              testID="question-area"
            />
          </View>
        )}
        {notice === undefined ? null : (
          <AppText
            accessibilityLiveRegion="polite"
            style={[styles.notice, { marginTop: spacing.s * fit }]}
            testID="read-aloud-notice"
          >
            {notice}
          </AppText>
        )}
        <View style={{ height: spacing.s * fit }} />
        <PartQuestion
          question={question}
          language={shown.language}
          look={look}
          selected={session.selected}
          answered={answer?.answer}
          onSelect={session.select}
          onOpenImage={() => {
            router.push({
              pathname: '/image',
              params: { package: question.package, question: question.id },
            });
          }}
        />
      </ScrollView>
      {answer === undefined ? null : (
        <RisingFeedback
          key={`feedback-${question.id}-${String(session.answered)}`}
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
          testID="practice-feedback"
        >
          {/* With a large text size, the feedback scrolls in at most half the screen. */}
          <ScrollView
            style={{ maxHeight: window.height / 2 }}
            contentContainerStyle={{
              paddingTop: spacing.l * fit - spacing.xs * fit,
              paddingHorizontal: pageMargin * fit,
            }}
          >
            <PracticeFeedback
              question={question}
              answer={answer}
              language={shown.language}
              provisions={release.provisions}
              look={look}
              onOpenLaw={() => {
                setLawOpen(true);
              }}
              onReport={() => {
                setReporting(true);
              }}
              reported={reported}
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
            disabled={session.selected === undefined}
            onPress={submit}
            testID="answer"
          />
        ) : (
          <BookFooter label={t('practice.next')} onPress={next} onFeedback testID="next" />
        )}
      </View>
      {savedNote === undefined ? null : (
        <View style={[styles.notePlace, { top: barHeight + spacing.s * fit }]}>
          <Animated.View
            key={savedNote.at}
            entering={FadeIn.duration(160)}
            exiting={FadeOut.duration(200)}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.note,
              {
                gap: spacing.s * fit,
                minHeight: 36 * fit,
                borderRadius: 18 * fit,
                paddingHorizontal: spacing.m * fit,
              },
            ]}
            testID="saved-note"
          >
            <Icon
              icon={savedNote.saved ? BookmarkCheck : Bookmark}
              colour={colours.surface}
              size={16}
            />
            <AppText style={styles.noteText}>
              {savedNote.saved ? t('practice.savedNote') : t('practice.unsavedNote')}
            </AppText>
          </Animated.View>
        </View>
      )}
      <ProvisionSheet
        provisions={lawOpen ? provisionsOf(question, release) : []}
        look={look}
        onClose={() => {
          setLawOpen(false);
        }}
      />
      <ReportSheet
        question={question}
        language={shown.language}
        look={look}
        open={reporting}
        onClose={() => {
          setReporting(false);
        }}
        onSent={() => {
          setReporting(false);
          setReported(true);
        }}
      />
    </View>
  );
}

/** The provisions that a question cites, each once, the rules first and any course plan last. */
function provisionsOf(question: StoredQuestion, release: InstalledRelease): Provision[] {
  const cited = rulesFirst(question.sources)
    .map((source) => provisionOf(release.provisions, source))
    .filter((provision) => provision !== undefined);
  return cited.filter((provision, index) => cited.indexOf(provision) === index);
}

/**
 * The title of a session, which names what it practises, as on the other
 * pages (the PO, 2026-12-22): an area's name is content, in its own language.
 */
function titleOf(
  scope: PracticeScope,
  release: InstalledRelease,
  language: Language,
  t: TFunction,
): { text: string; language?: Language } {
  switch (scope.kind) {
    case 'all':
      return { text: t('practice.page.mixed') };
    case 'mistakes':
      return { text: t('practice.mistakes') };
    case 'saved':
      return { text: t('practice.savedScope') };
    case 'step':
      return { text: t('plan.session.title') };
    case 'area': {
      const area = release.definition.testAreas.find(
        (candidate) => candidate.id === scope.testArea,
      );
      return area === undefined ? { text: t('practice.page.mixed') } : textIn(area.name, language);
    }
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  top: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
    marginStart: 'auto',
  },
  heading: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
  },
  tally: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
  },
  areaPlace: {
    alignItems: 'flex-start',
  },
  notice: {
    color: colours.mutedText,
  },
  message: {
    marginTop: spacing.l,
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
  notePlace: {
    position: 'absolute',
    start: 0,
    end: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: look.ink,
    boxShadow: '0 4px 14px rgba(22, 92, 102, 0.25)',
  },
  noteText: {
    color: colours.surface,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
});
