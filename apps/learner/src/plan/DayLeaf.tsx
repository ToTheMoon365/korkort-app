// The learner's own test day on the leaf of a calendar (dayLeaf in exam.js in
// docs/06-ux/mockups/src/home): on Prov beside Ditt riktiga prov
// (SWR-APP-244) and beside the title of Din plan (SWR-APP-256), on a tile in
// the part's colours. Light falls from the top left, as on the other
// drawings (D-163).
import { StyleSheet, View } from 'react-native';
import { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { dayNumbers } from '../dates';
import { AppText } from '../design/AppText';
import { Unfitted } from '../design/fit';
import { Tile } from '../home/PartDrawing';
import { mixColours, type PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

const lighter = (hex: string, at: number) => mixColours(hex, '#ffffff', at);

/** The size of the day on the drawing's grid of 48. */
const digits = 16.5;

export function DayLeaf({
  day,
  size,
  colours,
}: {
  /** The day, such as 2027-02-05, whose number stands on the leaf. */
  day: string;
  size: number;
  colours: PartColours;
}) {
  const { language } = useLanguage();
  const scale = size / 48;
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: (12 / 44) * size }]}>
      <Tile size={size} colours={colours}>
        {(shadow, id) => (
          <>
            <Defs>
              <LinearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={lighter(colours.ink, 0.3)} />
                <Stop offset="1" stopColor={colours.ink} />
              </LinearGradient>
              <LinearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#ffffff" />
                <Stop offset="1" stopColor={lighter(colours.tint, 0.4)} />
              </LinearGradient>
            </Defs>
            <Ellipse cx="24.4" cy="42" rx="14" ry="2.1" fill={shadow} />
            <Rect
              transform="translate(10.3 11.7)"
              width="28.8"
              height="29.6"
              rx="4.8"
              fill="#1e2a3b"
              opacity={0.09}
            />
            <Rect
              transform="translate(9.6 10.4)"
              width="28.8"
              height="29.6"
              rx="4.8"
              fill={`url(#${id}p)`}
              stroke={colours.pill}
              strokeWidth={0.9}
            />
            <Path
              d="M9.6 15.2C9.6 12.5 11.7 10.4 14.4 10.4H33.6C36.3 10.4 38.4 12.5 38.4 15.2V17.6H9.6Z"
              fill={`url(#${id}k)`}
            />
            {[15.6, 29.8].map((x) => (
              <Rect
                key={x}
                transform={`translate(${String(x)} 7.4)`}
                width="2.6"
                height="6.4"
                rx="1.3"
                fill={lighter(colours.line, 0.1)}
              />
            ))}
          </>
        )}
      </Tile>
      {/* The day is part of the drawing, so it keeps the drawing's size at every text size. */}
      <View
        style={[styles.day, { top: 17.6 * scale, height: 22.4 * scale }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Unfitted>
          <AppText
            allowFontScaling={false}
            style={[
              styles.number,
              { color: colours.ink, fontSize: digits * scale, lineHeight: 22 * scale },
            ]}
            testID="day-leaf"
          >
            {dayNumbers(language)(day)}
          </AppText>
        </Unfitted>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    overflow: 'hidden',
  },
  day: {
    position: 'absolute',
    start: 0,
    end: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    fontWeight: '600',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
});
