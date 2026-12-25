// Today's session on Din plan (C41, SWR-APP-190), as sessionCard in plan.js
// draws it: the minutes of the day against the daily goal, as a number and as
// a line in the plan's green, and the steps, each with the drawing of the part
// where it is done, its name, what it holds, flagged where it is due, and its
// minutes. The step that Börja starts stands on the app's light blue with Nu
// over its minutes; a step done shows the state that its check gave, or Klart.
// From the second step done in a day, the steps done fold into one row, Gjort
// idag, which a tap opens and closes, as a chapter of Boken (D-169). A tap on
// a step opens it (D-170): a planned step its sheet, a moment done what its
// state means, and an exam done its review. Once the session is done it says
// so and names the next step for a learner who wants more; on the test day it
// holds the warm-up without the goal.
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { LockMark } from '../book/StateSymbol';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { Icon } from '../design/Icon';
import { Pressable } from '../design/Pressable';
import { PressGround } from '../design/PressGround';
import { colours } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { mixColours, type Part } from '../home/parts';

import { Flag, meaningOfState } from './Flag';
import type { PlanFacts } from './planFacts';
import { opensOnTap, type DoneFold, type SessionRow, type SessionView } from './planView';
import { useStepText, type StepText } from './stepText';

/** The green of the line of the day: light where it begins, and deeper at its end the further the plan has come. */
const lineStart = '#a6d9b5';
const lineEnd = '#1f8a45';
/** The line between two steps. */
const rowLine = '#eee8de';
/** The words that count the checks of the steps done that gave each state (D-169). */
const countKeys = {
  understood: 'plan.session.understoodCount',
  'partly understood': 'plan.session.partlyCount',
  'not understood': 'plan.session.notCount',
} as const satisfies Record<DoneFold['states'][number]['state'], string>;

