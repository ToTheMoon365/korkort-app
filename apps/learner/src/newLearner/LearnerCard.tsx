import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, SvgXml } from 'react-native-svg';

import { brandColours, colours, fontFamily } from '../design/tokens';
import { packageArt } from '../welcome/art';

import { avatars, type AvatarId } from './avatars';

/**
 * The green badge on the lower right corner of the card, and the check on it, which says that the
 * card is ready. It is small enough that the card leads and large enough to read at once.
 */
const badge = {
  cx: 780,
  cy: 646,
  r: 100,
  /** The white ring around the badge, which sets it off the background. */
  ringR: 109,
  check: 'M734 647 L767 681 L830 614',
  checkWidth: 29,
} as const;

/**
 * The part of the card's box that the card fills, turned as it is: x, y,
 * width and height in a box of 1024 by 1024.
 */
export const cardView = { x: 130, y: 195, width: 770, height: 570 } as const;
/** The card's width divided by its height. */
export const cardRatio = cardView.width / cardView.height;
/**
 * The middle of the turned card in the box's units, round which the card
 * turns, and how far its corners reach from it. The ring beside the title
 * holds the card by these.
 */
export const cardMiddle = { x: 501, y: 459, reach: 392 } as const;

/** The card turns by 10 degrees, like a licence held out in a hand. */
const turn = -10;
/** The lines of the card, which are bars as long as they are empty. */
const lines = { start: 483, name: 381, nameSize: 66, nameEnd: 790 } as const;
/**
 * The second line, the licence, as new-learner-flow-v2.png draws it: the
 * licence's letter, white in a blue box, and the package's name after it.
 */
const licenceLine = {
  box: { x: 483, y: 397, width: 84, height: 52, radius: 14 },
  markSize: 42,
  markBaseline: 438,
  name: 589,
  nameSize: 48,
  nameBaseline: 440,
} as const;
/** The third line, the day of the test, such as Prov 14 mars, in the muted ink. */
const testLine = { size: 46, baseline: 506 } as const;
/**
 * The vehicle of the licence, as the welcome tour draws it, under the lines,
 * where the card has room below the photo and the check of the end stays
 * clear of it (D-141).
 */
const vehicleArt = { x: 483, y: 568, width: 150 } as const;
const photo = {
  x: 221,
  y: 317,
  width: 196,
  height: 246,
  radius: 28,
  letterSize: 130,
  letterBaseline: 486,
};
/** A chosen picture fills the photo's height, from 25 units before its start, as the drawings place it. */
const picturePlace = { x: 196, size: 246 };
/**
 * Readex Pro's line is 1.25 of its size, with the baseline one size below
 * its top, so a text whose line height is 1.25 of its size has its baseline
 * one size below the top of its box.
 */
const lineShare = 1.25;

/**
 * The learner's licence card (S31, D-140), which fills in as the learner
 * answers. The photo shows the picture that the learner chose, or else the
 * initial of the name, or a plain person without a name, the first line
 * shows the name, the second the licence, and the third the day of the test,
 * with the licence's vehicle under them. The lines that are not answered yet
 * stay empty bars. With `check` the card's green badge comes on, from 0 to 1.
 *
 * It is a picture: screen readers skip it, and its texts keep their size in
 * the picture at every system text size, while the name shrinks to fit its
 * line. The name itself is in the field, which follows the text size.
 */
