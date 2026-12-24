// The road of the plan on Din plan (SWR-APP-165, D-166), drawn as Home draws
// the road of Din plan (plan.js in docs/06-ux/mockups/src/home): asphalt in a
// light black ahead of the car, green behind it where the moments understood
// and the gaps are counted, the car at the moment of now in a white card
// outlined in the app's blue, the next moments with their test areas, how
// many follow, and the finish line with the flag at the test. The drawing
// follows the rows as they are laid out, so that the road, its stops and the
// car keep one centre line at any text size. A tap on a moment that is not
// understood opens its sheet (C43, SWR-APP-206).
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Rect, Stop } from 'react-native-svg';

import { LockMark } from '../book/StateSymbol';
import { dayAndMonth } from '../dates';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours, minTouchSize } from '../design/tokens';
import { Car, sky } from '../home/PartDrawing';
import { mixColours, type PartColours } from '../home/parts';
import { Flag as FinishFlag, Road, roadColours } from '../home/road';
import { useLanguage } from '../i18n/LanguageProvider';

import { Flag, meaningOfState } from './Flag';
import { dayOfNumber, type PlanFacts } from './planFacts';
import type { RoadMoment, RoadView } from './planView';
import { useStepText } from './stepText';

/** The least height of each row, as the approved drawing has them. */
const rowHeights = { behind: 60, now: 104, next: 50, more: 36, finish: 62 } as const;
/** The centre line of the road from the card's start edge, and the column of the road before the words. */
const roadX = 31;
const roadColumn = 70;
/** The squares of the finish line, as wide as the road with its edges. */
const finishWidth = 26.2;
const square = 2.2;

