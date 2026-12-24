// S19 A round of road signs (D-189, D-196): ten signs that the app chooses
// (SWR-APP-272), each as a picture with four names or as a name with four
// pictures (SWR-APP-273), with ten small parts at the top that show how far
// the round has come. After each answer the feedback rises from the foot, and
// a missed sign comes back until the learner has it right (SWR-APP-275). The
// end of the round (S44) shows when no sign is left, or when the learner
// closes a round with answers.
import { signRoundSize } from '@teoriproffs/core';
import type { InstalledRelease } from '@teoriproffs/local-store';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { AccessGate } from '../access/AccessGate';
import { LockedPage } from '../access/LockedPage';
import { useOffer } from '../access/useAccess';
import { BookBar } from '../book/BookBar';
import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { Fit, useFit } from '../design/fit';
import { answerHaptic } from '../design/haptics';
import { MessageScreen } from '../design/MessageScreen';
import { colours, pageMargin, spacing } from '../design/tokens';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/LanguageProvider';
import { LanguageButton, useQuestionLanguage } from '../practice/QuestionLanguageSwitch';
import { QuestionTop, topType } from '../practice/QuestionTop';
import { useStudyPackage } from '../practice/useStudyPackage';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';
import { EndOfRound } from '../signs/EndOfRound';
import { RoundFeedback } from '../signs/RoundFeedback';
import { RoundQuestion } from '../signs/RoundQuestion';
import { roundParams, roundScopeOf, signsOf, type RoundScope } from '../signs/roundScope';
import { canPractise, readSignFacts, type SignFacts } from '../signs/signFacts';
import { useSignRound } from '../signs/useSignRound';
import { useStore } from '../store/StoreProvider';
import { useStudyActivity } from '../studyTime/StudyClockProvider';

const look = partColours.signs;

/** The parts at the top that are still to come. */
const restColour = '#e9e2d6';

export function SignRoundScreen() {
  const { t } = useTranslation();
  const release = useStudyPackage();
  const scope = roundScopeOf(useLocalSearchParams());
  if (release === undefined) return <MessageScreen message={t('start.noContent')} />;
  return (
    <AccessGate
      what="signs"
      freeTier
      target={{ pathname: '/signs/practice', params: { ...roundParams(scope) } }}
    >
      <Fit>
        <RoundOfPackage release={release} scope={scope} />
      </Fit>
    </AccessGate>
  );
}

function RoundOfPackage({ release, scope }: { release: InstalledRelease; scope: RoundScope }) {
  const { t } = useTranslation();
  const db = useStore();
  const offer = useOffer();
  // The round goes on with what the learner knew when it began.
  const [facts] = useState(() => readSignFacts(db, release, offer));
  const { signs, locked } = signsOf(scope, facts);
  if (locked) {
    return (
      <LockedPage
        what="signs"
        target={{ pathname: '/signs/practice', params: { ...roundParams(scope) } }}
      />
    );
  }
  if (signs.length === 0 || !canPractise(facts.open)) {
    return <MessageScreen message={t('signs.none')} />;
  }
  return <Round release={release} scope={scope} facts={facts} />;
}

