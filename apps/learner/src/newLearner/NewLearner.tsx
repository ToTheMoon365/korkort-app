import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BackHandler,
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  // The keyboard's height on the UI thread, as in EmailStep.tsx.
  useAnimatedKeyboard,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { firstHalf, pageOpacity, pageScale, secondHalf, toPage } from '../design/pageMotion';
import { raisedWaveBottom, RaisedWave } from '../design/RaisedWave';
import { TextField } from '../design/TextField';
import { colours, minTouchSize, pageMargin, radius, spacing } from '../design/tokens';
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
import { cardRatio, LearnerCard } from './LearnerCard';
import { LevelChoices } from './LevelChoices';
import { LicenceChoices } from './LicenceChoices';
import { PictureChoices } from './PictureChoices';
import { hillBox, hillCard, WelcomeHill } from './WelcomeHill';

/** The number of questions, which the ring and the row under the button count (D-140). */
const questionCount = 5;
/**
 * The pages of S31 that the app has so far: the welcome, the name (WP-096),
 * the picture (WP-097), the licence and the level (WP-098). The test and the
 * end follow in WP-099. Until then, the level's Fortsätt ends S31.
 */
const pages = ['welcome', 'name', 'picture', 'licence', 'level'] as const;
/** The first page on which the card shows the licence, which is car B until the learner chooses. */
const licencePage = pages.indexOf('licence');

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
 * Every answer is optional. Svara senare on the welcome and Hoppa över on a
 * question end S31 at once, and Fortsätt without an answer goes on. Back,
 * on the screen or the phone, goes to the page before, which keeps its
 * answer. The answers are kept on the device as they are given, so that an
 * app that closes keeps them, and the next start opens the home screen.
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
 * it fade in in the second half.
 */
export function NewLearner({
  arrive,
  onDone,
}: {
  /** How far S31 has come in over S03, from 0 to 1. */
  arrive: SharedValue<number>;
  /** Ends S31: at the end, or when the learner answers later. */
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { direction } = useLanguage();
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
  const [title, setTitle] = useState({ y: 0, height: 0 });
  const [titleWidth, setTitleWidth] = useState(0);
  const overflow = content > viewport + 1;

  // The hill takes the room between the welcome's text and the button, as
  // wide as the page at most, and the page scrolls below its least size.
  const hillRoom = viewport - top - welcomeTexts - hillGap * fit - footerHeight - spacing.m * fit;
  const hillWidth = Math.max(
    pageWidth * leastHill,
    Math.min(pageWidth, (hillRoom * hillBox.width) / hillBox.height),
  );
  const hillScale = hillWidth / hillBox.width;
  const hill: Place = {
    x: (pageWidth - hillWidth) / 2,
    y: welcomeTexts + hillGap * fit,
    width: hillWidth,
  };
  const largeCard: Place = {
    x: hill.x + hillCard.x * hillScale,
    y: hill.y + hillCard.y * hillScale,
    width: hillCard.width * hillScale,
  };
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
  // focus when its page has come in, so that the keyboard opens then.
  const go = useCallback(
    (to: number) => {
      setPage(to);
      at.set(
        toPage(to, reduceMotion, () => {
          if (pages[to] === 'name') nameField.current?.focus();
        }),
      );
    },
    [at, reduceMotion],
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
    if (page > 0) go(page - 1);
  }, [go, page]);

  // The phone's Back goes to the page before, and on the welcome answers later.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (page > 0) back();
        else finish();
        return true;
      });
      return () => {
        subscription.remove();
      };
    }, [back, finish, page]),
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
  const backStyle = useAnimatedStyle(() => ({ opacity: secondHalf(toQuestions.get()) }));
  // The card flies between the hill and the ring; with reduced motion it
  // fades out, changes place and fades in.
  const cardStyle = useAnimatedStyle(() => {
    const p = toQuestions.get();
    const near = motion ? p : p < 0.5 ? 0 : 1;
    const scale = 1 + (smallCard.width / largeCard.width - 1) * near;
    const fromMiddle = {
      x: largeCard.x + largeCard.width / 2,
      y: largeCard.y + largeCard.width / cardRatio / 2,
    };
    const toMiddle = {
      x: smallCard.x + smallCard.width / 2,
      y: smallCard.y + smallCard.width / cardRatio / 2,
    };
    const fade = motion ? 1 : Math.abs(1 - 2 * p);
    return {
      opacity: (ringShown ? 1 : 1 - near) * fade,
      transform: [
        { translateX: (toMiddle.x - fromMiddle.x) * near },
        { translateY: (toMiddle.y - fromMiddle.y) * near },
        { scale },
      ],
    };
  });
  const ringStyle = useAnimatedStyle(() => {
    const p = toQuestions.get();
    return { opacity: motion ? Math.min(1, Math.max(0, (p - 0.3) / 0.7)) : p < 0.5 ? 0 : 1 };
  });
  // A fifth for each question, which grows as a question comes in.
  const filled = useDerivedValue(() => (motion ? at.get() : Math.round(at.get())) / questionCount);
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
    pages[index] === 'welcome' ? t('newLearner.start') : t('newLearner.next');
  const questions = pages.slice(1);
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
        {/* The welcome has no back button: S03 is done, and the session is kept. */}
        <View
          style={styles.backPlace}
          pointerEvents={page > 0 ? 'box-none' : 'none'}
          accessibilityElementsHidden={page === 0}
          importantForAccessibility={page > 0 ? 'auto' : 'no-hide-descendants'}
        >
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
              {key === 'licence' ? (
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
                  page >= licencePage ? { mark: 'B', name: t('welcome.packages.car') } : undefined
                }
              />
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
          {/* Börja on the welcome changes to Fortsätt on the way to the first question. */}
          <MainButton
            label={t('newLearner.next')}
            spokenLabel={labelOf(page)}
            busyLabel={labelOf(page)}
            busy={false}
            onPress={next}
            handOver={toQuestions}
            leavingLabel={t('newLearner.start')}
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
          <QuestionRow at={at} page={page} questions={questions.length} onSkip={finish} />
          <WelcomeRow at={at} shown={page === 0} onLater={finish} />
        </Animated.View>
      </Animated.View>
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
    borderRadius: radius * fit,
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
          style={({ pressed }) => [
            styles.quietLink,
            target,
            { paddingHorizontal: (spacing.m - spacing.xs) * fit },
            pressed && styles.pressed,
          ]}
          testID="new-learner-later"
        >
          <AppText variant="label" style={styles.accent}>
            {t('newLearner.later')}
          </AppText>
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
  page,
  questions,
  onSkip,
}: {
  at: SharedValue<number>;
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
  const style = useAnimatedStyle(() => ({ opacity: secondHalf(Math.min(1, at.get())) }));
  return (
    <Animated.View style={[styles.quietRow, style]} {...shownTo(page > 0)}>
      <View style={styles.between}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('newLearner.skip')}
          onPress={() => {
            Keyboard.dismiss();
            onSkip();
          }}
          style={({ pressed }) => [
            styles.quietLink,
            target,
            { paddingHorizontal: spacing.xs * fit },
            pressed && styles.pressed,
          ]}
          testID="new-learner-skip"
        >
          <AppText variant="label" style={styles.muted}>
            {t('newLearner.skip')}
          </AppText>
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
  pressed: {
    backgroundColor: colours.pressed,
  },
  muted: {
    color: colours.mutedText,
  },
  accent: {
    color: colours.accent,
    textAlign: 'center',
  },
});