export function RoadCard({
  road,
  facts,
  green,
  examQuestions,
  areaName,
  onOpen,
}: {
  road: RoadView;
  facts: PlanFacts;
  /** The plan's green, which deepens with the plan. */
  green: PartColours;
  examQuestions: number;
  /** The name of a test area in the learner's language. */
  areaName: (area: string) => string;
  /** Opens the sheet of a moment that is not understood. */
  onOpen: (moment: RoadMoment) => void;
}) {
  const { t } = useTranslation();
  const { language, direction } = useLanguage();
  const fit = useFit();
  const id = `road${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  const words = useStepText(facts, examQuestions);
  const [size, setSize] = useState({ width: 0, height: 0 });
  // The middle of each row, from the card's top, as it is laid out.
  const [mids, setMids] = useState<Readonly<Record<string, number>>>({});
  const measure = (key: string) => (event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    const mid = y + height / 2;
    setMids((known) => (known[key] === mid ? known : { ...known, [key]: mid }));
  };

  const behind = road.understood + road.partly + road.not > 0;
  const keys = [
    ...(behind ? ['behind'] : []),
    ...(road.now === undefined ? [] : ['now']),
    ...road.ahead.map((_, index) => `next${String(index)}`),
    ...(road.more > 0 ? ['more'] : []),
    'finish',
  ];
  const ready = size.width > 0 && keys.every((key) => mids[key] !== undefined);
  const date = (day: number) => dayAndMonth(dayOfNumber(day), language);
  const finish =
    road.test === undefined
      ? t('plan.road.test')
      : t('plan.title.date', { date: date(road.test.day) });
  const finishLine =
    road.test === undefined
      ? t('plan.road.noDate')
      : road.test.daysLeft === 0
        ? t('plan.road.today')
        : road.test.trainingFrom === undefined
          ? t('plan.road.daysLeft', { count: road.test.daysLeft })
          : t('plan.road.trainingFrom', { date: date(road.test.trainingFrom) });
  const gaps = [
    {
      state: 'partly understood' as const,
      count: road.partly,
      key: 'plan.session.partlyCount' as const,
    },
    { state: 'not understood' as const, count: road.not, key: 'plan.session.notCount' as const },
  ]
    .filter((gap) => gap.count > 0)
    .map((gap) => ({ state: gap.state, text: t(gap.key, { count: gap.count }) }));
  const behindText = t('plan.road.behind', { count: road.understood });
  const row = (kind: keyof typeof rowHeights) => ({
    minHeight: rowHeights[kind] * fit,
    // A name of two lines keeps the air that the drawing gives a name of one.
    paddingVertical: 4 * fit,
    paddingStart: roadColumn * fit,
    paddingEnd: 14 * fit,
  });
  const nameOf = (moment: RoadMoment) => words.planned(moment.step, moment.minutes).name;

  return (
    <View testID="plan-road">
      <View
        style={[styles.head, { gap: 12 * fit, marginTop: 24 * fit, paddingHorizontal: 2 * fit }]}
      >
        <AppText accessibilityRole="header" style={styles.title}>
          {t('plan.road.title')}
        </AppText>
        <AppText style={styles.count} testID="plan-road-count">
          {t('plan.road.understood', { count: road.understood, total: road.total })}
        </AppText>
      </View>
      <View
        style={[
          styles.card,
          {
            borderRadius: 24 * fit,
            marginTop: 10 * fit,
            paddingVertical: 8 * fit,
            backgroundColor: mixColours(green.tint, '#ffffff', 0.3),
          },
        ]}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setSize((known) =>
            known.width === width && known.height === height ? known : { width, height },
          );
        }}
      >
        {ready ? (
          <RoadDrawing
            id={id}
            width={size.width / fit}
            height={size.height / fit}
            fit={fit}
            green={green}
            rtl={direction === 'rtl'}
            mid={(key) => (mids[key] ?? 0) / fit}
            behind={behind}
            now={road.now !== undefined}
            next={road.ahead.length}
          />
        ) : null}
        {behind ? (
          <View
            style={[styles.row, row('behind')]}
            onLayout={measure('behind')}
            accessible
            accessibilityLabel={[behindText, ...gaps.map((gap) => gap.text)].join(', ')}
            testID="plan-road-behind"
          >
            <View style={styles.texts}>
              <AppText style={[styles.name, styles.bold]}>{behindText}</AppText>
              {gaps.length === 0 ? null : (
                <View style={[styles.chips, { gap: 6 * fit, marginTop: 5 * fit }]}>
                  {gaps.map((gap) => (
                    <Flag
                      key={gap.state}
                      meaning={meaningOfState[gap.state]}
                      text={gap.text}
                      state={gap.state}
                    />
                  ))}
                </View>
              )}
            </View>
          </View>
        ) : null}
        {road.now === undefined ? null : (
          <View style={[styles.row, row('now')]} onLayout={measure('now')}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                road.now.locked
                  ? t('access.lockedWholeWay', { name: nameOf(road.now) })
                  : [
                      t('plan.session.now'),
                      nameOf(road.now),
                      areaName(road.now.testArea),
                      t('plan.session.minutes', { minutes: road.now.minutes }),
                    ].join(', ')
              }
              accessibilityHint={road.now.locked ? undefined : t('plan.sheet.hintStep')}
              onPress={() => {
                if (road.now !== undefined) onOpen(road.now);
              }}
              style={({ pressed }) => [
                styles.nowCard,
                {
                  minHeight: minTouchSize * fit,
                  paddingVertical: 10 * fit,
                  paddingHorizontal: 14 * fit,
                  borderRadius: 16 * fit,
                },
                pressed && styles.nowPressed,
              ]}
              testID="plan-road-now"
            >
              <View style={[styles.nowHead, { gap: 12 * fit }]}>
                <AppText style={styles.nowLabel}>{t('plan.session.now')}</AppText>
                {road.now.locked ? (
                  <LockMark size={22} />
                ) : (
                  <AppText style={styles.minutes}>
                    {t('plan.session.minutes', { minutes: road.now.minutes })}
                  </AppText>
                )}
              </View>
              <AppText style={[styles.nowName, { marginTop: 2 * fit }]}>{nameOf(road.now)}</AppText>
              <AppText style={styles.area}>{areaName(road.now.testArea)}</AppText>
            </Pressable>
          </View>
        )}
        {road.ahead.map((moment, index) => (
          <Pressable
            key={moment.step.moment}
            accessibilityRole="button"
            accessibilityLabel={
              moment.locked
                ? t('access.lockedWholeWay', { name: nameOf(moment) })
                : `${nameOf(moment)}, ${areaName(moment.testArea)}`
            }
            accessibilityHint={moment.locked ? undefined : t('plan.sheet.hintStep')}
            onPress={() => {
              onOpen(moment);
            }}
            onLayout={measure(`next${String(index)}`)}
            style={[styles.row, row('next')]}
            testID={`plan-road-next-${String(index)}`}
          >
            {({ pressed }) => (
              <>
                {/* The ground of a press stands behind the words, clear of the road. */}
                <PressGround pressed={pressed} start={roadColumn - 10} end={8} radius={12} onTint />
                <View style={styles.texts}>
                  <AppText style={styles.name}>{nameOf(moment)}</AppText>
                  <AppText style={styles.area}>{areaName(moment.testArea)}</AppText>
                </View>
                {moment.locked ? <LockMark /> : null}
              </>
            )}
          </Pressable>
        ))}
        {road.more === 0 ? null : (
          <View
            style={[styles.row, row('more')]}
            onLayout={measure('more')}
            accessible
            testID="plan-road-more"
          >
            <AppText style={styles.more}>{t('plan.road.more', { count: road.more })}</AppText>
          </View>
        )}
        <View
          style={[styles.row, row('finish')]}
          onLayout={measure('finish')}
          accessible
          accessibilityLabel={`${finish}, ${finishLine}`}
          testID="plan-road-finish"
        >
          <View style={styles.texts}>
            <AppText style={[styles.name, styles.bold]}>{finish}</AppText>
            <AppText style={styles.area}>{finishLine}</AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * The road, its stops, the car and the finish in the units of the approved
 * drawing, which the card's size and `fit` scale. `mid` gives the middle of a
 * row in those units.
 */
function RoadDrawing({
  id,
  width,
  height,
  fit,
  green,
  rtl,
  mid,
  behind,
  now,
  next,
}: {
  id: string;
  width: number;
  height: number;
  fit: number;
  green: PartColours;
  rtl: boolean;
  mid: (key: string) => number;
  behind: boolean;
  now: boolean;
  next: number;
}) {
  const end = mid('finish') + 6;
  const top = -20;
  const length = end - top;
  const curve = [
    [roadX, top],
    [roadX, top + length / 3],
    [roadX, top + (2 * length) / 3],
    [roadX, end],
  ] as const;
  const nowY = now ? mid('now') : top;
  const left = roadX - finishWidth / 2;
  const squares = [];
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column * square < finishWidth; column += 1) {
      if ((row + column) % 2 === 0) {
        squares.push(
          <Rect
            key={`${String(row)}-${String(column)}`}
            transform={`translate(${String(left + column * square)} ${String(end - 8.8 + row * square)})`}
            width={Math.min(square, finishWidth - column * square)}
            height={square}
            fill={roadColours.flag}
          />,
        );
      }
    }
  }
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width={width * fit}
      height={height * fit}
      viewBox={`0 0 ${String(width)} ${String(height)}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <LinearGradient id={`${id}bg`} x1="0.41" y1="0" x2="0.59" y2="1">
          <Stop offset="0" stopColor={mixColours(green.tint, '#ffffff', 0.3)} />
          <Stop offset="1" stopColor={mixColours(green.tint, green.pill, 0.5)} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${id}bg)`} />
      {/* The road runs on the start side, so right to left it stands on the right. */}
      <G transform={rtl ? `translate(${String(width)} 0) scale(-1 1)` : undefined}>
        <Road
          id={id}
          curve={curve}
          at={(nowY - top) / length}
          driven={behind && now}
          edge={26.2}
          inner={21.8}
          dash="6 6"
          dashWidth={1.5}
          shadow={[0.8, 2.4, 0.12]}
        />
        <G transform={`translate(${String(left)} ${String(end - 8.8)})`}>
          <Rect width={finishWidth} height={8.8} fill="#ffffff" />
        </G>
        {squares}
        <Rect
          transform={`translate(${String(left)} ${String(end - 8.8)})`}
          width={finishWidth}
          height={8.8}
          fill="none"
          stroke={roadColours.flag}
          strokeWidth={0.8}
        />
        <Ellipse cx={roadX + 19} cy={end + 1} rx={5} ry={1.6} fill="#1e2a3b" fillOpacity={0.2} />
        <FinishFlag
          id={id}
          x={roadX + 19}
          top={end - 28}
          bottom={end + 0.5}
          scale={0.92}
          square={square}
          pole={2}
        />
        {Array.from({ length: next }, (_, index) => (
          <Circle
            key={index}
            cx={roadX}
            cy={mid(`next${String(index)}`)}
            r={6.2}
            fill="#ffffff"
            stroke={roadColours.edge}
            strokeWidth={2.4}
          />
        ))}
        {behind ? (
          <Circle
            cx={roadX}
            cy={mid('behind')}
            r={7}
            fill="#ffffff"
            stroke={roadColours.greenEdge}
            strokeWidth={2.6}
          />
        ) : null}
        {now ? <Car x={roadX} y={nowY} angle={0} scale={1.02} colours={sky} /> : null}
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: colours.text,
  },
  count: {
    flexShrink: 1,
    fontSize: 14,
    color: colours.mutedText,
    textAlign: 'right',
  },
  card: {
    overflow: 'hidden',
    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.8), 0 1px 2px rgba(30, 42, 59, 0.04)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  texts: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    color: colours.text,
  },
  bold: {
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  area: {
    fontSize: 13,
    color: colours.mutedText,
  },
  more: {
    flex: 1,
    fontSize: 14,
    color: colours.text,
  },
  nowCard: {
    flex: 1,
    borderWidth: 2,
    borderColor: colours.accent,
    backgroundColor: colours.surface,
    boxShadow: '0 1px 2px rgba(30, 42, 59, 0.06), 0 6px 16px rgba(30, 42, 59, 0.08)',
  },
  nowPressed: {
    backgroundColor: colours.pressed,
  },
  nowHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  nowLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colours.accent,
  },
  minutes: {
    fontSize: 14,
    color: colours.mutedText,
  },
  nowName: {
    fontSize: 20,
    fontWeight: '600',
    color: colours.text,
  },
});