export function SessionCard({
  session,
  facts,
  examQuestions,
  doneOpen,
  onToggleDone,
  onOpen,
}: {
  session: SessionView;
  facts: PlanFacts;
  /** The questions of an exam simulation. */
  examQuestions: number;
  /** Whether the row of the steps done is open (D-169). */
  doneOpen: boolean;
  onToggleDone: () => void;
  /** Opens a step on a tap (D-170): a planned step's sheet, a moment done or an exam done. */
  onOpen: (row: SessionRow) => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const words = useStepText(facts, examQuestions);

  const rowText = (row: SessionRow): StepText =>
    row.kind === 'done' ? words.done(row.done) : words.planned(row.step, row.minutes);
  const hintOf = (row: SessionRow) =>
    row.kind === 'planned'
      ? row.locked
        ? undefined
        : t('plan.sheet.hintStep')
      : row.done.kind === 'check'
        ? t('plan.sheet.hintCheck')
        : t('plan.sheet.hintExam');
  // The rows keep their places in the session in their test IDs, also while
  // the steps done are folded into one row.
  const rows = session.rows.map((row, index) => ({ row, index }));
  const doneRows = rows.filter(({ row }) => row.kind === 'done');
  const plannedRows = rows.filter(({ row }) => row.kind === 'planned');
  const fold = session.fold;
  const stepRow = ({ row, index }: { row: SessionRow; index: number }, line: boolean) => (
    <StepRow
      key={`${row.kind}-${String(index)}`}
      text={rowText(row)}
      state={isNow(row) ? 'now' : row.kind === 'done' ? 'done' : 'next'}
      locked={row.kind === 'planned' && row.locked}
      line={line}
      opens={
        opensOnTap(row)
          ? {
              hint: hintOf(row),
              onPress: () => {
                onOpen(row);
              },
            }
          : undefined
      }
      testID={`plan-step-${String(index)}`}
    />
  );
  const planned = session.rows.reduce(
    (sum, row) => sum + (row.kind === 'planned' ? row.minutes : 0),
    0,
  );
  const more = session.more === undefined ? undefined : words.planned(session.more.step, 0);

  return (
    <View
      style={[
        styles.card,
        {
          marginTop: 12 * fit,
          borderRadius: 24 * fit,
          paddingTop: 16 * fit,
          paddingHorizontal: 16 * fit,
          paddingBottom: 6 * fit,
        },
      ]}
      testID="plan-session"
    >
      <View style={[styles.head, { gap: 12 * fit }]}>
        <AppText style={styles.title} accessibilityRole="header">
          {t(session.finished ? 'plan.session.done' : 'plan.session.title')}
        </AppText>
        {session.testDay ? (
          <AppText style={styles.goal}>{t('plan.session.minutes', { minutes: planned })}</AppText>
        ) : (
          <AppText style={styles.goal} testID="plan-session-minutes">
            <AppText style={styles.studied}>{session.studied}</AppText>{' '}
            {t('plan.session.ofGoal', { goal: session.goal })}
          </AppText>
        )}
      </View>
      {session.testDay ? null : (
        <DayLine
          share={session.goal === 0 ? 0 : session.studied / session.goal}
          plan={facts.share}
        />
      )}
      <View style={{ marginTop: 6 * fit }}>
        {fold === undefined ? (
          doneRows.map((item, position) => stepRow(item, position > 0))
        ) : (
          <>
            <DoneRow fold={fold} open={doneOpen} onToggle={onToggleDone} />
            {doneOpen ? (
              <Animated.View entering={FadeIn.duration(180)}>
                {doneRows.map((item) => stepRow(item, true))}
              </Animated.View>
            ) : null}
          </>
        )}
        {plannedRows.map((item, position) =>
          stepRow(
            item,
            // The step of now stands on its own ground, with no line over it or under it.
            (position > 0 || doneRows.length > 0) &&
              !isNow(item.row) &&
              !isNow(plannedRows[position - 1]?.row),
          ),
        )}
      </View>
      {more === undefined || session.more === undefined ? null : (
        <View
          style={[styles.foot, { paddingTop: 10 * fit, paddingBottom: 8 * fit }]}
          accessible
          testID="plan-more"
        >
          <AppText style={styles.moreLabel}>{t('plan.session.more')}</AppText>
          <AppText style={styles.moreText}>
            <AppText style={styles.moreName}>{more.name}</AppText>
            {` · ${t('plan.session.minutes', { minutes: session.more.minutes })}`}
          </AppText>
        </View>
      )}
      {session.examTomorrow === undefined ? null : (
        <AppText style={[styles.note, { paddingTop: 10 * fit, paddingBottom: 8 * fit }]}>
          {t('plan.session.examTomorrow', { minutes: session.examTomorrow })}
        </AppText>
      )}
      {session.testDay ? (
        <AppText style={[styles.note, { paddingTop: 10 * fit, paddingBottom: 8 * fit }]}>
          {t('plan.session.bring')}
        </AppText>
      ) : null}
    </View>
  );
}

/** Whether a row is the step that Börja starts. */
function isNow(row: SessionRow | undefined): boolean {
  return row?.kind === 'planned' && row.first;
}

/** The minutes of the day against the goal, as a line in the plan's green that deepens with the plan. */
function DayLine({ share, plan }: { share: number; plan: number }) {
  const fit = useFit();
  const id = `day${useId().replace(/[^a-zA-Z0-9]/gu, '')}`;
  const [width, setWidth] = useState(0);
  const filled = Math.min(1, Math.max(0, share)) * width;
  return (
    <View
      style={[styles.track, { height: 8 * fit, borderRadius: 4 * fit, marginTop: 10 * fit }]}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
      }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="plan-day-line"
    >
      {filled > 0 ? (
        <Svg width={filled} height={8 * fit} style={styles.fill}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={lineStart} />
              <Stop offset="1" stopColor={mixColours(lineStart, lineEnd, plan)} />
            </LinearGradient>
          </Defs>
          <Rect width={filled} height={8 * fit} rx={4 * fit} fill={`url(#${id})`} />
        </Svg>
      ) : null}
    </View>
  );
}

