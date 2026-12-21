// Today's session on Din plan (C41, SWR-APP-190), as sessionCard in plan.js
// draws it: the minutes of the day against the daily goal, as a number and as
// a line in the plan's green, and the steps, each with the drawing of the part
// where it is done, its name, what it holds, flagged where it is due, and its
// minutes. The step that Börja starts stands on the app's light blue with Nu
// over its minutes; a step done shows the state that its check gave, or Klart.
// Once the session is done it says so and names the next step for a learner
// who wants more; on the test day it holds the warm-up without the goal.
import type { MomentState, PlanStep } from '@kortklar/core';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useStateWord } from '../book/stateWords';
import { AppText } from '../design/AppText';
import { useFit } from '../design/fit';
import { colours } from '../design/tokens';
import { PartDrawing } from '../home/PartDrawing';
import { mixColours, type Part } from '../home/parts';
import { textIn } from '../i18n/contentText';
import { useLanguage } from '../i18n/LanguageProvider';

import { Flag, meaningOfState, type Meaning } from './Flag';
import type { DoneToday, PlanFacts } from './planFacts';
import type { SessionRow, SessionView } from './planView';

/** The green of the line of the day: light where it begins, and deeper at its end the further the plan has come. */
const lineStart = '#a6d9b5';
const lineEnd = '#1f8a45';
/** The questions of a moment after its check ("Kontroll och 10 frågor"). */
const momentQuestions = 10;
/** The line between two steps. */
const rowLine = '#eee8de';

/** What a row says: its part's drawing, its name, its flag, what it holds and its minutes. */
interface RowText {
  part: Part;
  name: string;
  flag?: { meaning: Meaning; text: string; state?: MomentState };
  what?: string;
  minutes?: number;
}

export function SessionCard({
  session,
  facts,
  examQuestions,
}: {
  session: SessionView;
  facts: PlanFacts;
  /** The questions of an exam simulation. */
  examQuestions: number;
}) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const stateWord = useStateWord();
  const fit = useFit();
  const momentName = (id: string) => {
    const moment = facts.moments.find((candidate) => candidate.id === id);
    return moment === undefined ? id : textIn(moment.name, language).text;
  };

  function plannedText(step: PlanStep, minutes: number): RowText {
    switch (step.kind) {
      case 'moment':
        return {
          part: 'book',
          name: momentName(step.moment),
          what: t(step.lesson ? 'plan.session.lesson' : 'plan.session.check', {
            questions: momentQuestions,
          }),
          minutes,
        };
      case 'checks':
        return {
          part: 'book',
          name: t('plan.steps.checks'),
          flag: {
            meaning: 'gap',
            text: t('plan.steps.checksFlag', { count: step.moments.length }),
          },
          minutes,
        };
      case 'mistakes': {
        const day = facts.latestExamDay;
        return {
          part: 'practice',
          name: t(
            day === facts.today
              ? 'plan.steps.mistakesToday'
              : day === facts.today - 1
                ? 'plan.steps.mistakesYesterday'
                : 'plan.steps.mistakesEarlier',
          ),
          flag: {
            meaning: 'wrong',
            text: t('plan.steps.mistakesFlag', { count: step.questions.length }),
          },
          minutes,
        };
      }
      case 'weak':
        return {
          part: 'practice',
          name: t('plan.steps.weak'),
          flag: {
            meaning: 'gap',
            text: t('plan.session.questions', { count: step.questions.length }),
          },
          what: t('plan.steps.weakWhat'),
          minutes,
        };
      case 'warm-up':
        return {
          part: 'practice',
          name: t('plan.steps.warmUp'),
          flag: { meaning: 'good', text: t('plan.steps.warmUpFlag', { count: step.questions }) },
          minutes,
        };
      case 'repetition':
        return {
          part: 'practice',
          name: t('plan.steps.repetition'),
          what: t('plan.session.questions', { count: step.questions }),
          minutes,
        };
      case 'questions':
        return {
          part: 'practice',
          name: t('home.next.practiceTitle'),
          what: t('plan.session.questions', { count: step.questions }),
          minutes,
        };
      case 'exam':
        return {
          part: 'exam',
          name: t('home.next.examTitle'),
          what: t('plan.session.questions', { count: examQuestions }),
          minutes,
        };
    }
  }

  function doneText(done: DoneToday): RowText {
    if (done.kind === 'check') {
      return {
        part: 'book',
        name: momentName(done.moment),
        flag: {
          meaning: meaningOfState[done.state],
          text: stateWord(done.state),
          state: done.state,
        },
      };
    }
    const finished = { meaning: 'good' as const, text: t('plan.session.finished') };
    switch (done.activity) {
      case 'practice':
        return { part: 'practice', name: t('home.parts.practice'), flag: finished };
      case 'warm-up':
        return { part: 'practice', name: t('plan.steps.warmUp'), flag: finished };
      case 'mistakes':
        return { part: 'practice', name: t('practice.mistakes'), flag: finished };
      case 'exam':
        return { part: 'exam', name: t('home.next.examTitle'), flag: finished };
    }
  }

  const rowText = (row: SessionRow): RowText =>
    row.kind === 'done' ? doneText(row.done) : plannedText(row.step, row.minutes);
  const planned = session.rows.reduce(
    (sum, row) => sum + (row.kind === 'planned' ? row.minutes : 0),
    0,
  );
  const more = session.more === undefined ? undefined : plannedText(session.more.step, 0);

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
        {session.rows.map((row, index) => (
          <StepRow
            key={`${row.kind}-${String(index)}`}
            text={rowText(row)}
            state={isNow(row) ? 'now' : row.kind === 'done' ? 'done' : 'next'}
            // The step of now stands on its own ground, with no line over it or under it.
            line={index > 0 && !isNow(row) && !isNow(session.rows[index - 1])}
            testID={`plan-step-${String(index)}`}
          />
        ))}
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

/** A step of today's session. */
function StepRow({
  text,
  state,
  line,
  testID,
}: {
  text: RowText;
  state: 'done' | 'now' | 'next';
  /** Whether a line separates it from the step above. */
  line: boolean;
  testID: string;
}) {
  const { t } = useTranslation();
  const fit = useFit();
  const now = state === 'now';
  const minutes =
    text.minutes === undefined ? undefined : t('plan.session.minutes', { minutes: text.minutes });
  const label = [
    text.name,
    text.flag?.text,
    text.what,
    now ? t('plan.session.now') : undefined,
    minutes,
  ]
    .filter((part): part is string => part !== undefined)
    .join(', ');
  return (
    <View
      style={[
        styles.row,
        {
          minHeight: 66 * fit,
          gap: 12 * fit,
          paddingVertical: 10 * fit,
        },
        line && styles.rowLine,
        now && [
          styles.now,
          {
            marginHorizontal: -8 * fit,
            marginVertical: 2 * fit,
            paddingHorizontal: 8 * fit,
            borderRadius: 16 * fit,
          },
        ],
      ]}
      accessible
      accessibilityLabel={label}
      testID={testID}
    >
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
      {minutes === undefined ? null : (
        <View style={styles.meta}>
          {now ? <AppText style={styles.nowLabel}>{t('plan.session.now')}</AppText> : null}
          <AppText style={styles.minutes}>{minutes}</AppText>
        </View>
      )}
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
