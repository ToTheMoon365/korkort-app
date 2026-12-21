import Settings from 'lucide-react-native/icons/settings';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { contours } from '../design/contours';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { colours, fontSizes, minTouchSize, partSizes } from '../design/tokens';
import { dayAndMonth } from '../dates';
import { useLanguage } from '../i18n/LanguageProvider';
import { initialOf } from '../newLearner/answers';
import type { AvatarId } from '../newLearner/avatars';
import { CardRing, cardInRing } from '../newLearner/CardRing';
import { LearnerCard } from '../newLearner/LearnerCard';

import type { Standing, TestDay } from './home';
import type { PartColours } from './parts';

/** The card's height and the ring's size in the design (home.js), in dp at a fit of 1. */
const cardHeight = 156;
const ringSize = 92;
/** The green of the ring's arc, 3.2 to 1 against its white track. */
const ringGreen = '#16a34a';

interface StandingCardProps {
  name: string;
  picture: AvatarId | '';
  /** The day of the test, such as 2027-03-14, or an empty string. */
  test: string;
  testDay: TestDay;
  standing: Standing;
  /** How far the ring round the card has filled, from 0 to 1. */
  ring: number;
  /** Din plan's green, which deepens as the learner comes closer to kortklar. */
  green: PartColours;
  /** Opens Progress (S16), or the sign-in when Progress is locked. */
  onOpen: () => void;
  /** The name that TalkBack reads for the card's action, which says where it leads. */
  openHint: string;
  onSettings: () => void;
}

/**
 * The top of Home (S01): one card in the plan's green with the greeting, the
 * days to the test, where the learner stands and the learner's card in its
 * ring, with the contour lines of the wave behind them and the settings in
 * its corner. A tap on it opens Progress, and the gear opens Settings.
 */
