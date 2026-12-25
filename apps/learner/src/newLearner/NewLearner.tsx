import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BackHandler,
  Keyboard,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  Easing,
  // The keyboard's height on the UI thread, as in EmailStep.tsx.
  useAnimatedKeyboard,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayAndMonth, daysUntil } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { notificationHaptic } from '../design/haptics';
import {
  firstHalf,
  pageOpacity,
  pageScale,
  secondHalf,
  toPage,
  whenArrived,
} from '../design/pageMotion';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { raisedWaveBottom, RaisedWave } from '../design/RaisedWave';
import { sheetLeaving } from '../design/Sheet';
import { TextField } from '../design/TextField';
import { colours, minTouchSize, pageMargin, spacing } from '../design/tokens';
import { useLanguage } from '../i18n/LanguageProvider';
import { MainButton } from '../signIn/MainButton';
import { RoundBack } from '../signIn/RoundBack';
import {
  backBottom,
  belowWave,
  edgeToEdge,
  evenLines,
  groupGapFor,
  pictureBesideTitle,
  quietFade,
  quietRise,
  solidFrom,
  titleDropFor,
} from '../signIn/stepLayout';
import { WidestTitle } from '../signIn/WidestTitle';

import { initialOf, learnerAnswers, nameMaxLength } from './answers';
import { CardRing, cardInRing } from './CardRing';
import { cardRatio, LearnerCard, LearnerCardCheck } from './LearnerCard';
import { LevelChoices } from './LevelChoices';
import { LicenceChoices } from './LicenceChoices';
import { PictureChoices } from './PictureChoices';
import { TestDay } from './TestDay';
import { hillBox, hillCard, WelcomeHill } from './WelcomeHill';
import { WhySheet } from './WhySheet';

/** The number of questions, which the ring and the row under the button count (D-140). */
const questionCount = 5;
/** The pages of S31: the welcome, the five questions and the end. */
const pages = ['welcome', 'name', 'picture', 'licence', 'level', 'test', 'end'] as const;
/** The first question, which has no back button: back never returns to the welcome (D-141). */
const firstQuestion = pages.indexOf('name');
/** The first page on which the card shows the licence, which is car B until the learner chooses. */
const licencePage = pages.indexOf('licence');
/** The test's page, from which the main button can change to Till hemskärmen. */
const testPage = pages.indexOf('test');
/** The end, which has no back button and no row under the button. */
const endPage = pages.indexOf('end');
/** The haptic of the card's check at the end (motion rules: one haptic for a success). */
function succeed() {
  notificationHaptic(Haptics.NotificationFeedbackType.Success);
}
/** The card's check pops on at the end, a little past its size and back. */
const checkPop = { duration: 400, easing: Easing.out(Easing.back(2.2)) } as const;

/** How far above the keyboard the button rides, as on S02. */
const ride = spacing.m - spacing.xs;
/** The space between the text of the welcome and the hill. */
const hillGap = spacing.m;
/** The hill never shrinks below this share of its width, and the page scrolls instead. */
const leastHill = 0.6;

/** A place and a width in the pages, from their top and start. */
interface Place {
  x: number;
  y: number;
  width: number;
}

/** The middle of the card at a place. A worklet at the top, so that the React Compiler leaves it. */
function middleOf(place: Place): { x: number; y: number } {
  'worklet';
  return { x: place.x + place.width / 2, y: place.y + place.width / cardRatio / 2 };
}

/** The share of the way from a to b. */
function between(a: number, b: number, share: number): number {
  'worklet';
  return a + (b - a) * share;
}

/**
 * S31, getting to know a new learner (D-140, SWR-APP-154), as
 * new-learner-flow-v2.png draws it. It comes once, right after the right code
 * of a new account, in place of S03: the welcome, "Kul att ha dig här.", with
 * the learner's licence card, still blank, large on a soft hill, and then
 * the questions, each under the wave with its title, the round back button,
 * and the card in a ring in the picture box beside the title. The ring fills
 * a fifth with each question, and the row under the button says which
 * question it is. The card fills in as the learner answers: the name, typed
 * on the first question, shows on it at once, and its initial in the photo,
 * the picture chosen on the second takes the photo, and from the third, the
 * licence, its second line shows car B.
 *
 * Every answer is optional, and Fortsätt without an answer goes on. Svara
 * senare on the welcome and Hoppa över on a question end S31, and the
 * phone's Back on the welcome and the first question does as they do. The
 * first of them opens a sheet that says why S31 asks, where Svara nu stays
 * and the link leaves; after it, they leave at once (D-141). Back, on the
 * screen or the phone, goes from the second question on to the question
 * before, which keeps its answer, and never back to the welcome. The answers
 * are kept on the device as they are given, so that an app that closes
 * keeps them, and the next start opens the home screen.
 *
 * The pages move as the tour's pages do (D-135), while the wave, the ring,
 * the button and the row under it stand still. From the welcome to the first
 * question, the large card shrinks into the ring as the ring's first fifth
 * fills, and back again. The letter keyboard opens when the name's page has
 * come in, and the button rides on it. With reduced motion, the pages only
 * fade, and the card and the ring change while they are faded.
 *
 * It comes in over S03 as S03 comes in over S02: its content moves in from
 * the end edge while the wave stands still, and its button and the row under
 * it fade in in the second half. The sign-in draws it hidden while S03 says
 * that the code was right, and it says when its pages are laid out, so that
 * it moves in whole.
 */
