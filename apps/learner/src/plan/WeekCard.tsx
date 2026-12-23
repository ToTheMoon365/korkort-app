// Din vecka on Din plan (C39, SWR-APP-198 to SWR-APP-200), as weekCard in
// plan.js draws it: the time of the 7 days as one large number, with the
// dates and the minutes of a day; a bar for each day, today last, made of the
// parts where the learner studied, each in its part's colour from light at
// the top to deep at the foot, with a fine white gap between two parts and a
// soft shadow; a day without study as a grey stub; today's minutes over its
// bar, moved toward the start as far as it must to stay clear of the words at
// the chart's end; the lines of every 30 minutes and the daily goal; and then where the
// time went, as one bar split by part and each part in words with its
// drawing and its minutes, the most first (SWR-APP-199). The arrows step 7
// days back to the week of the first day of study, and forward to the last 7
// days (SWR-APP-200); the bars, the lines and the goal move to the new week
// together, and stand still when the system reduces motion.
import type { StudyPart } from '@teoriproffs/core';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, Line, LinearGradient, Rect, Stop } from 'react-native-svg';

import { dayAndMonth, dayNumbers, weekdayAndDate, weekdayLetters } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { colours } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { mixColours, partColours, type PartColours } from '../home/parts';
import { useLanguage } from '../i18n/LanguageProvider';

import { dayOfNumber } from './planFacts';
import {
  barHeight,
  chartOf,
  mostFirst,
  stackedParts,
  type Week,
  type WeekChart,
  type WeekDay,
} from './week';

/** The door of Home whose colours and drawing each part of the study time has. */
const doorOf = {
  theory: 'book',
  signs: 'signs',
  practice: 'practice',
  exam: 'exam',
  simulator: 'sim',
} as const satisfies Record<StudyPart, keyof typeof partColours>;

/** The name of each part, as its door on Home has it. */
const nameKeys = {
  theory: 'home.parts.book',
  signs: 'home.parts.signs',
  practice: 'home.parts.practice',
  exam: 'home.parts.exam',
  simulator: 'home.parts.sim',
} as const satisfies Record<StudyPart, string>;

/** The short names of the weekdays under the bars, from Sunday as getUTCDay counts. */
const dayKeys = [
  'plan.week.day0',
  'plan.week.day1',
  'plan.week.day2',
  'plan.week.day3',
  'plan.week.day4',
  'plan.week.day5',
  'plan.week.day6',
] as const;

/** The colour of a part at the top of its bar and at its foot. */
const tops = (part: StudyPart) => mixColours(partColours[doorOf[part]].line, '#ffffff', 0.12);
const feet = (part: StudyPart) => {
  const colour: PartColours = partColours[doorOf[part]];
  return mixColours(colour.line, colour.ink, 0.32);
};

/** The width of a bar, in dp. */
const barWidth = 24;
/** How far over the foot of the chart the bars stand, in dp. */
const lift = 2;
/** The bars, the lines and the goal move to another week as a sheet rises: fast, then settling. */
const move = { duration: 320, easing: Easing.bezier(0.32, 0.72, 0, 1) } as const;
/** From this text size on, the days under the bars are their first letters, so that they keep apart. */
const letterScale = 1.5;