export function StandingCard({
  name,
  picture,
  test,
  testDay,
  standing,
  ring,
  green,
  onOpen,
  openHint,
  onSettings,
}: StandingCardProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const filled = useSharedValue(ring);
  useEffect(() => {
    filled.set(ring);
  }, [filled, ring]);

  const hello = name === '' ? t('home.helloNoName') : t('home.hello', { name });
  const days = (() => {
    switch (testDay.kind) {
      case 'none':
        return t('home.noTest');
      case 'today':
        return t('home.testToday');
      case 'passed':
        return t('home.testPassed');
      case 'days':
        return t('home.days', { count: testDay.days });
    }
  })();
  const ringBox = ringSize * fit;
  const place = cardInRing(0, 0, ringBox);
  const spoken =
    standing.kind === 'score'
      ? t('home.scoreSpoken', {
          score: standing.expected,
          scored: standing.scored,
          low: standing.low,
          high: standing.high,
          passMark: standing.passMark,
        })
      : standing.kind === 'first'
        ? firstPicture(t, standing.left, standing.answered)
        : t('home.noScore');

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: green.pill, borderRadius: 24 * fit, minHeight: cardHeight * fit },
      ]}
      testID="standing"
    >
      <Contours
        width={240 * fit}
        height={cardHeight * fit}
        stroke={mixed(green.pill, green.line)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${hello}. ${days}. ${spoken}`}
        accessibilityHint={openHint}
        onPress={onOpen}
        style={[
          styles.open,
          {
            minHeight: cardHeight * fit,
            paddingStart: 18 * fit,
            paddingEnd: 14 * fit,
            paddingVertical: 14 * fit,
            gap: 10 * fit,
          },
        ]}
        testID="standing-open"
      >
        <View style={styles.words}>
          <AppText
            style={[styles.hello, { paddingEnd: (minTouchSize - 6) * fit }]}
            numberOfLines={2}
          >
            {hello}
          </AppText>
          <AppText style={styles.days}>{days}</AppText>
          <View style={{ marginTop: 14 * fit }}>
            {standing.kind === 'score' ? (
              <>
                <AppText style={styles.big} testID="standing-score">
                  {t('home.score', { score: standing.expected, scored: standing.scored })}
                </AppText>
                <AppText style={styles.small} testID="standing-range">
                  {t('home.scoreLine', {
                    low: standing.low,
                    high: standing.high,
                    passMark: standing.passMark,
                  })}
                </AppText>
              </>
            ) : standing.kind === 'first' ? (
              <AppText style={styles.main} testID="standing-first">
                {firstPicture(t, standing.left, standing.answered)}
              </AppText>
            ) : (
              <AppText style={styles.main} testID="standing-unknown">
                {t('home.noScore')}
              </AppText>
            )}
          </View>
        </View>
        <View style={[styles.ring, { width: ringBox, height: ringBox, marginTop: 40 * fit }]}>
          <CardRing
            size={ringBox}
            filled={filled}
            colours={{ disc: colours.surface, track: 'rgba(255, 255, 255, 0.8)', arc: ringGreen }}
          />
          <View style={[styles.cardInRing, { left: place.x, top: place.y }]} pointerEvents="none">
            <LearnerCard
              width={place.width}
              name={name}
              letter={initialOf(name)}
              picture={picture}
              licence={{ mark: 'B', name: t('welcome.packages.car'), vehicle: 'car' }}
              test={
                test === '' ? '' : t('newLearner.testOnCard', { day: dayAndMonth(test, language) })
              }
            />
          </View>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('start.settings')}
        onPress={onSettings}
        hitSlop={4}
        style={[
          styles.gear,
          { top: 6 * fit, end: 6 * fit, width: minTouchSize * fit, height: minTouchSize * fit },
        ]}
        testID="settings"
      >
        {({ pressed }) => (
          <View
            style={[
              styles.gearRound,
              { width: 34 * fit, height: 34 * fit, borderRadius: 17 * fit },
              pressed && styles.pressed,
            ]}
          >
            <Icon icon={Settings} size={18 * fit} />
          </View>
        )}
      </Pressable>
    </View>
  );
}

/** What the card says before the 20th answer: how many answers are left until the first picture. */
function firstPicture(
  t: (key: 'home.firstPicture' | 'home.firstPictureLeft', options: { count: number }) => string,
  left: number,
  answered: number,
): string {
  return answered === 0
    ? t('home.firstPicture', { count: left })
    : t('home.firstPictureLeft', { count: left });
}

/** The contour lines of the wave at the card's end side, which fade out before the text. */
function Contours({ width, height, stroke }: { width: number; height: number; stroke: string }) {
  const box = `150 40 ${String(width * 1.05)} ${String(height * 1.05)}`;
  return (
    <Svg
      width={width}
      height={height}
      viewBox={box}
      preserveAspectRatio="xMaxYMid slice"
      style={styles.contours}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <LinearGradient id="standingFade" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity={1} />
        </LinearGradient>
        <Mask id="standingMask">
          <Rect
            transform="translate(150 40)"
            width={width * 1.05}
            height={height * 1.05}
            fill="url(#standingFade)"
          />
        </Mask>
      </Defs>
      <Path d={contours} fill="none" stroke={stroke} strokeWidth={1.3} mask="url(#standingMask)" />
    </Svg>
  );
}

/** The colour halfway between two colours as #rrggbb. */
function mixed(a: string, b: string): string {
  const channels = (hex: string) =>
    [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const from = channels(a);
  const to = channels(b);
  return `#${from
    .map((value, index) =>
      Math.round((value + (to[index] ?? value)) / 2)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  contours: {
    position: 'absolute',
    top: 0,
    end: 0,
  },
  open: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  words: {
    flex: 1,
  },
  hello: {
    fontSize: partSizes.page,
    fontWeight: '600',
    color: colours.text,
  },
  days: {
    fontSize: partSizes.moment,
    color: colours.text,
  },
  big: {
    fontSize: partSizes.score,
    fontWeight: '600',
    color: colours.text,
  },
  small: {
    fontSize: fontSizes.small,
    color: colours.text,
  },
  main: {
    fontSize: partSizes.lesson,
    fontWeight: '600',
    color: colours.text,
  },
  ring: {
    flex: 0,
  },
  cardInRing: {
    position: 'absolute',
  },
  gear: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearRound: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
});