export function NewLearner({
  arrive,
  active,
  goesOn = false,
  onReady,
  onDone,
}: {
  /** How far S31 has come in over S03, from 0 to 1. */
  arrive: SharedValue<number>;
  /** Whether S31 is on the screen, or still drawn hidden under S03, and then the phone's Back is not its own. */
  active: boolean;
  /** Whether the end leads on to what the learner came from, such as the offer (S28), and not to Home. */
  goesOn?: boolean;
  /** Called when the pages are laid out, so that S31 can come in whole. */
  onReady?: () => void;
  /** Ends S31: at the end, or when the learner answers later. */
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { direction, language } = useLanguage();
  const fit = useFit();
  const reduceMotion = useReducedMotion();
  const motion = !reduceMotion;
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- see EmailStep.tsx.
  const keyboard = useAnimatedKeyboard(edgeToEdge);
  const nameField = useRef<ComponentRef<typeof TextInput>>(null);
  const rtl = direction === 'rtl';
  const end = rtl ? -1 : 1;
  const drop = titleDropFor(height) * fit;
  const groupGap = groupGapFor(height) * fit;
  const top = raisedWaveBottom(width, height) + belowWave * fit + drop;

  // The page that the learner is on, and where the pages are on the way.
  // What stands still, such as the button's label and the row under it,
  // changes with where the pages are, so that it never jumps when a move
  // starts.
  const [page, setPage] = useState(0);
  const at = useSharedValue(0);
  const [name, setName] = useState(() => learnerAnswers.get().name);
  const [avatar, setAvatar] = useState(() => learnerAnswers.get().picture);
  const [level, setLevel] = useState(() => learnerAnswers.get().level);
  const [test, setTest] = useState(() => learnerAnswers.get().test);
  // The checkbox for a test that is not booked, which only this screen keeps:
  // its answer is a test without a day.
  const [notBooked, setNotBooked] = useState(false);
  // The card's check at the end, from 0 to 1.
  const check = useSharedValue(0);
  // The sheet that says why S31 asks, and the link that opened it. It shows
  // once: after it, Svara senare and Hoppa över leave at once (D-141).
  const [why, setWhy] = useState<{ open: boolean; leaving: 'later' | 'skip' }>({
    open: false,
    leaving: 'later',
  });
  const [explained, setExplained] = useState(false);
  const refocus = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Measured on the device.
  const stepHeight = useSharedValue(0);
  const footerTop = useSharedValue(0);
  const buttonTop = useSharedValue(0);
  const buttonHeight = useSharedValue(minTouchSize);
  const contentTop = useSharedValue(top);
  const fieldTop = useSharedValue(0);
  const formEnd = useSharedValue(0);
  const scrolled = useSharedValue(0);
  const [footerHeight, setFooterHeight] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [content, setContent] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);
  const [pageHeights, setPageHeights] = useState<readonly number[]>(() => pages.map(() => 0));
  const [welcomeTexts, setWelcomeTexts] = useState(0);
  const [endTexts, setEndTexts] = useState(0);
  const [title, setTitle] = useState({ y: 0, height: 0 });
  const [titleWidth, setTitleWidth] = useState(0);
  const overflow = content > viewport + 1;
  // The welcome is laid out, so that it can come in whole.
  const ready =
    viewport > 0 &&
    pageWidth > 0 &&
    welcomeTexts > 0 &&
    footerHeight > 0 &&
    (pageHeights[0] ?? 0) > 0;
  useEffect(() => {
    if (ready) onReady?.();
  }, [ready, onReady]);
  useEffect(
    () => () => {
      if (refocus.current !== undefined) clearTimeout(refocus.current);
    },
    [],
  );

  // The hill takes the room between the text of the welcome or the end and
  // the button, as wide as the page at most, and the page scrolls below its
  // least size. The card stands on it.
  const hillUnder = (texts: number): { hill: Place; card: Place } => {
    const room = viewport - top - texts - hillGap * fit - footerHeight - spacing.m * fit;
    const hillWidth = Math.max(
      pageWidth * leastHill,
      Math.min(pageWidth, (room * hillBox.width) / hillBox.height),
    );
    const scale = hillWidth / hillBox.width;
    const place = { x: (pageWidth - hillWidth) / 2, y: texts + hillGap * fit, width: hillWidth };
    return {
      hill: place,
      card: {
        x: place.x + hillCard.x * scale,
        y: place.y + hillCard.y * scale,
        width: hillCard.width * scale,
      },
    };
  };
  const { hill, card: largeCard } = hillUnder(welcomeTexts);
  const { hill: endHill, card: endCard } = hillUnder(endTexts);
  // The ring stands in the picture box beside the questions' title, as large
  // as the sign-in's pictures, with its foot level with the title's foot.
  const picture = pictureBesideTitle({
    width,
    height,
    fit,
    rtl,
    top,
    drop,
    title: { ...title, width: titleWidth },
    pageWidth,
    ratio: 1,
  });
  const ringLeft = rtl ? 0 : pageWidth - picture.width;
  const smallCard: Place = cardInRing(ringLeft, picture.top, picture.width);
  const ringShown = picture.show;

  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.set(event.contentOffset.y);
  });

  // Moves to a page with the tour's page motion. The name's field takes the
  // focus when its page has come in, so that the keyboard opens then. The
  // card's check comes on when the end has come in, with the success haptic
  // in the same moment, and goes off on the way back.
  const go = useCallback(
    (to: number) => {
      setPage(to);
      check.set(
        pages[to] === 'end'
          ? whenArrived(reduceMotion, withTiming(1, checkPop), succeed)
          : withTiming(0, { duration: checkPop.duration / 2 }),
      );
      at.set(
        toPage(to, reduceMotion, () => {
          if (pages[to] === 'name') nameField.current?.focus();
        }),
      );
    },
    [at, check, reduceMotion],
  );

  const finish = useCallback(() => {
    Keyboard.dismiss();
    onDone();
  }, [onDone]);

  const next = () => {
    Keyboard.dismiss();
    if (page < pages.length - 1) go(page + 1);
    else onDone();
  };

  const back = useCallback(() => {
    Keyboard.dismiss();
    if (page > firstQuestion && page < endPage) go(page - 1);
  }, [go, page]);

  // Svara senare and Hoppa över: the first time, the sheet says why S31 asks.
  const leave = useCallback(
    (leaving: 'later' | 'skip') => {
      Keyboard.dismiss();
      if (explained) {
        finish();
        return;
      }
      setExplained(true);
      setWhy({ open: true, leaving });
    },
    [explained, finish],
  );

  // Svara nu: from the welcome to the first question, whose field then takes
  // the focus, and on the first question the field takes it again when the
  // sheet has gone out.
  const answerNow = () => {
    setWhy({ ...why, open: false });
    if (page === 0) go(firstQuestion);
    else if (page === firstQuestion) {
      refocus.current = setTimeout(() => {
        nameField.current?.focus();
      }, sheetLeaving);
    }
  };

  // The phone's Back goes to the question before from the second question on.
  // On the welcome and the first question it does as Svara senare and Hoppa
  // över do, and on the end it goes Home, as Till hemskärmen does. While S31
  // is still hidden under S03, Back is not its own.
  useFocusEffect(
    useCallback(() => {
      if (!active) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (page > firstQuestion && page < endPage) back();
        else if (page === endPage) finish();
        else leave(page === 0 ? 'later' : 'skip');
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, [active, back, finish, leave, page]),
  );

  // How far the keyboard lifts the button, which rides 12 dp above it, as on S02.
  const lift = useDerivedValue(() => {
    const keyboardTop = stepHeight.get() - keyboard.height.get();
    const restBottom = footerTop.get() + buttonTop.get() + buttonHeight.get();
    return Math.max(0, restBottom + ride * fit - keyboardTop);
  });
  // How far the content moves up with the button, so that the field shows above it.
  const shift = useDerivedValue(() => {
    const lifted = lift.get();
    if (lifted <= 0) return 0;
    const above = footerTop.get() + buttonTop.get() - lifted - spacing.m * fit;
    const wanted = contentTop.get() + formEnd.get() - scrolled.get() - above;
    const field = contentTop.get() + fieldTop.get() - spacing.s * fit;
    const most = Math.min(field - scrolled.get() - insets.top, field - backBottom(insets.top, fit));
    return Math.max(0, Math.min(wanted, most));
  });
  // From the welcome to the first question, from 0 to 1.
  const toQuestions = useDerivedValue(() => Math.min(1, Math.max(0, at.get())));
  // From the last question to the end, from 0 to 1.
  const toEnd = useDerivedValue(() => Math.min(1, Math.max(0, at.get() - (endPage - 1))));

  const solid = useAnimatedStyle(() => ({ opacity: arrive.get() >= solidFrom ? 1 : 0 }));
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: -shift.get() }] }));
  const arriving = useAnimatedStyle(() => {
    const far = 1 - arrive.get();
    return {
      opacity: pageOpacity(far),
      transform: [
        { translateY: -shift.get() },
        { translateX: motion ? end * far * width : 0 },
        { scale: motion ? pageScale(far) : 1 },
      ],
    };
  });
  // The back button comes in with the second question and goes out to the end.
  const backStyle = useAnimatedStyle(() => ({
    opacity:
      secondHalf(Math.min(1, Math.max(0, at.get() - firstQuestion))) * firstHalf(toEnd.get()),
  }));
  // The card flies between the welcome's hill and the ring, and from the
  // ring to the end's hill; with reduced motion it fades out, changes place
  // and fades in. It is drawn at its size on the welcome and scaled.
  const cardStyle = useAnimatedStyle(() => {
    const p = toQuestions.get();
    const e = toEnd.get();
    const toRing = motion ? p : p < 0.5 ? 0 : 1;
    const toHill = motion ? e : e < 0.5 ? 0 : 1;
    const welcome = middleOf(largeCard);
    const ring = middleOf(smallCard);
    const ending = middleOf(endCard);
    const onWayToEnd = e > 0;
    const from = onWayToEnd ? ring : welcome;
    const to = onWayToEnd ? ending : ring;
    const share = onWayToEnd ? toHill : toRing;
    const cardWidth = onWayToEnd
      ? between(smallCard.width, endCard.width, toHill)
      : between(largeCard.width, smallCard.width, toRing);
    const fade = motion ? 1 : Math.abs(1 - 2 * (onWayToEnd ? e : p));
    const shown = ringShown ? 1 : onWayToEnd ? toHill : 1 - toRing;
    return {
      opacity: shown * fade,
      transform: [
        { translateX: between(from.x, to.x, share) - welcome.x },
        { translateY: between(from.y, to.y, share) - welcome.y },
        { scale: largeCard.width > 0 ? cardWidth / largeCard.width : 1 },
      ],
    };
  });
  const ringStyle = useAnimatedStyle(() => {
    const p = toQuestions.get();
    const e = toEnd.get();
    return {
      opacity: motion
        ? Math.min(1, Math.max(0, (p - 0.3) / 0.7)) * Math.min(1, Math.max(0, 1 - e / 0.7))
        : p < 0.5 || e >= 0.5
          ? 0
          : 1,
    };
  });
  // The check pops on as on the launch screen; with reduced motion it fades in.
  const checkStyle = useAnimatedStyle(() => {
    const on = check.get();
    return {
      opacity: Math.min(1, on * 3),
      transform: [{ scale: motion ? on : 1 }],
    };
  });
  // A fifth for each question, which grows as a question comes in.
  const filled = useDerivedValue(
    () => Math.min(questionCount, motion ? at.get() : Math.round(at.get())) / questionCount,
  );
  const footerStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.get() }] }));
  const buttonStyle = useAnimatedStyle(() => ({ opacity: secondHalf(arrive.get()) }));
  const quietStyle = useAnimatedStyle(() => {
    const coming = secondHalf(arrive.get());
    const keyboardOpen = Math.min(1, keyboard.height.get() / quietFade);
    return {
      opacity: coming * (1 - keyboardOpen),
      transform: [{ translateY: motion ? (1 - coming) * quietRise * fit : 0 }],
    };
  });

  const labelOf = (index: number) =>
    pages[index] === 'welcome'
      ? t('newLearner.start')
      : pages[index] === 'end' && !goesOn
        ? t('newLearner.toHome')
        : t('newLearner.next');
  const questions = pages.slice(1, endPage);
  // The card's third line, and the days left at the end, when a day is chosen.
  const testDay = notBooked ? '' : test;
  const days = testDay === '' ? 0 : daysUntil(testDay);
  const licenceName = t('welcome.packages.carLicence');
  const endFirst =
    testDay === ''
      ? t('newLearner.endNotBooked', { licence: licenceName })
      : days === 0
        ? t('newLearner.endToday', { licence: licenceName })
        : t('newLearner.endBooked', { licence: licenceName, count: days });
  const onPageLayout = (index: number) => (event: LayoutChangeEvent) => {
    const pageHeight = event.nativeEvent.layout.height;
    setPageHeights((heights) =>
      heights[index] === pageHeight
        ? heights
        : heights.map((h, i) => (i === index ? pageHeight : h)),
    );
  };
  const trimmed = name.trim();

  return (
    <View
      style={[styles.step, { direction }]}
      onLayout={(event: LayoutChangeEvent) => {
        stepHeight.set(event.nativeEvent.layout.height);
      }}
      testID="new-learner"
    >
      <Animated.View style={[styles.background, solid]} pointerEvents="none" />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={overflow}
        showsVerticalScrollIndicator={overflow}
        alwaysBounceVertical={false}
        overScrollMode="never"
        onLayout={(event: LayoutChangeEvent) => {
          setViewport(event.nativeEvent.layout.height);
        }}
        onContentSizeChange={(_, contentHeight) => {
          setContent(contentHeight);
        }}
        contentContainerStyle={{
          paddingTop: top,
          paddingBottom: footerHeight + spacing.m * fit,
          paddingHorizontal: pageMargin * fit,
        }}
      >
        <Animated.View style={[styles.wave, solid, moved]} pointerEvents="none">
          <RaisedWave width={width} height={height} />
        </Animated.View>
        {/* The welcome, the first question and the end have no back button:
            S03 is done, the session is kept, and the welcome shows once. */}
        <View style={styles.backPlace} {...shownTo(page > firstQuestion && page < endPage)}>
          <RoundBack onPress={back} style={backStyle} />
        </View>
        <Animated.View
          style={[{ height: pageHeights[page] ?? 0 }, arriving]}
          onLayout={(event: LayoutChangeEvent) => {
            contentTop.set(event.nativeEvent.layout.y);
            setPageWidth(event.nativeEvent.layout.width);
          }}
          testID="new-learner-pages"
        >
          {pages.map((key, index) => (
            <PageView
              key={key}
              index={index}
              at={at}
              current={index === page}
              motion={motion}
              end={end}
              width={width}
              onLayout={onPageLayout(index)}
              testID={`new-learner-${key}`}
            >
              {key === 'end' ? (
                <>
                  <View
                    onLayout={(event: LayoutChangeEvent) => {
                      setEndTexts(event.nativeEvent.layout.height);
                    }}
                  >
                    <AppText
                      variant="display"
                      accessibilityRole="header"
                      style={styles.title}
                      {...evenLines}
                    >
                      {trimmed === ''
                        ? t('newLearner.endTitlePlain')
                        : t('newLearner.endTitle', { name: trimmed })}
                    </AppText>
                    <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
                      {`${endFirst} ${t('newLearner.endChange')}`}
                    </AppText>
                  </View>
                  <View
                    style={[styles.hill, { top: endHill.y, left: endHill.x }]}
                    pointerEvents="none"
                    testID="end-hill"
                  >
                    <WelcomeHill width={endHill.width} more />
                  </View>
                  <View
                    style={{
                      height: (endHill.width * hillBox.height) / hillBox.width + hillGap * fit,
                    }}
                  />
                </>
              ) : key === 'test' ? (
                <>
                  <AppText
                    variant="display"
                    accessibilityRole="header"
                    style={styles.title}
                    {...evenLines}
                  >
                    {t('newLearner.testTitle')}
                  </AppText>
                  <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
                    {t('newLearner.testText')}
                  </AppText>
                  <View style={{ marginTop: groupGap }}>
                    <TestDay
                      day={test}
                      notBooked={notBooked}
                      onDay={(day) => {
                        setTest(day);
                        learnerAnswers.set({ test: day });
                      }}
                      onNotBooked={(not) => {
                        setNotBooked(not);
                        if (not) {
                          setTest('');
                          learnerAnswers.set({ test: '' });
                        }
                      }}
                    />
                  </View>
                </>
              ) : key === 'licence' ? (
                <>
                  <AppText
                    variant="display"
                    accessibilityRole="header"
                    style={styles.title}
                    {...evenLines}
                  >
                    {t('newLearner.licenceTitle')}
                  </AppText>
                  <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
                    {t('newLearner.licenceText')}
                  </AppText>
                  <LicenceChoices
                    width={pageWidth}
                    onChoose={(chosen) => {
                      learnerAnswers.set({ licence: chosen });
                    }}
                  />
                </>
              ) : key === 'level' ? (
                <>
                  <AppText
                    variant="display"
                    accessibilityRole="header"
                    style={styles.title}
                    {...evenLines}
                  >
                    {t('newLearner.levelTitle')}
                  </AppText>
                  <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
                    {t('newLearner.levelText')}
                  </AppText>
                  <LevelChoices
                    chosen={level}
                    onChoose={(chosen) => {
                      setLevel(chosen);
                      learnerAnswers.set({ level: chosen });
                    }}
                  />
                </>
              ) : key === 'picture' ? (
                <>
                  <AppText
                    variant="display"
                    accessibilityRole="header"
                    style={styles.title}
                    {...evenLines}
                  >
                    {t('newLearner.pictureTitle')}
                  </AppText>
                  <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
                    {t('newLearner.pictureText')}
                  </AppText>
                  <PictureChoices
                    width={pageWidth}
                    letter={initialOf(trimmed)}
                    chosen={avatar}
                    onChoose={(chosen) => {
                      setAvatar(chosen);
                      learnerAnswers.set({ picture: chosen });
                    }}
                  />
                </>
              ) : key === 'welcome' ? (
                <>
                  <View
                    onLayout={(event: LayoutChangeEvent) => {
                      setWelcomeTexts(event.nativeEvent.layout.height);
                    }}
                  >
                    <AppText
                      variant="display"
                      accessibilityRole="header"
                      style={styles.title}
                      {...evenLines}
                    >
                      {t('newLearner.welcomeTitle')}
                    </AppText>
                    <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
                      {t('newLearner.welcomeText')}
                    </AppText>
                  </View>
                  <View
                    style={[styles.hill, { top: hill.y, left: hill.x }]}
                    pointerEvents="none"
                    testID="welcome-hill"
                  >
                    <WelcomeHill width={hill.width} />
                  </View>
                  <View
                    style={{
                      height: (hill.width * hillBox.height) / hillBox.width + hillGap * fit,
                    }}
                  />
                </>
              ) : (
                <>
                  <AppText
                    variant="display"
                    accessibilityRole="header"
                    style={styles.title}
                    onLayout={(event: LayoutChangeEvent) => {
                      const { y, height: titleHeight } = event.nativeEvent.layout;
                      setTitle({ y, height: titleHeight });
                    }}
                    {...evenLines}
                  >
                    {t('newLearner.nameTitle')}
                  </AppText>
                  <WidestTitle
                    onWidth={setTitleWidth}
                    titles={[
                      t('newLearner.nameTitle'),
                      t('newLearner.pictureTitle'),
                      t('newLearner.licenceTitle'),
                      t('newLearner.levelTitle'),
                      t('newLearner.testTitle'),
                    ]}
                  />
                  <AppText style={[styles.intro, { marginTop: spacing.s * fit }]} {...evenLines}>
                    {t('newLearner.nameText')}
                  </AppText>
                  <View
                    style={{ marginTop: groupGap }}
                    onLayout={(event: LayoutChangeEvent) => {
                      const { y, height: fieldHeight } = event.nativeEvent.layout;
                      fieldTop.set(y);
                      formEnd.set(y + fieldHeight);
                    }}
                  >
                    <TextField
                      ref={nameField}
                      label={t('newLearner.nameLabel')}
                      value={name}
                      onChangeText={(value) => {
                        setName(value);
                        learnerAnswers.set({ name: value });
                      }}
                      placeholder={t('newLearner.nameHint')}
                      maxLength={nameMaxLength}
                      autoCapitalize="words"
                      autoComplete="given-name"
                      autoCorrect={false}
                      textContentType="givenName"
                      returnKeyType="done"
                      onSubmitEditing={next}
                      testID="learner-name"
                    />
                  </View>
                </>
              )}
            </PageView>
          ))}
          {ringShown ? (
            <Animated.View
              style={[styles.ring, { top: picture.top, left: ringLeft }, ringStyle]}
              pointerEvents="none"
            >
              <CardRing size={picture.width} filled={filled} />
            </Animated.View>
          ) : null}
          {largeCard.width > 0 ? (
            <Animated.View
              style={[styles.card, { top: largeCard.y, left: largeCard.x }, cardStyle]}
              pointerEvents="none"
            >
              <LearnerCard
                width={largeCard.width}
                name={trimmed}
                letter={initialOf(trimmed)}
                picture={avatar}
                licence={
                  page >= licencePage
                    ? { mark: 'B', name: t('welcome.packages.car'), vehicle: 'car' }
                    : undefined
                }
                test={
                  page >= testPage && testDay !== ''
                    ? t('newLearner.testOnCard', { day: dayAndMonth(testDay, language) })
                    : ''
                }
              />
              <LearnerCardCheck width={largeCard.width} style={checkStyle} />
            </Animated.View>
          ) : null}
        </Animated.View>
      </Animated.ScrollView>
      <Animated.View
        style={[
          styles.footer,
          { paddingHorizontal: pageMargin * fit, paddingBottom: insets.bottom + spacing.s * fit },
          footerStyle,
        ]}
        onLayout={(event: LayoutChangeEvent) => {
          footerTop.set(event.nativeEvent.layout.y);
          setFooterHeight(event.nativeEvent.layout.height);
        }}
        testID="action-bar"
      >
        <Animated.View style={[styles.background, solid]} pointerEvents="none" />
        <Animated.View
          style={buttonStyle}
          onLayout={(event: LayoutChangeEvent) => {
            buttonTop.set(event.nativeEvent.layout.y);
            buttonHeight.set(event.nativeEvent.layout.height);
          }}
        >
          {/* Börja on the welcome changes to Fortsätt on the way to the first
              question, and Fortsätt to Till hemskärmen on the way to the end,
              unless the end leads on to something else. */}
          <MainButton
            label={page >= testPage ? labelOf(endPage) : t('newLearner.next')}
            spokenLabel={labelOf(page)}
            busyLabel={labelOf(page)}
            busy={false}
            onPress={next}
            handOver={page >= testPage ? toEnd : toQuestions}
            {...(page < testPage
              ? { leavingLabel: t('newLearner.start') }
              : goesOn
                ? {}
                : { leavingLabel: t('newLearner.next') })}
            testID="new-learner-next"
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.quiet,
            { minHeight: minTouchSize * fit, marginTop: spacing.s * fit },
            quietStyle,
          ]}
          testID="new-learner-quiet"
        >
          <QuestionRow
            at={at}
            toEnd={toEnd}
            page={page}
            questions={questions.length}
            onSkip={() => {
              leave('skip');
            }}
          />
          <WelcomeRow
            at={at}
            shown={page === 0}
            onLater={() => {
              leave('later');
            }}
          />
        </Animated.View>
      </Animated.View>
      <WhySheet
        open={why.open}
        leaving={why.leaving}
        onAnswer={answerNow}
        onLeave={() => {
          setWhy({ ...why, open: false });
          finish();
        }}
        onClose={() => {
          setWhy({ ...why, open: false });
        }}
      />
    </View>
  );
}