/** The steps done today as one row, Gjort idag, which a tap opens and closes (D-169, SWR-APP-205). */
function DoneRow({
  fold,
  open,
  onToggle,
}: {
  fold: DoneFold;
  open: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const name = t('plan.session.doneToday');
  const steps = t('plan.session.steps', { count: fold.count });
  const flags = fold.states.map(({ state, count }) => ({
    state,
    text: t(countKeys[state], { count }),
  }));
  // The chevron turns as a chapter's does in Boken.
  const chevron = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(open ? '180deg' : '0deg', { duration: 200 }) }],
  }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={[name, steps, ...flags.map((flag) => flag.text)].join(', ')}
      onPress={onToggle}
      style={[styles.row, { minHeight: 66 * fit, gap: 12 * fit, paddingVertical: 10 * fit }]}
      testID="plan-done"
    >
      {({ pressed }) => (
        <>
          {/* The ground of a press reaches past the row's drawing and chevron, as the step of now does. */}
          <PressGround pressed={pressed} start={-8} end={-8} top={3} bottom={3} />
          <DoneStack front={fold.front} back={fold.back} />
          <View style={styles.texts}>
            <AppText style={[styles.name, styles.doneName]}>
              {name}
              <AppText style={styles.stepCount}>{` · ${steps}`}</AppText>
            </AppText>
            {flags.length === 0 ? null : (
              <View style={[styles.kind, { gap: 6 * fit, marginTop: 2 * fit }]}>
                {flags.map((flag) => (
                  <Flag
                    key={flag.state}
                    meaning={meaningOfState[flag.state]}
                    text={flag.text}
                    state={flag.state}
                  />
                ))}
              </View>
            )}
          </View>
          <Animated.View style={chevron}>
            <Icon icon={ChevronDown} colour={colours.mutedText} size={20} />
          </Animated.View>
        </>
      )}
    </Pressable>
  );
}

/** The drawings of the parts of the latest two steps done, as a stack with the latest in front. */
function DoneStack({ front, back }: { front: Part; back: Part }) {
  const fit = useFit();
  const tile = 32 * fit;
  const corner = 10 * fit;
  return (
    <View style={{ width: 40 * fit, height: 40 * fit }}>
      <View
        style={[
          styles.art,
          styles.behind,
          { start: 8 * fit, top: 0, width: tile, height: tile, borderRadius: corner },
        ]}
      >
        <PartDrawing part={back} size={tile} />
      </View>
      {/* The white edge keeps the drawing behind from showing through the faded one in front. */}
      <View
        style={[
          styles.edge,
          { start: 0, top: 4 * fit, padding: 2 * fit, borderRadius: corner + 2 * fit },
        ]}
      >
        <View
          style={[styles.art, styles.faded, { width: tile, height: tile, borderRadius: corner }]}
        >
          <PartDrawing part={front} size={tile} />
        </View>
      </View>
    </View>
  );
}

