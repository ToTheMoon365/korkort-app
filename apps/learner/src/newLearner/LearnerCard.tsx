import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, SvgXml } from 'react-native-svg';

import { markBadge } from '../design/BrandMark';
import { brandColours, colours, fontFamily } from '../design/tokens';

import { avatars, type AvatarId } from './avatars';

/**
 * The part of the brand mark's box that the card fills, turned as it is: x,
 * y, width and height in the mark's units of 1024 by 1024 (BrandMark.tsx).
 */
export const cardView = { x: 130, y: 195, width: 770, height: 570 } as const;
/** The card's width divided by its height. */
export const cardRatio = cardView.width / cardView.height;
/**
 * The middle of the turned card in the mark's units, round which the card
 * turns, and how far its corners reach from it. The ring beside the title
 * holds the card by these.
 */
export const cardMiddle = { x: 501, y: 459, reach: 392 } as const;

/** The card turns by 10 degrees, as in the brand mark. */
const turn = -10;
/** The lines of the card, as the brand mark draws them when they are empty. */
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
 * The learner's licence card (S31, D-140): the card of the brand mark, which
 * fills in as the learner answers. The photo shows the picture that the
 * learner chose, or else the initial of the name, or the mark's plain person
 * without a name, the first line shows the name, and the second the licence.
 * The lines that are not answered yet stay the mark's empty bars. With
 * `check` the green badge of the brand mark comes on, from 0 to 1.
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
  check = 0,
}: {
  width: number;
  name?: string;
  letter?: string;
  picture?: AvatarId | '';
  /** The licence's letter, such as B, and the package's name, such as Bil. */
  licence?: { mark: string; name: string };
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
            d={`${name === '' ? 'M483 357 H747 ' : ''}${licence ? '' : 'M483 423 H667 '}M483 489 H707`}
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
            transform={`translate(${String(markBadge.cx)} ${String(markBadge.cy)}) scale(${String(check)}) translate(${String(-markBadge.cx)} ${String(-markBadge.cy)})`}
          >
            <Circle
              cx={markBadge.cx}
              cy={markBadge.cy}
              r={markBadge.ringR}
              fill={brandColours.badgeRing}
            />
            <Circle cx={markBadge.cx} cy={markBadge.cy} r={markBadge.r} fill={brandColours.badge} />
            <Path
              d={markBadge.check}
              fill="none"
              stroke={brandColours.check}
              strokeWidth={markBadge.checkWidth}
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
  name: {
    position: 'absolute',
    color: brandColours.wordmark,
    fontFamily,
    fontWeight: '600',
    textAlign: 'left',
    includeFontPadding: false,
  },
});