export function WeekCard({
  week,
  goal,
  today,
  goalColour,
  onStep,
}: {
  week: Week;
  /** The daily goal in minutes, or none on the test day. */
  goal: number | undefined;
  today: number;
  /** The plan's green, in which the goal stands. */
  goalColour: string;
  /** Steps Din vecka back by 1 week, or forward by -1. */
  onStep: (weeks: 1 | -1) => void;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const textScale = Math.min(2, Math.max(1, fontScale));
  // The room at the end of the chart for the minutes of its lines and the goal.
  const gutter = (14 + 34 * textScale) * fit;
  const chart = chartOf(week, goal);
  const spoken = useSpokenTime();
  const shown = useShownTime();
  const fromDay = dayOfNumber(week.from);
  const toDay = dayOfNumber(week.to);
  const range =
    fromDay.slice(0, 7) === toDay.slice(0, 7)
      ? t('plan.week.datesInMonth', {
          from: dayNumbers(language)(fromDay),
          to: dayAndMonth(toDay, language),
        })
      : t('plan.week.dates', {
          from: dayAndMonth(fromDay, language),
          to: dayAndMonth(toDay, language),
        });
  const studied = week.total > 0;
  const line = studied ? `${range} · ${t('plan.week.mean', { minutes: week.mean })}` : range;
  const summary = [
    spoken(week.total),
    range,
    studied ? t('plan.week.meanSpoken', { time: spoken(week.mean) }) : undefined,
  ]
    .filter((part): part is string => part !== undefined)
    .join(t('plan.week.separator'));
  // Before the first study, the card says what it will show.
  const first = !studied && !week.back && !week.forward;

  return (
    <View
      style={[
        styles.card,
        {
          marginTop: 12 * fit,
          borderRadius: 24 * fit,
          paddingTop: 16 * fit,
          paddingHorizontal: 16 * fit,
          paddingBottom: 14 * fit,
        },
      ]}
      testID="plan-week"
    >
      <View
        style={[styles.head, { minHeight: 44 * fit, marginTop: -10 * fit, marginEnd: -4 * fit }]}
      >
        <AppText style={styles.title} accessibilityRole="header">
          {t('plan.week.title')}
        </AppText>
        <View style={styles.arrows}>
          <Arrow
            kind="back"
            enabled={week.back}
            onPress={() => {
              onStep(1);
            }}
          />
          <Arrow
            kind="forward"
            enabled={week.forward}
            onPress={() => {
              onStep(-1);
            }}
          />
        </View>
      </View>
      <View accessible accessibilityLabel={summary} testID="plan-week-total">
        <BigTime minutes={week.total} />
        <AppText style={styles.line}>{line}</AppText>
      </View>
      <Plot
        week={week}
        goal={goal}
        today={today}
        goalColour={goalColour}
        gutter={gutter}
        chart={chart}
        textScale={textScale}
      />
      <DayLabels week={week} today={today} gutter={gutter} letters={fontScale >= letterScale} />
      {studied ? (
        <>
          <View
            style={[
              styles.split,
              { gap: 2 * fit, height: 10 * fit, borderRadius: 5 * fit, marginTop: 18 * fit },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {week.byPart.map(({ part, minutes }) => (
              <View
                key={part}
                style={[
                  styles.splitPart,
                  { flex: minutes, minWidth: 4 * fit, backgroundColor: feet(part) },
                ]}
              >
                <Fill top={tops(part)} foot={feet(part)} />
              </View>
            ))}
          </View>
          <View style={{ marginTop: 6 * fit }}>
            {week.byPart.map(({ part, minutes }, index) => (
              <View
                key={part}
                style={[
                  styles.partRow,
                  { minHeight: 42 * fit, gap: 12 * fit, paddingVertical: 4 * fit },
                  index > 0 && styles.partLine,
                ]}
                accessible
                accessibilityLabel={`${t(nameKeys[part])}${t('plan.week.separator')}${spoken(minutes)}`}
                testID={`plan-week-${part}`}
              >
                <View
                  style={[
                    styles.partArt,
                    { width: 30 * fit, height: 30 * fit, borderRadius: 9 * fit },
                  ]}
                >
                  <PartDrawing part={doorOf[part]} size={30 * fit} />
                </View>
                <AppText style={styles.partName}>{t(nameKeys[part])}</AppText>
                <AppText style={styles.partMinutes}>{shown(minutes)}</AppText>
              </View>
            ))}
          </View>
        </>
      ) : first ? (
        <AppText style={[styles.empty, { marginTop: 16 * fit, paddingTop: 12 * fit }]}>
          {t('plan.week.empty')}
        </AppText>
      ) : null}
    </View>
  );
}

/** A time as a screen reader says it, such as 1 timme och 10 minuter. */
function useSpokenTime(): (minutes: number) => string {
  const { t } = useTranslation();
  return (minutes) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const inMinutes = t('plan.week.spokenMinutes', { count: rest });
    if (hours === 0) return inMinutes;
    const inHours = t('plan.week.spokenHours', { count: hours });
    return rest === 0 ? inHours : t('plan.week.spokenBoth', { hours: inHours, minutes: inMinutes });
  };
}

/** A time as the card writes it, such as 1 h 10 min. */
function useShownTime(): (minutes: number) => string {
  const { t } = useTranslation();
  return (minutes) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return t('plan.week.minutes', { minutes: rest });
    return rest === 0
      ? t('plan.week.hours', { hours })
      : t('plan.week.hoursMinutes', { hours, minutes: rest });
  };
}

/** The time of the 7 days as one large number, its units small beside it, such as 2 h 47 min. */
function BigTime({ minutes }: { minutes: number }) {
  const { t } = useTranslation();
  const fit = useFit();
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const unit = (key: 'plan.week.hourUnit' | 'plan.week.minuteUnit') => (
    <AppText style={styles.unit}>{`\u2009${t(key)}`}</AppText>
  );
  return (
    <AppText style={[styles.total, { marginTop: 2 * fit }]} testID="plan-week-time">
      {hours > 0 ? (
        <>
          <AppText style={styles.digits}>{String(hours)}</AppText>
          {unit('plan.week.hourUnit')}
        </>
      ) : null}
      {hours > 0 && rest > 0 ? ' ' : null}
      {hours === 0 || rest > 0 ? (
        <>
          <AppText style={styles.digits}>{String(rest)}</AppText>
          {unit('plan.week.minuteUnit')}
        </>
      ) : null}
    </AppText>
  );
}

/** A round arrow that steps Din vecka 7 days back or forward, off at the end of the way. */
function Arrow({
  kind,
  enabled,
  onPress,
}: {
  kind: 'back' | 'forward';
  enabled: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(kind === 'back' ? 'plan.week.back' : 'plan.week.forward')}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={onPress}
      style={[styles.arrow, { width: 44 * fit, height: 44 * fit }]}
      testID={`plan-week-${kind}`}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.circle,
            { width: 36 * fit, height: 36 * fit, borderRadius: 18 * fit },
            pressed && styles.pressed,
            !enabled && styles.off,
          ]}
        >
          <Icon
            icon={kind === 'back' ? ChevronLeft : ChevronRight}
            directional
            size={20}
            strokeWidth={2.4}
          />
        </View>
      )}
    </Pressable>
  );
}

