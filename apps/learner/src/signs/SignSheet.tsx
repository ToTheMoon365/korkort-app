// S47 A road sign (D-189, D-196), in a sheet over its group, over the hits of
// a search or over the end of a round: its picture, its code, what the
// learner knows of it, its name, what it means, and the law behind it
// (SWR-APP-281). Föregående, Nästa and a swipe go through the signs, which
// move as the pages of the tour do, while the tile, the texts and the buttons
// keep their places. Lätt att blanda ihop med names the signs that this
// learner easily takes it for. One of them opens beside the sign, and the
// law too: the sign moves aside, the sheet takes the height that they need,
// and Klar brings the sign back (SWR-APP-282).
import type { Provision } from '@teoriproffs/content-schema';
import type { StoredRoadSign } from '@teoriproffs/local-store';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Fragment, useDeferredValue, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { BookFooter } from '../book/BookFooter';
import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { firstHalf, pageOpacity, pageScale, secondHalf, toPage } from '../design/pageMotion';
import { Pressable } from '../design/Pressable';
import { mostSheetHeight, SheetFrame, sheetGround } from '../design/Sheet';
import { colours, pageMargin, spacing } from '../design/tokens';
import { Hairline, RowGround } from '../design/WhiteCard';
import { StepFooter } from '../exam/StepFooter';
import { partColours } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';
import { LawLink } from '../practice/LawLink';
import { provisionsOf } from '../practice/legalBasis';
import { ProvisionWording } from '../practice/ProvisionWording';
import { ReadAloudButton } from '../readAloud/ReadAloudButton';

import { lookAlikes, type SignFacts } from './signFacts';
import { SignPair } from './SignPair';
import { SignTile } from './SignPicture';
import { signStateColours, SignStateSymbol, useSignStateWord } from './SignState';
import { swipeTo } from './swipe';

const look = partColours.signs;

/** The height of the sheet of a sign, in dp at a fit of 1. It is the same for every sign, so that nothing jumps. */
const signSheetHeight = 700;

/** How far past the first and the last sign a swipe gives, in pages. */
const give = 0.12;

/** What opens beside the sign: another sign to compare it with, or the wording of the law. */
type Beside =
  | { kind: 'pair'; sign: StoredRoadSign; other: StoredRoadSign }
  | { kind: 'law'; sign: StoredRoadSign };

interface SignSheetProps {
  /** The signs that Föregående, Nästa and a swipe go through, in their order. */
  signs: readonly StoredRoadSign[];
  /** The ID of the sign that shows, or undefined while the sheet is closed. */
  shown: string | undefined;
  onShow: (signId: string) => void;
  onClose: () => void;
  facts: Pick<SignFacts, 'open' | 'answers' | 'records'>;
  /** The wording of the law in the release on the device. */
  provisions: readonly Provision[];
}

export function SignSheet({ signs, shown, onShow, onClose, facts, provisions }: SignSheetProps) {
  const open = shown !== undefined;
  // The sheet keeps what it shows while it goes out, and opens with the sign itself.
  const [kept, setKept] = useState(shown);
  const [beside, setBeside] = useState<Beside>();
  const [wasOpen, setWasOpen] = useState(open);
  if (open && kept !== shown) setKept(shown);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setBeside(undefined);
  }
  const at = signs.findIndex(({ id }) => id === kept);
  return (
    <SheetFrame
      open={open}
      onClose={onClose}
      onBack={
        beside === undefined
          ? onClose
          : () => {
              setBeside(undefined);
            }
      }
      style={styles.frame}
      testID="sign-sheet"
    >
      {at < 0 ? null : (
        <SignTray
          signs={signs}
          at={at}
          onGo={(index) => {
            const sign = signs[index];
            if (sign !== undefined) onShow(sign.id);
          }}
          onClose={onClose}
          beside={beside}
          onBeside={setBeside}
          facts={facts}
          provisions={provisions}
        />
      )}
    </SheetFrame>
  );
}

interface SignTrayProps extends Pick<SignSheetProps, 'signs' | 'onClose' | 'facts' | 'provisions'> {
  /** The place of the sign that shows, counted from 0. */
  at: number;
  onGo: (index: number) => void;
  beside: Beside | undefined;
  onBeside: (beside: Beside | undefined) => void;
}