/**
 * A page of S31, which moves with the tour's page motion: it fades out and
 * shrinks a little as it leaves the middle, beside the next page. Only the
 * page on the screen takes touches and is read by screen readers.
 */
function PageView({
  index,
  at,
  current,
  motion,
  end,
  width,
  onLayout,
  testID,
  children,
}: {
  index: number;
  at: SharedValue<number>;
  current: boolean;
  motion: boolean;
  end: number;
  width: number;
  onLayout: (event: LayoutChangeEvent) => void;
  testID: string;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const far = index - at.get();
    return {
      opacity: pageOpacity(far),
      transform: [
        { translateX: motion ? end * far * width : 0 },
        { scale: motion ? pageScale(far) : 1 },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.page, style]}
      onLayout={onLayout}
      pointerEvents={current ? 'box-none' : 'none'}
      accessibilityElementsHidden={!current}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
      testID={testID}
    >
      {children}
    </Animated.View>
  );
}

/** Hides a part from touches and screen readers while another part shows in its place. */
function shownTo(shown: boolean) {
  return {
    pointerEvents: shown ? ('box-none' as const) : ('none' as const),
    accessibilityElementsHidden: !shown,
    importantForAccessibility: shown ? ('auto' as const) : ('no-hide-descendants' as const),
  };
}