/** A value that moves to `target` with the chart, or stands there at once when the system reduces motion. */
function useMoving(target: number): SharedValue<number> {
  const reduce = useReducedMotion();
  const value = useSharedValue(target);
  useEffect(() => {
    value.set(reduce ? target : withTiming(target, move));
  }, [reduce, target, value]);
  return value;
}

/** The chart: the lines of the minutes, the goal, the bars of the days and today's minutes. */
function Plot({
  week,
  goal,
  today,
  goalColour,
  gutter,
  chart,
  textScale,
}: {
  week: Week;
  goal: number | undefined;
  today: number;
  goalColour: string;
  gutter: number;
  chart: WeekChart;
  textScale: number;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const spoken = useSpokenTime();
  const height = useMoving(chart.height * fit);
  const scale = useMoving(chart.scale * fit);
  const plotStyle = useAnimatedStyle(() => ({ height: height.get() }));
  // A line's minutes stay off when they would touch the goal's word.
  const near = (minutes: number) =>
    goal !== undefined && Math.abs((minutes - goal) * chart.scale) < 18 * textScale;
  const labelWidth = 34 * textScale * fit;
  // The width of the bars together, from which today's bubble knows its room.
  const [barsWidth, setBarsWidth] = useState(0);
  // How far today's bubble may reach from the middle of its bar toward the end:
  // half the bar's column and the gap before the words at the end, but 4 dp.
  const bubbleRoom =
    barsWidth === 0 ? undefined : barsWidth / Math.max(1, week.days.length) / 2 + 10 * fit;

  function barLabel(day: WeekDay): string {
    const name =
      day.day === today ? t('plan.week.today') : weekdayAndDate(dayOfNumber(day.day), language);
    const time = spoken(Math.round(day.total));
    const parts = mostFirst(stackedParts.map((part) => ({ part, minutes: day.parts[part] })));
    return parts.length === 0
      ? t('plan.week.bar', { day: name, time })
      : t('plan.week.barParts', {
          day: name,
          time,
          parts: parts
            .map(({ part, minutes }) =>
              t('plan.week.part', { part: t(nameKeys[part]), time: spoken(minutes) }),
            )
            .join(t('plan.week.separator')),
        });
  }

  return (
    <Animated.View style={[styles.plot, { marginTop: 14 * fit }, plotStyle]}>
      {/* What the chart shows as the page opens stands there at once; only another week fades in. */}
      <LayoutAnimationConfig skipEntering>
        <View
          style={StyleSheet.absoluteFill}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {chart.lines.map((minutes) => (
            <GridLine key={minutes} minutes={minutes} scale={scale} end={gutter} />
          ))}
          <View style={[styles.base, { end: gutter, bottom: (lift - 0.5) * fit }]} />
          {goal === undefined ? null : (
            <GoalLine goal={goal} scale={scale} end={gutter - 6 * fit} colour={goalColour} />
          )}
          {chart.lines.map((minutes) => (
            <Tick
              key={minutes}
              minutes={minutes}
              scale={scale}
              width={labelWidth}
              visible={!near(minutes)}
            >
              <AppText style={styles.tick}>{String(minutes)}</AppText>
            </Tick>
          ))}
          {goal === undefined ? null : (
            <Tick minutes={goal} scale={scale} width={labelWidth} visible>
              <AppText style={[styles.tick, styles.goalWord, { color: goalColour }]}>
                {t('plan.week.goal')}
              </AppText>
            </Tick>
          )}
        </View>
        <View
          style={[styles.bars, { end: gutter, bottom: lift * fit }]}
          testID="plan-week-bars"
          onLayout={(event) => {
            const { width } = event.nativeEvent.layout;
            setBarsWidth((known) => (known === width ? known : width));
          }}
        >
          {week.days.map((day, index) => {
            const bar = chart.bars[index] ?? chart.bars[0];
            const minutesToday = day.day === today ? Math.round(day.total) : 0;
            return (
              <View
                key={index}
                style={styles.column}
                accessible
                accessibilityLabel={barLabel(day)}
                testID={`plan-week-day-${String(index)}`}
              >
                <View
                  style={[
                    styles.stub,
                    { width: barWidth * fit, height: 6 * fit, borderRadius: 3 * fit },
                  ]}
                />
                {minutesToday > 0 ? (
                  <Bubble
                    text={t('plan.week.minutes', { minutes: minutesToday })}
                    room={bubbleRoom}
                  />
                ) : null}
                {bar === undefined ? null : <Bar bar={bar} />}
              </View>
            );
          })}
        </View>
      </LayoutAnimationConfig>
    </Animated.View>
  );
}

/** A line across the chart at a number of minutes, which moves with the chart's scale. */
function GridLine({
  minutes,
  scale,
  end,
}: {
  minutes: number;
  scale: SharedValue<number>;
  end: number;
}) {
  const fit = useFit();
  const style = useAnimatedStyle(() => ({ bottom: lift * fit + minutes * scale.get() }));
  return (
    <Animated.View
      entering={FadeIn.duration(move.duration)}
      exiting={FadeOut.duration(move.duration)}
      style={[styles.grid, { end }, style]}
    />
  );
}

/** The daily goal as a dashed line in the plan's green, a little longer than the others. */
function GoalLine({
  goal,
  scale,
  end,
  colour,
}: {
  goal: number;
  scale: SharedValue<number>;
  end: number;
  colour: string;
}) {
  const fit = useFit();
  const style = useAnimatedStyle(() => ({ bottom: lift * fit + goal * scale.get() }));
  return (
    <Animated.View style={[styles.mark, { start: 0, end }, style]} testID="plan-week-goal">
      <Svg width="100%" height={2 * fit}>
        <Line
          x1="0"
          y1={fit}
          x2="100%"
          y2={fit}
          stroke={colour}
          strokeOpacity={0.75}
          strokeWidth={1.5 * fit}
          strokeDasharray={`${String(4 * fit)} ${String(4 * fit)}`}
        />
      </Svg>
    </Animated.View>
  );
}

/** A word at the end of the chart, centred on its line: the minutes of a line, or the goal. */
function Tick({
  minutes,
  scale,
  width,
  visible,
  children,
}: {
  minutes: number;
  scale: SharedValue<number>;
  width: number;
  visible: boolean;
  children: ReactNode;
}) {
  const fit = useFit();
  const shown = useMoving(visible ? 1 : 0);
  const style = useAnimatedStyle(() => ({
    bottom: lift * fit + minutes * scale.get(),
    opacity: shown.get(),
  }));
  return (
    <Animated.View
      entering={FadeIn.duration(move.duration)}
      exiting={FadeOut.duration(move.duration)}
      style={[styles.mark, { end: 0, width }, style]}
    >
      {children}
    </Animated.View>
  );
}

/** A day's bar: its parts from the foot up, in the parts' colours, rounded at both ends. */
function Bar({ bar }: { bar: Record<StudyPart, number> }) {
  const fit = useFit();
  const shown = stackedParts.filter((part) => bar[part] > 0);
  const [lowest] = shown;
  return (
    <View style={[styles.barShadow, { width: barWidth * fit, borderRadius: (barWidth / 2) * fit }]}>
      <View style={[styles.barClip, { borderRadius: (barWidth / 2) * fit }]}>
        {[...stackedParts].reverse().map((part) => (
          <Piece key={part} part={part} height={bar[part]} cut={bar[part] > 0 && part !== lowest} />
        ))}
        {barHeight(bar) > 0 ? <Sheen /> : null}
      </View>
    </View>
  );
}

/** A part of a bar, whose height moves to the new week's, with a white gap above the part under it. */
function Piece({ part, height, cut }: { part: StudyPart; height: number; cut: boolean }) {
  const fit = useFit();
  const shown = useMoving(height * fit);
  const style = useAnimatedStyle(() => ({ height: shown.get() }));
  return (
    <Animated.View style={[styles.piece, { backgroundColor: feet(part) }, style]}>
      {height > 0 ? <Fill top={tops(part)} foot={feet(part)} /> : null}
      {cut ? <View style={[styles.cut, { height: 2 * fit }]} /> : null}
    </Animated.View>
  );
}

/** A colour from light at the top to deep at the foot, filling its view. */
function Fill({ top, foot }: { top: string; foot: string }) {
  const id = `wk${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={foot} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** The light along the left side of a bar, which makes it round. */
function Sheen() {
  const id = `sh${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.32} />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * Today's minutes in a dark bubble over its bar. The bubble stands in the
 * middle over the bar, and moves toward the start as far as it must so that
 * it reaches no further than `room` toward the end, where the minutes of the
 * lines and the goal's word stand; its pointer stays over the bar.
 */
function Bubble({ text, room }: { text: string; room: number | undefined }) {
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const { direction } = useLanguage();
  const [width, setWidth] = useState(0);
  const shift = room === undefined ? 0 : Math.max(0, width / 2 - room);
  return (
    <Animated.View
      entering={FadeIn.duration(move.duration)}
      exiting={FadeOut.duration(move.duration)}
      style={[
        styles.bubbleSlot,
        { width: 96 * Math.min(2, Math.max(1, fontScale)) * fit, marginBottom: 6 * fit },
      ]}
      testID="plan-week-today"
    >
      <View
        style={[
          styles.bubble,
          {
            minHeight: 24 * fit,
            borderRadius: 12 * fit,
            paddingHorizontal: 9 * fit,
            // Always a transform: React Native fails on one that turns undefined.
            transform: [{ translateX: shift === 0 ? 0 : direction === 'rtl' ? shift : -shift }],
          },
        ]}
        onLayout={(event) => {
          const next = event.nativeEvent.layout.width;
          setWidth((known) => (known === next ? known : next));
        }}
        testID="plan-week-bubble"
      >
        <AppText style={styles.bubbleText} numberOfLines={1}>
          {text}
        </AppText>
      </View>
      <View
        style={[
          styles.pointer,
          { borderLeftWidth: 4 * fit, borderRightWidth: 4 * fit, borderTopWidth: 4 * fit },
        ]}
      />
    </Animated.View>
  );
}

/** The days under the bars, with today as a dark tag; at a large text size, their first letters. */
function DayLabels({
  week,
  today,
  gutter,
  letters,
}: {
  week: Week;
  today: number;
  gutter: number;
  letters: boolean;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const fit = useFit();
  const { fontScale } = useWindowDimensions();
  const firstLetters = weekdayLetters(language);
  return (
    <View
      style={[styles.labels, { marginEnd: gutter, marginTop: 8 * fit }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {week.days.map(({ day }) => {
        const weekday = new Date(day * 86_400_000).getUTCDay();
        const now = day === today;
        const text = letters
          ? (firstLetters[(weekday + 6) % 7] ?? '')
          : now
            ? t('plan.week.today')
            : t(dayKeys[weekday] ?? 'plan.week.day0');
        return (
          <View key={day} style={styles.labelColumn}>
            <View style={[styles.labelSlot, { width: 96 * Math.min(2, fontScale) * fit }]}>
              <View
                style={[
                  styles.dayLabel,
                  { minHeight: 24 * fit, borderRadius: 12 * fit, paddingHorizontal: 8 * fit },
                  now && styles.todayLabel,
                ]}
              >
                <AppText style={[styles.dayText, now && styles.todayText]} numberOfLines={1}>
                  {text}
                </AppText>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.05), 0 8px 22px rgba(30, 42, 59, 0.07)',
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    flexShrink: 1,
    fontSize: 17,
    fontWeight: '600',
    color: colours.text,
  },
  arrows: {
    flexDirection: 'row',
  },
  arrow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3efe8',
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  off: {
    opacity: 0.35,
  },
  total: {
    fontSize: 32,
    lineHeight: 38,
    color: colours.text,
  },
  digits: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '600',
    letterSpacing: -0.5,
    color: colours.text,
  },
  unit: {
    fontSize: 17,
    lineHeight: 38,
    fontWeight: '600',
    color: colours.mutedText,
  },
  line: {
    fontSize: 14,
    lineHeight: 20,
    color: colours.mutedText,
  },
  plot: {
    position: 'relative',
  },
  grid: {
    position: 'absolute',
    start: 0,
    height: 1,
    backgroundColor: '#f0ebe3',
  },
  base: {
    position: 'absolute',
    start: 0,
    height: 1,
    backgroundColor: '#e3dccf',
  },
  mark: {
    position: 'absolute',
    height: 0,
    justifyContent: 'center',
  },
  tick: {
    fontSize: 12,
    lineHeight: 18,
    color: colours.mutedText,
  },
  goalWord: {
    fontWeight: '600',
  },
  bars: {
    position: 'absolute',
    start: 0,
    top: 0,
    flexDirection: 'row',
  },
  column: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  stub: {
    position: 'absolute',
    bottom: 0,
    backgroundColor: '#ece6dc',
  },
  barShadow: {
    boxShadow: '0.6px 2px 4px rgba(30, 42, 59, 0.14)',
  },
  barClip: {
    overflow: 'hidden',
  },
  piece: {
    overflow: 'hidden',
  },
  cut: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
  },
  bubbleSlot: {
    alignItems: 'center',
  },
  bubble: {
    justifyContent: 'center',
    backgroundColor: colours.text,
    boxShadow: '0 2px 6px rgba(30, 42, 59, 0.18)',
  },
  bubbleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
  pointer: {
    width: 0,
    height: 0,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colours.text,
  },
  labels: {
    flexDirection: 'row',
  },
  labelColumn: {
    flex: 1,
    alignItems: 'center',
  },
  labelSlot: {
    alignItems: 'center',
  },
  dayLabel: {
    justifyContent: 'center',
  },
  todayLabel: {
    backgroundColor: colours.text,
  },
  dayText: {
    fontSize: 13,
    color: colours.mutedText,
  },
  todayText: {
    fontWeight: '600',
    color: '#ffffff',
  },
  split: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  splitPart: {
    overflow: 'hidden',
  },
  partRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  partLine: {
    borderTopWidth: 1,
    borderTopColor: '#f1ece4',
  },
  partArt: {
    overflow: 'hidden',
  },
  partName: {
    flex: 1,
    fontSize: 15,
    color: colours.text,
  },
  partMinutes: {
    fontSize: 15,
    fontWeight: '600',
    color: colours.text,
  },
  empty: {
    borderTopWidth: 1,
    borderTopColor: '#eee8de',
    fontSize: 15,
    color: colours.text,
  },
});