function Round({
  release,
  scope,
  facts,
}: {
  release: InstalledRelease;
  scope: RoundScope;
  facts: SignFacts;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const { direction, language } = useLanguage();
  const fit = useFit();
  const { signs, group } = signsOf(scope, facts);
  const round = useSignRound(release.package, facts, signs);
  const { question, answer } = round;
  const [ended, setEnded] = useState(false);
  const showsEnd = round.answered > 0 && (ended || question === undefined);
  // The round's study time is kept as the end shows, so that the end can say its minutes.
  useStudyActivity(
    showsEnd
      ? undefined
      : {
          package: release.package,
          activity: 'signs',
          id: round.roundId,
          questions: round.answered,
        },
  );
  const scroll = useRef<ScrollViewInstance>(null);
  const [scrolled, setScrolled] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const [feedbackHeight, setFeedbackHeight] = useState(0);
  const [notice, setNotice] = useState<string>();
  const signOf = (id: string | undefined) => facts.all.find((sign) => sign.id === id);
  const sign = signOf(question?.signId);
  const chosen = signOf(answer?.chosenId);
  const shown = useQuestionLanguage(
    sign === undefined ? undefined : { id: sign.id, text: sign.name },
  );

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/signs');
  }

  // A round after the check of a moment ends where the check does, in Teorikunskap (SWR-APP-177).
  function done() {
    if (scope.kind === 'moment') router.dismissTo('/book');
    else leave();
  }

  function close() {
    if (round.answered > 0) setEnded(true);
    else leave();
  }

  function submit() {
    const event = round.submit();
    if (event === undefined) return;
    const right = event.chosenId === event.signId;
    answerHaptic(right);
    AccessibilityInfo.announceForAccessibility(t(right ? 'book.right' : 'book.notQuite'));
  }

  function next() {
    round.next();
    setNotice(undefined);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  if (showsEnd) {
    return (
      <EndOfRound
        release={release}
        roundId={round.roundId}
        more={signs.length > signRoundSize ? signRoundSize : undefined}
        onDone={done}
        onGoOn={() => {
          router.replace({ pathname: '/signs/practice', params: { ...roundParams(scope) } });
        }}
        onPlan={() => {
          router.dismissTo('/plan');
        }}
      />
    );
  }
  if (question === undefined || sign === undefined) {
    return <MessageScreen message={t('signs.none')} />;
  }

  const choices = question.choiceIds.flatMap((id) => signOf(id) ?? []);
  const shownFeedback = answer === undefined ? 0 : feedbackHeight - footerHeight;
  const progress = t('practice.page.ofCount', { done: round.number, total: round.size });
  const reads =
    answer !== undefined
      ? [sign.name, sign.meaning]
      : question.direction === 'sign-to-name'
        ? choices.map(({ name }) => name)
        : [sign.name];
  const texts = reads.map((text) => textIn(text, shown.language));
  const title =
    group === undefined
      ? { text: t('home.parts.signs'), language }
      : textIn(group.category.name, language);
  return (
    <View style={[styles.screen, { direction }]} testID="sign-round">
      <BookBar kind="close" label={t('practice.end')} onPress={close} scrolled={false}>
        <QuestionTop
          heading={
            <>
              <ContentText
                language={title.language}
                accessibilityRole="header"
                numberOfLines={1}
                style={topType.title}
                testID="round-title"
              >
                {title.text}
              </ContentText>
              <AppText style={[topType.line, { color: look.ink }]} testID="round-progress">
                {round.again ? t('signs.round.again', { progress }) : progress}
              </AppText>
            </>
          }
          tools={
            <>
              <LanguageButton
                question={shown}
                missing={t('signs.round.notTranslated')}
                onMissing={setNotice}
              />
              <ReadAloudButton
                key={`${sign.id}-${String(round.answered)}-${shown.language}-${answer?.id ?? ''}`}
                texts={texts.map(({ text }) => text)}
                language={spokenLanguage(texts, shown.language)}
                onNotice={setNotice}
              />
            </>
          }
        />
      </BookBar>
      <RoundParts number={round.number} size={round.size} line={scrolled} />
      <ScrollView
        ref={scroll}
        onScroll={(event) => {
          setScrolled(event.nativeEvent.contentOffset.y > 0);
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.m * fit,
          paddingBottom: spacing.l * fit + Math.max(0, shownFeedback),
        }}
      >
        {notice === undefined ? null : (
          <AppText
            accessibilityLiveRegion="polite"
            variant="muted"
            style={{ marginBottom: spacing.s * fit }}
            testID="read-aloud-notice"
          >
            {notice}
          </AppText>
        )}
        <RoundQuestion
          question={question}
          sign={sign}
          choices={choices}
          language={shown.language}
          selected={round.selected}
          chosen={answer?.chosenId}
          onSelect={round.select}
        />
      </ScrollView>
      {answer === undefined || chosen === undefined ? null : (
        <RoundFeedback
          key={answer.id}
          sign={sign}
          chosen={chosen}
          language={shown.language}
          provisions={release.provisions}
          footerHeight={footerHeight}
          onHeight={setFeedbackHeight}
        />
      )}
      <View
        onLayout={(event) => {
          setFooterHeight(event.nativeEvent.layout.height);
        }}
      >
        {answer === undefined ? (
          <BookFooter
            label={t('practice.answer')}
            disabled={round.selected === undefined}
            feel="none"
            onPress={submit}
            testID="answer"
          />
        ) : (
          <BookFooter
            label={t(round.last ? 'book.seeResult' : 'signs.round.next')}
            onPress={next}
            onFeedback
            testID="next"
          />
        )}
      </View>
    </View>
  );
}

/** The language that the texts are in: the one shown, or Swedish where a translation is missing. */
function spokenLanguage(texts: readonly { language: Language }[], shown: Language): Language {
  return texts[0]?.language ?? shown;
}

/** The small parts under the bar, one for each sign of the round, which fill as the round goes on. */
function RoundParts({ number, size, line }: { number: number; size: number; line: boolean }) {
  const fit = useFit();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.parts,
        line && styles.line,
        {
          gap: 6 * fit,
          paddingHorizontal: pageMargin * fit,
          paddingTop: spacing.xs * fit,
          paddingBottom: spacing.s * fit,
        },
      ]}
      testID="round-parts"
    >
      {Array.from({ length: size }, (_, place) => (
        <View
          key={place}
          style={[
            styles.part,
            {
              height: 6 * fit,
              borderRadius: 3 * fit,
              backgroundColor: place < number ? look.line : restColour,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colours.background,
  },
  parts: {
    flexDirection: 'row',
  },
  part: {
    flex: 1,
  },
  line: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colours.divider,
  },
});