/** The sign and what opens beside it, on one ground, over one foot. */
function SignTray({
  signs,
  at,
  onGo,
  onClose,
  beside,
  onBeside,
  facts,
  provisions,
}: SignTrayProps) {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fit = useFit();
  const reduceMotion = useReducedMotion();
  const height = Math.min(signSheetHeight * fit, mostSheetHeight(window.height, insets.top, fit));
  const [footHeight, setFootHeight] = useState(0);
  // What stood beside the sign stays there, out of sight, so that it can leave as it came.
  const [last, setLast] = useState(beside);
  if (beside !== undefined && beside !== last) setLast(beside);
  /** The way from the sign, 0, to what opens beside it, 1. */
  const move = useSharedValue(0);
  useEffect(() => {
    move.set(toPage(beside === undefined ? 0 : 1, reduceMotion));
  }, [beside, move, reduceMotion]);
  /** How high what opens beside the sign is, with the foot. */
  const besideHeight = useSharedValue(height);
  const ground = useAnimatedStyle(() => {
    const share = reduceMotion ? Math.round(move.get()) : move.get();
    return {
      transform: [{ translateY: share * Math.max(0, height - besideHeight.get()) }],
    };
  });
  const halves = useAnimatedStyle(() => ({ opacity: firstHalf(move.get()) }));
  const done = useAnimatedStyle(() => ({ opacity: secondHalf(move.get()) }));
  const onSign = beside === undefined;
  const ends = at === signs.length - 1;

  return (
    <View style={[styles.tray, { height }]}>
      <Animated.View style={[sheetGround(fit), { height }, ground]}>
        <Aside move={move} at={0} shown={onSign}>
          <SignPager signs={signs} at={at} onGo={onGo} still={!onSign}>
            {(sign, current) => (
              <SignPage
                sign={sign}
                current={current}
                facts={facts}
                provisions={provisions}
                foot={footHeight}
                onBeside={onBeside}
              />
            )}
          </SignPager>
        </Aside>
        {last === undefined ? null : (
          <Aside move={move} at={1} shown={!onSign}>
            <ScrollView
              style={{ maxHeight: height - footHeight }}
              contentContainerStyle={{
                paddingTop: spacing.l * fit,
                paddingHorizontal: pageMargin * fit,
                paddingBottom: spacing.m * fit,
              }}
              alwaysBounceVertical={false}
              overScrollMode="never"
              onContentSizeChange={(_, content) => {
                besideHeight.set(content + footHeight);
              }}
            >
              <BesideSign beside={last} provisions={provisions} />
            </ScrollView>
          </Aside>
        )}
      </Animated.View>
      <View
        style={styles.foot}
        onLayout={(event) => {
          setFootHeight(event.nativeEvent.layout.height);
        }}
      >
        <Animated.View {...skipped(onSign)} style={[!onSign && styles.untouched, halves]}>
          <StepFooter
            onPrevious={
              at === 0
                ? undefined
                : () => {
                    onGo(at - 1);
                  }
            }
            next={{
              label: ends ? t('practice.sessionEnd.done') : t('exam.next'),
              onPress: () => {
                if (ends) onClose();
                else onGo(at + 1);
              },
              testID: 'sign-next',
            }}
          />
        </Animated.View>
        {last === undefined ? null : (
          <Animated.View
            {...skipped(!onSign)}
            style={[styles.over, onSign && styles.untouched, done]}
          >
            <BookFooter
              label={t('practice.sessionEnd.done')}
              onPress={() => {
                onBeside(undefined);
              }}
              testID="sign-beside-done"
            />
          </Animated.View>
        )}
      </View>
    </View>
  );
}

/** What screen readers skip while something else shows. */
function skipped(shown: boolean) {
  return {
    accessibilityElementsHidden: !shown,
    importantForAccessibility: shown ? ('auto' as const) : ('no-hide-descendants' as const),
  };
}

/**
 * One of two pages that lie beside each other, as `place` moves from 0 to 1.
 * It moves beside the other and never over it, and fades and shrinks a little
 * on its way (D-135). With reduced motion, it only fades.
 */
