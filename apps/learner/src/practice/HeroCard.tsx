// The card on top of Övning (S43), of the end of a session (S44), of
// Teorikunskap (S39, D-183) and of Prov and the result of an exam (S33, S14,
// D-184), each in its part's colours with a soft light from the top left
// (practice.css in docs/06-ux/mockups/src/home, D-175): a label and a title,
// the drawing of what it opens, a meter with its figure, and a line. Every
// state keeps this shape, so that the card keeps its place as the learner
// goes on.
import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '../design/AppText';
import { ContentText } from '../design/ContentText';
import { useFit } from '../design/fit';
import { colours, meaningColours } from '../design/tokens';
import { mixColours, partColours, type PartColours } from '../home/parts';
import type { Language } from '../i18n/languages';

interface HeroCardProps {
  /** The small line over the title, such as Börja här. */
  label: string;
  title: string;
  /** The language of a title from the content, such as a test area's name. */
  titleLanguage?: Language;
  /** A symbol before the title, such as the check of a passed exam. */
  titleMark?: ReactNode;
  titleColour?: string;
  art: ReactNode;
  meter: ReactNode;
  /** The figure at the end of the meter, or empty when the meter says it, as the answers at the end of a session do. */
  figure: string;
  figureColour?: string;
  /** The least height of the meter's row, in dp at a fit of 1, which leaves room for the figure. */
  meterHeight?: number;
  /** The line under the meter. Two sentences stand on a row each, with a line break between them (D-185). */
  line?: string;
  /** What stands under the meter in the place of the line, such as the road signs that come next (S18, D-196). */
  foot?: ReactNode;
  /** What screen readers hear for the whole card, which says the meter in words. A row's end is only a pause. */
  spoken: string;
  look?: PartColours;
  testID: string;
}

export function HeroCard({
  label,
  title,
  titleLanguage,
  titleMark,
  titleColour = colours.text,
  art,
  meter,
  figure,
  figureColour = colours.text,
  meterHeight = 32,
  line,
  foot,
  spoken,
  look = partColours.practice,
  testID,
}: HeroCardProps) {
  const fit = useFit();
  const id = `hero${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      accessible
      accessibilityLabel={spoken.replaceAll('\n', ' ')}
      style={[
        styles.card,
        {
          marginTop: 16 * fit,
          borderRadius: 24 * fit,
          paddingTop: 16 * fit,
          paddingHorizontal: 16 * fit,
          paddingBottom: 18 * fit,
          backgroundColor: look.tint,
          boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px ${shadowOf(look.ink)}`,
        },
      ]}
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
      testID={testID}
    >
      {size.width > 0 ? (
        <Svg
          width={size.width}
          height={size.height}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={`${id}g`} x1="0.3" y1="0" x2="0.7" y2="1">
              <Stop offset="0" stopColor={mixColours(look.tint, '#ffffff', 0.4)} />
              <Stop offset="1" stopColor={mixColours(look.tint, look.pill, 0.45)} />
            </LinearGradient>
          </Defs>
          <Rect width={size.width} height={size.height} fill={`url(#${id}g)`} />
        </Svg>
      ) : null}
      <View style={[styles.top, { gap: 12 * fit }]}>
        <View style={[styles.say, { paddingTop: 2 * fit }]}>
          <AppText style={[styles.label, { color: look.ink }]}>{label}</AppText>
          {titleLanguage !== undefined ? (
            <ContentText language={titleLanguage} style={[styles.title, { marginTop: 2 * fit }]}>
              {title}
            </ContentText>
          ) : (
            <View style={[styles.marked, { gap: 7 * fit, marginTop: 2 * fit }]}>
              {titleMark}
              <AppText style={[styles.title, styles.titleText, { color: titleColour }]}>
                {title}
              </AppText>
            </View>
          )}
        </View>
        <View
          style={[
            styles.art,
            {
              width: 56 * fit,
              height: 56 * fit,
              borderRadius: 15 * fit,
              boxShadow: `0 1px 2px rgba(30, 42, 59, 0.08), 0 4px 12px ${shadowOf(look.ink, 0.14)}`,
            },
          ]}
        >
          {art}
        </View>
      </View>
      <View
        style={[styles.meter, { gap: 14 * fit, minHeight: meterHeight * fit, marginTop: 12 * fit }]}
      >
        <View style={styles.meterBar}>{meter}</View>
        {figure === '' ? null : (
          <AppText
            style={[styles.figure, { minWidth: 64 * fit, color: figureColour }]}
            testID={`${testID}-figure`}
          >
            {figure}
          </AppText>
        )}
      </View>
      {line === undefined ? null : (
        <AppText style={[styles.line, { marginTop: 6 * fit }]}>{line}</AppText>
      )}
      {foot}
    </View>
  );
}

/** The soft shadow of a card in a part's ink. */
function shadowOf(ink: string, alpha = 0.09): string {
  const value = Number.parseInt(ink.slice(1), 16);
  return `rgba(${String(value >> 16)}, ${String((value >> 8) & 255)}, ${String(value & 255)}, ${String(alpha)})`;
}

/** A row of segments, as many as `total`, the first `done` in green: the areas of a whole exam. */
export function Segments({ done, total }: { done: number; total: number }) {
  const fit = useFit();
  return (
    <View style={[styles.row, { gap: 6 * fit }]}>
      {Array.from({ length: total }, (_, place) => (
        <View
          key={place}
          style={[
            styles.segment,
            { height: 10 * fit, borderRadius: 5 * fit },
            { backgroundColor: place < done ? meaningColours.good.mark : colours.surface },
          ]}
        />
      ))}
    </View>
  );
}

/** The answers of a session in the order they came, right in green and wrong in red (S44). */
export function AnswerStrip({ answers }: { answers: readonly boolean[] }) {
  const fit = useFit();
  const gap = answers.length <= 20 ? 4 : answers.length <= 50 ? 2 : 1;
  return (
    <View style={[styles.row, { gap: gap * fit }]} testID="answer-strip">
      {answers.map((right, place) => (
        <View
          key={place}
          style={[
            styles.segment,
            { height: 14 * fit, borderRadius: Math.min(5, 160 / answers.length) * fit },
            { backgroundColor: right ? meaningColours.good.mark : meaningColours.wrong.mark },
          ]}
          testID={right ? 'answer-strip-right' : 'answer-strip-wrong'}
        />
      ))}
    </View>
  );
}

/** Green progress on a white track: to the first picture, or the moments understood (S39). */
export function ProgressMeter({ share, testID }: { share: number; testID?: string }) {
  const fit = useFit();
  const percent = Math.round(Math.min(1, Math.max(0, share)) * 100);
  return (
    <View style={[styles.track, { height: 10 * fit, borderRadius: 6 * fit }]}>
      <View
        style={[styles.progress, { width: `${String(percent)}%`, borderRadius: 6 * fit }]}
        testID={testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  say: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
  },
  marked: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleText: {
    flexShrink: 1,
  },
  art: {
    overflow: 'hidden',
  },
  meter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  meterBar: {
    flex: 1,
  },
  figure: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600',
    textAlign: 'right',
  },
  line: {
    fontSize: 14,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
    minWidth: 0,
  },
  track: {
    overflow: 'hidden',
    backgroundColor: colours.surface,
    boxShadow: 'inset 0 1px 2px rgba(30, 42, 59, 0.08)',
  },
  progress: {
    height: '100%',
    backgroundColor: meaningColours.good.mark,
  },
});