/** The size of a link in the row under the button, at least a touch target. */
function useLinkTarget() {
  const fit = useFit();
  return {
    minHeight: minTouchSize * fit,
    minWidth: minTouchSize * fit,
  };
}

/**
 * The welcome's row under the button: Svara senare in its middle. It stands
 * over the questions' row, and fades out in the first half of the way to the
 * first question and in in the second half of the way back.
 */
function WelcomeRow({
  at,
  shown,
  onLater,
}: {
  at: SharedValue<number>;
  shown: boolean;
  onLater: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const target = useLinkTarget();
  const style = useAnimatedStyle(() => ({ opacity: firstHalf(Math.max(0, at.get())) }));
  return (
    <Animated.View style={[styles.quietOver, style]} {...shownTo(shown)}>
      <View style={styles.middle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('newLearner.later')}
          onPress={onLater}
          style={[styles.quietLink, target, { paddingHorizontal: spacing.m * fit }]}
          testID="new-learner-later"
        >
          {({ pressed }) => (
            <>
              <PressGround pressed={pressed} start={0} end={0} />
              <AppText variant="label" style={styles.accent}>
                {t('newLearner.later')}
              </AppText>
            </>
          )}
        </Pressable>
      </View>
    </Animated.View>
  );
}

/**
 * The questions' row under the button: Hoppa över at the start, where S03
 * has Ändra adress, and which question it is at the end, where S03 has the
 * wait for a new code. It fades in in the second half of the way from the
 * welcome. Between two questions, Hoppa över stands still, and the old count
 * fades out in the first half while the new one fades in in the second.
 */
function QuestionRow({
  at,
  toEnd,
  page,
  questions,
  onSkip,
}: {
  at: SharedValue<number>;
  /** From the last question to the end, from 0 to 1, as the row fades out. */
  toEnd: SharedValue<number>;
  /** The page that the learner is on: 0 is the welcome, and the questions follow. */
  page: number;
  /** How many questions the app has so far. */
  questions: number;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const target = useLinkTarget();
  const { width } = useWindowDimensions();
  const style = useAnimatedStyle(() => ({
    opacity: secondHalf(Math.min(1, at.get())) * firstHalf(toEnd.get()),
  }));
  return (
    <Animated.View style={[styles.quietRow, style]} {...shownTo(page > 0 && page < endPage)}>
      <View style={styles.between}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('newLearner.skip')}
          onPress={() => {
            Keyboard.dismiss();
            onSkip();
          }}
          style={[styles.quietLink, target, { paddingHorizontal: spacing.xs * fit }]}
          testID="new-learner-skip"
        >
          {({ pressed }) => (
            <>
              <PressGround pressed={pressed} start={-spacing.s} end={-spacing.s} />
              <AppText variant="label" style={styles.muted}>
                {t('newLearner.skip')}
              </AppText>
            </>
          )}
        </Pressable>
        <View style={styles.count}>
          {Array.from({ length: questions }, (_, offset) => (
            <QuestionCount
              key={offset}
              question={offset + 1}
              at={at}
              last={offset + 1 === questions}
              shown={page === offset + 1}
              room={width}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * "Fråga 2 av 5": the first stands in the row, and the others over it, at its
 * end, in a box as wide as the screen, so that a wider count never wraps.
 */
function QuestionCount({
  question,
  at,
  last,
  shown,
  room,
}: {
  question: number;
  at: SharedValue<number>;
  /** Whether no question follows yet, so that the count stays as the pages go on. */
  last: boolean;
  shown: boolean;
  /** The width that a count over the first may take. */
  room: number;
}) {
  const { t } = useTranslation();
  const style = useAnimatedStyle(() => {
    const far = at.get() - question;
    const stays = (question === 1 && far < 0) || (last && far > 0);
    return { opacity: stays ? 1 : Math.max(0, 1 - 2 * Math.abs(far)) };
  });
  return (
    <Animated.View
      style={[question === 1 ? undefined : [styles.countOver, { width: room }], style]}
      {...shownTo(shown)}
    >
      <AppText style={styles.muted} testID={shown ? 'new-learner-count' : undefined}>
        {t('newLearner.question', { question, count: questionCount })}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  step: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colours.background,
  },
  wave: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  backPlace: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  page: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
  },
  // As wide as the title's longest line, so that the picture beside it can keep clear of it.
  title: {
    alignSelf: 'flex-start',
  },
  intro: {
    color: colours.mutedText,
  },
  hill: {
    position: 'absolute',
  },
  ring: {
    position: 'absolute',
  },
  // The card is a picture, placed from the left in every language.
  card: {
    position: 'absolute',
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  quiet: {
    justifyContent: 'center',
  },
  quietRow: {
    flex: 1,
    justifyContent: 'center',
  },
  quietOver: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
  },
  middle: {
    alignItems: 'center',
  },
  // At a large text size the row wraps, and the count keeps to the end edge.
  between: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  count: {
    marginStart: 'auto',
  },
  countOver: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    end: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  quietLink: {
    justifyContent: 'center',
  },
  muted: {
    color: colours.mutedText,
  },
  accent: {
    color: colours.accent,
    textAlign: 'center',
  },
});