function Aside({
  move,
  at,
  shown,
  children,
}: {
  move: SharedValue<number>;
  at: number;
  shown: boolean;
  children: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const { direction } = useLanguage();
  const reduceMotion = useReducedMotion();
  const beside = direction === 'rtl' ? -width : width;
  const style = useAnimatedStyle(() => {
    const far = at - move.get();
    return reduceMotion
      ? { opacity: firstHalf(Math.abs(far)) }
      : {
          opacity: pageOpacity(far),
          transform: [{ translateX: far * beside }, { scale: pageScale(far) }],
        };
  });
  return (
    <Animated.View {...skipped(shown)} style={[styles.page, !shown && styles.untouched, style]}>
      {children}
    </Animated.View>
  );
}

interface SignPagerProps {
  signs: readonly StoredRoadSign[];
  at: number;
  onGo: (index: number) => void;
  /** Whether the pages stand still, because something else shows. */
  still: boolean;
  children: (sign: StoredRoadSign, current: boolean) => ReactNode;
}

/** The signs beside each other, where the learner swipes from one to the next. */
function SignPager({ signs, at, onGo, still, children }: SignPagerProps) {
  const { width } = useWindowDimensions();
  const { direction } = useLanguage();
  const reduceMotion = useReducedMotion();
  const place = useSharedValue(at);
  const from = useSharedValue(at);
  useEffect(() => {
    place.set(toPage(at, reduceMotion));
  }, [at, place, reduceMotion]);
  // First the sign itself, and then those beside it, out of sight.
  const near = useDeferredValue(at, -2);
  const count = signs.length;
  // The next sign lies after this one in the direction of reading.
  const pagesPerDp = (direction === 'rtl' ? 1 : -1) / width;

  function settle(to: number) {
    if (to === at) place.set(toPage(at, reduceMotion));
    else onGo(to);
  }

  const swipe = usePanGesture({
    enabled: !still,
    activeOffsetX: [-12, 12],
    failOffsetY: [-12, 12],
    onActivate: () => {
      'worklet';
      from.set(place.get());
    },
    onUpdate: (event) => {
      'worklet';
      const moved = from.get() + event.translationX * pagesPerDp;
      place.set(Math.min(count - 1 + give, Math.max(-give, moved)));
    },
    onDeactivate: (event) => {
      'worklet';
      scheduleOnRN(settle, swipeTo(at, place.get(), event.velocityX * pagesPerDp, count));
    },
  });

  return (
    // A window of its own needs its own root for the gestures on Android.
    <GestureHandlerRootView style={styles.fill}>
      <GestureDetector gesture={swipe}>
        <View style={styles.fill} testID="sign-pages">
          {signs.map((sign, index) =>
            index === at || Math.abs(index - near) <= 1 ? (
              <Aside key={sign.id} move={place} at={index} shown={index === at}>
                {children(sign, index === at)}
              </Aside>
            ) : null,
          )}
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

interface SignPageProps extends Pick<SignSheetProps, 'facts' | 'provisions'> {
  sign: StoredRoadSign;
  /** Whether it is the sign that shows, and not one beside it. */
  current: boolean;
  /** The height of the foot over the page. */
  foot: number;
  onBeside: (beside: Beside) => void;
}

function SignPage({ sign, current, facts, provisions, foot, onBeside }: SignPageProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useSignStateWord();
  const [notice, setNotice] = useState<string>();
  const state = facts.records.get(sign.id)?.state ?? 'new';
  const name = textIn(sign.name, language);
  const meaning = textIn(sign.meaning, language);
  const alikes = lookAlikes(sign, facts);
  return (
    <ScrollView
      contentContainerStyle={{
        paddingTop: spacing.m * fit,
        paddingHorizontal: pageMargin * fit,
        paddingBottom: foot + spacing.m * fit,
      }}
      alwaysBounceVertical={false}
      overScrollMode="never"
      testID={`sign-page-${sign.id}`}
    >
      <View style={[styles.top, { minHeight: 40 * fit }]}>
        <View style={[styles.chips, { gap: 10 * fit }]}>
          <View
            style={[
              styles.code,
              {
                height: 28 * fit,
                borderRadius: 14 * fit,
                paddingHorizontal: 11 * fit,
                backgroundColor: look.pill,
              },
            ]}
          >
            <AppText style={[styles.chipText, { color: look.ink }]}>{sign.code}</AppText>
          </View>
          <View style={[styles.state, { gap: 7 * fit }]}>
            <SignStateSymbol state={state} size={20} />
            <AppText
              style={[styles.chipText, { color: signStateColours[state].ink }]}
              testID={`sign-page-${sign.id}-state`}
            >
              {stateWord(state)}
            </AppText>
          </View>
        </View>
        {/* The reading stops when the learner goes on to another sign. */}
        <ReadAloudButton
          key={String(current)}
          texts={[name.text, meaning.text]}
          language={meaning.language}
          onNotice={setNotice}
        />
      </View>
      {notice === undefined ? null : (
        <AppText
          accessibilityLiveRegion="polite"
          variant="muted"
          style={{ marginTop: spacing.s * fit }}
        >
          {notice}
        </AppText>
      )}
      <SignTile
        sign={sign}
        room={[220, 152]}
        height={184}
        radius={20}
        style={{ marginTop: 12 * fit }}
        testID={`sign-page-${sign.id}-picture`}
      />
      <ContentText
        language={name.language}
        accessibilityRole="header"
        style={[styles.name, { marginTop: 16 * fit }]}
      >
        {name.text}
      </ContentText>
      <ContentText language={meaning.language} style={[styles.meaning, { marginTop: 4 * fit }]}>
        {meaning.text}
      </ContentText>
      <LawLink
        sources={sign.sources}
        provisions={provisions}
        ink={look.ink}
        onOpen={() => {
          onBeside({ kind: 'law', sign });
        }}
      />
      {alikes.length === 0 ? null : (
        <View
          style={[
            styles.alikes,
            { marginTop: 14 * fit, borderRadius: 20 * fit, paddingBottom: 4 * fit },
          ]}
          testID="sign-look-alikes"
        >
          <AppText
            accessibilityRole="header"
            style={[
              styles.alikesHead,
              { paddingHorizontal: 14 * fit, paddingTop: 12 * fit, paddingBottom: 4 * fit },
            ]}
          >
            {t('signs.sheet.similar')}
          </AppText>
          {alikes.map((other, index) => (
            <Fragment key={other.id}>
              {index === 0 ? null : <Hairline start={68} />}
              <AlikeRow
                sign={other}
                onPress={() => {
                  onBeside({ kind: 'pair', sign, other });
                }}
              />
            </Fragment>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

/** A sign that the learner easily takes this one for, which opens beside it. */
function AlikeRow({ sign, onPress }: { sign: StoredRoadSign; onPress: () => void }) {
  const { language } = useLanguage();
  const fit = useFit();
  const name = textIn(sign.name, language);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLanguage={name.language}
      onPress={onPress}
      style={[
        styles.alike,
        {
          minHeight: 60 * fit,
          gap: 12 * fit,
          paddingHorizontal: 12 * fit,
          paddingVertical: 8 * fit,
        },
      ]}
      testID={`sign-look-alike-${sign.id}`}
    >
      {({ pressed }) => (
        <>
          <RowGround pressed={pressed} lines />
          <SignTile sign={sign} room={[34, 34]} height={44} width={44} radius={11} />
          <ContentText language={name.language} style={styles.alikeName}>
            {name.text}
          </ContentText>
          <Icon icon={ChevronRight} directional colour={look.ink} size={20} />
        </>
      )}
    </Pressable>
  );
}

/** The two signs side by side, or the wording of the law behind the sign. */
function BesideSign({ beside, provisions }: { beside: Beside; provisions: readonly Provision[] }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  if (beside.kind === 'pair') {
    return (
      <>
        <AppText accessibilityRole="header" style={styles.name}>
          {t('signs.sheet.pair')}
        </AppText>
        <SignPair
          signs={[{ sign: beside.sign }, { sign: beside.other }]}
          language={language}
          testID="sign-pair"
        />
      </>
    );
  }
  const cited = provisionsOf(beside.sign.sources, provisions);
  const [first, ...more] = cited;
  return (
    <>
      <AppText accessibilityRole="header" style={[styles.name, { marginBottom: 2 * fit }]}>
        {more.length > 0 || first === undefined ? t('practice.legalBasis') : first.section}
      </AppText>
      <ProvisionWording provisions={cited} look={look} />
    </>
  );
}

const styles = StyleSheet.create({
  // Where the sheet stands lower beside a sign, the dimmed screen over it can be pressed.
  frame: {
    pointerEvents: 'box-none',
  },
  tray: {
    pointerEvents: 'box-none',
  },
  page: {
    ...StyleSheet.absoluteFill,
  },
  untouched: {
    pointerEvents: 'none',
  },
  fill: {
    flex: 1,
  },
  foot: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    backgroundColor: colours.background,
  },
  over: {
    ...StyleSheet.absoluteFill,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  code: {
    justifyContent: 'center',
  },
  state: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  chipText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  name: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    alignSelf: 'stretch',
  },
  meaning: {
    alignSelf: 'stretch',
  },
  alikes: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 6px 16px rgba(30, 42, 59, 0.06)',
  },
  alikesHead: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  alike: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alikeName: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
  },
});