export function LearnerCard({
  width,
  name = '',
  letter = '',
  picture = '',
  licence,
  test = '',
  check = 0,
}: {
  width: number;
  name?: string;
  letter?: string;
  picture?: AvatarId | '';
  /** The licence's letter, such as B, the package's name, such as Bil, and its vehicle. */
  licence?: { mark: string; name: string; vehicle: keyof typeof packageArt };
  /** The day of the test, such as Prov 14 mars. */
  test?: string;
  check?: number;
}) {
  const { fontScale } = useWindowDimensions();
  const scale = width / cardView.width;
  // The texts of the picture keep their size in it, which the system text size would change.
  const size = (units: number) => (units * scale) / fontScale;
  const reach = 420 * scale;
  // A square round the middle of the card, turned as the card is, in which the texts stand.
  const plane = {
    left: (cardMiddle.x - cardView.x) * scale - reach,
    top: (cardMiddle.y - cardView.y) * scale - reach,
    width: 2 * reach,
    height: 2 * reach,
  };
  const at = (x: number, y: number) => ({
    left: (x - cardMiddle.x) * scale + reach,
    top: (y - cardMiddle.y) * scale + reach,
  });
  return (
    <View
      style={{ width, height: width / cardRatio }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="learner-card"
    >
      <Svg
        width={width}
        height={width / cardRatio}
        viewBox={`${String(cardView.x)} ${String(cardView.y)} ${String(cardView.width)} ${String(cardView.height)}`}
      >
        <Defs>
          <LinearGradient id="learner-card" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={brandColours.card} />
            <Stop offset="1" stopColor={brandColours.cardShade} />
          </LinearGradient>
        </Defs>
        <G transform={`rotate(${String(turn)} ${String(cardMiddle.x)} ${String(cardMiddle.y)})`}>
          <Rect
            transform="translate(169 259)"
            width={664}
            height={418}
            rx={52}
            fill="url(#learner-card)"
            stroke={brandColours.cardEdge}
            strokeWidth={4}
          />
          <Rect
            transform={`translate(${String(photo.x)} ${String(photo.y)})`}
            width={photo.width}
            height={photo.height}
            rx={photo.radius}
            fill={brandColours.photo}
          />
          {letter === '' && picture === '' ? (
            <>
              <Circle cx={319} cy={409} r={50} fill={brandColours.person} />
              <Path d="M241 563 C251 489 387 489 397 563 Z" fill={brandColours.person} />
            </>
          ) : null}
          <Path
            d={`${name === '' ? 'M483 357 H747 ' : ''}${licence ? '' : 'M483 423 H667 '}${test === '' ? 'M483 489 H707' : ''}`}
            stroke={brandColours.line}
            strokeWidth={36}
            strokeLinecap="round"
          />
          {licence ? (
            <Rect
              transform={`translate(${String(licenceLine.box.x)} ${String(licenceLine.box.y)})`}
              width={licenceLine.box.width}
              height={licenceLine.box.height}
              rx={licenceLine.box.radius}
              fill={colours.accent}
            />
          ) : null}
        </G>
        {check > 0 ? (
          <G
            transform={`translate(${String(badge.cx)} ${String(badge.cy)}) scale(${String(check)}) translate(${String(-badge.cx)} ${String(-badge.cy)})`}
          >
            <Circle cx={badge.cx} cy={badge.cy} r={badge.ringR} fill={brandColours.badgeRing} />
            <Circle cx={badge.cx} cy={badge.cy} r={badge.r} fill={brandColours.badge} />
            <Path
              d={badge.check}
              fill="none"
              stroke={brandColours.check}
              strokeWidth={badge.checkWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        ) : null}
      </Svg>
      <View style={[styles.plane, plane, { transform: [{ rotate: `${String(turn)}deg` }] }]}>
        {picture === '' ? null : (
          <View
            style={[
              styles.photo,
              at(photo.x, photo.y),
              {
                width: photo.width * scale,
                height: photo.height * scale,
                borderRadius: photo.radius * scale,
              },
            ]}
            testID="learner-card-picture"
          >
            <SvgXml
              xml={avatars.find(({ id }) => id === picture)?.xml ?? null}
              width={picturePlace.size * scale}
              height={picturePlace.size * scale}
              style={{ marginLeft: (picturePlace.x - photo.x) * scale }}
            />
          </View>
        )}
        {letter === '' || picture !== '' ? null : (
          <Text
            style={[
              styles.letter,
              at(photo.x, photo.letterBaseline - photo.letterSize),
              {
                width: photo.width * scale,
                fontSize: size(photo.letterSize),
                lineHeight: size(photo.letterSize * lineShare),
              },
            ]}
            numberOfLines={1}
            testID="learner-card-letter"
          >
            {letter}
          </Text>
        )}
        {name === '' ? null : (
          <Text
            style={[
              styles.name,
              at(lines.start, lines.name - lines.nameSize),
              {
                width: (lines.nameEnd - lines.start) * scale,
                fontSize: size(lines.nameSize),
                lineHeight: size(lines.nameSize * lineShare),
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.4}
            testID="learner-card-name"
          >
            {name}
          </Text>
        )}
        {licence ? (
          <>
            <Text
              style={[
                styles.mark,
                at(licenceLine.box.x, licenceLine.markBaseline - licenceLine.markSize),
                {
                  width: licenceLine.box.width * scale,
                  fontSize: size(licenceLine.markSize),
                  lineHeight: size(licenceLine.markSize * lineShare),
                },
              ]}
              numberOfLines={1}
              testID="learner-card-licence"
            >
              {licence.mark}
            </Text>
            <Text
              style={[
                styles.name,
                at(licenceLine.name, licenceLine.nameBaseline - licenceLine.nameSize),
                {
                  width: (lines.nameEnd - licenceLine.name) * scale,
                  fontSize: size(licenceLine.nameSize),
                  lineHeight: size(licenceLine.nameSize * lineShare),
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.4}
            >
              {licence.name}
            </Text>
          </>
        ) : null}
        {licence ? (
          <SvgXml
            xml={packageArt[licence.vehicle].xml}
            width={vehicleArt.width * scale}
            height={
              (vehicleArt.width * scale * packageArt[licence.vehicle].height) /
              packageArt[licence.vehicle].width
            }
            style={[styles.vehicle, at(vehicleArt.x, vehicleArt.y)]}
            testID="learner-card-vehicle"
          />
        ) : null}
        {test === '' ? null : (
          <Text
            style={[
              styles.test,
              at(lines.start, testLine.baseline - testLine.size),
              {
                width: (lines.nameEnd - lines.start) * scale,
                fontSize: size(testLine.size),
                lineHeight: size(testLine.size * lineShare),
              },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.4}
            testID="learner-card-test"
          >
            {test}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The card is a picture, which reads from left to right in every language.
  plane: {
    position: 'absolute',
    direction: 'ltr',
  },
  photo: {
    position: 'absolute',
    overflow: 'hidden',
  },
  letter: {
    position: 'absolute',
    color: colours.accent,
    fontFamily,
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },
  mark: {
    position: 'absolute',
    color: colours.onAccent,
    fontFamily,
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },
  vehicle: {
    position: 'absolute',
  },
  test: {
    position: 'absolute',
    color: colours.mutedText,
    fontFamily,
    textAlign: 'left',
    includeFontPadding: false,
  },
  name: {
    position: 'absolute',
    color: brandColours.name,
    fontFamily,
    fontWeight: '600',
    textAlign: 'left',
    includeFontPadding: false,
  },
});

/**
 * The green check of the card, alone, in the place where it stands on
 * a card of this width, so that the end of S31 can draw it on with the
 * success haptic over a card that is already there.
 */
export function LearnerCardCheck({
  width,
  style,
}: {
  width: number;
  /** How it comes on, which scales it round its own middle. */
  style?: StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>;
}) {
  const scale = width / cardView.width;
  const size = 2 * badge.ringR * scale;
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: (badge.cx - badge.ringR - cardView.x) * scale,
          top: (badge.cy - badge.ringR - cardView.y) * scale,
        },
        style,
      ]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="learner-card-check"
    >
      <Svg
        width={size}
        height={size}
        viewBox={`${String(badge.cx - badge.ringR)} ${String(badge.cy - badge.ringR)} ${String(2 * badge.ringR)} ${String(2 * badge.ringR)}`}
      >
        <Circle cx={badge.cx} cy={badge.cy} r={badge.ringR} fill={brandColours.badgeRing} />
        <Circle cx={badge.cx} cy={badge.cy} r={badge.r} fill={brandColours.badge} />
        <Path
          d={badge.check}
          fill="none"
          stroke={brandColours.check}
          strokeWidth={badge.checkWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}