/** A step of today's session, which a tap opens when it has something to open (D-170). */
function StepRow({
  text,
  state,
  locked,
  line,
  opens,
  testID,
}: {
  text: StepText;
  state: 'done' | 'now' | 'next';
  /** Whether the step comes with Hela vägen, so that its lock stands in place of its minutes (SWR-APP-266). */
  locked: boolean;
  /** Whether a line separates it from the step above. */
  line: boolean;
  /** What a tap does, and the hint that says so to a screen reader. */
  opens: { hint: string | undefined; onPress: () => void } | undefined;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const now = state === 'now';
  const minutes =
    text.minutes === undefined ? undefined : t('plan.session.minutes', { minutes: text.minutes });
  const label = locked
    ? t('access.lockedWholeWay', { name: text.name })
    : [text.name, text.flag?.text, text.what, now ? t('plan.session.now') : undefined, minutes]
        .filter((part): part is string => part !== undefined)
        .join(', ');
  const ground = [
    styles.row,
    {
      minHeight: 66 * fit,
      gap: 12 * fit,
      paddingVertical: 10 * fit,
    },
    line && styles.rowLine,
    // The ground of the step of now reaches past the row's drawing and minutes.
    now && [
      styles.now,
      {
        marginHorizontal: -8 * fit,
        marginVertical: 2 * fit,
        paddingHorizontal: 8 * fit,
        borderRadius: 16 * fit,
      },
    ],
  ];
  const content = (
    <>
      <View
        style={[
          styles.art,
          { width: 40 * fit, height: 40 * fit, borderRadius: 11 * fit },
          state === 'done' && styles.faded,
        ]}
      >
        <PartDrawing part={text.part} size={40 * fit} />
      </View>
      <View style={styles.texts}>
        <AppText style={[styles.name, state === 'done' && styles.doneName]}>{text.name}</AppText>
        {text.flag === undefined && text.what === undefined ? null : (
          <View style={[styles.kind, { gap: 6 * fit, marginTop: 2 * fit }]}>
            {text.flag === undefined ? null : (
              <Flag meaning={text.flag.meaning} text={text.flag.text} state={text.flag.state} />
            )}
            {text.what === undefined ? null : <AppText style={styles.what}>{text.what}</AppText>}
          </View>
        )}
      </View>
      {locked ? (
        <LockMark />
      ) : minutes === undefined ? null : (
        <View style={styles.meta}>
          {now ? <AppText style={styles.nowLabel}>{t('plan.session.now')}</AppText> : null}
          <AppText style={styles.minutes}>{minutes}</AppText>
        </View>
      )}
    </>
  );
  if (opens === undefined) {
    return (
      <View style={ground} accessible accessibilityLabel={label} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={opens.hint}
      onPress={opens.onPress}
      style={({ pressed }) => [ground, now && pressed && styles.pressed]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          {/* The ground of a press reaches as far as the step of now's, and keeps off the lines. */}
          <PressGround pressed={pressed && !now} start={-8} end={-8} top={3} bottom={3} />
          {content}
        </>
      )}
    </Pressable>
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
    alignItems: 'baseline',
  },
  title: {
    flexShrink: 1,
    fontSize: 17,
    fontWeight: '600',
    color: colours.text,
  },
  goal: {
    fontSize: 15,
    color: colours.mutedText,
  },
  studied: {
    fontSize: 15,
    fontWeight: '600',
    color: colours.text,
  },
  track: {
    overflow: 'hidden',
    backgroundColor: '#efe9e0',
  },
  fill: {
    position: 'absolute',
    top: 0,
    start: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowLine: {
    borderTopWidth: 1,
    borderTopColor: rowLine,
  },
  now: {
    borderTopWidth: 0,
    backgroundColor: colours.selected,
    borderWidth: 1,
    borderColor: 'rgba(41, 88, 142, 0.12)',
  },
  art: {
    overflow: 'hidden',
  },
  faded: {
    opacity: 0.55,
  },
  behind: {
    position: 'absolute',
    // Fainter than a step done, so that the drawing in front leads.
    opacity: 0.55 * 0.7,
  },
  edge: {
    position: 'absolute',
    backgroundColor: colours.surface,
  },
  pressed: {
    backgroundColor: colours.pressed,
  },
  texts: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: colours.text,
  },
  doneName: {
    color: colours.mutedText,
  },
  stepCount: {
    fontWeight: '400',
  },
  kind: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  what: {
    fontSize: 14,
    color: colours.mutedText,
  },
  meta: {
    alignItems: 'flex-end',
  },
  nowLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colours.accent,
  },
  minutes: {
    fontSize: 15,
    color: colours.text,
  },
  foot: {
    borderTopWidth: 1,
    borderTopColor: rowLine,
  },
  moreLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colours.accent,
  },
  moreText: {
    fontSize: 15,
    color: colours.text,
  },
  moreName: {
    fontSize: 15,
    fontWeight: '600',
  },
  note: {
    borderTopWidth: 1,
    borderTopColor: rowLine,
    fontSize: 14,
    color: colours.mutedText,
  },
});
